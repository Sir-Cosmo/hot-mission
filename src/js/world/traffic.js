/* ---------- traffic ---------- */
function polyLen(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]);
  return s;
}
function atFrac(route, f) {
  const L = polyLen(route) * f;
  let s = 0;
  for (let i = 1; i < route.length; i++) {
    const d = dist(route[i - 1], route[i]);
    if (s + d >= L) {
      const t = (L - s) / d;
      return {
        x: route[i - 1].x + (route[i].x - route[i - 1].x) * t,
        y: route[i - 1].y + (route[i].y - route[i - 1].y) * t,
        wp: i,
      };
    }
    s += d;
  }
  return { ...route[route.length - 1], wp: route.length - 1 };
}
function remDist(a) {
  let s = dist(a, a.route[a.wp] || a);
  for (let i = a.wp + 1; i < a.route.length; i++) s += dist(a.route[i - 1], a.route[i]);
  return s;
}
const ahead = (a, d) => ({ x: a.x + d * Math.sin(a.hdg * D2R), y: a.y + d * Math.cos(a.hdg * D2R) });
function newAirliner(al, long, num) {
  const fl = al.f.filter(x => LONG.has(x[0]) === !!long),
    e = wpickA(fl.length ? fl : al.f),
    type = e[0];
  let reg, n, cs;
  for (let k = 0; k < 6; k++) {
    reg = regGen(e[1]);
    n = num || flightNo(al, long);
    cs = al.priv ? reg : al.c + n;
    if (!S.ac.some(x => x.cs === cs || x.reg === reg)) break;
  }
  const seats = TYPES[type][1];
  return {
    id: uid++,
    airline: al,
    cs,
    tel: al.priv ? reg : `${al.tel} ${n}`,
    type,
    reg,
    sqk: squawk(),
    trail: [],
    vs: 0,
    mode: 'route',
    comms: [],
    pax: al.cargo
      ? ri(2, 4)
      : al.biz
        ? Math.max(1, Math.round(seats * rnd(0.15, 0.6))) + 2
        : Math.round(seats * rnd(0.72, 0.95)) + 6,
  };
}
function perf(a, cr, sp) {
  if (a.airline.biz && a.type !== 'CL60') {
    a.cruise = ri(39, 45) * 1000;
    a.cspd = rnd(420, 465);
  } else {
    a.cruise = cr;
    a.cspd = sp;
    if (LONG.has(a.type)) {
      a.cruise = Math.max(cr, ri(35, 40) * 1000);
      a.cspd += 20;
    }
  }
}
function place(a, plan, f) {
  a.plan = plan;
  a.route = plan;
  const p = atFrac(plan, f);
  a.x = p.x;
  a.y = p.y;
  a.wp = Math.max(1, p.wp);
  a.hdg = brg(plan[a.wp - 1], plan[a.wp]);
}
const isLong = f => !!f.long;
function spawnOvf(f) {
  let o, d;
  for (let k = 0; k < 30; k++) {
    o = wpick(FAR);
    const c = FAR.filter(x => x !== o && Math.abs(adiff(o.b, x.b)) >= 150);
    if (c.length) {
      d = wpick(c);
      break;
    }
  }
  const A = edgePt(o),
    B = edgePt(d),
    plan = path(A, B),
    al = ovfAirline(o, d);
  const a = newAirliner(al, o.long || d.long);
  a.kind = 'ovf';
  perf(a, ri(33, 40) * 1000, rnd(445, 490));
  place(a, plan, f);
  a.alt = a.cruise;
  a.gs = a.cspd;
  a.from = o;
  a.to = d;
  a.orig = `${o.city} (${o.id})`;
  a.dest = `${d.city} (${d.id})`;
  return a;
}
function spawnArr(f) {
  const apt = wpick(AIRPORTS),
    al = aptAirline(apt),
    o = farFor(al, apt),
    A = edgePt(o),
    via = arrVia(apt, A),
    faf = fixAt(apt, apt.app, 12, `${apt.id} final`);
  const plan = [...path(A, via, n => dist(n, apt) < 8), via, faf, apt].filter(
    (p, i, arr) => i === 0 || p !== arr[i - 1],
  );
  const a = newAirliner(al, o.long);
  a.kind = 'arr';
  a.apt = apt;
  perf(a, ri(32, 38) * 1000, rnd(430, 470));
  place(a, plan, f);
  a.alt = Math.min(a.cruise, apt.elev + 318 * remDist(a));
  a.gs = a.alt < 10000 ? 250 : a.cspd;
  a.from = o;
  a.orig = `${o.city} (${o.id})`;
  a.dest = `${apt.name} (${apt.id})`;
  return a;
}
function spawnDep(f) {
  const apt = wpick(AIRPORTS),
    al = aptAirline(apt),
    d = farFor(al, apt),
    B = edgePt(d),
    dp = fixAt(apt, apt.dep, 10, `${apt.id} departure`);
  const plan = [apt, ...path(dp, B, n => dist(n, apt) < 7)];
  const a = newAirliner(al, d.long);
  a.kind = 'dep';
  a.apt = apt;
  perf(a, ri(32, 39) * 1000, rnd(430, 480));
  place(a, plan, f);
  const flown = polyLen(plan) * f;
  a.alt = Math.min(a.cruise, apt.elev + 480 * flown);
  a.gs = a.alt < 10000 ? Math.min(250, 150 + flown * 20) : a.cspd;
  a.to = d;
  a.orig = `${apt.name} (${apt.id})`;
  a.dest = `${d.city} (${d.id})`;
  return a;
}
function spawnDom(f) {
  // the SWISS shuttle between Zurich and Geneva (flight numbers 28xx)
  const fromZ = Math.random() < 0.5,
    A = fromZ ? APT.LSZH : APT.LSGG,
    B = fromZ ? APT.LSGG : APT.LSZH,
    a = newAirliner(AIRLINES[0], false, String(ri(2800, 2899)));
  const dp = fixAt(A, A.dep, 10, `${A.id} departure`),
    via = arrVia(B, A),
    faf = fixAt(B, B.app, 12, `${B.id} final`);
  const plan = [A, ...path(dp, via, n => dist(n, A) < 7 || dist(n, B) < 8), via, faf, B].filter(
    (p, i, arr) => i === 0 || p !== arr[i - 1],
  );
  a.kind = 'arr';
  a.dom = A;
  a.apt = B;
  a.cruise = ri(24, 29) * 1000;
  a.cspd = rnd(380, 420);
  place(a, plan, f);
  const flown = polyLen(plan) * f;
  a.alt = Math.max(A.elev, Math.min(a.cruise, A.elev + 480 * flown, B.elev + 318 * remDist(a)));
  a.gs = a.alt < 10000 ? 250 : a.cspd;
  a.orig = `${A.name} (${A.id})`;
  a.dest = `${B.name} (${B.id})`;
  return a;
}
const GAT = [
  ['C172', 'HB-C[A-Z][A-Z]', 4],
  ['P28A', 'HB-P[A-Z][A-Z]', 3],
  ['DA40', 'HB-K[A-Z][A-Z]', 2],
  ['DR40', 'HB-E[A-Z][A-Z]', 2],
  ['PC12', 'HB-F[A-Z][A-Z]', 1],
];
function spawnGA(f) {
  const A = pick(GAF),
    B = pick(GAF.filter(x => x !== A && dist(x, A) > 15 && dist(x, A) < 70));
  const mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  const via = CITIES.filter(c => dist(c, mid) < 25 && dist(c, A) > 5 && dist(c, B) > 5).sort(
    (p, q) => dist(p, mid) - dist(q, mid),
  )[0];
  const plan = via ? [A, { x: via.x, y: via.y, name: via.name }, B] : [A, B];
  const g = wpickA(GAT),
    type = g[0];
  let reg;
  do {
    reg = regGen(g[1]);
  } while (S.ac.some(x => x.reg === reg));
  const a = {
    id: uid++,
    kind: 'ga',
    cs: reg,
    type,
    airline: null,
    sqk: '7000',
    trail: [],
    vs: 0,
    mode: 'route',
    comms: [],
    pax: type === 'PC12' ? ri(2, 6) : ri(1, 3),
    apt: B,
  };
  a.reg = a.cs;
  a.tel = a.cs;
  a.cruise = type === 'PC12' ? ri(9, 13) * 1000 : ri(35, 75) * 100;
  a.cspd = type === 'PC12' ? rnd(230, 260) : rnd(95, 120);
  place(a, plan, f);
  a.alt = f > 0 ? a.cruise : A.elev;
  a.gs = a.cspd;
  a.orig = `${A.name} (${A.id})`;
  a.dest = `${B.name} (${B.id})`;
  a.fis = A.lon < 7.3 ? 'Geneva Information' : 'Zurich Information';
  return a;
}
const REGA = [
  [1, 'Dübendorf', 8.648, 47.398],
  [2, 'Basel', 7.53, 47.59],
  [3, 'Bern', 7.5, 46.914],
  [4, 'Lausanne', 6.617, 46.545],
  [5, 'Untervaz', 9.54, 46.92, 1],
  [6, 'Locarno', 8.88, 46.16],
  [7, 'St. Gallen', 9.25, 47.41],
  [8, 'Erstfeld', 8.65, 46.83, 1],
  [9, 'Samedan', 9.884, 46.534, 1],
  [10, 'Wilderswil', 7.87, 46.665, 1],
  [12, 'Mollis', 9.065, 47.079, 1],
  [14, 'Zweisimmen', 7.38, 46.55, 1],
  [15, 'Geneva', 6.109, 46.238],
].map(([n, name, lon, lat, mt]) => mk({ n, name, lon, lat, mt: !!mt, elev: mt ? 2500 : 1400 }));
const HOSP = [
  ['University Hospital Zurich', 'Zurich'],
  ['Inselspital Bern', 'Bern'],
  ['University Hospital Basel', 'Basel'],
  ['CHUV Lausanne', 'Lausanne'],
  ['Geneva University Hospitals', 'Geneva'],
  ['Cantonal Hospital St. Gallen', 'St. Gallen'],
  ['Lucerne Cantonal Hospital', 'Lucerne'],
  ['Cantonal Hospital Graubünden', 'Chur'],
  ['Lugano Regional Hospital', 'Lugano'],
  ['Sion Hospital', 'Sion'],
  ['Cantonal Hospital Aarau', 'Aarau'],
  ['Cantonal Hospital Winterthur', 'Winterthur'],
].map(([name, city]) => {
  const c = CITIES.find(x => x.name === city);
  return { name, x: c.x, y: c.y, elev: 1500 };
});
function spawnRega(f) {
  const b = pick(REGA);
  if (S.ac.some(x => x.rega === b)) return spawnGA(f);
  let sc;
  for (let k = 0; k < 20; k++) {
    sc = fixAt(b, rnd(0, 360), rnd(6, 20), 'rescue site');
    if (inCH(sc)) break;
  }
  const h = HOSP.reduce((m, p) => (dist(p, sc) < dist(m, sc) ? p : m), HOSP[0]);
  const a = {
    id: uid++,
    kind: 'ga',
    rega: b,
    cs: `RGA${String(b.n).padStart(2, '0')}`,
    tel: `REGA ${b.n}`,
    type: 'EC45',
    airline: null,
    reg: regGen('HB-TI[B-V]'),
    sqk: '7000',
    trail: [],
    vs: 0,
    mode: 'route',
    comms: [],
    pax: ri(3, 4),
    apt: h,
  };
  a.cruise = b.mt ? ri(55, 85) * 100 : ri(30, 45) * 100;
  a.cspd = rnd(118, 135);
  place(a, [b, sc, { x: h.x, y: h.y, name: h.name }], f);
  a.alt = f > 0 ? a.cruise : b.elev;
  a.gs = a.cspd;
  a.orig = `Rega ${b.n} base, ${b.name}`;
  a.dest = h.name;
  a.fis = b.lon < 7.3 ? 'Geneva Information' : 'Zurich Information';
  return a;
}
function trafficCap() {
  const h = hourNow(),
    base = h >= 23 || h < 6 ? 12 : h >= 22 || h < 7 ? 24 : 40;
  return Math.round(base * (G.lvl === 'war' ? 0.68 : 1));
}
function spawn(init) {
  const r = Math.random(),
    h = hourNow();
  let a;
  if (h >= 23 || h < 6) {
    a =
      r < 0.86
        ? spawnOvf(init ? rnd(0.1, 0.9) : 0)
        : r < 0.95
          ? spawnArr(init ? rnd(0.1, 0.75) : 0)
          : spawnRega(init ? rnd(0.1, 0.8) : 0);
    S.ac.push(a);
    if (init) backfill(a);
    return a;
  }
  const dusk = h >= 19 || h < 7;
  if (dusk && r >= 0.86 && r < 0.975) a = spawnOvf(init ? rnd(0.1, 0.9) : 0);
  else if (r < 0.42) a = spawnOvf(init ? rnd(0.1, 0.9) : 0);
  else if (r < 0.64) a = spawnArr(init ? rnd(0.1, 0.75) : 0);
  else if (r < 0.82) a = spawnDep(init ? rnd(0.03, 0.6) : 0);
  else if (r < 0.86) a = spawnDom(init ? rnd(0.1, 0.8) : 0);
  else if (r < 0.975) a = spawnGA(init ? rnd(0.1, 0.8) : 0);
  else if (!a) a = spawnRega(init ? rnd(0.1, 0.8) : 0);
  S.ac.push(a);
  if (init) backfill(a);
  return a;
}

