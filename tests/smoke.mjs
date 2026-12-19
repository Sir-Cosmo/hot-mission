#!/usr/bin/env node
// Plays the test build (dist/test.html, made by `node build.mjs --test`) with the bot and fails
// on any page error, or when a mode gets stuck. Also opens the game on a phone-sized screen.
//
//   npm test
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launch, prepare, advance } from './browser.mjs';
import { play, scenarios } from './scenarios.mjs';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'test.html');
let failed = false;
const report = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`);
  if (!ok) failed = true;
};

// what each mode must at least reach
const goals = {
  // the bot may press End shift and start over, so look at every step, not only the last
  'free play': (last, rec) => rec.some(r => r.results.length >= 1),
  'story mode': last => last.story && last.story.day >= 2,
  tutorial: (last, rec) => rec.some(r => r.coach && /You are ready/.test(r.coach)),
};

for (const sc of scenarios) {
  const { rec, errors } = await play(file, sc);
  const last = rec[rec.length - 1];
  const goal = Object.entries(goals).find(([k]) => sc.name.startsWith(k))[1];
  report(!errors.length, `${sc.name}: ${rec.length} steps, no page errors${errors.length ? ` (${errors[0]})` : ''}`);
  report(
    goal(last, rec),
    `${sc.name}: gets far enough (${Math.max(...rec.map(r => r.results.length))} cases closed, score ${last.score}${last.story ? `, story day ${last.story.day}` : ''})`,
  );
}

// phone: start a shift, pick a track, open the radio window
{
  const browser = await launch();
  const page = await prepare(browser, { width: 390, height: 844 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(file).href);
  await advance(page, 500);
  await page.click('#startBtn');
  await advance(page, 500);
  await page.evaluate(() => {
    window.HM.ff(60);
    window.HM.select(window.HM.S.ac[0]);
  });
  await advance(page, 500);
  await page.keyboard.press('r');
  await advance(page, 500);
  const radio = await page.evaluate(() => !document.querySelector('#rwin').hidden);
  await browser.close();
  report(!errors.length && radio, `phone: shift starts, radio window opens${errors.length ? ` (${errors[0]})` : ''}`);
}
// story: leaving mid-shift (for parliament, or closing the page) and coming back keeps the shift clock
{
  const browser = await launch();
  const page = await prepare(browser);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(pathToFileURL(file).href);
  await advance(page, 500);
  await page.click('.lvl:has(input[value=story])');
  await page.click('#startBtn');
  await advance(page, 500);
  await page.click('#stGo');
  await advance(page, 500);
  await page.evaluate(() => window.HM.ff(900));
  const left = await page.evaluate(() => window.HM.S.t);
  await page.reload();
  await advance(page, 500);
  await page.click('#startBtn');
  await advance(page, 500);
  await page.click('#stParl');
  await advance(page, 300);
  await page.click('#stBack');
  await advance(page, 300);
  await page.click('#stGo');
  await advance(page, 500);
  const back = await page.evaluate(() => window.HM.S.t);
  await browser.close();
  report(
    !errors.length && back > left - 61,
    `story: the shift clock survives a trip to parliament (left at ${Math.round(left)} s, back at ${Math.round(back)} s)${errors.length ? ` (${errors[0]})` : ''}`,
  );
}
process.exit(failed ? 1 : 0);
