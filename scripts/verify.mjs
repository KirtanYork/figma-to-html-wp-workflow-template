#!/usr/bin/env node
/**
 * Multi-metric verify gate for the figma-to-html workflow (v3).
 *
 * The old gate measured ONE thing: desktop pixel fidelity. That fought every
 * modern requirement (rem/fluid scaling, lazy-load, animations) and greenlit
 * code that was pixel-close but architecturally poor. This gate measures what
 * the team actually cares about — as five independent, deterministic checks:
 *
 *   1. SCSS COMPILE   scss/main.scss compiles to css/main.css with zero warnings.
 *   2. PIXEL          relaxed band pixel-diff at the DESIGN WIDTH only, vs the
 *                     Figma reference render — a structural sanity check
 *                     (drifted section, missing element), not px-perfection.
 *   3. RESPONSIVE     no horizontal scroll and no element wider than the viewport
 *                     at all 9 breakpoints (375→3840).
 *   4. CLEAN          no console errors, page errors, 404s, or failed requests
 *                     at any breakpoint.
 *   5. INTERACTIVE    components that imply behavior (slider/accordion/tabs/…) are
 *                     wired via shared/js/behaviors.js and actually change state
 *                     when exercised — a "shipped static" component FAILS.
 *   6. LIGHTHOUSE     Performance / Accessibility / Best-Practices / SEO each ≥90
 *                     on BOTH desktop AND mobile presets. Slow — skip with
 *                     --skip-lighthouse during the inner loop, but the FINAL pass
 *                     must include it (mobile is the harder target).
 *
 * A screen is DONE when this exits 0 with lighthouse included. The gate decides,
 * not visual judgment.
 *
 * The dev server is served from the REPO ROOT (so pages can reference the shared
 * layer at ../../shared/…), and --url points at the screen's index.html, e.g.
 *   python3 -m http.server 8077   (run from repo root, in background)
 *   node scripts/verify.mjs screens/<name> --url http://localhost:8077/screens/<name>/index.html
 *
 * Usage:
 *   node scripts/verify.mjs screens/<name> [--url http://localhost:8077/screens/<name>/index.html]
 *        [--threshold 6] [--band 900] [--match 0.2]
 *        [--skip-lighthouse] [--skip-lighthouse-mobile] [--skip-pixel] [--skip-interactive]
 *        [--only scss|pixel|responsive|interactive|lighthouse]
 *        [--lh-min 90] [--lh-mobile-min 90]
 *        [--section <name>]   # verify one section vs reference/sections/<name>.png
 *
 * Requires the screen served at --url (e.g. `python3 -m http.server 8077
 * --directory screens/<name>`, run in background). Screenshots + a lighthouse
 * report land in screens/<name>/verify/.
 *
 * CONTRACT the built page must honor (so the screenshot is stable):
 *   Under `prefers-reduced-motion: reduce`, all entrance/scroll animations must
 *   render their FINAL state (no opacity:0 / off-screen transforms left behind).
 *   The gate emulates reduced-motion and auto-scrolls to trigger lazy-load before
 *   capturing, so lazy images and IntersectionObserver reveals are all present.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name, def) => {
  const i = args.indexOf(name);
  return i === -1 ? def : args[i + 1];
};
const has = (name) => args.includes(name);

const relDir = args[0];
const dir = join(ROOT, relDir ?? '');
const URL_ = flag('--url', 'http://localhost:8077');
const THRESHOLD = Number(flag('--threshold', '6'));
const BAND = Number(flag('--band', '900'));
const MATCH = Number(flag('--match', '0.2'));
const LH_MIN = Number(flag('--lh-min', '90'));
const LH_MOBILE_MIN = Number(flag('--lh-mobile-min', '90'));
const ONLY = flag('--only', null);
// --section <name>: verify one section in isolation (pixel vs reference/sections/<name>.png,
// responsive + clean + interactive on the section preview URL). Skips full-page height drift.
const SECTION = flag('--section', null);
const SKIP_LH = has('--skip-lighthouse') || (ONLY && ONLY !== 'lighthouse');
const SKIP_LH_MOBILE = has('--skip-lighthouse-mobile') || SKIP_LH;
const SKIP_PIXEL = has('--skip-pixel') || (ONLY && ONLY !== 'pixel');
const SKIP_SCSS = ONLY && ONLY !== 'scss';
const SKIP_RESP = ONLY && ONLY !== 'responsive';
const SKIP_INTERACTIVE = has('--skip-interactive') || (ONLY && ONLY !== 'interactive');

const BREAKPOINTS = [375, 576, 768, 1024, 1200, 1440, 1920, 2560, 3840];

if (!relDir || !existsSync(join(dir, 'meta.json'))) {
  console.error('Usage: verify.mjs screens/<name> [flags] — meta.json must exist (from figma-fetch or the MCP extract phase).');
  process.exit(2);
}

const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));

// Frame dimensions: prefer explicit fields in meta.json (MCP flow writes these);
// fall back to design.json (REST flow) for back-compat.
let FRAME_W = Number(meta.frameWidth);
let FRAME_H = Number(meta.frameHeight);
if (!FRAME_W || !FRAME_H) {
  const designPath = join(dir, 'design.json');
  if (existsSync(designPath)) {
    const design = JSON.parse(readFileSync(designPath, 'utf8'));
    const box = design.nodes?.[meta.nodeId]?.document?.absoluteBoundingBox;
    if (box) { FRAME_W = Math.round(box.width); FRAME_H = Math.round(box.height); }
  }
}
if (!FRAME_W) {
  console.error('Cannot determine frame width — add "frameWidth"/"frameHeight" to meta.json (the design canvas size in px).');
  process.exit(2);
}

const outDir = join(dir, 'verify');
mkdirSync(outDir, { recursive: true });

const read = (p) => PNG.sync.read(readFileSync(p));
const write = (p, png) => writeFileSync(p, PNG.sync.write(png));
const failures = [];
const warnings = [];
const report = { frame: { width: FRAME_W, height: FRAME_H }, checks: {} };

/* ------------------------------------------------------------------ *
 * 1. SCSS COMPILE
 * ------------------------------------------------------------------ */
