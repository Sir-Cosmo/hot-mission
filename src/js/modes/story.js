/* ---------- story mode: fifteen days, one Mirage pair to start, parliament pays for the rest ---------- */
const STK = SAVE + 'story';
let ST = null;
const STORY_KINDS = [
  'wrongfreq',
  'radiofail',
  'ga',
  'state',
  'hypoxia',
  'hijackNeg',
  'hijackHostile',
  'fa',
  'enemyProbe',
  'enemyRecon',
  'enemyStrike',
  'live',
  'req',
];
const GBS = {
  stinger: { name: 'Stinger team', r: 3.5, max: 11000, pow: 0.4 },
  iris: { name: 'IRIS-T SLM', r: 13, max: 60000, pow: 1.5 },
  patriot: { name: 'Patriot', r: 30, max: 80000, pow: 2.5 },
};
const SITES = [
  { id: 'bern', name: 'Bern', lat: 46.95, lon: 7.45 },
  { id: 'zrh', name: 'Zurich', lat: 47.4, lon: 8.52 },
  { id: 'gva', name: 'Geneva', lat: 46.24, lon: 6.15 },
  { id: 'bsl', name: 'Basel', lat: 47.55, lon: 7.6 },
  { id: 'aar', name: 'the Aargau nuclear plants', short: 'Aargau', lat: 47.46, lon: 8.1 },
  { id: 'pay', name: 'Payerne air base', short: 'Payerne', lat: 46.82, lon: 6.94 },
  { id: 'emm', name: 'Emmen air base', short: 'Emmen', lat: 47.08, lon: 8.29 },
  { id: 'lug', name: 'Lugano', lat: 46.02, lon: 8.95 },
];
const PAIR_CS = ['VIPER 21', 'VIPER 23', 'COBRA 31', 'COBRA 33', 'HAWK 41', 'HAWK 43', 'EAGLE 51', 'EAGLE 53'];
const ALERT_SPEED = [150, 100, 60],
  ALERT_NAME = ['15-minute alert', '10-minute alert', '5-minute cockpit readiness'];
const HOURS = [
    [8, 18],
    [6, 22],
    [0, 24],
  ],
  HOURS_NAME = ['office hours only (08:00–18:00)', '06:00–22:00', 'around the clock'];
