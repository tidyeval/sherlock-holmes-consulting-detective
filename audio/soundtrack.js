/**
 * Sherlock Holmes: Consulting Detective — Cinematic Thriller Soundtrack & Tactile SFX
 *
 * BBC Sherlock × Hans Zimmer × Dark Mystery Thriller engine powered by:
 * - 21 local studio Salamander Grand Piano samples (C1..C6, 5 full octaves)
 *   played crisply and dynamically with staccato ostinatos & thunderous bass octaves
 * - Cinema percussion & thriller clockwork (sub timpani/taiko booms, taut rims, watch pulse)
 * - Pulsing dark thriller bass & dramatic orchestral string swells
 * - 16-bar dynamic intensity arcs (Hook -> Build -> Full Climax -> Tense Breakdown)
 * - 5 distinct moods: 'intro', 'night', 'rain', 'ride', 'map'
 * - 6 tactile UI & game SFX: 'paper', 'pageTurn', 'pen', 'bell', 'clue', 'solved'
 *
 * Public API:
 *   const audio = createHolmesSoundtrack(options);
 *   await audio.start(mood?);
 *   audio.stop();
 *   audio.setMood('intro' | 'night' | 'rain' | 'ride' | 'map');
 *   audio.setVolume(0..1);
 *   await audio.playSfx('paper' | 'pageTurn' | 'pen' | 'bell' | 'clue' | 'solved');
 *   audio.isRunning();
 */

const VALID_MOODS = new Set(['intro', 'night', 'rain', 'ride', 'map']);
const VALID_SFX = new Set(['paper', 'pageTurn', 'pen', 'bell', 'clue', 'solved']);

// 21 local studio Salamander Grand Piano samples (minor-third grid C1..C6 -> max ±1 semitone shift)
const PIANO_SAMPLES = [
  { file: 'C1.mp3',  midi: 24 },
  { file: 'Ds1.mp3', midi: 27 },
  { file: 'Fs1.mp3', midi: 30 },
  { file: 'A1.mp3',  midi: 33 },
  { file: 'C2.mp3',  midi: 36 },
  { file: 'Ds2.mp3', midi: 39 },
  { file: 'Fs2.mp3', midi: 42 },
  { file: 'A2.mp3',  midi: 45 },
  { file: 'C3.mp3',  midi: 48 },
  { file: 'Ds3.mp3', midi: 51 },
  { file: 'Fs3.mp3', midi: 54 },
  { file: 'A3.mp3',  midi: 57 },
  { file: 'C4.mp3',  midi: 60 },
  { file: 'Ds4.mp3', midi: 63 },
  { file: 'Fs4.mp3', midi: 66 },
  { file: 'A4.mp3',  midi: 69 },
  { file: 'C5.mp3',  midi: 72 },
  { file: 'Ds5.mp3', midi: 75 },
  { file: 'Fs5.mp3', midi: 78 },
  { file: 'A5.mp3',  midi: 81 },
  { file: 'C6.mp3',  midi: 84 },
];

// ---------------------------------------------------------------------------
// Pitch & Utility Helpers
// ---------------------------------------------------------------------------

const NOTE_SEMITONES = {
  C: 0, 'C#': 1, Db: 1,
  D: 2, 'D#': 3, Eb: 3,
  E: 4,
  F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10,
  B: 11,
};

