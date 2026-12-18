/* ---------- brief and hand over ---------- */
const ASSESS = [
  [
    'comms',
    'Radio problem — no threat',
    'Wrong frequency or radio failure; otherwise flying normally',
    'radio problem only, no threat',
    'radio problem',
  ],
  [
    'incap',
    'Crew may be incapacitated',
    'No reaction to anything, flying straight on autopilot',
    'crew probably incapacitated, no reaction, flying on autopilot',
    'incapacitated crew',
  ],
  [
    'infr',
    'Airspace infringement',
    'Lost or careless pilot, no hostile intent',
    'airspace infringement, no hostile intent',
    'airspace infringement',
  ],
  [
    'state',
    'Military or state aircraft',
    'Foreign military or government flight without clearance',
    'foreign military or state aircraft without clearance',
    'foreign military or state flight',
  ],
  [
    'hijack',
    'Possible hijack',
    'Signs of unlawful interference on board',
    'possible unlawful interference on board',
    'hijack',
  ],
  ['hostile', 'Hostile intent', 'Could be used as a weapon', 'hostile intent, renegade', 'hostile aircraft'],
];
const ASL = Object.fromEntries(ASSESS.map(x => [x[0], x]));
const TRUTHA = {
  faSquawk: 'none',
  faLate: 'none',
  faWeather: 'none',
  faGlider: 'none',
  faBalloon: 'none',
  faStateOK: 'none',
  wrongfreq: 'comms',
  radiofail: 'comms',
  ga: 'infr',
  state: 'state',
  hypoxia: 'incap',
  hijackNeg: 'hijack',
  hijackHostile: 'hostile',
  enemyProbe: 'mil',
  enemyRecon: 'mil',
  enemyStrike: 'hostile',
};
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
function exitInfo(a) {
  // walk the aircraft's future path: its route, its target, or straight ahead
  const pts = [{ x: a.x, y: a.y }];
  if ((a.mode === 'route' || a.mode === 'follow') && a.route)
    for (let i = a.wp; i < a.route.length; i++) pts.push(a.route[i]);
  else if (a.mode === 'target' && a.tgt) pts.push({ x: a.tgt.x, y: a.tgt.y });
  else pts.push(ahead(a, 170));
  const last = pts[pts.length - 1],
    apt = AIRPORTS.find(p => dist(p, last) < 1.5);
  if (apt && a.kind !== 'ga' && a.mode !== 'target') return { stays: true, dest: `${apt.name} (${apt.id})` };
  if (a.kind === 'ga') return { stays: true, dest: a.dest };
  let was = inCH(a),
    s = 0;
  for (let i = 1; i < pts.length; i++) {
    const A = pts[i - 1],
      B = pts[i],
      L = dist(A, B);
    for (let u = 1; u <= L; u += 1) {
      const p = { x: A.x + ((B.x - A.x) * u) / L, y: A.y + ((B.y - A.y) * u) / L };
      if (inCH(p)) was = true;
      else if (was) {
        const un = unitFor(brg({ x: 0, y: 0 }, p));
        return {
          leaving: true,
          t: ((s + u) / Math.max(a.gs, 60)) * 3600,
          pt: p,
          unit: un,
          country: COUNTRY[un[2]],
          place: nearTown(p),
        };
      }
    }
    s += L;
  }
  if (!inCH(a) && !was) {
    const un = unitFor(brg({ x: 0, y: 0 }, a));
    return {
      leaving: true,
      t: 0,
      pt: { x: a.x, y: a.y },
      unit: un,
      country: COUNTRY[un[2]],
      place: nearTown(a),
      outside: true,
    };
  }
  return { stays: true, dest: null };
}
const minsTxt = t => `${Math.max(1, Math.round(t / 60))} minute${Math.round(t / 60) > 1 ? 's' : ''}`;
function hoRecipients(I) {
  const a = I.ac,
    e = I.hoExit;
  const un = e.leaving ? e.unit : unitFor(brg({ x: 0, y: 0 }, ahead(a, 60))),
    ctry = COUNTRY[un[2]],
    ad = AD[ctry];
  const tl = e.leaving
    ? e.t < 30
      ? `already over ${ctry}`
      : `reaches ${ctry} in about ${minsTxt(e.t)}`
    : 'not heading their way';
  const civ = a.kind === 'ga' ? a.fis || 'Zurich Information' : 'Swiss Radar';
  return [
    {
      who: 'radar',
      unit: civ,
      sub:
        a.kind === 'ga'
          ? `Swiss flight information ${FISF[civ] || ''} · keeps calling the pilot`
          : 'Swiss air traffic control · keeps the track, clears its route',
    },
    {
      who: 'atc',
      unit: un[2],
      country: ctry,
      far: !e.leaving || e.t > 1200,
      sub: `${ctry} air traffic control, next sector · ${tl}`,
    },
    {
      who: 'af',
      unit: ad.name,
      centre: ad.centre,
      jets: ad.jets,
      country: ctry,
      far: !e.leaving || e.t > 900,
      sub: `${ad.centre} · ${tl}`,
    },
  ];
}
function evidence(I) {
  const a = I.ac,
    out = [];
  if (I.heard && I.heard.length) out.push(`on 121.5 they said “${I.heard[I.heard.length - 1]}”`);
  else
    out.push(
      I.guardTries
        ? `no reply to ${I.guardTries} call${I.guardTries > 1 ? 's' : ''} on 121.5`
        : 'not yet called on 121.5',
    );
  if (I.vid) out.push(`identified by ${I.vidBy}: ${I.vid}`);
  else if (I.f && I.f.state !== 'rtb' && !I.f.gone) out.push(`${I.f.pair.cs} on the way, not yet alongside`);
  else out.push('not visually identified');
  if (a.sqk === '7600' || a.sqk === '7500') out.push(`transponder ${a.sqk}`);
  if (I.sig === 2 || I.flr === 2) out.push('now following our fighters');
  else if (I.flr === -1) out.push('ignored intercept signals and warning flares');
  else if (I.sig === -1) out.push('ignored intercept signals');
  const th = threatInfo(I);
  if (th) out.push(`on course for ${th.z.name}`);
  if (I.invEv) out.push('our checks with other units found nothing wrong');
  if (I.invBad) out.push('our checks with other units raised concerns');
  return out;
}
const hasEvidence = I => !!((I.heard && I.heard.length) || I.vid || I.invEv || (I.ac.sqk === '7600' && !isFA(I.kind)));
function fighterLine(I, to, e) {
  const f = I.f;
  if (!f || f.gone || f.state === 'rtb') return '';
  if (f.state === 'launch') return `${f.pair.cs} is called off.`;
  if (f.state === 'escort' && to.who === 'af' && e.leaving) return `${f.pair.cs} stays alongside up to the border.`;
  return `${f.pair.cs} breaks off and returns to base.`;
}
function briefText(I, as, to) {
  const a = I.ac,
    e = I.hoExit,
    id = a.hidden ? 'an unidentified aircraft' : `${a.tel}, ${TYPES[a.type][0]}, ${a.reg}`;
  const route = e.stays
    ? e.dest
      ? `It is inbound ${e.dest.replace(/ \(.*\)/, '')}.`
      : 'It is staying in Swiss airspace.'
    : e.t < 30
      ? `It is now over ${e.country}.`
      : `It crosses into ${e.country} in about ${minsTxt(e.t)}, ${e.place}.`;
  const fx = fighterLine(I, to, e);
  return `${to.unit}, Swiss Air Force operations. Handover: ${id}, ${flTxt(a.alt)}, ${nearTown(a)}, heading ${h3(a.hdg)}, ${Math.round(a.gs)} knots, squawk ${a.sqk}. ${route} Assessment: ${as ? ASL[as][3] : '…'}. ${cap(evidence(I).join('; '))}.${fx ? ' ' + fx : ''}`;
}
let hoSel = { as: null, to: null };
function openHandover() {
  const I = I_();
  if (!I || I.hoBusy || I.handed) return;
  engage();
  I.hoExit = exitInfo(I.ac);
  const R = hoRecipients(I);
  hoSel = { as: null, to: null };
  const a = I.ac,
    e = I.hoExit;
  $('#hoTgt').innerHTML =
    `<small>Track</small>${esc(a.hidden ? 'UNKNOWN TRACK' : `${a.cs} · ${a.tel}`)} · ${esc(flTxt(a.alt))} · HDG ${h3(a.hdg)} · ${Math.round(a.gs)} KT · SQK ${esc(a.sqk)}`;
  $('#hoExit').textContent = e.stays
    ? e.dest
      ? `Stays in Swiss airspace: inbound ${e.dest}.`
      : 'Stays in Swiss airspace on its present track.'
    : e.t < 30
      ? `Already outside Swiss airspace, over ${e.country}.`
      : `Leaves Swiss airspace into ${e.country} in about ${minsTxt(e.t)}, ${e.place}.`;
  $('#hoAs').innerHTML = ASSESS.map(
    ([k, l, d]) =>
      `<label class="hoopt"><input type="radio" name="hoas" value="${k}"><b>${esc(l)}</b><small>${esc(d)}</small></label>`,
  ).join('');
  $('#hoTo').innerHTML = R.map(
    (r, i) =>
      `<label class="hoopt${r.far ? ' far' : ''}"><input type="radio" name="hoto" value="${i}"><b>${esc(r.unit)}</b><small>${esc(r.sub)}</small></label>`,
  ).join('');
  const upd = () => {
    document.querySelectorAll('#ho .hoopt').forEach(l => l.classList.toggle('on', l.querySelector('input').checked));
    $('#hoTxt').textContent = hoSel.to ? briefText(I, hoSel.as, hoSel.to) : 'Choose who you are calling.';
    $('#hoGo').disabled = !(hoSel.as && hoSel.to);
  };
  $('#hoAs').onchange = ev => {
    hoSel.as = ev.target.value;
    sfx.click();
    upd();
  };
  $('#hoTo').onchange = ev => {
    hoSel.to = R[+ev.target.value];
    sfx.click();
    upd();
  };
  upd();
  const was = !$('#ho').hidden;
  $('#ho').hidden = false;
  if (!was) {
    sfx.click();
    $('#hoAs input').focus();
  }
}
$('#hoCancel').onclick = () => {
  $('#ho').hidden = true;
};
$('#hoGo').onclick = () => doHandover();
function hoReply(I, as, to, e) {
  const benign = ['comms', 'infr', 'incap'].includes(as),
    cs = I.ac.hidden ? 'the unknown track' : I.ac.tel,
    lbl = ASL[as][4];
  if (to.who === 'radar') {
    if (!benign)
      return {
        ok: false,
        why: 'that is air defence business',
        txt: `${to.unit} supervisor. A ${lbl} is air defence business, not something air traffic control can take. It stays with you.`,
      };
    return {
      ok: true,
      txt: `${to.unit} supervisor. Copied: ${cs}, ${ASL[as][3]}. ${as === 'comms' ? 'We keep its route clear and expect it to follow its flight plan.' : as === 'infr' ? 'We keep calling the pilot and warn other traffic.' : 'We keep other traffic well away from it.'} We have it.`,
    };
  }
  if (to.who === 'atc') {
    if (!e.leaving || e.t > 1200)
      return {
        ok: false,
        why: 'it is not coming their way yet',
        txt: `${to.unit} supervisor. ${e.leaving ? `That aircraft is still ${minsTxt(e.t)} from our boundary` : 'That aircraft is not heading for our airspace'} — call us back nearer the time.`,
      };
    if (!benign)
      return {
        ok: false,
        why: 'that is one for the air defence',
        txt: `${to.unit} supervisor. A ${lbl} sounds like one for the air defence, not for us. Please call them.`,
      };
    return {
      ok: true,
      txt: `${to.unit} supervisor. Copied: ${cs}, ${ASL[as][3]}. We expect it at the boundary and keep its route clear. Thanks for the call.`,
    };
  }
  const ad = `${to.unit}, ${to.centre.split(',')[0]}`;
  if (!e.leaving || e.t > 900)
    return {
      ok: false,
      why: 'it is not heading for their border',
      txt: `${ad}. Negative — ${e.leaving ? `that track is ${minsTxt(e.t)} from our border` : 'that track is inside Swiss airspace and not heading our way'}. It is yours; call us again when it is closer.`,
    };
  const esc_ = I.f && I.f.state === 'escort';
  return {
    ok: true,
    txt: `${ad}. Copied: ${cs}, ${ASL[as][3]}. We take it at the border — ${['comms', 'infr'].includes(as) ? `our ${to.jets.split(' ')[1]} will have a look` : `our ${to.jets.split(' ')[1]} are scrambling`}.${esc_ ? ' Your pair can stay with it up to the border.' : ''}`,
  };
}
function doHandover() {
  const I = I_();
  if (!I || I.hoBusy || I.handed) return;
  const as = hoSel.as,
    to = hoSel.to;
  if (!as || !to) return;
  $('#ho').hidden = true;
  I.hoBusy = true;
  engage();
  I.hoExit = exitInfo(I.ac);
  const txt = briefText(I, as, to),
    e = I.hoExit;
  sfx.pickup();
  log('brief', `You to ${to.unit} (phone)`, txt, true);
  xmit(I.ac, `Air Force to ${to.unit} (phone)`, txt, 'brief', { quiet: true });
  act(`Phoned ${to.unit} to hand over the track as a ${ASL[as][4]}.`);
  (I.briefs || (I.briefs = [])).push({ to: to.unit, txt });
  later(6, () => {
    I.hoBusy = false;
    if (I.done) {
      buildInc();
      return;
    }
    const r = hoReply(I, as, to, e);
    sfx.pickup();
    log('phone', `${to.unit} (phone)`, r.txt, true);
    speak(r.txt, 'phone');
    xmit(I.ac, `${to.unit} (phone)`, r.txt, 'phone', { quiet: true });
    I.briefs[I.briefs.length - 1].reply = r.txt;
    if (!r.ok) {
      act(`${to.unit} declined: ${r.why}.`);
      sfx.denied();
      buildInc();
      return;
    }
    act(`${to.unit} accepted the handover.`);
    sfx.granted();
    I.ho = { as, to, exit: e, txt };
    const tr = TRUTHA[I.kind];
    if (tr === 'hijack' || tr === 'hostile') {
      trapHandover(I, as, to);
      return;
    }
    resolve('handover', I);
  });
  buildInc();
}
function trapHandover(I, as, to) {
  // the receiving unit took it — but it was never harmless
  const a = I.ac;
  I.handed = { to, t: S.t };
  I.hoPen = TRUTHA[I.kind] === 'hostile' ? -120 : -60;
  I.hoNote = `Handed a ${I.kind === 'hijackNeg' ? 'hijacked aircraft' : I.kind === 'enemyStrike' ? 'strike aircraft' : 'renegade'} over as a ${ASL[as][4]}`;
  for (const f of S.fighters)
    if (f.tgt === a) {
      if (f.state === 'launch') {
        f.gone = true;
        f.pair.state = 'ready';
      } else {
        mil(f, 'Breaking off, returning to base.');
        f.state = 'rtb';
        f.tgt = null;
      }
    }
  I.scr = 0;
  I.f = null;
  I.shadow = false;
  S.cam = null;
  $('#cam').hidden = true;
  later(rnd(16, 26), () => {
    if (I.done) return;
    I.handed = null;
    const z = threatInfo(I),
      cs = a.hidden ? 'the unknown track' : a.tel;
    const txt = `Air defence, ${to.unit} again, about ${cs} — the one you handed over. It is still not talking to anybody and it ${I.kind === 'hijackNeg' ? `is descending toward ${a.apt ? a.apt.name : 'an airport'} without clearance` : z ? `is heading straight for ${z.z.name}` : 'keeps descending off its route'}. That is no ${ASL[as][4]}. It is yours again.`;
    act(`${to.unit} called back: the track is still a problem, and yours again.`);
    startCall(I, txt, `${to.unit} supervisor`, to.unit);
    buildInc();
  });
  buildInc();
  renderTrack();
}
function hoScore(I) {
  const h = I.ho,
    as = h.as,
    who = h.to.who,
    tr = TRUTHA[I.kind],
    e = h.exit,
    ev = hasEvidence(I),
    th = threatInfo(I),
    lbl = ASL[as][4];
  if (tr === 'comms') {
    if (as === 'comms') {
      let p = ev ? 120 : 50,
        why = ev
          ? 'You made sure it was only a radio problem and passed it on with a clear brief — no need to force an airliner down.'
          : 'It really was only a radio problem, but you handed it over on a guess: a call on 121.5 or a look by the fighters would have made it certain.';
      if (e.leaving && who === 'af') {
        p += 10;
        why += ` Briefing ${e.country}’s air defence saved them a scramble of their own.`;
      } else if (e.leaving && who === 'radar') {
        p -= 20;
        why += ` It was about to cross into ${e.country}: the unit across the border should have had the brief.`;
      }
      return [p, ev ? 'Clean handover' : 'Right call, thin evidence', why];
    }
    if (as === 'infr')
      return [
        ev ? 70 : 20,
        'Handed over, muddled brief',
        'It was a radio problem, not an airspace infringement — the next unit got the wrong picture.',
      ];
    if (as === 'incap')
      return [
        who === 'af' ? 60 : 30,
        'Over-cautious handover',
        'The crew was fine, only their radio was not — but at least someone kept an eye on it.',
      ];
    return [
      0,
      'False alarm passed on',
      `You told ${h.to.unit} it was a ${lbl}: they launched fighters for a crew with a radio problem.`,
    ];
  }
  if (tr === 'infr') {
    if (th) return [-30, 'Let go too early', `It was still heading for ${th.z.name} when you handed it over.`];
    if (as === 'infr' || as === 'comms')
      return ev
        ? [
            80,
            'Handed back to flight information',
            'The pilot was identified and clear of the restricted area: flight information can take it from here.',
          ]
        : [30, 'Handed back on a guess', 'Nobody had talked to the pilot or seen the aircraft yet.'];
    return [10, 'Wrong picture', 'It was a lost private pilot.'];
  }
  if (tr === 'incap') {
    if (as === 'incap' && who === 'af')
      return I.shadow
        ? [
            140,
            'Ghost flight handed over',
            `Shadowed and briefed correctly: ${e.country}’s fighters take over the silent jet at the border.`,
          ]
        : [
            70,
            'Handed over, unseen',
            'Right assessment and the right unit, but no Swiss jet had looked into the cockpit.',
          ];
    if (as === 'incap')
      return [
        -40,
        'Nobody alongside',
        'An unconscious crew cannot answer air traffic control: a ghost flight needs fighters next to it, not a controller.',
      ];
    if (who === 'af')
      return [
        I.shadow ? 40 : 0,
        'Wrong label, right hands',
        'The crew had passed out — not what your brief said, but an air force took it over.',
      ];
    return [-80, 'Misread a ghost flight', `It was no ${lbl}: both pilots were unconscious.`];
  }
  if (tr === 'state') {
    if (as === 'state' && who === 'af')
      return I.icpt
        ? [
            90,
            'Intruder identified and handed over',
            'Identified, briefed and passed to the neighbouring air force — a diplomatic protest will follow.',
          ]
        : [10, 'Handed over unidentified', 'It left without anyone having seen what it was.'];
    if (who === 'af')
      return [I.icpt ? 30 : -20, 'Handed over, wrong picture', 'It was a foreign state aircraft without clearance.'];
    return [
      -60,
      'An intruder waved through',
      'A foreign military aircraft without clearance was handed to air traffic control as a harmless problem.',
    ];
  }
  if (tr === 'none') {
    if (['comms', 'infr'].includes(as))
      return ev
        ? [
            80,
            'False alarm, handed back',
            'It was a false alarm. Handing it back to the civil side with a calm brief was fine.',
          ]
        : [40, 'False alarm, handed back on a guess', 'It was a false alarm, but you had not checked anything.'];
    return [0, 'False alarm passed on', 'It was a false alarm, but your brief made it sound dangerous.'];
  }
  if (tr === 'mil') {
    if ((as === 'state' || as === 'hostile') && who === 'af')
      return I.icpt
        ? [80, 'Intruder handed over', 'Identified, shadowed and passed to the neighbouring air force at the border.']
        : [20, 'Handed over unseen', 'Nobody had gone up to look at the intruder.'];
    if (who === 'af') return [10, 'Handed over, wrong picture', 'It was a foreign military aircraft.'];
    return [
      -60,
      'A military intruder waved through',
      'A foreign military aircraft was handed to air traffic control as a harmless problem.',
    ];
  }
  return [0, 'Handed over', ''];
}
