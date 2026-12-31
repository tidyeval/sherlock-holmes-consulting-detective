// ============================================================
// 221B — die gemalte Wohnstube: zwei Ölbilder mit Tiefenkarte, Kamerafahrt, Kaminlicht, Rauch, Staub und Regen
// ============================================================
import * as THREE from 'three';
import { calm } from './pageturn.js';

// Tiefenkarte je Bild, von hinten nach vorn: [Tiefe 0–1, x, y, x, y, …] im Raster 1000 × 563
const DEPTH = {
  wide: [[.0, 600, 0, 1000, 0, 1000, 300, 600, 300], [.34, 40, 205, 330, 205, 330, 480, 370, 470, 100, 540, 60, 480], [.3, 440, 275, 565, 260, 560, 430, 440, 430], [.42, 780, 300, 905, 300, 905, 400, 780, 400], [.55, 0, 430, 92, 425, 92, 555, 0, 560], [.5, 355, 80, 395, 72, 412, 130, 442, 160, 440, 215, 428, 385, 450, 492, 380, 498, 368, 400, 322, 395, 322, 235, 278, 190, 330, 140, 356, 125], [.64, 605, 255, 655, 248, 658, 205, 690, 198, 714, 212, 716, 246, 792, 262, 792, 300, 765, 480, 690, 535, 512, 548, 530, 355, 553, 288, 605, 300], [.72, 785, 385, 860, 380, 1000, 350, 1000, 563, 785, 460], [.9, 685, 505, 800, 485, 935, 330, 975, 340, 1000, 370, 1000, 563, 690, 563]],
  visit: [[.0, 30, 0, 165, 0, 165, 255, 30, 262], [.28, 455, 145, 780, 145, 780, 400, 455, 400], [.3, 0, 265, 85, 290, 85, 470, 0, 480], [.5, 78, 260, 185, 262, 185, 500, 110, 520], [.62, 248, 150, 295, 138, 348, 160, 335, 240, 325, 280, 332, 370, 392, 430, 415, 563, 165, 563, 140, 400, 185, 262, 245, 225], [.72, 604, 160, 655, 134, 708, 158, 714, 208, 816, 262, 810, 420, 770, 563, 610, 563, 606, 400, 598, 300, 612, 235], [.86, 803, 160, 850, 138, 905, 168, 905, 222, 1000, 205, 1000, 563, 712, 563, 772, 420, 822, 290, 815, 240], [.84, 303, 485, 400, 425, 480, 405, 610, 440, 610, 563, 320, 563]],
};
// Einstellungen: [Bild, Mitte x, y, Vergrößerung, Fahrt dx, dy, dz je Sekunde]
const SHOTS = {
  wide: ['wide', .5, .48, 1.07, .002, -.002, .012], friends: ['wide', .58, .42, 1.2, .004, 0, .007], holmes: ['wide', .42, .36, 1.4, -.003, -.001, .007],
  client: ['visit', .37, .44, 1.34, -.003, 0, .013], all: ['visit', .51, .48, 1.07, 0, -.001, .008], ring: ['visit', .44, .46, 1.2, .003, 0, .013], leaving: ['wide', .48, .46, 1.24, .001, 0, -.012],
};