/* ---------- foreign military aircraft (brink of war) ---------- */
let trackNo = 4700;
function borderStart(minOut, maxOut) {
  // a point just outside the Swiss border, in a random direction
  for (let k = 0; k < 80; k++) {
    const b = rnd(0, 360);
    let d = 8;
    while (d < 140 && inCH(fixAt({ x: 0, y: 0 }, b, d))) d += 2;
    const p = fixAt({ x: 0, y: 0 }, b, d + rnd(minOut, maxOut));
    if (!inCH(p)) return p;
  }
  return fixAt({ x: 0, y: 0 }, rnd(0, 360), 90);
}
function spawnEnemy(kind) {
  const n = ++trackNo + ri(0, 9);
  const a = {
    id: uid++,
    kind: 'mil',
    enemy: kind,
    cs: `TN${n}`,
    tel: `track ${n}`,
    airline: null,
    reg: 'no national markings',
    sqk: 'none',
    trail: [],
    vs: 0,
    comms: [],
    hidden: true,
    noPlan: true,
    off: true,
    orig: 'unknown',
    dest: 'unknown',
    plan: null,
  };
  if (kind === 'enemyProbe') {
    let st, inP;
    for (let k = 0; k < 40; k++) {
      st = borderStart(4, 9);
      inP = fixAt(st, brg(st, { x: 0, y: 0 }) + rnd(-25, 25), rnd(24, 36));
      if (inCH(inP)) break;
    }
    let p2;
    for (let k = 0; k < 30; k++) {
      p2 = fixAt(inP, (brg(inP, { x: 0, y: 0 }) + pick([-1, 1]) * rnd(60, 110) + 360) % 360, rnd(22, 32));
      if (inCH(p2)) break;
    }
    let out;
    for (let k = 0; k < 30; k++) {
      out = fixAt(p2, (brg(p2, st) + rnd(-40, 40) + 360) % 360, rnd(50, 65));
      if (!inCH(out)) break;
    }
    Object.assign(a, {
      type: 'FGTR',
      pax: 2,
      route: [st, { x: inP.x, y: inP.y, name: '' }, { x: p2.x, y: p2.y, name: '' }, { x: out.x, y: out.y, name: '' }],
      wp: 1,
      mode: 'route',
      cruise: ri(26, 34) * 1000,
      cspd: rnd(430, 470),
      home: st,
    });
  } else if (kind === 'enemyRecon') {
    const st = borderStart(2, 5),
      pool = [
        ...MILT,
        ...GBAD.map(g => ({
          ...g,
          name: g.name.replace('Ground air defence', 'Air defence site'),
          short: g.name.split(' ').pop(),
          area: 'an air defence site',
          r: 2,
          mil: true,
        })),
        ...ZONES.filter(z => !z.city),
      ];
    const near = pool
      .map(z => ({ z, d: dist(st, z) }))
      .filter(o => o.d < 75)
      .sort((p, q) => p.d - q.d)
      .slice(0, 3);
    const tgt = near.length ? pick(near).z : pool.reduce((m, z) => (dist(st, z) < dist(st, m) ? z : m), pool[0]);
    let out;
    for (let k = 0; k < 30; k++) {
      out = fixAt(tgt, (brg(st, tgt) + rnd(-50, 50) + 360) % 360, rnd(45, 60));
      if (!inCH(out)) break;
    }
    Object.assign(a, {
      type: 'UAV',
      pax: 0,
      route: [st, { x: tgt.x, y: tgt.y, name: tgt.short }, { x: out.x, y: out.y, name: '' }],
      wp: 1,
      mode: 'route',
      cruise: ri(12, 17) * 1000,
      cspd: rnd(150, 175),
      home: st,
      tgtZone: tgt,
    });
  } else {
    const pool = [...MILT, ...ZONES];
    let tgt, st;
    for (let k = 0; k < 60; k++) {
      tgt = pick(pool);
      st = fixAt(tgt, rnd(0, 360), rnd(34, 44));
      if (!inCH(st)) break;
    }
    Object.assign(a, {
      type: 'FGTB',
      pax: 1,
      route: [st, tgt],
      wp: 1,
      mode: 'target',
      tgt,
      cruise: ri(45, 70) * 100,
      cspd: rnd(500, 540),
      home: st,
      tgtZone: tgt,
    });
  }
  const st = a.route[0];
  a.x = st.x;
  a.y = st.y;
  a.hdg = brg(st, a.mode === 'target' ? a.tgt : a.route[1]);
  a.alt = a.cruise;
  a.gs = a.cspd;
  return a;
}
