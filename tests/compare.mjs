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

// a small seeded random generator for the bot (the page gets its own, see browser.mjs)
const prng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// what the bot looks at after each step; positions are rounded so the record stays readable
const SNAPSHOT = `(()=>{const S=HM.S,r=v=>Math.round(v*100)/100,I=S.inc;
  const txt=s=>{const e=document.querySelector(s);return e?e.textContent.replace(/\\s+/g,' ').trim():null};
  const rh=window.__rh;window.__rh={};window.__dbg=!!window.__dbgOn;return {rh,rc:window.__rc,t:r(S.t),score:S.score,trust:r(S.trust),incN:S.incN,run:S.run,modal:!!S.modal,
    inc:I?{kind:I.kind,done:!!I.done,engaged:!!I.engaged,ac:I.ac&&I.ac.cs,acts:I.acts.length}:null,
    ac:S.ac.map(a=>[a.cs,r(a.x),r(a.y),Math.round(a.alt),a.sqk]),
    fighters:S.fighters.map(f=>[f.pair&&f.pair.cs,f.state,r(f.x),r(f.y)]),
    results:(S.results||[]).map(x=>[x.code,x.pts]),
    panel:txt('#incBody'),track:txt('#selBody'),card:txt('#opsCard'),call:txt('#call'),
    deb:document.querySelector('#deb').hidden?null:txt('#debBox'),
    coach:document.querySelector('#coach').hidden?null:txt('#coach'),
    log:[...document.querySelectorAll('#comms p')].slice(-6).map(p=>p.textContent),
    story:HM.ST?{day:HM.ST.day,trust:HM.ST.trust,fleet:HM.ST.fleet.map(p=>p.type)}:null,
    save:Object.keys(localStorage).sort().map(k=>k+'='+localStorage.getItem(k).length)}})()`;

// every clickable thing the bot may press, in document order
const BUTTONS = `[...document.querySelectorAll('#incBody button,#opsCard button,#callBtns button,#scr button,#ho button,#deb button,#rwin button,#coachBtns button,#rbar button')]
  .filter(b=>!b.disabled&&b.offsetParent!==null&&b.id!=='holdBtn'&&b.id!=='coachSkip'&&!/^Menu$/.test(b.textContent.trim()))`;

