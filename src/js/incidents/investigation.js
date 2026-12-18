/* ---------- investigation ---------- */
const INV = {
  ops: ['Call the airline', 30],
  acars: ['Send ACARS to the cockpit', 40],
  rec: ['Get Swiss Radar’s recording', 25],
  pax: ['Flight plan and passengers', 20],
  dip: ['Check diplomatic clearances', 20],
  met: ['Ask MeteoSwiss', 20],
  nb: ['Ask the neighbouring air force', 30],
};
function invOptions(I) {
  const a = I.ac,
    o = [];
  const al = a.airline && !a.airline.priv && !a.hidden;
  if (al) o.push('ops', 'acars');
  if (a.ci && !a.hidden) o.push('rec');
  if (al) o.push('pax');
  if (a.hidden || a.kind === 'state' || a.kind === 'mil' || a.statecl) o.push('dip');
  if (a.hidden || a.kind === 'mil') o.push('met', 'nb');
  return o;
}
function invAnswer(I, id) {
  const a = I.ac,
    k = I.kind,
    T = a.tel,
    R = (who, txt, o = {}) => ({ who, txt, ...o }),
    ops = a.airline ? `${a.airline.name.split(' ')[0]} operations` : 'Operations';
  if (id === 'ops')
    return (
      {
        wrongfreq: R(
          ops,
          'We reached the crew on the company channel. They had dialled the wrong frequency and are switching now.',
          { ev: 1, fix: 12 },
        ),
        faLate: R(
          ops,
          'Sorry — the crew was on our company frequency sorting out a passenger problem. We have told them to call Swiss Radar.',
          { ev: 1, fix: 12 },
        ),
        radiofail: R(
          ops,
          a.sqk === '7600'
            ? `The crew sent us a datalink message: both radios failed. They are squawking 7600 and continuing to ${a.dest.split(' (')[0]}. No other problem.`
            : `The crew sent us a datalink message: both radios failed. We reminded them to squawk 7600 — they are setting it now and continuing to ${a.dest.split(' (')[0]}. No other problem.`,
          { ev: 1, sq7600: 1 },
        ),
        hypoxia: R(
          ops,
          'We cannot reach them either. Their last automatic message was a cabin pressure warning — nothing since.',
          { bad: 1 },
        ),
        hijackNeg: R(ops, 'We asked the crew our security question. The answer was wrong. We are very worried.', {
          bad: 1,
        }),
        hijackHostile: R(
          ops,
          'No reply from the crew. Their last position report was normal — this is not a planned diversion.',
          { bad: 1 },
        ),
        faSquawk: R(
          ops,
          'We asked the crew our security question and they answered correctly. They say they set the wrong transponder code.',
          { ev: 1, fix: 15 },
        ),
        faWeather: R(
          ops,
          'The crew sent a datalink message: deviating around a storm cell, they could not get through on the frequency.',
          { ev: 1, fix: 15 },
        ),
      }[k] || R(ops, 'Nothing unusual from our side.')
    );
  if (id === 'acars') {
    const w = `ACARS reply from ${a.cs}`;
    return (
      {
        wrongfreq: R(w, `PLS CONFIRM FREQ. WE ARE ON ${I.wrongF || '135.725'} BUT NOBODY ANSWERS.`, { ev: 1 }),
        radiofail: R(
          w,
          a.sqk === '7600'
            ? 'BOTH VHF U/S. SQUAWKING 7600. CONT TO DEST. ALL ELSE NORMAL.'
            : 'BOTH VHF U/S. SORRY, FORGOT 7600 — SETTING NOW. CONT TO DEST. ALL ELSE NORMAL.',
          { ev: 1, sq7600: 1 },
        ),
        hijackNeg: R(w, 'ALL OK. DO NOT SEND JETS.', { bad: 1 }),
        faSquawk: R(w, 'SORRY WRONG SQUAWK. CORRECTING NOW. ALL NORMAL.', { ev: 1, fix: 10 }),
        faLate: R(w, 'SORRY BUSY ON COMPANY FREQ. CALLING SWISS RADAR NOW.', { ev: 1, fix: 10 }),
        faWeather: R(w, 'DEVIATING WX. FREQ BLOCKED. WILL CALL.', { ev: 1, fix: 10 }),
      }[k] || R('ACARS', 'No reply to the datalink message.', { bad: k === 'hypoxia' || k === 'hijackHostile' })
    );
  }
  if (id === 'rec') {
    const w = 'Swiss Radar recording';
    return (
      {
        wrongfreq: R(
          w,
          `Assigned ${I.rightF || '135.275'}, read back ${I.wrongF || '135.725'}. They went to the wrong frequency.`,
          { ev: 1 },
        ),
        radiofail: R(
          w,
          'The last call breaks up in a loud squeal, then the carrier drops. Sounds like a radio fault.',
          { ev: 1 },
        ),
        hypoxia: R(w, 'Their last readback is slow and slurred. That does not sound right.', { bad: 1 }),
        hijackNeg: R(w, 'In the open-microphone clip a second voice gives orders in the background.', { bad: 1 }),
        hijackHostile: R(w, 'Nothing after the last normal readback. The turn came without a word.', { bad: 1 }),
        faSquawk: R(w, `Every readback since the squawk changed sounds completely normal.`, { ev: 1 }),
        faLate: R(w, 'The last handover was normal and read back correctly. They just have not called yet.', { ev: 1 }),
        faWeather: R(w, 'A blocked transmission — you can just make out the word “weather”.', { ev: 1 }),
      }[k] || R(w, 'Nothing useful on the recording.')
    );
  }
  if (id === 'pax') {
    const w = 'Flight plan and passenger list';
    if (k === 'hijackNeg' && Math.random() < 0.7)
      return R(w, 'Two passengers booked at the last minute and paid cash. One is on a police watch list.', { bad: 1 });
    if (k === 'hijackHostile' && Math.random() < 0.6)
      return R(w, 'One passenger is on a watch list and checked no bags.', { bad: 1 });
    return R(w, `Filed ${a.orig.split(' (')[0]} to ${a.dest.split(' (')[0]}. Nothing unusual on the passenger list.`);
  }
  if (id === 'dip') {
    const w = 'Clearance office (FOCA)';
    if (k === 'faStateOK') {
      a.hidden = false;
      return R(
        w,
        `Found it: clearance ${a.statecl.clr} for ${T}, a ${a.statecl.country} state flight. It was issued this morning but never forwarded to you. Sorry.`,
        { ev: 1 },
      );
    }
    if (k === 'state' || isEnemy(k))
      return R(w, 'No diplomatic clearance on file for any flight like this today.', { bad: 1 });
    return R(w, 'Nothing on file — clearances are only for state aircraft.');
  }
  if (id === 'met') {
    const w = 'MeteoSwiss Payerne';
    if (k === 'faBalloon')
      return R(
        w,
        `Yes, that is ours: we launched a weather balloon about ${Math.round(a.launchMin + (S.t - I.t0) / 60)} minutes ago. It climbs about 1,000 feet a minute and drifts with the wind.`,
        { ev: 1 },
      );
    if (k === 'faGlider')
      return R(
        w,
        'No balloon of ours — but there are strong thermals north of Zurich today and the gliding clubs are flying. A slow target without a transponder fits a glider.',
        { ev: 1 },
      );
    return R(w, 'No balloon launches anywhere near there.');
  }
  if (id === 'nb') {
    const c = nearestCountry(a),
      w = AD[c] ? AD[c].name : 'Neighbouring air force';
    if (k === 'faStateOK')
      return R(w, `That is a ${a.statecl.country} state flight. As far as we know it is cleared through Switzerland.`, {
        ev: 1,
      });
    return (
      {
        state: ['Not one of ours. It crossed our airspace without a flight plan.', 1],
        enemyProbe: ['Not ours. They came in fast from the border with no IFF.', 1],
        enemyRecon: ['We saw it too — slow, no transponder, not ours.', 1],
        enemyStrike: ['Not ours, and it came in very low. Treat it as hostile.', 1],
      }[k] || ['We see nothing unusual on our side.', 0]
    ).reduce((t, b) => R(w, t, { bad: b }));
  }
}
// the crew of a radio failure switches the transponder to 7600 — what their messages say and what the scope shows must match
function set7600(I) {
  const a = I.ac;
  if (a.sqk === '7600') return;
  a.sqk = '7600';
  act('Transponder changed to 7600 (radio failure).');
  if (S.sel === a) renderTrack();
  buildInc();
}
function investigate(id) {
  const I = I_();
  if (!I || I.invBusy || (I.inv && I.inv[id])) return;
  engage();
  const [label, dur] = INV[id];
  I.invBusy = id;
  log(
    'aoc',
    'Operations',
    {
      ops: `Calling the ${I.ac.airline ? I.ac.airline.name.split(' ')[0] : 'airline'} operations centre.`,
      acars: `Sending a datalink message to the cockpit of ${I.ac.cs}.`,
      rec: 'Asking Swiss Radar for the last recording.',
      pax: 'Pulling the flight plan and passenger list.',
      dip: 'Checking with the clearance office.',
      met: 'Calling MeteoSwiss.',
      nb: 'Calling the neighbouring air defence.',
    }[id],
    true,
  );
  act(`Investigation: ${label.toLowerCase()}.`);
  buildInc();
  later(dur * rnd(0.8, 1.15), () => {
    I.invBusy = null;
    if (I.done) return;
    const r = invAnswer(I, id);
    (I.inv || (I.inv = {}))[id] = r;
    if (r.ev) I.invEv = true;
    if (r.bad) I.invBad = true;
    log('inv', r.who, r.txt, true);
    act(`${r.who}: ${r.txt}`);
    if (r.sq7600 && I.ac.sqk !== '7600')
      later(4, () => {
        if (!I.done) set7600(I);
      });
    if (r.fix) {
      settle(I, 'airline', 'The airline reached the crew. They are calling Swiss Radar now.');
    }
    if (r.fix)
      later(r.fix, () => {
        if (I.done) return;
        const a = I.ac;
        if (I.kind === 'faSquawk' && a.realSqk) a.sqk = a.realSqk;
        xmit(
          a,
          a.tel,
          `Swiss Radar, ${a.tel}, ${I.kind === 'faSquawk' ? 'squawk corrected, apologies' : 'back with you, apologies'}.`,
          'ac',
          { ops: true },
        );
        later(3, () => {
          xmit(a, 'Swiss Radar', `${a.tel}, roger, identified.`, 'atc');
          resolve('airline', I);
        });
      });
    buildInc();
  });
}

