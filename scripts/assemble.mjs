#!/usr/bin/env node
/**
 * Inline `<!-- @include path -->` markers in a screen's index.html.
 * Keeps the marker as a section comment above the included content so the
 * WordPress team can still see section boundaries.
 *
 * Usage:
 *   node scripts/assemble.mjs screens/home
 *   node scripts/assemble.mjs screens/home --section hero
 *       # emit preview-hero.html = the <head> (fonts + inlined CSS + shared JS)
 *       # wrapping ONLY the hero section, for single-section verify/preview.
 * (Idempotent: re-reads markers from index.src.html if it exists, else creates it.)
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
const dir = argv[0];
const secIdx = argv.indexOf('--section');
const SECTION = secIdx === -1 ? null : argv[secIdx + 1];
const src = join(dir, 'index.src.html');
const out = SECTION ? join(dir, `preview-${SECTION}.html`) : join(dir, 'index.html');

if (!existsSync(src)) writeFileSync(src, readFileSync(join(dir, 'index.html'), 'utf8'));

// --- single-section preview: reuse the <head> + scripts, include only one section ---
if (SECTION) {
  const raw = readFileSync(src, 'utf8');
  const headEnd = raw.indexOf('</head>');
  const head = headEnd === -1 ? '<head></head>' : raw.slice(0, headEnd + '</head>'.length);
  const scripts = (raw.match(/^[ \t]*<script[^>]*><\/script>$/gm) || []).join('\n');
  let sectionHtml = `<!-- @include sections/${SECTION}.html -->`;
  const resolve = (h) => h.replace(/^([ \t]*)<!-- @include (.+?) -->$/gm, (m, indent, path) => {
    const file = join(dir, path.trim());
    return existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').map((l) => indent + l).join('\n') : `${indent}<!-- MISSING: ${path} -->`;
  });
  let out2 = `${head}\n<body>\n${resolve(sectionHtml)}\n${scripts}\n</body>\n</html>\n`;
  out2 = out2.replace(/^([ \t]*)<!-- @inline-css (.+?) -->$/gm, (m, indent, path) => {
    const file = join(dir, path.trim());
    return existsSync(file) ? `${indent}<style>${readFileSync(file, 'utf8').trim()}</style>` : `${indent}<!-- MISSING CSS: ${path} -->`;
  });
  writeFileSync(out, out2);
  console.log(`Assembled section preview ${out} (section: ${SECTION})`);
  process.exit(0);
}

let html = readFileSync(src, 'utf8').replace(
  /^([ \t]*)<!-- @include (.+?) -->$/gm,
  (m, indent, path) => {
    const file = join(dir, path.trim());
    if (!existsSync(file)) return `${indent}<!-- MISSING: ${path} -->`;
    const body = readFileSync(file, 'utf8').trim().split('\n').map((l) => indent + l).join('\n');
    return body;
  }
);

// Inline a compiled CSS file to eliminate the render-blocking stylesheet request
// (keeps the file on disk for the WordPress stage). Requires build.mjs to have run.
html = html.replace(
  /^([ \t]*)<!-- @inline-css (.+?) -->$/gm,
  (m, indent, path) => {
    const file = join(dir, path.trim());
    if (!existsSync(file)) return `${indent}<!-- MISSING CSS: ${path} -->`;
    return `${indent}<style>${readFileSync(file, 'utf8').trim()}</style>`;
  }
);
writeFileSync(out, html);
console.log(`Assembled ${out} from ${src}`);
