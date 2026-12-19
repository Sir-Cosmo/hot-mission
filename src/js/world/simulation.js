/* ---------- simulation ---------- */
function stepAc(a, dt) {
  if (a.kind === 'bal' || a.kind === 'prim') {
    if (a.kind === 'bal') {
      a.alt += (1000 / 60) * dt;
      a.vs = 1000;
      if (a.alt > 62000 && !a.inc) a.done = true;
    } else if (a.beh === 'circle') a.hdg = (a.hdg + a.turn * dt + 360) % 360;
    else if (a.beh === 'drift') {
      a.hdg = a.holdHdg;
      a.alt = Math.max(2500, a.alt - (200 / 60) * dt);
    } else {
      if (S.t >= (a.nextJ || 0)) {
        a.nextJ = S.t + rnd(8, 16);
        a.holdHdg = (a.holdHdg + rnd(-120, 120) + 360) % 360;
        a.gs = rnd(5, 45);
      }
      a.hdg = (a.hdg + clamp(adiff(a.hdg, a.holdHdg), -6 * dt, 6 * dt) + 360) % 360;
    }
    if (
      a.kind !== 'bal' &&
      a.beh !== 'clutter' &&
      a.holdHdg != null &&
      a.beh === 'circle' &&
      S.card &&
      S.card.c &&
      dist(a, S.card.c) > 7
    )
      a.hdg = (a.hdg + clamp(adiff(a.hdg, brg(a, S.card.c)), -3 * dt, 3 * dt) + 360) % 360;
    if (a.kind === 'bal') a.hdg = a.holdHdg;
    const m = (a.gs * dt) / 3600;
    a.x += m * Math.sin(a.hdg * D2R);
    a.y += m * Math.cos(a.hdg * D2R);
    if ((a.tr = (a.tr || 0) + dt) > 6) {
      a.tr = 0;
      a.trail.push({ x: a.x, y: a.y });
      if (a.trail.length > 9) a.trail.shift();
    }
    if (Math.hypot(a.x, a.y) > R_EDGE + 12) a.done = true;
    return;
  }
  let tp = null;
  if (a.mode === 'route' || a.mode === 'follow') tp = a.route[a.wp];
  else if (a.mode === 'target') tp = a.tgt;
  let want = a.mode === 'hdg' ? a.holdHdg : tp ? brg(a, tp) : a.hdg;
  // an attacker that just defeated a missile turns hard left and right for a few seconds
  if (a.jink > S.t) want = (want + Math.sin(S.t * 0.8) * 45 + 360) % 360;
  const rate = (a.kind === 'ga' ? 5 : 3) * dt,
    d = adiff(a.hdg, want);
  a.hdg = (a.hdg + clamp(d, -rate, rate) + 360) % 360;
  let ta = a.cruise;
  if ((a.kind === 'arr' && a.mode === 'route') || a.mode === 'follow')
    ta = Math.min(a.cruise, (a.apt ? a.apt.elev : 1400) + 318 * remDist(a));
  if (a.kind === 'ga' && a.mode === 'route' && a.wp === a.route.length - 1)
    ta = Math.min(a.cruise, (a.apt.elev || 1500) + 250 * remDist(a));
  if (a.mode === 'target' && a.kind !== 'ga' && a.kind !== 'mil') {
    const dd = dist(a, a.tgt);
    if (dd < 40) ta = Math.min(a.cruise, 2600 + (dd / 40) * (a.cruise - 2600));
  }
  if (a.mode === 'target' && a.kind === 'mil') {
    const dd = dist(a, a.tgt);
    if (dd < 12) ta = Math.min(a.cruise, 1500 + dd * 250);
  }
  const vmax = (a.kind === 'ga' ? 800 : 2600) / 60,
    da = clamp(ta - a.alt, -vmax * dt, vmax * dt);
  a.alt += da;
  a.vs = a.vs * 0.9 + (da / dt) * 60 * 0.1;
  let ts = a.cspd;
  if (a.kind !== 'ga' && a.kind !== 'mil') {
    if (a.alt < 10000 && !a.fast) ts = Math.min(ts, 250);
    if (((a.kind === 'arr' && a.mode === 'route') || a.mode === 'follow') && remDist(a) < 14) ts = Math.min(ts, 165);
    if (a.mode === 'target' && dist(a, a.tgt) < 30) ts = Math.min(ts, 330);
  }
  a.gs += clamp(ts - a.gs, -2.2 * dt, 3 * dt);
  const m = (a.gs * dt) / 3600;
  a.x += m * Math.sin(a.hdg * D2R);
  a.y += m * Math.cos(a.hdg * D2R);
  if ((a.mode === 'route' || a.mode === 'follow') && tp && dist(a, tp) < Math.max(1.3, (a.gs / 3600) * 5)) {
    a.wp++;
    if (a.wp >= a.route.length) a.done = true;
  }
  if ((a.tr = (a.tr || 0) + dt) > 6) {
    a.tr = 0;
    a.trail.push({ x: a.x, y: a.y });
    if (a.trail.length > 9) a.trail.shift();
    if (!wxAvoid(a)) talk(a);
  }
  if (Math.hypot(a.x, a.y) > R_EDGE + 12) a.done = true;
}
function lead(f, t) {
  const v = t.gs / 3600,
    dd = dist(f, t),
    tti = (dd / Math.max(200, f.gs)) * 3600 * 0.8;
  return { x: t.x + v * tti * Math.sin(t.hdg * D2R), y: t.y + v * tti * Math.cos(t.hdg * D2R) };
}
function stepF(f, dt) {
  if (f.state === 'launch') {
    const fr = (S.t - f.t0) / f.pair.delay;
    for (const st of f.stages)
      if (!st.done && fr >= st.at) {
        st.done = true;
        st.fn();
      }
    if (S.t >= f.launchAt) {
      f.state = f.tgt ? 'dash' : f.cap ? 'cap' : 'rtb';
      f.airT = S.t;
      f.gs = 180;
      f.alt = f.pair.base.elev;
      f.hdg = f.tgt ? brg(f, f.tgt) : (f.hdg + 180) % 360;
      S.fx.push({ type: 'up', x: f.x, y: f.y, t: S.t, life: 8, rt: performance.now() });
      if (S.cam && S.cam.f === f) camShow('air', f);
      mil(f, `Airborne, two jets. Climbing angels ${Math.max(10, Math.round((f.tgt ? f.tgt.alt : 20000) / 1000))}.`);
      sfx.jet();
    }
    return;
  }
  if (f.state === 'escort' && f.border && f.tgt && !f.tgt.gone && !inCH(f.tgt)) {
    f.outT = (f.outT || 0) + dt;
    if (f.outT > 20) {
      mil(f, `Tally two ${f.border} joining — they have the target. ${f.pair.cs} returning to base.`);
      f.state = 'rtb';
      f.tgt = null;
      f.border = null;
    }
  }
  const t = f.tgt;
  if (f.state !== 'cap')
    f.fuel = Math.max(
      0,
      f.fuel -
        dt * (f.state === 'dash' && f.gs > 600 ? 0.032 : f.state === 'dash' ? 0.018 : 0.009) * fType(f.pair).fuel,
    );
  if (f.fuel < 32 && !f.joker && f.state !== 'rtb' && f.state !== 'cap') {
    f.joker = true;
    mil(f, 'Joker fuel.');
  }
  if (f.fuel < 18 && !f.bingo && f.state !== 'rtb') {
    f.bingo = true;
    f.state = 'rtb';
    mil(f, 'Bingo fuel. Returning to base.');
  }
  if (f.state === 'dash' && t && !t.gone) {
    const aim = lead(f, t),
      want = brg(f, aim),
      d = adiff(f.hdg, want);
    f.hdg = (f.hdg + clamp(d, -9 * dt, 9 * dt) + 360) % 360;
    const dd = dist(f, t);
    f.gs += clamp((dd < 6 ? t.gs + 120 : DASH(f.sup, f.pair)) - f.gs, -25 * dt, 18 * dt);
    f.alt += clamp(t.alt + 300 - f.alt, -450 * dt, 450 * dt);
    if (f.sup && f.gs > 600 && f.alt < 36000) {
      const pl = placeDesc(f);
      if ((pl.pop === 'city' || pl.pop === 'suburb') && !f.booms.has(pl.city)) {
        f.booms.add(pl.city);
        log('bad', 'Police', `Sonic boom reported ${pl.txt}.`, true);
        trust(
          -5,
          'Sonic boom over a town',
          pick([
            `Sonic boom rattles windows ${pl.txt}`,
            `Loud bang ${pl.txt} — Air Force confirms a supersonic flight`,
          ]),
        );
        sfx.sonic();
        act(`Sonic boom heard ${pl.txt}.`);
      }
    }
    const I = S.inc,
      mine = I && !I.done && I.ac === t,
      hostile = t.kind === 'mil',
      cs = f.pair.cs;
    if (mine && !f.c1 && S.t - (f.airT || f.t0 || 0) > 12) {
      f.c1 = true;
      const b = h3(brg(f, t)),
        card = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][
          Math.round(t.hdg / 45) % 8
        ];
      xmit(
        t,
        'Operations',
        `${cs}, Operations, picture: single group, bearing ${b}, ${Math.round(dd)} miles, ${flTxt(t.alt)}, tracking ${card}, ${hostile ? 'hostile pattern' : 'unknown'}.`,
        'aoc',
        { ops: true },
      );
      later(3, () => {
        if (!f.gone && f.state === 'dash') mil(f, `${cs}, copy single group${f.sup ? ', going supersonic' : ''}.`);
      });
    }
    if (mine && !f.c2 && dd < 32 && dd > 10) {
      f.c2 = true;
      mil(
        f,
        `${cs}, contact, bearing ${h3(brg(f, t))}, ${Math.round(dd)} miles, ${flTxt(t.alt)}, ${Math.abs(adiff(t.hdg, brg(t, f))) < 60 ? 'hot' : 'cold'}. Judy.`,
      );
    }
    if (mine && !f.c3 && dd < 7 && dd > 2.4) {
      f.c3 = true;
      mil(f, pick([`${cs}, visual. Closing for identification.`, `${cs}, eyes on. Moving in for a look.`]));
    }
    if (dd < 2.2 && Math.abs(t.alt - f.alt) < 1500) {
      f.state = 'escort';
      f.nextStat = S.t + rnd(90, 120);
      onIntercept(f);
    }
  } else if (
    f.state === 'escort' &&
    t &&
    !t.gone &&
    f.after &&
    (() => {
      // escort after the case: finish it — on short final, at the border, or once Swiss Radar has it for good
      const ap = t.mode === 'follow' && t.apt ? t.apt : null,
        fin = ap && dist(t, ap) < 5 && t.alt < (ap.elev || 1500) + 3000,
        out = !inCH(t),
        long = !ap && S.t - f.afterT > 720;
      if (!(fin || out || long)) return false;
      mil(
        f,
        fin
          ? `${f.pair.cs}, ${t.hidden ? 'target' : t.cs} is on short final at ${ap.name}. Escort complete, returning to base.`
          : out
            ? `${f.pair.cs}, ${t.hidden ? 'target' : t.cs} has left Swiss airspace. Escort complete, returning to base.`
            : `${f.pair.cs}, Swiss Radar has ${t.cs} under control. Escort complete, returning to base.`,
      );
      f.after = false;
      f.tgt = null;
      f.state = 'rtb';
      return true;
    })()
  ) {
    // the escort ended: the check above already sent the pair home
  } else if (f.state === 'escort' && t && !t.gone) {
    const I = S.inc;
    if (I && !I.done && I.ac === t && S.t >= (f.nextStat || 0) && !I.pending) {
      f.nextStat = S.t + rnd(100, 140);
      const rem =
        {
          hypoxia: 'No change in the cockpit.',
          radiofail: 'Crew is waving, still on their flight plan.',
          enemyProbe: 'They are holding formation.',
          enemyRecon: 'Camera turret is tracking the ground.',
          hijackNeg: 'Curtains closed in the cockpit.',
          hijackHostile: 'No reaction to us.',
          state: 'Crew is ignoring us.',
          ga: 'Pilot keeps looking at his map.',
        }[I.kind] || '';
      mil(
        f,
        `${f.pair.cs}, still alongside. Target ${flTxt(t.alt)}, heading ${h3(t.hdg)}, ${nearTown(t)}.${rem ? ' ' + rem : ''}`,
      );
    }
    if (f.far && !incOf(t)) f.far = false;
    // alongside, or three miles behind when told to hold back
    const back = f.far ? 3 : 0.6;
    const off = {
      x: t.x - back * Math.sin(t.hdg * D2R) + 0.45 * Math.cos(t.hdg * D2R),
      y: t.y - back * Math.cos(t.hdg * D2R) - 0.45 * Math.sin(t.hdg * D2R),
    };
    const k = Math.min(1, dt * 0.9);
    f.x += (off.x - f.x) * k;
    f.y += (off.y - f.y) * k;
    f.alt += (t.alt + 300 - f.alt) * k;
    f.hdg = t.hdg;
    f.gs = t.gs;
    return;
  } else if (f.state === 'cap') {
    // racetrack orbit around the patrol point
    const dc = dist(f, f.cap);
    const want = dc > 5 ? brg(f, f.cap) : (f.hdg + 90) % 360,
      d = adiff(f.hdg, want);
    f.hdg = (f.hdg + clamp(d, -2.2 * dt, 2.2 * dt) + 360) % 360;
    f.gs += clamp(380 - f.gs, -15 * dt, 10 * dt);
    f.alt += clamp(26000 - f.alt, -150 * dt, 150 * dt);
    f.fuel = Math.max(0, f.fuel - dt * 0.0035);
    if (f.fuel < 35 && !f.bingo) {
      f.bingo = true;
      f.state = 'rtb';
      mil(f, 'Off station, fuel. Returning to base — the next pair will relieve us.');
    } else if (f.capUntil && S.t > f.capUntil) {
      f.capUntil = 0;
      f.cap = null;
      f.state = 'rtb';
      mil(f, `${f.pair.cs}, patrol complete. Returning to ${f.pair.base.name}.`);
    }
  } else if (f.state !== 'rtb') {
    if (f.after && t && t.gone) mil(f, `${f.pair.cs}, ${t.cs} is down safely. Escort complete, returning to base.`);
    f.after = false;
    f.state = 'rtb';
  }
  if (f.state === 'rtb') {
    const b = f.pair.base,
      want = brg(f, b),
      d = adiff(f.hdg, want);
    f.hdg = (f.hdg + clamp(d, -6 * dt, 6 * dt) + 360) % 360;
    f.gs += clamp(420 - f.gs, -15 * dt, 10 * dt);
    f.alt += clamp(b.elev + 3000 - f.alt, -200 * dt, 200 * dt);
    if (dist(f, b) < 2) {
      f.gone = true;
      f.pair.state = 'turn';
      f.pair.rearm = !armsFull(f.pair);
      f.pair.readyAt = S.t + 120 + (f.pair.rearm ? REARM : 0);
      log(
        'sys',
        'Operations',
        `${f.pair.cs} landed at ${b.name}, ${f.pair.rearm ? 'refuelling and loading new missiles' : 'refuelling'}.`,
        true,
      );
    }
  }
  const m = (f.gs * dt) / 3600;
  f.x += m * Math.sin(f.hdg * D2R);
  f.y += m * Math.cos(f.hdg * D2R);
  if ((f.tr = (f.tr || 0) + dt) > 4) {
    f.tr = 0;
    f.trail.push({ x: f.x, y: f.y });
    if (f.trail.length > 9) f.trail.shift();
  }
}
const mil = (f, txt) => xmit(f.tgt && !f.tgt.gone ? f.tgt : null, f.pair.cs, txt, 'mil', { ops: true });
function stepM(m, dt) {
  const t = m.tgt;
  if (!t || t.gone) {
    m.gone = true;
    return;
  }
  const d = dist(m, t),
    mv = (m.spd * dt) / 3600;
  if ((m.tr = (m.tr || 0) + dt) >= 0.25 && m.trail) {
    m.tr = 0;
    m.trail.push({ x: m.x, y: m.y });
    if (m.trail.length > 24) m.trail.shift();
  }
  if (d <= mv + 0.15) {
    m.gone = true;
    if (!missileMissed(m, t)) {
      m.res = 'hit';
      hit(t);
    } else {
      m.res = 'miss';
      S.fx.push({ type: 'miss', x: t.x, y: t.y, t: S.t, life: 12, rt: performance.now() });
    }
    return;
  }
  m.x += ((t.x - m.x) / d) * mv;
  m.y += ((t.y - m.y) / d) * mv;
  m.alt += (t.alt - m.alt) * Math.min(1, dt * 2);
}
function update(dt) {
  S.t += dt;
  for (const e of S.events.slice())
    if (S.t >= e.t) {
      S.events.splice(S.events.indexOf(e), 1);
      if (e.inc && S.incs.includes(e.inc)) withInc(e.inc, e.fn);
      else e.fn();
    }
  for (const a of S.ac) stepAc(a, dt);
  for (const f of S.fighters) {
    const J = incOf(f.tgt);
    if (J) withInc(J, () => stepF(f, dt));
    else stepF(f, dt);
  }
  for (const m of S.missiles) stepM(m, dt);
  for (const p of PAIRS)
    if (p.state === 'turn' && S.t >= p.readyAt) {
      p.state = 'ready';
      p.arms = null;
      log(
        'sys',
        'Operations',
        `${p.cs} back on alert at ${p.base.name}${p.rearm ? `, fully armed: ${armsTxt(p)}` : ''}.`,
        true,
      );
      p.rearm = false;
    }
  for (const J of openIncs()) withInc(J, () => watchIncident(J));
  for (const a of S.ac)
    if (a.done && !a.gone) {
      const J = incOf(a);
      if (J) withInc(J, () => endOfRoute(J));
      a.gone = true;
    }
  S.ac = S.ac.filter(a => !a.gone);
  S.fighters = S.fighters.filter(f => !f.gone);
  S.missiles = S.missiles.filter(m => !m.gone);
  S.fx = S.fx.filter(x => S.t - x.t < (x.life || 20));
  if (S.t >= S.nextSpawn && S.ac.filter(a => !a.inc).length < trafficCap()) {
    spawn(false);
    S.nextSpawn = S.t + rnd(5, 12);
  }
  if (G.story) stReadiness();
  stepEvac();
  if (
    openIncs().length < (S.tut ? 1 : LEVELS[G.lvl].most) &&
    S.t >= S.nextInc &&
    !(G.story && S.incN >= ST.plan.quota)
  ) {
    startIncident(nextKind());
    if (G.story) stHud();
  }
  if (S.wx.length) stepWx(dt);
  if (S.run && !S.relieved) cardTick();
  if (S.nextAmb && S.t >= S.nextAmb) {
    const war = G.lvl === 'war';
    S.nextAmb = S.t + (war ? rnd(140, 240) : G.lvl === 'tense' ? rnd(380, 620) : rnd(600, 900));
    if ((war || !openIncs().length) && !S.call) ambientOps(war);
  }
}

