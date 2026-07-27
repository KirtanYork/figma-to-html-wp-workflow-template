# Figma → HTML → WordPress Project

This project is a two-stage pipeline:

1. **Stage 1 — `figma-to-html` skill** (v3.1): Figma frame (or one `--section`) → production-grade, fully responsive HTML + **SCSS** (rem, BEM, mobile-first, fluid) + **centralized shared JS behaviors** with tasteful animations and **functional** interactive components, in `screens/<name>/`, reusing ONE shared fonts/CSS-source/JS/asset layer in `/shared/`. Extracted by a **disposable `figma-extractor` subagent** (Figma MCP; REST fallback) that keeps raw context out of the main loop, and gated by a **multi-metric gate** (`scripts/verify.mjs`): SCSS compiles clean + relaxed pixel-diff at the design width + no overflow across 9 breakpoints + no console/404 + interactive components function + Lighthouse ≥90 ×4 on **desktop AND mobile**.
2. **Stage 2 — `html-to-wordpress` skill**: `screens/<name>/` → ACF Flexible Content WordPress theme in `themes/<slug>/`, gated by a static verify (`scripts/wp/verify.mjs`) + opus review. (NOTE: Stage 2 still expects the v2 per-section CSS contract; it will be updated to consume the v3 SCSS output — `css/main.css` + BEM partials — in a follow-up pass. Confirm the contract before running Stage 2 on a v3 screen.)

Stages are independent: run Stage 1 alone for static delivery; run Stage 2 anytime after a screen passes its gate.

## The two commands

- User gives a Figma URL (or "build <screen> from figma") → invoke the `figma-to-html` skill.
- User asks to convert a screen to WordPress (or "/html-to-wp screens/<name> <theme-slug>") → invoke the `html-to-wordpress` skill. Stage 2 must NEVER run on a screen that hasn't passed the Stage 1 verify gate.

Everything — extraction, planning, the single-context build (or large-page fan-out), verify loops, reporting — is defined in the skills. Do not improvise an alternative process.

## Non-negotiables (Stage 1 — Figma → HTML, v3.1)

- **Extraction is offloaded to the `figma-extractor` subagent** — it makes all the heavy Figma-MCP calls (`get_metadata`, `get_variable_defs` → SCSS tokens verbatim, `get_design_context`, `get_screenshot`, `download_assets`, annotations) in its OWN context and writes compact `spec/` files; the main loop reads those, NOT raw context. This is the token firewall. The REST fetch (`figma-fetch.mjs` + `spec.mjs`) is a FALLBACK only. `FIGMA_PAT` lives ONLY in `.env` — never hardcode, never commit.
- **Build in ONE coherent context by default** (max component reuse). Fan out `figma-section-builder` agents only for large pages, and only after the shared token + component layer exists.
- **Author SCSS, compile to `css/main.css`.** Never author raw CSS. Convert every px to rem (÷16); px only for borders/hairlines.
- **Centralize everything reusable in `/shared/`; never copy per page.** Fonts (`shared/fonts/`), JS behaviors (`shared/js/behaviors.js` + `shared/behaviors.json`), reusable assets (`shared/assets/` + `scripts/assets.mjs` dedup), and SCSS components/tokens (`shared/scss/` + `shared/components.json`) are built ONCE and referenced (`../../shared/…`). Before building: `registry.mjs list`, `assets.mjs list/find`, read `shared/behaviors.json`. Only page-unique rasters and the compiled `css/main.css` are per-screen (self-contained for WordPress).
- **Interactive components (slider/accordion/tabs/modal/counter) ship FUNCTIONAL** via `shared/js/behaviors.js` (markup + `data-behavior` + CSS transitions) — never static, never per-page JS. Extend the shared library if a behavior is missing.
- **Honor `spec/annotations.json`** — Figma dev notes/comments are build requirements.
- A screen is done ONLY when `node scripts/verify.mjs screens/<name>` passes a full run **with Lighthouse on desktop AND mobile** (all 6 checks green: scss, pixel, responsive, clean, interactive, lighthouse). The gate decides, not visual judgment. The inner loop may use `--skip-lighthouse` for speed, but done requires a full pass. The dev server is served from the **repo root** so `../../shared/…` resolves.
- **A single section can be built/verified alone** via `--section <name>` (extractor + build + `assemble.mjs --section` + `verify.mjs --section` against `reference/sections/<name>.png`).
- **Token cost is a real constraint** (not "lowest priority"): offload extraction, read compact specs, reuse aggressively, `--skip-lighthouse` in the inner loop — but never trade the gate for tokens.
- All design values come from the design (`spec/` from the extractor, or `design.json` via `node scripts/spec.mjs` in fallback) — never guess, never round.
- New defect patterns discovered in verify loops get appended to the "Learned rules" list in `.claude/skills/figma-to-html/SKILL.md` AND `.claude/agents/figma-section-builder.md`.

