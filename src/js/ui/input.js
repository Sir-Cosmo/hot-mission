/* ---------- interaction ---------- */
let drag = null,
  pinch = null;
const ptrs = new Map();
const toWorld = (px, py) => {
  const k = scale();
  return { x: S.view.x + (px - W / 2) / k, y: S.view.y - (py - H / 2) / k };
};
cv.addEventListener('pointerdown', e => {
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  cv.setPointerCapture(e.pointerId);
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()],
      r = cv.getBoundingClientRect();
    pinch = {
      d: Math.hypot(a.x - b.x, a.y - b.y),
      z: S.view.z,
      w: toWorld((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top),
    };
    if (drag) drag.moved = true;
    return;
  }
  drag = { x: e.clientX, y: e.clientY, vx: S.view.x, vy: S.view.y, moved: false };
});
cv.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()],
      r = cv.getBoundingClientRect(),
      mx = (a.x + b.x) / 2 - r.left,
      my = (a.y + b.y) / 2 - r.top;
    S.view.z = clamp((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, 0.6, 6);
    const now = toWorld(mx, my);
    S.view.x += pinch.w.x - now.x;
    S.view.y += pinch.w.y - now.y;
    return;
  }
  if (drag) {
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 6) drag.moved = true;
    if (drag.moved) {
      const k = scale();
      S.view.x = drag.vx - dx / k;
      S.view.y = drag.vy + dy / k;
    }
  } else cv.classList.toggle('hand', !!hitAt(e));
});
cv.addEventListener('pointercancel', e => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  drag = null;
});
cv.addEventListener('pointerup', e => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (drag && !drag.moved && !ptrs.size) {
    const h = hitAt(e);
    if (h) select(h.o);
    else {
      const z = zoneAt(e);
      if (z) selectZone(z);
      else {
        S.zsel = null;
        select(null);
      }
    }
  }
  if (!ptrs.size) drag = null;
});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    const r = cv.getBoundingClientRect(),
      px = e.clientX - r.left,
      py = e.clientY - r.top,
      before = toWorld(px, py);
    zoom(e.deltaY > 0 ? 1 / 1.18 : 1.18);
    const after = toWorld(px, py);
    S.view.x += before.x - after.x;
    S.view.y += before.y - after.y;
  },
  { passive: false },
);
function zoneAt(e) {
  const r = cv.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top,
    k = scale(),
    V = S.view,
    tz = S.inc && !S.inc.done && S.inc.zone && S.inc.zone.mil ? S.inc.zone : null;
  let best = null,
    bd = 1e9;
  for (const z of [...ZONES, ...(tz ? [tz] : [])]) {
    const zx = W / 2 + (z.x - V.x) * k,
      zy = H / 2 - (z.y - V.y) * k,
      d = Math.hypot(zx - x, zy - y),
      lim = Math.max(z.r * k, 6) + 12;
    if (d < lim && d < bd) {
      bd = d;
      best = z;
    }
  }
  return best;
}
function hitAt(e) {
  const r = cv.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  let best = null,
    bd = 22;
  for (const h of hits) {
    const d = Math.hypot(h.x - x, h.y - y);
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  return best;
}
function zoom(f) {
  S.view.z = clamp(S.view.z * f, 0.6, 6);
}
$('#zin').onclick = () => zoom(1.3);
$('#zout').onclick = () => zoom(1 / 1.3);
$('#zres').onclick = () => {
  S.view = { x: 0, y: 1, z: 1 };
};
for (const b of document.querySelectorAll('#speeds button')) b.onclick = () => setSpeed(+b.dataset.s);
function setSpeed(s) {
  S.speed = s;
  for (const b of document.querySelectorAll('#speeds button')) b.classList.toggle('on', +b.dataset.s === s);
}
document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(),
    I = I_(),
    known = I && (I.noticed || I.engaged);
  if (k === 'escape') {
    $('#scr').hidden = true;
    $('#ho').hidden = true;
    select(null);
    return;
  }
  if (e.target.closest('button') && (k === ' ' || k === 'enter')) return;
  if (!S.run || S.modal) return;
  if (k === ' ') {
    e.preventDefault();
    setSpeed(S.speed ? 0 : 2);
  } else if (k === '+' || k === '=') zoom(1.3);
  else if (k === '-') zoom(1 / 1.3);
  else if (['1', '2', '3', '4'].includes(k)) setSpeed([1, 2, 4, 8][+k - 1]);
  else if (k === 'c' && S.sel) centerOn(S.sel);
  else if (k === 'r' && S.sel) {
    S.rwin ? closeRadio() : openRadio();
  } else if (k === 'g' && S.sel && !S.sel.isF && !(I && S.sel === I.ac && settledCode(I))) callGuard(S.sel, 'contact');
  else if (k === 'm' && I && I.engaged) {
    select(I.ac);
    centerOn(I.ac);
  } else if (known && settledCode(I) && k !== 'd') {
    // a settled case: of the case keys, only D (close the case) still works
  } else if (known && k === 's') openScramble();
  else if (known && k === 'w') signals();
  else if (known && k === 'f') flares();
  else if (known && k === 'a') {
    if (I.brief === 'done') requestAuth();
    else briefAuth();
  } else if (known && k === 'h') askHint();
  else if (known && k === 'b') openHandover();
  else if (known && k === 'd') standDown();
});
