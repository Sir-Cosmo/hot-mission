/* ---------- ops room advisers: not always right ---------- */
const benignTruth = k => isFA(k) || k === 'wrongfreq' || k === 'radiofail';
const ADV = { an: 'Analyst Meier', lo: 'Liaison officer Rochat' };
// three stances: calm (radio first / wait), look (get eyes on it), hawk (prepare to use force)
const STANCE = ['calm', 'look', 'hawk'];
function okStances(k) {
  if (benignTruth(k)) return ['calm'];
  return (
    {
      ga: ['calm', 'look'],
      hypoxia: ['look'],
      state: ['look'],
      hijackNeg: ['look'],
      hijackHostile: ['look', 'hawk'],
      enemyProbe: ['look'],
      enemyRecon: ['look', 'hawk'],
      enemyStrike: ['look', 'hawk'],
    }[k] || ['look']
  );
}
function advText(I, who, st, best) {
  const k = I.kind,
    place = I.zone ? I.zone.short : 'Bern',
    area = I.zone ? `the area around ${I.zone.name}` : 'the station square in Bern';
  const spec = {
    faSquawk: 'They are still reading back normally. Fat finger on the transponder, I would say.',
    faGlider: 'Gliders are up over the Lägern today. That will be one of them.',
    faBalloon: 'Balloon weather. I would ask MeteoSwiss before sending anyone.',
    faStateOK: 'The clearance office is often late. I would check with them first.',
    faWeather: 'There is a storm cell right there. They are probably dodging it.',
    wrongfreq: 'Check the last readback — it looks like a wrong frequency.',
    radiofail: 'The last call was broken. Classic radio failure.',
    faLate: 'Busy crew, probably on the company frequency. Give them a minute.',
    hypoxia: 'Read their old call about a cabin altitude warning. I would get someone alongside.',
    hijackNeg: 'That open-microphone clip worries me. Get someone alongside, but no force yet.',
    hijackHostile: 'That turn was deliberate, and it is descending. This is not a radio problem.',
    ga: 'A lost VFR pilot. Try 121.5 — he may be listening.',
    state: 'No clearance on file. Get it identified.',
    enemyProbe: 'Probes like this test our reaction time. Get someone up there.',
    enemyRecon: 'Slow and steady — that is a drone, not a balloon.',
    enemyStrike: 'Low and fast toward a target. Do not wait.',
  }[k];
  if (best && spec && who === 'an' && Math.random() < 0.6) return spec;
  const L = {
    an: {
      calm: [
        'Looks like a radio problem to me. Try the radio first.',
        'I would not send jets yet. Try the radio first.',
        'Probably nothing. We see this every week.',
        'I would check with the airline before anything else.',
      ],
      look: [
        'I do not like this. It does not look like a radio problem.',
        'Something is off. I would get eyes on it.',
        'This one worries me. Do not wait too long.',
      ],
      hawk: [
        'Get the authorization ready now. We may need it.',
        `If it keeps going toward ${place}, we will need the authorization.`,
      ],
    },
    lo: {
      calm: [
        'Police see nothing unusual on the ground. I would wait.',
        'Let us not make the news over a radio problem.',
      ],
      look: ['Get the jets up now. We can always send them home.', 'I have seen this before. Scramble.'],
      hawk: [
        `If it turns toward ${place}, you shoot. Do not wait for the paperwork.`,
        `The police are asking whether to clear ${area}. That is how this looks to them.`,
      ],
    },
  };
  return pick(L[who][st]);
}
function adviceVerdict(I, v) {
  const ok = okStances(I.kind),
    r = STANCE.indexOf(v.st),
    lo = Math.min(...ok.map(x => STANCE.indexOf(x))),
    hi = Math.max(...ok.map(x => STANCE.indexOf(x)));
  if (r >= lo && r <= hi) return ['good advice', 'p'];
  if (r > hi)
    return [
      benignTruth(I.kind)
        ? 'too alarmed: it was harmless'
        : hi === 0
          ? 'too alarmed: the radio was enough'
          : 'too alarmed: force was never needed here',
      'n',
    ];
  return [I.kind === 'ga' ? 'too relaxed' : 'too relaxed: this needed eyes on it', 'n'];
}
function advise(I, who) {
  if (I.done || I !== S.inc || I.settled || S.tut) return;
  const ok = okStances(I.kind),
    wrong = STANCE.filter(x => !ok.includes(x));
  let st;
  if (who === 'an')
    st = Math.random() < 0.78 || !wrong.length ? ok[0] : pick(wrong); // the analyst is usually right
  else {
    const benign = benignTruth(I.kind),
      r = Math.random();
    st = benign ? (r < 0.35 ? 'calm' : r < 0.8 ? 'look' : 'hawk') : r < 0.1 ? 'calm' : r < 0.55 ? 'look' : 'hawk';
  } // the liaison leans towards alarm
  const txt = advText(I, who, st, st === ok[0]);
  (I.advice || (I.advice = [])).push({ who: ADV[who], txt, st });
  log('adv', ADV[who], txt, true);
  buildInc();
}
