// the radio window: guard calls and the whole radio history of the selected aircraft
const hasRadio = a => a && !a.gone && !a.isF && !a.prim && a.kind !== 'bal';
function placeRadio() {
  const w = $('#rwin');
  if (innerWidth <= 900) {
    document.documentElement.style.setProperty('--band', bandTop() + 'px');
    w.style.left = w.style.top = w.style.bottom = '';
  }
}
function openRadio() {
  const a = S.sel;
  if (!hasRadio(a)) return;
  S.rwin = true;
  $('#rwin').hidden = false;
  placeRadio();
  renderRwin();
  renderRadio();
  renderAcComms(true);
  $('#bRadio') && $('#bRadio').classList.remove('new');
}
function closeRadio() {
  S.rwin = false;
  $('#rwin').hidden = true;
}
function renderRwin() {
  const a = S.sel;
  if (!S.rwin) return;
  if (!hasRadio(a)) {
    closeRadio();
    return;
  }
  $('#rwTitle').textContent = a.hidden ? 'Unknown track' : a.cs;
  $('#rwSub').textContent = a.tel && a.tel !== a.cs ? `“${a.tel}” · guard 121.500` : 'Guard 121.500';
}
function renderRbar() {
  const a = S.sel,
    el = $('#rbar');
  if (!hasRadio(a)) {
    el.innerHTML = '';
    return;
  }
  const n = (a.comms || []).length;
  el.innerHTML = `<button id="bRadio" title="Key: R"><span class="rlamp"></span>Radio — guard calls and history<small>${n} call${n === 1 ? '' : 's'}</small></button>`;
  $('#bRadio').onclick = () => (S.rwin ? closeRadio() : openRadio());
}
function select(o) {
  S.sel = o;
  if (o) S.zsel = null;
  if (o) sfx.click();
  // picking a contact's track brings that case onto the panel
  const J = incOf(o);
  if (J) focusInc(J);
  const I = I_();
  if (I && o === I.ac && !I.noticed) {
    I.noticed = true;
    I.noticedAt = S.t;
    act('You opened the track.');
  }
  renderTrack();
  renderRbar();
  renderRadio();
  renderAcComms(true);
  if (S.rwin) {
    hasRadio(o) ? renderRwin() : closeRadio();
  }
  buildInc();
  if (o && !S.tut) requestAnimationFrame(() => phoneReveal($('#selCard')));
}
function centerOn(o) {
  S.view.x = o.x;
  S.view.y = o.y;
}
const STAGES = ['Alert', 'Crews', 'Engines', 'Taxi', 'Take-off', 'En route', 'Intercept'];
function qraState(f, a) {
  let idx, frac;
  if (f.state === 'launch') {
    frac = ((S.t - f.t0) / f.pair.delay) * 0.5;
    idx = stageIdx(f);
  } else if (f.state === 'dash') {
    idx = 5;
    const d0 = f.d0 || (f.d0 = dist(f, a) + 0.1);
    frac = 0.5 + 0.45 * clamp(1 - dist(f, a) / d0, 0, 1);
  } else if (f.state === 'escort') {
    idx = 7;
    frac = 1;
  } else {
    idx = 8;
    frac = 1;
  }
  const closure = f.state === 'dash' ? Math.round(f.gs - a.gs * Math.cos((a.hdg - brg(f, a)) * D2R)) : 0;
  const eta =
    f.state === 'launch'
      ? interceptEta(f.pair.base, a, f.launchAt - S.t, DASH(f.sup, f.pair))
      : f.state === 'dash'
        ? interceptEta(f, a, 0, Math.max(f.gs, 300))
        : 0;
  return { idx, frac, closure, eta };
}
// one tab per known open contact, so you can see them all and switch between them
let tabSig = '';
function tabState(I) {
  const f = I.f,
    th = !settledCode(I) && !I.bombed ? threatInfo(I) : null;
  if (settledCode(I)) return ['ok', 'solved — close it', ''];
  if (th && th.z !== CTR) return ['bad', `→ ${th.z.short} ${mmss(th.eta)}`, 'hot'];
  if (I.bombed) return ['bad', 'bombs fell — escaping', 'hot'];
  if (f && f.state === 'escort') return ['run', 'fighters alongside', ''];
  if (f && (f.state === 'dash' || f.state === 'launch')) return ['run', 'fighters on the way', ''];
  if (!I.noticed) return ['bad', 'not opened yet', 'hot'];
  return ['', 'open', ''];
}
function renderTabs() {
  const el = $('#tabs');
  if (!el) return;
  const L = openIncs().filter(I => I.noticed || I.engaged || I.calledAt);
  if (L.length < 2 || S.tut) {
    el.hidden = true;
    tabSig = '';
    return;
  }
  el.hidden = false;
  const sig = L.map(I => `${I.ac.id}${I === S.focus ? '*' : ''}`).join() + '|' + (S.sel && S.sel.id);
  if (sig !== tabSig) {
    tabSig = sig;
    el.innerHTML = L.map(
      (I, i) =>
        `<button class="ctab${I === S.focus && S.sel === I.ac ? ' on' : ''}" data-c="${i}"><span class="dot"></span><b>${esc(I.ac.hidden ? 'Unknown track' : I.ac.cs)}</b><small></small></button>`,
    ).join('');
    for (const b of el.querySelectorAll('.ctab'))
      b.onclick = () => {
        const I = L[+b.dataset.c];
        if (I && !I.done && !I.ac.gone) {
          select(I.ac);
          centerOn(I.ac);
        }
      };
  }
  // the status lines change every second: update them in place so a click is never lost
  el.querySelectorAll('.ctab').forEach((b, i) => {
    const I = L[i],
      [dot, txt, cls] = tabState(I);
    b.querySelector('.dot').className = `dot ${dot}`;
    b.querySelector('b').textContent = I.ac.hidden ? 'Unknown track' : I.ac.cs;
    const s = b.querySelector('small');
    s.textContent = txt;
    s.className = cls;
  });
}
function buildInc() {
  renderTabs();
  const I = S.focus,
    box = $('#incBody');
  const show = I && !I.done && S.sel === I.ac;
  $('#selCard').classList.toggle('on', !!show);
  if (!show) {
    box.innerHTML = '';
    return;
  }
  const a = I.ac,
    f = I.f;
  const anyPair =
    PAIRS.some(p => p.state === 'ready') ||
    S.fighters.some(x => (x.state === 'rtb' || x.state === 'cap') && !x.gone && !x.bingo);
  const dot = c => `<span class="dot ${c}"></span>`;
  const g = inGbad(a);
  const authMiss = authChecks(I)
      .filter(c => !c[0])
      .map(c => c[1].toLowerCase()),
    aWho = authShort(I);
  const authSt =
    I.auth === 'pending'
      ? `Asking the ${aWho} for a decision…`
      : I.auth === 'granted'
        ? isEnemy(I.kind)
          ? 'Granted — engage'
          : 'Granted — use of force as a last resort'
        : I.auth === 'denied'
          ? authMiss.length
            ? `Denied. Still needed: ${authMiss.join('; ')}`
            : 'Denied earlier — everything needed is there now. Ask again'
          : I.brief === 'busy'
            ? `Briefing the ${aWho}…`
            : I.brief === 'done'
              ? authMiss.length
                ? `${aWho} on the line. Still needed: ${authMiss.join('; ')}`
                : `${aWho} on the line. Everything needed is there — you can ask now`
              : (I.kind === 'enemyProbe'
                  ? 'Needs a warning, an identification and a hostile act'
                  : I.kind === 'enemyRecon'
                    ? 'Needs an identification inside Swiss airspace'
                    : I.kind === 'enemyStrike'
                      ? 'Needs a warning on 121.5, an identification and a target'
                      : 'Needs: radio attempt, intercept, signals and flares ignored, and a threat') +
                '. Brief early so the decision comes fast — it only costs trust (−2) if the case turns out harmless';
  const lockT = S.tut && I.auth !== 'granted',
    sdNow = I.auth !== 'granted' && imminent(I),
    fireF = f && f.state === 'escort' && !I.fired && !lockT && armsLeft(f.pair) > 0,
    fireG = g && !I.fired && !lockT,
    posT = `${f && f.state === 'escort' ? 'Fighters in position' : 'Fighters not in position'} · ${g ? `within ${g.name} range` : GBAD.length ? 'outside ground air defence range (or too high)' : 'no ground air defence'}`;
  const sc = settledCode(I),
    prog =
      !sc && (I.talked || (I.kind === 'hijackNeg' && I.flr === 2))
        ? `Complying: they agreed to land at ${a.apt ? a.apt.name : 'an airport'}. The hijackers are still on board — keep your fighters alongside until it lands.`
        : !sc && I.feint && !I.feintDone
          ? `It rocked wings and is turning toward ${I.feintTo.name}. Keep your fighters alongside and watch where it really goes.`
          : '';
  // the hijackers' demand: fall back (no signals or flares from three miles) or stay (they may hurt passengers)
  const dem =
    I.demand === 'open'
      ? `<li>${dot('bad')}<div class="two"><button class="act" data-dem="back">Fall back to three miles</button><button class="act" data-dem="stay">Stay alongside</button></div><div class="st">The hijackers demand that your fighters move away. From three miles there are no signals or flares.</div></li>`
      : I.demand === 'back'
        ? `<li>${dot('run')}<button class="act" data-dem="close">Close in again</button><div class="st">Your pair is holding back at three miles: no signals or flares from there.</div></li>`
        : '';
  const advs = (I.advice || []).slice(-2),
    invs = invOptions(I),
    canTalk = TALK_KINDS.includes(I.kind) && I.heard && I.heard.length && (I.talkN || 0) < 5 && !I.talked;
  const evz = evacTargetOf(I),
    evOn = evz && S.evac && S.evac[evKey(evz.z)];
  box.innerHTML = `<p id="threat"></p>${evz ? `<div class="evinc">${evOn ? `<span>${esc(evz.z.short)}: ${evOn.prog >= 1 ? 'evacuated' : 'evacuating'}</span>` : `<button class="act red ${S.evArm === evKey(evz.z) ? 'arm' : ''}" id="bEvacI">${S.evArm === evKey(evz.z) ? `Confirm: evacuate ${esc(evz.z.short)}` : `Evacuate ${esc(evz.z.short)}…`}</button>`}</div>` : ''}${advs.length ? `<div id="adv">${advs.map(v => `<p><b>${esc(v.who)}:</b> ${esc(v.txt)}</p>`).join('')}</div>` : ''}
  <ol class="ladder">
   <li>${dot('bad')}<div class="act" style="background:none;border-style:dashed;font-weight:500">${esc(alertLine(I))}</div></li>
   ${sc ? `<li>${dot('ok')}<div class="solved"><b>Solved.</b> ${esc(settledWhy(I))} You can close the case now — or it closes by itself.</div></li>   <li class="horow">${dot(I.handed || I.hoBusy ? 'run' : '')}<div class="two"><button class="act ho" id="bHo" title="Key: B" ${I.hoBusy || I.handed || I.stood || sc ? 'disabled' : ''}>Brief and hand over…</button><button class="act ho ${sc ? 'close' : I.sdArm ? 'arm' : ''}" id="bSd" title="Key: D" ${!sc && (I.hoBusy || I.handed || I.stood || I.pending) ? 'disabled' : ''}>${sc ? 'Close the case ✓' : I.sdArm ? 'Confirm: stand down' : 'Stand down — no threat'}</button></div><div class="st">${sc ? 'Solved — closing it costs nothing' : I.handed ? `Handed over to ${esc(I.handed.to.unit)}` : I.stood ? 'Stood down' : I.hoBusy ? 'On the phone…' : I.sdArm ? 'Click again to confirm. If it is still a threat, this costs points and trust.' : 'Not a threat? Hand it over, or stand down if it is a false alarm'}</div></li>` : prog ? `<li>${dot('run')}<div class="going">${esc(prog)}</div></li>` : ''}
   <li class="stg"><span>Find out</span></li>
   <li>${dot(I.guard ? 'ok' : '')}<button class="act" id="bGuard" title="Key: G" ${I.pending || I.guardTries >= 3 || sc ? 'disabled' : ''}>Try contact on Guard 121.5${I.guardTries ? ' (again)' : ''}</button><div class="st">${I.guard ? `Called ${I.guardTries}× — more calls in the radio window` : ''}${
     I.guard
       ? (() => {
           const L = (a.comms || [])
             .filter(e => e.t >= (I.firstGuard || 0) && !/Air Force|Operations|Swiss Radar/.test(e.who))
             .slice(-1)[0];
           return L ? `<span class="lastrx">${esc(L.who === '—' ? L.txt : `${L.who}: ${L.txt}`)}</span>` : '';
         })()
       : ''
   }</div></li>
   ${
     canTalk
       ? `<li>${dot(I.talkBusy ? 'run' : I.talked ? 'ok' : '')}<div class="talkg">${talkOpts(I)
           .map(
             ([k, l]) =>
               `<button class="act" data-talk="${k}" ${I.talkBusy || I.pending || sc ? 'disabled' : ''}>${esc(l)}</button>`,
           )
           .join(
             '',
           )}</div><div class="st">${I.talkBusy ? 'Waiting for an answer…' : 'Talk to them on 121.5'}</div></li>`
       : ''
   }
   ${
     invs.length
       ? `<li>${dot(I.invBusy ? 'run' : I.inv && Object.keys(I.inv).length ? 'ok' : '')}<div class="invg">${invs.map(id => `<button class="act" data-inv="${id}" ${I.invBusy || (I.inv && I.inv[id]) || sc ? 'disabled' : ''}>${esc(INV[id][0])}</button>`).join('')}</div>
     <div class="invres">${I.invBusy ? `<p>${esc(INV[I.invBusy][0])}…</p>` : ''}${
       I.inv
         ? Object.values(I.inv)
             .map(v => `<p><b>${esc(v.who)}:</b> ${esc(v.txt)}</p>`)
             .join('')
         : ''
     }</div></li>`
       : ''
   }
   <li>${dot(I.hint ? 'ok' : '')}${I.hint ? `<div class="act" style="background:none;font-weight:500;line-height:1.35">Analyst: ${esc(HINTS[I.kind])}</div>` : `<button class="act hintb" id="bHint" title="Key: H" ${sc ? 'disabled' : ''}>Stuck? Ask the duty analyst for a hint (−10)</button>`}</li>
   <li class="stg"><span>Get eyes on it</span></li>${dem}
   <li>${dot(I.scr ? (I.icpt ? 'ok' : 'run') : '')}${f ? `<div class="qra" id="qra"></div>` : `<button class="act mil" id="bScr" title="Key: S" ${anyPair && !sc ? '' : 'disabled'}>Scramble fighters…</button>`}<div class="st">${f ? '' : I.pulled ? (I.winch ? 'Your pair ran out of missiles and went home to rearm. ' : 'Your pair was pulled off to another contact. ') : ''}${f ? '' : anyPair ? 'Opens the scramble order' : 'No pair ready — back on alert soon'}</div></li>
   <li>${dot(I.sig === 2 ? 'ok' : I.sig === -1 ? 'bad' : I.sig ? 'run' : '')}<button class="act" id="bSig" title="Key: W" ${!I.icpt || I.sig || I.pending || !f || f.state !== 'escort' || f.far ? 'disabled' : ''}>Intercept signals: rock wings, “follow me”</button><div class="st">${!I.icpt || !f || (f.state !== 'escort' && !I.sig) ? 'Needs fighters alongside' : I.sig === 2 ? 'Complying' : I.sig === -1 ? 'Ignored' : ''}</div></li>
   <li>${dot(I.flr === 2 ? 'ok' : I.flr === -1 ? 'bad' : I.flr ? 'run' : '')}<button class="act" id="bFlr" title="Key: F" ${I.sig !== -1 || I.flr || I.pending || !f || f.state !== 'escort' || f.far ? 'disabled' : ''}>Fire warning flares</button><div class="st">${I.sig !== -1 && !I.flr ? 'Only after signals are ignored' : I.flr === 2 ? 'Complying' : I.flr === -1 ? 'Ignored' : ''}</div></li>
   <li class="stg force"><span>Use of force (last resort)</span></li>
   <li>${dot(I.auth === 'granted' ? 'ok' : I.auth === 'denied' ? 'bad' : I.auth === 'pending' || I.brief === 'busy' ? 'run' : I.brief === 'done' ? 'ok' : '')}<div class="two"><button class="act" id="bBrief" title="Key: A" ${I.brief || sc ? 'disabled' : ''}>${I.brief === 'done' ? `${aWho} briefed ✓` : I.brief === 'busy' ? 'Briefing…' : `Brief the ${aWho}`}</button><button class="act" id="bAuth" title="Key: A (after the brief)" ${I.brief !== 'done' || I.auth === 'pending' || I.auth === 'granted' ? 'disabled' : ''}>Request permission to use force</button></div><div class="st">${esc(authSt)}</div></li>
   <li>${dot(I.fired ? 'bad' : sdNow ? 'run' : '')}<div class="two"><button class="act red ${I.armed === 'f' ? 'arm' : ''}" id="bFireF" ${fireF ? '' : 'disabled'}>${I.armed === 'f' ? (I.auth === 'granted' ? 'Confirm: fire' : 'Confirm: fire without permission') : f && !armsLeft(f.pair) ? 'Winchester — no missiles' : `Give order to fire${f ? ` · ${armsLeft(f.pair)} left` : ''}`}</button><button class="act red ${I.armed === 'g' ? 'arm' : ''}" id="bFireG" ${fireG ? '' : 'disabled'}>${I.armed === 'g' ? (I.auth === 'granted' ? 'Confirm: launch' : 'Confirm: launch without permission') : 'Fire ground-to-air missile'}</button></div>
     <div class="st${sdNow && !I.fired ? ' sd' : ''}">${I.fired ? (I.unauth ? (I.selfDef ? 'Weapon released in self-defence' : 'Weapon released without permission') : 'Weapon released') : f && !armsLeft(f.pair) ? `<b>Winchester:</b> ${esc(f.pair.cs)} has fired all its missiles and must rearm. Use ground air defence or send another pair.` : lockT ? 'Locked until authorization is granted' : I.auth === 'granted' ? posT : sdNow ? `<b>Imminent attack:</b> ground air defence and fighters may fire in self-defence — no penalty if it is a real attacker, a heavy one if it is not. ${posT}` : `No permission yet — you can still fire. Small penalty if it was a real threat, a heavy one if it was not. ${posT}`}</div></li>
   ${
     sc
       ? ''
       : `<li class="stg"><span>Not a threat?</span></li>
   <li class="horow">${dot(I.handed || I.hoBusy ? 'run' : '')}<div class="two"><button class="act ho" id="bHo" title="Key: B" ${I.hoBusy || I.handed || I.stood || sc ? 'disabled' : ''}>Brief and hand over…</button><button class="act ho ${sc ? 'close' : I.sdArm ? 'arm' : ''}" id="bSd" title="Key: D" ${!sc && (I.hoBusy || I.handed || I.stood || I.pending) ? 'disabled' : ''}>${sc ? 'Close the case ✓' : I.sdArm ? 'Confirm: stand down' : 'Stand down — no threat'}</button></div><div class="st">${sc ? 'Solved — closing it costs nothing' : I.handed ? `Handed over to ${esc(I.handed.to.unit)}` : I.stood ? 'Stood down' : I.hoBusy ? 'On the phone…' : I.sdArm ? 'Click again to confirm. If it is still a threat, this costs points and trust.' : 'Not a threat? Hand it over, or stand down if it is a false alarm'}</div></li>`
   }

  </ol>`;
  if ($('#bHint')) $('#bHint').onclick = askHint;
  if ($('#bEvacI')) $('#bEvacI').onclick = () => armEvac(evz.z);
  $('#bGuard').onclick = () => guard('contact');
  if ($('#bScr')) $('#bScr').onclick = openScramble;
  $('#bSig').onclick = signals;
  $('#bFlr').onclick = flares;
  $('#bAuth').onclick = requestAuth;
  $('#bBrief').onclick = briefAuth;
  $('#bHo').onclick = openHandover;
  $('#bSd').onclick = standDown;
  for (const b of box.querySelectorAll('[data-inv]')) b.onclick = () => investigate(b.dataset.inv);
  for (const b of box.querySelectorAll('[data-talk]')) b.onclick = () => sayTo(b.dataset.talk);
  for (const b of box.querySelectorAll('[data-dem]')) b.onclick = () => demand(b.dataset.dem);
  $('#bFireF').onclick = () => fire('f');
  $('#bFireG').onclick = () => fire('g');
  if (f)
    $('#qra').innerHTML =
      `<div class="qhead"><b>${esc(f.pair.cs)}</b><span>2 × ${esc(fType(f.pair).short)} · ${esc(f.pair.base.name)} · ${esc(f.pair.tails)}</span><span class="qeta" id="qEta"></span></div>
    <ol class="stages">${STAGES.map((s, i) => `<li data-i="${i}">${s}</li>`).join('')}</ol><div class="qbar"><i id="qBar"></i></div>
    <div class="qstats"><span><small>Range</small><b id="qRng"></b></span><span><small>Closure</small><b id="qCl"></b></span><span><small>Fuel</small><b id="qFuel"></b></span><span><small>Missiles</small><b id="qMis"></b></span><span><small>Speed</small><b id="qSpd"></b></span></div>`;
  updInc(true);
}
let lastSig = '';
function updInc(fromBuild) {
  const I = S.focus;
  if (!I || I.done || S.sel !== I.ac || !$('#threat')) return;
  const a = I.ac,
    f = I.f;
  const th = settledCode(I) || I.bombed ? null : threatInfo(I);
  $('#threat').textContent = I.bombed
    ? `Bombs released on ${I.zone.short}. The attacker is heading home — last chance to bring it down before it leaves Swiss airspace.`
    : th
      ? `On course for ${th.z.name}: ${Math.round(th.d)} nm, about ${mmss(th.eta)} at this speed`
      : !inCH(a)
        ? 'Outside Swiss territory'
        : '';
  const sig = [
    S.evArm,
    (() => {
      const t = evacTargetOf(I);
      return t ? evKey(t.z) + (S.evac && S.evac[evKey(t.z)] ? (S.evac[evKey(t.z)].prog >= 1 ? 'd' : 'e') : '') : '';
    })(),
    I.brief,
    authChecks(I)
      .map(c => (c[0] ? 1 : 0))
      .join(''),
    settledCode(I),
    I.pending,
    I.guard,
    I.guardTries,
    I.scr,
    I.icpt,
    I.sig,
    I.flr,
    I.auth,
    I.armed,
    I.fired,
    imminent(I),
    !!I.bombed,
    !!f,
    f && f.state,
    !!I.hoBusy,
    !!I.handed,
    I.invBusy,
    I.talkBusy,
    I.sdArm,
    I.stood,
    (I.advice || []).length,
    I.talked,
    I.demand,
    !!(f && f.far),
    f && armsLeft(f.pair),
    !!I.feint,
    !!I.feintDone,
    I.zone && evKey(I.zone),
    !!I.pulled,
    PAIRS.map(p => p.state).join(),
    S.fighters.map(x => x.state).join(),
    !!inGbad(a),
  ].join('|');
  if (sig !== lastSig && !fromBuild) {
    lastSig = sig;
    buildInc();
    return;
  }
  lastSig = sig;
  if (f && $('#qra')) {
    const q = qraState(f, a);
    for (const li of document.querySelectorAll('#qra .stages li')) {
      const i = +li.dataset.i;
      li.className = i < q.idx ? 'done' : i === q.idx ? 'now' : '';
    }
    $('#qBar').style.width = (q.frac * 100).toFixed(1) + '%';
    $('#qEta').textContent =
      f.state === 'launch'
        ? `AIRBORNE ${mmss(f.launchAt - S.t)}`
        : f.state === 'dash'
          ? `INTERCEPT ${mmss(q.eta)}`
          : f.state === 'escort'
            ? 'ON TARGET'
            : 'RTB';
    $('#qRng').textContent = Math.round(dist(f.state === 'launch' ? f.pair.base : f, a)) + ' nm';
    $('#qCl').textContent = f.state === 'dash' ? q.closure + ' kt' : '—';
    $('#qFuel').textContent = Math.round(f.fuel) + '%';
    $('#qMis').textContent = armsLeft(f.pair) || 'Winchester';
    $('#qMis').title = armsTxt(f.pair);
    $('#qSpd').textContent =
      f.state === 'launch' ? '—' : f.gs > 600 ? 'M' + (f.gs / 573).toFixed(2) : Math.round(f.gs) + ' kt';
  }
}
const wpName = p => (p.nav ? p.id : p.name);
const routeTxt = a =>
  a.noPlan || !a.plan
    ? 'No flight plan'
    : a.plan
        .filter(p => p.name)
        .map(wpName)
        .join(' · ');
