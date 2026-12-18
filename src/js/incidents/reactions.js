/* ---------- opponents who react: what a hijacker, a strike aircraft, a drone or an intruder does about you ---------- */
// each reaction is a roll; tests can fix the outcome through window.__force (never set in the game itself).
// The tutorial teaches the plain ladder, so nobody reacts there.
const roll = (tag, p) =>
  S.tut ? false : window.__force && tag in window.__force ? window.__force[tag] : Math.random() < p;
// a new target for a contact that changes its mind: another protected area or site, not too close and not too far
function retarget(I, pool, lo, hi) {
  const a = I.ac,
    old = I.zone;
  const c = pool.filter(z => z !== old && evKey(z) !== evKey(old) && dist(a, z) > lo && dist(a, z) < hi);
  if (!c.length) return null;
  const z = c.reduce((m, x) => (Math.abs(adiff(a.hdg, brg(a, x))) < Math.abs(adiff(a.hdg, brg(a, m))) ? x : m), c[0]);
  I.zone = z;
  I.switched = old;
  I.siren = false;
  a.tgt = z;
  a.tgtZone = z;
  a.mode = 'target';
  return z;
}
const citiesAsZones = () => ZONES.filter(z => z.city);
// called once the pair is alongside: some opponents react to being intercepted
function reactOnIntercept(I, f) {
  const k = I.kind,
    a = I.ac;
  if (k === 'hijackHostile') {
    const r = Math.random();
    I.react = S.tut
      ? 'none'
      : (window.__force && window.__force.react) || (r < 0.35 ? 'dive' : r < 0.7 ? 'switch' : 'none');
    if (I.react === 'dive')
      later(rnd(8, 14), () => {
        if (I.done || I.feint) return;
        a.cruise = Math.max(3200, (I.zone.elev || 1500) + 1800);
        a.fast = true;
        a.cspd = Math.max(a.cspd, 360);
        mil(f, `He is diving! Going low and fast toward ${I.zone.short}. We are staying with him.`);
        act(`Seeing the fighters, the hijacker dived to low level and sped up toward ${I.zone.short}.`);
        buildInc();
      });
    else if (I.react === 'switch')
      later(rnd(10, 18), () => {
        if (I.done || I.feint) return;
        const z = retarget(I, [...citiesAsZones(), ...ZONES.filter(x => !x.city)], 20, 70);
        if (!z) return;
        mil(f, `He is turning! New heading ${h3(brg(a, z))} — now on a line for ${z.short}.`);
        act(`The hijacker turned away from ${I.switched.short} and is now heading for ${z.short}.`);
        log('sur', 'Air surveillance', `${a.cs} changed course: now on a line for ${z.name}.`, true);
        buildInc();
      });
  } else if (k === 'hijackNeg' && roll('demand', 0.45))
    later(rnd(8, 14), () => {
      if (I.done || I.demand) return;
      I.demand = 'open';
      I.demandAt = S.t;
      (I.heard || (I.heard = [])).push('fighters move away or the passengers pay');
      xmit(a, `${a.tel} (another voice)`, 'Your fighters — move them away, now! Or the passengers pay for it.', 'ac', {
        ops: true,
      });
      act('The hijackers demanded that the fighters move away.');
      sfx.rwr();
      buildInc();
    });
  else if (k === 'enemyStrike' && roll('strikeSwitch', 0.4))
    later(rnd(6, 10), () => {
      if (I.done || I.bombed) return;
      const z = retarget(I, [...MILT, ...ZONES], 12, 45);
      if (!z) return;
      mil(f, `He is breaking off — new heading ${h3(brg(a, z))}. Looks like he is going for ${z.short} instead!`);
      act(`The attacker switched targets: now heading for ${z.short}.`);
      buildInc();
    });
  else if (k === 'enemyRecon' && roll('hide', 0.6)) {
    const near = CITIES.reduce((m, c) => (dist(a, c) < dist(a, m) ? c : m)),
      city = { ...near, short: near.name };
    if (dist(a, city) < 45)
      later(rnd(5, 9), () => {
        if (I.done) return;
        I.hide = { city, route: a.route, wp: a.wp };
        a.mode = 'target';
        a.tgt = city;
        mil(f, `The drone is turning toward ${city.name}. Looks like it wants to hang over the town.`);
        act(`The drone turned toward ${city.name} — shooting it down there would put people at risk.`);
        buildInc();
      });
  }
}
// intercept signals: a hostile hijacker may only pretend to comply
function feint(I, f) {
  const a = I.ac,
    apt = [APT.LSZH, APT.LSGG, APT.LSZB].reduce((m, p) => (dist(a, p) < dist(a, m) ? p : m));
  I.sig = 2;
  I.feint = S.t + rnd(50, 90);
  I.feintTo = apt;
  a.mode = 'follow';
  a.apt = apt;
  a.route = [fixAt(apt, apt.app, 12, `${apt.id} final`), apt];
  a.wp = 0;
  mil(f, `Aircraft rocks wings — complying. Turning toward ${apt.name}.`);
  act(`The aircraft rocked wings and turned toward ${apt.name}.`);
  sfx.chime();
}
function stepFeint(I) {
  if (!I.feint || I.feintDone || S.t < I.feint) return;
  I.feintDone = true;
  const a = I.ac,
    f = I.f;
  I.sig = -1;
  a.escorted = false;
  a.apt = null;
  a.mode = 'target';
  a.tgt = I.zone;
  a.cruise = Math.min(a.cruise, 12000);
  if (f && !f.gone) mil(f, `He is breaking away! Turning hard back toward ${I.zone.short} — it was a trick.`);
  act(`It was a trick: the aircraft broke away and turned back toward ${I.zone.short}.`);
  log('sur', 'Air surveillance', `${a.cs} has left the escort and is heading for ${I.zone.name} again.`, true);
  sfx.alarm();
  buildInc();
}
// the hijackers want the fighters gone: fall back and lose signals and flares, or stay and risk the passengers
function demand(choice) {
  const I = I_();
  if (!I || !I.demand || I.done) return;
  const f = I.f,
    a = I.ac;
  if (choice === 'back' && I.demand === 'open') {
    I.demand = 'back';
    if (f) f.far = true;
    xmit(a, 'Operations', `${f ? f.pair.cs : 'Pair'}, fall back to three miles, keep them in sight.`, 'aoc', {
      ops: true,
    });
    if (f) mil(f, 'Falling back to three miles. We still have them on radar.');
    act('Ordered the fighters to fall back to three miles.');
  } else if (choice === 'stay' && I.demand === 'open') {
    I.demand = 'stay';
    act('Kept the fighters alongside despite the demand.');
    later(rnd(18, 28), () => demandAnswer(I, 0.5));
  } else if (choice === 'close' && I.demand === 'back') {
    I.demand = 'stay';
    if (f) f.far = false;
    if (f) mil(f, 'Closing in again.');
    act('Ordered the fighters to close in again.');
    later(rnd(15, 24), () => demandAnswer(I, 0.35));
  }
  buildInc();
}
function demandAnswer(I, risk) {
  if (I.done || I.demand !== 'stay' || I.demandDone) return;
  I.demandDone = true;
  const a = I.ac;
  if (roll('hostage', risk)) {
    I.hostage = true;
    xmit(a, `${a.tel} (another voice)`, 'We warned you! [screaming in the cabin]', 'ac', { ops: true });
    act('The fighters stayed close and the hijackers turned on the passengers.');
    sfx.denied();
  } else {
    xmit(a, `${a.tel} (open microphone)`, '[shouting dies down — “…sit down… sit down…”]', 'ac', { ops: true });
    act('The hijackers did not carry out their threat.');
  }
  buildInc();
}
// an intruder that was shown the way out may turn at the border and come back somewhere else
function probeReturn(I) {
  if (I.kind !== 'enemyProbe' || I.back || I.sig !== 2 || S.t - I.outAt < 20) return false;
  I.back = true;
  if (!roll('probeBack', 0.5)) return false;
  const a = I.ac,
    side = (brg({ x: 0, y: 0 }, a) + pick([-1, 1]) * rnd(35, 55) + 360) % 360;
  let p = fixAt({ x: 0, y: 0 }, side, 70);
  for (let k = 0; k < 20 && inCH(p); k++) p = fixAt({ x: 0, y: 0 }, side, 70 + k * 6);
  const tgt = MILT.reduce((m, z) => (dist(p, z) < dist(p, m) ? z : m), MILT[0]);
  let out;
  for (let k = 0; k < 30; k++) {
    out = fixAt(tgt, (brg(p, tgt) + rnd(-40, 40) + 360) % 360, rnd(45, 60));
    if (!inCH(out)) break;
  }
  a.route = [
    { x: p.x, y: p.y, name: '' },
    { x: tgt.x, y: tgt.y, name: tgt.short },
    { x: out.x, y: out.y, name: '' },
  ];
  a.wp = 0;
  a.mode = 'route';
  a.home = p;
  I.zone = tgt;
  I.sig = 0;
  I.flr = 0;
  I.outAt = 0;
  I.backFire = roll('probeFire', 0.4);
  log(
    'sur',
    'Air surveillance',
    `The two fighters turned at the border and are running along it. They are coming back in, now toward ${tgt.name}.`,
    true,
  );
  act(`The intruders turned at the border and came back, heading for ${tgt.short}.`);
  sfx.alarm();
  buildInc();
  return true;
}
// every tick, for each open case
function watchReactions(I) {
  const a = I.ac;
  stepFeint(I);
  if (I.demand === 'open' && S.t - I.demandAt > 40) {
    I.demand = 'stay';
    act('No answer to the demand: the fighters stayed alongside.');
    later(rnd(5, 12), () => demandAnswer(I, 0.5));
  }
  if (I.hide) {
    const h = I.hide;
    if (!h.until && dist(a, h.city) < 2.5) {
      h.until = S.t + rnd(150, 240);
      a.mode = 'hdg';
      log('sur', 'Air surveillance', `The drone is circling over ${h.city.name}.`, true);
    }
    if (h.until && S.t < h.until) a.holdHdg = (a.hdg + 30) % 360;
    else if (h.until && S.t >= h.until) {
      a.mode = 'route';
      a.route = h.route;
      a.wp = Math.min(h.wp, h.route.length - 1);
      I.hide = null;
      if (I.f && !I.f.gone) mil(I.f, `The drone is leaving ${h.city.name} and heading on.`);
      act(`The drone left ${h.city.name}.`);
    }
  }
  if (I.back && I.backFire && !I.attacked && I.f && I.f.state === 'escort' && inCH(a) && dist(a, I.zone) < 30) {
    I.attacked = true;
    sfx.rwr();
    mil(I.f, 'Missile launch, missile launch! Defending — flares, flares! …It missed us. They fired at us!');
    act('The intruders fired a missile at the Swiss pair: a hostile act.');
    log('sur', 'Air surveillance', 'Missile launch from the intruders against the Swiss pair. No hit.', true);
    buildInc();
  }
}
// a strike pilot can defeat a missile with flares and a hard turn: then you get another shot
function missileMissed(m, t) {
  const J = incOf(t);
  if (!J || J.kind !== 'enemyStrike' || m.rolled) return false;
  m.rolled = true;
  if (!roll('miss', m.src === 'g' ? 0.3 : 0.25)) return false;
  t.jink = S.t + 15;
  withInc(J, () => {
    J.fired = null;
    J.misses = (J.misses || 0) + 1;
    log(
      'mil',
      m.src === 'g' ? 'Ground air defence' : J.f ? J.f.pair.cs : 'Operations',
      'Missile missed! The target dumped flares and broke hard.',
      true,
    );
    act('The missile missed — the attacker evaded it. Another shot is possible.');
    buildInc();
  });
  return true;
}
