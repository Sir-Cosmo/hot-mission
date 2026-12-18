/* ---------- guard radio ---------- */
const GUARD_MSG = {
  check: 'Radio check',
  contact: 'Contact Swiss Radar',
  intent: 'Say intentions',
  ident: 'Squawk ident',
};
function guardText(a, m) {
  const who = a.hidden ? `Unidentified aircraft at ${flTxt(a.alt)}, ${nearTown(a)}` : a.tel;
  return {
    check: `${who}, Swiss Air Force on guard, radio check.`,
    contact: `${who}, Swiss Air Force on guard. Contact Swiss Radar on 128.050 immediately.`,
    intent: `${who}, Swiss Air Force on guard. Say your intentions.`,
    ident: `${who}, Swiss Air Force on guard. Squawk ident.`,
  }[m];
}
function callGuard(a, m) {
  if (!a || a.gone || a.isF) return;
  const J = incOf(a);
  if (J) {
    withInc(J, () => guard(m));
    return;
  }
  if (a.busy && S.t < a.busy) return;
  a.busy = S.t + 8;
  xmit(a, 'Air Force on 121.5', guardText(a, m), 'aoc', { ops: true });
  later(rnd(4, 7), () => {
    if (a.gone) return;
    const tel = a.tel;
    let r;
    if (a.nordo) {
      xmit(a, '—', 'No reply.', 'sys', { ops: true });
      return;
    }
    if (a.off && a.kind !== 'ga' && Math.random() < 0.5) {
      xmit(a, '—', "No reply — probably already on the next unit's frequency.", 'sys');
      return;
    }
    if (m === 'check')
      r =
        a.kind === 'ga'
          ? `Swiss Air Force, ${tel}, reading you five. VFR at ${Math.round(a.alt / 100) * 100} feet.`
          : `Swiss Air Force, ${tel}, reading you five by five. We're with ${a.off ? 'the next sector' : 'Swiss Radar'}.`;
    else if (m === 'contact') r = `${tel}, wilco — we're already working ${a.kind === 'ga' ? a.fis : 'Swiss Radar'}.`;
    else if (m === 'intent')
      r = a.rega
        ? `${tel}, rescue flight to ${a.dest}.`
        : a.kind === 'ga'
          ? `${tel}, VFR flight to ${a.dest}.`
          : a.kind === 'arr'
            ? `${tel}, inbound ${a.apt.name}, descending as cleared.`
            : a.kind === 'dep'
              ? `${tel}, out of ${a.apt.name}, climbing to ${flTxt(a.cruise)}, then ${a.dest}.`
              : `${tel}, overflight at ${flTxt(a.alt)}, ${a.orig} to ${a.dest}.`;
    else {
      r = `Ident, ${tel}.`;
      a.ident = S.t + 15;
    }
    xmit(a, tel, r, 'ac', { ops: true });
  });
  renderRadio();
}
function guard(m = 'contact') {
  const I = I_();
  if (!I || I.pending || settledCode(I)) return;
  if (innerWidth > 900 && S.sel === I.ac && !S.rwin) openRadio();
  I.guard = 1;
  I.guardTries++;
  I.firstGuard = I.firstGuard || S.t;
  I.pending = 1;
  const a = I.ac;
  engage();
  xmit(a, 'Air Force on 121.5', guardText(a, m), 'aoc', { ops: true });
  act(`Called the aircraft on Guard 121.5 (${GUARD_MSG[m].toLowerCase()}).`);
  later(14, () => {
    I.pending = 0;
    if (I.done) return;
    const k = I.kind;
    const hear = t => (I.heard || (I.heard = [])).push(t);
    if (k === 'wrongfreq') {
      I.answered = true;
      hear('we had a wrong frequency');
      xmit(
        a,
        a.tel,
        'Copied on guard, sorry about that — we had a wrong frequency. Contacting Swiss Radar now.',
        'ac',
        { ops: true },
      );
      act('The crew answered on guard and switched to the right frequency.');
      settle(I, 'guard', 'The crew answered on guard and is switching to the right frequency.');
      later(8, () => {
        xmit(a, a.tel, `Swiss Radar, ${a.tel}, back with you, apologies.`, 'ac');
        xmit(a, 'Swiss Radar', `${a.tel}, roger, identified.`, 'atc');
        resolve('guard', I);
      });
    } else if (k === 'ga' && Math.random() < (I.guardTries > 1 ? 0.5 : 0.55)) {
      I.answered = true;
      hear('I thought I was outside, turning back now');
      xmit(a, a.tel, `Er, ${a.cs}, I thought I was outside. Turning back now, sorry.`, 'ac', { ops: true });
      act('The pilot answered on guard and turned away from the restricted area.');
      settle(I, 'guard', 'The pilot answered on guard and is turning away from the restricted area.');
      a.route = [fixAt(a, brg(I.zone, a), 10, ''), a.apt];
      a.wp = 0;
      later(45, () => resolve('guard', I));
    } else if (k === 'faSquawk') {
      I.answered = true;
      hear('all normal, wrong squawk code');
      a.sqk = a.realSqk || squawk();
      xmit(
        a,
        a.tel,
        `Swiss Air Force, ${a.tel}, we hear you. All normal on board — we set the wrong transponder code. Correcting now.`,
        'ac',
        { ops: true },
      );
      act('The crew answered on guard: all normal, wrong squawk.');
      settle(I, 'guardFalse', 'All normal on board: the crew had set the wrong transponder code.');
      later(8, () => resolve('guardFalse', I));
    } else if (k === 'faLate' || k === 'faWeather') {
      I.answered = true;
      hear(k === 'faLate' ? 'busy on the company frequency' : 'deviating for weather, could not get through');
      xmit(
        a,
        a.tel,
        k === 'faLate'
          ? `Swiss Air Force, ${a.tel}, loud and clear — sorry, we were busy on the company frequency. Calling Swiss Radar now.`
          : `Swiss Air Force, ${a.tel}, sorry — deviating for weather, we could not get through. Calling Swiss Radar.`,
        'ac',
        { ops: true },
      );
      act('The crew answered on guard.');
      settle(
        I,
        'guardFalse',
        k === 'faLate'
          ? 'The crew was busy on the company frequency. All normal.'
          : 'The crew is flying around a storm cell. All normal.',
      );
      later(8, () => {
        xmit(a, 'Swiss Radar', `${a.tel}, Swiss Radar, identified.`, 'atc');
        resolve('guardFalse', I);
      });
    } else if (k === 'faGlider' && Math.random() < 0.85) {
      I.answered = true;
      a.hidden = false;
      hear('glider, drifted in while thermalling, leaving the zone');
      xmit(
        a,
        a.cs,
        `Swiss Air Force, ${a.cs}, glider — sorry, I drifted in while thermalling. Leaving the zone now.`,
        'ac',
        { ops: true },
      );
      act('A glider pilot answered and turned out of the control zone.');
      settle(I, 'guardFalse', 'A glider pilot drifted in and is leaving the zone.');
      a.route = [fixAt(CTR, brg(CTR, a), CTR.r + 12)];
      a.wp = 0;
      later(30, () => resolve('guardFalse', I));
    } else if (k === 'faStateOK') {
      a.hidden = false;
      hear(`state flight with clearance ${a.statecl.clr}`);
      xmit(a, a.tel, `${a.tel}, state flight, ${a.statecl.air}. Diplomatic clearance ${a.statecl.clr}.`, 'ac', {
        ops: true,
      });
      act(`It answered as ${a.tel}, claiming clearance ${a.statecl.clr}.`);
    } else if (k === 'state') {
      hear('state flight, we have diplomatic clearance');
      xmit(a, 'KONDOR 41', `KONDOR 41, state flight. Diplomatic clearance ${I.fakeClr}.`, 'ac', { ops: true });
      a.hidden = false;
      act('A state aircraft called KONDOR 41 answered and claimed a diplomatic clearance that is not on file.');
    } else if (k === 'hijackNeg' && Math.random() < 0.25) {
      hear('all normal on board, do not come close');
      xmit(a, a.tel, '…all normal on board. Do not come close.', 'ac', { ops: true });
      act('A strained voice on guard: "all normal on board. Do not come close."');
    } else if (k === 'hijackNeg' && Math.random() < 0.6) {
      hear('we cannot comply, we have a problem on board');
      xmit(a, a.tel, '…we cannot comply. We have a problem on board. Do not come close.', 'ac', { ops: true });
      act('A tense reply: "we cannot comply, we have a problem on board".');
    } else if (k === 'enemyProbe' && Math.random() < 0.5) {
      const t = pick([
        'We are a military flight in international airspace. We are not under your control.',
        'Swiss Air Force, we hear you. We are on a training flight. Continue.',
        'Negative. We are in international airspace.',
      ]);
      hear(t);
      xmit(a, 'Unknown station', t, 'ac', { ops: true });
      act('A voice answered on guard and claimed to be in international airspace. It is not.');
    } else if (k === 'enemyRecon') {
      xmit(a, '—', 'No reply on guard. Nobody may be on board to answer.', 'sys', { ops: true });
      act('No reply on guard. The speed and height fit an unmanned aircraft.');
    } else if (k === 'hijackHostile' && !I.lied && roll('lie', 0.35)) {
      // a lie: the story does not fit where it is really flying
      I.lied = true;
      I.answered = true;
      const apt = [APT.LSZH, APT.LSGG, APT.LSZB].reduce((m, p) => (dist(a, p) < dist(a, m) ? p : m));
      hear(`technical problem, diverting to ${apt.name}`);
      xmit(
        a,
        a.tel,
        `Swiss Air Force, ${a.tel}, sorry, we had an electrical problem. Diverting to ${apt.name}, everything under control.`,
        'ac',
        { ops: true },
      );
      act(`The crew answered: an electrical problem, diverting to ${apt.name}.`);
      later(rnd(15, 25), () => {
        if (I.done) return;
        const off = Math.round(Math.abs(adiff(a.hdg, brg(a, apt))));
        if (off < 40) return;
        const txt = `Its heading does not fit a diversion to ${apt.name} — it is ${off}° off. I would not trust that call.`;
        (I.advice || (I.advice = [])).push({ who: ADV.an, txt, st: 'hawk' });
        log('adv', ADV.an, txt, true);
        buildInc();
      });
    } else if (k === 'hijackHostile' && Math.random() < 0.35) {
      hear('stay away from us');
      xmit(a, a.tel, 'Stay away from us.', 'ac', { ops: true });
      act('A voice on guard: "Stay away from us." Not normal crew phraseology.');
    } else {
      xmit(a, '—', 'No reply on guard.', 'sys', { ops: true });
      act('No reply on guard.');
    }
    buildInc();
    renderRadio();
  });
  buildInc();
  renderRadio();
}