function noteToMidi(note) {
  if (typeof note === 'number') return note;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(note);
  if (!m) return 62;
  return (parseInt(m[2], 10) + 1) * 12 + NOTE_SEMITONES[m[1]];
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

// ---------------------------------------------------------------------------
// Thriller Composition (D Minor / D Harmonic Minor — 16-Bar Cinematic Arcs)
// ---------------------------------------------------------------------------
// Four 4-bar chord sequences forming a 16-bar dramatic wave:
//   Phase 0 (Bars  0-3): Instant Hook & Driving Ostinato
//   Phase 1 (Bars  4-7): Rising Detective Investigation (Melodic Counter-Hook + Percussion)
//   Phase 2 (Bars 8-11): Full Cinema Climax (Sub-Octaves + Chords + Swells + Drums)
//   Phase 3 (Bars 12-15): Taut Suspense Breakdown -> Dramatic Ramp back to Hook

const PHASES = [
  {
    name: 'Der Einstieg',
    intensity: 0.72,
    bars: [
      {
        symbol: 'Dm',
        sub: 'D1',
        bassOct: ['D1', 'D2'],
        chord: ['D3', 'F3', 'A3', 'D4'],
        // Crisp 8th-note Sherlock driving ostinato (8 steps per 4/4 bar)
        ost8: ['D3', 'A3', 'F3', 'A3', 'D4', 'A3', 'F3', 'E3'],
        // Fast 16th/8th chase figure for 'ride'
        ride8: ['D3', 'F3', 'A3', 'D4', 'A3', 'F3', 'A3', 'E3'],
        // Iconic bold detective hook: [beat (0..4), note, vel, durBeats]
        hook: [[0.0, 'D5', 0.84, 0.75], [0.75, 'F5', 0.76, 0.75], [1.5, 'E5', 0.82, 0.5], [2.0, 'D5', 0.78, 1.0], [3.0, 'A4', 0.74, 0.75]],
      },
      {
        symbol: 'Dm/C',
        sub: 'C1',
        bassOct: ['C1', 'C2'],
        chord: ['C3', 'F3', 'A3', 'D4'],
        ost8: ['C3', 'A3', 'F3', 'A3', 'D4', 'A3', 'F3', 'A3'],
        ride8: ['C3', 'F3', 'A3', 'C4', 'A3', 'F3', 'A3', 'F3'],
        hook: [[0.0, 'C5', 0.82, 0.75], [0.75, 'D5', 0.76, 0.75], [1.5, 'A4', 0.80, 1.0], [3.0, 'F4', 0.72, 0.75]],
      },
      {
        symbol: 'Bb',
        sub: 'Bb1',
        bassOct: ['Bb1', 'Bb2'],
        chord: ['Bb2', 'F3', 'Bb3', 'D4'],
        ost8: ['Bb2', 'F3', 'D3', 'F3', 'Bb3', 'F3', 'D3', 'F3'],
        ride8: ['Bb2', 'D3', 'F3', 'Bb3', 'F3', 'D3', 'F3', 'A3'],
        hook: [[0.0, 'Bb4', 0.86, 0.75], [0.75, 'D5', 0.80, 0.75], [1.5, 'F5', 0.88, 1.0], [2.5, 'E5', 0.76, 0.5], [3.0, 'D5', 0.78, 0.75]],
      },
      {
        symbol: 'A7',
        sub: 'A1',
        bassOct: ['A1', 'A2'],
        chord: ['A2', 'E3', 'G3', 'C#4'],
        ost8: ['A2', 'E3', 'C#4', 'E3', 'G3', 'E3', 'C#4', 'A3'],
        ride8: ['A2', 'C#3', 'E3', 'A3', 'G3', 'E3', 'C#4', 'E4'],
        hook: [[0.0, 'C#5', 0.88, 1.0], [1.5, 'Bb4', 0.80, 0.75], [2.25, 'A4', 0.78, 0.75], [3.0, 'E5', 0.86, 0.75]],
      },
    ],
  },
  {
    name: 'Spurensuche',
    intensity: 0.86,
    bars: [
      {
        symbol: 'Dm',
        sub: 'D1',
        bassOct: ['D1', 'D2'],
        chord: ['D3', 'A3', 'D4', 'F4'],
        ost8: ['D3', 'F3', 'A3', 'D4', 'F4', 'D4', 'A3', 'F3'],
        ride8: ['D3', 'A3', 'D4', 'F4', 'D4', 'A3', 'F3', 'A3'],
        hook: [[0.0, 'F5', 0.86, 0.75], [0.75, 'E5', 0.80, 0.75], [1.5, 'D5', 0.86, 0.75], [2.5, 'A4', 0.78, 0.5], [3.0, 'D5', 0.84, 0.75]],
      },
      {
        symbol: 'Gm',
        sub: 'G1',
        bassOct: ['G1', 'G2'],
        chord: ['G2', 'D3', 'G3', 'Bb3'],
        ost8: ['G2', 'D3', 'Bb3', 'D3', 'G3', 'D3', 'Bb3', 'A3'],
        ride8: ['G2', 'Bb2', 'D3', 'G3', 'Bb3', 'G3', 'D3', 'Bb2'],
        hook: [[0.0, 'G5', 0.88, 0.75], [0.75, 'F5', 0.80, 0.75], [1.5, 'D5', 0.84, 1.0], [3.0, 'Bb4', 0.80, 0.75]],
      },
      {
        symbol: 'C',
        sub: 'C1',
        bassOct: ['C1', 'C2'],
        chord: ['C3', 'G3', 'C4', 'E4'],
        ost8: ['C3', 'G3', 'E3', 'G3', 'C4', 'G3', 'E3', 'G3'],
        ride8: ['C3', 'E3', 'G3', 'C4', 'G3', 'E3', 'G3', 'C4'],
        hook: [[0.0, 'E5', 0.86, 0.75], [0.75, 'G5', 0.86, 0.75], [1.5, 'E5', 0.82, 0.75], [2.5, 'C5', 0.78, 0.5], [3.0, 'D5', 0.82, 0.75]],
      },
      {
        symbol: 'A7/C#',
        sub: 'A1',
        bassOct: ['C#2', 'A2'],
        chord: ['C#3', 'G3', 'A3', 'E4'],
        ost8: ['C#3', 'A3', 'E3', 'A3', 'G3', 'E3', 'C#4', 'E4'],
        ride8: ['C#3', 'E3', 'A3', 'C#4', 'E4', 'C#4', 'A3', 'G3'],
        hook: [[0.0, 'C#5', 0.90, 0.75], [0.75, 'E5', 0.86, 0.75], [1.5, 'G5', 0.92, 1.0], [3.0, 'E5', 0.84, 0.75]],
      },
    ],
  },
  {
    name: 'Der Zugriff',
    intensity: 1.0,
    bars: [
      {
        symbol: 'Dm',
        sub: 'D1',
        bassOct: ['D1', 'D2'],
        chord: ['D3', 'F3', 'A3', 'D4'],
        ost8: ['D3', 'A3', 'D4', 'F4', 'A4', 'F4', 'D4', 'A3'],
        ride8: ['D3', 'A3', 'D4', 'F4', 'A4', 'F4', 'D4', 'A3'],
        hook: [[0.0, 'A5', 0.94, 0.75], [0.75, 'G5', 0.86, 0.75], [1.5, 'F5', 0.90, 0.75], [2.25, 'E5', 0.84, 0.75], [3.0, 'D5', 0.90, 0.75]],
      },
      {
        symbol: 'BbMaj7',
        sub: 'Bb1',
        bassOct: ['Bb1', 'Bb2'],
        chord: ['Bb2', 'F3', 'A3', 'D4'],
        ost8: ['Bb2', 'F3', 'Bb3', 'D4', 'F4', 'D4', 'Bb3', 'F3'],
        ride8: ['Bb2', 'F3', 'Bb3', 'D4', 'F4', 'D4', 'Bb3', 'F3'],
        hook: [[0.0, 'F5', 0.92, 0.75], [0.75, 'D5', 0.86, 0.75], [1.5, 'Bb4', 0.86, 0.75], [2.5, 'D5', 0.86, 0.5], [3.0, 'F5', 0.92, 0.75]],
      },
      {
        symbol: 'Edim7',
        sub: 'E1',
        bassOct: ['E1', 'E2'],
        chord: ['E3', 'G3', 'Bb3', 'C#4'],
        ost8: ['E3', 'Bb3', 'G3', 'C#4', 'E4', 'C#4', 'Bb3', 'G3'],
        ride8: ['E3', 'G3', 'Bb3', 'C#4', 'E4', 'C#4', 'Bb3', 'G3'],
        hook: [[0.0, 'G5', 0.94, 0.75], [0.75, 'E5', 0.88, 0.75], [1.5, 'C#5', 0.92, 1.0], [3.0, 'Bb4', 0.86, 0.75]],
      },
      {
        symbol: 'A7b9',
        sub: 'A1',
        bassOct: ['A1', 'A2'],
        chord: ['A2', 'E3', 'G3', 'Bb3'],
        ost8: ['A2', 'E3', 'G3', 'Bb3', 'C#4', 'E4', 'G4', 'A4'],
        ride8: ['A2', 'E3', 'C#4', 'E4', 'G4', 'E4', 'C#4', 'A3'],
        hook: [[0.0, 'A5', 0.95, 1.0], [1.5, 'G5', 0.88, 0.5], [2.0, 'E5', 0.88, 0.75], [3.0, 'C#5', 0.92, 0.75]],
      },
    ],
  },
  {
    name: 'Hochspannung',
    intensity: 0.58, // Taut breakdown that ramps hard on bar 3 into Phase 0!
    bars: [
      {
        symbol: 'Gm',
        sub: 'G1',
        bassOct: ['G1', 'G2'],
        chord: ['G2', 'D3', 'Bb3', 'D4'],
        ost8: ['G2', 'D3', 'G3', 'D3', 'Bb3', 'D3', 'G3', 'D3'],
        ride8: ['G2', 'D3', 'Bb3', 'D3', 'G3', 'D3', 'Bb3', 'D3'],
        hook: [[0.0, 'Bb4', 0.78, 1.5], [2.0, 'A4', 0.74, 1.0]],
      },
      {
        symbol: 'Dm/F',
        sub: 'F1',
        bassOct: ['F1', 'F2'],
        chord: ['F2', 'A2', 'D3', 'A3'],
        ost8: ['F2', 'D3', 'A3', 'D3', 'F3', 'D3', 'A3', 'D3'],
        ride8: ['F2', 'A2', 'D3', 'A3', 'F3', 'D3', 'A3', 'D3'],
        hook: [[0.0, 'A4', 0.78, 1.5], [2.5, 'F4', 0.72, 1.0]],
      },
      {
        symbol: 'Bb',
        sub: 'Bb1',
        bassOct: ['Bb1', 'Bb2'],
        chord: ['Bb2', 'F3', 'Bb3', 'D4'],
        ost8: ['Bb2', 'F3', 'Bb3', 'F3', 'D4', 'F3', 'Bb3', 'F3'],
        ride8: ['Bb2', 'F3', 'D4', 'F3', 'Bb3', 'F3', 'D4', 'F4'],
        hook: [[0.0, 'D5', 0.84, 1.0], [1.5, 'E5', 0.84, 1.0], [3.0, 'F5', 0.88, 0.75]],
      },
      {
        symbol: 'A7 (Build)',
        sub: 'A1',
        bassOct: ['A1', 'A2'],
        chord: ['A2', 'E3', 'A3', 'C#4'],
        ost8: ['A2', 'E3', 'A3', 'C#4', 'E4', 'A4', 'C#5', 'E5'],
        ride8: ['A2', 'E3', 'A3', 'C#4', 'E4', 'A4', 'C#5', 'E5'],
        hook: [[0.0, 'E5', 0.86, 0.5], [0.5, 'C#5', 0.84, 0.5], [1.0, 'A4', 0.86, 0.5], [1.5, 'C#5', 0.88, 0.5], [2.0, 'E5', 0.92, 0.5], [2.5, 'G5', 0.94, 0.5], [3.0, 'A5', 0.96, 0.75]],
      },
    ],
  },
];

// 5 Clearly Distinct, Gripping Mood Profiles
const MOOD_PROFILES = {
  intro: {
    label: 'Kino-Opening',
    bpm: 106,
    pianoVel: 0.94,
    pianoBright: 6800,
    bassPulse: 0.84,
    stringSwell: 0.88,
    drumLevel: 0.92,
    clockLevel: 0.52,
    rainLevel: 0.22,
    hoofLevel: 0.0,
    reverbWet: 0.44,
    echoWet: 0.20,
    hookActive: true,
    staccatoCut: 0.85,
  },
  night: {
    label: 'Ermittlung (Sherlock-Groove)',
    bpm: 116,
    pianoVel: 0.86,
    pianoBright: 6400,
    bassPulse: 0.74,
    stringSwell: 0.50,
    drumLevel: 0.76,
    clockLevel: 0.64,
    rainLevel: 0.16,
    hoofLevel: 0.0,
    reverbWet: 0.34,
    echoWet: 0.16,
    hookActive: true,
    staccatoCut: 0.68,
  },
  rain: {
    label: 'Nebel & Regen (Dark Thriller)',
    bpm: 94,
    pianoVel: 0.88,
    pianoBright: 4600,
    bassPulse: 0.90,
    stringSwell: 0.78,
    drumLevel: 0.84,
    clockLevel: 0.34,
    rainLevel: 0.86,
    hoofLevel: 0.0,
    reverbWet: 0.50,
    echoWet: 0.24,
    hookActive: true,
    staccatoCut: 0.92,
  },
  ride: {
    label: 'Kutschfahrt (Verfolgung)',
    bpm: 132,
    pianoVel: 0.92,
    pianoBright: 7400,
    bassPulse: 0.86,
    stringSwell: 0.44,
    drumLevel: 0.88,
    clockLevel: 0.58,
    rainLevel: 0.30,
    hoofLevel: 0.88,
    reverbWet: 0.28,
    echoWet: 0.12,
    hookActive: true,
    staccatoCut: 0.56,
  },
  map: {
    label: 'Karten-Modus (Rätsel-Fokus)',
    bpm: 108,
    pianoVel: 0.78,
    pianoBright: 7200,
    bassPulse: 0.56,
    stringSwell: 0.26,
    drumLevel: 0.48,
    clockLevel: 0.78,
    rainLevel: 0.10,
    hoofLevel: 0.0,
    reverbWet: 0.30,
    echoWet: 0.18,
    hookActive: true,
    staccatoCut: 0.60,
  },
};

// ---------------------------------------------------------------------------
// Procedural Cinema Hall Impulse Response & Noise Buffers
// ---------------------------------------------------------------------------

function createCinemaHallIR(ctx, durationSec = 2.9) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const buf = ctx.createBuffer(2, len, sr);

  const early = [
    { ms: 10, l: 0.46, r: 0.22 },
    { ms: 19, l: 0.20, r: 0.44 },
    { ms: 33, l: 0.35, r: 0.28 },
    { ms: 49, l: 0.24, r: 0.34 },
    { ms: 67, l: 0.26, r: 0.18 },
  ];

  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    for (const tap of early) {
      const idx = Math.floor((tap.ms / 1000) * sr);
      if (idx < len) out[idx] += (ch === 0 ? tap.l : tap.r) * 0.40;
    }

    let lpWarm = 0;
    let lpAir = 0;
    const pre = Math.floor(0.018 * sr);
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr;
      const w = Math.random() * 2 - 1;
      const envIn = Math.min(1, t / 0.04);
      const decWarm = Math.exp(-t * 1.9);
      const decAir = Math.exp(-t * 5.2);
      lpWarm += 0.08 * (w - lpWarm);
      lpAir += 0.28 * (w - lpAir);
      out[i] += envIn * (lpWarm * decWarm * 0.82 + lpAir * decAir * 0.34);
    }

    let peak = 0;
    for (let i = 0; i < len; i++) {
      const a = Math.abs(out[i]);
      if (a > peak) peak = a;
    }
    if (peak > 0.0001) {
      const scale = 0.85 / peak;
      for (let i = 0; i < len; i++) out[i] *= scale;
    }
  }
  return buf;
}

