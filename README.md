# figma-to-html-template

Reusable Claude Code template that turns Figma frames into pixel-perfect, production-grade static HTML/CSS/JS — verified by a numeric pixel-diff gate, built by model-routed agents. Output is vanilla (no build step), sectioned for WordPress conversion.

## Quick start (per project)

```bash
# 1. Copy the template
cp -R figma-to-html-template my-client-site && cd my-client-site
npm install                      # installs pngjs, pixelmatch, playwright (+ chromium)

# 2. Credentials
cp .env.example .env             # paste your FIGMA_PAT (File content: read scope)

# 3. Start Claude Code and hand it a frame
claude
> /figma-to-html https://www.figma.com/design/<fileKey>/<name>?node-id=1234-567 home
```

That's it. The skill fetches the frame, exports assets + a reference render, analyzes the design, fan-outs section builders, then loops screenshot→diff→fix until `scripts/verify.mjs` passes twice in a row. Each screen lands in `screens/<name>/` with a `report.md`.

Repeat step 3 per screen. Repeat steps 1–2 per project.

## What's inside

| Path | What |
|---|---|
| `.claude/skills/figma-to-html/SKILL.md` | The workflow: 5 phases, Figma→CSS mapping table, learned defect rules, hard rules |
| `.claude/agents/figma-spec-analyst.md` | Phase 2 design analysis (sonnet) |
| `.claude/agents/figma-section-builder.md` | Phase 3 parallel section builds (sonnet) |
| `.claude/agents/figma-visual-qa.md` | Phase 4 diff diagnosis (opus) |
| `scripts/figma-fetch.mjs` | Figma API → design.json / styles.json / meta.json |
| `scripts/figma-assets.mjs` | Reference render @max scale, image fills, auto-detected SVG icons |
| `scripts/spec.mjs` | Compact spec dump of any node subtree (agents read this, not raw JSON) |
| `scripts/assemble.mjs` | Inlines `<!-- @include sections/x.html -->` into index.html |
| `scripts/img-tools.mjs` | slice / crop / scale / pixel-diff (pngjs + pixelmatch) |
| `scripts/verify.mjs` | **The gate**: screenshot → band pixel-diff vs Figma render → PASS/FAIL |

## Why results stay consistent across models

Accuracy is enforced, not hoped for:

1. **Exact values only** — agents read `design.json` via `spec.mjs`; the skill forbids guessing/rounding.
2. **Numeric gate** — `verify.mjs` fails on any console error, >±8px page-height drift, or any 900px band diffing >3.5% against the Figma render. A model can't declare "done" — the gate does. Done = two consecutive passes.
3. **Learned rules** — every defect class found in real verify loops is codified in SKILL.md (Figma's ellipsis text clipping, INSIDE strokes, exact-width button wraps, export scale caps, browser-vs-Figma text width). The list grows; the system improves.
4. **Model routing** — judgment-heavy work (visual QA) is pinned to the strongest model; mechanical work (section translation) runs on cheaper ones in parallel.

| Phase | Model | Cost profile |
|---|---|---|
| Extract / assemble / verify gate | scripts (no LLM) | $0 |
| Design analysis | sonnet | low |
| Section builds (parallel) | sonnet | medium, parallelized |
| Diff diagnosis | opus | small, targeted |
| Verify loop ownership + fixes | session model | the quality lever |

Running the whole thing on a weaker session model still converges — expect more verify iterations, same gate at the end.

## Manual commands (debugging)

```bash
node scripts/figma-fetch.mjs "<figma-url>" --out screens/home
node scripts/figma-assets.mjs screens/home
node scripts/spec.mjs screens/home <node-id> 3
python3 -m http.server 8077 --directory screens/home &
node scripts/verify.mjs screens/home            # the gate
node scripts/img-tools.mjs diff a.png b.png d.png 0.2
```

## Conventions

- One screen = one folder under `screens/`, self-contained (open via any static server).
- `design.json`/`styles.json` are gitignored (multi-MB, refetchable); `reference/`, `sections/`, `css/`, `assets/`, `report.md` are committed.
- Custom fonts: drop woff2 files in `shared/fonts/`; otherwise closest Google Font is substituted and flagged in `report.md`.
