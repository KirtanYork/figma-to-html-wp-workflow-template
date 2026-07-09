#!/usr/bin/env node
/**
 * Compile a screen's SCSS to css/main.css.
 *
 * Usage:
 *   node scripts/build.mjs screens/<name> [--watch] [--expanded]
 *
 * - Entry point is <screen>/scss/main.scss (must exist).
 * - Output is <screen>/css/main.css (+ main.css.map).
 * - Compressed by default (matches production); --expanded for debugging.
 * - Deprecation warnings and any compile error are printed. The verify gate
 *   treats a non-zero exit OR any warning as a failure, so keep SCSS clean
 *   (use @use, not @import; no legacy division; no undefined vars).
 *
 * This is intentionally dependency-light: the modern `sass` package only.
 */

import { compile } from 'sass';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dir = join(ROOT, args[0] ?? '');
const style = args.includes('--expanded') ? 'expanded' : 'compressed';

const entry = join(dir, 'scss', 'main.scss');
const outCss = join(dir, 'css', 'main.css');

if (!args[0] || !existsSync(entry)) {
  console.error(`Usage: build.mjs screens/<name> — expected an entry at ${entry ? entry : 'scss/main.scss'}`);
  process.exit(2);
}

const warnings = [];

function build() {
  const result = compile(entry, {
    style,
    // Resolve `@use 'shared/scss/...'` from the repo root so every screen can
    // pull the shared component library without ../../../ relative paths.
    loadPaths: [ROOT],
    sourceMap: true,
    sourceMapIncludeSources: true,
    logger: {
      warn(message, opts) {
        const where = opts?.span?.url ? ` (${opts.span.url.pathname})` : '';
        warnings.push(`${opts?.deprecation ? 'DEPRECATION ' : ''}${message}${where}`);
      },
    },
  });
  mkdirSync(dirname(outCss), { recursive: true });
  const mapComment = `\n/*# sourceMappingURL=main.css.map */`;
  writeFileSync(outCss, result.css + mapComment);
  writeFileSync(outCss + '.map', JSON.stringify(result.sourceMap));
}

try {
  build();
} catch (e) {
  console.error('SCSS COMPILE ERROR:\n' + (e.message || e));
  process.exit(1);
}

if (warnings.length) {
  console.error(`SCSS compiled with ${warnings.length} warning(s):\n  ` + warnings.join('\n  '));
  process.exit(1);
}

console.log(`Compiled ${entry} → ${outCss} (${style})`);
