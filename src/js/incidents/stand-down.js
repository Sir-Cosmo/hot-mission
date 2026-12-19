/* ---------- stand down ---------- */
function settle(I, code, why) {
  if (!I || I.done || I.settled) return;
  I.settled = code;
  I.settledWhy = why;
  I.sdArm = false;
  if (S.call && S.call.I === I && $('#cAns')) endCall('silent');
  buildInc();
  renderTrack();
}
// the outcome a case would close with right now, or null while it is still open
function settledCode(I) {
  if (!I || I.done) return null;
  if (I.settled) return I.settled;
  const a = I.ac;
  if (I.sig === 2 && a.mode === 'follow' && !isFA(I.kind) && !['hijackNeg', 'hijackHostile'].includes(I.kind))
    return 'landed';
  if (I.kind === 'enemyProbe' && I.sig === 2 && I.shadow) return 'escortedOut';
  return null;
}
function settledWhy(I) {
  if (I.settled) return I.settledWhy;
  if (I.kind === 'enemyProbe') return 'The intruders turned back and your pair is walking them to the border.';
  return `It is complying and following your fighters to ${I.ac.apt ? I.ac.apt.name : 'an airport'}.`;
}
function standDown() {
  const I = I_();
  if (!I) return;
  const sc = settledCode(I);
  if (!sc && I.pending) return;
  if (sc) {
    engage();
    act('You closed the case.');
    log('aoc', 'Operations', 'Closing the case. Thanks, everyone.', true);
    resolve(sc, I);
    return;
  }
  if (I.sdArm !== true) {
    I.sdArm = true;
    sfx.click();
    buildInc();
    setTimeout(() => {
      if (I.sdArm) {
        I.sdArm = false;
        buildInc();
      }
    }, 5000);
    return;
  }
  I.sdArm = false;
  engage();
  act('You stood down: no threat.');
  log('aoc', 'Operations', 'Standing down. No further action on this track.', true);
  for (const f of S.fighters)
    if (f.tgt === I.ac) {
      if (f.state === 'launch') {
        f.gone = true;
        f.pair.state = 'ready';
      } else if (f.cap && f.fuel > 40 && armsLeft(f.pair)) {
        f.state = 'cap';
        f.tgt = null;
      } else {
        f.state = 'rtb';
        f.tgt = null;
      }
    }
  if (isFA(I.kind)) {
    resolve('standDown', I);
    return;
  }
  // it was not a false alarm, and it was not solved yet
  const bad = !['wrongfreq', 'radiofail'].includes(I.kind);
  I.sdPen = bad ? -80 : -30;
  I.sdNote = 'Stood down while it was still unsolved';
  I.stood = true;
  I.scr = 0;
  I.f = null;
  I.shadow = false;
  S.cam = null;
  $('#cam').hidden = true;
  trust(-10, 'Stood down while it was still unsolved');
  later(rnd(22, 40), () => {
    if (I.done) return;
    I.stood = false;
    const a = I.ac,
      z = threatInfo(I),
      en = isEnemy(I.kind);
    const still = z
      ? `It is now heading for ${z.z.name}`
      : I.talked || I.flr === 2
        ? 'The hijackers are still on board, and nobody is alongside any more'
        : en
          ? 'It is still inside Swiss airspace'
          : I.kind === 'ga'
            ? 'It is still not talking to anybody, right next to restricted airspace'
            : I.kind === 'hypoxia'
              ? 'It is still flying straight on and nobody is answering'
              : 'It is still not answering anybody';
    const txt = `Air defence, ${en ? 'air surveillance' : 'Swiss Radar'} again about ${a.hidden ? 'the unknown track' : a.tel}. ${still}. Please take another look.`;
    act('You were called back: the track still needs attention.');
    startCall(
      I,
      txt,
      en ? 'FLORAKO radar operator' : 'Swiss Radar supervisor',
      en ? 'Air surveillance' : 'Swiss Radar',
    );
    buildInc();
  });
  buildInc();
  renderTrack();
}
