#!/usr/bin/env node
/**
 * Compact, human-readable spec dump of a node subtree from design.json.
 * Built for the figma-to-html skill: gives the agent exact values without
 * reading the multi-MB design.json directly.
 *
 * Usage:
 *   node scripts/spec.mjs <screenDir> <nodeId> [maxDepth=99]
 *   node scripts/spec.mjs screens/home 10443:971
 */

import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [dir, targetId, maxDepth = 99] = process.argv.slice(2);
const design = JSON.parse(readFileSync(join(dir, 'design.json'), 'utf8'));
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
const manifestPath = join(dir, 'assets', 'manifest.json');
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};

const root = design.nodes[meta.nodeId].document;

function find(n, id) {
  if (n.id === id) return n;
  for (const c of n.children ?? []) {
    const r = find(c, id);
    if (r) return r;
  }
  return null;
}

const hex = (c) => {
  const h = '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
  return c.a < 1 ? `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${c.a.toFixed(2)})` : h;
};

const r1 = (v) => (v == null ? v : Math.round(v * 10) / 10);

function fillStr(f) {
  if (f.visible === false) return null;
  if (f.type === 'SOLID') return hex(f.color) + (f.opacity != null && f.opacity < 1 ? ` op=${f.opacity.toFixed(2)}` : '');
  if (f.type.startsWith('GRADIENT')) {
    const stops = (f.gradientStops || []).map((s) => `${hex(s.color)} ${(s.position * 100).toFixed(0)}%`).join(', ');
    const hp = (f.gradientHandlePositions || []).map((p) => `(${r1(p.x)},${r1(p.y)})`).join(' ');
    return `${f.type}[${stops}] handles=${hp}`;
  }
  if (f.type === 'IMAGE') {
    const asset = Object.entries(manifest).find(([, v]) => v.file && f.imageRef && v.name);
    return `IMAGE ref=${f.imageRef?.slice(0, 8)} scaleMode=${f.scaleMode}`;
  }
  return f.type;
}

function line(n, parent, depth) {
  const b = n.absoluteBoundingBox || {};
  const pb = parent?.absoluteBoundingBox || root.absoluteBoundingBox;
  const parts = [];
  parts.push(`${'  '.repeat(depth)}${n.type === 'TEXT' ? 'TXT' : n.type.slice(0, 5)} "${n.name}" #${n.id}`);
  parts.push(`@(${r1(b.x - pb.x)},${r1(b.y - pb.y)}) ${r1(b.width)}x${r1(b.height)}`);
  if (n.layoutMode) {
    parts.push(
      `${n.layoutMode === 'HORIZONTAL' ? 'ROW' : 'COL'} gap=${r1(n.itemSpacing) ?? 0} pad=${r1(n.paddingTop) ?? 0},${r1(n.paddingRight) ?? 0},${r1(n.paddingBottom) ?? 0},${r1(n.paddingLeft) ?? 0} just=${n.primaryAxisAlignItems ?? 'MIN'} align=${n.counterAxisAlignItems ?? 'MIN'}${n.layoutWrap === 'WRAP' ? ' WRAP' : ''}`
    );
  }
  if (n.layoutSizingHorizontal) parts.push(`szH=${n.layoutSizingHorizontal} szV=${n.layoutSizingVertical}`);
  if (n.layoutPositioning === 'ABSOLUTE') parts.push('ABS');
  const fills = (n.fills || []).map(fillStr).filter(Boolean);
  if (fills.length && n.type !== 'TEXT') parts.push(`fill=[${fills.join(' | ')}]`);
  if (n.type === 'TEXT' && fills.length) parts.push(`color=${fills.join('/')}`);
  const strokes = (n.strokes || []).map(fillStr).filter(Boolean);
  if (strokes.length) parts.push(`stroke=[${strokes.join('|')}] w=${r1(n.strokeWeight)} ${n.strokeAlign}${n.strokeDashes ? ' dash=' + n.strokeDashes.join(',') : ''}`);
  if (n.cornerRadius) parts.push(`r=${r1(n.cornerRadius)}`);
  if (n.rectangleCornerRadii) parts.push(`r=[${n.rectangleCornerRadii.map(r1).join(',')}]`);
  const fx = (n.effects || []).filter((e) => e.visible !== false);
  for (const e of fx) parts.push(`${e.type}(x=${r1(e.offset?.x)},y=${r1(e.offset?.y)},r=${r1(e.radius)},s=${r1(e.spread) || 0}${e.color ? ',' + hex(e.color) : ''})`);
  if (n.opacity != null && n.opacity < 1) parts.push(`opacity=${n.opacity.toFixed(2)}`);
  if (n.blendMode && n.blendMode !== 'PASS_THROUGH' && n.blendMode !== 'NORMAL') parts.push(`blend=${n.blendMode}`);
  if (n.clipsContent) parts.push('CLIP');
  if (n.type === 'TEXT' && n.style) {
    const s = n.style;
    parts.push(`font="${s.fontFamily}" ${s.fontWeight} ${r1(s.fontSize)}px/${r1(s.lineHeightPx)} ls=${r1(s.letterSpacing) || 0}${s.textCase ? ' ' + s.textCase : ''} alignH=${s.textAlignHorizontal}`);
    parts.push(`text="${(n.characters || '').replace(/\n/g, '\\n').slice(0, 200)}"`);
  }
  if (manifest[n.id]) parts.push(`ASSET=${manifest[n.id].file}`);
  if (n.interactions?.length) {
    for (const i of n.interactions) {
      const a = i.actions?.[0];
      parts.push(`INTERACT ${i.trigger?.type}->${a?.navigation ?? a?.type}${a?.transition ? ` ${a.transition.type} ${r1(a.transition.duration)}s ${a.transition.easing?.type}` : ''} dest=${a?.destinationId ?? ''}`);
    }
  }
  return parts.join(' ');
}

function dump(n, parent, depth) {
  if (n.visible === false) return;
  console.log(line(n, parent, depth));
  if (depth >= Number(maxDepth)) {
    if (n.children?.length) console.log(`${'  '.repeat(depth + 1)}... ${n.children.length} children (depth limit)`);
    return;
  }
  // Stop descending into exported assets — they are opaque images/SVGs in the build
  if (manifest[n.id] && n.type !== 'FRAME' && n.type !== 'GROUP') return;
  for (const c of n.children ?? []) dump(c, n, depth + 1);
}

const target = targetId ? find(root, targetId.replace('-', ':')) : root;
if (!target) {
  console.error(`Node ${targetId} not found`);
  process.exit(1);
}
dump(target, null, 0);
