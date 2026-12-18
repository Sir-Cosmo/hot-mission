/* ---------- live missions and requests from other units ---------- */
function showCard(title, sub, txt, btns) {
  const c = $('#opsCard');
  $('#ocTitle').textContent = title;
  $('#ocSub').textContent = sub || '';
  $('#ocTxt').textContent = txt;
  $('#ocBtns').innerHTML = btns
    .map((b, i) => `<button class="${b[2] ? 'go' : ''}" data-i="${i}">${esc(b[0])}</button>`)
    .join('');
  for (const el of $('#ocBtns').querySelectorAll('button'))
    el.onclick = () => {
      sfx.click();
      btns[+el.dataset.i][1]();
    };
  const was = c.hidden;
  c.hidden = false;
  if (was) {
    sfx.chime();
  }
}
function closeCard() {
  S.card = null;
  $('#opsCard').hidden = true;
  S.nextCard = S.t + rnd(240, 420);
}
function offerCard() {
  const opts = [];
  if (G.kinds.includes('live') && PAIRS.some(p => p.state === 'ready')) opts.push('live', 'live');
  if (G.kinds.includes('req')) {
    opts.push('search', 'drone');
  }
  if (!opts.length || S.call) {
    S.nextCard = S.t + 120;
    return;
  }
  const k = pick(opts);
  if (k === 'live') {
    const a = spawnStateFlight({ f: rnd(0.08, 0.16) });
    S.ac.push(a);
    const pr = PAIRS.filter(p => p.state === 'ready').sort((p, q) => (p.cs === 'VIPER 21') - (q.cs === 'VIPER 21'))[0];
    S.card = { kind: 'live', ac: a, until: S.t + 90 };
    showCard(
      'Live mission',
      'optional · +25',
      `Identify ${a.tel}, a ${a.statecl.country} state flight (${TYPES[a.type][0]}) entering at ${flTxt(a.alt)} with diplomatic clearance ${a.statecl.clr}. A routine check that it is what it says.`,
      [
        [`Send ${pr.cs}`, () => launchTask(pr, a), 1],
        [
          'Decline',
          () => {
            log('ops', 'Operations', 'Live mission declined.', true);
            closeCard();
          },
        ],
      ],
    );
    log('aoc', 'Operations', `Live mission offered: identify ${a.tel} at ${flTxt(a.alt)}. Optional.`, true);
  } else if (k === 'search') {
    const rega = Math.random() < 0.45;
    let c;
    for (let i = 0; i < 40; i++) {
      c = fixAt({ x: 0, y: 0 }, rnd(0, 360), rnd(5, 45));
      if (inCH(c) && !AIRPORTS.some(p => dist(p, c) < 10)) break;
    }
    S.card = { kind: 'search', rega, c, until: S.t + 90 };
    const who = rega ? 'Rega' : 'Swiss Radar';
    showCard(
      rega ? 'Request from Rega' : 'Request from Swiss Radar',
      'optional · +40',
      rega
        ? `We lost contact with a paraglider pilot ${nearTown(c)}. His emergency beacon is on, but the position is vague. There are several weak returns in the area — can you find him?`
        : `A Piper pilot is lost in fog ${nearTown(c)} and his transponder has failed. We have several primary returns there — can you pick him out?`,
      [
        ['Help', () => startSearch(), 1],
        [
          'Decline',
          () => {
            log('ops', 'Operations', `Declined the ${who} request.`, true);
            trust(-1, 'Declined a request from another unit', null, false);
            closeCard();
          },
        ],
      ],
    );
    log(
      rega ? 'inv' : 'aoc',
      who + ' (phone)',
      rega ? 'Rega here — we need help finding a paraglider.' : 'Swiss Radar here — we have a lost pilot in fog.',
      true,
    );
  } else {
    const thr = fixAt(APT.LSZH, APT.LSZH.app, 1.2);
    S.card = { kind: 'drone', c: thr, real: Math.random() < 0.5, until: S.t + 90 };
    showCard(
      'Request from Zurich police',
      'decide',
      `A drone has been reported near the threshold of runway 14 at Zurich, about 400 feet up. Arrivals are lining up for that runway right now. What should we do?`,
      [
        ['Stop arrivals on runway 14', () => droneChoice('stop'), 1],
        ['Police check first', () => droneChoice('police')],
        ['No action', () => droneChoice('none')],
      ],
    );
    log(
      'inv',
      'Zurich cantonal police (phone)',
      'Drone reported near the runway 14 threshold at Zurich. We need a decision.',
      true,
    );
  }
}
function launchTask(p, a) {
  if (p.state !== 'ready') {
    closeCard();
    return;
  }
  p.state = 'busy';
  const f = {
    isF: true,
    pair: p,
    x: p.base.x,
    y: p.base.y,
    alt: p.base.elev,
    gs: 0,
    hdg: brg(p.base, a),
    state: 'launch',
    t0: S.t,
    launchAt: S.t + p.delay,
    tgt: a,
    trail: [],
    fuel: 100,
    sup: false,
    booms: new Set(),
    task: true,
    stages: [
      { at: 0.4, fn: () => {} },
      { at: 1 - 12 / p.delay, fn: () => sfx.jet() },
    ],
  };
  S.fighters.push(f);
  S.card.f = f;
  S.card.state = 'active';
  xmit(a, 'Operations', `${p.cs}, live mission. Identify ${a.tel}, ${flTxt(a.alt)}, ${nearTown(a)}.`, 'aoc', {
    ops: true,
  });
  showCard('Live mission', 'in progress', `${p.cs} is on its way to identify ${a.tel}.`, [
    [
      'Abandon',
      () => {
        abandonTask();
      },
    ],
  ]);
}
function abandonTask() {
  const c = S.card;
  if (!c || c.kind !== 'live') return;
  if (c.f && !c.f.gone) holdPatrol(c.f, 'Live mission cancelled');
  log('ops', 'Operations', 'Live mission abandoned.', true);
  closeCard();
}
// a pair that is no longer needed stays airborne on patrol for a while — visible and ready to be re-tasked — then flies home
function holdPatrol(f, why) {
  f.task = false;
  f.after = false;
  f.tgt = null;
  const ground = f.state === 'launch';
  f.cap = ground || !inCH(f) ? { x: f.pair.base.x, y: f.pair.base.y } : { x: f.x, y: f.y };
  f.capUntil = S.t + (ground ? f.pair.delay : 0) + rnd(900, 1200);
  if (!ground) f.state = 'cap';
  xmit(
    null,
    'Operations',
    `${f.pair.cs}, ${why.toLowerCase()}. Hold combat air patrol ${ground ? 'over ' + f.pair.base.name + ' once airborne' : nearTown(f)}.`,
    'aoc',
    { ops: true },
  );
  later(3, () => {
    if (!f.gone)
      mil(f, `${f.pair.cs}, copy, ${ground ? 'continuing the take-off, then patrol' : 'setting up a patrol orbit'}.`);
  });
}
function taskDone(f) {
  const c = S.card,
    a = f.tgt;
  f.task = false;
  f.state = 'rtb';
  f.tgt = null;
  if (!c || c.kind !== 'live' || !a) return;
  mil(
    { ...f, tgt: a },
    `Tally one. ${TYPES[a.type][0]}, ${a.statecl.air} markings, ${a.reg}. Matches the clearance. Live mission complete.`,
  );
  camShow('icpt', f, { ac: a });
  S.score += 25;
  $('#score').textContent = S.score;
  S.results.push({ kind: 'live', cs: a.cs, code: 'live', pts: 25, title: 'Live mission flown' });
  trust(2, 'Live mission flown', null, false);
  closeCard();
}
function startSearch() {
  const c = S.card;
  if (!c) return;
  c.state = 'active';
  c.tries = 2;
  c.until = S.t + 300;
  c.prims = [];
  const mkP = o => {
    const a = {
      id: uid++,
      kind: 'prim',
      prim: true,
      cs: 'PRIMARY',
      tel: '',
      type: 'PRIM',
      airline: null,
      reg: '',
      sqk: 'none',
      trail: [],
      vs: 0,
      mode: 'hdg',
      comms: [],
      pax: 0,
      hidden: true,
      noPlan: true,
      off: true,
      cruise: 6000,
      alt: 6000,
      orig: '—',
      dest: '—',
      ...o,
    };
    a.holdHdg = a.hdg;
    c.prims.push(a);
    S.ac.push(a);
    return a;
  };
  // the real target, then the decoys
  if (c.rega)
    mkP({
      x: c.c.x + rnd(-4, 4),
      y: c.c.y + rnd(-4, 4),
      hdg: rnd(40, 100),
      gs: rnd(14, 19),
      cspd: 16,
      real: true,
      beh: 'drift',
    });
  else
    mkP({
      x: c.c.x + rnd(-4, 4),
      y: c.c.y + rnd(-4, 4),
      hdg: rnd(0, 360),
      gs: rnd(90, 100),
      cspd: 95,
      real: true,
      beh: 'circle',
      turn: pick([-1.6, 1.6]),
    });
  for (let i = 0; i < 3; i++)
    mkP({
      x: c.c.x + rnd(-6, 6),
      y: c.c.y + rnd(-6, 6),
      hdg: rnd(0, 360),
      gs: rnd(5, 45),
      cspd: 25,
      beh: 'clutter',
      flick: Math.random() < 0.5,
    });
  log('aoc', 'Operations', `Searching. ${c.rega ? 'Rega' : 'Swiss Radar'} is standing by.`, true);
  updCard();
}
function updCard() {
  const c = S.card;
  if (!c || c.state !== 'active') return;
  if (c.kind === 'search')
    showCard(
      c.rega ? 'Search for Rega' : 'Search for Swiss Radar',
      `${c.tries} tr${c.tries === 1 ? 'y' : 'ies'} left · ${mmss(Math.max(0, c.until - S.t))}`,
      `Watch how the returns inside the amber circle move. Select the one you think is ${c.rega ? 'the paraglider' : 'the lost Piper'}, then press “That’s the one” in the track panel.`,
      [['Give up', () => endSearch(false, 'gave up')]],
    );
  else if (c.kind === 'live' && c.f)
    $('#ocSub').textContent =
      c.f.state === 'launch'
        ? `airborne in ${mmss(c.f.launchAt - S.t)}`
        : c.f.state === 'dash'
          ? `${Math.round(dist(c.f, c.ac))} nm to go`
          : 'in progress';
  else if (c.kind === 'drone') $('#ocSub').textContent = `result in ${mmss(Math.max(0, c.at - S.t))}`;
}
function pickPrim(a) {
  const c = S.card;
  if (!c || c.kind !== 'search' || !a.prim) return;
  if (a.real) {
    endSearch(true);
    return;
  }
  c.tries--;
  a.gone = true;
  log(
    'inv',
    c.rega ? 'Rega' : 'Swiss Radar',
    pick(['No — that one is clutter. A flock of birds, probably.', 'Not him. That return is weather clutter.']),
    true,
  );
  sfx.denied();
  if (c.tries <= 0) endSearch(false, 'out of tries');
  else {
    select(null);
    updCard();
  }
}
function endSearch(ok, why) {
  const c = S.card;
  if (!c) return;
  for (const p of c.prims || []) if (!p.real || !ok) p.gone = true;
  if (ok) {
    const t = c.prims.find(p => p.real);
    S.score += 40;
    $('#score').textContent = S.score;
    S.results.push({
      kind: 'req',
      cs: c.rega ? 'Rega search' : 'Fog search',
      code: 'req',
      pts: 40,
      title: c.rega ? 'Paraglider found' : 'Lost pilot found',
    });
    trust(3, 'Helped another unit', null, false);
    if (c.rega) {
      t.gone = true;
      log('inv', 'Rega (phone)', 'Got him — Rega 10 is on its way to winch him out. Thank you!', true);
    } else {
      const apt = AIRPORTS.filter(p => p.id !== 'LSZH').reduce(
        (m, p) => (dist(p, t) < dist(m, t) ? p : m),
        AIRPORTS[0],
      );
      Object.assign(t, {
        prim: false,
        hidden: false,
        kind: 'ga',
        cs: regGen('HB-P[A-Z][A-Z]'),
        type: 'P28A',
        mode: 'route',
        route: [apt],
        wp: 0,
        cruise: 4500,
        apt,
        fis: 'Zurich Information',
        orig: 'lost in fog',
        dest: `${apt.name} (${apt.id})`,
        off: true,
        sqk: '7000',
      });
      t.tel = t.cs;
      t.reg = t.cs;
      log('inv', 'Swiss Radar (phone)', `That's him! We are guiding ${t.cs} down to ${apt.name}. Thank you.`, true);
    }
    sfx.granted();
  } else {
    S.score -= 10;
    $('#score').textContent = S.score;
    S.results.push({
      kind: 'req',
      cs: c.rega ? 'Rega search' : 'Fog search',
      code: 'req',
      pts: -10,
      title: 'Search failed',
    });
    trust(-2, 'Search failed', null, false);
    log(
      'inv',
      c.rega ? 'Rega (phone)' : 'Swiss Radar (phone)',
      why === 'gave up' ? 'Understood, we will keep looking ourselves.' : 'We will keep looking ourselves.',
      true,
    );
  }
  if (S.sel && S.sel.prim) select(null);
  closeCard();
}
function droneChoice(ch) {
  const c = S.card;
  if (!c || c.state) return;
  c.state = 'active';
  c.choice = ch;
  c.at = S.t + 60;
  if (ch === 'stop') {
    log('aoc', 'Operations', 'Asking Zurich Tower to stop arrivals on runway 14.', true);
    later(3, () =>
      log(
        'atc',
        'Zurich Arrival',
        'All stations, Zurich Arrival: hold at RILAX, GIPOL or AMIKI, expect ten minutes delay.',
        false,
      ),
    );
  } else if (ch === 'police') log('aoc', 'Operations', 'Asking the police to check before we stop anything.', true);
  else log('aoc', 'Operations', 'No action on the drone report.', true);
  showCard(
    'Drone at Zurich',
    'waiting',
    ch === 'stop'
      ? 'Arrivals are holding while the police search the threshold area.'
      : ch === 'police'
        ? 'A police patrol is on its way to the threshold.'
        : 'Runway 14 stays open.',
    [],
  );
  later(60, () => {
    const real = c.real;
    let pts, td, txt, head;
    if (ch === 'stop') {
      if (real) {
        pts = 40;
        td = 3;
        txt = 'Police caught the drone pilot by the fence while arrivals held. Good call.';
      } else {
        pts = -10;
        td = -3;
        txt = 'The police found nothing. Nine arrivals were delayed.';
        head = 'Zurich arrivals held for a drone nobody could find';
      }
    } else if (ch === 'police') {
      if (real && Math.random() < 0.35) {
        pts = -40;
        td = -8;
        txt = 'Before the patrol got there, an arriving airliner passed within metres of the drone.';
        head = 'Near miss with a drone at Zurich airport';
      } else {
        pts = real ? 30 : 25;
        td = 2;
        txt = real
          ? 'The patrol found the drone pilot and stopped him. No delays.'
          : 'The patrol found nothing. No delays.';
      }
    } else {
      if (real) {
        pts = -40;
        td = -8;
        txt = 'An arriving airliner reported a drone passing just under its wing.';
        head = 'Near miss with a drone at Zurich airport';
      } else {
        pts = 20;
        td = 1;
        txt = 'It was a false report. Nothing happened.';
      }
    }
    log('inv', 'Zurich cantonal police (phone)', txt, true);
    S.score += pts;
    $('#score').textContent = S.score;
    S.results.push({
      kind: 'req',
      cs: 'Drone at Zurich',
      code: 'req',
      pts,
      title: pts > 0 ? 'Drone report handled' : 'Drone report went wrong',
    });
    trust(td, td > 0 ? 'Drone report handled' : 'Drone report went wrong', head, false);
    closeCard();
  });
}
function cardTick() {
  const c = S.card;
  if (!c) {
    if (S.t >= S.nextCard) offerCard();
    return;
  }
  if (!c.state && S.t > c.until) {
    log('ops', 'Operations', c.kind === 'live' ? 'Live mission offer expired.' : 'The request went unanswered.', true);
    if (c.kind !== 'live') trust(-1, 'Left a request unanswered', null, false);
    closeCard();
    return;
  }
  if (c.kind === 'live' && c.state === 'active' && (c.ac.gone || !c.f || c.f.gone || !c.f.task)) {
    if (S.card === c) {
      log('ops', 'Operations', 'Live mission over without an identification.', true);
      closeCard();
    }
    return;
  }
  if (c.kind === 'search' && c.state === 'active') {
    if (S.t > c.until) {
      endSearch(false, 'time');
      return;
    }
    for (const p of c.prims) if (!p.gone && dist(p, c.c) > 8) p.holdHdg = brg(p, c.c);
  }
  updCard();
}
