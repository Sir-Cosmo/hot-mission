/* ---------- weather: storm cells that aircraft fly around ---------- */
function newCell(x, y, r, lvl) {
  return {
    x,
    y,
    r,
    lvl,
    blobs: Array.from({ length: ri(4, 6) }, () => ({
      dx: rnd(-0.5, 0.5) * r,
      dy: rnd(-0.5, 0.5) * r,
      r: r * rnd(0.45, 0.8),
    })),
  };
}
function setupWeather() {
  S.wx = [];
  S.wind = { b: rnd(55, 95), v: rnd(14, 22) };
  if (G.wx === 'clear') return;
  const n = G.wx === 'storms' ? ri(4, 6) : ri(2, 3);
  for (let i = 0; i < n; i++)
    S.wx.push(
      newCell(
        rnd(-95, 95),
        rnd(-55, 60),
        G.wx === 'storms' ? rnd(5.5, 10) : rnd(3.5, 6.5),
        G.wx === 'storms' ? ri(2, 3) : ri(1, 2),
      ),
    );
}
function stepWx(dt) {
  const m = (S.wind.v * dt) / 3600;
  for (const w of S.wx) {
    w.x += m * Math.sin(S.wind.b * D2R);
    w.y += m * Math.cos(S.wind.b * D2R);
    if (w.x > 120 || w.y > 90 || w.y < -90) {
      w.x = -120;
      w.y = rnd(-55, 60);
    }
  }
}
function wxAvoid(a, force) {
  if (
    !S.wx.length ||
    (a.inc && !force) ||
    a.mode !== 'route' ||
    a.kind === 'ga' ||
    a.kind === 'mil' ||
    a.kind === 'prim' ||
    a.kind === 'bal' ||
    (a.devT > S.t && !force) ||
    a.alt < 8000
  )
    return false;
  const tp = a.route[a.wp];
  if (!tp) return false;
  const L = dist(a, tp);
  if (L < 2) return false;
  const ux = (tp.x - a.x) / L,
    uy = (tp.y - a.y) / L;
  for (const w of S.wx) {
    const d = dist(a, w);
    if (d > 40 || d < w.r + 1) continue;
    const t = (w.x - a.x) * ux + (w.y - a.y) * uy;
    if (t < 0 || t > Math.min(L, 40)) continue;
    const px = a.x + ux * t,
      py = a.y + uy * t,
      cd = Math.hypot(w.x - px, w.y - py);
    if (cd > w.r + 2) continue;
    const vx = cd > 0.3 ? (px - w.x) / cd : -uy,
      vy = cd > 0.3 ? (py - w.y) / cd : ux,
      dp = { x: w.x + vx * (w.r + 4), y: w.y + vy * (w.r + 4), name: '' };
    if (a.route === a.plan) a.route = a.plan.slice();
    a.route.splice(a.wp, 0, dp);
    a.devT = S.t + 240;
    if (a.ci && !a.off && !a.inc) {
      const rel = adiff(a.hdg, brg(a, dp)),
        sd = rel > 0 ? 'right' : 'left',
        deg = Math.max(10, Math.min(40, Math.round(Math.abs(rel) / 5) * 5)),
        T = a.tel;
      xmit(a, T, `Swiss Radar, ${T}, request ${deg} degrees ${sd} of track for weather.`, 'ac');
      a.talkAt = S.t + 40;
      later(rnd(3, 5), () => {
        if (a.gone || a.inc) return;
        clr(a, `deviation ${sd} of track approved, report clear of weather`, `Deviating ${sd}, wilco`);
        later(rnd(70, 110), () => {
          if (a.gone || a.inc || a.off) return;
          xmit(a, T, `Swiss Radar, ${T}, clear of weather, back on course.`, 'ac');
          later(3, () => {
            if (!a.gone && !a.inc) xmit(a, 'Swiss Radar', `${T}, roger.`, 'atc');
          });
        });
      });
    }
    return true;
  }
  return false;
}
