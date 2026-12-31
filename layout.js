// ============================================================
// BEBAUUNG — Terrassenhäuser entlang der Straßen, geprüft gegen ein
// Belegungsraster (10 cm-Maß der Karte). Kein Haus kann auf Straße,
// Gleis, Ufer, Park oder Wahrzeichen stehen.
// ============================================================
import {
  WORLD_W, WORLD_D, RIVER, RIVER_HW, riverNearest, PARKS, LANDMARKS, ROAD_EDGES, ROAD_CLEAR, ROAD_HW,
  VIADUCTS, TRACKS, distToSegment, distToRoad, BRIDGES, BANK_OFF, isInPark,
} from './data.js';

let seed = 188811;
export function rand() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }

const RES = 10, GW = WORLD_W * RES, GD = WORLD_D * RES;
export const FREE = 0, ROAD = 1, WATER = 2, PARK = 3, MARK = 4, RAIL = 5, HOUSE = 6, EDGE = 7;
export const grid = new Uint8Array(GW * GD);
export const heights = new Float32Array(GW * GD);
const ix = x => Math.floor((x + WORLD_W / 2) * RES), iz = z => Math.floor((z + WORLD_D / 2) * RES);
export const cellAt = (x, z) => { const i = ix(x), j = iz(z); return i < 0 || j < 0 || i >= GW || j >= GD ? EDGE : grid[j * GW + i]; };
export const heightAt = (x, z) => { const i = ix(x), j = iz(z); return i < 0 || j < 0 || i >= GW || j >= GD ? 0 : heights[j * GW + i]; };

function stampArea(x0, z0, x1, z1, test, val, h = 0) {
  for (let j = Math.max(0, iz(z0)); j <= Math.min(GD - 1, iz(z1)); j++)
    for (let i = Math.max(0, ix(x0)); i <= Math.min(GW - 1, ix(x1)); i++) {
      const x = (i + 0.5) / RES - WORLD_W / 2, z = (j + 0.5) / RES - WORLD_D / 2;
      if (test(x, z)) { const k = j * GW + i; grid[k] = val; if (h > heights[k]) heights[k] = h; }
    }
}
const stampSeg = (p, q, r, val, h) => stampArea(Math.min(p[0], q[0]) - r, Math.min(p[1], q[1]) - r, Math.max(p[0], q[0]) + r, Math.max(p[1], q[1]) + r,
  (x, z) => distToSegment(x, z, p[0], p[1], q[0], q[1]) < r, val, h);