if (!SKIP_SCSS) {
  if (!existsSync(join(dir, 'scss', 'main.scss'))) {
    failures.push('SCSS: no scss/main.scss — the build must author SCSS, not raw CSS.');
  } else {
    try {
      execFileSync('node', [join(ROOT, 'scripts', 'build.mjs'), relDir], { stdio: 'pipe' });
      report.checks.scss = 'pass';
      console.log('SCSS: compiled clean → css/main.css');
    } catch (e) {
      const out = (e.stdout?.toString() || '') + (e.stderr?.toString() || '');
      failures.push('SCSS compile failed / has warnings:\n  ' + out.trim().replace(/\n/g, '\n  '));
      report.checks.scss = 'fail';
    }
  }
}

/* ------------------------------------------------------------------ *
 * Browser helpers
 * ------------------------------------------------------------------ */
function attachProblemListeners(page, label, sink) {
  page.on('console', (m) => { if (m.type() === 'error') sink.push(`[${label}] console error: ${m.text()}`); });
  page.on('pageerror', (e) => sink.push(`[${label}] page error: ${e.message}`));
  page.on('requestfailed', (r) => sink.push(`[${label}] request failed: ${r.url()} (${r.failure()?.errorText})`));
  page.on('response', (r) => { if (r.status() >= 400) sink.push(`[${label}] HTTP ${r.status()}: ${r.url()}`); });
}

/** Scroll top→bottom in steps so lazy-load images + IntersectionObserver reveals fire. */
async function autoScroll(page) {
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let y = 0;
      const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
      const timer = setInterval(() => {
        window.scrollTo(0, y);
        y += step;
        if (y >= document.body.scrollHeight) { clearInterval(timer); resolve(); }
      }, 60);
    });
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForLoadState('networkidle').catch(() => {});
}

/* ------------------------------------------------------------------ *
 * 2 + 3 + 4. Screenshot / pixel / responsive / clean  (one browser)
 * ------------------------------------------------------------------ */
