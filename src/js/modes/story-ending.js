const ENDINGS = {
  A: [
    'Clear skies over Geneva',
    'Not one bomb fell and nobody died. The peace conference opened under a sky your pilots kept clear, and the delegates never knew how close it came. Parliament gives the Air Force a standing ovation — and the budget it asked for.',
  ],
  B: [
    'Geneva holds',
    'The conference went ahead and every attack was stopped — but Bern watched you closely, and some members ask whether it all had to be so close. Switzerland is safe; your career will be debated.',
  ],
  C: [
    'One got through',
    'Most of the threats were stopped, but one reached its target. The conference was moved, and the country mourns. There will be an inquiry — and new money for the Air Force.',
  ],
  D: [
    'A dark day',
    'Too much got through. The conference was cancelled and Switzerland is in shock. History will ask whether the Air Force was too small, too slow, or too late.',
  ],
};
function storyEnding() {
  const [h, txt] = ENDINGS[ST.ending || 'C'];
  stShow(`<p class="note">Story · Epilogue</p><h2>${esc(h)}</h2><p>${esc(txt)}</p>
  <p class="note">Story score <b>${ST.total}</b> · Trust <b>${ST.trust}</b> · Your air force: ${esc(stForces())}</p>
  <p>The story is over — but the sky is never quiet. You can keep playing: new days, new trouble, and parliament still listens.</p>
  <div class="btnrow"><button class="big" id="stMore">Keep playing</button><button class="big sec" id="stNewS">Start a new story</button><button class="ghost" id="stMenu">Menu</button></div>`);
  $('#stMore').onclick = storyBrief;
  $('#stNewS').onclick = () => {
    stNew();
    storyBrief();
  };
  $('#stMenu').onclick = storyMenu;
}
function storySetupInfo() {
  const s = ST || stLoad();
  if (!s)
    return "<p>Fifteen days. You start with one old Mirage pair, alert only during office hours, and no ground air defence — in a peaceful world that slowly turns dangerous. Earn Bern's trust and parliament pays for F/A-18s, F-35s, faster alerts and air defence. Your progress is saved after every case.</p>";
  const [cn, ct] = stChapter(s.day);
  return `<p><b>Saved story:</b> day ${s.day}${s.inDay ? ` (${s.dayDone} of ${s.plan.quota} cases done)` : ''} · Chapter ${cn}: ${esc(ct)} · trust ${s.trust} · score ${s.total + (s.inDay ? s.dayScore : 0)}${s.ended ? ' · story finished' : ''}</p><p class="note">Your air force: ${esc(
    (() => {
      const k = ST;
      ST = s;
      const r = stForces();
      ST = k;
      return r;
    })(),
  )}</p>`;
}