export const LEGEND = { x: 51.5, z: 42.5, hw: 10.6, hd: 7.6 };
export function buildLayout() {
  const B = 1.1;
  stampArea(-64, -52, 64, 52, (x, z) => Math.abs(x) > 64 - B || Math.abs(z) > 52 - B, EDGE);
  stampArea(LEGEND.x - LEGEND.hw - .5, LEGEND.z - LEGEND.hd - .5, 64, 52, () => true, EDGE);
  for (const r of RIVER) { const R = RIVER_HW + 0.55; stampArea(r.x - R, r.z - R, r.x + R, r.z + R, (x, z) => Math.hypot(x - r.x, z - r.z) < R, WATER); }
  for (const p of PARKS) stampArea(p.x - p.rx - 1, p.z - p.rz - 1, p.x + p.rx + 1, p.z + p.rz + 1, (x, z) => {
    const a = (x - p.x) / (p.rx + .35), b = (z - p.z) / (p.rz + .35); return p.rect ? Math.max(Math.abs(a), Math.abs(b)) < 1 : a * a + b * b < 1;
  }, PARK);
  for (const v of VIADUCTS) for (let i = 1; i < v.length; i++) stampSeg(v[i - 1], v[i], 0.95, RAIL, 3.4);
  for (const v of TRACKS) stampSeg(v[0], v[1], 1.7, RAIL, 0);
  for (const e of ROAD_EDGES) stampSeg(e.p, e.q, ROAD_CLEAR, ROAD, 0);
  // Höhe der Viadukte auch über den Straßen merken (Kamera-Freiraum)
  for (const l of LANDMARKS) {
    const m = 0.4;
    if (Array.isArray(l.fp)) stampArea(l.x - l.fp[0] - m, l.z - l.fp[1] - m, l.x + l.fp[0] + m, l.z + l.fp[1] + m, (x, z) => cellAt(x, z) !== ROAD, MARK, l.top);
    else stampArea(l.x - 6, l.z - 6, l.x + 6, l.z + 6, (x, z) => Math.hypot(x - l.x, z - l.z) < l.fp + m, MARK, l.top);
  }

  const houses = [];
  const tryPlace = (x, z, w, d, rot, h, extra) => {
    const c = Math.cos(rot), s = Math.sin(rot), n = Math.ceil(w / 0.11), m = Math.ceil(d / 0.11), cells = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const a = (i / n - .5) * (w - .1), b = (j / m - .5) * (d - .1);
      const px = x + a * c + b * s, pz = z - a * s + b * c;
      const gi = ix(px), gj = iz(pz);
      if (gi < 0 || gj < 0 || gi >= GW || gj >= GD) return false;
      const k = gj * GW + gi;
      if (grid[k] !== FREE) return false;
      cells.push(k);
    }
    for (const k of cells) { grid[k] = HOUSE; heights[k] = Math.max(heights[k], h * 1.45); }
    houses.push({ x, z, w, d, h, rot, ...extra });
    return true;
  };
  const cityness = (x, z) => Math.exp(-(((x - 22) / 34) ** 2 + ((z + 6) / 22) ** 2));

  // Reihen parallel zu jeder Straße: Vorderhaus | Hof | Hinterhaus | Gasse | …
  const RINGS = [];
  let off = ROAD_CLEAR;
  for (let k = 0; k < 9; k++) {
    const d = k === 0 ? 1.45 : 1.3;
    RINGS.push({ o: off + d / 2, d, face: k % 2 === 0 ? 1 : -1 });
    off += d + (k % 2 === 0 ? 0.42 : 0.95);
  }
  RINGS.forEach((ring, k) => {
    for (const e of ROAD_EDGES) {
      if (e.bridge) continue;
      const dx = e.q[0] - e.p[0], dz = e.q[1] - e.p[1], L = Math.hypot(dx, dz), tx = dx / L, tz = dz / L;
      for (const side of [1, -1]) {
        const nx = -tz * side, nz = tx * side;           // vom Straßenrand weg
        const rot = Math.atan2(-nx * ring.face, -nz * ring.face);   // Front (+z) zur Straße/Gasse
        let s = -ring.o * 0.5, run = 0, style = Math.floor(rand() * 4), hBase = 0, maxRun = 6 + rand() * 6;
        while (s < L + ring.o * 0.5) {
          if (run > maxRun) { s += 0.95; run = 0; maxRun = 6 + rand() * 6; hBase = 0; style = Math.floor(rand() * 4); }
          const cx = e.p[0] + tx * s + nx * ring.o, cz = e.p[1] + tz * s + nz * ring.o;
          const cty = cityness(cx, cz), south = cz > 6 && cx > 4;
          if (!hBase) hBase = 1.35 + rand() * 0.75 + cty * 0.7 + (k === 0 ? 0.25 : 0);
          const grand = k === 0 && rand() < 0.07 + cty * 0.08, ware = south && riverNearest(cx, cz).d < 9 && rand() < .7;
          let w = grand ? 1.9 + rand() * .7 : ware ? 1.5 + rand() * .6 : 0.82 + rand() * 0.42;
          const d = ring.d;
          let ok = false;
          for (let a = 0; a < 2 && !ok; a++) {
            const x = e.p[0] + tx * (s + w / 2) + nx * ring.o, z = e.p[1] + tz * (s + w / 2) + nz * ring.o;
            const h = grand ? hBase + .45 + rand() * .4 : hBase + (rand() - .5) * .22;
            ok = tryPlace(x, z, w, d, rot, h, { kind: grand ? 'grand' : ware ? 'ware' : 'row', style, front: k === 0, r: rand(), r2: rand() });
            if (!ok) w = 0.72;
          }
          if (ok) { s += w; run += w; } else { s += 0.22; if (run) { run = 0; hBase = 0; } }
        }
      }
    }
  });
  // Lücken füllen: kleine Hinterhäuser
  for (let i = 0; i < 9000; i++) {
    const x = (rand() - .5) * 125, z = (rand() - .5) * 101;
    if (cellAt(x, z) !== FREE) continue;
    tryPlace(x, z, .8 + rand() * .5, .9 + rand() * .4, Math.floor(rand() * 4) * Math.PI / 2 + (rand() - .5) * .2, 1 + rand() * .7, { kind: 'row', style: Math.floor(rand() * 4), front: false, r: rand(), r2: rand() });
  }

  // ---------- Gaslaternen ----------
  const lamps = [];
  const farFrom = (x, z, d) => lamps.every(l => Math.abs(l.x - x) > d || Math.hypot(l.x - x, l.z - z) > d);
  for (const e of ROAD_EDGES) {
    const dx = e.q[0] - e.p[0], dz = e.q[1] - e.p[1], L = Math.hypot(dx, dz);
    if (e.bridge) {
      for (const u of [-3.4, -1.15, 1.15, 3.4]) for (const v of [-1.18, 1.18]) {
        const x = (e.p[0] + e.q[0]) / 2 + dx / L * u - dz / L * v, z = (e.p[1] + e.q[1]) / 2 + dz / L * u + dx / L * v;
        lamps.push({ x, z, bridge: true, u, big: true });
      }
      continue;
    }
    const n = Math.max(1, Math.round(L / 3.1));
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, sd = i % 2 ? 1 : -1, x = e.p[0] + dx * t - dz / L * 1.34 * sd, z = e.p[1] + dz * t + dx / L * 1.34 * sd;
      if (distToRoad(x, z) > ROAD_HW + .1 && farFrom(x, z, 1.7) && Math.abs(x) < 63 && Math.abs(z) < 51 && cellAt(x, z) !== RAIL) lamps.push({ x, z, big: true });
    }
  }
  for (let i = 4; i < RIVER.length; i += 4) for (const sd of [1, -1]) {      // Laternen auf der Ufermauer
    const r = RIVER[i], x = r.x + r.nx * (RIVER_HW + .16) * sd, z = r.z + r.nz * (RIVER_HW + .16) * sd;
    if (Math.abs(x) > 63 || Math.abs(z) > 51 || BRIDGES.some(b => Math.abs((x - b.x) * -b.nz + (z - b.z) * b.nx) < 1.9 && Math.hypot(x - b.x, z - b.z) < 8)) continue;
    if (farFrom(x, z, 1.5)) lamps.push({ x, z, bank: true, big: true });
  }
  for (let i = 0, n = 0; i < 14000 && n < 420; i++) {                        // Funzeln in den Gassen
    const x = (rand() - .5) * 124, z = (rand() - .5) * 100;
    if (cellAt(x, z) === FREE && farFrom(x, z, 2.6)) { lamps.push({ x, z, big: false }); n++; }
  }
  const lane = [];
  for (let i = 0; i < 9000 && lane.length < 330; i++) {                      // Hof- und Straßenbäume
    const x = (rand() - .5) * 124, z = (rand() - .5) * 100;
    if ([[0, 0], [.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(o => cellAt(x + o[0], z + o[1]) === FREE) && farFrom(x, z, .6)) lane.push({ x, z, s: .34 + rand() * .22 });
  }
  return { houses, lamps, laneTrees: lane };
}
