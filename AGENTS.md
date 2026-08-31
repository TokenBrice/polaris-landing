# AGENTS.md — Polaris landing page

Two visual systems meet in this repository. Pick the one that governs the
artifact you are touching, and read its rules **before** making a visual
change.

| You are changing | Authority | Read first |
|---|---|---|
| `index.html`, `styles.css`, `blog.css`, `app.js`, `hero-gl.js`, `blog/`, `content/` — the site itself | this repository's web design system | `DESIGN.md` |
| A slide, social graphic, diagram, infographic, OG card, or any other standalone branded image | **Polaris Visual Kit** (`brand/`, pinned submodule) | `brand/AGENTS.md`, then `brand/polaris-visual-language.md` and `brand/polaris-brand-tokens.json` |

For anything in the second row the kit is binding: use only its tokens, type
roles, weights and grid, and run its preflight checklist before delivering.
Do not restate its values here or anywhere else in this repository — point at
the kit and pull the latest version instead.

## The two systems are not interchangeable

This split is deliberate and designer-confirmed. The kit is a 1920×1080
slide/social/diagram contract: it fixes pixel type roles to that canvas and
defines no responsive behaviour, fluid type, motion or breakpoints. The
landing page is fluid across 320–1440 with scroll-driven scenes and a WebGL
sky. The kit was not authored for it, and the two share **no** tokens:

| | kit (`brand/`) | web surface (`DESIGN.md`) |
|---|---|---|
| Dark surface | `BG • Dark Night` `#00061A` | `--abyss` `#08090c` |
| Light surface | `BG • Yacht` `#F9FCFE` | `--star` `#f2ebdb`, slab `#ece5d5` |
| Display face | Season Mix-TRIAL | Hedvig Letters Serif |
| Weights | Regular + Bold only | 300–500 (see "Weight register" below) |
| Accents | Shine, Blue, 7 Utility colors | 7 protocol asset colors |

Therefore, when working on the site:

- **Do not** repalette it to kit tokens, swap Hedvig Letters Serif for Season
  Mix, drop `font-weight: 300`, or remove the protocol accent colors
  (`--peth`, `--usdp`, `--goldp`, `--polar`, `--fpeth`, `--vpeth`,
  `--chfp`). Those
  accents carry meaning in the charts and in `hero-gl.js`.
- That change is a full rebrand, is out of scope, and is additionally blocked
  on a Season Mix production licence.
- If a task looks like it requires it, stop and flag the conflict rather than
  half-applying either system.

### Weight register

`AGENTS.md` and `DESIGN.md` used to disagree here: this table said the web
surface runs 300–500, while `DESIGN.md` said "Reading/UI: Inter, weights
400–500". Resolved 2026-08-31 by splitting the register rather than letting
either document win outright:

- **Reading-measure prose runs 400.** `body` is `font-weight: 400`. At
  `--t-body` over `--ink-2` on `--abyss`, 300 rendered visibly fragile.
- **Lead-scale type keeps 300.** `.hero__lead`, `.section__cap` and
  `.chart__cap` stay at 300, because at `--t-lead` (1.05–1.375rem) the light
  weight is a deliberate light-on-dark gesture, not a legibility cost.

So the 300 register is still live and still protected — the `@font-face`
range must remain `300 500`, and dropping 300 wholesale is still the rebrand
this section forbids. Changing either value requires updating both documents.

## Working with the brand submodule

`brand/` is a pinned, read-only checkout of the private
`alexanderkrasnov/polaris-visual-kit`.

```sh
git submodule update --init brand      # after cloning
git submodule update --remote brand    # take a newer kit version
npm run brand                          # regenerate assets/brand/tokens.css
```

- **Never edit files inside `brand/`.** It is a source of truth, not a fork.
  Changes to the system go upstream, then the pin is bumped here.
- **Never deploy `brand/`.** It ships Season Mix as a *TRIAL* cut; publishing
  the font files is a licence exposure. Exclude the directory from any upload
  (see README "Deploy").
- `assets/brand/tokens.css` is generated from the kit's JSON — do not edit it
  by hand. `npm run brand -- --check` fails when it is stale, which is how a
  submodule bump that changes token values gets caught.
- `tokens.css` is an authoring aid for brand assets rendered or exported
  locally. It is never linked from a deployed page.
- If Season Mix is missing, report it. Do not substitute another display font.
