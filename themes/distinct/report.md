# distinct theme — conversion report (home screen)

Source: `~/figma-template-test/screens/home` → ACF Flexible Content theme, key fields editable.
Gate: `node scripts/verify.mjs themes/distinct` → **PASS** (0 failures). Reviewer (opus): **approved, no blockers**.

## Structure

- 8 flexible layouts on pages (`page_sections` field group, ACF JSON sync): hero, value, who-uses, compliance, how-it-works, about, resources, cta
- Theme chrome (not editable layouts): nav → `header.php`, footer → `footer.php`
- `front-page.php` renders ACF rows when present, else the hardcoded default section order — theme renders pixel-identical to the static build on a bare WP install **without ACF**
- CSS/assets copied verbatim from the static build; markup parity confirmed by review

## Editable fields per section (first pass)

| Section | Fields |
|---|---|
| hero | title (rich), copy, cta_label, cta_url, photo_1–3 |
| value | pill, heading (rich), lede |
| who-uses | pill, title (rich), panel_title, panel_desc, cta_label, cta_url, photo |
| compliance | heading (rich) |
| how-it-works | pill, title (rich), subtitle, cta_label, cta_url, photo |
| about | pill, title (rich), para_1, para_2, cta_label, cta_url |
| resources | title (rich), feature_badge, feature_title, feature_excerpt, feature_image, author_avatar, author_name, date |
| cta | title (rich), copy, cta_label, cta_url |

"rich" = wysiwyg via `dt_rich()` (self-escaping, unwraps wpautop `<p>`).

## Hardcoded by design (second-pass repeater candidates)

- value: 4-card grid; comparison diagram labels
- who-uses: 3 tab cards; panel bullet list (note: only the "Experiential Agencies & Vendors" tab panel has real content — matches the static build, other Figma tab variants were never fetched)
- compliance: 5 badge SVGs (note: badge filenames don't match alts, e.g. `ccpa-*-1` is the GDPR badge — preserved from source)
- how-it-works: 4-step grid
- about: stats grid (contains placeholder copy from Figma: `#M`, `#%`, `#`)
- resources: 3 small list items — should become a posts query in a real build
- nav/footer: all links `#`, text hardcoded; wire `wp_nav_menu` + repeaters later if needed
- All mock-UI cards (notification, equalizer, ACT capture, counter, profile/POS) — illustrative chrome

## Known limits / manual steps

1. **No PHP runtime lint ran** (no local php; docker daemon down). Reviewer checked syntax by inspection. First boot in wp-env/LocalWP confirms.
2. **Pixel parity in WP is unverified** — static gate only. To verify: install theme + ACF Pro, create a front page, compare against `screens/home/index.html`.
3. ACF Pro required for editing; without it the theme renders defaults.
4. `about-us` screen not yet converted — run `/html-to-wp ~/figma-template-test/screens/about-us distinct` to extend this theme.
