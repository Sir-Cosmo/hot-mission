/* ---------- loop ---------- */
let lastTs = 0,
  panelT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dtr = Math.min(0.1, (ts - lastTs) / 1000 || 0);
  lastTs = ts;
  if (S.run && !S.modal && S.speed) {
    let dt = dtr * S.speed;
    while (dt > 0) {
      const s = Math.min(0.25, dt);
      update(s);
      dt -= s;
    }
  }
  draw(ts);
  drawCam(ts);
  if (ts - panelT > 350) {
    panelT = ts;
    tutTick();
    $('#clock').textContent = innerWidth <= 600 ? fmtT(S.t).slice(0, 5) : fmtT(S.t);
    if (S.zsel && !S.sel && S.evac && S.evac[evKey(S.zsel)]) renderZone();
    updInc();
    updRadio();
    if (S.sel && S.sel.gone) {
      select(null);
    } else if (S.sel) {
      renderTrack();
      renderAcComms();
    }
    const I = I_();
    if (I && I.engaged) $('#mission').textContent = `Mission: ${I.ac.hidden ? 'unknown' : I.ac.cs}`;
  }
}
requestAnimationFrame(frame);
