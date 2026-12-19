/* ---------- test hooks: only in the test build (dist/test.html), never in the published game ---------- */
window.HM = {
  get S() {
    return S;
  },
  get G() {
    return G;
  },
  get SET() {
    return SET;
  },
  get ST() {
    return ST;
  },
  PAIRS,
  update,
  startIncident,
  nextKind,
  select,
  centerOn,
  guard,
  callGuard,
  openScramble,
  doScramble,
  signals,
  flares,
  briefAuth,
  requestAuth,
  fire,
  standDown,
  openHandover,
  doHandover,
  investigate,
  sayTo,
  askHint,
  resolve,
  evacuate,
  newShift,
  showReport,
  tutStart,
  stNew,
  stLoad,
  storyBrief,
  storyParl,
  storyStartShift,
  storyMenu,
  openIncs,
  incOf,
  withInc,
  focusInc,
  pairOptions,
  armsLeft,
  demand,
  fI,
  hotTrack,
  // run the simulation for `sec` game seconds in the same 0.25 s steps the game loop uses (only while the
  // game itself would run: not paused by a dialog), then refresh the panels once
  ff(sec) {
    const n = Math.round(sec / 0.25);
    for (let i = 0; i < n && S.run && !S.modal; i++) {
      update(0.25);
    }
    if (S.sel && S.sel.gone) select(null);
    updInc();
    updRadio();
    if (S.sel) {
      renderTrack();
      renderAcComms();
    }
  },
};
