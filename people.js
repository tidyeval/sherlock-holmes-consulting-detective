// ============================================================
// LONDONER VON 1888 — Herren, Damen und Bobbies. Maße in Metern, S rechnet auf die Karte um.
// Instanzfarbe = Stoff (Mantel, Kleid); Haut, Kragen, Hüte und Schuhe behalten ihre Farbe (seed −1).
// ============================================================
import * as THREE from 'three';
import { Kit, L } from './kit.js';

export const S = .27;
const SKIN = 0xe2b090, WHITE = 0xf2ece0, BLACK = 0x1b191b, BRASS = 0xe0b050, UP = new THREE.Vector3(0, 1, 0);

class Figure extends Kit {
  constructor() { super(); this.m.makeScale(S, S, S); this.set({ l: L.PLAIN, top: L.PLAIN }); this.body(); }
  body() { this.anim = [-2, 0, 0, 0]; return this; }
  move(type, y, z, w) { this.anim = [type, y * S, z * S, w]; return this; }        // 3 schwingt, 4 nur bei Regen, 5 nur bei trockenem Wetter
  cloth(c, fn) { this.seed = .37; return this.with({ c }, fn); }
  own(c, fn, g = 0) { this.seed = -1; this.with({ c, g }, fn); this.seed = .37; return this; }
  oval(x, y, z, sx, sy, sz, rx, fn) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(sx, sy, sz))); fn(); this.m = this.stack.pop(); return this; }
  limb(a, b, r0, r1, n = 6) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), h = d.length(); this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1))); this.cyl(0, 0, 0, r0, r1, h, n, { flat: false }); this.m = this.stack.pop(); return this; }
  /** Drehkörper aus [Höhe, Radius] */
  turn(pts, n = 10) { for (let i = 1; i < pts.length; i++) this.cyl(0, pts[i - 1][0], 0, pts[i - 1][1], pts[i][1], pts[i][0] - pts[i - 1][0], n, { flat: false, cap: i === pts.length - 1 }); return this; }
  ball(x, y, z, r, h, n = 8) { this.dome(x, y, z, r, h, n, 3); return this.tilt(x, y, z, Math.PI, 0, () => this.dome(0, 0, 0, r, h, n, 2)); }
  head(hair, o = {}) { this.own(SKIN, () => { this.cyl(0, 1.47, 0, .055, .055, .1, 6, { flat: false, cap: false }).ball(0, 1.645, .008, .092, .122).box(0, 1.625, .1, .022, .035, .022); }); this.own(hair, () => { this.ball(0, 1.665, -.022, .1, .115); if (o.beard) this.box(0, 1.585, .085, .1, .022, .03); if (o.full) this.ball(0, 1.57, .05, .07, .075, 6); if (o.bun) this.ball(0, 1.7, -.11, .062, .06, 6); }); return this; }
  legs(c, amp = .38) { for (const s of [1, -1]) { this.move(3, .88, 0, amp * s); this.own(c, () => this.cyl(s * .085, .05, 0, .06, .088, .84, 6, { flat: false, cap: false })); this.own(BLACK, () => this.box(s * .085, 0, .045, .095, .075, .26)); } return this.body(); }
  arm(s, amp, hand = SKIN, cuff = true, type = 3) { const a = [s * .2, 1.42, 0], b = [s * .262, .9, .03]; this.move(type, 1.42, 0, amp); this.cloth(0xe8e8e8, () => this.limb(b, a, .044, .066).ball(s * .195, 1.415, 0, .07, .06, 6)); if (cuff) this.own(WHITE, () => this.limb([s * .264, .875, .032], b, .042, .042)); this.own(hand, () => this.ball(s * .266, .845, .034, .038, .05, 6)); return this; }
  /** Rechter Arm mit Schirm. type 4: öffnet sich nur bei Regen */
  umbrella(c, type = 4, trim = 0) { this.move(type, 1.42, .05, 0); this.cloth(0xe8e8e8, () => this.limb([-.25, 1.17, .05], [-.2, 1.42, 0], .05, .064).limb([-.15, 1.3, .22], [-.25, 1.17, .05], .042, .05).ball(-.17, 1.41, 0, .072, .06, 6)); this.own(SKIN, () => this.ball(-.14, 1.31, .23, .038, .045, 6)); this.own(0x5a3c22, () => this.limb([-.14, 1.12, .24], [-.08, 2.36, .1], .012, .012, 4)); this.own(c, () => this.oval(-.085, 2.02, .11, 1, 1, 1, -.1, () => { this.cyl(0, 0, 0, .6, .5, .1, 8, { cap: false }).cyl(0, .1, 0, .5, .28, .12, 8, { cap: false }).cone(0, .22, 0, .28, .06, 8); })); if (trim) this.own(trim, () => this.oval(-.085, 1.98, .11, 1, 1, 1, -.1, () => this.cyl(0, 0, 0, .605, .6, .045, 8, { cap: false }))); return this.body(); }
  topHat(c = BLACK) { this.own(c, () => this.oval(0, 1.735, 0, 1, 1, 1.12, -.05, () => this.cyl(0, 0, 0, .165, .17, .016, 12).cyl(0, .016, 0, .104, .116, .235, 12, { flat: false }))); return this.own(0x4a4448, () => this.oval(0, 1.752, 0, 1, 1, 1.12, -.05, () => this.cyl(0, 0, 0, .109, .11, .04, 12, { flat: false, cap: false }))); }
  /** Rumpf eines Herrenmantels bis zur Höhe hem */
  coat(hem, r) { this.oval(0, 0, 0, 1.16, 1, .84, 0, () => this.cloth(0xffffff, () => this.turn([[hem, r], [1.0, .165], [1.12, .168], [1.32, .195], [1.43, .18], [1.5, .075]]))); this.own(WHITE, () => this.box(0, 1.27, .135, .1, .2, .04).cyl(0, 1.48, .004, .07, .064, .075, 8, { flat: false, cap: false })); return this.cloth(0xb0b0b0, () => { for (const s of [1, -1]) this.tilt(s * .07, 1.24, .15, 0, s * -.12, () => this.box(0, 0, 0, .05, .24, .03)); this.box(0, hem + .02, .84 * r - .006, .012, 1.2 - hem, .012); }); }
  tie(c) { return this.own(c, () => this.box(0, 1.42, .15, .085, .045, .03).box(0, 1.29, .15, .035, .14, .025)); }
}

