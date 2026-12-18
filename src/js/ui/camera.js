/* ---------- scramble camera ---------- */
const camCv = $('#camCv'),
  cctx = camCv.getContext('2d');
let CW = 0,
  CH = 0;
const camRO = new ResizeObserver(() => {
  const r = camCv.getBoundingClientRect();
  CW = r.width;
  CH = r.height;
  camCv.width = Math.round(CW * dpr);
  camCv.height = Math.round(CH * dpr);
});
camRO.observe(camCv);
function camShow(mode, f, extra = {}) {
  S.cam = { mode, f, t: performance.now(), ...extra };
  $('#cam').hidden = false;
}
$('#camX').onclick = () => {
  $('#cam').hidden = true;
};
function flash() {
  const el = $('#flash');
  el.classList.remove('go');
  void el.offsetWidth;
  el.classList.add('go');
}
/* ---------- 3D QRA camera: low-poly F/A-18 (metres; x forward, y right wing, z up) ---------- */
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
};
const F18 = (() => {
  const st = [
    [6.8, 0.45, 0.55, -0.25],
    [4.6, 0.62, 0.8, -0.35],
    [2.2, 0.75, 0.85, -0.45],
    [0.5, 1.35, 0.8, -0.6],
    [-3.5, 1.3, 0.75, -0.55],
    [-7.4, 0.95, 0.6, -0.35],
    [-8.2, 0.85, 0.55, -0.25],
  ];
  const ring = ([x, w, t, b]) => {
    const m = ((t + b) / 2) * 0.6;
    return [
      [x, 0, t],
      [x, 0.7 * w, t * 0.85],
      [x, w, m],
      [x, 0.8 * w, b * 0.7],
      [x, 0, b],
      [x, -0.8 * w, b * 0.7],
      [x, -w, m],
      [x, -0.7 * w, t * 0.85],
    ];
  };
  const F = [],
    R = st.map(ring),
    tip = [8.6, 0, 0.15];
  for (let i = 0; i < 8; i++) F.push({ p: [tip, R[0][i], R[0][(i + 1) % 8]], c: 0 });
  for (let s = 0; s < R.length - 1; s++)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      F.push({ p: [R[s][i], R[s][j], R[s + 1][j], R[s + 1][i]], c: 0 });
    }
  F.push({ p: R[R.length - 1], c: 2 });
  const both = (p, c) => {
    F.push({ p, c });
    F.push({ p: p.map(([x, y, z]) => [x, -y, z]), c });
  };
  both(
    [
      [5.0, 0.55, 0.25],
      [0.8, 1.9, 0.15],
      [0.2, 1.35, 0.15],
      [4.0, 0.6, 0.25],
    ],
    0,
  ); // LEX
  both(
    [
      [0.6, 1.3, 0.1],
      [-2.0, 5.4, 0.05],
      [-3.3, 5.4, 0.05],
      [-3.6, 1.3, 0.1],
    ],
    0,
  ); // wing
  both(
    [
      [-0.4, 5.55, 0.18],
      [-3.9, 5.55, 0.18],
      [-3.9, 5.55, -0.12],
      [-0.4, 5.55, -0.12],
    ],
    1,
  ); // wingtip missile
  both(
    [
      [-5.9, 1.2, 0.15],
      [-7.2, 3.3, 0.1],
      [-8.1, 3.3, 0.1],
      [-8.1, 1.0, 0.15],
    ],
    0,
  ); // stabilator
  both(
    [
      [-3.9, 1.0, 0.75],
      [-5.7, 1.8, 3.2],
      [-7.0, 1.85, 3.2],
      [-6.9, 1.0, 0.6],
    ],
    0,
  ); // canted twin fin
  both(
    [
      [1.6, 1.35, 0.1],
      [1.6, 1.35, -0.55],
      [1.6, 0.8, -0.55],
      [1.6, 0.8, 0.1],
    ],
    2,
  ); // intake mouth
  const A = [5.3, 0, 0.78],
    B = [4.0, 0, 1.32],
    Cc = [2.4, 0, 0.92];
  both([A, [4.4, 0.42, 0.86], B], 3);
  both([[4.4, 0.42, 0.86], [2.9, 0.42, 0.86], B], 3);
  both([[2.9, 0.42, 0.86], Cc, B], 3); // canopy
  return F;
})();
function mkModel(st, tip, parts) {
  const ring = ([x, w, t, b]) => {
    const m = ((t + b) / 2) * 0.6;
    return [
      [x, 0, t],
      [x, 0.7 * w, t * 0.85],
      [x, w, m],
      [x, 0.8 * w, b * 0.7],
      [x, 0, b],
      [x, -0.8 * w, b * 0.7],
      [x, -w, m],
      [x, -0.7 * w, t * 0.85],
    ];
  };
  const F = [],
    R = st.map(ring);
  for (let i = 0; i < 8; i++) F.push({ p: [tip, R[0][i], R[0][(i + 1) % 8]], c: 0 });
  for (let s = 0; s < R.length - 1; s++)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      F.push({ p: [R[s][i], R[s][j], R[s + 1][j], R[s + 1][i]], c: 0 });
    }
  F.push({ p: R[R.length - 1], c: 2 });
  const both = (p, c) => {
    F.push({ p, c });
    F.push({ p: p.map(([x, y, z]) => [x, -y, z]), c });
  };
  parts(both, F);
  return F;
}
// Mirage IIIS: slim fuselage, big delta wing, one fin, no tailplane
const MIRAGE = mkModel(
  [
    [7.2, 0.35, 0.45, -0.25],
    [5, 0.5, 0.65, -0.35],
    [2.6, 0.62, 0.75, -0.45],
    [0, 0.85, 0.7, -0.55],
    [-4, 0.85, 0.65, -0.5],
    [-6.6, 0.7, 0.55, -0.35],
    [-7.4, 0.6, 0.5, -0.3],
  ],
  [8.6, 0, 0.12],
  (both, F) => {
    both(
      [
        [1.8, 0.8, 0.05],
        [-5.7, 4.1, -0.05],
        [-6.4, 4.1, -0.05],
        [-6.4, 0.8, 0.05],
      ],
      0,
    );
    F.push({
      p: [
        [-3.4, 0, 0.6],
        [-5.7, 0, 3.4],
        [-6.9, 0, 3.4],
        [-6.9, 0, 0.55],
      ],
      c: 0,
    });
    both(
      [
        [2.6, 0.62, 0.35],
        [2.6, 1.05, 0.35],
        [2.6, 1.05, -0.4],
        [2.6, 0.62, -0.4],
      ],
      2,
    );
    both(
      [
        [2.6, 1.05, 0.35],
        [-1.6, 1.1, 0.3],
        [-1.6, 1.1, -0.4],
        [2.6, 1.05, -0.4],
      ],
      0,
    );
    both(
      [
        [-1.2, 2.6, -0.2],
        [-3.6, 2.6, -0.2],
        [-3.6, 2.6, -0.45],
        [-1.2, 2.6, -0.45],
      ],
      1,
    );
    const A = [4.7, 0, 0.66],
      B = [3.5, 0, 1.15],
      Cc = [1.9, 0, 0.78];
    both([A, [3.9, 0.34, 0.72], B], 3);
    both([[3.9, 0.34, 0.72], [2.5, 0.34, 0.72], B], 3);
    both([[2.5, 0.34, 0.72], Cc, B], 3);
  },
);
// F-35A: wide blended body, trapezoid wing, small canted twin fins, one engine
const F35 = mkModel(
  [
    [6.6, 0.5, 0.5, -0.3],
    [4.4, 0.8, 0.8, -0.4],
    [2.2, 1.15, 0.85, -0.5],
    [0.5, 1.6, 0.8, -0.55],
    [-3.5, 1.55, 0.75, -0.5],
    [-6.4, 1.0, 0.6, -0.4],
    [-7.2, 0.7, 0.55, -0.3],
  ],
  [8.0, 0, 0.12],
  (both, F) => {
    both(
      [
        [0.9, 1.5, 0.1],
        [-2.6, 5.3, 0.05],
        [-4.0, 5.3, 0.05],
        [-4.4, 1.5, 0.1],
      ],
      0,
    );
    both(
      [
        [-5.0, 1.1, 0.12],
        [-6.6, 3.3, 0.08],
        [-7.5, 3.3, 0.08],
        [-7.4, 1.0, 0.12],
      ],
      0,
    );
    both(
      [
        [-3.4, 1.0, 0.75],
        [-5.0, 2.1, 2.7],
        [-6.2, 2.15, 2.7],
        [-6.1, 1.0, 0.6],
      ],
      0,
    );
    both(
      [
        [2.1, 1.5, 0.3],
        [2.1, 1.5, -0.45],
        [2.1, 1.0, -0.45],
        [2.1, 1.0, 0.3],
      ],
      2,
    );
    const A = [5.0, 0, 0.82],
      B = [3.6, 0, 1.4],
      Cc = [2.0, 0, 0.96];
    both([A, [4.2, 0.46, 0.88], B], 3);
    both([[4.2, 0.46, 0.88], [2.6, 0.46, 0.88], B], 3);
    both([[2.6, 0.46, 0.88], Cc, B], 3);
  },
);
const MODELS = { f18: F18, mirage: MIRAGE, f35: F35 };
const FCOL = [
  [205, 236, 218],
  [236, 255, 244],
  [12, 28, 20],
  [62, 118, 92],
];
const SHELTERS = [-14, 4];
function spline(pts) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)],
      p1 = pts[i],
      p2 = pts[i + 1],
      p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < 20; k++) {
      const t = k / 20,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          j =>
            0.5 *
            (2 * p1[j] +
              (-p0[j] + p2[j]) * t +
              (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
              (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3),
        ),
      );
    }
  }
  out.push(pts[pts.length - 1].slice());
  const L = [0];
  for (let i = 1; i < out.length; i++)
    L.push(L[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
  return { pts: out, L, total: L[L.length - 1] };
}
function along(sp, u) {
  const d = clamp(u, 0, 1) * sp.total;
  let i = 1;
  while (i < sp.L.length - 1 && sp.L[i] < d) i++;
  const a = sp.pts[i - 1],
    b = sp.pts[i],
    t = (d - sp.L[i - 1]) / (sp.L[i] - sp.L[i - 1] || 1);
  const j = Math.min(sp.pts.length - 1, i + 1),
    c = sp.pts[Math.max(0, i - 1)],
    e = sp.pts[j];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, psi: Math.atan2(e[1] - c[1], e[0] - c[0]) };
}
const TAXI = [
  spline([
    [-14, 41],
    [-14, 32],
    [-14, 25],
    [-9, 20],
    [0, 19.5],
    [18, 19.5],
    [27, 17],
    [29, 12],
    [24, 6.5],
    [16, 6],
    [10, 6],
  ]),
  spline([
    [4, 41],
    [4, 32],
    [4, 25],
    [9, 20.5],
    [18, 20],
    [26, 18],
    [31, 13],
    [30.5, 8],
    [29, 6.2],
    [27, 6],
  ]),
];
function qraT(f) {
  const d = f.pair.delay;
  return {
    door0: f.t0 + 0.15 * d,
    door1: f.t0 + 0.27 * d,
    crew0: f.t0 + 0.17 * d,
    crew1: f.t0 + 0.38 * d,
    eng: f.t0 + 0.4 * d,
    taxi: f.launchAt - 50,
    roll: f.launchAt - 12,
    up: f.launchAt,
  };
}
function stageIdx(f) {
  if (f.state !== 'launch') return f.state === 'dash' ? 5 : f.state === 'escort' ? 7 : 8;
  const T = qraT(f),
    t = S.t;
  return t < T.door0 ? 0 : t < T.eng ? 1 : t < T.taxi ? 2 : t < T.roll ? 3 : 4;
}
function jetState(i, f) {
  const T = qraT(f),
    t = S.t,
    sp = TAXI[i],
    tA = T.taxi + (i ? 14 : 0),
    tB = T.roll + (i ? 3 : 0);
  if (t < tA) {
    const p = along(sp, 0);
    return { x: p.x, y: p.y, z: 0, psi: p.psi, pitch: 0, ab: 0, eng: t >= T.eng, gear: 1 };
  }
  if (t < tB) {
    let u = (t - tA) / (tB - tA);
    u = u * u * (3 - 2 * u);
    const p = along(sp, u);
    return { x: p.x, y: p.y, z: 0, psi: p.psi, pitch: 0, ab: 0, eng: 1, gear: 1 };
  }
  const end = along(sp, 1),
    r = t - tB,
    x = end.x - 1.6 * r * r,
    lift = Math.max(0, -6 - x),
    z = lift * 0.4;
  return { x, y: end.y, z, psi: Math.PI, pitch: Math.min(0.32, lift * 0.03), ab: 1, eng: 1, gear: z < 3 };
}
function daylight() {
  const h = (S.t / 3600) % 24;
  if (h >= 8.6 && h <= 16.3) return 1;
  if (h > 16.3 && h < 17.4) return 1 - ((h - 16.3) / 1.1) * 0.62;
  if (h > 7.4 && h < 8.6) return 0.38 + ((h - 7.4) / 1.2) * 0.62;
  return 0.38;
}
const shade = (rgb, k) => `rgb(${rgb.map(v => Math.round(v * k)).join()})`;
let FOC = 300;
function drawJet3D(c, P, j, ts, lum) {
  const cp = Math.cos(j.pitch),
    sp = Math.sin(j.pitch),
    hx = Math.cos(j.psi),
    hy = Math.sin(j.psi);
  const tf = ([x, y, z]) => {
    const x2 = x * cp - z * sp,
      z2 = x * sp + z * cp;
    return [j.x + x2 * hx + y * hy, j.y + x2 * hy - y * hx, j.z + z2 + 1.9];
  };
  if (j.gear) {
    c.lineWidth = 1.3;
    for (const g of [
      [5.6, 0],
      [-1.2, 1.4],
      [-1.2, -1.4],
    ]) {
      const a = P(tf([g[0], g[1], -0.4])),
        b = P(tf([g[0], g[1] * 1.1, -1.9]));
      if (a[2] < 1 || b[2] < 1) continue;
      c.strokeStyle = shade([150, 190, 170], lum);
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
      c.fillStyle = '#030a06';
      c.beginPath();
      c.arc(b[0], b[1], Math.max(1.3, (0.38 * FOC) / b[2]), 0, 7);
      c.fill();
    }
  }
  const Lt = V3.norm([0.35, -0.55, 0.75]),
    faces = [];
  for (const fc of MODELS[j.model] || F18) {
    const w = fc.p.map(tf),
      pr = w.map(P);
    if (pr.some(q => q[2] < 1)) continue;
    const n = V3.norm(V3.cross(V3.sub(w[1], w[0]), V3.sub(w[2], w[0])));
    faces.push({
      pr,
      z: pr.reduce((s, q) => s + q[2], 0) / pr.length,
      c: fc.c,
      sh: 0.4 + 0.6 * Math.abs(V3.dot(n, Lt)),
    });
  }
  faces.sort((a, b) => b.z - a.z);
  for (const fc of faces) {
    c.fillStyle = shade(FCOL[fc.c], fc.c === 2 ? 1 : fc.sh * lum);
    c.beginPath();
    fc.pr.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
    c.closePath();
    c.fill();
  }
  if (j.eng || j.ab) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const s of [-0.45, 0.45]) {
      const a = P(tf([-8.3, s, 0.15])),
        len = j.ab ? 6.5 + Math.sin(ts / 30 + s * 4) * 0.9 : 1.2,
        b = P(tf([-8.3 - len, s, 0.1]));
      if (a[2] < 1 || b[2] < 1) continue;
      const r = Math.max(1.6, (0.5 * FOC) / a[2]);
      if (j.ab) {
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          dl = Math.hypot(dx, dy) || 1,
          nx = (-dy / dl) * r,
          ny = (dx / dl) * r,
          g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
        g.addColorStop(0, 'rgba(255,255,255,.95)');
        g.addColorStop(0.35, 'rgba(200,255,225,.75)');
        g.addColorStop(1, 'rgba(120,255,180,0)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(a[0] + nx, a[1] + ny);
        c.lineTo(b[0], b[1]);
        c.lineTo(a[0] - nx, a[1] - ny);
        c.closePath();
        c.fill();
        for (const q of [0.2, 0.4, 0.6]) {
          c.fillStyle = `rgba(255,255,255,${0.65 - q * 0.6})`;
          c.beginPath();
          c.ellipse(
            a[0] + dx * q,
            a[1] + dy * q,
            Math.max(1, r * 0.6 * (1 - q * 0.5)),
            Math.max(0.8, r * 0.4 * (1 - q * 0.5)),
            Math.atan2(dy, dx),
            0,
            7,
          );
          c.fill();
        }
      }
      const R = r * (j.ab ? 4.5 : 2),
        gl = c.createRadialGradient(a[0], a[1], 0, a[0], a[1], R);
      gl.addColorStop(0, `rgba(220,255,235,${j.ab ? 0.6 : 0.22})`);
      gl.addColorStop(1, 'rgba(220,255,235,0)');
      c.fillStyle = gl;
      c.beginPath();
      c.arc(a[0], a[1], R, 0, 7);
      c.fill();
    }
    c.restore();
  }
  if (j.eng) {
    const dot = (m, col, on) => {
      if (!on) return;
      const q = P(tf(m));
      if (q[2] < 1) return;
      const r = Math.max(1.2, (0.25 * FOC) / q[2]);
      c.fillStyle = col;
      c.beginPath();
      c.arc(q[0], q[1], r, 0, 7);
      c.fill();
      c.fillStyle = col.replace(/[\d.]+\)$/, '.25)');
      c.beginPath();
      c.arc(q[0], q[1], r * 4, 0, 7);
      c.fill();
    };
    dot([-2.5, 0, 0.95], 'rgba(255,70,60,1)', Math.sin(ts / 90) > 0.55);
    dot([-2.6, 5.5, 0.05], 'rgba(110,255,140,1)', true);
    dot([-2.6, -5.5, 0.05], 'rgba(255,80,70,1)', true);
  }
}
function camText(c, txt, x, y, size, align, col) {
  c.font = `${size}px "Share Tech Mono",monospace`;
  c.textAlign = align;
  c.textBaseline = 'top';
  c.fillStyle = 'rgba(0,0,0,.6)';
  c.fillText(txt, x + 1, y + 1);
  c.fillStyle = col || '#e2fbe9';
  c.fillText(txt, x, y);
}
function drawQRA(c, w, h, C, el, ts) {
  const f = C.f,
    p = f.pair,
    lum = daylight(),
    T = qraT(f),
    t = S.t,
    night = 1 - lum;
  const jets = [0, 1].map(i => ({ i, model: f.pair.type, ...jetState(i, f) })),
    lead = jets[0];
  let tx = 4,
    tz = 2;
  if (t >= T.roll - 1 || C.mode === 'air') {
    tx = Math.min(4, lead.x + 5);
    tz = 2 + lead.z * 0.75;
  }
  const cp = [0, -30, 5.5],
    fw = V3.norm(V3.sub([tx, 18, tz], cp)),
    rt = V3.norm(V3.cross(fw, [0, 0, 1])),
    up = V3.cross(rt, fw);
  FOC = w / 2 / Math.tan(30 * D2R);
  const yaw = Math.atan2(fw[0], fw[1]);
  const P = q => {
    const d = V3.sub(q, cp),
      z = V3.dot(d, fw);
    return [w / 2 + (V3.dot(d, rt) / z) * FOC, h / 2 - (V3.dot(d, up) / z) * FOC, z];
  };
  const poly = (pts, fill) => {
    const q = pts.map(P);
    if (q.some(v => v[2] < 1)) return;
    c.fillStyle = fill;
    c.beginPath();
    q.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](v[0], v[1]));
    c.closePath();
    c.fill();
  };
  const hz = P([0, 5000, 0])[1];
  let g = c.createLinearGradient(0, 0, 0, hz);
  g.addColorStop(0, shade([12, 47, 31], lum));
  g.addColorStop(1, shade([29, 76, 53], lum));
  c.fillStyle = g;
  c.fillRect(0, 0, w, hz + 1);
  if (night > 0.3) {
    c.fillStyle = `rgba(220,255,235,${(night - 0.3) * 0.9})`;
    for (let i = 0; i < 40; i++) {
      const sx = (i * 97.3) % w,
        sy = ((i * 53.7) % 1) * hz * 0.8 + ((i * 31) % 17);
      c.fillRect(sx, sy % (hz * 0.8), 1.2, 1.2);
    }
  }
  const MT = [
      [0, 0.8],
      [0.08, 0.64],
      [0.16, 0.76],
      [0.27, 0.55],
      [0.36, 0.7],
      [0.48, 0.5],
      [0.58, 0.66],
      [0.7, 0.47],
      [0.8, 0.63],
      [0.9, 0.56],
      [1, 0.8],
    ],
    sh = (((-yaw * FOC) % w) + w) % w;
  c.fillStyle = shade([19, 56, 36], lum);
  for (const off of [sh - w, sh]) {
    c.beginPath();
    c.moveTo(off, hz);
    for (const [x, y] of MT) c.lineTo(off + x * w, hz - (1 - y) * Math.max(10, hz * 0.5));
    c.lineTo(off + w, hz);
    c.closePath();
    c.fill();
  }
  c.fillStyle = shade([10, 31, 21], lum);
  c.fillRect(0, hz, w, h - hz);
  const tw = shade([18, 48, 31], lum + 0.1);
  poly(
    [
      [-200, 2, 0],
      [200, 2, 0],
      [200, 10, 0],
      [-200, 10, 0],
    ],
    shade([23, 60, 41], lum + 0.12),
  );
  poly(
    [
      [-60, 17, 0],
      [60, 17, 0],
      [60, 22, 0],
      [-60, 22, 0],
    ],
    tw,
  );
  poly(
    [
      [25, 10, 0],
      [33.5, 10, 0],
      [33.5, 17, 0],
      [25, 17, 0],
    ],
    tw,
  );
  for (const xs of SHELTERS)
    poly(
      [
        [xs - 3.6, 22, 0],
        [xs + 3.6, 22, 0],
        [xs + 3.6, 34, 0],
        [xs - 3.6, 34, 0],
      ],
      tw,
    );
  for (let x = -120; x < 120; x += 12)
    poly(
      [
        [x, 5.8, 0],
        [x + 6, 5.8, 0],
        [x + 6, 6.2, 0],
        [x, 6.2, 0],
      ],
      `rgba(200,255,220,${0.35 + lum * 0.2})`,
    );
  for (let x = -120; x <= 120; x += 10)
    for (const y of [1.6, 10.4]) {
      const q = P([x, y, 0]);
      if (q[2] < 1) continue;
      const r = Math.max(0.8, (0.18 * FOC) / q[2]);
      c.fillStyle = `rgba(230,255,240,${0.35 + night * 0.65})`;
      c.beginPath();
      c.arc(q[0], q[1], r, 0, 7);
      c.fill();
      if (night > 0.2) {
        c.fillStyle = `rgba(230,255,240,${night * 0.18})`;
        c.beginPath();
        c.arc(q[0], q[1], r * 5, 0, 7);
        c.fill();
      }
    }
  const arch = (xs, y, rx, rz, n = 18) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (Math.PI * i) / n;
      return [xs + rx * Math.cos(a), y, rz * Math.sin(a)];
    });
  const open = clamp((t - T.door0) / (T.door1 - T.door0), 0, 1);
  SHELTERS.forEach((xs, si) => {
    poly(arch(xs, 60, 8.6, 7.6), shade([22, 62, 43], lum));
    poly(arch(xs, 34, 8.2, 7.2), shade([34, 88, 62], lum));
    const op = arch(xs, 34, 6, 5.6);
    const q = op.map(P);
    c.save();
    c.beginPath();
    q.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](v[0], v[1]));
    c.closePath();
    const ig = c.createLinearGradient(0, q[9][1], 0, q[0][1]);
    ig.addColorStop(0, `rgba(${night > 0.3 ? '70,110,90' : '8,20,14'},1)`);
    ig.addColorStop(1, '#020906');
    c.fillStyle = ig;
    c.fill();
    c.clip();
    for (const j of jets) if (j.y > 33.5 && Math.abs(j.x - xs) < 7) drawJet3D(c, P, j, ts, lum * 0.85);
    const dw = 6 * (1 - open);
    c.fillStyle = shade([43, 94, 68], lum);
    for (const [x0, x1] of [
      [xs - 6, xs - 6 + dw],
      [xs + 6 - dw, xs + 6],
    ])
      if (dw > 0.05) {
        poly(
          [
            [x0, 33.9, 0],
            [x1, 33.9, 0],
            [x1, 33.9, 6],
            [x0, 33.9, 6],
          ],
          shade([43, 94, 68], lum),
        );
        c.strokeStyle = shade([28, 66, 47], lum);
        for (let x = x0 + 1.2; x < x1; x += 1.5) {
          const a = P([x, 33.9, 0]),
            b = P([x, 33.9, 5.6]);
          c.beginPath();
          c.moveTo(a[0], a[1]);
          c.lineTo(b[0], b[1]);
          c.stroke();
        }
      }
    c.restore();
  });
  if (t > T.crew0 && t < T.crew1) {
    const k = (t - T.crew0) / (T.crew1 - T.crew0);
    SHELTERS.forEach((xs, i) => {
      const x = -34 + (xs + (i ? 1.5 : -1.5) + 34) * k,
        y = 27 + 9 * k,
        a = P([x, y, 0]),
        b = P([x, y, 1.8]);
      if (a[2] < 1) return;
      const lw = Math.max(1.5, (0.5 * FOC) / a[2]),
        leg = Math.sin(ts / 55 + i * 2) * lw * 0.8;
      c.strokeStyle = shade([226, 251, 233], Math.max(0.6, lum));
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(b[0], b[1] + lw);
      c.lineTo(a[0], a[1] - lw * 2);
      c.stroke();
      c.lineWidth = lw * 0.6;
      c.beginPath();
      c.moveTo(a[0], a[1] - lw * 2);
      c.lineTo(a[0] + leg, a[1]);
      c.moveTo(a[0], a[1] - lw * 2);
      c.lineTo(a[0] - leg, a[1]);
      c.stroke();
    });
  }
  jets
    .filter(j => !(j.y > 33.5))
    .sort((a, b) => b.y - a.y)
    .forEach(j => drawJet3D(c, P, j, ts, lum));
  c.strokeStyle = `rgba(150,200,170,${0.28 * lum + 0.08})`;
  c.lineWidth = 1;
  for (let x = -90; x <= 90; x += 3.5) {
    const a = P([x, -9, 0]),
      b = P([x, -9, 2.2]);
    if (a[2] < 1) continue;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  }
  for (const z of [0.8, 1.5, 2.2]) {
    c.beginPath();
    let st = false;
    for (let x = -90; x <= 90; x += 3.5) {
      const q = P([x, -9, z]);
      if (q[2] < 1) {
        st = false;
        continue;
      }
      c[st ? 'lineTo' : 'moveTo'](q[0], q[1]);
      st = true;
    }
    c.stroke();
  }
  const bx = P([-5, 34, 8.4]);
  if (stageIdx(f) <= 3 && C.mode === 'launch') {
    const on = Math.sin(ts / 110) > 0;
    c.fillStyle = on ? '#ff5a4a' : '#4a1a16';
    c.beginPath();
    c.arc(bx[0], bx[1], 3.5, 0, 7);
    c.fill();
    if (on) {
      c.fillStyle = 'rgba(255,90,74,.22)';
      c.beginPath();
      c.arc(bx[0], bx[1], 16, 0, 7);
      c.fill();
    }
  }
  const idx = C.mode === 'air' ? 5 : stageIdx(f);
  const stage = [
    'SCRAMBLE SCRAMBLE',
    'CREWS TO THE JETS',
    'ENGINE START',
    'TAXI',
    'TAKE-OFF RWY ' + p.base.rwy,
    'AIRBORNE',
  ][idx];
  camText(c, `CAM 2 · ${p.base.name.toUpperCase()} QRA${night > 0.45 ? ' · IR' : ''}`, 10, 8, 12, 'left');
  if (Math.sin(ts / 300) > 0) {
    c.fillStyle = '#ff5a4a';
    c.beginPath();
    c.arc(w - 50, 48, 4, 0, 7);
    c.fill();
  }
  camText(c, 'REC', w - 42, 42, 12, 'left');
  if (idx !== 0 || Math.sin(ts / 150) > 0) camText(c, stage, 10, 24, 20, 'left', idx === 0 ? '#ff8a7e' : '#ffffff');
  camText(
    c,
    C.mode === 'launch' ? `T−${mmss(f.launchAt - t)}` : `+${Math.floor(t - f.launchAt)}s`,
    w - 46,
    8,
    22,
    'right',
    idx === 0 ? '#ff8a7e' : '#e2fbe9',
  );
  camText(c, `${p.cs} · 2 × ${fType(p).short} · ${p.tails} · ${fmtT(t)}`, 10, h - 17, 11, 'left', '#a9d9bf');
}
function drawLiner(c, L, small, ts) {
  if (small) {
    c.fillStyle = '#8f9e96';
    c.beginPath();
    c.ellipse(0, 0, 0.42 * L, 0.06 * L, 0, 0, 7);
    c.fill();
    c.fillRect(-0.45 * L, -0.17 * L, 0.06 * L, 0.15 * L);
    c.fillStyle = '#6f7d76';
    c.fillRect(-0.12 * L, -0.1 * L, 0.3 * L, 0.025 * L);
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.beginPath();
    c.ellipse(0.43 * L, 0, 0.015 * L, 0.11 * L, 0, 0, 7);
    c.fill();
    return;
  }
  const eg = c.createRadialGradient(0, 0.1 * L, 0, 0, 0.1 * L, 0.16 * L);
  eg.addColorStop(0, 'rgba(255,255,255,.5)');
  eg.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = eg;
  c.beginPath();
  c.arc(-0.05 * L, 0.1 * L, 0.16 * L, 0, 7);
  c.fill();
  c.fillStyle = '#86958d';
  c.beginPath();
  c.moveTo(0.5 * L, 0);
  c.quadraticCurveTo(0.5 * L, -0.055 * L, 0.4 * L, -0.06 * L);
  c.lineTo(-0.4 * L, -0.06 * L);
  c.lineTo(-0.5 * L, -0.02 * L);
  c.lineTo(-0.4 * L, 0.05 * L);
  c.lineTo(0.4 * L, 0.05 * L);
  c.quadraticCurveTo(0.5 * L, 0.05 * L, 0.5 * L, 0);
  c.fill();
  c.fillStyle = '#74827b';
  c.beginPath();
  c.moveTo(-0.33 * L, -0.06 * L);
  c.lineTo(-0.47 * L, -0.27 * L);
  c.lineTo(-0.41 * L, -0.27 * L);
  c.lineTo(-0.22 * L, -0.06 * L);
  c.closePath();
  c.fill();
  c.fillStyle = '#5f6c66';
  c.beginPath();
  c.moveTo(0.08 * L, 0.03 * L);
  c.lineTo(-0.18 * L, 0.07 * L);
  c.lineTo(-0.12 * L, 0.07 * L);
  c.lineTo(0.14 * L, 0.03 * L);
  c.closePath();
  c.fill();
  c.fillStyle = '#f6fff9';
  c.beginPath();
  c.ellipse(0.0, 0.095 * L, 0.075 * L, 0.033 * L, 0, 0, 7);
  c.fill();
  c.fillStyle = '#3d4843';
  for (let i = 0; i < 22; i++) c.fillRect((0.33 - i * 0.03) * L, -0.03 * L, 0.008 * L, 0.012 * L);
}
function drawJet(c, L, bombs) {
  // side view of a fast jet in white-hot infrared
  c.fillStyle = '#8a9991';
  c.beginPath();
  c.moveTo(0.5 * L, 0);
  c.lineTo(0.3 * L, -0.045 * L);
  c.lineTo(-0.3 * L, -0.05 * L);
  c.lineTo(-0.48 * L, -0.03 * L);
  c.lineTo(-0.5 * L, 0.03 * L);
  c.lineTo(0.3 * L, 0.04 * L);
  c.closePath();
  c.fill();
  c.fillStyle = '#6f7d76';
  c.beginPath();
  c.moveTo(-0.28 * L, -0.05 * L);
  c.lineTo(-0.44 * L, -0.24 * L);
  c.lineTo(-0.37 * L, -0.24 * L);
  c.lineTo(-0.16 * L, -0.05 * L);
  c.closePath();
  c.fill();
  c.beginPath();
  c.moveTo(0.1 * L, 0.02 * L);
  c.lineTo(-0.22 * L, 0.07 * L);
  c.lineTo(-0.14 * L, 0.07 * L);
  c.lineTo(0.18 * L, 0.02 * L);
  c.closePath();
  c.fill();
  c.fillStyle = '#d7e7de';
  c.beginPath();
  c.ellipse(0.24 * L, -0.055 * L, 0.09 * L, 0.025 * L, 0, 0, 7);
  c.fill();
  const eg = c.createRadialGradient(-0.5 * L, 0, 0, -0.5 * L, 0, 0.09 * L);
  eg.addColorStop(0, 'rgba(255,255,255,.95)');
  eg.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = eg;
  c.beginPath();
  c.arc(-0.5 * L, 0, 0.09 * L, 0, 7);
  c.fill();
  c.fillStyle = '#b9c8bf';
  c.fillRect(-0.02 * L, 0.06 * L, 0.2 * L, 0.016 * L);
  if (bombs) {
    c.fillStyle = '#a3b2aa';
    for (const x of [-0.1, 0.06]) {
      c.beginPath();
      c.ellipse(x * L, 0.1 * L, 0.07 * L, 0.022 * L, 0, 0, 7);
      c.fill();
    }
    c.fillStyle = '#c9d8cf';
    c.fillRect(0.12 * L, 0.075 * L, 0.1 * L, 0.02 * L);
  }
}
function drawDrone(c, L) {
  c.fillStyle = '#8a9991';
  c.beginPath();
  c.ellipse(0, 0, 0.42 * L, 0.04 * L, 0, 0, 7);
  c.fill();
  c.fillStyle = '#74827b';
  c.fillRect(-0.05 * L, -0.012 * L, 0.16 * L, 0.02 * L);
  c.beginPath();
  c.moveTo(-0.36 * L, -0.03 * L);
  c.lineTo(-0.46 * L, -0.13 * L);
  c.lineTo(-0.41 * L, -0.13 * L);
  c.lineTo(-0.3 * L, -0.03 * L);
  c.closePath();
  c.fill();
  c.fillStyle = '#d7e7de';
  c.beginPath();
  c.arc(0.3 * L, 0.05 * L, 0.03 * L, 0, 7);
  c.fill();
  const eg = c.createRadialGradient(-0.44 * L, 0, 0, -0.44 * L, 0, 0.06 * L);
  eg.addColorStop(0, 'rgba(255,255,255,.8)');
  eg.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = eg;
  c.beginPath();
  c.arc(-0.44 * L, 0, 0.06 * L, 0, 7);
  c.fill();
}
function drawFlir(c, w, h, C, el, ts) {
  c.fillStyle = '#0b100d';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(120,140,130,.08)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 157 + ts / 30) % (w + 200)) - 100;
    c.beginPath();
    c.ellipse(w - x, h * (0.2 + i * 0.15), 90, 14, 0, 0, 7);
    c.fill();
  }
  const a = C.ac,
    small = a.kind === 'ga',
    L = w * (small ? 0.42 : 0.66),
    x = w * 0.52 + Math.sin(ts / 650) * 7 + Math.sin(ts / 97) * 1.2,
    y = h * 0.52 + Math.cos(ts / 520) * 5 + Math.cos(ts / 83) * 1;
  c.save();
  c.translate(x, y);
  if (a.type === 'FGTR') {
    c.save();
    c.translate(-w * 0.12, -h * 0.1);
    drawJet(c, w * 0.36, false);
    c.restore();
    c.save();
    c.translate(w * 0.1, h * 0.08);
    drawJet(c, w * 0.36, false);
    c.restore();
  } else if (a.type === 'FGTB') drawJet(c, w * 0.5, true);
  else if (a.type === 'UAV') drawDrone(c, w * 0.6);
  else drawLiner(c, L, small, ts);
  c.restore();
  c.strokeStyle = 'rgba(225,255,235,.85)';
  c.lineWidth = 1.2;
  const r = h * 0.33;
  for (let q = 0; q < 4; q++) {
    c.beginPath();
    c.arc(w / 2, h / 2, r, (q * Math.PI) / 2 + 0.2, (q * Math.PI) / 2 + Math.PI / 2 - 0.2);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(w / 2 - 10, h / 2);
  c.lineTo(w / 2 + 10, h / 2);
  c.moveTo(w / 2, h / 2 - 10);
  c.lineTo(w / 2, h / 2 + 10);
  c.stroke();
  camText(c, `${C.f.pair.cs} · TGT POD · WHT HOT`, 10, 8, 12, 'left');
  camText(c, `RNG ${(0.5 + Math.sin(ts / 900) * 0.08).toFixed(2)} NM`, w - 46, 8, 14, 'right');
  camText(c, `VID  ${TYPES[a.type][0].toUpperCase()}`, 10, 24, 18, 'left', '#ffffff');
  camText(c, `${a.reg || ''} · ${flTxt(a.alt)} · ${Math.round(a.gs)} KT`, 10, h - 17, 12, 'left', '#a9d9bf');
}
function drawCam(ts) {
  const C = S.cam;
  if (!C || !CW || $('#cam').hidden) return;
  const c = cctx,
    w = CW,
    h = CH,
    el = (performance.now() - C.t) / 1000;
  if (
    (C.mode === 'air' && el > 7) ||
    (C.mode === 'icpt' && el > 8) ||
    (C.mode === 'launch' && C.f.state !== 'launch' && C.f.state !== 'dash')
  ) {
    S.cam = null;
    $('#cam').hidden = true;
    return;
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (C.mode === 'icpt') drawFlir(c, w, h, C, el, ts);
  else drawQRA(c, w, h, C, el, ts);
  c.fillStyle = 'rgba(0,0,0,.16)';
  for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
  for (let i = 0; i < 50; i++) {
    c.fillStyle = `rgba(210,255,225,${Math.random() * 0.09})`;
    c.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
  }
  const v = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,.6)');
  c.fillStyle = v;
  c.fillRect(0, 0, w, h);
}