/* ---------- talking to them on 121.5 ---------- */
const TALK_KINDS = ['hijackNeg', 'hijackHostile', 'state', 'faStateOK', 'enemyProbe'];
function talkOpts(I) {
  const k = I.kind,
    apt = (I.ac.apt && I.ac.apt.name) || 'Geneva';
  return [
    ['calm', k === 'enemyProbe' ? 'Identify yourselves.' : 'Stay calm. Tell us what you need.'],
    [
      'offer',
      k === 'enemyProbe'
        ? 'Turn back now and this ends here.'
        : k === 'hijackNeg' || k === 'hijackHostile'
          ? `Land at ${apt} and you will be heard.`
          : 'Land at Payerne and we will sort out the clearance.',
    ],
    ['firm', k === 'enemyProbe' ? 'Leave Swiss airspace now.' : 'Follow our fighters and land now.'],
    ['threat', 'Comply, or we will use force.'],
  ];
}
function sayTo(opt) {
  const I = I_();
  if (!I || I.talkBusy || I.pending) return;
  const a = I.ac,
    k = I.kind,
    o = talkOpts(I).find(x => x[0] === opt);
  engage();
  I.talkBusy = true;
  I.guard = 1;
  I.talkN = (I.talkN || 0) + 1;
  const to = a.hidden ? 'Unidentified aircraft' : a.tel;
  xmit(a, 'Air Force on 121.5', `${to}, Swiss Air Force. ${o[1]}`, 'aoc', { ops: true });
  act(`On 121.5: “${o[1]}”`);
  if (I.tension == null) I.tension = 2;
  later(rnd(6, 9), () => {
    I.talkBusy = false;
    if (I.done) {
      buildInc();
      return;
    }
    let r = null,
      comply = false;
    const who = k === 'state' ? 'KONDOR 41' : a.hidden ? 'Unknown station' : a.tel,
      apt = (a.apt && a.apt.name) || 'Geneva';
    if (k === 'hijackNeg') {
      if (opt === 'calm') {
        I.tension = Math.max(0, I.tension - 1);
        I.known = true;
        r = pick([
          `We want to land in ${apt} and speak to the press.`,
          `We need to land. We want to talk to our embassy.`,
        ]);
      } else if (opt === 'offer') {
        if (I.known && I.tension <= 1) comply = true;
        else r = 'Heard by whom? You do not even know what we want.';
      } else if (opt === 'firm') {
        if (I.tension <= 0) comply = true;
        else {
          I.tension++;
          r = 'Do not tell us what to do!';
        }
      } else {
        I.tension += 2;
        if (I.tension >= 4 && !I.hostage) {
          I.hostage = true;
          r = 'Back off, or the passengers pay for it!';
          act('The hijackers threatened the passengers.');
          sfx.denied();
        } else r = 'You would not dare.';
      }
      if (comply) {
        r = `…All right. We will land at ${apt}. Keep your jets back.`;
        I.talked = true;
        I.flr = 2;
        a.escorted = !!I.f;
        act(`Talked down: they agreed to land at ${apt}.`);
        sfx.chime();
      }
    } else if (k === 'hijackHostile') {
      I.hostileWord = true;
      r = opt === 'offer' ? null : pick(['You cannot stop this.', 'Stay away from us.', 'Do what you must.']);
      act('The voice on 121.5 makes the hostile intent clear.');
    } else if (k === 'state') {
      if (opt === 'calm') r = `State flight, diplomatic clearance ${I.fakeClr || 'CH-4471'}. We continue.`;
      else if ((opt === 'offer' || opt === 'firm') && I.icpt && Math.random() < 0.65) {
        comply = true;
      } else if (opt === 'threat' && Math.random() < 0.5) {
        comply = true;
      } else r = opt === 'threat' ? 'This will be a diplomatic incident.' : 'We continue to our destination.';
      if (comply) {
        r = 'Understood. Following you to Payerne.';
        const apt2 = { ...BASES[0], app: 50, id: 'LSMP' };
        I.sig = 2;
        a.escorted = !!I.f;
        a.mode = 'follow';
        a.apt = apt2;
        a.route = [fixAt(apt2, 50, 12), apt2];
        a.wp = 0;
        a.kind = 'arr';
        act('The state aircraft agreed to land at Payerne.');
      }
    } else if (k === 'faStateOK') {
      a.hidden = false;
      I.invEv = true;
      r =
        opt === 'calm'
          ? `${a.tel}, state flight, clearance ${a.statecl.clr}. Please check with your clearance office.`
          : opt === 'threat'
            ? 'Understood — but please check our clearance first!'
            : 'We would rather not divert — our clearance is valid. Please check.';
    } else if (k === 'enemyProbe') {
      if (opt === 'calm') r = 'We are in international airspace.';
      else if (
        ((opt === 'offer' || opt === 'firm') && I.icpt && Math.random() < 0.7) ||
        (opt === 'threat' && Math.random() < 0.5)
      ) {
        r = 'Copy. Turning back.';
        I.sig = 2;
        a.route = [fixAt(a, brg(a, a.home), 50)];
        a.wp = 0;
        a.mode = 'route';
        act('The intruders turned back toward the border.');
        sfx.chime();
      } else r = 'Negative.';
    }
    if (r) {
      (I.heard || (I.heard = [])).push(r);
      xmit(a, who, r, 'ac', { ops: true });
    } else xmit(a, '—', 'No reply.', 'sys', { ops: true });
    buildInc();
  });
  buildInc();
}
