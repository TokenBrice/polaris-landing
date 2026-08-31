# Polaris landing — the road to wow

Consolidated from five independent reviews (Opus·design, Opus·systems, GPT‑5.6‑Sol,
GPT‑5.6‑Luna, Grok, Claude Fable) plus first-hand inspection of the rendered page.
Every claim marked **[verified]** was checked against the source or the live render
at the time of writing, not taken from a reviewer. **Those line numbers and values
describe the pre-implementation state and are now historical** — Phase 0 in
particular documents defects that have since been fixed. For current behaviour read
"As built" below, which supersedes any conflict.

---

## Verdict in one sentence

The page has spent all its craft proving that Polaris *looks* immovable, and none
of it letting a visitor **try to move it** — so the next phase is to convert the
site's aesthetic of precision into testimony: let the visitor reach for the floor
and be refused, make the invariants name what enforces them and what can still go
wrong, and let the empty "Yours" slot actually accept a name.

---

## As built — 2026-08-31

This plan was written before implementation and is kept for its reasoning. Where
it and the code now disagree, **the code is right and this section is the record.**
Review provenance, stated precisely: a first post-implementation round ran one
Opus design review, one Grok skeptic review, one Grok adherence audit, a Codex
mechanical sweep, and — after the Opus systems reviewer exceeded its runtime
ceiling twice — a Codex systems review substituted in its place. That round found
three P1 bugs, all since fixed. Those fixes, the `.risks` block and the clause
citation postdate it, so a second round of two Opus and two Grok reviewers ran over
the delta; their findings are folded in below.

**Superseded by the user, mid-implementation — not drift:**

- The hero `.hero__facts` floor/premium chip pair and the `.sky__credit` caption
  line were deleted outright as dead weight, and the **six-orb orbital
  constellation was restored as the hero subject**. This overrides the cut list's
  "quiet the glossy hero orbs" (which 5/5 reviewers had wanted) and 2.3's hero
  caption. The floor/premium argument now lives only in §02's defuse ledger; the
  HYG credit moved to the footer, where the licence is satisfied anyway.
- A new `.fan` diagram was added to vector 2 — an inline `#ethmark` Ethereum mark
  at the base, pETH/fpETH/vpETH marks at the endpoints. Not in this plan at all.
  A `.fan__cap` names what it shows so it cannot be misread as the stablecoin
  roster it deliberately does not draw.

**Corrected against the plan's own text:**

- **2.1 is not what this document originally proposed.** The high-water floor was
  rejected as unsound; see 2.1 for the full argument. What shipped is the refusal
  handle in §04. The floor there is *absolutely immovable* — `--pull` translates
  the handle only. An earlier build fed `--pull` into the floor's `bottom`, which
  *raised* it; that was the exact inverse of the gesture and is fixed.
- **2.2 ships specifications, not commands.** Per-clause `cast` lines, addresses
  and bytecode hashes are deliberately absent: `cast code` cannot distinguish a
  proxy from an implementation, absent selectors do not prove absent authority,
  Sepolia bytecode says nothing about mainnet, and this repo has no address or ABI
  manifest. §04 cites docs specifications and states "Sepolia testnet only. No
  published audit." The Phase-4 deck row "Don't take our word for it. Run this."
  is therefore **withdrawn** — the shipped deck names the specification instead.
- **A "What can still go wrong" block was added to §04** (`.risks`), which
  this plan never asked for. `PRODUCT.md` names treasury and risk teams in the
  audience; six invariants with no failure modes beside them read as a brochure.
  It ships **five items**, cut from six: the audit-and-testnet item duplicated
  `.laws__status` immediately below it, and a separate lede paragraph was removed
  as a fourth text register for something two of the items already say. Now:
  premium to zero · immutability cuts both ways · oracle replacement is a trust
  assumption · clause vi is narrower than it sounds · a floor is a price, not a
  promise about depth.
  A reviewer pushed for blunter phrasing plus a seventh curve/routing item; that
  was applied and then **reverted**, because it asserted specific mechanics this
  repo does not document (stewards moving any price, exits gapping through thin
  liquidity, routing and oracle lag stranding flow). The standing rule: a failure
  mode that follows logically from a stated invariant may be asserted; a specific
  market or liquidation mechanic may not. Where the honest answer is "this page
  does not answer that", it says so and links the specification.
