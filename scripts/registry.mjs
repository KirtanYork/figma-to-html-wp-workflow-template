#!/usr/bin/env node
/**
 * Cross-screen component registry (shared/components.json).
 *
 * The whole point of the shared library: build a component ONCE, reuse it on
 * every later screen instead of re-authoring the CSS. This script is the
 * low-friction lookup + record tool that makes reuse the default.
 *
 * The plan phase MUST run `list` before building components on a new screen.
 *
 * Usage:
 *   node scripts/registry.mjs list
 *   node scripts/registry.mjs add <name> --class <bemBlock> --source <scssPath> \
 *        [--desc "..."] [--variants a,b] [--html <partialPath>] [--screen <name>]
 *   node scripts/registry.mjs add-variant <name> <modifierClass>
 *   node scripts/registry.mjs use <name> --screen <name>     # record reuse
 *   node scripts/registry.mjs tokens <screen>                # record who established tokens
 *   node scripts/registry.mjs remove <name>
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(ROOT, 'shared', 'components.json');

const load = () =>
  existsSync(FILE)
    ? JSON.parse(readFileSync(FILE, 'utf8'))
    : { tokensEstablishedBy: null, components: {} };
const save = (r) => writeFileSync(FILE, JSON.stringify(r, null, 2) + '\n');

const argv = process.argv.slice(2);
const cmd = argv[0];
const opt = (name, def = null) => {
  const i = argv.indexOf(name);
  return i === -1 ? def : argv[i + 1];
};
const positional = argv.slice(1).filter((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1]?.startsWith('--') === false);

const reg = load();

function list() {
  const names = Object.keys(reg.components);
  console.log(`tokens established by: ${reg.tokensEstablishedBy ?? '(none yet — the first screen sets shared/scss/base/_tokens.scss)'}`);
  if (!names.length) {
    console.log('\nNo shared components registered yet. The first screen populates this.');
    return;
  }
  console.log(`\n${names.length} shared component(s) — REUSE these before authoring new ones:\n`);
  for (const n of names) {
    const c = reg.components[n];
    console.log(`• ${n}`);
    console.log(`    class:    .${c.class}${c.variants?.length ? '  variants: ' + c.variants.map((v) => '.' + v).join(' ') : ''}`);
    console.log(`    @use:     ${c.source.replace(/^shared\//, 'shared/').replace(/\.scss$/, '').replace('/_', '/')}`);
    console.log(`    source:   ${c.source}${c.html ? '   html: ' + c.html : ''}`);
    if (c.description) console.log(`    desc:     ${c.description}`);
    if (c.usedBy?.length) console.log(`    usedBy:   ${c.usedBy.join(', ')}`);
    console.log('');
  }
}

function requireName(n) {
  if (!n) { console.error('component name required'); process.exit(2); }
  return n;
}

switch (cmd) {
  case 'list':
    list();
    break;

  case 'add': {
    const name = requireName(argv[1]);
    const cls = opt('--class');
    const source = opt('--source');
    if (!cls || !source) { console.error('add requires --class and --source'); process.exit(2); }
    const variants = (opt('--variants') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const screen = opt('--screen');
    reg.components[name] = {
      class: cls,
      source,
      html: opt('--html') || undefined,
      description: opt('--desc') || undefined,
      variants,
      usedBy: screen ? [screen] : [],
    };
    save(reg);
    console.log(`Registered '${name}' (.${cls}) → ${source}`);
    break;
  }

  case 'add-variant': {
    const name = requireName(argv[1]);
    const modifier = argv[2];
    if (!modifier) { console.error('usage: add-variant <name> <modifierClass>'); process.exit(2); }
    const c = reg.components[name];
    if (!c) { console.error(`unknown component '${name}' — run: registry.mjs list`); process.exit(2); }
    c.variants = [...new Set([...(c.variants || []), modifier])];
    save(reg);
    console.log(`'${name}' now has variant .${modifier}`);
    break;
  }

  case 'use': {
    const name = requireName(argv[1]);
    const screen = opt('--screen');
    if (!screen) { console.error('use requires --screen'); process.exit(2); }
    const c = reg.components[name];
    if (!c) { console.error(`unknown component '${name}' — run: registry.mjs list`); process.exit(2); }
    c.usedBy = [...new Set([...(c.usedBy || []), screen])];
    save(reg);
    console.log(`Recorded reuse of '${name}' by ${screen}`);
    break;
  }

  case 'tokens': {
    const screen = requireName(argv[1]);
    reg.tokensEstablishedBy = screen;
    save(reg);
    console.log(`tokens established by '${screen}' (shared/scss/base/_tokens.scss)`);
    break;
  }

  case 'remove': {
    const name = requireName(argv[1]);
    delete reg.components[name];
    save(reg);
    console.log(`Removed '${name}'`);
    break;
  }

  default:
    console.error('Commands: list | add | add-variant | use | tokens | remove  (see file header)');
    process.exit(2);
}