const STH = [10, 14, 9, 15, 20, 13, 7, 22, 16, 2, 11, 19, 14, 23, 13];
const CAT = [
  {
    id: 'mirage',
    sec: 'Fighters',
    kind: 'jet',
    name: 'Pair of Mirage IIIS',
    desc: 'Old but cheap. Slower and thirstier than modern jets.',
    cost: 150,
    trust: 55,
    day: 1,
    days: 2,
  },
  {
    id: 'f18',
    sec: 'Fighters',
    kind: 'jet',
    name: 'Pair of F/A-18C Hornets',
    desc: 'Fast all-weather fighters with long legs — the backbone of a modern air force.',
    cost: 450,
    trust: 60,
    day: 4,
    days: 3,
  },
  {
    id: 'f35',
    sec: 'Fighters',
    kind: 'jet',
    name: 'Pair of F-35A Lightning II',
    desc: 'The newest jets: the fastest intercepts, the longest patrols, the best sensors. Expensive.',
    cost: 900,
    trust: 68,
    day: 8,
    days: 4,
  },
  {
    id: 'hours1',
    sec: 'Readiness',
    kind: 'hours',
    v: 1,
    name: 'Alert from 06:00 to 22:00',
    desc: 'Crews on alert from early morning to late evening, not just office hours.',
    cost: 60,
    trust: 52,
    day: 1,
    days: 1,
  },
  {
    id: 'hours2',
    sec: 'Readiness',
    kind: 'hours',
    v: 2,
    name: 'Alert around the clock',
    desc: 'A pair ready day and night, every day of the year.',
    cost: 140,
    trust: 58,
    day: 3,
    days: 2,
  },
  {
    id: 'speed1',
    sec: 'Readiness',
    kind: 'speed',
    v: 1,
    name: '10-minute alert',
    desc: 'The alert pair is airborne in 10 minutes instead of 15.',
    cost: 90,
    trust: 55,
    day: 2,
    days: 1,
  },
  {
    id: 'speed2',
    sec: 'Readiness',
    kind: 'speed',
    v: 2,
    name: '5-minute cockpit readiness',
    desc: 'Pilots wait in the cockpit: airborne in 5 minutes.',
    cost: 220,
    trust: 65,
    day: 7,
    days: 2,
  },
  {
    id: 'stinger',
    sec: 'Air defence',
    kind: 'gbad',
    name: 'Stinger team',
    desc: 'Shoulder-launched missiles. Short range (3 nm), low-flying targets only.',
    cost: 40,
    trust: 50,
    day: 1,
    days: 1,
  },
  {
    id: 'iris',
    sec: 'Air defence',
    kind: 'gbad',
    name: 'IRIS-T SLM battery',
    desc: 'Medium range (13 nm), up to 60,000 ft.',
    cost: 380,
    trust: 60,
    day: 5,
    days: 3,
  },
  {
    id: 'patriot',
    sec: 'Air defence',
    kind: 'gbad',
    name: 'Patriot battery',
    desc: 'Long range (30 nm), every altitude.',
    cost: 850,
    trust: 70,
    day: 9,
    days: 4,
  },
];
const STORY_BEATS = {
  1: {
    news: 'Your first day as duty officer. Switzerland is at peace, and the Air Force is small: one pair of ageing Mirage IIIS at Payerne, on alert during office hours only, and no ground air defence at all. Parliament has cut the budget for years.',
    force: { 0: 'wrongfreq' },
  },
  2: {
    news: 'Parliament debates the air force budget again. “Who would attack Switzerland?” asks one member. Win their trust, and they will pay for more.',
  },
  3: {
    news: 'The World Economic Forum opens in Davos. Heads of state fly in; restricted airspace is in force around Davos, and private pilots keep straying into it.',
    force: { 1: 'ga' },
    w: { ga: 2.5 },
  },
  4: {
    news: 'Last week a Swiss airliner lost its radios over France at night — French jets escorted it, because the Swiss pair was off duty. Questions in parliament. The F/A-18 programme is now on the table.',
  },
  5: {
    news: 'Troops are massing at a border in eastern Europe. Airlines reroute, and more traffic than ever crosses Switzerland. Parliament will now consider the IRIS-T SLM air defence system.',
  },
  6: {
    news: 'NATO reports unidentified military aircraft probing airspace all over Europe, transponders off.',
    force: { 2: 'enemyProbe' },
  },
  7: {
    news: 'A drone was seen near a Swiss nuclear plant last night. The police could not identify it.',
    force: { 1: 'enemyRecon' },
  },
  8: {
    news: 'A cyber attack has disrupted an air traffic control centre next door. Crews report radio trouble all day. Parliament opens the debate on the F-35.',
    w: { radiofail: 3, wrongfreq: 2 },
  },
  9: {
    news: 'Diplomatic talks have collapsed. The Federal Council raises the alert level; the Patriot system is now up for a vote.',
    force: { 3: 'hijackNeg' },
  },
  10: {
    news: "Foreign fighters crossed into Austrian airspace yesterday. Switzerland's neighbours scramble every day.",
  },
  11: {
    news: 'Spy drones over Swiss army bases. The army asks you to watch the low-level picture.',
    w: { enemyRecon: 3 },
  },
  12: {
    news: 'Intelligence services warn that a group is planning to seize an airliner somewhere in Europe.',
    force: { 2: 'hijackHostile' },
  },
  13: {
    news: 'Many airlines have suspended flights over the region. The sky over Switzerland is quieter — and the military traffic around it is heavier.',
  },
  14: {
    news: 'An international peace conference opens in Geneva tomorrow. Security services fear an attack from the air.',
  },
  15: {
    news: 'The peace conference opens in Geneva today. Every eye is on the sky. This is the day you prepared for.',
    force: { 0: 'enemyProbe', 1: 'enemyRecon', 2: 'enemyStrike', 3: 'hijackHostile' },
  },
};
const MOOD_NEWS = [
  [
    'Record summer for Swiss tourism; airlines add flights to Zurich and Geneva.',
    'A quiet year in European skies, says Eurocontrol.',
    'The army sells off old equipment. “Peace dividend”, says the finance minister.',
  ],
  [
    'Neighbouring air forces report more unidentified aircraft near their borders.',
    'Airlines reroute around a conflict zone; more traffic crosses Switzerland.',
    'Parliament asks how ready the air force really is.',
  ],
  [
    "Military exercises along Europe's borders. NATO raises readiness.",
    'Federal Council: “Switzerland must be able to protect its own airspace.”',
    'Fighters are scrambled almost every day in Austria and Germany.',
  ],
  [
    'Foreign fighters violated Austrian airspace overnight.',
    'Army reservists called up to guard key sites.',
    'Airlines suspend flights over central Europe.',
  ],
];

