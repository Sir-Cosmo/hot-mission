// the National Council: five blocs. You see their mood, never the exact count — and on the day a few members change their minds
const BLOCS = [
  { id: 'soc', name: 'Social left', seats: 36, col: '#ff8fa3' },
  { id: 'grn', name: 'Peace and environment', seats: 34, col: '#8ee07a' },
  { id: 'cen', name: 'Centre', seats: 40, col: '#5fd4c0' },
  { id: 'bud', name: 'Budget hawks', seats: 42, col: '#e8c15a' },
  { id: 'sec', name: 'Security bloc', seats: 48, col: '#7fb2ff' },
];
const ARGS = [
  {
    id: 'safety',
    name: 'Keep Swiss skies safe',
    desc: 'Speaks to the centre and the left. Lands best after real incidents — weak while nothing has happened.',
  },
  {
    id: 'money',
    name: 'Good value for money',
    desc: 'Speaks to the budget hawks. Works for cheap items and for replacing old jets — backfires on big new purchases.',
  },
  {
    id: 'neutral',
    name: 'A neutral country defends itself',
    desc: 'Speaks to the security bloc, and to the centre when the world is tense. The left and the greens dislike it.',
  },
];
function stRec() {
  return ST.rec || (ST.rec = { noise: 0, fals: 0, saved: 0, failed: 0 });
}
const stSpent = () => (ST.spent || []).filter(x => x.day >= ST.day - 3).reduce((s, x) => s + x.cost, 0);
function stProj(it, target, arg, noise) {
  const R = stRec(),
    t = (ST.trust - 50) / 50,
    ten = stTension(),
    w = (ten - 30) / 70,
    c = it.cost / 1000,
    sp = stSpent(),
    p = sp / 1000,
    repl = it.kind === 'jet' && target && !String(target).startsWith('new:'),
    inc = Math.min(3, R.failed + R.saved * 0.5),
    tot = stTotal(),
    T = Math.min(4, tot / 1000),
    n = stOwned(it, repl);
  const TR = t >= 0 ? `Trusts your judgement (trust ${ST.trust})` : `Doubts your judgement (trust ${ST.trust})`,
    WO = w > 0 ? 'Worried about the world situation' : 'Sees no danger in these peaceful times',
    CO = `CHF ${it.cost} million is a lot of money`,
    SP = `Already approved CHF ${sp} million in the last few days`,
    FA = 'Shocked that threats got through',
    TO = `CHF ${(tot / 1000).toFixed(1)} billion approved so far this year`,
    OW = n
      ? it.kind === 'gbad'
        ? `The country already has ${n} air-defence unit${n > 1 ? 's' : ''}`
        : `You already have ${n + 1} fighter pairs`
      : '';
  const f = {
    sec: [
      [0.72, ''],
      [0.18 * w, WO],
      [0.12 * t, TR],
      [-0.15 * p, SP],
      [it.kind === 'jet' ? 0.06 : 0, 'Always wants more jets'],
      [0.04 * R.failed, FA],
      [-0.02 * T, TO],
    ],
    bud: [
      [0.42, ''],
      [0.38 * t, TR],
      [0.28 * w, WO],
      [-0.52 * c, CO],
      [-0.6 * p, SP],
      [-0.05 * R.fals, 'Angry about jets scrambled for false alarms'],
      [repl ? 0.1 : 0, 'Likes replacing old jets instead of adding more'],
      [it.kind !== 'jet' ? 0.05 : 0, 'Prefers this to buying jets'],
      [-0.16 * T, TO],
      [-0.05 * n, OW],
    ],
    cen: [
      [0.42, ''],
      [0.5 * t, TR],
      [0.4 * w, WO],
      [-0.2 * c, CO],
      [-0.3 * p, SP],
      [0.07 * R.failed, FA],
      [0.03 * R.saved, 'Impressed by the threats you stopped'],
      [-0.08 * T, TO],
      [-0.04 * n, OW],
    ],
    grn: [
      [0.14, ''],
      [0.25 * t, TR],
      [0.26 * w, WO],
      [-0.3 * c, CO],
      [-0.05 * R.noise, 'Angry about sonic booms and night scrambles'],
      [
        { gbad: 0.12, jet: -0.14 }[it.kind] ?? 0.03,
        it.kind === 'gbad'
          ? 'Air defence protects without jets in the sky'
          : it.kind === 'jet'
            ? 'Against more fighter jets'
            : 'Fine with better readiness',
      ],
      [-0.05 * T, TO],
      [-0.03 * n, OW],
    ],
    soc: [
      [0.2, ''],
      [0.28 * t, TR],
      [0.3 * w, WO],
      [-0.32 * c, CO],
      [
        { hours: 0.12, speed: 0.08, jet: -0.1 }[it.kind] ?? 0.03,
        {
          hours: 'Wants round-the-clock safety for air passengers',
          speed: 'Wants faster help in an emergency',
          jet: 'Would rather spend the money elsewhere',
        }[it.kind] || 'Sees it as reasonable',
      ],
      [0.04 * R.failed, FA],
      [-0.05 * T, TO],
      [-0.03 * n, OW],
    ],
  };
  // arguments work when they fit the moment — and can backfire when they do not
  const mf = 0.5 - c * 1.6 + (repl ? 0.4 : 0);
  const A =
    arg === 'safety'
      ? { cen: 0.02 + 0.035 * inc, soc: 0.02 + 0.025 * inc, grn: 0.01 + 0.015 * inc }
      : arg === 'money'
        ? { bud: 0.16 * mf, cen: 0.04 * mf }
        : arg === 'neutral'
          ? { sec: 0.06, cen: 0.11 * w, bud: 0.04 * w, grn: -0.05, soc: -0.03 }
          : {};
  let yes = 0;
  const rows = BLOCS.map(b => {
    const fs = f[b.id].slice(),
      ae = A[b.id] ? [A[b.id], A[b.id] > 0 ? 'Convinced by your argument' : 'Put off by your argument'] : null;
    if (ae) fs.push(ae);
    const exp = clamp(
        fs.reduce((x, y) => x + y[0], 0),
        0,
        1,
      ),
      sh = noise ? clamp(exp + gauss() * 0.06, 0, 1) : exp,
      y = Math.round(b.seats * sh);
    yes += y;
    const why = fs
      .filter(x => x !== ae && x[1] && Math.abs(x[0]) >= 0.025)
      .sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))
      .slice(0, 2)
      .concat(ae && Math.abs(ae[0]) >= 0.01 ? [ae] : [])
      .map(x => [x[0] > 0 ? '+' : '−', x[1]]);
    return { ...b, yes: y, no: b.seats - y, exp, why };
  });
  return { yes, no: 200 - yes, rows, pass: yes > 100 };
}
// everything parliament has approved so far, and how many of this kind you already have
const stTotal = () =>
  (ST.votes || []).filter(v => v.ok).reduce((s, v) => s + ((CAT.find(x => x.id === v.id) || {}).cost || 0), 0);
