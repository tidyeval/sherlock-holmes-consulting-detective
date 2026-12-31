// ============================================================
// BAUKASTEN — Texturatlas (Array-Textur), Geometrie-Bausteine, Shader
// Alle Bauten teilen ein Material: ein Draw-Call je Baugruppe.
// ============================================================
import * as THREE from 'three';
import { WORLD_W, WORLD_D } from './data.js';

let sd = 4711;
export const rnd = () => { sd = (sd * 1664525 + 1013904223) % 4294967296; return sd / 4294967296; };

export const L = { STONE: 0, STOCK: 1, RED: 2, STUCCO: 3, WARE: 4, SHOP: 5, BRICK: 6, SLATE: 7, COBBLE: 8, GOTHIC: 9, DOOR: 10, LEAD: 11, GLASS: 12, PLAIN: 13, CLASSIC: 14, CLOCK: 15, WOOD: 16, STOCKPLAIN: 17, LANCET: 18 };
const LAYERS = 19, S = 256;

// ---------- Prozedurale Fassaden: Farbe (c), Höhe (h), Glasmaske (m) ----------
function drawLayer(i, c, h, m) {
  const fill = (g, s, x = 0, y = 0, w = S, hh = S) => { g.fillStyle = s; g.fillRect(x, y, w, hh); };
  const gray = v => `rgb(${v},${v},${v})`;
  fill(m, '#000'); fill(h, gray(128));
  const bricks = (base, vary, bw = 32, bh = 11, mortar = 'rgba(205,190,165,.55)') => {
    fill(c, mortar.startsWith('rgba') ? '#a89a82' : mortar); fill(h, gray(92));
    for (let y = 0, r = 0; y < S; y += S / Math.round(S / bh), r++) for (let x = -bw; x < S + bw; x += bw) {
      const o = r % 2 ? bw / 2 : 0, k = ((Math.round((x + o) / bw * 2) + 999 * r) * 7919 % 97) / 97, v = (k - .5) * vary;
      const px = x + o, col = base.map(q => Math.max(0, Math.min(255, q + v + (rnd() - .5) * 8)));
      fill(c, `rgb(${col.map(Math.round)})`, px + 1, y + 1, bw - 2, bh - 2); fill(h, gray(140 + v * .4), px + 1, y + 1, bw - 2, bh - 2);
    }
  };
  const ashlar = (base, bw = 64, bh = 32, vary = 14) => {
    fill(c, `rgb(${base.map(q => q - 34)})`); fill(h, gray(96));
    for (let y = 0, r = 0; y < S; y += bh, r++) for (let x = -bw; x < S; x += bw) {
      const v = (((x / bw + r * 3) * 37 % 11) / 11 - .5) * vary;
      fill(c, `rgb(${base.map(q => Math.round(q + v))})`, x + (r % 2 ? bw / 2 : 0) + 1, y + 1, bw - 2, bh - 2); fill(h, gray(150), x + (r % 2 ? bw / 2 : 0) + 2, y + 2, bw - 4, bh - 4);
    }
  };
  const grime = (n = 900, a = .05) => { for (let k = 0; k < n; k++) { const x = rnd() * S, y = rnd() * S, r = 1 + rnd() * 5; fill(c, rnd() < .6 ? `rgba(30,22,16,${a * rnd()})` : `rgba(255,240,215,${a * .7 * rnd()})`, x, y, r, r * 2); } };
  /** Fenster mit Laibung, Sprossen, Vorhang. top: 0 gerade, 1 Rundbogen, 2 Spitzbogen */
  const win = (x, y, w, hh, { top = 0, cols = 2, rows = 2, frame = '#ece2cc', surround = null, sill = true, curtain = true } = {}) => {
    const shape = (g, x, y, w, hh) => {
      g.beginPath();
      if (top === 1) { g.moveTo(x, y + hh); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + hh); }
      else if (top === 2) { g.moveTo(x, y + hh); g.lineTo(x, y + w * .8); g.quadraticCurveTo(x + w * .08, y + w * .25, x + w / 2, y); g.quadraticCurveTo(x + w * .92, y + w * .25, x + w, y + w * .8); g.lineTo(x + w, y + hh); }
      else g.rect(x, y, w, hh);
      g.closePath();
    };
    if (surround) { const b = 11; c.fillStyle = surround; shape(c, x - b, y - b, w + 2 * b, hh + b); c.fill(); h.fillStyle = gray(205); shape(h, x - b, y - b, w + 2 * b, hh + b); h.fill(); }
    if (sill) { fill(c, surround || '#d9ccb0', x - 13, y + hh, w + 26, 10); fill(c, 'rgba(20,14,10,.45)', x - 13, y + hh + 10, w + 26, 6); fill(h, gray(235), x - 13, y + hh, w + 26, 10); }
    c.fillStyle = 'rgba(25,18,12,.7)'; shape(c, x - 3, y - 3, w + 6, hh + 3); c.fill();
    c.fillStyle = '#18202b'; shape(c, x, y, w, hh); c.fill(); h.fillStyle = gray(40); shape(h, x, y, w, hh); h.fill();
    m.save(); shape(m, x, y, w, hh); m.clip();
    const g = m.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#9a9a9a'); g.addColorStop(.45, '#fff'); g.addColorStop(1, '#c4c4c4'); m.fillStyle = g; m.fillRect(x, y, w, hh);
    if (curtain) { m.fillStyle = 'rgba(60,60,60,.72)'; m.beginPath(); m.moveTo(x, y); m.quadraticCurveTo(x + w * .34, y + hh * .4, x + w * .1, y + hh); m.lineTo(x, y + hh); m.fill(); m.beginPath(); m.moveTo(x + w, y); m.quadraticCurveTo(x + w * .66, y + hh * .4, x + w * .9, y + hh); m.lineTo(x + w, y + hh); m.fill(); }
    m.restore();
    const bar = (bx, by, bw, bh) => { fill(c, frame, bx, by, bw, bh); fill(m, '#000', bx, by, bw, bh); fill(h, gray(120), bx, by, bw, bh); };
    for (let k = 1; k < cols; k++) bar(x + w * k / cols - 2, y + (top ? w * .3 : 0), 4, hh - (top ? w * .3 : 0));
    for (let k = 1; k < rows; k++) bar(x, y + hh * k / rows - 2.5, w, 5);
    c.strokeStyle = frame; c.lineWidth = 5; shape(c, x + 1, y + 1, w - 2, hh - 1); c.stroke(); m.strokeStyle = '#000'; m.lineWidth = 6; shape(m, x, y, w, hh); m.stroke();
  };
  const band = (y, hh, col = '#cfc2a6') => { fill(c, col, 0, y, S, hh); fill(c, 'rgba(15,10,6,.4)', 0, y + hh, S, 5); fill(h, gray(225), 0, y, S, hh); };

  if (i === L.STONE) { ashlar([196, 184, 160]); grime(); }
  if (i === L.STOCK) { bricks([158, 132, 92], 46); grime(); win(76, 52, 104, 158, { surround: null, rows: 2, cols: 2 }); fill(c, '#c58e5c', 66, 34, 124, 15); fill(h, gray(170), 66, 34, 124, 15); }
  if (i === L.RED) { bricks([148, 70, 52], 40); grime(); win(74, 54, 108, 154, { surround: '#ddcdaa', rows: 3, cols: 2 }); fill(c, '#efe0be', 116, 34, 24, 22); fill(h, gray(245), 116, 34, 24, 22); band(0, 10); }
  if (i === L.STUCCO) { fill(c, '#d8ccb2'); for (let y = 0; y < S; y += 64) { fill(c, 'rgba(60,45,30,.18)', 0, y, S, 2); fill(h, gray(108), 0, y, S, 2); } grime(); win(80, 58, 96, 156, { surround: '#efe6d0', rows: 3, cols: 2 }); c.fillStyle = '#efe6d0'; c.beginPath(); c.moveTo(58, 48); c.lineTo(128, 20); c.lineTo(198, 48); c.fill(); h.fillStyle = gray(240); h.beginPath(); h.moveTo(58, 48); h.lineTo(128, 20); h.lineTo(198, 48); h.fill(); }
  if (i === L.WARE) { bricks([124, 78, 58], 44, 32, 11); grime(1400, .09); win(60, 60, 136, 142, { top: 1, rows: 4, cols: 4, frame: '#3a3a3a', curtain: false }); band(236, 14, '#8a6a52'); }
  if (i === L.SHOP) {
    fill(c, '#2a2119'); fill(h, gray(120));
    fill(c, '#e3cf9c', 0, 12, S, 34); fill(h, gray(215), 0, 8, S, 42); fill(c, '#3d2413', 6, 16, S - 12, 26);
    c.fillStyle = '#e8c878'; c.font = 'bold 21px Georgia'; c.textAlign = 'center'; c.fillText('TEA · TOBACCO', S / 2, 36);
    win(18, 62, 148, 142, { cols: 4, rows: 2, frame: '#5a3a1e', sill: false, curtain: false }); win(188, 62, 50, 78, { cols: 1, rows: 1, frame: '#5a3a1e', sill: false, curtain: false });
    fill(c, '#3b2614', 184, 146, 58, 110); fill(h, gray(150), 184, 146, 58, 110); fill(c, '#c9a14a', 230, 190, 6, 6); fill(c, '#4a2f1a', 10, 212, 164, 44); fill(h, gray(170), 18, 218, 148, 30);
  }
  if (i === L.BRICK) { bricks([140, 68, 50], 42); grime(); }
  if (i === L.STOCKPLAIN) { bricks([150, 124, 88], 46); grime(1200, .08); }
  if (i === L.SLATE) { fill(c, '#3c434d'); fill(h, gray(90)); for (let y = 0, r = 0; y < S; y += 21.33, r++) for (let x = -32; x < S; x += 32) { const v = (rnd() - .5) * 26, px = x + (r % 2 ? 16 : 0); fill(c, `rgb(${72 + v | 0},${80 + v | 0},${94 + v | 0})`, px + 1, y, 30, 19); const g = h.createLinearGradient(0, y, 0, y + 21); g.addColorStop(0, gray(90)); g.addColorStop(1, gray(210)); h.fillStyle = g; h.fillRect(px + 1, y, 30, 20); } grime(500, .12); }
  if (i === L.COBBLE) { fill(c, '#6d675e'); fill(h, gray(40)); for (let y = 0, r = 0; y < S; y += 32, r++) for (let x = -32; x < S; x += 32) { const v = (rnd() - .5) * 46, px = x + (r % 2 ? 16 : 0); c.fillStyle = `rgb(${172 + v | 0},${166 + v | 0},${156 + v | 0})`; h.fillStyle = gray(190); for (const g of [c, h]) { g.beginPath(); g.roundRect(px + 2, y + 2, 28, 28, 9); g.fill(); } h.fillStyle = gray(240); h.beginPath(); h.roundRect(px + 7, y + 7, 18, 18, 8); h.fill(); } }
  if (i === L.GOTHIC) { ashlar([206, 184, 140], 64, 32, 10); grime(); for (const x of [14, 136]) win(x + 10, 34, 84, 178, { top: 2, rows: 3, cols: 2, surround: '#e2cc9c', curtain: false, frame: '#d8c292' }); fill(c, '#dcc698', 0, 0, 10, S); fill(c, '#dcc698', 124, 0, 9, S); fill(h, gray(250), 0, 0, 10, S); fill(h, gray(250), 124, 0, 9, S); band(228, 14, '#dcc698'); }
  if (i === L.LANCET) { ashlar([190, 182, 164], 64, 32, 14); grime(); win(84, 26, 88, 196, { top: 2, rows: 4, cols: 2, surround: '#cfc6b0', curtain: false, frame: '#b8ae98' }); fill(c, '#cfc6b0', 0, 0, 18, S); fill(h, gray(250), 0, 0, 18, S); }
  if (i === L.DOOR) { ashlar([214, 202, 178], 128, 32, 8); win(28, 66, 88, 128, { cols: 2, rows: 2, surround: '#e8dcc0' }); fill(c, '#e8dcc0', 144, 36, 92, 220); fill(h, gray(225), 144, 36, 92, 220); fill(c, '#15251f', 160, 84, 60, 172); fill(h, gray(130), 160, 84, 60, 172); for (const [a, b] of [[166, 92], [194, 92], [166, 170], [194, 170]]) { fill(c, '#233c32', a, b, 20, 66); fill(h, gray(165), a, b, 20, 66); } c.fillStyle = '#e8c878'; c.beginPath(); c.arc(190, 80, 28, Math.PI, 0); c.fill(); m.fillStyle = '#fff'; m.beginPath(); m.arc(190, 80, 26, Math.PI, 0); m.fill(); fill(c, '#d8b04a', 211, 172, 5, 8); }
  if (i === L.LEAD) { fill(c, '#7c8b8c'); for (let x = 0; x < S; x += 32) { fill(c, '#a3b0ae', x, 0, 6, S); fill(c, 'rgba(20,28,30,.4)', x + 6, 0, 4, S); fill(h, gray(240), x, 0, 7, S); } grime(700, .1); }
  if (i === L.GLASS) { fill(c, '#1c2630'); fill(m, '#8a8a8a'); fill(h, gray(60)); for (let k = 0; k <= S; k += 32) { for (const g of [c, m, h]) { g.fillStyle = g === c ? '#39424a' : g === m ? '#000' : gray(200); g.fillRect(k - 2, 0, k % 128 ? 4 : 9, S); g.fillRect(0, k - 2, S, k % 64 ? 3 : 6); } } }
  if (i === L.PLAIN) { fill(c, '#d6cdb9'); grime(700, .07); }
  if (i === L.CLASSIC) { ashlar([210, 202, 184], 64, 32, 9); grime(700, .05); win(80, 56, 96, 158, { top: 1, rows: 4, cols: 3, surround: '#e6dec8', curtain: false }); fill(c, '#e2dac4', 0, 0, 26, S); fill(h, gray(250), 0, 0, 26, S); band(0, 14, '#e6dec8'); band(238, 10, '#e6dec8'); }
  if (i === L.WOOD) { fill(c, '#6a3a20'); for (let k = 0; k < 420; k++) { const y = rnd() * S, a = rnd() * .24; c.strokeStyle = rnd() < .6 ? `rgba(28,10,4,${a})` : `rgba(205,125,70,${a * .7})`; c.lineWidth = .6 + rnd() * 2; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(S * .3, y + 5 * Math.sin(y * .1), S * .7, y - 5 * Math.sin(y * .1), S, y); c.stroke(); } }
  if (i === L.CLOCK) {
    fill(c, '#d8bd82'); fill(h, gray(170)); const face = (g, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); };
    face(c, '#2a2014', 118); face(c, '#fff3cf', 108); face(m, '#fff', 106); face(h, gray(120), 110);
    for (const g of [c, m]) { g.strokeStyle = g === c ? '#1a130b' : '#000'; g.lineCap = 'butt'; for (let k = 0; k < 60; k++) { const a = k / 60 * 2 * Math.PI, r0 = k % 5 ? 96 : 76; g.lineWidth = k % 5 ? 2 : 8; g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 102, 128 - Math.cos(a) * 102); g.stroke(); }
      const hand = (a, r, w) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(128 - Math.sin(a) * 14, 128 + Math.cos(a) * 14); g.lineTo(128 + Math.sin(a) * r, 128 - Math.cos(a) * r); g.stroke(); };
      hand((23 + 14 / 60) / 12 * 2 * Math.PI, 56, 12); hand(14 / 60 * 2 * Math.PI, 88, 7); }
  }
}

