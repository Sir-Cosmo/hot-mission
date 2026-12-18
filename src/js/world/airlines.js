/* ---------- airlines, fleets and types: real operators, telephony designators and registration series ---------- */
// type: [name, seats, wake category]
const TYPES = {
  BCS1: ['Airbus A220-100', 125, 'M'],
  BCS3: ['Airbus A220-300', 145, 'M'],
  A319: ['Airbus A319', 150, 'M'],
  A320: ['Airbus A320', 180, 'M'],
  A20N: ['Airbus A320neo', 180, 'M'],
  A321: ['Airbus A321', 219, 'M'],
  A21N: ['Airbus A321neo', 232, 'M'],
  A333: ['Airbus A330-300', 236, 'H'],
  A343: ['Airbus A340-300', 314, 'H'],
  A359: ['Airbus A350-900', 300, 'H'],
  A388: ['Airbus A380', 489, 'H'],
  A306: ['Airbus A300-600 freighter', 3, 'H'],
  B738: ['Boeing 737-800', 189, 'M'],
  B38M: ['Boeing 737 MAX 8', 189, 'M'],
  B788: ['Boeing 787-8', 248, 'H'],
  B789: ['Boeing 787-9', 290, 'H'],
  B763: ['Boeing 767-300ER', 214, 'H'],
  B77W: ['Boeing 777-300ER', 340, 'H'],
  B77L: ['Boeing 777 freighter', 3, 'H'],
  B748: ['Boeing 747-8', 364, 'H'],
  MD11: ['MD-11 freighter', 3, 'H'],
  E190: ['Embraer 190', 112, 'M'],
  E195: ['Embraer 195', 120, 'M'],
  E290: ['Embraer E190-E2', 110, 'M'],
  E295: ['Embraer E195-E2', 134, 'M'],
  CRJ9: ['Bombardier CRJ900', 90, 'M'],
  CL60: ['Bombardier Challenger 650 ambulance jet', 4, 'M'],
  CL35: ['Bombardier Challenger 350', 9, 'M'],
  GL7T: ['Bombardier Global 7500', 14, 'M'],
  C68A: ['Cessna Citation Latitude', 8, 'M'],
  E55P: ['Embraer Phenom 300', 7, 'L'],
  PC24: ['Pilatus PC-24', 8, 'M'],
  C172: ['Cessna 172', 2, 'L'],
  P28A: ['Piper PA-28', 2, 'L'],
  DA40: ['Diamond DA40', 2, 'L'],
  DR40: ['Robin DR400', 2, 'L'],
  PC12: ['Pilatus PC-12', 6, 'L'],
  EC45: ['Airbus H145 rescue helicopter', 4, 'L'],
  C30J: ['C-130J Hercules', 6, 'H'],
  FGTR: ['Two fighters in formation', 2, 'M'],
  FGTB: ['Strike fighter with bombs', 1, 'M'],
  UAV: ['Unmanned reconnaissance aircraft', 0, 'L'],
  GLID: ['Glider (Schleicher ASK 21)', 2, 'L'],
  BALN: ['Weather balloon with radiosonde', 0, 'L'],
  PRIM: ['Primary radar return', 0, 'L'],
  C17: ['Boeing C-17 Globemaster III', 5, 'H'],
  A400: ['Airbus A400M Atlas', 4, 'H'],
  A332: ['Airbus A330 MRTT', 8, 'H'],
};
const LONG = new Set(['A333', 'A343', 'A359', 'A388', 'B788', 'B789', 'B763', 'B77W', 'B77L', 'B748', 'MD11']);
const LEIS = ['LEPA', 'LPPT', 'LMML', 'LGAV', 'GMMN', 'LICC', 'LIRN', 'LEBL', 'HECA', 'LFMN', 'MMUN', 'CYVR', 'VTBS'];
const BIZNET = ['EGGW', 'LFPB', 'LFMN', 'EGLL', 'EDDM', 'EDDF', 'EHAM', 'LEPA', 'LIRF', 'LEMD', 'LGAV', 'LFPG'];
// c ICAO designator · tel radio telephony · f fleet [type, registration pattern, weight] · fn flight numbers [from, to, share of letter-and-number callsigns]
// sw weight at each Swiss airport · hub its home airports abroad · net where a Swiss carrier flies · ov/any weight as overflight
const AIRLINES = [
  {
    c: 'SWR',
    tel: 'SWISS',
    name: 'Swiss International Air Lines',
    home: 'Switzerland',
    fn: [100, 2999, 0.55],
    sw: { LSZH: 52, LSGG: 16, LFSB: 2, LSZA: 1 },
    net: 'all',
    f: [
      ['BCS1', 'HB-JB[A-I]', 8],
      ['BCS3', 'HB-JC[A-U]', 20],
      ['A320', 'HB-IJ[B-R]', 7],
      ['A20N', 'HB-JD[A-M]', 10],
      ['A321', 'HB-IO[C-M]', 4],
      ['A21N', 'HB-JP[A-F]', 6],
      ['A333', 'HB-JH[A-N]', 6],
      ['A343', 'HB-JM[A-C]', 2],
      ['B77W', 'HB-JN[A-L]', 6],
      ['A359', 'HB-IF[A-C]', 2],
    ],
  },
  {
    c: 'EDW',
    tel: 'EDELWEISS',
    name: 'Edelweiss Air',
    home: 'Switzerland',
    fn: [10, 699, 0.15],
    sw: { LSZH: 9, LSGG: 1 },
    net: LEIS,
    f: [
      ['A320', 'HB-IH[X-Z]', 3],
      ['A320', 'HB-IJ[U-W]', 3],
      ['A320', 'HB-JL[P-S]', 3],
      ['A20N', 'HB-JDB', 1],
      ['A343', 'HB-JM[D-F]', 2],
      ['A359', 'HB-IH[A-F]', 4],
    ],
  },
  {
    c: 'OAW',
    tel: 'HELVETIC',
    name: 'Helvetic Airways',
    home: 'Switzerland',
    fn: [1000, 9999, 0.05],
    sw: { LSZH: 6, LSZB: 7, LSGG: 1, LSGS: 1.5, LSZA: 2, LSZR: 1 },
    net: 'eu',
    f: [
      ['E290', 'HB-AZ[A-H]', 8],
      ['E295', 'HB-AZ[I-L]', 4],
      ['E190', 'HB-JV[L-R]', 3],
    ],
  },
  {
    c: 'EZS',
    tel: 'TOPSWISS',
    name: 'easyJet Switzerland',
    home: 'Switzerland',
    fn: [1000, 1999, 0.75],
    sw: { LSGG: 38, LFSB: 40 },
    net: 'eu',
    f: [
      ['A320', 'HB-JX[A-V]', 20],
      ['A320', 'HB-JZ[X-Z]', 3],
      ['A319', 'HB-JY[A-N]', 3],
      ['A20N', 'HB-AY[M-R]', 5],
    ],
  },
  {
    c: 'SAZ',
    tel: 'SWISS AMBULANCE',
    name: 'Rega, Swiss Air-Rescue (ambulance jet)',
    home: 'Switzerland',
    fn: [10, 99, 0],
    sw: { LSZH: 0.8 },
    net: 'eu',
    biz: true,
    f: [['CL60', 'HB-JW[A-C]', 1]],
  },
  {
    c: 'DLH',
    tel: 'LUFTHANSA',
    name: 'Lufthansa',
    home: 'Germany',
    fn: [100, 2999, 0.35],
    sw: { LSZH: 4, LSGG: 3, LFSB: 0.5 },
    hub: ['EDDF', 'EDDM'],
    ov: 3,
    f: [
      ['A20N', 'D-AIN[A-Z]', 6],
      ['A320', 'D-AIZ[A-Z]', 4],
      ['A321', 'D-AIS[A-Z]', 3],
      ['A21N', 'D-AIE[A-Z]', 3],
      ['A359', 'D-AIX[A-P]', 3],
      ['B748', 'D-ABY[A-T]', 1],
    ],
  },
  {
    c: 'CLH',
    tel: 'HANSALINE',
    name: 'Lufthansa CityLine',
    home: 'Germany',
    fn: [1000, 1999, 0.3],
    sw: { LSZH: 1.5, LSGG: 1 },
    hub: ['EDDM', 'EDDF'],
    ov: 1,
    f: [['CRJ9', 'D-ACN[A-Z]', 1]],
  },
  {
    c: 'AUA',
    tel: 'AUSTRIAN',
    name: 'Austrian Airlines',
    home: 'Austria',
    fn: [100, 999, 0.2],
    sw: { LSZH: 2.5, LSGG: 1.5 },
    hub: ['LOWW'],
    ov: 2,
    f: [
      ['A320', 'OE-LB[A-Z]', 4],
      ['A20N', 'OE-LZ[A-F]', 2],
      ['E195', 'OE-LW[A-K]', 3],
      ['B789', 'OE-LP[J-M]', 1],
    ],
  },
  {
    c: 'BAW',
    tel: 'SPEEDBIRD',
    name: 'British Airways',
    home: 'United Kingdom',
    fn: [700, 999, 0.45],
    sw: { LSZH: 3, LSGG: 7, LFSB: 1 },
    hub: ['EGLL'],
    ov: 2,
    f: [
      ['A320', 'G-EUU[A-Y]', 5],
      ['A20N', 'G-TTN[A-R]', 3],
      ['A21N', 'G-NEO[P-Z]', 2],
      ['B77W', 'G-STB[A-L]', 1],
      ['B789', 'G-ZBK[A-S]', 1],
    ],
  },
  {
    c: 'EZY',
    tel: 'EASY',
    name: 'easyJet',
    home: 'United Kingdom',
    fn: [1000, 8999, 0.8],
    sw: { LSGG: 5, LFSB: 3, LSZH: 1.5 },
    hub: ['EGKK', 'EGGW'],
    any: 2,
    f: [
      ['A320', 'G-EZ[O-W][A-Z]', 5],
      ['A20N', 'G-UZH[A-Z]', 3],
      ['A21N', 'G-UZM[A-Z]', 1],
    ],
  },
  {
    c: 'EJU',
    tel: 'ALPINE',
    name: 'easyJet Europe',
    home: 'Austria',
    fn: [1000, 8999, 0.8],
    sw: { LSGG: 4, LFSB: 6, LSZH: 1 },
    hub: ['LIPZ', 'LIRN', 'LEBL', 'LPPT', 'LFPG', 'EHAM', 'EDDB'],
    any: 2,
    f: [
      ['A320', 'OE-I[J-Z][A-Z]', 5],
      ['A20N', 'OE-LS[A-Z]', 2],
    ],
  },
  {
    c: 'AFR',
    tel: 'AIRFRANS',
    name: 'Air France',
    home: 'France',
    fn: [1000, 1999, 0.5],
    sw: { LSZH: 2, LSGG: 4, LFSB: 1 },
    hub: ['LFPG'],
    ov: 2,
    f: [
      ['A320', 'F-GKX[A-Z]', 3],
      ['BCS3', 'F-HZU[A-Z]', 4],
      ['A20N', 'F-HXK[A-Z]', 2],
      ['A359', 'F-HTY[A-Z]', 1],
    ],
  },
  {
    c: 'KLM',
    tel: 'KLM',
    name: 'KLM Royal Dutch Airlines',
    home: 'Netherlands',
    fn: [1900, 1999, 0.4],
    sw: { LSZH: 2, LSGG: 2.5, LFSB: 2 },
    hub: ['EHAM'],
    ov: 2,
    f: [
      ['B738', 'PH-BX[A-Z]', 4],
      ['B789', 'PH-BH[A-Z]', 1],
    ],
  },
  {
    c: 'KLC',
    tel: 'CITY',
    name: 'KLM Cityhopper',
    home: 'Netherlands',
    fn: [1900, 1999, 0.3],
    sw: { LSZH: 1, LSGG: 1, LFSB: 1.5 },
    hub: ['EHAM'],
    ov: 1,
    f: [['E295', 'PH-NX[A-Z]', 1]],
  },
  {
    c: 'EWG',
    tel: 'EUROWINGS',
    name: 'Eurowings',
    home: 'Germany',
    fn: [1, 9999, 0.6],
    sw: { LSZH: 2.5, LSGG: 1, LFSB: 2 },
    hub: ['EDDH', 'EDDB'],
    any: 1.5,
    f: [
      ['A320', 'D-AEW[A-Z]', 3],
      ['A319', 'D-AGW[A-Z]', 2],
    ],
  },
  {
    c: 'RYR',
    tel: 'RYANAIR',
    name: 'Ryanair',
    home: 'Ireland',
    fn: [1, 9999, 0.85],
    sw: { LFSB: 2 },
    hub: ['EIDW', 'LIRF', 'LEMD', 'LEBL', 'LEPA', 'LPPT', 'EPWA', 'LMML'],
    any: 3,
    f: [
      ['B738', 'EI-[D-G][A-Z][A-Z]', 6],
      ['B38M', 'EI-[HI][A-Z][A-Z]', 3],
    ],
  },
  {
    c: 'WZZ',
    tel: 'WIZZ AIR',
    name: 'Wizz Air',
    home: 'Hungary',
    fn: [1000, 9999, 0.6],
    sw: { LFSB: 5, LSGG: 2 },
    hub: ['LHBP', 'EPWA', 'LBSF'],
    any: 2,
    f: [
      ['A21N', 'HA-LV[A-Z]', 4],
      ['A321', 'HA-LX[A-Z]', 2],
    ],
  },
  {
    c: 'ITY',
    tel: 'ITARROW',
    name: 'ITA Airways',
    home: 'Italy',
    fn: [500, 599, 0.3],
    sw: { LSZH: 1, LSGG: 1 },
    hub: ['LIRF'],
    ov: 2,
    f: [
      ['A20N', 'EI-HD[A-Z]', 2],
      ['A320', 'EI-DT[A-Z]', 2],
      ['BCS1', 'EI-HH[A-Z]', 1],
    ],
  },
  {
    c: 'IBE',
    tel: 'IBERIA',
    name: 'Iberia',
    home: 'Spain',
    fn: [3400, 3499, 0.2],
    sw: { LSZH: 1, LSGG: 1.5 },
    hub: ['LEMD'],
    ov: 1.5,
    f: [
      ['A20N', 'EC-N[A-Z][A-Z]', 3],
      ['A321', 'EC-J[A-Z][A-Z]', 1],
    ],
  },
  {
    c: 'VLG',
    tel: 'VUELING',
    name: 'Vueling',
    home: 'Spain',
    fn: [6000, 8999, 0.5],
    sw: { LSZH: 1.5, LSGG: 2, LFSB: 1 },
    hub: ['LEBL', 'LEPA'],
    any: 1.5,
    f: [
      ['A320', 'EC-M[A-Z][A-Z]', 3],
      ['A20N', 'EC-N[A-Z][A-Z]', 2],
    ],
  },
  {
    c: 'TAP',
    tel: 'AIR PORTUGAL',
    name: 'TAP Air Portugal',
    home: 'Portugal',
    fn: [900, 999, 0.2],
    sw: { LSZH: 1, LSGG: 3, LFSB: 0.5 },
    hub: ['LPPT'],
    ov: 1,
    f: [
      ['A20N', 'CS-TV[A-Z]', 3],
      ['A21N', 'CS-TJ[A-Z]', 2],
    ],
  },
  {
    c: 'THY',
    tel: 'TURKISH',
    name: 'Turkish Airlines',
    home: 'Türkiye',
    fn: [1900, 1999, 0.3],
    sw: { LSZH: 2, LSGG: 2, LFSB: 2 },
    hub: ['LTFM'],
    ov: 3,
    f: [
      ['A21N', 'TC-LS[A-Z]', 4],
      ['B38M', 'TC-LC[A-Z]', 2],
      ['A333', 'TC-JN[A-Z]', 1],
    ],
  },
  {
    c: 'PGT',
    tel: 'SUNTURK',
    name: 'Pegasus Airlines',
    home: 'Türkiye',
    fn: [1000, 1999, 0.3],
    sw: { LFSB: 2, LSGG: 1, LSZH: 0.5 },
    hub: ['LTFM'],
    ov: 1,
    f: [
      ['A20N', 'TC-NB[A-Z]', 3],
      ['A21N', 'TC-RB[A-Z]', 1],
    ],
  },
  {
    c: 'AEE',
    tel: 'AEGEAN',
    name: 'Aegean Airlines',
    home: 'Greece',
    fn: [300, 399, 0.2],
    sw: { LSZH: 1, LSGG: 1 },
    hub: ['LGAV'],
    ov: 1,
    f: [
      ['A20N', 'SX-NE[A-Z]', 2],
      ['A21N', 'SX-NA[A-Z]', 1],
    ],
  },
  {
    c: 'SAS',
    tel: 'SCANDINAVIAN',
    name: 'Scandinavian Airlines',
    home: 'Scandinavia',
    fn: [1600, 1699, 0.3],
    sw: { LSZH: 1.5, LSGG: 1 },
    hub: ['EKCH', 'ESSA', 'ENGM'],
    ov: 1,
    f: [
      ['A20N', 'SE-RO[A-Z]', 2],
      ['A20N', 'LN-RG[A-Z]', 1],
    ],
  },
  {
    c: 'UAE',
    tel: 'EMIRATES',
    name: 'Emirates',
    home: 'United Arab Emirates',
    fn: [80, 99, 0],
    sw: { LSZH: 1.5, LSGG: 1.5 },
    hub: ['OMDB'],
    ov: 2,
    f: [
      ['B77W', 'A6-E[C-Q][A-Z]', 3],
      ['A388', 'A6-E[O-V][A-Z]', 2],
    ],
  },
  {
    c: 'QTR',
    tel: 'QATARI',
    name: 'Qatar Airways',
    home: 'Qatar',
    fn: [90, 99, 0],
    sw: { LSZH: 1, LSGG: 1 },
    hub: ['OTHH'],
    ov: 1.5,
    f: [
      ['A359', 'A7-AL[A-Z]', 2],
      ['B788', 'A7-BC[A-Z]', 1],
    ],
  },
  {
    c: 'SIA',
    tel: 'SINGAPORE',
    name: 'Singapore Airlines',
    home: 'Singapore',
    fn: [340, 349, 0],
    sw: { LSZH: 0.6 },
    hub: ['WSSS'],
    ov: 1,
    f: [['A359', '9V-SM[A-Z]', 1]],
  },
  {
    c: 'CPA',
    tel: 'CATHAY',
    name: 'Cathay Pacific',
    home: 'Hong Kong',
    fn: [380, 389, 0],
    sw: { LSZH: 0.5 },
    hub: ['VHHH'],
    ov: 1,
    f: [['A359', 'B-LR[A-Z]', 1]],
  },
  {
    c: 'AIC',
    tel: 'AIRINDIA',
    name: 'Air India',
    home: 'India',
    fn: [100, 199, 0],
    sw: {},
    hub: ['VIDP'],
    ov: 1,
    f: [['B788', 'VT-AN[A-Z]', 1]],
  },
  {
    c: 'THA',
    tel: 'THAI',
    name: 'Thai Airways',
    home: 'Thailand',
    fn: [970, 979, 0],
    sw: { LSZH: 0.5 },
    hub: ['VTBS'],
    ov: 1,
    f: [['B77W', 'HS-TK[A-Z]', 1]],
  },
  {
    c: 'ACA',
    tel: 'AIR CANADA',
    name: 'Air Canada',
    home: 'Canada',
    fn: [800, 899, 0],
    sw: { LSZH: 0.6, LSGG: 0.6 },
    hub: ['CYUL', 'CYVR'],
    ov: 1,
    f: [
      ['B789', 'C-FG[A-Z][A-Z]', 1],
      ['A333', 'C-GF[A-Z][A-Z]', 1],
    ],
  },
  {
    c: 'UAL',
    tel: 'UNITED',
    name: 'United Airlines',
    home: 'United States',
    fn: [50, 99, 0],
    sw: { LSZH: 0.6, LSGG: 0.6 },
    hub: ['KJFK', 'KORD'],
    ov: 1,
    f: [
      ['B763', 'N6[4-9]#UA', 1],
      ['B789', 'N2##UA', 1],
    ],
  },
  {
    c: 'DAL',
    tel: 'DELTA',
    name: 'Delta Air Lines',
    home: 'United States',
    fn: [100, 299, 0],
    sw: { LSZH: 0.4 },
    hub: ['KJFK', 'KBOS'],
    ov: 1,
    f: [['A333', 'N8##NW', 1]],
  },
  {
    c: 'FDX',
    tel: 'FEDEX',
    name: 'FedEx Express',
    home: 'United States',
    fn: [1, 99, 0],
    sw: {},
    hub: ['KJFK', 'VHHH', 'OMDB'],
    any: 0.6,
    cargo: true,
    f: [
      ['MD11', 'N5##FE', 1],
      ['B77L', 'N8##FD', 1],
    ],
  },
  {
    c: 'CLX',
    tel: 'CARGOLUX',
    name: 'Cargolux',
    home: 'Luxembourg',
    fn: [700, 799, 0],
    sw: {},
    hub: ['VHHH', 'OMDB', 'OTHH', 'LIRF'],
    any: 0.4,
    cargo: true,
    f: [['B748', 'LX-VC[A-Z]', 1]],
  },
  {
    c: 'BCS',
    tel: 'EUROTRANS',
    name: 'European Air Transport (DHL)',
    home: 'Germany',
    fn: [1, 9999, 0.3],
    sw: { LFSB: 0.6, LSGG: 0.4 },
    hub: ['EDDF', 'LIRF', 'LEMD'],
    any: 0.8,
    cargo: true,
    f: [['A306', 'D-AEA[A-Z]', 1]],
  },
  {
    c: 'NJE',
    tel: 'FRACTION',
    name: 'NetJets Europe',
    home: 'Portugal',
    fn: [100, 999, 0.8],
    sw: { LSGG: 5, LSZH: 2, LSGS: 2, LSZA: 1.5, LSZB: 1, LSZR: 1 },
    net: 'biz',
    biz: true,
    any: 0.5,
    f: [
      ['E55P', 'CS-PH[A-Z]', 3],
      ['C68A', 'CS-LT[A-Z]', 2],
      ['CL35', 'CS-CH[A-Z]', 2],
      ['GL7T', 'CS-GL[A-Z]', 1],
    ],
  },
  {
    c: 'VJT',
    tel: 'VISTA MALTA',
    name: 'VistaJet',
    home: 'Malta',
    fn: [100, 999, 0.3],
    sw: { LSGG: 3, LSZH: 1.5, LSGS: 1.5, LSZA: 0.8 },
    net: 'biz',
    biz: true,
    any: 0.4,
    f: [
      ['CL35', '9H-VC[A-Z]', 2],
      ['GL7T', '9H-VI[A-Z]', 1],
    ],
  },
  {
    priv: true,
    c: '',
    tel: '',
    name: 'Private business jet',
    home: 'Switzerland',
    fn: [0, 0, 0],
    sw: { LSGG: 4, LSZH: 2, LSZB: 3, LSZA: 2, LSGS: 2, LSZR: 2, LFSB: 1 },
    net: 'biz',
    biz: true,
    f: [
      ['PC24', 'HB-VP[A-Z]', 3],
      ['C68A', 'HB-J[F-S][A-Z]', 2],
      ['CL35', 'HB-JG[A-Z]', 1],
      ['GL7T', 'HB-JU[A-Z]', 1],
    ],
  },
];
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  LT = 'ABCDEFGHJKLMNPRSTUVWXYZ';
function regGen(p) {
  return p.replace(/\[([^\]]+)\]|\?|#/g, (m, set) => {
    if (m === '?') return AZ[ri(0, 25)];
    if (m === '#') return String(ri(0, 9));
    let s = '';
    for (let i = 0; i < set.length; i++) {
      if (set[i + 1] === '-' && set[i + 2]) {
        for (let k = set.charCodeAt(i); k <= set.charCodeAt(i + 2); k++) s += String.fromCharCode(k);
        i += 2;
      } else s += set[i];
    }
    return s[ri(0, s.length - 1)];
  });
}
const wpickA = list => {
  const t = list.reduce((s, o) => s + o[2], 0);
  let r = Math.random() * t;
  for (const o of list) {
    if ((r -= o[2]) <= 0) return o;
  }
  return list[0];
};
function flightNo(al, long) {
  const [lo, hi, an] = al.fn;
  if (long) return String(ri(lo, Math.min(hi, lo + 99)));
  if (Math.random() < an)
    return Math.random() < 0.55 ? `${ri(1, 99)}${pick(LT)}${pick(LT)}` : `${ri(1, 999)}${pick(LT)}`;
  return String(ri(lo, hi));
}
const hasLong = al => al.f.some(x => LONG.has(x[0])),
  hasShort = al => al.f.some(x => !LONG.has(x[0]));