const stSnap = () => {
  const c = JSON.parse(JSON.stringify(ST));
  delete c.dayStart;
  return c;
};
function stLoad() {
  try {
    const o = JSON.parse(localStorage.getItem(STK));
    if (!(o && o.v === 1 && o.fleet)) return null;
    o.rec = o.rec || { noise: 0, fals: 0, saved: 0, failed: 0 };
    o.spent = o.spent || [];
    return o;
  } catch {
    return null;
  }
}
function stSave() {
  if (!ST) return;
  try {
    localStorage.setItem(STK, JSON.stringify(ST));
  } catch {}
}
function stNew() {
  ST = {
    v: 1,
    day: 1,
    trust: 50,
    total: 0,
    shock: 0,
    fleet: [{ cs: 'VIPER 21', type: 'mirage', base: 'LSMP', tails: 'J-2311 / J-2327', since: 1 }],
    csN: 1,
    hours: 0,
    speed: 0,
    gbad: [],
    orders: [],
    asked: 0,
    votes: [],
    hist: [],
    got: [],
    ended: false,
    ending: null,
    rec: { noise: 0, fals: 0, saved: 0, failed: 0 },
    spent: [],
  };
  stPlanDay();
  ST.dayStart = stSnap();
  stSave();
}
// how tense the world is: the story's own pace, plus how weak (or strong) your air force looks, plus what happened lately
function stBase(d) {
  return d <= 4
    ? 8 + d * 4
    : d <= 9
      ? 26 + (d - 4) * 6
      : d <= 14
        ? 60 + (d - 9) * 5
        : d === 15
          ? 92
          : 58 + ((d * 37) % 25);
}
function stStrength() {
  return (
    ST.fleet.reduce((s, p) => s + FT[p.type].pow, 0) +
    ST.hours * 0.8 +
    ST.speed * 0.6 +
    ST.gbad.reduce((s, g) => s + GBS[g.sys].pow, 0)
  );
}
const stExpected = d => 1 + 0.55 * (Math.min(d, 15) - 1);
const stDeter = () => clamp((stExpected(ST.day) - stStrength()) * 2.5, -12, 15);
function stTension() {
  return Math.round(clamp(stBase(ST.day) + stDeter() + ST.shock, 0, 100));
}
const stLevel = t => (t < 33 ? 'real' : t < 60 ? 'tense' : 'war');
const MOOD = t =>
  t < 20 ? 'Peaceful' : t < 33 ? 'Calm' : t < 47 ? 'Uneasy' : t < 60 ? 'Tense' : t < 75 ? 'Critical' : 'Brink of war';
const stChapter = d =>
  d <= 4
    ? ['I', 'Quiet skies']
    : d <= 9
      ? ['II', 'Storm clouds']
      : d <= 14
        ? ['III', 'On the brink']
        : d === 15
          ? ['IV', 'The day']
          : ['V', 'After the storm'];