function createPinkNoiseBuffer(ctx, durationSec = 8.0) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * durationSec);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.05;
      b6 = w * 0.115926;
    }
    const fade = Math.floor(sr * 0.25);
    for (let i = 0; i < fade; i++) {
      const r = i / fade;
      const tail = len - fade + i;
      out[tail] = out[tail] * (1 - r) + out[i] * r;
    }
  }
  return buf;
}

function createWhiteNoiseBuffer(ctx, durationSec = 0.8) {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const out = buf.getChannelData(0);
  for (let i = 0; i < len; i++) out[i] = Math.random() * 2 - 1;
  return buf;
}

function createPunchSaturationCurve(amount = 0.3) {
  const n = 2048;
  const curve = new Float32Array(n);
  const k = amount * 14;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
}

// ---------------------------------------------------------------------------
// Factory: createHolmesSoundtrack
// ---------------------------------------------------------------------------

export function createHolmesSoundtrack(options = {}) {
  // Always resolves cleanly relative to audio/soundtrack.js unless explicitly overridden
  const rawBase = options.basePath || options.samplesUrl || null;
  const samplesBaseUrl = rawBase
    ? (rawBase.endsWith('/') ? rawBase : `${rawBase}/`)
    : new URL('./samples/', import.meta.url).href;

  let ctx = null;
  let running = false;
  let currentMood = VALID_MOODS.has(options.initialMood) ? options.initialMood : 'night';
  let masterVolume = typeof options.volume === 'number' ? clamp(options.volume, 0, 1) : 0.78;

  // Sample storage
  let pianoBuffers = [];
  let loadPromise = null;
  let samplesReady = false;

  // Graph nodes
  let masterGain = null;
  let musicFadeGain = null;
  let sfxBus = null;
  let pianoBus = null;
  let rhythmBus = null;
  let swellBus = null;
  let ambienceBus = null;
  let analyser = null;

  let hallReverb = null;
  let hallWetGain = null;
  let echoInput = null;
  let echoWetGain = null;

  // Continuous ambience layers
  let pinkBuffer = null;
  let whiteBuffer = null;
  let rainGainNode = null;
  let wheelGainNode = null;

  // Scheduler state
  let schedulerTimer = null;
  let ambienceTimer = null;
  let nextBarTime = 0;
  let barIdx = 0;
  let phaseIdx = 0;
  let cycleCount = 0;
  let stopTimeout = null;

  const listeners = new Set();
  const stateInfo = {
    running: false,
    playing: false,
    mood: currentMood,
    volume: masterVolume,
    samplesLoaded: false,
    phaseName: PHASES[0].name,
    chordSymbol: PHASES[0].bars[0].symbol,
    bpm: MOOD_PROFILES[currentMood].bpm,
  };

  function emitState() {
    const snap = { ...stateInfo };
    for (const cb of listeners) {
      try { cb(snap); } catch (_) { /* ignore consumer errors */ }
    }
  }

  // -------------------------------------------------------------------------
  // Audio Graph & Sample Loading
  // -------------------------------------------------------------------------

  function ensureAudioGraph() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error('Web Audio API wird von diesem Browser nicht unterstützt.');
    }

    ctx = new AudioCtx();
    pinkBuffer = createPinkNoiseBuffer(ctx, 8.0);
    whiteBuffer = createWhiteNoiseBuffer(ctx, 0.8);

    // Master chain: punchy cinema EQ -> limiter/compressor -> masterGain -> analyser -> destination
    const masterLow = ctx.createBiquadFilter();
    masterLow.type = 'lowshelf';
    masterLow.frequency.value = 105;
    masterLow.gain.value = 2.6;

    const masterPresence = ctx.createBiquadFilter();
    masterPresence.type = 'peaking';
    masterPresence.frequency.value = 2400;
    masterPresence.Q.value = 0.9;
    masterPresence.gain.value = 1.6;

    const masterAirCap = ctx.createBiquadFilter();
    masterAirCap.type = 'lowpass';
    masterAirCap.frequency.value = 13500;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -11;
    compressor.knee.value = 16;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.010;
    compressor.release.value = 0.22;

    masterGain = ctx.createGain();
    masterGain.gain.value = masterVolume;

    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.80;

    masterLow.connect(masterPresence);
    masterPresence.connect(masterAirCap);
    masterAirCap.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);

    // Music fade bus (allows SFX to play cleanly even while music is stopped/fading!)
    musicFadeGain = ctx.createGain();
    musicFadeGain.gain.value = 0.0001;
    musicFadeGain.connect(masterLow);

    // Dedicated SFX bus (always open regardless of musicFadeGain!)
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 1.0;
    sfxBus.connect(masterLow);

    // Crisp Studio Piano Bus
    pianoBus = ctx.createGain();
    pianoBus.gain.value = 0.95;

    const pianoPunch = ctx.createBiquadFilter();
    pianoPunch.type = 'peaking';
    pianoPunch.frequency.value = 1900;
    pianoPunch.Q.value = 1.1;
    pianoPunch.gain.value = 2.0;

    pianoBus.connect(pianoPunch);
    pianoPunch.connect(musicFadeGain);

    // Punchy Thriller Rhythm & Bass Bus (subtle analog drive)
    rhythmBus = ctx.createGain();
    rhythmBus.gain.value = 0.92;
    const rhythmDrive = ctx.createWaveShaper();
    rhythmDrive.curve = createPunchSaturationCurve(0.24);
    rhythmDrive.oversample = '2x';
    rhythmBus.connect(rhythmDrive);
    rhythmDrive.connect(musicFadeGain);

    // Dramatic Dark String Swell Bus
    swellBus = ctx.createGain();
    swellBus.gain.value = 0.85;
    swellBus.connect(musicFadeGain);

    // Rain & Street Ambience Bus
    ambienceBus = ctx.createGain();
    ambienceBus.gain.value = 0.88;
    ambienceBus.connect(musicFadeGain);

    // Cinema Hall Convolution Reverb (2.9s — tight enough for fast ostinatos, grand enough for Zimmer hits!)
    hallReverb = ctx.createConvolver();
    hallReverb.buffer = createCinemaHallIR(ctx, 2.9);

    const hallHP = ctx.createBiquadFilter();
    hallHP.type = 'highpass';
    hallHP.frequency.value = 160;

    const hallLP = ctx.createBiquadFilter();
    hallLP.type = 'lowpass';
    hallLP.frequency.value = 4200;

    hallWetGain = ctx.createGain();
    hallWetGain.gain.value = MOOD_PROFILES[currentMood].reverbWet;

    pianoPunch.connect(hallHP);
    swellBus.connect(hallHP);
    hallHP.connect(hallReverb);
    hallReverb.connect(hallLP);
    hallLP.connect(hallWetGain);
    hallWetGain.connect(musicFadeGain);

    // Synced Dark Stereo Echo for Detective Piano Hooks
    echoInput = ctx.createGain();
    echoInput.gain.value = 1.0;

    const dL = ctx.createDelay(1.2);
    dL.delayTime.value = 0.36;
    const dR = ctx.createDelay(1.2);
    dR.delayTime.value = 0.54;

    const echoLP = ctx.createBiquadFilter();
    echoLP.type = 'lowpass';
    echoLP.frequency.value = 1800;

    const fbL = ctx.createGain();
    fbL.gain.value = 0.25;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.22;

    const panL = ctx.createStereoPanner();
    panL.pan.value = -0.48;
    const panR = ctx.createStereoPanner();
    panR.pan.value = 0.48;

    echoWetGain = ctx.createGain();
    echoWetGain.gain.value = MOOD_PROFILES[currentMood].echoWet;

    echoInput.connect(echoLP);
    echoLP.connect(dL);
    echoLP.connect(dR);
    dL.connect(fbL);
    fbL.connect(dR);
    dR.connect(fbR);
    fbR.connect(dL);
    dL.connect(panL);
    dR.connect(panR);
    panL.connect(echoWetGain);
    panR.connect(echoWetGain);
    echoWetGain.connect(musicFadeGain);

    setupAmbienceLayers();
    return ctx;
  }

  async function loadSamples() {
    ensureAudioGraph();
    if (samplesReady) return true;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      const loaded = await Promise.all(
        PIANO_SAMPLES.map(async (entry) => {
          const url = `${samplesBaseUrl}${entry.file}`;
          const res = await fetch(url);
          if (!res.ok) {
            throw new Error(`Sample konnte nicht geladen werden (${res.status}): ${url}`);
          }
          const ab = await res.arrayBuffer();
          const audioBuf = await ctx.decodeAudioData(ab);
          return { midi: entry.midi, buffer: audioBuf };
        })
      );
      pianoBuffers = loaded.sort((a, b) => a.midi - b.midi);
      samplesReady = true;
      stateInfo.samplesLoaded = true;
      emitState();
      return true;
    })();

    try {
      return await loadPromise;
    } catch (err) {
      loadPromise = null;
      throw err;
    }
  }

  function findNearestSample(targetMidi) {
    let best = pianoBuffers[0];
    let bestDist = Math.abs(targetMidi - best.midi);
    for (let i = 1; i < pianoBuffers.length; i++) {
      const d = Math.abs(targetMidi - pianoBuffers[i].midi);
      if (d < bestDist) {
        best = pianoBuffers[i];
        bestDist = d;
      }
    }
    return best;
  }

  // -------------------------------------------------------------------------
  // Continuous Rain & Carriage Ambience
  // -------------------------------------------------------------------------

  function setupAmbienceLayers() {
    const now = ctx.currentTime;

    // 1. Intense London Rain Layer (dark street wash + crisp drizzle)
    rainGainNode = ctx.createGain();
    rainGainNode.gain.setValueAtTime(0.0001, now);
    rainGainNode.connect(ambienceBus);

    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = pinkBuffer;
    rainSrc.loop = true;

    const rainBP = ctx.createBiquadFilter();
    rainBP.type = 'bandpass';
    rainBP.frequency.value = 1650;
    rainBP.Q.value = 0.55;

    const rainLP = ctx.createBiquadFilter();
    rainLP.type = 'lowpass';
    rainLP.frequency.value = 3400;

    const rainLow = ctx.createBiquadFilter();
    rainLow.type = 'lowpass';
    rainLow.frequency.value = 360;
    const rainLowGain = ctx.createGain();
    rainLowGain.gain.value = 0.45;

    rainSrc.connect(rainBP);
    rainBP.connect(rainLP);
    rainLP.connect(rainGainNode);

    rainSrc.connect(rainLow);
    rainLow.connect(rainLowGain);
    rainLowGain.connect(rainGainNode);
    rainSrc.start(now);

    // 2. Carriage Wheel & Street Rumble ('ride')
    wheelGainNode = ctx.createGain();
    wheelGainNode.gain.setValueAtTime(0.0001, now);
    wheelGainNode.connect(ambienceBus);

    const wheelSrc = ctx.createBufferSource();
    wheelSrc.buffer = pinkBuffer;
    wheelSrc.loop = true;

    const wheelBP = ctx.createBiquadFilter();
    wheelBP.type = 'bandpass';
    wheelBP.frequency.value = 125;
    wheelBP.Q.value = 1.3;

    const wheelLfo = ctx.createOscillator();
    wheelLfo.type = 'sine';
    wheelLfo.frequency.value = 2.2;
    const wheelLfoG = ctx.createGain();
    wheelLfoG.gain.value = 32;
    wheelLfo.connect(wheelLfoG);
    wheelLfoG.connect(wheelBP.frequency);

    wheelSrc.connect(wheelBP);
    wheelBP.connect(wheelGainNode);
    wheelSrc.start(now + 1.9);
    wheelLfo.start(now);
  }

  function applyMoodAmbience(mood, rampSec = 1.1) {
    if (!ctx) return;
    const p = MOOD_PROFILES[mood];
    const now = ctx.currentTime;

    rainGainNode.gain.cancelScheduledValues(now);
    rainGainNode.gain.setTargetAtTime(Math.max(0.0001, p.rainLevel * 0.25), now, rampSec * 0.35);

    wheelGainNode.gain.cancelScheduledValues(now);
    wheelGainNode.gain.setTargetAtTime(Math.max(0.0001, p.hoofLevel * 0.20), now, rampSec * 0.3);

    hallWetGain.gain.cancelScheduledValues(now);
    hallWetGain.gain.setTargetAtTime(p.reverbWet, now, rampSec * 0.35);

    echoWetGain.gain.cancelScheduledValues(now);
    echoWetGain.gain.setTargetAtTime(p.echoWet, now, rampSec * 0.35);
  }

  // -------------------------------------------------------------------------
  // Core Musical Instruments (Studio Grand Piano + Cinema Thriller Engine)
  // -------------------------------------------------------------------------

  /**
   * Plays a crisp, expressive studio Salamander Grand Piano note.
   * Supports punchy staccato ostinatos, bold hooks, thunderous bass octaves, and SFX routing.
   */
  function playGrandPiano(note, startTime, velocity = 0.75, durationSec = 1.4, opts = {}) {
    if (!samplesReady || pianoBuffers.length === 0 || velocity <= 0.005) return;

    const targetMidi = noteToMidi(note);
    const sample = findNearestSample(targetMidi);
    const rate = Math.pow(2, (targetMidi - sample.midi) / 12);

    const src = ctx.createBufferSource();
    src.buffer = sample.buffer;
    src.playbackRate.setValueAtTime(rate, startTime);

    // Dynamic brightness filter: crisp and present (NEVER muffled mud!)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const maxBright = opts.bright ?? 6800;
    const cutoff = clamp(maxBright * (0.48 + velocity * 0.62), 1600, 11000);
    lp.frequency.setValueAtTime(cutoff, startTime);
    lp.Q.value = 0.65;

    const gain = ctx.createGain();
    const peak = velocity * (opts.boost ?? 0.50);
    const attack = opts.staccato ? 0.0025 : 0.005;
    const maxSampleDur = Math.max(0.4, sample.buffer.duration / rate);
    const dur = Math.min(durationSec, maxSampleDur);
    const releaseStart = startTime + Math.max(attack + 0.04, dur * (opts.staccato ? 0.48 : 0.72));
    const stopAt = startTime + dur + (opts.staccato ? 0.14 : 0.35);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + attack);
    gain.gain.setValueAtTime(peak * (opts.staccato ? 0.85 : 0.94), releaseStart);
    gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    const pan = ctx.createStereoPanner();
    pan.pan.value = opts.pan ?? clamp(((targetMidi - 60) / 28) * 0.32, -0.38, 0.38);

    src.connect(lp);
    lp.connect(gain);
    gain.connect(pan);

    const targetBus = opts.toSfx ? sfxBus : pianoBus;
    pan.connect(targetBus);

    if (opts.toSfx && hallReverb) {
      const sfxVerb = ctx.createGain();
      sfxVerb.gain.value = opts.sfxVerb ?? 0.38;
      pan.connect(sfxVerb);
      sfxVerb.connect(hallReverb);
    }

    if (opts.echoSend && opts.echoSend > 0 && !opts.toSfx) {
      const send = ctx.createGain();
      send.gain.value = opts.echoSend;
      pan.connect(send);
      send.connect(echoInput);
    }

    src.start(startTime);
    src.stop(stopAt + 0.05);
  }

  /**
   * Hans Zimmer / BBC Sherlock Deep Cinema Timpani / Sub-Taiko Impact.
   */
  function playCinemaBoom(startTime, intensity = 0.8, opts = {}) {
    if (intensity <= 0.01) return;
    const targetBus = opts.toSfx ? sfxBus : rhythmBus;
    const longTail = Boolean(opts.epic);

    // Pitch-dropping sub body (96 Hz -> 36 Hz)
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(longTail ? 105 : 88, startTime);
    osc.frequency.exponentialRampToValueAtTime(longTail ? 34 : 38, startTime + (longTail ? 0.24 : 0.12));

    const gOsc = ctx.createGain();
    const peak = intensity * (longTail ? 0.56 : 0.38);
    const decay = longTail ? 1.55 : 0.52;
    gOsc.gain.setValueAtTime(0.0001, startTime);
    gOsc.gain.linearRampToValueAtTime(peak, startTime + 0.006);
    gOsc.gain.exponentialRampToValueAtTime(0.0001, startTime + decay);

    osc.connect(gOsc);
    gOsc.connect(targetBus);
    osc.start(startTime);
    osc.stop(startTime + decay + 0.06);

    // Leather drumhead punch transient
    const noise = ctx.createBufferSource();
    noise.buffer = whiteBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = longTail ? 180 : 220;
    bp.Q.value = 1.2;

    const gN = ctx.createGain();
    gN.gain.setValueAtTime(0.0001, startTime);
    gN.gain.linearRampToValueAtTime(intensity * 0.24, startTime + 0.004);
    gN.gain.exponentialRampToValueAtTime(0.0001, startTime + (longTail ? 0.28 : 0.11));

    noise.connect(bp);
    bp.connect(gN);
    gN.connect(targetBus);
    noise.start(startTime);
    noise.stop(startTime + 0.32);
  }

  /**
   * Tight Thriller Muted Tom / Percussion Accent (syncopated momentum!).
   */
  function playThrillerPerc(startTime, intensity = 0.55, high = false) {
    if (intensity <= 0.01) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    const startF = high ? 210 : 145;
    osc.frequency.setValueAtTime(startF, startTime);
    osc.frequency.exponentialRampToValueAtTime(startF * 0.58, startTime + 0.075);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = high ? 950 : 620;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(intensity * 0.22, startTime + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);

    const pan = ctx.createStereoPanner();
    pan.pan.value = high ? 0.24 : -0.22;

    osc.connect(lp);
    lp.connect(g);
    g.connect(pan);
    pan.connect(rhythmBus);

    osc.start(startTime);
    osc.stop(startTime + 0.17);
  }

  /**
   * Sharp Detective Clockwork / Escapement Tick & Syncopated Wood Rim.
   */
  function playClockworkTick(startTime, accent = false, level = 0.5) {
    if (level <= 0.01) return;

    const src = ctx.createBufferSource();
    src.buffer = whiteBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = accent ? 3600 : 2750;
    bp.Q.value = accent ? 6.5 : 8.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(level * (accent ? 0.11 : 0.062), startTime + 0.0012);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + (accent ? 0.022 : 0.013));

    const pan = ctx.createStereoPanner();
    pan.pan.value = accent ? 0.28 : -0.20;

    src.connect(bp);
    bp.connect(g);
    g.connect(pan);
    pan.connect(rhythmBus);

    src.start(startTime);
    src.stop(startTime + 0.032);
  }

  /**
   * Punchy Pulsing Thriller Bass (Tight 8th-note dark cinema cello/synth pulse).
   */
  function playThrillerBassPulse(note, startTime, durSec, level = 0.7) {
    if (level <= 0.01) return;
    const freq = midiToFreq(noteToMidi(note));

    const oscSaw = ctx.createOscillator();
    oscSaw.type = 'sawtooth';
    oscSaw.frequency.setValueAtTime(freq, startTime);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'sine';
    oscSub.frequency.setValueAtTime(freq * 0.5, startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(680, startTime);
    lp.frequency.exponentialRampToValueAtTime(165, startTime + Math.min(0.22, durSec * 0.85));
    lp.Q.value = 1.4;

    const g = ctx.createGain();
    const peak = level * 0.17;
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(peak, startTime + 0.008);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.45), startTime + durSec * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + 0.06);

    const gSub = ctx.createGain();
    gSub.gain.value = 0.62;

    oscSaw.connect(lp);
    oscSub.connect(gSub);
    gSub.connect(lp);
    lp.connect(g);
    g.connect(rhythmBus);

    const stopAt = startTime + durSec + 0.09;
    oscSaw.start(startTime);
    oscSub.start(startTime);
    oscSaw.stop(stopAt);
    oscSub.stop(stopAt);
  }

  /**
   * Dark Cinematic Low-String Swell (warm ensemble backing during climaxes & intro).
   */
  function playDarkStringSwell(notes, startTime, durSec, level = 0.6, opts = {}) {
    if (level <= 0.01) return;
    const targetBus = opts.toSfx ? sfxBus : swellBus;

    const bus = ctx.createGain();
    const peak = level * 0.085;
    const atk = Math.min(1.1, durSec * 0.35);
    const rel = Math.min(1.4, durSec * 0.35);
    const stopAt = startTime + durSec + rel + 0.08;

    bus.gain.setValueAtTime(0.0001, startTime);
    bus.gain.linearRampToValueAtTime(peak, startTime + atk);
    bus.gain.setValueAtTime(peak * 0.9, startTime + Math.max(atk + 0.05, durSec));
    bus.gain.exponentialRampToValueAtTime(0.0001, startTime + durSec + rel);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, startTime);
    lp.frequency.linearRampToValueAtTime(opts.bright ? 1550 : 1080, startTime + atk * 1.2);
    lp.frequency.linearRampToValueAtTime(620, startTime + durSec + rel);
    lp.Q.value = 0.7;

    lp.connect(bus);
    bus.connect(targetBus);

    for (const n of notes) {
      const f = midiToFreq(noteToMidi(n));
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, startTime);
        osc.detune.setValueAtTime(detune, startTime);
        osc.connect(lp);
        osc.start(startTime);
        osc.stop(stopAt);
      }
    }
  }

  /**
   * Energetic Cobblestone Horse Hoofbeats (locked tightly to 'ride' chase rhythm!).
   */
  function playCobblestoneHoof(startTime, intensity = 0.75, hoofIdx = 0) {
    if (intensity <= 0.01) return;
    const thudFreqs = [480, 560, 440, 520];
    const clackFreqs = [2150, 2480, 1950, 2300];
    const pans = [-0.22, 0.20, -0.14, 0.16];
    const i = hoofIdx % 4;

    const pan = ctx.createStereoPanner();
    pan.pan.value = pans[i];

    // Hollow cobblestone thud
    const s1 = ctx.createBufferSource();
    s1.buffer = whiteBuffer;
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.value = thudFreqs[i] * (0.94 + Math.random() * 0.12);
    bp1.Q.value = 3.4;
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, startTime);
    g1.gain.linearRampToValueAtTime(intensity * 0.18, startTime + 0.0025);
    g1.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.036);
    s1.connect(bp1);
    bp1.connect(g1);
    g1.connect(pan);

    // Iron horseshoe clack
    const s2 = ctx.createBufferSource();
    s2.buffer = whiteBuffer;
    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.value = clackFreqs[i] * (0.94 + Math.random() * 0.12);
    bp2.Q.value = 4.6;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, startTime);
    g2.gain.linearRampToValueAtTime(intensity * 0.10, startTime + 0.0018);
    g2.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.020);
    s2.connect(bp2);
    bp2.connect(g2);
    g2.connect(pan);

    pan.connect(rhythmBus);
    s1.start(startTime);
    s2.start(startTime);
    s1.stop(startTime + 0.05);
    s2.stop(startTime + 0.035);
  }

  // -------------------------------------------------------------------------
  // Bar-by-Bar Dynamic Thriller Scheduler
  // -------------------------------------------------------------------------

  function scheduleBar(barTime) {
    const profile = MOOD_PROFILES[currentMood];
    const phase = PHASES[phaseIdx];
    const bar = phase.bars[barIdx];

    const beatSec = 60 / profile.bpm;
    const barSec = beatSec * 4;
    const eighthSec = beatSec / 2;
    const sixteenthSec = beatSec / 4;

    const dyn = phase.intensity; // 0.58 .. 1.0 across 16-bar dramatic wave
    const isBuildBar = phaseIdx === 3 && barIdx === 3;
    const isClimax = phaseIdx === 2 || currentMood === 'intro';

    // Sync UI telemetry near audible bar start
    const uiDelay = Math.max(0, (barTime - ctx.currentTime) * 1000);
    const snapPhase = phase.name;
    const snapChord = bar.symbol;
    const snapBpm = profile.bpm;
    setTimeout(() => {
      if (!running) return;
      stateInfo.phaseName = snapPhase;
      stateInfo.chordSymbol = snapChord;
      stateInfo.bpm = snapBpm;
      emitState();
    }, uiDelay);

    // 1. Thunderous Cinema Grand Piano Bass Octaves on Beat 1 (and syncopated beat 2.5 in climax/intro/rain)
    const bassVel = (isClimax ? 0.92 : 0.76) * profile.pianoVel;
    playGrandPiano(bar.bassOct[0], barTime, bassVel * 0.95, beatSec * 2.6, {
      bright: profile.pianoBright * 0.75,
      boost: 0.58,
    });
    playGrandPiano(bar.bassOct[1], barTime + 0.006, bassVel, beatSec * 2.2, {
      bright: profile.pianoBright * 0.85,
      boost: 0.54,
    });

    if (isClimax || currentMood === 'rain') {
      // Dramatic syncopated low piano slam on beat 2.5 (tresillo thriller punch!)
      playGrandPiano(bar.bassOct[1], barTime + beatSec * 2.5, bassVel * 0.82, beatSec * 1.4, {
        bright: profile.pianoBright * 0.8,
        staccato: true,
      });
    }

    // 2. Driving Staccato Grand Piano Ostinato (The BBC Sherlock Motor!)
    const ostNotes = currentMood === 'ride' ? bar.ride8 : bar.ost8;
    // Tresillo-accented velocity curve (3 + 3 + 2 feel = instant detective groove!)
    const accentCurve = [0.88, 0.52, 0.58, 0.84, 0.52, 0.58, 0.80, 0.56];

    for (let i = 0; i < 8; i++) {
      // In breakdown phase (bars 0-1 of phase 3), create suspenseful syncopated gaps in 'night'/'rain'
      if (phaseIdx === 3 && barIdx < 2 && currentMood !== 'ride' && (i === 2 || i === 5 || i === 7)) {
        continue;
      }
      const jitter = (Math.random() - 0.5) * 0.006;
      const t = Math.max(ctx.currentTime, barTime + i * eighthSec + jitter);
      const vel = accentCurve[i] * profile.pianoVel * (0.78 + dyn * 0.22);

      playGrandPiano(ostNotes[i], t, vel, beatSec * profile.staccatoCut, {
        bright: profile.pianoBright,
        staccato: true,
        echoSend: i === 3 || i === 6 ? 0.22 : 0.0,
      });

      // Energetic 16th-note double-pick bursts in 'ride' and climax build bars!
      if ((currentMood === 'ride' && (i === 3 || i === 7)) || (isBuildBar && i >= 4)) {
        const t16 = t + sixteenthSec;
        playGrandPiano(ostNotes[(i + 1) % 8], t16, vel * 0.78, eighthSec * 0.7, {
          bright: profile.pianoBright * 1.08,
          staccato: true,
        });
      }
    }

    // 3. Bold Dramatic Piano Chords & Detective Hook Melody
    if (isClimax || currentMood === 'rain' || currentMood === 'intro') {
      // Dramatic full chord stab on beat 1 (and beat 3 in intro/rain)
      bar.chord.forEach((cn, idx) => {
        playGrandPiano(cn, barTime + idx * 0.012, 0.62 * profile.pianoVel * dyn, beatSec * 1.8, {
          bright: profile.pianoBright * 0.92,
        });
      });
    }

    // Iconic melodic hook plays in Intro, Phase 1 (Build), Phase 2 (Climax), and every alternate cycle in Phase 0
    const playHookNow =
      profile.hookActive &&
      (currentMood === 'intro' ||
        phaseIdx === 1 ||
        phaseIdx === 2 ||
        isBuildBar ||
        (phaseIdx === 0 && (cycleCount % 2 === 1 || barIdx >= 2)) ||
        (currentMood === 'map' && barIdx % 2 === 0));

    if (playHookNow) {
      for (const [hBeat, hNote, hVel, hDur] of bar.hook) {
        const t = barTime + hBeat * beatSec;
        playGrandPiano(hNote, t, hVel * profile.pianoVel * (0.82 + dyn * 0.18), hDur * beatSec * 1.15, {
          bright: profile.pianoBright * 1.12,
          staccato: currentMood === 'ride' || currentMood === 'map',
          echoSend: 0.36,
          boost: 0.56,
        });
      }
    }

    // 4. Pulsing Thriller Bass Ostinato (8th-note dark cinema momentum)
    if (profile.bassPulse > 0.05) {
      const bassNote = bar.bassOct[1];
      const pulseSteps = currentMood === 'map' ? [0, 3, 6] : [0, 1, 2, 3, 4, 5, 6, 7];
      for (const step of pulseSteps) {
        if (phaseIdx === 3 && barIdx < 2 && step % 2 === 1) continue;
        const accent = step === 0 || step === 3 || step === 6 ? 1.0 : 0.62;
        playThrillerBassPulse(
          bassNote,
          barTime + step * eighthSec,
          eighthSec * 0.88,
          profile.bassPulse * accent * (0.68 + dyn * 0.32)
        );
      }
    }

    // 5. Cinema Percussion: Deep Booms + Syncopated Thriller Toms + Build Rolls
    if (profile.drumLevel > 0.05) {
      const dLvl = profile.drumLevel * (0.72 + dyn * 0.28);

      // Beat 1 heavy cinema boom (extra epic on bar 0 of each phase or in intro!)
      playCinemaBoom(barTime, dLvl * (barIdx === 0 ? 1.05 : 0.85), {
        epic: barIdx === 0 && (isClimax || currentMood === 'intro'),
      });

      // Syncopated driving pulse (beat 2.5 and beat 4 in active phases)
      if (phaseIdx !== 3 || barIdx >= 2 || currentMood === 'ride' || currentMood === 'intro') {
        playCinemaBoom(barTime + beatSec * 2.5, dLvl * 0.68);
        playThrillerPerc(barTime + beatSec * 1.0, dLvl * 0.62, true);
        playThrillerPerc(barTime + beatSec * 3.0, dLvl * 0.72, false);
        playThrillerPerc(barTime + beatSec * 3.5, dLvl * 0.56, true);
      }

      // Dramatic crescendo timpani/tom roll on bar 16 launching back into Phase 0!
      if (isBuildBar) {
        for (let i = 0; i < 8; i++) {
          const ramp = 0.4 + (i / 7) * 0.75;
          playThrillerPerc(barTime + i * eighthSec, dLvl * ramp, i % 2 === 1);
          if (i >= 4) {
            playCinemaBoom(barTime + i * eighthSec, dLvl * ramp * 0.72);
          }
        }
      }
    }

    // 6. Crisp Clockwork Escapement Pulse (16th/8th detective focus!)
    if (profile.clockLevel > 0.05) {
      const steps = currentMood === 'map' || currentMood === 'night' ? 8 : 8;
      for (let i = 0; i < steps; i++) {
        playClockworkTick(barTime + i * eighthSec, i % 2 === 0, profile.clockLevel);
      }
      // Subtle 16th-note double-tick flair on beat 4 for pocket-watch realism
      playClockworkTick(barTime + beatSec * 3.25, false, profile.clockLevel * 0.7);
      playClockworkTick(barTime + beatSec * 3.75, true, profile.clockLevel * 0.8);
    }

    // 7. Energetic Cobblestone Hoofbeats in 'ride' (tight galloping rhythm!)
    if (profile.hoofLevel > 0.05) {
      // Galloping 4/4 hansom-cab pattern synced to 132 BPM: da-da-DUM / da-da-DUM
      const gallop = [
        { b: 0.00, v: 0.95, idx: 0 },
        { b: 0.50, v: 0.62, idx: 1 },
        { b: 0.75, v: 0.78, idx: 2 },
        { b: 1.00, v: 0.90, idx: 3 },
        { b: 1.50, v: 0.58, idx: 0 },
        { b: 2.00, v: 0.96, idx: 1 },
        { b: 2.50, v: 0.64, idx: 2 },
        { b: 2.75, v: 0.80, idx: 3 },
        { b: 3.00, v: 0.92, idx: 0 },
        { b: 3.50, v: 0.68, idx: 1 },
      ];
      for (const h of gallop) {
        const micro = (Math.random() - 0.5) * 0.008;
        playCobblestoneHoof(Math.max(ctx.currentTime, barTime + h.b * beatSec + micro), h.v * profile.hoofLevel, h.idx);
      }
    }

    // 8. Dramatic Dark String Swells (in Intro, Climax, Rain & Build bars)
    if (profile.stringSwell > 0.1 && (isClimax || currentMood === 'rain' || isBuildBar || barIdx === 0)) {
      const swellLvl = profile.stringSwell * (isClimax ? 1.0 : 0.68);
      playDarkStringSwell(bar.chord.slice(0, 3), barTime, barSec * 0.95, swellLvl, {
        bright: isClimax || isBuildBar,
      });
    }

    // Advance bar / 16-bar dramatic arc
    barIdx += 1;
    if (barIdx >= phase.bars.length) {
      barIdx = 0;
      phaseIdx = (phaseIdx + 1) % PHASES.length;
      if (phaseIdx === 0) cycleCount += 1;
    }

    return barSec;
  }

  function schedulerTick() {
    if (!running || !ctx || !samplesReady) return;
    const lookaheadSec = 0.25;
    while (nextBarTime < ctx.currentTime + lookaheadSec) {
      nextBarTime += scheduleBar(nextBarTime);
    }
  }

  function ambienceTick() {
    if (!running || !ctx) return;
    const p = MOOD_PROFILES[currentMood];
    // Crisp London street raindrops in heavy rain
    if (p.rainLevel > 0.25) {
      const count = p.rainLevel > 0.6 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        if (Math.random() < p.rainLevel) {
          const t = ctx.currentTime + Math.random() * 0.24;
          const src = ctx.createBufferSource();
          src.buffer = whiteBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1800 + Math.random() * 2200;
          bp.Q.value = 5.0;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(p.rainLevel * 0.018, t + 0.002);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.025);
          const pan = ctx.createStereoPanner();
          pan.pan.value = Math.random() * 1.4 - 0.7;
          src.connect(bp);
          bp.connect(g);
          g.connect(pan);
          pan.connect(ambienceBus);
          src.start(t);
          src.stop(t + 0.04);
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Tactile UI & Dramatic Game SFX: paper, pageTurn, pen, bell, clue, solved
  // -------------------------------------------------------------------------

  function sfxPaper() {
    const now = ctx.currentTime + 0.005;
    // Broadsheet newspaper unfold: 3 layered fluttering filtered-noise bursts + low paper thump
    const bursts = [
      { dt: 0.00, dur: 0.16, f0: 900,  f1: 2400, q: 1.4, g: 0.28, pan: -0.18 },
      { dt: 0.09, dur: 0.22, f0: 1500, f1: 3100, q: 1.8, g: 0.34, pan: 0.15 },
      { dt: 0.21, dur: 0.19, f0: 1100, f1: 1950, q: 1.5, g: 0.24, pan: -0.05 },
    ];
    for (const b of bursts) {
      const t = now + b.dt;
      const src = ctx.createBufferSource();
      src.buffer = whiteBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(b.f0, t);
      bp.frequency.exponentialRampToValueAtTime(b.f1, t + b.dur);
      bp.Q.value = b.q;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(b.g, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + b.dur);

      const pan = ctx.createStereoPanner();
      pan.pan.value = b.pan;

      src.connect(bp);
      bp.connect(g);
      g.connect(pan);
      pan.connect(sfxBus);
      src.start(t);
      src.stop(t + b.dur + 0.04);
    }

    // Warm paper-body snap thump
    const body = ctx.createBufferSource();
    body.buffer = whiteBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;
    const gB = ctx.createGain();
    gB.gain.setValueAtTime(0.0001, now + 0.11);
    gB.gain.linearRampToValueAtTime(0.24, now + 0.13);
    gB.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    body.connect(lp);
    lp.connect(gB);
    gB.connect(sfxBus);
    body.start(now + 0.11);
    body.stop(now + 0.30);
  }

  function sfxPageTurn() {
    const now = ctx.currentTime + 0.005;
    // Silky crisp page turn sweep + soft landing pat
    const src = ctx.createBufferSource();
    src.buffer = whiteBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.exponentialRampToValueAtTime(3400, now + 0.11);
    bp.frequency.exponentialRampToValueAtTime(1400, now + 0.24);
    bp.Q.value = 2.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.30, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    const pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(0.28, now);
    pan.pan.linearRampToValueAtTime(-0.28, now + 0.24);

    src.connect(bp);
    bp.connect(g);
    g.connect(pan);
    pan.connect(sfxBus);
    src.start(now);
    src.stop(now + 0.30);

    // Soft settled page pat
    const pat = ctx.createBufferSource();
    pat.buffer = whiteBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 480;
    const gP = ctx.createGain();
    gP.gain.setValueAtTime(0.0001, now + 0.19);
    gP.gain.linearRampToValueAtTime(0.14, now + 0.205);
    gP.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    pat.connect(lp);
    lp.connect(gP);
    gP.connect(sfxBus);
    pat.start(now + 0.19);
    pat.stop(now + 0.30);
  }

  function sfxPen() {
    const now = ctx.currentTime + 0.005;
    // Fountain-pen / quill nib scratching across heavy notebook paper (4 quick micro-strokes)
    const strokes = [
      { dt: 0.00, dur: 0.065, f0: 2800, f1: 4200, g: 0.17 },
      { dt: 0.075, dur: 0.055, f0: 3600, f1: 2500, g: 0.14 },
      { dt: 0.145, dur: 0.080, f0: 2600, f1: 4600, g: 0.19 },
      { dt: 0.245, dur: 0.045, f0: 3200, f1: 2400, g: 0.12 },
    ];
    for (const s of strokes) {
      const t = now + s.dt;
      const src = ctx.createBufferSource();
      src.buffer = whiteBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(s.f0, t);
      bp.frequency.linearRampToValueAtTime(s.f1, t + s.dur);
      bp.Q.value = 4.8;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(s.g, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(sfxBus);
      src.start(t);
      src.stop(t + s.dur + 0.03);
    }
  }

  function sfxBell() {
    const now = ctx.currentTime + 0.005;
    // Noble Victorian brass carriage / desk bell (authentic metallic partials + clapper strike)
    const baseFreq = 1174.66; // D6 — fits D minor soundtrack harmoniously!
    const partials = [
      { ratio: 1.000, g: 0.34, d: 1.35 },
      { ratio: 2.000, g: 0.20, d: 0.95 },
      { ratio: 2.756, g: 0.16, d: 0.62 },
      { ratio: 4.070, g: 0.10, d: 0.38 },
      { ratio: 5.404, g: 0.06, d: 0.22 },
    ];

    const bellBus = ctx.createGain();
    bellBus.gain.value = 0.52;
    bellBus.connect(sfxBus);

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.ratio, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.g, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.d);
      osc.connect(g);
      g.connect(bellBus);
      osc.start(now);
      osc.stop(now + p.d + 0.05);
    }

    // Tiny brass clapper strike transient
    const hit = ctx.createBufferSource();
    hit.buffer = whiteBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 3800;
    const gH = ctx.createGain();
    gH.gain.setValueAtTime(0.0001, now);
    gH.gain.linearRampToValueAtTime(0.18, now + 0.0015);
    gH.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    hit.connect(hp);
    hp.connect(gH);
    gH.connect(sfxBus);
    hit.start(now);
    hit.stop(now + 0.03);
  }

  function sfxClue() {
    const now = ctx.currentTime + 0.01;
    // Dramatic, thrilling "Heureka / Spur entdeckt!" dopamine hit!
    playCinemaBoom(now, 0.90, { toSfx: true, epic: true });
    playGrandPiano('D1', now, 0.92, 2.2, { toSfx: true, bright: 5200, boost: 0.62 });
    playGrandPiano('D2', now + 0.01, 0.92, 2.2, { toSfx: true, bright: 6800, boost: 0.58 });

    // Razor-sharp ascending Sherlock harmonic-minor deduction flourish
    const notes = [
      { n: 'D4',  dt: 0.04, v: 0.78 },
      { n: 'F4',  dt: 0.11, v: 0.82 },
      { n: 'A4',  dt: 0.18, v: 0.88 },
      { n: 'C#5', dt: 0.25, v: 0.92 },
      { n: 'D5',  dt: 0.34, v: 0.98 },
      { n: 'A5',  dt: 0.40, v: 0.84 },
    ];
    for (const item of notes) {
      playGrandPiano(item.n, now + item.dt, item.v, 2.2 - item.dt, {
        toSfx: true,
        bright: 8800,
        boost: 0.56,
        sfxVerb: 0.45,
      });
    }

    // Crisp silver chime accent on the peak D5
    const chime = ctx.createOscillator();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(midiToFreq(noteToMidi('D6')), now + 0.34);
    const gC = ctx.createGain();
    gC.gain.setValueAtTime(0.0001, now + 0.34);
    gC.gain.linearRampToValueAtTime(0.11, now + 0.346);
    gC.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
    chime.connect(gC);
    gC.connect(sfxBus);
    chime.start(now + 0.34);
    chime.stop(now + 1.65);
  }

  function sfxSolved() {
    const now = ctx.currentTime + 0.02;
    // Grandiose, triumphant Sherlock Holmes finale! (Gm -> A7 -> Massive D Major across 4 octaves!)

    // Step 1: Dramatic Gm chord hit
    playCinemaBoom(now, 0.78, { toSfx: true });
    ['G1', 'G2', 'D3', 'Bb3', 'G4'].forEach((n, i) => {
      playGrandPiano(n, now + i * 0.015, 0.82, 0.95, { toSfx: true, bright: 7200 });
    });

    // Step 2: Bold A7 dominant lift
    const t2 = now + 0.62;
    playCinemaBoom(t2, 0.85, { toSfx: true });
    ['A1', 'A2', 'E3', 'C#4', 'G4', 'A4'].forEach((n, i) => {
      playGrandPiano(n, t2 + i * 0.014, 0.88, 0.95, { toSfx: true, bright: 7800 });
    });

    // Step 3: Triumphant Cinema D Major Explosion!
    const t3 = now + 1.24;
    playCinemaBoom(t3, 1.0, { toSfx: true, epic: true });
    playDarkStringSwell(['D2', 'A2', 'D3', 'F#3', 'A3'], t3, 2.8, 0.95, { toSfx: true, bright: true });

    const grandChord = [
      { n: 'D1',  dt: 0.00, v: 0.96 },
      { n: 'D2',  dt: 0.02, v: 0.96 },
      { n: 'A2',  dt: 0.05, v: 0.86 },
      { n: 'D3',  dt: 0.08, v: 0.88 },
      { n: 'F#3', dt: 0.11, v: 0.88 },
      { n: 'A3',  dt: 0.14, v: 0.90 },
      { n: 'D4',  dt: 0.18, v: 0.92 },
      { n: 'F#4', dt: 0.22, v: 0.94 },
      { n: 'A4',  dt: 0.26, v: 0.94 },
      { n: 'D5',  dt: 0.31, v: 0.98 },
      { n: 'F#5', dt: 0.37, v: 0.86 },
    ];
    for (const c of grandChord) {
      playGrandPiano(c.n, t3 + c.dt, c.v, 3.8, {
        toSfx: true,
        bright: 9200,
        boost: 0.56,
        sfxVerb: 0.52,
      });
    }

    // Triumphant brass-bell harmonic overtone
    const bellF = midiToFreq(noteToMidi('D5'));
    [1.0, 2.0, 3.0].forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(bellF * ratio, t3 + 0.04);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t3 + 0.04);
      g.gain.linearRampToValueAtTime(0.12 / (idx + 1), t3 + 0.055);
      g.gain.exponentialRampToValueAtTime(0.0001, t3 + 2.8 - idx * 0.5);
      osc.connect(g);
      g.connect(sfxBus);
      osc.start(t3 + 0.04);
      osc.stop(t3 + 3.0);
    });
  }

  // -------------------------------------------------------------------------
  // Public Control API
  // -------------------------------------------------------------------------

  async function start(initialMood) {
    if (initialMood && VALID_MOODS.has(initialMood)) {
      currentMood = initialMood;
    }

    ensureAudioGraph();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    await loadSamples();

    if (stopTimeout) {
      clearTimeout(stopTimeout);
      stopTimeout = null;
    }

    const now = ctx.currentTime;
    // Fast, punchy 0.35s fade-in so the opening hook hits immediately!
    musicFadeGain.gain.cancelScheduledValues(now);
    musicFadeGain.gain.setValueAtTime(Math.max(0.0001, musicFadeGain.gain.value), now);
    musicFadeGain.gain.linearRampToValueAtTime(1.0, now + 0.35);

    applyMoodAmbience(currentMood, 0.9);

    if (!running) {
      running = true;
      barIdx = 0;
      phaseIdx = 0;
      nextBarTime = now + 0.05;

      // Instant Goosebump Cinema Opening Hit when starting in 'intro'
      if (currentMood === 'intro') {
        playCinemaBoom(now + 0.04, 1.0, { epic: true });
      }

      schedulerTick();
      schedulerTimer = setInterval(schedulerTick, 80);
      ambienceTimer = setInterval(ambienceTick, 240);
    }

    stateInfo.running = true;
    stateInfo.playing = true;
    stateInfo.mood = currentMood;
    stateInfo.bpm = MOOD_PROFILES[currentMood].bpm;
    emitState();
  }

  function stop() {
    if (!ctx) return;
    const now = ctx.currentTime;

    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (ambienceTimer) {
      clearInterval(ambienceTimer);
      ambienceTimer = null;
    }

    running = false;
    stateInfo.running = false;
    stateInfo.playing = false;
    emitState();

    musicFadeGain.gain.cancelScheduledValues(now);
    musicFadeGain.gain.setValueAtTime(Math.max(0.0001, musicFadeGain.gain.value), now);
    musicFadeGain.gain.linearRampToValueAtTime(0.0001, now + 0.65);

    if (stopTimeout) clearTimeout(stopTimeout);
    stopTimeout = setTimeout(() => {
      if (!running && ctx && ctx.state === 'running') {
        rainGainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
        wheelGainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
      }
    }, 750);
  }

  function setMood(mood) {
    if (!VALID_MOODS.has(mood)) {
      console.warn(`[HolmesSoundtrack] Unbekannter Modus "${mood}". Erlaubt: intro, night, rain, ride, map.`);
      return;
    }
    const changed = currentMood !== mood;
    currentMood = mood;
    stateInfo.mood = mood;
    stateInfo.bpm = MOOD_PROFILES[mood].bpm;

    if (ctx && running) {
      applyMoodAmbience(mood, 0.9);
      if (changed) {
        // Trigger an immediate subtle cinema transition accent when entering 'intro' or 'ride'
        if (mood === 'intro') {
          phaseIdx = 0;
          barIdx = 0;
          playCinemaBoom(ctx.currentTime + 0.03, 0.95, { epic: true });
        }
        // Keep transitions snappy (< 1.2s wait to feel the new tempo & energy immediately!)
        if (nextBarTime - ctx.currentTime > 1.25) {
          nextBarTime = ctx.currentTime + 0.55;
        }
      }
    }
    emitState();
  }

  function setVolume(v) {
    const vol = clamp(Number(v), 0, 1);
    if (Number.isNaN(vol)) return;
    masterVolume = vol;
    stateInfo.volume = vol;
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(vol, now, 0.035);
    }
    emitState();
  }

  async function playSfx(name) {
    if (!VALID_SFX.has(name)) {
      console.warn(`[HolmesSoundtrack] Unbekannter SFX "${name}". Erlaubt: paper, pageTurn, pen, bell, clue, solved.`);
      return;
    }
    ensureAudioGraph();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Piano-based SFX need the studio samples; pure noise/brass SFX fire instantly!
    if (name === 'clue' || name === 'solved') {
      await loadSamples();
    }

    switch (name) {
      case 'paper':    sfxPaper(); break;
      case 'pageTurn': sfxPageTurn(); break;
      case 'pen':      sfxPen(); break;
      case 'bell':     sfxBell(); break;
      case 'clue':     sfxClue(); break;
      case 'solved':   sfxSolved(); break;
    }
  }

  function isRunning() {
    return running;
  }

  function destroy() {
    stop();
    listeners.clear();
    if (ctx) {
      const c = ctx;
      ctx = null;
      c.close().catch(() => {});
    }
  }

  return {
    start,
    stop,
    setMood,
    setVolume,
    playSfx,
    isRunning,
    // Convenience aliases & UI inspection helpers
    playStinger: playSfx,
    isPlaying: isRunning,
    preload: loadSamples,
    destroy,
    getMood: () => currentMood,
    getVolume: () => masterVolume,
    getState: () => ({ ...stateInfo }),
    getAnalyser: () => analyser,
    onStateChange: (cb) => {
      if (typeof cb === 'function') listeners.add(cb);
      return () => listeners.delete(cb);
    },
  };
}

export default createHolmesSoundtrack;
