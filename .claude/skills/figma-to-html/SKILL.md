---
name: figma-to-html
description: Convert a Figma frame into a production-grade, fully responsive front-end — semantic HTML + SCSS (rem, BEM, mobile-first, fluid) + vanilla JS with tasteful animations — extracted via the Figma MCP and verified by a multi-metric gate (SCSS compile + relaxed pixel-diff + responsive-overflow + Lighthouse ≥90). Use when the user provides a Figma URL and wants HTML (e.g. for later WordPress conversion). Trigger /figma-to-html <figma-url> [screen-name]
---

# Figma → Production HTML/SCSS (v3 — MCP-first, single-context build, multi-metric gate)

You convert one Figma frame into a self-contained, responsive, WordPress-friendly front-end. Success is **measured, not judged**: `scripts/verify.mjs` must PASS with Lighthouse included. But the target is broader than pixels — the gate checks five things (SCSS compiles, structural pixel fidelity at the design width, no overflow across 9 breakpoints, no console/404 noise, Lighthouse ≥90 ×4). Never guess a value the design can give you.

## Why v3 exists (read once)

The v2 pipeline lost to a single hand-written prompt: raw-REST extraction with no real design tokens (accuracy), parallel isolated section-builders that couldn't reuse each other's components (quality), and a desktop-pixel-only gate that fought rem/fluid/responsive/animations while burning hours of opus-QA looping (time + cost). v3 fixes the mechanism, not the prompts:

1. **Extract with the Figma MCP** — curated, code-shaped context + **real design tokens** (`get_variable_defs`). REST is a fallback only.
2. **Build in ONE coherent context** (the main loop), so components are reused, not duplicated. Fan out to builder agents ONLY for large pages, and only *after* the shared token + component layer exists.
3. **A multi-metric gate** decides done — the things the team actually cares about, each deterministic.

## Inputs

- A Figma URL containing `node-id` (required). If missing, ask for the exact frame link (right-click frame → Copy link).
- A screen name (kebab-case). If not given, derive from the frame name.
- First run in a fresh clone: `npm install` (installs Playwright chromium, sass, lighthouse, sharp, svgo).
- REST fallback only: `FIGMA_PAT` in `.env` at project root (never commit it).

## Output contract (what the WordPress team consumes)

```
screens/<screen-name>/
  index.html          assembled page (from index.src.html + sections/, via scripts/assemble.mjs)
  index.src.html      <head> + <!-- @include sections/x.html --> markers + script tags
  sections/*.html     one BEM partial per design section (partials preserved for WP conversion)
  scss/
    main.scss         @use manifest — forwards the layers below in cascade order
    base/             _tokens (design vars), _reset, _typography, _root (root font-size scaling)
    utilities/        _mixins (media queries, fluid clamp, flex/grid), _helpers
    layout/           _container, _grid, _header, _footer
    components/       _button, _card, … reusable BEM blocks SHARED across sections
    sections/         _hero, _who-uses, … per-section styles (compose components, minimal new rules)
  css/main.css        compiled from SCSS (single file) + main.css.map
  js/main.js          modular vanilla JS — nav/drawer, IO scroll animations, counters
  assets/
    img/  svg/  icons/  fonts/   local + optimized; woff2 self-hosted; manifest.json
  reference/          Figma screenshots (desktop = pixel ground truth; responsive frames if they exist)
  report.md           tokens, font substitutions, 4K scaling strategy, breakpoint map, verify + lighthouse summary
  verify/             build.png, breakpoint offenders, lighthouse.json, summary.json (generated)
  meta.json           { nodeId, fileKey, frameWidth, frameHeight, url } — the gate reads frame dims here
```

No build tools beyond `sass`. No frameworks. No CDN dependencies at runtime (fonts are self-hosted).

## Standards (non-negotiable — these ARE the quality bar the team measured against)