function stPlanDay() {
  const d = ST.day,
    t = stTension(),
    beat = STORY_BEATS[d] || {};
  ST.plan = {
    quota: d === 15 ? 4 : d <= 2 ? 3 : d <= 6 ? 4 : 5,
    start: d <= 15 ? STH[d - 1] : ri(0, 23),
    wx: d === 15 ? 'clear' : pick(['clear', 'clear', 'showers', 'showers', 'storms']),
    forced: { ...(beat.force || {}) },
    tension: t,
    lvl: d === 15 ? 'war' : stLevel(t),
  };
  ST.inDay = false;
  ST.dayDone = 0;
  ST.dayResults = [];
  ST.dayScore = 0;
  ST.dayTrust0 = ST.trust;
  ST.clock = null;
}
const onDuty = h => {
  const [a, b] = HOURS[ST.hours];
  return h >= a && h < b;
};
function stPairs() {
  ST.fleet.forEach((p, i) =>
    PAIRS.push({
      cs: p.cs,
      base: BASES.find(b => b.id === p.base) || BASES[0],
      tails: p.tails,
      type: p.type,
      qra: i === 0,
      delay: 150,
      state: 'ready',
      readyAt: 0,
      role: '',
    }),
  );
  for (const g of ST.gbad) {
    const s = SITES.find(x => x.id === g.site) || SITES[0],
      y = GBS[g.sys];
    GBAD.push(mk({ name: `${y.name} ${s.short || s.name}`, lat: s.lat, lon: s.lon, r: y.r, maxAlt: y.max }));
  }
  stReadiness();
}
// alert hours and alert speed decide how fast each pair gets airborne right now
function stReadiness() {
  if (!G.story) return;
  const on = onDuty(hourNow()),
    sp = ALERT_SPEED[ST.speed];
  for (const p of PAIRS) {
    if (p.state !== 'ready' && p.state !== 'turn') continue;
    p.delay = !on ? 540 : p.qra ? sp : Math.round(sp * 2.2);
    p.role = !on
      ? 'Off duty — crews called in from home, about 45 minutes'
      : p.qra
        ? `On alert · ${ALERT_NAME[ST.speed]}`
        : 'Standby — slower start';
  }
}
// save the shift clock every game minute, so leaving mid-shift (for parliament, or closing the page) resumes
// at the time you left, not at the end of the last case
function stKeepClock() {
  if (!ST || G.story !== ST || !ST.inDay || S.t - (ST.clock || 0) < 60) return;
  ST.clock = S.t;
  stSave();
}
// the last day cannot be ended before its cases are done: ending it at once would win the best ending
const stMustStay = () => !!G.story && !!ST && ST.day === 15 && !ST.ended && ST.inDay && ST.dayDone < ST.plan.quota;
function stHud() {
  if (!G.story) return;
  const t = ST.plan.tension;
  $('#lvlTag').textContent =
    `DAY ${ST.day} · ${MOOD(t).toUpperCase()} · CASE ${Math.min(ST.dayDone + openIncs().length, ST.plan.quota)}/${ST.plan.quota}`;
  $('#lvlTag').className = t >= 60 ? 'war' : '';
}
function stAfterCase(I, code, pts, title) {
  const k = I.kind,
    en = isEnemy(k);
  let sh = 0;
  if (code === 'reached') sh = en ? 10 : 6;
  else if (code === 'shotAfter') sh = 7;
  else if (en && code === 'left') sh = 5;
  else if (en && code === 'escortedOut') sh = -2;
  else if (en && code === 'shot') sh = 2;
  else if (code === 'shotInnocent') sh = 4;
  ST.shock = clamp(ST.shock + sh, -10, 30);
  {
    const R = stRec(),
      bad = code === 'reached' || code === 'shotAfter' || code === 'shotInnocent' || (en && code === 'left');
    if (bad) R.failed++;
    else if (!benignTruth(k) && !isFA(k) && pts >= 60) R.saved++;
  }
  ST.dayDone++;
  ST.dayResults.push({ cs: I.ac.cs, kind: k, code, pts, title });
  ST.dayScore = S.score;
  ST.trust = Math.round(S.trust);
  ST.clock = S.t;
  ST.inDay = true;
  stSave();
  stHud();
}
function stForces() {
  const pairs = ST.fleet
    .map(
      (p, i) =>
        `${p.cs} (${FT[p.type].short}, ${(BASES.find(b => b.id === p.base) || BASES[0]).name}${i === 0 ? ', alert pair' : ''})`,
    )
    .join(', ');
  return `${pairs}. Alert ${HOURS_NAME[ST.hours]}, ${ALERT_NAME[ST.speed]}. ${ST.gbad.length ? 'Ground air defence: ' + ST.gbad.map(g => `${GBS[g.sys].name} at ${(SITES.find(s => s.id === g.site) || {}).name}`).join(', ') + '.' : 'No ground air defence.'}`;
}
function stTails(type) {
  const pre = { mirage: 'J-23', f18: 'J-50', f35: 'J-60' }[type],
    n = () => String(ri(1, 36)).padStart(2, '0');
  let a = n(),
    b = n();
  while (b === a) b = n();
  return `${pre}${a} / ${pre}${b}`;
}
function stTargets(it) {
  if (it.kind === 'jet') {
    const n = ST.fleet.length + ST.orders.filter(o => o.kind === 'jet' && o.target.startsWith('new:')).length,
      out = [];
    if (n < 4) for (const b of BASES) out.push([`new:${b.id}`, `New pair at ${b.name}`]);
    for (const p of ST.fleet)
      if (FT[p.type].pow < FT[it.id].pow && !ST.orders.some(o => o.target === p.cs))
        out.push([p.cs, `Replace ${p.cs} (${FT[p.type].short})`]);
    return out;
  }
  if (it.kind === 'gbad') return SITES.map(s => [s.id, `At ${s.name}`]);
  return null;
}
function stApply(o) {
  if (o.kind === 'jet') {
    if (o.target.startsWith('new:')) {
      const cs = PAIR_CS[ST.csN++] || `EAGLE ${50 + ST.csN}`;
      ST.fleet.push({ cs, type: o.id, base: o.target.slice(4), tails: stTails(o.id), since: ST.day });
      return `${cs}: 2 × ${FT[o.id].name} at ${BASES.find(b => b.id === o.target.slice(4)).name}`;
    }
    const p = ST.fleet.find(x => x.cs === o.target);
    if (p) {
      p.type = o.id;
      p.tails = stTails(o.id);
      p.since = ST.day;
    }
    return `${o.target} now flies the ${FT[o.id].name}`;
  }
  if (o.kind === 'hours') {
    ST.hours = Math.max(ST.hours, CAT.find(x => x.id === o.id).v);
    return `Alert hours: ${HOURS_NAME[ST.hours]}`;
  }
  if (o.kind === 'speed') {
    ST.speed = Math.max(ST.speed, CAT.find(x => x.id === o.id).v);
    return `Alert speed: ${ALERT_NAME[ST.speed]}`;
  }
  if (o.kind === 'gbad') {
    ST.gbad.push({ sys: o.id, site: o.target });
    return `${GBS[o.id].name} at ${SITES.find(s => s.id === o.target).name}`;
  }
}
function stDeliver() {
  const got = [];
  ST.orders = ST.orders.filter(o => {
    if (o.due > ST.day) return true;
    got.push(stApply(o));
    return false;
  });
  return got;
}

