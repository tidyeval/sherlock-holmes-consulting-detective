// ============================================================
// ENGINE — Renderer, Kamera, Stimmungen, Kutschfahrt, Takt.
// Kennt keine Spielregeln: index.html (oder ein anderes Spiel) steuert sie.
// ============================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildLondonWorld } from './world.js';
import { Post } from './post.js';
import { LANDMARKS, ROAD_NODES, findRoadPath, snapToRoad } from './data.js';
import { heightAt } from './layout.js';

export const MOODS = {
  night: { zen: 0x050b1c, hor: 0x22304e, glow: 0x3a2a20, moon: 1, stars: 1, fog: 0x1a2540, fogD: .0046, hs: 0x5a78b4, hg: 0x2a2018, hi: 1.5, sc: 0xbccdf2, si: 3.2, ri: .3, rc: 0xffa860, lamp: .95, win: 1.25, lit: .44, halo: 1, streak: .34, wet: .35, mist: .5, mistC: 0x18243a, deep: 0x07131f, wsky: 0x27385a, moonC: 0xbcd4ff, bloom: .42, th: .85, ex: 1.12, warm: .25, vig: .55, sat: 1.06, map: 0, rain: 0, smoke: .34, smokeC: 0x4a5468, env: .55 },
  rain: { zen: 0x141c26, hor: 0x35404a, glow: 0x2c2620, moon: .12, stars: 0, fog: 0x2b353f, fogD: .0074, hs: 0x90a8bc, hg: 0x2a2826, hi: .95, sc: 0xb8ccdc, si: .62, ri: .12, rc: 0xffb070, lamp: 1.55, win: 2.1, lit: .58, halo: 1.7, streak: 1.05, wet: 1, mist: 1.25, mistC: 0x39454f, deep: 0x101a21, wsky: 0x46545f, moonC: 0x8899aa, bloom: .58, th: .8, ex: 1.1, warm: .1, vig: .6, sat: .92, map: 0, rain: 1, smoke: .4, smokeC: 0x5a646e, env: .8 },
  map: { zen: 0x5a4530, hor: 0x8a6c48, glow: 0x3a2a18, moon: 0, stars: 0, fog: 0x4a3420, fogD: .0012, hs: 0xfff4e0, hg: 0x9a8058, hi: 1.75, sc: 0xffeccc, si: 2.5, ri: .5, rc: 0xffd8a0, lamp: 0, win: .25, lit: .1, halo: 0, streak: 0, wet: 0, mist: 0, mistC: 0x4a3420, deep: 0x2f6f9c, wsky: 0x5b9cc4, moonC: 0xfff0d0, bloom: .05, th: 1.4, ex: .8, warm: .5, vig: .3, sat: 1.04, map: 1, rain: 0, smoke: 0, smokeC: 0x999080, env: .5 },
};
// Vorspann: Mondnacht mit dichterem Nebel über der Themse
MOODS.intro = { ...MOODS.night, fog: 0x24304a, fogD: .0082, mist: .95, mistC: 0x26344e, streak: .6, halo: 1.35, lamp: 1.15, bloom: .5, vig: .7 };
const COLORS = ['zen', 'hor', 'glow', 'fog', 'hs', 'hg', 'sc', 'rc', 'mistC', 'deep', 'wsky', 'moonC', 'smokeC'];
export const HOME_VIEW = { pos: [14, 17.5, 59], tgt: [-3.5, 5.6, 12] }, MAP_VIEW = { pos: [0, 112, 40], tgt: [0, 0, 3] };

// TV-Modus: Die Tonwertkurve aus post.js läuft direkt im Material, ganz ohne Nachbearbeitung
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color *= toneMappingExposure; color = clamp((color*(2.51*color+.03))/(color*(2.43*color+.59)+.14), 0., 1.); return mix(vec3(dot(color, vec3(.2126,.7152,.0722))), color, 1.08) * vec3(1.02, .995, .95); }');
const direct = m => { if (m.isShaderMaterial && !m.userData.direct) { m.userData.direct = true; m.fragmentShader = m.fragmentShader.replace(/}\s*$/, '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'); m.needsUpdate = true; } };

