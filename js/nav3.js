// The net bots walk on and the way of sounds, for levels with floors above floors (level3.js). A square of the net has as many places as
// there are floors above it. Answers the same questions as Nav (nav.js), with the height.
import { RADIUS, TALL } from './level.js'; import { Nav, CELL } from './nav.js';
const WIDE = 13, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], TRY = [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [8, 8], [-8, -8], [8, -8], [-8, 8]];
export class Nav3 extends Nav {
  build() {
    const deep = this.level.data.trim?.[4] ?? -1e8;       // (nothing of a trimmed level counts below this)
    const L = this.level, top = Math.max(...L.things.map(t => t.z), ...L.sectors.map(s => s.upTo)) + 160, P = this.nodes = [], at = this.stack = Array.from({ length: this.w * this.h }, () => []);
    const ready = L.net; if (ready) for (const [x, y, z, l, c] of ready.P) { at[c].push(P.length); P.push([x, y, z, l < 0 ? null : L.sectors[l], c]); }       // (worked out beforehand by tools/net3.js, for levels where it takes long)
    if (!ready) for (let c = 0; c < at.length; c++) { const cx = this.x0 + (c % this.w + 0.5) * CELL, cy = this.y0 + ((c / this.w | 0) + 0.5) * CELL; for (const [a, b] of TRY) { const x = cx + a, y = cy + b; let most = top; for (;;) { const z = L.below(x, y, most), p = L.found; if (z < deep) break; most = z - 1; const lift = p?.lift === true ? p : null; if (!lift && (p.n[2] < 0.7 || p.hot)) continue; if (at[c].some(i => Math.abs(P[i][2] - z) < 24) || L.above(x, y, z + 1) - z < TALL || (!lift && L.below(x, y, z + TALL) > z + 1) || L.touch(x, y, z, TALL, RADIUS + 0.5)) continue; at[c].push(P.length); P.push([x, y, z, lift, c]); } } }
    const M = this.N = this.M = P.length; this.ok = new Uint8Array(M).fill(1); this.sec = P.map(p => L.sectorAt(p[0], p[1], p[2])); this.walk = new Int32Array(M * 8).fill(-1); this.gate = new Map(); this.more = []; this.over = new Map(); this.doors = [];
    // on foot: from each place into the squares round it
    this.up = new Map(); const way = (p, c, up) => {       // (up: from a lift that is at the top. Those ways are in `up`)
      let [x, y, z, lift] = p; if (up) z = lift.upTo; const q = at[c]; let best = -1, off = 14;       // (on stairs the rim of a body already stands on the next step)
      for (const j of q) { const t = P[j], n = 8; if (t[2] - z > 100) continue; let X = x, Y = y, h = z, ok = true; for (let k = 1; k <= n && ok; k++) { const u = x + (t[0] - x) * k / n, v = y + (t[1] - y) * k / n; if (L.crosses(X, Y, u, v, h, TALL) || L.touch(u, v, h, TALL, WIDE)) ok = false; else { h = up && L.over(lift, { x: u, y: v }) ? lift.upTo : L.ground(u, v, h, 6); X = u; Y = v; } } if (ok && Math.abs(h - t[2]) < off) { off = Math.abs(h - t[2]); best = j; } } return best; };
    if (ready) { this.walk.set(ready.walk); for (const [i, l] of ready.up) this.up.set(i, l); }
    if (!ready) for (let i = 0; i < M; i++) { const c = P[i][4]; for (let d = 0; d < 8; d++) { const X = c % this.w + DIRS[d][0], Y = (c / this.w | 0) + DIRS[d][1]; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const o = Y * this.w + X; this.walk[i * 8 + d] = way(P[i], o, false); if (P[i][3]) { const j = way(P[i], o, true); if (j >= 0 && P[j][2] > P[i][2] + 24) { if (!this.up.has(i)) this.up.set(i, []); this.up.get(i).push(j); } } } }
    if (!ready) for (const g of L.gates) { const a = this.cell(g.at[0], g.at[1], null, L.under(g.at[0], g.at[1], g.at[2])), b = this.cell(g.to[0], g.to[1], null, L.under(g.to[0], g.to[1], g.to[2])); if (a >= 0 && b >= 0 && Math.hypot(P[a][0] - g.at[0], P[a][1] - g.at[1]) < 26) { if (!this.up.has(a)) this.up.set(a, []); this.up.get(a).push(b); } }       // teleporters
    // through the air: a sound passes wherever nothing stands between, also down from a gallery
    this.wind = Array.from({ length: M }, () => []); const E = 40; if (ready) this.wind = ready.wind; else for (let i = 0; i < M; i++) { const p = P[i], c = p[4]; for (let d = -1; d < 2; d++) { const [a, b] = d < 0 ? [0, 0] : DIRS[d]; for (const [a2, b2] of d < 0 ? [[0, 0]] : [[a, b], [a - b, b + a]]) { const X = c % this.w + a2, Y = (c / this.w | 0) + b2; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; for (const j of at[Y * this.w + X]) { if (j === i || this.wind[i].some(q => q[0] === j)) continue; const q = P[j], hi = Math.max(p[2], q[2]) + E, s = (u, h, v, k) => L.sees({ x: u[0], y: u[1], z: h }, { x: v[0], y: v[1], z: k }); if (!s(p, hi, q, hi) || !s(p[2] < q[2] ? p : q, hi, p[2] < q[2] ? p : q, Math.min(p[2], q[2]) + E - 0.5)) continue; const l = Math.max(CELL * 0.7, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); this.wind[i].push([j, l]); this.wind[j].push([i, l]); } } } }
    // the part that hangs together, there and back; and where fighters start
    const flood = (from, step) => { const q = [from], seen = new Uint8Array(M); seen[from] = 1; for (let k = 0; k < q.length; k++) for (const j of step(q[k])) if (j >= 0 && !seen[j]) { seen[j] = 1; q.push(j); } return [q, seen]; }, rev = Array.from({ length: M }, () => []); for (let i = 0; i < M * 8; i++) if (this.walk[i] >= 0) rev[this.walk[i]].push(i >> 3); for (const [i, l] of this.up) for (const j of l) rev[j].push(i); const next = i => [...this.walk.subarray(i * 8, i * 8 + 8), ...this.up.get(i) || []];
    let q = [], home = null; const all = L.things.filter(t => t.type === 11 && t.z - L.under(t.x, t.y, t.z) < 200).map(t => [t.x, t.y, t.a * Math.PI / 180, L.under(t.x, t.y, t.z)]); for (const s of all) { const c = this.cell(s[0], s[1], null, s[3]); if (c < 0) continue; const [q1, there] = flood(c, next), [, back] = flood(c, i => rev[i]), both = q1.filter(i => back[i]); if (both.length > q.length) { q = both; home = there.map((v, i) => v & back[i]); } } this.home = home;
    this.back = new Uint8Array(M); if (q.length) this.back = flood(q[0], i => rev[i])[1]; this.places = q; this.begin = all.filter(s => { const c = this.cell(s[0], s[1], null, s[3]); return c >= 0 && this.home[c]; }); if (this.begin.length < 8) for (const s of all) { const c = this.cell(s[0], s[1], null, s[3]); if (c >= 0 && !this.home[c] && this.begin.length < 8 && flood(c, next)[0].some(i => this.home[i])) this.begin.push(s); } /* (few of them: also those one can only leave) */
    // still fewer than eight: free places far from the others
    if (q.length) { const mid = [0, 1].map(k => q.reduce((s, i) => s + P[i][k], 0) / q.length), free = q.filter(i => !P[i][3] && this.wide(i) >= 3); while (this.begin.length < 8 && free.length) { let best = null, far = 100; for (const i of free) { const d = Math.min(1e9, ...this.begin.map(s => Math.hypot(s[0] - P[i][0], s[1] - P[i][1], s[3] - P[i][2]))); if (d > far) { far = d; best = P[i]; } } if (!best) break; this.begin.push([best[0], best[1], Math.atan2(mid[1] - best[1], mid[0] - best[0]), best[2]]); } }
    this.dist = new Float64Array(M); this.from = new Int32Array(M); this.sndD = new Float64Array(M); this.sndF = new Int32Array(M); this.sndAt = -1; this.sndFar = 0;
  }
  // as in Nav, with the lifts (waiting for one counts like a walk)
  spread(start, net, { until = -1, far = 1e9 } = {}) {
    const D = this.dist.fill(1e9), F = this.from.fill(-1), P = this.nodes, heap = [[0, start]]; D[start] = 0; const go = (i, j, l) => { if (l < D[j]) { D[j] = l; F[j] = i; this.push(heap, [l, j]); } };
    while (heap.length) { const [d, i] = this.pop(heap); if (d > D[i]) continue; if (i === until || d > far) break; for (let k = 0; k < 8; k++) { const j = net[i * 8 + k]; if (j >= 0) go(i, j, d + Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])); } const u = this.up.get(i); if (u) for (const j of u) go(i, j, d + 200); }
    return D;
  }
  // a way begins at a point one can walk to (the one in the own square can lie behind a wall)
  path(x, y, tx, ty, z = null, tz = null) {
    const c = z === null || this.riding(x, y, z) ? -1 : this.cell(x, y, null, z), o = { x, y, z }; if (c >= 0 && !this.straight(o, ...this.at(c))) {
      const X = Math.floor((x - this.x0) / CELL), Y = Math.floor((y - this.y0) / CELL), l = []; for (let b = Math.max(0, Y - 2); b <= Math.min(this.h - 1, Y + 2); b++) for (let a = Math.max(0, X - 2); a <= Math.min(this.w - 1, X + 2); a++) for (const i of this.stack[b * this.w + a]) if ((!this.home || this.home[i]) && Math.abs(this.nodes[i][2] - z) < 40) l.push([Math.hypot(this.nodes[i][0] - x, this.nodes[i][1] - y), i]);
      l.sort((p, q) => p[0] - q[0]); const g = l.find(q => this.straight(o, ...this.at(q[1]))); if (g) [x, y, z] = this.at(g[1]);
    } return super.path(x, y, tx, ty, z, tz);
  }
  // a place without a way back to where the fight is: pits, clefts, the abyss
  lost(x, y, z) { if (this.riding(x, y, z)) return false; const i = this.cell(x, y, null, z); return i < 0 || !this.back[i] || this.nodes[i][2] - z > 26 || z - this.nodes[i][2] > 60; }
  at(i) { return this.nodes[i].slice(0, 3); }
  flat(i) { return this.at(i); }
  free() { return true; }
  between() { return { open: true, foot: true, door: null }; }
  cellAt(x, y, z) { return this.cell(x, y, null, z); }
  // the nearest place of the net: heights count more than steps to the side, and single points cut off in a corner count little
  // the lift somebody stands on while it is away from its resting place
  riding(x, y, z) { return this.level.sectors.find(s => s.lift && s.floor > s.floor0 + 4 && Math.abs(z - s.floor) < 30 && this.level.over(s, { x, y })); }
  cell(x, y, set, z = null) {
    if (z !== null && z !== undefined) { const s = this.riding(x, y, z); if (s) z = s.floor0; }       // (it counts as being on the lift)
    const X = Math.floor((x - this.x0) / CELL), Y = Math.floor((y - this.y0) / CELL); let best = -1, bd = 1e9;
    for (let r = 0; r < 5 && best < 0; r++) for (let b = Y - r; b <= Y + r; b++) for (let a = X - r; a <= X + r; a++) { if (a < 0 || b < 0 || a >= this.w || b >= this.h) continue; for (const i of this.stack[b * this.w + a]) { const p = this.nodes[i], h = z === null || z === undefined ? 0 : p[2] - z, d = Math.hypot(p[0] - x, p[1] - y) + (h > 24 ? h * 4 : Math.abs(h) * 1.5) + (this.home && !this.home[i] ? 50 : 0); if (d < bd && (r < 4 || d < 400)) { bd = d; best = i; } } if (r < 2 && bd > (r ? 75 : 40)) { best = -1; bd = 1e9; } }
    return best;
  }
  wide(i) { return Math.min(...[[0, 2], [1, 3]].map(l => { let n = 1; for (const d of l) for (let j = this.walk[i * 8 + d]; j >= 0 && n < 9; j = this.walk[j * 8 + d]) n++; return n; })); }
  sound(b, far) {
    if (this.sndAt === b && this.sndFar >= far) return; this.sndAt = b; this.sndFar = far; const D = this.sndD.fill(1e9), F = this.sndF.fill(-1), heap = [[0, b]]; D[b] = 0;
    while (heap.length) { const [d, j] = this.pop(heap); if (d > D[j]) continue; if (d > far) break; for (const [i, l] of this.wind[j]) if (d + l < D[i]) { D[i] = d + l; F[i] = j; this.push(heap, [d + l, i]); } }
  }
  hear(sx, sy, ex, ey, far = 3500, sz, ez) {
    const a = this.cell(ex, ey, null, ez), b = this.cell(sx, sy, null, sz); if (a < 0 || b < 0) return null; this.sound(b, far); const d = this.sndD[a]; if (d > 1e8) return null; const ear = { x: ex, y: ey, z: ez + 46 }, sees = (x, y, z) => this.level.sees(ear, { x, y, z });
    const chain = []; for (let i = a; i >= 0; i = this.sndF[i]) chain.push(i); chain.reverse(); let p = [sx, sy, sz]; if (!sees(sx, sy, sz + 30)) for (let k = 1; k < chain.length; k += 2) { const q = this.at(chain[k]); p = q; if (sees(q[0], q[1], q[2] + 40)) break; } return { d: Math.max(d, Math.hypot(sx - ex, sy - ey, sz - ez)), x: p[0], y: p[1], z: p[2], open: p[0] === sx && p[1] === sy };
  }
}
