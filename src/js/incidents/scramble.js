/* ---------- scramble ---------- */
const DASH = (sup, p) => {
  const T = fType(p);
  return sup ? T.sup : T.dash;
};
function interceptEta(from, a, delay, spd) {
  const s = spd / 3600,
    v = a.gs / 3600,
    hx = Math.sin(a.hdg * D2R),
    hy = Math.cos(a.hdg * D2R);
  for (let T = Math.max(0, delay); T < delay + 3600; T += 4) {
    const px = a.x + v * T * hx,
      py = a.y + v * T * hy;
    if (Math.hypot(px - from.x, py - from.y) <= s * (T - delay) + 2) return T;
  }
  return delay + 3600;
}
let scrSel = 0;
function pairOptions(I) {
  const out = [];
  // a pair working another open contact can be pulled off it — that case is then left without fighters
  const other = f => {
    const J = (f.state === 'dash' || f.state === 'escort') && !f.after && incOf(f.tgt);
    return J && J !== I ? J : null;
  };
  const airs = S.fighters.filter(
    f =>
      (f.state === 'rtb' || f.state === 'cap' || f.after || (f.task && f.state !== 'launch') || other(f)) &&
      !f.gone &&
      !f.bingo &&
      armsLeft(f.pair) > 0,
  );
  const sup = $('#supSonic').checked;
  for (const air of airs)
    out.push({
      kind: 'air',
      f: air,
      pair: air.pair,
      pull: !!other(air),
      eta: interceptEta(air, I.ac, 0, DASH(sup, air.pair)),
      meta: other(air)
        ? `${air.state === 'escort' ? 'Alongside' : 'On the way to'} ${other(air).ac.hidden ? 'an unknown track' : other(air).ac.cs} (another contact) · fuel ${Math.round(air.fuel)}% · missiles ${armsTxt(air.pair)} · pull them off — that case loses its fighters`
        : air.task
          ? `On a live mission · fuel ${Math.round(air.fuel)}% · missiles ${armsTxt(air.pair)} · abandon it and re-task`
          : air.after
            ? `Escorting ${air.tgt ? air.tgt.cs : 'an aircraft'} after a closed case · fuel ${Math.round(air.fuel)}% · missiles ${armsTxt(air.pair)} · re-task`
            : air.state === 'cap'
              ? `On combat air patrol, ${nearTown(air)} · fuel ${Math.round(air.fuel)}% · missiles ${armsTxt(air.pair)} · commit`
              : `Airborne, returning to ${air.pair.base.name} · fuel ${Math.round(air.fuel)}% · missiles ${armsTxt(air.pair)} · re-task`,
    });
  for (const p of PAIRS) {
    if (airs.some(f => f.pair === p)) continue;
    const ok = p.state === 'ready';
    out.push({
      kind: 'base',
      pair: p,
      ok,
      eta: interceptEta(p.base, I.ac, p.delay, DASH(sup, p)),
      meta: `${p.base.name} · runway ${p.base.rwy} · ${p.tails}<br>${ok ? `${p.role} · missiles ${armsTxt(p)}` : p.state === 'turn' ? `${p.rearm ? 'Rearming and refuelling' : 'Refuelling'} — ready in ${mmss(p.readyAt - S.t)}` : 'Committed'}`,
    });
  }
  return out;
}
function openScramble() {
  const I = I_();
  if (!I || (I.scr && !I.pulled) || settledCode(I)) return;
  const a = I.ac;
  const opts = pairOptions(I);
  scrSel = opts.findIndex(o => o.kind === 'air' || o.ok);
  if (scrSel < 0) {
    log('ops', 'Operations', 'No pair available right now.', true);
    return;
  }
  // the quickest pair is picked for you — but never one that would have to leave another contact
  const free = o => (o.kind === 'air' || o.ok) && !o.pull;
  if (opts.some(free)) scrSel = opts.findIndex(free);
  scrSel = opts.reduce((m, o, i) => ((free(o) || (o.pull && !free(opts[m]))) && o.eta < opts[m].eta ? i : m), scrSel);
  $('#scrTgt').innerHTML =
    `<small>Target</small>${esc(a.hidden ? 'UNKNOWN TRACK' : a.cs)} · ${esc(flTxt(a.alt))} · HDG ${h3(a.hdg)} · ${Math.round(a.gs)} KT${a.sqk === '7500' || a.sqk === '7600' ? ' · SQK ' + a.sqk : ''}`;
  $('#scrPairs').innerHTML = opts
    .map(
      (o, i) =>
        `<label class="pairc${o.kind === 'air' || o.ok ? '' : ' off'}"><input type="radio" name="pr" value="${i}" ${i === scrSel ? 'checked' : ''} ${o.kind === 'air' || o.ok ? '' : 'disabled'}><div><b>${esc(o.pair.cs)}</b><div class="meta">2 × ${esc(fType(o.pair).name)} · ${o.meta}</div></div><div class="eta">${mmss(o.eta)}<small>to intercept</small></div></label>`,
    )
    .join('');
  const mark = () => {
    document.querySelectorAll('#scrPairs .pairc').forEach((l, i) => l.classList.toggle('on', i === scrSel));
    $('#scrLoad').textContent = fType(opts[scrSel].pair).load;
  };
  mark();
  $('#scrPairs').onchange = e => {
    scrSel = +e.target.value;
    mark();
    sfx.click();
  };
  $('#scr')._opts = opts;
  const wasOpen = !$('#scr').hidden;
  $('#scr').hidden = false;
  if (!wasOpen) {
    sfx.click();
    $('#holdBtn').focus();
  }
}
let holdT = 0,
  holdStart = 0;