## Non-negotiables (Stage 2 — HTML → WordPress)

- Markup parity with the source HTML is sacred: theme CSS is copied verbatim from `screens/<name>/css/`, so class names and structure must survive conversion unchanged.
- A conversion is done ONLY when `node scripts/wp/verify.mjs themes/<slug>` passes AND the `wp-theme-reviewer` agent returns no blockers.
- Editability scope is "key fields" (headings, copy, CTAs, content images) via `dt_field`/`dt_img`/`dt_rich` with original content as hardcoded defaults — the theme must render pixel-identical WITHOUT ACF installed.
- `acf-json/group_page_sections.json` and the enqueue list in `functions.php` are generated. Edit `acf-fragments/*.json` / re-run `scripts/wp/scaffold.mjs` instead of hand-editing.
- All echoed field output is escaped (`esc_html`/`esc_attr`/`esc_url`/`dt_rich`). No exceptions.
- New defect patterns get appended to "Learned rules" in `.claude/skills/html-to-wordpress/SKILL.md`.
- Preview: `cd themes/<slug> && npx @wp-playground/cli@latest server --auto-mount` (full WP in Node/WASM — no PHP or Docker needed).

## Model routing

Phase agents are registered in `.claude/agents/` with their models pinned:

Stage 1:
- `figma-extractor` (sonnet) — Phase 1, ALWAYS: all Figma-MCP calls + screenshots + annotations in a disposable context → compact `spec/` files + short summary (token firewall)
- `figma-spec-analyst` (sonnet) — Phase 2 plan (token table, component reuse map, interactive + annotation inventory) — used for large pages; the main loop does it inline otherwise
- `figma-section-builder` (sonnet) — Phase 3, LARGE PAGES ONLY, spawned after the shared token+component layer exists; parallel, 2–3 sections each, ONE message. Small/medium pages are built single-context by the main loop.
- `figma-visual-qa` (opus) — Phase 4 diagnosis of pixel-band and responsive-overflow failures, one per failing region

Stage 2:
- `wp-section-converter` (sonnet) — parallel, 2–3 sections each, ONE message; nav/footer are chrome (no ACF fragment)
- `wp-theme-reviewer` (opus) — after the static verify passes; escalation: a section failing review twice → respawn its converter with `model: opus`

Main loop (strongest available model) owns: spawning `figma-extractor` and reading its compact output, the plan, **the build itself for small/medium pages** (single coherent context = maximum component reuse), integration, the verify loop, fixes, and the report. It does NOT make the heavy extraction calls itself. If the session model is weaker than opus, still run the loop — the multi-metric gate compensates — but expect more iterations.

Pins are defaults, not ceilings: the orchestrator overrides per spawn via the Agent tool's `model` parameter, following the escalation rules in SKILL.md (stalled section → opus builder; band failing 3 iterations → strongest-available QA; trivial reruns → haiku). Agents never switch models mid-run.

## First run in a fresh clone

```bash
npm install            # also installs the Playwright chromium browser
cp .env.example .env   # then fill in FIGMA_PAT
```
