// ============================================================
// HOLMES' LONDON 1888 — GEOGRAFIE, STRASSENGRAPH & FALL I
// Reine Daten und Mathematik (ohne Three.js), damit Straßen, Brücken,
// Bebauung und Kutschfahrt nachweislich dieselbe Geometrie nutzen.
// ============================================================
export const WORLD_W = 128;
export const WORLD_D = 104;

// ---------- Themse ----------
export const RIVER_HW = 3.7;          // halbe Flussbreite
export const WATER_Y = -0.62;
export const BANK_OFF = 5.5;          // Abstand Uferstraße/Brückenkopf zur Flussmitte
const THAMES_PTS = [
  [-16, 66], [-12, 54], [-9, 44], [-6, 34], [-4.5, 24], [-3.5, 13], [1, 5], [9, 0.5],
  [20, -1], [32, 0], [44, 3], [54, 6], [66, 10], [78, 14],
];
function catmull(p0, p1, p2, p3, t) {
  const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}
export const RIVER = (() => {
  const out = [];
  for (let i = 1; i < THAMES_PTS.length - 2; i++)
    for (let k = 0; k < 24; k++) out.push(catmull(THAMES_PTS[i - 1], THAMES_PTS[i], THAMES_PTS[i + 1], THAMES_PTS[i + 2], k / 24));
  return out.map((p, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
    return { x: p[0], z: p[1], tx, tz, nx: tz, nz: -tx };   // n zeigt zum Nord-/Westufer
  });
})();
export function riverNearest(x, z) {
  let best = 0, bd = 1e9;
  for (let i = 0; i < RIVER.length; i++) {
    const d = (RIVER[i].x - x) ** 2 + (RIVER[i].z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: Math.sqrt(bd) };
}
export const distToThames = (x, z) => riverNearest(x, z).d;

// ---------- Brücken: Achse steht exakt senkrecht zum Fluss ----------
function bridge(id, name, gx, gz, rail = false) {
  const { i } = riverNearest(gx, gz), p = RIVER[i];
  return { id, name, rail, i, x: p.x, z: p.z, nx: p.nx, nz: p.nz,
    n: [p.x + p.nx * BANK_OFF, p.z + p.nz * BANK_OFF], s: [p.x - p.nx * BANK_OFF, p.z - p.nz * BANK_OFF] };
}
export const BRIDGES = [
  bridge('vauxhall', 'Vauxhall Bridge', -9.8, 46.5),
  bridge('lambeth', 'Lambeth Bridge', -5.8, 33.4),
  bridge('westminster', 'Westminster Bridge', -4.2, 19.3),
  bridge('charing', 'Charing Cross Railway Bridge', -1.6, 8.6, true),
  bridge('waterloo', 'Waterloo Bridge', 6.4, 1.6),
  bridge('blackfriars', 'Blackfriars Bridge', 19.4, -1),
  bridge('blackfriars_rail', 'Blackfriars Railway Bridge', 23.4, -1, true),
  bridge('southwark', 'Southwark Bridge', 34, 0.3),
  bridge('london', 'London Bridge', 43.6, 3),
];
const BR = Object.fromEntries(BRIDGES.map(b => [b.id, b]));
export const DECK_TOP = 1.24;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const deckProfile = u => DECK_TOP * (1 - sm(0.6, BANK_OFF, Math.abs(u)));
/** Fahrbahnhöhe: 0 an Land, gewölbte Fahrbahn auf Straßenbrücken. */
export function roadY(x, z) {
  for (const b of BRIDGES) {
    if (b.rail) continue;
    const dx = x - b.x, dz = z - b.z, u = dx * b.nx + dz * b.nz, v = dx * -b.nz + dz * b.nx;
    if (Math.abs(u) < BANK_OFF && Math.abs(v) < 1.35) return deckProfile(u);
  }
  return 0;
}

// ---------- Parks ----------
export const PARKS = [
  { name: "Regent's Park", x: -49.5, z: -40.3, rx: 11.6, rz: 9.2 },
  { name: 'Hyde Park', x: -55.6, z: 4, rx: 7.6, rz: 10.6 },
  { name: 'Green Park', x: -35.2, z: 14.4, rx: 5.2, rz: 3.4 },
  { name: 'Palace Gardens', x: -41, z: 23, rx: 4.6, rz: 4.6 },
  { name: "St. James's Park", x: -21.9, z: 15.8, rx: 5, rz: 3.3 },
  { name: "Archbishop's Park", x: 2.4, z: 26.8, rx: 2.5, rz: 4.4 },
  { name: 'Russell Square', x: -14.5, z: -28.6, rx: 2.7, rz: 2.3, rect: true },
  { name: "Lincoln's Inn Fields", x: 3.6, z: -10.4, rx: 2.6, rz: 1.9, rect: true },
  { name: 'Coram Fields', x: 5.4, z: -27, rx: 3, rz: 2.4, rect: true },
  { name: 'Finsbury Circus', x: 38.6, z: -21, rx: 2.4, rz: 2, },
];
export const LAKES = [[-52.5, -39.5, 4.6, 1.5, -0.6], [-55.8, 7.5, 4.4, 1.1, 0.35], [-22, 15.9, 3.6, 0.75, -0.12], [-41.4, 23.4, 1.7, 0.9, 0.3]];
export function isInPark(x, z, pad = 0) {
  return PARKS.some(p => {
    const nx = (x - p.x) / (p.rx + pad), nz = (z - p.z) / (p.rz + pad);
    return p.rect ? Math.abs(nx) < 1 && Math.abs(nz) < 1 : nx * nx + nz * nz < 1;
  });
}

// ---------- Wahrzeichen (fp = halbe Grundfläche bzw. Radius) ----------
export const LANDMARKS = [
  { id: 'baker', code: '221B', district: 'NW', name: '221B Baker Street', type: 'home', x: -43.6, z: -20, fp: [1.6, 3.1], top: 5.4, roadNode: 'baker',
    desc: 'Wohnung und Arbeitszimmer von Sherlock Holmes und Dr. John H. Watson bei Mrs. Hudson. Hinter dem warm erleuchteten Erkerfenster im ersten Stock beginnt jeder Fall.' },
  { id: 'scotland', code: '13 SW', district: 'SW', name: 'New Scotland Yard', type: 'police', x: -11.9, z: 13.4, fp: [1.25, 2.1], top: 5.6, roadNode: 'whitehall',
    desc: 'Hauptquartier der Metropolitan Police am Victoria Embankment. Wirkungsstätte von Inspector Lestrade und den Akten der Mordkommission.' },
  { id: 'parliament', code: '16 SW', district: 'SW', name: 'Houses of Parliament', type: 'landmark', x: -10.3, z: 25.6, fp: [1.6, 4.6], top: 12.6, roadNode: 'parliament',
    desc: 'Palace of Westminster mit dem berühmten Glockenturm Big Ben. Seine beleuchteten Zifferblätter leuchten selbst durch den dichtesten Themse-Nebel.' },
  { id: 'abbey', code: '17 SW', district: 'SW', name: 'Westminster Abbey', type: 'landmark', x: -19, z: 23.4, fp: [3, 1.8], top: 5.8, roadNode: 'abbey',
    desc: 'Ehrwürdige gotische Krönungskirche westlich des Parlaments — Ruhestätte britischer Monarchen, Dichter und Staatsmänner.' },
  { id: 'buckingham', code: '35 SW', district: 'SW', name: 'Buckingham Palace', type: 'landmark', x: -33.6, z: 22.2, fp: [2.4, 3.6], top: 4.4, roadNode: 'buckingham',
    desc: 'Residenz Königin Viktorias am westlichen Ende der Prachtstraße The Mall, umgeben von Green Park und St. James’s Park.' },
  { id: 'trafalgar', code: '24 SW', district: 'SW', name: 'Trafalgar Square', type: 'landmark', x: -16.2, z: 1.4, fp: [3.1, 3.3], top: 7.6, roadNode: 'trafalgar',
    desc: 'Herz des viktorianischen West End mit der 52 Meter hohen Nelsonsäule, National Gallery, Brunnen und ständigem Kutschenverkehr.' },
  { id: 'museum', code: '38 WC', district: 'WC', name: 'British Museum', type: 'landmark', x: -14.5, z: -19.6, fp: [4, 3.6], top: 4.6, roadNode: 'museum',
    desc: 'Monumentaler klassizistischer Säulenbau in Bloomsbury. Im runden Lesesaal recherchiert Holmes seltene Chroniken, Stammbäume und Geheimschriften.' },
  { id: 'stpauls', code: '33 EC', district: 'EC', name: "St. Paul's Cathedral", type: 'landmark', x: 30, z: -11.7, fp: [4.3, 2.9], top: 11.4, roadNode: 'stpauls',
    desc: 'Sir Christopher Wrens gewaltige Barockkuppel überragt die gesamte City of London — ein unverfehlbares Wahrzeichen am Horizont.' },
  { id: 'tower', code: '15 EC', district: 'EC', name: 'Tower of London', type: 'landmark', x: 57.4, z: -2.6, fp: [3.8, 3.6], top: 6.4, roadNode: 'tower',
    desc: 'Mittelalterliche Festung am Ostufer der City: White Tower, Zinnenmauern, Kronjuwelen und Jahrhunderte finsterer Geschichte.' },
  { id: 'millbank', code: '23 SW', district: 'SW', name: 'Millbank Prison', type: 'police', x: -19.8, z: 39.4, fp: 4.7, top: 4.6, roadNode: 'millbank',
    desc: 'Das markante sechseckige Panoptikum-Gefängnis am Themseufer — auf der Originalkarte sofort an seiner Sternform zu erkennen.' },
  { id: 'waterloo', code: '37 SE', district: 'SE', name: 'Waterloo Station', type: 'station', x: 11.8, z: 15.2, fp: [3.1, 3.7], top: 4.6, roadNode: 'waterloo',
    desc: 'Riesiger Kopfbahnhof südlich der Waterloo Bridge. Knotenpunkt für Dampfzüge nach Surrey, Hampshire und zu den Südost-Docks.' },
  { id: 'victoria', code: '37 SW', district: 'SW', name: 'Victoria Station', type: 'station', x: -35, z: 35, fp: [3.1, 3.7], top: 4.6, roadNode: 'victoria',
    desc: 'Tor zum Kontinent: Von hier dampfen die Expresszüge nach Dover und zum Ärmelkanal ab.' },
  { id: 'euston', code: '52 NW', district: 'NW', name: 'Euston & St. Pancras', type: 'station', x: -23.5, z: -40.8, fp: [3.8, 3.9], top: 6.6, roadNode: 'euston',
    desc: 'Die großen nördlichen Eisenbahnhallen aus Eisen, Glas und rotem Backstein — Ausgangspunkt für Reisen in die Midlands und nach Schottland.' },
  { id: 'liverpool', code: '76 EC', district: 'EC', name: 'Liverpool Street Station', type: 'station', x: 53.8, z: -22.4, fp: [3.1, 3.7], top: 4.6, roadNode: 'liverpool',
    desc: 'Geschäftiger Ostbahnhof der City of London am Tor zum geheimnisvollen East End und nach Whitechapel.' },
  { id: 'bowstreet', code: '73 WC', district: 'WC', name: 'Bow Street & Covent Garden', type: 'police', x: -7.6, z: -7.6, fp: [1.9, 2.1], top: 4.4, roadNode: 'bowstreet',
    desc: 'Ältestes Polizeigericht Londons direkt neben den pulsierenden Markthallen und Theatern von Covent Garden.' },
];

// ---------- Straßengraph: EINZIGE Quelle für Zeichnung, Bebauungs-Sperrzone und Fahrt ----------
const bank = (id, off = BANK_OFF) => { const p = RIVER[riverNearest(id[0], id[1]).i]; return [p.x + p.nx * off, p.z + p.nz * off]; };
export const ROAD_NODES = {
  // Norden: Marylebone / Euston / City Road
  marylebone_w: [-63.4, -26], marylebone: [-41, -27.2], euston: [-23.5, -34.4], kingscross: [-5.6, -39], angel: [16, -35], cityroad: [33, -32.5], shoreditch: [48.6, -31], north_e: [49, -51.4], north_c: [16.6, -51.4], north_w: [-6.4, -51.4],
  // Baker Street, Oxford Street, Holborn, Cheapside
  baker: [-40.3, -20], oxford_w0: [-63.4, -9.2], marblearch: [-46.6, -9.8], oxford_w: [-39.8, -10.6], oxford_r: [-31, -11.5], oxford_c: [-24, -12.4], museum: [-14.5, -13.4], holborn: [-4.8, -14.2], farringdon: [16.4, -16.6], cheapside: [32, -17.6], bank: [45, -12.4],
  tcr: [-23.9, -24], southampton: [-5.4, -26], grays: [16.2, -26],
  // City
  bishopsgate: [48.4, -17], liverpool: [48.6, -22.4], aldgate: [52.4, -11.5], whitechapel: [63.4, -13],
  ludgate: [19.4, -8.6], stpauls: [30, -6.7], queen_v: [34.2, -6.5], city_e: [45.2, -6.2], tower: [51.6, -4.2],
  // West End
  piccadilly: [-22.6, 0.6], pallmall: [-21.6, 8], trafalgar: [-14.5, 7.6], stmartins: [-11.4, -3], strand_w: [-10.6, 4.2], strand_c: [-1.6, -4.8], bowstreet: [-4.3, -8.4], fleet: [8.4, -7.2],
  picc_m: [-33, 6.6], hydecorner: [-45.4, 13], knightsbridge: [-63.4, 19.4], parklane: [-46, 2],
  // Westminster & Süd-West
  mall_w: [-28.6, 13], buckingham: [-29.2, 22], vic_st: [-29, 29.2], victoria: [-35, 29.4], chelsea: [-47, 31], chelsea_w: [-63.4, 35.5], whitehall: [-14.5, 13.6], parl_sq: [-14.4, 19.8], abbey: [-14.4, 23.4], parliament: [-14.4, 26.2], horseferry: [-14.2, 29.9], pimlico: [-27.4, 40], pimlico_s: [-24.6, 47.4], sw_edge: [-26, 51.4], millbank: bank([-7.6, 39.4], 5.6),
  // Uferstraße (Victoria Embankment)
  emb1: bank([-3.5, 14]), emb2: bank([-1.6, 8.6]), emb3: bank([1.6, 4.4]), emb4: bank([13, -0.4]),
  // Brückenköpfe
  vauxhall_n: BR.vauxhall.n, vauxhall_s: BR.vauxhall.s, lambeth_n: BR.lambeth.n, lambeth_s: BR.lambeth.s,
  westminster_n: BR.westminster.n, westminster_s: BR.westminster.s, waterloo_n: BR.waterloo.n, waterloo_s: BR.waterloo.s,
  blackfriars_n: BR.blackfriars.n, blackfriars_s: BR.blackfriars.s, southwark_n: BR.southwark.n, southwark_s: BR.southwark.s,
  london_n: BR.london.n, london_s: BR.london.s,
  // Süden
  waterloo: [11.8, 9.4], bf_road: [19.4, 11], stgeorge: [20.4, 25.6], westm_rd: [12.4, 21.6], lambeth_rd: [12.6, 34.6], elephant: [28.4, 34], borough: [32.6, 21], southwark_st: [33.6, 13.6], tooley: [40.6, 15], bermondsey: [52, 14.6], bermondsey_e: [63.4, 18.4], kennington: [10.6, 45.6], kenn_s: [14, 51.4], oldkent: [38, 43], oldkent_s: [40, 51.4], tower_br: [47.4, 28], se_edge: [63.4, 31],
};
export const ROAD_EDGES = [
  ['marylebone_w', 'marylebone', 'Marylebone Road'], ['marylebone', 'euston', 'Marylebone Road'], ['euston', 'kingscross', 'Euston Road'], ['kingscross', 'angel', 'Pentonville Road'], ['angel', 'cityroad', 'City Road'], ['cityroad', 'shoreditch', 'Old Street'],
  ['shoreditch', 'north_e'], ['angel', 'north_c'], ['kingscross', 'north_w'],
  ['marylebone', 'baker', 'Baker Street'], ['baker', 'oxford_w', 'Baker Street'],
  ['oxford_w0', 'marblearch', 'Bayswater Road'], ['marblearch', 'oxford_w'], ['oxford_w', 'oxford_r', 'Oxford Street'], ['oxford_r', 'oxford_c', 'Oxford Street'], ['oxford_c', 'museum', 'Oxford Street'], ['museum', 'holborn', 'High Holborn'], ['holborn', 'farringdon', 'Holborn'], ['farringdon', 'cheapside', 'Newgate Street'], ['cheapside', 'bank', 'Cheapside'],
  ['euston', 'tcr', 'Tottenham Court Road'], ['tcr', 'oxford_c'], ['kingscross', 'southampton', 'Southampton Row'], ['southampton', 'holborn'], ['angel', 'grays', "Gray's Inn Road"], ['grays', 'farringdon'], 
  ['bank', 'bishopsgate', 'Bishopsgate'], ['bishopsgate', 'liverpool'], ['liverpool', 'shoreditch'], ['bank', 'city_e'], ['bank', 'aldgate', 'Leadenhall'], ['aldgate', 'whitechapel', 'Whitechapel'], ['aldgate', 'tower'],
  ['farringdon', 'ludgate', 'Farringdon'], ['fleet', 'ludgate', 'Fleet Street'], ['ludgate', 'stpauls', 'Ludgate Hill'], ['stpauls', 'queen_v'], ['queen_v', 'city_e', 'Cannon Street'], ['city_e', 'tower', 'Eastcheap'], ['ludgate', 'blackfriars_n'], ['queen_v', 'southwark_n'], ['city_e', 'london_n'],
  ['oxford_r', 'piccadilly', 'Regent Street'], ['piccadilly', 'pallmall'], ['pallmall', 'trafalgar', 'Pall Mall'], ['trafalgar', 'strand_w'], ['strand_w', 'strand_c', 'Strand'], ['strand_c', 'fleet', 'Fleet Street'], ['museum', 'stmartins', "St. Martin's Lane"], ['stmartins', 'strand_w'], ['holborn', 'bowstreet', 'Bow Street'], ['bowstreet', 'strand_c'], ['strand_c', 'waterloo_n'],
  ['piccadilly', 'picc_m', 'Piccadilly'], ['picc_m', 'hydecorner', 'Piccadilly'], ['hydecorner', 'knightsbridge', 'Knightsbridge'], ['marblearch', 'parklane', 'Park Lane'], ['parklane', 'hydecorner'],
  ['pallmall', 'mall_w', 'The Mall'], ['mall_w', 'buckingham'], ['buckingham', 'vic_st'], ['vic_st', 'victoria'], ['victoria', 'chelsea', "King's Road"], ['chelsea', 'chelsea_w'], ['vic_st', 'horseferry', 'Victoria Street'],
  ['trafalgar', 'whitehall', 'Whitehall'], ['whitehall', 'parl_sq'], ['parl_sq', 'abbey'], ['abbey', 'parliament'], ['parliament', 'horseferry'], ['horseferry', 'lambeth_n'], ['lambeth_n', 'millbank', 'Millbank'], ['millbank', 'vauxhall_n'], ['vic_st', 'pimlico', 'Vauxhall Bridge Road'], ['pimlico', 'pimlico_s'], ['pimlico_s', 'vauxhall_n'], ['pimlico_s', 'sw_edge'],
  ['parl_sq', 'westminster_n'], ['westminster_n', 'emb1'], ['emb1', 'emb2', 'Victoria Embankment'], ['emb2', 'emb3'], ['emb3', 'waterloo_n'], ['waterloo_n', 'emb4', 'Victoria Embankment'], ['emb4', 'blackfriars_n'],
  ['vauxhall_n', 'vauxhall_s', '', true], ['lambeth_n', 'lambeth_s', '', true], ['westminster_n', 'westminster_s', '', true], ['waterloo_n', 'waterloo_s', '', true], ['blackfriars_n', 'blackfriars_s', '', true], ['southwark_n', 'southwark_s', '', true], ['london_n', 'london_s', '', true],
  ['westminster_s', 'westm_rd', 'Westminster Bridge Road'], ['westm_rd', 'stgeorge'], ['waterloo_s', 'waterloo'], ['waterloo', 'bf_road', 'Stamford Street'], ['blackfriars_s', 'bf_road'], ['bf_road', 'stgeorge', 'Blackfriars Road'], ['stgeorge', 'elephant'], ['bf_road', 'southwark_st', 'Southwark Street'], ['southwark_s', 'southwark_st'], ['southwark_st', 'borough'], ['southwark_st', 'tooley'], ['london_s', 'tooley'], ['tooley', 'borough'], ['borough', 'elephant', 'Borough High Street'],
  ['tooley', 'bermondsey', 'Tooley Street'], ['bermondsey', 'bermondsey_e'], ['tooley', 'tower_br'], ['tower_br', 'se_edge'], ['tower_br', 'elephant', 'New Kent Road'],
  ['lambeth_s', 'lambeth_rd', 'Lambeth Road'], ['lambeth_rd', 'elephant'], ['vauxhall_s', 'kennington', 'Kennington Lane'], ['kennington', 'elephant'], ['kennington', 'kenn_s'], ['elephant', 'oldkent', 'Old Kent Road'], ['oldkent', 'oldkent_s'],
].filter(([a, b]) => ROAD_NODES[a] && ROAD_NODES[b])
  .map(([a, b, name = '', isBridge = false]) => ({ a, b, name, bridge: isBridge, p: ROAD_NODES[a], q: ROAD_NODES[b] }));
export const ROADS = ROAD_EDGES.map(e => [e.p, e.q]);
export const ROAD_HW = 1.15;           // halbe Fahrbahnbreite
export const ROAD_CLEAR = 1.62;        // Fahrbahn + Gehweg: hier steht niemals ein Haus

export function distToSegment(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}
export function distToRoad(x, z) {
  let m = 1e9;
  for (const e of ROAD_EDGES) m = Math.min(m, distToSegment(x, z, e.p[0], e.p[1], e.q[0], e.q[1]));
  return m;
}
export const isOnMajorRoad = (x, z, halfW = ROAD_CLEAR) => distToRoad(x, z) < halfW;

// ---------- Eisenbahn: Viadukt-Trassen laufen exakt über die Bahnbrücken ----------
export const RAIL_Y = 2.1;
const C = BR.charing, F = BR.blackfriars_rail;
const along = (b, d) => [b.x + b.nx * d, b.z + b.nz * d];
export const VIADUCTS = [
  [along(C, 7.6), along(C, -7.4), [6.1, 18.6], [6.6, 30], [8.4, 40], [8, 52]],
  [[23, -13.4], along(F, 6), along(F, -7), [24.6, 20], [24.6, 29], [21.6, 39.5], [23.6, 52]],
];
export const TRACKS = [               // ebenerdige Gleise in die Kopfbahnhöfe
  [[-23.5, -52], [-23.5, -44]], [[53.8, -52], [53.8, -26]], [[-35, 52], [-35, 38.6]],
];

// ---------- Weg-Geometrie: gerade Segmente, Ecken nur im Kreuzungsradius gerundet ----------
export function roundedPath(pts, r = 0.8, step = 0.12) {
  const out = [];
  const line = (a, b) => {
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let i = out.length ? 1 : 0; i <= n; i++) out.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
  };
  let cur = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], B = pts[i], D = pts[i + 1];
    const la = Math.hypot(B[0] - A[0], B[1] - A[1]), lb = Math.hypot(D[0] - B[0], D[1] - B[1]);
    const k = Math.min(r, la * 0.45, lb * 0.45);
    const p1 = [B[0] + (A[0] - B[0]) * k / la, B[1] + (A[1] - B[1]) * k / la];
    const p2 = [B[0] + (D[0] - B[0]) * k / lb, B[1] + (D[1] - B[1]) * k / lb];
    line(cur, p1);
    const n = Math.max(4, Math.ceil(2 * k / step));
    for (let j = 1; j <= n; j++) {
      const t = j / n, u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * B[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * B[1] + t * t * p2[1]]);
    }
    cur = p2;
  }
  line(cur, pts[pts.length - 1]);
  return out;
}
/** Bogenlängen-parametrisierter Weg. at(s) liefert Position, dir(s) die geglättete Richtung. */
export class Path {
  constructor(pts, yFn = roadY) {
    this.p = pts.map(([x, z]) => [x, yFn(x, z), z]);
    this.s = [0];
    for (let i = 1; i < pts.length; i++) this.s.push(this.s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.length = this.s[this.s.length - 1];
  }
  at(s, out = [0, 0, 0]) {
    const S = this.s, P = this.p; s = Math.max(0, Math.min(this.length, s));
    let lo = 0, hi = S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const t = (s - S[lo]) / (S[hi] - S[lo] || 1), a = P[lo], b = P[hi];
    out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t;
    return out;
  }
  dir(s, w = 0.45, out = [0, 0, 0]) {
    const a = this.at(Math.max(0, Math.min(this.length - w, s - w))), b = this.at(Math.min(this.length, Math.max(w, s + w)));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    out[0] = (b[0] - a[0]) / l; out[1] = (b[1] - a[1]) / l; out[2] = (b[2] - a[2]) / l;
    return out;
  }
}

// ---------- Routing (Dijkstra) ----------
export const ADJ = Object.fromEntries(Object.keys(ROAD_NODES).map(k => [k, []]));
for (const e of ROAD_EDGES) {
  const d = Math.hypot(e.p[0] - e.q[0], e.p[1] - e.q[1]);
  ADJ[e.a].push({ to: e.b, d, e }); ADJ[e.b].push({ to: e.a, d, e });
}
/** Nächster Punkt am Straßennetz (nie auf einer Brücke) für eine beliebige Adresse. */
export function snapToRoad(x, z) {
  let best = null;
  for (const e of ROAD_EDGES) {
    if (e.bridge) continue;
    const dx = e.q[0] - e.p[0], dz = e.q[1] - e.p[1], L = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - e.p[0]) * dx + (z - e.p[1]) * dz) / (L * L)));
    const px = e.p[0] + dx * t, pz = e.p[1] + dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, e, t, L, p: [px, pz] };
  }
  return best;
}
const anchor = loc => {
  if (loc.roadNode) return { p: ROAD_NODES[loc.roadNode], out: [[loc.roadNode, 0]] };
  const s = loc.snap || (loc.snap = snapToRoad(loc.x, loc.z));
  return { p: s.p, e: s.e, t: s.t, L: s.L, out: [[s.e.a, s.t * s.L], [s.e.b, (1 - s.t) * s.L]] };
};
export const getLandmark = id => LANDMARKS.find(l => l.id === id) || LANDMARKS[0];
/** Kutschroute zwischen zwei Orten (Wahrzeichen oder Adresse mit x/z): Start und Ziel am Straßenrand. */
export function findRoadPath(from, to) {
  const A = typeof from === 'string' ? getLandmark(from) : from, B = typeof to === 'string' ? getLandmark(to) : to;
  const none = { path: null, minutes: 0, streets: [], nodes: [] };
  if (A === B || A.id === B.id) return none;
  const a = anchor(A), b = anchor(B);
  const dist = {}, prev = {}, done = new Set();
  for (const [n, d] of a.out) dist[n] = Math.min(d, dist[n] ?? Infinity);
  for (;;) {
    let u = null;
    for (const k in dist) if (!done.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null) break;
    done.add(u);
    for (const { to: v, d } of ADJ[u]) if (!(v in dist) || dist[u] + d < dist[v]) { dist[v] = dist[u] + d; prev[v] = u; }
  }
  let end = null, total = Infinity;
  for (const [n, d] of b.out) if (dist[n] + d < total) { total = dist[n] + d; end = n; }
  let seq = [];
  for (let n = end; n; n = prev[n]) seq.unshift(n);
  if (a.e && a.e === b.e && Math.abs(a.t - b.t) * a.L <= total) { seq = []; total = Math.abs(a.t - b.t) * a.L; }
  const raw = [a.p, ...seq.map(n => ROAD_NODES[n]), b.p];
  const pts = raw.filter((p, i) => !i || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 0.05);
  if (pts.length < 2 || total < 0.4) return none;
  const path = new Path(roundedPath(pts));
  // Anfahren/Anhalten: sanft an den Bordstein auf der Seite des Ziels
  const curb = (lm, s0) => {
    const [cx, , cz] = path.at(s0), [dx, , dz] = path.dir(s0);
    const side = Math.sign((lm.x - cx) * -dz + (lm.z - cz) * dx) || 1, reach = Math.min(2.2, path.length / 2);
    path.p.forEach((p, i) => {
      const k = 1 - Math.min(1, Math.abs(path.s[i] - s0) / reach), o = 0.5 * k * k * (3 - 2 * k) * side;
      p[0] += -dz * o; p[2] += dx * o;
    });
  };
  curb(A, 0); curb(B, path.length);
  const streets = [], add = e => {
    const nm = e.bridge ? BRIDGES.find(x => !x.rail && e.a.startsWith(x.id + '_')).name : e.name;
    if (nm && !streets.includes(nm)) streets.push(nm);
  };
  if (a.e) add(a.e);
  for (let i = 1; i < seq.length; i++) add(ADJ[seq[i - 1]].find(x => x.to === seq[i]).e);
  if (b.e) add(b.e);
  return { path, minutes: Math.max(2, Math.round(total * 0.27)), streets, nodes: seq };
}

export const landmarkPlaces = () => LANDMARKS.map(l => ({ ...l, landmark: l.id, area: l.district, sub: l.type === 'police' ? 'Polizei' : l.type === 'station' ? 'Bahnhof' : l.type === 'home' ? 'Holmes und Watson' : 'Wahrzeichen' }));
