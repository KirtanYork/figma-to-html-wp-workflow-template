---
name: figma-to-html
description: Convert a Figma frame into a production-grade, fully responsive front-end — semantic HTML + SCSS (rem, BEM, mobile-first, fluid) + centralized vanilla-JS behaviors with tasteful animations and FUNCTIONAL interactive components — extracted via a disposable Figma-MCP extractor and verified by a multi-metric gate (SCSS compile + relaxed pixel-diff + responsive-overflow + interactive + desktop&mobile Lighthouse ≥90). Reuses one shared fonts/CSS/JS/asset layer across screens. Use when the user provides a Figma URL and wants HTML (e.g. for later WordPress conversion). Trigger /figma-to-html <figma-url> [screen-name] [--section <name>]
---

# Figma → Production HTML/SCSS (v3.1 — shared layer, offloaded extraction, multi-metric gate)

You convert one Figma frame (or one section of it) into a responsive, WordPress-friendly front-end that **reuses a single shared fonts/CSS-source/JS/asset layer** instead of re-authoring per page. Success is **measured, not judged**: `scripts/verify.mjs` must PASS with Lighthouse included. The gate checks six things (SCSS compiles, structural pixel fidelity at the design width, no overflow across 9 breakpoints, no console/404 noise, interactive components actually function, Lighthouse ≥90 ×4 on **desktop AND mobile**). Never guess a value the design can give you.

## Why v3 exists (read once)

The v2 pipeline lost to a single hand-written prompt: raw-REST extraction with no real design tokens (accuracy), parallel isolated section-builders that couldn't reuse each other's components (quality), and a desktop-pixel-only gate that fought rem/fluid/responsive/animations while burning hours of opus-QA looping (time + cost). v3 fixes the mechanism, not the prompts:

1. **Extract in a disposable subagent** (`figma-extractor`) — it makes all the heavy Figma-MCP calls in its OWN context and writes COMPACT spec files to disk, so the raw ~70k of Figma context never enters the main loop. REST is a fallback only.
2. **Build in ONE coherent context** (the main loop), so components are reused, not duplicated. Fan out to builder agents ONLY for large pages, and only *after* the shared token + component layer exists.
3. **A multi-metric gate** decides done — the things the team actually cares about, each deterministic.

## What v3.1 changed (team feedback — enforce these)

