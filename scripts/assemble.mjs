#!/usr/bin/env node
/**
 * Inline `<!-- @include path -->` markers in a screen's index.html.
 * Keeps the marker as a section comment above the included content so the
 * WordPress team can still see section boundaries.
 *
 * Usage: node scripts/assemble.mjs screens/home
 * (Idempotent: re-reads markers from index.src.html if it exists, else creates it.)
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
const src = join(dir, 'index.src.html');
const out = join(dir, 'index.html');

if (!existsSync(src)) writeFileSync(src, readFileSync(out, 'utf8'));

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