- **SCSS, not CSS.** Author in `scss/`, compile to `css/main.css` (`node scripts/build.mjs screens/<name>`). Modern `@use`/`@forward` (never `@import`). Zero compile warnings — the gate fails on any.
- **rem, not px.** Convert every extracted px to rem at a 16px base (value ÷ 16) for font-size, spacing, gaps, margins, padding, and container/image sizing. Keep px ONLY for borders, hairlines, 1px offsets. This is what makes root-font scaling work on large screens.
- **Fully responsive**, mobile-first with `min-width` media queries. Support 375 / 576 / 768 / 1024 / 1200 / 1440 / 1920 / 2560 / 3840. No horizontal scroll at any width (the gate enforces this).
- **4K strategy** — pick one, state it in report.md and why: bounded-column (cap container max-width, center, full-bleed backgrounds), or fill-the-screen (scale root font-size up at ≥1920/2560/3840 — the default for "same design, bigger"). Requires everything in rem.
- **Component reuse — within AND across screens.** If a similar component already exists — in THIS screen or in the shared library any earlier screen built — reuse it. Minor variation → reuse the same block + a BEM modifier class, never a near-duplicate. Cross-screen reuse is backed by a shared SCSS library + registry (see below); Phase 2's reuse map covers within-screen repeats. The rule is: **never re-author CSS/markup for a component that already exists.**
- **Lighthouse ≥90** in Performance, Accessibility, Best-Practices, SEO. Self-host fonts (woff2, `font-display: swap`, preload the above-the-fold font), lazy-load below-fold images with explicit `width`/`height` (or `aspect-ratio`), serve WebP with fallback, defer non-critical JS, animate only `transform`/`opacity`.
- **Tasteful animations.** On-load + on-scroll (IntersectionObserver): fade-up/in, slide, stagger — trigger once, smooth easing. Under `prefers-reduced-motion: reduce`, render the FINAL state (no elements stuck at opacity:0) — this is both correct a11y and what keeps the verify screenshot stable.
- **Accessibility.** Semantic landmarks, single logical h1, descriptive alt / aria-hidden on decorative SVGs, visible focus, full keyboard operability, WCAG AA contrast.
- **Token priority.** Optimize token consumption is the LOWEST priority. Never trade code quality or accuracy for fewer tokens.

## Shared library — cross-screen reuse (build a component ONCE)

A component built for one screen must be reused by every later screen, not re-authored. This is enforced by a shared source library the whole project draws from:

```
shared/scss/
  base/_tokens.scss        the ONE design system (colors, type, spacing, radii, …).
                           The FIRST screen establishes it from get_variable_defs;
                           later screens EXTEND it (add missing tokens), never fork.
  utilities/_mixins.scss    respond-to() / fluid() / rem() — already shipped, design-agnostic.
  components/_*.scss        reusable BEM blocks (button, card, nav-item, tag, …).
shared/components.json      the REGISTRY — catalog of every shared component.
```

A screen `@use`s the shared library from the repo root (build.mjs resolves it):
```scss
@use 'shared/scss/utilities/mixins' as *;
@use 'shared/scss/base/tokens' as t;
@use 'shared/scss/components/card';     // reused — no card CSS re-authored here
@use 'sections/hero';                   // only THIS screen's own section styles
```
The compiled `css/main.css` still contains everything the screen needs (self-contained, WordPress-friendly) — only the SOURCE is shared.

**The workflow (do this every screen):**
1. Before planning components, run `node scripts/registry.mjs list` and read `shared/components.json`. Match the design's UI against what already exists.
2. Exact match → `@use` the shared partial, reuse its class. Minor variation → `node scripts/registry.mjs add-variant <name> <modifier>` and use a modifier class. Genuinely new → build it in `shared/scss/components/`, then `node scripts/registry.mjs add <name> --class <bem> --source <path> --screen <name>`.
3. Record reuse: `node scripts/registry.mjs use <name> --screen <name>`.
4. First screen only: after writing `shared/scss/base/_tokens.scss`, run `node scripts/registry.mjs tokens <screen>`.

Tokens: reconcile against the shared set — if this screen's `get_variable_defs` introduces a genuinely new token, ADD it to `shared/scss/base/_tokens.scss`; if a value conflicts with an existing token, flag it in report.md (design-system drift) rather than silently forking.

## Model routing

Judgment concentrates in three places: token/component planning, the build, and visual QA. The build stays in the main loop for coherence and reuse.

| Phase | Who | Model | Why |
|---|---|---|---|
| 1 Extract | main loop (MCP; Bash for REST fallback) | inherit | tool calls, deterministic |
| 2 Plan | main loop, or `figma-spec-analyst` for large pages | sonnet | token + component-reuse map |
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

