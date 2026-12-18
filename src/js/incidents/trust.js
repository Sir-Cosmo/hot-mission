/* ---------- trust, news and Bern ---------- */
function trustUI() {
  const t = Math.round(S.trust),
    p = $('#trustPill');
  $('#trust').textContent = t;
  p.classList.toggle('lo', t < 50);
  p.classList.toggle('crit', t < 25);
  $('#trustBar').style.width = t + '%';
}
let chipT = 0;
function trustChip(d, why) {
  const c = $('#trustChip');
  if (S.modal || (S.inc && S.inc.done)) return;
  c.textContent = `${d > 0 ? '+' : ''}${d} · ${why}`;
  c.className = d < 0 ? 'neg' : 'pos';
  c.hidden = false;
  clearTimeout(chipT);
  chipT = setTimeout(() => (c.hidden = true), 4200);
}
// I0: the incident to book it on; false = not part of any incident
function trust(d, why, head, I0) {
  if (!S.run || S.relieved || !d) return;
  const before = S.trust;
  S.trust = clamp(S.trust + d, 0, 100);
  const real = Math.round(S.trust - before);
  if (head) news(head);
  if (!real) {
    trustUI();
    return;
  }
  if (G.story && ST && real < 0) {
    const R = stRec();
    if (/Sonic boom|woke people/.test(why)) R.noise++;
    else if (/scrambled for a false alarm/.test(why)) R.fals++;
  }
  const I = I0 === false ? null : I0 || (S.inc && !S.inc.done ? S.inc : null);
  (S.trustLog || (S.trustLog = [])).push({ t: S.t, d: real, why });
  if (I) (I.trust || (I.trust = [])).push([real, why]);
  trustUI();
  trustChip(real, why);
  if (real < 0) {
    const p = $('#trustPill');
    p.classList.remove('hit');
    void p.offsetWidth;
    p.classList.add('hit');
  }
  if (before >= 50 && S.trust < 50 && !S.bern1) {
    S.bern1 = true;
    later(4, () =>
      log(
        'gov',
        'DDPS, Bern (phone)',
        pick([
          'The minister has seen the news and wants to know why our jets are so busy today. Keep it proportionate.',
          'Bern here. We are getting calls from the cantons about all this. Make sure every scramble is needed.',
        ]),
        true,
      ),
    );
  }
  if (before >= 25 && S.trust < 25 && !S.bern2) {
    S.bern2 = true;
    later(4, () =>
      log(
        'gov',
        'Chief of the Armed Forces (phone)',
        'One more mistake and I will have to relieve you. Think before you act.',
        true,
      ),
    );
  }
  if (S.trust <= 0 && !S.relieved) {
    S.relieved = true;
    later(3, () => {
      log('gov', 'Chief of the Armed Forces', 'You are relieved of duty. Hand over to your deputy.', true);
      setTimeout(() => showReport(true), 2600);
    });
  }
}
let newsT = 0;
function news(txt) {
  log('news', 'News', txt, true);
  $('#newsTxt').textContent = txt;
  $('#newsT').hidden = false;
  sfx.pickup();
  clearTimeout(newsT);
  newsT = setTimeout(() => ($('#newsT').hidden = true), 7000);
}