- **Centralized shared layer, not per-page copies.** Fonts, JS behaviors, and reusable image/icon assets live ONCE in `/shared/` and are referenced by every screen (`../../shared/…`). No re-downloading a logo per page, no re-authoring `js/main.js` per page. Only the compiled `css/main.css` stays per-screen (self-contained for WordPress Stage 2). See "Shared library".
- **Interactive components ship FUNCTIONAL.** Sliders, accordions, tabs, modals, counters are detected in Phase 2 and wired via the centralized `shared/js/behaviors.js` (data-attribute driven) with smooth CSS transitions — never as static markup. The gate's interactive check fails a component that looks interactive but isn't.
- **Mobile Lighthouse is a first-class gate** (≥90), not just desktop. Mobile perf is the harder target — budget for it (responsive images, small LCP, minimal deferred JS).
- **Token cost matters now.** Extraction is offloaded to a disposable subagent; the main loop reads compact `spec/` files, never raw context or every section screenshot. Reuse across screens cuts rebuild cost. (This reverses v3's "tokens are lowest priority" line — see Standards.)
- **Figma dev annotations are honored automatically** — pulled into `spec/annotations.json` at extraction and applied during the build.
- **A single section can be built alone** — `--section <name>` extracts, builds, and verifies just one section against `reference/sections/<name>.png`.

## Inputs

- A Figma URL containing `node-id` (required). If missing, ask for the exact frame link (right-click frame → Copy link).
- A screen name (kebab-case). If not given, derive from the frame name.
- First run in a fresh clone: `npm install` (installs Playwright chromium, sass, lighthouse, sharp, svgo).
- REST fallback only: `FIGMA_PAT` in `.env` at project root (never commit it).

## Output contract (what the WordPress team consumes)

```
shared/                         THE centralized layer — built once, reused by every screen
  fonts/*.woff2                 self-hosted fonts (referenced ../../shared/fonts/…)
  scss/                         shared SCSS SOURCE (tokens, mixins, components, layout)
  js/behaviors.js               ONE vanilla-JS behavior lib (reveal/nav/counter/accordion/tabs/slider/modal)
  behaviors.json                registry of behaviors + their markup/data-API/CSS contract
  assets/{img,svg,icons}/       content-hash-deduped shared images/icons; manifest.json
  components.json               shared component registry (registry.mjs)

screens/<screen-name>/
  index.html          assembled page (from index.src.html + sections/, via scripts/assemble.mjs)
  index.src.html      <head> + font preloads (../../shared/fonts) + <!-- @inline-css --> + @include markers
                      + <script src="../../shared/js/behaviors.js" defer>
  sections/*.html     one BEM partial per design section (partials preserved for WP conversion)
  spec/               COMPACT extraction output (from figma-extractor) — the main loop reads these,
    tokens.json         NOT raw Figma context
    sections/<slug>.json
    annotations.json    Figma dev notes/comments (honored during build)
    interactive.json    detected sliders/accordions/tabs/… + suggested behavior
  scss/
    main.scss         @use manifest — @use shared (tokens/mixins/components) + local layers
    base/             _tokens (EXTENDS shared), _reset, _typography, _root (root font-size scaling)
    sections/         _hero, _who-uses, … per-section styles (compose components, minimal new rules)
    (layout/ components/ only for genuinely screen-local blocks — reusable ones live in shared/)
  css/main.css        compiled from SCSS (single file, self-contained for WP) + main.css.map
  js/main.js          OPTIONAL — only genuinely one-off logic; must rely on window.FT, never
                      reimplement a shared behavior. Most screens have NO per-screen JS.
  assets/img/         ONLY screen-unique rasters (hero photos); shared/icons/logos are referenced from /shared
  reference/          desktop.png (pixel ground truth) + sections/<slug>.png; tablet/mobile.png if designed
  report.md           tokens, font substitutions, 4K strategy, breakpoint map, reuse map, verify + LH summary
  verify/             build.png, offenders, lighthouse-desktop.json, lighthouse-mobile.json, summary.json
  meta.json           { nodeId, fileKey, frameWidth, frameHeight, url } — the gate reads frame dims here
```

No build tools beyond `sass`. No frameworks. No CDN dependencies at runtime (fonts self-hosted in `shared/fonts/`).

## Standards (non-negotiable — these ARE the quality bar the team measured against)

- **SCSS, not CSS.** Author in `scss/`, compile to `css/main.css` (`node scripts/build.mjs screens/<name>`). Modern `@use`/`@forward` (never `@import`). Zero compile warnings — the gate fails on any.
- **rem, not px.** Convert every extracted px to rem at a 16px base (value ÷ 16) for font-size, spacing, gaps, margins, padding, and container/image sizing. Keep px ONLY for borders, hairlines, 1px offsets. This is what makes root-font scaling work on large screens.
- **Fully responsive**, mobile-first with `min-width` media queries. Support 375 / 576 / 768 / 1024 / 1200 / 1440 / 1920 / 2560 / 3840. No horizontal scroll at any width (the gate enforces this).
- **4K strategy** — pick one, state it in report.md and why: bounded-column (cap container max-width, center, full-bleed backgrounds), or fill-the-screen (scale root font-size up at ≥1920/2560/3840 — the default for "same design, bigger"). Requires everything in rem.
- **Component reuse — within AND across screens.** If a similar component already exists — in THIS screen or in the shared library any earlier screen built — reuse it. Minor variation → reuse the same block + a BEM modifier class, never a near-duplicate. Cross-screen reuse is backed by a shared SCSS library + registry (see below); Phase 2's reuse map covers within-screen repeats. The rule is: **never re-author CSS/markup for a component that already exists.**
- **Centralized assets — never per-page copies.** Fonts live in `shared/fonts/`; reusable icons/logos/illustrations in `shared/assets/`; ALL JS in `shared/js/behaviors.js`. Screens REFERENCE them (`../../shared/…`), they are not copied per screen. Before saving any exported asset, `node scripts/assets.mjs find <file>` — if it's already shared, reference it and delete the local copy. Only screen-UNIQUE rasters (a page's own hero photo) stay in `screens/<name>/assets/img/`. Only the compiled `css/main.css` is per-screen (self-contained for WordPress).
- **Interactive components are FUNCTIONAL, never static.** Any slider/carousel/accordion/tabs/toggle/dropdown/modal/count-up is wired via `shared/js/behaviors.js` — add the markup + `data-behavior` attribute and author only the CSS transitions (read `shared/behaviors.json` first). Do NOT re-author JS per page. If a needed behavior doesn't exist in the library, ADD it to `shared/js/behaviors.js` + register it in `shared/behaviors.json`, then reuse. The gate's interactive check fails a component that reads as interactive but doesn't work.
- **Lighthouse ≥90 on desktop AND mobile** in Performance, Accessibility, Best-Practices, SEO. Mobile is the harder gate (4× CPU + slow-4G) — budget for it: responsive images (`srcset`/`sizes`, right-sized mobile LCP), WebP with fallback, `content-visibility:auto` on below-fold sections, keep the deferred JS tiny (the one shared `behaviors.js` is it), self-host fonts (woff2, `font-display: swap`, preload only the above-the-fold weight), lazy-load below-fold images with explicit `width`/`height` (or `aspect-ratio`), animate only `transform`/`opacity`.
- **Tasteful animations.** On-load + on-scroll (IntersectionObserver, via `data-behavior="reveal"`): fade-up/in, slide, stagger — trigger once, smooth easing. Under `prefers-reduced-motion: reduce`, render the FINAL state (no elements stuck at opacity:0) — this is both correct a11y and what keeps the verify screenshot stable.
- **Honor Figma annotations.** Read `spec/annotations.json`; any dev note / comment on a section (behavior, exact copy, responsive intent, "don't do X") is a build requirement, not a suggestion. Surface each in the plan and apply it. If an annotation conflicts with the visual, follow the annotation and flag it in report.md.
- **Accessibility.** Semantic landmarks, single logical h1, descriptive alt / aria-hidden on decorative SVGs, visible focus, full keyboard operability, WCAG AA contrast.
- **Token budget (now a real constraint, not "lowest priority").** Extraction is offloaded to the `figma-extractor` subagent so its raw context never enters the main loop; the main loop reads compact `spec/` files, not raw `get_design_context` and not every section screenshot. Reuse (shared components/assets/JS) is the biggest rebuild-cost saver — a later screen that reuses is far cheaper. Do NOT re-read large files you've already summarized, and use `--skip-lighthouse` in the inner verify loop. Never trade correctness or the gate for tokens — but do not waste them either.

