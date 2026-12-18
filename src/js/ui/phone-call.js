/* ---------- Swiss Radar phone call ---------- */
let ringT = 0,
  callTO = 0;
function callText(I) {
  const a = I.ac,
    T = TYPES[a.type][0],
    pos = nearTown(a),
    fl = flTxt(a.alt),
    sq = a.sqk === '7500' ? ' The transponder shows 7500.' : a.sqk === '7600' ? ' The transponder shows 7600.' : '';
  const id = a.hidden ? '' : `${a.tel}, ${T}, ${fl}, ${pos}.`;
  const m = {
    wrongfreq: () => `${id} No contact for five minutes since a frequency change. It's still on its flight plan.`,
    radiofail: () => `${id} Its last call was broken and unreadable, nothing since. Still on its flight plan.`,
    hypoxia: () =>
      `${id} It flew straight through its turn point and is holding heading ${h3(a.hdg)}. No reply on our frequency.`,
    hijackNeg: () =>
      `${id} It left its route without clearance and is descending toward ${a.apt ? a.apt.name : 'an airport'}. No reply.${sq}`,
    hijackHostile: () =>
      `${id} It left its route without clearance, heading ${h3(a.hdg)} and descending. No reply.${sq}`,
    ga: () =>
      `VFR target ${a.cs}, ${T}, ${Math.round(a.alt / 100) * 100} feet, ${pos}, heading into ${I.zone ? I.zone.area : 'restricted airspace'}. Not on any frequency.`,
    state: () =>
      `unknown target entering from ${nearestCountry(a)}, FL240, squawk 2000. No flight plan, no diplomatic clearance on file.`,
    faSquawk: () =>
      `${id} It just started squawking ${a.sqk}. We are still in contact with them — but you know the procedure.`,
    faLate: () => `${id} No contact for four minutes since a frequency change. Still on its flight plan.`,
    faWeather: () => `${id} It left its route without clearance and is not answering.`,
    faGlider: () =>
      `slow primary target near the Zurich control zone, no transponder, about ${(Math.round(a.alt / 500) * 500).toLocaleString('en-US')} feet, drifting in. Zurich Tower cannot reach it.`,
    faBalloon: () => `slow primary target ${pos}, no transponder, climbing steadily. Not talking to anybody.`,
    faStateOK: () =>
      `unknown target entering from ${nearestCountry(a)}, squawk 2000. No flight plan and no clearance in our system.`,
    enemyProbe: () =>
      `two fast contacts in close formation, no transponder, ${flTxt(a.alt)}, ${Math.round(a.gs)} knots, ${nearTown(a)}, heading ${h3(a.hdg)}. Military pattern.`,
    enemyRecon: () =>
      `slow contact, no transponder, ${flTxt(a.alt)}, ${Math.round(a.gs)} knots, ${nearTown(a)}. Looks like a drone, heading ${h3(a.hdg)}.`,
    enemyStrike: () =>
      `low, fast contact, no transponder, ${Math.round(a.alt / 100) * 100} feet, ${Math.round(a.gs)} knots, ${nearTown(a)}, heading ${h3(a.hdg)}${I.zone ? `, on a line for ${I.zone.short}` : ''}.`,
  };
  if (isEnemy(I.kind))
    return (
      pick([
        'Air defence, air surveillance. Hostile pattern: ',
        'Operations, FLORAKO. Priority track: ',
        'Air defence, air surveillance, urgent: ',
      ]) +
      m[I.kind]() +
      pick([' Your call.', ' Over to you.', ' Recommend you scramble.'])
    );
  return (
    pick([
      'Air defence, Swiss Radar supervisor. Track of interest: ',
      'Hello air defence, Zurich ACC supervisor here. I have one for you: ',
      'Air defence, Swiss Radar. Can you have a look at this one? ',
    ]) +
    m[I.kind]() +
    pick([' Over to you.', ' Your call.', ' We keep trying on our side.'])
  );
}
function startCall(I, txt, sub, who) {
  if (S.call) {
    later(8, () => {
      if (!I.done && (txt || !(I.engaged || I.settled))) startCall(I, txt, sub, who);
    });
    return;
  }
  S.call = { I, txt: txt || callText(I), sub: sub || 'Zurich ACC supervisor', who: who || 'Swiss Radar' };
  if (!txt) I.calledAt = S.t;
  $('#call').hidden = false;
  $('#callTxt').hidden = true;
  $('#ringDot').hidden = false;
  $('#callWho').textContent = S.call.who;
  $('#callSub').textContent = `${S.call.sub} · incoming call`;
  $('#callBtns').innerHTML = '<button class="yes" id="cAns">Answer</button><button id="cDec">Decline</button>';
  $('#cAns').onclick = answerCall;
  $('#cDec').onclick = () => endCall('declined');
  sfx.ring();
  clearInterval(ringT);
  ringT = setInterval(() => sfx.ring(), 2600);
  clearTimeout(callTO);
  if (!S.tut) callTO = setTimeout(() => endCall('missed'), 20000);
}
function answerCall() {
  const C = S.call;
  if (!C) return;
  withInc(C.I, () => answerCallFor(C));
}
function answerCallFor(C) {
  clearInterval(ringT);
  clearTimeout(callTO);
  const I = C.I;
  $('#ringDot').hidden = true;
  $('#callSub').textContent = `${C.sub} · on the line`;
  $('#callTxt').textContent = C.txt;
  $('#callTxt').hidden = false;
  $('#callBtns').innerHTML = '<button class="yes" id="cShow">Show track</button><button id="cEnd">Hang up</button>';
  $('#cShow').onclick = () => {
    if (!I.ac.gone) {
      select(I.ac);
      centerOn(I.ac);
    }
    endCall('done');
  };
  $('#cEnd').onclick = () => endCall('done');
  sfx.pickup();
  speak(C.txt, 'phone');
  log('phone', `${C.who} (phone)`, C.txt, true);
  xmit(I.ac, `${C.sub} (phone)`, C.txt, 'phone', { quiet: true });
  act(`${C.who} phoned about the track; you answered.`);
  engage();
  callTO = setTimeout(() => endCall('done'), 40000);
}
function endCall(how) {
  const C = S.call;
  if (!C) return;
  withInc(C.I, () => endCallFor(C, how));
}
function endCallFor(C, how) {
  clearInterval(ringT);
  clearTimeout(callTO);
  S.call = null;
  $('#call').hidden = true;
  if (how === 'missed' && !(C.I.done || C.I.settled)) trust(-2, 'Missed a call about the track');
  if (how === 'missed' || how === 'declined') {
    log('phone', `${C.who} (phone)`, `${how === 'missed' ? 'Missed call' : 'Call declined'}. Message: ${C.txt}`, true);
    xmit(C.I.ac, `${C.sub} (message)`, C.txt, 'phone', { quiet: true });
    act(
      how === 'missed'
        ? `You missed a call from ${C.who} about the track.`
        : `You declined a call from ${C.who} about the track.`,
    );
  }
}
