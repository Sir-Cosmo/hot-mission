/* ---------- incidents ---------- */
function nextKind() {
  if (G.story) {
    const f = ST.plan.forced[S.incN];
    if (f) return f;
  }
  const L = LEVELS[G.lvl],
    h = hourNow(),
    dark = h >= 20 || h < 7;
  const all = G.kinds.flatMap(k => (k === 'fa' ? FA_KINDS : k === 'live' || k === 'req' ? [] : [k]));
  let pool = all.filter(k => !(dark && (k === 'ga' || k === 'faGlider')) && !(k === 'faWeather' && !S.wx.length));
  if (!pool.length) pool = all.length ? all : ['wrongfreq'];
  if (G.story) {
    const t = ST.plan.tension;
    pool = pool.filter(
      k => !(isEnemy(k) && t < 45) && !(k === 'enemyStrike' && t < 70) && !(k === 'hijackHostile' && t < 30),
    );
  }
  if (!S.incN && G.lvl !== 'war') {
    const easy = pool.filter(k => ['wrongfreq', 'ga', 'radiofail'].includes(k));
    if (easy.length) return pick(easy);
  }
  const big = k => k.startsWith('hijack') || k === 'enemyStrike';
  if (L.force && S.lastKinds.length >= 3 && !S.lastKinds.slice(-4).some(big)) {
    const hk = pool.filter(big);
    if (hk.length) return pick(hk);
  }
  const mult = (G.story && STORY_BEATS[ST.day] && STORY_BEATS[ST.day].w) || {},
    list = pool.map(k => ({ k, w: (L.w[k] || 1) * (mult[k] || 1) }));
  let k,
    n = 0;
  do {
    k = wpick(list).k;
  } while (k === S.lastKinds[S.lastKinds.length - 1] && pool.length > 1 && Math.random() < 0.6 && ++n < 20);
  return k;
}
const incGap = () => rnd(...LEVELS[G.lvl].gap) * (G.story ? 0.85 : 1);
function airlinerCand(extra) {
  return S.ac.filter(
    a =>
      !a.inc &&
      a.airline &&
      a.ci &&
      !a.off &&
      a.kind !== 'state' &&
      a.alt > 16000 &&
      inCH(a) &&
      inCH(ahead(a, 35)) &&
      (a.kind !== 'arr' || remDist(a) > 55) &&
      (!extra || extra(a)),
  );
}
function freqTypo(f) {
  const d = f.replace('.', '').split('');
  const i = ri(1, d.length - 2);
  [d[i], d[i + 1]] = [d[i + 1], d[i]];
  const s = d.join('');
  return s === f.replace('.', '') ? '135.725' : s.slice(0, 3) + '.' + s.slice(3);
}
function startIncident(kind) {
  let a = null,
    zone = null,
    report;
  if (kind === 'hijackHostile' || kind === 'hijackNeg') {
    const zs = kind === 'hijackNeg' ? [APT.LSGG, APT.LSZH] : ZONES;
    const c = airlinerCand(
      x =>
        !x.airline.biz &&
        !x.airline.cargo &&
        zs.some(z => {
          const d = dist(x, z);
          return d > 55 && d < 110;
        }),
    );
    a = c.length ? pick(c) : null;
    if (!a) {
      a = spawnOvf(0.32);
      S.ac.push(a);
      backfill(a);
    }
    let zc = zs.filter(z => {
      const d = dist(a, z);
      return d > 50 && d < 115;
    });
    if (!zc.length) zc = [zs.reduce((m, z) => (dist(a, z) > dist(a, m) ? z : m), zs[0])];
    if (kind === 'hijackHostile') {
      const cities = zc.filter(z => z.city);
      if (cities.length && Math.random() < 0.7) zc = cities;
    }
    zone = pick(zc);
    a.planWp = a.wp;
    if (kind === 'hijackNeg') {
      const apt = zone;
      a.mode = 'follow';
      a.apt = apt;
      a.route = [fixAt(apt, apt.app, 12, `${apt.id} final`), apt];
      a.wp = 0;
      a.kind = 'arr';
      if (Math.random() < 0.5) a.sqk = '7500';
      report = `${a.cs} left its route without clearance and turned toward ${apt.name}.`;
    } else {
      a.mode = 'target';
      a.tgt = zone;
      if (Math.random() < 0.25) a.sqk = '7500';
      report = `${a.cs} left its route without clearance, descending.`;
    }
  } else if (kind === 'ga') {
    const c = S.ac.filter(x => x.kind === 'ga' && !x.rega && !x.inc && inCH(x) && x.alt > 2500);
    a = c.length ? pick(c) : null;
    if (!a) {
      a = spawnGA(0.35);
      S.ac.push(a);
      backfill(a);
    }
    const zs = [CTR, ...ZONES.filter(z => !z.city || z.id === 'bern')];
    zone = zs.reduce((m, z) => (dist(a, z) < dist(a, m) ? z : m), zs[0]);
    if (dist(a, zone) < 8) {
      const far = zs.filter(z => dist(a, z) > 10);
      if (far.length) zone = far.reduce((m, z) => (dist(a, z) < dist(a, m) ? z : m), far[0]);
    }
    const beyond = fixAt(zone, brg(a, zone), 14, ''),
      land = AIRPORTS.reduce((m, p) => (dist(beyond, p) < dist(beyond, m) ? p : m), AIRPORTS[0]);
    a.planWp = a.wp;
    a.route = [{ x: zone.x, y: zone.y, name: '' }, beyond, land];
    a.wp = 0;
    a.mode = 'route';
    a.apt = land;
    a.cruise = Math.min(a.cruise, 5500);
    a.off = true;
    report = `VFR ${a.cs}, squawk 7000, heading into ${zone.area} without clearance.`;
  } else if (isEnemy(kind)) {
    a = spawnEnemy(kind);
    S.ac.push(a);
    zone = a.tgtZone || null;
    const c = nearestCountry(a);
    report =
      kind === 'enemyProbe'
        ? `Two fast contacts in close formation, no transponder, crossing from the ${c} side at ${flTxt(a.alt)}, ${Math.round(a.gs)} knots.`
        : kind === 'enemyRecon'
          ? `A slow contact with no transponder crossing from the ${c} side at ${flTxt(a.alt)}, ${Math.round(a.gs)} knots — possibly a drone.`
          : `A low, fast contact with no transponder on the ${c} side, ${Math.round(a.alt / 100) * 100} feet, ${Math.round(a.gs)} knots, heading ${h3(a.hdg)}.`;
  } else if (isFA(kind)) {
    if (kind === 'faGlider') {
      a = spawnGlider();
      S.ac.push(a);
      zone = CTR;
      report = `Slow primary target without a transponder drifting into the Zurich airport control zone at about ${(Math.round(a.alt / 500) * 500).toLocaleString('en-US')} feet.`;
    } else if (kind === 'faBalloon') {
      a = spawnBalloon();
      S.ac.push(a);
      report = `Slow contact with no transponder near Payerne, climbing steadily.`;
    } else if (kind === 'faStateOK') {
      a = spawnStateFlight({ hidden: true });
      S.ac.push(a);
      report = `Unidentified track entering from the ${nearestCountry(a)} side at ${flTxt(a.alt)}, squawk 2000, no flight plan in our system.`;
    } else {
      const c = airlinerCand(kind === 'faWeather' ? x => S.wx.some(w => dist(x, w) < 40) : null);
      a = c.length ? pick(c) : null;
      if (!a) {
        a = spawnOvf(0.3);
        S.ac.push(a);
        backfill(a);
        a.ci = true;
      }
      if (kind === 'faSquawk') {
        a.realSqk = a.sqk;
        a.sqk = Math.random() < 0.5 ? '7500' : '7600';
        report = `${a.cs} changed its squawk to ${a.sqk}.`;
      } else if (kind === 'faLate') report = `${a.cs} not answering for ${ri(3, 5)} minutes.`;
      else {
        if (!wxAvoid(a, true)) {
          const w = newCell(ahead(a, 13).x, ahead(a, 13).y, 5.5, 2);
          S.wx.push(w);
          if (!wxAvoid(a, true)) {
            const dp = fixAt(ahead(a, 10), (a.hdg + 90) % 360, 9);
            if (a.route === a.plan) a.route = a.plan.slice();
            a.route.splice(a.wp, 0, dp);
          }
        }
        report = `${a.cs} left its route without clearance.`;
      }
    }
  } else if (kind === 'state') {
    const o = pick(FAR),
      d = pick(FAR.filter(x => Math.abs(adiff(o.b, x.b)) >= 150));
    a = {
      id: uid++,
      kind: 'state',
      cs: 'KONDOR 41',
      tel: 'KONDOR 41',
      type: 'C30J',
      airline: null,
      reg: 'state markings',
      sqk: '2000',
      trail: [],
      vs: 0,
      mode: 'route',
      comms: [],
      pax: 6,
      hidden: true,
      noPlan: true,
    };
    a.cruise = 24000;
    a.cspd = 290;
    const st = fixAt({ x: 0, y: 0 }, o.b, 112, ''),
      en = fixAt({ x: 0, y: 0 }, d.b, R_EDGE, '');
    a.plan = null;
    a.route = [st, en];
    a.x = st.x;
    a.y = st.y;
    a.wp = 1;
    a.hdg = brg(st, en);
    a.alt = a.cruise;
    a.gs = a.cspd;
    a.orig = 'unknown';
    a.dest = 'unknown';
    S.ac.push(a);
    report = `Unidentified track entering from ${nearestCountry(a)} at FL240, squawk 2000, no flight plan.`;
  } else {
    const c = airlinerCand(kind === 'hypoxia' ? x => x.kind !== 'arr' && x.alt > x.cruise - 1500 : null);
    a = c.length ? pick(c) : null;
    if (!a) {
      a = spawnOvf(0.3);
      S.ac.push(a);
      backfill(a);
    }
    if (kind === 'hypoxia') {
      a.planWp = a.wp;
      a.mode = 'hdg';
      a.holdHdg = (a.hdg + ri(-12, 12) + 360) % 360;
      a.cruise = a.alt;
      report = `${a.cs} flew past its turn point and keeps going straight.`;
    } else report = `${a.cs} not answering for ${ri(3, 5)} minutes.`;
  }
  a.inc = true;
  const pf = S.focus && !S.focus.done ? S.focus : null;
  const I = (S.inc = {
    kind,
    ac: a,
    zone,
    t0: S.t,
    guard: 0,
    guardTries: 0,
    scr: 0,
    icpt: 0,
    sig: 0,
    flr: 0,
    auth: 'none',
    acts: [],
    shadow: false,
    armed: null,
    pending: 0,
    // the first unanswered call comes early: on the frequency it is the clue to spot the track before the phone rings
    nextCall: S.t + (S.tut ? rnd(35, 60) : rnd(8, 18)),
    noticed: false,
  });
  S.incs.push(I);
  S.incN++;
  S.lastKinds.push(kind);
  clues(I);
  I.report = report;
  if (isFA(kind))
    I.selfFix =
      S.t +
      {
        faSquawk: rnd(150, 220),
        faLate: rnd(110, 180),
        faWeather: rnd(100, 160),
        faGlider: rnd(150, 220),
        faBalloon: rnd(220, 320),
        faStateOK: rnd(160, 240),
      }[kind];
  if (kind === 'state') I.fakeClr = `CH-${ri(4100, 9899)}`;
  later(rnd(18, 32), () => advise(I, 'an'));
  later(rnd(42, 62), () => advise(I, 'lo'));
  I.callAt =
    S.t +
    {
      faSquawk: rnd(40, 70),
      faGlider: rnd(35, 60),
      faBalloon: rnd(40, 70),
      faLate: rnd(70, 120),
      faStateOK: rnd(25, 45),
      faWeather: rnd(50, 90),
      hijackHostile: rnd(25, 45),
      hijackNeg: rnd(30, 50),
      state: rnd(20, 40),
      ga: rnd(30, 60),
      hypoxia: rnd(60, 100),
      radiofail: rnd(60, 120),
      wrongfreq: rnd(70, 130),
      enemyProbe: rnd(14, 26),
      enemyRecon: rnd(18, 32),
      enemyStrike: rnd(6, 12),
    }[kind];
  if (isEnemy(kind)) {
    sfx.alarm();
    I.nextSur = S.t + rnd(45, 70);
  }
  act(`The track stopped following air traffic control: ${report}`);
  if (kind === 'radiofail' && Math.random() < 0.7)
    later(ri(45, 120), () => {
      if (!I.done && a.sqk !== '7600') set7600(I);
    });
  if (kind === 'wrongfreq') I.selfFix = S.t + ri(360, 460);
  $('#incCount').textContent = S.incN;
  if (pf) S.inc = pf;
  else focusInc(I);
  // while this one is open, another contact may turn up
  if (!S.tut) S.nextInc = S.t + rnd(...LEVELS[G.lvl].overlap);
  missionChip();
}
function clues(I) {
  // what the radio history shows for an aircraft that has gone quiet
  const a = I.ac,
    t0 = S.t,
    T = a.tel,
    k = I.kind,
    P = (dt, who, txt, cls) => xmit(a, who, txt, cls, { t: t0 - dt });
  const win =
    {
      wrongfreq: 300,
      radiofail: 310,
      hypoxia: 530,
      hijackNeg: 80,
      hijackHostile: 40,
      ga: 50,
      state: 0,
      enemyProbe: 0,
      enemyRecon: 0,
      enemyStrike: 0,
      faSquawk: 200,
      faLate: 260,
      faWeather: 80,
    }[k] ?? 0;
  a.comms = (a.comms || []).filter(e => e.t < t0 - win);
  if (k === 'wrongfreq') {
    const f = pick(SECF[sector(a)]),
      w = freqTypo(f);
    I.rightF = f;
    I.wrongF = w;
    P(290, 'Swiss Radar', `${T}, contact Swiss Radar ${f}.`, 'atc');
    P(286, T, `${w}, ${T}.`, 'ac');
    P(180, 'Swiss Radar', `${T}, Swiss Radar.`, 'atc');
    P(177, '—', 'No reply.', 'sys');
    P(80, 'Swiss Radar', `${T}, Swiss Radar, how do you read?`, 'atc');
    P(77, '—', 'No reply.', 'sys');
  } else if (k === 'radiofail') {
    P(300, T, `Swiss Radar, ${T}, request — [transmission broken] — level —`, 'ac');
    P(294, 'Swiss Radar', `${T}, you are broken and unreadable, say again.`, 'atc');
    P(292, '—', 'No reply.', 'sys');
    P(170, 'Swiss Radar', `${T}, Swiss Radar, radio check.`, 'atc');
    P(167, '—', 'No reply.', 'sys');
    P(70, 'Swiss Radar', `${T}, if you read, squawk ident.`, 'atc');
    P(66, '—', 'No ident observed.', 'sys');
  } else if (k === 'hypoxia') {
    P(
      520,
      T,
      `Swiss Radar, ${T}, we have a cabin altitude warning — probably a false indication, we'll keep you advised.`,
      'ac',
    );
    P(514, 'Swiss Radar', `${T}, roger, advise if you need to descend.`, 'atc');
    P(240, 'Swiss Radar', `${T}, turn right heading ${h3(a.hdg + 25)} for your next waypoint.`, 'atc');
    P(237, '—', 'No reply.', 'sys');
    P(110, 'Swiss Radar', `${T}, Swiss Radar, do you read?`, 'atc');
    P(107, '—', 'No reply.', 'sys');
  } else if (k === 'hijackNeg') {
    P(70, `${T} (open microphone)`, '[raised voices, unclear — “…don’t touch…” — carrier cut off]', 'ac');
    P(30, 'Swiss Radar', `${T}, you are deviating from your route, say your intentions.`, 'atc');
    P(27, '—', 'No reply.', 'sys');
  } else if (k === 'hijackHostile') {
    P(25, 'Swiss Radar', `${T}, you are off your cleared route, report your intentions.`, 'atc');
    P(22, '—', 'No reply.', 'sys');
  } else if (k === 'ga') {
    P(
      40,
      a.fis || 'Zurich Information',
      `Aircraft squawking 7000 ${nearTown(a)}, if you read, you are approaching ${I.zone.area}, turn away immediately.`,
      'atc',
    );
    P(36, '—', 'No reply.', 'sys');
  } else if (k === 'state') {
    P(5, '—', 'No flight plan on file. Not in contact with any air traffic unit.', 'sys');
  } else if (k === 'faSquawk') {
    const nf = nextFix(a),
      fl = flTxt(Math.round(a.alt / 1000) * 1000);
    P(190, '—', `Transponder changed to ${a.sqk}.`, 'sys');
    P(150, 'Swiss Radar', `${T}, ${nf ? `proceed direct ${nf.id}` : 'continue present heading'}.`, 'atc');
    P(147, T, `${nf ? `Direct ${nf.id}` : 'Present heading'}, ${T}.`, 'ac');
    P(70, 'Swiss Radar', `${T}, maintain ${fl}, expect no delay.`, 'atc');
    P(67, T, `Maintaining ${fl}, ${T}.`, 'ac');
  } else if (k === 'faLate') {
    const f = pick(SECF[sector(a)]);
    P(250, 'Swiss Radar', `${T}, contact Swiss Radar ${f}.`, 'atc');
    P(247, T, `${f}, ${T}.`, 'ac');
    P(170, 'Swiss Radar', `${T}, Swiss Radar.`, 'atc');
    P(167, '—', 'No reply.', 'sys');
    P(70, 'Swiss Radar', `${T}, Swiss Radar, how do you read?`, 'atc');
    P(67, '—', 'No reply.', 'sys');
  } else if (k === 'faWeather') {
    P(70, T, '[blocked] …request … left … weather … [blocked]', 'ac');
    P(66, 'Swiss Radar', 'Station calling Swiss Radar, you were blocked, say again.', 'atc');
    P(40, 'Swiss Radar', `${T}, you are off your cleared route, say intentions.`, 'atc');
    P(37, '—', 'No reply.', 'sys');
  } else if (k === 'faGlider' || k === 'faBalloon') {
    P(5, '—', 'No transponder, primary radar only. Not in contact with any air traffic unit.', 'sys');
  } else if (k === 'faStateOK') {
    P(5, '—', 'No flight plan on file. Not in contact with any air traffic unit.', 'sys');
  } else if (isEnemy(k)) {
    P(
      8,
      'Air surveillance',
      k === 'enemyStrike'
        ? 'Low-level contact popped up near the border. No transponder, no flight plan.'
        : 'New contact at the border. No transponder, no flight plan, not talking to anyone.',
      'sur',
    );
    P(4, '—', 'Not in contact with any air traffic unit.', 'sys');
  }
}
const HINTS = {
  faSquawk: 'Look at the radio history after the squawk changed. Is the crew still reading back normally?',
  faLate: 'Read the last handover in the radio history. Was the new frequency read back correctly?',
  faWeather: 'Look at the weather on the scope around it.',
  faGlider: 'Slow, no transponder, at gliding height near Zurich. Who flies like that?',
  faBalloon:
    'It climbs steadily at about 1,000 feet a minute and drifts with the wind. Who launches things from Payerne?',
  faStateOK: 'The clearance office is not always quick. Check before you scramble.',
  enemyProbe:
    'Probes test your reaction time. Get fighters up fast, make yourself seen and show them the way out with signals. A radar lock is not an attack.',
  enemyRecon:
    'Nobody is on board. Once it is identified, a drone in Swiss airspace can be brought down — preferably away from towns.',
  enemyStrike:
    'Low, fast and going for a target: warn it on 121.5, get it identified (ground air defence sensors count), ask for authorization and use the missiles. Seconds matter.',
  wrongfreq: 'Compare the frequency Swiss Radar gave with the crew’s readback in the radio history.',
  radiofail:
    'Its last transmission was broken. Crews with a dead radio keep to their flight plan. Once you are sure that is all it is, brief the next unit and hand it over.',
  hypoxia:
    'Read what the crew reported earlier in the radio history — and watch how it flies. If it is leaving Switzerland, keep fighters alongside and brief the neighbouring air force.',
  hijackNeg:
    'There is an open-microphone recording in the radio history. Take it seriously, but give the crew every chance to comply.',
  hijackHostile: 'No warning, no reply, a turn toward a protected area. Do not lose time.',
  ga: 'Pilots of light aircraft often listen out on guard. Try the radio first.',
  state:
    'No flight plan and no clearance: it has to be identified — and it may answer on guard. Then force it down, or brief the air force of the country it is heading for.',
};
function askHint() {
  const I = I_();
  if (!I || I.hint || !(I.noticed || I.engaged)) return;
  I.hint = true;
  act('Asked the duty analyst for a hint (−10).');
  sfx.click();
  buildInc();
}
const UNANSWERED = [
  T => `${T}, Swiss Radar.`,
  T => `${T}, Swiss Radar, how do you read?`,
  T => `${T}, if you read, squawk ident.`,
  T => `${T}, Swiss Radar, radio check.`,
];
// a timer belongs to the case that was current when it was set, and runs with that case current again
function later(s, fn) {
  S.events.push({ t: S.t + s, fn, inc: S.inc });
}
function act(txt) {
  S.inc && !S.inc.done && S.inc.acts.push({ t: S.t, txt });
}
// Several contacts can be open at once. S.incs holds them (closed ones stay until their debrief is
// dismissed). S.focus is the contact on the panel: the buttons and keys act on it. S.inc is the
// current case: normally the focus, but code that runs for one particular case (its timers, its
// fighters, its missiles) runs inside withInc(I, …), so S.inc and I_() mean that case.
const I_ = () => (S.inc && !S.inc.done ? S.inc : null);
const openIncs = () => S.incs.filter(I => !I.done);
const incOf = a => (a ? S.incs.find(I => I.ac === a && !I.done) || null : null);
// a case's track turns red only when it squawks an emergency code, or once you know about it
// (opened, engaged, or Swiss Radar called): before that, the clue is on the frequency
const EMERG = ['7500', '7600', '7700'];
const hotTrack = a => {
  const I = incOf(a);
  return !!I && (EMERG.includes(a.sqk) || I.noticed || I.engaged || !!I.calledAt);
};
const fI = () => (S.focus && !S.focus.done ? S.focus : null);
const milTargets = () => [
  ...new Set(
    openIncs()
      .map(I => I.zone)
      .filter(z => z && z.mil),
  ),
];
function withInc(I, fn) {
  const prev = S.inc,
    pf = S.focus;
  S.inc = I;
  try {
    return fn();
  } finally {
    S.inc = S.focus !== pf ? S.focus : prev;
  }
}
function focusInc(I) {
  S.focus = I;
  S.inc = I;
}
// a closed case leaves the list once its debrief is dismissed; the panel moves on to another open contact
function dropInc(I) {
  S.incs = S.incs.filter(x => x !== I);
  if (S.focus === I) {
    const next = openIncs().find(x => x.noticed || x.engaged) || null;
    focusInc(next);
  } else S.inc = S.focus;
  missionChip();
}
function threatInfo(I) {
  const a = I.ac;
  let best = null;
  for (const z of [...ZONES, CTR, ...(isEnemy(I.kind) ? MILT : [])]) {
    const d = dist(a, z),
      off = Math.abs(adiff(a.hdg, brg(a, z)));
    if (off < 60 && d < 60 && d * Math.sin(off * D2R) < z.r + 1.5 && (!best || d < best.d))
      best = { z, d, eta: (d / Math.max(a.gs, 60)) * 3600 };
  }
  return best;
}
// brink of war: a military track about to strike may be engaged by ground air defence in self-defence — no permission needed
function imminent(I) {
  if (!I || I.done || G.lvl !== 'war' || I.ac.kind !== 'mil' || I.ac.gone) return false;
  if (I.bombed) return true;
  const th = threatInfo(I);
  return inCH(I.ac) && !!th && th.z !== CTR && th.eta <= 180;
}
// the bombs fall, but the case is not over: the attacker turns for home and can still be brought down before it leaves
function bombDrop(I) {
  const a = I.ac;
  I.bombed = true;
  I.bombAt = S.t;
  I.attacked = true;
  for (const e of I.evac || []) e.hitProg = e.prog;
  S.fx.push({ type: 'x', x: I.zone.x, y: I.zone.y, t: S.t, life: 90 });
  sfx.boom();
  setTimeout(() => sfx.boom(), 500);
  a.mode = 'hdg';
  a.holdHdg = brg(a, a.home);
  a.cruise = 4000;
  a.off = true;
  log(
    'bad',
    'Air surveillance',
    `Explosions reported at ${I.zone.name}. The attacker is turning for home — it can still be engaged before it leaves Swiss airspace.`,
    true,
  );
  act(`Bombs fell on ${I.zone.short}. The attacker is escaping.`);
  trust(-10, `Bombs fell on ${I.zone.short}`, `Bombs fall on ${I.zone.name}`, I);
  buildInc();
}
function watchIncident(I) {
  const a = I.ac;
  if (a.gone) return;
  watchReactions(I);
  const en = isEnemy(I.kind);
  if (!I.called && S.t >= I.callAt) {
    I.called = true;
    if (!I.engaged && !I.settled)
      startCall(I, undefined, en ? 'FLORAKO radar operator' : undefined, en ? 'Air surveillance' : undefined);
  }
  if (
    !S.tut &&
    (I.kind === 'hijackHostile' || (I.kind === 'enemyStrike' && !I.bombed)) &&
    dist(a, I.zone) < I.zone.r + 0.6 &&
    a.alt < 9000
  ) {
    if (I.kind === 'enemyStrike') bombDrop(I);
    else resolve('reached', I);
    return;
  }
  if (I.bombed && !inCH(a)) {
    if (!I.egrAt) I.egrAt = S.t;
    if (S.t - I.egrAt > 12) {
      resolve('reached', I);
      return;
    }
  }
  if (I.kind === 'enemyStrike' && !I.siren && dist(a, I.zone) < 14) {
    I.siren = true;
    log(
      'sur',
      'Air surveillance',
      `Air raid alarm sounding at ${I.zone.short}. The contact is ${Math.round(dist(a, I.zone))} miles out.`,
      true,
    );
    sfx.alarm();
  }
  if (en && !I.icpt && S.t >= I.nextSur) {
    I.nextSur = S.t + rnd(55, 85);
    log(
      'sur',
      'Air surveillance',
      `${a.hidden ? 'Unknown contact' : a.tel}, ${flTxt(a.alt)}, ${Math.round(a.gs)} knots, heading ${h3(a.hdg)}, ${nearTown(a)}.${threatInfo(I) ? ` On a line for ${threatInfo(I).z.short}.` : ''}`,
      true,
    );
  }
  if (I.kind === 'wrongfreq' && !I.icpt && S.t >= I.selfFix) {
    xmit(a, a.tel, `Swiss Radar, ${a.tel}, sorry — we were on the wrong frequency. Back with you now.`, 'ac');
    act('The crew noticed the mistake by themselves.');
    resolve('self', I);
    return;
  }
  if (isFA(I.kind)) {
    if (I.kind === 'faSquawk' && S.t >= (I.nextNorm || I.t0 + rnd(30, 50))) {
      I.nextNorm = S.t + rnd(55, 85);
      const L = flTxt(Math.round(a.alt / 1000) * 1000),
        c = pick([
          [`${a.tel}, report your speed.`, `Mach .${ri(77, 81)}, ${a.tel}.`],
          [`${a.tel}, maintain ${L}.`, `Maintaining ${L}, ${a.tel}.`],
          [`${a.tel}, traffic was a company Airbus, now clear.`, `Thanks, ${a.tel}.`],
        ]);
      xmit(a, 'Swiss Radar', c[0], 'atc');
      later(3, () => {
        if (!I.done) xmit(a, a.tel, c[1], 'ac');
      });
    }
    if (!I.selfDone && S.t >= I.selfFix) {
      I.selfDone = true;
      faSelf(I);
    }
  }
  if (
    !en &&
    !['faSquawk', 'faBalloon', 'faGlider'].includes(I.kind) &&
    S.t >= I.nextCall &&
    !I.answered &&
    I.sig !== 2 &&
    I.flr !== 2
  ) {
    I.nextCall = S.t + rnd(55, 95);
    const who = I.kind === 'ga' ? a.fis || 'Zurich Information' : 'Swiss Radar',
      T = a.hidden ? `Unknown aircraft at ${flTxt(a.alt)} ${nearTown(a)}` : a.tel;
    xmit(
      a,
      who,
      I.kind === 'hijackHostile' || I.kind === 'hijackNeg'
        ? `${T}, Swiss Radar, you are not on your cleared route, say intentions.`
        : I.kind === 'state' || I.kind === 'ga' || I.kind === 'faStateOK'
          ? `${T}, identify yourself and contact ${who} immediately.`
          : I.kind === 'faWeather'
            ? `${T}, Swiss Radar, you are off your cleared route, say intentions.`
            : pick(UNANSWERED)(T),
      'atc',
    );
    noReply(a);
  }
  const inside = inCH(a);
  if (inside) I.wasIn = true;
  if (
    I.wasIn &&
    !inside &&
    a.mode !== 'follow' &&
    a.mode !== 'target' &&
    [
      'wrongfreq',
      'radiofail',
      'hypoxia',
      'state',
      'enemyProbe',
      'enemyRecon',
      'faStateOK',
      'faWeather',
      'faLate',
      'faSquawk',
      'faBalloon',
    ].includes(I.kind)
  ) {
    if (!I.outAt) I.outAt = S.t;
    if (probeReturn(I)) return;
    if (S.t - I.outAt > (en ? 40 : 90))
      resolve(I.kind === 'enemyProbe' && I.sig === 2 ? 'escortedOut' : isFA(I.kind) ? 'selfFalse' : 'left', I);
  } else I.outAt = 0;
}
function endOfRoute(I) {
  if (isFA(I.kind) && I.ac.mode !== 'follow') {
    resolve('selfFalse', I);
    return;
  }
  if (I.ac.mode === 'follow' || ['hijackNeg', 'radiofail', 'ga'].includes(I.kind)) resolve('landed', I);
  else resolve(I.kind === 'enemyProbe' && I.sig === 2 ? 'escortedOut' : 'left', I);
}
function engage() {
  const I = I_();
  if (!I) return;
  I.engaged = true;
  missionChip();
}
const engagedIncs = () => openIncs().filter(I => I.engaged);
function missionChip() {
  const L = engagedIncs(),
    b = $('#mission');
  b.hidden = !L.length;
  if (L.length === 1) b.textContent = `Mission: ${L[0].ac.hidden ? 'unknown' : L[0].ac.cs}`;
  else if (L.length) b.textContent = `${L.length} missions`;
  renderTabs();
}
$('#mission').onclick = () => {
  const L = engagedIncs();
  if (!L.length) return;
  const I = L[(L.indexOf(fI()) + 1) % L.length];
  select(I.ac);
  centerOn(I.ac);
};
