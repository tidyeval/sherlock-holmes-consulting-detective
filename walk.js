// ============================================================
// GEHWEGE — Netz aus Bürgersteigen, Übergängen und Parkwegen (ohne THREE, wird von ./check geprüft).
// Jede Strecke ist gegen das Belegungsraster geprüft: kein Haus, kein Wahrzeichen, kein Wasser, kein Gleis.
// ============================================================
import { ROAD_EDGES, ROAD_HW, PARKS, LAKES, LANDMARKS, VIADUCTS, RIVER_HW, distToRoad, distToSegment, distToThames, WORLD_W, WORLD_D } from './data.js';
import { cellAt, rand, HOUSE, MARK, WATER, RAIL, EDGE } from './layout.js';

const MID = 1.36, LANE = .12;     // Gehwegmitte; links und rechts der Laternen je eine Spur (Rechtsverkehr)
const BLOCKED = [HOUSE, MARK, WATER, RAIL, EDGE];
const lakeHit = (x, z, r) => LAKES.some(l => { const c = Math.cos(l[4]), s = Math.sin(l[4]), dx = x - l[0], dz = z - l[1]; return ((dx * c - dz * s) / (l[2] + r)) ** 2 + ((dx * s + dz * c) / (l[3] + r)) ** 2 < 1; });
const markHit = (x, z, r) => LANDMARKS.some(m => Array.isArray(m.fp) ? Math.abs(x - m.x) < m.fp[0] + r && Math.abs(z - m.z) < m.fp[1] + r : Math.hypot(x - m.x, z - m.z) < m.fp + r);
const railHit = (x, z) => VIADUCTS.some(v => v.some((p, i) => i && distToSegment(x, z, v[i - 1][0], v[i - 1][1], p[0], p[1]) < 1.1));
export const walkable = (x, z) => Math.abs(x) < WORLD_W / 2 - 1 && Math.abs(z) < WORLD_D / 2 - 1 && !BLOCKED.includes(cellAt(x, z)) && distToThames(x, z) > RIVER_HW + .7 && !lakeHit(x, z, .15) && !markHit(x, z, .08) && !railHit(x, z);
const clear = (a, b, w = .2) => { const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l, n = Math.ceil(l / .12); for (let i = 0; i <= n; i++) for (const o of [-w, 0, w]) if (!walkable(a.x + dx * l * i / n - dz * o, a.z + dz * l * i / n + dx * o)) return false; return true; };

/** Knoten {x,z,to:[Index]}, Strecken [a,b,Länge]; trees = Hindernisse in Parks */
export function buildWalkNet(trees = []) {
  const N = [], runs = [], join = (a, b) => { N[a].to.push(b); N[b].to.push(a); }, add = (x, z, park = -1) => N.push({ x, z, to: [], park }) - 1;
  for (const e of ROAD_EDGES) {
    if (e.bridge) continue;
    const L = Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]), dx = (e.q[0] - e.p[0]) / L, dz = (e.q[1] - e.p[1]) / L;
    for (const sd of [1, -1]) {
      const at = s => [e.p[0] + dx * s - dz * MID * sd, e.p[1] + dz * s + dx * MID * sd], close = (a, b) => { a += .15; b -= .15; if (b - a < .8) return; const i = add(...at(a)), j = add(...at(b)); join(i, j); runs.push([i, j, b - a]); };
      let from = null, s = 0;
      for (; s <= L; s += .1) { const [x, z] = at(s), ok = distToRoad(x, z) > ROAD_HW + .05 && [-.2, 0, .2].every(o => walkable(x - dz * o, z + dx * o)); if (ok && from === null) from = s; if (!ok && from !== null) { close(from, s - .1); from = null; } }
      if (from !== null) close(from, s - .1);
    }
  }
  const street = N.length;   // Straßenecken und Übergänge
  for (let i = 0; i < street; i++) for (let j = i + 1; j < street; j++) { const d = Math.hypot(N[i].x - N[j].x, N[i].z - N[j].z); if (d < 3.4 && !N[i].to.includes(j) && clear(N[i], N[j])) join(i, j); }
  PARKS.forEach((p, q) => {
    const first = N.length, want = Math.min(26, Math.round(p.rx * p.rz * .45) + 4), inside = (x, z) => { const a = (x - p.x) / (p.rx - .4), b = (z - p.z) / (p.rz - .4); return (p.rect ? Math.max(Math.abs(a), Math.abs(b)) : Math.hypot(a, b)) < 1; };
    const free = (a, b) => clear(a, b) && trees.every(t => distToSegment(t.x, t.z, a.x, a.z, b.x, b.z) > .26);
    for (let i = 0; i < want * 12 && N.length - first < want; i++) { const x = p.x + (rand() * 2 - 1) * p.rx, z = p.z + (rand() * 2 - 1) * p.rz, o = { x, z }; if (inside(x, z) && free(o, { x: x + .01, z })) add(x, z, q); }
    for (let i = first; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const l = Math.hypot(N[i].x - N[j].x, N[i].z - N[j].z); if (l > .9 && l < 7 && free(N[i], N[j])) { join(i, j); runs.push([i, j, l * .35]); } }
  });
  return { nodes: N, runs };
}

/** Geht von Knoten zu Knoten, rechts der Laternen; home hält Streifenpolizisten in der Nähe ihrer Wache. */
export class Walker {
  constructor(net, [a, b], t, v, home = null) { this.net = net; this.v = v; this.home = home; this.go(a, b); const [p, q] = this.way; this.x = p[0] + (q[0] - p[0]) * t; this.z = p[1] + (q[1] - p[1]) * t; this.way = [q]; this.yaw = this.want = Math.atan2(q[0] - p[0], q[1] - p[1]); }
  go(a, b) { const { nodes: N } = this.net, A = N[a], B = N[b], l = Math.hypot(B.x - A.x, B.z - A.z) || 1, ox = -(B.z - A.z) / l * LANE, oz = (B.x - A.x) / l * LANE; this.a = a; this.b = b; this.way = [[A.x + ox, A.z + oz], [B.x + ox, B.z + oz]]; }
  next() {
    const { nodes: N } = this.net, h = this.home, far = i => Math.hypot(N[i].x - h.x, N[i].z - h.z);
    let c = N[this.b].to.filter(i => i !== this.a); if (h) { const near = c.filter(i => far(i) < h.r); c = near.length ? near : c.filter(i => far(i) < far(this.b)); }
    this.go(this.b, c.length ? c[Math.floor(Math.random() * c.length)] : this.a);
  }
  step(dt) {
    let left = this.v * dt;
    for (let i = 0; i < 4 && left > 0; i++) { const [tx, tz] = this.way[0], dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d > 1e-4) this.want = Math.atan2(dx, dz); if (d > left) { this.x += dx / d * left; this.z += dz / d * left; left = 0; } else { this.x = tx; this.z = tz; left -= d; this.way.shift(); if (!this.way.length) this.next(); } }
    const dy = ((this.want - this.yaw + Math.PI) % 6.28319 + 6.28319) % 6.28319 - Math.PI; this.yaw += dy * Math.min(1, dt * 7);
  }
}