const stOwned = (it, repl) =>
  it.kind === 'gbad'
    ? ST.gbad.length + ST.orders.filter(o => o.kind === 'gbad').length
    : it.kind === 'jet' && !repl
      ? ST.fleet.length - 1 + ST.orders.filter(o => o.kind === 'jet' && String(o.target).startsWith('new:')).length
      : 0;
const gauss = () => {
  let u = 0,
    v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const BLOCMOOD = x =>
  x >= 0.7
    ? ['For', 'g']
    : x >= 0.56
      ? ['Leaning yes', 'g']
      : x >= 0.44
        ? ['Undecided', 'm']
        : x >= 0.3
          ? ['Leaning no', 'b']
          : ['Against', 'b'];
// a rough count, never the exact number: the vote itself can still swing a few seats either way
const MOODC = y =>
  y >= 108 ? ['Likely to pass', 'g'] : y >= 94 ? ['Too close to call', 'm'] : ['Likely to fail', 'b'];
const stDebate = () => (ST.debate && ST.debate.day === ST.day ? ST.debate : null);
function stBlocked(it) {
  if (ST.day < it.day) return `On the agenda from day ${it.day}`;
  if (it.kind === 'hours' && ST.hours >= it.v) return 'Already in service';
  if (it.kind === 'speed' && ST.speed >= it.v) return 'Already in service';
  if ((it.kind === 'hours' || it.kind === 'speed') && it.v - 1 > (it.kind === 'hours' ? ST.hours : ST.speed))
    return `First: ${CAT.find(x => x.kind === it.kind && x.v === it.v - 1).name}`;
  if (ST.orders.some(o => o.id === it.id && (it.kind === 'hours' || it.kind === 'speed'))) return 'Already ordered';
  if (ST.trust < 40) return 'The Federal Council backs no request while trust is below 40';
  const D = stDebate();
  if (D && D.id !== it.id && !D.voted && !D.withdrawn)
    return `Parliament is busy with “${CAT.find(x => x.id === D.id).name}” today`;
  if (ST.asked === ST.day && !(D && D.id === it.id && !D.voted && !D.withdrawn))
    return 'Parliament meets again tomorrow';
  return '';
}
// step 1: present your argument — this uses up today's session
function stPresent(id, target, arg) {
  const it = CAT.find(x => x.id === id);
  if (!it || stBlocked(it) || stDebate()) return null;
  const tg = stTargets(it);
  if (tg && !tg.length) return null;
  if (tg && !tg.some(x => x[0] === target)) target = tg[0][0];
  ST.asked = ST.day;
  ST.debate = { day: ST.day, id, target, arg, where: tg ? (tg.find(x => x[0] === target) || [])[1] || '' : '' };
  stSave();
  return ST.debate;
}
// step 2: the vote — a few members still change their minds
function stVote() {
  const D = stDebate();
  if (!D || D.voted || D.withdrawn) return null;
  const it = CAT.find(x => x.id === D.id),
    P = stProj(it, D.target, D.arg, true);
  D.voted = true;
  D.yes = P.yes;
  D.no = P.no;
  D.ok = P.pass;
  D.rows = P.rows.map(r => ({ id: r.id, yes: r.yes, why: r.why }));
  ST.votes.push({
    day: ST.day,
    id: D.id,
    name: it.name,
    target: D.target,
    arg: D.arg,
    yes: P.yes,
    no: P.no,
    ok: P.pass,
  });
  if (!P.pass) {
    ST.trust = Math.max(0, ST.trust - 4);
    if (ST.inDay && S) S.trust = Math.max(0, S.trust - 4);
  }
  if (P.pass) {
    ST.orders.push({ id: D.id, kind: it.kind, target: D.target || '', due: ST.day + it.days, name: it.name });
    (ST.spent || (ST.spent = [])).push({ day: ST.day, cost: it.cost });
  }
  stSave();
  return P;
}
function stWithdraw() {
  const D = stDebate();
  if (D && !D.voted) {
    D.withdrawn = true;
    stSave();
  }
}
function hemiSVG(rows, anim) {
  const N = 7,
    rad = [...Array(N)].map((_, k) => 0.53 + (k * 0.47) / (N - 1)),
    tot = rad.reduce((a, b) => a + b, 0);
  let left = 200;
  const seats = [];
  rad.forEach((r, k) => {
    const n = k === N - 1 ? left : Math.round((200 * r) / tot);
    left -= n;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1 - (i + 0.5) / n);
      seats.push({ a, x: r * Math.cos(a), y: r * Math.sin(a) });
    }
  });
  seats.sort((p, q) => q.a - p.a);
  let i = 0,
    out = '';
  for (const b of rows) {
    const mine = seats.slice(i, i + b.seats),
      yes = b.yes ?? -1;
    mine.forEach((s, j) => {
      const y = j < yes;
      out += `<circle cx="${(100 + s.x * 96).toFixed(1)}" cy="${(102 - s.y * 96).toFixed(1)}" r="2.9" fill="${b.col}" fill-opacity="${y ? 1 : yes < 0 ? 0.18 : 0}" stroke="${b.col}" stroke-opacity="${y ? 1 : yes < 0 ? 0.55 : 0.5}"${anim && y ? ` class="pop" style="animation-delay:${Math.round((i + j) * 7)}ms"` : ''}/>`;
    });
    i += b.seats;
  }
  return `<svg viewBox="0 0 200 106" class="hemi" role="img" aria-label="National Council, 200 seats">${out}</svg>`;
}
function stMemory() {
  const R = stRec(),
    sp = stSpent(),
    r = x => Math.round(x);
  const L = [
    [r(R.saved), 'threats you stopped recently'],
    [r(R.failed), 'threats that got through'],
    [r(R.noise), 'sonic booms and night scrambles'],
    [r(R.fals), 'scrambles for false alarms'],
  ]
    .filter(x => x[0] > 0)
    .map(x => `${x[0]} ${x[1]}`);
  if (sp) L.push(`CHF ${sp} million approved in the last few days`);
  return L.length ? L.join(' · ') : 'Nothing yet — a clean slate.';
}
function storyParl() {
  const t = stTension(),
    secs = ['Fighters', 'Readiness', 'Air defence'],
    D = stDebate();
  const card = it => {
    const bl = stBlocked(it),
      tg = stTargets(it),
      noRoom = tg && !tg.length,
      m = !bl && !noRoom ? MOODC(stProj(it, tg ? tg[0][0] : '', null).yes) : null;
    return `<div class="item${bl || noRoom ? ' off' : ''}"><h4>${esc(it.name)}</h4><p>${esc(it.desc)}</p><div class="row"><span>CHF ${it.cost} million · ${it.days} day${it.days > 1 ? 's' : ''} to deliver</span></div>
    ${bl ? `<p class="why">${esc(bl)}</p>` : noRoom ? '<p class="why">No room for more pairs, and nothing older to replace.</p>' : `<div class="ask"><div class="outlook"><span>Mood in the chamber</span><span class="odds ${m[1]}">${m[0]}</span></div><button class="act" data-bill="${it.id}">${D && D.id === it.id ? 'Back to the debate' : 'Prepare the vote'}</button></div>`}</div>`;
  };
  stShow(
    `<p class="note">Story · Day ${ST.day} · Federal Assembly</p><h2>Parliament</h2>
  <p>Pick a request and make your case. You present one argument a day; the members debate it, and you get a rough count. Then put it to the vote — a defeat costs 4 trust — or withdraw and try again tomorrow. A request needs 101 of 200 votes, and every franc already spent makes the next yes harder.</p>
  <p class="note">Trust <b>${ST.trust}</b> / 100 · World mood <b>${esc(MOOD(t))}</b> · The members remember: ${esc(stMemory())}</p>
  ${secs
    .map(
      sc =>
        `<h3>${sc}</h3><div class="cat">${CAT.filter(it => it.sec === sc)
          .map(card)
          .join('')}</div>`,
    )
    .join('')}
  <div class="btnrow"><button class="big" id="stBack">Back to the morning brief</button></div>`,
    true,
  );
  $('#stBack').onclick = storyBrief;
  document.querySelectorAll('[data-bill]').forEach(
    b =>
      (b.onclick = () => {
        sfx.click();
        storyBill(b.dataset.bill);
      }),
  );
}
function storyBill(id, target, arg) {
  const it = CAT.find(x => x.id === id),
    D = stDebate() && stDebate().id === id ? stDebate() : null,
    tg = D ? null : stTargets(it);
  if (D) {
    target = D.target;
    arg = D.arg;
  } else if (tg && tg.length && !tg.some(x => x[0] === target)) target = tg[0][0];
  const phase = !D ? 'pick' : D.voted ? 'done' : D.withdrawn ? 'gone' : 'debated';
  const P =
    phase === 'done'
      ? {
          yes: D.yes,
          no: D.no,
          pass: D.ok,
          rows: BLOCS.map(b => ({ ...b, yes: (D.rows.find(r => r.id === b.id) || {}).yes })),
        }
      : stProj(it, target, phase === 'pick' ? null : arg);
  const est = Math.round(P.yes / 5) * 5,
    mood = MOODC(P.yes);
  const blocRows = (
    phase === 'done'
      ? P.rows.map(b => ({ ...b, why: (D.rows.find(r => r.id === b.id) || {}).why || [], no: b.seats - b.yes }))
      : P.rows
  )
    .map(b => {
      const st = BLOCMOOD(b.exp);
      return `<li><i style="background:${b.col}"></i><div><div class="bl"><b>${esc(b.name)}</b><span>${phase === 'done' ? `${b.yes} yes · ${b.no} no` : `${b.seats} seats · <em class="st ${st[1]}">${st[0]}</em>`}</span></div>
    ${phase === 'done' ? `<div class="bbar"><span style="width:${(b.yes / b.seats) * 100}%;background:${b.col}"></span></div>` : ''}${b.why.length ? `<small>${b.why.map(([s, w]) => `<em class="${s === '+' ? 'up' : 'dn'}">${s}</em> ${esc(w)}`).join(' · ')}</small>` : ''}</div></li>`;
    })
    .join('');
  const tally =
    phase === 'done'
      ? `<b>${P.yes}</b><span>of 200 voted yes</span><em class="${P.pass ? 'ok' : 'no'}">${P.pass ? `Approved — delivery on day ${ST.day + it.days}` : 'Rejected — trust −4'}</em>`
      : phase === 'debated'
        ? `<b>≈${est}</b><span>rough count</span><em class="${mood[1] === 'g' ? 'ok' : mood[1] === 'b' ? 'no' : 'mid'}">${mood[0]}</em>`
        : phase === 'gone'
          ? `<b>—</b><span>withdrawn today</span>`
          : `<b>?</b><span>make your case first</span><em class="${mood[1] === 'g' ? 'ok' : mood[1] === 'b' ? 'no' : 'mid'}">Mood: ${mood[0].toLowerCase()}</em>`;
  stShow(
    `<p class="note">Story · Day ${ST.day} · National Council</p><h2>${esc(it.name)}</h2>
  <p>${esc(it.desc)} CHF ${it.cost} million, delivered ${it.days} day${it.days > 1 ? 's' : ''} after a yes.</p>
  ${tg && tg.length ? `<label class="billtg">Where<select id="billTg">${tg.map(([v, l]) => `<option value="${v}" ${v === target ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>` : D && D.where ? `<p class="note">Where: ${esc(D.where)}</p>` : ''}
  <div class="bill"><div class="hemiw">${hemiSVG(phase === 'done' ? P.rows : P.rows.map(r => ({ ...r, yes: undefined })), phase === 'done')}<div class="tally">${tally}</div></div>
    <ul class="blocs">${blocRows}</ul></div>
  ${
    phase === 'pick'
      ? `<h3>Your argument</h3><p class="note">You present it once. Read the blocs: an argument that does not fit the moment can turn members against you.</p><div class="args">${ARGS.map(a => `<label class="arg${a.id === arg ? ' on' : ''}"><input type="radio" name="arg" value="${a.id}" ${a.id === arg ? 'checked' : ''}><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></label>`).join('')}</div>`
      : phase === 'debated'
        ? `<p class="note">You argued: <b>${esc(ARGS.find(a => a.id === arg).name)}</b>. The count is rough — on the day, a few members can still change their minds. A defeat costs 4 trust; withdrawing costs nothing.</p>`
        : ''
  }
  <div class="btnrow">${
    phase === 'pick'
      ? `<button class="big" id="billPresent" ${arg ? '' : 'disabled'}>Present the argument</button><button class="big sec" id="billParl">Back to parliament</button>`
      : phase === 'debated'
        ? `<button class="big" id="billVote">Put it to the vote</button><button class="big sec" id="billWd">Withdraw — try again tomorrow</button>`
        : `<button class="big" id="billBack">Back to the morning brief</button><button class="big sec" id="billParl">Parliament</button>`
  }</div>`,
    true,
  );
  if ($('#billParl')) $('#billParl').onclick = storyParl;
  if ($('#billBack')) $('#billBack').onclick = storyBrief;
  if (phase === 'done') {
    if (D.fresh) {
      D.fresh = false;
      (P.pass ? sfx.granted : sfx.denied)();
    }
    return;
  }
  if (phase === 'pick') {
    if ($('#billTg')) $('#billTg').onchange = e => storyBill(id, e.target.value, arg);
    document.querySelectorAll('.args input').forEach(
      r =>
        (r.onchange = () => {
          sfx.click();
          storyBill(id, target, r.value);
        }),
    );
    $('#billPresent').onclick = () => {
      if (stPresent(id, target, arg)) {
        sfx.click();
        storyBill(id);
      }
    };
    return;
  }
  if (phase === 'debated') {
    $('#billVote').onclick = () => {
      const r = stVote();
      if (r) {
        stDebate().fresh = true;
        storyBill(id);
      }
    };
    $('#billWd').onclick = () => {
      stWithdraw();
      storyBrief();
    };
  }
}
function storyDayEnd(relieved) {
  if (!G.story || !ST) return;
  if (!S.shiftSaved) careerShift();
  if (relieved === true) {
    S.modal = true;
    stShow(`<p class="note">Story · Day ${ST.day}</p><h2>Relieved of duty</h2><p>Bern has lost confidence in your judgement: trust fell to zero, and the Chief of the Armed Forces has replaced you.</p>
    <div class="btnrow"><button class="big" id="stRetry">Try day ${ST.day} again</button><button class="big sec" id="stNewS">Start a new story</button><button class="ghost" id="stMenu">Menu</button></div>`);
    $('#stRetry').onclick = () => {
      ST = JSON.parse(JSON.stringify(ST.dayStart));
      ST.dayStart = stSnap();
      stSave();
      storyBrief();
    };
    $('#stNewS').onclick = () => {
      stNew();
      storyBrief();
    };
    $('#stMenu').onclick = storyMenu;
    return;
  }
  const d = ST.day,
    res = S.results.filter(r => r.kind !== 'live' && r.code !== 'live'),
    t0 = ST.dayTrust0,
    t1 = Math.round(S.trust),
    early = ST.dayDone < ST.plan.quota;
  ST.trust = t1;
  ST.total += S.score;
  ST.hist.push({ day: d, score: S.score, trust: t1, cases: ST.dayDone });
  ST.shock *= 0.6;
  {
    const R = stRec();
    for (const k in R) R[k] = Math.round(R[k] * 0.6 * 10) / 10;
  }
  ST.inDay = false;
  const final = d === 15 && !ST.ended;
  if (final) {
    const bad = res.filter(r => ['reached', 'shotAfter', 'shotInnocent'].includes(r.code)).length;
    ST.ending = bad === 0 && t1 >= 50 ? 'A' : bad === 0 ? 'B' : bad === 1 ? 'C' : 'D';
    ST.ended = true;
  }
  ST.day++;
  ST.got = stDeliver();
  stPlanDay();
  ST.dayStart = stSnap();
  stSave();
  const nt = stTension();
  stShow(`<p class="note">Story · End of day ${d}${early ? ' · ended early' : ''}</p><h2>${S.score >= 300 ? 'A strong day' : S.score >= 120 ? 'A good day' : S.score >= 0 ? 'A mixed day' : 'A bad day'}</h2><p class="pts ${S.score < 0 ? 'neg' : 'pos'}">${S.score}</p>
  <p class="note">Trust: ${t0} → <b>${t1}</b> · Story score: <b>${ST.total}</b></p>
  ${S.results.length ? `<h3>Today</h3><ol class="tl">${S.results.map(r => `<li><b>${esc(r.cs)}</b> — ${esc(r.title)} (${r.pts > 0 ? '+' : ''}${r.pts})</li>`).join('')}</ol>` : ''}
  ${trustSummary()}
  ${final ? '' : `<h3>Tomorrow</h3><p>World mood: <b>${esc(MOOD(nt))}</b>${nt > ST.plan.tension ? '' : ''}. ${ST.got.length ? `Arriving overnight: ${esc(ST.got.join('; '))}.` : ST.orders.length ? `Still on order: ${esc(ST.orders.map(o => o.name).join(', '))}.` : 'Nothing on order — tomorrow, think about asking parliament.'}</p>`}

  <div class="btnrow"><button class="big" id="stNext">${final ? 'Read the ending' : `Day ${ST.day}: morning brief`}</button><button class="ghost" id="stMenu">Menu</button></div>`);
  $('#stNext').onclick = final ? storyEnding : storyBrief;
  $('#stMenu').onclick = storyMenu;
}
