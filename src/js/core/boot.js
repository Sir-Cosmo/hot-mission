setupPairs();
for (let i = 0; i < 34; i++) spawn(true);
$('#startBtn').onclick = () => {
  if (SET.mode === 'story') {
    $('#intro').hidden = true;
    unlock();
    sfx.chime();
    if (!ST) ST = stLoad();
    if (!ST) stNew();
    storyBrief();
    return;
  }
  if (!SET.kinds.some(k => k !== 'live' && k !== 'req')) return;
  $('#intro').hidden = true;
  unlock();
  sfx.chime();
  newShift();
};
