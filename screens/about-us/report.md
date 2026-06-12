# about-us — build report

Source: Figma frame `10367-364` (Distinct Website / About Us), 1440×4663.
Gate: PASS — two consecutive `verify.mjs` runs, no edits in between.

## Verify summary (threshold 3.5%/band)

| Band | Diff | Result |
|---|---|---|
| y=0 | 1.32% | PASS |
| y=900 | 1.74% | PASS |
| y=1800 | 1.58% | PASS |
| y=2700 | 1.01% | PASS |
| y=3600 | 3.13% | PASS (was 11.44% — see fixes) |
| y=4500 | 0.73% | PASS |

Page height 4664px vs design 4663px (+1px, within ±8 gate).
Residual 3.13% on y=3600 is blur-resampling noise on the CTA glow — visually checked, no structural drift.

## Fixes made during the verify loop (band y=3600)

1. **CTA glow blobs rebuilt as exact vector paths.** Vector 1/2 (nodes 10367:712/713) are wedge-shaped `fillGeometry` paths, not ellipses; the previous `border-radius:50%` div approximation washed glow across the whole card. Now inline SVGs with exact paths + `filter: blur(143.4px)` (`sections/cta.html`, `css/cta.css`).
2. **Bar-chart mask corrected.** Rectangle 6 (10367:715) is a horizontal alpha-gradient mask (right→left: visible 0%, transparent 33–75.4%, visible 100%) clipping to its own 1549×532 bounds — implemented with `mask-image` + `mask-size` + `mask-position` on `.cta-bars`; replaced an incorrect darkening overlay.
3. **Bar container repositioned** from Group 3's bbox (-46,158.1) to Frame 1's (-61,144.1) — bar coordinates are relative to the Frame, not the Group (15px shift).
4. **Footer nav columns pinned.** `.footer-nav-col` got `flex-shrink:0; white-space:nowrap; overflow:visible` — columns were shrinking below their 76px/112px design widths, wrapping "Quick links"/"Terms of Service" and drifting everything below +21px. (Figma's own layout overflows the 274px FILL parent: 76+120+112=308.)
5. **Removed `loading="lazy"`** from footer images — full-page capture races lazy-load, leaving blank images in build.png.

All five patterns were appended to the skill/builder "Learned rules" (test clone + template repo).

## Fonts

- Rethink Sans 700 (headings) — Google Fonts, no substitution.
- Inter 400/500/600/700 (body/UI) — Google Fonts, no substitution.
- Space Grotesk 400/600/700 — Google Fonts, no substitution.

## Animations & interactions implemented

| Element | Figma source | Implementation |
|---|---|---|
| CTA button (10367:759) | ON_HOVER → 10219:266, SMART_ANIMATE QUICK 744ms | bg `#020dfd→#31c4ce`, text `→#020a0a`, `transition 744ms` — verified via Playwright |
| Footer demo button (…8172) | ON_HOVER → 10258:2076, QUICK 496ms | same pattern, 496ms + arrow `invert(1)` — verified via Playwright |
| Nav menu links | ON_HOVER → 10440:916 | hover style in `nav.css` |
| Footer logo | ON_CLICK → https://distinct.so (new tab) | anchor `href` |
| BG wave (10390:998) | MOUSE_ENTER SMART_ANIMATE GENTLE 5.11s → 10350:2432 | gradient drift on hover, GENTLE cubic-bezier(0.4,0,0.2,1) |
| About hero (10598:3519) | AFTER_TIMEOUT 1.5s SMART_ANIMATE GENTLE 1.28s → 10598:3369 | entrance animation, 1.5s delay |

## Known acceptable deviations

- CTA glow is a CSS `blur()` of the exact paths; Figma's renderer blurs slightly differently → the residual 3.13% band noise.
- Hero/photo regions: ≤1.7% resampling noise from the downscaled reference export.
- Responsive behavior below 1024px is inferred, not designed (no mobile frames supplied).

## Designer questions

1. **FAQ accordion**: the design defines NO click interactions and only item 1 has answer content. Items 2–7 are static closed rows with empty answer regions. Need open-state content + interaction spec to wire up a real accordion (markup is ARIA-ready: `aria-expanded`/`aria-controls` in place).
2. Should the footer link columns really overflow their 274px container (as Figma draws), or should the 120px column gap shrink?

## WordPress conversion notes

- Sections are self-contained partials (`sections/*.html` + one CSS file each) — map 1:1 to blocks.
- Repeatable blocks: FAQ items (`.faq-group`/`.faq-item`), footer nav columns, about-block cards.
- Dynamic slots: hero heading/copy, FAQ Q&A, footer links/copyright year, CTA copy + button labels/URLs.
- No JS shipped — all behavior is CSS-only; an accordion script will be needed once FAQ content/interaction is specified.
