/* ---------- tutorial: the basics and three guided cases ---------- */
const TUTC = ['Basics', 'Case 1 · Swiss Radar calls', 'Case 2 · A false alarm', 'Case 3 · The full ladder', 'Done'];
const tI = () => S.tut && S.tut.I;
const tutDebClosed = () => $('#deb').hidden && !S.inc;
const TUT = [
  {
    id: 'hi',
    ch: 0,
    speed: 0,
    title: 'Welcome to the ops centre',
    text: () =>
      'You are the duty officer in the Swiss Air Force operations centre. Every dot on the map is a flight under Swiss Radar. Your job: spot the one that stops behaving, and decide — calmly — what to do about it.',
    next: 'Let’s go',
  },
  {
    id: 'map',
    ch: 0,
    speed: 0,
    title: 'Moving around',
    text: () =>
      'Drag the map to move it; scroll or pinch to zoom. These buttons set the game speed: 1× is real time, ⏸ pauses.',
    hi: '#speeds',
    next: 'Next',
  },
  {
    id: 'pick',
    ch: 0,
    speed: 1,
    title: 'Look at a flight',
    text: () => 'Tap any aircraft on the map — the one in the yellow circle, for example.',
    enter: () => {
      const c = S.ac.filter(a => !a.inc && inCH(a) && a.airline && a.kind === 'ovf'),
        a = c.length ? c.reduce((m, x) => (Math.hypot(x.x, x.y) < Math.hypot(m.x, m.y) ? x : m), c[0]) : S.ac[0];
      S.tut.ring = a;
      if (a) centerOn(a);
      tutTop();
    },
    done: () => S.sel && !S.sel.isF,
  },
  {
    id: 'card',
    ch: 0,
    speed: 0,
    title: 'The track card',
    text: () =>
      'This card shows who it is and where it is going. Further down, “Radio history” lists everything it said on the radio — that is where the clues usually are.',
    enter: () => {
      S.tut.ring = null;
    },
    hi: '#selCard',
    next: 'Next',
  },
  {
    id: 'trust',
    ch: 0,
    speed: 0,
    title: 'Score and trust',
    text: () =>
      'Up here: your score, and how much Bern trusts your judgement. Jets cost money and noise, so every scramble costs a little trust; calm, correct calls earn it back. At zero you are relieved of duty.',
    hi: '#trustPill',
    enter: () => tutTop(),
    next: 'Start case 1',
  },
  // case 1 — Swiss Radar calls about a crew on the wrong frequency
  {
    id: 'c1call',
    ch: 1,
    c: 1,
    speed: 1,
    title: 'The phone rings',
    text: () =>
      'Swiss Radar watches the civil traffic. When a flight stops answering, they call you. Wait for the phone, then answer it.',
    enter: () => {
      select(null);
      tutInc('wrongfreq', I => {
        I.callAt = S.t + 4;
        I.selfFix = 1e9;
      });
    },
    hi: '#cAns',
    done: () => {
      const I = tI();
      return I.noticed || (!!S.call && !$('#callTxt').hidden);
    },
  },
  {
    id: 'c1show',
    ch: 1,
    c: 1,
    speed: 1,
    title: 'Find the track',
    text: () =>
      'Swiss Radar describes the problem. Tap “Show track” to jump to it — or tap the red track in the yellow circle.',
    enter: () => {
      S.tut.ring = tI().ac;
    },
    hi: '#cShow',
    done: () => S.sel === tI().ac,
  },
  {
    id: 'c1clue',
    ch: 1,
    c: 1,
    speed: 0,
    title: 'Read the clues',
    text: () =>
      `${tI().ac.cs} has gone quiet. The radio window shows its history: Swiss Radar gave it a new frequency — and the crew read back a slightly different number.`,
    enter: () => {
      S.tut.ring = null;
      openRadio();
    },
    hi: '#acComms',
    next: 'I see it',
  },
  {
    id: 'c1guard',
    ch: 1,
    c: 1,
    speed: 1,
    enter: () => {
      if (innerWidth <= 900) closeRadio();
    },
    title: 'Radio first',
    text: () =>
      'The first step is always the radio. 121.5 MHz — “guard” — is the emergency frequency every aircraft listens to. Try contact on Guard 121.5.',
    hi: '#bGuard',
    done: () => tI().guard > 0,
  },
  {
    id: 'c1wait',
    ch: 1,
    c: 1,
    speed: 2,
    title: 'Calling…',
    text: () => 'Replies take a few seconds. The game runs a little faster while you wait.',
  },
  {
    id: 'close1',
    ch: 1,
    c: 1,
    settled: 1,
    speed: 1,
    title: 'Solved',
    text: () =>
      'They had dialled the wrong frequency and are back with Swiss Radar. Close the case — closing a solved case never costs anything.',
    hi: '#bSd',
    done: () => tI().done,
  },
  {
    id: 'deb1',
    ch: 1,
    c: 1,
    deb: 1,
    title: 'The debrief',
    text: () =>
      'After every case you see what was really going on, plus every point and every trust change with its reason. Tap “Back to the scope” when you are ready.',
    hi: '#debGo',
    done: tutDebClosed,
  },
  // case 2 — a glider: check, then stand down
  {
    id: 'c2spot',
    ch: 2,
    c: 2,
    speed: 1,
    title: 'Spot it yourself',
    text: () =>
      'Nobody calls this time. Something is wrong with a track near Zurich — it is in the yellow circle. In a real shift a track like this stays green until Swiss Radar calls you (or it squawks 7500, 7600 or 7700): to spot it first, watch the log on All radio for calls that get no reply. Tap it. Opening a track before Swiss Radar calls earns +20.',
    enter: () => {
      tutInc('faGlider', I => {
        I.callAt = 1e9;
        I.selfFix = 1e9;
      });
      S.tut.ring = tI().ac;
      centerOn(tI().ac);
      tutTop();
    },
    done: () => S.sel === tI().ac,
  },
  {
    id: 'c2check',
    ch: 2,
    c: 2,
    speed: 1,
    title: 'Check before you act',
    text: () =>
      'Slow, no transponder, at gliding height. Not every red track is a threat — and jets cost trust. Check first: ask MeteoSwiss.',
    enter: () => {
      S.tut.ring = null;
    },
    hi: '[data-inv="met"]',
    done: () => !!tI().invBusy || !!(tI().inv && Object.keys(tI().inv).length),
  },
  {
    id: 'c2wait',
    ch: 2,
    c: 2,
    speed: 2,
    title: 'Checking…',
    text: () => 'Answers to your checks appear in the panel and in the log.',
    done: () => !tI().invBusy && !!(tI().inv && Object.keys(tI().inv).length),
  },
  {
    id: 'c2sd',
    ch: 2,
    c: 2,
    speed: 1,
    title: 'Stand down',
    text: () =>
      'MeteoSwiss says it fits a glider: harmless. Stand down — tap once to arm the button, then again to confirm.',
    hi: '#bSd',
    done: () => tI().done,
  },
  {
    id: 'close2',
    ch: 2,
    c: 2,
    settled: 1,
    speed: 1,
    title: 'Solved',
    text: () => 'It answered and is leaving the zone. Close the case.',
    hi: '#bSd',
    done: () => tI().done,
  },
  {
    id: 'deb2',
    ch: 2,
    c: 2,
    deb: 1,
    title: 'Holding back is a skill',
    text: () =>
      'No jets, no headlines. Many red tracks turn out to be false alarms like this one. Back to the scope for the last case.',
    hi: '#debGo',
    done: tutDebClosed,
  },
  // case 3 — a renegade: the whole escalation ladder
  {
    id: 'c3spot',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'This one is serious',
    text: () =>
      `An airliner left its route without clearance, is not answering and is descending toward ${tI().zone.name}. Tap it.`,
    enter: () => {
      tutInc('hijackHostile', I => {
        I.callAt = 1e9;
        I.ac.cspd = Math.min(I.ac.cspd, 300);
      });
      S.tut.ring = tI().ac;
      centerOn(tI().ac);
      tutTop();
    },
    done: () => S.sel === tI().ac,
  },
  {
    id: 'c3guard',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'Radio first — always',
    text: () => 'Even now: call it on Guard 121.5, and wait for an answer.',
    enter: () => {
      S.tut.ring = null;
    },
    hi: '#bGuard',
    done: () => tI().guard > 0 && !tI().pending,
  },
  {
    id: 'c3brief',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'Brief the minister',
    text: () =>
      'No proper answer. Only the Head of DDPS can allow force against a civil aircraft. Brief them now, while there is time — then a decision takes seconds instead of minutes. Briefing only costs trust if the case turns out harmless.',
    hi: '#bBrief',
    done: () => !!tI().brief,
  },
  {
    id: 'c3scr',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'Scramble',
    text: () =>
      'Now get eyes on it. Tap “Scramble fighters…”, keep the suggested pair, and hold the red button until it fills.',
    hi: () => (!$('#scr').hidden ? $('#holdBtn') : $('#bScr')),
    done: () => !!tI().scr,
  },
  {
    id: 'c3wait',
    ch: 3,
    c: 3,
    speed: 4,
    title: 'Alert pair airborne',
    text: () => 'Two armed F/A-18s are on their way. The game runs at 4× until they are alongside.',
    done: () => !!tI().icpt,
  },
  {
    id: 'c3sig',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'Intercept signals',
    text: () =>
      'The pair is alongside and reports what they see. Order the intercept signals: rock wings, “follow me”.',
    hi: '#bSig',
    done: () => tI().sig === -1 || tI().sig === 2,
  },
  {
    id: 'c3flr',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'Warning flares',
    text: () => 'Ignored. Next step on the ladder: warning flares ahead of its nose.',
    hi: '#bFlr',
    done: () => tI().flr === -1 || tI().flr === 2,
  },
  {
    id: 'c3auth',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'Ask for permission',
    text: () => {
      const I = tI();
      return I.brief !== 'done'
        ? 'Flares ignored too. Wait for the brief to finish, then request permission to use force.'
        : I.auth === 'denied'
          ? 'Denied — the line under the buttons says what is still missing. Ask again once it is there.'
          : I.auth === 'pending'
            ? 'The minister is deciding…'
            : 'Radio tried, intercepted, signals and flares ignored, heading for a protected area: that is everything the minister needs. Request permission to use force.';
    },
    hi: '#bAuth',
    done: () => tI().auth === 'granted',
  },
  {
    id: 'c3fire',
    ch: 3,
    c: 3,
    speed: 1,
    title: 'The last resort',
    text: () =>
      'Granted. Where it comes down matters: over a town costs points, open country does not. Give the order to fire — tap once to arm, again to confirm.',
    hi: '#bFireF',
    done: () => tI().done,
  },
  {
    id: 'deb3',
    ch: 3,
    c: 3,
    deb: 1,
    title: 'That was the whole ladder',
    text: () =>
      'Radio, brief, scramble, intercept, signals, flares, permission, fire. In a real shift you choose every step yourself — and most tracks never need more than the radio.',
    hi: '#debGo',
    done: tutDebClosed,
  },
  {
    id: 'end',
    ch: 4,
    speed: 0,
    title: 'You are ready',
    text: () =>
      'A few more things you will meet: “Brief and hand over” passes a harmless track to the next unit; other units ask for help in quiet moments; the ops room advisers are not always right; and at “brink of war”, foreign military aircraft come in. Good luck.',
    btns: [
      ['Set up a real shift', () => tutEnd(true)],
      ['Keep watching', () => tutEnd(false), 'sec'],
    ],
  },
];
function tutInc(kind, fn) {
  startIncident(kind);
  const I = S.inc;
  S.tut.I = I;
  if (fn) fn(I);
  buildInc();
}
function tutTop() {
  if (innerWidth <= 900) window.scrollTo({ top: 0, behavior: 'smooth' });
}
function tutScroll(el) {
  if (!el) return;
  if (el.closest('.modal') || el.closest('#call')) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  else if (innerWidth <= 900) {
    if (el.closest('header,#scope')) return;
    const top = bandTop() + 6,
      bottom = innerHeight - ($('#coach').hidden ? 0 : $('#coach').offsetHeight) - 10,
      r = el.getBoundingClientRect();
    if (r.top < top || r.bottom > bottom)
      window.scrollBy({ top: r.top - top - Math.max(0, (bottom - top - r.height) / 2), behavior: 'smooth' });
  } else el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function tutHi(st) {
  const T = S.tut,
    el = st.hi ? (typeof st.hi === 'function' ? st.hi() : $(st.hi)) : null;
  if (T.hiEl && T.hiEl !== el) T.hiEl.classList.remove('tutHi');
  if (el) {
    el.classList.add('tutHi');
    if (T.scrolled !== T.i || T.scrolledEl !== el.id) {
      T.scrolled = T.i;
      T.scrolledEl = el.id;
      tutScroll(el);
    }
  }
  T.hiEl = el;
  $('#coach').classList.toggle('top', !!st.deb || !$('#scr').hidden || !$('#ho').hidden);
}
function tutRender() {
  const T = S.tut,
    st = TUT[T.i];
  $('#coach').hidden = false;
  $('#coachStep').textContent = `Tutorial · ${TUTC[st.ch]}`;
  $('#coachTitle').textContent = st.title;
  T.txt = st.text();
  $('#coachTxt').textContent = T.txt;
  const b = st.btns || (st.next ? [[st.next, () => tutGo(T.i + 1)]] : []);
  $('#coachBtns').innerHTML = b
    .map((x, i) => `<button class="${x[2] || ''}" data-i="${i}">${esc(x[0])}</button>`)
    .join('');
  $('#coachBtns')
    .querySelectorAll('button')
    .forEach(
      el =>
        (el.onclick = () => {
          sfx.click();
          b[+el.dataset.i][1]();
        }),
    );
}
function tutGo(i) {
  const T = S.tut;
  if (!T) return;
  if (typeof i === 'string') i = TUT.findIndex(s => s.id === i);
  const st = TUT[i];
  if (!st) {
    tutEnd(false);
    return;
  }
  T.i = i;
  T.scrolled = -1;
  if (st.enter) st.enter();
  if (st.speed != null) setSpeed(st.speed);
  tutRender();
  tutHi(st);
}
// a case that ended or got solved another way skips ahead to the matching step
function tutJump(st) {
  const I = tI();
  if (!st.c || !I) return null;
  if (I.done && !st.deb) return 'deb' + st.c;
  if (!I.done && !st.settled && !st.deb && settledCode(I)) return 'close' + st.c;
  return null;
}
function tutTick() {
  const T = S.tut;
  if (!T) return;
  const st = TUT[T.i];
  if (!st) return;
  const j = tutJump(st);
  if (j) {
    tutGo(j);
    return;
  }
  if (st.done && st.done()) {
    tutGo(T.i + 1);
    return;
  }
  const t = st.text();
  if (t !== T.txt) {
    T.txt = t;
    $('#coachTxt').textContent = t;
  }
  tutHi(st);
}
function tutClear() {
  closeRadio();
  document.body.classList.remove('tut');
  $('#coach').hidden = true;
  document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
}
function tutStart() {
  $('#intro').hidden = true;
  unlock();
  sfx.chime();
  newShift({ lvl: 'real', kinds: ['wrongfreq', 'fa'], wx: 'clear', start: 14, story: null });
  S.nextInc = 1e9;
  S.nextCard = 1e9;
  S.nextAmb = 1e9;
  S.tut = { i: 0, I: null, ring: null, scrolled: -1 };
  document.body.classList.add('tut');
  $('#lvlTag').textContent = 'TUTORIAL';
  $('#lvlTag').className = '';
  tutGo(0);
}
function tutEnd(setup) {
  if (!S.tut) return;
  S.tut = null;
  tutClear();
  if (setup) {
    S.run = false;
    S.modal = true;
    try {
      speechSynthesis.cancel();
    } catch {}
    endCall('silent');
    for (const id of ['#deb', '#scr', '#ho', '#cam']) $(id).hidden = true;
    S.cam = null;
    renderSetup();
    $('#intro').hidden = false;
    window.scrollTo(0, 0);
  } else {
    Object.assign(G, { kinds: SET.kinds.slice() });
    S.nextInc = S.t + incGap();
    S.nextCard = S.t + rnd(150, 260);
    S.nextAmb = S.t + rnd(40, 90);
    $('#lvlTag').textContent = LEVELS[S.level].tag;
    setSpeed(2);
  }
}
$('#coachSkip').onclick = () => tutEnd(true);
$('#tutBtn').onclick = tutStart;
$('#tutHint').hidden = !!career().shifts;
