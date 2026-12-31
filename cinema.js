// ============================================================
// VORSPANN — Kinoflug über die Themse nach 221B, Titel, Eröffnungsszene mit Adelaide Small
// ============================================================
import * as THREE from 'three';
import { heightAt } from './layout.js';
import { loadStudy } from './study.js';

// [Kameraort, Blickpunkt]: Themse stromab, Big Ben, Waterloo Bridge, St. Paul's, über die Dächer nach Westen, 221B
const KEYS = [
  [[-9.6, 2.7, 48], [-6.6, 1.1, 36]], [[-6.8, 2.1, 38.5], [-7, 2.5, 25]], [[-4.6, 2.4, 29], [-8, 4.2, 20]], [[-3.4, 3.3, 19.5], [-3.6, 2, 9]], [[-1, 4.5, 10], [7, 1.8, .6]], [[6, 4, 3], [18, 3, -3]], [[14.5, 5, .6], [28, 6, -10]],
  [[20.5, 9.5, -4], [29, 8.6, -12]], [[19, 13, -13], [14, 9, -26]], [[8.5, 14, -20], [-8, 7, -23]], [[-5, 12, -21.5], [-24, 5, -21]], [[-18, 9.4, -20], [-37, 3.4, -20]], [[-29, 6.6, -17.6], [-43, 2.6, -20]], [[-36.4, 4, -16.4], [-43.4, 2.7, -20]],
];
const WINDOW = new THREE.Vector3(-42.5, 1.8, -20.8);   // leuchtendes Erkerfenster von 221B
const DUR = 36, wait = ms => new Promise(r => setTimeout(r, ms));

function flight() {
  const P = new THREE.CatmullRomCurve3(KEYS.map(k => new THREE.Vector3(...k[0])), false, 'centripetal'), T = new THREE.CatmullRomCurve3(KEYS.map(k => new THREE.Vector3(...k[1])), false, 'centripetal'), N = 400;
  // Flughöhe vorab über jedes Dach heben und weich glätten
  const lift = Array.from({ length: N + 1 }, (_, i) => { const p = P.getPointAt(i / N); let h = 0; for (let q = 0; q < 17; q++) { const a = q * .785, r = q ? (q > 8 ? 1.5 : .8) : 0; h = Math.max(h, heightAt(p.x + Math.sin(a) * r, p.z + Math.cos(a) * r)); } return h ? Math.max(0, h + .9 - p.y) : 0; });
  const wide = lift.map((_, i) => Math.max(...lift.slice(Math.max(0, i - 9), i + 10))), soft = wide.map((_, i) => { const w = wide.slice(Math.max(0, i - 9), i + 10); return w.reduce((a, b) => a + b, 0) / w.length; });
  // Ganze Fahrt vorab in festen Zeitschritten abtasten und Ort wie Blickrichtung glätten: keine Knicke an den Stützpunkten, im Flug nur noch Nachschlagen
  const HZ = 30, M0 = Math.round(DUR * HZ), M = M0 + 6 * HZ, v = new THREE.Vector3(), w = new THREE.Vector3(), pos = [], dir = [];
  for (let n = 0; n <= M; n++) {
    const k = Math.min(1, n / M0), a = .1, m = 1 / (1 - a / 2 - .11), u = Math.min(1, k < a ? k * k / (2 * a) * m : k > .78 ? 1 - (1 - k) ** 2 / .44 * m : (k - a / 2) * m), f = u * N, i = Math.min(N - 1, Math.floor(f));
    P.getPointAt(u, v); v.y += soft[i] + (soft[i + 1] - soft[i]) * (f - i); T.getPoint(P.getUtoTmapping(u), w).sub(v).normalize(); pos.push(v.toArray()); dir.push(w.toArray());
  }
  const smooth = (a, sec) => { const r = Math.ceil(sec * HZ * 3), g = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-(((i - r) / (sec * HZ)) ** 2) / 2)), sum = g.reduce((x, y) => x + y, 0); return a.map((_, n) => [0, 1, 2].map(c => { let s = 0; for (let i = -r; i <= r; i++) s += g[i + r] * a[Math.max(0, Math.min(M, n + i))][c]; return s / sum; })); };
  const PS = smooth(pos, .7), DS = smooth(dir, 1.3);
  /** Kubischer B-Spline über die Abtastpunkte: Geschwindigkeit und Beschleunigung laufen stetig durch */
  const at = (a, x, out) => { const i = Math.floor(x), f = x - i, q = n => a[Math.max(0, Math.min(M, n))], b = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; out.set(0, 0, 0); for (let n = 0; n < 4; n++) { const s = q(i - 1 + n); out.x += s[0] * b[n]; out.y += s[1] * b[n]; out.z += s[2] * b[n]; } return out; };
  let t = 0;
  return (dt, p, tgt) => {
    t += dt; const x = Math.min(M + 2, t * HZ); at(PS, x, p); p.y += Math.sin(t * .6) * .05; p.x += Math.sin(t * .37) * .07; const late = Math.max(0, t - DUR), s = Math.min(1, late / 6), e = s * s * (3 - 2 * s); p.x += Math.sin(late * .16) * .9 * e; p.z += (1 - Math.cos(late * .13)) * .5 * e; at(DS, x, tgt).normalize().multiplyScalar(10).add(p);
  };
}

