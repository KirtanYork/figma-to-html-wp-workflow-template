#!/usr/bin/env node
/**
 * Export all assets for a fetched screen (run figma-fetch.mjs first).
 *
 * Usage:
 *   node scripts/figma-assets.mjs screens/home                  # auto-detect everything
 *   node scripts/figma-assets.mjs screens/home --svg 1:23,4:56  # extra nodes as SVG
 *   node scripts/figma-assets.mjs screens/home --png 7:89       # extra nodes as PNG @2x
 *   node scripts/figma-assets.mjs screens/home --skip-render    # skip reference render
 *
 * Outputs in <dir>/:
 *   reference/reference@2x.png   PNG render of the whole frame (ground truth for pixel compare)
 *   assets/img/<name>.png        every image fill, downloaded at source resolution
 *   assets/svg/<name>.svg        auto-detected vector/icon nodes + any --svg ids
 *   assets/manifest.json         node-id -> exported file mapping with bounding boxes
 */

import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv() {
  if (process.env.FIGMA_PAT) return process.env.FIGMA_PAT;
  for (const line of readFileSync(join(ROOT, '.env'), 'utf8').split('\n')) {
    const m = line.match(/^FIGMA_PAT=(.+)$/);
    if (m) return m[1].trim();
  }
  console.error('ERROR: FIGMA_PAT not found');
  process.exit(1);
}
const PAT = loadEnv();

async function api(path, attempt = 0) {
  const res = await fetch(`https://api.figma.com${path}`, { headers: { 'X-Figma-Token': PAT } });
  if (res.status === 429 && attempt < 5) {
    const wait = Number(res.headers.get('retry-after') || 10) * 1000;
    console.error(`Rate limited, waiting ${wait / 1000}s...`);
    await new Promise((r) => setTimeout(r, wait));
    return api(path, attempt + 1);
  }
  if (!res.ok) throw new Error(`Figma API ${res.status} for ${path}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed ${res.status}: ${url.slice(0, 120)}`);
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

const safe = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'node';

const VECTOR_TYPES = new Set(['VECTOR', 'BOOLEAN_OPERATION', 'STAR', 'LINE', 'REGULAR_POLYGON', 'ELLIPSE']);

function walk(node, fn, parent = null) {
  fn(node, parent);
  for (const c of node.children ?? []) walk(c, fn, node);
}

/** A node is an "icon root" if it (or its name) looks like an icon/logo, or it is a
 *  small container whose visible content is purely vector. Export the root, not the paths. */
function detectIconRoots(root) {
  const roots = new Map();
  const isVectorOnly = (n) => {
    if (VECTOR_TYPES.has(n.type)) return true;
    if (!n.children?.length) return false;
    return n.children.every((c) => c.visible !== false && isVectorOnly(c));
  };
  walk(root, (node, parent) => {
    if (node.visible === false) return;
    if ([...roots.keys()].some((id) => id === parent?.id)) return; // parent already captured
    const box = node.absoluteBoundingBox;
    const small = box && box.width <= 160 && box.height <= 160;
    const namedIcon = /icon|logo|arrow|chevron|star|check|social/i.test(node.name);
    if ((small && isVectorOnly(node)) || (namedIcon && small && node.type !== 'TEXT')) {
      // de-dupe: skip if an ancestor is already collected
      roots.set(node.id, node);
    }
  });
  // remove nodes whose ancestor is also in the set
  const ids = new Set(roots.keys());
  const result = new Map(roots);
  walk(root, (node) => {
    if (!ids.has(node.id)) return;
    walk(node, (desc) => {
      if (desc.id !== node.id && result.has(desc.id)) result.delete(desc.id);
    });
  });
  return [...result.values()];
}

async function exportNodes(fileKey, nodes, format, scale, destDir, manifest) {
  mkdirSync(destDir, { recursive: true });
  for (let i = 0; i < nodes.length; i += 50) {
    const chunk = nodes.slice(i, i + 50);
    const ids = chunk.map((n) => n.id).join(',');
    const q = `format=${format}${format === 'png' ? `&scale=${scale}` : ''}`;
    const res = await api(`/v1/images/${fileKey}?ids=${encodeURIComponent(ids)}&${q}`);
    for (const n of chunk) {
      const url = res.images[n.id];
      if (!url) { console.error(`  WARN no export url for ${n.id} (${n.name})`); continue; }
      const file = `${safe(n.name)}-${n.id.replace(':', '-')}.${format}`;
      await download(url, join(destDir, file));
      manifest[n.id] = { name: n.name, file: `${format === 'svg' ? 'svg' : 'img'}/${file}`, format, box: n.absoluteBoundingBox };
      console.log(`  ${format.toUpperCase()} ${file}`);
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dir = join(ROOT, args[0]);
  const flag = (name) => {
    const i = args.indexOf(name);
    return i === -1 ? null : args[i + 1];
  };
  const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
  const design = JSON.parse(readFileSync(join(dir, 'design.json'), 'utf8'));
  const root = design.nodes[meta.nodeId].document;
  let manifest = {};
  try { manifest = JSON.parse(readFileSync(join(dir, 'assets', 'manifest.json'), 'utf8')); } catch {}

  // 1. Reference render of the full frame @2x — the pixel-compare ground truth
  if (!args.includes('--skip-render')) {
    mkdirSync(join(dir, 'reference'), { recursive: true });
    console.log('Rendering reference @2x (large frames can take ~30s)...');
    const r = await api(`/v1/images/${meta.fileKey}?ids=${encodeURIComponent(meta.nodeId)}&format=png&scale=2`);
    await download(r.images[meta.nodeId], join(dir, 'reference', 'reference@2x.png'));
    console.log('  reference/reference@2x.png');
  }

  // 2. Image fills — nodes that use bitmap images
  const imageNodes = [];
  walk(root, (n) => {
    if (n.visible === false) return;
    if ((n.fills ?? []).some((f) => f.type === 'IMAGE' && f.visible !== false)) imageNodes.push(n);
  });
  if (imageNodes.length) {
    console.log(`Exporting ${imageNodes.length} image-fill node(s) as PNG @2x...`);
    await exportNodes(meta.fileKey, imageNodes, 'png', 2, join(dir, 'assets', 'img'), manifest);
  }

  // 3. Icons / vectors as SVG
  const iconRoots = detectIconRoots(root).filter((n) => !manifest[n.id]);
  const extraSvg = (flag('--svg') ?? '').split(',').filter(Boolean).map((id) => id.replace('-', ':'));
  for (const id of extraSvg) {
    walk(root, (n) => { if (n.id === id && !iconRoots.some((r) => r.id === id)) iconRoots.push(n); });
  }
  if (iconRoots.length) {
    console.log(`Exporting ${iconRoots.length} vector/icon node(s) as SVG...`);
    await exportNodes(meta.fileKey, iconRoots, 'svg', 1, join(dir, 'assets', 'svg'), manifest);
  }

  // 4. Extra PNG exports requested by the agent
  const extraPng = (flag('--png') ?? '').split(',').filter(Boolean).map((id) => id.replace('-', ':'));
  if (extraPng.length) {
    const nodes = [];
    walk(root, (n) => { if (extraPng.includes(n.id)) nodes.push(n); });
    await exportNodes(meta.fileKey, nodes, 'png', 2, join(dir, 'assets', 'img'), manifest);
  }

  mkdirSync(join(dir, 'assets'), { recursive: true });
  writeFileSync(join(dir, 'assets', 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`Done. ${Object.keys(manifest).length} asset(s) in manifest.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
