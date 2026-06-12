# Figma to HTML to WordPress Template: The Complete Guide

*For the Director of Engineering, Website Unit leads, and Web PMs. Written for both technical and non-technical readers.*

---

## 1. What this is, in one paragraph

This is a reusable project template for Claude Code (Anthropic's AI coding tool) that converts Figma designs into accurate, production-quality HTML and CSS web pages — and then, with one more command, into an installable WordPress theme. A developer pastes a Figma link and one command. The system downloads the design, builds the page section by section, then proves its own accuracy by comparing screenshots of the built page against Figma's own image of the design, pixel by pixel. A page is only "done" when that comparison passes a numeric test twice in a row. A second command converts the finished page into a WordPress theme where key content (headings, copy, buttons, photos) is editable from the admin, with its own verification gate and review — so the WordPress step is no longer manual work.

---

## 2. The problem it solves

Today, if someone asks an AI "convert this Figma design into HTML" in a single big prompt, three things go wrong:

1. **The result is different every time.** Same design, same prompt, different output. Quality depends on luck and on who wrote the prompt.
2. **"Looks right" is not a standard.** The AI says it is done, a human eyeballs it, small drifts slip through, and bugs reach the client.
3. **Nothing carries over.** A mistake fixed on project A gets made again on project B. The knowledge lives in someone's chat history, not in the team's hands.

This template fixes all three. The process is written down once, the quality bar is a measurement rather than an opinion, and every lesson learned becomes a permanent written rule inside the template.

---

## 3. What is inside the template

The template is a normal project folder. Copy it, and you have everything. There are three kinds of pieces:

### a) The workflows (two files)

`.claude/skills/figma-to-html/SKILL.md` is the instruction manual the AI follows for stage one. It defines the five phases (described below), an exact mapping table from Figma properties to CSS, a list of hard rules (for example: never guess a value that exists in the design data), and a growing list of "learned rules" from past defects.

`.claude/skills/html-to-wordpress/SKILL.md` is the stage-two manual: how a finished HTML screen becomes a WordPress theme, what becomes editable, the escaping and parity rules, and its own learned-rules list.

### b) Five specialist AI agents (five files)

Instead of one AI doing everything, the work is split between specialists, each pinned to the model that fits the job:

| Agent | Stage | Job | Model | Why this model |
|---|---|---|---|---|
| figma-spec-analyst | 1 | Reads the design data and produces the build plan: sections, colors, fonts, animations | Sonnet (mid-tier) | Structured reading, no visual judgment needed |
| figma-section-builder | 1 | Translates 2 or 3 sections each into HTML/CSS, several running at the same time | Sonnet (mid-tier) | Mechanical translation of exact values |
| figma-visual-qa | 1 | Looks at the image differences when a check fails and says exactly what is wrong | Opus (top-tier) | Telling a real defect from harmless image noise takes real judgment |
| wp-section-converter | 2 | Turns 2 or 3 HTML sections each into PHP template parts plus editable field definitions, in parallel | Sonnet (mid-tier) | Mechanical conversion under strict written conventions |
| wp-theme-reviewer | 2 | Audits the finished theme: security escaping, field wiring, markup parity against the source HTML | Opus (top-tier) | Security and parity review is judgment work |

### c) Nine small scripts (no AI at all)

Plain programs that do the heavy, repetitive work for free:

| Script | Stage | What it does |
|---|---|---|
| figma-fetch.mjs | 1 | Downloads the design data from Figma's API |
| figma-assets.mjs | 1 | Exports all images and icons, plus a reference picture of the whole frame |
| spec.mjs | 1 | Serves small, targeted extracts of the design data so agents never read the huge raw file |
| assemble.mjs | 1 | Stitches the section files into the final page |
| img-tools.mjs | 1 | Crops, scales, and compares images |
| verify.mjs | 1 | **The stage-one quality gate.** Screenshots the built page and measures it against the Figma render |
| wp/scaffold.mjs | 2 | Generates the WordPress theme skeleton and copies CSS/assets across unchanged |
| wp/merge-acf.mjs | 2 | Merges per-section field definitions into the theme's single "Page Sections" field group |
| wp/verify.mjs | 2 | **The stage-two quality gate.** Checks conversion completeness, asset presence, field wiring, and output escaping |

---

## 4. How a screen gets built: the five phases, step by step

### Phase 1: Extract (scripts only, no AI)

The developer runs `/figma-to-html <figma-link> <screen-name>`. Scripts download the design data (`design.json`), all images and icons, and a reference render, which is Figma's own picture of the frame and serves as visual ground truth. Zero AI tokens spent here.

### Phase 2: Analyze (one mid-tier agent)

The spec-analyst agent reads the design through targeted queries and returns a build plan: how to group the page into sections, the color and spacing tokens, which fonts are needed (and whether any must be substituted), what animations the design defines, and whether any images failed to export.

### Phase 3: Build (several mid-tier agents in parallel)

The main session writes the shared foundation (design tokens, page skeleton), then launches section-builder agents at the same time, each responsible for 2 or 3 sections. Every builder follows the same Figma-to-CSS mapping table and one hard rule: **exact values from the design data only, no rounding, no guessing, no "improving".** When they finish, a script assembles the sections into one page.

### Phase 4: Verify (the part that makes it trustworthy)

This is the heart of the system:

1. A script serves the page locally and screenshots it at the design's exact width.
2. It compares the screenshot against Figma's reference render in horizontal strips of 900px.
3. **Pass requires all of:** every strip differs by less than 3.5%, total page height within 8px of the design, zero browser console errors, zero missing files.
4. On failure, a visual-QA agent examines each failing strip and returns a verdict: a real defect with a precise fix, or harmless noise (photo compression, font rendering differences).
5. Real fixes get applied, and the gate runs again. The loop continues until the gate **passes twice in a row with no edits in between.**

The key point for leadership: **the AI cannot declare the work finished. Only the measurement can.** This is what makes output quality consistent regardless of who runs it or which model is used.

### Phase 5: Report

A plain-language `report.md` is written for every screen: the measured results, fonts used or substituted, animations implemented with their exact Figma timings, honest deviations, open questions for the designer, and conversion notes for the WordPress developer.

---

## 5. Stage two: HTML to WordPress, one more command

Once a screen has passed the pixel gate, a second skill (`html-to-wordpress`) converts it into a real WordPress theme. This used to be the manual step at the end of the pipeline; it is now automated with the same philosophy: specialist agents, deterministic scripts, a verify gate, and a written report.

**The command:** `/html-to-wp screens/<name> <theme-slug>`

**What happens, step by step:**

1. **Scaffold (script, no AI).** `scripts/wp/scaffold.mjs` reads the screen, generates the theme skeleton (header, footer, the page template, helper functions), and copies the CSS and assets across **unchanged**. Because the styling is untouched, the pixel-perfection earned in stage one survives by construction.
2. **Convert (mid-tier agents in parallel).** `wp-section-converter` agents each take 2 or 3 sections and turn every HTML section into a PHP template part plus an ACF field definition. The navigation and footer become fixed theme chrome.
3. **Integrate and verify (scripts).** A script merges the per-section field definitions into one "Page Sections" field group, then `scripts/wp/verify.mjs` runs a static gate: every section converted, every asset present, every field wired both ways, no unescaped output, nothing left unconverted.
4. **Review (top-tier agent).** A `wp-theme-reviewer` agent diffs every PHP template against its source HTML for markup parity, checks security escaping, and audits the field wiring. Blockers go back for fixes; the gate runs again.
5. **Report.** The theme ships with its own `report.md`: which fields editors can change, what stays hardcoded and why, and the honest list of manual checks remaining.

**What the editing model is.** The theme targets ACF (Advanced Custom Fields) Flexible Content. Key content — headings, body copy, button labels and links, content photos — is editable from the WordPress admin. Decorative artwork and illustrative mock-UI cards stay hardcoded. Crucially, every editable field falls back to the original design copy, so **a fresh WordPress install with no ACF and no content entered renders the page pixel-identical to the static build.** Editability is opt-in, never a risk to fidelity.

**Instant preview, no server setup.** `cd themes/<slug> && npx @wp-playground/cli@latest server --auto-mount` boots a full WordPress in the browser (WordPress runs in Node/WASM — no PHP, no Docker, no LocalWP) with the theme active. Anyone can see the real WordPress homepage in under a minute.

**Proof it works:** the home screen (10 sections) converted into the included `distinct` theme — 8 editable section layouts, static gate passed with zero failures, top-tier review returned no blockers, and the WordPress homepage rendered visually identical to the static build in Playground.

---

## 6. Proof it works: a real build

The template's first full run converted an "About Us" page: one Figma frame, 1440 x 4663 pixels, nine sections, six designed animations.

**Final gate results (threshold 3.5% per strip):**

| Region | Difference | Result |
|---|---|---|
| Top (hero, nav) | 1.32% | Pass |
| 900px | 1.74% | Pass |
| 1800px | 1.58% | Pass |
| 2700px | 1.01% | Pass |
| 3600px | 3.13% | Pass (was 11.44% before fixes) |
| 4500px (footer) | 0.73% | Pass |

Page height came out 1px off across 4,663px. All six animations were implemented with the exact timings from Figma (a button hover at 744ms, another at 496ms) and tested in a real browser.

Just as important, the report flagged real design gaps instead of papering over them: the FAQ section in Figma defines no click behavior and only the first item has answer content. The system asked the designer rather than inventing behavior. That is the intended division of labor.

---

## 7. Why this is better than ad-hoc prompting

| | One big prompt | This template |
|---|---|---|
| Quality standard | Someone's eye | A pixel measurement with a fixed threshold |
| Consistency | Varies by person, prompt, and luck | Same gate, same standard, every screen, every project |
| When is it done? | When the AI or a human says so | When the gate passes twice consecutively |
| Mistakes | Repeat on the next project | Become written rules; the system does not make them again |
| Cost | Unpredictable, long correction chats | Structured: cheap models for bulk work, expensive model only where needed |
| Knowledge | Locked in one person's chat history | Lives in version-controlled files the whole team owns |
| Handoff | "Here is some HTML" | Sectioned files plus a written report — and one more command turns the screen into a verified WordPress theme |

---

## 8. Token and cost efficiency, explained

AI cost is measured in tokens (roughly, the amount of text the model reads and writes). The template is designed to spend them only where they buy quality:

1. **Scripts do the heavy lifting for free.** Downloading, exporting images, assembling files, taking screenshots, comparing pixels: all plain code, zero tokens. In a naive chat workflow, much of this churns through the model.
2. **The AI never reads the raw design file.** `design.json` can be many megabytes. Agents query a script that returns only the small piece they need. This alone avoids the largest token sink in design-to-code work.
3. **Right-sized model per task.** Bulk translation runs on the mid-tier model. The top-tier model is reserved for diagnosing failed image strips, a small, targeted job. Trivial re-runs drop to the cheapest tier. There are written escalation rules: a section that keeps failing gets rebuilt by a stronger model; a diagnosis that keeps missing gets a stronger reviewer.
4. **Parallel section builders keep contexts small.** Five agents each holding 2 or 3 sections is cheaper and more accurate than one agent holding an entire page in its head, and it is faster in wall-clock time too.
5. **The gate ends the loop at the earliest correct point.** No "can you also polish..." drift. Pass twice, stop.
6. **Learned rules cut iterations over time.** Eleven defect rules are already baked in (five came from the first real build). Each prevented defect is a verify-fix cycle, and its tokens, that never happens.

Where the spend actually concentrates, per screen:

| Phase | Who | Cost profile |
|---|---|---|
| Extract, assemble, verify | Scripts | Zero |
| Design analysis | Mid-tier agent | Low |
| Section builds | Mid-tier agents, parallel | The bulk, but cheap per token |
| Failure diagnosis | Top-tier agent | Small and targeted |
| Fix loop | Session model | The quality lever |

A useful property: running everything on a weaker, cheaper model still converges to the same quality bar. The gate does not move. You simply pay with more retry iterations instead of a pricier model. That makes cost a dial, not a gamble.

---

## 9. How the system learns

Every defect class the verify loop catches is written down as a numbered rule inside the template, with the symptom and the fix. Examples in plain words:

- Figma silently truncates text that overflows its box with "...". If the HTML does not reproduce that, the section grows 20 to 30px and everything below drifts.
- Figma draws borders inside a box; browsers add them outside. Two pixels of difference, every bordered element.
- Lazy-loaded images race the screenshot tool and show up blank. All images load eagerly.

Eleven such rules exist today; five were discovered and codified during the first real build. Every new project starts with all of them already applied. The next team does not rediscover them, and the per-screen iteration count drops over time. The skill file is, literally, the team's institutional memory for this kind of work.

---

## 10. Reusing it: project to project, screen to screen

**Per project (about five minutes):**

```
cp -R figma-to-html-template my-client-site
cd my-client-site
npm install
cp .env.example .env     # paste the project's Figma access token
```

**Per screen (one line):**

```
/figma-to-html <figma-frame-link> <screen-name>
```

Each screen lands in its own self-contained folder. Repeat for every page of the site.

**Per WordPress conversion (one line, after the screen passes its gate):**

```
/html-to-wp screens/<screen-name> <theme-slug>
```

The first screen creates the theme; each further screen extends the same theme with a new page template and new editable section layouts.

**Refining per project.** Everything is plain text that any developer can edit, and changes apply to all future screens in that project:

- **Brand fonts:** drop the font files into `shared/fonts/`. Otherwise the closest Google Font is substituted and flagged in the report.
- **Strictness:** the 3.5% threshold can be tightened or relaxed per screen, with the justification recorded in the report.
- **Project conventions:** naming, output rules, and CMS notes go in the project's `CLAUDE.md`.
- **New specialists:** the agent roster is just files. A project could add an accessibility reviewer or an SEO checker without touching the core workflow.
- **Different CMS:** the output contract (sections plus per-section CSS) was shaped for WordPress blocks, but nothing else is WordPress-specific.

---

## 11. What the team receives per screen

```
screens/<screen-name>/
  index.html         the assembled page, opens in any browser
  sections/*.html    one file per design section (maps 1:1 to a WordPress block)
  css/base.css       shared design tokens: colors, fonts, spacing
  css/<section>.css  one stylesheet per section
  assets/img, svg/   every exported image and icon, with a manifest
  report.md          plain-language report: results, substitutions, designer questions, WordPress notes
  verify/            the screenshots and measurements, so review is evidence-based
```

No frameworks, no build tools, no external dependencies except Google Fonts. Anyone can open the result by double-clicking the HTML file.

And per WordPress conversion:

```
themes/<theme-slug>/
  template-parts/sections/   one PHP template per section
  acf-json/                  the editable-field definitions, auto-synced by ACF
  assets/                    the same CSS and images, copied unchanged
  front-page.php, header.php, footer.php, functions.php
  report.md                  what is editable, what stays hardcoded, remaining manual checks
```

An installable theme: zip it or copy it into any WordPress site. It renders the design pixel-identically even before ACF is installed or any content is entered.

---

## 12. Capabilities

- Layout, typography, colors, gradients, shadows, blurs, masks, and vector artwork, taken as exact values from the design file.
- Designed hover and entrance animations, implemented with the exact timings and easings Figma specifies, and tested in a real browser.
- Parallel building, so large pages do not take proportionally longer.
- Self-checking and self-correcting until the measured standard is met.
- Honest reporting: anything it cannot faithfully convert is listed, never silently approximated.
- Works on cheaper models with the same final quality bar (at the cost of more retry iterations).
- One further command produces an installable WordPress theme with admin-editable key content, its own static verification gate, a security/parity review, and an instant browser preview (WordPress Playground, no server setup).

## 13. Limitations, stated plainly

- **The WordPress stage's gate is static, not pixel-based.** It proves conversion completeness, field wiring, and escaping — but the screenshot-diff proof happens on the HTML, before conversion. Because the theme reuses that CSS unchanged, fidelity carries over by construction; still, a quick human look at the Playground preview is part of the process. A pixel gate inside WordPress is a natural future addition.
- **Editing content requires ACF Pro** (a paid, widely used WordPress plugin). Without it, the theme renders the original design content perfectly but nothing is editable from admin.
- **Repeated card grids and lists are not yet editable.** First-pass policy is single key fields only; repeaters (e.g. a row of cards an editor can add to) are flagged in each theme's report as second-pass work.
- **Desktop is the source of truth.** If the designer supplies only a desktop frame, behavior below 1024px is sensibly inferred and explicitly marked "inferred, not designed" in the report. Supplying mobile frames removes the guesswork.
- **Some things cannot be auto-converted:** fonts that are neither on Google Fonts nor supplied as files (the closest match is substituted and flagged), Lottie animations, video fills, and complex multi-step prototype logic. These are surfaced as designer or developer questions.
- **Input quality matters.** Tidy Figma files (auto layout, named layers, components) convert better and cheaper than freeform ones. Messy files still work, but expect more iterations.
- **It costs tokens per screen.** Predictable and optimized, but not zero. Budget per screen, not per project.
- **The gate measures geometry, not feel.** A final human pass on animations and interactions is part of the process by design.
- **Small visual noise within threshold is accepted.** Blur effects and photo compression render slightly differently in browsers than in Figma. The real build's worst region was 3.13%, visually confirmed harmless and documented.

---

## 14. Who does what

| Role | Responsibility |
|---|---|
| PM | Shares the Figma frame links, reads `report.md`, routes the flagged designer questions, tracks screens done |
| Designer | Answers what the system flags: missing hover states, mobile frames, empty content areas |
| Developer | Runs the two commands, reviews the outputs and reports, checks the Playground preview, installs the theme |
| The template | Everything in between — including the WordPress conversion that used to be manual |

Nobody writes prompts. The prompt engineering was done once and lives in the template, under version control, improving with every build.

---

## 15. Suggested next step

Pilot it on one page of an upcoming client project, run by one developer, and compare three numbers against the current process: hours to an approved page, revision rounds with the designer, and AI spend. The About Us build above is the baseline evidence; a side-by-side on live work is the fair test.
