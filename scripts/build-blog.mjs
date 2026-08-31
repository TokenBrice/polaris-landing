/* Builds content/blog/*.md into static, dependency-free blog pages.
   Markdown and YAML are build-only dependencies; no client JavaScript is required. */

import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";
import { parseDocument } from "yaml";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://polaris.finance";
const LEGACY_ORIGIN = "https://polarisfinance.io";
const SRC = join(ROOT, "content", "blog");
const OUT = join(ROOT, "blog");
const CHECK_ONLY = process.argv.includes("--check");
const WORDS_PER_MINUTE = 225;
const ORGANIZATION_ID = `${ORIGIN}/#organization`;

const ORGANIZATION = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "Polaris",
  url: `${ORIGIN}/`,
  logo: { "@type": "ImageObject", url: `${ORIGIN}/assets/symbol.svg` },
};

const AUTHORS = {
  polaris: {
    name: "Polaris Team",
    type: "Organization",
    url: `${ORIGIN}/`,
  },
  tokenbrice: {
    name: "TokenBrice",
    type: "Person",
    url: "https://tokenbrice.xyz/",
  },
};

/* Old-site asset URLs -> their canonical files in this repository. */
const ASSET_MAP = [
  [/^\/infographics\/(.+)\.png$/, "/assets/infographics/$1.webp"],
  [/^\/components\/(.+)\.png$/, "/assets/infographics/$1.webp"],
  [/^\/blog\/(.+)$/, "/assets/blog/$1"],
  [/^\/polaris-og\.png$/, "/assets/og.png"],
];

const esc = (value) => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

const jsonLd = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");

const stripTags = (value) => String(value).replace(/<[^>]*>/g, "");

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function mapAsset(url, slug) {
  if (typeof url !== "string" || !url) throw new Error(`${slug}: invalid image URL`);
  if (/^https?:\/\//.test(url)) return url;
  if (url.startsWith("/assets/")) {
    if (!existsSync(join(ROOT, url.slice(1)))) throw new Error(`${slug}: missing asset ${url}`);
    return url;
  }
  for (const [pattern, replacement] of ASSET_MAP) {
    if (!pattern.test(url)) continue;
    const mapped = url.replace(pattern, replacement);
    if (!existsSync(join(ROOT, mapped.slice(1)))) {
      throw new Error(`${slug}: missing asset ${url} -> ${mapped}`);
    }
    return mapped;
  }
  if (url.startsWith("/")) throw new Error(`${slug}: unmapped local image ${url}`);
  return url;
}

function parseFrontmatter(raw, slug) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error(`${slug}: missing YAML frontmatter`);

  const document = parseDocument(match[1], { prettyErrors: true, strict: true });
  if (document.errors.length) {
    throw new Error(`${slug}: invalid YAML frontmatter\n${document.errors.join("\n")}`);
  }
  const meta = document.toJS();
  if (!meta || Array.isArray(meta) || typeof meta !== "object") {
    throw new Error(`${slug}: frontmatter must be a YAML mapping`);
  }

  const requiredStrings = [
    "title",
    "description",
    "date",
    "author",
    "authorId",
    "topic",
    "image",
    "coverAlt",
  ];
  for (const key of requiredStrings) {
    if (typeof meta[key] !== "string" || !meta[key]) {
      throw new Error(`${slug}: frontmatter ${key} must be a non-empty string`);
    }
    if (meta[key] !== meta[key].trim()) {
      throw new Error(`${slug}: frontmatter ${key} has surrounding whitespace`);
    }
  }
  for (const key of ["updated", "series"]) {
    if (meta[key] !== undefined && (typeof meta[key] !== "string" || !meta[key].trim())) {
      throw new Error(`${slug}: optional frontmatter ${key} must be a non-empty string`);
    }
  }
  if (meta.featured !== undefined && typeof meta.featured !== "boolean") {
    throw new Error(`${slug}: frontmatter featured must be a boolean`);
  }
  if (!isIsoDate(meta.date)) {
    throw new Error(`${slug}: date must be a valid YYYY-MM-DD date`);
  }
  if (meta.updated !== undefined) {
    if (!isIsoDate(meta.updated)) {
      throw new Error(`${slug}: updated must be a valid YYYY-MM-DD date`);
    }
    if (meta.updated < meta.date) throw new Error(`${slug}: updated cannot precede date`);
  }
  const author = AUTHORS[meta.authorId];
  if (!author) throw new Error(`${slug}: unknown authorId "${meta.authorId}"`);
  if (author.name !== meta.author) {
    throw new Error(`${slug}: author "${meta.author}" does not match authorId "${meta.authorId}"`);
  }

  return { meta, body: raw.slice(match[0].length) };
}

