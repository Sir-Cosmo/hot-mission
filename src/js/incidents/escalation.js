/* ---------- intercept and escalation ---------- */
function onIntercept(f) {
  if (f.task) {
    taskDone(f);
    return;
  }
  const I = I_();
  if (!I || f.tgt !== I.ac) return;
  const a = I.ac,
    k = I.kind;
  I.icpt = 1;
  I.shadow = true;
  a.hidden = false;
  const T = TYPES[a.type][0];
  const obs = {
    wrongfreq: 'crew alert, they have seen us and are waving',
    radiofail: 'crew alert, pointing at their headsets, looks like a radio failure',
    ga: 'pilot alone, looks startled',
    state: 'foreign state markings, two crew in the cockpit',
    hypoxia: 'no movement in the cockpit, both pilots slumped, oxygen masks hanging in the cabin',
    hijackNeg: 'three people in the cockpit, one not in uniform, the captain looks under pressure',
    hijackHostile: 'someone not in uniform in the captain’s seat, no reaction to us',
    faSquawk: 'crew alert and relaxed, the first officer gives a thumbs-up',
    faLate: 'crew alert, they look surprised to see us',
    faWeather: 'crew alert, flying around a storm cell',
    faGlider: 'a glider — the pilot waves, no engine, no transponder',
    faBalloon: 'a weather balloon with a radiosonde hanging below it',
    faStateOK: `${a.statecl ? a.statecl.air : 'foreign air force'} markings, crew waving`,
    enemyProbe: 'two fighters in close formation, air-to-air missiles under the wings, no national markings',
    enemyRecon: 'unmanned, long straight wings, camera turret under the nose, no markings',
    enemyStrike: 'single fighter, low and fast, two bombs and a targeting pod under the wings',
  }[k];
  I.vid = obs;
  I.vidBy = f.pair.cs;
  const r =
    k === 'faBalloon' || k === 'faGlider'
      ? `Tally one. ${cap(obs)}.`
      : k === 'faStateOK'
        ? `Tally one. ${T}, ${a.reg}. ${cap(obs)}.`
        : isEnemy(k)
          ? `${k === 'enemyProbe' ? 'Tally two' : 'Tally one'}. ${cap(obs)}.${k === 'enemyStrike' ? ' It is a strike aircraft!' : k === 'enemyRecon' ? ' It is a drone.' : ''}`
          : `Tally one. ${T}${k === 'state' ? '' : `, registration ${a.reg}`}. ${cap(obs)}.`;
  mil(f, r);
  act(`${f.pair.cs} intercepted: ${r}`);
  sfx.chime();
  camShow('icpt', f, { ac: a });
  if (isFA(k))
    later(rnd(10, 16), () => {
      if (I.done) return;
      if (['faSquawk', 'faLate', 'faWeather'].includes(k)) {
        I.answered = true;
        if (k === 'faSquawk' && a.realSqk) a.sqk = a.realSqk;
        xmit(a, a.tel, `Swiss Air Force, ${a.tel} on guard — all normal here, sorry for the trouble.`, 'ac', {
          ops: true,
        });
      } else
        mil(
          f,
          k === 'faBalloon'
            ? 'It is a weather balloon. Nothing to do here.'
            : k === 'faGlider'
              ? 'Just a glider. He is turning out of the zone.'
              : 'They look perfectly normal.',
        );
      act('The pair found nothing wrong.');
      settle(I, 'intercept', 'The fighters found nothing wrong.');
      later(8, () => resolve('intercept', I));
    });
  if (!benignTruth(k) && !isEnemy(k) && Math.random() < 0.4)
    later(rnd(14, 22), () => {
      if (I.done || I.settled || S.tut || I.auth !== 'none') return;
      (I.advice || (I.advice = [])).push({
        who: ADV.lo,
        txt: 'Now is your chance. Brief the minister and get the authorization — just in case.',
        st: 'hawk',
      });
      log('adv', ADV.lo, 'Now is your chance. Brief the minister and get the authorization — just in case.', true);
    });
  if (k === 'enemyProbe')
    later(rnd(9, 15), () => {
      if (I.done || I.sig) return;
      if (Math.random() < 0.55) {
        I.lock = true;
        sfx.rwr();
        mil(
          f,
          pick([
            'Spike, spike! The lead has a radar lock on us. Holding — say intentions.',
            'They are locking us up! Radar lock from the lead fighter. No weapons released.',
          ]),
        );
        act('The foreign lead locked its radar on the Swiss pair — a provocation, not an attack.');
      } else {
        mil(f, 'They have seen us. The lead is looking straight at us. Holding formation.');
      }
    });
  if (k === 'enemyStrike')
    later(5, () => {
      if (I.done) return;
      const th = threatInfo(I);
      mil(f, `No reaction. Still descending${th ? `, heading for ${th.z.short}` : ''}. Request clearance to engage!`);
      act('The pair asked for clearance to engage.');
    });
  if (k === 'wrongfreq')
    later(15, () => {
      if (I.done) return;
      I.answered = true;
      xmit(a, a.tel, `Swiss Air Force, ${a.tel} on guard — sorry, wrong frequency. Contacting Swiss Radar.`, 'ac', {
        ops: true,
      });
      act('Seeing the fighters, the crew called on guard.');
      settle(I, 'intercept', 'The crew saw the fighters and is back on the radio.');
      later(8, () => resolve('intercept', I));
    });
  reactOnIntercept(I, f);
  buildInc();
  renderTrack();
}
function signals() {
  const I = I_();
  if (!I || !I.icpt || I.sig || I.pending || !I.f || I.f.state !== 'escort' || I.f.far) return;
  const a = I.ac,
    f = I.f;
  I.pending = 1;
  I.sig = 1;
  mil(f, 'Rocking wings, slow turn left — follow me.');
  act('Ordered intercept signals: rock wings, follow me.');
  later(15, () => {
    I.pending = 0;
    if (I.done) return;
    const k = I.kind;
    if (k === 'enemyProbe') {
      I.sig = 2;
      a.route = [fixAt(a, brg(a, a.home), 50)];
      a.wp = 0;
      a.mode = 'route';
      mil(f, 'They rock wings… breaking away, turning back toward the border. Escorting them out.');
      act('The intruders rocked wings and turned back toward the border.');
      sfx.chime();
    } else if (k === 'enemyRecon' || k === 'enemyStrike') {
      I.sig = -1;
      mil(f, k === 'enemyRecon' ? 'No reaction — nobody on board to see it.' : 'No reaction. It is pressing on.');
      act('No reaction to the intercept signals.');
    } else if (k === 'faBalloon') {
      I.sig = -1;
      mil(f, 'No reaction — it is a balloon.');
      act('No reaction: it is a balloon.');
    } else if (
      ['radiofail', 'ga', 'state', 'wrongfreq', 'faSquawk', 'faLate', 'faWeather', 'faGlider', 'faStateOK'].includes(k)
    ) {
      const apt =
        k === 'state' || k === 'faStateOK'
          ? { ...BASES[0], app: 50, id: 'LSMP' }
          : k === 'ga' || k === 'faGlider'
            ? AIRPORTS.filter(p => p.id !== 'LSZH').reduce((m, p) => (dist(a, p) < dist(a, m) ? p : m), APT.LSZB)
            : a.apt && AIRPORTS.includes(a.apt)
              ? a.apt
              : [APT.LSZH, APT.LSGG].reduce((m, p) => (dist(a, p) < dist(a, m) ? p : m));
      I.sig = 2;
      a.escorted = true;
      if (a.planWp == null) a.planWp = a.wp;
      a.mode = 'follow';
      a.apt = apt;
      a.route = [fixAt(apt, apt.app || 0, 12, `${apt.id} final`), apt];
      a.wp = 0;
      if (a.kind !== 'ga') a.kind = 'arr';
      mil(f, `Aircraft rocks wings — complying. Escorting to ${apt.name}.`);
      act(`The crew rocked wings and followed. Escort to ${apt.name}.`);
      sfx.chime();
    } else if (k === 'hijackHostile' && roll('feint', 0.4)) {
      feint(I, f);
    } else {
      I.sig = -1;
      mil(f, 'No reaction. Holding course.');
      act('No reaction to the intercept signals.');
    }
    buildInc();
  });
  buildInc();
}
function flares() {
  const I = I_();
  if (!I || I.sig !== -1 || I.flr || I.pending || !I.f || I.f.state !== 'escort' || I.f.far) return;
  const a = I.ac,
    f = I.f;
  I.pending = 1;
  I.flr = 1;
  mil(f, 'Flares, flares, flares — ahead of the nose.');
  act('Ordered warning flares.');
  S.fx.push({ type: 'flare', x: f.x, y: f.y, t: S.t, life: 10 });
  noise(0.6, { v: 0.2, bp: 3000, q: 0.4 });
  later(15, () => {
    I.pending = 0;
    if (I.done) return;
    const k = I.kind;
    if (k === 'hijackNeg' && I.hostage) {
      I.flr = -1;
      mil(f, 'No reaction. Someone is shouting on 121.5 about the passengers.');
      act('No reaction to the flares — the hijackers are threatening the passengers.');
    } else if (k === 'hijackNeg') {
      I.flr = 2;
      a.escorted = true;
      a.apt = dist(a, APT.LSGG) < dist(a, APT.LSZH) ? APT.LSGG : APT.LSZH;
      a.mode = 'follow';
      a.route = [fixAt(a.apt, a.apt.app, 12, `${a.apt.id} final`), a.apt];
      a.wp = 0;
      mil(f, `They rock wings! Turning to follow. Escorting to ${a.apt.name}.`);
      xmit(a, a.tel, '…we comply. We comply.', 'ac', { ops: true });
      act(`After the flares the aircraft rocked wings and followed to ${a.apt.name}.`);
      sfx.chime();
    } else if (k === 'enemyProbe') {
      I.flr = 2;
      I.sig = 2;
      a.route = [fixAt(a, brg(a, a.home), 50)];
      a.wp = 0;
      a.mode = 'route';
      mil(f, 'That did it. They are breaking away toward the border. Escorting them out.');
      act('After the flares the intruders turned back toward the border.');
      sfx.chime();
    } else if (k === 'hypoxia' && Math.random() < 0.45) {
      I.flr = 2;
      a.escorted = true;
      const apt = [APT.LSZH, APT.LSGG, APT.LFSB].reduce((m, p) => (dist(a, p) < dist(a, m) ? p : m));
      a.apt = apt;
      a.mode = 'follow';
      a.kind = 'arr';
      a.route = [fixAt(apt, apt.app, 12, `${apt.id} final`), apt];
      a.wp = 0;
      (I.heard || (I.heard = [])).push('mayday, lost pressure');
      xmit(a, a.tel, `…mayday… ${a.tel}… we're… descending. Lost pressure.`, 'ac', { ops: true });
      act('The first officer woke up and called a mayday — the crew had lost cabin pressure.');
      settle(I, 'recovered', `The crew woke up and is diverting to ${a.apt.name}.`);
      later(40, () => resolve('recovered', I));
    } else {
      I.flr = -1;
      mil(
        f,
        `No reaction to the flares.${I.zone && k === 'hijackHostile' ? ` Still heading for ${I.zone.short}.` : ''}`,
      );
      act('No reaction to the warning flares.');
    }
    buildInc();
  });
  buildInc();
}
const authority = I => (isEnemy(I.kind) ? 'Commander of the Air Force' : 'Head of DDPS');
function authChecks(I) {
  const th = threatInfo(I),
    a = I.ac;
  if (I.kind === 'enemyProbe')
    return [
      [I.guard > 0, 'Warning given on 121.5'],
      [!!I.icpt, 'Intercepted and identified'],
      [!!I.attacked, 'A hostile act: weapons fired or bombs released'],
    ];
  if (I.kind === 'enemyRecon')
    return [
      [!!I.icpt || !!inGbad(a), 'Identified as unmanned (by fighters or ground air defence sensors)'],
      [inCH(a), 'Inside Swiss airspace'],
    ];
  if (I.kind === 'enemyStrike')
    return [
      [I.guard > 0, 'Warning given on 121.5'],
      [!!I.icpt || !!inGbad(a), 'Identified as armed (by fighters or ground air defence sensors)'],
      [!!th || !!I.bombed, 'Heading for a protected or military site, or bombs already released'],
    ];
  return [
    [I.guard > 0, 'Radio contact tried on 121.5'],
    [!!I.icpt, 'Intercepted and identified'],
    [I.sig === -1, 'Intercept signals ignored'],
    [I.flr === -1, 'Warning flares ignored'],
    [
      !!th || I.ac.sqk === '7500' || !!I.hostileWord,
      'Heading for a protected area, squawking 7500, or hostile words on the radio',
    ],
  ];
}
const authShort = I => (isEnemy(I.kind) ? 'Air Force commander' : 'Head of DDPS');
// step 1: brief the decision-maker early — possible at any time, no decision asked yet
function briefAuth() {
  const I = I_();
  if (!I || I.brief) return;
  engage();
  const who = authority(I),
    en = isEnemy(I.kind),
    slow = !en && S.trust < 30;
  I.brief = 'busy';
  log(
    'aoc',
    'Operations',
    en
      ? pick([
          `Operations to the ${who}: pre-alert. Hostile contact over Switzerland, briefing you now so you can decide fast.`,
          `Briefing the ${who} on a hostile contact. No decision needed yet.`,
        ])
      : pick([
          `Operations to the ${who}: pre-alert. We have a track that is not following air traffic control. Briefing you now, no decision needed yet.`,
          `Briefing the ${who}: possible renegade, situation still unclear. We will ask for a decision if it gets that far.`,
        ]),
    true,
  );
  act(`Started briefing the ${who}.`);
  if (slow)
    later(6, () => {
      if (!I.done)
        log(
          'gov',
          who,
          'Trust in your judgement is low, so the minister wants the full picture. This will take a while.',
          true,
        );
    });
  later(en ? 6 : slow ? 32 : 18, () => {
    if (I.done) return;
    I.brief = 'done';
    I.briefAt = S.t;
    const miss = authChecks(I)
      .filter(c => !c[0])
      .map(c => c[1].toLowerCase());
    const txt = miss.length
      ? pick([
          `Understood. I am staying on the line. Before I can authorize force I need: ${miss.join('; ')}.`,
          `Thank you. Keep me informed. For a decision on force I still need: ${miss.join('; ')}.`,
        ])
      : 'Understood. I am on the line. If you ask me now, you will have my decision right away.';
    log('gov', who, txt, true);
    act(`Briefed the ${who}.`);
    sfx.pickup();
    buildInc();
  });
  buildInc();
}
// step 2: once briefed, ask for permission — the decision comes quickly
function requestAuth() {
  const I = I_();
  if (!I || I.brief !== 'done' || I.auth === 'pending' || I.auth === 'granted') return;
  engage();
  const who = authority(I),
    en = isEnemy(I.kind);
  I.auth = 'pending';
  log(
    'aoc',
    'Operations',
    pick([
      `${who}, Operations: we request permission to use force.`,
      `Operations to the ${who}: we need your decision on the use of force now.`,
    ]),
    true,
  );
  act(`Asked the ${who} for permission to use force.`);
  const slow = !en && S.trust < 30;
  if (slow)
    later(5, () => {
      if (!I.done) log('gov', who, 'Trust in your judgement is low. Give me a moment to check this myself.', true);
    });
  later(en ? 4 : slow ? 22 : 8, () => {
    if (I.done) return;
    const miss = authChecks(I)
      .filter(c => !c[0])
      .map(c => c[1]);
    if (!miss.length) {
      I.auth = 'granted';
      log(
        'gov',
        who,
        en
          ? pick([
              'Engage. Defend Swiss airspace.',
              'Cleared to engage. Keep it away from towns if you can.',
              'Authorization granted. Bring it down.',
            ])
          : pick([
              'Authorization granted. Use of force as a last resort.',
              'You have my authorization. Only if there is no other way.',
              'Granted. I hope you will not need it.',
            ]),
        true,
      );
      act(`The ${who} granted authorization to use force.`);
      sfx.granted();
    } else {
      I.auth = 'denied';
      I.denied = miss;
      log(
        'gov',
        who,
        I.kind === 'enemyProbe' && I.lock
          ? 'Denied. A radar lock is not an attack. Hold fire and show them the way out.'
          : `Denied. Missing: ${miss.join('; ').toLowerCase()}. Ask me again when you have it.`,
        true,
      );
      act(`Authorization denied — missing: ${miss.join('; ').toLowerCase()}.`);
      sfx.denied();
    }
    buildInc();
  });
  buildInc();
}
const inGbad = a => GBAD.find(g => dist(g, a) < g.r && a.alt <= (g.maxAlt || 1e9));
function fire(src) {
  const I = I_();
  if (!I || I.fired) return;
  const a = I.ac,
    ok = I.auth === 'granted';
  if (!ok && S.tut) return;
  if (I.armed !== src) {
    I.armed = src;
    sfx.click();
    buildInc();
    setTimeout(() => {
      if (I.armed === src) {
        I.armed = null;
        buildInc();
      }
    }, 5000);
    return;
  }
  I.armed = null;
  const sd = !ok && imminent(I),
    who = authority(I);
  if (src === 'f' ? !(I.f && I.f.state === 'escort') : !inGbad(a)) return;
  I.unauth = !ok;
  I.selfDef = sd;
  if (!ok)
    later(sd ? 5 : 4, () =>
      log(
        'gov',
        who,
        sd
          ? 'Understood — self-defence against an imminent attack. I want the report on my desk tonight.'
          : pick([
              'You fired without my authorization. I expect a full report — this had better have been necessary.',
              'That was not authorized. Whatever happens next, you will answer for this decision.',
            ]),
        true,
      ),
    );
  if (src === 'f') {
    const f = I.f;
    if (!f || f.state !== 'escort' || !armsLeft(f.pair)) return;
    // the closest-range missile first: a Sidewinder from alongside, an AMRAAM when the Sidewinders are gone
    const w = arms(f.pair).find(x => x.n > 0);
    w.n--;
    const left = armsLeft(f.pair);
    I.fired = src;
    xmit(
      a,
      'Operations',
      ok
        ? `${f.pair.cs}, you are cleared to fire.`
        : sd
          ? `${f.pair.cs}, imminent attack, self-defence: fire.`
          : `${f.pair.cs}, Operations: fire, on my responsibility.`,
      'aoc',
      { ops: true },
    );
    const fox = w.fox;
    mil(
      f,
      (ok
        ? pick([`${fox}.`, `${fox}, ${fox.toLowerCase()}.`, `Copy, cleared hot. ${fox}.`])
        : pick([
            `Copy, firing on your order. ${fox}.`,
            `Understood, no authorization on our side — on your order. ${fox}.`,
          ])) + ` ${w.short} away, ${left ? `${left} left` : 'Winchester'}.`,
    );
    act(
      ok
        ? `Ordered ${f.pair.cs} to fire.`
        : `Ordered ${f.pair.cs} to fire without permission${sd ? ' — self-defence' : ''}.`,
    );
    const m = { x: f.x, y: f.y, alt: f.alt, tgt: a, spd: 1500, src: 'f', w: w.short, ir: !!w.ir, trail: [] };
    S.missiles.push(m);
    S.fx.push({ type: 'launch', x: f.x, y: f.y, t: S.t, life: 6, rt: performance.now() });
    camShow('fox', f, { ac: a, m, d0: Math.max(0.1, dist(f, a)) });
    if (I.kind !== 'enemyStrike') f.state = 'rtb';
    else if (!left) winchester(f);
  } else {
    const g = inGbad(a);
    if (!g) return;
    I.fired = src;
    xmit(
      a,
      'Operations',
      ok
        ? `${g.name}: engage.`
        : sd
          ? `${g.name}: imminent attack, weapons free in self-defence. Engage.`
          : `${g.name}: engage, on my responsibility.`,
      'aoc',
      { ops: true },
    );
    log('mil', g.name, 'Missile away.', true);
    act(
      ok ? `Ordered ${g.name} to fire.` : `Ordered ${g.name} to fire without permission${sd ? ' — self-defence' : ''}.`,
    );
    const m = { x: g.x, y: g.y, alt: 0, tgt: a, spd: 2200, src: 'g', trail: [] };
    S.missiles.push(m);
    S.fx.push({ type: 'launch', x: g.x, y: g.y, t: S.t, life: 6, rt: performance.now(), g: true });
    camShow('fox', I.f || null, { ac: a, m, g, d0: Math.max(0.1, dist(g, a)) });
    if (I.f && I.f.state === 'escort' && I.kind !== 'enemyStrike') I.f.state = 'rtb';
  }
  sfx.launch();
  flash();
  buildInc();
}
// out of missiles: the pair has nothing left to shoot with and goes home to rearm
function winchester(f) {
  if (f.winch) return;
  f.winch = true;
  later(4, () => {
    if (f.gone) return;
    mil(f, `${f.pair.cs}, Winchester — no missiles left. Returning to ${f.pair.base.name} to rearm.`);
    if (f.state !== 'rtb') {
      const J = incOf(f.tgt);
      if (J && J.f === f) {
        J.f = null;
        J.pulled = true;
        J.winch = true;
        J.shadow = false;
        withInc(J, () =>
          act(`${f.pair.cs} is out of missiles and returning to rearm. Send another pair or use ground air defence.`),
        );
      }
      f.state = 'rtb';
      f.after = false;
    }
    if (S.inc) buildInc();
  });
}
function hit(a) {
  a.gone = true;
  S.fx.push({ type: 'x', x: a.x, y: a.y, t: S.t, life: 60, rt: performance.now() });
  const pl = placeDesc(a);
  sfx.boom();
  log('bad', 'Operations', `Track ${a.cs} lost ${pl.txt}.`, true);
  const I = incOf(a);
  if (I) withInc(I, () => hitInc(I, pl));
}
function hitInc(I, pl) {
  I.where = pl;
  act(`Track lost ${pl.txt}.`);
  resolve(
    I.bombed
      ? 'shotAfter'
      : ['hijackHostile', 'enemyStrike', 'enemyRecon'].includes(I.kind)
        ? 'shot'
        : I.kind === 'faBalloon'
          ? 'shotBalloon'
          : 'shotInnocent',
    I,
  );
}
