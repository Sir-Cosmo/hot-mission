/* ---------- setup screen ---------- */
function renderSetup() {
  $('#setLvl').innerHTML = Object.entries(LEVELS)
    .map(
      ([k, L]) =>
        `<label class="lvl${k === 'war' ? ' war' : ''}${SET.lvl === k ? ' on' : ''}"><input type="radio" name="lvl" value="${k}" ${SET.lvl === k ? 'checked' : ''}><b>${esc(L.name)}</b><small>${esc(L.desc)}</small></label>`,
    )
    .join('');
  $('#setWx').value = SET.wx;
  $('#setKinds').innerHTML = KIND_INFO.map(
    ([k, l, en]) =>
      `<label class="kchip${en === 1 ? ' en' : en === 2 ? ' act2' : ''}${SET.kinds.includes(k) ? ' on' : ''}"><input type="checkbox" value="${k}" ${SET.kinds.includes(k) ? 'checked' : ''}>${esc(l)}</label>`,
  ).join('');
  $('#setVox').value = SET.vox;
  $('#setStart').value = String(SET.start);
  const any = SET.kinds.some(k => k !== 'live' && k !== 'req'),
    story = SET.mode === 'story';
  $('#setWarn').hidden = any || story;
  $('#startBtn').disabled = !any && !story;
  document.querySelectorAll('#setMode .lvl').forEach(l => {
    const on = l.querySelector('input').value === SET.mode;
    l.classList.toggle('on', on);
    l.querySelector('input').checked = on;
  });
  $('#freeOpts').hidden = story;
  $('#storyOpts').hidden = !story;
  document.querySelectorAll('.freeOnly').forEach(e => (e.hidden = story));
  const sv = story && (ST || stLoad());
  $('#storyOpts').innerHTML = story ? storySetupInfo() : '';
  $('#startBtn').textContent = story
    ? sv
      ? sv.inDay
        ? `Continue — day ${sv.day}`
        : `Continue — day ${sv.day}`
      : 'Start the story'
    : 'Start shift';
  $('#newStory').hidden = !sv;
  $('#newStory').textContent = 'New story';
  $('#newStory').classList.remove('arm');
}
$('#setMode').onchange = e => {
  SET.mode = e.target.value;
  saveSet();
  sfx.click();
  renderSetup();
};
$('#newStory').onclick = () => {
  const b = $('#newStory');
  if (!b.classList.contains('arm')) {
    b.classList.add('arm');
    b.textContent = 'Erase the saved story?';
    sfx.click();
    return;
  }
  $('#intro').hidden = true;
  unlock();
  sfx.chime();
  stNew();
  storyBrief();
};
$('#setLvl').onchange = e => {
  SET.lvl = e.target.value;
  SET.kinds = DEF_KINDS[SET.lvl].slice();
  saveSet();
  sfx.click();
  renderSetup();
};
$('#setKinds').onchange = e => {
  const k = e.target.value;
  SET.kinds = e.target.checked ? [...new Set([...SET.kinds, k])] : SET.kinds.filter(x => x !== k);
  saveSet();
  renderSetup();
};
$('#setVox').onchange = e => {
  SET.vox = e.target.value;
  saveSet();
  syncVox();
};
$('#setStart').onchange = e => {
  SET.start = +e.target.value;
  saveSet();
};
$('#setWx').onchange = e => {
  SET.wx = e.target.value;
  saveSet();
};
if (career().incidents) $('#howto').open = false;
else $('#howto').open = true;
renderSetup();
function startCap(f) {
  // an airborne combat air patrol over the Mittelland
  const p = PAIRS.find(x => x.cs === 'COBRA 31');
  if (!p) return;
  const c = { x: -8 + rnd(-4, 4), y: -2 + rnd(-3, 3) };
  const fi = {
    isF: true,
    pair: p,
    x: c.x + 3,
    y: c.y,
    alt: 26000,
    gs: 380,
    hdg: 0,
    state: 'cap',
    cap: c,
    tgt: null,
    trail: [],
    fuel: f || rnd(70, 95),
    sup: false,
    booms: new Set(),
  };
  p.state = 'busy';
  S.fighters.push(fi);
  return fi;
}
function newShift(cfg) {
  S.tut = null;
  tutClear();
  Object.assign(G, cfg || { lvl: SET.lvl, kinds: SET.kinds.slice(), wx: SET.wx, start: SET.start, story: null });
  S.ac = [];
  S.fighters = [];
  S.missiles = [];
  S.fx = [];
  S.events = [];
  S.evac = {};
  S.zsel = null;
  S.evArm = null;
  S.inc = null;
  S.incs = [];
  S.focus = null;
  S.debQ = [];
  S.incN = 0;
  S.shiftSaved = false;
  S.lastKinds = [];
  S.score = 0;
  S.results = [];
  S.sel = null;
  S.t = Math.round(G.start * 3600);
  S.level = G.lvl;
  setupPairs();
  endCall('silent');
  S.cam = null;
  $('#cam').hidden = true;
  S.trust = G.story ? G.story.trust : 70;
  S.trustLog = [];
  S.relieved = false;
  S.bern1 = S.bern2 = S.nightNews = false;
  S.card = null;
  $('#opsCard').hidden = true;
  $('#newsT').hidden = true;
  S.nextCard = S.t + rnd(150, 260);
  setupWeather();
  trustUI();
  const n = Math.min(34, trafficCap() - 4);
  for (let i = 0; i < n; i++) spawn(true);
  if (G.lvl === 'war' && !G.story) startCap();
  S.nextInc = S.t + rnd(...LEVELS[G.lvl].first);
  S.nextSpawn = S.t + 5;
  S.nextAmb = S.t + rnd(40, 90);
  S.modal = false;
  S.run = true;
  $('#lvlTag').textContent = LEVELS[G.lvl].tag;
  $('#lvlTag').className = G.lvl === 'war' ? 'war' : '';
  $('#score').textContent = '0';
  $('#incCount').textContent = '0';
  $('#mission').hidden = true;
  $('#comms').innerHTML = '';
  $('#endShift').textContent = G.story ? 'End day' : 'End shift';
  if (G.story) log('ops', 'Operations', `Day ${G.story.day} — shift started. ${stForces()}`, true);
  else
    log(
      'ops',
      'Operations',
      G.lvl === 'war'
        ? 'Shift started at threat level “brink of war”. VIPER 21 at 5-minute readiness in Payerne, VIPER 23 at Emmen, COBRA 31 on combat air patrol. Ground air defence reinforced at Payerne, Emmen and Meiringen. Several airlines are avoiding Swiss airspace.'
        : SET.lvl === 'real'
          ? 'Shift started. A quiet day is forecast. VIPER 21 on 15-minute alert at Payerne, VIPER 23 on standby at Emmen.'
          : 'Shift started. VIPER 21 on 15-minute alert at Payerne, VIPER 23 on standby at Emmen.',
      true,
    );
  select(null);
  sndState();
  if (G.lvl === 'war' && !G.story)
    later(4, () =>
      speak(
        'All stations, Operations. Threat level brink of war. Weapons only on my order — self-defence against an imminent attack excepted. Stay sharp.',
        'aoc',
      ),
    );
}
