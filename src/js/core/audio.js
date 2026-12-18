/* ---------- sound ---------- */
const SND = { on: true, voice: true, ctx: null, master: null, nbuf: null, unlocked: false };
function AC() {
  try {
    if (!SND.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      SND.ctx = new C();
      SND.master = SND.ctx.createGain();
      SND.master.gain.value = 0.7;
      const comp = SND.ctx.createDynamicsCompressor();
      SND.master.connect(comp);
      comp.connect(SND.ctx.destination);
    }
    if (SND.ctx.state === 'suspended') SND.ctx.resume().catch(() => {});
    return SND.ctx;
  } catch (e) {
    return null;
  }
}
function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {}
  const c = AC();
  if (c && !SND.unlocked) {
    try {
      const b = c.createBuffer(1, 1, 22050),
        s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(0);
      SND.unlocked = true;
    } catch (e) {}
  }
  setTimeout(sndState, 150);
}
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, unlock, { capture: true, passive: true });
function sndState() {
  $('#sndHint').hidden = !(SND.on && S.run && (!SND.ctx || SND.ctx.state !== 'running'));
}
$('#sndHint').onclick = () => {
  unlock();
  sfx.chime();
};
function env(g, t, a, d, v) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(f, d, o = {}) {
  const c = AC();
  if (!c || !SND.on) return;
  try {
    const t = c.currentTime + (o.at || 0),
      osc = c.createOscillator(),
      g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + d);
    env(g, t, o.a || 0.01, d, o.v || 0.2);
    osc.connect(g);
    g.connect(SND.master);
    osc.start(t);
    osc.stop(t + d + 0.1);
  } catch (e) {}
}
function noise(d, o = {}) {
  const c = AC();
  if (!c || !SND.on) return;
  try {
    if (!SND.nbuf) {
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate),
        a = b.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
      SND.nbuf = b;
    }
    const t = c.currentTime + (o.at || 0),
      s = c.createBufferSource();
    s.buffer = SND.nbuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    if (o.lp) {
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp, t);
      if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + d);
    } else {
      f.type = 'bandpass';
      f.frequency.value = o.bp || 1800;
      f.Q.value = o.q || 0.7;
    }
    const g = c.createGain();
    env(g, t, o.a || 0.005, d, o.v || 0.2);
    s.connect(f);
    f.connect(g);
    g.connect(SND.master);
    s.start(t);
    s.stop(t + d + 0.1);
  } catch (e) {}
}
const sfx = {
  click: () => tone(2200, 0.025, { type: 'square', v: 0.03 }),
  rx: () => {
    noise(0.08, { v: 0.22, bp: 2200 });
    noise(0.1, { v: 0.12, bp: 1400, at: 0.09 });
  },
  tx: () => {
    tone(1050, 0.07, { v: 0.1 });
    noise(0.06, { v: 0.12, bp: 2600, at: 0.08 });
  },
  chat: () => noise(0.06, { v: 0.05, bp: 2000 }),
  horn: () => {
    for (let i = 0; i < 3; i++) tone(170, 0.5, { type: 'sawtooth', v: 0.16, at: i * 0.62, f2: 340, a: 0.05 });
  },
  jet: () => {
    noise(3.5, { v: 0.3, lp: 180, lp2: 1400, a: 0.6 });
    tone(90, 3, { type: 'sawtooth', v: 0.04, f2: 260, a: 0.5 });
  },
  chime: () => {
    tone(660, 0.15, { v: 0.16 });
    tone(990, 0.28, { v: 0.16, at: 0.16 });
  },
  denied: () => {
    tone(200, 0.35, { type: 'square', v: 0.08 });
  },
  granted: () => {
    tone(523, 0.12, { v: 0.15 });
    tone(659, 0.12, { v: 0.15, at: 0.13 });
    tone(784, 0.35, { v: 0.15, at: 0.26 });
  },
  launch: () => {
    noise(1.3, { v: 0.32, lp: 400, lp2: 5000, a: 0.05 });
    tone(250, 1.1, { type: 'sawtooth', v: 0.05, f2: 1500 });
  },
  boom: () => {
    tone(65, 1.4, { v: 0.4, f2: 30 });
    noise(1, { v: 0.25, lp: 350, lp2: 60 });
  },
  sonic: () => {
    tone(50, 0.6, { v: 0.45, f2: 28 });
    noise(0.45, { v: 0.3, lp: 250, lp2: 60 });
  },
  ring: () => {
    for (const at of [0, 0.55]) {
      tone(425, 0.4, { v: 0.12, at, a: 0.02 });
      tone(480, 0.4, { v: 0.1, at, a: 0.02 });
    }
  },
  spool: () => {
    tone(140, 4.5, { type: 'sawtooth', v: 0.05, f2: 1600, a: 0.8 });
    tone(320, 4.5, { v: 0.05, f2: 3200, a: 1 });
    noise(4.5, { v: 0.16, lp: 250, lp2: 2600, a: 1.2 });
  },
  pickup: () => {
    tone(1400, 0.05, { v: 0.07 });
    noise(0.08, { v: 0.08, bp: 1200, at: 0.05 });
  },
  alarm: () => {
    for (let i = 0; i < 4; i++) {
      tone(880, 0.16, { type: 'square', v: 0.07, at: i * 0.36 });
      tone(660, 0.16, { type: 'square', v: 0.07, at: i * 0.36 + 0.18 });
    }
  },
  rwr: () => {
    for (let i = 0; i < 10; i++) tone(1900, 0.05, { type: 'square', v: 0.06, at: i * 0.09 });
  },
};
let voices = [];
const loadVoices = () => {
  try {
    voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  } catch (e) {}
};
if ('speechSynthesis' in window) {
  loadVoices();
  try {
    speechSynthesis.onvoiceschanged = loadVoices;
  } catch (e) {}
}
const NATO = {
  A: 'Alfa',
  B: 'Bravo',
  C: 'Charlie',
  D: 'Delta',
  E: 'Echo',
  F: 'Foxtrot',
  G: 'Golf',
  H: 'Hotel',
  I: 'India',
  J: 'Juliett',
  K: 'Kilo',
  L: 'Lima',
  M: 'Mike',
  N: 'November',
  O: 'Oscar',
  P: 'Papa',
  Q: 'Quebec',
  R: 'Romeo',
  S: 'Sierra',
  T: 'Tango',
  U: 'Uniform',
  V: 'Victor',
  W: 'Whiskey',
  X: 'X-ray',
  Y: 'Yankee',
  Z: 'Zulu',
};
const spell = w =>
  w
    .split('')
    .map(ch => NATO[ch] || ch)
    .join(' ');
