// ============================================================
// HOLMES' LONDON 1888 — WELT: Boden, Stadt, Themse, Verkehr, Wetter
// ============================================================
import * as THREE from 'three';
import { WORLD_W, WORLD_D, RIVER, RIVER_HW, WATER_Y, PARKS, LAKES, LANDMARKS, ROAD_EDGES, ROAD_NODES, ROAD_HW, ROAD_CLEAR, VIADUCTS, TRACKS, RAIL_Y, BRIDGES, deckProfile, roadY, roundedPath, Path, findRoadPath, isInPark, BANK_OFF } from './data.js';
import { buildLayout, rand, cellAt, FREE, LEGEND } from './layout.js';
import { Kit, L, U, ATMOS, initKit, cityMaterial, groundMaterial, MATS } from './kit.js';
import { buildWalkNet, Walker } from './walk.js';
import { FOLK, BOBBY } from './people.js';
import { buildLandmarks, buildInfrastructure } from './landmarks.js';

const HW = WORLD_W / 2, HD = WORLD_D / 2, TW = 4096, TD = TW * WORLD_D / WORLD_W;
const canvas2d = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const REFLECT = 1;   // Ebene für die Spiegelung in der Themse

// ---------- Bodenkarten ----------
function paintGround(renderer, houses, day) {
  const c = canvas2d(TW, TD), g = c.getContext('2d'), K = TW / WORLD_W, X = x => (x + HW) * K, Z = z => (z + HD) * K;
  g.fillStyle = day ? '#e9dfc0' : '#554c41'; g.fillRect(0, 0, TW, TD);
  if (!day) for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rand() < .5 ? '20,16,12' : '130,118,98'},${.05 + rand() * .1})`; const s = 4 + rand() * 40; g.beginPath(); g.ellipse(rand() * TW, rand() * TD, s, s * .6, rand() * 3, 0, 7); g.fill(); }
  // Umgebungsverdeckung: weicher Schatten um jedes Haus (klein malen, groß ziehen = Weichzeichner)
  const q = canvas2d(TW / 8, TD / 8), qg = q.getContext('2d'); qg.setTransform(1 / 8, 0, 0, 1 / 8, 0, 0); qg.fillStyle = day ? 'rgba(120,96,60,.5)' : 'rgba(6,5,6,.9)';
  for (const h of houses) { qg.save(); qg.translate(X(h.x), Z(h.z)); qg.rotate(-h.rot); qg.fillRect(-(h.w + .3) * K / 2, -(h.d + .3) * K / 2, (h.w + .3) * K, (h.d + .3) * K); qg.restore(); }
  g.imageSmoothingQuality = 'high'; g.drawImage(q, 0, 0, TW, TD);
  // Parks
  for (const p of PARKS) {
    const path = r => { g.beginPath(); p.rect ? g.rect(X(p.x - p.rx - r), Z(p.z - p.rz - r), (p.rx + r) * 2 * K, (p.rz + r) * 2 * K) : g.ellipse(X(p.x), Z(p.z), (p.rx + r) * K, (p.rz + r) * K, 0, 0, 7); };
    path(.3); g.fillStyle = day ? '#5b4a30' : '#847b6b'; g.fill(); path(0); g.fillStyle = day ? '#8fae6a' : '#33472a'; g.fill(); g.save(); g.clip();
    for (let i = 0; i < p.rx * p.rz * 34; i++) { g.fillStyle = day ? `rgba(58,92,44,${.12 + rand() * .3})` : `rgba(${rand() < .3 ? '96,104,48' : '24,44,20'},${.1 + rand() * .3})`; g.beginPath(); g.arc(X(p.x + (rand() - .5) * 2 * p.rx), Z(p.z + (rand() - .5) * 2 * p.rz), 3 + rand() * 9, 0, 7); g.fill(); }
    g.strokeStyle = day ? '#efe6c8' : '#80735c'; g.lineWidth = .26 * K; g.beginPath(); g.ellipse(X(p.x), Z(p.z), p.rx * .62 * K, p.rz * .62 * K, 0, 0, 7); g.moveTo(X(p.x - p.rx), Z(p.z - p.rz * .3)); g.quadraticCurveTo(X(p.x), Z(p.z + p.rz * .5), X(p.x + p.rx), Z(p.z - p.rz * .2)); g.moveTo(X(p.x - p.rx * .2), Z(p.z - p.rz)); g.quadraticCurveTo(X(p.x + p.rx * .4), Z(p.z), X(p.x), Z(p.z + p.rz)); g.stroke(); g.restore();
  }
  for (const [x, z, a, b, r] of LAKES) { g.beginPath(); g.ellipse(X(x), Z(z), a * K, b * K, -r, 0, 7); g.fillStyle = day ? '#5f9bc4' : '#0d1a26'; g.fill(); g.strokeStyle = day ? '#3c5a70' : '#6e6654'; g.lineWidth = 5; g.stroke(); }
  // Straßen: Gehweg, Bordstein, Pflaster, Fahrspuren
  g.lineCap = g.lineJoin = 'round';
  const roads = (w, col, dash = [], off = 0) => { g.strokeStyle = col; g.lineWidth = w * K; g.setLineDash(dash); for (const e of ROAD_EDGES) { if (e.bridge) continue; const dx = e.q[0] - e.p[0], dz = e.q[1] - e.p[1], l = Math.hypot(dx, dz), ox = -dz / l * off, oz = dx / l * off; g.beginPath(); g.moveTo(X(e.p[0] + ox), Z(e.p[1] + oz)); g.lineTo(X(e.q[0] + ox), Z(e.q[1] + oz)); g.stroke(); } g.setLineDash([]); };
  if (day) { roads(ROAD_CLEAR * 2, '#6e5836'); roads(ROAD_CLEAR * 2 - .22, '#fbf5e0'); }
  else { roads(ROAD_CLEAR * 2, '#8f8778'); roads(ROAD_HW * 2 + .14, '#2a2622'); roads(ROAD_HW * 2, '#69635a'); for (const o of [-.78, -.4, .4, .78]) roads(.07, 'rgba(24,20,17,.38)', [], o); roads(.22, 'rgba(150,140,122,.12)'); }
  // Gleisbett
  for (const t of TRACKS) { g.strokeStyle = day ? '#8b8478' : '#393430'; g.lineWidth = 3.2 * K; g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(t[0][0]), Z(t[0][1])); g.lineTo(X(t[1][0]), Z(t[1][1])); g.stroke(); }
  // Straßennamen
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const e of ROAD_EDGES) { if (!e.name) continue; const l = Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]); let a = Math.atan2(e.q[1] - e.p[1], e.q[0] - e.p[0]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; let fs = .92 * K; g.font = `600 ${fs}px "EB Garamond",Georgia,serif`; const w = g.measureText(e.name).width; if (w > l * K * .92) fs *= l * K * .92 / w; if (fs < .42 * K) continue; g.font = `600 ${fs}px "EB Garamond",Georgia,serif`; g.save(); g.translate(X((e.p[0] + e.q[0]) / 2), Z((e.p[1] + e.q[1]) / 2)); g.rotate(a); g.fillStyle = day ? '#3b2a14' : 'rgba(232,212,168,.5)'; g.fillText(e.name, 0, 0); g.restore(); }
  // Kartusche
  const l = LEGEND, lx = X(l.x), lz = Z(l.z), lw = l.hw * K, ld = l.hd * K;
  g.fillStyle = day ? '#f3ead0' : '#a8956c'; g.fillRect(lx - lw, lz - ld, lw * 2, ld * 2); g.strokeStyle = '#3a2814'; g.lineWidth = 10; g.strokeRect(lx - lw + 12, lz - ld + 12, lw * 2 - 24, ld * 2 - 24); g.lineWidth = 3; g.strokeRect(lx - lw + 26, lz - ld + 26, lw * 2 - 52, ld * 2 - 52);
  g.fillStyle = '#2a1a0a'; g.font = `700 ${1.9 * K}px "Cinzel",Georgia,serif`; g.fillText('HOLMES’ LONDON', lx, lz + ld * .16); g.font = `italic ${1.05 * K}px "EB Garamond",Georgia,serif`; g.fillText('Anno Domini 1888', lx, lz + ld * .42);
  g.fillRect(lx - 5.6 * K, lz + ld * .62, 11.2 * K, .3 * K); g.fillStyle = '#f3ead0'; g.fillRect(lx - 5.6 * K + 3, lz + ld * .62 + 3, 3.7 * K, .3 * K - 6); g.fillRect(lx + 1.87 * K, lz + ld * .62 + 3, 3.7 * K - 3, .3 * K - 6); g.fillStyle = '#2a1a0a'; g.font = `${.8 * K}px "EB Garamond",Georgia,serif`; ['0', '1', '2', '3 min'].forEach((t, i) => g.fillText(t, lx + (-5.6 + 3.73 * i) * K, lz + ld * .8));
  // Rahmenlinie
  g.strokeStyle = '#1c130a'; g.lineWidth = 26; g.strokeRect(13, 13, TW - 26, TD - 26); g.strokeStyle = '#a5823e'; g.lineWidth = 6; g.strokeRect(34, 34, TW - 68, TD - 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
/** Gebackenes Gaslicht: jede Laterne wirft einen Lichtpool — ohne eine einzige PointLight. */
function paintLight(lamps, houses) {
  const w = 2048, h = w * WORLD_D / WORLD_W, c = canvas2d(w, h), g = c.getContext('2d'), K = w / WORLD_W, X = x => (x + HW) * K, Z = z => (z + HD) * K;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
  const pool = (x, z, r, a, col = '255,255,255') => { const gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * K); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(.25, `rgba(${col},${a * .62})`); gr.addColorStop(.6, `rgba(${col},${a * .2})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(X(x - r), Z(z - r), 2 * r * K, 2 * r * K); };
  for (const l of lamps) pool(l.x, l.z, l.big ? 2.9 : 1.9, l.big ? .62 : .4);
  for (const h of houses) if (h.front && h.r2 < .45) pool(h.x + Math.sin(h.rot) * h.d * .62, h.z + Math.cos(h.rot) * h.d * .62, 1.05, .3);   // Schaufensterlicht
  for (const m of LANDMARKS) { const r = Array.isArray(m.fp) ? Math.max(...m.fp) : m.fp; pool(m.x, m.z, r + 3.6, .26); if (Array.isArray(m.fp)) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) pool(m.x + a * m.fp[0], m.z + b * m.fp[1], 2.4, .24); }
  pool(LEGEND.x, LEGEND.z, 13, .34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}

