#!/usr/bin/env node
// Checks that the game in src/ still plays exactly like the game at a git ref (default: main).
//
//   node tests/compare.mjs            compare src/ with main
//   node tests/compare.mjs <ref>      compare src/ with another branch or commit
//
// Both versions run in a browser with the same seeded randomness and a fake clock, while a
// bot plays several scripted shifts (free play, brink of war, story mode, the tutorial) and
// clicks the same buttons. After every step it records the game state, the panels and the log.
// Any difference between the two recordings is printed. Use it for refactors that must not
// change the game. When a change is meant to alter the game, a difference is expected.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from '../build.mjs';
import { launch, prepare, advance } from './browser.mjs';
import { play, scenarios } from './scenarios.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ref = process.argv[2] || 'main';
const hooks = readFileSync(join(ROOT, 'src/js/dev/test-hooks.js'), 'utf8');

// put the test hooks at the end of the game's block, the same way for both versions
function withHooks(html) {
  const end = html.lastIndexOf('\n}\n</script>');
  if (end < 0) throw new Error('could not find the end of the game script');
  return html.slice(0, end + 1) + hooks + html.slice(end + 1);
}

const out = join(ROOT, 'dist', 'compare');
mkdirSync(out, { recursive: true });
const before = join(out, 'before.html'),
  after = join(out, 'after.html');
writeFileSync(
  before,
  withHooks(execFileSync('git', ['show', `${ref}:index.html`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 })),
);
writeFileSync(after, withHooks(build()));

// first the page itself: the style rules as the browser reads them, and the page after loading
async function pageLook(file) {
  const browser = await launch();
  const page = await prepare(browser);
  await page.goto(pathToFileURL(file).href);
  await advance(page, 500);
  const look = await page.evaluate(() => ({
    // quotes and spaces after commas are only spelling (custom properties keep the text as written)
    css: [...document.styleSheets]
      .filter(s => !s.href)
      .flatMap(s => [...s.cssRules].map(r => r.cssText.replace(/'/g, '"').replace(/\s*,\s*/g, ','))),
    html: document.body.innerHTML
      .replace(/<script>[\s\S]*<\/script>/, '')
      .replace(/<style>[\s\S]*?<\/style>/g, '<style>'),
  }));
  await browser.close();
  return look;
}
let failed = false;
{
  const [a, b] = [await pageLook(before), await pageLook(after)];
  const css = a.css.findIndex((r, i) => r !== b.css[i]);
  const ok = css < 0 && a.css.length === b.css.length && a.html === b.html;
  console.log(`${ok ? 'same' : 'DIFFERENT'}  page: ${a.css.length} style rules, ${a.html.length} characters of page`);
  if (!ok) {
    failed = true;
    if (css >= 0) console.log(`  first different style rule:\n   before ${a.css[css]}\n   after  ${b.css[css]}`);
    if (a.html !== b.html) console.log('  the page markup differs');
  }
}
for (const sc of scenarios.filter(s => !process.env.ONLY || s.name.includes(process.env.ONLY))) {
  const [a, b] = [await play(before, sc), await play(after, sc)];
  const slug = sc.name.replace(/\W+/g, '-');
  writeFileSync(join(out, `${slug}.before.json`), JSON.stringify(a, null, 1));
  writeFileSync(join(out, `${slug}.after.json`), JSON.stringify(b, null, 1));
  const diff = a.rec.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(b.rec[i]));
  const errs = b.errors.filter(e => !a.errors.includes(e));
  const ok = diff < 0 && a.rec.length === b.rec.length && !errs.length;
  const last = a.rec[a.rec.length - 1] || {};
  console.log(
    `${ok ? 'same' : 'DIFFERENT'}  ${sc.name}: ${a.rec.length} steps, game time ${Math.round((last.t || 0) / 60)} min, ${last.incN} incidents, score ${last.score}${a.errors.length ? `, ${a.errors.length} page error(s) in both` : ''}`,
  );
  if (!ok) {
    failed = true;
    if (diff >= 0) {
      const x = a.rec[diff],
        y = b.rec[diff] || {};
      console.log(`  first difference at step ${diff} (${x.label})`);
      for (const k of Object.keys(x))
        if (JSON.stringify(x[k]) !== JSON.stringify(y[k]))
          console.log(
            `   ${k}:\n     before ${JSON.stringify(x[k]).slice(0, 400)}\n     after  ${JSON.stringify(y[k]).slice(0, 400)}`,
          );
    }
    for (const e of errs) console.log('  new page error:', e);
  }
}
process.exit(failed ? 1 : 0);