function holdTick() {
  const p = Math.min(1, (performance.now() - holdStart) / 900);
  $('#holdFill').style.width = p * 100 + '%';
  if (p >= 1) {
    holdEnd(true);
    return;
  }
  holdT = requestAnimationFrame(holdTick);
}
function holdEnd(done) {
  cancelAnimationFrame(holdT);
  holdT = 0;
  $('#holdFill').style.width = '0';
  if (done) doScramble();
}
$('#holdBtn').addEventListener('pointerdown', e => {
  e.preventDefault();
  holdStart = performance.now();
  sfx.click();
  holdT = requestAnimationFrame(holdTick);
});
for (const ev of ['pointerup', 'pointerleave', 'pointercancel'])
  $('#holdBtn').addEventListener(ev, () => {
    if (holdT) holdEnd(false);
  });
$('#holdBtn').addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    doScramble();
  }
});
$('#scrCancel').onclick = () => {
  $('#scr').hidden = true;
};
$('#supSonic').onchange = () => {
  if (!$('#scr').hidden) {
    const keep = scrSel;
    openScramble();
    const o = $('#scr')._opts;
    if (o && o[keep] && (o[keep].kind === 'air' || o[keep].ok)) {
      scrSel = keep;
      document.querySelectorAll('#scrPairs .pairc').forEach((l, i) => {
        l.classList.toggle('on', i === keep);
        l.querySelector('input').checked = i === keep;
      });
    }
  }
};
function doScramble() {
  const I = I_();
  $('#scr').hidden = true;
  if (!I || (I.scr && !I.pulled)) return;
  const o = $('#scr')._opts && $('#scr')._opts[scrSel];
  if (!o) return;
  const sup = $('#supSonic').checked;
  const a = I.ac;
  if (!I.scr) I.scrBeforeGuard = !I.guard;
  I.scr = 1;
  I.pulled = false;
  I.winch = false;
  I.pair = o.pair;
  engage();
  const vec = h3(brg(o.kind === 'air' ? o.f : o.pair.base, a)),
    ang = Math.max(10, Math.round(a.alt / 1000));
  const night = hourNow() >= 22 || hourNow() < 6;
  trust(-2, 'Scramble: jets cost money and noise');
  if (sup) trust(-1, 'Supersonic dash');
  if (night && o.kind !== 'air') {
    trust(
      -2,
      'Jets woke people up at night',
      S.nightNews ? null : `Fighter jets wake residents around ${o.pair.base.name}`,
    );
    S.nightNews = true;
  }
  if (o.kind === 'air') {
    const f = o.f;
    if (f.after) {
      f.after = false;
      log('ops', 'Operations', `${f.pair.cs} leaves its escort — needed elsewhere.`, true);
    }
    const J = incOf(f.tgt);
    if (J && J !== I && !f.after) {
      J.f = null;
      J.pulled = true;
      J.shadow = false;
      log(
        'ops',
        'Operations',
        `${f.pair.cs} pulled off ${J.ac.hidden ? 'the unknown track' : J.ac.cs} — needed elsewhere.`,
        true,
      );
      withInc(J, () =>
        act(`${f.pair.cs} was pulled off this contact and sent to ${a.hidden ? 'another track' : a.cs}.`),
      );
    }
    if (f.task) {
      f.task = false;
      log('ops', 'Operations', 'Live mission abandoned — the pair is needed elsewhere.', true);
      if (S.card && S.card.kind === 'live') closeCard();
    }
    f.tgt = a;
    f.state = 'dash';
    f.sup = sup;
    f.d0 = null;
    f.cap = f.capUntil ? null : f.cap;
    f.capUntil = 0;
    f.pair.state = 'busy';
    I.f = f;
    flash();
    xmit(
      a,
      'Operations',
      f.cap
        ? `${f.pair.cs}, commit! Vector ${vec}, angels ${ang}, ${sup ? 'gate' : 'buster'}. Target ${a.hidden ? 'unknown track' : a.cs}.`
        : `${f.pair.cs}, re-tasked. Vector ${vec}, angels ${ang}, ${sup ? 'gate' : 'buster'}. Target ${a.hidden ? 'unknown track' : a.cs}.`,
      'aoc',
      { ops: true },
    );
    later(3, () => {
      if (!f.gone) mil(f, `${f.pair.cs}, committing, heading ${vec}.`);
    });
    act(`Re-tasked ${f.pair.cs}, already airborne${sup ? ', supersonic authorized' : ''}.`);
    sfx.horn();
    buildInc();
    return;
  }
  const p = o.pair;
  p.state = 'busy';
  const f = {
    isF: true,
    pair: p,
    x: p.base.x,
    y: p.base.y,
    alt: p.base.elev,
    gs: 0,
    hdg: brg(p.base, a),
    state: 'launch',
    t0: S.t,
    launchAt: S.t + p.delay,
    tgt: a,
    trail: [],
    fuel: 100,
    sup,
    booms: new Set(),
  };
  const cs = p.cs;
  f.stages = [
    { at: 0.12, fn: () => sfx.horn() },
    { at: 0.4, fn: () => sfx.spool() },
    {
      at: 1 - 12 / p.delay,
      fn: () => {
        sfx.jet();
        setTimeout(() => sfx.jet(), 1400);
      },
    },
  ];
  S.fighters.push(f);
  I.f = f;
  camShow('launch', f);
  flash();
  xmit(a, 'Operations', `${cs}, scramble, scramble! Vector ${vec}, angels ${ang}, ${sup ? 'gate' : 'buster'}.`, 'aoc', {
    ops: true,
  });
  act(`Scrambled ${cs} from ${p.base.name}${sup ? ', supersonic authorized' : ''}.`);
  sfx.horn();
  buildInc();
}