export function createLondon({ canvas, stage, quality = 'high' }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .3, 700), post = new Post(renderer), W = buildLondonWorld(scene, renderer), U = W.U;
  const controls = new OrbitControls(camera, canvas); Object.assign(controls, { enableDamping: true, dampingFactor: .07, maxPolarAngle: 1.47, minPolarAngle: .05, minDistance: 5, maxDistance: 150, zoomSpeed: .8, screenSpacePanning: false, zoomToCursor: true });
  camera.position.set(-20, 9, 40); controls.target.set(-9, 3, 22);

  // ---------- Stimmung mit weichem Übergang ----------
  let lite = false, level = 'high'; const cur = {}, from = {}, to = {}; let moodT = 1, moodKey = 'night', envDue = true;
  const parse = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, COLORS.includes(k) ? new THREE.Color(v) : v]));
  Object.assign(cur, parse(MOODS.night));
  const push = () => {
    const s = W.skyMat.uniforms; s.uZen.value.copy(cur.zen); s.uHor.value.copy(cur.hor); s.uGlow.value.copy(cur.glow); s.uMoon.value = cur.moon; s.uStars.value = cur.stars;
    U.uFogCol.value.copy(cur.fog); U.uFogD.value = cur.fogD; U.uMistCol.value.copy(cur.mistC); U.uMist.value = cur.mist; U.uLamp.value = cur.lamp; U.uWin.value = cur.win; U.uLit.value = cur.lit; U.uWet.value = cur.wet; U.uMap.value = cur.map;
    W.hemi.color.copy(cur.hs); W.hemi.groundColor.copy(cur.hg); W.hemi.intensity = cur.hi * (lite ? 1.12 : 1); renderer.toneMappingExposure = cur.ex * 1.08; W.sun.color.copy(cur.sc); W.sun.intensity = cur.si * (lite ? .68 : 1); W.rim.color.copy(cur.rc); W.rim.intensity = cur.ri; scene.environmentIntensity = cur.env;
    const w = W.waterMat.uniforms; w.uDeep.value.copy(cur.deep); w.uSky.value.copy(cur.wsky); w.uMoonCol.value.copy(cur.moonC); W.nameMat.opacity = cur.map * .9; W.uHalo.value = cur.halo; W.uStreak.value = cur.streak; W.uSmoke.value = cur.smoke; W.uSmokeCol.value.copy(cur.smokeC); W.uRain.value = cur.rain; W.rain.visible = cur.rain > .02;
    const o = post.out.uniforms; o.bl.value = cur.bloom; o.ex.value = cur.ex; o.warm.value = cur.warm; o.vig.value = cur.vig; o.sat.value = cur.sat; post.down.uniforms.th.value = cur.th;
  };
  function setMood(k, instant) { moodKey = k; Object.assign(to, parse(MOODS[k])); for (const q in cur) from[q] = cur[q]?.clone?.() ?? cur[q]; moodT = instant ? .999 : 0; if (k === 'map') view(MAP_VIEW); }

  // ---------- Kamera ----------
  let fly = null, tour = false, tourA = 0; const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  function flyTo(x, z, dist = 22, y = 1.4) { const a = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z) * .5; start(new THREE.Vector3(x + Math.sin(a) * dist * .8, y + dist * .6, z + Math.cos(a) * dist * .8), new THREE.Vector3(x, y, z)); }
  function start(p, t, dur) { const d = camera.position.distanceTo(p); fly = { p0: camera.position.clone(), t0: controls.target.clone(), p1: p, t1: t, k: 0, dur: dur ?? Math.min(2.6, 1 + d * .016), lift: Math.min(12, d * .1) }; tour = false; }
  const view = v => start(new THREE.Vector3(...v.pos), new THREE.Vector3(...v.tgt));

  // ---------- Figur, Route, Kutschfahrt ----------
  const curbOf = loc => { const p = loc.roadNode ? ROAD_NODES[loc.roadNode] : (loc.snap ||= snapToRoad(loc.x, loc.z)).p, l = Math.hypot(loc.x - p[0], loc.z - p[1]) || 1, o = Math.min(1.36, l); return [p[0] + (loc.x - p[0]) / l * o, p[1] + (loc.z - p[1]) / l * o]; };
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc860, emissive: 0xc87818, emissiveIntensity: .7, metalness: .8, roughness: .28 }), pawn = new THREE.Group();
  pawn.add(new THREE.Mesh(new THREE.LatheGeometry([[.001, 0], [.34, 0], [.36, .07], [.24, .14], [.13, .3], [.1, .62], [.2, .7], [.1, .76]].map(p => new THREE.Vector2(...p)), 24), gold)); const head = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), gold); head.position.y = .92; pawn.add(head); const cap = new THREE.Mesh(new THREE.ConeGeometry(.24, .16, 20), gold); cap.position.y = 1.1; pawn.add(cap); scene.add(pawn);
  const beamMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(1, .6, .2) }, k: { value: .5 } }, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform vec3 c; uniform float k; void main(){ gl_FragColor=vec4(c*k*pow(max(0.,1.-h),2.2),1.); }' });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .3, 9, 24, 1, true), beamMat); beam.position.y = 4.5; pawn.add(beam);
  const setPawn = loc => { const [x, z] = curbOf(loc); pawn.position.set(x, 0, z); };
  const markMat = beamMat.clone(); markMat.uniforms = { c: { value: new THREE.Color(1, .16, .1) }, k: { value: .7 } }; const mark = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 7, 28, 1, true), markMat); mark.visible = false; scene.add(mark);
  const setMark = loc => { mark.visible = !!loc; if (loc) mark.position.set(loc.x, 3.5, loc.z); };
  const routeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: U.uTime, k: { value: 0 }, done: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z-=.0006*gl_Position.w; }', fragmentShader: 'varying vec2 u; uniform float t,k,done; void main(){ float e=1.-abs(u.y*2.-1.); float d=smoothstep(.0,.25,e)*(.35+.65*smoothstep(.35,.5,abs(fract(u.x*.8-t*.9)-.5)*2.*.9)); gl_FragColor=vec4(vec3(1.7,.92,.3),d*k*step(done,u.x)*.85); }' });
  let route = null;
  function showRoute(path) {
    if (route) { scene.remove(route); route.geometry.dispose(); route = null; } if (!path) return;
    const pos = [], uv = [], idx = [], n = path.p.length; for (let i = 0; i < n; i++) { const a = path.p[Math.max(0, i - 1)], b = path.p[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l * .13, nz = (b[0] - a[0]) / l * .13, p = path.p[i]; pos.push(p[0] - nx, p[1] + .035, p[2] - nz, p[0] + nx, p[1] + .035, p[2] + nz); uv.push(path.s[i], 0, path.s[i], 1); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); route = new THREE.Mesh(g, routeMat); route.renderOrder = 4; routeMat.uniforms.done.value = -1; routeMat.uniforms.k.value = 1; scene.add(route);
  }
  let ride = null; const camS = new THREE.Vector3(), tgtS = new THREE.Vector3();
  function startRide(a, b, { follow = true, onEnd, onTick } = {}) {
    const r = findRoadPath(a, b); if (!r.path) return null;
    if (ride) endRide(false);
    fly = null; tour = false; showRoute(r.path); const L = r.path.length; ride = { ...r, s: 0, L, follow, onEnd, onTick, dur: Math.max(6, Math.min(20, L / 5.4)), t: 0, rise: 0, orbit: 0 }; W.heroMesh.visible = true; pawn.visible = false; camS.copy(camera.position); tgtS.copy(controls.target); controls.enabled = !follow; W.setHero(r.path.at(0), r.path.dir(0)); return r;
  }
  function endRide(arrived) { const r = ride; ride = null; controls.enabled = true; W.heroMesh.visible = false; pawn.visible = true; showRoute(null); if (arrived) r.onEnd?.(r); }
  const skipRide = () => { if (ride) endRide(true); };
  const pA = [0, 0, 0], dA = [0, 0, 0], pB = [0, 0, 0], dB = [0, 0, 0];
  /** Verfolgerkamera: fährt auf der bereits befahrenen Straße hinterher und hebt sich über jedes Hindernis. */
  function chase(dt) {
    const { path, s, L } = ride, back = 5.6; path.at(s, pA); path.dir(s, 1.1, dA); path.at(Math.max(0, s - back), pB); const miss = Math.max(0, back - s); path.dir(0, 1, dB);
    const cx = pB[0] - dB[0] * miss * .35, cz = pB[2] - dB[2] * miss * .35; let need = pA[1] + 2.75 + miss * .5;
    let near = 0; for (let i = 0; i < 9; i++) { const a = i / 8 * 6.283, r = i ? .8 : 0; near = Math.max(near, heightAt(camera.position.x + Math.sin(a) * r, camera.position.z + Math.cos(a) * r), heightAt(cx + Math.sin(a) * r, cz + Math.cos(a) * r)); } if (near) need = Math.max(need, near + .7);
    for (let i = 1; i < 14; i++) { const k = i / 14, h = Math.max(heightAt(cx + (pA[0] - cx) * k, cz + (pA[2] - cz) * k), heightAt(camS.x + (pA[0] - camS.x) * k, camS.z + (pA[2] - camS.z) * k)); if (h) { const y0 = pA[1] + .6; need = Math.max(need, Math.min(11, y0 + (h + .25 - y0) / (1 - k))); } }
    ride.rise += (need - ride.rise) * Math.min(1, dt * (need > ride.rise ? 7 : 1.2)); if (!ride.init) { ride.init = true; ride.rise = need; ride.blend = 0; }
    ride.blend = Math.min(1, ride.blend + dt * .55); const k = 1 - Math.exp(-dt * (1.2 + ride.blend * 4.2)); path.at(Math.min(L, s + 2.6), pB); v1.set(cx, ride.rise, cz); v2.set((pA[0] + pB[0]) / 2, pA[1] + .75, (pA[2] + pB[2]) / 2); camS.lerp(v1, k); camS.y += (v1.y - camS.y) * Math.min(1, dt * 4 * ride.blend); camS.y = Math.max(camS.y, heightAt(camS.x, camS.z) + .5); tgtS.lerp(v2, 1 - Math.exp(-dt * (1.5 + ride.blend * 5))); camera.position.copy(camS); controls.target.copy(tgtS); camera.lookAt(tgtS);
  }

  const threadG = new THREE.Group(), threadMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, .06, .05) }); scene.add(threadG);
  function setThread(list) {
    for (const c of [...threadG.children]) { c.geometry.dispose(); threadG.remove(c); }
    const P = list.map(l => new THREE.Vector3(l.x, Math.max(4.2, (l.top || 0) + .6), l.z));
    P.forEach((p, i) => { const pin = new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 10), threadMat); pin.position.copy(p); threadG.add(pin); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, p.y, 5), threadMat); pole.position.set(p.x, p.y / 2, p.z); threadG.add(pole); if (i) { const a = P[i - 1], m = a.clone().add(p).multiplyScalar(.5); m.y = Math.max(a.y, p.y) + a.distanceTo(p) * .07; threadG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, p), 28, .055, 5), threadMat)); } });
  }
  // ---------- Auflösung: startet scharf, senkt sich nur, wenn die Bildrate leidet ----------
  let cine = null, sized = false; let scale = 1, calmT = 0, retry = 0, cw = 1, ch = 1; const perf = { ema: 8, slow: 0, fps: 0, scale: 1 };
  function resize() { cw = stage.clientWidth || 1; ch = stage.clientHeight || 1; const dpr = Math.min(window.devicePixelRatio || 1, 2), cap = Math.sqrt(4.4e6 / (cw * ch)); perf.scale = lite ? Math.max(.25, Math.min(.75, 1280 / cw) * scale) : Math.max(1, Math.min(dpr, cap, level === 'mid' ? 1.25 : 9) * scale * (cine ? .8 : 1)); renderer.setPixelRatio(1); renderer.setSize(Math.round(cw * perf.scale), Math.round(ch * perf.scale), false); lite ? post.setSize(4, 4) : post.setSize(Math.round(cw * perf.scale), Math.round(ch * perf.scale)); camera.aspect = cw / ch; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(stage); resize();

  function setQuality(q) {
    level = q; lite = q === 'tv'; scale = 1; retry = 0; perf.slow = 0; perf.ema = 14; W.setQuality(q); post.setQuality(q === 'high'); renderer.shadowMap.enabled = !lite; renderer.shadowMap.needsUpdate = !lite;
    renderer.toneMapping = lite ? THREE.CustomToneMapping : THREE.NoToneMapping; renderer.outputColorSpace = lite ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace; push(); resize(); envDue = true;
  }

  // ---------- Kino: freie Kamerafahrt (cine) und Gemälde vor der Stadt (veil); deckt es ganz, ruht die Stadt ----------
  let veil = null;
  const setCine = fn => { if (!cine !== !fn) sized = true; cine = fn; fly = null; tour = false; controls.enabled = !fn; pawn.visible = !fn; if (!fn) controls.update(); };
  const setVeil = s => { veil = s; };
  const frameCbs = []; let last = performance.now(), time = 0, frame = 0, beat = 1 / 60, owed = 0, awake = 0, lag = 16, lagT = 0;
  function step(dt) {
    time += dt; frame++; veil?.update(dt, cw / ch); if (!veil?.solid) W.update(dt, time); post.out.uniforms.time.value = time;
    if (moodT < 1) { moodT = Math.min(1, moodT + dt / 1.4); const e = moodT * moodT * (3 - 2 * moodT); for (const k in cur) cur[k]?.isColor ? cur[k].lerpColors(from[k], to[k], e) : cur[k] = from[k] + (to[k] - from[k]) * e; push(); if (moodT === 1) envDue = true; }
    if (envDue) { W.refreshEnv(); envDue = false; }
    if (veil?.solid) return;
    pawn.position.y = .03 + Math.abs(Math.sin(time * 1.8)) * .1; pawn.rotation.y = time * .6; beamMat.uniforms.k.value = (.32 + .08 * Math.sin(time * 2.4)) * (1 - cur.map * .6); markMat.uniforms.k.value = .5 + .22 * Math.sin(time * 3);
    if (ride) {
      ride.t += dt / ride.dur; const t = Math.min(1, ride.t), a = .12, m = 1 / (1 - a), e = t < a ? t * t / (2 * a) * m : t > 1 - a ? 1 - (1 - t) * (1 - t) / (2 * a) * m : (t - a / 2) * m; ride.s = e * ride.L; W.setHero(ride.path.at(ride.s, pA), ride.path.dir(ride.s, .45, dA)); routeMat.uniforms.done.value = ride.s + .75; ride.onTick?.(t, ride);
      if (ride.follow) chase(dt); if (t >= 1) endRide(true);
    }
    if (cine) { cine(dt, camera.position, controls.target); camera.lookAt(controls.target); }
    else if (!ride?.follow) {
      if (fly) { fly.k = Math.min(1, fly.k + dt / fly.dur); const e = fly.k < .5 ? 4 * fly.k ** 3 : 1 - (-2 * fly.k + 2) ** 3 / 2; camera.position.lerpVectors(fly.p0, fly.p1, e); camera.position.y += Math.sin(e * Math.PI) * fly.lift; controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.k >= 1) fly = null; }
      else if (tour) { tourA += dt * .06; const r = 46 + Math.sin(tourA * 1.7) * 14; v1.set(Math.sin(tourA) * r * 1.1, 20 + Math.sin(tourA * 2.3) * 8, 2 + Math.cos(tourA) * r); camera.position.lerp(v1, Math.min(1, dt * .8)); controls.target.lerp(v2.set(Math.sin(tourA + .6) * 9, 1, 2), Math.min(1, dt * .8)); }
      controls.target.x = Math.max(-66, Math.min(66, controls.target.x)); controls.target.z = Math.max(-54, Math.min(56, controls.target.z)); controls.target.y = Math.max(0, Math.min(10, controls.target.y)); controls.update();
      const floor = heightAt(camera.position.x, camera.position.z) + .6; if (camera.position.y < floor) camera.position.y = floor;
    }
    camera.updateMatrixWorld(); for (const f of frameCbs) f(dt, time);
  }
  let shadowReady = false;
  function draw() { renderer.info.reset(); if (!veil?.solid) city(); if (veil) { renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(veil.scene, veil.camera); renderer.autoClear = true; } }
  function city() { if (lite) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; } if (!shadowReady) { renderer.shadowMap.needsUpdate = true; shadowReady = true; } const k = level === 'mid' ? .25 : .36; if (cur.map < .5 || frame % 2) W.renderReflection(camera, cw * perf.scale * k, ch * perf.scale * k); post.render(scene, camera); }
  function loop(now) {
    requestAnimationFrame(loop); const raw = now - last; last = now;
    // Gleichmäßiger Takt: Bewegung folgt der geglätteten Bilddauer, ein verspätetes Bild wird über die nächsten verteilt statt als Sprung gezeigt
    const real = Math.max(0, raw / 1000); beat += (Math.min(real, beat * 2, .1) - beat) * .06; owed = Math.min(owed + real, beat + .05); const dt = Math.min(.1, Math.max(beat * .7, Math.min(beat * 1.3, beat + (owed - beat) * .12))); owed -= dt;
    if (sized) { sized = false; resize(); }   // Vorspann mit etwas weniger Bildpunkten: Reserve für gleichmäßige Bildzeiten
    if (raw < 250) { perf.ema += (raw - perf.ema) * .06; perf.fps = 1000 / perf.ema; perf.slow = perf.ema > (lite ? 34 : 18.4) ? perf.slow + 1 : 0; if (perf.slow > (lite ? 30 : 50) && scale > .55) { scale *= .84; perf.slow = 0; perf.ema = 14; calmT = 0; resize(); }
      calmT = perf.ema < 17.4 ? calmT + raw : 0; if (!cine && scale < 1 && calmT > 12000 && retry < 3) { retry++; calmT = 0; scale = Math.min(1, scale / .84); resize(); } }   // nach einer Lastspitze wieder schärfer, höchstens dreimal
    // Dauerhaft unter 22 Bildern pro Sekunde (1,5 s lang, nicht beim Laden oder im Hintergrund): Das Spiel darf eine Stufe herunterschalten
    if (raw < 4000 && !document.hidden) { awake += raw; if (awake > 2500) { lag += (raw - lag) * .15; lagT = lag > 45 ? lagT + raw : 0; if (lagT > 1500) { const ms = lag; awake = lagT = 0; lag = 16; api.onSlow?.(ms); } } } else { awake = lagT = 0; lag = 16; }
    step(dt); draw();
  }

  // ---------- Klick auf Wahrzeichen ----------
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null; const api = { onPick: null };
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; if (!ride) { fly = null; if (tour) { tour = false; api.onTourEnd?.(); } } }); canvas.addEventListener('wheel', () => { if (!ride) fly = null; }, { passive: true });
  canvas.addEventListener('pointerup', e => { if (!down || ride || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return; const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(W.pickers, false)[0]; if (h) api.onPick?.(h.object.userData.id); });
  scene.traverse(o => o.material && direct(o.material)); direct(routeMat); push(); setQuality(quality); setMood('night', true); setPawn(LANDMARKS[0]);
  Object.defineProperties(api, { mood: { get: () => moodKey }, touring: { get: () => tour }, quality: { get: () => level }, ride: { get: () => ride } });
  // Alle Shader vorab übersetzen, damit der erste Stimmungswechsel nicht hakt
  W.rain.visible = W.heroMesh.visible = mark.visible = true; renderer.compile(scene, camera); step(0); draw(); W.rain.visible = W.heroMesh.visible = mark.visible = false;
  return Object.assign(api, { setQuality, scene, camera, controls, renderer, post, perf, W, setMood, flyTo, view, home: () => view(moodKey === 'map' ? MAP_VIEW : HOME_VIEW), setTour: v => { tour = v; if (v) { fly = null; tourA = Math.atan2(camera.position.x, camera.position.z); } }, startRide, skipRide, setFollow: v => { if (ride) { ride.follow = v; controls.enabled = !v; if (v) { camS.copy(camera.position); tgtS.copy(controls.target); ride.blend = 0; } } }, setPawn, setMark, setThread, setCine, setVeil, onFrame: f => frameCbs.push(f), start: () => requestAnimationFrame(t => { last = t; loop(t); }), step, draw, size: () => [cw, ch] });
}