if (!SKIP_PIXEL || !SKIP_RESP || !SKIP_INTERACTIVE) {
  const browser = await chromium.launch();

  // --- interactive smoke check (sliders/accordions/tabs must be FUNCTIONAL, not static) ---
  if (!SKIP_INTERACTIVE) {
    const problems = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    attachProblemListeners(page, 'interactive', problems);
    await page.goto(URL_, { waitUntil: 'networkidle' });
    // 1. static-but-should-be-interactive detector: any element whose class implies an
    //    interactive component but which carries no data-behavior wiring is the "shipped
    //    static" defect the team reported.
    const scan = await page.evaluate(() => {
      // Class-name tokens that imply a JS-driven interactive component.
      const HINTS = ['slider', 'carousel', 'accordion', 'tabs', 'marquee', 'modal', 'faq'];
      const isHinted = (el) => el.classList && [...el.classList].some((c) => HINTS.some((h) => c.toLowerCase().includes(h)));
      const flagged = [];
      for (const el of document.querySelectorAll('*')) {
        if (!isHinted(el)) continue;
        // only the OUTERMOST hinted element per region (skip BEM descendants like faq__title)
        let anc = el.parentElement, nested = false;
        while (anc) { if (isHinted(anc)) { nested = true; break; } anc = anc.parentElement; }
        if (nested) continue;
        // acceptable = wired via a behavior, or natively interactive (<details>/<summary> disclosure)
        if (el.hasAttribute('data-behavior') || el.querySelector('[data-behavior]')) continue;
        if (el.tagName === 'DETAILS' || el.querySelector('details')) continue;
        flagged.push(`<${el.tagName.toLowerCase()} class="${el.className.toString().slice(0, 48)}">`);
      }
      return { hasFT: typeof window.FT === 'object', behaviors: [...document.querySelectorAll('[data-behavior]')].map((e) => e.getAttribute('data-behavior')), flagged: [...new Set(flagged)].slice(0, 10) };
    });
    // 2. exercise each wired component and assert its state actually changes.
    const issues = await page.evaluate(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const out = [];
      for (const acc of document.querySelectorAll('[data-behavior~="accordion"]')) {
        const t = acc.querySelector('.accordion__trigger, button');
        if (!t) { out.push('accordion: no .accordion__trigger'); continue; }
        const b = t.getAttribute('aria-expanded'); t.click(); await sleep(60);
        if (t.getAttribute('aria-expanded') === b) out.push('accordion: click did not toggle aria-expanded');
      }
      for (const tb of document.querySelectorAll('[data-behavior~="tabs"]')) {
        const tabs = [...tb.querySelectorAll('[role="tab"], .tabs__tab')];
        if (tabs.length < 2) continue;
        tabs[1].click(); await sleep(60);
        if (tabs[1].getAttribute('aria-selected') !== 'true') out.push('tabs: click did not activate the tab');
      }
      for (const sl of document.querySelectorAll('[data-behavior~="slider"]')) {
        const track = sl.querySelector('.slider__track');
        const next = sl.querySelector('[data-slider-next], .slider__next');
        if (!track || !next) { out.push('slider: missing .slider__track or next control'); continue; }
        const b = track.style.transform; next.click(); await sleep(60);
        if (track.style.transform === b) out.push('slider: next control did not advance the track');
      }
      return out;
    });
    await page.close();
    for (const p of problems) failures.push(p);
    for (const f of scan.flagged) failures.push(`interactive: ${f} looks like an interactive component but has no data-behavior — implement it via shared/js/behaviors.js (see shared/behaviors.json), don't ship it static`);
    for (const i of issues) failures.push(`interactive: ${i}`);
    if (scan.behaviors.length && !scan.hasFT) failures.push('interactive: data-behavior elements present but shared/js/behaviors.js (window.FT) did not load — check the <script> include path');
    console.log(`interactive: ${scan.behaviors.length} wired (${[...new Set(scan.behaviors)].join(', ') || 'none'}), ${scan.flagged.length} unwired flagged, ${issues.length} exercise issue(s)  ${scan.flagged.length + issues.length === 0 ? 'PASS' : 'FAIL'}`);
    report.checks.interactive = { wired: scan.behaviors, flaggedStatic: scan.flagged, exerciseIssues: issues };
  }

  // --- responsive + clean across breakpoints ---
  if (!SKIP_RESP) {
    const bpResults = [];
    for (const w of BREAKPOINTS) {
      const problems = [];
      const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      attachProblemListeners(page, `${w}w`, problems);
      await page.goto(URL_, { waitUntil: 'networkidle' });
      await autoScroll(page);
      const m = await page.evaluate(() => {
        const de = document.documentElement;
        const offenders = [];
        const vw = de.clientWidth;
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width > vw + 1 || r.right > vw + 1) {
            offenders.push({ tag: el.tagName.toLowerCase(), cls: (el.className && el.className.toString().slice(0, 40)) || '', right: Math.round(r.right), w: Math.round(r.width) });
          }
        }
        return { scrollW: de.scrollWidth, clientW: de.clientWidth, offenders: offenders.slice(0, 8) };
      });
      const hScroll = m.scrollW > m.clientW + 1;
      const ok = !hScroll && m.offenders.length === 0 && problems.length === 0;
      bpResults.push({ w, scrollW: m.scrollW, clientW: m.clientW, hScroll, offenders: m.offenders, problems });
      console.log(`responsive ${String(w).padStart(4)}w  scrollW=${m.scrollW} clientW=${m.clientW}  ${ok ? 'PASS' : 'FAIL'}`);
      if (hScroll) failures.push(`responsive ${w}w: horizontal scroll (scrollW ${m.scrollW} > clientW ${m.clientW}) — an element overflows`);
      for (const o of m.offenders) failures.push(`responsive ${w}w: <${o.tag} class="${o.cls}"> is ${o.w}px wide / right edge ${o.right} > viewport ${w}`);
      for (const p of problems) failures.push(p);
      await page.close();
    }
    report.checks.responsive = bpResults;
  }

  // --- pixel diff at design width ---
  if (!SKIP_PIXEL) {
    const refCandidates = SECTION
      ? [`reference/sections/${SECTION}.png`, `reference/sections/${SECTION}@2x.png`]
      : ['reference/reference@2x.png', 'reference/reference.png', 'reference/desktop@2x.png', 'reference/desktop.png'];
    const refPath = refCandidates.map((r) => join(dir, r)).find(existsSync);
    if (!refPath) {
      warnings.push(`pixel: no reference render found (${refCandidates.join(', ')}) — skipping pixel check (structural sanity only). Export one via download_assets / figma-assets.mjs.`);
      report.checks.pixel = 'skipped-no-reference';
    } else {
      const problems = [];
      const page = await browser.newPage({ viewport: { width: FRAME_W, height: 900 }, deviceScaleFactor: 1 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      attachProblemListeners(page, 'design', problems);
      await page.goto(URL_, { waitUntil: 'networkidle' });
      await autoScroll(page);
      const buildPath = join(outDir, 'build.png');
      await page.screenshot({ path: buildPath, fullPage: true, animations: 'disabled' });
      const height = await page.evaluate(() => document.body.scrollHeight);
      await page.close();
      for (const p of problems) failures.push(p);

      // height tolerance: fluid/rem shift the total slightly — allow ±2% or ±24px.
      // Skipped in single-section mode (FRAME_H is the whole frame, not the section).
      if (!SECTION) {
        const hTol = Math.max(24, Math.round(FRAME_H * 0.02));
        const dh = height - FRAME_H;
        console.log(`page height: ${height}px (design ${FRAME_H}px, drift ${dh >= 0 ? '+' : ''}${dh}px, tol ±${hTol})`);
        if (Math.abs(dh) > hTol) failures.push(`page height drifts ${dh}px from design (tol ±${hTol}px) — find the section adding/removing space`);
      }

      const scaleToWidth = (src, targetW) => {
        if (targetW >= src.width) return src;
        const ratio = src.width / targetW;
        const targetH = Math.round(src.height / ratio);
        const out = new PNG({ width: targetW, height: targetH });
        for (let y = 0; y < targetH; y++) for (let x = 0; x < targetW; x++) {
          const x0 = Math.floor(x * ratio), x1 = Math.min(src.width, Math.ceil((x + 1) * ratio));
          const y0 = Math.floor(y * ratio), y1 = Math.min(src.height, Math.ceil((y + 1) * ratio));
          let r = 0, g = 0, b = 0, a = 0, n = 0;
          for (let sy = y0; sy < y1; sy++) for (let sx = x0; sx < x1; sx++) {
            const i = (sy * src.width + sx) * 4;
            r += src.data[i]; g += src.data[i + 1]; b += src.data[i + 2]; a += src.data[i + 3]; n++;
          }
          const o = (y * targetW + x) * 4;
          out.data[o] = r / n; out.data[o + 1] = g / n; out.data[o + 2] = b / n; out.data[o + 3] = a / n;
        }
        return out;
      };
      const crop = (src, x, y, w, h) => {
        w = Math.min(w, src.width - x); h = Math.min(h, src.height - y);
        const out = new PNG({ width: w, height: h });
        PNG.bitblt(src, out, x, y, w, h, 0, 0);
        return out;
      };

      const refRaw = read(refPath);
      const ref = scaleToWidth(refRaw, FRAME_W);
      const build = read(buildPath);
      console.log(`reference ${refPath.split('/').pop()} scaled to ${ref.width}x${ref.height} (export scale ${(refRaw.width / FRAME_W).toFixed(3)}x)`);
      const bands = [];
      const nBands = Math.ceil(Math.min(ref.height, build.height) / BAND);
      for (let i = 0; i < nBands; i++) {
        const y = i * BAND;
        const a = crop(ref, 0, y, FRAME_W, BAND);
        const b = crop(build, 0, y, FRAME_W, BAND);
        const h = Math.min(a.height, b.height);
        const out = new PNG({ width: FRAME_W, height: h });
        const bad = pixelmatch(crop(a, 0, 0, FRAME_W, h).data, crop(b, 0, 0, FRAME_W, h).data, out.data, FRAME_W, h, { threshold: MATCH });
        const pct = (bad / (FRAME_W * h)) * 100;
        const pass = pct <= THRESHOLD;
        bands.push({ y, pct: Number(pct.toFixed(2)), pass });
        console.log(`pixel band y=${String(y).padStart(5)}  ${pct.toFixed(2).padStart(6)}%  ${pass ? 'PASS' : 'FAIL'}`);
        if (!pass) {
          const diffPath = join(outDir, `diff-y${y}.png`);
          write(diffPath, out);
          failures.push(`pixel band y=${y} diffs ${pct.toFixed(2)}% (limit ${THRESHOLD}%) — inspect ${diffPath}`);
        } else if (pct > THRESHOLD * 0.7) {
          warnings.push(`pixel band y=${y} at ${pct.toFixed(2)}% — near limit, worth a visual check`);
        }
      }
      report.checks.pixel = { threshold: THRESHOLD, pageHeight: height, bands };
    }
  }

  await browser.close();
}

/* ------------------------------------------------------------------ *
 * 5. LIGHTHOUSE  (desktop preset, all 4 categories ≥ LH_MIN)
 * ------------------------------------------------------------------ */
if (!SKIP_LH) {
  const { default: lighthouse } = await import('lighthouse');
  const chromeLauncher = await import('chrome-launcher');

  // Desktop and mobile are separate audits with separate throttling. Mobile is the
  // harder target (4x CPU + slow-4G) and the one the team saw stuck ~70 — it is a
  // first-class gate here, not an afterthought.
  const FORM_FACTORS = [
    { name: 'desktop', min: LH_MIN, cfg: { formFactor: 'desktop', screenEmulation: { mobile: false, width: 1440, height: 900, deviceScaleFactor: 1, disabled: false } } },
  ];
  if (!SKIP_LH_MOBILE) FORM_FACTORS.push(
    { name: 'mobile', min: LH_MOBILE_MIN, cfg: { formFactor: 'mobile', screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false } } }
  );

  report.checks.lighthouse = {};
  for (const ff of FORM_FACTORS) {
    console.log(`lighthouse (${ff.name}): launching (this takes ~20-40s)...`);
    try {
      const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-sandbox'] });
      const runnerResult = await lighthouse(URL_, {
        port: chrome.port,
        output: 'json',
        logLevel: 'error',
        throttlingMethod: 'simulate',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        ...ff.cfg,
      });
      await chrome.kill();
      const cats = runnerResult.lhr.categories;
      const scores = {};
      const lhFails = [];
      for (const key of ['performance', 'accessibility', 'best-practices', 'seo']) {
        const s = Math.round((cats[key]?.score ?? 0) * 100);
        scores[key] = s;
        const mark = s >= ff.min ? 'PASS' : 'FAIL';
        console.log(`lighthouse ${ff.name.padEnd(7)} ${key.padEnd(16)} ${String(s).padStart(3)}  ${mark}`);
        if (s < ff.min) lhFails.push({ key, score: s });
      }
      writeFileSync(join(outDir, `lighthouse-${ff.name}.json`), JSON.stringify(runnerResult.lhr, null, 2));
      report.checks.lighthouse[ff.name] = scores;
      for (const f of lhFails) {
        const audits = runnerResult.lhr.categories[f.key].auditRefs
          .map((r) => runnerResult.lhr.audits[r.id])
          .filter((a) => a && a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative')
          .sort((a, b) => (a.score ?? 1) - (b.score ?? 1))
          .slice(0, 4)
          .map((a) => `${a.title}${a.displayValue ? ` (${a.displayValue})` : ''}`);
        failures.push(`lighthouse ${ff.name}/${f.key} = ${f.score} (need ≥${ff.min}) — top issues: ${audits.join('; ') || `see verify/lighthouse-${ff.name}.json`}`);
      }
    } catch (e) {
      failures.push(`lighthouse (${ff.name}) failed to run: ${e.message} — ensure Chrome is available (chrome-launcher).`);
    }
  }
}

/* ------------------------------------------------------------------ *
 * Summary
 * ------------------------------------------------------------------ */
report.pass = failures.length === 0;
report.warnings = warnings;
report.failures = failures;
report.verifiedAt = new Date().toISOString();
report.lighthouseIncluded = !SKIP_LH;
writeFileSync(join(outDir, 'summary.json'), JSON.stringify(report, null, 2));

if (warnings.length) console.log('\nwarnings:\n  ' + warnings.join('\n  '));
if (failures.length) {
  console.log('\nFAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log(`\nPASS — all gates green${SKIP_LH ? ' (LIGHTHOUSE SKIPPED — not done until a full run with lighthouse passes)' : ''}.`);
