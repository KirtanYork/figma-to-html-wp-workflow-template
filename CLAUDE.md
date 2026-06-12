# Figma → HTML → WordPress Project

This project is a two-stage pipeline:

1. **Stage 1 — `figma-to-html` skill**: Figma frame → pixel-perfect static HTML/CSS/JS in `screens/<name>/`, gated by a numeric pixel-diff (`scripts/verify.mjs`).
2. **Stage 2 — `html-to-wordpress` skill**: `screens/<name>/` → ACF Flexible Content WordPress theme in `themes/<slug>/`, gated by a static verify (`scripts/wp/verify.mjs`) + opus review.

Stages are independent: run Stage 1 alone for static delivery; run Stage 2 anytime after a screen passes its gate.

## The two commands

- User gives a Figma URL (or "build <screen> from figma") → invoke the `figma-to-html` skill.
- User asks to convert a screen to WordPress (or "/html-to-wp screens/<name> <theme-slug>") → invoke the `html-to-wordpress` skill. Stage 2 must NEVER run on a screen that hasn't passed the Stage 1 verify gate.

Everything — extraction, analysis, parallel section building/conversion, verify loops, reporting — is defined in the skills. Do not improvise an alternative process.

## Non-negotiables (Stage 1 — Figma → HTML)

- `FIGMA_PAT` lives ONLY in `.env`. Never hardcode, never commit.
- A screen is done ONLY when `node scripts/verify.mjs screens/<name>` passes twice consecutively. The numeric gate decides, not visual judgment.
- All design values come from `design.json` (query via `node scripts/spec.mjs`) — never guess, never round.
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
- `figma-spec-analyst` (sonnet) — Phase 2 design analysis
- `figma-section-builder` (sonnet) — Phase 3, spawn in parallel, 2–3 sections each, ONE message
- `figma-visual-qa` (opus) — Phase 4 diff diagnosis, one per failing band

Stage 2:
- `wp-section-converter` (sonnet) — parallel, 2–3 sections each, ONE message; nav/footer are chrome (no ACF fragment)
- `wp-theme-reviewer` (opus) — after the static verify passes; escalation: a section failing review twice → respawn its converter with `model: opus`

Main loop (strongest available model) owns: integration, the verify loop, fixes, and the report. If the session model is weaker than opus, still run the loop — the numeric gate compensates — but expect more iterations.

Pins are defaults, not ceilings: the orchestrator overrides per spawn via the Agent tool's `model` parameter, following the escalation rules in SKILL.md (stalled section → opus builder; band failing 3 iterations → strongest-available QA; trivial reruns → haiku). Agents never switch models mid-run.

## First run in a fresh clone

```bash
npm install            # also installs the Playwright chromium browser
cp .env.example .env   # then fill in FIGMA_PAT
```