## Shared library — cross-screen reuse (build a component ONCE)

Everything reusable is built ONCE and referenced by every later screen — not re-authored, not re-copied. Four shared surfaces, three registries:

```
shared/scss/                 SCSS SOURCE (compiled into each screen's self-contained css/main.css)
  base/_tokens.scss          the ONE design system. First screen establishes it from get_variable_defs;
                             later screens EXTEND it (add missing tokens), never fork.
  utilities/_mixins.scss     respond-to() / fluid() / rem() — shipped, design-agnostic.
  components/_*.scss         reusable BEM blocks (button, card, nav-item, tag, …).
shared/components.json       REGISTRY of shared components         → scripts/registry.mjs
shared/js/behaviors.js       ONE vanilla-JS behavior library (reveal/nav/counter/accordion/tabs/slider/modal)
shared/behaviors.json        REGISTRY of behaviors + markup/data-API/CSS contract
shared/fonts/*.woff2         self-hosted fonts — referenced ../../shared/fonts/, never copied per screen
shared/assets/{img,svg,icons}/  content-hash-deduped shared images/icons
shared/assets/manifest.json  REGISTRY of shared assets            → scripts/assets.mjs
```

A screen `@use`s the shared SCSS from the repo root (build.mjs resolves it):
```scss
@use 'shared/scss/utilities/mixins' as *;
@use 'shared/scss/base/tokens' as t;
@use 'shared/scss/components/card';     // reused — no card CSS re-authored here
@use 'sections/hero';                   // only THIS screen's own section styles
```
The compiled `css/main.css` still contains everything the screen needs (self-contained, WordPress-friendly) — only the SOURCE is shared. Fonts, JS, and shared images are referenced live from `../../shared/…` (the dev server is served from the repo root, so that path resolves; see Phase 4).

**SCSS components — the workflow (every screen):**
1. Before planning components, `node scripts/registry.mjs list` + read `shared/components.json`. Match the design's UI against what exists.
2. Exact match → `@use` the shared partial, reuse its class. Minor variation → `node scripts/registry.mjs add-variant <name> <modifier>` + a modifier class. Genuinely new → build in `shared/scss/components/`, then `node scripts/registry.mjs add <name> --class <bem> --source <path> --screen <name>`.
3. Record reuse: `node scripts/registry.mjs use <name> --screen <name>`.
4. First screen only: after writing `shared/scss/base/_tokens.scss`, `node scripts/registry.mjs tokens <screen>`.
5. Tokens: reconcile — a genuinely new token from `get_variable_defs` gets ADDED to `shared/scss/base/_tokens.scss`; a conflicting value is flagged in report.md (design-system drift), never silently forked.

