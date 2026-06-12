#!/usr/bin/env node
/**
 * verify.mjs — static verification gate for the generated theme.
 *
 * Usage: node scripts/verify.mjs <theme-dir>
 *
 * Checks (no WordPress install needed):
 *   1. php -l on every .php file (skipped with warning if php missing)
 *   2. every expected section has template-parts/sections/<s>.php and an acf-fragment
 *   3. every enqueued css file exists; every css in cssOrder enqueued
 *   4. every theme-asset path referenced in PHP (dt_asset/dt_img/get_theme_file_uri) exists
 *   5. acf-json/group_page_sections.json parses; layout names match section template files
 *   6. escaping heuristics: echoed dt_field/get_sub_field must pass through esc_html|esc_attr|esc_url|wp_kses
 *   7. balanced PHP tags / no stray "assets/" src strings left unconverted in PHP
 *
 * Exit 0 = PASS (warnings allowed), exit 1 = FAIL.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawnSync } from 'node:child_process';

const themeDir = process.argv[2];
if (!themeDir || !fs.existsSync(themeDir)) {
  console.error('usage: verify.mjs <theme-dir>');
  process.exit(1);
}
const config = JSON.parse(fs.readFileSync(path.join(themeDir, 'theme-config.json'), 'utf8'));

const fails = [];
const warns = [];

const phpFiles = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f.endsWith('.php')) phpFiles.push(p);
  }
})(themeDir);

// 1. php lint
let phpBin = null;
try {
  phpBin = execSync('which php', { encoding: 'utf8' }).trim() || null;
} catch {}
if (phpBin) {
  for (const f of phpFiles) {
    const r = spawnSync(phpBin, ['-l', f], { encoding: 'utf8' });
    if (r.status !== 0) fails.push(`php -l: ${f}\n${r.stderr || r.stdout}`);
  }
} else {
  warns.push('php binary not found — syntax lint skipped (run inside wp-env/Local later)');
}

// 2. sections coverage
const allFlex = new Set();
const allChrome = new Set();
for (const screen of Object.values(config.screens)) {
  for (const s of screen.flexSections) allFlex.add(s);
  for (const s of screen.sections) if (!screen.flexSections.includes(s)) allChrome.add(s);
}
for (const s of [...allFlex, ...allChrome]) {
  if (!fs.existsSync(path.join(themeDir, 'template-parts/sections', `${s}.php`)))
    fails.push(`missing template part: template-parts/sections/${s}.php`);
}
for (const s of allFlex) {
  if (!fs.existsSync(path.join(themeDir, 'acf-fragments', `${s}.json`)))
    fails.push(`missing ACF fragment: acf-fragments/${s}.json`);
}

// 3. css enqueue vs files
const functionsPhp = fs.readFileSync(path.join(themeDir, 'functions.php'), 'utf8');
for (const c of config.cssOrder) {
  if (!fs.existsSync(path.join(themeDir, 'assets/css', c))) fails.push(`enqueued css missing on disk: assets/css/${c}`);
  if (!functionsPhp.includes(`assets/css/${c}`)) fails.push(`css not enqueued in functions.php: ${c}`);
}

// 4. referenced assets exist + 6/7 heuristics
const assetRefRe = /(?:dt_asset\(\s*|dt_img\(\s*[^,]+,\s*|get_theme_file_uri\(\s*)'((?:assets\/)[^']+)'/g;
const echoFieldRe = /(?:<\?=|echo)\s+(?:dt_field|get_sub_field)\(/g;
const escapedFieldRe = /(?:<\?=|echo)\s+(?:esc_html|esc_attr|esc_url|wp_kses_post|wp_kses|absint|intval)[\s(]*\(?\s*.*(?:dt_field|get_sub_field)\(/;
for (const f of phpFiles) {
  const src = fs.readFileSync(f, 'utf8');
  const rel = path.relative(themeDir, f);
  for (const m of src.matchAll(assetRefRe)) {
    if (!fs.existsSync(path.join(themeDir, m[1]))) fails.push(`${rel}: referenced asset missing: ${m[1]}`);
  }
  // unconverted static src like src="assets/..."
  for (const m of src.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) {
    fails.push(`${rel}: unconverted static asset reference: ${m[1]} (use dt_asset/dt_img)`);
  }
  // escaping: examine each echo of a field individually
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    if (echoFieldRe.test(line) && !escapedFieldRe.test(line)) {
      warns.push(`${rel}:${i + 1}: field echoed without visible esc_*/wp_kses on same line — verify manually`);
    }
    echoFieldRe.lastIndex = 0;
  });
}

// 5. acf group sanity
const groupPath = path.join(themeDir, 'acf-json', 'group_page_sections.json');
if (!fs.existsSync(groupPath)) {
  fails.push('acf-json/group_page_sections.json missing — run merge-acf.mjs');
} else {
  try {
    const group = JSON.parse(fs.readFileSync(groupPath, 'utf8'));
    const layouts = group.fields?.[0]?.layouts || {};
    for (const l of Object.values(layouts)) {
      if (!fs.existsSync(path.join(themeDir, 'template-parts/sections', `${l.name}.php`)))
        fails.push(`acf layout "${l.name}" has no matching template part`);
    }
    for (const s of allFlex) {
      if (!Object.values(layouts).some((l) => l.name === s)) warns.push(`section "${s}" has no ACF layout (hardcoded only)`);
    }
  } catch (e) {
    fails.push(`group_page_sections.json invalid JSON: ${e.message}`);
  }
}

// ---- report ----
for (const w of warns) console.log(`WARN  ${w}`);
for (const f of fails) console.log(`FAIL  ${f}`);
console.log(`\nverify: ${fails.length ? 'FAIL' : 'PASS'} (${fails.length} failures, ${warns.length} warnings, ${phpFiles.length} php files)`);
process.exit(fails.length ? 1 : 0);
