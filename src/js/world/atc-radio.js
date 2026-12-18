/* ---------- normal radio traffic ---------- */
const sector = a => (a.x < -28 ? 'W' : 'E');
function clr(a, instr, readback, o = {}) {
  xmit(a, o.unit || 'Swiss Radar', `${a.tel}, ${instr}.`, 'atc');
  a.talkAt = S.t + 18;
  later(rnd(2, 4), () => {
    if (!a.gone && !a.inc) xmit(a, a.tel, `${readback}, ${a.tel}.`, 'ac');
  });
}
const domClimb = a => !!a.dom && a.dom.elev + 480 * (polyLen(a.plan) - remDist(a)) < a.cruise - 1000;
function greet(a) {
  const h = hourNow(),
    r = Math.random(),
    day = h >= 5 && h < 12 ? 'good morning' : h >= 12 && h < 18 ? 'good afternoon' : 'good evening';
  if (r < 0.24) return (a.sec || sector(a)) === 'E' ? 'grüezi' : 'bonjour';
  if (r < 0.55) return day;
  return '';
}
const nextFix = a => a.route && a.route.slice(a.wp).find(p => p.nav);
function checkIn(a) {
  a.ci = true;
  a.sec = sector(a);
  a.freq = pick(SECF[a.sec]);
  a.unit = 'Swiss Radar';
  a.talkAt = S.t + 20;
  const T = a.tel,
    g = greet(a),
    G = g ? g + ', ' : '',
    nf = nextFix(a);
  if (a.kind === 'dep' || domClimb(a)) {
    const cl = Math.round(a.cruise / 1000) * 10;
    xmit(
      a,
      T,
      pick([
        `Swiss Radar, ${G}${T}, passing ${flTxt(a.alt)}, climbing flight level 100.`,
        `Swiss Radar, ${T}, ${G}passing ${flTxt(a.alt)} for flight level 100.`,
        `${g ? cap(g) + ', ' : ''}Swiss Radar, ${T}, climbing flight level 100.`,
      ]),
      'ac',
    );
    later(rnd(3, 5), () => {
      if (a.gone || a.inc) return;
      const c = pick([
        [`${T}, Swiss Radar, ${G}radar contact, climb flight level ${cl}.`, `Climbing flight level ${cl}, ${T}.`],
        [
          `${T}, identified, climb flight level ${cl}, no speed restriction.`,
          `Climb flight level ${cl}, no speed restriction, ${T}.`,
        ],
        ...(nf
          ? [
              [
                `${T}, radar contact, climb flight level ${cl}, proceed direct ${nf.id}.`,
                `Climbing ${cl}, direct ${nf.id}, ${T}.`,
              ],
            ]
          : []),
      ]);
      xmit(a, 'Swiss Radar', c[0], 'atc');
      later(rnd(2, 4), () => {
        if (!a.gone && !a.inc) xmit(a, T, c[1], 'ac');
      });
    });
    a.climb = true;
  } else {
    const lvl = Math.abs(a.vs) < 300,
      L = flTxt(Math.round(a.alt / 1000) * 1000);
    if (a.statecl) {
      xmit(a, T, `Swiss Radar, ${G}${T}, ${L}, state flight, diplomatic clearance ${a.statecl.clr}.`, 'ac');
      later(rnd(3, 5), () => {
        if (!a.gone && !a.inc) xmit(a, 'Swiss Radar', `${T}, Swiss Radar, radar contact.`, 'atc');
      });
      return;
    }
    xmit(
      a,
      T,
      lvl
        ? pick([
            `Swiss Radar, ${G}${T}, ${L}.`,
            `Swiss Radar, ${T}, ${G}maintaining ${L}.`,
            ...(nf ? [`${g ? cap(g) + ', ' : ''}Swiss Radar, ${T}, ${L}, direct ${nf.id}.`] : []),
            `Swiss Radar, ${T}, ${L}, ride is smooth.`,
          ])
        : `Swiss Radar, ${G}${T}, passing ${flTxt(a.alt)}, ${a.vs < 0 ? 'descending' : 'climbing'}.`,
      'ac',
    );
    later(rnd(3, 5), () => {
      if (!a.gone && !a.inc)
        xmit(
          a,
          'Swiss Radar',
          pick([
            `${T}, Swiss Radar, ${G}radar contact.`,
            `${T}, ${G}identified.`,
            ...(lvl ? [`${T}, Swiss Radar, radar contact, maintain ${L}.`] : []),
          ]),
          'atc',
        );
    });
  }
}
function handoff(a, unit, freq, inside) {
  const T = a.tel,
    E = (a.sec || sector(a)) === 'E';
  a.talkAt = S.t + 25;
  xmit(
    a,
    'Swiss Radar',
    pick([
      `${T}, contact ${unit} ${freq}, good day.`,
      `${T}, contact ${unit} ${freq}, bye.`,
      `${T}, for further, ${unit} ${freq}.`,
      `${T}, contact ${unit} ${freq}, ${E ? 'uf widerluege' : 'au revoir'}.`,
    ]),
    'atc',
  );
  later(rnd(2, 4), () => {
    if (a.gone || a.inc) return;
    xmit(
      a,
      T,
      pick([
        `${unit} ${freq}, ${T}, good day.`,
        `${freq}, ${T}, ${E ? 'danke, tschüss' : 'merci, au revoir'}.`,
        `Over to ${freq}, ${T}, thanks for the help.`,
        `${freq}, bye bye, ${T}.`,
      ]),
      'ac',
    );
    a.unit = unit;
    a.freq = freq;
    if (inside)
      later(rnd(4, 7), () => {
        if (a.gone || a.inc) return;
        const lv = Math.abs(a.vs) < 300,
          F = lv
            ? flTxt(Math.round(a.alt / 1000) * 1000)
            : `passing ${flTxt(a.alt)}, ${a.vs < 0 ? 'descending' : 'climbing'}`;
        xmit(a, T, pick([`Swiss Radar, ${T}, ${F}.`, `Swiss Radar, ${greet(a) || 'hello'}, ${T}, ${F}.`]), 'ac');
        later(rnd(2, 4), () => {
          if (!a.gone && !a.inc)
            xmit(a, 'Swiss Radar', pick([`${T}, identified.`, `${T}, Swiss Radar, radar contact.`]), 'atc');
        });
      });
    else a.off = true;
  });
}
const gaCall = (a, climb) =>
  a.rega
    ? `${a.fis}, ${a.tel}, rescue flight from ${a.rega.name} to ${a.dest}, ${(Math.round(a.cruise / 100) * 100).toLocaleString('en-US')} feet.`
    : `${a.fis}, ${a.tel}, ${TYPES[a.type][0]}, VFR from ${a.orig.split(' (')[0]} to ${a.dest.split(' (')[0]}, ${climb ? 'climbing to ' : ''}${(Math.round(a.cruise / 100) * 100).toLocaleString('en-US')} feet.`;
