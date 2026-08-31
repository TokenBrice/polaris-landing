# Design System

## Scope

This file governs the **web surface**: `index.html`, `styles.css`, `blog.css`,
`app.js`, `hero-gl.js` and the generated blog. It is fluid, motion-bearing and
responsive, and it is not the system used for standalone branded imagery.

Slides, social graphics, diagrams, infographics and OG cards are governed by
the Polaris Visual Kit in `brand/` — a different palette and display face by
design. See `AGENTS.md` for the split and `brand/AGENTS.md` for those rules.

## Overview

Polaris is a celestial mechanism brand: a fixed point that makes a moving financial system legible. The publication uses a two-material system called **Night Field → Evidence Paper**. Discovery, thesis, and identity live on the dark field; sustained reading and proof live on a solid starlight surface.

The interface should feel precise, consequential, and technically calm. It must not resemble generic crypto neon, glass-card fintech, or the saturated editorial-minimal pattern of tiny tracked labels, ornamental rules, synthetic italics, and imagery-free whitespace.

## Theme

### Night Field

- Base: `#08090c`
- Secondary night: `#0e0f13`
- Raised surfaces: `#131418`, `#16171b`, `#1b1c22`
- Primary starlight: `#f2ebdb`
- Bright starlight: `#faf6ee`
- Use for navigation, archive, article proposition/header, and cover-art stages.
- Depth comes from stepped surfaces, real cover art, restrained star/orbit motifs, and scale—not glass cards or broad shadows.

### Evidence Paper

- Surface: `#ece5d5`
- Ink: `#08090c`
- Muted ink should be an explicit dark tint with at least WCAG AA contrast.
- Use for the article reading body, contents rail, tables, captions, footnotes, and related-reading conclusion.
- This surface is not a generic warm editorial background. It is the physical starlight material already established by the landing page and appears only when the narrative moves from proposition to evidence.

### Semantic Accents

Use protocol colors sparingly and only when the subject is named or encoded:

- pETH: `#c540b5`
- USDp: `#dbc99a`
- GOLDp: `#d4a94e`
- POLAR: `#f0d050`
- fpETH: `#2dc4c0`
- vpETH: `#e26830`

Never use color as the only label. Pair accents with visible text and preserve contrast.

## Typography

- Display: `Hedvig Letters Serif`, normal roman. Use for publication title, article H1, H2, and consequential titles.
- Reading/UI: `Inter`. Reading-measure prose and controls use 400–500. Lead-scale
  type (`.hero__lead`, `.section__cap`, `.chart__cap`) retains weight 300 as a
  deliberate light-on-dark gesture; see "Weight register" in `AGENTS.md`, which
  this reconciles. Use for prose, metadata, navigation, captions, tables, and controls.
- Do not synthesize italic as a display gesture. Emphasis in prose may use a real italic asset when available; otherwise prefer roman emphasis through wording and weight.
- Article H1: `clamp(3rem, 6vw, 4.75rem)`, line-height around `1.02–1.08`, letter-spacing no tighter than `-0.03em`.
- Deck: `1.25–1.375rem`, weight 400, line-height around `1.5–1.6`.
- Body: `1.125rem` desktop and `1.0625rem` compact, weight 400, line-height around `1.7`, measure `62–68ch`.
- H2: `clamp(2.125rem, 4vw, 2.625rem)`; H3 `1.5625–1.875rem`; H4 `1.1875–1.3125rem`.
- Metadata: `0.8125–0.875rem` (`--t-micro` is `0.8125rem`); do not shrink important context into 11px microtype.
- Balance H1–H3 and use pretty wrapping for long prose.

## Layout

- Global maximum stage: `1280px` with fluid project gutters.
- Archive: 12-column composition. One 7/5 featured story, a genuine ordered primer path, then substantial chronological rows. Avoid identical card grids.
- Article header: dark 12-column composition with copy and cover art at comparable consequence.
- Article reading surface: sticky contents rail plus a `62–68ch` prose column. Figures may break out to approximately `900–1040px`.
- Use a 4px-derived spacing rhythm. Tight groups use 8–16px; section changes use 48–96px; large narrative boundaries may exceed that when they carry meaning.
- Image corners top out at 12px. Text groups and editorial rows generally need no card container.

## Components

### Publication Masthead

Carries the publication name, one-sentence purpose, and visible RSS action. It never uses an ornamental `BLOG` eyebrow.

### Featured Story

Uses real cover art at lead scale, plus topic, date, reading time, title, deck, and a clear link. The entire composition must remain understandable without hover.

### Primer Path

An ordered three-step reading sequence: Why Polaris? → The Bonding Curve → Polaris Mints Anything. Numbers are permitted because the order is meaningful.

### Archive Row

Uses a substantial cover, useful metadata, title, and concise deck. It is separated through rhythm and hairlines rather than a repeated floating card treatment.

### Article Header

Includes semantic breadcrumbs, topic, one H1, deck, author, published/updated date, reading time, and the real cover.

### Contents

Sticky rail on wide screens; native `details/summary` on compact screens. Heading targets clear the fixed navigation. The article stays fully readable without JavaScript.

### Figures

Use `figure`, a full-resolution asset link, an intrinsically sized responsive image, and `figcaption`. Complex diagrams receive concise alt text plus an equivalent visible description where needed.

### Tables

Use captions/nearby context and a named overflow wrapper when horizontal scrolling is necessary. Only actual scroll regions become focusable, with a visible compact-screen affordance.

### Article Ending

Provides meaningful continuation: previous/next or related research, RSS/social subscription, and a documentation action tied to the article's subject.

## Motion

- One restrained archive/article opening sequence is acceptable, but content is visible by default.
- Hover may increase artwork luminance slightly and move an arrow by 1–2px.
- A one-pixel reading progress line may use CSS scroll-driven animation as progressive enhancement.
- Restrained repeated section fade-ups and the scroll-scrubbed mechanism diagram are deliberate landing-page exceptions; content remains visible by default.
- No bounce, elastic easing, or scroll-gated prose.
- Respect `prefers-reduced-motion` and keep navigation usable during every transition.

## Responsive Behavior

- Test at 320, 390, 768, 1024, and 1440px.
- Archive feature and article header stack into a clear single column rather than shrinking side-by-side layouts.
- Primer remains an ordered path but reflows vertically.
- Contents becomes native disclosure on compact screens.
- Figures use the available viewport width without page-level horizontal overflow; tables retain contained horizontal scrolling when meaning requires it.
- Interactive targets provide at least a 44px comfortable hit area.

## Accessibility

- WCAG 2.2 AA contrast and reflow.
- Semantic landmarks, one H1, ordered heading structure, skip link, breadcrumbs, visible focus, and stable fragment targets.
- Full keyboard path and usable 200% zoom/text-spacing overrides.
- Complex-image alternatives, reduced-motion handling, forced-colors resilience, and a no-JavaScript reading baseline.
