// ============================================================
// TON — Anschluss an audio/soundtrack.js. Fehlt die Datei, spielt die schlichte Stadtkulisse von hier.
// ============================================================
export function createSound() {
  const lib = import('./audio/soundtrack.js').then(m => m.createHolmesSoundtrack?.() ?? null).catch(() => null);
  let on = false, mood = 'night', plain = null, api = null, pen = 0; lib.then(a => { api = a; });
  const call = (name, ...a) => { try { const r = api?.[name]?.(...a); r?.catch?.(() => {}); return r; } catch { return null; } };
  const wish = v => { try { if (v === undefined) return localStorage.getItem('holmes-ton') !== 'aus'; localStorage.setItem('holmes-ton', v ? 'an' : 'aus'); } catch {} return true; };
  const self = {
    get on() { return on; }, onChange: null,
    async start() { if (on) return; on = true; wish(true); self.onChange?.(true); await lib; if (!on) return; if (api) { await call('start'); if (on) call('setMood', mood); else call('stop'); } else (plain ||= ambience()).set(true); },
    stop() { on = false; wish(false); self.onChange?.(false); api ? call('stop') : plain?.set(false); },
    toggle() { on ? self.stop() : self.start(); },
    setMood(m) { mood = m; if (on) call('setMood', m); },
    playSfx(n) { if (!on) return; if (n === 'pen') { const t = performance.now(); if (t - pen < 700) return; pen = t; } call('playSfx', n); },
    /** Nach einem Neuladen ohne Vorspann: mit dem ersten Klick weiterspielen, falls der Ton nicht abgeschaltet war */
    resumeOnGesture() { if (wish()) addEventListener('pointerdown', e => { if (!e.target.closest?.('#b-snd')) self.start(); }, { once: true }); },
  };
  return self;
}

function ambience() {
  const A = new (window.AudioContext || window.webkitAudioContext)(), out = A.createGain(); out.gain.value = 0; out.connect(A.destination); const b = A.createBuffer(1, A.sampleRate * 4, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + .035 * (Math.random() * 2 - 1)) / 1.035; d[i] = l * 2; }
  const s = A.createBufferSource(); s.buffer = b; s.loop = true; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 620; const g = A.createGain(); g.gain.value = .22; s.connect(f).connect(g).connect(out); s.start();
  const bell = (fr, t, v = .12) => [1, 2.01, 2.76, 5.4].forEach((m, i) => { const o = A.createOscillator(), q = A.createGain(); o.frequency.value = fr * m; q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(v / (i + 1) ** 1.4, t + .01); q.gain.exponentialRampToValueAtTime(.0001, t + 3.4 / (i * .5 + 1)); o.connect(q).connect(out); o.start(t); o.stop(t + 3.6); });
  const clop = t => { const o = A.createOscillator(), q = A.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(120, t + .05); q.gain.setValueAtTime(.05, t); q.gain.exponentialRampToValueAtTime(.0001, t + .08); o.connect(q).connect(out); o.start(t); o.stop(t + .1); };
  let tb, tc; return { set(on) { A.resume(); out.gain.linearRampToValueAtTime(on ? .8 : 0, A.currentTime + .4); clearInterval(tb); clearInterval(tc); if (on) { const chime = () => [329.6, 261.6, 293.7, 196].forEach((x, i) => bell(x, A.currentTime + .2 + i * .8)); chime(); tb = setInterval(chime, 45000); tc = setInterval(() => { if (document.body.classList.contains('riding')) { clop(A.currentTime); clop(A.currentTime + .11); } }, 270); } } };
}