## Phase 1 — Extract (Figma MCP primary)

Prefer the Figma MCP — it returns curated, code-oriented context and, crucially, real design tokens. Run in this order and record results:

1. `get_metadata` on the target node — the full section/layer tree.
2. **Read the frame width from the root node and state it explicitly** (e.g. "canonical design width = 1440"). Do not assume 1440. Everything scales from this. Write `{ nodeId, fileKey, frameWidth, frameHeight, url }` to `screens/<name>/meta.json` (the gate reads frame dims here).
3. `get_variable_defs` — pull color styles, type styles, spacing/radius scales. **These become your SCSS variables verbatim** in `base/_tokens.scss`. This is the single biggest accuracy lever v2 lacked.
4. `get_design_context` on each major section — exact layout (auto-layout direction, gaps, padding, alignment), dimensions, colors, typography, radii, shadows, effects.
5. `get_screenshot` of the full frame (→ `reference/desktop.png`, the pixel ground truth) and of each section. If the file has tablet/mobile frames, screenshot those too → `reference/tablet.png` / `reference/mobile.png` and match them; if not, adapt sensibly and mark "inferred, not designed" in report.md.
6. `download_assets` — export every image/SVG/icon to `assets/`. Then `node scripts/optimize-assets.mjs screens/<name>` (SVGO + WebP).