// ---------- Haus-Archetypen (Einheitsmaß, Front +z) ----------
function houseShapes(lite = false) {
  const PL = L.PLAIN, G = .29, make = fn => { const k = new Kit(); fn(k); return k.geometry(); };
  const walls = (k, { ground = 102, top = null } = {}) => {
    const a = .5, q = (A, B, y0, y1, l) => k.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], 1, 1, l);
    q([-a, a], [a, a], 0, G, ground); q([-a, a], [a, a], G, 1, 100); q([a, -a], [-a, -a], 0, 1, 103); q([a, a], [a, -a], 0, 1, 101); q([-a, -a], [-a, a], 0, 1, 101);
    if (top !== null) k.quad([-a, 1, a], [a, 1, a], [a, 1, -a], [-a, 1, -a], 1, 1, top);
  };
  const trim = (k, y, h, o = .03) => lite && h < .035 ? k : k.with({ l: PL, top: PL, c: 0xe8dcc2 }, () => k.box(0, y, .5, 1.02, h, o * 2, { bottom: true }));
  const stack = (k, x, z, d, y0 = 1, y1 = 1.46) => { k.with({ l: L.STOCKPLAIN, top: PL, c: 0xd8b8a0 }, () => { k.box(x, y0, z, .1, y1 - y0 - .06, d); k.box(x, y1 - .1, z, .14, .035, d + .04); }); k.with({ l: PL, c: 0xb8623c, top: PL }, () => { if (lite) return k.box(x, y1 - .07, z, .06, .1, d * .8); const n = Math.max(2, Math.round(d / .12)); for (let i = 0; i < n; i++) k.cyl(x, y1 - .06, z + (i / (n - 1) - .5) * d * .75, .032, .025, .1, 5); }); };
  const steps = k => lite ? k : k.with({ l: L.STONE, top: L.STONE }, () => k.box(.28, 0, .53, .2, .035, .08));
  return [
    make(k => { walls(k); trim(k, G - .012, .028); trim(k, .965, .04, .045); k.gable(0, 1, 0, 1, .27, 1, 'x', { over: .03, end: L.STOCKPLAIN }); stack(k, -.44, .1, .42); steps(k); }),
    make(k => { walls(k); trim(k, G - .012, .028); trim(k, .955, .05, .06); k.hip(0, 1, 0, 1, .3, 1, .98, .52); for (const x of [-.24, .24]) { k.with({ l: L.STUCCO, bw: 9, fh: 9 }, () => k.box(x, 1.02, .38, .2, .2, .2)); k.gable(x, 1.22, .38, .2, .07, .22, 'z', { over: .015, end: PL }); } stack(k, .44, -.05, .5, 1, 1.52); steps(k); }),
    make(k => { walls(k, { top: L.LEAD }); trim(k, G - .012, .028); trim(k, .64, .02); trim(k, .95, .05, .055); k.with({ l: PL, top: PL, c: 0xe0d4ba }, () => { k.box(0, 1, .47, 1, .09, .05); k.box(0, 1, -.47, 1, .07, .05); }); k.hip(0, 1, 0, .86, .12, .8, .5, .1); stack(k, -.43, -.1, .4, 1, 1.36); stack(k, .43, -.1, .3, 1, 1.32); steps(k); }),
    make(k => { walls(k); trim(k, G - .012, .028); k.gable(0, 1, 0, 1, .4, 1, 'z', { over: .02, end: L.BRICK }); k.with({ l: PL, top: PL, c: 0xe8dcc2 }, () => { k.box(0, 1.37, .49, .1, .09, .06); for (const s of [-1, 1]) k.box(s * .47, .97, .5, .1, .07, .08); }); k.with({ l: L.STUCCO, bw: 9, fh: 9 }, () => k.box(0, 1.03, .498, .22, .2, .02)); stack(k, .4, -.2, .3, 1.05, 1.5); steps(k); }),
    make(k => { walls(k, { top: L.LEAD }); trim(k, G - .02, .04, .05); trim(k, .93, .07, .08); k.with({ l: PL, top: PL, c: 0xe8dcc2 }, () => { for (const x of [-.47, -.2, .2, .47]) k.box(x, G, .515, .05, .94 - G, .04); k.box(0, 0, .56, .3, .27, .1); k.box(0, .27, .57, .36, .03, .14); }); k.gable(0, 1, .44, .46, .16, .18, 'z', { over: .02, end: PL }); k.hip(0, 1, -.04, .94, .26, .86, .6, .3); stack(k, -.38, -.15, .3, 1, 1.42); stack(k, .38, -.15, .3, 1, 1.42); k.with({ l: L.GLASS, lit: 1 }, () => k.pyramid(0, 1.25, -.04, .2, .1, L.GLASS)); }),
    make(k => { walls(k, { ground: 100 }); trim(k, .96, .04, .03); for (const x of [-.25, .25]) k.gable(x, 1, 0, .5, .2, 1, 'z', { over: .01, end: L.STOCKPLAIN }); k.with({ l: PL, top: PL, c: 0x3a2c20 }, () => { k.box(0, 1.02, .6, .035, .035, .26); k.box(0, .7, .7, .008, .32, .008); k.box(0, .62, .7, .09, .08, .09); k.box(0, 0, .505, .22, .25, .02); }); stack(k, .4, -.4, .16, 1, 1.6); }),
  ];
}
const TINTS = [[0xe8dcc8, 0xd2bfa0, 0xbfae98, 0xf0dfc0], [0xf0d8cc, 0xd8b0a0, 0xc09890, 0xffe8dc], [0xfff8ea, 0xe8dfcc, 0xd8d8d4, 0xf0e0c4], [0xd8c4b8, 0xb8a498, 0xe0c0a8, 0xc8b4a4]];

