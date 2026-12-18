#!/usr/bin/env node
// Checks that the game script in index.html parses to the same program as at a git ref
// (default: main), ignoring layout, comments, quotes and number spelling. A pure
// formatting change passes; any change to what the code does fails.
//
//   node tests/same-ast.mjs [ref]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parse } from 'acorn';

const ref = process.argv[2] || 'main';
const script = html => html.slice(html.indexOf('<script>\n') + 9, html.lastIndexOf('</script>'));
// stray semicolons (empty statements in a list of statements) do nothing, and formatting drops them
const IGNORE = new Set(['start', 'end', 'loc', 'range', 'raw', 'sourceType']);
const canon = node =>
  JSON.stringify(node, (k, v) => {
    if (IGNORE.has(k)) return undefined;
    if (Array.isArray(v)) return v.filter(x => !(x && x.type === 'EmptyStatement'));
    return typeof v === 'bigint' ? String(v) : v;
  });
const tree = src => canon(parse(src, { ecmaVersion: 'latest', sourceType: 'script' }));

const before = tree(
  script(execFileSync('git', ['show', `${ref}:index.html`], { encoding: 'utf8', maxBuffer: 1 << 26 })),
);
const after = tree(script(readFileSync('index.html', 'utf8')));
if (before === after) {
  console.log(`same program as ${ref}`);
  process.exit(0);
}
let i = 0;
while (before[i] === after[i]) i++;
console.log(
  `DIFFERENT program from ${ref} near:\n  before …${before.slice(Math.max(0, i - 200), i + 200)}\n  after  …${after.slice(Math.max(0, i - 200), i + 200)}`,
);
process.exit(1);
