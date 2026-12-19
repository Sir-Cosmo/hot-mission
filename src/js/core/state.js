/* ---------- shift setup: threat level and what can happen ---------- */
const LEVELS = {
  real: {
    name: 'Realistic',
    tag: 'REALISTIC',
    desc: 'Like a normal year: mostly radio trouble and lost pilots. Hijacks are almost unheard of.',
    gap: [160, 320],
    first: [80, 140],
    most: 2,
    overlap: [420, 900],
    force: false,
    w: {
      wrongfreq: 40,
      radiofail: 26,
      ga: 22,
      state: 5,
      hypoxia: 4,
      hijackNeg: 1.2,
      hijackHostile: 0.4,
      enemyProbe: 1.5,
      enemyRecon: 1.5,
      enemyStrike: 0.3,
      faSquawk: 8,
      faGlider: 6,
      faBalloon: 5,
      faLate: 10,
      faStateOK: 4,
      faWeather: 6,
    },
  },
  tense: {
    name: 'Tense',
    tag: 'TENSE',
    desc: 'A hot mission every few minutes, with the odd hijack to keep you sharp.',
    gap: [90, 200],
    first: [70, 120],
    most: 2,
    overlap: [160, 420],
    force: true,
    w: {
      wrongfreq: 22,
      radiofail: 16,
      ga: 18,
      state: 10,
      hypoxia: 10,
      hijackNeg: 10,
      hijackHostile: 14,
      enemyProbe: 5,
      enemyRecon: 5,
      enemyStrike: 2,
      faSquawk: 6,
      faGlider: 5,
      faBalloon: 4,
      faLate: 7,
      faStateOK: 5,
      faWeather: 5,
    },
  },
  war: {
    name: 'Brink of war',
    tag: 'BRINK OF WAR',
    desc: 'Incidents come thick and fast. Foreign fighters, spy drones and strike aircraft cross the border. Higher readiness: a pair on patrol and more ground air defence.',
    gap: [45, 110],
    first: [35, 60],
    most: 3,
    overlap: [80, 220],
    force: true,
    w: {
      wrongfreq: 7,
      radiofail: 6,
      ga: 5,
      state: 9,
      hypoxia: 4,
      hijackNeg: 6,
      hijackHostile: 10,
      enemyProbe: 18,
      enemyRecon: 14,
      enemyStrike: 14,
      faSquawk: 4,
      faGlider: 2,
      faBalloon: 8,
      faLate: 4,
      faStateOK: 7,
      faWeather: 4,
    },
  },
};
const KIND_INFO = [
  ['wrongfreq', 'Wrong frequency'],
  ['radiofail', 'Radio failure'],
  ['ga', 'Lost private pilots'],
  ['state', 'State aircraft without clearance'],
  ['hypoxia', 'Unconscious crew'],
  ['hijackNeg', 'Hijacks'],
  ['hijackHostile', 'Renegade attacks'],
  ['fa', 'False alarms'],
  ['enemyProbe', 'Foreign fighters probing', 1],
  ['enemyRecon', 'Spy drones', 1],
  ['enemyStrike', 'Strike aircraft', 1],
  ['live', 'Live missions', 2],
  ['req', 'Requests from other units', 2],
];
const FA_KINDS = ['faSquawk', 'faGlider', 'faBalloon', 'faLate', 'faStateOK', 'faWeather'];
const isFA = k => FA_KINDS.includes(k);
const DEF_KINDS = {
  real: KIND_INFO.filter(k => k[2] !== 1).map(k => k[0]),
  tense: KIND_INFO.filter(k => k[2] !== 1).map(k => k[0]),
  war: KIND_INFO.map(k => k[0]),
};
const SK = SAVE + 'setup';
const SET = (() => {
  let o = {};
  try {
    o = JSON.parse(localStorage.getItem(SK)) || {};
  } catch {}
  const lvl = LEVELS[o.lvl] ? o.lvl : 'tense',
    kinds = Array.isArray(o.kinds) ? o.kinds.filter(k => KIND_INFO.some(x => x[0] === k)) : DEF_KINDS[lvl];
  if (o.ver !== 2 && kinds.length) kinds.push('fa', 'live', 'req');
  return {
    ver: 2,
    mode: ['free', 'story'].includes(o.mode) ? o.mode : 'free',
    lvl,
    kinds: kinds.length ? [...new Set(kinds)] : DEF_KINDS[lvl],
    vox: ['all', 'ops', 'off'].includes(o.vox) ? o.vox : 'all',
    start: [14, 18, 1].includes(o.start) ? o.start : 14,
    wx: ['clear', 'showers', 'storms'].includes(o.wx) ? o.wx : 'showers',
  };
})();
const saveSet = () => {
  try {
    localStorage.setItem(SK, JSON.stringify(SET));
  } catch {}
};
if (!['free', 'story'].includes(SET.mode)) SET.mode = 'free';
// the rules of the shift being played: free play takes them from the setup screen, story mode from the campaign, the tutorial sets its own
const G = { lvl: SET.lvl, kinds: SET.kinds.slice(), wx: SET.wx, start: SET.start, story: null };
const isEnemy = k => typeof k === 'string' && k.startsWith('enemy');
const hourNow = () => Math.floor(S.t / 3600) % 24;

