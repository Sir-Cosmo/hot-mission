/* ---------- map: border, cantons, neighbours and lakes ---------- */
const toPts = r => r.map(p => P(p[0], p[1]));
const BORDER = MAPRAW.border.map(toPts),
  CANT = MAPRAW.cant.map(toPts),
  NB = MAPRAW.nb.map(toPts);
const LAKE_NAMES = [
  ['Lake Geneva', 6.55, 46.43],
  ['Lake Constance', 9.4, 47.6],
  ['Lake Neuchâtel', 6.85, 46.88],
  ['Lake Lucerne', 8.45, 47.0],
  ['Lake Zurich', 8.7, 47.25],
  ['Lake Lugano', 8.97, 45.97],
  ['Lake Maggiore', 8.73, 46.15],
  ['Lake Thun', 7.75, 46.68],
  ['Lake Brienz', 7.97, 46.73],
  ['Lake Biel', 7.18, 47.08],
  ['Lake Zug', 8.49, 47.12],
  ['Lake Walen', 9.22, 47.12],
  ['Lake Murten', 7.08, 46.93],
  ['Lake Sempach', 8.15, 47.15],
  ['Lake Sihl', 8.78, 47.13],
  ['Lake Hallwil', 8.21, 47.28],
  ['Lake Greifen', 8.68, 47.36],
  ['Lake Sarnen', 8.21, 46.87],
  ['Lake Gruyère', 7.08, 46.65],
];
const LAKES = MAPRAW.lakes.map(l => {
  const n = l.r.length,
    cx = l.r.reduce((s, p) => s + p[0], 0) / n,
    cy = l.r.reduce((s, p) => s + p[1], 0) / n;
  let best = null,
    bd = 0.25;
  for (const [nm, lo, la] of LAKE_NAMES) {
    const d = Math.hypot((lo - cx) * COS, la - cy);
    if (d < bd) {
      bd = d;
      best = nm;
    }
  }
  return { pts: toPts(l.r), name: best || 'a lake' };
});
function inPoly(p, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i],
      b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) ins = !ins;
  }
  return ins;
}
const inCH = p => BORDER.some(r => inPoly(p, r));

