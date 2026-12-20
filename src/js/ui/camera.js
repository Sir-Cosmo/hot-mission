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
      [-0.4, 3.3, -0.32],
      [-3.6, 3.3, -0.32],
      [-3.6, 3.3, -0.62],
      [-0.4, 3.3, -0.62],
    ],
    1,
  ); // AIM-120 under the wing
  both(
    [
      [-0.9, 3.3, -0.05],
      [-2.6, 3.3, -0.05],
      [-2.6, 3.3, -0.32],
      [-0.9, 3.3, -0.32],
    ],
    0,
  ); // its pylon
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
  both => {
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
function jetState(i, f, t = S.t) {
  const T = qraT(f),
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
// copies thin slices of what is already drawn back onto the canvas, shifted by a moving wave
function shimmer(c, q, size, amp, ts) {
  if (q[2] < 1) return;
  const r = (size * FOC) / q[2],
    x0 = Math.max(0, q[0] - r * 1.6),
    x1 = Math.min(CW, q[0] + r * 0.6),
    y0 = Math.max(0, q[1] - r * 0.5),
    y1 = Math.min(CH, q[1] + r * 0.5);
  if (x1 - x0 < 2 || y1 - y0 < 2) return;
  const m = c.getTransform();
  for (let y = y0; y < y1; y += 2) {
    const k = 1 - Math.abs((y - q[1]) / (r * 0.5)),
      dx = Math.sin(y * 0.9 + ts / 45) * amp * k;
    c.drawImage(camCv, x0 * m.a + m.e, y * m.d + m.f, (x1 - x0) * m.a, 2 * m.d, x0 + dx, y, x1 - x0, 2);
  }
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
  SHELTERS.forEach(xs => {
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
  // take-off roll: afterburner light washing over the runway and exhaust haze rolling out behind
  C.shake = 0;
  jets.forEach((j, i) => {
    if (!j.ab) return;
    const q = P([j.x - 7, j.y, 0]);
    if (q[2] > 1) {
      const R = Math.max(10, (14 * FOC) / q[2]),
        gl = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], R);
      gl.addColorStop(0, `rgba(215,255,230,${0.3 + night * 0.45})`);
      gl.addColorStop(1, 'rgba(215,255,230,0)');
      c.fillStyle = gl;
      c.beginPath();
      c.ellipse(q[0], q[1], R, R * 0.32, 0, 0, 7);
      c.fill();
    }
    const tB = T.roll + (i ? 3 : 0);
    for (let k = 0; k < 24; k++) {
      const te = tB + k * 0.3,
        age = t - te;
      if (age < 0 || age > 6) continue;
      const e = jetState(i, f, te),
        q2 = P([e.x - 9 - age * 4, e.y + Math.sin(k * 1.7) * age, e.z + 1.6 + age * 0.9]);
      if (q2[2] < 1) continue;
      const r = ((1.1 + age * 1.5) * FOC) / q2[2];
      c.fillStyle = `rgba(175,200,188,${0.2 * (1 - age / 6) * (0.45 + lum * 0.55)})`;
      c.beginPath();
      c.arc(q2[0], q2[1], r, 0, 7);
      c.fill();
    }
    // the closer the roaring jet, the harder the camera mast shakes
    C.shake = Math.max(C.shake, 3.5 * clamp(1 - Math.abs(j.x) / 45, 0, 1));
  });
  jets
    .filter(j => !(j.y > 33.5))
    .sort((a, b) => b.y - a.y)
    .forEach(j => drawJet3D(c, P, j, ts, lum));
  // heat shimmer: the air behind running engines wobbles the picture
  for (const j of jets)
    if (j.eng && j.y <= 33.5) shimmer(c, P([j.x - 10, j.y, j.z + 2.1]), j.ab ? 7 : 3.5, j.ab ? 2.2 : 1, ts);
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
function drawLiner(c, L, small) {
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
function drawTgt(c, a, w, h, L, small) {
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
  else drawLiner(c, L, small);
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
  drawTgt(c, a, w, h, L, small);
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
/* ---------- chase camera: the pair climbing away after take-off ---------- */
const CLOUDS = Array.from({ length: 16 }, (_, i) => [
  (i * 397) % 1600,
  ((i * 211) % 500) - 250,
  500 + ((i * 89) % 700),
  60 + ((i * 37) % 70),
]);
function drawChase(c, w, h, C, el, ts) {
  const f = C.f,
    p = f.pair,
    lum = daylight(),
    ct = el - 2.6,
    v = f.sup ? 260 : 190,
    alt = 250 + ct * 110,
    bank = Math.sin(ct * 0.55) * 0.22;
  const cp = [-62, -18 + Math.sin(ct * 0.5) * 4, 11 + Math.sin(ct * 0.37) * 2],
    fw = V3.norm(V3.sub([-4, 4, 7], cp)),
    rt = V3.norm(V3.cross(fw, [0, 0, 1])),
    up = V3.cross(rt, fw);
  FOC = w / 2 / Math.tan(24 * D2R);
  const P = q => {
    const d = V3.sub(q, cp),
      z = V3.dot(d, fw);
    return [w / 2 + (V3.dot(d, rt) / z) * FOC, h / 2 - (V3.dot(d, up) / z) * FOC, z];
  };
  c.save();
  c.translate(w / 2, h / 2);
  c.rotate(bank);
  c.translate(-w / 2, -h / 2);
  const hz = P([1e6, 0, -alt])[1];
  let g = c.createLinearGradient(0, hz - h, 0, hz);
  g.addColorStop(0, shade([34, 86, 62], lum));
  g.addColorStop(1, shade([92, 150, 120], lum));
  c.fillStyle = g;
  c.fillRect(-w, -h, w * 3, hz + h + 1);
  c.fillStyle = shade([12, 36, 24], lum);
  c.fillRect(-w, hz, w * 3, h * 2);
  // fields scrolling below
  const cell = 420,
    off = (ct * v) % cell;
  for (let gx = 0; gx < 16; gx++)
    for (let gy = -8; gy < 8; gy++) {
      const x0 = gx * cell - off - 200,
        y0 = gy * cell,
        q = [
          [x0, y0, -alt],
          [x0 + cell, y0, -alt],
          [x0 + cell, y0 + cell, -alt],
          [x0, y0 + cell, -alt],
        ].map(P);
      if (q.some(e => e[2] < 1)) continue;
      const n = (gx * 7 + gy * 13 + Math.floor((ct * v) / cell) * 7) % 5;
      c.fillStyle = shade(
        [
          [16, 46, 30],
          [20, 56, 36],
          [14, 40, 27],
          [24, 62, 42],
          [18, 50, 33],
        ][(n + 5) % 5],
        lum,
      );
      c.beginPath();
      q.forEach((e, i) => c[i ? 'lineTo' : 'moveTo'](e[0], e[1]));
      c.closePath();
      c.fill();
    }
  c.fillStyle = shade([22, 62, 42], lum * 0.9);
  c.beginPath();
  c.moveTo(-w, hz);
  for (let i = 0; i <= 24; i++) c.lineTo(-w + (i / 24) * w * 3, hz - (8 + ((i * 53) % 29)) * (h / 300));
  c.lineTo(w * 2, hz);
  c.closePath();
  c.fill();
  // clouds the pair climbs through
  const cl = CLOUDS.map(([x, y, z, r]) => ({
    q: P([((x - ct * v * 1.6) % 1600) + (x - ct * v * 1.6 < 0 ? 1600 : 0) - 150, y, z - alt]),
    r,
  })).filter(e => e.q[2] > 8);
  cl.sort((a, b) => b.q[2] - a.q[2]);
  for (const { q, r } of cl) {
    const R = (r * FOC) / q[2],
      al = Math.min(0.45, Math.max(0, q[2] - 60) / 400) * (0.5 + lum * 0.5),
      cg = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], R);
    cg.addColorStop(0, `rgba(225,250,235,${al})`);
    cg.addColorStop(1, 'rgba(225,250,235,0)');
    c.fillStyle = cg;
    c.beginPath();
    c.ellipse(q[0], q[1], R, R * 0.55, 0, 0, 7);
    c.fill();
  }
  const jets = [
    { x: 0, y: 0, z: 0, psi: 0, pitch: 0.2, ab: ct < 4.5 ? 1 : 0, eng: 1, gear: 0, model: p.type },
    {
      x: -16 + Math.sin(ct * 0.8),
      y: 12,
      z: -1.2 + Math.sin(ct * 1.1) * 0.6,
      psi: 0,
      pitch: 0.2,
      ab: ct < 4.8 ? 1 : 0,
      eng: 1,
      gear: 0,
      model: p.type,
    },
  ];
  // wingtip vortices streaming back
  for (const j of jets)
    for (const s of [-5.5, 5.5]) {
      const a = P([j.x - 3, j.y - s, j.z + 1.9 + 0.1]),
        b = P([j.x - 70, j.y - s, j.z + 1.9 - 12]);
      if (a[2] < 1 || b[2] < 1) continue;
      const lg = c.createLinearGradient(a[0], a[1], b[0], b[1]);
      lg.addColorStop(0, 'rgba(235,255,245,.45)');
      lg.addColorStop(1, 'rgba(235,255,245,0)');
      c.strokeStyle = lg;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
    }
  jets
    .map(j => ({ j, d: Math.hypot(j.x - cp[0], j.y - cp[1]) }))
    .sort((a, b) => b.d - a.d)
    .forEach(({ j }) => drawJet3D(c, P, j, ts, lum));
  // condensation over the wings as they pull up, and the sun flaring in the lens
  for (const j of jets) {
    const vap = Math.max(0, 1 - ct / 3.5) * (0.6 + 0.4 * Math.sin(ts / 60 + j.x));
    if (vap <= 0.02) continue;
    for (const s of [-2.6, 2.6]) {
      const xl = -1.5,
        zl = 0.6,
        q = P([
          j.x + xl * Math.cos(j.pitch) - zl * Math.sin(j.pitch),
          j.y - s,
          j.z + xl * Math.sin(j.pitch) + zl * Math.cos(j.pitch) + 1.9,
        ]);
      if (q[2] < 1) continue;
      const r = (3 * FOC) / q[2],
        vg = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], r);
      vg.addColorStop(0, `rgba(240,255,248,${0.45 * vap})`);
      vg.addColorStop(1, 'rgba(240,255,248,0)');
      c.fillStyle = vg;
      c.beginPath();
      c.ellipse(q[0], q[1], r, r * 0.45, 0, 0, 7);
      c.fill();
    }
  }
  c.restore();
  const sun = P([1e6, -5e5, 4e5]);
  if (lum > 0.6 && sun[2] > 1) {
    const sx = sun[0],
      sy = sun[1],
      sa = (lum - 0.6) * 1.5,
      sg = c.createRadialGradient(sx, sy, 0, sx, sy, w * 0.3);
    sg.addColorStop(0, `rgba(250,255,245,${0.8 * sa})`);
    sg.addColorStop(0.1, `rgba(235,255,240,${0.35 * sa})`);
    sg.addColorStop(1, 'rgba(235,255,240,0)');
    c.fillStyle = sg;
    c.fillRect(0, 0, w, h);
    for (const [k, r] of [
      [0.5, 14],
      [0.9, 8],
      [1.4, 22],
      [1.8, 10],
    ]) {
      const gx = sx + (w / 2 - sx) * k * 2,
        gy = sy + (h / 2 - sy) * k * 2;
      c.strokeStyle = `rgba(220,255,235,${0.18 * sa})`;
      c.fillStyle = `rgba(220,255,235,${0.06 * sa})`;
      c.beginPath();
      c.arc(gx, gy, r, 0, 7);
      c.fill();
      c.stroke();
    }
  }
  C.shake = jets[0].ab ? 1.2 : 0.4;
  const ftAlt = Math.round((p.base.elev + alt * 3.28) / 100) * 100;
  camText(c, `CAM 1 · CHASE · ${p.cs}`, 10, 8, 12, 'left');
  camText(c, jets[0].ab ? 'AFTERBURNER · CLIMBING' : 'CLIMBING', 10, 24, 20, 'left', '#ffffff');
  camText(c, `+${Math.floor(S.t - f.launchAt)}s`, w - 46, 8, 22, 'right');
  camText(
    c,
    `ALT ${ftAlt} FT · ${f.sup ? 'SUPERSONIC' : 'BUSTER'} · ${armsLeft(p)} MISSILES`,
    10,
    h - 17,
    11,
    'left',
    '#a9d9bf',
  );
}
/* ---------- weapon camera: the missile from launch to impact ---------- */
// the camera's own random numbers, so drawing never touches the game's Math.random
let vSeed = 12345;
const vRnd = () => (vSeed = (vSeed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
function drawFox(c, w, h, C, el, ts) {
  const m = C.m,
    a = C.ac,
    gb = !!C.g;
  c.fillStyle = '#0b100d';
  c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(120,140,130,.08)';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 157 + ts / 6) % (w + 200)) - 100;
    c.beginPath();
    c.ellipse(w - x, h * (0.15 + i * 0.14), 90, 12, 0, 0, 7);
    c.fill();
  }
  // progress follows the real missile, but never faster than the camera can show it
  const us = m.gone ? 1 : clamp(1 - dist(m, a) / C.d0, 0, 1);
  let u = Math.min(us, el / (gb ? 3 : 2.3));
  if (!m.gone) u = Math.min(u, 0.96);
  if (u >= 1 && C.imp == null) C.imp = el;
  const ai = C.imp == null ? -1 : el - C.imp,
    hitN = m.res === 'hit',
    miss = m.res === 'miss';
  const small = a.kind === 'ga',
    L = w * (small ? 0.3 : 0.42),
    tx = w * 0.62 + Math.sin(ts / 650) * 6 + (miss && ai >= 0 ? Math.sin(ai * 5) * w * 0.04 : 0),
    ty = h * 0.42 + Math.cos(ts / 520) * 4 - (miss && ai >= 0 ? ai * h * 0.04 : 0);
  const s0 = gb ? [w * 0.28, h * 1.1] : [w * 0.02, h * 0.92],
    k0 = gb ? [w * 0.3, h * 0.15] : [w * 0.32, h * 0.78],
    aim = m.ir ? [tx - L * 0.42, ty] : [tx, ty + h * 0.02];
  const at = e => [
    (1 - e) * (1 - e) * s0[0] + 2 * (1 - e) * e * k0[0] + e * e * aim[0],
    (1 - e) * (1 - e) * s0[1] + 2 * (1 - e) * e * k0[1] + e * e * aim[1],
  ];
  // particles: smoke that lingers, spreads and drifts with the wind; fire, flares and fragments
  const parts = C.parts || (C.parts = []),
    dt = Math.min(0.1, Math.max(0, el - (C.lastEl == null ? el : C.lastEl))),
    R = vRnd;
  C.lastEl = el;
  const add = (x, y, o) =>
    parts.push({ x, y, b: el, vx: 0, vy: 0, r0: 2, gr: 8, life: 3, a0: 0.4, k: 's', g: 0, ...o });
  const E = Math.pow(u, 1.3),
    burn = gb ? 0.8 : m.ir ? 0.8 : 0.65,
    lit = E < burn && ai < 0;
  if (gb && !C.boost) {
    // a ground launch: the canister blows the missile out in a cloud of its own smoke
    C.boost = 1;
    for (let i = 0; i < 26; i++)
      add(s0[0] + (R() - 0.5) * 40, s0[1] - R() * 20, {
        vx: (R() - 0.5) * 120,
        vy: -R() * 50,
        r0: 8 + R() * 10,
        gr: 11,
        life: 4 + R() * 2,
        a0: 0.32,
      });
  }
  const from = C.lastE == null ? 0 : C.lastE,
    to = Math.min(E, burn);
  if (to > from) {
    // smoke left along the path flown since the last frame, a puff every few pixels
    const p0 = at(from),
      p1 = at(to),
      n = Math.ceil(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / 3);
    for (let i = 1; i <= n; i++) {
      const q = at(from + ((to - from) * i) / n);
      add(q[0], q[1], {
        r0: 1.5,
        gr: 6 + R() * 6,
        life: 4.5 + R() * 2,
        a0: 0.38,
        vx: (R() - 0.5) * 8,
        vy: (R() - 0.5) * 8 - 2,
      });
    }
  }
  C.lastE = E;
  C.shake = 0;
  const bp = [aim[0] - L * 0.05, aim[1] - h * 0.05];
  if (hitN && ai >= 0 && !C.boom) {
    // proximity fuze: the warhead goes off just short of the target and shreds it with fragments
    C.boom = 1;
    for (let i = 0; i < 46; i++) {
      const an = R() * 6.28,
        sp = 300 + R() * 500;
      add(bp[0], bp[1], { k: 'sp', vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: 0.25 + R() * 0.2 });
    }
    for (let i = 0; i < 14; i++)
      add(bp[0] + (R() - 0.5) * 20, bp[1] + (R() - 0.5) * 14, {
        k: 'f',
        vx: (R() - 0.5) * 60,
        vy: (R() - 0.5) * 40,
        r0: L * (0.04 + R() * 0.05),
        life: 0.5 + R() * 0.6,
        a0: 1,
      });
    for (let i = 0; i < 16; i++)
      add(bp[0] + (R() - 0.5) * 30, bp[1] + (R() - 0.5) * 20, {
        vx: (R() - 0.5) * 70,
        vy: (R() - 0.5) * 50,
        r0: L * 0.03,
        gr: L * 0.12,
        life: 5 + R() * 2,
        a0: 0.45,
        dark: 1,
      });
    for (let i = 0; i < 10; i++)
      add(bp[0], bp[1], {
        k: 'ch',
        vx: (R() - 0.5) * 380,
        vy: -R() * 200 + 20,
        g: 260,
        life: 3 + R(),
        rot: R() * 6,
        spin: (R() - 0.5) * 14,
      });
  }
  if (miss && ai >= 0 && !C.flr) {
    // the target pumps flares in pairs and breaks hard; the seeker takes the bait
    C.flr = 1;
    for (let i = 0; i < 10; i++)
      add(tx - L * 0.42, ty + h * 0.02, {
        k: 'fl',
        b: el + (i >> 1) * 0.12,
        vx: -70 - R() * 90,
        vy: 10 + (i % 2 ? 40 : 15) + R() * 20,
        g: 70,
        life: 3.2 + R(),
      });
  }
  // move and draw the particles
  for (const q of parts) {
    const age = el - q.b;
    if (age < 0) continue;
    if (q.k === 's') {
      q.vx *= 1 - Math.min(1, dt * 0.9);
      q.vy *= 1 - Math.min(1, dt * 0.9);
      q.x += (q.vx - 14) * dt;
      q.y += (q.vy - 3) * dt;
    } else {
      q.vy += q.g * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      if (q.k === 'sp') {
        q.vx *= 1 - Math.min(1, dt * 3);
        q.vy *= 1 - Math.min(1, dt * 3);
      }
      if ((q.k === 'fl' || q.k === 'ch') && age < q.life * 0.85 && R() < 0.7)
        add(q.x, q.y, { r0: 1, gr: q.k === 'fl' ? 5 : 7, life: 2.5, a0: 0.3, dark: q.k === 'ch' ? 1 : 0 });
      if (q.k === 'ch') q.rot += q.spin * dt;
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) if (el - parts[i].b > parts[i].life) parts.splice(i, 1);
  for (const q of parts) {
    const age = el - q.b;
    if (age < 0 || q.k !== 's') continue;
    const k = age / q.life,
      r = q.r0 + q.gr * Math.pow(age, 0.7),
      al = q.a0 * Math.pow(1 - k, 1.6);
    c.fillStyle = q.dark ? `rgba(105,118,112,${al})` : `rgba(196,210,203,${al})`;
    c.beginPath();
    c.arc(q.x, q.y, r, 0, 7);
    c.fill();
  }
  // the target: whole, jinking behind its flares, or breaking up and falling on fire
  if (!hitN || ai < 0.04) {
    c.save();
    c.translate(tx, ty);
    drawTgt(c, a, w, h, L, small);
    c.restore();
  } else {
    const pcs = [
      // nose section: heavy, rolls slowly nose-down and falls
      { sd: 1, x: tx + ai * L * 0.05, y: ty + ai * ai * h * 0.08, rot: ai * 0.3 },
      // tail section: torn off, tumbles away
      { sd: -1, x: tx - ai * L * 0.16, y: ty + ai * ai * h * 0.11 + ai * h * 0.02, rot: -ai * ai * 0.9 - ai * 0.4 },
    ];
    for (const pc of pcs) {
      c.save();
      c.translate(pc.x, pc.y);
      c.rotate(pc.rot);
      c.beginPath();
      c.rect(pc.sd < 0 ? -w : -L * 0.08, -h, w, h * 2);
      c.clip();
      drawTgt(c, a, w, h, L, small);
      c.restore();
      // fire and black smoke streaming from the break
      const ex = pc.x + Math.cos(pc.rot) * -L * 0.08,
        ey = pc.y + Math.sin(pc.rot) * -L * 0.08;
      if (ai < 3.5) {
        if (R() < 0.9)
          add(ex, ey, { r0: L * 0.02, gr: L * 0.06, life: 4, a0: 0.4, dark: 1, vx: (R() - 0.5) * 20, vy: -8 });
        if (R() < 0.8)
          add(ex + (R() - 0.5) * 8, ey + (R() - 0.5) * 8, {
            k: 'f',
            vx: -20 - R() * 30,
            vy: -10 + R() * 20,
            r0: L * (0.02 + R() * 0.03),
            life: 0.35 + R() * 0.3,
            a0: 0.9,
          });
      }
      if (pc.sd > 0 && ai > 0.55 && !C.boom2) {
        // the fuel tanks go a moment later
        C.boom2 = 1;
        for (let i = 0; i < 12; i++)
          add(ex + (R() - 0.5) * 30, ey + (R() - 0.5) * 20, {
            k: 'f',
            vx: (R() - 0.5) * 90,
            vy: (R() - 0.5) * 60,
            r0: L * (0.04 + R() * 0.05),
            life: 0.6 + R() * 0.5,
            a0: 1,
          });
      }
    }
  }
  // fire, flares, fragments and chunks on top
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (const q of parts) {
    const age = el - q.b;
    if (age < 0 || q.k === 's') continue;
    const k = age / q.life;
    if (q.k === 'f') {
      const r = q.r0 * (1 + age * 1.5),
        g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      g.addColorStop(0, `rgba(255,255,255,${q.a0 * (1 - k)})`);
      g.addColorStop(0.5, `rgba(225,235,230,${q.a0 * (1 - k) * 0.5})`);
      g.addColorStop(1, 'rgba(200,210,205,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(q.x, q.y, r, 0, 7);
      c.fill();
    } else if (q.k === 'fl') {
      const fl = 0.75 + 0.25 * Math.sin(ts / 21 + q.vx),
        r = 10 * fl * (1 - k * 0.5),
        g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
      g.addColorStop(0, `rgba(255,255,255,${1 - k * 0.6})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(q.x, q.y, r, 0, 7);
      c.fill();
    } else if (q.k === 'sp') {
      c.strokeStyle = `rgba(255,255,255,${1 - k})`;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03);
      c.lineTo(q.x, q.y);
      c.stroke();
    }
  }
  c.restore();
  for (const q of parts) {
    if (q.k !== 'ch' || el < q.b) continue;
    c.save();
    c.translate(q.x, q.y);
    c.rotate(q.rot);
    c.fillStyle = `rgba(160,172,166,${1 - (el - q.b) / q.life})`;
    c.fillRect(-4, -1.5, 8, 3);
    c.restore();
  }
  // the missile: motor burning white hot, then a dim dart coasting on after burnout
  if (ai < 0 || (miss && ai < 0.5)) {
    const e = ai < 0 ? E : 1,
      p0 = at(Math.max(0, e - 0.02)),
      p1 = at(e),
      dx = p1[0] - p0[0],
      dy = p1[1] - p0[1],
      dl = Math.hypot(dx, dy) || 1,
      ext = miss && ai >= 0 ? ai * w * 0.9 : 0,
      mx = p1[0] + (dx / dl) * ext,
      my = p1[1] + (dy / dl) * ext,
      fl = 0.8 + 0.2 * Math.sin(ts / 17),
      pr = lit ? 22 * fl : 7;
    const pg = c.createRadialGradient(mx, my, 0, mx, my, pr);
    pg.addColorStop(0, `rgba(255,255,255,${lit ? 1 : 0.5})`);
    pg.addColorStop(0.3, `rgba(255,255,255,${lit ? 0.55 : 0.15})`);
    pg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = pg;
    c.beginPath();
    c.arc(mx, my, pr, 0, 7);
    c.fill();
    c.strokeStyle = lit ? '#c9d8cf' : '#9fb0a7';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(mx, my);
    c.lineTo(mx + (dx / dl) * 16, my + (dy / dl) * 16);
    c.stroke();
    c.lineWidth = 1;
    if (miss && ai >= 0.45 && !C.sd) {
      // out of energy and past the target: it self-destructs well clear
      C.sd = 1;
      for (let i = 0; i < 20; i++) {
        const an = R() * 6.28,
          sp = 200 + R() * 300;
        add(mx, my, { k: 'sp', vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, life: 0.25 });
      }
      add(mx, my, { k: 'f', r0: 14, life: 0.4, a0: 1 });
      for (let i = 0; i < 5; i++) add(mx, my, { r0: 6, gr: 16, life: 3.5, a0: 0.4, vx: (R() - 0.5) * 40 });
    }
  }
  if (hitN && ai >= 0) {
    const [ix, iy] = bp,
      Rf = L * 0.24 * Math.min(1, ai / 0.1) * (1 + ai * 0.3),
      al = Math.max(0, 1 - ai / 1.3),
      fg = c.createRadialGradient(ix, iy, 0, ix, iy, Rf);
    fg.addColorStop(0, `rgba(255,255,255,${al})`);
    fg.addColorStop(0.45, `rgba(235,245,240,${al * 0.7})`);
    fg.addColorStop(1, 'rgba(160,175,168,0)');
    c.fillStyle = fg;
    c.beginPath();
    c.arc(ix, iy, Rf, 0, 7);
    c.fill();
    // the sensor is dazzled for a moment and then recovers
    const fl = Math.max(0, 1 - ai / 0.18);
    if (fl > 0) {
      c.fillStyle = `rgba(255,255,255,${fl * 0.7})`;
      c.fillRect(0, 0, w, h);
    }
    C.shake = 4 * Math.max(0, 1 - ai / 0.9);
  }
  // tracking brackets on the target
  if (!(hitN && ai > 0)) {
    const bw = L * 0.6,
      bh = h * 0.2;
    c.strokeStyle = 'rgba(225,255,235,.85)';
    c.lineWidth = 1.2;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      c.beginPath();
      c.moveTo(tx + sx * bw, ty + sy * (bh - 10));
      c.lineTo(tx + sx * bw, ty + sy * bh);
      c.lineTo(tx + sx * (bw - 14), ty + sy * bh);
      c.stroke();
    }
  }
  camText(
    c,
    gb ? `${C.g.name.toUpperCase()} · EO TRACKER` : `${C.f ? C.f.pair.cs : ''} · TGT POD · WHT HOT`,
    10,
    8,
    12,
    'left',
  );
  camText(c, `TOF ${(C.imp == null ? el : C.imp).toFixed(1)}s`, w - 46, 8, 14, 'right');
  if (ai < 0) {
    if (Math.sin(ts / 120) > -0.3)
      camText(c, `${m.w || 'GROUND-TO-AIR'} · MISSILE AWAY`, 10, 24, 18, 'left', '#ffffff');
  } else if (hitN) {
    if (ai > 0.25) camText(c, 'SPLASH — TARGET DESTROYED', 10, 24, 20, 'left', '#ff8a7e');
  } else if (miss) camText(c, 'MISS — FLARES, TARGET BROKE AWAY', 10, 24, 16, 'left', '#ffcf5a');
  camText(
    c,
    `${a.reg || (a.hidden ? 'UNKNOWN' : a.cs) || ''} · ${flTxt(a.alt)} · ${Math.round(a.gs)} KT`,
    10,
    h - 17,
    12,
    'left',
    '#a9d9bf',
  );
}
function drawCam(ts) {
  const C = S.cam;
  if (!C || !CW || $('#cam').hidden) return;
  const c = cctx,
    w = CW,
    h = CH,
    el = (performance.now() - C.t) / 1000;
  if (
    (C.mode === 'air' && el > 9) ||
    (C.mode === 'icpt' && el > 8) ||
    (C.mode === 'launch' && C.f.state !== 'launch' && C.f.state !== 'dash') ||
    (C.mode === 'fox' && ((C.imp != null && el - C.imp > 3.8) || (C.m.gone && !C.m.res) || el > 40))
  ) {
    S.cam = null;
    $('#cam').hidden = true;
    return;
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#000';
  c.fillRect(0, 0, w, h);
  const sk = C.shake || 0;
  if (sk) c.translate((Math.random() - 0.5) * sk * 2, (Math.random() - 0.5) * sk * 2);
  if (C.mode === 'icpt') drawFlir(c, w, h, C, el, ts);
  else if (C.mode === 'fox') drawFox(c, w, h, C, el, ts);
  else if (C.mode === 'air' && el > 2.6) drawChase(c, w, h, C, el, ts);
  else drawQRA(c, w, h, C, el, ts);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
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
