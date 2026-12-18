/* ---------- helpers ---------- */
// saved games live in the browser under names starting with SAVE; the preview of the
// development branch (sir-cosmo.github.io/hot-mission/dev/) keeps its own, apart from the real game
const SAVE = /^\/hot-mission\/dev\//.test(location.pathname) ? 'hotmission-dev.' : 'hotmission.';
const $ = s => document.querySelector(s);
const esc = v =>
  String(v ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const D2R = Math.PI / 180;
const rnd = (a, b) => a + Math.random() * (b - a),
  ri = (a, b) => Math.floor(rnd(a, b + 1)),
  pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wpick = list => {
  const t = list.reduce((s, o) => s + o.w, 0);
  let r = Math.random() * t;
  for (const o of list) {
    if ((r -= o.w) <= 0) return o;
  }
  return list[0];
};
const LAT0 = 46.8,
  LON0 = 8.23,
  COS = Math.cos(LAT0 * D2R);
const P = (lon, lat) => ({ x: (lon - LON0) * COS * 60, y: (lat - LAT0) * 60 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const brg = (a, b) => (Math.atan2(b.x - a.x, b.y - a.y) / D2R + 360) % 360;
const adiff = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;
const C8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const card8 = b => C8[Math.round((((b % 360) + 360) % 360) / 45) % 8];
const fmtT = s => {
  s = Math.floor(s);
  return [((s / 3600) | 0) % 24, ((s / 60) | 0) % 60, s % 60].map(v => String(v).padStart(2, '0')).join(':');
};
const mmss = s => `${Math.max(0, (s / 60) | 0)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`;
const flTxt = a =>
  a >= 6000
    ? 'FL' + String(Math.round(a / 100)).padStart(3, '0')
    : (Math.round(a / 100) * 100).toLocaleString('en-US') + ' ft';
const h3 = h => String(Math.round(h) % 360).padStart(3, '0');
const gcKm = (la1, lo1, la2, lo2) => {
  const p1 = la1 * D2R,
    p2 = la2 * D2R,
    a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((lo2 - lo1) * D2R) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};
const gcBrg = (la1, lo1, la2, lo2) => {
  const p1 = la1 * D2R,
    p2 = la2 * D2R,
    dl = (lo2 - lo1) * D2R;
  return (
    (Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) /
      D2R +
      360) %
    360
  );
};
