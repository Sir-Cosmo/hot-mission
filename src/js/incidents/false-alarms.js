/* ---------- false alarms: tracks that look wrong but are fine ---------- */
const STATEF = [
  ['RCH', 'REACH', 'United States Air Force', 'United States', 'C17', () => `${ri(10, 19)}-${ri(1000, 9999)}`],
  ['RRR', 'ASCOT', 'Royal Air Force', 'United Kingdom', 'A400', () => `ZM4${ri(10, 30)}`],
  ['CTM', 'COTAM', 'French Air and Space Force', 'France', 'A400', () => `F-RBA${pick([...'ABCDEFGHIJK'])}`],
  ['GAF', 'GERMAN AIR FORCE', 'German Air Force', 'Germany', 'A400', () => `54+${String(ri(1, 40)).padStart(2, '0')}`],
  ['IAM', 'ITALIAN AIR FORCE', 'Italian Air Force', 'Italy', 'C30J', () => `MM62${ri(170, 199)}`],
  ['NAF', 'NETHERLANDS AIR FORCE', 'Royal Netherlands Air Force', 'Netherlands', 'A332', () => `T-05${ri(4, 9)}`],
];
function spawnStateFlight(o = {}) {
  const s = pick(STATEF),
    n = String(ri(100, 9999)),
    orig = wpick(FAR.filter(f => !f.long)),
    dest = wpick(FAR.filter(f => !f.long && Math.abs(adiff(orig.b, f.b)) >= 140) || FAR);
  const a = {
    id: uid++,
    kind: 'ovf',
    statecl: { air: s[2], country: s[3], clr: `CH-${ri(4100, 9899)}` },
    cs: s[0] + n,
    tel: `${s[1]} ${n}`,
    type: s[4],
    airline: null,
    reg: s[5](),
    sqk: squawk(),
    trail: [],
    vs: 0,
    mode: 'route',
    comms: [],
    pax: ri(4, 9),
  };
  a.cruise = ri(24, 30) * 1000;
  a.cspd = rnd(300, 350);
  if (o.hidden) {
    const st = fixAt({ x: 0, y: 0 }, orig.b, 112),
      en = fixAt({ x: 0, y: 0 }, dest.b, R_EDGE);
    Object.assign(a, {
      hidden: true,
      noPlan: true,
      off: true,
      sqk: '2000',
      plan: null,
      route: [st, en],
      wp: 1,
      x: st.x,
      y: st.y,
      hdg: brg(st, en),
    });
  } else place(a, path(edgePt(orig), edgePt(dest)), o.f ?? 0.12);
  a.alt = a.cruise;
  a.gs = a.cspd;
  a.orig = `${orig.city} (${orig.id})`;
  a.dest = `${dest.city} (${dest.id})`;
  return a;
}
function spawnGlider() {
  const b = rnd(0, 360),
    st = fixAt(CTR, b, CTR.r + rnd(5, 8)),
    mid = fixAt(CTR, (b + 180 + rnd(-40, 40)) % 360, rnd(1, 3)),
    out = fixAt(CTR, (b + 180 + rnd(-30, 30)) % 360, CTR.r + 12),
    reg = 'HB-' + ri(1000, 3999);
  const a = {
    id: uid++,
    kind: 'ga',
    glider: true,
    cs: reg,
    tel: reg,
    type: 'GLID',
    airline: null,
    reg,
    sqk: 'none',
    trail: [],
    vs: 0,
    mode: 'route',
    comms: [],
    pax: ri(1, 2),
    hidden: true,
    noPlan: true,
    off: true,
    route: [st, { x: mid.x, y: mid.y, name: '' }, { x: out.x, y: out.y, name: '' }],
    wp: 1,
    cruise: ri(42, 62) * 100,
    cspd: rnd(50, 62),
    fis: 'Zurich Information',
    orig: 'a gliding club',
    dest: 'back to its airfield',
  };
  a.plan = null;
  a.x = st.x;
  a.y = st.y;
  a.hdg = brg(st, a.route[1]);
  a.alt = a.cruise;
  a.gs = a.cspd;
  a.apt = { ...GAF.reduce((m, f) => (dist(f, out) < dist(m, out) ? f : m), GAF[0]), elev: a.cruise };
  return a;
}
function spawnBalloon() {
  const pay = MILT[0],
    mins = rnd(8, 16),
    wdir = rnd(55, 100),
    ws = rnd(22, 38),
    p = fixAt(pay, wdir, (ws * mins) / 60);
  return {
    id: uid++,
    kind: 'bal',
    cs: 'PRIMARY',
    tel: 'unknown',
    type: 'BALN',
    airline: null,
    reg: 'radiosonde',
    sqk: 'none',
    trail: [],
    vs: 1000,
    mode: 'hdg',
    holdHdg: wdir,
    comms: [],
    pax: 0,
    hidden: true,
    noPlan: true,
    off: true,
    launchMin: mins,
    orig: 'Payerne',
    dest: '—',
    x: p.x,
    y: p.y,
    hdg: wdir,
    alt: 1600 + mins * 1000,
    gs: ws,
    cspd: ws,
    cruise: 99000,
  };
}
function alertLine(I) {
  const k = I.kind,
    a = I.ac;
  return (
    {
      ga: 'VFR aircraft heading into restricted airspace',
      faGlider: 'Slow target without transponder, entering the Zurich control zone',
      faBalloon: 'Slow target without transponder, climbing steadily',
      state: 'No flight plan, no clearance on file',
      faStateOK: 'No flight plan, no clearance on file',
      faSquawk: `Squawking ${a.sqk}`,
      hijackNeg: 'Left its route, not answering',
      hijackHostile: 'Left its route, not answering',
      faWeather: 'Left its route, not answering',
    }[k] ||
    (a.kind === 'mil' ? 'No transponder, no flight plan, military pattern' : 'Not answering air traffic control')
  );
}
function faSelf(I) {
  const a = I.ac,
    T = a.tel;
  if (I.done || a.gone) return;
  const done = t => {
    act(t);
    settle(I, 'selfFalse', t);
    later(6, () => resolve('selfFalse', I));
  };
  if (I.kind === 'faSquawk') {
    xmit(a, 'Swiss Radar', `${T}, check your squawk — you are showing ${a.sqk}.`, 'atc', { ops: true });
    later(4, () => {
      if (I.done) return;
      a.sqk = a.realSqk || squawk();
      xmit(a, T, `Oh — sorry, wrong code. Squawking ${a.sqk} now, ${T}.`, 'ac', { ops: true });
      done('Swiss Radar spotted the wrong squawk; the crew corrected it.');
    });
  } else if (I.kind === 'faLate') {
    xmit(
      a,
      T,
      `Swiss Radar, ${T}, sorry for the delay — we were busy with the company. ${flTxt(Math.round(a.alt / 1000) * 1000)}.`,
      'ac',
      { ops: true },
    );
    later(3, () => {
      xmit(a, 'Swiss Radar', `${T}, radar contact.`, 'atc');
      done('The crew checked in late by themselves.');
    });
  } else if (I.kind === 'faWeather') {
    xmit(
      a,
      T,
      `Swiss Radar, ${T}, sorry, we couldn't get through — deviating for weather, back on track in 15 miles.`,
      'ac',
      { ops: true },
    );
    later(3, () => {
      xmit(a, 'Swiss Radar', `${T}, roger, deviation approved, report back on track.`, 'atc');
      done('The crew called in: they had swerved around a storm cell.');
    });
  } else if (I.kind === 'faGlider') {
    log(
      'sys',
      'Zurich Tower (phone)',
      'The slow target is a glider. It has left the control zone again — no harm done.',
      true,
    );
    done('Zurich Tower identified a glider leaving the zone.');
  } else if (I.kind === 'faBalloon') {
    log('sur', 'Air surveillance', 'The slow contact near Payerne has faded from radar, still climbing.', true);
    done('The contact climbed out of radar coverage.');
  } else if (I.kind === 'faStateOK') {
    a.hidden = false;
    log(
      'inv',
      'Federal Office of Civil Aviation (phone)',
      `Sorry — the clearance ${a.statecl.clr} for ${T} was issued this morning but never forwarded to you.`,
      true,
    );
    done('The clearance office found the missing clearance.');
  }
}
