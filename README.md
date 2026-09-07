# Polaris — landing page

A landing site for [Polaris](https://docs.polaris.finance). No build step, no
runtime dependencies: static HTML, CSS and browser-native JavaScript. The blog is
pre-rendered from markdown by a small script whose output is committed, so the
deployed directory stays plain static files.

Polaris is currently on the Sepolia public testnet. Try the protocol at
<https://app.testnet.polarisfinance.io> and follow the walkthrough at
<https://docs.polaris.finance/testnet/guide>.

```
index.html      markup + inlined emblem sprite
styles.css      design tokens and layout
blog.css        blog index + article typography (loads after styles.css)
app.js          canvas scenes and nav
mechanism.js / mechanism.css  finite, replayable fee journey
markets.js / markets.css      progressively enhanced market explorer
conversion.css               documented properties and testnet walkthrough
hero-gl.js      WebGL2 sky renderer (analytic star-trail arcs + bloom)
stars-data.js   real circumpolar star catalogue + sidereal time (HYG v4.4)
content/blog/   blog posts, markdown + frontmatter (the source of truth)
blog/           generated pages + feed.xml — do not edit by hand
sitemap.xml     generated alongside the blog
robots.txt      crawl policy + sitemap pointer
scripts/build-blog.mjs  the generator
scripts/build-brand-tokens.mjs  brand token projection
brand/          Polaris Visual Kit, pinned submodule — never deployed
assets/
  symbol.svg    brand mark (source of truth for the favicon and canvas paths)
  full-logo.svg wordmark
  og.png        1200×630 social card — a render of the hero's own sky
  tokens/*.webp per-asset marks, resized from the 1000px brand PNGs
  blog/*.png    post cover images (frontmatter `image`)
  infographics/*.webp  in-article diagrams
  brand/tokens.css  generated from brand/ — authoring aid, not shipped
```

## Blog

Posts live in `content/blog/<slug>.md` with validated YAML frontmatter:

- `title`, `description`, `date`, `author`, `image`
- `authorId` (`polaris` or `tokenbrice`), `topic`, and `coverAlt`
- optional `featured`, `updated`, and `series`

`image` is the social/article cover using the historical public form, e.g.
`/blog/<slug>-cover.png`; the generator maps it into `assets/`. To publish or
edit a post:

```sh
npm install        # once; installs the build-only Markdown/YAML dependencies
npm run blog       # rebuilds blog/, blog/feed.xml and sitemap.xml
npm run blog -- --check  # validate source and staged output without replacing files
```

Commit the regenerated output together with the markdown. Slugs come from
filenames (case included) and are the public URLs — renaming a file breaks
inbound links. The build is staged and atomic: metadata, heading structure,
internal links/fragments, images, JSON-LD, feed and sitemap are validated before
the committed output is replaced. Blog pages ship no required JavaScript; keep
it that way.

Markdown headings receive stable linkable IDs and long posts get a generated
table of contents. For editorial figures, use an image title as the visible
caption:

```md
![Concise alternative text](/infographics/example.png "Visible figure caption")
```

Keep complex-image `alt` text concise and put an equivalent diagram summary in
the surrounding prose. If `-640.webp` and `-1200.webp` siblings exist beside an
image, the generator emits a responsive `srcset`; otherwise it safely uses the
source asset.

## Run

Anything that serves a directory works:

```sh
python3 -m http.server 4321
```

Then open <http://localhost:4321>.

Interaction checks (no additional dependencies):

```sh
node scripts/check-mechanism.mjs
node scripts/check-markets.mjs
```

## Deploy

Upload the directory as-is to any static host (Cloudflare Pages, Netlify,
S3+CDN, nginx), **excluding `brand/`** — see "Brand assets". Three things to
set before going live:

1. `<link rel="canonical">` and `og:image` in `index.html` point at
   `https://polaris.finance/` — adjust both if the site ships on another
   domain. `og:image` is a render of the hero's own sky; re-capture it after
   any hero change (1200×630, nav and cue hidden).
2. Serve `assets/` with a long `Cache-Control`; `index.html` should be
   short-lived or revalidated.
3. Exclude `brand/` from the upload. It is a checkout of the private visual
   kit and ships Season Mix as a *TRIAL* cut, so publishing it would expose
   font files the licence may not permit us to distribute. Nothing in the
   deployed site references it.

Fonts are self-hosted: Hedvig Letters Serif and Inter ship as subset woff2
files in `assets/fonts/` and are preloaded from `index.html`. No third-party
font origin is contacted at runtime.

## Brand assets

The site's own visual system lives in `DESIGN.md`. Standalone branded imagery
— slides, social graphics, diagrams, infographics, OG cards — is governed
instead by the Polaris Visual Kit, pinned as a submodule at `brand/`:

```sh
git submodule update --init brand      # after cloning (private repo; needs access)
git submodule update --remote brand    # take a newer kit version
npm run brand                          # regenerate assets/brand/tokens.css
npm run brand -- --check               # fail if the generated file is stale
```

`npm run brand` projects `brand/polaris-brand-tokens.json` into
`assets/brand/tokens.css` as `--pol-*` custom properties plus one class per
canonical type role, so a slide or diagram never carries a hand-typed hex or
font size. The output is committed and content-addressed against the source
JSON: bumping the submodule to a version with different token values makes
`--check` fail until it is regenerated and reviewed.

The kit's palette and display face are intentionally not the website's. See
`AGENTS.md` for the boundary — the landing page is not to be repaletted to kit
tokens without a designer decision and a Season Mix production licence.

## Design notes

The page is one continuous field rather than a stack of sections: `#field` is a
fixed canvas behind the whole document, and every section is transparent over
it. Sections get presence from a coloured glow keyed to their subject, not from
a change of background.

The hero draws the actual celestial phenomenon the protocol is named for — the
sky wheels about the pole and Polaris alone holds station. Every star is a real
one: the HYG catalogue within 55° of the celestial pole (951 stars, epoch
J2026.5), opened at its true orientation for the visitor's moment via sidereal
time, then time-lapsed forward. The page can be checked against the sky
outside. Star data is CC BY-SA 4.0 (HYG database, Astronomy Nexus) — keep the
notice in `stars-data.js`.

Where WebGL2 exists (`hero-gl.js`, ~95% of browsers) each star is an analytic
instanced arc with real bloom on the bright heads, so the long exposure is
whole on the very first frame and stretches visibly when the page is flung.
Otherwise `app.js` falls back to Canvas2D: trails come from never clearing
`#heroSky` — a wash of near-transparent background lands every 8th frame (an
every-frame sub-1% wash stalls in 8-bit and smears), and the exposure is
pre-rolled at build so it exists from first paint there too. `#heroFore` is
cleared every frame, which keeps the mark and asset bodies crisp. Under
reduced motion both paths render one still long-exposure photograph.

Numbers on the floor chart are deliberately absent. Polaris is on a public
testnet, so any figure would be invented; the chart is a diagram of the ratchet
mechanism and is labelled *Illustrative*.

The floor chart introduces the mechanism, followed by a five-step fee journey
at `#flows`: collect pETH, burn at the floor, release ETH, buy new pETH, and
distribute rewards. Playback is finite and user-triggered, with pause, replay,
and direct step selection. Reduced motion uses manual steps.

The reserve explorer presents USDp, GOLDp, and permissionless market creation;
POLAR, fpETH, and vpETH are always visible beneath it. With no JavaScript, all
market and fee explanations remain readable. Reading copy is never gated by
scroll position. The cream surface holds documented protocol properties, and
`#start` provides the guided testnet path. Its Mint screenshot comes from the
canonical docs and is labeled as an example, not live balances or rates.

## Accessibility

Audited with axe-core against WCAG 2.2 AA at 1440 / 1024 / 390 — no violations.
Colour steps in `styles.css` are chosen so even `--ink-4` clears 4.5:1 on the
lightest surface. `prefers-reduced-motion` renders every scene as a static
frame and disables scroll effects; the page is fully legible without JS via the
`<noscript>` block.
