/* ---------- selection panel ---------- */
const bandTop = () => ($('header').offsetHeight || 0) + (innerWidth <= 900 ? $('#scope').offsetHeight || 0 : 0);
// on a phone the map is pinned: bring the card up under it when a track is picked
function phoneReveal(el) {
  if (innerWidth > 900 || !el) return;
  const r = el.getBoundingClientRect(),
    top = bandTop();
  if (r.top < top - 2 || r.top > innerHeight - 140) window.scrollBy({ top: r.top - top - 6, behavior: 'smooth' });
}
// evacuations: police clear a protected area in about four minutes; worth it only if a real attack is heading there
const evKey = z => z && (z.id || z.name),
  EVAC_T = 240,
  REAL_THREAT = ['hijackNeg', 'hijackHostile', 'enemyStrike'];
function evacTargetOf(I) {
  const th = I && !I.done ? threatInfo(I) : null;
  return th && th.z !== CTR ? th : null;
}
// with several contacts, an evacuation belongs to the one heading for that area, else to the one on the panel
function evacIncFor(z) {
  return (
    openIncs().find(J => (evacTargetOf(J) && evKey(evacTargetOf(J).z) === evKey(z)) || evKey(J.zone) === evKey(z)) ||
    fI()
  );
}
function evacuate(z) {
  if (!z || !S.evac || S.evac[evKey(z)] || !S.run) return;
  const I = evacIncFor(z);
  if (I && I !== S.inc) return withInc(I, () => evacuate(z));
  const th = evacTargetOf(I);
  const e = { z, t0: S.t, I, prog: 0, toward: !!(th && evKey(th.z) === evKey(z)) };
  S.evac[evKey(z)] = e;
  engage && I && engage();
  log(
    'gov',
    'Cantonal police',
    `Evacuating ${z.area || z.name}. Sirens are sounding; people are being moved out.`,
    true,
  );
  sfx.alarm && sfx.alarm();
  if (I) {
    (I.evac || (I.evac = [])).push(e);
    act(`Ordered the evacuation of ${z.name}.`);
  } else {
    const pts = -60;
    S.score += pts;
    $('#score').textContent = S.score;
    S.results.push({ kind: 'evac', cs: z.short, code: 'evac', pts, title: `Evacuated ${z.short} for nothing` });
    trust(-8, `Evacuated ${z.short} for nothing`, `Panic in ${z.short}: evacuation ordered, no threat in sight`);
    later(EVAC_T + 60, () => allClear(z));
  }
  renderTrack();
  buildInc();
}
function allClear(z) {
  const e = S.evac && S.evac[evKey(z)];
  if (!e) return;
  delete S.evac[evKey(z)];
  log('gov', 'Cantonal police', `All clear in ${z.short}. People are returning.`, true);
  if (S.zsel === z) renderTrack();
}
function stepEvac() {
  if (!S.evac) return;
  for (const e of Object.values(S.evac)) {
    e.prog = Math.min(1, (S.t - e.t0) / EVAC_T);
    if (e.prog >= 1 && !e.done) {
      e.done = true;
      log('gov', 'Cantonal police', `${e.z.short}: evacuation complete.`, true);
    }
  }
}
function selectZone(z) {
  S.sel = null;
  S.zsel = z;
  closeRadio && closeRadio();
  sfx.click();
  renderTrack();
  renderRbar();
  buildInc();
  requestAnimationFrame(() => phoneReveal($('#selCard')));
}
function renderZone() {
  const z = S.zsel,
    el = $('#selBody'),
    e = S.evac && S.evac[evKey(z)],
    I = evacIncFor(z),
    th = evacTargetOf(I),
    here = th && evKey(th.z) === evKey(z);
  $('#selTitle').textContent = z.name;
  $('#selSub').textContent = z.mil ? 'military site' : 'protected area';
  $('#accWrap').hidden = true;
  el.innerHTML = `<dl class="trk"><dt>Area</dt><dd>${esc(z.area || z.name)}</dd><dt>Status</dt><dd>${e ? (e.prog >= 1 ? 'Evacuated' : `Evacuating — ${Math.round(e.prog * 100)}%`) : 'Normal'}</dd></dl>
    ${e ? `<div class="evbar"><span style="width:${Math.round(e.prog * 100)}%"></span></div>` : ''}
    ${here ? `<p class="evwarn"><b>${esc(I.ac.hidden ? 'The unknown track' : I.ac.cs)}</b> is on course for this area: ${Math.round(th.d)} nm, about ${mmss(th.eta)} at this speed.</p>` : ''}
    <div class="evrow">${
      e
        ? `<p class="note">${e.I ? 'All clear once the case is closed.' : 'All clear in a few minutes.'}</p>`
        : `<button class="act red ${S.evArm === evKey(z) ? 'arm' : ''}" id="bEvac">${S.evArm === evKey(z) ? `Confirm: evacuate ${esc(z.short)}` : `Order evacuation of ${esc(z.short)}`}</button>
    <p class="note">The police need about four minutes. Worth it when a hijacked or attacking aircraft is really heading here — an evacuation for nothing costs 60 points and trust.</p>`
    }</div>`;
  if ($('#bEvac')) $('#bEvac').onclick = () => armEvac(z);
}
function armEvac(z) {
  if (S.evArm !== z.id) {
    S.evArm = evKey(z);
    sfx.click();
    renderTrack();
    buildInc();
    setTimeout(() => {
      if (S.evArm === evKey(z)) {
        S.evArm = null;
        renderTrack();
        buildInc();
      }
    }, 5000);
    return;
  }
  S.evArm = null;
  evacuate(z);
}