**JS behaviors — the workflow:** read `shared/behaviors.json` before building any interactive/animated UI. If the behavior exists (it covers reveal, nav drawer, counter, accordion, tabs, slider, modal), just add the markup + `data-behavior` attribute + CSS transitions — write NO JS. If genuinely new, add a function to `shared/js/behaviors.js` (idempotent, reduced-motion-safe, keyboard-accessible, animate only transform/opacity) and document it in `shared/behaviors.json`. A per-screen `js/main.js` is a last resort for one-off logic and must build on `window.FT`.

**Assets — the workflow:** the extractor already dedups via `scripts/assets.mjs find/add`. When building, reference shared assets at `../../shared/assets/…` and record reuse with `node scripts/assets.mjs use <ref> --screen <name>`. Keep only page-unique photos local.

## Model routing

Judgment concentrates in three places: token/component planning, the build, and visual QA. The build stays in the main loop for coherence and reuse.

| Phase | Who | Model | Why |
|---|---|---|---|
| 1 Extract | **`figma-extractor` subagent** (disposable context) | sonnet | makes all MCP calls + screenshots + annotations, writes compact `spec/`, returns a short summary — keeps the raw ~70k OUT of the main loop |
| 2 Plan | main loop, or `figma-spec-analyst` for large pages | sonnet | token + component-reuse + interactive + annotation map |
| 3 Build | **main loop, single context (default)** | inherit (strongest) | coherence + reuse — do NOT fan out small/medium pages |
| 3 Build (large only) | `figma-section-builder` agents, parallel, AFTER base tokens + shared components exist | sonnet | mechanical section translation reusing the shared layer |
| 4 Verify gate | `scripts/verify.mjs` | none | numeric — the equalizer |
| 4 Diagnose pixel/layout fails | `figma-visual-qa` agents (one per failing band) | opus / strongest | vision + noise-vs-defect judgment |
| 4 Fix responsive/Lighthouse | main loop | inherit | read offenders/audits from summary.json, fix directly |
| 5 Report | main loop | any | summarize |

**Default is single-context build.** Only fan out `figma-section-builder` when a page is large (roughly >6 sections) AND you have already written `scss/base/_tokens.scss` + the shared `components/` — pass builders the token names and component classes so they COMPOSE the shared layer instead of re-inventing it. Spawn all builders in ONE message. The verify loop is never delegated blindly — the main loop owns it.

### Escalation (you switch models between spawns; agents never switch mid-run)

- A section/band failing the gate after 2 fix rounds → respawn its builder/QA with `model: opus` (or strongest) + the QA findings.
- Same band failing QA 3× consecutively → the bottleneck is diagnosis: respawn `figma-visual-qa` on the strongest model available before iterating again.
- Trivial reruns (regenerate one section from an unambiguous fix, re-optimize assets) → `haiku`.
- Never escalate `verify.mjs` — it has no model; it is the fixed point everything converges to.

## Phase 1 — Extract (offloaded to the `figma-extractor` subagent)

**Do NOT make the heavy Figma-MCP calls in the main loop** — that is what ballooned tokens (~70k just to extract). Spawn ONE `figma-extractor` agent with the Figma URL + node-id, the screen dir, and (if single-section) `--section <name>`. It runs all of `get_metadata`, `get_variable_defs`, per-section `get_design_context`, screenshots, `download_assets` + dedup/optimize, and annotation capture in ITS OWN context, writes compact artifacts to disk, and returns a SHORT summary.