function imageDimensions(url, slug) {
  if (!url.startsWith("/")) return null;
  const path = join(ROOT, url.slice(1));
  if (!existsSync(path)) throw new Error(`${slug}: missing image ${url}`);
  const data = readFileSync(path);
  const extension = extname(path).toLowerCase();

  if (extension === ".png" && data.length >= 24 && data.toString("ascii", 1, 4) === "PNG") {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (extension === ".webp" && data.length >= 30 && data.toString("ascii", 0, 4) === "RIFF") {
    const format = data.toString("ascii", 12, 16);
    if (format === "VP8X") {
      return { width: 1 + data.readUIntLE(24, 3), height: 1 + data.readUIntLE(27, 3) };
    }
    if (format === "VP8 ") {
      return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
    }
    if (format === "VP8L") {
      const bits = data.readUInt32LE(21);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
    }
  }
  throw new Error(`${slug}: cannot read intrinsic dimensions for ${url}`);
}

function responsiveImageAttributes(url, sizes) {
  if (!url.startsWith("/")) return "";
  const extension = extname(url);
  const stem = url.slice(0, -extension.length);
  const candidates = [640, 1200]
    .map((width) => ({ width, url: `${stem}-${width}.webp` }))
    .filter(({ url: candidate }) => existsSync(join(ROOT, candidate.slice(1))));
  if (!candidates.length) return "";
  return ` srcset="${candidates.map(({ width, url: candidate }) => `${esc(candidate)} ${width}w`).join(", ")}" sizes="${esc(sizes)}"`;
}

function imageContentType(url) {
  const extension = extname(new URL(url, ORIGIN).pathname).toLowerCase();
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  throw new Error(`Unsupported social image type for ${url}`);
}

function countWords(markdown) {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[#>*_~|\\-]/g, " ");
  return text.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

function slugifyHeading(value) {
  const slug = stripTags(value)
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/[\s-]+/g, "-");
  return slug || "section";
}

function normalizeInternalHref(href, slugs) {
  if (!href) return href;
  if (href.startsWith("#") || href.startsWith("?") || (!href.startsWith("/") && !/^https?:\/\//.test(href))) {
    return href;
  }
  let parsed;
  try {
    parsed = new URL(href, ORIGIN);
  } catch {
    return href;
  }
  const isCurrent = parsed.origin === ORIGIN;
  const isLegacyBlog = parsed.origin === LEGACY_ORIGIN && parsed.pathname.startsWith("/blog/");
  if (!isCurrent && !isLegacyBlog) return href;

  let path = parsed.pathname;
  const slugMatch = path.match(/^\/blog\/([^/]+)$/);
  if (slugMatch && slugs.has(slugMatch[1])) path += "/";
  return `${path}${parsed.search}${parsed.hash}`;
}

function renderMarkdown(post, slugs) {
  const toc = [];
  const headingCounts = new Map();
  const marked = new Marked({ gfm: true });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        if (depth === 1) throw new Error(`${post.slug}: Markdown body must not contain an H1`);
        const inner = this.parser.parseInline(tokens);
        const plain = this.parser.parseInline(tokens, this.parser.textRenderer);
        const base = slugifyHeading(plain);
        const count = headingCounts.get(base) ?? 0;
        headingCounts.set(base, count + 1);
        const id = count ? `${base}-${count}` : base;
        if (depth === 2 || depth === 3) toc.push({ depth, id, text: stripTags(plain) });
        return `<h${depth} id="${esc(id)}">${inner}<a class="heading-anchor" href="#${esc(id)}" aria-label="Link to ${esc(stripTags(plain))}">#</a></h${depth}>\n`;
      },
      image({ href, title, text, tokens }) {
        const mapped = mapAsset(href, post.slug);
        const dimensions = imageDimensions(mapped, post.slug);
        const alt = tokens ? this.parser.parseInline(tokens, this.parser.textRenderer) : text;
        const attrs = dimensions ? ` width="${dimensions.width}" height="${dimensions.height}"` : "";
        const responsive = responsiveImageAttributes(mapped, "(max-width: 720px) 100vw, 1040px");
        const image = `<img src="${esc(mapped)}"${responsive} alt="${esc(stripTags(alt))}"${attrs} loading="lazy" decoding="async">`;
        if (!title) return image;
        return `<figure class="post-figure"><a class="post-figure__link" href="${esc(mapped)}">${image}</a><figcaption class="post-figure__caption">${esc(title)}</figcaption></figure>`;
      },
      link({ href, title, tokens }) {
        const normalized = normalizeInternalHref(href, slugs);
        const inner = this.parser.parseInline(tokens);
        let external = false;
        try {
          const parsed = new URL(normalized, ORIGIN);
          external = /^https?:\/\//.test(normalized) && parsed.origin !== ORIGIN;
        } catch {
          // Output validation catches malformed local paths.
        }
        return `<a href="${esc(normalized)}"${title ? ` title="${esc(title)}"` : ""}${external ? ' rel="noopener"' : ""}>${inner}</a>`;
      },
      paragraph({ tokens }) {
        const standaloneFigure = tokens.length === 1 && tokens[0].type === "image" && tokens[0].title;
        const inner = this.parser.parseInline(tokens);
        return standaloneFigure ? `${inner}\n` : `<p>${inner}</p>\n`;
      },
      table(token) {
        const renderCell = (cell, tag) => {
          const align = cell.align ? ` style="text-align: ${cell.align}"` : "";
          const scope = tag === "th" ? ' scope="col"' : "";
          return `<${tag}${scope}${align}>${this.parser.parseInline(cell.tokens)}</${tag}>`;
        };
        const head = `<thead><tr>${token.header.map((cell) => renderCell(cell, "th")).join("")}</tr></thead>`;
        const rows = token.rows.map((row) => `<tr>${row.map((cell) => renderCell(cell, "td")).join("")}</tr>`).join("");
        return `<div class="table-scroll" role="region" aria-label="Data table" tabindex="0"><table>${head}<tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });

  const tokens = marked.lexer(post.body);
  let previousHeadingDepth = 1; // The page title is the document H1.
  marked.walkTokens(tokens, (token) => {
    if (token.type !== "heading") return;
    if (token.depth === 1) throw new Error(`${post.slug}: Markdown body must not contain an H1`);
    if (token.depth > previousHeadingDepth + 1) {
      throw new Error(`${post.slug}: heading level jumps from H${previousHeadingDepth} to H${token.depth}`);
    }
    previousHeadingDepth = token.depth;
  });
  return { html: marked.parser(tokens), toc };
}

/* Load metadata first so link normalization knows every case-sensitive route. */
const posts = readdirSync(SRC)
  .filter((file) => file.endsWith(".md"))
  .sort()
  .map((file) => {
    const slug = file.replace(/\.md$/, "");
    if (!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(slug)) throw new Error(`${slug}: invalid case-sensitive slug`);
    const { meta, body } = parseFrontmatter(readFileSync(join(SRC, file), "utf8"), slug);
    const cover = mapAsset(meta.image, slug);
    const coverDimensions = imageDimensions(cover, slug);
    const wordCount = countWords(body);
    return {
      slug, meta, body, cover, coverDimensions, wordCount,
      readingMinutes: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
    };
  });

const slugs = new Set(posts.map(({ slug }) => slug));
if (slugs.size !== posts.length) throw new Error("Duplicate blog slugs");
for (const post of posts) Object.assign(post, renderMarkdown(post, slugs));
posts.sort((a, b) => b.meta.date.localeCompare(a.meta.date) || a.slug.localeCompare(b.slug));
const latestModified = posts.reduce((latest, post) => {
  const modified = post.meta.updated ?? post.meta.date;
  return modified > latest ? modified : latest;
}, "");

const featuredPosts = posts.filter((post) => post.meta.featured);
if (featuredPosts.length > 1) throw new Error("Only one post may set featured: true");
const featured = featuredPosts[0] ?? posts[0];

/* Shared shell */
const emblemMatch = readFileSync(join(ROOT, "index.html"), "utf8").match(/<svg width="0"[\s\S]*?<\/svg>/);
if (!emblemMatch) throw new Error("Could not find the shared emblem sprite in index.html");
const emblem = emblemMatch[0];

const nav = (article = false) => `
<a class="skip-link" href="#main">Skip to content</a>
<header class="nav nav--blog">
  <nav class="nav__inner" aria-label="Primary">
    <a class="brand" href="/" aria-label="Polaris, home">
      <svg class="brand__mark" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><use href="#emblem"/></svg>
      <span class="brand__word">Polaris</span>
    </a>
    <a class="nav__link is-here" href="/blog/" aria-current="${article ? "location" : "page"}">Blog</a>
    <a class="nav__x" href="https://x.com/polarisfinance_" rel="noopener" aria-label="Polaris on X">
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"/></svg>
    </a>
    <a class="btn btn--ghost nav__cta" href="https://docs.polaris.finance" rel="noopener">
      Read the docs
      <svg class="btn__arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13L13 3M13 3H5.5M13 3v7.5" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a>
  </nav>${article ? '\n  <span class="nav__progress" aria-hidden="true"></span>' : ""}
</header>`;

const footer = `
<footer class="footer">
  <div class="wrap footer__base">
    <span>Polaris</span>
    <nav class="footer__social" aria-label="Footer">
      <a href="/blog/">Blog</a>
      <a href="https://github.com/Polaris-Finance" rel="noopener">GitHub</a>
      <a href="https://x.com/polarisfinance_" rel="noopener">X</a>
      <a href="https://t.me/polaris_ann" rel="noopener">Telegram</a>
    </nav>
  </div>
</footer>`;

function page({ title, description, canonical, ogImage, ogImageAlt, ogImageDimensions, ogType, extraHead = "", body, article }) {
  const socialImage = ogImage.startsWith("http") ? ogImage : ORIGIN + ogImage;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${esc(ogType)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:site_name" content="Polaris">
<meta property="og:image" content="${esc(socialImage)}">
<meta property="og:image:type" content="${esc(imageContentType(socialImage))}">
<meta property="og:image:alt" content="${esc(ogImageAlt)}">${ogImageDimensions ? `
<meta property="og:image:width" content="${ogImageDimensions.width}">
<meta property="og:image:height" content="${ogImageDimensions.height}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="${esc("@polarisfinance_")}">
<meta name="twitter:creator" content="${esc("@polarisfinance_")}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(socialImage)}">
<meta name="twitter:image:alt" content="${esc(ogImageAlt)}">
<meta name="theme-color" content="#08090c">
<meta name="color-scheme" content="dark light">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" type="application/rss+xml" title="Polaris blog" href="/blog/feed.xml">
<link rel="icon" href="/assets/symbol.svg" type="image/svg+xml">
<link rel="icon" href="/assets/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/hedvig-letters-serif-latin.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/inter-latin.woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/blog.css">${extraHead}
</head>
<body class="blog">
${emblem}
${nav(article)}
<main id="main" tabindex="-1">
${body}
</main>
${footer}
</body>
</html>
`;
}

const renderMeta = (post) => `<div class="post-meta">
  <span>${esc(post.meta.author)}</span>
  <time datetime="${post.meta.date}">Published ${fmtDate(post.meta.date)}</time>${post.meta.updated ? `
  <time datetime="${post.meta.updated}">Updated ${fmtDate(post.meta.updated)}</time>` : ""}
  <span>${post.readingMinutes} min read</span>
</div>`;

function coverImage(post, className, { eager = false, sizes = "100vw" } = {}) {
  const loading = eager ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
  return `<img class="${className}" src="${esc(post.cover)}"${responsiveImageAttributes(post.cover, sizes)} alt="${esc(post.meta.coverAlt)}" width="${post.coverDimensions.width}" height="${post.coverDimensions.height}" ${loading} decoding="async">`;
}

function renderToc(post) {
  if (post.toc.length < 3) return "";
  const items = post.toc.map((item) => `    <li class="post-toc__item post-toc__item--h${item.depth}"><a href="#${esc(item.id)}">${esc(item.text)}</a></li>`).join("\n");
  return `<nav class="post-toc post-toc--desktop" aria-label="On this page">
  <p class="post-toc__title">On this page</p>
  <ol class="post-toc__list">
${items}
  </ol>
</nav>
<details class="post-toc post-toc--mobile">
  <summary class="post-toc__title">On this page</summary>
  <ol class="post-toc__list">
${items}
  </ol>
</details>`;
}

function relatedPostsFor(post) {
  const sameTopic = posts.filter((candidate) => candidate.slug !== post.slug && candidate.meta.topic === post.meta.topic);
  const others = posts.filter((candidate) => candidate.slug !== post.slug && candidate.meta.topic !== post.meta.topic);
  return [...sameTopic, ...others].slice(0, 3);
}

function renderPostEnd(post, index) {
  const newer = posts[index - 1];
  const older = posts[index + 1];
  const related = relatedPostsFor(post);
  return `<footer class="post-end">
  <section class="post-end__related" aria-labelledby="related-${esc(post.slug)}">
    <p class="section-label">Continue exploring</p>
    <h2 id="related-${esc(post.slug)}">Related reading</h2>
    <div class="related-posts">
${related.map((item) => `      <a class="related-post" href="/blog/${item.slug}/"><span>${esc(item.meta.topic)} · ${item.readingMinutes} min</span><strong>${esc(item.meta.title)}</strong></a>`).join("\n")}
    </div>
  </section>
  <nav class="post-end__pagination" aria-label="Article pagination">
    ${older ? `<a class="post-end__previous" href="/blog/${older.slug}/"><span>Previous</span><strong>${esc(older.meta.title)}</strong></a>` : "<span></span>"}
    ${newer ? `<a class="post-end__next" href="/blog/${newer.slug}/"><span>Next</span><strong>${esc(newer.meta.title)}</strong></a>` : ""}
  </nav>
  <aside class="post-end__connect" aria-label="Follow Polaris">
    <p>Follow the research and read the mechanisms in full.</p>
    <div>
      <a href="/blog/feed.xml">RSS</a>
      <a href="https://x.com/polarisfinance_" rel="noopener">X</a>
      <a href="https://t.me/polaris_ann" rel="noopener">Telegram</a>
      <a href="https://docs.polaris.finance" rel="noopener">Documentation</a>
    </div>
  </aside>
</footer>`;
}

function renderArticle(post, index) {
  const author = AUTHORS[post.meta.authorId];
  const url = `${ORIGIN}/blog/${post.slug}/`;
  const image = {
    "@type": "ImageObject", url: ORIGIN + post.cover,
    width: post.coverDimensions.width, height: post.coverDimensions.height,
  };
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting", "@id": `${url}#article`,
        headline: post.meta.title, description: post.meta.description,
        datePublished: post.meta.date,
        ...(post.meta.updated ? { dateModified: post.meta.updated } : {}),
        author: { "@type": author.type, name: author.name, url: author.url },
        publisher: { "@id": ORGANIZATION_ID },
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        articleSection: post.meta.topic, wordCount: post.wordCount,
        timeRequired: `PT${post.readingMinutes}M`, image, url,
      },
      {
        "@type": "BreadcrumbList", "@id": `${url}#breadcrumbs`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Field notes", item: `${ORIGIN}/blog/` },
          { "@type": "ListItem", position: 2, name: post.meta.topic },
        ],
      },
      ORGANIZATION,
    ],
  };
  const toc = renderToc(post);
  const body = `<article class="post">
  <header class="post-hero">
    <div class="post-hero__inner">
      <nav class="post-hero__crumbs" aria-label="Breadcrumb"><a href="/blog/">Field notes</a><span aria-hidden="true">/</span><span>${esc(post.meta.topic)}</span></nav>
      <div class="post-hero__layout">
        <div class="post-hero__copy">
          <p class="post-hero__topic">${esc(post.meta.series ?? post.meta.topic)}</p>
          <h1 class="post-hero__title">${esc(post.meta.title)}</h1>
          <p class="post-hero__deck">${esc(post.meta.description)}</p>
          ${renderMeta(post)}
        </div>
        <a class="post-hero__media" href="${esc(post.cover)}">${coverImage(post, "post-hero__cover", { eager: true, sizes: "(min-width: 64rem) 42vw, 100vw" })}</a>
      </div>
    </div>
  </header>
  <section class="post-reading">
    <div class="post-reading__inner${toc ? "" : " post-reading__inner--solo"}">
      ${toc}
      <div class="post-body">
${post.html}      </div>
    </div>
  </section>
  ${renderPostEnd(post, index)}
</article>`;
  return page({
    title: `${post.meta.title} — Polaris`, description: post.meta.description,
    canonical: url, ogImage: post.cover, ogImageAlt: post.meta.coverAlt,
    ogImageDimensions: post.coverDimensions, ogType: "article", article: true,
    extraHead: `\n<meta property="article:published_time" content="${post.meta.date}">${post.meta.updated ? `\n<meta property="article:modified_time" content="${post.meta.updated}">` : ""}\n<meta property="article:section" content="${esc(post.meta.topic)}">\n<script type="application/ld+json">${jsonLd(jsonld)}</script>`,
    body,
  });
}