const herrGehrock = () => { const k = new Figure(); k.legs(0x55535a).coat(.56, .235).tie(0x7a1f2c).head(0x3a2618, { beard: true }).topHat(); k.cloth(0xd0d0d0, () => k.oval(0, 0, 0, 1.17, 1, .85, 0, () => k.cyl(0, 1.0, 0, .172, .172, .03, 10, { flat: false, cap: false }))); k.arm(1, .34); k.umbrella(0x24242a); k.arm(-1, -.2, SKIN, true, 5); k.own(0x4a2c18, () => k.limb([-.27, .02, .1], [-.268, .9, .05], .012, .014, 5)); k.own(BRASS, () => k.ball(-.268, .92, .05, .026, .028, 6)); return k.geometry(true); };
const herrMelone = () => { const k = new Figure(); k.legs(0x6a5c4a, .42).coat(.74, .2).tie(0x2c4a6a).head(0x6a4424, { beard: true }); k.own(0x2c2220, () => k.oval(0, 1.725, 0, 1, 1, 1.14, -.04, () => k.cyl(0, 0, 0, .15, .158, .018, 12).dome(0, .018, 0, .112, .135, 12, 4))); k.own(0x6a4a34, () => k.oval(0, 1.745, 0, 1, 1, 1.14, -.04, () => k.cyl(0, 0, 0, .116, .115, .03, 12, { flat: false, cap: false }))); k.arm(1, .4).arm(-1, -.12); k.own(0x7a4420, () => k.box(-.27, .5, .04, .1, .25, .4, { bottom: true })); k.own(BRASS, () => k.box(-.27, .69, .04, .106, .025, .1)); k.own(0x4a2814, () => k.box(-.27, .75, .04, .03, .07, .16)); return k.geometry(true); };
const herrCape = () => { const k = new Figure(); k.legs(0x3c3a40, .32); k.oval(0, 0, 0, 1.1, 1, .9, 0, () => { k.cloth(0xe0e0e0, () => k.turn([[.3, .27], [.7, .25], [1.0, .2]])); k.cloth(0xffffff, () => k.turn([[.86, .33], [1.12, .285], [1.34, .225], [1.45, .17], [1.53, .08]], 12)); k.cloth(0x909090, () => k.cyl(0, .855, 0, .334, .332, .03, 12, { flat: false, cap: false })); }); k.cloth(0x9a9a9a, () => k.box(0, 1.0, .262, .014, .4, .02).cyl(0, 1.49, 0, .105, .085, .07, 8, { flat: false })); k.own(WHITE, () => k.box(0, 1.5, .07, .07, .06, .04)); k.own(BRASS, () => k.box(0, 1.46, .12, .05, .025, .03)); k.head(0x8a8078, { beard: true, full: true }).topHat(0x26222a); k.move(3, 1.42, 0, -.16); k.own(0x2a2220, () => k.ball(-.25, .86, .2, .04, .05, 6)); k.own(0x3a2414, () => k.limb([-.25, .02, .3], [-.25, .92, .2], .013, .015, 5)); return k.geometry(true); };

