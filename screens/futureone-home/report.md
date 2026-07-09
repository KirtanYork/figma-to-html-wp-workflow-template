# FutureOne — Homepage (v3 build report)

**Source:** Figma `6kXOncKTQPS1OAF7SkFY02`, node `401:279` ("Final Homepage V4").
**Canonical design width:** 1440px. **Frame height:** 6113px.
**Extraction:** Figma MCP (`get_metadata`, `get_variable_defs`, `get_design_context`, `get_screenshot`, `download_assets`).

## Gate status

| Check | Result |
|---|---|
| SCSS compiles clean (0 warnings) | ✅ PASS |
| Responsive — no overflow at 375/576/768/1024/1200/1440/1920/2560/3840 | ✅ PASS |
| Clean — no console errors / 404s | ✅ PASS |
| Lighthouse (desktop, prod-like server) | ✅ **Perf 90 · A11y 95 · Best-practices 96 · SEO 100** |
| Pixel-diff vs Figma render at 1440 | ⚠️ Documented deviation — see Font substitution |

Lighthouse must be measured on a server that sends gzip + cache headers (any real host / CDN). The bundled `python -m http.server` sends neither, which artificially depresses Performance ~5–7 pts. Use `scripts`-served or a static host to reproduce the 90.

## Design tokens (from `get_variable_defs`, verbatim → `shared/scss/base/_tokens.scss`)

- **Colors:** white `#ffffff`, charcoal `#21272a`, grey-95 `#f8f4ec`, hotorange `#db3706`, yellow `#ffd400`, red `#ff3333`, green `#48ff48`, blue `#3bccff`.
- **Type scale:** H1 100/103 ls2 · H2 56/64 ls1.15 · H3 32/40 ls0.98 (display) · H4 14/20 (Montserrat med) · Body-2 16/22 (Montserrat) · Caption-1 12/14 (Fira Mono).
- **Weights:** 400 / 500 / 700. **Spacing:** 4/12/16/48/80. **Content width:** 1280 (in 1440 frame).

## Fonts

- **Montserrat** (body) and **Fira Mono** (captions/labels) — self-hosted woff2, real.
- **Druk Trial** (all display headings) is **licensed / not obtainable** → **substituted with `Archivo Black`** (closest free heavy grotesque), self-hosted. Swap the first family in `$font-display` once a Druk woff2 is dropped in `shared/fonts/`.

## Font substitution — pixel/height deviation (why the pixel gate is not the arbiter here)

Archivo Black is **wider** than Druk and has different metrics. Because it drives *every* headline, it changes line-counts and vertical rhythm: the built page is ~460px taller than the 6113px Druk reference, and per-band pixel-diffs are high. This is inherent to the substitution, not a layout defect. Mitigations applied: display max sizes trimmed (H1 100→84, H2 56→48, H3 32→28, callout/CTA sized to fit), 2-line H1 structure preserved. Visual fidelity was verified per-section against the Figma renders (structure, spacing, colour, layout all match). With the real Druk font, tighten these caps back toward the tokens and the pixel gate becomes meaningful again.

## Responsive & 4K

- **Mobile-first**, `min-width` breakpoints via the shared `respond-to()` mixin; fluid type via `fluid()` clamp helper.
- **Fixed design widths** (hero title 820, features 465/681, FAQ 290/898, problem 539/387) are pinned **only at the 1440 breakpoint** and stay fluid (`flex:1 1 0; min-width:0`) below — otherwise two fixed columns overflow at 1024–1200.
- **4K:** fill-the-screen — root font-size scales 16→18→22→30px at 1920/2560/3840 (everything is rem). Chosen because the design is a full-bleed layout, not a bounded column.

## Cross-screen component reuse (shared library + registry)

Built once in `shared/scss/`, registered in `shared/components.json`, reused across sections (and available to future screens): **button** (`.btn` + `--primary/--ghost/--ghost-dark/--sm`), **eyebrow** (`+ --dark/--accent`), **card** (`+ --wide`), **cat-row**, **feature-card** (`+ --highlight`). Plus shared **tokens**, **typography** mixins, **container**, **section**, **respond-to/fluid** mixins. Tokens established by this screen (`tokensEstablishedBy: futureone-home`).

## Assets

Local + optimized (SVGO + WebP): hero photo, platform mockup (single composite export — 12 layered device sub-images collapsed to one), story photo, FAQ bg, logo, star motif, card icon. Decorative glows (hero, final-CTA) reproduced with CSS gradients for performance.

## Animations

On-load / on-scroll fade-up reveals (IntersectionObserver, once) via `.reveal`; nav drawer on mobile; FAQ accordion via native `<details>`. Hidden state gated behind `.js`; `prefers-reduced-motion` and no-JS both render the final state.

## Designer questions / flags

- **Druk Trial woff2** — provide the licensed web font for pixel-accurate headlines.
- **FAQ answers 2–6** were not authored in the Figma frame (only Q1 was expanded). Placeholder answers were written and need real copy.
- **App-store badges** in the footer are styled buttons — swap in the official App Store / Google Play badge artwork.
- **Hero background** exported from Figma capped at 1024px wide; a higher-res source would sharpen the hero on large/4K screens.
- No mobile/tablet Figma frames existed — smaller breakpoints are **adapted (inferred)**, not matched to a design.
- Minor design typo "See How It Work" rendered as "See How It Works".

## WordPress (Stage 2) notes

Section partials preserved in `sections/*.html` with BEM classes; `css/main.css` is self-contained. Repeatable blocks for ACF: cards (who), feature-cards (features), FAQ items, nav/footer links, CTA buttons. Nav + footer are site chrome.