**REST fallback** (headless/cron runs where the claude.ai MCP isn't authenticated, or bulk geometry):
```bash
node scripts/figma-fetch.mjs "<figma-url>" --out screens/<name>   # design.json, styles.json, meta.json
node scripts/figma-assets.mjs screens/<name>                      # reference/reference@2x.png + assets
```
`design.json` is multi-MB — never read it whole; query with `node scripts/spec.mjs screens/<name> <nodeId>`. The gate reads `reference/reference@2x.png` if `reference/desktop.png` is absent, and computes frame dims from `design.json` if `meta.json` lacks `frameWidth`.

Font plan rule: identify exact families/weights/styles/line-heights/letter-spacing. Self-host as woff2 in `assets/fonts/` (or reuse `shared/fonts/`). If a family isn't obtainable, substitute the closest match and **record it prominently in report.md** — substitutions are the #1 cause of pixel drift.

## Phase 2 — Plan (write it before any code)

Produce, in the report or as working notes:

1. **Section map** — each direct child of the root, top→bottom: name, node-id, y-offset, height, layout.
2. **Component inventory / reuse map** — FIRST run `node scripts/registry.mjs list` to see what the shared library already has. Then scan ALL sections for repeated UI (buttons, cards, list items, nav items, tags, stat blocks). For each, decide: reuse an existing shared component (which one), reuse-with-a-new-modifier (which variant), or genuinely new (goes into `shared/scss/components/` + registry). Give the canonical block, its variants, and the BEM modifier per variant. This prevents duplication both within the screen and across screens — build each component ONCE, then compose.
3. **Token table** — from `get_variable_defs` verbatim → `base/_tokens.scss` SCSS variables (colors, type scale, spacing, radii, shadows, z-index, transitions/easings, breakpoints). Cross-check style names for readable variable names.
4. **Font plan** — families/weights, self-host vs substitute, which to preload.
5. **Animation inventory** — on-load and on-scroll reveals per section; Figma Smart-Animate easings (`GENTLE` ≈ `cubic-bezier(0.4,0,0.2,1)`, `EASE_OUT` ≈ `cubic-bezier(0,0,0.2,1)`). Map to IO + CSS transitions.
6. **4K scaling strategy** — bounded-column vs fill-the-screen, with the reason.
7. **Asset inventory** — every image/icon and its optimized target.

For large pages, spawn `figma-spec-analyst` to produce this; otherwise do it yourself. Only after the plan is written do you generate code.

## Phase 3 — Build (single coherent context)

Order matters — build the shared layer first so everything downstream reuses it:

1. **Tokens** — reconcile against `shared/scss/base/_tokens.scss`: extend it with any new tokens from `get_variable_defs` (first screen creates it + `registry.mjs tokens <screen>`). Then screen-local `base/_reset.scss`, `_typography.scss`, `_root.scss` (root font-size + large-screen scaling) as needed.
2. **Mixins** — reuse the shipped `shared/scss/utilities/mixins` (`respond-to`, `fluid`, `rem`). Add a screen-local mixin only if genuinely one-off.
3. **Components** — for each block in the reuse map: reuse the shared partial (`@use 'shared/scss/components/x'`), or add a modifier to it, or build a NEW one in `shared/scss/components/` and register it (`registry.mjs add …`). Build each ONCE. `layout/` (container/grid/header/footer) likewise favors shared.
4. `sections/` — each section composes shared components + layout; write only the genuinely section-specific rules here.
5. `main.scss` — `@use` shared (mixins, tokens, components) + local layers in cascade order. `index.src.html` (`<head>`, self-hosted font preloads, `<link rel="stylesheet" href="css/main.css">`, `@include` markers, deferred `js/main.js`). Section partials in `sections/*.html`. Record reuse: `registry.mjs use <component> --screen <name>`.
6. `node scripts/assemble.mjs screens/<name>` → `index.html`. `node scripts/build.mjs screens/<name>` → `css/main.css`.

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

When the verify loop teaches you a NEW rule, append it here AND to `.claude/agents/figma-section-builder.md` — these files are the system's memory.

## Phase 4 — Verify loop (the multi-metric gate is what makes it done)

1. Serve: `python3 -m http.server 8077 --directory screens/<name>` (run_in_background).
2. Inner loop (fast): `node scripts/verify.mjs screens/<name> --skip-lighthouse` — compiles SCSS, pixel-diffs at the design width, checks all 9 breakpoints for overflow, checks console/404. Fix failures and repeat.
   - Pixel/layout fails → spawn one `figma-visual-qa` agent per failing band with the diff PNG + build/reference paths; apply the REAL fixes (ignore NOISE).
   - Responsive fails → read the named offenders in `verify/summary.json`, fix those elements (learned rule 12).
3. Final run (mandatory before done): `node scripts/verify.mjs screens/<name>` — full run WITH Lighthouse.
   - Lighthouse <90 → read the top issues in the FAIL output / `verify/lighthouse.json`, fix the specific causes (unoptimized images → re-run `optimize-assets`; render-blocking → defer JS/inline critical CSS; CLS → add dimensions; a11y → contrast/labels/landmarks), re-run.
4. **Done = one clean full run (Lighthouse included) with zero failures.** Re-run once after any final edit to confirm nothing regressed. "Close" is not done — the gate decides, not you.
5. After the gate passes: eyeball the served page against the reference once end-to-end and exercise interactions (nav/drawer, hovers, scroll animations, counters) with Playwright — the gate catches geometry, overflow, and perf; you catch "feel" (easing, animation presence).

Threshold guidance: pixel default is `--threshold 6` (relaxed vs v2's 3.5 — fluid `clamp()`/rem introduce sub-pixel differences, and the reference is a resampled export). A structural error (drifted section, missing element, extra line) still exceeds it. If a band fails ONLY from a large photo region, confirm via a QA agent; if genuinely resampling noise, raise `--threshold` for that run and justify in report.md. Never relax the responsive, clean, or Lighthouse checks.

## Phase 5 — Report & handoff

Write `screens/<name>/report.md`: canonical design width; token table; **component reuse map** (which blocks/variants exist — the WP team needs this for repeatable blocks); font substitutions; chosen 4K scaling strategy + breakpoint map; animations implemented (with Figma source values); verify summary (pixel bands, breakpoint results) + Lighthouse scores from `verify/summary.json`; known acceptable deviations; designer questions (missing hover/mobile frames, unfetchable variants); WordPress conversion notes (dynamic content slots). List anything unfetchable (custom fonts, Lottie, video fills) — never silently approximate.

## Hard rules

- NEVER hardcode the PAT anywhere except `.env`.
- NEVER mark a screen done without a clean full `verify.mjs` run WITH Lighthouse.
- NEVER let an agent (or yourself) eyeball-approve what the gate measures.
- NEVER author raw CSS — author SCSS and compile. NEVER emit px where rem applies.
- NEVER re-author a component that already exists — in this screen's reuse map OR in `shared/components.json`. Consult `registry.mjs list` before building; reuse the shared partial + a modifier class for variations.
- ALWAYS append newly learned defect-rules to Phase 3's list (and the builder agent's copy).
