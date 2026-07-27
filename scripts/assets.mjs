#!/usr/bin/env node
/**
 * Shared, content-addressed asset library for the figma-to-html pipeline.
 *
 * The problem this solves: every screen used to get its own assets/ folder, so a
 * logo/icon used on the homepage was downloaded AGAIN for the About page (home
 * alone was 7MB). Fonts, brand marks, icons and any repeated illustration belong
 * in ONE place — shared/assets/ (+ shared/fonts/) — and every screen references
 * them instead of re-downloading. Screen-unique photos (hero shots) stay per-screen.
 *
 * Dedup is by CONTENT HASH: before a screen keeps a freshly-exported asset, run
 * `find` — if the same bytes already live in shared/, reference that instead.
 *
 * Usage:
 *   node scripts/assets.mjs list                     # catalog shared assets + fonts
 *   node scripts/assets.mjs find <file>              # is this content already shared? (prints ref path or MISS)
 *   node scripts/assets.mjs add <file> --screen <s> [--name <semantic>] [--kind img|svg|icons]
 *        # dedup+ingest into shared/assets/<kind>/; prints the path to reference
 *   node scripts/assets.mjs use <sharedRef> --screen <s>   # record reuse
 *   node scripts/assets.mjs ingest screens/<s>/assets --screen <s>
 *        # bulk: move dedup-worthy assets (svg/icons + <=64kb rasters) into shared, leave big unique photos
 *
 * Reference path from a screen page/CSS (pages are served from the repo root,
 * and the inlined CSS resolves relative to index.html):  ../../shared/assets/<kind>/<file>
 * Fonts:  ../../shared/fonts/<file>
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, copyFileSync, statSync } from 'node:fs';
import { join, dirname, basename, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SHARED = join(ROOT, 'shared', 'assets');
const FILE = join(ROOT, 'shared', 'assets', 'manifest.json');
const FONTS = join(ROOT, 'shared', 'fonts');

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (n, d = null) => { const i = argv.indexOf(n); return i === -1 ? d : argv[i + 1]; };

const load = () => existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { assets: {} };
const save = (r) => { mkdirSync(dirname(FILE), { recursive: true }); writeFileSync(FILE, JSON.stringify(r, null, 2) + '\n'); };
const hash = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 12);
const kb = (n) => (n / 1024).toFixed(1) + 'kb';
const kindOf = (f) => { const e = extname(f).toLowerCase(); return e === '.svg' ? 'svg' : (f.includes('icon') ? 'icons' : 'img'); };
const refOf = (kind, name) => `../../shared/assets/${kind}/${name}`;

const reg = load();

function findByHash(h) {
  return Object.entries(reg.assets).find(([, a]) => a.hash === h);
}

function list() {
  const names = Object.keys(reg.assets);
  console.log(`shared/assets — ${names.length} shared asset(s):\n`);
  for (const [ref, a] of Object.entries(reg.assets)) {
    console.log(`• ${a.name}  (${a.kind}, ${kb(a.bytes)})`);
    console.log(`    ref:    ${ref}`);
    if (a.usedBy?.length) console.log(`    usedBy: ${a.usedBy.join(', ')}`);
  }
  const fonts = existsSync(FONTS) ? readdirSync(FONTS).filter((f) => f.endsWith('.woff2')) : [];
  console.log(`\nshared/fonts — ${fonts.length} font(s) (reference ../../shared/fonts/<file>):`);
  fonts.forEach((f) => console.log(`    ${f}`));
}

function add(file, { record = true } = {}) {
  if (!file || !existsSync(file)) { console.error(`file not found: ${file}`); process.exit(2); }
  const buf = readFileSync(file);
  const h = hash(buf);
  const existing = findByHash(h);
  const screen = opt('--screen');
  if (existing) {
    const [ref, a] = existing;
    if (screen && record) { a.usedBy = [...new Set([...(a.usedBy || []), screen])]; save(reg); }
    console.log(`DEDUP ${ref}  (identical content already shared)`);
    return ref;
  }
  const kind = opt('--kind') || kindOf(file);
  const name = (opt('--name') || basename(file)).replace(/\s+/g, '-');
  const dest = join(SHARED, kind, name);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(file, dest);
  const ref = refOf(kind, name);
  reg.assets[ref] = { name, kind, hash: h, bytes: buf.length, usedBy: screen ? [screen] : [] };
  if (record) save(reg);
  console.log(`ADDED ${ref}  (${kb(buf.length)})`);
  return ref;
}

switch (cmd) {
  case 'list': list(); break;

  case 'find': {
    const file = argv[1];
    if (!file || !existsSync(file)) { console.error(`file not found: ${file}`); process.exit(2); }
    const existing = findByHash(hash(readFileSync(file)));
    if (existing) { console.log(existing[0]); process.exit(0); }
    console.log('MISS'); process.exit(1);
  }

  case 'add': add(argv[1]); break;

  case 'use': {
    const ref = argv[1];
    const screen = opt('--screen');
    if (!ref || !screen) { console.error('use requires <sharedRef> --screen <s>'); process.exit(2); }
    const a = reg.assets[ref];
    if (!a) { console.error(`unknown shared asset '${ref}' — run: assets.mjs list`); process.exit(2); }
    a.usedBy = [...new Set([...(a.usedBy || []), screen])];
    save(reg);
    console.log(`Recorded reuse of ${ref} by ${screen}`);
    break;
  }

  case 'ingest': {
    const srcDir = argv[1];
    const screen = opt('--screen');
    if (!srcDir || !existsSync(srcDir)) { console.error('ingest <dir> --screen <s>'); process.exit(2); }
    const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
    let moved = 0;
    for (const f of walk(srcDir)) {
      const ext = extname(f).toLowerCase();
      if (!['.svg', '.png', '.jpg', '.jpeg', '.webp'].includes(ext)) continue;
      const small = statSync(f).size <= 64 * 1024;
      // dedup-worthy = vectors/icons, or small rasters likely to repeat (logos, badges)
      if (ext === '.svg' || small) { add(f, { record: true }); moved++; }
    }
    console.log(`ingest: evaluated ${srcDir}, shared ${moved} dedup-worthy asset(s) for ${screen || '(unrecorded)'}.`);
    break;
  }

  default:
    console.error('Commands: list | find | add | use | ingest  (see file header)');
    process.exit(2);
}
