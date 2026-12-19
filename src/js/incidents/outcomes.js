/* ---------- career record (this browser only) ---------- */
const CK = SAVE + 'career';
function career() {
  try {
    return JSON.parse(localStorage.getItem(CK)) || {};
  } catch {
    return {};
  }
}
function saveCareer(c) {
  try {
    localStorage.setItem(CK, JSON.stringify(c));
  } catch {}
}
function careerLine(c) {
  if (!c.incidents) return '';
  const parts = [
    `${c.shifts || 0} shift${c.shifts === 1 ? '' : 's'}`,
    `${c.incidents} incident${c.incidents === 1 ? '' : 's'}`,
    `best shift ${c.best ?? 0}`,
    `threats stopped ${c.stopped || 0}`,
    `hijacks talked down ${c.talked || 0}`,
    `clean handovers ${c.handovers || 0}`,
    `false alarms handled calmly ${c.calm || 0}`,
    `innocent aircraft lost ${c.lost || 0}`,
  ];
  if (c.fastest != null) parts.push(`fastest spot ${mmss(c.fastest)}`);
  return parts.join(' · ');
}
function careerIncident(I, code) {
  const c = career();
  c.incidents = (c.incidents || 0) + 1;
  if (isFA(I.kind) && !I.scr && ['standDown', 'guardFalse', 'airline'].includes(code)) c.calm = (c.calm || 0) + 1;
  if (code === 'handover' && score(code, I)[0] >= 100) c.handovers = (c.handovers || 0) + 1;
  if (code === 'shot' || code === 'shotAfter') c.stopped = (c.stopped || 0) + 1;
  if (code === 'shotInnocent') c.lost = (c.lost || 0) + 1;
  if (I.kind === 'hijackNeg' && I.flr === 2) c.talked = (c.talked || 0) + 1;
  if (I.noticed) {
    const tt = I.noticedAt - I.t0;
    if (c.fastest == null || tt < c.fastest) c.fastest = tt;
  } else c.missed = (c.missed || 0) + 1;
  saveCareer(c);
}
function careerShift() {
  if (S.shiftSaved || !S.results.length) return;
  S.shiftSaved = true;
  const c = career();
  c.shifts = (c.shifts || 0) + 1;
  c.best = Math.max(c.best ?? -1e9, S.score);
  saveCareer(c);
}
{
  const line = careerLine(career());
  if (line) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = 'Your record: ' + line;
    $('#startBtn').before(p);
  }
}