/* ---------- places ---------- */
const mk = o => Object.assign(o, P(o.lon, o.lat));
const NAV = [
  ['ALB', 'Allersberg', 11.221, 49.214, 'DE'],
  ['ATN', 'Autun', 4.259, 46.806, 'FR'],
  ['BEG', 'Bergamo', 9.709, 45.669, 'IT'],
  ['BLA', 'Biella Cerrione', 8.101, 45.494, 'IT'],
  ['BLM', 'Bale Mulhouse', 7.499, 47.633, 'FR'],
  ['BSA', 'Montichiari', 10.316, 45.438, 'IT'],
  ['CAV', 'Vatry', 4.147, 48.781, 'FR'],
  ['CBY', 'Chambery', 5.757, 45.882, 'FR'],
  ['CHI', 'Chioggia', 12.281, 45.071, 'IT'],
  ['CSL', 'Caselle', 7.65, 45.22, 'IT'],
  ['DJL', 'Dijon', 5.097, 47.271, 'FR'],
  ['DKB', 'Dinkelsbuhl', 10.238, 49.143, 'DE'],
  ['EPL', 'Epinal', 6.059, 48.318, 'FR'],
  ['EUR', 'Eurach', 11.249, 47.735, 'DE'],
  ['FRI', 'Fribourg', 7.223, 46.778, 'CH'],
  ['GTQ', 'Grostenquin', 6.716, 48.986, 'FR'],
  ['GVA', 'Geneva Cointrin', 6.132, 46.254, 'CH'],
  ['HOC', 'Hochwald', 7.665, 47.467, 'CH'],
  ['KLO', 'Kloten', 8.546, 47.457, 'CH'],
  ['KPT', 'Kempten', 10.35, 47.746, 'DE'],
  ['KRH', 'Karlsruhe', 8.584, 48.993, 'DE'],
  ['LBU', 'Luburg', 9.34, 48.913, 'DE'],
  ['LIN', 'Linate', 9.275, 45.461, 'IT'],
  ['LSE', 'Lyon/Saint Exupery', 5.091, 45.745, 'FR'],
  ['LTP', 'La Tour Du Pin', 5.439, 45.489, 'FR'],
  ['LUL', 'Luxeuil', 6.296, 47.688, 'FR'],
  ['MAH', 'Maisach', 11.312, 48.263, 'DE'],
  ['MAL', 'Malpensa', 8.735, 45.643, 'IT'],
  ['MBG', 'Moosburg', 12.261, 48.573, 'DE'],
  ['MMD', 'Montmedy', 5.124, 49.391, 'FR'],
  ['MOT', 'Montana', 7.503, 46.313, 'CH'],
  ['MUN', 'Munchen', 11.816, 48.18, 'DE'],
  ['OZE', 'Bolzano', 11.293, 46.405, 'IT'],
  ['PAS', 'Passeiry', 6.0, 46.164, 'CH'],
  ['REM', 'Reims', 4.045, 49.312, 'FR'],
  ['RLP', 'Rolampont', 5.249, 47.906, 'FR'],
  ['SAV', 'Saverne', 7.448, 48.796, 'FR'],
  ['SIO', 'Sion', 7.289, 46.215, 'CH'],
  ['SPR', 'St-Prex', 6.448, 46.469, 'CH'],
  ['SRN', 'Saronno', 9.023, 45.647, 'IT'],
  ['STR', 'Strasbourg', 7.572, 48.505, 'FR'],
  ['SUL', 'Sulz', 8.645, 48.382, 'DE'],
  ['TGO', 'Tango', 9.259, 48.618, 'DE'],
  ['TOP', 'Torino', 7.862, 44.925, 'IT'],
  ['TZO', 'Trezzo', 9.507, 45.559, 'IT'],
  ['VIC', 'Vicenza', 11.676, 45.637, 'IT'],
  ['VIL', 'Villafranca', 10.906, 45.408, 'IT'],
  ['VNE', 'Vienne', 4.883, 45.556, 'FR'],
  ['VOG', 'Voghera', 8.97, 44.964, 'IT'],
  ['WIL', 'Willisau', 7.906, 47.178, 'CH'],
  ['WLD', 'Walda', 11.129, 48.579, 'DE'],
  ['ZUE', 'Zurich East', 8.818, 47.592, 'CH'],
  ['ZWN', 'Zweibrucken', 7.418, 49.229, 'DE'],
  ['TRA', 'Trasadingen', 8.437, 47.689, 'CH'],
  ['CVA', 'Corvatsch', 9.822, 46.418, 'CH'],
  ['INN', 'Innsbruck', 11.402, 47.23, 'AT'],
  ['RTT', 'Rattenberg', 11.94, 47.431, 'AT'],
].map(([id, name, lon, lat, cc]) => mk({ id, name, lon, lat, cc, nav: true }));
const AIRPORTS = [
  {
    id: 'LSZH',
    name: 'Zurich',
    lat: 47.4582,
    lon: 8.5555,
    elev: 1416,
    app: 317,
    dep: 320,
    w: 45,
    arr: 'Zurich Arrival',
    af: '135.230',
    rwy: '14',
  },
  {
    id: 'LSGG',
    name: 'Geneva',
    lat: 46.2381,
    lon: 6.109,
    elev: 1411,
    app: 46,
    dep: 226,
    w: 28,
    arr: 'Geneva Arrival',
    af: '136.255',
    rwy: '22',
  },
  {
    id: 'LFSB',
    name: 'Basel-Mulhouse',
    lat: 47.5896,
    lon: 7.5299,
    elev: 885,
    app: 335,
    dep: 155,
    w: 14,
    arr: 'Basel Arrival',
    af: '119.350',
    rwy: '15',
  },
  {
    id: 'LSZB',
    name: 'Bern',
    lat: 46.9141,
    lon: 7.4997,
    elev: 1674,
    app: 320,
    dep: 140,
    w: 4,
    arr: 'Bern Approach',
    af: '127.325',
    rwy: '14',
  },
  {
    id: 'LSZA',
    name: 'Lugano',
    lat: 46.004,
    lon: 8.9106,
    elev: 915,
    app: 190,
    dep: 190,
    w: 4,
    arr: 'Lugano Approach',
    af: '128.450',
    rwy: '01',
  },
  {
    id: 'LSGS',
    name: 'Sion',
    lat: 46.2196,
    lon: 7.3268,
    elev: 1584,
    app: 70,
    dep: 250,
    w: 2,
    arr: 'Sion Approach',
    af: '120.300',
    rwy: '25',
  },
  {
    id: 'LSZR',
    name: 'St. Gallen-Altenrhein',
    lat: 47.485,
    lon: 9.5607,
    elev: 1306,
    app: 280,
    dep: 100,
    w: 3,
    arr: 'Altenrhein Approach',
    af: '127.350',
    rwy: '10',
  },
].map(mk);
const APT = Object.fromEntries(AIRPORTS.map(a => [a.id, a]));
const FAR = [
  ['EGLL', 'London Heathrow', 51.47, -0.45, 9],
  ['EGKK', 'London Gatwick', 51.15, -0.19, 4],
  ['EHAM', 'Amsterdam', 52.31, 4.76, 7],
  ['LFPG', 'Paris CDG', 49.01, 2.55, 7],
  ['EBBR', 'Brussels', 50.9, 4.48, 4],
  ['EDDF', 'Frankfurt', 50.03, 8.57, 7],
  ['EDDM', 'Munich', 48.35, 11.79, 5],
  ['EDDB', 'Berlin', 52.37, 13.5, 5],
  ['EDDH', 'Hamburg', 53.63, 9.99, 4],
  ['EKCH', 'Copenhagen', 55.62, 12.65, 3],
  ['ESSA', 'Stockholm', 59.65, 17.92, 2],
  ['ENGM', 'Oslo', 60.19, 11.1, 2],
  ['EIDW', 'Dublin', 53.42, -6.27, 3],
  ['LOWW', 'Vienna', 48.11, 16.57, 5],
  ['LKPR', 'Prague', 50.1, 14.26, 3],
  ['EPWA', 'Warsaw', 52.17, 20.97, 3],
  ['LHBP', 'Budapest', 47.44, 19.26, 3],
  ['LIRF', 'Rome Fiumicino', 41.8, 12.25, 7],
  ['LIPZ', 'Venice', 45.5, 12.35, 3],
  ['LIRN', 'Naples', 40.88, 14.29, 3],
  ['LICC', 'Catania', 37.47, 15.07, 2],
  ['LGAV', 'Athens', 37.94, 23.94, 4],
  ['LTFM', 'Istanbul', 41.26, 28.74, 5],
  ['OMDB', 'Dubai', 25.25, 55.36, 4],
  ['OTHH', 'Doha', 25.27, 51.61, 3],
  ['HECA', 'Cairo', 30.12, 31.41, 2],
  ['LEMD', 'Madrid', 40.47, -3.56, 5],
  ['LEBL', 'Barcelona', 41.3, 2.08, 6],
  ['LEPA', 'Palma', 39.55, 2.74, 4],
  ['LPPT', 'Lisbon', 38.77, -9.13, 3],
  ['LFMN', 'Nice', 43.66, 7.22, 4],
  ['LFML', 'Marseille', 43.44, 5.22, 2],
  ['GMMN', 'Casablanca', 33.37, -7.59, 2],
  ['LMML', 'Malta', 35.86, 14.48, 2],
  ['LDZA', 'Zagreb', 45.74, 16.07, 2],
  ['LBSF', 'Sofia', 42.7, 23.41, 2],
  ['KJFK', 'New York JFK', 40.64, -73.78, 3],
  ['CYUL', 'Montreal', 45.47, -73.74, 2],
  ['VHHH', 'Hong Kong', 22.31, 113.91, 2],
  ['WSSS', 'Singapore', 1.36, 103.99, 2],
  ['VIDP', 'Delhi', 28.57, 77.1, 2],
  ['VTBS', 'Bangkok', 13.69, 100.75, 1],
  ['CYVR', 'Vancouver', 49.19, -123.18, 1],
  ['MMUN', 'Cancún', 21.04, -86.88, 1],
  ['KORD', 'Chicago', 41.98, -87.9, 1],
  ['KBOS', 'Boston', 42.36, -71.01, 1],
  ['EGGW', 'London Luton', 51.87, -0.37, 1],
  ['LFPB', 'Paris Le Bourget', 48.97, 2.44, 1],
].map(([id, city, lat, lon, w]) => ({
  id,
  city,
  lat,
  lon,
  w,
  b: gcBrg(LAT0, LON0, lat, lon),
  long: gcKm(LAT0, LON0, lat, lon) > 3000,
}));
const GAF = [
  ['LSZG', 'Grenchen', 7.417, 47.181],
  ['LSZF', 'Birrfeld', 8.234, 47.443],
  ['LSGL', 'Lausanne', 6.617, 46.545],
  ['LSGE', 'Ecuvillens', 7.076, 46.755],
  ['LSZK', 'Speck-Fehraltorf', 8.758, 47.376],
  ['LSZQ', 'Bressaucourt', 7.029, 47.392],
  ['LSGC', 'Les Eplatures', 6.793, 47.084],
  ['LSZC', 'Buochs', 8.396, 46.974],
  ['LSMF', 'Mollis', 9.065, 47.079],
  ['LSPN', 'Triengen', 8.078, 47.227],
  ['LSPV', 'Wangen-Lachen', 8.868, 47.205],
  ['LSGT', 'Gruyères', 7.095, 46.594],
  ['LSTR', 'Montricher', 6.4, 46.59],
  ['LSZL', 'Locarno', 8.879, 46.161],
  ['LSZT', 'Lommis', 9.003, 47.524],
  ['LSPL', 'Langenthal', 7.741, 47.183],
  ['LSGY', 'Yverdon', 6.613, 46.762],
  ['LSZO', 'Beromünster', 8.205, 47.19],
].map(([id, name, lon, lat]) => mk({ id, name, lon, lat, elev: 1500 }));
const BASES = [
  { id: 'LSMP', name: 'Payerne', lat: 46.8432, lon: 6.9151, elev: 1465, rwy: '23' },
  { id: 'LSMM', name: 'Meiringen', lat: 46.7433, lon: 8.11, elev: 1895, rwy: '28' },
  { id: 'LSME', name: 'Emmen', lat: 47.0924, lon: 8.3052, elev: 1400, rwy: '22' },
].map(mk);
const ZONES = [
  {
    id: 'bern',
    area: 'the restricted area over the Federal Palace in Bern',
    name: 'Bern — Federal Palace',
    short: 'Bern',
    lat: 46.9466,
    lon: 7.4443,
    r: 3,
    city: true,
  },
  {
    id: 'zrh',
    area: 'the restricted area over central Zurich',
    name: 'Zurich city centre',
    short: 'Zurich',
    lat: 47.3769,
    lon: 8.5417,
    r: 3,
    city: true,
  },
  {
    id: 'gva',
    area: 'the restricted area over Geneva',
    name: 'Geneva — international district',
    short: 'Geneva',
    lat: 46.2266,
    lon: 6.1403,
    r: 3,
    city: true,
  },
  {
    id: 'goesgen',
    area: 'the restricted area around Gösgen nuclear power plant',
    name: 'Gösgen nuclear power plant',
    short: 'Gösgen',
    lat: 47.3657,
    lon: 7.9668,
    r: 2,
  },
  {
    id: 'leib',
    area: 'the restricted area around Leibstadt nuclear power plant',
    name: 'Leibstadt nuclear power plant',
    short: 'Leibstadt',
    lat: 47.6011,
    lon: 8.1828,
    r: 2,
  },
  {
    id: 'beznau',
    area: 'the restricted area around Beznau nuclear power plant',
    name: 'Beznau nuclear power plant',
    short: 'Beznau',
    lat: 47.552,
    lon: 8.2283,
    r: 2,
  },
].map(mk);
const CTR = mk({
  id: 'ctr',
  area: 'the Zurich airport control zone',
  name: 'Zurich airport control zone',
  short: 'Zurich CTR',
  lat: 47.4582,
  lon: 8.5555,
  r: 6,
});
const GBAD_DEF = [
    { name: 'Ground air defence Bern', lat: 46.99, lon: 7.36, r: 16 },
    { name: 'Ground air defence Zurich', lat: 47.43, lon: 8.42, r: 16 },
    { name: 'Ground air defence Geneva', lat: 46.3, lon: 6.22, r: 16 },
  ].map(mk),
  GBAD = GBAD_DEF.slice();