function buildAtlas(renderer) {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c.getContext('2d', { willReadFrequently: true }); };
  const N = S * S * 4, alb = new Uint8Array(N * LAYERS), nrm = new Uint8Array(N * LAYERS), c = mk(), h = mk(), m = mk();
  const ROUGH = { [L.LEAD]: 200, [L.SLATE]: 218, [L.GLASS]: 60, [L.WOOD]: 90, [L.COBBLE]: 150, [L.CLOCK]: 110 };
  for (let i = 0; i < LAYERS; i++) {
    drawLayer(i, c, h, m);
    const C = c.getImageData(0, 0, S, S).data, H = h.getImageData(0, 0, S, S).data, M = m.getImageData(0, 0, S, S).data;
    const str = i === L.COBBLE ? 2.6 : 2;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const k = (y * S + x) * 4, o = i * N + ((S - 1 - y) * S + x) * 4;
      alb[o] = C[k]; alb[o + 1] = C[k + 1]; alb[o + 2] = C[k + 2]; alb[o + 3] = M[k];
      const H_ = (xx, yy) => H[(((yy + S) % S) * S + ((xx + S) % S)) * 4] / 255;
      let nx = (H_(x - 1, y) - H_(x + 1, y)) * str, ny = (H_(x, y + 1) - H_(x, y - 1)) * str; const l = Math.hypot(nx, ny, 1);
      nrm[o] = (nx / l * .5 + .5) * 255; nrm[o + 1] = (ny / l * .5 + .5) * 255; nrm[o + 2] = M[k] > 60 ? 28 : (ROUGH[i] ?? 205); nrm[o + 3] = 255;
    }
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataArrayTexture(data, S, S, LAYERS);
    t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  return { tA: tex(alb, true), tN: tex(nrm, false) };
}
function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4), g = [];
  for (let i = 0; i < 4; i++) g.push(Float32Array.from({ length: n * n }, rnd));
  const s = (a, x, y, p) => { const f = n / p, X = x / f, Y = y / f, x0 = Math.floor(X), y0 = Math.floor(Y), u = X - x0, v = Y - y0, q = (i, j) => a[(j % p) * n + (i % p)], e = t => t * t * (3 - 2 * t); const A = q(x0, y0) + (q(x0 + 1, y0) - q(x0, y0)) * e(u), B = q(x0, y0 + 1) + (q(x0 + 1, y0 + 1) - q(x0, y0 + 1)) * e(u); return A + (B - A) * e(v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) d[(y * n + x) * 4 + c] = 255 * (s(g[c], x, y, 8) * .5 + s(g[c], x, y, 16) * .27 + s(g[c], x, y, 32) * .15 + s(g[c], x, y, 64) * .08);
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// ---------- Gemeinsame Uniforms & Atmosphäre ----------
export const U = {
  tA: { value: null }, tN: { value: null }, uLight: { value: null }, uNoise: { value: null },
  uTime: { value: 0 }, uLamp: { value: 1 }, uWin: { value: 1 }, uLit: { value: .5 }, uMap: { value: 0 }, uWet: { value: 0 },
  uMist: { value: .5 }, uMistCol: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() }, uFogD: { value: .004 },
};
export function initKit(renderer) { Object.assign(U.tA, { value: null }); const a = buildAtlas(renderer); U.tA.value = a.tA; U.tN.value = a.tN; U.uNoise.value = noiseTexture(); }