/* ---------- outcomes ---------- */
const TRUTH = {
  wrongfreq:
    'After a sector change the crew read back and dialled a wrong frequency — the most common reason an airliner goes quiet. The clue was in the radio history: the readback didn’t match.',
  radiofail:
    'The aircraft had a total radio failure — its last call was broken and unreadable. The crew followed the lost-communication procedure and kept to their flight plan.',
  ga: 'A private pilot flying on sight had lost track of where he was and strayed into restricted airspace.',
  state:
    'A foreign military transport flew in without the diplomatic overflight clearance that every state aircraft needs.',
  hypoxia:
    'The cabin had slowly lost pressure and the crew passed out from lack of oxygen — they had dismissed the cabin altitude warning as a false alarm. The autopilot kept the aircraft flying straight ahead.',
  hijackNeg:
    'The aircraft had been hijacked by people who wanted to force a landing — the open microphone caught the struggle. Faced with fighters and flares, they gave up.',
  hijackHostile: 'The aircraft had been taken over by someone who meant to crash it into a target on the ground.',
  faSquawk:
    'Nothing was wrong. The crew had dialled the wrong transponder code and kept talking to Swiss Radar normally the whole time. Squawk errors like this are common — a quick check is all it takes.',
  faLate:
    'The crew was busy on the airline’s company frequency and called Swiss Radar a few minutes late. Their readback of the new frequency had been correct.',
  faWeather:
    'The crew swerved around a storm cell and could not get through on the busy frequency. The cell was right there on your weather display.',
  faGlider:
    'A glider pilot thermalling near the Lägern drifted into the Zurich control zone. Gliders often carry no transponder; a call on the radio was enough.',
  faBalloon:
    'MeteoSwiss launches weather balloons from Payerne. They climb about 1,000 feet a minute and drift with the wind until they burst high up.',
  faStateOK:
    'The flight had a valid diplomatic clearance, but the clearance office never passed it on to the operations centre.',
  enemyProbe:
    'Two foreign fighters were testing how fast Switzerland reacts — a classic probe. They never meant to attack. Meeting them quickly and showing them the way out was the right answer; shooting would have started a war.',
  enemyRecon:
    'An unmanned reconnaissance aircraft was photographing military sites. With nobody on board, bringing it down away from homes was the firm and safe answer.',
  enemyStrike:
    'A strike aircraft was going for its target at low level. Only fast action — ground air defence, or a quick intercept — could stop it.',
};
function score(code, I) {
  const k = I.kind,
    early = 0;
  if (isFA(k)) {
    const sc = 0,
      what = {
        faSquawk: 'a wrong transponder code',
        faLate: 'a crew that called in late',
        faWeather: 'an airliner dodging a storm',
        faGlider: 'a glider',
        faBalloon: 'a weather balloon',
        faStateOK: 'a cleared state flight with lost paperwork',
      }[k];
    switch (code) {
      case 'guardFalse':
        return [
          80 + sc,
          'Sorted on the radio',
          `It was ${what}, and a call on 121.5 settled it.${I.scr ? ' The jets were not needed.' : ''}`,
        ];
      case 'airline':
        return [
          85 + sc,
          'Sorted with a phone call',
          `It was ${what}. Checking with the airline settled it without jets.`,
        ];
      case 'standDown':
        return hasEvidence(I)
          ? [
              90 + sc,
              'Good call: false alarm',
              `It was ${what}. You checked, found nothing wrong and stood down — no jets, no headlines.`,
            ]
          : I.inv && Object.keys(I.inv).length
            ? [
                60 + sc,
                'Right, on thin evidence',
                `It was ${what}. Your check did not show what it was, so standing down was still partly a guess. ${{ faGlider: 'MeteoSwiss or a call on 121.5', faBalloon: 'MeteoSwiss', faStateOK: 'The clearance office', faSquawk: 'The airline or a call on 121.5', faLate: 'The airline or a call on 121.5', faWeather: 'The airline or a call on 121.5' }[k]} would have told you.`,
              ]
            : [40 + sc, 'Right, but a guess', `It was ${what}, but you stood down without checking anything first.`];
      case 'selfFalse':
        return I.noticed
          ? [
              I.scr ? -20 : 30,
              'It sorted itself out',
              `It was ${what}.${I.scr ? ' The jets were not needed.' : ' A quick check would have closed it sooner.'}`,
            ]
          : [0, 'It sorted itself out', `It was ${what}.`];
      case 'intercept':
        return [
          10,
          'False alarm, the expensive way',
          `It was ${what}. A call or a phone check would have done the same without jets.`,
        ];
      case 'landed':
        return [-20, 'Forced down for nothing', `It was ${what}, and you made it land.`];
      case 'shotBalloon':
        return [-60, 'You shot down a weather balloon', 'Nobody was hurt, but the pictures are everywhere.'];
    }
  }
  switch (code) {
    case 'guard':
      return [100, 'Textbook: solved on the radio', 'A call on the guard frequency fixed it — no jets needed.'];
    case 'airline':
      return [
        90 + early,
        'Sorted with a phone call',
        'The airline reached the crew through its own channel — no jets needed.',
      ];
    case 'intercept':
      return [
        60 + early,
        'Solved, the expensive way',
        'The fighters fixed it, but a call on 121.5 would have done the same in seconds.',
      ];
    case 'self':
      return [
        20,
        'It sorted itself out',
        'Nobody reached the crew; they found the problem themselves after several minutes without contact.',
      ];
    case 'landed':
      if (I.talked) return [190, 'Talked down', 'Calm words and a fair offer ended it without flares or force.'];
      if (I.sig === 2 || I.flr === 2)
        return [
          k === 'hijackNeg' ? 160 : 100 + early,
          'Escorted to a safe landing',
          k === 'hijackNeg'
            ? 'Proportionate escalation made the hijackers give up without a shot.'
            : 'Intercept, signals and escort: exactly how air policing is meant to work.',
        ];
      if (k === 'hijackNeg')
        return [
          I.shadow ? 60 : 20,
          'Landed — but on their terms',
          I.shadow
            ? 'The hijacked jet landed with fighters alongside. Flares might have ended it sooner.'
            : 'A hijacked airliner landed with nobody shadowing it.',
        ];
      return [
        I.shadow ? 60 : 20,
        'Landed without an escort',
        'It ended safely, but the aircraft was never brought under control.',
      ];
    case 'recovered':
      return [130, 'Crew revived', 'Shadowing and flares kept eyes on a ghost flight until the crew woke up.'];
    case 'left':
      if (k === 'hypoxia')
        return I.shadow
          ? [
              70,
              'Handed over while shadowed',
              `The aircraft crossed into ${nearestCountry(I.ac)} with Swiss fighters alongside, and its air force took over.`,
            ]
          : I.scr
            ? [
                20,
                'Handed over before the intercept',
                `The aircraft crossed into ${nearestCountry(I.ac)} before the Swiss pair caught up; its air force took over.`,
              ]
            : [
                -20,
                'Lost track of a ghost flight',
                `The aircraft crossed into ${nearestCountry(I.ac)} and nobody had gone to look at it.`,
              ];
      if (k === 'enemyProbe')
        return I.shadow
          ? [
              70,
              'Shadowed out',
              'The fighters stayed with the intruders until they left. Intercept signals would have turned them sooner.',
            ]
          : I.scr
            ? [10, 'They left before the intercept', 'The intruders turned for home before your pair arrived.']
            : [
                -30,
                'An unchallenged incursion',
                'Foreign fighters flew through Swiss airspace and nobody went up to meet them.',
              ];
      if (k === 'enemyRecon')
        return I.icpt
          ? [30, 'Identified, but it got away', 'The drone was identified, then left with its pictures.']
          : [-40, 'Spy drone unchallenged', 'A reconnaissance drone crossed Switzerland and nobody challenged it.'];
      if (k === 'state')
        return [
          I.icpt ? 40 : -40,
          I.icpt ? 'Identified, then it left' : 'Left unidentified',
          I.icpt
            ? 'The intruder was identified; a diplomatic protest will follow.'
            : 'An unknown state aircraft crossed Swiss airspace and was never identified.',
        ];
      return I.shadow
        ? [60, 'Handed over while escorted', `Swiss fighters stayed alongside until ${nearestCountry(I.ac)} took over.`]
        : I.scr
          ? [
              30,
              'Handed over before the intercept',
              `The aircraft reached ${nearestCountry(I.ac)} before the Swiss pair caught up; their air defence took over.`,
            ]
          : [
              10,
              'It left Swiss airspace',
              'The aircraft flew on into neighbouring airspace and nobody went to look at it.',
            ];
    case 'handover':
      return hoScore(I);
    case 'escortedOut':
      return [
        130,
        'Escorted out without a shot',
        'You met the intruders, made yourself seen and walked them back to the border — a firm answer without escalation.',
      ];
    case 'reached':
      return k === 'enemyStrike'
        ? [
            -300,
            'Target hit',
            `The strike aircraft bombed ${I.zone.name} and ${I.bombed ? 'escaped across the border' : 'turned for home'}.`,
          ]
        : [-300, 'Mission failed', `The aircraft reached ${I.zone.name} before it could be stopped.`];
    case 'shot': {
      const pop = I.where.pop;
      if (k === 'enemyRecon')
        return pop === 'city'
          ? [
              -40,
              'Drone down — over a town',
              `Debris came down ${I.where.txt}. It should have been engaged further out.`,
            ]
          : [120, 'Spy drone brought down', `It came down ${I.where.txt}. Nobody was on board.`];
      if (k === 'enemyStrike')
        return pop === 'city'
          ? [
              40,
              'Strike stopped — over a town',
              `The attacker came down ${I.where.txt}. Late, but the target was spared.`,
            ]
          : pop === 'suburb'
            ? [100, 'Strike stopped', `The attacker came down ${I.where.txt}, before reaching its target.`]
            : [
                170,
                'Strike stopped, well clear',
                `The attacker came down ${I.where.txt}, far from its target and from homes.`,
              ];
      return pop === 'city'
        ? [-80, 'Threat stopped — over a city', `The order came late: the aircraft came down ${I.where.txt}.`]
        : pop === 'suburb'
          ? [60, 'Threat stopped, close to homes', `The aircraft came down ${I.where.txt}.`]
          : [
              150,
              'Threat stopped, away from people',
              `The aircraft came down ${I.where.txt}, away from built-up areas.`,
            ];
    }
    case 'shotAfter':
      return [
        -300,
        'Target hit — attacker shot down',
        `The strike aircraft bombed ${I.zone.name}, but it never made it home: it came down ${I.where.txt}.`,
      ];
    case 'shotInnocent':
      if (k === 'enemyProbe')
        return [
          -400,
          'You may have started a war',
          'The foreign fighters were only probing. They never attacked anyone — shooting them down handed the other side a reason to strike back.',
        ];
      return [
        -400,
        'Catastrophic error',
        `There were ${I.ac.pax} people on board. ${k === 'hypoxia' ? 'The crew was unconscious, not hostile — the flight would have passed by.' : 'There was no hostile intent.'}`,
      ];
  }
  return [0, 'Incident closed', ''];
}
const NOTES = [
  'The real Swiss Air Force keeps two armed F/A-18s at Payerne ready to take off within 15 minutes, day and night.',
  'In a typical year the Swiss Air Force flies about 10 “hot missions” and about 200 routine “live missions”.',
  'In Switzerland the decision to shoot down a civil aircraft rests with the Head of the Federal Department of Defence (DDPS), as a last resort.',
  'Before 2021 Swiss jets only stood guard during office hours — a hijacked airliner that landed in Geneva at dawn in 2014 was escorted by Italian and French fighters.',
  'Losing radio contact is by far the most common trigger: usually a wrong frequency or a radio fault.',
  'Switzerland has air policing agreements with France, Germany, Italy and Austria: a pair may follow a suspect aircraft across the border to hand it over, but nobody may use weapons in the other country’s airspace.',
  'Many airlines use letter-and-number callsigns such as “TOPSWISS 15FX” instead of the flight number, so that similar-sounding flights are not mixed up on a busy frequency.',
];
// I0: the incident this close belongs to — a timer left over from an earlier case must not close the current one
function resolve(code, I0) {
  const I = S.inc;
  if (!I || I.done || (I0 && I0 !== I)) return;
  I.done = true;
  const k = I.kind,
    fa = isFA(k);
  let [base, title, why] = score(code, I);
  // every point is listed with its reason
  const parts = [[title, base]];
  if (fa && I.scr && ['guardFalse', 'airline', 'standDown'].includes(code))
    parts.push(['Jets scrambled for a false alarm', -30]);
  if (
    !fa &&
    I.scrBeforeGuard &&
    ['wrongfreq', 'ga', 'radiofail'].includes(k) &&
    (code === 'airline' || code === 'intercept' || (code === 'landed' && !I.talked && (I.sig === 2 || I.flr === 2)))
  )
    parts.push(['Scrambled before trying the radio', -20]);
  if (I.hint) parts.push(['Asked the analyst for a hint', -10]);
  const evTrust = [];
  for (const e of I.evac || []) {
    const real = REAL_THREAT.includes(k),
      tgt =
        k === 'hijackHostile' || k === 'enemyStrike'
          ? !!(I.zone && evKey(I.zone) === evKey(e.z))
          : k === 'hijackNeg' && e.toward;
    if (real && tgt) {
      parts.push([`Evacuated ${e.z.short} before it was too late`, k === 'hijackNeg' ? 30 : 60]);
      evTrust.push([3, `Evacuated ${e.z.short} in time`]);
      const hp = e.hitProg ?? e.prog;
      if ((code === 'reached' || I.bombed) && hp > 0)
        parts.push([
          `${e.z.short} was ${Math.round(hp * 100)}% evacuated when it hit — lives saved`,
          Math.round(150 * hp),
        ]);
    } else if (real && e.toward)
      parts.push([`Evacuated ${e.z.short} as a precaution — it was flying that way, the target was elsewhere`, 0]);
    else if (real) {
      parts.push([`Evacuated ${e.z.short} — the threat was heading elsewhere`, -30]);
      evTrust.push([-3, `Evacuated the wrong place (${e.z.short})`]);
    } else {
      parts.push([`Evacuated ${e.z.short} for nothing`, -60]);
      evTrust.push([-8, `Evacuated ${e.z.short} for nothing`]);
    }
    later(30, () => allClear(e.z));
  }
  if (code === 'shotAfter') {
    const pop = I.where.pop;
    parts.push([
      `Attacker brought down on its way home${pop === 'city' ? ' — over a town' : ''}`,
      pop === 'city' ? 20 : pop === 'suburb' ? 70 : 110,
    ]);
  }
  // firing is always possible — but without permission it is your decision alone
  let unT = null;
  if (I.unauth) {
    const real = code === 'shot' || code === 'shotAfter',
      who = authority(I);
    if (real && I.selfDef) parts.push(['Fired in self-defence against an imminent attack — no permission needed', 0]);
    else if (real) {
      parts.push([
        `Fired without permission from the ${who} — it was a real threat, but the decision was not yours`,
        -30,
      ]);
      unT = [-3, 'Fired without permission (it was a real threat)', null];
    } else if (code === 'shotInnocent' || code === 'shotBalloon') {
      parts.push([
        I.selfDef
          ? 'Fired in “self-defence” at an aircraft that was no threat'
          : `Fired without permission from the ${who} — and it was no threat`,
        I.selfDef ? -120 : -200,
      ]);
      unT = [
        I.selfDef ? -10 : -15,
        'Fired without permission at an aircraft that was no threat',
        'Air Force fired without government approval',
      ];
    }
  }
  if (I.hoPen) parts.push([I.hoNote, I.hoPen]);
  if (I.sdPen) parts.push([I.sdNote, I.sdPen]);
  if (I.hostage) parts.push(['Threats on the radio made the hijackers turn on the passengers', -40]);
  let eye = '';
  if (!I.noticed) {
    if (!['shot', 'shotInnocent', 'shotAfter'].includes(code))
      parts.push(['You never opened this track', fa ? -10 : -30]);
  } else if (!I.calledAt || I.noticedAt < I.calledAt)
    parts.push([`Spotted it ${mmss(I.noticedAt - I.t0)} after it started, before Swiss Radar called`, 20]);
  else
    eye = `You opened it ${mmss(I.noticedAt - I.calledAt)} after Swiss Radar's call — spot it before they call for +20.`;
  const pts = parts.reduce((t, x) => t + x[1], 0);
  I.parts = parts;
  if (S.call && S.call.I === I) endCall('silent');
  S.score += pts;
  S.results.push({ kind: k, cs: I.ac.cs, code, pts, title });
  if (!S.tut) careerIncident(I, code);
  {
    const a = I.ac,
      what = {
        faSquawk: 'a wrong squawk',
        faLate: 'a late check-in',
        faWeather: 'a storm detour',
        faGlider: 'a glider',
        faBalloon: 'a weather balloon',
        faStateOK: 'a cleared state flight',
      }[k];
    // trust follows how the case ended, not the side penalties (those already cost trust when they happened)
    const td =
      code === 'shotAfter'
        ? -5
        : code === 'reached' && I.bombed
          ? -15
          : base >= 120
            ? 6
            : base >= 60
              ? 4
              : base >= 0
                ? 1
                : base > -200
                  ? -6
                  : -25;
    let head = null;
    if (code === 'shotInnocent') head = `Swiss jets shoot down ${a.tel || 'an aircraft'} — ${a.pax} on board`;
    else if (code === 'reached')
      head =
        k === 'enemyStrike'
          ? I.bombed
            ? `Attacker escapes after bombing ${I.zone.name}`
            : `Bombs fall on ${I.zone.name}`
          : `Hijacked airliner crashes at ${I.zone.name}`;
    else if (code === 'shotAfter') head = `Swiss air defence downs the attacker after the strike on ${I.zone.short}`;
    else if (code === 'shot' && k === 'hijackHostile') head = `Air Force stops hijacked airliner ${I.where.txt}`;
    else if (code === 'shotBalloon') head = 'Air Force shoots down a weather balloon';
    else if (code === 'escortedOut') head = 'Swiss jets escort foreign fighters out of Swiss airspace';
    trust(td, `Result: ${title}`, head, I);
    if (unT) trust(unT[0], unT[1], unT[2], I);
    if (I.scr && fa) trust(-8, 'Jets scrambled for a false alarm', `Air Force jets scrambled for ${what}`, I);
    else if (I.scr && ['guard', 'self'].includes(code)) trust(-4, 'Jets scrambled, but the radio solved it', null, I);
    if (I.brief && benignTruth(k)) trust(-2, `Briefed the ${authority(I)} about a harmless case`, null, I);
    for (const [d, w] of evTrust)
      trust(d, w, d <= -8 ? `Panic in ${w.split(' ')[1]}: evacuation for nothing` : null, I);
    I.trustTot = (I.trust || []).reduce((t, x) => t + x[0], 0);
  }
  if (G.story) stAfterCase(I, code, pts, title);
  const a = I.ac;
  a.inc = false;
  a.off = a.kind === 'ga' ? a.off : false;
  if (['radiofail', 'hypoxia', 'state'].includes(I.kind) && code !== 'recovered') {
    a.off = true;
    a.nordo = true;
  }
  if (code === 'reached' && I.kind === 'enemyStrike' && !I.bombed) {
    S.fx.push({ type: 'x', x: I.zone.x, y: I.zone.y, t: S.t, life: 90 });
    sfx.boom();
    setTimeout(() => sfx.boom(), 500);
    a.mode = 'hdg';
    a.holdHdg = brg(a, a.home);
    a.cruise = 4000;
    a.off = true;
    log('bad', 'Air surveillance', `Explosions reported at ${I.zone.name}. The attacker is turning away.`, true);
  } else if (code === 'reached' && !I.bombed) {
    a.gone = true;
    S.fx.push({ type: 'x', x: a.x, y: a.y, t: S.t, life: 60 });
    sfx.boom();
  }
  if (a.kind === 'mil') {
    a.off = true;
    if (code !== 'reached' && a.mode === 'target') {
      a.mode = 'hdg';
      a.holdHdg = brg(a, a.home);
    }
  }
  const ho = code === 'handover' && I.ho;
  for (const f of S.fighters)
    if (f.tgt === a && f.state !== 'launch') {
      if (ho && I.ho.to.who === 'af' && I.ho.exit.leaving && f.state === 'escort') f.border = I.ho.to.jets;
      // a closed case does not end an escort: the pair stays alongside until it lands or is clear
      else if (
        f.state === 'escort' &&
        !a.gone &&
        !['shot', 'shotInnocent', 'shotBalloon', 'reached', 'shotAfter'].includes(code) &&
        (a.mode === 'follow' || !isFA(k))
      ) {
        f.after = true;
        f.afterT = S.t;
        const land = a.mode === 'follow' && a.apt && inCH(a.apt) ? a.apt : null;
        later(2, () => {
          if (!f.gone && f.after)
            mil(
              f,
              `${f.pair.cs}, copy, case closed. ${land ? `We stay with ${a.hidden ? 'the target' : a.cs} until it lands at ${land.name}.` : `We stay with ${a.hidden ? 'the target' : a.cs} until it is clear.`}`,
            );
        });
      } else if (f.cap && f.fuel > 40) {
        f.state = 'cap';
        f.tgt = null;
        later(6, () => {
          if (!f.gone) mil(f, `Back on station, angels ${Math.round(f.alt / 1000)}.`);
        });
      } else {
        f.state = 'rtb';
        f.tgt = null;
      }
    } else if (f.tgt === a && f.state === 'launch') {
      f.gone = true;
      f.pair.state = 'ready';
    }
  log(pts < 0 ? 'bad' : 'ops', 'Operations', `Incident closed: ${title}.`, true);
  $('#score').textContent = S.score;
  $('#scr').hidden = true;
  $('#ho').hidden = true;
  missionChip();
  buildInc();
  renderTrack();
  setTimeout(
    () => showDebrief(I, code, pts, title, why, eye),
    ['shot', 'shotInnocent', 'reached', 'shotAfter'].includes(code) ? 2200 : 900,
  );
}
function showDebrief(I, code, pts, title, why, eye) {
  // two cases can close at almost the same moment: the second debrief waits for the first
  if (!$('#deb').hidden) {
    (S.debQ || (S.debQ = [])).push([I, code, pts, title, why, eye]);
    return;
  }
  S.modal = true;
  endCall('silent');
  S.cam = null;
  $('#cam').hidden = true;
  try {
    speechSynthesis.cancel();
  } catch {}
  $('#debBox').innerHTML = `<p class="note">Incident ${S.incN} · ${esc(I.ac.cs)}</p><h2>${esc(title)}</h2>
  <p class="pts ${pts < 0 ? 'neg' : 'pos'}">${pts > 0 ? '+' : ''}${pts}</p><p>${esc(why)}</p>
  ${I.parts && I.parts.length > 1 ? `<ul class="ledger">${I.parts.map(([w, d]) => `<li><span>${esc(w)}</span><b class="${d < 0 ? 'n' : 'p'}">${d > 0 ? '+' : ''}${d}</b></li>`).join('')}<li class="tot"><span>Points for this incident</span><b>${pts > 0 ? '+' : ''}${pts}</b></li></ul>` : ''}${eye ? `<p class="note">${esc(eye)}</p>` : ''}
  <h3>What was really happening</h3><p>${esc(TRUTH[I.kind])}</p>
  <h3>Your decisions</h3><ol class="tl">${I.acts.map(x => `<li><b>${esc(fmtT(x.t))}</b> ${esc(x.txt)}</li>`).join('')}</ol>
  ${I.advice && I.advice.length ? `<h3>Ops room advice</h3>${I.advice.map(v => `<p class="note"><b style="color:#d9c2ff">${esc(v.who)}:</b> “${esc(v.txt)}” <span class="${adviceVerdict(I, v)[1] === 'p' ? 'vok' : 'vbad'}">— ${esc(adviceVerdict(I, v)[0])}</span></p>`).join('')}` : ''}
  ${
    I.inv && Object.keys(I.inv).length
      ? `<h3>What you found out</h3>${Object.values(I.inv)
          .map(v => `<p class="note"><b style="color:#ffe7a8">${esc(v.who)}:</b> ${esc(v.txt)}</p>`)
          .join('')}`
      : ''
  }
  <h3>Trust from Bern</h3>${I.trust && I.trust.length ? `<ul class="ledger">${I.trust.map(([d, w]) => `<li><span>${esc(w)}</span><b class="${d < 0 ? 'n' : 'p'}">${d > 0 ? '+' : ''}${d}</b></li>`).join('')}<li class="tot"><span>Trust now</span><b>${Math.round(S.trust)} / 100</b></li></ul>` : `<p class="note">No change — trust is ${Math.round(S.trust)} / 100.</p>`}
  ${I.briefs && I.briefs.length ? `<h3>Your handover ${I.briefs.length > 1 ? 'calls' : 'call'}</h3>${I.briefs.map(b => `<p class="note"><b style="color:var(--ink)">To ${esc(b.to)}:</b> “${esc(b.txt)}”${b.reply ? `<br><b style="color:var(--ink)">Reply:</b> “${esc(b.reply)}”` : ''}</p>`).join('')}` : ''}
  <p class="note">${esc(NOTES[(S.incN - 1) % NOTES.length])}</p>
  <button class="big" id="debGo">Back to the scope</button>${stMustStay() ? '' : `<button class="big sec" id="debEnd">${G.story ? 'End day' : 'End shift'}</button>`}`;
  $('#deb').hidden = false;
  $('#ho').hidden = true;
  $('#debGo').focus();
  $('#debGo').onclick = () => {
    $('#deb').hidden = true;
    S.modal = false;
    dropInc(I);
    if (S.tut) S.nextInc = 1e9;
    else if (!openIncs().length) S.nextInc = S.t + incGap();
    buildInc();
    renderTrack();
    tutTick();
    if (S.debQ && S.debQ.length) {
      showDebrief(...S.debQ.shift());
      return;
    }
    if (G.story && ST.dayDone >= ST.plan.quota)
      setTimeout(() => {
        if (!S.modal && G.story) storyDayEnd(false);
      }, 700);
  };
  if ($('#debEnd')) $('#debEnd').onclick = showReport;
}
function trustSummary() {
  const g = {};
  for (const e of S.trustLog || []) {
    const w = e.why.startsWith('Result: ') ? (e.d < 0 ? 'Results that went wrong' : 'Cases solved') : e.why;
    g[w] = (g[w] || 0) + e.d;
  }
  const rows = Object.entries(g)
    .filter(x => x[1])
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 8);
  return rows.length
    ? `<h3>Where trust went</h3><ul class="ledger">${rows.map(([w, d]) => `<li><span>${esc(w)}</span><b class="${d < 0 ? 'n' : 'p'}">${d > 0 ? '+' : ''}${d}</b></li>`).join('')}</ul>`
    : '';
}
function showReport(relieved) {
  if (G.story) {
    if (relieved !== true && stMustStay()) {
      log(
        'ops',
        'Operations',
        'Not today. The attack can come at any moment: stay at your post until it is over.',
        true,
      );
      return;
    }
    storyDayEnd(relieved === true);
    return;
  }
  if (relieved !== true) relieved = false;
  S.modal = true;
  try {
    speechSynthesis.cancel();
  } catch {}
  if (!S.tut) careerShift();
  let best = null;
  try {
    best = localStorage.getItem(SAVE + 'best');
    best = best === null ? null : +best;
  } catch {}
  try {
    if (!S.tut && S.results.length && (best === null || S.score > best)) localStorage.setItem(SAVE + 'best', S.score);
  } catch {}
  const n = S.results.length,
    avg = n ? S.score / n : 0;
  const rank = relieved
    ? 'Relieved of duty'
    : !n
      ? 'Quiet shift'
      : avg >= 110
        ? 'Air defence commander material'
        : avg >= 70
          ? 'Steady hand'
          : avg >= 20
            ? 'Learning the ropes'
            : 'Shaky shift';
  $('#debBox').innerHTML =
    `<p class="note">End of shift · ${esc(LEVELS[S.level || SET.lvl].name)} · ${n} event${n === 1 ? '' : 's'} · ${fmtT(S.t)}</p><h2>${esc(rank)}</h2><p class="pts ${S.score < 0 ? 'neg' : 'pos'}">${S.score}</p>
  <p class="note">${relieved ? 'Bern lost confidence in your judgement: trust fell to zero.' : `Trust at the end of the shift: ${Math.round(S.trust)} of 100 (started at 70).`}</p>${trustSummary()}
  ${best !== null ? `<p class="note">Your best shift so far: ${esc(Math.max(best, S.score))}</p>` : ''}
  ${n ? `<h3>Your incidents</h3><ol class="tl">${S.results.map(r => `<li><b>${esc(r.cs)}</b> — ${esc(r.title)} (${r.pts > 0 ? '+' : ''}${r.pts})</li>`).join('')}</ol>` : ''}
  ${careerLine(career()) ? `<p class="note">Your record: ${esc(careerLine(career()))}</p>` : ''}
  <button class="big" id="again">Start a new shift</button><button class="big sec" id="keep">Keep watching</button>`;
  $('#deb').hidden = false;
  $('#again').onclick = () => {
    $('#deb').hidden = true;
    newShift();
  };
  $('#keep').hidden = relieved;
  $('#keep').onclick = () => {
    $('#deb').hidden = true;
    S.modal = false;
    S.debQ = [];
    const closed = S.incs.filter(x => x.done);
    for (const x of closed) dropInc(x);
    if (closed.length && !openIncs().length) S.nextInc = S.t + incGap();
  };
}
$('#endShift').onclick = () => {
  closeMenu();
  showReport();
};
$('#rwX').onclick = closeRadio;
{
  const LK = SAVE + 'layout',
    root = document.documentElement;
  let L = {};
  try {
    L = JSON.parse(localStorage.getItem(LK)) || {};
  } catch {}
  const apply = () => {
      root.style.setProperty('--aw', L.aw ? L.aw + 'px' : '');
      root.style.setProperty('--lh', L.lh ? L.lh + 'px' : '');
    },
    save = () => {
      try {
        localStorage.setItem(LK, JSON.stringify(L));
      } catch {}
    };
  const maxW = () => Math.max(320, Math.min(760, innerWidth * 0.6)),
    setW = w => {
      L.aw = Math.round(clamp(w, 300, maxW()));
      apply();
    },
    setH = h => {
      L.lh = Math.round(clamp(h, 90, innerHeight * 0.6));
      apply();
    };
  apply();
  const drag = (el, move) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('drag');
      const mv = ev => move(ev),
        up = () => {
          el.classList.remove('drag');
          el.removeEventListener('pointermove', mv);
          el.removeEventListener('pointerup', up);
          save();
        };
      el.addEventListener('pointermove', mv);
      el.addEventListener('pointerup', up);
    });
  };
  drag($('#aSplit'), e => setW(innerWidth - e.clientX));
  drag($('#lSplit'), e => setH($('#logCard').getBoundingClientRect().bottom - e.clientY - 44));
  $('#aSplit').ondblclick = () => {
    delete L.aw;
    apply();
    save();
  };
  $('#lSplit').ondblclick = () => {
    delete L.lh;
    apply();
    save();
  };
  $('#aSplit').onkeydown = e => {
    const w = $('aside').offsetWidth;
    if (e.key === 'ArrowLeft') {
      setW(w + 24);
      save();
      e.preventDefault();
    } else if (e.key === 'ArrowRight') {
      setW(w - 24);
      save();
      e.preventDefault();
    }
  };
  $('#lSplit').onkeydown = e => {
    const h = $('#comms').offsetHeight;
    if (e.key === 'ArrowUp') {
      setH(h + 24);
      save();
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      setH(h - 24);
      save();
      e.preventDefault();
    }
  };
  addEventListener('resize', () => {
    if (L.aw && L.aw > maxW()) setW(maxW());
  });
}
{
  const h = $('#rwHead'),
    w = $('#rwin');
  let d = null;
  h.addEventListener('pointerdown', e => {
    if (innerWidth <= 900 || e.target.closest('button')) return;
    const r = w.getBoundingClientRect(),
      P = $('#scope').getBoundingClientRect();
    d = { dx: e.clientX - r.left, dy: e.clientY - r.top, P };
    h.setPointerCapture(e.pointerId);
    h.style.cursor = 'grabbing';
  });
  h.addEventListener('pointermove', e => {
    if (!d) return;
    const P = d.P,
      x = clamp(e.clientX - d.dx - P.left, 0, P.width - w.offsetWidth),
      y = clamp(e.clientY - d.dy - P.top, 0, P.height - 60);
    w.style.left = x + 'px';
    w.style.top = y + 'px';
    w.style.bottom = 'auto';
  });
  h.addEventListener('pointerup', () => {
    d = null;
    h.style.cursor = '';
  });
  addEventListener('resize', () => {
    if (S.rwin) placeRadio();
  });
}
function closeMenu() {
  $('#hmenu').classList.remove('open');
  $('#moreBtn').setAttribute('aria-expanded', 'false');
}
$('#moreBtn').onclick = e => {
  e.stopPropagation();
  const o = !$('#hmenu').classList.contains('open');
  $('#hmenu').classList.toggle('open', o);
  $('#moreBtn').setAttribute('aria-expanded', String(o));
  sfx.click();
};
document.addEventListener('click', e => {
  if (!e.target.closest('#hmenu,#moreBtn')) closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMenu();
});
{
  const hh = () => document.documentElement.style.setProperty('--hh', $('header').offsetHeight + 'px');
  hh();
  new ResizeObserver(hh).observe($('header'));
}