function renderTrack() {
  const a = S.sel,
    el = $('#selBody');
  if (!a && S.zsel) {
    renderZone();
    return;
  }
  if (!a || a.gone) {
    $('#selTitle').textContent = 'Selected track';
    $('#selSub').textContent = 'click a blip';
    el.innerHTML =
      '<p class="quiet">Click any aircraft to see its route and radio history, and to call it on Guard 121.5. Keep an eye out for tracks that stop following air traffic control.</p>';
    $('#accWrap').hidden = true;
    return;
  }
  const I = incOf(a),
    isInc = I && I.ac === a;
  if (a.isF) {
    $('#accWrap').hidden = true;
    $('#selTitle').textContent = a.pair.cs;
    $('#selSub').textContent = 'Swiss Air Force';
    el.innerHTML = `<dl class="trk"><dt>Aircraft</dt><dd>2 × ${esc(fType(a.pair).name)} · ${esc(a.pair.tails)}</dd><dt>Base</dt><dd>${esc(a.pair.base.name)}</dd><dt>Task</dt><dd>${esc({ launch: 'Starting up', dash: 'Intercept', escort: 'Escorting target', rtb: 'Returning to base', cap: 'Combat air patrol' }[a.state] || a.state)}</dd><dt>Altitude</dt><dd>${esc(flTxt(a.alt))}</dd><dt>Speed</dt><dd>${a.gs > 600 ? 'Mach ' + (a.gs / 573).toFixed(2) : Math.round(a.gs) + ' kt'}</dd><dt>Fuel</dt><dd>${Math.round(a.fuel)}%</dd><dt>Missiles</dt><dd>${esc(armsTxt(a.pair))}</dd></dl>`;
    return;
  }
  if (a.prim) {
    $('#accWrap').hidden = true;
    $('#selTitle').textContent = 'Primary radar return';
    $('#selSub').textContent = 'no transponder';
    el.innerHTML = `<dl class="trk"><dt>Speed</dt><dd>${Math.round(a.gs)} kt</dd><dt>Heading</dt><dd>${h3(a.hdg)}°</dd><dt>Altitude</dt><dd>unknown — primary radar only</dd></dl><button class="act prim-btn mil" id="bPrim">That’s the one — tell ${S.card && S.card.rega ? 'Rega' : 'Swiss Radar'}</button>`;
    $('#bPrim').onclick = () => pickPrim(a);
    return;
  }
  $('#selTitle').textContent = isInc
    ? `${a.kind === 'mil' ? 'HOSTILE PATTERN' : 'NOT FOLLOWING ATC'} — ${a.hidden ? 'unknown' : a.cs}`
    : a.cs;
  $('#selSub').textContent = a.hidden
    ? 'no flight plan'
    : a.airline
      ? a.airline.name
      : a.statecl
        ? 'state flight'
        : a.glider
          ? 'glider'
          : a.rega
            ? 'Rega rescue helicopter'
            : a.kind === 'ga'
              ? 'VFR'
              : '';
  const rows = a.hidden
    ? [
        ['Callsign', 'unknown'],
        ['Type', 'unknown'],
        ['Altitude', flTxt(a.alt)],
        ['Speed', Math.round(a.gs) + ' kt'],
        ['Squawk', a.sqk === 'none' ? 'none — transponder off' : a.sqk],
        ['Route', 'No flight plan'],
      ]
    : [
        ['Callsign', a.cs + (a.tel && a.tel !== a.cs ? ` (“${a.tel}”)` : '')],
        [
          'Operator',
          a.airline
            ? `${a.airline.name}, ${a.airline.home}`
            : a.statecl
              ? `${a.statecl.air} · clearance ${a.statecl.clr}`
              : a.glider
                ? 'Glider pilot'
                : a.kind === 'bal'
                  ? 'MeteoSwiss'
                  : a.rega
                    ? `Rega, Swiss Air-Rescue · base ${a.rega.n}, ${a.rega.name}`
                    : a.kind === 'ga'
                      ? 'Private pilot'
                      : a.kind === 'mil'
                        ? 'Foreign military, unknown'
                        : 'Foreign state',
        ],
        ['Type', `${TYPES[a.type][0]} · ${a.reg}`],
        ['From → to', `${a.orig} → ${a.dest}`],
        ['Filed route', routeTxt(a), 'rt'],
        ['Altitude', flTxt(a.alt) + (a.vs > 300 ? ' climbing' : a.vs < -300 ? ' descending' : '')],
        ['Speed · heading', `${Math.round(a.gs)} kt · ${h3(a.hdg)}°`],
        ['Squawk', a.sqk + (a.ident > S.t ? ' IDENT' : '')],
        [
          'Frequency',
          a.nordo
            ? 'no radio contact'
            : a.kind === 'ga'
              ? a.ci && !a.bye
                ? `${a.fis} ${FISF[a.fis] || ''}`
                : '—'
              : isInc
                ? 'not answering'
                : a.off
                  ? `handed over to ${a.unit || 'the next unit'}${a.freq ? ' ' + a.freq : ''}`
                  : a.ci
                    ? `${a.unit || 'Swiss Radar'} ${a.freq || ''}`
                    : 'not yet in contact',
        ],
        [
          'On board',
          a.kind === 'mil'
            ? a.pax
              ? `${a.pax} pilot${a.pax > 1 ? 's' : ''}`
              : 'nobody — unmanned'
            : a.kind === 'ga'
              ? `${a.pax}`
              : `about ${a.pax} people`,
        ],
      ];
  const CELL = ['Altitude', 'Speed · heading', 'Speed', 'Heading', 'Squawk'],
    line = rows.filter(r => !CELL.includes(r[0])),
    cell = rows
      .filter(r => CELL.includes(r[0]))
      .flatMap(r =>
        r[0] === 'Speed · heading'
          ? [
              ['Speed', `${Math.round(a.gs)} kt`],
              ['Heading', `${h3(a.hdg)}°`],
            ]
          : [r],
      );
  el.innerHTML = `<dl class="trk">${line.map(r => `<dt>${esc(r[0])}</dt><dd${r[2] ? ` class="${r[2]}"` : ''}>${esc(r[1])}</dd>`).join('')}</dl><div class="cells">${cell.map(r => `<div><small>${esc(r[0])}</small><b>${esc(String(r[1]).replace(' descending', ' ↓').replace(' climbing', ' ↑').replace(' — transponder off', ''))}</b></div>`).join('')}</div>`;
  $('#accWrap').hidden = false;
}
function updRadio() {
  const a = S.sel,
    el = $('#radio .msgs');
  if (!el || !a || a.isF) return;
  const I = incOf(a),
    isInc = I && I.ac === a,
    busy = isInc ? !!I.pending || I.guardTries >= 3 : a.busy && S.t < a.busy;
  for (const b of el.querySelectorAll('button')) b.disabled = !!busy;
}
function renderRadio() {
  const a = S.sel,
    el = $('#radio');
  if (!a || a.gone || a.isF || a.prim || a.kind === 'bal') {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `<div class="radio"><h3>GUARD 121.500 <small>call this aircraft</small></h3><div class="msgs">${Object.entries(
    GUARD_MSG,
  )
    .map(([k, v]) => `<button data-m="${k}">${esc(v)}</button>`)
    .join('')}</div></div>`;
  el.querySelector('.msgs').onclick = e => {
    const b = e.target.closest('button');
    if (b && !b.disabled) callGuard(S.sel, b.dataset.m);
  };
  updRadio();
}
let accN = -1;
function renderAcComms(force) {
  const a = S.sel,
    el = $('#acComms');
  if (!a || a.isF || a.gone) {
    accN = -1;
    return;
  }
  const list = a.comms || [];
  if (!force && list.length === accN) return;
  accN = list.length;
  el.innerHTML = list.length
    ? list
        .map(
          (e, i) =>
            `<p class="c-${e.cls}${i && list[i - 1].who === e.who && e.t - list[i - 1].t < 90 ? ' cont' : ''}"><time>${esc(fmtT(e.t))}</time><span class="who">${esc(e.who === '—' ? 'No answer' : e.who)}</span><span class="tx">${esc(e.txt)}</span></p>`,
        )
        .join('')
    : '<p class="c-sys"><span class="tx">Not in radio contact yet.</span></p>';
  $('#accN').textContent = `${list.length} call${list.length === 1 ? '' : 's'}`;
  el.scrollTop = el.scrollHeight;
  const body = el.closest('.rwBody');
  if (body) body.scrollTop = body.scrollHeight;
  const b = $('#bRadio');
  if (b) {
    b.querySelector('small').textContent = `${list.length} call${list.length === 1 ? '' : 's'}`;
    if (!S.rwin && !force) b.classList.add('new');
  }
  if (S.rwin && !force) {
    const w = $('#rwin');
    w.classList.add('rx');
    clearTimeout(w._rx);
    w._rx = setTimeout(() => w.classList.remove('rx'), 1500);
  }
}
$('#lOps').onclick = () => {
  S.logAll = false;
  $('#comms').classList.add('only');
  $('#lOps').classList.add('on');
  $('#lAll').classList.remove('on');
  $('#comms').scrollTop = 1e9;
};
$('#lAll').onclick = () => {
  S.logAll = true;
  $('#comms').classList.remove('only');
  $('#lAll').classList.add('on');
  $('#lOps').classList.remove('on');
  $('#comms').scrollTop = 1e9;
};