/** Vom jetzigen Standort weich auf das Fenster zu */
function approach(from, look) {
  const p = from.clone(), l = look.clone(), end = WINDOW.clone().add(new THREE.Vector3(1.25, .1, .25)); let t = 0;
  return (dt, pos, tgt) => { t += dt; const k = Math.min(1, t / 3.3), e = k * k * (2.2 - 1.2 * k); const s = Math.min(1, t / 2.6), a = s * s * s * (s * (s * 6 - 15) + 10); pos.lerpVectors(p, end, e); tgt.lerpVectors(l, WINDOW, a); };
}

/** Spielt den Vorspann. Liefert true nach der Eröffnungsszene, false beim Überspringen. */
export async function playIntro({ E, C, sound }) {
  const body = document.body, el = document.createElement('div'); el.id = 'cine'; el.setAttribute('aria-label', 'Vorspann');
  el.innerHTML = `<div class="bar-t"></div><div class="bar-b"></div><div class="veil"></div><div class="titles">${C.titles.map(([a, b], i) => `<div class="title${i === 1 ? ' big' : ''}"><h2>${a}</h2><i></i><p>${b}</p></div>`).join('')}</div><div class="say" aria-live="polite"><figure>${Object.entries(C.cast).map(([n, s]) => `<img src="${s}" alt="${n}" data-who="${n}"/>`).join('')}</figure><div class="line"><b></b><p></p></div></div><button class="begin">Ermittlung beginnen</button><div class="cine-act"><button class="snd">${sound.on ? 'Ton aus' : 'Ton an'}</button><button class="skip">Intro überspringen</button></div>`;
  document.querySelector('#stage').append(el); const $ = s => el.querySelector(s), veil = $('.veil'); let over = false; 
  const was = E.mood === 'intro' ? 'night' : E.mood; body.classList.add('cine'); veil.classList.add('dark'); E.setMood('intro', true); sound.setMood('intro');
  const chg = on => { $('.snd').textContent = on ? 'Ton aus' : 'Ton an'; }; sound.onChange?.(sound.on); const prev = sound.onChange; sound.onChange = on => { prev?.(on); chg(on); }; $('.snd').onclick = () => sound.toggle();
  // Alles Schwere geschieht im Dunkeln vor dem Flug: Bilder laden und dekodieren, Shader übersetzen, Kamerafahrt berechnen
  const loading = loadStudy(C, E.quality === 'tv').then(p => { p?.warm(E.renderer); return p; }), ready = Promise.all([loading, ...[...el.querySelectorAll('.say img')].map(i => i.decode().catch(() => {})), document.fonts?.ready]);
  await wait(60); await Promise.race([ready, wait(4000)]); E.setCine(flight()); await wait(250); veil.classList.remove('dark');

  const choice = new Promise(res => { $('.skip').onclick = () => res('skip'); $('.begin').onclick = () => res('go'); addEventListener('keydown', function k(e) { if (!el.isConnected || over) return removeEventListener('keydown', k); if (e.key === 'Escape') res('skip'); }); });
  (async () => {
    await wait(1600);
    for (const i of C.titles.keys()) { if (over) return; const last = i === C.titles.length - 1, t = $('.titles').children[i]; t.classList.add('on'); if (last) { await wait(1300); $('.begin').classList.add('on'); return; } await wait(4300); t.classList.replace('on', 'off'); await wait(1000); }
  })();
  const how = await choice; over = true; const paint = how === 'go' && await loading;
  const leave = () => { E.setCine(null); E.setMood(was, true); sound.setMood(was); sound.onChange = prev; E.camera.position.set(-33, 6.5, -11); E.controls.target.set(-43.4, 2.4, -20); }, close = () => { el.classList.add('end'); body.classList.remove('cine'); E.home(); setTimeout(() => el.remove(), 1700); };
  if (!paint) { if (how === 'go') sound.start(); veil.classList.add('dark'); await wait(700); leave(); await wait(120); veil.classList.remove('dark'); close(); loading.then(p => p?.dispose()); return how === 'go'; }

  // ---------- Durch das Erkerfenster in die gemalte Stube ----------
  // Der Tonstart rechnet kurz: erst, wenn das Bild dunkel ist oder die Kamera fast steht
  const ring = () => { sound.start(); sound.playSfx('bell'); }; el.classList.add('scene'); $('.skip').textContent = 'Szene überspringen'; let cut = false, next = null;
  $('.skip').onclick = () => { cut = true; next?.(); }; const onward = e => { if (!e.target.closest?.('.cine-act')) next?.(); }, key = e => { if (e.key === 'Escape') { cut = true; next?.(); } else if ([' ', 'Enter', 'ArrowRight'].includes(e.key) && !e.target.closest?.('button')) next?.(); }; el.addEventListener('click', onward); addEventListener('keydown', key);
  if (E.camera.position.distanceTo(WINDOW) > 11) { veil.classList.add('dark'); await wait(800); ring(); await wait(200); E.camera.position.set(-37.4, 4.5, -17.2); E.controls.target.copy(WINDOW); } else { ring(); await wait(250); }
  $('.titles').style.visibility = 'hidden'; E.setCine(approach(E.camera.position, E.controls.target)); veil.classList.remove('dark'); await wait(1750);
  paint.cut('wide'); E.setVeil(paint); paint.fade(1, 1.5); await wait(2000);
  const say = $('.say'), pics = [...say.querySelectorAll('img')], line = say.querySelector('.line'); let shot = 'wide', voice = null;
  for (const [i, [to, who, text]] of C.opening.entries()) {
    if (cut) break; if (to !== shot) paint.cut(shot = to);
    if (who !== voice) { say.classList.remove('on'); await wait(voice === null ? 0 : 300); if (cut) break; say.classList.toggle('plain', !who); pics.forEach(p => p.classList.toggle('on', p.dataset.who === who)); voice = who; }
    say.querySelector('b').textContent = who; say.querySelector('p').textContent = text; void say.offsetWidth; say.classList.add('on'); line.classList.add('on');
    await Promise.race([wait(2300 + text.length * 54), new Promise(r => { next = r; })]); next = null; if (!cut && C.opening[i + 1]?.[1] === who) { line.classList.remove('on'); await wait(240); }
  }
  el.removeEventListener('click', onward); removeEventListener('keydown', key); say.classList.remove('on');
  leave(); await wait(350); paint.fade(0, 1.7); close(); await wait(1800); E.setVeil(null); paint.dispose(); return true;
}
