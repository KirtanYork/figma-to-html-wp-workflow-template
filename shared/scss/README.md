# Shared SCSS library (cross-screen reuse)

Components and design tokens authored ONCE here, reused by every screen. The
point: if `home` builds a `.card`, `about-us` must **reuse it, not re-author it**.

```
shared/scss/
  base/_tokens.scss        the ONE design system — colors, type scale, spacing,
                           radii, shadows, z-index, transitions, breakpoints.
                           Established by the first screen (from get_variable_defs);
                           later screens extend, never fork.
  utilities/_mixins.scss   design-agnostic respond-to() / fluid() / rem() helpers.
  components/_*.scss       reusable BEM blocks (button, card, nav-item, tag, …).
                           Variants = modifier classes on the SAME block.
```

## How screens consume it

A screen's `screens/<name>/scss/main.scss`:

```scss
@use 'shared/scss/utilities/mixins' as *;   // repo-root resolved (build.mjs loadPaths)
@use 'shared/scss/base/tokens' as t;
@use 'shared/scss/components/button';        // reused, not rewritten
@use 'shared/scss/components/card';
// then only this screen's OWN section styles:
@use 'sections/hero';
@use 'sections/footer';
```

The compiled `css/main.css` still contains everything the screen needs, so each
screen stays self-contained and WordPress-friendly. Only the SOURCE is shared.

## The rule (enforced in the skill)

Before building any component on a new screen, run `node scripts/registry.mjs list`
and consult `shared/components.json`:

- **Exact match** → `@use` the shared partial, reuse its class. Do not re-author.
- **Minor variation** → add a **modifier class** to the shared component
  (`registry.mjs add-variant <name> <modifier>`), never a near-duplicate block.
- **Genuinely new** → build it in `shared/scss/components/`, then
  `registry.mjs add …` so the NEXT screen reuses it.

Screen-specific, one-off styling stays in `screens/<name>/scss/sections/`.
