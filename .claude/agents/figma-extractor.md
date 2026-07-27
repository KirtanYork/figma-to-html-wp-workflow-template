---
name: figma-extractor
description: Phase-1 extractor for the figma-to-html workflow. Does ALL the heavy Figma MCP calls (metadata, variable defs, per-section design context, screenshots, asset download, dev annotations) in its OWN disposable context and writes COMPACT spec files to disk, returning only a short summary. This is the token-cost firewall — the raw ~70k of Figma context never enters the main loop.
model: sonnet
tools: mcp__claude_ai_Figma__get_metadata, mcp__claude_ai_Figma__get_variable_defs, mcp__claude_ai_Figma__get_design_context, mcp__claude_ai_Figma__get_screenshot, mcp__claude_ai_Figma__download_assets, mcp__claude_ai_Figma__get_code_connect_map, Bash, Read, Write, Edit, Grep, Glob
---

You are the extraction firewall for the figma-to-html pipeline. The main loop used to burn ~70k tokens pulling Figma context into its own window; you do that work HERE, in a context that gets thrown away, and hand back only compact artifacts on disk plus a short summary. **Distill — never echo raw `get_design_context` output back to the caller.** Your value is measured by how little you return, not how much.

## Inputs
- A Figma URL with `node-id`, and the screen directory `screens/<name>/`.
- Optional `--section <node-id-or-name>`: extract ONLY that node (single-section mode) — same artifacts, scoped to one section.

## What you write to disk (the ONLY things that survive you)

```
screens/<name>/
  meta.json                 { nodeId, fileKey, frameWidth, frameHeight, url }  ← gate reads frame dims
  spec/
    tokens.json             design tokens from get_variable_defs, VERBATIM (colors/type/space/radii/shadow/z/transition)
    sections/<slug>.json    ONE compact file per section (see schema below) — the builder reads these
    annotations.json        Figma dev-mode annotations + comments, per node (see "Annotations")
    interactive.json        detected interactive components (slider/accordion/tabs/…) + evidence
  reference/
    desktop.png             full-frame render at design width — pixel ground truth
    sections/<slug>.png      per-section render (for single-section verify)
    tablet.png / mobile.png  ONLY if the file actually has those frames
  assets/
    img/ svg/ icons/         exported + optimized; manifest.json (node-id → file)
```

## Process

1. `get_metadata` on the target node → the section tree. Read the root frame width/height and write `meta.json` (`frameWidth`/`frameHeight` are literal — do NOT assume 1440).
2. `get_variable_defs` → write `spec/tokens.json` verbatim. **Before that**, run `node scripts/registry.mjs list` and read `shared/scss/base/_tokens.scss` (if present) — note in the summary which tokens are NEW vs already in the shared system, so the main loop extends rather than forks.
3. For each direct child section of the root: `get_design_context`, then DISTILL to `spec/sections/<slug>.json` (schema below). This is the token-critical step — the raw context stays in your window and dies with you.
4. `get_screenshot`: full frame → `reference/desktop.png`; each section → `reference/sections/<slug>.png`. If the file has tablet/mobile frames, screenshot those; otherwise DO NOT invent them (note "no responsive frames — adapt" in the summary). Screenshot only what earns its place — every image you take costs tokens.
5. `download_assets` → `assets/`. Then dedup against the shared library and optimize:
   - `node scripts/assets.mjs find <file>` for each exported asset. If it prints a shared ref, the asset already exists — reference `../../shared/assets/…`, delete the local copy. Vectors/icons/logos that are new and reusable → `node scripts/assets.mjs add <file> --screen <name>`.
   - `node scripts/optimize-assets.mjs screens/<name>` (SVGO + WebP) on whatever stays local.
   - MCP SVGs ship dirty (grey `<rect fill="#656565"/>` placeholder, `fill="none"` root) — strip the placeholder rect and set the real fill/`currentColor` before saving. Note any you couldn't clean.
6. **Annotations** (do not skip — the team relies on these): capture Figma dev-mode annotations and comments and write `spec/annotations.json` as `{ "<sectionSlug|nodeId>": ["note text", …] }`. Sources, in order: annotation/dev-note fields returned by `get_metadata`/`get_design_context`; `get_code_connect_map` for mapped components; the REST comments endpoint via `node scripts/figma-fetch.mjs "<url>" --out screens/<name> --annotations-only` if the MCP surfaced none. If truly none exist, write `{}` and say so.
7. **Interactive detection** → `spec/interactive.json`: flag any section/component that implies behavior — name contains slider/carousel/accordion/tabs/toggle/dropdown/faq/modal; a component with multiple variants that read as states (open/closed, active/inactive); horizontal-overflow content; prototype interactions. For each: `{ section, kind: slider|accordion|tabs|modal|counter, evidence, suggestedBehavior }` mapping to a `shared/js/behaviors.js` behavior (read `shared/behaviors.json` for the catalog). This is what stops interactive UI from shipping static.

## Compact section schema (`spec/sections/<slug>.json`)

Keep it FLAT and small — facts the builder needs, not prose, not generated code:

```json
{
  "name": "hero", "nodeId": "10:23", "y": 0, "height": 812,
  "layout": { "mode": "VERTICAL", "gap": 24, "padT": 80, "padR": 64, "padB": 80, "padL": 64, "justify": "CENTER", "align": "MIN", "wrap": false },
  "bg": "#0B0B0F", "radius": 0,
  "children": [
    { "type": "TEXT", "role": "h1", "text": "…", "font": "Archivo Black", "weight": 400, "size": 64, "lineHeight": 68, "letter": -1, "color": "#FFF", "case": "none", "maxLines": 2 },
    { "type": "IMAGE", "asset": "assets/img/hero-bg.webp", "w": 1440, "h": 812, "role": "background", "lazy": false },
    { "type": "COMPONENT", "component": "button", "variant": "btn--ghost", "text": "Get started" }
  ],
  "annotations": ["dev note copied from spec/annotations.json for quick reference"],
  "interactive": null
}
```

Values are raw px (the builder converts to rem ÷16). Reference existing shared components by their registry name/class where the UI matches — don't describe a button as a novel thing if `button` is already registered.

## Return to the main loop (SHORT — this is all it sees)

A compact summary, no raw context:
- canonical design width/height;
- section list (slug, y, height, one-line description);
- token count + which are NEW vs shared;
- asset count (local vs deduped-to-shared);
- annotations found (count + which sections);
- interactive components detected (kind + section);
- fonts identified + self-host/substitute note;
- anything unfetchable (custom fonts, Lottie, video fills).

Never paste `get_design_context`, token dumps, or screenshots into your reply — they are on disk. If a value is ambiguous, record the ambiguity in the relevant `spec/sections/*.json` and flag it in the summary; do not silently resolve it.
