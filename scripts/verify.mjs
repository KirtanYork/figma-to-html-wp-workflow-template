#!/usr/bin/env node
/**
 * Numeric verify gate for the figma-to-html workflow.
 *
 * Serves nothing itself — expects the screen to be reachable on a local URL
 * (default http://localhost:8077). Screenshots the page at the frame's design
 * width, scales the Figma reference render to the same width, pixel-diffs in
 * horizontal bands, and PASSES/FAILS objectively. Any model running the skill
 * must loop until this exits 0 — no "looks close enough" judgment calls.
 *
 * Usage:
 *   node scripts/verify.mjs screens/<name> [--url http://localhost:8077]
 *                                          [--threshold 3.5] [--band 900]
 *                                          [--match 0.2]
 *
 * Gates (all must pass):
 *   1. No console errors / page errors / failed requests (404s etc).
 *   2. Page height within ±8px of the Figma frame height.
 *   3. Every 900px band diffs below --threshold % (default 3.5 — accommodates
 *      glyph antialiasing + photo resampling noise; structural layout errors
 *      reliably push a band past this).
 *
 * Artifacts in screens/<name>/verify/: build.png, band diff PNGs (only for
 * failing or worst bands), summary.json. Inspect the diff PNGs to find WHAT
 * differs — red pixels mark the discrepancies.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const dir = join(ROOT, args[0] ?? '');
const flag = (name, def) => {
  const i = args.indexOf(name);
  return i === -1 ? def : args[i + 1];
};
const URL_ = flag('--url', 'http://localhost:8077');
const THRESHOLD = Number(flag('--threshold', '3.5'));
const BAND = Number(flag('--band', '900'));
const MATCH = Number(flag('--match', '0.2'));

if (!args[0] || !existsSync(join(dir, 'meta.json'))) {
  console.error('Usage: verify.mjs screens/<name> [--url ...] — run figma-fetch first.');
  process.exit(2);
}

const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
const design = JSON.parse(readFileSync(join(dir, 'design.json'), 'utf8'));
const frameBox = design.nodes[meta.nodeId].document.absoluteBoundingBox;
const FRAME_W = Math.round(frameBox.width);
const FRAME_H = Math.round(frameBox.height);
const refPath = join(dir, 'reference', 'reference@2x.png');
const outDir = join(dir, 'verify');
mkdirSync(outDir, { recursive: true });

const read = (p) => PNG.sync.read(readFileSync(p));
const write = (p, png) => writeFileSync(p, PNG.sync.write(png));

function crop(src, x, y, w, h) {
  w = Math.min(w, src.width - x);
  h = Math.min(h, src.height - y);
  const out = new PNG({ width: w, height: h });
  PNG.bitblt(src, out, x, y, w, h, 0, 0);
  return out;
}

/** Box-filter downscale (same algorithm as img-tools.mjs). */
function scaleToWidth(src, targetW) {
  if (targetW >= src.width) return src;
  const ratio = src.width / targetW;
  const targetH = Math.round(src.height / ratio);
  const out = new PNG({ width: targetW, height: targetH });
  for (let y = 0; y < targetH; y++) {
    for (let x = 0; x < targetW; x++) {
      const x0 = Math.floor(x * ratio), x1 = Math.min(src.width, Math.ceil((x + 1) * ratio));
      const y0 = Math.floor(y * ratio), y1 = Math.min(src.height, Math.ceil((y + 1) * ratio));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          const i = (sy * src.width + sx) * 4;
          r += src.data[i]; g += src.data[i + 1]; b += src.data[i + 2]; a += src.data[i + 3];
          n++;
        }
      }
      const o = (y * targetW + x) * 4;
      out.data[o] = r / n; out.data[o + 1] = g / n; out.data[o + 2] = b / n; out.data[o + 3] = a / n;
    }
  }
  return out;
}

async function screenshot() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: FRAME_W, height: 900 } });
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console error: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} (${r.failure()?.errorText})`));
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  await page.goto(URL_, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2500); // fonts + entrance animations settle
  const buildPath = join(outDir, 'build.png');
  await page.screenshot({ path: buildPath, fullPage: true, animations: 'disabled' });
  const height = await page.evaluate(() => document.body.scrollHeight);
  await browser.close();
  return { buildPath, height, problems };
}

const { buildPath, height, problems } = await screenshot();

const failures = [];
const warnings = [];

// Gate 1 — console / network cleanliness
for (const p of problems) failures.push(p);

// Gate 2 — page height vs design frame
const dh = Math.abs(height - FRAME_H);
console.log(`page height: ${height}px (design ${FRAME_H}px, drift ${height - FRAME_H >= 0 ? '+' : ''}${height - FRAME_H}px)`);
if (dh > 8) failures.push(`page height drifts ${height - FRAME_H}px from design (limit ±8px) — find the section adding/removing space`);

// Gate 3 — band-wise pixel diff
// NOTE: Figma "2x" exports are size-capped; compute the real scale, never assume 2.
const ref = scaleToWidth(read(refPath), FRAME_W);
const build = read(buildPath);
console.log(`reference scaled to ${ref.width}x${ref.height} (export scale was ${(read(refPath).width / FRAME_W).toFixed(3)}x)`);

const bands = [];
const nBands = Math.ceil(Math.min(ref.height, build.height) / BAND);
for (let i = 0; i < nBands; i++) {
  const y = i * BAND;
  const a = crop(ref, 0, y, FRAME_W, BAND);
  const b = crop(build, 0, y, FRAME_W, BAND);
  const h = Math.min(a.height, b.height);
  const out = new PNG({ width: FRAME_W, height: h });
  const bad = pixelmatch(
    crop(a, 0, 0, FRAME_W, h).data, crop(b, 0, 0, FRAME_W, h).data,
    out.data, FRAME_W, h, { threshold: MATCH }
  );
  const pct = (bad / (FRAME_W * h)) * 100;
  const pass = pct <= THRESHOLD;
  bands.push({ y, pct: Number(pct.toFixed(2)), pass });
  const mark = pass ? 'PASS' : 'FAIL';
  console.log(`band y=${String(y).padStart(5)}  ${pct.toFixed(2).padStart(6)}%  ${mark}`);
  if (!pass) {
    const diffPath = join(outDir, `diff-y${y}.png`);
    write(diffPath, out);
    failures.push(`band y=${y} diffs ${pct.toFixed(2)}% (limit ${THRESHOLD}%) — inspect ${diffPath}`);
  } else if (pct > THRESHOLD * 0.7) {
    warnings.push(`band y=${y} at ${pct.toFixed(2)}% — close to limit, worth a visual check`);
  }
}

const summary = {
  url: URL_, frame: { width: FRAME_W, height: FRAME_H }, pageHeight: height,
  threshold: THRESHOLD, bands, problems, failures, warnings,
  pass: failures.length === 0, verifiedAt: new Date().toISOString(),
};
writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2));

if (warnings.length) console.log('\nwarnings:\n  ' + warnings.join('\n  '));
if (failures.length) {
  console.log('\nFAIL:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('\nPASS — all gates green. Run once more after any further edit; done = two consecutive passes.');