function talk(a) {
  if (a.inc || a.off || (a.talkAt && S.t < a.talkAt)) return;
  const r = Math.hypot(a.x, a.y);
  if (a.kind === 'ga') {
    if (!a.ci && inCH(a)) {
      a.ci = true;
      a.talkAt = S.t + 30;
      xmit(a, a.tel, gaCall(a, true), 'ac');
      later(rnd(3, 5), () => {
        if (!a.gone && !a.inc)
          xmit(a, a.fis, `${a.tel}, ${a.fis}, roger, QNH ${ri(1012, 1024)}, report leaving the frequency.`, 'atc');
      });
    } else if (a.rega && a.ci && a.wp === 2 && !a.site) {
      a.site = true;
      xmit(a, a.tel, `${a.fis}, ${a.tel}, airborne from the rescue site, patient on board, direct ${a.dest}.`, 'ac');
      later(rnd(3, 5), () => {
        if (!a.gone && !a.inc) xmit(a, a.fis, `${a.tel}, roger, no reported traffic on your way.`, 'atc');
      });
    } else if (a.ci && !a.bye && !a.rega && remDist(a) > 10 && Math.random() < 0.006) {
      gaChatter(a);
    } else if (a.ci && !a.bye && remDist(a) < 6) {
      a.bye = true;
      xmit(
        a,
        a.tel,
        a.rega
          ? `${a.tel}, landing at ${a.dest}, leaving the frequency.`
          : `${a.tel}, ${a.dest.split(' (')[0]} in sight, leaving the frequency.`,
        'ac',
      );
      later(3, () => {
        if (!a.gone && !a.inc) xmit(a, a.fis, `${a.tel}, roger, bye.`, 'atc');
      });
    }
    return;
  }
  const og = a.kind === 'dep' ? a.apt : a.dom;
  if (!a.ci) {
    if (r < 108 && (!og || a.alt > og.elev + 3000)) checkIn(a);
    return;
  }
  if (a.kind === 'arr') {
    const rd = remDist(a);
    if (!a.d240 && !a.rdy && rd < 140 && rd > 115 && a.alt > 27000 && a.vs < 300 && Math.random() < 0.25) {
      a.rdy = true;
      xmit(a, a.tel, `Swiss Radar, ${a.tel}, ready for descent.`, 'ac');
      a.talkAt = S.t + 8;
      later(rnd(3, 5), () => {
        if (a.gone || a.inc) return;
        a.d240 = true;
        clr(a, 'descend flight level 240', 'Descending flight level 240');
      });
      return;
    }
    for (const [th, lvl] of [
      [115, 240],
      [80, 150],
      [52, 100],
    ])
      if (rd < th && !a['d' + lvl] && a.alt > lvl * 100 + 1500 && a.vs < 300) {
        a['d' + lvl] = true;
        const ex =
          lvl === 150 && a.apt.rwy
            ? `, expect ILS runway ${a.apt.rwy}`
            : lvl === 100 && Math.random() < 0.4
              ? `, reduce speed ${ri(25, 28) * 10} knots`
              : lvl === 240 && Math.random() < 0.3
                ? ', rate 1,500 feet per minute or greater'
                : '';
        clr(a, `descend flight level ${lvl}${ex}`, `Descending flight level ${lvl}${ex}`);
        return;
      }
    if (rd < 36 && !a.app) {
      a.app = true;
      handoff(a, a.apt.arr, a.apt.af, false);
      return;
    }
  }
  if (sector(a) !== a.sec && r < 95) {
    a.sec = sector(a);
    handoff(a, 'Swiss Radar', pick(SECF[a.sec]), true);
    return;
  }
  if (r < 95 && Math.random() < 0.0032) {
    chatter(a);
    return;
  }
  if (!a.dct && a.wp < a.route.length - 2 && a.route[a.wp + 1].nav && r < 90 && Math.random() < 0.004) {
    a.dct = true;
    const skip = a.route[a.wp];
    a.route.splice(a.wp, 1);
    clr(a, `proceed direct ${a.route[a.wp].id}`, `Direct ${a.route[a.wp].id}`);
    return;
  }
  if (
    a.kind !== 'arr' &&
    !a.ho &&
    r > 92 &&
    a.x * Math.sin(a.hdg * D2R) + a.y * Math.cos(a.hdg * D2R) > 0 &&
    a.wp >= a.route.length - 2
  ) {
    a.ho = true;
    const u = unitFor(brg({ x: 0, y: 0 }, a));
    handoff(a, u[2], u[3], false);
  }
}
function chatter(a) {
  // everyday radio between Swiss Radar and the crews
  if (!a.ci || a.off || a.inc || a.kind === 'ga' || a.kind === 'mil') return;
  const T = a.tel,
    fl = Math.round(a.alt / 1000) * 10,
    up = Math.min(410, fl + 20),
    R = 'Swiss Radar',
    nf = a.route && a.route.slice(a.wp + 1).find(p => p.nav),
    ok = () => !a.gone && !a.inc;
  const evs = ['ride', 'traffic', 'squawk', 'weather', 'blocked'];
  if (nf) evs.push('direct', 'direct');
  if (a.kind === 'ovf') evs.push('mach');
  if (a.kind === 'arr') evs.push('speed');
  const ev = pick(evs);
  a.talkAt = S.t + 45;
  if (ev === 'ride') {
    xmit(
      a,
      T,
      pick([
        `${R}, ${T}, any reports of turbulence at ${flTxt(a.alt)}?`,
        `${R}, ${T}, how are the rides ahead at our level?`,
      ]),
      'ac',
    );
    later(rnd(3, 5), () => {
      if (!ok()) return;
      xmit(
        a,
        R,
        pick([
          `${T}, light chop reported at your level by an Airbus about 30 miles ahead.`,
          `${T}, no reports at your level, smooth reported higher.`,
          `${T}, moderate turbulence reported over the Alps between flight level 340 and 380.`,
        ]),
        'atc',
      );
      if (a.kind === 'ovf' && up > fl && Math.random() < 0.6)
        later(rnd(4, 6), () => {
          if (!ok()) return;
          xmit(a, T, `Request flight level ${up}, ${T}.`, 'ac');
          later(rnd(3, 5), () => {
            if (!ok()) return;
            if (Math.random() < 0.6) {
              a.cruise = up * 100;
              clr(a, `climb flight level ${up}`, `Climbing flight level ${up}`);
            } else {
              xmit(a, R, `${T}, unable due traffic, expect higher in 15 miles.`, 'atc');
              later(rnd(2, 3), () => {
                if (ok()) xmit(a, T, `Roger, ${T}.`, 'ac');
              });
            }
          });
        });
    });
  } else if (ev === 'direct') {
    xmit(a, T, `${R}, ${T}, request direct ${nf.id}.`, 'ac');
    later(rnd(3, 5), () => {
      if (!ok()) return;
      if (Math.random() < 0.7) {
        const i = a.route.indexOf(nf);
        if (i > a.wp) {
          if (a.route === a.plan) a.route = a.plan.slice();
          a.route.splice(a.wp, i - a.wp);
        }
        clr(a, `proceed direct ${nf.id}`, pick([`Direct ${nf.id}`, `Direct ${nf.id}, thanks for the shortcut`]));
      } else {
        xmit(a, R, `${T}, unable at the moment due to traffic, expect direct in 5 miles.`, 'atc');
        later(rnd(2, 3), () => {
          if (ok()) xmit(a, T, `Roger, ${T}.`, 'ac');
        });
      }
    });
  } else if (ev === 'weather') {
    const n = pick([10, 15, 20]),
      sd = pick(['left', 'right']);
    xmit(a, T, `${R}, ${T}, request ${n} degrees ${sd} of track for weather.`, 'ac');
    later(rnd(3, 5), () => {
      if (!ok()) return;
      clr(a, `deviation ${n} degrees ${sd} approved, report clear of weather`, `${n} degrees ${sd} approved, wilco`);
      later(rnd(60, 90), () => {
        if (!ok()) return;
        xmit(a, T, `${R}, ${T}, clear of weather${nf ? `, proceeding direct ${nf.id}` : ''}.`, 'ac');
        later(rnd(2, 4), () => {
          if (ok()) xmit(a, R, `${T}, roger.`, 'atc');
        });
      });
    });
  } else if (ev === 'traffic') {
    const o = S.ac.find(
      x =>
        x !== a &&
        !x.inc &&
        x.kind !== 'ga' &&
        x.kind !== 'mil' &&
        dist(x, a) < 16 &&
        dist(x, a) > 3 &&
        Math.abs(x.alt - a.alt) >= 700 &&
        Math.abs(x.alt - a.alt) < 3000,
    );
    if (!o) {
      chatterLight(a);
      return;
    }
    const rel = (brg(a, o) - a.hdg + 720) % 360,
      clock = Math.round(rel / 30) || 12,
      dh = Math.abs(adiff(a.hdg, o.hdg)),
      dir =
        dh > 140
          ? 'opposite direction'
          : dh < 40
            ? 'same direction'
            : adiff(a.hdg, o.hdg) > 0
              ? 'crossing left to right'
              : 'crossing right to left';
    xmit(
      a,
      R,
      `${T}, traffic, ${clock} o'clock, ${Math.round(dist(a, o))} miles, ${dir}, ${(Math.round(Math.abs(o.alt - a.alt) / 100) * 100).toLocaleString('en-US')} feet ${o.alt > a.alt ? 'above' : 'below'}, ${/^[AEIOU]/.test(TYPES[o.type][0]) ? 'an' : 'a'} ${TYPES[o.type][0]}.`,
      'atc',
    );
    later(rnd(2, 4), () => {
      if (!ok()) return;
      xmit(a, T, `Looking out, ${T}.`, 'ac');
      later(rnd(12, 25), () => {
        if (ok()) xmit(a, T, pick([`Traffic in sight, ${T}.`, `${R}, ${T}, we have the traffic.`]), 'ac');
      });
    });
  } else if (ev === 'squawk') {
    const q = squawk();
    xmit(a, R, `${T}, squawk ${q}.`, 'atc');
    later(rnd(2, 4), () => {
      if (!ok()) return;
      a.sqk = q;
      xmit(a, T, `Squawk ${q}, ${T}.`, 'ac');
    });
  } else if (ev === 'mach') {
    const m = ri(78, 82);
    clr(a, `maintain Mach .${m} or greater`, `Mach .${m} or greater`);
  } else if (ev === 'speed') {
    const v = ri(26, 29) * 10;
    clr(a, `reduce speed ${v} knots`, `Speed ${v}`);
  } else if (ev === 'blocked') {
    xmit(a, '—', '[two stations transmitting at once — blocked]', 'sys');
    later(2, () => {
      if (!ok()) return;
      xmit(a, R, 'Blocked. Station calling Swiss Radar, say again.', 'atc');
      later(rnd(2, 4), () => {
        if (!ok()) return;
        xmit(a, T, `${R}, ${T}, request flight level ${up}.`, 'ac');
        later(rnd(3, 5), () => {
          if (ok()) clr(a, `maintain ${flTxt(a.alt)}, expect higher in 10 minutes`, `Maintain ${flTxt(a.alt)}`);
        });
      });
    });
  }
}
function chatterLight(a) {
  const T = a.tel;
  xmit(
    a,
    T,
    pick([
      `Swiss Radar, ${T}, nice view of the Alps today.`,
      `Swiss Radar, ${T}, is the frequency always this busy?`,
      `Swiss Radar, ${T}, request the latest Zurich weather.`,
    ]),
    'ac',
  );
  later(rnd(3, 5), () => {
    if (!a.gone && !a.inc)
      xmit(
        a,
        'Swiss Radar',
        pick([
          `${T}, enjoy it.`,
          `${T}, only on good days.`,
          `${T}, Zurich wind 240 degrees 8 knots, QNH ${ri(1008, 1026)}.`,
        ]),
        'atc',
      );
  });
}
function gaChatter(a) {
  const T = a.tel,
    F = a.fis,
    ev = pick(['qnh', 'traffic', 'tma']);
  a.talkAt = S.t + 60;
  if (ev === 'qnh') {
    xmit(a, T, `${F}, ${T}, request QNH.`, 'ac');
    const q = ri(1008, 1026);
    later(rnd(3, 5), () => {
      if (a.gone || a.inc) return;
      xmit(a, F, `${T}, QNH ${q}.`, 'atc');
      later(rnd(2, 3), () => {
        if (!a.gone && !a.inc) xmit(a, T, `QNH ${q}, ${T}.`, 'ac');
      });
    });
  } else if (ev === 'traffic') {
    xmit(
      a,
      F,
      `${T}, traffic, ${ri(9, 12) % 12 || 12} o'clock, ${ri(2, 4)} miles, ${pick(['a glider', 'a helicopter', 'a Piper', 'a paraglider'])}, similar altitude.`,
      'atc',
    );
    later(rnd(2, 4), () => {
      if (!a.gone && !a.inc) xmit(a, T, pick([`Looking out, ${T}.`, `Traffic in sight, ${T}.`]), 'ac');
    });
  } else {
    const alt = (Math.round(a.alt / 500) * 500).toLocaleString('en-US'),
      q = squawk();
    xmit(a, T, `${F}, ${T}, request to cross the ${a.x < -28 ? 'Geneva' : 'Zurich'} TMA at ${alt} feet.`, 'ac');
    later(rnd(3, 5), () => {
      if (a.gone || a.inc) return;
      xmit(a, F, `${T}, crossing approved at ${alt} feet, squawk ${q}.`, 'atc');
      later(rnd(2, 3), () => {
        if (a.gone || a.inc) return;
        a.sqk = q;
        xmit(a, T, `Crossing at ${alt} feet, squawk ${q}, ${T}.`, 'ac');
      });
    });
  }
}
function backfill(a) {
  // radio calls this aircraft already made before the shift started
  const r = Math.hypot(a.x, a.y);
  let t = S.t - rnd(80, 260);
  if (a.kind === 'ga') {
    if (inCH(a)) {
      a.ci = true;
      xmit(a, a.tel, gaCall(a, false), 'ac', { t });
      xmit(a, a.fis, `${a.tel}, ${a.fis}, roger, report leaving the frequency.`, 'atc', { t: t + 5 });
    }
    return;
  }
  const og = a.kind === 'dep' ? a.apt : a.dom;
  if (r > 108 || (og && a.alt < og.elev + 3000)) return;
  a.ci = true;
  a.sec = sector(a);
  a.freq = pick(SECF[a.sec]);
  a.unit = 'Swiss Radar';
  t = S.t - rnd(240, 520);
  if (a.kind === 'dep' || domClimb(a)) {
    xmit(a, a.tel, `Swiss Radar, ${a.tel}, passing FL070, climbing flight level 100.`, 'ac', { t });
    xmit(a, 'Swiss Radar', `${a.tel}, radar contact, climb flight level ${Math.round(a.cruise / 1000) * 10}.`, 'atc', {
      t: t + 5,
    });
    xmit(a, a.tel, `Climbing flight level ${Math.round(a.cruise / 1000) * 10}, ${a.tel}.`, 'ac', { t: t + 8 });
    a.climb = true;
  } else {
    xmit(a, a.tel, `Swiss Radar, ${a.tel}, ${flTxt(a.cruise)}.`, 'ac', { t });
    xmit(a, 'Swiss Radar', `${a.tel}, Swiss Radar, radar contact.`, 'atc', { t: t + 4 });
  }
  if (a.kind === 'arr') {
    const rd = remDist(a),
      desc = !a.dom || a.apt.elev + 318 * rd < a.cruise;
    let k = 0;
    for (const [th, lvl] of [
      [115, 240],
      [80, 150],
      [52, 100],
    ])
      if (rd < th && desc) {
        a['d' + lvl] = true;
        k++;
        xmit(a, 'Swiss Radar', `${a.tel}, descend flight level ${lvl}.`, 'atc', { t: t + 60 * k });
        xmit(a, a.tel, `Descending flight level ${lvl}, ${a.tel}.`, 'ac', { t: t + 60 * k + 3 });
      }
  }
  if (Math.random() < 0.5 && a.route[a.wp] && a.route[a.wp].nav) {
    const id = a.route[a.wp].id;
    xmit(a, 'Swiss Radar', `${a.tel}, proceed direct ${id}.`, 'atc', { t: S.t - rnd(20, 70) });
    a.dct = true;
  }
}