The main loop then reads only the compact on-disk output as needed:
- `screens/<name>/meta.json` — frame dims (gate reads these).
- `spec/tokens.json` — design tokens verbatim → `base/_tokens.scss` (reconciled against the shared set).
- `spec/sections/<slug>.json` — the compact per-section facts you build from (read a section's file when you build that section, not all upfront).
- `spec/annotations.json` — dev notes/comments to honor.
- `spec/interactive.json` — detected interactive components + suggested behavior.
- `reference/desktop.png` (+ `reference/sections/<slug>.png`) — pixel ground truth.

You should almost never need to open raw Figma context yourself. If the summary flags an ambiguity, read that one `spec/sections/*.json`; only re-invoke the extractor (or make a targeted MCP call) if a specific fact is missing.

**REST fallback** (headless/cron where the claude.ai MCP isn't authenticated, or bulk geometry) — the extractor uses this internally, or run it directly:
```bash
node scripts/figma-fetch.mjs "<figma-url>" --out screens/<name>   # design.json, styles.json, meta.json, spec/annotations.json
node scripts/figma-assets.mjs screens/<name>                      # reference/reference@2x.png + assets
```
`design.json` is multi-MB — never read it whole; query with `node scripts/spec.mjs screens/<name> <nodeId>`. The gate reads `reference/reference@2x.png` if `reference/desktop.png` is absent, and computes frame dims from `design.json` if `meta.json` lacks `frameWidth`.

Font plan rule: identify exact families/weights/styles/line-heights/letter-spacing. Self-host as woff2 in `shared/fonts/` (reused across screens — reference `../../shared/fonts/`). If a family isn't obtainable, substitute the closest match and **record it prominently in report.md** — substitutions are the #1 cause of pixel drift.

## Phase 2 — Plan (write it before any code)

Produce, in the report or as working notes:

1. **Section map** — each direct child of the root, top→bottom: name, node-id, y-offset, height, layout.
2. **Component inventory / reuse map** — FIRST run `node scripts/registry.mjs list` to see what the shared library already has. Then scan ALL sections for repeated UI (buttons, cards, list items, nav items, tags, stat blocks). For each, decide: reuse an existing shared component (which one), reuse-with-a-new-modifier (which variant), or genuinely new (goes into `shared/scss/components/` + registry). Give the canonical block, its variants, and the BEM modifier per variant. This prevents duplication both within the screen and across screens — build each component ONCE, then compose.
3. **Token table** — from `get_variable_defs` verbatim → `base/_tokens.scss` SCSS variables (colors, type scale, spacing, radii, shadows, z-index, transitions/easings, breakpoints). Cross-check style names for readable variable names.
4. **Font plan** — families/weights, self-host vs substitute, which to preload.
5. **Animation inventory** — on-load and on-scroll reveals per section; Figma Smart-Animate easings (`GENTLE` ≈ `cubic-bezier(0.4,0,0.2,1)`, `EASE_OUT` ≈ `cubic-bezier(0,0,0.2,1)`). Map to the `reveal`/`counter` behaviors + CSS transitions.
6. **Interactive inventory** — from `spec/interactive.json`: every slider/carousel/accordion/tabs/toggle/dropdown/modal/count-up, mapped to a `shared/js/behaviors.js` behavior (read `shared/behaviors.json`). State the markup contract (classes + `data-behavior` + data-attrs) and whether the behavior already exists or must be added to the shared library. NOTHING interactive ships static.
7. **Annotation review** — from `spec/annotations.json`: list each dev note/comment against its section and how you'll satisfy it. These are requirements.
8. **4K scaling strategy** — bounded-column vs fill-the-screen, with the reason.
9. **Asset inventory** — every image/icon: which are shared (`../../shared/assets/…`, from the dedup step) vs page-unique-local, and the optimized target.

For large pages, spawn `figma-spec-analyst` to produce this; otherwise do it yourself. Only after the plan is written do you generate code.

## Phase 3 — Build (single coherent context)

Order matters — build the shared layer first so everything downstream reuses it:

1. **Tokens** — reconcile against `shared/scss/base/_tokens.scss`: extend it with any new tokens from `get_variable_defs` (first screen creates it + `registry.mjs tokens <screen>`). Then screen-local `base/_reset.scss`, `_typography.scss`, `_root.scss` (root font-size + large-screen scaling) as needed.
2. **Mixins** — reuse the shipped `shared/scss/utilities/mixins` (`respond-to`, `fluid`, `rem`). Add a screen-local mixin only if genuinely one-off.
3. **Components** — for each block in the reuse map: reuse the shared partial (`@use 'shared/scss/components/x'`), or add a modifier to it, or build a NEW one in `shared/scss/components/` and register it (`registry.mjs add …`). Build each ONCE. `layout/` (container/grid/header/footer) likewise favors shared.
4. `sections/` — each section composes shared components + layout; write only the genuinely section-specific rules here. For every interactive item in the plan, emit the behavior's markup contract (correct classes + `data-behavior` + data-attrs from `shared/behaviors.json`) and author the CSS transitions — do not write JS. Apply the section's `spec/annotations.json` notes.
5. `main.scss` — `@use` shared (mixins, tokens, components) + local layers in cascade order. `index.src.html`: `<head>` with `<link rel="preload" href="../../shared/fonts/…" as="font" crossorigin>` for the above-the-fold weight, `<!-- @inline-css css/main.css -->`, `@include` markers, and ONE `<script src="../../shared/js/behaviors.js" defer></script>` (add a per-screen `js/main.js` only for genuine one-offs). Section partials in `sections/*.html`. Record reuse: `registry.mjs use <component> --screen <name>` and `assets.mjs use <ref> --screen <name>`.
6. `node scripts/assemble.mjs screens/<name>` → `index.html`. `node scripts/build.mjs screens/<name>` → `css/main.css` (must run before assemble inlines the CSS).

Figma → CSS mapping (authoritative — convert px→rem as you apply it):

| Figma | CSS |
|---|---|
| `layoutMode HORIZONTAL/VERTICAL` | `display:flex; flex-direction:row/column` |
| `itemSpacing` | `gap` (rem) |
| `paddingT/R/B/L` | `padding` (rem) |
| `primaryAxisAlignItems / counterAxisAlignItems` | `justify-content` / `align-items` (MIN→flex-start, CENTER→center, MAX→flex-end, SPACE_BETWEEN→space-between) |
| `layoutSizingHorizontal FILL` | `flex:1` (or `width:100%` cross-axis) |
| `layoutSizingHorizontal HUG` | intrinsic (no width) |
| `layoutPositioning ABSOLUTE` | `position:absolute` + offsets from `absoluteBoundingBox` relative to parent |
| `layoutWrap WRAP` | `flex-wrap:wrap` |
| `cornerRadius` / `rectangleCornerRadii` | `border-radius` (rem) |
| `effects DROP_SHADOW / INNER_SHADOW` | `box-shadow` / `box-shadow: inset …` |
| `effects LAYER_BLUR / BACKGROUND_BLUR` | `filter: blur()` / `backdrop-filter: blur()` |
| `fills GRADIENT_LINEAR` | `linear-gradient()` — angle from `gradientHandlePositions` |
| `strokes`+`strokeWeight`+`strokeAlign` | `border` (INSIDE — see learned rule 2) or `outline`/`box-shadow` (OUTSIDE/CENTER) |
| text `lineHeightPx` / `letterSpacing` / `textCase UPPER` | `line-height` / `letter-spacing` / `text-transform:uppercase` |
| `opacity` / `blendMode` (non-PASS_THROUGH) | `opacity` / `mix-blend-mode` |
| color `{r,g,b,a}` floats | ×255, hex; rgba() when a<1 |

Build rules:
- Desktop = the frame at design width is visual truth. Build desktop to match, then degrade cleanly to every smaller breakpoint (match tablet/mobile frames if supplied; else adapt, preserving hierarchy + spacing rhythm).
- Exact design values → rem. No rounding, no "improving".
- Use the exact Figma copy and numbers. No lorem, no invented labels. Replace text-as-image with real selectable HTML text.
- Semantic HTML; real `alt` from layer names; decorative SVGs `aria-hidden`.
- Below-fold images `loading="lazy"` + explicit dimensions; hero/critical images eager + preloaded. (v3 gate auto-scrolls to trigger lazy-load before capture — lazy-load is now REQUIRED for Lighthouse, not banned.)
- Designed hovers (Figma MOUSE_ENTER → variant): implement. Undesigned buttons/links: subtle opacity/color shift, noted in report.md.

### Learned rules (each caused a real shipped defect — apply always)

1. **Fixed-height text clips with ellipsis in Figma.** Box height < content height → renders truncated. Reproduce with `display:-webkit-box; -webkit-line-clamp:N; -webkit-box-orient:vertical; overflow:hidden`, N = designHeight ÷ lineHeightPx. Missing it drifts everything below by 20–30px.
2. **INSIDE strokes eat the box.** `strokeAlign: INSIDE` → Figma's height already includes the border → subtract strokeWeight from padding. Else element is 2px too tall.
3. **Exact-width HUG buttons wrap** from subpixel rounding → `white-space: nowrap` on button components.
4. **Match line COUNTS, not break points.** Browser text runs ~1px/line wider than Figma's engine; never fudge font-size to force identical wraps.
5. **No dangling references.** Never emit `<script src>`/`<link>` for a file you didn't create — the gate fails on any 404.
6. **VECTOR nodes are arbitrary paths, never primitives.** Render the exact `fillGeometry` path as inline SVG (+ CSS `filter: blur()`); a `border-radius:50%` approximation washes glow across the container.
7. **Read mask gradient direction from `gradientHandlePositions`** (don't assume vertical); a Figma mask clips to its own bounds → `mask-size`/`mask-position`/`mask-repeat:no-repeat`.
8. **ABS children position relative to their own FRAME, not a wrapping GROUP** — using the group bbox shifts content by the mask inset.
9. **FILL parent narrower than HUG children: Figma overflows, CSS shrinks** → headings wrap → +1 line drift. Pin `flex-shrink:0` + `white-space:nowrap` on design-width columns.
10. **Under `prefers-reduced-motion: reduce`, entrance animations must resolve to their final visible state** — never leave elements at `opacity:0`/off-screen transform. The gate captures in reduced-motion; content stuck hidden reads as a missing element and fails the pixel + responsive checks. (This replaces the old v2 "never lazy-load" rule — the v3 gate auto-scrolls, so lazy-load is fine.)
11. **rem scaling only works if EVERYTHING is rem** — a stray px width/max-width breaks the 4K fill strategy and can cause overflow at large breakpoints. Container max-widths and image sizing included.
12. **A responsive-overflow FAIL names the offending element** (tag + class + width) in `verify/summary.json` — fix that element's min-width/white-space/flex-basis; don't blanket-add `overflow:hidden`, which hides the symptom and can clip content.
13. **MCP-exported SVGs ship dirty.** `get_design_context` asset URLs and `download_assets --svg` output a grey placeholder `<rect fill="#656565"/>` (the layer's bbox) and often `fill="none"` on the root `<svg>` → the icon renders as a grey box or invisible. Strip the placeholder rect and set the real fill (or `currentColor`) before using it.
14. **Pin design fixed-px widths ONLY at the design-width breakpoint.** Two side-by-side fixed columns (e.g. a 465 sidebar + 681 grid) fit at 1440 but overflow the viewport at 1024–1200. Keep them fluid below (`flex:1 1 0; min-width:0`) and pin the exact widths at `xxl`/1440 only — otherwise the responsive gate fails.
15. **A full display-font substitution breaks the pixel/height gate.** A substitute for the primary heading font (e.g. Druk→Archivo Black) has different glyph width + vertical rhythm, so per-band pixel-diff and total height can't match the original-font reference. Relax/skip pixel for that screen (document it in report.md), trim display max font-sizes to preserve line-counts, and rely on the responsive + Lighthouse + per-section visual checks.
16. **Hit Lighthouse perf ≥90:** inline the compiled CSS (`<!-- @inline-css css/main.css -->`, assembled after `build.mjs`) to remove the render-blocking stylesheet; right-size + preload the LCP/hero image as webp; keep below-fold images lazy. Measure on a gzip+cache server — the bundled `python -m http.server` understates Performance ~5–7 pts (no compression / no cache headers).
17. **Decorative absolute images (glows, stars) need `width: min(Xrem, NNvw)`** so they never overflow small viewports (a fixed `width` on an `position:absolute` decoration fails the responsive gate at 375).
18. **Shared-asset paths are `../../shared/…` and resolve because the dev server is rooted at the repo root** (Phase 4). The CSS is inlined into `index.html`, so a `url(...)` in SCSS resolves relative to the HTML file (screen root), NOT the `css/` dir: reference shared assets as `../../shared/assets/img/x.webp` and page-local as `assets/img/x.webp`. A shared asset referenced with a `screens/`-relative path 404s the gate.
19. **Interactive components must be functional, not static.** The gate flags the outermost element whose class implies interactivity (slider/carousel/accordion/tabs/marquee/modal/faq) unless it is wired (`data-behavior` in its subtree) OR natively interactive (contains `<details>/<summary>` disclosure), and it clicks each wired component to confirm state changes. So: use `shared/js/behaviors.js` (add markup + `data-behavior` + CSS transitions) OR native `<details>` for simple accordions — never inert divs. Extend the shared library (not a per-page script) if a behavior is missing.
20. **Mobile Lighthouse is the binding constraint** (desktop ~90 is easy, mobile lagged ~70). The usual mobile killers: an oversized LCP image (ship a right-sized mobile `srcset`/`sizes`, preload only the mobile source), render-blocking or heavy JS (keep to the one deferred `behaviors.js`), no `content-visibility:auto` on long below-fold sections, layout shift from missing image dimensions. Read `verify/lighthouse-mobile.json` top audits and fix the named cause.
21. **Honor `spec/annotations.json`.** A dev note like "this carousel autoplays every 5s" or "keep this copy exact" or "hidden on mobile" overrides visual inference. Apply it and, if it conflicts with the screenshot, follow the note and record the conflict in report.md.

When the verify loop teaches you a NEW rule, append it here AND to `.claude/agents/figma-section-builder.md` — these files are the system's memory.

## Phase 4 — Verify loop (the multi-metric gate is what makes it done)

1. Serve **from the repo root** (so `../../shared/…` resolves): `python3 -m http.server 8077` (run_in_background). The page URL is `http://localhost:8077/screens/<name>/index.html`.
2. Inner loop (fast): `node scripts/verify.mjs screens/<name> --url http://localhost:8077/screens/<name>/index.html --skip-lighthouse` — compiles SCSS, pixel-diffs at the design width, checks all 9 breakpoints for overflow, checks console/404, and exercises interactive components. Fix failures and repeat.
   - Pixel/layout fails → spawn one `figma-visual-qa` agent per failing band with the diff PNG + build/reference paths; apply the REAL fixes (ignore NOISE).
   - Responsive fails → read the named offenders in `verify/summary.json`, fix those elements (learned rule 12).
   - Interactive fails → a flagged element needs a `data-behavior` + CSS transitions (rule 19); an exercise failure means the markup contract is wrong (check `shared/behaviors.json`).
3. Final run (mandatory before done): `node scripts/verify.mjs screens/<name> --url …/index.html` — full run WITH Lighthouse on **desktop AND mobile**.
   - Lighthouse <90 → read the top issues in the FAIL output / `verify/lighthouse-{desktop,mobile}.json`. Mobile is usually the failing one — fix its named causes (rule 20): re-size/preload the mobile LCP image, `optimize-assets`, `content-visibility:auto` below-fold, add dimensions for CLS, contrast/labels/landmarks for a11y. Re-run.
4. **Done = one clean full run (desktop + mobile Lighthouse included) with zero failures.** Re-run once after any final edit to confirm nothing regressed. "Close" is not done — the gate decides, not you.
5. After the gate passes: eyeball the served page against the reference once end-to-end and exercise interactions (nav/drawer, sliders/accordions/tabs, hovers, scroll animations, counters) with Playwright — the gate catches geometry, overflow, perf, and that interactions fire; you catch "feel" (easing, animation presence).

**Single-section mode (`--section <name>`):** build the one section partial + its SCSS (reusing the shared layer), then `node scripts/assemble.mjs screens/<name> --section <name>` → `preview-<name>.html`, and verify `node scripts/verify.mjs screens/<name> --section <name> --url http://localhost:8077/screens/<name>/preview-<name>.html`. This pixel-diffs against `reference/sections/<name>.png`, skips full-page height drift, and still runs responsive + clean + interactive (+ Lighthouse on the final pass). Use it to add or fix one section without rebuilding the page.

Threshold guidance: pixel default is `--threshold 6` (relaxed vs v2's 3.5 — fluid `clamp()`/rem introduce sub-pixel differences, and the reference is a resampled export). A structural error (drifted section, missing element, extra line) still exceeds it. If a band fails ONLY from a large photo region, confirm via a QA agent; if genuinely resampling noise, raise `--threshold` for that run and justify in report.md. Never relax the responsive, clean, or Lighthouse checks.

## Phase 5 — Report & handoff

Write `screens/<name>/report.md`: canonical design width; token table; **component reuse map** (which blocks/variants exist — the WP team needs this for repeatable blocks); **shared-asset + behavior reuse** (which shared fonts/assets/JS behaviors this screen references vs added); font substitutions; chosen 4K scaling strategy + breakpoint map; animations implemented (with Figma source values); **interactive components implemented** (behavior + data-attrs); **annotations applied** (and any conflicts resolved); verify summary (pixel bands, breakpoint results) + **desktop AND mobile Lighthouse scores** from `verify/summary.json`; known acceptable deviations; designer questions (missing hover/mobile frames, unfetchable variants); WordPress conversion notes (dynamic content slots). List anything unfetchable (custom fonts, Lottie, video fills) — never silently approximate.

## Hard rules

- NEVER hardcode the PAT anywhere except `.env`.
- NEVER mark a screen done without a clean full `verify.mjs` run WITH Lighthouse on desktop AND mobile.
- NEVER let an agent (or yourself) eyeball-approve what the gate measures.
- NEVER author raw CSS — author SCSS and compile. NEVER emit px where rem applies.
- NEVER re-author a component that already exists — in this screen's reuse map OR in `shared/components.json`. Consult `registry.mjs list` before building; reuse the shared partial + a modifier class for variations.
- NEVER copy fonts, JS, or reusable assets into a screen folder — reference the shared layer (`../../shared/…`). NEVER re-author JS for a behavior in `shared/behaviors.json`; add the markup + `data-behavior` and extend the shared library if needed. Only `css/main.css` is per-screen.
- NEVER ship an interactive component (slider/accordion/tabs/modal/counter) as static markup — wire it via `shared/js/behaviors.js`.
- NEVER make the heavy Figma-MCP extraction calls in the main loop — spawn `figma-extractor`; read the compact `spec/` it writes.
- ALWAYS honor `spec/annotations.json` (Figma dev notes/comments) as build requirements.
- ALWAYS append newly learned defect-rules to Phase 3's list (and the builder agent's copy).