// military sites a foreign aircraft might go for
const MILT = [
  {
    id: 'payerne',
    name: 'Payerne air base',
    short: 'Payerne',
    area: 'the Payerne air base',
    lat: 46.8432,
    lon: 6.9151,
    r: 2,
    mil: true,
  },
  {
    id: 'meiringen',
    name: 'Meiringen air base',
    short: 'Meiringen',
    area: 'the Meiringen air base',
    lat: 46.7433,
    lon: 8.11,
    r: 2,
    mil: true,
  },
  {
    id: 'emmen',
    name: 'Emmen air base',
    short: 'Emmen',
    area: 'the Emmen air base',
    lat: 47.0924,
    lon: 8.3052,
    r: 2,
    mil: true,
  },
  {
    id: 'thun',
    name: 'Thun army base',
    short: 'Thun',
    area: 'the Thun army base',
    lat: 46.755,
    lon: 7.605,
    r: 2,
    mil: true,
  },
  {
    id: 'duebendorf',
    name: 'Dübendorf air operations centre',
    short: 'Dübendorf',
    area: 'the air operations centre at Dübendorf',
    lat: 47.398,
    lon: 8.648,
    r: 2,
    mil: true,
  },
].map(mk);
const CITIES = [
  ['Zurich', 8.5417, 47.3769, 4],
  ['Geneva', 6.1432, 46.2044, 3.5],
  ['Basel', 7.5886, 47.5596, 3],
  ['Lausanne', 6.6323, 46.5197, 3],
  ['Bern', 7.4474, 46.948, 3],
  ['Winterthur', 8.7237, 47.4988, 2],
  ['Lucerne', 8.3093, 47.0502, 2],
  ['St. Gallen', 9.3767, 47.4245, 2],
  ['Lugano', 8.9511, 46.0037, 2],
  ['Biel', 7.2468, 47.1368, 2],
  ['Thun', 7.628, 46.758, 1.5],
  ['Fribourg', 7.1619, 46.8065, 1.5],
  ['Neuchâtel', 6.9293, 46.99, 1.5],
  ['Sion', 7.3606, 46.2331, 1.5],
  ['Chur', 9.532, 46.8508, 1.5],
  ['Schaffhausen', 8.634, 47.697, 1.5],
  ['Zug', 8.5155, 47.1662, 1.5],
  ['Aarau', 8.0444, 47.3925, 1.2],
  ['Olten', 7.9077, 47.3499, 1.2],
  ['Baden', 8.3087, 47.4733, 1.2],
  ['Yverdon', 6.6412, 46.7785, 1.2],
  ['Montreux', 6.9106, 46.4312, 1.2],
  ['Interlaken', 7.8632, 46.6863, 1],
  ['Davos', 9.836, 46.8027, 1],
  ['Bellinzona', 9.0244, 46.1946, 1.2],
  ['Locarno', 8.7957, 46.1709, 1],
  ['Frauenfeld', 8.8988, 47.5536, 1],
  ['Solothurn', 7.5376, 47.2088, 1],
  ['Visp', 7.8815, 46.2934, 1],
  ['Glarus', 9.0679, 47.0404, 1],
].map(([name, lon, lat, r]) => mk({ name, lon, lat, r }));
const UNITS = [
  [330, 30, 'Langen Radar', '127.500'],
  [30, 80, 'Munich Radar', '133.680'],
  [80, 125, 'Wien Radar', '134.440'],
  [125, 165, 'Padova Control', '125.480'],
  [165, 215, 'Milano Radar', '132.700'],
  [215, 265, 'Marseille Control', '127.900'],
  [265, 330, 'Reims Control', '128.300'],
];
const unitFor = b => {
  b = (b + 360) % 360;
  return UNITS.find(u => (u[0] < u[1] ? b >= u[0] && b < u[1] : b >= u[0] || b < u[1])) || UNITS[0];
};
const COUNTRY = {
  'Langen Radar': 'Germany',
  'Munich Radar': 'Germany',
  'Wien Radar': 'Austria',
  'Padova Control': 'Italy',
  'Milano Radar': 'Italy',
  'Marseille Control': 'France',
  'Reims Control': 'France',
};
const SECF = { W: ['128.905', '124.225', '134.580'], E: ['135.015', '133.050', '128.050', '133.905'] };
const FISF = { 'Zurich Information': '124.700', 'Geneva Information': '126.350' };
function placeDesc(p) {
  for (const c of CITIES) if (dist(p, c) < c.r) return { pop: 'city', txt: `over ${c.name}`, city: c.name };
  for (const c of CITIES)
    if (dist(p, c) < c.r * 2.2) return { pop: 'suburb', txt: `over the outskirts of ${c.name}`, city: c.name };
  for (const l of LAKES) if (inPoly(p, l.pts)) return { pop: 'lake', txt: `over ${l.name}` };
  if (!inCH(p)) return { pop: 'abroad', txt: 'outside Swiss territory' };
  let best = CITIES[0],
    bd = 1e9;
  for (const c of CITIES) {
    const d = dist(p, c);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return { pop: 'open', txt: `over open country, ${Math.round(bd * 1.852)} km ${card8(brg(best, p))} of ${best.name}` };
}
const nearTown = p => {
  let best = CITIES[0],
    bd = 1e9;
  for (const c of CITIES) {
    const d = dist(p, c);
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return bd < 6 ? `near ${best.name}` : `${Math.round(bd)} miles ${card8(brg(best, p))} of ${best.name}`;
};
const AD = {
  France: { name: 'French air defence', centre: 'CNOA, Lyon Mont-Verdun', jets: 'French Rafales' },
  Germany: { name: 'German air defence', centre: 'NLFZ air security centre, Uedem', jets: 'German Eurofighters' },
  Italy: {
    name: 'Italian air defence',
    centre: 'Air Operations Command, Poggio Renatico',
    jets: 'Italian Eurofighters',
  },
  Austria: {
    name: 'Austrian air surveillance',
    centre: 'air surveillance centre, St. Johann im Pongau',
    jets: 'Austrian Eurofighters',
  },
};
const nearestCountry = p => COUNTRY[unitFor(brg({ x: 0, y: 0 }, p))[2]];

/* ---------- routing over real beacons ---------- */
const R_EDGE = 150;
const edgePt = f => ({
  x: R_EDGE * Math.sin(f.b * D2R),
  y: R_EDGE * Math.cos(f.b * D2R),
  name: f.id,
  city: f.city,
  edge: true,
});
function path(A, B, excl) {
  const N = [A, ...NAV.filter(n => n !== A && n !== B && (!excl || !excl(n))), B],
    n = N.length,
    Dd = new Array(n).fill(1e9),
    prev = new Array(n).fill(-1),
    done = new Array(n).fill(false);
  Dd[0] = 0;
  for (;;) {
    let u = -1,
      b = 1e9;
    for (let i = 0; i < n; i++)
      if (!done[i] && Dd[i] < b) {
        b = Dd[i];
        u = i;
      }
    if (u < 0 || u === n - 1) break;
    done[u] = true;
    for (let v = 1; v < n; v++) {
      if (done[v] || (u === 0 && v === n - 1)) continue;
      const d = dist(N[u], N[v]),
        lim = u === 0 || v === n - 1 ? 95 : 82;
      if (d > lim) continue;
      const c = Dd[u] + d + 7;
      if (c < Dd[v]) {
        Dd[v] = c;
        prev[v] = u;
      }
    }
  }
  if (prev[n - 1] < 0) return [A, B];
  const out = [];
  for (let v = n - 1; v >= 0; v = prev[v]) {
    out.push(N[v]);
    if (v === 0) break;
  }
  return out.reverse();
}
const fixAt = (apt, b, d, name = '') => ({ x: apt.x + d * Math.sin(b * D2R), y: apt.y + d * Math.cos(b * D2R), name });
const IAF = {
  RILAX: mk({ id: 'RILAX', name: 'RILAX', lon: 8.5136, lat: 47.9429, nav: true }),
  GIPOL: mk({ id: 'GIPOL', name: 'GIPOL', lon: 8.04, lat: 47.51, nav: true }),
  AMIKI: mk({ id: 'AMIKI', name: 'AMIKI', lon: 9.04, lat: 47.574, nav: true }),
};
function arrVia(apt, from) {
  if (apt.id === 'LSZH') {
    const b = brg(apt, from);
    return b >= 290 || b < 60 ? IAF.RILAX : b < 180 ? IAF.AMIKI : IAF.GIPOL;
  }
  return arrFix(apt);
}
function arrFix(apt) {
  let best = null,
    bd = 1e9;
  const faf = fixAt(apt, apt.app, 12);
  for (const n of NAV) {
    const d = dist(n, faf);
    if (dist(n, apt) > 8 && d < bd) {
      bd = d;
      best = n;
    }
  }
  return best;
}