async function play(file, scenario) {
  const browser = await launch();
  const page = await prepare(browser, { width: 1440, height: 900 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(file).href);
  await page.evaluate('window.__dbgOn=window.__dbg=' + !!process.env.DBG);
  await advance(page, 500);
  const rand = prng(scenario.seed);
  const rec = [];
  const step = async label => {
    rec.push({ label, ...(await page.evaluate(SNAPSHOT)) });
  };
  const clickSome = async () => {
    const n = await page.evaluate(`${BUTTONS}.length`);
    if (!n) return null;
    const i = Math.floor(rand() * n);
    return page.evaluate(
      `(()=>{const b=${BUTTONS}[${i}];const t=b.textContent.trim().slice(0,40);b.click();return t})()`,
    );
  };
  await scenario.run({ page, rand, step, clickSome });
  await browser.close();
  return { rec, errors };
}

const freePlay = (lvl, seed) => ({
  name: `free play, ${lvl}`,
  seed,
  async run({ page, rand, step, clickSome }) {
    await page.click(`.lvl:has(input[value=${lvl}])`);
    await page.click('#startBtn');
    await advance(page, 300);
    for (let i = 0; i < 140; i++) {
      // the bot presses buttons at random and would soon be relieved of duty: keep Bern patient so the shift goes on
      await page.evaluate('HM.S.trust=Math.max(HM.S.trust,40)');
      await page.evaluate('HM.ff(12)');
      await page.evaluate('(()=>{const I=HM.S.inc;if(I&&!I.done&&HM.S.sel!==I.ac&&!I.ac.gone)HM.select(I.ac)})()');
      if (rand() < 0.08) await page.evaluate('HM.S.inc&&!HM.S.inc.done&&HM.doScramble()');
      const clicked = await clickSome();
      await advance(page, 400);
      await step(`${i}: ${clicked}`);
      if (await page.evaluate('!!HM.S.relieved')) break;
    }
  },
});

const scenarios = [
  freePlay('real', 11),
  freePlay('tense', 22),
  freePlay('war', 33),
  {
    name: 'story mode',
    seed: 44,
    async run({ page, rand, step, clickSome }) {
      await page.click('.lvl:has(input[value=story])');
      await page.click('#startBtn');
      await advance(page, 500);
      const visited = new Set();
      const has = id =>
        page.evaluate(`(()=>{const b=document.querySelector('#deb:not([hidden]) #${id}');return !!b&&!b.disabled})()`);
      const press = async id => {
        await page.evaluate(`document.querySelector('#${id}').click()`);
        return id;
      };
      for (let i = 0; i < 320; i++) {
        let did = null;
        const day = await page.evaluate('HM.ST&&HM.ST.day');
        if (await page.evaluate('HM.S.run&&!HM.S.modal')) {
          await page.evaluate('HM.ff(20)');
          await page.evaluate('(()=>{const I=HM.S.inc;if(I&&!I.done&&HM.S.sel!==I.ac&&!I.ac.gone)HM.select(I.ac)})()');
          did = await clickSome();
        } else if (await has('billVote')) did = await press(rand() < 0.75 ? 'billVote' : 'billWd');
        else if (
          (await page.evaluate('!!document.querySelector("#deb:not([hidden]) .args input")')) &&
          !(await has('billPresent'))
        ) {
          const n = await page.evaluate('document.querySelectorAll(".args input").length');
          did = await page.evaluate(
            `(()=>{const x=document.querySelectorAll('.args input')[${Math.floor(rand() * n)}];x.click();return 'arg '+x.value})()`,
          );
        } else if (await has('billPresent')) did = await press('billPresent');
        else if (!visited.has(day) && (await has('stParl'))) {
          visited.add(day);
          did = await press('stParl');
        } else if (
          (await page.evaluate('!!document.querySelector("#deb:not([hidden]) [data-bill]")')) &&
          !(await page.evaluate('!!(HM.ST.debate&&HM.ST.debate.day===HM.ST.day)'))
        ) {
          const n = await page.evaluate('[...document.querySelectorAll("[data-bill]")].filter(b=>!b.disabled).length');
          if (n)
            did = await page.evaluate(
              `(()=>{const b=[...document.querySelectorAll('[data-bill]')].filter(b=>!b.disabled)[${Math.floor(rand() * n)}];b.click();return 'bill '+b.dataset.bill})()`,
            );
          else did = await press('billBack');
        } else {
          // anything else: move the story on (brief, debrief, end of day, ending)
          for (const id of ['billParl', 'billBack', 'stBack', 'stGo', 'debGo', 'stNext', 'stMore', 'stRetry', 'keep'])
            if (await has(id)) {
              did = await press(id);
              break;
            }
        }
        await advance(page, 500);
        await step(`${i} day ${day}: ${did}`);
      }
    },
  },
  {
    name: 'tutorial',
    seed: 55,
    async run({ page, step }) {
      await page.click('#tutBtn');
      await advance(page, 500);
      for (let i = 0; i < 160; i++) {
        // do what the coach asks: press the highlighted button, or the coach's own button
        const did =
          await page.evaluate(`(()=>{const hi=document.querySelector('.tutHi');if(hi&&hi.tagName==='BUTTON'&&!hi.disabled){hi.click();return 'hi:'+hi.textContent.trim().slice(0,30)}
          const cb=document.querySelector('#coachBtns button');if(cb){cb.click();return 'coach:'+cb.textContent.trim().slice(0,30)}
          const t=HM.S.tut&&HM.S.tut.I;if(t&&!t.done&&HM.S.sel!==t.ac)HM.select(t.ac);return null})()`);
        if (await page.evaluate('!!document.querySelector("#hoGo")&&!document.querySelector("#ho").hidden'))
          await page.click('#hoGo');
        if (await page.evaluate('!document.querySelector("#scr").hidden')) await page.evaluate('HM.doScramble()');
        await page.evaluate('HM.S.run&&!HM.S.modal&&HM.ff(6)');
        await advance(page, 800);
        await step(`${i}: ${did}`);
      }
    },
  },
];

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