let ambN = 0,
  ambEnd = 0;
const hashStr = t => {
  let h = 0;
  for (const ch of String(t)) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
};
function sayable(txt) {
  return txt
    .replace(/FL(\d)(\d)(\d)/g, 'flight level $1 $2 $3')
    .replace(/121\.5/g, 'one two one decimal five')
    .replace(/(\d{3})\.(\d{3})/g, (m, a, b) => a.split('').join(' ') + ' decimal ' + b.split('').join(' '))
    .replace(/ — /g, ', ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b([A-Z0-9]{1,2})-([A-Z0-9]{2,5})\b/g, (m, p, q) => spell(p + q))
    .replace(/\b(\d{1,4})([A-Z]{1,2})\b/g, (m, d, l) => d.split('').join(' ') + ' ' + spell(l))
    .replace(/\b([A-Z]{3,}) (\d{2,4})\b/g, (m, w, d) => w + ' ' + d.split('').join(' '))
    .replace(/\bTN(\d+)/g, (m, d) => 'track ' + d.split('').join(' '))
    .replace(/ ft\b/g, ' feet');
}
function speak(txt, role, o = {}) {
  if (!SND.on || !SND.voice || !('speechSynthesis' in window) || !S.run) return;
  try {
    const q = speechSynthesis;
    if (o.amb) {
      if (
        SET.vox !== 'all' ||
        S.speed > 4 ||
        q.pending ||
        (q.speaking && !ambN) ||
        (!q.speaking && performance.now() - ambEnd < 500)
      )
        return;
    } else if (ambN || (q.speaking && q.pending)) {
      q.cancel();
      ambN = 0;
    }
    const u = new SpeechSynthesisUtterance(sayable(txt));
    if (o.amb) {
      u.rate = o.rate || 1.2;
      u.pitch = o.pitch || 1;
      u.volume = 0.62;
      if (voices.length) u.voice = voices[(o.vi || 0) % voices.length];
      ambN++;
      u.onend = u.onerror = () => {
        ambN = Math.max(0, ambN - 1);
        ambEnd = performance.now();
      };
      sfx.chat();
    } else {
      u.rate = 1.12;
      u.pitch = { mil: 0.8, ac: 1.08, aoc: 0.95, gov: 0.9, phone: 1, sur: 1.02, adv: 1.12 }[role] || 1;
      u.volume = 1;
      if (voices.length)
        u.voice = voices[({ mil: 0, ac: 1, aoc: 2, gov: 3, phone: 4, sur: 5, adv: 6 }[role] || 0) % voices.length];
      u.onend = u.onerror = () => {
        ambEnd = performance.now();
      };
    }
    q.speak(u);
  } catch (e) {}
}
function ambient(cls, who, txt, a) {
  // background radio: each pilot keeps a voice of their own, each ATC unit too
  if (cls === 'atc') {
    const h = hashStr(who);
    speak(txt, 'amb', { amb: true, vi: h, pitch: 0.92 + (h % 7) / 50, rate: 1.16 });
  } else if (cls === 'ac') {
    const h = hashStr(a ? a.cs : who);
    speak(txt, 'amb', { amb: true, vi: h >> 3, pitch: 0.85 + (h % 13) / 40, rate: 1.14 + (h % 5) / 40 });
  }
}
let lampT = 0;
function lamp(kind) {
  const l = $('#lamp');
  l.className = 'radio-lamp ' + kind;
  clearTimeout(lampT);
  lampT = setTimeout(() => (l.className = 'radio-lamp'), 1400);
}
$('#snd').onclick = () => {
  SND.on = !SND.on;
  $('#snd').setAttribute('aria-pressed', SND.on);
  if (SND.on) {
    unlock();
    sfx.chime();
  } else
    try {
      speechSynthesis.cancel();
    } catch (e) {}
  sndState();
};
function syncVox() {
  SND.voice = SET.vox !== 'off';
  const b = $('#vox');
  b.textContent = SET.vox === 'all' ? 'Voices: all' : SET.vox === 'ops' ? 'Voices: mission' : 'Voices: off';
  b.setAttribute('aria-pressed', SND.voice);
  if (!SND.voice)
    try {
      speechSynthesis.cancel();
    } catch (e) {}
}
$('#vox').onclick = () => {
  SET.vox = SET.vox === 'all' ? 'ops' : SET.vox === 'ops' ? 'off' : 'all';
  saveSet();
  syncVox();
  if ($('#setVox')) $('#setVox').value = SET.vox;
};
syncVox();