- **The refusal handle cites exactly one clause.** `freeze` → iii, because clause
  iii says "Assets cannot be frozen" verbatim. **`lower`, `collateral`,
  `liquidation` and `burn` cite nothing**, and that lone surviving citation is the
  point: the contrast shows which claim is actually printed. Each was withdrawn on
  the same test. Clauses i ("no admin privileges") and ii ("immutable") rule out a
  privileged actor and rule out the code changing, which does not establish that no
  *public* path can lower the floor. No clause states the collateral set is closed.
  No clause places liquidation logic inside the core. No invariant enforces a
  permitted operation. Every refusal's copy was rewritten to match: "no callable
  path", "out of bounds under the deployed core" and "fixed in the immutable core"
  were all claims about deployed bytecode that nothing here supports. What each now
  says is absence — the parameter is not among the levers the stewardship
  specification enumerates — plus, where relevant, that the page offers no
  deployment-specific proof. The no-JS `.attempt__table` carries identical status.
  One tempting shortcut was rejected: restoring the deleted "Stewards cannot add
  collateral…" copy to serve as the source would have cited this page to itself.
- **The simulation is now labelled where it is read.** "A rules simulation,
  labelled as one" was true only of the source comments for most of this build,
  while the burn result spoke in the past indicative — "the Fee Router burned
  collected pETH" — as though a chain call had happened. There is no chain call.
  A visible `.attempt__sim` line now states that nothing on the page reads or
  writes chain state, and the burn result is conditional: it describes what the
  protocol does and says plainly that no pETH was burned here.
- **§04 was cut, not just added to.** The `.stewardship` two-column
  "Stewards cannot / Stewards can" ledger became a single bounded-policy
  paragraph: the "cannot" half said what the refusal handle demonstrates and
  clauses i–iv restate. `.laws` was also rebuilt after clauses i and iii were
  twice destroyed during editing; all six now appear exactly once, i–vi in order.
- **The AGENTS.md/DESIGN.md weight conflict was resolved, not ignored.** Reading
  prose runs 400; lead-scale type keeps 300. Recorded in both documents under
  "Weight register". The `@font-face` range still includes 300 and 300 is still used.
- **0.1's verification criterion was unwritable as stated** ("no orb enters the
  `.hero__facts` box") because that element no longer exists. The corridor is now
  measured from `.hero__actions` and `.sky__proof-row`, and clearance is enforced
  on `rx` plus a two-sided `glare` term — `ry` is deliberately shallow, so the
  vertical axis cannot carry the exclusion. `glare` measures distance to the
  **fixed mark** including the live pointer offset —
  `Math.hypot(b.x + ox, b.y + oy)` — because bodies paint at `(cx+ox+b.x,
  cy+oy+b.y)` while the mark stays at `(cx, cy)`; measuring in plane-local space
  let parallax push a body inside the exclusion radius while it stayed lit.
- **Smaller corrections from the second round:** metadata tracking retuned for
  13px across ~11 selectors (it had been set for 11px); forced-colors now targets
  `.attempt__well`'s `::before`/`::after` (the element is borderless) and
  `.laws li` rather than `.laws`; `.laws li:nth-child(2)` drops its top rule in
  the one-column layout to avoid a doubled seam; a new
  `@media (max-width: 360px)` hides the nav Blog link, which was pushing the
  Documentation pill past the right edge at 320; `.vector--usdp`'s accent
  variable was removed as inert once vector 2 switched to `.fan`.

**Not done, and honestly so:**