function ambientOps(war) {
  const cap = S.fighters.find(f => f.state === 'cap'),
    c = pick(['France', 'Germany', 'Italy', 'Austria']);
  const L = war
    ? [
        ['sur', 'Air surveillance', `Increased military air activity beyond the border with ${c}.`],
        ['aoc', 'Operations', 'All stations, Operations: alert state unchanged. Readiness check in ten minutes.'],
        ['sur', 'Air surveillance', 'Two more airlines have filed reroutes around Swiss airspace.'],
        ['mil', 'Ground air defence Payerne', 'Radar up, missiles ready.'],
        [
          'sur',
          'Air surveillance',
          `A slow contact near the ${c} border has faded. Probably a weather balloon. No action.`,
        ],
        ['aoc', 'Operations', 'VIPER 23, crews to the shelters, stand by.'],
        ['sur', 'Air surveillance', 'GPS jamming reported by airliners near the eastern border.'],
        ...(cap
          ? [['mil', cap.pair.cs, `${cap.pair.cs}, on station, angels ${Math.round(cap.alt / 1000)}, picture clean.`]]
          : []),
      ]
    : [
        ['aoc', 'Operations', 'VIPER 21, alert crew check complete.'],
        ['aoc', 'Operations', 'Weather update: good visibility over the Mittelland, cloud building over the Alps.'],
        ['sur', 'Air surveillance', 'Military training area over the Bernese Oberland is active for the next hour.'],
        ['aoc', 'Operations', 'Swiss Radar reports heavy traffic over Geneva for the next hour.'],
      ];
  const [cls, who, txt] = pick(L);
  log(cls, who, txt, true);
}
