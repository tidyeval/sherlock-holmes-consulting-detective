// ============================================================
// WAHRZEICHEN, BRÜCKEN, VIADUKTE, UFERMAUERN — alles in wenige Netze verschmolzen
// ============================================================
import { Kit, L } from './kit.js';
import { LANDMARKS, BRIDGES, BANK_OFF, RIVER, RIVER_HW, WATER_Y, VIADUCTS, RAIL_Y, TRACKS, deckProfile, distToRoad, roundedPath, WORLD_W, WORLD_D } from './data.js';

const PORT = 0xf0e6cf, HONEY = 0xffe6b0, GOLD = 0xffc860, SOOT = 0x9a9184, LAMPC = 0xffb45a;
const glow = (k, c, g, fn) => k.with({ l: L.PLAIN, top: L.PLAIN, c, g }, fn);
const PI = Math.PI;

const BUILD = {
  baker(k) {   // Front nach +x (zur Baker Street)
    for (let i = 0; i < 4; i++) {
      const z = -2.3 + i * 1.53, me = i === 1;
      k.at(0, 0, z, PI / 2, () => {
        k.with({ l: me ? L.RED : L.STOCK, c: me ? 0xffffff : [0xffe8c8, 0, 0xe8d4b8, 0xfff0d8][i], bw: .5, fh: .62, lit: me ? .9 : .1 }, () => k.box(0, .72, 0, 1.52, 2.1, 2.4, { top: null }));
        k.with({ l: me ? L.DOOR : L.SHOP, bw: me ? 1.5 : .8, fh: .72, lit: .9 }, () => k.box(0, 0, 0, 1.5, .72, 2.36, { top: null }));
        k.trim(0, .7, 0, 1.56, .07, 2.48).trim(0, 2.78, 0, 1.58, .13, 2.54).trim(0, 1.98, 1.2, 1.54, .04, .08);
        k.hip(0, 2.9, 0, 1.52, .55, 2.4, 1.52, 1.5);
        k.with({ l: L.STOCKPLAIN, top: L.PLAIN }, () => k.box(-.7, 2.9, 0, .16, .95, 1.1));
        k.with({ l: L.PLAIN, c: 0xc86a42, top: L.PLAIN }, () => { for (const q of [-.4, -.13, .13, .4]) k.cyl(-.7, 3.85, q, .055, .045, .18, 6); });
        for (const q of [-.36, .36]) { k.with({ l: L.STUCCO, bw: .4, fh: .4, lit: .8 }, () => k.box(q, 2.95, .98, .36, .38, .34)); k.gable(q, 3.33, .98, .36, .16, .34, 'z', { over: .03, end: L.PLAIN }); }
        if (me) {   // Holmes' Erker mit warmem Licht
          k.with({ l: L.STUCCO, bw: .3, fh: .62, lit: 1, seed: .11 }, () => k.box(-.2, 1.42, 1.32, .86, .62, .34)); k.trim(-.2, 1.36, 1.33, .94, .07, .4).trim(-.2, 2.03, 1.33, .94, .08, .4);
          glow(k, 0xffa040, 1.5, () => k.box(-.2, 1.5, 1.495, .72, .44, .01));
          k.trim(.47, 0, 1.3, .5, .1, .34).trim(.47, 0, 1.5, .5, .05, .3);
          glow(k, GOLD, 1.1, () => k.box(.47, .74, 1.22, .34, .12, .03));
        }
      });
    }
  },
  scotland(k) { // rot-weiß gestreift, runde Ecktürme
    k.with({ l: L.RED, bw: .42, fh: .6 }, () => k.box(0, .5, 0, 2.3, 2.5, 4));
    k.with({ l: L.STONE, c: PORT }, () => k.box(0, 0, 0, 2.4, .5, 4.1));
    for (let y = .8; y < 3; y += .42) k.trim(0, y, 0, 2.33, .055, 4.03, PORT);
    k.trim(0, 3, 0, 2.44, .1, 4.14).hip(0, 3.1, 0, 2.3, 1.05, 4, .5, 2.4);
    for (const [x, z] of [[-1.1, -1.95], [1.1, -1.95], [-1.1, 1.95], [1.1, 1.95]]) {
      k.with({ l: L.RED, bw: .5, fh: .7 }, () => k.cyl(x, 0, z, .36, .36, 3.5, 12, { cap: false })); for (let y = .8; y < 3.5; y += .42) k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(x, y, z, .375, .375, .055, 12, { cap: false }));
      k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(x, 3.48, z, .42, .42, .08, 12)); k.with({ l: L.SLATE }, () => k.cone(x, 3.56, z, .43, .95, 12, { flat: false })); glow(k, GOLD, .5, () => k.cyl(x, 4.5, z, .02, .01, .25, 5));
    }
    for (const s of [1, -1]) k.at(0, 0, 2.02 * s, s > 0 ? 0 : PI, () => { k.with({ l: L.RED, bw: .4, fh: .55 }, () => k.box(0, 3, -.15, 1, .55, .3)); k.gable(0, 3.55, -.15, 1, .6, .3, 'z', { end: L.BRICK }); });
    for (const z of [-.9, .9]) k.with({ l: L.BRICK, top: L.PLAIN }, () => k.box(0, 3.6, z, .3, 1.15, .7));
    glow(k, 0x3f7dff, 3, () => k.cyl(1.3, .75, .35, .06, .06, .14, 8).cyl(1.3, .75, -.35, .06, .06, .14, 8));
  },
  parliament(k) {
    const g = (o, f) => k.with({ l: L.GOTHIC, c: HONEY, bw: .72, fh: .78, top: L.LEAD, ...o }, f);
    g({ lit: .35 }, () => k.box(.35, 0, .2, 1.7, 2.25, 7.4).box(-.75, 0, .6, 1.2, 1.7, 5.4));
    k.with({ l: L.STONE, c: 0xcfc3a8 }, () => k.box(1.45, 0, .2, .55, .3, 7.6));
    k.gable(.35, 2.25, .2, 1.3, .55, 7.2, 'z'); k.gable(-.75, 1.7, .6, .9, .4, 5.2, 'z');
    k.with({ l: L.PLAIN, c: HONEY }, () => { for (let z = -3.4; z <= 3.9; z += .56) { k.pinnacle(1.22, 0, z, .11, 3); k.pinnacle(-1.37, 0, z * .74 + .4, .09, 2.2); } });
    // Mittelturm
    g({}, () => k.cyl(.1, 1.6, .5, .62, .56, 2.4, 8, { l: L.LANCET })); k.with({ l: L.LEAD }, () => k.cone(.1, 4, .5, .56, 2.5, 8)); glow(k, GOLD, .8, () => k.cone(.1, 6.4, .5, .03, .4, 5));
    k.with({ l: L.PLAIN, c: HONEY }, () => { for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; k.pinnacle(.1 + Math.sin(a) * .6, 3.5, .5 + Math.cos(a) * .6, .1, .9); } });
    // Victoria Tower
    k.at(-.15, 0, 3.55, 0, () => {
      g({ bw: .85, fh: 1.35, lit: .3 }, () => k.box(0, 0, 0, 1.75, 6.6, 1.75)); for (const y of [1.6, 3.2, 4.9, 6.5]) k.trim(0, y, 0, 1.85, .1, 1.85, HONEY);
      k.with({ l: L.PLAIN, c: HONEY }, () => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.cyl(x * .88, 0, z * .88, .2, .2, 7.1, 8); k.cone(x * .88, 7.1, z * .88, .23, .85, 8, { l: L.LEAD }); } k.crenels(0, 6.6, 0, 1.7, 1.7, .2, .28); });
      k.with({ l: L.LEAD }, () => k.hip(0, 6.6, 0, 1.3, .55, 1.3, .3, .3)); k.with({ l: L.PLAIN, c: 0x333333 }, () => k.cyl(0, 7.1, 0, .03, .02, 1.6, 5)); glow(k, 0xb3202c, .25, () => k.box(.3, 8.3, 0, .56, .32, .015));
    });
    // Elizabeth Tower — Big Ben
    k.at(.45, 0, -4.02, 0, () => {
      g({ l: L.GOTHIC, bw: .55, fh: 1.05, lit: -.5 }, () => k.box(0, 0, 0, 1.08, 7, 1.08, { top: null })); k.trim(0, 0, 0, 1.24, .5, 1.24, HONEY); for (const y of [1.9, 3.6, 5.3]) k.trim(0, y, 0, 1.16, .07, 1.16, HONEY);
      k.with({ l: L.PLAIN, c: HONEY }, () => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(x * .53, 0, z * .53, .16, 7, .16); });
      k.trim(0, 6.95, 0, 1.36, .16, 1.36, 0xe8c67c); k.with({ l: L.PLAIN, c: 0xe0c88e }, () => k.box(0, 7.1, 0, 1.3, 1.36, 1.3, { top: null }));
      for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * PI / 2, () => k.with({ l: L.CLOCK, lit: 1, seed: .5, c: 0xffffff }, () => k.quad([-.6, 7.18, .665], [.6, 7.18, .665], [.6, 8.38, .665], [-.6, 8.38, .665])));
      k.trim(0, 8.44, 0, 1.46, .13, 1.46, 0xf0cd80);
      k.with({ l: L.LANCET, bw: .24, fh: .7, lit: 1, c: HONEY }, () => k.box(0, 8.57, 0, 1.16, .62, 1.16)); k.trim(0, 9.18, 0, 1.36, .09, 1.36, 0xf0cd80);
      k.with({ l: L.PLAIN, c: 0xf0cd80 }, () => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.pinnacle(x * .66, 8.44, z * .66, .13, 1.5); });
      k.hip(0, 9.27, 0, 1.24, 1.05, 1.24, .62, .62); glow(k, 0xffc46a, 1.7, () => k.box(0, 10.32, 0, .48, .36, .48)); k.trim(0, 10.66, 0, .7, .06, .7, 0xe8bd62); k.hip(0, 10.72, 0, .6, 1.45, .6, .01, .01); glow(k, GOLD, 1.2, () => k.cyl(0, 12.1, 0, .025, .012, .5, 5).cyl(0, 12.25, 0, .07, .07, .07, 8));
    });
  },
  abbey(k) { // Langhaus O–W, Doppeltürme im Westen
    const g = (o, f) => k.with({ l: L.LANCET, c: PORT, bw: .5, fh: 1.1, top: L.LEAD, lit: .3, ...o }, f);
    g({}, () => k.box(.3, 0, 0, 5, 1.25, 2.3).box(.3, 1.25, 0, 5, 1.15, 1.2).box(1.1, 0, 0, 1.2, 2.4, 3.4));
    k.gable(.3, 2.4, 0, 5, .72, 1.2, 'x', { end: L.STONE }); k.gable(1.1, 2.4, 0, 1.2, .72, 3.4, 'z', { end: L.STONE });
    for (const s of [1, -1]) { k.with({ l: L.PLAIN, c: PORT }, () => { for (let x = -1.7; x <= 2.7; x += .56) { k.pinnacle(x, 0, s * 1.3, .15, 2.2); k.tilt(x, 1.5, s * 1.25, s * -.95, 0, () => k.box(0, 0, 0, .07, .85, .08)); } }); k.at(1.1, 0, s * 1.71, s > 0 ? 0 : PI, () => glow(k, 0x7fb0ff, .8, () => rose(k, 1.75, .36))); }
    for (const z of [-.78, .78]) {
      g({ bw: .9, fh: 1.45, lit: .1 }, () => k.box(-2.55, 0, z, .92, 4.1, .92)); for (const y of [1.4, 2.8, 4.05]) k.trim(-2.55, y, z, 1.02, .09, 1.02, PORT);
      k.with({ l: L.PLAIN, c: PORT }, () => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.pinnacle(-2.55 + a * .43, 4.1, z + b * .43, .17, 1.15); k.crenels(-2.55, 4.1, z, .9, .9, .15, .18); });
    }
    g({}, () => k.box(-2.5, 0, 0, .8, 2.7, .7)); k.gable(-2.5, 2.7, 0, .8, .4, .7, 'x', { end: L.STONE }); k.at(-2.91, 0, 0, -PI / 2, () => glow(k, 0xffb45a, 1.4, () => rose(k, 1.5, .28)));
    k.at(2.8, 0, 0, 0, () => { g({ bw: .5 }, () => k.cyl(0, 0, 0, .95, .95, 1.9, 8)); k.with({ l: L.LEAD }, () => k.cone(0, 1.9, 0, 1, .5, 8)); });
  },
  buckingham(k) { // Front nach +x (The Mall)
    k.at(0, 0, 0, PI / 2, () => {
      const s = (o, f) => k.with({ l: L.CLASSIC, c: PORT, bw: .42, fh: .85, top: L.LEAD, lit: .35, ...o }, f);
      s({}, () => k.box(0, 0, .2, 6.4, 1.9, 1.3).box(-2.6, 0, -1.2, 1.2, 1.7, 2).box(2.6, 0, -1.2, 1.2, 1.7, 2).box(0, 0, -1.9, 5, 1.7, .9));
      for (const [x, w] of [[0, 1.5], [-2.75, 1], [2.75, 1]]) { s({}, () => k.box(x, 0, .8, w, 2.05, .35)); k.columns(x ? 3 : 5, x - w * .42, 1.03, x + w * .42, 1.03, .75, .055, 1.2, PORT); k.trim(x, 1.95, .86, w + .12, .13, .46, PORT); k.gable(x, 2.08, .86, w + .06, .34, .42, 'z', { end: L.PLAIN, over: .04 }); k.trim(x, 0, .98, w + .08, .74, .22, PORT); }
      k.trim(0, 1.86, .2, 6.5, .1, 1.42, PORT); balustrade(k, 0, 1.96, .82, 6.4); k.hip(0, 1.96, .1, 6, .35, 1.05, 5.4, .4);
      k.trim(0, 1.05, 1.02, 1.3, .06, .34); k.with({ l: L.PLAIN, c: 0x222222 }, () => k.cyl(0, 2.4, .5, .025, .02, 1.5, 5)); glow(k, 0xb3202c, .3, () => k.box(.3, 3.5, .5, .55, .3, .015));
      // Gitter mit vergoldeten Toren
      k.with({ l: L.PLAIN, c: 0x1d2320 }, () => { for (let x = -3.4; x <= 3.4; x += .13) if (Math.abs(x) > .4) k.box(x, 0, 2.15, .02, .5, .02); k.box(-1.9, .42, 2.15, 3, .03, .03).box(1.9, .42, 2.15, 3, .03, .03); }); for (const x of [-3.5, -.42, .42, 3.5]) { k.trim(x, 0, 2.15, .2, .6, .2); glow(k, LAMPC, 3.4, () => k.cyl(x, .62, 2.15, .05, .07, .12, 6)); }
    });
  },
  trafalgar(k) {
    k.with({ l: L.STONE, top: L.STONE, c: 0xe2dccc }, () => k.box(0, 0, .8, 5.4, .1, 4));
    // National Gallery im Norden
    k.at(0, 0, -2.3, 0, () => { k.with({ l: L.CLASSIC, c: PORT, bw: .5, fh: 1.3, lit: .3 }, () => k.box(0, .2, 0, 5.8, 1.3, 1.3)); k.trim(0, 0, .1, 5.9, .2, 1.5).trim(0, 1.5, 0, 5.95, .12, 1.45); k.columns(8, -.95, .92, .95, .92, .2, .07, 1.3, PORT); k.trim(0, 0, .85, 2.2, .2, .7); k.trim(0, 1.5, .6, 2.2, .14, .8); k.gable(0, 1.64, .6, 2.2, .42, .8, 'z', { end: L.PLAIN, over: .05 }); k.with({ l: L.CLASSIC, c: PORT, bw: .4, fh: .45 }, () => k.cyl(0, 1.6, -.1, .5, .5, .45, 16)); k.with({ l: L.LEAD }, () => k.dome(0, 2.05, -.1, .5, .5, 16, 6)); for (const x of [-2.4, 2.4]) k.with({ l: L.LEAD }, () => k.dome(x, 1.6, 0, .3, .4, 12, 5)); });
    // Nelsonsäule mit vier Löwen
    k.trim(0, .1, 1.5, 1.5, .12, 1.5).trim(0, .22, 1.5, 1.2, .12, 1.2).trim(0, .34, 1.5, .8, .8, .8, PORT); k.with({ l: L.PLAIN, c: 0x5a4a34 }, () => { for (let i = 0; i < 4; i++) k.at(0, 0, 1.5, i * PI / 2, () => k.box(0, .5, .405, .5, .42, .02)); });
    k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, 1.14, 1.5, .24, .2, 4.7, 16, { cap: false })); k.trim(0, 5.84, 1.5, .62, .12, .62, 0x8a7648).trim(0, 5.96, 1.5, .42, .26, .42);
    k.with({ l: L.PLAIN, c: 0xd9ceb4, g: .12 }, () => { k.cyl(0, 6.22, 1.5, .11, .09, .5, 8).cyl(0, 6.7, 1.5, .1, .12, .28, 8).dome(0, 6.98, 1.5, .075, .11, 8, 4); k.box(0, 7.03, 1.5, .28, .06, .09).box(.12, 6.3, 1.5, .02, .4, .02); });
    k.with({ l: L.PLAIN, c: 0x4b4436 }, () => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.at(x * .82, .1, 1.5 + z * .82, Math.atan2(x, 0), () => { k.box(0, 0, 0, .3, .22, .62).box(0, .22, 0, .22, .17, .5).box(0, .3, .24, .2, .24, .18).box(0, .22, .34, .16, .08, .2); }); });
    for (const x of [-1.75, 1.75]) { k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(x, .1, .9, .62, .68, .16, 20).cyl(x, .26, .9, .1, .07, .34, 8).cyl(x, .56, .9, .1, .3, .07, 14)); glow(k, 0x7fb2d8, .35, () => k.cyl(x, .27, .9, .56, .56, .012, 20)); glow(k, 0xcfe4ff, .55, () => { k.cone(x, .62, .9, .035, .55, 6); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; k.tilt(x + Math.sin(a) * .28, .32, .9 + Math.cos(a) * .28, 0, 0, () => k.cone(0, 0, 0, .014, .3, 4)); } }); }
    for (const [x, z] of [[-2.6, 2.7], [2.6, 2.7], [-2.6, -.9], [2.6, -.9]]) k.lamp(x, .1, z, .95, 1.1);
  },
  museum(k) {
    const s = (f, o = {}) => k.with({ l: L.CLASSIC, c: PORT, bw: .55, fh: 1.5, lit: .15, ...o }, f);
    s(() => k.box(0, .2, -.9, 7, 1.5, 4.6).box(-2.85, .2, 1.9, 1.7, 1.5, 2.3).box(2.85, .2, 1.9, 1.7, 1.5, 2.3)); k.trim(0, 0, 0, 7.6, .2, 7).trim(0, 0, 2.2, 3.6, .1, 2.7);
    k.columns(9, -1.75, 1.75, 1.75, 1.75, .2, .1, 1.5, PORT); k.columns(5, -3.6, 3.25, -2.1, 3.25, .2, .1, 1.5, PORT); k.columns(5, 2.1, 3.25, 3.6, 3.25, .2, .1, 1.5, PORT);
    k.trim(0, 1.7, -.9, 7.2, .2, 4.8).trim(-2.85, 1.7, 2.2, 1.9, .2, 2.5).trim(2.85, 1.7, 2.2, 1.9, .2, 2.5).trim(0, 1.7, 1.55, 3.9, .22, .8);
    k.gable(0, 1.92, 1.5, 3.9, .7, .85, 'z', { end: L.PLAIN, over: .06 }); glow(k, 0xffd9a0, .3, () => { for (let i = -5; i <= 5; i++) k.cyl(i * .24, 1.97, 1.96, .04, .05, .42 - Math.abs(i) * .065, 5); });
    for (const x of [-2.85, 2.85]) k.hip(x, 1.9, 2, 1.7, .3, 2.2, .3, .9, { l: L.LEAD });
    // Runder Lesesaal
    s(() => k.cyl(0, 1.9, -1.1, 1.62, 1.62, .55, 28), { bw: .5, fh: .55, lit: .9 }); k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, 2.42, -1.1, 1.72, 1.72, .08, 28)); k.with({ l: L.LEAD, c: 0xa8d0b8 }, () => k.dome(0, 2.5, -1.1, 1.58, 1.15, 28, 8)); glow(k, 0xffc878, 1.4, () => k.cyl(0, 3.6, -1.1, .3, .26, .24, 12)); k.with({ l: L.LEAD, c: 0xa8d0b8 }, () => k.dome(0, 3.84, -1.1, .3, .22, 12, 4));
    glow(k, 0xff9c40, .9, () => k.box(0, .35, 1.42, .6, 1, .02)); for (const x of [-1.6, 1.6]) k.lamp(x, 0, 3.1, 1, 1.15);
  },
  stpauls(k) { // Westfront links, Kuppel über der Vierung
    const s = (f, o = {}) => k.with({ l: L.CLASSIC, c: PORT, bw: .56, fh: 1.1, lit: .2, ...o }, f), T = (...a) => k.trim(...a, PORT);
    s(() => k.box(0, .15, 0, 7.4, 2.2, 2.3).box(.35, .15, 0, 1.9, 2.2, 5)); T(0, 0, 0, 7.8, .15, 2.7); T(.35, 0, 0, 2.2, .15, 5.4); T(0, 1.2, 0, 7.48, .08, 2.38); T(0, 2.32, 0, 7.56, .14, 2.46); T(.35, 2.32, 0, 2.06, .14, 5.16);
    k.gable(0, 2.46, 0, 7, .5, 1.6, 'x', { end: L.PLAIN }); for (const q of [1, -1]) k.at(.35, 0, 2.5 * q, q > 0 ? 0 : PI, () => { k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, .15, 0, .62, .62, .1, 16)); k.columns(4, -.6, .28, .6, .28, .15, .08, 1.1, PORT); T(0, 1.24, .25, 1.6, .1, .4); k.gable(0, 2.46, -.2, 1.9, .5, .5, 'z', { end: L.PLAIN }); });
    k.with({ l: L.CLASSIC, c: PORT, bw: .6, fh: 1 }, () => k.cyl(3.7, .15, 0, .95, .95, 2, 14)); k.with({ l: L.LEAD }, () => k.dome(3.7, 2.15, 0, .95, .5, 14, 5));
    // Westfront: doppelter Portikus, Giebel, zwei Glockentürme
    k.at(-3.75, 0, 0, -PI / 2, () => { T(0, 0, .3, 2.6, .15, .8); k.columns(6, -.8, .28, .8, .28, .15, .08, 1.05, PORT); T(0, 1.2, .2, 1.9, .1, .5); k.columns(4, -.56, .26, .56, .26, 1.3, .07, 1, PORT); T(0, 2.3, .2, 1.5, .1, .5); k.gable(0, 2.4, .2, 1.5, .42, .5, 'z', { end: L.PLAIN }); glow(k, 0xffa850, .8, () => k.box(0, .3, .02, .34, .75, .02)); });
    for (const z of [-1.22, 1.22]) { s(() => k.box(-3.35, .15, z, .82, 2.6, .82), { bw: .8, fh: 1.3 }); T(-3.35, 2.72, z, .92, .1, .92); k.columns(4, -3.65, z + .3, -3.05, z + .3, 2.82, .05, .75, PORT); k.with({ l: L.LANCET, c: PORT, bw: .3, fh: .75, lit: .7 }, () => k.cyl(-3.35, 2.82, z, .3, .3, .75, 8)); k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(-3.35, 3.55, z, .42, .42, .08, 12).cyl(-3.35, 3.63, z, .24, .2, .5, 10).cyl(-3.35, 4.12, z, .28, .28, .05, 10)); k.with({ l: L.LEAD }, () => k.dome(-3.35, 4.16, z, .22, .4, 10, 5)); glow(k, GOLD, 1, () => k.cone(-3.35, 4.52, z, .05, .3, 6)); }
    // Kuppel: Tambour mit Peristyl, Steinbalustrade, Attika, Bleikuppel, Laterne, goldenes Kreuz
    k.at(.35, 0, 0, 0, () => {
      k.with({ l: L.STONE, c: PORT }, () => k.cyl(0, 2.3, 0, 1.72, 1.66, .75, 32)); k.with({ l: L.CLASSIC, c: PORT, bw: .38, fh: 1.45, lit: .75 }, () => k.cyl(0, 3.05, 0, 1.22, 1.22, 1.45, 32));
      for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI; k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(Math.sin(a) * 1.56, 3.05, Math.cos(a) * 1.56, .062, .054, 1.3, 7, { flat: false, cap: false })); }
      k.with({ l: L.PLAIN, c: PORT, top: L.STONE }, () => k.cyl(0, 4.35, 0, 1.68, 1.72, .16, 32).cyl(0, 4.51, 0, 1.64, 1.64, .1, 32)); k.with({ l: L.CLASSIC, c: PORT, bw: .4, fh: .5, lit: .2 }, () => k.cyl(0, 4.55, 0, 1.36, 1.36, .6, 32)); k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, 5.12, 0, 1.46, 1.46, .09, 32));
      k.with({ l: L.LEAD, c: 0xc4d2d6 }, () => k.dome(0, 5.2, 0, 1.4, 1.95, 32, 12)); k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, 7.1, 0, .4, .4, .08, 14)); k.with({ l: L.LANCET, c: PORT, bw: .2, fh: .8, lit: 1 }, () => k.cyl(0, 7.18, 0, .24, .24, .8, 8)); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(Math.sin(a) * .33, 7.18, Math.cos(a) * .33, .035, .03, .74, 5, { cap: false })); }
      k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, 7.92, 0, .4, .4, .07, 14).cyl(0, 7.99, 0, .2, .16, .35, 8)); k.with({ l: L.LEAD }, () => k.dome(0, 8.34, 0, .19, .26, 10, 4)); glow(k, 0xffb63e, 1.5, () => { k.dome(0, 8.72, 0, .12, .12, 10, 4).cyl(0, 8.58, 0, .05, .12, .14, 10); k.box(0, 8.82, 0, .055, .62, .055).box(0, 9.12, 0, .34, .055, .055); });
    });
  },
  tower(k) {
    const w = (f, o = {}) => k.with({ l: L.STONE, c: 0xd8cbb0, top: L.STONE, ...o }, f);
    // Ringmauern
    for (const [R, h, D] of [[3.6, .95, 3.4], [2.7, 1.35, 2.5]]) {
      w(() => { for (const s of [1, -1]) { k.box(0, 0, s * D, 2 * R, h, .24).box(s * R, 0, 0, .24, h, 2 * D); } }); w(() => k.crenels(0, h, 0, 2 * R + .24, 2 * D + .24, .17, .13), { l: L.PLAIN });
      for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || z) { w(() => k.cyl(x * R, 0, z * D, .36, .33, h + .4, 10), { l: L.LANCET, bw: 1.1, fh: 1.4, lit: .5 }); w(() => k.crenels(x * R, h + .4, z * D, .56, .56, .15, .12), { l: L.PLAIN }); }
    }
    // White Tower
    k.with({ l: L.LANCET, c: 0xfff2d8, bw: .62, fh: 1.05, lit: .4 }, () => k.box(0, 0, 0, 2.5, 3.2, 2.2)); w(() => k.crenels(0, 3.2, 0, 2.5, 2.2, .2, .2), { l: L.PLAIN, c: 0xfff2d8 });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.with({ l: L.LANCET, c: 0xfff2d8, bw: 1, fh: 1.3, lit: .4 }, () => k.box(x * 1.2, 0, z * 1.05, .52, 4, .52)); w(() => k.crenels(x * 1.2, 4, z * 1.05, .52, .52, .13, .12), { l: L.PLAIN, c: 0xfff2d8 }); k.with({ l: L.LEAD, c: 0xb8c8c8 }, () => k.dome(x * 1.2, 4, z * 1.05, .24, .5, 10, 5)); glow(k, GOLD, .9, () => k.cyl(x * 1.2, 4.48, z * 1.05, .018, .012, .42, 5).box(x * 1.2 + .1, 4.78, z * 1.05, .2, .1, .01)); }
    k.with({ l: L.RED, bw: .4, fh: .5 }, () => k.box(-1.9, 0, -1.2, .7, .9, 1.8).box(1.9, 0, .9, .7, .85, 1.7)); k.gable(-1.9, .9, -1.2, .7, .4, 1.8, 'z'); k.gable(1.9, .85, .9, .7, .4, 1.7, 'z');
    for (const x of [-.9, .9]) k.lamp(x, 0, 1.75, .8, 1);
  },
  millbank(k) { // Sechseck mit Sternflügeln
    k.with({ l: L.BRICK, c: 0xffd8b8, bw: 1, fh: 1 }, () => k.cyl(0, 0, 0, 4.45, 4.4, .8, 6, { cap: false })); k.with({ l: L.BRICK, c: 0xb89880 }, () => { for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, b = (i + 1) / 6 * 2 * PI, p = [Math.sin(a) * 4.25, Math.cos(a) * 4.25], q = [Math.sin(b) * 4.25, Math.cos(b) * 4.25]; k.quad([q[0], 0, q[1]], [p[0], 0, p[1]], [p[0], .8, p[1]], [q[0], .8, q[1]], 4, .8); k.quad([p[0] * 1.045, .8, p[1] * 1.045], [q[0] * 1.045, .8, q[1] * 1.045], [q[0], .8, q[1]], [p[0], .8, p[1]], 4, .2, L.PLAIN); } });
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * 2 * PI;
      k.with({ l: L.WARE, bw: .8, fh: .8, lit: .2 }, () => k.cyl(Math.sin(a) * 4.3, 0, Math.cos(a) * 4.3, .5, .48, 1.35, 10)); k.with({ l: L.SLATE }, () => k.cone(Math.sin(a) * 4.3, 1.35, Math.cos(a) * 4.3, .58, .75, 10, { flat: false }));
      k.at(0, 0, 0, a + PI / 6, () => { // fünfeckiger Flügel um Hof
        k.with({ l: L.STOCK, bw: .3, fh: .45, lit: .15 }, () => { k.box(-.62, 0, 2.05, .42, 1.35, 1.9).box(.62, 0, 2.05, .42, 1.35, 1.9).box(0, 0, 3.02, 1.66, 1.35, .42); }); k.gable(-.62, 1.35, 2.05, .42, .26, 1.9, 'z'); k.gable(.62, 1.35, 2.05, .42, .26, 1.9, 'z'); k.gable(0, 1.35, 3.02, 1.66, .26, .42, 'x');
      });
    }
    k.with({ l: L.LANCET, c: 0xffe4c4, bw: .5, fh: .85, lit: .6 }, () => k.cyl(0, 0, 0, 1.02, 1.02, 1.8, 6).cyl(0, 1.8, 0, .72, .72, .7, 12)); k.with({ l: L.PLAIN, c: PORT }, () => k.cyl(0, 2.48, 0, .82, .82, .08, 12)); k.with({ l: L.SLATE }, () => k.cone(0, 2.56, 0, .8, 1.2, 12, { flat: false })); glow(k, 0xff8a3c, 2, () => k.cyl(0, 3.55, 0, .1, .1, .16, 8)); k.with({ l: L.SLATE }, () => k.cone(0, 3.7, 0, .15, .3, 8));
  },
  bowstreet(k) {
    // Royal Opera House (Portikus) + Polizeigericht + Markthalle
    k.with({ l: L.CLASSIC, c: PORT, bw: .5, fh: 1.1, lit: .5 }, () => k.box(-.2, 0, -1, 2.7, 2.3, 1.7)); k.trim(-.2, 2.3, -1, 2.84, .13, 1.84); k.gable(-.2, 2.43, -1, 2.7, .55, 1.7, 'x', { end: L.PLAIN });
    k.at(1.15, 0, -1, PI / 2, () => { k.trim(0, 0, .25, 1.7, .5, .6, PORT); k.columns(5, -.7, .42, .7, .42, .5, .075, 1.4, PORT); k.trim(0, 1.9, .3, 1.7, .14, .5, PORT); k.gable(0, 2.04, .3, 1.7, .4, .5, 'z', { end: L.PLAIN }); glow(k, 0xffa040, 1.1, () => { for (const x of [-.5, 0, .5]) k.box(x, .6, .02, .22, .9, .02); }); });
    k.with({ l: L.RED, bw: .45, fh: .62, lit: .3 }, () => k.box(1, 0, .75, 1.2, 1.9, 1.1)); k.trim(1, 1.9, .75, 1.3, .1, 1.2); k.hip(1, 2, .75, 1.2, .5, 1.1, .5, .4); glow(k, 0x3f7dff, 3.4, () => k.cyl(1.66, .85, .75, .07, .07, .17, 8));
    k.at(-.7, 0, 1, 0, () => { k.columns(6, -1, .85, 1, .85, 0, .05, .85, PORT); k.columns(6, -1, -.55, 1, -.55, 0, .05, .85, PORT); glow(k, 0xff9a3c, .5, () => k.box(0, .02, .15, 1.8, .5, 1)); for (const z of [-.25, .5]) k.with({ l: L.GLASS, lit: 1, seed: .2 }, () => k.gable(0, .85, z, 2.2, .45, .75, 'x', { roof: L.GLASS, end: L.PLAIN })); });
  },
};
function rose(k, y, r) { for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, b = (i + .82) / 12 * 2 * PI; k.tri([Math.sin(a) * r * .2, y + Math.cos(a) * r * .2, 0], [Math.sin(b) * r, y + Math.cos(b) * r, 0], [Math.sin(a) * r, y + Math.cos(a) * r, 0], [0, 0], [1, 0], [0, 1]); } }
function balustrade(k, x, y, z, w) { k.with({ l: L.PLAIN, c: PORT, top: L.PLAIN }, () => { k.box(x, y + .15, z, w, .04, .08); for (let i = 0; i <= w / .16; i++) k.box(x - w / 2 + i * .16, y, z, .05, .15, .05); }); }
function station(k, flipZ, { grand = false, name = 0 } = {}) { // Kopfbau zur Straße (−z), Bogenhalle dahinter
  k.at(0, 0, 0, flipZ ? PI : 0, () => {
    const W = grand ? 7 : 5.8, D = grand ? 7.2 : 6.8, zf = -D / 2;
    k.with({ l: L.RED, bw: .5, fh: .72, lit: .45 }, () => k.box(0, 0, zf + .75, W, 2.2, 1.5)); for (const y of [.72, 1.44, 2.2]) k.trim(0, y, zf + .75, W + .08, .08, 1.58, PORT); k.hip(0, 2.28, zf + .75, W, .75, 1.5, W - .7, .3);
    for (const x of [-1, 1]) { const tx = x * (W / 2 - .45); k.with({ l: L.RED, bw: .5, fh: .8, lit: .5 }, () => k.box(tx, 0, zf + .7, 1, 3, 1.62)); k.trim(tx, 3, zf + .7, 1.1, .1, 1.72, PORT); k.hip(tx, 3.1, zf + .7, 1, 1.05, 1.62, .4, .5); }
    if (grand) k.at(-W / 2 + .5, 0, zf + .6, 0, () => { k.with({ l: L.RED, bw: .55, fh: .9, lit: .3 }, () => k.box(0, 0, 0, 1.1, 4.4, 1.1)); k.trim(0, 4.4, 0, 1.24, .12, 1.24, PORT); for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * PI / 2, () => k.with({ l: L.CLOCK, lit: 1, seed: .5 }, () => k.quad([-.4, 3.5, .565], [.4, 3.5, .565], [.4, 4.3, .565], [-.4, 4.3, .565]))); k.hip(0, 4.52, 0, 1.1, 1.9, 1.1, .02, .02); k.with({ l: L.PLAIN, c: PORT }, () => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.pinnacle(a * .52, 4.5, b * .52, .14, .8); }); });
    else { k.at(0, 0, zf + .02, PI, () => { k.with({ l: L.RED }, () => k.box(0, 2.2, -.35, 1.1, .9, .7)); k.gable(0, 3.1, -.35, 1.1, .5, .7, 'z', { end: L.BRICK }); k.with({ l: L.CLOCK, lit: 1, seed: .5 }, () => k.quad([-.36, 2.34, .012], [.36, 2.34, .012], [.36, 3.06, .012], [-.36, 3.06, .012])); }); }
    glow(k, 0xff9a40, 1.1, () => { for (const x of [-1.2, -.4, .4, 1.2]) k.box(x, .05, zf - .012, .42, .6, .02); }); k.with({ l: L.GLASS, lit: 1 }, () => k.box(0, .74, zf - .2, 3.4, .05, .46));
    // Glas-Eisen-Tonnendach, innen erleuchtet
    const sheds = grand ? [[0, 3.2]] : [[-1.42, 1.38], [1.42, 1.38]], z0 = zf + 1.5, len = D - 1.5;
    k.with({ l: L.STOCKPLAIN, c: 0xe8c8a8 }, () => { for (const s of [1, -1]) k.box(s * (W / 2 - .1), 0, z0 + len / 2, .2, 1, len); });
    for (const [cx, r] of sheds) {
      const n = 14, H = r * (grand ? .72 : .82), pt = i => { const a = PI * i / n; return [cx - Math.cos(a) * r, .95 + Math.sin(a) * H]; };
      for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1); k.with({ l: L.GLASS, lit: 1, seed: .3 + cx }, () => k.quad([b[0], b[1], z0 + len], [b[0], b[1], z0], [a[0], a[1], z0], [a[0], a[1], z0 + len], len * .7, .5)); k.with({ l: L.GLASS, lit: 1 }, () => k.tri([cx, .95, z0 + len], [b[0], b[1], z0 + len], [a[0], a[1], z0 + len], [0, 0], [.8, .5], [.4, .9])); }
      k.with({ l: L.PLAIN, c: 0x2a3634 }, () => { for (let q = 0; q <= 6; q++) for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1), z = z0 + len * q / 6; k.quad([b[0], b[1] + .05, z + .04], [b[0], b[1] + .05, z - .04], [a[0], a[1] + .05, z - .04], [a[0], a[1] + .05, z + .04]); } });
    }
    glow(k, 0xff9040, .35, () => k.box(0, .02, z0 + len - .02, W - .6, .8, .02));
  });
}
Object.assign(BUILD, { waterloo: k => station(k, false), victoria: k => station(k, false), euston: k => station(k, true, { grand: true }), liverpool: k => k.at(0, 0, 0, 0, () => station(k, true)) });

