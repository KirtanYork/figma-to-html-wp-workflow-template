#!/usr/bin/env node
/**
 * Image utilities for the verify loop (pngjs-based, no native deps).
 *
 * Slice a tall PNG into viewable chunks (optionally downscaled to maxWidth):
 *   node scripts/img-tools.mjs slice <in.png> <outDir> [chunkHeight=1600] [maxWidth=1456]
 *
 * Crop a region:
 *   node scripts/img-tools.mjs crop <in.png> <out.png> <x> <y> <w> <h>
 *
 * Scale to width:
 *   node scripts/img-tools.mjs scale <in.png> <out.png> <targetWidth>
 *
 * Pixel diff (auto-scales the larger image down to match the smaller):
 *   node scripts/img-tools.mjs diff <a.png> <b.png> <out-diff.png> [threshold=0.15]
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const read = (p) => PNG.sync.read(readFileSync(p));
const write = (p, png) => writeFileSync(p, PNG.sync.write(png));

function crop(src, x, y, w, h) {
  w = Math.min(w, src.width - x);
  h = Math.min(h, src.height - y);
  const out = new PNG({ width: w, height: h });
  PNG.bitblt(src, out, x, y, w, h, 0, 0);
  return out;
}

/** Box-filter downscale — good enough for visual diff/inspection. */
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

const [cmd, ...a] = process.argv.slice(2);

if (cmd === 'slice') {
  const [inPath, outDir, chunkH = '1600', maxW = '1456'] = a;
  const src = read(inPath);
  mkdirSync(outDir, { recursive: true });
  const ch = Number(chunkH);
  const n = Math.ceil(src.height / ch);
  for (let i = 0; i < n; i++) {
    let part = crop(src, 0, i * ch, src.width, ch);
    part = scaleToWidth(part, Number(maxW));
    const file = join(outDir, `${basename(inPath, '.png')}-s${i}.png`);
    write(file, part);
    console.log(`${file} (${part.width}x${part.height}, src y=${i * ch}..${Math.min(src.height, (i + 1) * ch)})`);
  }
} else if (cmd === 'crop') {
  const [inPath, outPath, x, y, w, h] = a;
  write(outPath, crop(read(inPath), +x, +y, +w, +h));
  console.log(outPath);
} else if (cmd === 'scale') {
  const [inPath, outPath, tw] = a;
  write(outPath, scaleToWidth(read(inPath), +tw));
  console.log(outPath);
} else if (cmd === 'diff') {
  const [aPath, bPath, outPath, threshold = '0.15'] = a;
  let imgA = read(aPath), imgB = read(bPath);
  const w = Math.min(imgA.width, imgB.width);
  if (imgA.width !== w) imgA = scaleToWidth(imgA, w);
  if (imgB.width !== w) imgB = scaleToWidth(imgB, w);
  const h = Math.min(imgA.height, imgB.height);
  if (imgA.height !== h) imgA = crop(imgA, 0, 0, w, h);
  if (imgB.height !== h) imgB = crop(imgB, 0, 0, w, h);
  const out = new PNG({ width: w, height: h });
  const bad = pixelmatch(imgA.data, imgB.data, out.data, w, h, { threshold: Number(threshold) });
  write(outPath, out);
  const pct = ((bad / (w * h)) * 100).toFixed(2);
  console.log(`diff: ${bad} px (${pct}%) at ${w}x${h} -> ${outPath}`);
  if (imgA.height !== imgB.height) console.log(`NOTE: heights differed (${aPath.split('/').pop()} vs ${bPath.split('/').pop()}) — compared the overlapping top region`);
} else {
  console.error('Unknown command. See header for usage.');
  process.exit(1);
}
