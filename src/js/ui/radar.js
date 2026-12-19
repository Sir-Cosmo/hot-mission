/* ---------- drawing ---------- */
const cv = $('#cv'),
  ctx = cv.getContext('2d');
let W = 0,
  H = 0,
  dpr = 1,
  hits = [];
const scopeRO = new ResizeObserver(() => {
  const r = cv.getBoundingClientRect();
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = r.width;
  H = r.height;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
});
scopeRO.observe(cv);
const PH = '92,242,155',
  MIL = '127,220,255';
const sweepOn = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const fitK = () => Math.min(W / 200, H / 132);
const scale = () => fitK() * S.view.z;
function drawRoute(a, X, Y) {
  if (!a || a.isF || a.gone || !a.plan) return;
  const pl = a.plan,
    onPlan = a.route === pl && a.mode === 'route',
    st = onPlan ? a.wp : (a.planWp ?? a.wp),
    col = a.inc ? '255,120,108' : '255,255,255';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([7, 6]);
  if (st > 0) {
    ctx.strokeStyle = `rgba(${col},.18)`;
    ctx.beginPath();
    ctx.moveTo(X(pl[0]), Y(pl[0]));
    for (let i = 1; i < st && i < pl.length; i++) ctx.lineTo(X(pl[i]), Y(pl[i]));
    if (onPlan) ctx.lineTo(X(a), Y(a));
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(${col},.7)`;
  ctx.beginPath();
  const s0 = onPlan ? a : pl[Math.max(0, st - 1)];
  ctx.moveTo(X(s0), Y(s0));
  for (let i = st; i < pl.length; i++) ctx.lineTo(X(pl[i]), Y(pl[i]));
  ctx.stroke();
  ctx.setLineDash([]);
  if (a.escorted && a.route !== pl) {
    ctx.strokeStyle = `rgba(${MIL},.85)`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(X(a), Y(a));
    for (let i = a.wp; i < a.route.length; i++) ctx.lineTo(X(a.route[i]), Y(a.route[i]));
    ctx.stroke();
  }
  ctx.font = '12px "Share Tech Mono",monospace';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < pl.length; i++) {
    const p = pl[i];
    if (!p.name) continue;
    let x = X(p),
      y = Y(p);
    const past = i < st;
    if (p.edge) {
      x = clamp(x, 30, W - 80);
      y = clamp(y, 20, H - 20);
    }
    ctx.fillStyle = `rgba(${col},${past ? 0.3 : 0.9})`;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillText(p.edge ? `${i ? '→' : '←'} ${p.name} ${p.city}` : wpName(p), x + 8, y);
  }
}
function draw(ts) {
  if (!W || !H) return;
  const V = S.view,
    k = scale(),
    cx = W / 2,
    cy = H / 2;
  const X = p => cx + (p.x - V.x) * k,
    Y = p => cy - (p.y - V.y) * k;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) / 2);
  g.addColorStop(0, '#0c2619');
  g.addColorStop(1, '#020906');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${PH},.07)`;
  ctx.font = '11px "Share Tech Mono",monospace';
  ctx.fillStyle = `rgba(${PH},.35)`;
  ctx.textBaseline = 'bottom';
  ctx.textAlign = 'center';
  for (let lo = 3; lo <= 13.01; lo += 0.5) {
    const x = X(P(lo, LAT0));
    if (x < -5 || x > W + 5) continue;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
    if (Number.isInteger(lo)) ctx.fillText(lo + '°E', x, H - 4);
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let la = 43.5; la <= 50.01; la += 0.5) {
    const y = Y(P(LON0, la));
    if (y < -5 || y > H + 5) continue;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    if (Number.isInteger(la)) ctx.fillText(la + '°N', W - 6, y - 8);
  }
  const line = (pts, close) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p)) : ctx.moveTo(X(p), Y(p))));
    if (close) ctx.closePath();
  };
  ctx.strokeStyle = `rgba(${PH},.22)`;
  for (const l of NB) {
    line(l);
    ctx.stroke();
  }
  for (const b of BORDER) {
    line(b, true);
    ctx.fillStyle = 'rgba(92,242,155,.045)';
    ctx.fill();
  }
  ctx.strokeStyle = `rgba(${PH},.1)`;
  for (const l of CANT) {
    line(l);
    ctx.stroke();
  }
  for (const l of LAKES) {
    line(l.pts, true);
    ctx.fillStyle = 'rgba(92,242,155,.14)';
    ctx.fill();
  }
  for (const w of S.wx)
    for (const b of w.blobs) {
      const bx = X({ x: w.x + b.dx, y: w.y + b.dy }),
        by = Y({ x: w.x + b.dx, y: w.y + b.dy }),
        rr = Math.max(3, b.r * k);
      if (bx < -rr || by < -rr || bx > W + rr || by > H + rr) continue;
      const gr = ctx.createRadialGradient(bx, by, 0, bx, by, rr);
      gr.addColorStop(
        0,
        w.lvl >= 3 ? 'rgba(255,70,60,.42)' : w.lvl === 2 ? 'rgba(255,196,60,.36)' : 'rgba(70,210,110,.3)',
      );
      gr.addColorStop(0.55, w.lvl >= 2 ? 'rgba(255,196,60,.18)' : 'rgba(70,210,110,.16)');
      gr.addColorStop(1, 'rgba(70,210,110,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(bx, by, rr, 0, 7);
      ctx.fill();
    }
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = `rgba(${PH},.8)`;
  for (const b of BORDER) {
    line(b, true);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  const tzs = milTargets();
  for (const z of [...ZONES, CTR, ...tzs]) {
    ctx.strokeStyle = z === CTR ? 'rgba(255,90,74,.35)' : 'rgba(255,90,74,.7)';
    ctx.beginPath();
    ctx.arc(X(z), Y(z), Math.max(4, z.r * k), 0, 7);
    ctx.stroke();
  }
  for (const tz of tzs) {
    ctx.setLineDash([]);
    ctx.font = '12px "Barlow Semi Condensed",sans-serif';
    ctx.fillStyle = 'rgba(255,140,128,.95)';
    ctx.textAlign = 'left';
    ctx.fillText(tz.short, X(tz) + Math.max(5, tz.r * k) + 3, Y(tz) + 4);
    ctx.setLineDash([4, 4]);
  }
  ctx.setLineDash([]);
  for (const e of Object.values(S.evac || {})) {
    const z = e.z,
      rr = Math.max(6, z.r * k) + 4;
    ctx.fillStyle = `rgba(255,196,77,${0.1 + 0.08 * Math.sin(ts / 300)})`;
    ctx.beginPath();
    ctx.arc(X(z), Y(z), rr, 0, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,77,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(z), Y(z), rr, -Math.PI / 2, -Math.PI / 2 + e.prog * Math.PI * 2);
    ctx.stroke();
    ctx.font = '11px "Share Tech Mono",monospace';
    ctx.fillStyle = 'rgba(255,214,120,.95)';
    ctx.textAlign = 'left';
    ctx.fillText(e.prog >= 1 ? 'EVACUATED' : `EVACUATING ${Math.round(e.prog * 100)}%`, X(z) + rr + 3, Y(z) + 16);
  }
  if (S.zsel) {
    const z = S.zsel;
    ctx.strokeStyle = 'rgba(255,140,128,1)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(X(z), Y(z), Math.max(6, z.r * k) + 2, 0, 7);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = `rgba(${MIL},.25)`;
  for (const b of GBAD) {
    ctx.beginPath();
    ctx.arc(X(b), Y(b), b.r * k, 0, 7);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '12px "Barlow Semi Condensed",sans-serif';
  for (const z of ZONES) {
    ctx.fillStyle = 'rgba(255,140,128,.85)';
    ctx.fillText(z.short, X(z) + Math.max(5, z.r * k) + 3, Y(z) + 4);
  }
  ctx.font = '11px "Share Tech Mono",monospace';
  for (const a of AIRPORTS) {
    ctx.strokeStyle = `rgba(${PH},.8)`;
    ctx.strokeRect(X(a) - 3.5, Y(a) - 3.5, 7, 7);
    ctx.fillStyle = `rgba(${PH},.7)`;
    ctx.fillText(a.id, X(a) + 6, Y(a) + 13);
  }
  if (k > 6)
    for (const f of GAF) {
      ctx.strokeStyle = `rgba(${PH},.4)`;
      ctx.beginPath();
      ctx.arc(X(f), Y(f), 3, 0, 7);
      ctx.stroke();
      ctx.fillStyle = `rgba(${PH},.4)`;
      ctx.fillText(f.id, X(f) + 5, Y(f) + 11);
    }
  for (const v of NAV) {
    const x = X(v),
      y = Y(v);
    if (x < -10 || y < -10 || x > W + 10 || y > H + 10) continue;
    ctx.strokeStyle = `rgba(${PH},.32)`;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const an = (i * Math.PI) / 3;
      ctx[i ? 'lineTo' : 'moveTo'](x + 4 * Math.cos(an), y + 4 * Math.sin(an));
    }
    ctx.closePath();
    ctx.stroke();
    if (k > 5.5) {
      ctx.fillStyle = `rgba(${PH},.38)`;
      ctx.fillText(v.id, x + 6, y - 4);
    }
  }
  for (const b of GBAD) {
    ctx.fillStyle = `rgba(${MIL},.6)`;
    ctx.fillRect(X(b) - 2.5, Y(b) - 2.5, 5, 5);
  }
  for (const b of BASES) {
    const launching = S.fighters.find(f => f.state === 'launch' && f.pair.base === b);
    if (launching) {
      const r = 8 + 6 * ((ts / 400) % 1);
      ctx.strokeStyle = `rgba(${MIL},${1 - ((ts / 400) % 1)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(X(b), Y(b), r, 0, 7);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = `rgba(${MIL},.9)`;
    ctx.beginPath();
    ctx.moveTo(X(b), Y(b) - 5);
    ctx.lineTo(X(b) + 4.5, Y(b) + 3.5);
    ctx.lineTo(X(b) - 4.5, Y(b) + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillText(
      launching
        ? `${b.name} · ${launching.pair.cs} ${STAGES[qraState(launching, launching.tgt || b).idx].toUpperCase()}`
        : b.name,
      X(b) + 7,
      Y(b) + 4,
    );
  }
  {
    const c = S.card;
    if (c && ((c.kind === 'search' && c.state === 'active') || c.kind === 'drone')) {
      const cx2 = X(c.c),
        cy2 = Y(c.c),
        rr = c.kind === 'search' ? 8 * k : Math.max(8, 1.2 * k);
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = 'rgba(255,196,60,.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx2, cy2, rr, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,207,90,.95)';
      ctx.font = '12px "Share Tech Mono",monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(
        c.kind === 'search' ? (c.rega ? 'SEARCH · REGA' : 'SEARCH · SWISS RADAR') : 'DRONE REPORT',
        cx2 + rr * 0.72,
        cy2 - rr * 0.72,
      );
    }
  }
  const ox = X({ x: 0, y: 0 }),
    oy = Y({ x: 0, y: 0 });
  let sw = null;
  if (sweepOn && S.run) {
    sw = ((ts / 6000) % 1) * Math.PI * 2;
    const R =
        Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy)) + 10,
      base = sw - Math.PI / 2,
      N = 30,
      wd = (Math.PI * 0.4) / N;
    for (let i = 0; i < N; i++) {
      ctx.fillStyle = `rgba(${PH},${0.1 * (1 - i / N) ** 1.6})`;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, R, base - (i + 1) * wd, base - i * wd);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(${PH},.5)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + R * Math.cos(base), oy + R * Math.sin(base));
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(${PH},.55)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ox, oy, 4, 0, 7);
  ctx.moveTo(ox - 8, oy);
  ctx.lineTo(ox + 8, oy);
  ctx.moveTo(ox, oy - 8);
  ctx.lineTo(ox, oy + 8);
  ctx.stroke();
  drawRoute(S.sel, X, Y, k);
  const sa = S.sel;
  if (sa && !sa.gone && !sa.isF && sa.gs > 40) {
    const px = Math.sin(sa.hdg * D2R),
      py = Math.cos(sa.hdg * D2R),
      col = sa.inc ? '255,120,108' : '255,255,255';
    ctx.strokeStyle = `rgba(${col},.55)`;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(X(sa), Y(sa));
    const e = { x: sa.x + (px * sa.gs) / 12, y: sa.y + (py * sa.gs) / 12 };
    ctx.lineTo(X(e), Y(e));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '11px "Share Tech Mono",monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const m of [1, 2, 5]) {
      const q = { x: sa.x + (px * sa.gs * m) / 60, y: sa.y + (py * sa.gs * m) / 60 },
        tx = X(q),
        ty = Y(q);
      ctx.strokeStyle = `rgba(${col},.85)`;
      ctx.beginPath();
      ctx.moveTo(tx - 4 * py, ty - 4 * px);
      ctx.lineTo(tx + 4 * py, ty + 4 * px);
      ctx.stroke();
      ctx.fillStyle = `rgba(${col},.8)`;
      ctx.fillText(`${m}′`, tx + 6, ty - 6);
    }
  }
  for (const f of S.fighters) {
    if (f.state !== 'dash' || !f.tgt || f.tgt.gone) continue;
    const t = f.tgt,
      T = interceptEta(f, t, 0, Math.max(f.gs, 300));
    if (T > 1800) continue;
    const q = {
        x: t.x + (Math.sin(t.hdg * D2R) * t.gs * T) / 3600,
        y: t.y + (Math.cos(t.hdg * D2R) * t.gs * T) / 3600,
      },
      ix = X(q),
      iy = Y(q);
    ctx.strokeStyle = `rgba(${MIL},.9)`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ix, iy, 7, 0, 7);
    ctx.moveTo(ix - 11, iy);
    ctx.lineTo(ix - 4, iy);
    ctx.moveTo(ix + 4, iy);
    ctx.lineTo(ix + 11, iy);
    ctx.stroke();
    ctx.fillStyle = `rgb(${MIL})`;
    ctx.font = '12px "Share Tech Mono",monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`INT ${mmss(T)}`, ix + 13, iy);
  }
  for (const x of S.fx) drawFx(x, X(x), Y(x), S.t - x.t, x.rt ? (ts - x.rt) / 1000 : S.t - x.t);
  // a pair on the ground starting up: rings pulse out from its base, and an arc fills up to take-off
  for (const f of S.fighters) {
    if (f.state !== 'launch') continue;
    const b = f.pair.base,
      bx = X(b),
      by = Y(b),
      fr = clamp((S.t - f.t0) / f.pair.delay, 0, 1);
    for (let i = 0; i < 3; i++) {
      const u = (ts / 1400 + i / 3) % 1;
      ctx.strokeStyle = `rgba(${MIL},${(1 - u) * 0.7})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(bx, by, 6 + u * 26, 0, 7);
      ctx.stroke();
    }
    ctx.strokeStyle = `rgba(${MIL},.9)`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, 9, -Math.PI / 2, -Math.PI / 2 + fr * Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  hits = [];
  const boxes = [];
  const showAll = k >= 3;
  const list = [...S.ac].sort((a, b) => (a === S.sel) - (b === S.sel));
  for (const a of list) {
    const x = X(a),
      y = Y(a);
    if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
    const sel = a === S.sel,
      red = a.inc && hotTrack(a),
      ident = a.ident > S.t;
    let br = 1;
    if (sw != null) {
      const ang = Math.atan2(x - ox, -(y - oy));
      const diff = (((sw - ang) % (Math.PI * 2)) + Math.PI * 4) % (Math.PI * 2);
      br = 0.5 + 0.5 * (1 - diff / (Math.PI * 2)) ** 1.3;
    }
    const col = sel ? '#ffffff' : red ? `rgba(255,90,74,${Math.max(0.75, br)})` : `rgba(${PH},${br})`;
    ctx.fillStyle = sel ? 'rgba(255,255,255,.5)' : red ? 'rgba(255,90,74,.4)' : `rgba(${PH},${0.28 * br})`;
    for (const p of a.trail) ctx.fillRect(X(p) - 1, Y(p) - 1, 2, 2);
    const L = Math.max(6, (a.gs / 60) * k);
    ctx.strokeStyle = col;
    ctx.lineWidth = sel ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + L * Math.sin(a.hdg * D2R), y - L * Math.cos(a.hdg * D2R));
    ctx.stroke();
    ctx.fillStyle = red && sel ? '#ff5a4a' : col;
    const wk = TYPES[a.type][2],
      s = a.kind === 'ga' || wk === 'L' ? 2.8 : wk === 'H' ? 4.6 : 3.8;
    if (a.kind === 'mil') {
      ctx.beginPath();
      ctx.moveTo(x, y - 5.5);
      ctx.lineTo(x + 5.5, y);
      ctx.lineTo(x, y + 5.5);
      ctx.lineTo(x - 5.5, y);
      ctx.closePath();
      ctx.fill();
    } else if (a.kind === 'prim' || a.kind === 'bal' || (a.glider && a.hidden)) {
      const al = a.flick ? 0.35 + 0.65 * Math.abs(Math.sin(ts / 700 + a.id)) : 1;
      ctx.globalAlpha = al;
      ctx.strokeStyle = sel ? '#fff' : red ? '#ff6a5c' : a.kind === 'prim' ? 'rgba(255,207,90,.95)' : col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else ctx.fillRect(x - s, y - s, s * 2, s * 2);
    if (ident && Math.sin(ts / 120) > 0) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, 7);
      ctx.stroke();
    }
    if (sel) {
      ctx.strokeStyle = red ? '#ff5a4a' : '#fff';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, 7);
      ctx.stroke();
    }
    hits.push({ o: a, x, y });
    if (a.kind === 'prim') {
      if (sel) label(x, y, ['PRIMARY', `${Math.round(a.gs)} KT`], '#ffcf5a', boxes, true);
      continue;
    }
    if (sel || showAll) {
      const l1 = (a.hidden ? 'UNKNOWN' : a.cs) + (ident ? ' ID' : ''),
        l2 =
          `${String(Math.round(a.alt / 100)).padStart(3, '0')}${a.vs > 300 ? '↑' : a.vs < -300 ? '↓' : ' '}${Math.round(a.gs)}` +
          (EMERG.includes(a.sqk) ? ' ' + a.sqk : '');
      label(x, y, [l1, l2], sel && !red ? '#fff' : red ? '#ff6a5c' : `rgba(${PH},${Math.max(0.6, br)})`, boxes, sel);
    }
  }
  for (const f of S.fighters) {
    if (f.state === 'launch') continue;
    const x = X(f),
      y = Y(f);
    ctx.fillStyle = `rgba(${MIL},.5)`;
    for (const p of f.trail) ctx.fillRect(X(p) - 1, Y(p) - 1, 2, 2);
    if (f.state === 'dash' && f.tgt && !f.tgt.gone) {
      ctx.setLineDash([2, 6]);
      ctx.strokeStyle = `rgba(${MIL},.45)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(X(f.tgt), Y(f.tgt));
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const h = f.hdg * D2R;
    ctx.fillStyle = `rgb(${MIL})`;
    ctx.beginPath();
    ctx.moveTo(x + 8 * Math.sin(h), y - 8 * Math.cos(h));
    ctx.lineTo(x + 5 * Math.sin(h + 2.4), y - 5 * Math.cos(h + 2.4));
    ctx.lineTo(x + 5 * Math.sin(h - 2.4), y - 5 * Math.cos(h - 2.4));
    ctx.closePath();
    ctx.fill();
    if (f === S.sel) {
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, 7);
      ctx.stroke();
    }
    hits.push({ o: f, x, y });
    label(
      x,
      y,
      [
        f.pair.cs,
        `${String(Math.round(f.alt / 100)).padStart(3, '0')} ${f.gs > 600 ? 'M' + (f.gs / 573).toFixed(1) : Math.round(f.gs)}`,
      ],
      `rgb(${MIL})`,
      boxes,
      true,
    );
  }
  for (const m of S.missiles) drawMissile(m, X, Y, ts);
  if (S.tut && S.tut.ring && !S.tut.ring.gone) {
    const r = S.tut.ring,
      x = X(r),
      y = Y(r),
      rr = 20 + 5 * Math.sin(ts / 180);
    ctx.strokeStyle = '#ffd56b';
    ctx.lineWidth = 3;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, 7);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  const nice = [5, 10, 20, 25, 50, 100].find(n => n * k >= 90) || 100,
    bx = W - 24 - nice * k,
    by = H - 24;
  ctx.strokeStyle = `rgba(${PH},.8)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx, by - 5);
  ctx.lineTo(bx, by);
  ctx.lineTo(bx + nice * k, by);
  ctx.lineTo(bx + nice * k, by - 5);
  ctx.stroke();
  ctx.fillStyle = `rgba(${PH},.85)`;
  ctx.font = '12px "Share Tech Mono",monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`${nice} nm`, bx + (nice * k) / 2, by - 6);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 14px "Share Tech Mono",monospace';
  ctx.fillStyle = '#e2f8ea';
  ctx.fillText('N', W - 22, 62);
  ctx.beginPath();
  ctx.moveTo(W - 22, 72);
  ctx.lineTo(W - 27, 86);
  ctx.lineTo(W - 22, 82);
  ctx.lineTo(W - 17, 86);
  ctx.closePath();
  ctx.fill();
}
// a missile on the scope: a widening smoke trail, a flickering motor and a seeker head that pulses
function drawMissile(m, X, Y, ts) {
  const x = X(m),
    y = Y(m),
    tr = (m.trail || []).concat([{ x: m.x, y: m.y }]);
  ctx.lineCap = 'round';
  for (let i = 1; i < tr.length; i++) {
    const u = i / tr.length;
    ctx.strokeStyle = `rgba(230,240,235,${u * 0.55})`;
    ctx.lineWidth = 1 + (1 - u) * 5;
    ctx.beginPath();
    ctx.moveTo(X(tr[i - 1]), Y(tr[i - 1]));
    ctx.lineTo(X(tr[i]), Y(tr[i]));
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  const fl = 0.75 + 0.25 * Math.sin(ts / 23),
    g = ctx.createRadialGradient(x, y, 0, x, y, 12 * fl);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,220,140,.85)');
  g.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 12 * fl, 0, 7);
  ctx.fill();
  if (m.tgt && !m.tgt.gone) {
    // the seeker's lock: a shrinking diamond on the target
    const tx = X(m.tgt),
      ty = Y(m.tgt),
      r = 9 + 4 * Math.sin(ts / 70);
    ctx.strokeStyle = 'rgba(255,90,74,.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tx, ty - r);
    ctx.lineTo(tx + r, ty);
    ctx.lineTo(tx, ty + r);
    ctx.lineTo(tx - r, ty);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}
// explosions, launches, misses and flares on the scope; `rt` counts real seconds so they play out even at high speed
const FX_SPARKS = Array.from({ length: 18 }, (_, i) => [((i * 137.5) % 360) * D2R, 0.55 + ((i * 53) % 45) / 100]);
function drawFx(x, px, py, age, rt) {
  if (x.type === 'x') {
    if (rt < 3.2) {
      // the hit: a white flash, a fireball, a shock ring and burning debris
      const fl = Math.max(0, 1 - rt / 0.35);
      if (fl > 0) {
        const g = ctx.createRadialGradient(px, py, 0, px, py, 70);
        g.addColorStop(0, `rgba(255,255,255,${fl})`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, 70, 0, 7);
        ctx.fill();
      }
      const fb = Math.min(1, rt / 0.4) * 22 * (1 - Math.max(0, rt - 1.6) / 1.6),
        al = Math.max(0, 1 - rt / 3.2);
      if (fb > 0) {
        const g = ctx.createRadialGradient(px, py, 0, px, py, fb);
        g.addColorStop(0, `rgba(255,250,220,${al})`);
        g.addColorStop(0.4, `rgba(255,170,60,${al * 0.9})`);
        g.addColorStop(1, 'rgba(200,40,20,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, fb, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(255,220,180,${Math.max(0, 1 - rt / 1.2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 8 + rt * 70, 0, 7);
      ctx.stroke();
      for (const [an, sp] of FX_SPARKS) {
        const d = sp * 40 * (1 - Math.exp(-rt * 1.8)),
          dx = px + Math.cos(an) * d,
          dy = py + Math.sin(an) * d + rt * rt * 3;
        ctx.fillStyle = `rgba(255,${150 + sp * 100},80,${al})`;
        ctx.fillRect(dx - 1.5, dy - 1.5, 3, 3);
        ctx.strokeStyle = `rgba(160,160,150,${al * 0.4})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + Math.cos(an) * d * 0.5, py + Math.sin(an) * d * 0.5);
        ctx.lineTo(dx, dy);
        ctx.stroke();
      }
    }
    const al = Math.max(0, 1 - age / 60);
    ctx.strokeStyle = `rgba(255,90,74,${al})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px - 7, py - 7);
    ctx.lineTo(px + 7, py + 7);
    ctx.moveTo(px + 7, py - 7);
    ctx.lineTo(px - 7, py + 7);
    ctx.stroke();
  } else if (x.type === 'launch') {
    // launch flash and a puff of smoke where the missile left the rail (or the launcher)
    if (rt > 2.5) return;
    const al = Math.max(0, 1 - rt / 2.5),
      r = 4 + rt * (x.g ? 26 : 16);
    ctx.strokeStyle = `rgba(255,240,200,${al})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, 7);
    ctx.stroke();
    ctx.fillStyle = `rgba(220,230,225,${al * 0.35})`;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.6, 0, 7);
    ctx.fill();
    ctx.lineWidth = 1;
  } else if (x.type === 'miss') {
    // the target dumps flares and the missile self-destructs off to the side
    for (let i = 0; i < 10; i++) {
      const an = (i * 0.63 + 2.2) % 6.28,
        d = 4 + rt * (10 + (i % 3) * 6),
        al = Math.max(0, 1 - rt / 4);
      ctx.fillStyle = `rgba(255,235,170,${al})`;
      ctx.fillRect(px + Math.cos(an) * d - 1.5, py + Math.sin(an) * d * 0.6 + rt * 4 - 1.5, 3, 3);
    }
    if (rt < 1.2) {
      ctx.strokeStyle = `rgba(255,255,255,${1 - rt / 1.2})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px + 14, py - 10, 3 + rt * 14, 0, 7);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    if (rt < 3) {
      ctx.font = 'bold 12px "Share Tech Mono",monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = `rgba(255,207,90,${1 - rt / 3})`;
      ctx.fillText('MISS', px, py - 18 - rt * 6);
    }
  } else if (x.type === 'flare') {
    for (let i = 0; i < 12; i++) {
      const an = (i * Math.PI) / 6 + age * 0.4,
        rr = 4 + age * 2.2,
        fall = age * age * 0.15,
        al = Math.max(0, 1 - age / 10);
      const fx = px + rr * Math.cos(an),
        fy = py + rr * Math.sin(an) * 0.7 + fall;
      ctx.fillStyle = `rgba(255,240,200,${al})`;
      ctx.fillRect(fx - 1.5, fy - 1.5, 3, 3);
      ctx.fillStyle = `rgba(255,200,120,${al * 0.25})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 5, 0, 7);
      ctx.fill();
    }
  } else if (x.type === 'up') {
    // take-off: an afterburner burst at the end of the runway
    if (rt > 2) return;
    const al = 1 - rt / 2;
    for (const r of [rt * 30, rt * 18]) {
      ctx.strokeStyle = `rgba(${MIL},${al})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 4 + r, 0, 7);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }
}
function label(x, y, lines, col, boxes, force) {
  ctx.font = '12px "Share Tech Mono",monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 4,
    h = lines.length * 14;
  const opts = [
    [10, -30],
    [10, 6],
    [-w - 10, -30],
    [-w - 10, 6],
  ];
  let p = null;
  for (const [dx, dy] of opts) {
    const bx = x + dx,
      by = y + dy;
    if (!boxes.some(b => bx < b[0] + b[2] && bx + w > b[0] && by < b[1] + b[3] && by + h > b[1])) {
      p = [bx, by];
      break;
    }
  }
  if (!p) {
    if (!force) return;
    p = [x + 10, y - 30];
  }
  boxes.push([p[0], p[1], w, h]);
  ctx.strokeStyle = col;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(p[0] + (p[0] > x ? 0 : w), p[1] + (p[1] < y ? h : 0));
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = col;
  lines.forEach((l, i) => ctx.fillText(l, p[0] + 2, p[1] + i * 14));
}