export const ATMOS = /* glsl */`
  uniform sampler2D uLight, uNoise; uniform float uTime, uLamp, uMap, uMist, uFogD; uniform vec3 uMistCol, uFogCol;
  vec3 gasAt(vec2 xz){ vec3 l = texture2D(uLight, vec2(xz.x/${WORLD_W}.+.5, .5-xz.y/${WORLD_D}.)).rgb; return l*l*3.2; }
  vec3 atmos(vec3 col, vec3 wp){
    vec3 v = wp - cameraPosition; float d = length(v);
    float inside = smoothstep(66.,58.,abs(wp.x))*smoothstep(54.,47.,abs(wp.z));
    #ifdef LITE
    float n = .5;
    #else
    float n = texture2D(uNoise, wp.xz*.011 + vec2(uTime*.0035, uTime*.0012)).r*.65 + texture2D(uNoise, wp.zx*.031 - vec2(uTime*.006,0.)).g*.35;
    #endif
    float graze = clamp(.55/max(abs(v.y)/d,.12), .6, 3.2);
    float m = uMist*inside*exp(-max(wp.y+.6,0.)*.62)*smoothstep(.34,.72,n)*graze;
    col = mix(col, uMistCol + min(gasAt(wp.xz),vec3(1.2))*uLamp*vec3(1.,.62,.30)*.13, clamp(m,0.,.82));
    float f = max(1.-exp(-pow(d*uFogD,1.6)), smoothstep(86.,190.,length(wp.xz)));
    return mix(col, uFogCol, f);
  }`;