export function buildLandmarks() {
  const k = new Kit(); let s = .1;
  for (const lm of LANDMARKS) { k.seed = s += .137; k.at(lm.x, 0, lm.z, 0, () => BUILD[lm.id](k)); }
  return k.geometry();
}

export function buildInfrastructure() {
  const k = new Kit(); k.seed = .73;
  const STONE = 0xe6dcc4, GRAN = 0xb9b2a4, IRON = 0x3a4650;
  // ----- Straßenbrücken: Fahrbahn folgt exakt deckProfile() der Kutschroute -----
  for (const b of BRIDGES) k.at(b.x, 0, b.z, Math.atan2(-b.nz, b.nx), () => {  // lokale x-Achse = Brückenachse
    if (b.rail) return;
    const iron = ['westminster', 'southwark', 'lambeth', 'vauxhall'].includes(b.id), hw = 1.05, half = RIVER_HW + .12, ns = 3, span = 2 * half / ns, pw = .17;
    const col = b.id === 'westminster' ? 0x7f9c86 : b.id === 'lambeth' ? 0xb8988a : b.id === 'southwark' ? 0xc8c0a0 : STONE;
    const under = x => { if (Math.abs(x) > half) return -.05; const q = ((x + half) % span + span) % span - span / 2, r = span / 2 - pw; if (Math.abs(q) >= r) return WATER_Y - .2; const crown = deckProfile(x) - .2; return Math.min(crown, WATER_Y + .1 + Math.max(.45, crown - WATER_Y - .1) * Math.sqrt(1 - (q / r) ** 2)); };
    k.with({ l: iron ? L.PLAIN : L.STONE, c: col }, () => { k.archWall(-half, half, -hw, hw, under, x => deckProfile(x), 72); for (const s of [1, -1]) k.archWall(s > 0 ? half : -BANK_OFF, s > 0 ? BANK_OFF : -half, -hw, hw, () => -.05, x => deckProfile(x), 10, { soffit: false }); });
    for (const s of [1, -1]) { // Brüstung + Gesims
      k.with({ l: L.PLAIN, c: col }, () => { k.archWall(-BANK_OFF + .3, BANK_OFF - .3, s * hw - .05, s * hw + .05, x => deckProfile(x), x => deckProfile(x) + .26, 44, { top: L.PLAIN, soffit: false }); k.archWall(-half, half, s * (hw + .06) - .05, s * (hw + .06) + .05, x => deckProfile(x) - .09, x => deckProfile(x), 36, { top: L.PLAIN }); });
      for (let i = 0; i <= ns; i++) { const x = -half + i * span; k.with({ l: L.STONE, c: iron ? GRAN : col, top: L.STONE }, () => { const w = i === 0 || i === ns ? .55 : .36; k.box(x, WATER_Y - .2, s * (hw + .1), w, deckProfile(x) - WATER_Y + .52, .3); k.cyl(x, WATER_Y - .2, s * (hw + .22), .24, .2, .75, 6); }); k.trim(x, deckProfile(x) + .3, s * (hw + .1), .44, .06, .38, col); }
    }
  });
  // ----- Viadukte + Eisenbahnbrücken -----
  for (const pts of VIADUCTS) {
    const path = roundedPath(pts, 3.2, .3); let s = 0;
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1], [bx, bz] = path[i], len = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2; s += len;
      const river = nearRiver(mx, mz) < RIVER_HW + .1, road = distToRoad(mx, mz) < 1.45;
      k.at(mx, 0, mz, Math.atan2(-(bz - az), bx - ax), () => {
        const w = len + .04;
        k.with({ l: river || road ? L.PLAIN : L.STOCKPLAIN, top: L.PLAIN, c: river || road ? IRON : 0xd8b898 }, () => {
          k.box(0, RAIL_Y - .3, 0, w, .3, 1.3, { bottom: true, top: L.PLAIN });
          for (const z of [-.66, .66]) { if (river) { k.box(0, RAIL_Y + .3, z, w, .06, .07); k.box(0, RAIL_Y - .34, z, w, .1, .09); if (i % 2) k.tilt(0, RAIL_Y, z, 0, i % 4 === 1 ? .75 : -.75, () => k.box(0, -.06, 0, .045, .44, .05)); } else k.box(0, RAIL_Y, z, w, .2, .1); }
        });
        if (!river && !road) { const q = Math.abs((s % 1.5) - .75) / .62, h = q < 1 ? .95 + .62 * Math.sqrt(1 - q * q) : 0; k.with({ l: L.STOCKPLAIN, c: 0xc8a888 }, () => k.box(0, h, 0, w, RAIL_Y - .3 - h, 1.16, { bottom: true, top: null })); }
        k.with({ l: L.PLAIN, c: 0x9aa4ac }, () => { for (const z of [-.2, .2]) k.box(0, RAIL_Y, z, w, .05, .035); }); if (i % 1 === 0) k.with({ l: L.WOOD, c: 0x7a6858 }, () => k.box(0, RAIL_Y, 0, .1, .025, .66));
      });
    }
  }
  for (const b of BRIDGES) if (b.rail) k.at(b.x, 0, b.z, Math.atan2(-b.nz, b.nx), () => { for (const x of [-3.75, -1.25, 1.25, 3.75]) for (const z of [-.42, .42]) { k.with({ l: L.PLAIN, c: b.id === 'charing' ? 0xb0a894 : 0x9a4a3a, top: L.PLAIN }, () => k.cyl(x, WATER_Y - .3, z, .2, .17, RAIL_Y - WATER_Y, 10).cyl(x, WATER_Y - .3, z, .3, .26, .5, 10)); } });
  // Endbahnhöfe Charing Cross / Holborn Viaduct
  for (const v of VIADUCTS) { const [a, b] = v; k.at(a[0], 0, a[1], Math.atan2(a[0] - b[0], a[1] - b[1]), () => { k.with({ l: L.RED, bw: .45, fh: .7, lit: .6 }, () => k.box(0, 0, .35, 1.9, 2.9, .8)); k.trim(0, 2.9, .35, 2, .1, .9, PORT); k.hip(0, 3, .35, 1.9, .7, .8, 1, .1); }); }
  // Ebenerdige Gleise
  for (const [a, b] of TRACKS) for (const o of [-1.05, -.35, .35, 1.05]) { const z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]), m = (z0 + z1) / 2, ln = z1 - z0; k.with({ l: L.PLAIN, c: 0xa2aab0 }, () => { for (const q of [-.13, .13]) k.box(a[0] + o + q, .02, m, .03, .05, ln); }); k.with({ l: L.WOOD, c: 0x8a7868 }, () => { for (let z = z0; z < z1; z += .24) k.box(a[0] + o, 0, z, .42, .03, .09); }); }
  // ----- Ufermauern: Granit, Gesims, Brüstung, Pfeiler; Lücken an Brücken -----
  for (const sd of [1, -1]) {
    const e = RIVER.map(r => [r.x + r.nx * RIVER_HW * sd, r.z + r.nz * RIVER_HW * sd, r]);
    for (let i = 1; i < e.length; i++) {
      const [ax, az] = e[i - 1], [bx, bz] = e[i], mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az);
      if (Math.abs(mx) > WORLD_W / 2 - .15 || Math.abs(mz) > WORLD_D / 2 - .15) continue;
      const gap = BRIDGES.some(b => !b.rail && Math.abs((mx - b.x) * -b.nz + (mz - b.z) * b.nx) < 1.25 && Math.hypot(mx - b.x, mz - b.z) < 6);
      k.at(mx, 0, mz, Math.atan2(-(bz - az), bx - ax), () => {
        const w = len + .05, o = -.13 * 0;
        k.with({ l: L.STONE, c: GRAN, top: L.STONE }, () => k.box(0, -1.1, o, w, 1.14, .3)); k.trim(0, -.06, o, w, .1, .42, STONE);
        if (!gap) { k.with({ l: L.PLAIN, c: STONE, top: L.PLAIN }, () => k.box(0, .04, o, w, .2, .13)); k.trim(0, .24, o, w, .045, .2, STONE); if (i % 5 === 0) { k.trim(0, .04, o, .26, .34, .26, STONE); k.with({ l: L.PLAIN, c: 0x55584c }, () => k.box(0, -.4, sd * (i ? 0 : 0) + (sd > 0 ? .17 : -.17), .1, .12, .06)); } }
      });
    }
  }
  return k.geometry();
}
const nearRiver = (x, z) => { let m = 1e9; for (const r of RIVER) m = Math.min(m, Math.hypot(r.x - x, r.z - z)); return m; };