function renderArchive() {
  // DESIGN.md deliberately fixes this orientation path and its order.
  const primerSlugs = ["why-polaris", "bonding-curve", "polaris-mints-anything"];
  const primer = primerSlugs.map((slug) => posts.find((post) => post.slug === slug));
  if (primer.some((post) => !post)) throw new Error("The archive primer references a missing post");
  const remaining = posts.filter((post) => post.slug !== featured.slug);
  const ogImage = "/assets/og.png";
  const ogImageDimensions = imageDimensions(ogImage, "blog-index");
  const url = `${ORIGIN}/blog/`;
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog", "@id": `${url}#blog`,
        name: "Field notes from the North Star",
        description: "Mechanism design, protocol research, and the evidence behind Polaris.",
        url,
        publisher: { "@id": ORGANIZATION_ID },
        blogPost: posts.map((post) => ({ "@id": `${ORIGIN}/blog/${post.slug}/#article` })),
      },
      ORGANIZATION,
    ],
  };
  const body = `<section class="publication">
  <header class="publication__masthead">
    <div class="publication__intro">
      <h1>Field notes from the North Star</h1>
      <p>Mechanism design, protocol research, and the evidence behind Polaris.</p>
    </div>
    <a class="publication__rss" href="/blog/feed.xml" aria-label="Subscribe to the Polaris blog via RSS">RSS <span aria-hidden="true">↗</span></a>
  </header>
  <article class="featured-post">
    <a class="featured-post__media" href="/blog/${featured.slug}/">${coverImage(featured, "featured-post__image", { eager: true, sizes: "(min-width: 64rem) 58vw, 100vw" })}</a>
    <div class="featured-post__content">
      <div class="featured-post__meta"><span>${esc(featured.meta.topic)}</span><time datetime="${featured.meta.date}">${fmtDate(featured.meta.date)}</time><span>${featured.readingMinutes} min read</span></div>
      <h2><a href="/blog/${featured.slug}/">${esc(featured.meta.title)}</a></h2>
      <p>${esc(featured.meta.description)}</p>
      <a class="featured-post__link" href="/blog/${featured.slug}/">Read the field note <span aria-hidden="true">→</span></a>
    </div>
  </article>
  <nav class="primer" aria-labelledby="primer-title">
    <div>
      <p class="section-label">Orientation</p>
      <h2 class="primer__title" id="primer-title">New to Polaris?</h2>
    </div>
    <ol class="primer__list">
${primer.map((post, index) => `      <li class="primer__item"><a href="/blog/${post.slug}/"><span>0${index + 1}</span><strong>${esc(post.meta.title)}</strong><small>${post.readingMinutes} min read</small></a></li>`).join("\n")}
    </ol>
  </nav>
  <section class="archive" aria-labelledby="archive-heading">
    <div class="archive__heading"><p class="section-label">Archive</p><h2 id="archive-heading">Latest writing</h2></div>
    <ol class="archive__list">
${remaining.map((post) => `      <li class="archive__item">
        <a class="archive__media" href="/blog/${post.slug}/">${coverImage(post, "archive__image", { sizes: "(min-width: 48rem) 20rem, 100vw" })}</a>
        <div class="archive__content">
          <div class="archive__meta"><span>${esc(post.meta.topic)}</span><time datetime="${post.meta.date}">${fmtDate(post.meta.date)}</time><span>${post.readingMinutes} min read</span></div>
          <h3 class="archive__title"><a href="/blog/${post.slug}/">${esc(post.meta.title)}</a></h3>
          <p class="archive__deck">${esc(post.meta.description)}</p>
        </div>
      </li>`).join("\n")}
    </ol>
  </section>
</section>`;
  return page({
    title: "Field notes from the North Star — Polaris",
    description: "Mechanism design, protocol research, and the evidence behind Polaris.",
    canonical: url, ogImage,
    ogImageAlt: "Polaris, stablecoin infrastructure guided by a rising north star",
    ogImageDimensions, ogType: "website", article: false,
    extraHead: `\n<script type="application/ld+json">${jsonLd(jsonld)}</script>`,
    body,
  });
}