const bindShared = (sh, extra) => { for (const k of ['tA', 'tN', 'uLight', 'uNoise', 'uTime', 'uLamp', 'uWin', 'uLit', 'uMap', 'uWet', 'uMist', 'uMistCol', 'uFogCol', 'uFogD']) sh.uniforms[k] = U[k]; Object.assign(sh.uniforms, extra); };
const FOG_OUT = '#include <opaque_fragment>\ngl_FragColor.rgb = atmos(gl_FragColor.rgb, vW);';   // vor der Tonwertkurve, die nur der TV-Modus im Material rechnet
/** Alle Materialien der Stadt: im TV-Modus mit #define LITE, also ohne Relief, Rauschen und Pfützen */
export const MATS = [];

/** Material für alles Gebaute. houses: Instanz-Attribut aI = (Achsen, Stockwerke, Seed, Stil) */
export function cityMaterial({ houses = false, traffic = false, folk = false, mapCol = 0xe9dcb4, gasFall = .5, gasAmt = 1 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }); MATS.push(mat);
  const mc = { value: new THREE.Color(mapCol) };
  mat.onBeforeCompile = sh => {
    bindShared(sh, { uMapCol: mc });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aM; attribute vec3 aC; ${houses ? 'attribute vec4 aI;' : ''} ${traffic ? 'attribute vec4 aAn; attribute vec2 aGo; uniform float uTime, uWet;' : ''}
      varying vec3 vW; varying vec3 vWN; varying vec2 vT; varying vec3 vC; varying vec2 vS; flat varying float vL; varying float vG; varying vec3 vMC; uniform vec3 uMapCol;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        ${traffic ? `float an = 0.; if (aAn.x > .5) { an = aAn.x > 2.5 ? sin(uTime*aGo.y+aGo.x)*aAn.w : aAn.x < 1.5 ? sin(uTime*11.+aAn.w+aGo.x)*.55*aGo.y : uTime*7.*aGo.y; float s0=sin(an), c0=cos(an); objectNormal.yz = mat2(c0,s0,-s0,c0)*objectNormal.yz; }` : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${traffic ? `if (aAn.x > .5) { float s1=sin(an), c1=cos(an); transformed.yz = mat2(c1,s1,-s1,c1)*(transformed.yz-aAn.yz)+aAn.yz; if (aAn.x > 3.5 && aAn.x < 5.5) { float open = smoothstep(.5,.85,uWet); transformed = mix(vec3(0.,aAn.yz), transformed, aAn.x < 4.5 ? open : 1.-open); } } else if (aAn.x < -1.5) transformed.y += abs(cos(uTime*aGo.y+aGo.x))*.007; else if (aAn.x < -.5) transformed.y += abs(sin(uTime*11.+aGo.x))*.035*aGo.y;` : ''}
        mat4 mW = modelMatrix;
        #ifdef USE_INSTANCING
          mW = modelMatrix * instanceMatrix;
        #endif
        vec4 wq = mW * vec4(transformed,1.); vW = wq.xyz; vWN = normalize(mat3(mW)*objectNormal);
        vT = uv; vL = aM.x; vG = aM.y; vS = aM.zw; vC = aC; vMC = uMapCol;
        ${houses ? `
          float st = aI.w; vS.x = aI.z;
          if (aM.x > 99.) {
            float wl = st<.5 ? 1. : st<1.5 ? 2. : st<2.5 ? 3. : 4.;
            float pl = st<.5 ? 17. : st<1.5 ? 6. : st<2.5 ? 13. : 6.;
            float k = aM.x - 100.;
            if (k<.5) { vL = wl; vT = vec2(uv.x*aI.x, uv.y*max(aI.y-1.,1.)); }
            else if (k<1.5) { vL = pl; vT = uv*vec2(1.6, 2.6); }
            else if (k<2.5) { vL = st>2.5 ? 4. : fract(aI.z*7.31) < .45 ? 5. : 10.; vT = vec2(uv.x*max(1.,floor(aI.x*.5+.25)), uv.y); }
            else if (k<3.5) { vL = wl; vT = vec2(uv.x*max(1.,aI.x-1.), uv.y*aI.y); }
          }
          float mh = fract(aI.z*13.7); vMC = mix(vec3(.93,.86,.66), vec3(.94,.80,.34), step(.62,mh)); if (vL>6.5&&vL<7.5) vMC *= .86;` : ''}`)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;
      uniform sampler2DArray tA, tN; uniform float uWin, uLit, uWet;
      varying vec3 vW; varying vec3 vWN; varying vec2 vT; varying vec3 vC; varying vec2 vS; flat varying float vL; varying float vG; varying vec3 vMC;
      ${ATMOS}
      vec4 gA, gN; float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`)
      .replace('#include <map_fragment>', `
        gA = texture(tA, vec3(vT, vL)); gN = texture(tN, vec3(vT, vL));
        float ao = mix(.42, 1., smoothstep(-.1, 1.5, vW.y));
        vec3 alb = gA.rgb * vC;
        ${folk ? 'if (vS.x > -.5) alb *= vColor;   // Stofffarbe; seed -1 behält die eigene Farbe' : ''}
 diffuseColor.rgb *= mix(alb, vMC*(.72+.4*dot(gA.rgb,vec3(.33))), uMap*.78*(1.-min(vG,1.))) * mix(ao,1.,uMap*.6);`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', `float far = smoothstep(16., 60., length(vViewPosition)), roof = step(6.5,vL)*step(vL,7.5)+step(10.5,vL)*step(vL,11.5); float roughnessFactor = clamp(mix(gN.b*(1.-uWet*.3), 1., far*.85), .06, 1.);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.specularColor *= mix(1., .12, far)*mix(1., .45, roof);   // Glanz verliert sich in der Ferne, Dächer bleiben matt`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = vS.y < -.5 ? .85 : 0.;`)
      .replace('#include <normal_fragment_maps>', `
        #ifndef LITE
        { vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vT), s1 = dFdy(vT);
          vec3 T = q0*s1.y - q1*s0.y, B = -q0*s1.x + q1*s0.x; float dt = max(dot(T,T), dot(B,B));
          if (dt > 0.) { float iv = inversesqrt(dt); float tp = max(length(s0), length(s1))*256.; vec2 nm = (gN.rg*2.-1.)/(1.+.5*max(tp-1.,0.)); float sg = sign(s0.x*s1.y - s0.y*s1.x); normal = normalize(T*iv*nm.x*sg + B*iv*nm.y*sg + normal*sqrt(max(0.,1.-dot(nm,nm)))); } }
        #endif`)
      .replace('#include <emissivemap_fragment>', `
        { vec2 cell = floor(vT); float h = h21(cell + vS.x*37.7 + vL), h2 = h21(cell.yx + vS.x*11.3 + 3.1);
          float lit = step(h, uLit + max(vS.y,0.)*step(.02,uLit));
          vec3 tone = mix(vec3(1.,.40,.10), vec3(1.,.66,.28), h2); float fl = 1. + .035*sin(uTime*(.5+1.1*h2)+h*40.);
          totalEmissiveRadiance += gA.a*lit*tone*uWin*(.45+1.1*h21(cell+5.7+vS.x))*fl*mix(1.,.35,uMap);
          totalEmissiveRadiance += vC*vG*mix(1.,.3,uMap);
          vec3 wn = normalize(vWN);
          vec3 g = gasAt(vW.xz + wn.xz*.45)*uLamp*exp(-max(vW.y-.3,0.)*${gasFall.toFixed(3)})*${gasAmt.toFixed(2)};
          totalEmissiveRadiance += alb*g*vec3(1.,.62,.30)*(wn.y>.6 ? .35 : 1.)*(1.-gA.a*.6); }`)
      .replace('#include <opaque_fragment>', FOG_OUT);
  };
  mat.customProgramCacheKey = () => `city${houses}${traffic}${folk}${gasFall}${gasAmt}`;
  return mat;
}
export function groundMaterial(map, mapB) {
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .9 }); MATS.push(mat);
  mat.onBeforeCompile = sh => {
    bindShared(sh, { uMapTex: { value: mapB } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray tN, tA; uniform sampler2D uMapTex; uniform float uWet; varying vec3 vW; float green; vec3 cN; float pud; ${ATMOS}`)
      .replace('#include <map_fragment>', `vec4 tx = texture2D(map, vMapUv); green = smoothstep(.01,.05,tx.g-tx.r);
        vec2 cu = vW.xz*1.55; vec3 cb = texture(tA, vec3(cu,8.)).rgb; cN = texture(tN, vec3(cu,8.)).rgb;
        #ifdef LITE
        pud = 0.; float gr = .95;
        #else
        pud = uWet*smoothstep(.5,.62,texture2D(uNoise, vW.xz*.06).b)*(1.-green); float gr = .75+.6*texture2D(uNoise,vW.xz*.3).a;
        #endif
        vec3 day = texture2D(uMapTex, vMapUv).rgb;
        vec3 alb = tx.rgb*mix(cb*2.1, vec3(gr), green)*(1.-pud*.45);
        diffuseColor.rgb = mix(alb, day, uMap);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(.62,.34,uWet), .08, pud); roughnessFactor = mix(roughnessFactor, .95, max(green,uMap));')
      .replace('#include <normal_fragment_maps>', `{ vec2 nm=(cN.rg*2.-1.)*(1.-green)*(1.-uMap)*(1.-pud*.92)*.8; normal = normalize((viewMatrix*vec4(normalize(vec3(nm.x,1.,-nm.y)),0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb*gasAt(vW.xz)*uLamp*vec3(1.,.64,.31)*1.35;`)
      .replace('#include <opaque_fragment>', FOG_OUT);
  };
  return mat;
}

