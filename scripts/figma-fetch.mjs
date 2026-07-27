#!/usr/bin/env node
/**
 * Fetch the full design data for a Figma node (frame/screen).
 *
 * Usage:
 *   node scripts/figma-fetch.mjs "<figma-url>" --out screens/home
 *   node scripts/figma-fetch.mjs <fileKey> <nodeId> --out screens/home
 *
 * Outputs in <out>/:
 *   meta.json       fileKey, nodeId, url, fetchedAt
 *   design.json     full node tree (geometry, fills, effects, text, auto-layout, interactions)
 *   styles.json     published style metadata (names for colors/text/effects)
 *   variables.json  local variables (Enterprise only — skipped gracefully on 403)
 *
 * Requires FIGMA_PAT in env or in .env at project root.
 */

import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadEnv() {
  if (process.env.FIGMA_PAT) return process.env.FIGMA_PAT;
  const envPath = join(ROOT, '.env');
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, 'utf8').split('\n')) {
      const m = line.match(/^FIGMA_PAT=(.+)$/);
      if (m) return m[1].trim();
    }
  }
  console.error('ERROR: FIGMA_PAT not found in environment or .env');
  process.exit(1);
}

export function parseFigmaUrl(input) {
  // https://www.figma.com/design/<fileKey>/<name>?node-id=10443-969&...
  const m = input.match(/figma\.com\/(?:design|file)\/([A-Za-z0-9]+)[^?]*(?:\?.*node-id=([0-9]+[-:][0-9]+))?/);
  if (!m) return null;
  return { fileKey: m[1], nodeId: m[2] ? m[2].replace('-', ':') : null };
}

const PAT = loadEnv();

async function api(path, attempt = 0) {
  const res = await fetch(`https://api.figma.com${path}`, {
    headers: { 'X-Figma-Token': PAT },
  });
  if (res.status === 429 && attempt < 5) {
    const wait = Number(res.headers.get('retry-after') || 10) * 1000;
    console.error(`Rate limited, waiting ${wait / 1000}s...`);
    await new Promise((r) => setTimeout(r, wait));
    return api(path, attempt + 1);
  }
  if (!res.ok) {
    const body = await res.text();
    const err = new Error(`Figma API ${res.status} for ${path}: ${body.slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/** Walk a Figma node tree collecting dev-mode annotations keyed by node name. */
function collectNodeAnnotations(node, out = {}, path = '') {
  if (!node || typeof node !== 'object') return out;
  const notes = [];
  if (Array.isArray(node.annotations)) {
    for (const a of node.annotations) {
      const label = a.label || a.labelMarkdown || '';
      const props = (a.properties || []).map((p) => p.type).join(', ');
      if (label || props) notes.push([label, props].filter(Boolean).join(' — '));
    }
  }
  if (node.devStatus?.type && node.devStatus.type !== 'NONE') notes.push(`devStatus: ${node.devStatus.type}`);
  if (notes.length) out[node.name || node.id] = notes;
  for (const c of node.children || []) collectNodeAnnotations(c, out, path);
  return out;
}

/** Fetch file comments (public REST) and merge into an annotations map. */
async function fetchComments(fileKey) {
  try {
    const res = await api(`/v1/files/${fileKey}/comments`);
    const map = {};
    for (const c of res.comments || []) {
      const key = c.client_meta?.node_id || 'file';
      (map[key] ||= []).push(c.message);
    }
    return map;
  } catch (e) {
    console.error(`  comments skipped: ${e.message}`);
    return {};
  }
}

async function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf('--out');
  if (outIdx === -1) {
    console.error('Usage: figma-fetch.mjs <figma-url|fileKey> [nodeId] --out <dir> [--annotations-only]');
    process.exit(1);
  }
  const ANNOTATIONS_ONLY = args.includes('--annotations-only');
  const outDir = join(ROOT, args[outIdx + 1]);
  const positional = args.filter((a, i) => i !== outIdx && i !== outIdx + 1 && a !== '--annotations-only');

  let fileKey, nodeId;
  const parsed = parseFigmaUrl(positional[0]);
  if (parsed) {
    ({ fileKey, nodeId } = parsed);
    if (!nodeId && positional[1]) nodeId = positional[1].replace('-', ':');
  } else {
    fileKey = positional[0];
    nodeId = positional[1]?.replace('-', ':');
  }
  if (!fileKey || !nodeId) {
    console.error('Could not determine fileKey + nodeId from arguments.');
    process.exit(1);
  }

  mkdirSync(outDir, { recursive: true });
  const specDir = join(outDir, 'spec');
  mkdirSync(specDir, { recursive: true });

  // --annotations-only: just pull dev annotations + comments and exit (used as the
  // MCP annotation fallback by the figma-extractor agent).
  if (ANNOTATIONS_ONLY) {
    let nodeNotes = {};
    const designPath = join(outDir, 'design.json');
    if (existsSync(designPath)) {
      const design = JSON.parse(readFileSync(designPath, 'utf8'));
      collectNodeAnnotations(design.nodes?.[nodeId]?.document, nodeNotes);
    }
    const comments = await fetchComments(fileKey);
    const merged = { ...nodeNotes };
    for (const [k, v] of Object.entries(comments)) merged[k] = [...(merged[k] || []), ...v];
    writeFileSync(join(specDir, 'annotations.json'), JSON.stringify(merged, null, 2));
    console.log(`  spec/annotations.json written (${Object.keys(merged).length} annotated node(s))`);
    return;
  }

  console.log(`Fetching node ${nodeId} from file ${fileKey}...`);
  const design = await api(
    `/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}&geometry=paths`
  );
  writeFileSync(join(outDir, 'design.json'), JSON.stringify(design, null, 2));
  const doc = design.nodes[nodeId]?.document;
  console.log(
    `  design.json written — root "${doc?.name}" ${doc?.absoluteBoundingBox?.width}x${doc?.absoluteBoundingBox?.height}`
  );

  try {
    const styles = await api(`/v1/files/${fileKey}/styles`);
    writeFileSync(join(outDir, 'styles.json'), JSON.stringify(styles, null, 2));
    console.log(`  styles.json written (${styles.meta?.styles?.length ?? 0} styles)`);
  } catch (e) {
    console.error(`  styles skipped: ${e.message}`);
  }

  try {
    const vars = await api(`/v1/files/${fileKey}/variables/local`);
    writeFileSync(join(outDir, 'variables.json'), JSON.stringify(vars, null, 2));
    console.log('  variables.json written');
  } catch (e) {
    if (e.status === 403 || e.status === 404) {
      console.error('  variables skipped (requires Enterprise plan token) — resolved values are already in design.json fills');
    } else {
      console.error(`  variables skipped: ${e.message}`);
    }
  }

  // Dev annotations + comments → spec/annotations.json (honored during the build).
  try {
    const nodeNotes = collectNodeAnnotations(doc, {});
    const comments = await fetchComments(fileKey);
    const merged = { ...nodeNotes };
    for (const [k, v] of Object.entries(comments)) merged[k] = [...(merged[k] || []), ...v];
    writeFileSync(join(specDir, 'annotations.json'), JSON.stringify(merged, null, 2));
    console.log(`  spec/annotations.json written (${Object.keys(merged).length} annotated node(s))`);
  } catch (e) {
    console.error(`  annotations skipped: ${e.message}`);
  }

  writeFileSync(
    join(outDir, 'meta.json'),
    JSON.stringify({ fileKey, nodeId, url: positional[0], fetchedAt: new Date().toISOString() }, null, 2)
  );
  console.log('Done.');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