class Lady extends Figure {
  /** Tournürenkleid: schmale Taille, Überrock, gebauschter Rücken */
  gown(trim = WHITE) {
    for (const s of [1, -1]) { this.move(3, .5, 0, .3 * s); this.own(0x2a1c18, () => this.box(s * .07, 0, .2, .07, .06, .16)); }
    this.move(3, 1.04, 0, .035); this.oval(0, 0, -.07, .96, 1, 1.12, 0, () => { this.cloth(0xe6e6e6, () => this.turn([[.03, .35], [.2, .315], [.55, .27], [.8, .22]], 14)); this.cloth(0x8c8c8c, () => this.cyl(0, .1, 0, .342, .334, .05, 14, { flat: false, cap: false })); this.own(trim, () => this.cyl(0, .03, 0, .354, .35, .03, 14, { flat: false, cap: false })); });
    this.oval(0, 0, -.035, 1, 1, 1.05, 0, () => this.cloth(0xffffff, () => this.turn([[.6, .285], [.82, .235], [.98, .15], [1.06, .108]], 12))); this.cloth(0xbcbcbc, () => this.oval(0, 0, -.035, 1, 1, 1.05, 0, () => this.cyl(0, .585, 0, .29, .284, .04, 12, { flat: false, cap: false })));
    this.cloth(0xffffff, () => { this.oval(0, .9, -.2, 1.05, 1, 1, .35, () => this.ball(0, 0, 0, .165, .16, 10)); this.oval(0, .68, -.27, .9, 1, 1, .1, () => this.ball(0, 0, 0, .15, .17, 8)); }); this.cloth(0x8c8c8c, () => { for (const s of [1, -1]) this.ball(s * .06, 1.02, -.16, .062, .042, 6); this.ball(0, .56, -.36, .07, .16, 6); });
    this.body(); this.oval(0, 0, 0, 1.12, 1, .9, 0, () => this.cloth(0xffffff, () => this.turn([[1.03, .11], [1.14, .125], [1.29, .158], [1.4, .148], [1.49, .062]], 10))); this.cloth(0x7a7a7a, () => this.oval(0, 0, 0, 1.12, 1, .9, 0, () => this.cyl(0, 1.03, 0, .117, .117, .04, 10, { flat: false, cap: false })));
    this.own(trim, () => { this.cyl(0, 1.47, .004, .068, .062, .065, 8, { flat: false, cap: false }); for (let i = 0; i < 4; i++) this.box(0, 1.13 + i * .075, .118 + i * .008, .02, .02, .016); this.box(0, 1.41, .118, .075, .06, .03); }); return this;
  }
  sleeve(s, amp, type = 3) { const a = [s * .155, 1.41, 0], e = [s * .215, 1.16, -.01], h = [s * .2, .96, .1]; this.move(type, 1.41, 0, amp); this.cloth(0xececec, () => this.limb(e, a, .046, .066).limb(h, e, .036, .046).ball(s * .15, 1.405, 0, .07, .062, 6)); this.own(WHITE, () => this.limb([s * .199, .935, .112], h, .042, .04)); this.own(SKIN, () => this.ball(s * .197, .905, .122, .034, .045, 6)); return this; }
}
const dameHut = () => { const k = new Lady(); k.gown().head(0x5a321c, { bun: true }); k.oval(0, 1.755, .02, 1.05, 1, 1.2, .2, () => { k.cloth(0xb0b0b0, () => k.cyl(0, 0, 0, .165, .175, .016, 12).cyl(0, .016, -.01, .09, .1, .1, 10, { flat: false })); k.own(0xd8b070, () => k.cyl(0, .018, -.01, .097, .097, .03, 10, { flat: false, cap: false })); }); k.own(0xf4e4c4, () => { k.oval(.07, 1.87, -.04, .4, 1, 1.5, -.5, () => k.ball(0, 0, 0, .06, .09, 6)); k.oval(.075, 1.89, -.13, .4, 1, 1.4, -1, () => k.ball(0, 0, 0, .05, .08, 6)); }); k.own(0xc03848, () => k.ball(.08, 1.81, .04, .032, .03, 5)); k.sleeve(1, .2); k.umbrella(0x30303a).sleeve(-1, -.14, 5); k.move(3, 1.41, 0, .2); k.own(0x3a2018, () => k.box(.2, .74, .12, .05, .12, .15, { bottom: true }).box(.2, .86, .12, .012, .05, .08)); return k.geometry(true); };
const dameHaube = () => { const k = new Lady(); k.gown(0xe4d4b4).head(0x2c1c14, { bun: true }); k.cloth(0xc8c8c8, () => k.oval(0, 1.675, -.02, 1, 1, 1, -.95, () => k.dome(0, 0, 0, .128, .14, 12, 4))); k.own(WHITE, () => k.oval(0, 1.675, -.018, 1, 1, 1, -.95, () => k.cyl(0, -.012, 0, .14, .122, .03, 12, { flat: false, cap: false }))); k.own(0xd86a78, () => k.box(0, 1.49, .1, .09, .045, .03).ball(.06, 1.8, .0, .036, .034, 6).ball(-.02, 1.82, -.01, .03, .03, 5)); k.own(0xd8c8a4, () => k.oval(0, 0, -.01, 1.12, 1, .95, 0, () => k.turn([[1.0, .225], [1.2, .205], [1.4, .165], [1.5, .075]], 10))); k.own(0x9a4a3a, () => k.oval(0, 0, -.01, 1.12, 1, .95, 0, () => k.cyl(0, .985, 0, .232, .228, .03, 10, { flat: false, cap: false }).cyl(0, 1.06, 0, .226, .222, .015, 10, { flat: false, cap: false }))); k.sleeve(1, .12); k.umbrella(0x3c2a34).sleeve(-1, -.12, 5); k.move(3, 1.41, 0, .12); k.own(0xa8783c, () => { k.cyl(.21, .68, .14, .1, .13, .13, 8, { flat: false }); k.box(.21, .81, .14, .014, .08, .16); }); return k.geometry(true); };
const dameSchirm = () => { const k = new Lady(); k.gown().head(0x9a5a28, { bun: true }); k.oval(0, 1.76, .01, 1.15, 1, 1.15, .1, () => { k.own(0xe8d8b0, () => k.cyl(0, 0, 0, .2, .21, .014, 14).cyl(0, .014, -.01, .095, .09, .07, 10, { flat: false })); k.cloth(0xffffff, () => k.cyl(0, .016, -.01, .1, .1, .032, 10, { flat: false, cap: false }).ball(.09, .05, .02, .04, .035, 6)); }); k.sleeve(1, .22); k.umbrella(0xf0dcc0, 6, 0xb85060); return k.geometry(true); };

