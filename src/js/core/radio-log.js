/* ---------- radio: every transmission goes into the aircraft's history ---------- */
function log(cls, who, txt, ops, a, t) {
  const c = $('#comms'),
    p = document.createElement('p');
  p.className = 'c-' + cls;
  p.dataset.ops = ops ? '1' : '0';
  const tm = document.createElement('time');
  tm.textContent = fmtT(t ?? S.t);
  const w = document.createElement('span');
  w.className = 'who';
  w.textContent = who;
  const x = document.createElement('span');
  x.className = 'tx';
  x.textContent = txt;
  const last = c.lastElementChild;
  if (
    last &&
    last.dataset.who === who &&
    last.dataset.ops === p.dataset.ops &&
    (t ?? S.t) - (+last.dataset.t || 0) < 90
  )
    p.classList.add('cont');
  p.dataset.who = who;
  p.dataset.t = t ?? S.t;
  p.append(tm, w, x);
  p.classList.add('fresh');
  setTimeout(() => p.classList.remove('fresh'), 1900);
  c.append(p);
  while (c.children.length > 160) c.firstChild.remove();
  c.scrollTop = c.scrollHeight;
  if (!S.run) return;
  if (ops && (cls === 'sys' || cls === 'phone' || cls === 'brief' || cls === 'news')) return;
  if (ops) {
    if (cls === 'aoc' || cls === 'ops') {
      sfx.tx();
      lamp('tx');
    } else {
      sfx.rx();
      lamp('rx');
    }
    if (['ac', 'mil', 'aoc', 'gov', 'sur', 'adv'].includes(cls)) speak(txt, cls);
    else if (cls === 'inv') speak(txt, 'phone');
  } else {
    if (S.logAll || (a && a === S.sel)) sfx.chat();
    if (cls === 'atc' || cls === 'ac') ambient(cls, who, txt, a);
  }
}
function xmit(a, who, txt, cls, o = {}) {
  const t = o.t ?? S.t;
  if (a) {
    (a.comms || (a.comms = [])).push({ t, who, txt, cls });
    if (o.t != null) a.comms.sort((p, q) => p.t - q.t);
  }
  if (o.t == null && !o.quiet) log(cls, who, txt, !!o.ops, a);
}
const noReply = (a, dt = 3) =>
  later(dt, () => {
    if (!a.gone) xmit(a, '—', 'No reply.', 'sys');
  });