/* ---------- state ---------- */
const S = {
  t: 14 * 3600,
  speed: 2,
  run: false,
  ac: [],
  fighters: [],
  missiles: [],
  fx: [],
  events: [],
  sel: null,
  inc: null,
  incs: [],
  focus: null,
  incN: 0,
  lastKinds: [],
  nextInc: 0,
  score: 0,
  results: [],
  view: { x: 0, y: 1, z: 1 },
  nextSpawn: 0,
  modal: true,
  logAll: false,
  wx: [],
  trust: 70,
  card: null,
  nextCard: 0,
};
const PAIRS = [];
const PAIR_DEF = {
  VIPER21: { cs: 'VIPER 21', base: BASES[0], tails: 'J-5011 / J-5017', type: 'f18' },
  VIPER23: { cs: 'VIPER 23', base: BASES[2], tails: 'J-5005 / J-5020', type: 'f18' },
  COBRA31: { cs: 'COBRA 31', base: BASES[1], tails: 'J-5009 / J-5024', type: 'f18' },
};
// fighter types: speed (kt), fuel use and how much they count abroad
const FT = {
  mirage: {
    name: 'Mirage IIIS',
    short: 'Mirage',
    dash: 500,
    sup: 700,
    fuel: 1.35,
    pow: 1,
    load: 'Each jet: Mirage IIIS · 2 × AIM-9P Sidewinder · two 30 mm cannon · flares',
    arms: [{ id: 'aim9', short: 'AIM-9P', name: 'AIM-9P Sidewinder', n: 2, fox: 'Fox two', ir: true }],
  },
  f18: {
    name: 'F/A-18C Hornet',
    short: 'F/A-18',
    dash: 540,
    sup: 760,
    fuel: 1,
    pow: 2.2,
    load: 'Each jet: F/A-18C Hornet · 2 × AIM-9X Sidewinder on the wingtips · 2 × AIM-120 AMRAAM · 20 mm gun · flares',
    arms: [
      { id: 'aim9x', short: 'AIM-9X', name: 'AIM-9X Sidewinder', n: 2, fox: 'Fox two', ir: true },
      { id: 'aim120', short: 'AIM-120', name: 'AIM-120 AMRAAM', n: 2, fox: 'Fox three' },
    ],
  },
  f35: {
    name: 'F-35A Lightning II',
    short: 'F-35',
    dash: 565,
    sup: 745,
    fuel: 0.8,
    pow: 3.5,
    load: 'Each jet: F-35A Lightning II · 4 × AIM-120 AMRAAM in the internal bays · 25 mm gun · flares',
    arms: [{ id: 'aim120', short: 'AIM-120', name: 'AIM-120 AMRAAM', n: 4, fox: 'Fox three' }],
  },
};
const fType = p => FT[(p && p.type) || 'f18'];
// missiles a pair still carries (both jets together); a pair that lands with fewer is rearmed before its next alert
const REARM = 240;
const arms = p => p.arms || (p.arms = fType(p).arms.map(w => ({ ...w, n: w.n * 2 })));
const armsLeft = p => arms(p).reduce((s, w) => s + w.n, 0);
const armsFull = p => armsLeft(p) >= fType(p).arms.reduce((s, w) => s + w.n * 2, 0);
const armsTxt = p =>
  armsLeft(p)
    ? arms(p)
        .map(w => `${w.n} × ${w.short}`)
        .join(' · ')
    : 'none — Winchester';
function setupPairs() {
  PAIRS.length = 0;
  GBAD.length = 0;
  if (G.story) {
    stPairs();
    return;
  }
  const war = G.lvl === 'war';
  PAIRS.push({
    ...PAIR_DEF.VIPER21,
    delay: war ? 75 : 150,
    state: 'ready',
    readyAt: 0,
    role: war ? 'Cockpit readiness — 5 minutes' : 'QRA 15 — on alert',
  });
  PAIRS.push({
    ...PAIR_DEF.VIPER23,
    delay: war ? 150 : 330,
    state: 'ready',
    readyAt: 0,
    role: war ? 'Alert — 10 minutes' : 'Standby — slower start',
  });
  if (war)
    PAIRS.push({ ...PAIR_DEF.COBRA31, delay: 120, state: 'busy', readyAt: 0, role: 'Combat air patrol rotation' });
  GBAD.push(...GBAD_DEF);
  if (war)
    for (const g of [
      { name: 'Ground air defence Payerne', lat: 46.8, lon: 6.98, r: 13 },
      { name: 'Ground air defence Emmen', lat: 47.06, lon: 8.25, r: 13 },
      { name: 'Ground air defence Meiringen', lat: 46.72, lon: 8.15, r: 12 },
    ])
      GBAD.push(mk(g));
}
let uid = 1;
