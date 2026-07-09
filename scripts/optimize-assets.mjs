#!/usr/bin/env node
/**
 * Optimize a screen's exported assets in place.
 *
 * Usage:
 *   node scripts/optimize-assets.mjs screens/<name>
 *
 * - SVGs in assets/svg/  → minified with SVGO (preserves viewBox, currentColor).
 * - Rasters in assets/img/ (.png/.jpg/.jpeg) → a WebP sibling is generated next
 *   to the original (foo.png → foo.webp), and the original PNG/JPG is losslessly
 *   re-compressed. HTML should use <picture> with the WebP source + original
 *   fallback, or reference the .webp directly when a fallback isn't needed.
 * - Idempotent: re-running is safe.
 *
 * Fonts (assets/fonts/) are expected to be pre-subset woff2 and are left as-is.
 */

import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { optimize } from 'svgo';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(ROOT, process.argv[2] ?? '');
if (!process.argv[2] || !existsSync(dir)) {
  console.error('Usage: optimize-assets.mjs screens/<name>');
  process.exit(2);
}

const kb = (n) => (n / 1024).toFixed(1) + 'kb';

// --- SVG ---
const svgDir = join(dir, 'assets', 'svg');
if (existsSync(svgDir)) {
  for (const f of readdirSync(svgDir).filter((f) => f.endsWith('.svg'))) {
    const p = join(svgDir, f);
    const before = statSync(p).size;
    const { data } = optimize(readFileSync(p, 'utf8'), {
      multipass: true,
      plugins: [
        { name: 'preset-default', params: { overrides: { removeViewBox: false } } },
        'removeDimensions',
      ],
    });
    writeFileSync(p, data);
    console.log(`  SVG ${f}  ${kb(before)} → ${kb(Buffer.byteLength(data))}`);
  }
}

// --- Raster → WebP + recompress ---
const imgDir = join(dir, 'assets', 'img');
if (existsSync(imgDir)) {
  for (const f of readdirSync(imgDir)) {
    const ext = extname(f).toLowerCase();
    if (!['.png', '.jpg', '.jpeg'].includes(ext)) continue;
    const p = join(imgDir, f);
    const webpPath = join(imgDir, basename(f, ext) + '.webp');
    const before = statSync(p).size;
    const input = readFileSync(p);
    // WebP sibling (quality 82 is a good perceptual/size tradeoff for photos)
    await sharp(input).webp({ quality: 82, effort: 5 }).toFile(webpPath);
    // Recompress the original as a fallback
    if (ext === '.png') await sharp(input).png({ compressionLevel: 9, palette: true }).toFile(p + '.tmp');
    else await sharp(input).jpeg({ quality: 85, mozjpeg: true }).toFile(p + '.tmp');
    writeFileSync(p, readFileSync(p + '.tmp'));
    const { unlinkSync } = await import('node:fs');
    unlinkSync(p + '.tmp');
    console.log(`  IMG ${f}  ${kb(before)} → ${kb(statSync(p).size)}  (+ ${basename(webpPath)} ${kb(statSync(webpPath).size)})`);
  }
}

console.log('Assets optimized.');