- Section eyebrows still arrive identically ("Why Polaris / Floor price / One
  reserve / Invariants"). Phase 3 wanted them varied; left alone.
- The constellation's orb bloom was not cut. The cut list wanted it quieted; the
  user's restoration of the orbs as the hero subject made that call ambiguous, so
  it stands.
- `blog.css` still carries 0.75rem metadata, below the `DESIGN.md` floor. Untouched
  this pass — it is the blog surface, not the landing page, and pre-existed.

## The signal: what five reviewers found independently

Convergence across models that never saw each other's output is the strongest
evidence in this document.

| Finding | Who found it |
|---|---|
| The page asserts falsifiable claims and never lets you falsify them; §04 Invariants is maximum claim / minimum evidence | all five |
| Quiet or cut the glossy token orbs in the hero — they read as coin clip-art on an astronomical surface | Design, Systems, Sol, Luna, Fable |
| The visitor's own gesture should fail to lower the floor | Design, Fable — independently, as their single strongest idea. **Adopted in altered form: their mechanism was unsound — see 2.1.** |
| The empty "Yours" node is the page's most radical claim rendered as its least: make it accept input | Sol, Fable |
| Hero facts duplicate §04 verbatim; one of the two must go | Grok, Sol, Luna |
| `.strata` is proportional-to-the-data and imperceptible — invisible craft | Design, Systems, Fable |
| No contract addresses, no audit status, no bytecode hash, no risk section | Grok, Sol, Luna, Fable |
| Do **not** put testnet TVL/APR anywhere near the hero | Grok, Sol, Luna, Systems |

Two findings each came from exactly one reviewer and are among the most valuable:

- **Grok:** *"floor price only rises" is the OlympusDAO backing-price pitch with better
  typography.* The page repeats that chant in six places and never once distinguishes
  itself from it. This is the single cheapest, highest-leverage fix on the list.
- **Opus·systems:** `stars-data.js` already exports `NAMED` — Polaris plus all seven
  Big Dipper stars — and nothing uses it **[verified]**. The proof of the hero's
  rigour is already in the bundle, unspent.

---

## Phase 0 — debt that must clear before any new spectacle

These are defects and compliance gaps, all verified. They are cheap and they block
credibility.

**0.1 · Hero bodies trespass on the proof row.** `initHero()`'s `guard` is derived
only from `.hero__actions.bottom` and fades bodies rising *above* the CTA row; there
is no lower bound **[verified: app.js:244-247, 497]**. The inner orbit's minor axis
puts bodies at canvas y ≈ 682 while `.hero__facts` occupies 676–749 at 1440×900
**[verified by measurement]**. The `--polar` orb sits on the words "No admin
privileges" at 1440 and on "Only rises" at 390. Fix: derive a corridor from both
`.hero__actions.bottom` and `.hero__facts.top`, fade outside both edges.

**0.2 · The page violates its own design system in two systematic ways.**
- `body { font-weight: 300 }` **[verified: styles.css:95]** vs `DESIGN.md`
  "Reading/UI: Inter, weights 400–500". At `--ink-2` (0.72α) on `#08090c` the prose
  is visibly fragile. Move body to 400.
- `--t-micro: 0.6875rem` = 11px **[verified: styles.css:76]**, used in nine places
  (`.fact dt`, `.chart__key`, `.chart__events`, `.constel__core em`, `.node__meta`,
  `.flowd__tag`, `.flowd__list`, `.laws__n`, `.closing__note`) vs `DESIGN.md`
  "Metadata: 0.8125–0.875rem; do not shrink important context into 11px microtype"
  — *and* `PRODUCT.md`'s anti-reference "tiny tracked uppercase kickers". Raise to
  0.8125rem; `.node__meta` at 11px uppercase in `--ink-4` (0.58α) is the worst case.

**0.3 · HYG attribution is missing from the rendered page.** `stars-data.js`'s own
licence notice requires the credit *"star data: HYG database (Astronomy Nexus),
CC BY-SA 4.0"* **on the page**; it appears only in a source comment and `README.md`
**[verified]**. Add it to the footer. This is a licence obligation, not polish — and
it doubles as evidence (see 2.3).

**0.4 · The sky's honesty claim expires seconds after load.** `SPIN = 0.038 rad/s`
is ~520× sidereal **[verified: app.js:189]**, so the source comment's "at any
instant the Big Dipper…" and `app.js:257`'s "at its true orientation for this very
moment" are true only at first paint. Either say "opened at true sidereal time, then
time-lapsed" everywhere, or ship the freeze in 2.3. A verifiability-thesis page
cannot carry an unfalsifiable claim about its own hero.

**0.5 · Hash targets land under the fixed nav.** Only `#flows` has
`scroll-margin-top` **[verified: styles.css:767]**; `#why`, `#floor`, `#reserve`,
`#invariants` do not, and the nav is 82px **[verified]**.

**0.6 · The revenue fork misstates the mechanism.** `.flowd` pools all four revenue
sources into one node, puts "Bounded stewardship" on the single junction, then forks
to floor and yield — implying stewards may route pETH fees to yield. The prose
directly beneath says the opposite. Render two enforced lanes: *three pETH fee
sources → Fee Router → floor* and *pAsset minter interest → Stability Pools / Earn
Vaults / vePOLAR*, with "bounded stewardship" beside only the weights it can touch.
Zero JS. Correctness is the spectacle here.

**0.7 · `.strata` is data rendered at 0.4% alpha.** Top layers compute to
`rgba(8,9,12,0.004)`, deepest to `0.106`, across a 108px strip **[verified by
computed style]**. The single best engineering conceit on the page — band thickness
*is* each burn's step from the same `FLOOR` array — is imperceptible. Either connect
it to the burns (2.2) or delete the claim-to-data theatre.

**0.8 · `.flowd__tag` "Protocol revenue" scrolls under the fixed nav**, orphaning
the fork **[verified in `d-02700.png`]**.

---

## Phase 1 — the narrative turn: relocate the inversion, defuse the ghost

Two structural moves. Neither needs a new canvas. Together they change what the page
*is*.

### 1.1 · Move Evidence Paper from §02 Revenue to §04 Invariants

`DESIGN.md`: *"Discovery, thesis, and identity live on the dark field; sustained
reading and proof live on a solid starlight surface."* Revenue routing is mechanism.
The invariants are the proof. The cream slab is currently spent on the wrong claim,
which is why it reads as a stray light band rather than a destination — its size is
fine, its *placement* is wrong.

New arc: **night (discovery) → night (mechanism) → paper (constitution) → night
(resolve)**. Beginning, turn, ending. The revenue block becomes a compact dark
transition beneath the chart, carrying the two-lane correction from 0.6.

Recompose §04 as one hairline-ruled ledger on `#ece5d5`: oversized roman clause
numerals in the margin, claim in Hedvig at real scale, and a third **"Enforced by"**
column. That column is the whole point — see 1.2 and 2.1.

### 1.2 · Kill the Olympus inheritance, explicitly

Grok's finding, and it is correct: to anyone who was around in 2021, "the floor only
rises" *is* the OHM backing-price pitch. The page says it in the hero lead, the first
fact chip, the §02 title, the figcaption, and `fpETH · steadily rising` — and never
once distinguishes itself. Right now the page inherits that stink for free.

The differentiator already exists in the protocol and is nowhere on the page: **pETH
decomposes into `fpETH` (the ETH floor residual) and `vpETH` (the market premium),
and the premium can go to zero.** A rebase protocol cannot say that. Polaris can.

Add, as a two-column ledger in the existing `.stewardship` visual language,
immediately after the §02 headline:

> **What people hear** — treasury RFV · governance can revise backing · the floor is a vibe
> **What the contracts do** — an immutable two-way bonding curve · the floor is the ETH
> residual after burns at the curve · stewards cannot reach the curve, the collateral
> set, or liquidations

and one line, set as a real display gesture rather than body copy:

> **Polaris does not rebase. The premium can go to zero. The floor is residual ETH.**

Cost: half a day of copy plus existing CSS. This is the highest ratio of credibility
to effort on the entire list.

---

## Phase 2 — the four things that only work if you are actually there

Ranked by wow-per-day.

### 2.1 · The refusal handle — `#invariants` · 2–3 days · **flagship**

Two reviewers independently nominated "the visitor's gesture must fail to lower the
floor" as their single strongest idea. The intent is right and it is still the best
wow-per-day item on the list. **The mechanism they proposed is unsound and must not
be built.**

#### Why the original proposal fails

Both proposed holding the drawn floor at `max(progress)` while the market retraces.
The chart cannot express that without lying, because its x-axis *is* series time:

- `buildPaths()` caches `floorPath` as `floorY[i] → (X(i), Y(floorY[i]))` for all
  340 points **[verified: app.js:918-930]**.
- `draw()` renders market, floor and area fill through **one** clip,
  `0..X(end)+0.75`, with `end = round(progress * (N-1))`
  **[verified: app.js:962, 980-996]**.

So a high-water floor requires either a wider clip for the floor alone — drawing
floor at x-coordinates to the *right* of the market head, i.e. floor in the market's
future — or a separate held-floor path, in which case floor height at `x(i)` no
longer equals `floorY[i]`. The second is the failure mode precisely: a higher floor
shown at an earlier x-coordinate while the burn that caused it is gone, since markers
are gated `b.i > end` **[verified: app.js:1003, 1215]**. That would break the page's
best conceit — chart and strata are provably the same `FLOOR` array — invalidate
2.5's index-matched linkage, and contradict both `#chartDesc` and the noscript SVG,
which draw the honest series.

And the premise was overstated. **Scrubbing a time axis backward is reading history,
not issuing an operation.** Nobody believes scrolling up un-burns a fee, any more
than scrolling left on a price chart alters the past. Fable pre-empted the objection
— "purists may object that rewinding time should rewind everything" — and the purists
were right. There is no contradiction to fix in the chart.

#### What to build instead

Keep `#floor` an honest, fully reversible history. Give irreversibility its own
surface, where the gesture genuinely *is* an operation — and put it in **§04, on the
relocated cream slab (1.1)**, because that is where "immutable" is claimed, so that
is where "try it" belongs.

A small dedicated state machine, explicitly labelled as one — **no time axis, so no
history to contradict**:

- **A floor line with a drag handle.** Grab it, pull down. It does not go. It resists,
  then settles back, and resolves to the deployed reality: *"no callable path in the
  core."* Because pulling a handle is an attempted operation, the refusal is literally
  true — this is the one place the page can say it without qualification.
- **One permitted operation.** "Burn an eligible fee at the floor" adds a step. The
  undo affordance is present and **disabled**, with the reason stated. Sol and Luna
  both proposed exactly this; it is the positive half of the same gesture.
- The line the visitor earns, on first failed pull: *"You can't. Neither can we."*

This is impossible to screenshot by construction, and it answers "why believe a
schematic" better than the original did — not because the diagram refuses you, but
because the *rules* do.

Implementation: new self-contained scene, ~120–160 lines of SVG/DOM plus CSS. Pointer,
keyboard (arrow keys attempt the same operation) and touch paths; `aria-live` for each
resolution. Reduced motion resolves instantly with no resistance animation. No-JS
baseline is the static capability matrix from 2.2. `initFloor()`, `pacedProgress` and
the `FLOOR` array are **not touched**.

This merges with 2.2's adversarial lab — they were two descriptions of one feature,
and building them together is both cheaper and stronger.

#### What survives unchanged from the original

Narrate `FLOOR.checks` in `#floor`. Those computed episodes — the market comes down
to the floor and the floor holds — are honest history, already in the data, and
currently unlabelled **[verified: app.js:774-789]**: *"floor checked — held."* That is
the best untold story in the existing chart and it costs a caption.

Dropped: the "previous floor" ghost (at full scrub `max(floorY)` is just the final
floor — trivial, or it spoils the reveal), and the caption *"The market rewinds. The
floor doesn't."* — a fine line that on a history chart would be describing a lie.

### 2.2 · The invariants become an audit surface — `#invariants` · 2 days + protocol input · **the researcher's screenshot**

The "Enforced by" column from 1.1, filled in. For each of the six clauses: the Sepolia
deployment address, verified-source link, proxy/admin status, deployed bytecode hash,
and — the part nobody in this space ships — **the one-line command that would falsify
the claim**:

> iii · Assets cannot be frozen.
> `cast code 0x… --rpc-url sepolia` · no proxy, no admin selector · Sourcify ↗

Headline the section *"Don't take our word for it. Run this."*

It is pure static HTML: zero dependencies, no-JS complete, forced-colors untouched,
survives an RPC outage because there is no RPC. The honesty cost is near zero because
these are *structural* facts — bytecode, absence of an admin selector — true on
testnet exactly as they will be true on mainnet, unlike TVL or APR, which must never
appear. Print the two things the page currently omits and a researcher immediately
looks for: **"Sepolia testnet only. No published audit."** Volunteering that is what
buys the rest.

Optional enhancement, later: a per-clause "verify in browser" button doing one
`eth_call` against a public Sepolia RPC and rendering the raw return. Fails closed to
the printed command, so nothing is lost.

The adversarial framing both GPT reviewers proposed is **2.1** — same feature, and it
forms this section's interactive top: the refusal handle plus three more attempted
actions (*freeze collateral · add a collateral type · rewrite liquidation logic*),
each resolving against the boundary diagram to a precise result, and each citing the
"Enforced by" row directly beneath it. Static capability matrix as the no-JS baseline.
Never label it an audit.

### 2.3 · Prove the sky is real — hero · 1 day

Two halves, both cheap, and together they turn the most expensive thing in the
codebase from decoration into evidence.

**The caption** (15 minutes, and it discharges 0.3 and 0.4 at the same time): one
line in the `.chart__note` style, bottom corner of the hero —

> The northern sky, drawn from the HYG catalogue at today's sidereal time, then
> time-lapsed. Come back tomorrow; only Polaris will be where you left it.

Unlabelled rigour is decoration. Labelled, it makes the page literally different on
every visit — the cheapest "impossible to screenshot" property available.

**Proof mode** (the rest): a quiet control beside the walkthrough link. On activation,
draw the seven Dipper segments and their names on `heroFore` from the unused
`CAT.NAMED` **[verified present, verified unused]**, and hold the sky at
`CAT.currentPhase(new Date(), 0)` — the true orientation for this instant — instead of
the 520× time-lapse. The visitor can now walk outside and check. ~60–90 JS lines, no
WebGL change, keyboard-activated, reduced motion gets the still.

### 2.4 · The "Yours" slot accepts a name — `#reserve` · 2–3 days

Two reviewers independently: the page's most expansive claim — permissionless
issuance — is currently a dashed circle labelled "Yours", and on mobile it arrives
*last*, after the visitor has scrolled past POLAR, vpETH and fpETH.

Make it a real `<input>`: "Name a pAsset." Type `EUR` and the constellation admits
**EURp** — a ring orb with no fill (the six protocol accents stay reserved for real
assets), ticker set in Hedvig, a measured thread to pETH, metadata *"overcollateralized
by pETH · issuer: you"*. Then unfold what a market requires: oracle, collateral
position, liquidation rules, Stability Pool.

Austere. One input, no confetti. Label it **illustrative assembly, not deployment**,
visibly. The visitor stops reading Polaris's taxonomy and briefly becomes an issuer —
and their asset cannot appear in anyone else's screenshot. The thread-measuring code
already exists in `initConstellation()`. No-JS keeps the current static link.

Also reorder mobile: pAssets first, pETH components and utility grouped separately,
the permissionless slot promoted — not buried at the end of a token parade.

Cheap companion (2 days): make the constellation *relational*. Focus or hover a
satellite → one thread from pETH thickens, unrelated bodies dim, and the centre
caption becomes the precise relationship. Focus equivalents for every hover;
current static constellation as the no-JS baseline.

### 2.5 · Close the chart↔strata loop — 1 day (paired with 0.7)

Give each `.strata` layer its burn type and index instead of discarding the metadata,
stamp each band with the same orb glyph as its burn, and let focus on a chart
mechanism light the matching sediment bands with their proportional step. The
shared-`FLOOR` architecture is currently a secret kept from the visitor; this is what
cashes it.

---

## Phase 3 — composition and typography

- **One type rupture.** The scale is disciplined and never audacious: hero tops at
  `4.75rem`, section titles at `3.5rem`, and the only `6rem` gesture is the closing
  CTA. Set an oversized Hedvig **⅓** in `#why` at ~9–11rem as a marginal anchor —
  a real datum (a third of all ETH is staked), not ornament. One rupture buys the
  whole even scale its authority.
- **Break `#why`'s symmetry.** It is two feature cards pretending to be an argument.
  One composition instead: the ⅓ owns the left margin, the centralized-liability
  premise starts one baseline lower, each answer crosses the gutter on its existing
  hairline. Three reveal beats (premises → answers → diagrams), not six identical
  fade-ups.
- **Ledger grid in `#invariants`.** `.stewardship__side` starts at `padding-left:
  1.5rem` while `.laws li > a` adds a `2.5rem` numeral column — four near-but-unequal
  left edges where there should be one.
- **Vary the section grammar.** Four eyebrows arriving identically ("Why Polaris /
  Floor price / One reserve / Invariants") flattens four genuinely different worlds
  into one landing-page template.
- **Compress `.status` on mobile.** It consumes the opening quarter of the viewport
  before the thesis begins: *"Sepolia testnet live · no monetary value · no mainnet
  claim."*

### Cut list (consolidated)

| Cut | Why | Reviewers |
|---|---|---|
| Glossy token bodies in the hero — keep pETH only, or drop the rest to distant points | Coin clip-art on an austere real-star sky; they also cause 0.1 | 5/5 |
| Orb bloom in the constellation; reveal full accent on focus | The 3D rendering is the breach, not the palette | Design, Systems |
| `.vector__cue` glow orbs in `#why` | The coloured ratchet and fan already identify the mechanisms | Design |
| Three of four hero fact chips | Verbatim duplicates of §04; unfalsifiable tablets without links | Grok, Sol, Luna |
| The 56px `.fact__spark` sparkline | Ornament at the edge of legibility — the exact gesture `PRODUCT.md` forbids | Fable |
| Blanket `data-reveal-delay` staggering | When everything staggers, nothing does. Keep it only where order means something (the constellation) | Fable, Design |
| `#flows` slab compressed ~25% and moved to dark | It spends a full material inversion on what the chart nearly established | Sol |

Held against Sol's advice: **keep** the two hand-drawn glyphs in `#why`. Sol argues
they pre-empt the chart and constellation reveals. True, but they are the only visual
in the section and the fix is to strengthen them into the crossing-hairline
composition above, not to leave `#why` as pure text between three canvas scenes.

---

## Phase 4 — copy

Reject the proposal to replace the hero H1 with a mechanism sentence. *"The one point
that doesn't move."* is the strongest asset on the page and a headline is not a spec.
Carry the mechanism in the lead instead, and defuse the Olympus association where the
floor claim is actually made (1.2).

| Location | Now | Replace with |
|---|---|---|
| Hero lead | Ethereum needs productive ETH demand beyond issuance-funded staking. Polaris makes pETH a yield-bearing reserve asset whose ETH-denominated floor only rises as Polaris is used. | Staking locks roughly a third of all ETH against issuance that is designed to bend down. Polaris turns raw ETH into pETH and burns collected protocol fees at its floor, so use — not issuance — raises the minimum ETH behind every pETH. The premium can go to zero. The floor cannot be voted down. |
| `#why` title | Two problems Ethereum cannot ignore. | Ethereum needs yield without issuance — and money without an issuer. |
| First answer | Polaris makes pETH a scalable ETH yield engine outside staking. | Protocol use — not issuance — raises pETH's ETH-denominated backing. |
| Second answer | Polaris lets trustless stablecoins scale from raw ETH. | Trustless stablecoins, scaled from raw ETH. |
| `#floor` title | The market breathes. The floor ratchets. | *keep* — with "Premium is market. Floor is residual." as the deck |
| Chart note | Mechanism schematic — not historical, simulated, or forecast data. | Illustrative mechanism. Values are invented — not history, not a simulation, not a forecast. |
| Figcaption | The floor is denominated in ETH, and nothing in Polaris can lower it. | The floor is ETH per pETH on the curve. Stewards cannot edit the curve, the collateral set, or liquidations. The premium above it can go to zero. |
| Revenue heading | Revenue follows specified routes. | Revenue has nowhere else to go. |
| `#reserve` heading | One pETH reserve backs every pAsset market. | *keep* — add deck: "The next pAsset is not ours to choose." |
| `#invariants` heading | Immutable settlement. Bounded policy. | *keep* — add deck: "Don't take our word for it. Run this." |
| Stewardship | *(current)* | Policy has a short leash: stewards may tune rates, weights, and a faulty-oracle replacement path. The bonding curve, collateral set, and liquidation rules are out of reach. |
| `fpETH` meta | steadily rising | ETH floor component — the residual claim |
| New, under §04 | — | Sepolia testnet only. No published audit. Inspect the deployed contracts and their source. |
| Closing | Use the protocol. Inspect the rules. | *keep* — it is one of the two best lines on the page |

`"The market breathes. The floor ratchets."` and `"Use the protocol. Inspect the
rules."` survive every reviewer. Do not touch them.

---

## Deferred and rejected, with reasons

**Live Sepolia ratchet replacing the schematic — NO.** Floor and supply are two
dependency-free `eth_call`s, but burn *history* needs `eth_getLogs`, and there is no
address/ABI manifest in this repo. Public RPC adds CORS, rate limits, reorgs and
outages to a page that currently cannot fail. Ship 2.2's static manifest first. If a
live panel is ever added: lazy, activation-gated, showing network + block + timestamp,
failing closed to the schematic, and never in the hero.

**Testnet TVL / APR / supply as social proof — NEVER.** Four of five reviewers flagged
it unprompted. It is how the page gets quote-tweeted for dishonesty.

**Interactive bonding-curve sandbox with "the real maths" — BLOCKED, not rejected.**
Public material gives `P = α·Q^β` with β ≈ 0.3, but the final β and the contract's
rounding and burn semantics are undisclosed. A slider calling itself real maths would
manufacture authority. Unblocks the moment the protocol team publishes canonical
constants; then it is a strong 220–350 line feature with a native range input and a
no-JS worked example. Until then, 1.2's dimensioned ledger delivers the same argument
without inventing numbers.

**Place-aware sky from the visitor's timezone — NO.** Timezone does not yield
latitude, and a pole-centred projection is latitude-independent anyway; longitude only
sets sidereal rotation. A genuine local sky needs explicit geolocation plus a new
horizon projection. 2.3's proof mode gets the same "check it yourself" payoff for a
fraction of the cost and none of the permission prompt.

**Dynamic per-visitor OG images — NO for now.** URL state is cheap and a same-origin
canvas can export a PNG, but social crawlers do not execute client JS, so real dynamic
OG needs an edge renderer — and any such card must be built in the `brand/` slide
system, not the web tokens. Keep the infrastructure out until an interaction has
earned sharing.

**Repaletting to the `brand/` kit — OUT OF SCOPE** per `AGENTS.md`, and additionally
blocked on a Season Mix production licence.

---

## Sequencing

| Wave | Contents | Blocked on |
|---|---|---|
| **A** — this week | Phase 0 entirely (0.1–0.8) + 1.2 (Olympus defuse) + 2.3 caption + `FLOOR.checks` narration | nothing |
| **B** | 1.1 material relocation · 2.1 refusal handle · 2.5 strata↔chart · Phase 3 typography and cut list | A |
| **C** | 2.2 "Enforced by" citations on top of 2.1 | protocol team: addresses, bytecode hashes, verified-source links, audit status |
| **D** | 2.4 "Yours" input + relational constellation · 2.3 proof mode | B |
| **E** — optional | activation-gated Sepolia verification buttons · permalink + downloadable card | C |

Wave A is a few days and is where most of the credibility gain is. Wave B is where the
wow is; note 2.1 now needs 1.1 to land first, since it lives on the relocated cream
slab — but it needs **no** external dependency, so it is not on the manifest's critical
path. Wave C is the screenshot, and it is the only wave blocked externally —
**request the deployment manifest now.**

## Verification for each wave

- **Layout and defects:** screenshot 320 / 390 / 768 / 1024 / 1440 and diff against
  `/tmp/polaris-shots/`. 0.1 is proven when no orb pixel enters the `.hero__facts`
  box at any of the five widths.
- **2.1:** the refusal handle is a state machine with no time axis, so the test is
  behavioural: every attempted prohibited operation resolves to a stated reason and
  leaves the floor state byte-identical; the one permitted operation adds exactly one
  step and leaves undo disabled with a reason. Keyboard path must reach both outcomes.
- **`#floor` regression guard (the check that would have caught the original 2.1):**
  at every scrub position, assert the drawn floor at `x(i)` equals `Y(floorY[i])` for
  all `i <= end`, and that every visible floor step has its burn marker visible. My
  original verification step — "scrub back, assert the floor path is unchanged" —
  would have *passed* on the unsound design while the diagram lied. A mechanism test
  cannot see a meaning error; assert the data mapping, not the pixels.
- **Degradation, every wave:** JS disabled, `prefers-reduced-motion: reduce`,
  `forced-colors: active`, full keyboard traversal, 200% zoom. Non-negotiable — the
  no-JS and reduced-motion baselines are the page's existing achievement and no new
  interaction may erode them.
- **Honesty:** grep the diff for any number that is not either labelled illustrative
  or backed by a block height.