/* screens */
function stShow(html, wide) {
  S.modal = true;
  S.run = false;
  try {
    speechSynthesis.cancel();
  } catch {}
  endCall('silent');
  $('#intro').hidden = true;
  $('#scr').hidden = true;
  $('#ho').hidden = true;
  const b = $('#debBox');
  b.classList.toggle('wide', !!wide);
  b.innerHTML = html;
  $('#deb').hidden = false;
  b.scrollTop = 0;
}
const gauge = t =>
  `<div class="gauge" role="img" aria-label="World mood ${t} of 100"><i style="left:calc(${t}% - 2px)"></i></div>`;
function storyBrief() {
  const d = ST.day,
    [cn, ct] = stChapter(d),
    t = stTension(),
    beat = STORY_BEATS[d],
    P = ST.plan,
    band = t < 33 ? 0 : t < 47 ? 1 : t < 65 ? 2 : 3;
  P.tension = t;
  P.lvl = d === 15 ? 'war' : stLevel(t);
  stSave();
  const det = stDeter(),
    news = [beat ? beat.news : null, pick(MOOD_NEWS[band])].filter(Boolean);
  const pairs = ST.fleet
    .map(
      (p, i) =>
        `<li><span><b>${esc(p.cs)}</b> · 2 × ${esc(FT[p.type].name)} · ${esc((BASES.find(b => b.id === p.base) || BASES[0]).name)}</span><span>${i === 0 ? 'alert pair' : 'standby'}</span></li>`,
    )
    .join('');
  const gb = ST.gbad.length
    ? ST.gbad
        .map(
          g =>
            `<li><span><b>${esc(GBS[g.sys].name)}</b> · ${esc(SITES.find(s => s.id === g.site).name)}</span><span>${GBS[g.sys].r} nm</span></li>`,
        )
        .join('')
    : '<li><span>None</span><span></span></li>';
  const on = h => h >= HOURS[ST.hours][0] && h < HOURS[ST.hours][1];
  stShow(`<p class="note">Story · Chapter ${cn}: ${esc(ct)}</p><h2>Day ${d}${ST.inDay ? ' — continued' : ''}</h2>
  <p>${ST.inDay ? `You are back at your desk: ${ST.dayDone} of ${P.quota} cases done today.` : `Shift starts at ${String(P.start).padStart(2, '0')}:00 · ${P.wx === 'clear' ? 'clear skies' : P.wx === 'showers' ? 'showers' : 'storm cells'} · about ${P.quota} cases expected.`}${on(P.start) ? '' : ' <b style="color:var(--hot)">Your alert pair is off duty at this hour</b> — scrambles take about 45 minutes.'}</p>
  <h3>World mood: ${esc(MOOD(t))}</h3>${gauge(t)}
  <p class="note">${det > 3 ? "Abroad, Switzerland's thin air force is noticed — weakness invites trouble." : det < -3 ? 'Your air force is taken seriously abroad; that keeps some trouble away.' : 'Your air force is about as strong as the situation needs.'}</p>
  <h3>News</h3><ul class="news">${news.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
  ${ST.got && ST.got.length ? `<h3>Delivered today</h3><ul class="news">${ST.got.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}
  <h3>Your air force</h3><ul class="flt">${pairs}<li><span>Alert hours</span><span>${esc(HOURS_NAME[ST.hours])}</span></li><li><span>Alert speed</span><span>${esc(ALERT_NAME[ST.speed])}</span></li></ul>
  <h3>Ground air defence</h3><ul class="flt">${gb}</ul>
  ${ST.orders.length ? `<h3>On order</h3><ul class="flt">${ST.orders.map(o => `<li><span>${esc(o.name)}</span><span>arrives day ${o.due}</span></li>`).join('')}</ul>` : ''}
  <p class="note">Trust from Bern: <b>${ST.trust}</b> / 100 · Story score: <b>${ST.total + (ST.inDay ? ST.dayScore : 0)}</b></p>
  <div class="btnrow"><button class="big" id="stGo">${ST.inDay ? 'Back to the scope' : 'Start the shift'}</button><button class="big sec" id="stParl">Parliament${stDebate() && !stDebate().voted && !stDebate().withdrawn ? ' (vote waiting)' : ST.asked === ST.day ? ' (done for today)' : ''}</button><button class="ghost" id="stMenu">Menu</button></div>`);
  $('#stGo').onclick = storyStartShift;
  $('#stParl').onclick = () => storyParl();
  $('#stMenu').onclick = storyMenu;
}
function storyMenu() {
  $('#deb').hidden = true;
  S.modal = true;
  S.run = false;
  renderSetup();
  $('#intro').hidden = false;
}
function storyStartShift() {
  $('#deb').hidden = true;
  $('#debBox').classList.remove('wide');
  unlock();
  const P = ST.plan,
    resume = ST.inDay && ST.clock;
  ST.got = [];
  newShift({ lvl: P.lvl, kinds: STORY_KINDS, wx: P.wx, start: (resume ? ST.clock : P.start * 3600) / 3600, story: ST });
  if (resume) {
    S.score = ST.dayScore;
    S.results = ST.dayResults.map(r => ({ ...r }));
    S.incN = ST.dayDone;
    $('#score').textContent = S.score;
    $('#incCount').textContent = S.incN;
  }
  ST.inDay = true;
  ST.clock = S.t;
  stSave();
  stHud();
}