const rfc822 = (iso) => new Date(`${iso}T00:00:00Z`).toUTCString();

function renderFeed() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>Polaris field notes</title>
  <link>${ORIGIN}/blog/</link>
  <description>Mechanism design, protocol research, and the evidence behind Polaris.</description>
  <language>en</language>
  <lastBuildDate>${rfc822(latestModified)}</lastBuildDate>
  <atom:link href="${ORIGIN}/blog/feed.xml" rel="self" type="application/rss+xml"/>
${posts.map((post) => `  <item>
    <title>${esc(post.meta.title)}</title>
    <link>${ORIGIN}/blog/${post.slug}/</link>
    <guid isPermaLink="true">${ORIGIN}/blog/${post.slug}/</guid>
    <pubDate>${rfc822(post.meta.date)}</pubDate>
    <category>${esc(post.meta.topic)}</category>
    <description>${esc(post.meta.description)}</description>
  </item>`).join("\n")}
</channel>
</rss>
`;
}

function renderSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${ORIGIN}/</loc></url>
  <url><loc>${ORIGIN}/blog/</loc><lastmod>${latestModified}</lastmod></url>
${posts.map((post) => `  <url><loc>${ORIGIN}/blog/${post.slug}/</loc><lastmod>${post.meta.updated ?? post.meta.date}</lastmod></url>`).join("\n")}
</urlset>
`;
}

function walkFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? walkFiles(path) : [path];
  });
}

function validateGeneratedOutput(stageBlog, stageSitemap) {
  const htmlFiles = walkFiles(stageBlog).filter((file) => file.endsWith(".html"));
  const htmlCache = new Map(htmlFiles.map((file) => [file, readFileSync(file, "utf8")]));
  const errors = [];

  const resolveTarget = (pathname) => {
    if (pathname === "/blog" || pathname === "/blog/") return join(stageBlog, "index.html");
    if (pathname.startsWith("/blog/")) {
      const local = pathname.slice("/blog/".length);
      if (!local) return join(stageBlog, "index.html");
      return pathname.endsWith("/") ? join(stageBlog, local, "index.html") : join(stageBlog, local);
    }
    if (pathname === "/") return join(ROOT, "index.html");
    return join(ROOT, pathname.slice(1));
  };

  for (const [file, html] of htmlCache) {
    const h1Count = (html.match(/<h1(?:\s|>)/g) ?? []).length;
    if (h1Count !== 1) errors.push(`${file}: expected exactly one H1, found ${h1Count}`);
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
    if (duplicates.length) errors.push(`${file}: duplicate IDs ${[...new Set(duplicates)].join(", ")}`);

    for (const image of html.matchAll(/<img\b([^>]*)>/g)) {
      if (!/\bwidth="\d+"/.test(image[1]) || !/\bheight="\d+"/.test(image[1])) {
        errors.push(`${file}: image is missing intrinsic dimensions`);
      }
    }
    for (const script of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      try {
        JSON.parse(script[1]);
      } catch (error) {
        errors.push(`${file}: invalid JSON-LD (${error.message})`);
      }
    }

    for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const reference = match[1].replaceAll("&amp;", "&");
      if (/^(?:https?:|mailto:|tel:|data:)/.test(reference)) continue;
      let parsed;
      try {
        const pagePath = file === join(stageBlog, "index.html") ? "/blog/" : `/blog/${basename(dirname(file))}/`;
        parsed = new URL(reference, `${ORIGIN}${pagePath}`);
      } catch {
        errors.push(`${file}: invalid local reference ${reference}`);
        continue;
      }
      const target = resolveTarget(decodeURIComponent(parsed.pathname));
      if (!existsSync(target) || statSync(target).isDirectory()) {
        errors.push(`${file}: broken local path ${reference}`);
        continue;
      }
      if (parsed.hash) {
        const targetHtml = htmlCache.get(target) ?? (target.endsWith(".html") ? readFileSync(target, "utf8") : "");
        const fragment = decodeURIComponent(parsed.hash.slice(1));
        const escapedFragment = fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (fragment && !new RegExp(`\\sid="${escapedFragment}"`).test(targetHtml)) {
          errors.push(`${file}: missing fragment ${reference}`);
        }
      }
    }
  }

  const feed = readFileSync(join(stageBlog, "feed.xml"), "utf8");
  if (!feed.startsWith("<?xml") || !feed.includes("<rss ") || !feed.includes("<channel>")) {
    errors.push("feed.xml: missing required RSS structure");
  }
  if ((feed.match(/<item>/g) ?? []).length !== posts.length) {
    errors.push("feed.xml: item count does not match source posts");
  }
  const obsoleteAssetName = /\b(pUSD|pGOLD)\b/g;
  for (const [file, output] of [...htmlCache, [join(stageBlog, "feed.xml"), feed]]) {
    /* Historical spellings remain valid inside route and asset names. Exclude
       JSON-LD, feed URL elements, every tag and its attributes, and bare URLs
       before applying the prose-level whole-word terminology guard. */
    const searchable = output
      .replace(/<script\b[^>]*\btype\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json')[^>]*>[\s\S]*?<\/script\s*>/gi, "")
      .replace(/<(link|guid)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
      .replace(/<[^>]*>/g, "")
      .replace(/(?:https?:\/\/|\/)[^\s<>"']+/g, "");
    const matches = new Set([...searchable.matchAll(obsoleteAssetName)].map((match) => match[1]));
    for (const term of matches) errors.push(`${file}: obsolete asset name "${term}"`);
  }
  const sitemap = readFileSync(stageSitemap, "utf8");
  if (!sitemap.startsWith("<?xml") || !sitemap.includes("<urlset ")) {
    errors.push("sitemap.xml: missing required sitemap structure");
  }
  if ((sitemap.match(/<url>/g) ?? []).length !== posts.length + 2) {
    errors.push("sitemap.xml: URL count does not match expected routes");
  }
  if (errors.length) throw new Error(`Generated blog validation failed:\n${errors.join("\n")}`);
}

/* Check mode compares bytes and paths, catching both stale files and files a new
   render no longer owns. Its staging tree lives outside the repository below. */
function validateCommittedOutput(stageBlog, stageSitemap) {
  const staged = new Map(walkFiles(stageBlog).map((file) => [`blog/${relative(stageBlog, file)}`, file]));
  staged.set("sitemap.xml", stageSitemap);

  const committed = new Map();
  if (existsSync(OUT)) {
    for (const file of walkFiles(OUT)) committed.set(`blog/${relative(OUT, file)}`, file);
  }
  const committedSitemap = join(ROOT, "sitemap.xml");
  if (existsSync(committedSitemap)) committed.set("sitemap.xml", committedSitemap);

  const differences = [...new Set([...staged.keys(), ...committed.keys()])]
    .sort()
    .filter((path) => {
      const stagedFile = staged.get(path);
      const committedFile = committed.get(path);
      return !stagedFile || !committedFile || !readFileSync(stagedFile).equals(readFileSync(committedFile));
    });
  if (differences.length) {
    throw new Error(`Generated blog output differs from the committed files:\n${differences.join("\n")}`);
  }
}

function commitBuild(stage, stageBlog, stageSitemap) {
  const backup = join(ROOT, `.blog-backup-${process.pid}`);
  const hadOutput = existsSync(OUT);
  try {
    if (hadOutput) renameSync(OUT, backup);
    renameSync(stageBlog, OUT);
    renameSync(stageSitemap, join(ROOT, "sitemap.xml"));
    if (hadOutput) rmSync(backup, { recursive: true, force: true });
  } catch (error) {
    if (existsSync(OUT)) rmSync(OUT, { recursive: true, force: true });
    if (hadOutput && existsSync(backup)) renameSync(backup, OUT);
    throw error;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}

const stage = mkdtempSync(CHECK_ONLY ? join(tmpdir(), "polaris-blog-check-") : join(ROOT, ".blog-build-"));
const stageBlog = join(stage, "blog");
const stageSitemap = join(stage, "sitemap.xml");

try {
  mkdirSync(stageBlog, { recursive: true });
  for (const [index, post] of posts.entries()) {
    const directory = join(stageBlog, post.slug);
    mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, "index.html"), renderArticle(post, index));
  }
  writeFileSync(join(stageBlog, "index.html"), renderArchive());
  writeFileSync(join(stageBlog, "feed.xml"), renderFeed());
  writeFileSync(stageSitemap, renderSitemap());
  validateGeneratedOutput(stageBlog, stageSitemap);

  if (CHECK_ONLY) {
    validateCommittedOutput(stageBlog, stageSitemap);
    rmSync(stage, { recursive: true, force: true });
    console.log(`Validated ${posts.length} posts and confirmed generated output is current`);
  } else {
    commitBuild(stage, stageBlog, stageSitemap);
    console.log(`Built ${posts.length} posts -> blog/, feed.xml, sitemap.xml`);
  }
} catch (error) {
  rmSync(stage, { recursive: true, force: true });
  throw error;
}