function aptAirline(apt) {
  return wpick(AIRLINES.filter(al => al.sw[apt.id] > 0).map(al => ({ al, w: al.sw[apt.id] }))).al;
}
function farFor(al, apt) {
  const ids =
    al.hub ||
    (al.net === 'all'
      ? FAR.map(f => f.id)
      : al.net === 'eu'
        ? FAR.filter(f => !f.long).map(f => f.id)
        : al.net === 'biz'
          ? BIZNET
          : al.net);
  let c = FAR.filter(f => ids.includes(f.id));
  if (!hasLong(al)) c = c.filter(f => !f.long);
  if (!hasShort(al)) c = c.filter(f => f.long);
  if (apt && apt.id !== 'LSZH' && apt.id !== 'LSGG') c = c.filter(f => !f.long);
  return c.length ? wpick(c) : wpick(FAR.filter(f => !f.long));
}
function ovfAirline(o, d) {
  const long = o.long || d.long;
  const L = AIRLINES.map(al => {
    if (al.priv || al.c === 'SAZ' || al.home === 'Switzerland') return { al, w: 0 };
    let w = (al.any || 0) + (al.hub && (al.hub.includes(o.id) || al.hub.includes(d.id)) ? (al.ov || 0) * 3 : 0);
    if (long ? !hasLong(al) : !hasShort(al)) w = 0;
    return { al, w };
  }).filter(x => x.w > 0);
  return L.length ? wpick(L).al : AIRLINES.find(x => x.c === 'DLH');
}
const squawk = () => {
  let s;
  do {
    s = Array.from({ length: 4 }, () => ri(0, 7)).join('');
  } while (['7500', '7600', '7700', '7000', '2000', '1200', '7400', '0000'].includes(s));
  return s;
};