// ---------- Geometrie-Baukasten ----------
export class Kit {
  constructor() { this.P = []; this.N = []; this.T = []; this.C = []; this.M = []; this.A = []; this.m = new THREE.Matrix4(); this.stack = []; this.anim = [0, 0, 0, 0]; this.set({ l: L.STONE, c: 0xffffff, g: 0, lit: 0, bw: .5, fh: .62, top: L.LEAD }); this.seed = .37; }
  set(o) { Object.assign(this, o); if ('c' in o) this.col = new THREE.Color(o.c); return this; }
  with(o, fn) { const k = { l: this.l, c: this.c, g: this.g, lit: this.lit, bw: this.bw, fh: this.fh, top: this.top }; this.set(o); fn(); this.set(k); return this; }
  at(x, y, z, ry, fn, sc = 1) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc, sc, sc))); fn(); this.m = this.stack.pop(); return this; }
  tilt(x, y, z, rx, rz, fn) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1))); fn(); this.m = this.stack.pop(); return this; }
  v(p, n, u, l = this.l) {
    const q = _v.set(p[0], p[1], p[2]).applyMatrix4(this.m); this.P.push(q.x, q.y, q.z);
    const r = _v.set(n[0], n[1], n[2]).transformDirection(this.m); this.N.push(r.x, r.y, r.z);
    this.T.push(u[0], u[1]); this.C.push(this.col.r, this.col.g, this.col.b); this.M.push(l, this.g, this.seed, this.lit); this.A.push(...this.anim);
  }
  tri(a, b, c, ua, ub, uc, l) { const n = nrm3(a, b, c); this.v(a, n, ua, l); this.v(b, n, ub, l); this.v(c, n, uc, l); }
  quad(a, b, c, d, uw = 1, uh = 1, l) { const n = nrm3(a, b, d), k = nrm3(b, c, d); const m = n[0] || n[1] || n[2] ? n : k; for (const [p, u] of [[a, [0, 0]], [b, [uw, 0]], [c, [uw, uh]], [a, [0, 0]], [c, [uw, uh]], [d, [0, uh]]]) this.v(p, m, u, l); }
  uvFor(w, h, l = this.l) { const windowed = [1, 2, 3, 4, 9, 10, 5, 14, 18].includes(l); return windowed ? [Math.max(1, Math.round(w / this.bw)), Math.max(1, Math.round(h / this.fh))] : l === L.CLOCK ? [1, 1] : [w * .9, h * .9]; }
  /** Quader, y = Unterkante */
  box(x, y, z, w, h, d, o = {}) {
    const a = w / 2, b = d / 2, y1 = y + h, l = o.l ?? this.l, t = o.top ?? this.top, [fu, fv] = this.uvFor(w, h, l), [su] = this.uvFor(d, h, l);
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y1, z + b], [x - a, y1, z + b], fu, fv, l);
    this.quad([x + a, y, z - b], [x - a, y, z - b], [x - a, y1, z - b], [x + a, y1, z - b], fu, fv, l);
    this.quad([x + a, y, z + b], [x + a, y, z - b], [x + a, y1, z - b], [x + a, y1, z + b], su, fv, l);
    this.quad([x - a, y, z - b], [x - a, y, z + b], [x - a, y1, z + b], [x - a, y1, z - b], su, fv, l);
    if (t !== null) this.quad([x - a, y1, z + b], [x + a, y1, z + b], [x + a, y1, z - b], [x - a, y1, z - b], w, d, t);
    if (o.bottom) this.quad([x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b], w, d, l);
    return this;
  }
  trim(x, y, z, w, h, d, c) { return this.with(c ? { l: L.PLAIN, top: L.PLAIN, c } : { l: L.PLAIN, top: L.PLAIN }, () => this.box(x, y, z, w, h, d, { bottom: true })); }
  cyl(x, y, z, r0, r1, h, n = 12, o = {}) {
    const l = o.l ?? this.l, [cu, cv] = this.uvFor(2 * Math.PI * Math.max(r0, r1), h, l), ph = o.ph ?? 0, flat = o.flat ?? n <= 8, sl = (r0 - r1) / h, sw = o.arc ?? 1;
    for (let i = 0; i < n; i++) {
      const a = ph + i / n * 2 * Math.PI * sw, b = ph + (i + 1) / n * 2 * Math.PI * sw, A = [Math.sin(a), Math.cos(a)], B = [Math.sin(b), Math.cos(b)], M = [Math.sin((a + b) / 2), Math.cos((a + b) / 2)];
      const na = flat ? nn(M[0], sl, M[1]) : nn(A[0], sl, A[1]), nb = flat ? na : nn(B[0], sl, B[1]);
      const p = [[x + A[0] * r0, y, z + A[1] * r0], [x + B[0] * r0, y, z + B[1] * r0], [x + B[0] * r1, y + h, z + B[1] * r1], [x + A[0] * r1, y + h, z + A[1] * r1]];
      const u0 = i / n * cu, u1 = (i + 1) / n * cu;
      this.v(p[0], na, [u0, 0], l); this.v(p[1], nb, [u1, 0], l); this.v(p[2], nb, [u1, cv], l);
      if (r1 > 0) { this.v(p[0], na, [u0, 0], l); this.v(p[2], nb, [u1, cv], l); this.v(p[3], na, [u0, cv], l); if (o.cap !== false) for (const q of [[x, y + h, z], p[3], p[2]]) this.v(q, [0, 1, 0], [q[0], q[2]], o.top ?? this.top); }
    }
    return this;
  }
  cone(x, y, z, r, h, n = 8, o = {}) { return this.cyl(x, y, z, r, 0, h, n, o); }
  dome(x, y, z, r, h, n = 24, rings = 8, o = {}) {
    for (let j = 0; j < rings; j++) {
      const a = j / rings * Math.PI / 2, b = (j + 1) / rings * Math.PI / 2, l = o.l ?? this.l;
      for (let i = 0; i < n; i++) {
        const f = (t, k) => { const q = k / n * 2 * Math.PI; return [[x + Math.sin(q) * Math.cos(t) * r, y + Math.sin(t) * h, z + Math.cos(q) * Math.cos(t) * r], nn(Math.sin(q) * Math.cos(t), Math.sin(t) * r / h, Math.cos(q) * Math.cos(t))]; };
        const p = [f(a, i), f(a, i + 1), f(b, i + 1), f(b, i)], u = [[i / n * 3, j / rings], [(i + 1) / n * 3, j / rings], [(i + 1) / n * 3, (j + 1) / rings], [i / n * 3, (j + 1) / rings]];
        for (const k of j === rings - 1 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) this.v(p[k][0], p[k][1], u[k], l);
      }
    }
    return this;
  }
  /** Satteldach; ridge 'x' oder 'z' */
  gable(x, y, z, w, h, d, ridge = 'x', { over = .06, end = this.l, roof = L.SLATE } = {}) {
    if (ridge === 'z') return this.at(x, y, z, Math.PI / 2, () => this.gable(0, 0, 0, d, h, w, 'x', { over, end, roof }));
    const a = w / 2 + over, b = d / 2 + over, s = Math.hypot(b, h), yl = y - over * h / (d / 2);
    this.quad([x - a, yl, z + b], [x + a, yl, z + b], [x + a, y + h, z], [x - a, y + h, z], w * 1.7, s * 1.7, roof);
    this.quad([x + a, yl, z - b], [x - a, yl, z - b], [x - a, y + h, z], [x + a, y + h, z], w * 1.7, s * 1.7, roof);
    const e = w / 2, k = d / 2, t = [[0, 0], [d * .9, 0], [d * .45, h * .9]];
    this.tri([x + e, y, z + k], [x + e, y, z - k], [x + e, y + h, z], ...t, end); this.tri([x - e, y, z - k], [x - e, y, z + k], [x - e, y + h, z], ...t, end);
    return this;
  }
  /** Walm-/Mansarddach als Stumpf */
  hip(x, y, z, w, h, d, w1, d1, { l = L.SLATE, top = L.LEAD } = {}) {
    const a = w / 2, b = d / 2, c = w1 / 2, e = d1 / 2, q = y + h, R = l === L.SLATE ? 1.7 : .9, sf = Math.hypot(b - e, h) * R, ss = Math.hypot(a - c, h) * R;
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + c, q, z + e], [x - c, q, z + e], w * R, sf, l); this.quad([x + a, y, z - b], [x - a, y, z - b], [x - c, q, z - e], [x + c, q, z - e], w * R, sf, l);
    this.quad([x + a, y, z + b], [x + a, y, z - b], [x + c, q, z - e], [x + c, q, z + e], d * R, ss, l); this.quad([x - a, y, z - b], [x - a, y, z + b], [x - c, q, z + e], [x - c, q, z - e], d * R, ss, l);
    if (c > .01 && e > .01) this.quad([x - c, q, z + e], [x + c, q, z + e], [x + c, q, z - e], [x - c, q, z - e], w1, d1, top);
    return this;
  }
  pyramid(x, y, z, w, h, l = L.SLATE) { return this.hip(x, y, z, w, h, w, .001, .001, { l }); }
  columns(n, x0, z0, x1, z1, y, r, h, c = 0xffffff) { return this.with({ l: L.PLAIN, top: L.PLAIN, c }, () => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; this.box(x, y, z, r * 2.9, h * .05, r * 2.9).cyl(x, y + h * .05, z, r, r * .84, h * .87, 8, { flat: false, cap: false }).box(x, y + h * .92, z, r * 2.7, h * .08, r * 2.7); } }); }
  pinnacle(x, y, z, s, h) { this.box(x, y, z, s, h * .45, s, { top: null }); return this.pyramid(x, y + h * .45, z, s * 1.15, h * .55, this.l); }
  crenels(x, y, z, w, d, s = .22, h = .2) { const run = (n, f) => { for (let i = 0; i < n; i += 2) f((i + .5) / n - .5); }; const nx = Math.max(3, Math.round(w / s) | 1), nz = Math.max(3, Math.round(d / s) | 1); run(nx, t => { this.box(x + t * w, y, z + d / 2 - s * .25, w / nx, h, s * .5); this.box(x + t * w, y, z - d / 2 + s * .25, w / nx, h, s * .5); }); run(nz, t => { this.box(x + w / 2 - s * .25, y, z + t * d, s * .5, h, d / nz); this.box(x - w / 2 + s * .25, y, z + t * d, s * .5, h, d / nz); }); return this; }
  /** Wand entlang x von x0..x1 mit Bogenöffnungen; under(x) Unterkante, over(x) Oberkante */
  archWall(x0, x1, z0, z1, under, over, n = 40, { top = L.COBBLE, side = this.l, soffit = true } = {}) {
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ua = under(a + 1e-4), ub = under(b - 1e-4), oa = over(a), ob = over(b), k = .9;
      const face = (z, f) => { const A = [a, ua, z], B = [b, ub, z], C = [b, ob, z], D = [a, oa, z], uv = p => [p[0] * k * f, p[1] * k]; const n_ = [0, 0, f]; for (const p of f > 0 ? [A, B, C, A, C, D] : [B, A, D, B, D, C]) this.v(p, n_, uv(p), side); };
      face(z1, 1); face(z0, -1);
      this.quad([a, oa, z1], [b, ob, z1], [b, ob, z0], [a, oa, z0], (b - a) * .62, (z1 - z0) * .62, top);
      if (soffit) this.quad([a, ua, z0], [b, ub, z0], [b, ub, z1], [a, ua, z1], (b - a) * k, (z1 - z0) * k, side);
    }
    return this;
  }
  lamp(x, y, z, h = .92, s = 1) { return this.with({ l: L.PLAIN, top: L.PLAIN, c: 0x1c2422 }, () => { this.cyl(x, y, z, .05 * s, .035 * s, .12 * s, 6, { cap: false }).cyl(x, y + .1 * s, z, .02 * s, .015 * s, h - .1 * s, 5, { cap: false }).box(x, y + h * .84, z, .14 * s, .014 * s, .014 * s).cone(x, y + h + .13 * s, z, .075 * s, .07 * s, 6); this.with({ c: 0xffb95e, g: 5 }, () => this.cyl(x, y + h, z, .035 * s, .062 * s, .13 * s, 6, { cap: false })); }); }
  geometry(anim = false) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.P, 3)); g.setAttribute('normal', f(this.N, 3)); g.setAttribute('uv', f(this.T, 2)); g.setAttribute('aC', f(this.C, 3)); g.setAttribute('aM', f(this.M, 4)); if (anim) g.setAttribute('aAn', f(this.A, 4));
    return g;
  }
}
const _v = new THREE.Vector3();
const nn = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const nrm3 = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0], l = Math.hypot(x, y, z); return l < 1e-9 ? [0, 0, 0] : [x / l, y / l, z / l]; };
