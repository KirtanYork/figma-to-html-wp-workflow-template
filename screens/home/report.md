# Home Screen — Verify Report

**Figma source:** `Distinct Website` file `Az0oElixiDW2yiFhfq5grG`, node `10443:969` (Home, 1440×7017)
**Build:** `screens/home/index.html` — renders 1440×7019 (+2px, sub-section rounding)
**Verified:** 2026-06-11, Chromium 1440px viewport, full-page screenshot vs `reference/reference@2x.png` (Figma export, rendered at 1.822x — capped by export size limit, not true 2x)

## Verify loop result

3 screenshot/compare passes. Passes 2 and 3 produced identical diff numbers — converged.

Pixel diff per 900px band (threshold 0.15, pixelmatch):

| Band (y) | Section(s) | Diff | Notes |
|---|---|---|---|
| 0 | Nav + Hero | 1.70% | glyph antialiasing + photo resampling |
| 900 | Value | 2.73% | glyph edges only (reference is downscaled from 1.82x → soft glyph edges flag on every letter) |
| 1800 | Who Uses | 2.73% | card photos resampling + glyph edges |
| 2700 | Experiential + Compliance | 3.27% | tent photo resampling (largest photo on page) + glyph edges |
| 3600 | How It Works | 1.59% | — |
| 4500 | About | 1.34% | — |
| 5400 | Resources | 1.12% | — |
| 6300 | CTA + Footer | 1.19% | — |

Section y-offsets and heights all within ±2px of `design.json` (measured via DOM `getBoundingClientRect` vs Figma `absoluteBoundingBox`).

## Fixes made during verify loop

1. **Footer CTA button wrapped to 2 lines** — text+padding computes to exactly the 288px design width; subpixel rounding tipped it over. Added `white-space: nowrap` to `.btn-primary` (base.css).
2. **Resources feature excerpt rendered 3 lines (72px) vs Figma's clipped 2 lines (48px)** — Figma clips the text node with ellipsis. Added `-webkit-line-clamp: 2` to `.resources__feature-excerpt` and `.resources__item-excerpt` (matches reference render exactly, including "…the future of event…" truncation).
3. **Resources badge 31px vs 29px** — Figma stroke is INSIDE; reduced padding to `3px 11px` to absorb the 1px border.
4. **404 on `js/main.js`** — dangling template reference, no JS depends on it; removed the script tag from `index.html` and `index.src.html`. Console now clean.

## Known acceptable deviations

- **Footer CTA caption line break**: Figma breaks "…in action? Schedule / a demo today."; browser breaks "…in action? / Schedule a demo today." — Inter renders ~1–2px wider in browser than in Figma's text engine at 14px. Same words, same 2 lines.
- **Photo regions** flag in pixel diff due to resampling (reference exported at 1.822x, build at 1x) — crops/positions verified visually identical.

## Fonts

All families available on Google Fonts — **no substitutions**: Rethink Sans 700 (headings), Inter 400/500/600/700/800 (body), Space Grotesk, Plus Jakarta Sans. Loaded via fonts.googleapis.com (self-host before production if needed).

## Animations implemented (from Figma values)

- `hero-bar-pulse` — equalizer card bars (hero.css)
- `hero-live-blink` — "Live" dot on the 9,000 ACT counter (hero.css)
- `hero-pulse` — circle-pulse instances 10487:2792/2899 (hero.css)
- `who-pulse` — POS interaction pulse in Who Uses tabs (who-uses.css)
- Button hover: background shift + arrow translateX (no designed hover frames in Figma — inferred, noted per skill rules)
- Who Uses tabs: ON_CLICK → CHANGE_TO interaction; destination variants (10302:3208/3209) are outside the fetched frame, so only active-card styling toggles (inline script in who-uses section)

## Needs designer input

- Mobile/tablet frames not in the file — responsive collapse below 1024px/768px is **inferred, not designed**.
- Hover states for nav links and resource cards not designed — subtle opacity/color shifts added.
- Who Uses tab destination variants (10302:3208/3209) not fetchable from this frame — detail panel content is static.

## WordPress conversion notes

- **Repeatable blocks**: Who Uses cards (3×), How It Works steps (4×), Resources items (1 feature + 3 list), compliance badges (5×), footer link columns.
- **Dynamic content**: Resources section → latest posts query (badge = category, meta = author/date); hero counter "9,000" → live stat endpoint; footer year.
- **Statics**: hero collage, value diagram, about profile-enrichment orbit are bespoke compositions — keep as hand-built block templates, not editor-assembled.
