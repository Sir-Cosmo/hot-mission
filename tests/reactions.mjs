#!/usr/bin/env node
// Checks several open contacts at once, and the ways an opponent reacts to the player.
// Reactions are random in the game; `window.__force` (read by roll() in reactions.js) picks them here.
//
//   node build.mjs --test && node tests/reactions.mjs
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, prepare, advance } from './browser.mjs';

const file = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'test.html')).href;
const browser = await launch();
const errors = [];
let failed = false;
const report = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`);
  if (!ok) failed = true;
};

async function shift(lvl = 'war') {
  const page = await prepare(browser);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(file);
  await advance(page, 400);
  await page.click(`.lvl:has(input[value=${lvl}])`);
  await page.click('#startBtn');
  await advance(page, 300);
  // no contacts of its own: each check starts the ones it needs
  await page.evaluate('HM.S.nextInc=1e12;HM.S.trust=90');
  const E = s => page.evaluate(s);
  return { page, E };
}

// start a case, scramble, and put the pair just behind the target so the intercept does not depend on distance
async function intercept({ page, E }, kind, force) {
  await E(`HM.startIncident('${kind}');HM.S.nextInc=1e12`);
  await E('HM.ff(3)');
  await E('HM.select(HM.S.focus.ac)');
  await E('HM.openScramble()');
  await E('HM.doScramble()');
  await page.evaluate(o => (window.__force = o), force);
  for (let i = 0; i < 200 && !(await E('HM.S.focus.f&&HM.S.focus.f.state!=="launch"')); i++) await E('HM.ff(2)');
  await E(`(()=>{const f=HM.S.focus.f,a=HM.S.focus.ac,r=a.hdg*Math.PI/180;f.state="dash";
    f.x=a.x-3*Math.sin(r);f.y=a.y-3*Math.cos(r);f.alt=a.alt;f.hdg=a.hdg;f.gs=a.gs+200})()`);
  for (let i = 0; i < 150 && !(await E('HM.S.focus.icpt||HM.S.focus.done')); i++) await E('HM.ff(2)');
  return E('!!HM.S.focus.icpt');
}

// several contacts: tabs, focus follows the selected track, a pair can be pulled off another case
{
  const s = await shift();
  const { page, E } = s;
  await E("HM.startIncident('hijackHostile')");
  await E('HM.ff(5)');
  await E("HM.startIncident('enemyRecon')");
  await E('HM.ff(5)');
  report((await E('HM.openIncs().length')) === 2, 'two contacts open at once');
  report(
    await E('HM.openIncs().every(I=>HM.hotTrack(I.ac)===["7500","7600","7700"].includes(I.ac.sqk))'),
    'a new case stays green unless it squawks an emergency code',
  );
  await E('HM.select(HM.openIncs()[1].ac)');
  await advance(page, 400);
  report((await E('HM.S.focus.kind')) === 'enemyRecon', 'selecting a track switches the case panel');
  report(await E('HM.hotTrack(HM.S.focus.ac)'), '… and turns red once opened');
  await E('HM.select(HM.openIncs()[0].ac)');
  await advance(page, 400);
  report((await E("document.querySelectorAll('.ctab').length")) === 2, 'a tab for each contact you have looked at');
  await E('HM.openScramble()');
  await E('HM.doScramble()');
  await E('HM.ff(200)');
  await E('HM.select(HM.openIncs()[1].ac)');
  report(await E('HM.pairOptions(HM.S.focus).some(o=>o.pull)'), 'a pair busy on one case is offered for the other');
  await page.close();
}

{
  const s = await shift();
  report(await intercept(s, 'hijackHostile', { react: 'dive' }), 'hijacker: intercepted');
  await s.E('HM.ff(20)');
  report(await s.E('HM.S.focus.react==="dive"&&!!HM.S.focus.ac.fast'), 'hijacker dives and speeds up');
  await s.page.close();
}

{
  const s = await shift();
  await intercept(s, 'hijackHostile', { react: 'switch', feint: true });
  await s.E('HM.ff(20)');
  report(await s.E('HM.S.focus.react==="switch"&&!!HM.S.focus.switched'), 'hijacker switches target');
  await s.E('HM.signals()');
  await s.E('HM.ff(16)');
  report(await s.E('!!HM.S.focus.feint'), 'hijacker pretends to follow the signals');
  await s.E('HM.ff(100)');
  report(await s.E('!!HM.S.focus.feintDone'), '… then breaks away');
  await s.page.close();
}

{
  const s = await shift('tense');
  await intercept(s, 'hijackNeg', { demand: true, hostage: true });
  await s.E('HM.ff(16)');
  report((await s.E('HM.S.focus.demand')) === 'open', 'hijackers demand the fighters move away');
  await s.E("HM.demand('back')");
  await s.E('HM.ff(10)');
  report(await s.E('!!HM.S.focus.f.far'), 'fighters fall back on request');
  await s.E("HM.demand('close')");
  await s.E('HM.ff(30)');
  report(await s.E('!!HM.S.focus.hostage'), 'closing in again can cost a hostage');
  await s.page.close();
}

{
  const s = await shift();
  await intercept(s, 'enemyStrike', { strikeSwitch: false, miss: true });
  await s.E("HM.fire('f')");
  await s.E("HM.fire('f')");
  await s.E('HM.ff(6)');
  report(await s.E('HM.S.focus.misses===1&&!HM.S.focus.done'), 'a missile can miss, the case goes on');
  await s.page.evaluate(() => (window.__force = { miss: false }));
  await s.E("HM.fire('f')");
  await s.E("HM.fire('f')");
  await s.E('HM.ff(6)');
  report(await s.E('HM.S.results.some(r=>r.code==="shot")'), '… and a second shot can hit');
  await s.page.close();
}

// each pair carries only its real missiles: out of them, it goes home and is rearmed before its next alert
{
  const s = await shift();
  await intercept(s, 'enemyStrike', { strikeSwitch: false, miss: true });
  const f = 'HM.S.focus.f';
  report(await s.E(`HM.armsLeft(${f}.pair)===8`), 'an F/A-18 pair takes off with eight missiles');
  await s.E("HM.fire('f')");
  await s.E("HM.fire('f')");
  await s.E('HM.ff(6)');
  report(await s.E(`HM.armsLeft(${f}.pair)===7&&HM.S.focus.misses===1`), 'a shot uses one of them');
  // skip ahead to the last missile
  await s.E(`${f}.pair.arms.forEach(w=>(w.n=0));${f}.pair.arms[1].n=1`);
  await s.E("HM.fire('f')");
  await s.E("HM.fire('f')");
  await s.E('HM.ff(6)');
  const pair = await s.E('HM.PAIRS.findIndex(p=>p===HM.S.fighters[0].pair)');
  const P = `HM.PAIRS[${pair}]`;
  report(
    await s.E(`HM.armsLeft(${P})===0&&HM.S.focus.misses===2&&!HM.S.focus.done`),
    'the last missile misses too, the case goes on',
  );
  report(
    await s.E(`!HM.S.focus.f&&HM.S.focus.pulled&&HM.S.fighters.some(x=>x.pair===${P}&&x.state==='rtb')`),
    '… the pair calls Winchester and returns to base',
  );
  report(
    await s.E(`!HM.pairOptions(HM.S.focus).some(o=>o.kind==='air'&&o.pair===${P})`),
    '… and cannot be re-tasked without missiles',
  );
  for (let i = 0; i < 200 && (await s.E(`${P}.state!=='turn'`)); i++) await s.E('HM.ff(5)');
  report(
    await s.E(`${P}.state==='turn'&&${P}.rearm&&${P}.readyAt-HM.S.t>200`),
    'after landing it is refuelled and rearmed, which takes longer',
  );
  for (let i = 0; i < 100 && (await s.E(`${P}.state!=='ready'`)); i++) await s.E('HM.ff(10)');
  report(await s.E(`${P}.state==='ready'&&HM.armsLeft(${P})===8`), '… and is back on alert fully armed');
  await s.page.close();
}

{
  const s = await shift();
  await intercept(s, 'enemyRecon', { hide: true });
  await s.E('HM.ff(12)');
  report(await s.E('!!HM.S.focus.hide'), 'a drone runs to hide over a town');
  await s.page.close();
}

await browser.close();
report(!errors.length, `no page errors${errors.length ? ` (${errors[0]})` : ''}`);
process.exit(failed ? 1 : 0);