function depthMap(list) {
  const W = 320, H = 180, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d', { willReadFrequently: true }), grey = v => { const q = Math.round(v * 255); return `rgb(${q},${q},${q})`; };
  g.fillStyle = grey(.14); g.fillRect(0, 0, W, H); const paint = ([d, ...p]) => { g.fillStyle = grey(d); g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * W / 1000, p[i + 1] * H / 563); g.fill(); };
  paint(list[0]); const floor = g.createLinearGradient(0, H * .72, 0, H); floor.addColorStop(0, grey(.14)); floor.addColorStop(1, grey(.8)); g.fillStyle = floor; g.fillRect(0, H * .72, W, H); list.slice(1).forEach(paint);
  let a = Float32Array.from({ length: W * H }, (_, i) => i), px = g.getImageData(0, 0, W, H).data; a = a.map(i => px[i * 4]);
  for (const [sx, sy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) a = a.map((_, i) => { const x = i % W, y = (i / W) | 0; let s = 0; for (let k = -2; k <= 2; k++) s += a[Math.min(H - 1, Math.max(0, y + k * sy)) * W + Math.min(W - 1, Math.max(0, x + k * sx))]; return s / 5; });
  const data = new Uint8Array(W * H * 4); a.forEach((v, i) => data.fill(v, i * 4, i * 4 + 4)); const t = new THREE.DataTexture(data, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;   // Zeile 0 = Bildoberkante
}

const FRAG = /* glsl */`
precision highp float; varying vec2 vUv;
uniform sampler2D A, B, dA, dB; uniform vec3 vA, vB; uniform vec2 span, sway; uniform float time, swap, alpha, glow, asp;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
const float R = .5625;   // Bildkoordinaten: x 0–1, y 0–.5625, Ursprung oben links
float box(vec2 q, vec4 b, float s) { vec2 a = smoothstep(b.xy - s, b.xy + s, q) * (1. - smoothstep(b.zw - s, b.zw + s, q)); return a.x * a.y; }
float plume(vec2 q, vec2 o, float lean) {
  float h = o.y - q.y; if (h < 0. || h > .2) return 0.; float k = h / .2, bend = (noise(vec2(h * 16. - time * .5, 2.)) - .5) * .07 * k + (noise(vec2(h * 45. - time * .9, 9.)) - .5) * .02 * k, x = q.x - o.x - lean * h - bend, w = .0025 + .02 * k;
  float body = exp(-x * x / (w * w)), wisps = smoothstep(.32, .75, fbm(vec2(x / w * 1.1 + 5., h * 26. - time * .75))); return body * (.35 + wisps) * smoothstep(0., .012, h) * pow(1. - k, 1.3);
}
vec3 painting(sampler2D T, sampler2D D, vec3 v, vec2 s, vec2 fire, vec4 hearth, vec4 panes, vec2 pipe, float lean) {
#ifdef LITE   // TV-Modus: ein Bildzugriff statt rund zwanzig, dazu nur der Feuerschein
  vec2 u1 = clamp(v.xy + (s - .5) * span / v.z + sway * .5, .001, .999), q1 = vec2(u1.x, u1.y * R) - fire; vec3 c1 = texture2D(T, vec2(u1.x, 1. - u1.y)).rgb; float f1 = sin(time * 2.1) * .5 + sin(time * 3.7 + 1.) * .3, n1 = exp(-dot(q1, q1) * 9.); return c1 * (1. + vec3(.5, .2, .02) * n1 * (.5 + f1 * .4));
#else
  vec2 u = v.xy + (s - .5) * span / v.z, par = sway + (v.xy - .5) * .014, w = u;
  for (int i = 0; i < 4; i++) { float d = texture2D(D, w).r - .34; w = u - par * d - (u - v.xy) * (v.z - 1.) * .04 * d; }
  w = clamp(w, .001, .999); vec2 q = vec2(w.x, w.y * R);
  float h = box(q, hearth, .012); vec3 raw = texture2D(T, vec2(w.x, 1. - w.y)).rgb; float flame = h * smoothstep(.22, .55, raw.r - raw.b);
  vec2 lick = vec2(noise(vec2(q.x * 60., q.y * 42. + time * 2.6)) - .5, noise(vec2(q.x * 48. + 9., q.y * 36. + time * 3.4)) - .5) * vec2(.011, .02) * h; vec2 t = vec2(w.x + lick.x, 1. - w.y - lick.y);
  vec3 c = texture2D(T, t).rgb; vec2 e = vec2(1. / 1344., 1. / 756.); vec3 soft = (texture2D(T, t + e * vec2(1, .5)).rgb + texture2D(T, t + e * vec2(-.5, 1)).rgb + texture2D(T, t + e * vec2(-1, -.5)).rgb + texture2D(T, t + e * vec2(.5, -1)).rgb) * .25;
  c = max(vec3(0), c + (c - soft) * .55);
  float f = noise(vec2(time * 2.3, 1.)) * .6 + noise(vec2(time * 6.1, 4.)) * .4 - .5, dist = distance(q, fire + vec2(f * .012, 0.)), near = exp(-dist * dist * 9.);
  float l = dot(c, vec3(.3, .59, .11)); c *= 1. + f * .5 * near; c += c * vec3(.62, .22, .02) * near * (.42 + f * .7); c += vec3(1., .42, .1) * exp(-dist * dist * 95.) * (.13 + f * .16); c += c * flame * (.22 + f * .7);
  float pane = box(q, panes, .01) * smoothstep(-.01, .06, c.b - c.r) , col = floor(q.x * 420.), seed = hash(vec2(col, 3.)), run = fract(q.y * 4.5 - time * (.55 + seed * .7) + seed * 9.); c += vec3(.5, .62, .75) * pane * smoothstep(.8, 1., run) * smoothstep(1., .97, run) * step(.6, seed) * (1. - smoothstep(.05, .3, abs(fract(q.x * 420.) - .5))) * .26;
  float sm = plume(q, pipe, lean); c = mix(c, vec3(.74, .75, .77) + vec3(.12, .03, -.05) * near, clamp(sm * .42, 0., .6));
  for (int i = 0; i < 9; i++) { float n = float(i), r = hash(vec2(n, 5.)), life = fract(time * (.16 + r * .14) + r * 7.); vec2 p = fire + vec2((r - .5) * .07 + sin(time * (1. + r) + n * 2.) * .014 * life + (hash(vec2(n, floor(time * (.16 + r * .14) + r * 7.))) - .5) * .06 * life, .02 - life * (.1 + r * .13)); float k = length((q - p) * vec2(1., .8)); c += vec3(1., .46, .12) * exp(-k * k * 420000.) * (1. - life) * smoothstep(0., .1, life) * 1.5; }
  return c;
#endif
}
float motes(vec2 p, float n, float push) { p += sway * push + vec2(time * .006, -time * .009); p *= n; vec2 i = floor(p), f = fract(p) - .5; float r = hash(i + n); vec2 o = vec2(sin(time * (.2 + r * .3) + r * 40.), cos(time * (.17 + r * .25) + r * 71.)) * .3; float d = length(f - o), size = .012 + r * .02; return step(.5, r) * smoothstep(size * 2.4, 0., d) * (.45 + .55 * sin(time * (.6 + r) + r * 30.)); }
void main() {
  vec2 s = vec2(vUv.x, 1. - vUv.y); vec3 a = vec3(0), b = vec3(0);
  vec2 fa = vec2(.197, .405), fb = vec2(.592, .335);
  float ring = clamp(distance(s, vec2(.42, .6)) * .9, 0., 1.), m = smoothstep(ring * .6, ring * .6 + .5, swap * 1.12);
  if (m < 1.) a = painting(A, dA, vA, s, fa, vec4(.15, .3, .25, .465), vec4(.605, 0., 1., .3), vec2(.431, .157), .1);
  if (m > 0.) b = painting(B, dB, vB, s, fb, vec4(.535, .245, .612, .38), vec4(.03, 0., .165, .255), vec2(.541, .418), -.06);
  vec3 c = mix(a, b, m); c += (c * vec3(1.1, .6, .25) + vec3(.1, .04, .01)) * m * (1. - m) * 1.1;
#ifndef LITE
  vec2 p = s * vec2(asp, 1.); float dust = motes(p, 7., 2.4) + motes(p + 3., 12., 1.5) * .8 + motes(p + 8., 19., .8) * .6; c += vec3(1., .74, .42) * dust * .3;
#endif
  c *= 1. - .42 * smoothstep(.45, 1.05, length((s - vec2(.5, .47)) * vec2(1.25, 1.2)));
#ifndef LITE
  c *= .975 + .05 * hash(gl_FragCoord.xy + fract(time) * 61.);
#endif
  c += (vec3(1., .6, .2) * .8 + c) * glow; float far = distance(s, vec2(.5, .47)), al = smoothstep(far * .55, far * .55 + .45, alpha * 1.05); gl_FragColor = vec4(c, al);
}`;

/** Lädt die Bilder schon während des Flugs. Liefert null, wenn eins fehlt. */
export async function loadStudy(C, lite = false) {
  // ImageBitmap: außerhalb des Hauptfadens fertig dekodiert, das Hochladen kostet dann kaum Zeit
  const get = async src => { const r = await fetch(src); if (!r.ok) throw new Error(src); const t = new THREE.Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  let A, B; try { [A, B] = await Promise.all([get(C.paintings.wide), get(C.paintings.visit)]); } catch { return null; }
  const V = { wide: new THREE.Vector3(.5, .48, 1.07), visit: new THREE.Vector3(.5, .48, 1.07) }, goal = new THREE.Vector3(), still = calm();
  const U = { A: { value: A }, B: { value: B }, dA: { value: depthMap(DEPTH.wide) }, dB: { value: depthMap(DEPTH.visit) }, vA: { value: V.wide.clone() }, vB: { value: V.visit.clone() }, span: { value: new THREE.Vector2(1, 1) }, sway: { value: new THREE.Vector2() }, time: { value: 0 }, swap: { value: 0 }, alpha: { value: 0 }, glow: { value: 0 }, asp: { value: 1.78 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, defines: lite ? { LITE: 1 } : {} });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scene = new THREE.Scene(), camera = new THREE.Camera(); quad.frustumCulled = false; scene.add(quad);
  let shot = SHOTS.wide, held = 0, mx = 0, my = 0, goalA = 0, rate = 1; const point = e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }; addEventListener('pointermove', point);
  const pull = { x: 0, y: 0 };
  /** Bildmitte so begrenzen, dass nie ein Rand sichtbar wird */
  const fit = (v, out) => { const hx = U.span.value.x / v.z / 2 + .012, hy = U.span.value.y / v.z / 2 + .012; out.set(hx > .5 ? .5 : Math.min(1 - hx, Math.max(hx, v.x)), hy > .5 ? .5 : Math.min(1 - hy, Math.max(hy, v.y)), v.z); };
  return {
    scene, camera, warm(r) { for (const k of ['A', 'B', 'dA', 'dB']) r.initTexture(U[k].value); const a = r.autoClear; r.autoClear = false; r.setRenderTarget(null); r.render(scene, camera); r.autoClear = a; },   // vorab laden, damit die Überblendung nicht hakt
    get solid() { return U.alpha.value >= 1 && goalA === 1; },
    /** Ein- oder ausblenden: Dauer in Sekunden */
    fade(to, sec) { goalA = to; rate = 1 / sec; if (to) U.glow.value = .9; },
    cut(name) { const next = SHOTS[name]; if (next[0] !== shot[0]) V[next[0]].set(next[1], next[2], next[3] - .05); shot = next; held = 0; },
    update(dt, aspect) {
      held += dt; U.time.value += dt; U.asp.value = aspect; const wide = aspect / (16 / 9); U.span.value.set(Math.min(1, wide), Math.min(1, 1 / wide));
      const drift = still ? 0 : Math.min(held, 14), v = V[shot[0]]; goal.set(shot[1] + shot[4] * drift, shot[2] + shot[5] * drift, shot[3] + shot[6] * drift); v.lerp(goal, 1 - Math.exp(-dt * 1.5)); fit(V.wide, U.vA.value); fit(V.visit, U.vB.value);
      const to = shot[0] === 'visit' ? 1 : 0, s = U.swap, t = U.time.value; s.value += Math.sign(to - s.value) * Math.min(Math.abs(to - s.value), dt / 1.9);
      const a = U.alpha; a.value += Math.sign(goalA - a.value) * Math.min(Math.abs(goalA - a.value), dt * rate); U.glow.value *= Math.exp(-dt * 1.5);
      const e = 1 - Math.exp(-dt * 2.6); pull.x += (mx - pull.x) * e; pull.y += (my - pull.y) * e; if (!still) U.sway.value.set(pull.x * .0095 + Math.sin(t * .31) * .004, pull.y * .007 + Math.sin(t * .23 + 1) * .004);
    },
    dispose() { removeEventListener('pointermove', point); for (const k of ['A', 'B', 'dA', 'dB']) U[k].value.dispose(); mat.dispose(); quad.geometry.dispose(); },
  };
}