const bobby = () => {
  const k = new Figure(), blue = 0x2c468c; k.legs(0x22305c, .34); k.seed = -1;
  const mine = k.cloth.bind(k); k.cloth = (c, fn) => k.own(blue, fn);
  k.coat(.6, .225); k.own(blue, () => k.box(0, 1.1, .13, .16, .38, .05).cyl(0, 1.47, .004, .078, .07, .08, 8, { flat: false })); k.arm(1, .3, WHITE, false).arm(-1, -.3, WHITE, false); k.cloth = mine; k.body();
  k.own(BLACK, () => k.oval(0, 0, 0, 1.18, 1, .87, 0, () => k.cyl(0, 1.0, 0, .172, .172, .055, 10, { flat: false, cap: false }))); k.own(0xe8e8f0, () => { for (let i = 0; i < 5; i++) k.box(0, 1.1 + i * .075, .158, .026, .026, .016); k.box(0, 1.0, .148, .07, .06, .016); for (const s of [1, -1]) k.box(s * .2, 1.455, 0, .07, .016, .1); });
  k.head(0x4a2c18, { beard: true }); k.own(0x24386e, () => k.oval(0, 1.72, 0, 1, 1, 1.14, -.05, () => k.cyl(0, 0, 0, .15, .135, .025, 12, { flat: false }).cyl(0, .025, 0, .124, .116, .08, 12, { flat: false, cap: false }).dome(0, .105, 0, .116, .15, 12, 4))); k.own(0xe8e8f0, () => k.box(0, 1.775, .135, .06, .075, .02).cyl(0, 1.96, 0, .02, .026, .035, 6));
  k.own(BLACK, () => k.cyl(.14, .92, .13, .04, .04, .11, 6)); k.own(0xffd070, () => k.box(.14, .95, .172, .05, .05, .012), 5); return k.geometry(true);
};

const MEN = [0x4a4650, 0x5c4430, 0x36405e, 0x6e6a6c, 0x34483e, 0x5a3030], WOMEN = [0xa02a40, 0x2a7a50, 0x3a5aa8, 0x86408c, 0xc88c30, 0x2c7c88, 0xb04a30];
/** share = Anteil an den Spaziergängern */
export const FOLK = [
  { build: herrGehrock, share: .2, tint: MEN }, { build: herrMelone, share: .17, tint: [0x7a6448, 0x5a5a62, 0x4a5a48, 0x6a4a38, 0x46506c] }, { build: herrCape, share: .11, tint: [0x4c4238, 0x3a3e50, 0x5e5448, 0x46343c] },
  { build: dameHut, share: .2, tint: WOMEN }, { build: dameHaube, share: .16, tint: WOMEN }, { build: dameSchirm, share: .16, tint: WOMEN },
];
export const BOBBY = { build: bobby };
