#!/usr/bin/env node
// Builds the single-file game (index.html) from the sources in src/.
//
//   node build.mjs           write index.html (what GitHub Pages serves)
//   node build.mjs --check   fail if index.html is out of date with src/
//   node build.mjs --test    write dist/test.html, with test hooks (window.HM)
//
// src/index.html is the page. A line `<!-- @include path -->` is replaced by that
// file from src/, unchanged. A line `<!-- @include-test path -->` is only filled
// in for the test build and dropped from the real one. The game stays one HTML
// file, so it can still be played offline or shared as a single download.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const SRC = join(ROOT, 'src');

export function build({ test = false } = {}) {
  const page = readFileSync(join(SRC, 'index.html'), 'utf8');
  const out = [];
  for (const line of page.split('\n')) {
    const m = line.match(/^<!-- @include(-test)? (\S+) -->$/);
    if (!m) {
      out.push(line);
      continue;
    }
    if (m[1] && !test) continue;
    const body = readFileSync(join(SRC, m[2]), 'utf8');
    if (!body.endsWith('\n')) throw new Error(`${m[2]} must end with a newline`);
    out.push(body.slice(0, -1));
  }
  return out.join('\n');
}

const args = process.argv.slice(2);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (args.includes('--test')) {
    mkdirSync(join(ROOT, 'dist'), { recursive: true });
    writeFileSync(join(ROOT, 'dist', 'test.html'), build({ test: true }));
    console.log('wrote dist/test.html');
  } else if (args.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(join(ROOT, 'index.html'), 'utf8');
    } catch {}
    if (current !== build()) {
      console.error('index.html is out of date: run `npm run build` and commit the result.');
      process.exit(1);
    }
    console.log('index.html is up to date with src/');
  } else {
    writeFileSync(join(ROOT, 'index.html'), build());
    console.log('wrote index.html');
  }
}