export function buildLondonWorld(scene, renderer) {
  initKit(renderer);
  const layout = buildLayout(), { houses, lamps, laneTrees } = layout;
  const mapN = paintGround(renderer, houses, false), mapD = paintGround(renderer, houses, true);
  U.uLight.value = paintLight(lamps, houses);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), SC = new THREE.Vector3(), COL = new THREE.Color(), E = new THREE.Euler();
  const place = (im, i, x, y, z, ry, sx, sy = sx, sz = sx, rx = 0) => { im.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')), SC.set(sx, sy, sz))); };

  // ---------- Himmel ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { uFogC: U.uFogCol, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uMoon: { value: 1 }, uStars: { value: 1 }, uTime: U.uTime, uNoise: U.uNoise, uDir: { value: new THREE.Vector3(-.593, .035, -.805).normalize() } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform vec3 uZen,uHor,uGlow,uDir,uFogC; uniform float uMoon,uStars,uTime; uniform sampler2D uNoise; varying vec3 d;
      float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ vec3 v=normalize(d); float y=max(v.y,0.); vec3 c=mix(uHor,uZen,pow(y,.45)); c=mix(uFogC,c,smoothstep(-.005,.1,v.y)); c+=uGlow*exp(-abs(v.y)*7.)*smoothstep(-.01,.05,v.y);
        vec2 q=v.xz/(y+.18); float n=texture2D(uNoise,q*.07+uTime*.0009).r*.6+texture2D(uNoise,q*.19-uTime*.0014).g*.4; float cl=smoothstep(.46,.72,n)*smoothstep(.02,.2,v.y);
        float m=max(dot(v,uDir),0.); float disc=smoothstep(.99905,.9992,m); float cr=texture2D(uNoise,v.xy*9.).b;
        vec3 g3=v*150., s=floor(g3); float hs=h(s); float st=step(.985,hs)*smoothstep(.16+.2*fract(hs*911.),.0,length(fract(g3)-.5))*(.4+fract(hs*517.))*2.*smoothstep(.05,.3,v.y)*(1.-cl)*uStars; c+=vec3(.8,.88,1.)*st*.9;
        c=mix(c, uHor*1.15+vec3(.55,.66,.85)*uMoon*(pow(m,10.)*.34+.018), cl*.82);
        c+=smoothstep(-.012,.05,v.y)*uMoon*(vec3(1.,.95,.82)*disc*(.42+cr*cr*1.5)*(1.-cl*.7)+vec3(.5,.62,.9)*(pow(m,220.)*.55+pow(m,14.)*.13)); gl_FragColor=vec4(c,1.); }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---------- Licht ----------
  const hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), sun = new THREE.DirectionalLight(0xffffff, 1), rim = new THREE.DirectionalLight(0xffffff, .3);
  sun.position.set(-58, 62, -8); rim.position.set(50, 26, 60); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -84, right: 84, top: 62, bottom: -62, near: 10, far: 190 }); sun.shadow.bias = -.0007; sun.shadow.normalBias = .035; scene.add(hemi, sun, sun.target, rim);

  // ---------- Boden mit ausgeschnittener Themse ----------
  const inside = p => Math.abs(p[0]) <= HW && Math.abs(p[1]) <= HD;
  const bankLine = sd => { const e = RIVER.map(r => [r.x + r.nx * RIVER_HW * sd, r.z + r.nz * RIVER_HW * sd]), out = []; for (let i = 0; i < e.length; i++) { if (i && inside(e[i]) !== inside(e[i - 1])) { let a = e[i - 1], b = e[i]; for (let k = 0; k < 24; k++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; inside(m) === inside(a) ? a = m : b = m; } out.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); } if (inside(e[i])) out.push(e[i]); } return out; };
  const groundMat = groundMaterial(mapN, mapD);
  const slab = poly => { const s = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / WORLD_W + .5, .5 - p.getZ(i) / WORLD_D); g.attributes.normal.setXYZ(i, 0, 1, 0); } const m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; scene.add(m); return m; };
  slab([...bankLine(1), [HW, -HD], [-HW, -HD], [-HW, HD]]); slab([...bankLine(-1), [HW, HD]]);

  // ---------- Gebautes ----------
  const landMat = cityMaterial({ mapCol: 0xe2874a, gasFall: .26, gasAmt: .5 }), infraMat = cityMaterial({ mapCol: 0xcdbb94, gasFall: .5 }), houseMat = cityMaterial({ houses: true, gasFall: .75 });
  const add = (geo, mat, { cast = true, recv = true, refl = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; if (refl) m.layers.enable(REFLECT); scene.add(m); return m; };
  add(buildLandmarks(), landMat); add(buildInfrastructure(), infraMat);

  const shapes = houseShapes(), plain = houseShapes(true), blocks = [], groups = new Map();
  for (const h of houses) {
    let a = h.kind === 'grand' ? 4 : h.kind === 'ware' ? 5 : h.style === 2 ? (h.r < .6 ? 2 : 1) : h.style === 0 ? (h.r < .72 ? 0 : 1) : h.style === 1 ? (h.r < .4 ? 3 : h.r < .75 ? 1 : 0) : (h.r < .6 ? 0 : 3);
    h.st = h.kind === 'ware' ? 3 : h.kind === 'grand' ? (h.r < .6 ? 2 : 1) : h.style === 3 ? 0 : h.style;
    const key = a + '|' + Math.floor((h.x + HW) / 32) + '|' + Math.floor((h.z + HD) / 35); if (!groups.has(key)) groups.set(key, { a, l: [] }); groups.get(key).l.push(h);
  }
  let chimneys = [];
  for (const { a, l } of groups.values()) {
    const g = shapes[a].clone(), g2 = plain[a].clone(), I = new Float32Array(l.length * 4), im = new THREE.InstancedMesh(g, houseMat, l.length);
    l.forEach((h, i) => { place(im, i, h.x, 0, h.z, h.rot, h.w, h.h, h.d); I.set([Math.max(2, Math.round(h.w / .36)), Math.max(2, Math.round(h.h / .56)), h.r * .97 + .01, h.st], i * 4); const t = TINTS[h.st]; COL.setHex(t[Math.floor(h.r2 * 4)]).multiplyScalar(.74 + h.r * .3); im.setColorAt(i, COL); if (h.r2 > .955 || (h.kind === 'ware' && h.r2 > .8)) chimneys.push([h.x - Math.cos(h.rot) * h.w * .42, h.h * 1.5, h.z + Math.sin(h.rot) * h.w * .42]); });
    g.setAttribute('aI', new THREE.InstancedBufferAttribute(I, 4)); g2.setAttribute('aI', g.attributes.aI); blocks.push([im, g, g2]); im.castShadow = im.receiveShadow = true; im.layers.enable(REFLECT); im.computeBoundingSphere(); scene.add(im);
  }

  // ---------- Bäume ----------
  const trees = laneTrees.map(t => ({ ...t }));
  for (const p of PARKS) for (let i = 0; i < p.rx * p.rz * 1.15; i++) { const a = rand() * 6.283, r = Math.sqrt(rand()) * .93, x = p.x + Math.cos(a) * p.rx * r, z = p.z + Math.sin(a) * p.rz * r; if (LAKES.some(l => { const c = Math.cos(l[4]), s = Math.sin(l[4]), dx = x - l[0], dz = z - l[1]; return ((dx * c - dz * s) / (l[2] + .5)) ** 2 + ((dx * s + dz * c) / (l[3] + .5)) ** 2 < 1; })) continue; trees.push({ x, z, s: .55 + rand() * .55 }); }
  RIVER.forEach((r, i) => { if (i % 3) return; const x = r.x + r.nx * 4.12, z = r.z + r.nz * 4.12; if (Math.abs(x) < 62 && Math.abs(z) < 50 && r.x > -4 && r.x < 17 && !BRIDGES.some(b => Math.hypot(b.x - r.x, b.z - r.z) < 2)) trees.push({ x, z, s: .42 }); });
  let treeMesh; const treeGeo = fine => { const k = new Kit(); k.with({ l: L.WOOD, c: 0x8a7a68 }, () => k.cyl(0, 0, 0, .075, .045, .75, 5, { cap: false }));
    const blob = (x, y, z, r, c) => { const g = new THREE.IcosahedronGeometry(r, fine), p = g.attributes.position; k.set({ l: L.PLAIN, c }); for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], j = 1 + .2 * Math.sin(v[0] * 19 + v[1] * 13) * Math.cos(v[2] * 17 + x * 9), n = Math.hypot(...v); k.v([x + v[0] * j, y + v[1] * j * .9, z + v[2] * j], v.map(q => q / n), [v[0] * 2, v[1] * 2]); } };
    blob(0, 1, 0, .46, 0x6f8350); blob(.26, .82, .1, .32, 0x5f7446); blob(-.24, .84, -.12, .34, 0x7c8a4e); blob(.02, 1.3, -.08, .3, 0x8a955a); return k.geometry(); }, treeGeos = [treeGeo(0), treeGeo(1)];
  { const im = treeMesh = new THREE.InstancedMesh(treeGeos[1], cityMaterial({ mapCol: 0x7fa35c, gasFall: .5, gasAmt: .8 }), trees.length); trees.forEach((t, i) => { place(im, i, t.x, 0, t.z, rand() * 6.28, t.s, t.s * (.9 + rand() * .4), t.s); const a = rand(); COL.setRGB(.55 + a * .75, .62 + rand() * .3, .5); im.setColorAt(i, COL); }); im.castShadow = im.receiveShadow = true; im.layers.enable(REFLECT); im.frustumCulled = false; scene.add(im); }

  // ---------- Gaslaternen, Lichthöfe, Spiegelstreifen auf nassem Pflaster ----------
  const lampY = l => l.bridge ? deckProfile(l.u) + .26 : l.bank ? .28 : 0, lampH = l => l.bridge ? .62 : l.bank ? .56 : l.big ? .92 : .72;
  { const k = new Kit(); k.lamp(0, 0, 0, .92, 1.15); const im = new THREE.InstancedMesh(k.geometry(), infraMat, lamps.length); lamps.forEach((l, i) => place(im, i, l.x, lampY(l), l.z, 0, 1, lampH(l) / .92, 1)); im.frustumCulled = false; im.layers.enable(REFLECT); scene.add(im); }
  const quadInst = (n, attrs, vs, fs, uniforms, blending = THREE.AdditiveBlending) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n; for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending, uniforms: { ...uniforms, uTime: U.uTime }, vertexShader: 'uniform float uTime; varying vec2 q; varying float vA;' + vs, fragmentShader: 'uniform float uTime; varying vec2 q; varying float vA;' + fs })); m.frustumCulled = false; scene.add(m); return m;
  };
  const uHalo = { value: 1 }, uStreak = { value: .5 }, uSmoke = { value: .5 }, uSmokeCol = { value: new THREE.Color() };
  const lampPos = new Float32Array(lamps.flatMap(l => [l.x, lampY(l) + lampH(l) + .07, l.z, l.big ? 1 : .7]));
  const halos = quadInst(lamps.length, { aP: [lampPos, 4] }, `attribute vec4 aP; void main(){ q=position.xy; vec4 v=viewMatrix*vec4(aP.xyz,1.); float d=-v.z; v.xyz-=normalize(v.xyz)*.14; v.xy+=q*(.62+d*.0035)*aP.w; vA=.96+.04*sin(uTime*1.3+aP.x*9.+aP.z*5.); gl_Position=projectionMatrix*v; }`,
    'uniform float uHalo; void main(){ float r=length(q); if(r>1.) discard; float a=exp(-r*r*48.)*1.2+pow(max(0.,1.-r),3.)*.16; gl_FragColor=vec4(vec3(1.,.50,.16)*a*uHalo*vA,1.); }', { uHalo });
  halos.renderOrder = 5; halos.layers.enable(REFLECT);
  const streaks = quadInst(lamps.length, { aP: [lampPos, 4] }, `attribute vec4 aP; varying vec2 vXZ; void main(){ q=position.xy; vec2 t=cameraPosition.xz-aP.xz; float D=max(length(t),.1); t/=D; float h=aP.y, H=max(cameraPosition.y,.6); float c=D*h/(H+h); float len=.35+c*.75; vec2 xz=aP.xz+t*(c+q.y*len)+vec2(-t.y,t.x)*q.x*.15; vXZ=xz; vA=aP.w*step(.0,1.); gl_Position=projectionMatrix*viewMatrix*vec4(xz.x,.022,xz.y,1.); gl_Position.z-=.0004*gl_Position.w; }`,
    `uniform float uStreak; uniform sampler2D uNoise; varying vec2 vXZ; void main(){ float n=texture2D(uNoise,vXZ*.55).r; float a=max(0.,1.-abs(q.x))*pow(max(0.,1.-q.y*q.y),1.4); gl_FragColor=vec4(vec3(1.,.56,.2)*a*uStreak*vA*smoothstep(.25,.75,n),1.); }`, { uStreak, uNoise: U.uNoise }); streaks.renderOrder = 3;

  // ---------- Themse: echte (verkleinerte) Spiegelung + Wellen ----------
  const reflRT = new THREE.WebGLRenderTarget(512, 288, { type: THREE.HalfFloatType, samples: 4 });
  const waterMat = new THREE.ShaderMaterial({ uniforms: { ...U, uRefl: { value: reflRT.texture }, uVP: { value: new THREE.Matrix4() }, uDeep: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uMoonCol: { value: new THREE.Color() }, uMoonDir: { value: new THREE.Vector3(-.36, .12, -.9).normalize() } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vW; uniform sampler2D uRefl; uniform mat4 uVP; uniform vec3 uDeep,uSky,uMoonCol,uMoonDir; ${ATMOS}
      void main(){ vec2 p=vW.xz; vec3 v=normalize(cameraPosition-vW);
        #ifdef LITE
        vec2 s=(texture2D(uNoise,p*.2+vec2(uTime*.014,uTime*.009)).rg-.5)*1.3; float f=.16+.84*pow(1.-max(v.y,0.),3.2);
        vec3 col=mix(uDeep*(.8+s.x*.9), uSky, f*.6)+gasAt(p+s*.5)*uLamp*vec3(1.,.5,.18)*(.17+s.x*.14+s.y*.1);
        #else
        vec2 a=texture2D(uNoise,p*.09+vec2(uTime*.011,uTime*.004)).rg-.5, b=texture2D(uNoise,p*.27+vec2(-uTime*.016,uTime*.013)).ba-.5, c=texture2D(uNoise,p*.8+vec2(uTime*.03,-uTime*.021)).rg-.5;
        vec2 s=a*.55+b*.5+c*.42; vec3 n=normalize(vec3(s.x*.5,1.,s.y*.5));
        vec4 q=uVP*vec4(vW,1.); vec2 uv=q.xy/q.w*.5+.5; uv+=vec2(s.x*.018,s.y*.085);
        vec3 r=texture2D(uRefl,uv).rgb*.6+texture2D(uRefl,uv+vec2(0.,.018)).rgb*.25+texture2D(uRefl,uv-vec2(0.,.022)).rgb*.25;
        float f=.16+.84*pow(1.-max(dot(n,v),0.),3.2);
        vec3 col=mix(uDeep*(.8+s.x*.9), uSky, f*.55)+r*(.34+f*.7)*(1.-uMap*.7);
        vec3 h=normalize(uMoonDir+v); float sp=pow(max(dot(normalize(vec3(s.x*1.1,1.,s.y*1.1)),h),0.),110.)*smoothstep(.3,.8,texture2D(uNoise,p*.9+uTime*.012).r); col+=uMoonCol*sp*.4;
        float crest=smoothstep(.08,.42,s.x+s.y*.6); col+=(uSky*.35+gasAt(p)*uLamp*vec3(1.,.55,.22)*.2)*(.12+crest*.9);
        #endif
        gl_FragColor=vec4(atmos(col,vW),1.); }` });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_W - .2, WORLD_D - .2), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; scene.add(water);
  const mirror = new THREE.PerspectiveCamera(); mirror.layers.set(REFLECT); const tgt = new THREE.Vector3(), dir = new THREE.Vector3(), clr = new THREE.Color();
  function renderReflection(cam, w, h) {
    const rw = Math.round(w), rh = Math.round(h); if (reflRT.width !== rw || reflRT.height !== rh) reflRT.setSize(rw, rh);
    cam.getWorldDirection(dir); mirror.fov = cam.fov; mirror.aspect = cam.aspect; mirror.near = .5; mirror.far = 260; mirror.updateProjectionMatrix(); mirror.position.set(cam.position.x, 2 * WATER_Y - cam.position.y, cam.position.z); tgt.set(mirror.position.x + dir.x, mirror.position.y - dir.y, mirror.position.z + dir.z); mirror.lookAt(tgt); mirror.updateMatrixWorld();
    waterMat.uniforms.uVP.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse); renderer.getClearColor(clr); const ca = renderer.getClearAlpha(); renderer.setClearColor(0, 1); renderer.setRenderTarget(reflRT); renderer.clear(); renderer.render(scene, mirror); renderer.setRenderTarget(null); renderer.setClearColor(clr, ca);
  }
  hemi.layers.enable(REFLECT); sun.layers.enable(REFLECT); rim.layers.enable(REFLECT);
  // Karten-Schriftzug THEMSE
  const river = canvas2d(1024, 128); { const g = river.getContext('2d'); g.font = 'italic 700 92px "EB Garamond",Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4ecd2'; g.letterSpacing = '34px'; g.fillText('THEMSE', 512, 66); }
  const rt = new THREE.CanvasTexture(river); rt.colorSpace = THREE.SRGBColorSpace; const nameMat = new THREE.MeshBasicMaterial({ map: rt, transparent: true, opacity: 0, depthWrite: false });
  for (const [x, z, a] of [[27, -.45, .06], [-5.1, 28.4, Math.PI / 2 - .1]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 1.625), nameMat); m.rotation.set(-Math.PI / 2, 0, -a); m.position.set(x, WATER_Y + .04, z); m.renderOrder = 2; if (z > 20) { m.rotation.z = a; m.scale.setScalar(.8); } scene.add(m); }

  // ---------- Mahagonitisch, Messing, Requisiten ----------
  { const k = new Kit(), wood = f => k.with({ l: L.WOOD, top: L.WOOD, c: 0xffb888 }, f), brass = f => k.with({ l: L.PLAIN, top: L.PLAIN, c: 0xe0a848, lit: -1 }, f), T = -2.5;
    wood(() => { for (const s of [1, -1]) { k.box(0, T, s * (HD + 1.5), WORLD_W + 6, 3, 3).box(0, T, s * (HD + 2.6), WORLD_W + 9.4, 1.5, 3.4); k.box(s * (HW + 1.5), T, 0, 3, 3, WORLD_D).box(s * (HW + 2.6), T, 0, 3.4, 1.5, WORLD_D + 2); k.box(0, .5, s * (HD + 2.2), WORLD_W + 5.2, .35, .7).box(s * (HW + 2.2), .5, 0, .7, .35, WORLD_D + 3.6); } });
    brass(() => { for (const s of [1, -1]) { k.box(0, .02, s * (HD + .16), WORLD_W + .7, .52, .3).box(s * (HW + .16), .02, 0, .3, .52, WORLD_D); for (const q of [1, -1]) { k.box(s * (HW + 1.6), T, q * (HD + 1.6), 4.2, 3.25, 4.2); k.box(s * (HW + 1.6), .75, q * (HD + 1.6), 3.4, .2, 3.4); k.dome(s * (HW + 1.6), .95, q * (HD + 1.6), .8, .6, 16, 6); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.dome(s * (HW + 1.6) + a * 1.3, .95, q * (HD + 1.6) + b * 1.3, .2, .14, 8, 3); } } k.box(0, -.95, HD + 4.32, 22, 1.2, .1); });
    // Kompass auf der Kartusche
    k.at(LEGEND.x, .02, LEGEND.z - 3.6, 0, () => { brass(() => { k.cyl(0, 0, 0, 2.3, 2.3, .22, 40).cyl(0, .22, 0, 2.1, 2, .1, 40); }); k.with({ l: L.PLAIN, c: 0xefe2bd, top: L.PLAIN }, () => k.cyl(0, .3, 0, 1.92, 1.92, .04, 40)); for (let i = 0; i < 8; i++) k.at(0, .36, 0, i * Math.PI / 4, () => k.with({ l: L.PLAIN, c: i % 2 ? 0x7a6238 : 0x2a1c10 }, () => { const l = i % 2 ? 1.1 : 1.65; k.tri([0, 0, 0], [.24, 0, -.24], [0, 0, -l], [0, 0], [1, 0], [0, 1]); k.tri([0, 0, 0], [0, 0, -l], [-.24, 0, -.24], [0, 0], [1, 0], [0, 1]); })); k.with({ l: L.PLAIN, c: 0xc0222c, g: .25 }, () => k.tri([-.14, .42, 0], [.14, .42, 0], [0, .42, -1.5], [0, 0], [1, 0], [0, 1])); brass(() => k.dome(0, .36, 0, .16, .14, 10, 4)); });
    // Lupe, Taschenuhr (23:14), Kerze auf dem Tisch
    k.at(-46, T, HD + 15, .5, () => { brass(() => { for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832; k.at(Math.sin(a) * 6, .2, Math.cos(a) * 6, a, () => k.box(0, 0, 0, .82, .7, .5)); } k.box(0, .3, 7, .8, .5, 1.6); }); k.with({ l: L.PLAIN, c: 0x90b8d0, top: L.PLAIN, lit: -1 }, () => k.cyl(0, .3, 0, 5.8, 5.8, .1, 40)); wood(() => k.tilt(0, .55, 7.8, Math.PI / 2, 0, () => k.cyl(0, 0, 0, .55, .75, 9, 12))); });
    k.at(-8, T, HD + 13, -.25, () => { brass(() => { k.cyl(0, 0, 0, 3.4, 3.4, .5, 40).cyl(0, 0, -4, .5, .5, .5, 12); for (let i = 0; i < 26; i++) k.at(Math.sin(i * .3) * 2.4 + i * .42, .1, -4.6 - Math.cos(i * .24) * 1.4, i, () => k.box(0, 0, 0, .46, .16, .2)); }); k.with({ l: L.CLOCK, lit: 0, c: 0xffffff }, () => k.quad([-3.1, .53, 3.1], [3.1, .53, 3.1], [3.1, .53, -3.1], [-3.1, .53, -3.1])); });
    k.at(-84, T, 20, 0, () => { brass(() => k.cyl(0, 0, 0, 3.6, 3.4, .4, 30).cyl(0, .4, 0, 1, .8, 1.6, 16)); k.with({ l: L.PLAIN, c: 0xf0e4c4, g: .2 }, () => k.cyl(0, 2, 0, .75, .7, 5.5, 16)); k.with({ l: L.PLAIN, c: 0xffa94a, g: 5 }, () => { k.dome(0, 7.9, 0, .26, .9, 10, 5); k.cone(0, 7.7, 0, .2, .2, 8); }); });
    const m = add(k.geometry(), cityMaterial({ mapCol: 0x8a4a28, gasAmt: 0 }), { refl: false }); m.position.y = -.05; }
  { const tk = new Kit(); tk.set({ l: L.WOOD, c: 0xe8a070 }); tk.quad([-420, 0, 420], [420, 0, 420], [420, 0, -420], [-420, 0, -420], 24, 24); const t = add(tk.geometry(), cityMaterial({ mapCol: 0x6a3820, gasAmt: 0 }), { cast: false, refl: false }); t.position.y = -2.58; }

  // ---------- Verkehr ----------
  const trafficMat = cityMaterial({ traffic: true, mapCol: 0x5a4028, gasFall: .4 }), folkMat = cityMaterial({ traffic: true, folk: true, mapCol: 0x5a4028, gasFall: .3, gasAmt: 1.25 });
  const cabGeo = hero => { const k = new Kit(), D = { l: L.PLAIN, top: L.PLAIN }, body = hero ? 0x6e2418 : 0x2c2622, coat = hero ? 0xbab4aa : 0x6a4830;
    k.with({ ...D, c: body }, () => { k.box(0, .27, -.2, .4, .42, .4).box(0, .27, .06, .4, .14, .16); k.box(0, .69, -.2, .44, .04, .5); k.box(0, .62, -.47, .26, .06, .14); }); k.with({ ...D, c: hero ? 0xf0c068 : 0x8a7048 }, () => { k.box(0, .5, -.2, .412, .012, .41); });
    k.with({ ...D, c: 0xffa648, g: 1.5 }, () => { for (const s of [1, -1]) { k.box(s * .203, .52, -.18, .006, .13, .2); } k.box(0, .5, .003, .3, .15, .006); }); k.with({ ...D, c: 0xffc070, g: 5 }, () => { for (const s of [1, -1]) k.box(s * .24, .5, .03, .045, .075, .045); });
    k.with({ ...D, c: 0x181614 }, () => { k.cyl(0, .68, -.47, .085, .055, .24, 7); k.cyl(0, 1.01, -.47, .075, .075, .012, 8).cyl(0, 1.02, -.47, .045, .048, .1, 8); }); k.with({ ...D, c: 0xd8a888 }, () => k.dome(0, .92, -.47, .042, .08, 7, 3)); k.with({ ...D, c: 0x4a3420 }, () => { for (const s of [1, -1]) k.box(s * .13, .33, .42, .02, .02, .72); k.tilt(.07, .9, -.42, .9, 0, () => k.cyl(0, 0, 0, .006, .004, .5, 4)); });
    for (const s of [1, -1]) { k.anim = [2, .28, -.22, 0]; k.with({ ...D, c: hero ? 0xd8a850 : 0x7a5c3c }, () => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, x = s * .24; k.tilt(x, .28 + Math.sin(a) * .26, -.22 + Math.cos(a) * .26, -a, 0, () => k.box(0, -.053, 0, .03, .106, .025)); } for (let i = 0; i < 4; i++) k.tilt(s * .24, .28, -.22, i * Math.PI / 4, 0, () => k.box(0, -.25, 0, .012, .5, .014)); }); k.anim = [0, 0, 0, 0]; }
    k.anim = [-1, 0, 0, 0]; k.with({ ...D, c: coat }, () => { k.tilt(0, .43, .4, Math.PI / 2, 0, () => k.cyl(0, 0, 0, .105, .115, .44, 8, { flat: false })); k.tilt(0, .47, .78, .62, 0, () => k.cyl(0, 0, 0, .08, .05, .27, 7, { flat: false })); k.tilt(0, .68, .92, 1.95, 0, () => k.cyl(0, 0, 0, .052, .034, .19, 7, { flat: false })); for (const s of [1, -1]) k.cone(s * .03, .7, .92, .014, .055, 4); }); k.with({ ...D, c: 0x1c1612 }, () => { k.tilt(0, .46, .41, -2.7, 0, () => k.cone(0, 0, 0, .03, .3, 5)); k.box(0, .36, .62, .235, .16, .05); });
    for (const [x, z, p] of [[-.06, .48, 0], [.06, .48, 3.14], [-.06, .78, 3.14], [.06, .78, 0]]) { k.anim = [1, .36, z, p]; k.with({ ...D, c: coat }, () => k.cyl(x, .04, z, .02, .035, .34, 5, { cap: false })); k.with({ ...D, c: 0x1c1612 }, () => k.box(x, 0, z, .045, .05, .055)); }
    return k.geometry(true); };
  const fleet = (geo, n, mat = trafficMat, refl = true) => { const g = geo, go = new Float32Array(n * 2); for (let i = 0; i < n; i++) { go[i * 2] = rand() * 6.28; go[i * 2 + 1] = 1; } g.setAttribute('aGo', new THREE.InstancedBufferAttribute(go, 2)); const im = new THREE.InstancedMesh(g, mat, n); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (refl) im.layers.enable(REFLECT); scene.add(im); return im; };
  const cabs = []; const ids = LANDMARKS.map(l => l.id);
  for (let i = 0; cabs.length < 34 && i < 200; i++) { const seq = [ids[Math.floor(rand() * 15)], ids[Math.floor(rand() * 15)], ids[Math.floor(rand() * 15)]], nodes = []; for (let q = 0; q < 3; q++) { const r = findRoadPath(seq[q], seq[(q + 1) % 3]); if (!r.path) break; nodes.push(...r.nodes.slice(q ? 1 : 0)); } const clean = nodes.filter((n, j) => j < 2 || n !== nodes[j - 2]); if (clean.length < 5) continue; const pts = clean.map(n => ROAD_NODES[n]).filter((p, j, a) => !j || p !== a[j - 1]); cabs.push({ path: new Path(roundedPath(pts, 1)), s: rand() * 60, v: 1.5 + rand() * .7, dir: 1, yaw: 0 }); }
  const cabMesh = fleet(cabGeo(false), cabs.length), heroMesh = fleet(cabGeo(true), 1); heroMesh.visible = false; const COATS = [0xffffff, 0x8a7a70, 0xd8b090, 0xb0a8a0]; cabs.forEach((c, i) => cabMesh.setColorAt(i, COL.setHex(COATS[i % 4])));
  // Fußgänger auf den Gehwegen
  const net = buildWalkNet(trees), total = net.runs.reduce((s, r) => s + r[2], 0), pickRun = () => { let q = rand() * total; return net.runs.find(r => (q -= r[2]) <= 0) || net.runs[0]; };
  const peds = [], pedMeshes = [], crowd = (kind, walkers) => { const im = fleet(kind.build(), walkers.length, folkMat, false), go = im.geometry.attributes.aGo; walkers.forEach((w, i) => { go.setY(i, w.v * 17.8); im.setColorAt(i, COL.setHex(kind.tint ? kind.tint[Math.floor(rand() * kind.tint.length)] : 0xffffff)); peds.push({ w, im, i, size: kind.tint ? .94 + rand() * .12 : 1.06 }); }); pedMeshes.push(im); };
  for (const kind of FOLK) crowd(kind, Array.from({ length: Math.round(430 * kind.share) }, () => { const [p, q] = pickRun(), flip = rand() < .5; return new Walker(net, flip ? [q, p] : [p, q], rand(), .2 + rand() * .13); }));
  crowd(BOBBY, ['scotland', 'bowstreet'].flatMap(id => { const m = LANDMARKS.find(l => l.id === id), home = { x: m.x, z: m.z, r: 6.5 }, near = net.runs.filter(r => r.slice(0, 2).every(i => Math.hypot(net.nodes[i].x - m.x, net.nodes[i].z - m.z) < home.r)); return Array.from({ length: near.length ? 5 : 0 }, (_, i) => new Walker(net, near[Math.floor(i / 5 * near.length)], rand(), .19, home)); }));
  // weicher Bodenschatten, damit niemand schwebt
  const shadeMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.34, .34).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 u; varying float d; void main(){ u=uv*2.-1.; vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); d=-p.z; gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 u; varying float d; void main(){ float a=max(0.,1.-dot(u,u)); gl_FragColor=vec4(0.,0.,0.,a*a*.62*(1.-smoothstep(30.,70.,d))); }' }), peds.length); shadeMesh.frustumCulled = false; shadeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(shadeMesh);

  // Züge
  const locoGeo = (() => { const k = new Kit(), D = { l: L.PLAIN, top: L.PLAIN }; k.with({ ...D, c: 0x2e5a40 }, () => { k.tilt(0, .42, -.35, Math.PI / 2, 0, () => k.cyl(0, 0, 0, .19, .19, 1.05, 14)); k.box(0, .18, -.62, .5, .55, .5).box(0, .16, 0, .46, .09, 1.7); }); k.with({ ...D, c: 0x1a1c1c }, () => { k.box(0, .73, -.62, .56, .04, .6); k.cyl(0, .58, .52, .06, .085, .3, 10); k.tilt(0, .42, .68, Math.PI / 2, 0, () => k.cyl(0, 0, 0, .2, .2, .06, 14)); for (const s of [1, -1]) for (const z of [-.45, 0, .42]) k.tilt(s * .2, .15, z, 0, Math.PI / 2, () => k.cyl(0, -.025, 0, .15, .15, .05, 14)); }); k.with({ ...D, c: 0xe0a848, lit: -1 }, () => { k.dome(0, .6, .1, .09, .14, 10, 4); k.cyl(0, .86, .52, .09, .09, .03, 10); k.tilt(0, .42, 0, Math.PI / 2, 0, () => k.cyl(0, 0, 0, .197, .197, .035, 14, { cap: false }).cyl(0, .35, 0, .197, .197, .035, 14, { cap: false })); }); k.with({ ...D, c: 0xff6a20, g: 3 }, () => k.box(0, .3, -.35, .3, .2, .01).box(0, .3, -.88, .34, .26, .01)); k.with({ ...D, c: 0xfff0c0, g: 6 }, () => k.box(0, .24, .76, .08, .08, .03)); return k.geometry(true); })();
  const coachGeo = (() => { const k = new Kit(), D = { l: L.PLAIN, top: L.PLAIN }; k.with({ ...D, c: 0x7a2e22 }, () => k.box(0, .16, 0, .5, .28, 1.5)); k.with({ ...D, c: 0xe6d6ac }, () => k.box(0, .44, 0, .5, .2, 1.5)); k.with({ ...D, c: 0xb8b0a0 }, () => k.box(0, .64, 0, .54, .05, 1.56).box(0, .69, 0, .3, .04, 1.5)); k.with({ ...D, c: 0xffb050, g: 2.2 }, () => { for (const s of [1, -1]) for (let i = 0; i < 6; i++) k.box(s * .252, .47, -.6 + i * .24, .005, .13, .15); }); k.with({ ...D, c: 0x1a1a1a }, () => { for (const z of [-.5, .5]) k.box(0, 0, z, .42, .16, .34); }); return k.geometry(true); })();
  const railPaths = VIADUCTS.map(v => new Path(roundedPath(v, 3.2, .15), () => RAIL_Y + .05)), CARS = 4, CAR = 1.62, TURN = CAR * (CARS + 1) + .3;
  const parked = TRACKS.flatMap(([a, b], i) => [-.7, .7].flatMap(o => [0, 1, 2].map(q => { const zs = b[1], away = Math.sign(a[1] - b[1]); return [a[0] + o, .05, zs + away * (1 + q * 1.62), 0]; })));
  const trains = railPaths.map((path, i) => ({ path, s: path.length * (i ? .7 : .25), dir: 1, wait: 0 })), locoMesh = fleet(locoGeo, trains.length), coachMesh = fleet(coachGeo, trains.length * CARS + parked.length); parked.forEach((p, i) => place(coachMesh, trains.length * CARS + i, ...p, 1));

  // Schiffe: Dampfbarkassen fahren durch die Bögen, Segelbarken liegen vertäut
  const boatGeo = (() => { const k = new Kit(), D = { l: L.PLAIN, top: L.WOOD }; const hull = (w, l, h, c) => k.with({ ...D, c }, () => { const s = [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l * .2], [0, l / 2], [-w / 2, l * .2]]; s.forEach((p, i) => { const q = s[(i + 1) % 5]; k.quad([p[0] * .8, -.1, p[1] * .92], [q[0] * .8, -.1, q[1] * .92], [q[0], h, q[1]], [p[0], h, p[1]], 1, 1); }); for (let i = 1; i < 4; i++) k.tri([s[0][0], h, s[0][1]], [s[i + 1][0], h, s[i + 1][1]], [s[i][0], h, s[i][1]], [0, 0], [1, 0], [0, 1], L.WOOD); }); hull(.62, 2.3, .16, 0x3a2a22); k.with({ ...D, c: 0xd8ccb0 }, () => k.box(0, .14, -.2, .4, .2, .9)); k.with({ ...D, c: 0xffb050, g: 2 }, () => { for (const s of [1, -1]) k.box(s * .202, .2, -.2, .005, .09, .72); }); k.with({ ...D, c: 0x8a2a20 }, () => k.cyl(0, .32, -.05, .07, .065, .34, 9)); k.with({ ...D, c: 0xff4030, g: 5 }, () => k.box(.2, .3, .3, .04, .04, .04)); k.with({ ...D, c: 0x50ff90, g: 3 }, () => k.box(-.2, .3, .3, .04, .04, .04)); return [k.geometry(true), (() => { const b = new Kit(), S = k; const kk = b; kk.with({ l: L.PLAIN, c: 0x4a3626 }, () => { const w = .7, l = 2.4, h = .16, s = [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l * .25], [0, l / 2], [-w / 2, l * .25]]; s.forEach((p, i) => { const q = s[(i + 1) % 5]; kk.quad([p[0] * .8, -.1, p[1] * .92], [q[0] * .8, -.1, q[1] * .92], [q[0], h, q[1]], [p[0], h, p[1]], 1, 1); }); for (let i = 1; i < 4; i++) kk.tri([s[0][0], h, s[0][1]], [s[i + 1][0], h, s[i + 1][1]], [s[i][0], h, s[i][1]], [0, 0], [1, 0], [0, 1], L.WOOD); kk.cyl(0, .1, .3, .03, .015, 2.1, 6); kk.cyl(0, .1, -.9, .02, .012, 1.2, 6); }); kk.with({ l: L.PLAIN, c: 0xa8482c }, () => { const A = [0, .35, .26], B = [0, .4, -.8], C = [.12, 1.75, -.75], E2 = [0, 1.6, .28]; kk.quad(A, B, C, E2); kk.quad(B, A, E2, C); kk.tri([0, .3, .34], [0, 1.9, .3], [0, .22, 1.1], [0, 0], [1, 0], [0, 1]); kk.tri([0, .3, .34], [0, .22, 1.1], [0, 1.9, .3], [0, 0], [1, 0], [0, 1]); }); kk.with({ l: L.PLAIN, c: 0xffb050, g: 4 }, () => kk.box(0, .3, -1.05, .06, .08, .06)); return kk.geometry(true); })()]; })();
  const inMap = RIVER.map((r, i) => [r, i]).filter(([r]) => Math.abs(r.x) < HW - 3 && Math.abs(r.z) < HD - 3).map(x => x[1]), r0 = inMap[0], r1 = inMap[inMap.length - 1];
  const boats = Array.from({ length: 7 }, (_, i) => ({ t: r0 + (r1 - r0) * (i + .5) / 7, dir: i % 2 ? 1 : -1, v: 1.1 + rand() * .5 })), boatMesh = fleet(boatGeo[0], boats.length);
  const moor = []; for (const i of [r0 + 22, r0 + 48, r0 + 92, r0 + 152, r0 + 178, r0 + 190, r1 - 22, r1 - 12]) { const r = RIVER[i], sd = i % 2 ? 1 : -1; if (r && !BRIDGES.some(b => Math.hypot(b.x - r.x, b.z - r.z) < 3)) moor.push([r, sd]); }
  const moorMesh = fleet(boatGeo[1], moor.length); 

  // ---------- Kaminrauch, Dampf, Regen ----------
  chimneys = chimneys.map((c, i) => [i * .618 % 1, c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);   // gemischt: Weniger Rauch heißt überall weniger, nicht nur in einem Viertel
  const PUFF = 5, sm = new Float32Array(chimneys.length * PUFF * 4); chimneys.forEach((c, i) => { for (let j = 0; j < PUFF; j++) sm.set([c[0], c[1], c[2], j / PUFF + i * .137], (i * PUFF + j) * 4); });
  const smokeFS = 'uniform float uSmoke; uniform vec3 uSmokeCol; uniform sampler2D uNoise; varying float vS2; void main(){ float r=length(q); if(r>1.) discard; float n=texture2D(uNoise,q*.16+vS2).r; float a=smoothstep(1.,.1,r+n*.7-.25)*vA*uSmoke; gl_FragColor=vec4(uSmokeCol*(.7+n*.6),a); }';
  const smoke = quadInst(chimneys.length * PUFF, { aP: [sm, 4] }, `attribute vec4 aP; varying float vS2; void main(){ float a=fract(aP.w+uTime*.055); vS2=aP.w*7.; vec4 v=viewMatrix*vec4(aP.xyz+vec3(a*2.6+a*a*1.6,a*2.8,a*.7+sin(uTime*.5+aP.x)*.15*a),1.); q=position.xy; v.xy+=q*(.12+a*.95); vA=(1.-a)*smoothstep(0.,.08,a); gl_Position=projectionMatrix*v; }`, smokeFS, { uSmoke, uSmokeCol, uNoise: U.uNoise }, THREE.NormalBlending); smoke.renderOrder = 6;
  const NS = 40, st = new Float32Array(NS * 4).fill(9), steam = quadInst(NS, { aP: [st, 4] }, `attribute vec4 aP; varying float vS2; void main(){ float a=min(aP.w,1.); vS2=aP.x; vec4 v=viewMatrix*vec4(aP.xyz+vec3(a*.7,a*1.7,a*.2),1.); q=position.xy; v.xy+=q*(.14+a*.75); vA=(1.-a)*1.5*step(aP.w,1.); gl_Position=projectionMatrix*v; }`, smokeFS, { uSmoke: { value: .55 }, uSmokeCol, uNoise: U.uNoise }, THREE.NormalBlending); steam.renderOrder = 6; let stN = 0, stT = 0;
  const RN = 5200, rp = new Float32Array(RN * 6), ri = new Float32Array(RN * 2); for (let i = 0; i < RN; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); rp.set([x, y, z, x, y, z], i * 6); ri[i * 2 + 1] = 1; }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rainGeo.setAttribute('e', new THREE.BufferAttribute(ri, 1)); const uRain = { value: 0 };
  const rain = new THREE.LineSegments(rainGeo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uRain }, vertexShader: 'attribute float e; uniform float uTime; varying float a; void main(){ vec3 B=vec3(64.,34.,64.); vec3 c=cameraPosition+vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*-30.; vec3 p=position*B; p.y-=uTime*30.; p.x+=uTime*3.; p=mod(p-c,B)-B*.5+c; p+=vec3(-.09,.95,0.)*e; a=1.-e; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float uRain; varying float a; void main(){ gl_FragColor=vec4(.62,.72,.84,uRain*(.05+a*.3)); }' })); rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 8; scene.add(rain);

  // ---------- Umgebungslicht für Glanz ----------
  const pm = new THREE.PMREMGenerator(renderer), envScene = new THREE.Scene(), envSky = sky.clone(); envScene.add(envSky); let envRT = null;
  const refreshEnv = () => { if (lite) { scene.environment = null; return; } const n = pm.fromScene(envScene, .02, .1, 400); envRT?.dispose(); envRT = n; scene.environment = n.texture; };

  // ---------- Takt ----------
  const tmp = [0, 0, 0], d3 = [0, 0, 0];
  let lite = false, walking = peds, driving = cabs;
  /** Stufe umschalten: Zahl der Figuren, Wagen und Schwaden, Schatten, Baumform und Shader-Fassung */
  function setQuality(q) {
    lite = q === 'tv'; const some = { high: 1, mid: .5, tv: .14 }[q];
    for (const m of pedMeshes) m.count = Math.max(1, Math.round(m.instanceMatrix.count * some)); walking = peds.filter(p => p.i < p.im.count); shadeMesh.count = walking.length;
    driving = cabs.slice(0, lite ? 14 : cabs.length); cabMesh.count = driving.length; treeMesh.geometry = treeGeos[lite ? 0 : 1]; for (const [im, g, g2] of blocks) im.geometry = lite ? g2 : g;
    smoke.geometry.instanceCount = Math.round(chimneys.length * { high: 1, mid: .6, tv: .2 }[q]) * PUFF; streaks.visible = !lite; rainGeo.setDrawRange(0, lite ? 2400 : Infinity); sun.castShadow = !lite; rim.visible = !lite;
    for (const m of [...MATS, waterMat]) if (!!m.defines?.LITE !== lite) { m.defines ||= {}; if (lite) m.defines.LITE = 1; else delete m.defines.LITE; m.needsUpdate = true; }
  }
  function update(dt, time) {
    U.uTime.value = time;
    driving.forEach((c, i) => { c.s += c.v * dt * c.dir; if (c.s > c.path.length || c.s < 0) { c.dir *= -1; c.s = Math.max(0, Math.min(c.path.length, c.s)); } c.path.at(c.s, tmp); c.path.dir(c.s, .5, d3); const fx = d3[0] * c.dir, fz = d3[2] * c.dir, w = .56; let ty = Math.atan2(fx, fz), dy = ((ty - c.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; c.yaw += dy * Math.min(1, dt * 6); place(cabMesh, i, tmp[0] + Math.cos(c.yaw) * w, tmp[1] + .01, tmp[2] - Math.sin(c.yaw) * w, c.yaw, .92, .92, .92, -Math.asin(Math.max(-1, Math.min(1, d3[1] * c.dir)))); }); cabMesh.instanceMatrix.needsUpdate = true;
    walking.forEach((p, i) => { const { w } = p; w.step(dt); place(p.im, p.i, w.x, .01, w.z, w.yaw, p.size); place(shadeMesh, i, w.x, .02, w.z, 0, 1); }); for (const m of pedMeshes) m.instanceMatrix.needsUpdate = true; shadeMesh.instanceMatrix.needsUpdate = true;
    let ci = 0; stT += dt;
    // t.s = Lok. Am Endbahnhof setzt sie in der halben Wartezeit ans andere Zugende um: Sie fährt immer mit dem Schornstein voraus.
    trains.forEach((t, i) => {
      const lo = 2.05, hi = t.path.length - 2.4, start = t.dir > 0 ? lo + TURN : hi - TURN, end = t.dir > 0 ? hi : lo;
      if (t.wait > 0) { const w = t.wait; t.wait -= dt; if (w > 2.2 && t.wait <= 2.2) { t.s -= t.dir * TURN; t.dir = -t.dir; } }
      else { t.s += t.dir * dt * 3.1 * Math.min(1, .3 + Math.max(0, Math.min((t.s - start) * t.dir, (end - t.s) * t.dir)) * .22); if ((t.s - end) * t.dir >= 0) { t.s = end; t.wait = 4.5; } }
      for (let q = 0; q <= CARS; q++) { const s = t.s - t.dir * (q * CAR + (q ? .15 : 0)); t.path.at(s, tmp); t.path.dir(s, .6, d3); const ry = Math.atan2(d3[0] * t.dir, d3[2] * t.dir); q ? place(coachMesh, ci++, tmp[0], tmp[1], tmp[2], ry, 1) : place(locoMesh, i, tmp[0], tmp[1], tmp[2], ry, 1); }
      if (stT > .12) { t.path.at(t.s + t.dir * .5, tmp); st.set([tmp[0], tmp[1] + .95, tmp[2], 0], (stN++ % NS) * 4); }
    }); if (stT > .12) stT = 0; locoMesh.instanceMatrix.needsUpdate = coachMesh.instanceMatrix.needsUpdate = true; for (let i = 0; i < NS; i++) st[i * 4 + 3] += dt * .48; steam.geometry.attributes.aP.needsUpdate = true;
    boats.forEach((b, i) => { const s0 = RIVER[Math.floor(b.t)], n0 = RIVER[Math.min(RIVER.length - 1, Math.floor(b.t) + 1)], seg = Math.hypot(n0.x - s0.x, n0.z - s0.z) || .3; b.t += b.dir * b.v * dt / seg; if (b.t > r1) { b.t = r1; b.dir = -1; } if (b.t < r0) { b.t = r0; b.dir = 1; } const f = b.t % 1, x = s0.x + (n0.x - s0.x) * f, z = s0.z + (n0.z - s0.z) * f, tx = s0.tx + (n0.tx - s0.tx) * f, tz = s0.tz + (n0.tz - s0.tz) * f; b.o = (b.o ?? 0) + ((b.dir > 0 ? -2.45 : 0) - (b.o ?? 0)) * Math.min(1, dt * .8); place(boatMesh, i, x + tz * b.o, WATER_Y + .06 + Math.sin(time * 1.3 + i) * .02, z - tx * b.o, Math.atan2(tx * b.dir, tz * b.dir), .9); }); boatMesh.instanceMatrix.needsUpdate = true;
    moor.forEach(([r, sd], i) => place(moorMesh, i, r.x + r.nx * 2.95 * sd, WATER_Y + .06 + Math.sin(time + i * 2) * .025, r.z + r.nz * 2.95 * sd, Math.atan2(r.tx, r.tz) + (i % 3 ? 0 : Math.PI), .95)); moorMesh.instanceMatrix.needsUpdate = true;
  }
  const setHero = (p, d) => { place(heroMesh, 0, p[0], p[1] + .01, p[2], Math.atan2(d[0], d[2]), 1.05, 1.05, 1.05, -Math.asin(d[1])); heroMesh.instanceMatrix.needsUpdate = true; };

  // unsichtbare Klickkörper
  const pickers = LANDMARKS.map(l => { const r = Array.isArray(l.fp) ? l.fp : [l.fp, l.fp], m = new THREE.Mesh(new THREE.BoxGeometry(r[0] * 2, l.top * .75, r[1] * 2)); m.position.set(l.x, l.top * .375, l.z); m.updateMatrixWorld(); m.userData.id = l.id; return m; });
  return { layout, update, setQuality, renderReflection, refreshEnv, setHero, heroMesh, pickers, skyMat, hemi, sun, rim, waterMat, nameMat, uHalo, uStreak, uSmoke, uSmokeCol, uRain, rain, trains, peds, net, U };
}
