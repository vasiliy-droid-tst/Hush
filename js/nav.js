// The net bots walk on, and the way sound travels: round corners and through doorways, not through walls. (No screen needed.)
import { RADIUS, STEP, TALL } from './level.js';       // (since Hush3D the net has layers: squares on top of solid things come after the N squares of the floors)
export const CELL = 32, SHUT = 420;      // a shut door is worth this much distance to a sound
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
export class Nav {
  constructor(level) {
    const L = this.level = level; this.x0 = L.x0; this.y0 = L.y0; this.w = Math.ceil((L.x1 - L.x0) / CELL); this.h = Math.ceil((L.y1 - L.y0) / CELL); if (L.three) { this.build(); return; } const N = this.N = this.w * this.h; let M = N; this.more = []; this.over = new Map();
    // squares on top of bridges, crates and ramps: [x, y, z, square below]
    if (L.solids.length) for (let i = 0; i < N; i++) { const [x, y] = this.at(i); for (const s of L.solidsNear(x, y)) { if (s.near(x, y).d > -2 || !this.inside(x, y)) continue; const z = s.topAt(x, y); if (z <= L.sectorAt(x, y).floor + 1 || L.roof(x, y, z) - z < TALL || !this.free(x, y, z)) continue; if (!this.over.has(i)) this.over.set(i, []); this.over.get(i).push(M++); this.more.push([x, y, z, i]); } }
    this.M = M;
    this.ok = new Uint8Array(M).fill(1, N); this.air = new Uint8Array(N); this.sec = new Array(N).fill(null);
    this.walk = new Int32Array(M * 8).fill(-1); this.wind = new Int32Array(N * 8).fill(-1); this.gate = new Map();       // (gate: the door a step leads through)
    for (let i = 0; i < N; i++) {
      const [x, y] = this.at(i); if (!this.inside(x, y)) continue;
      this.air[i] = 1; const s = this.sec[i] = L.sectorAt(x, y); if ((!s.door && s.ceil - (s.sink ? s.downTo : s.floor) < TALL) || (s.door && !s.byHand && !s.barred)) continue;
      this.ok[i] = (!s.acid || L.wade?.includes(s.i)) && this.fits(x, y) && this.free(x, y, s.floor) ? 1 : 0;
    }
    for (let i = 0; i < N; i++) if (this.air[i]) for (let d = 0; d < 8; d++) {
      const [x, y] = this.at(i), X = i % this.w + DIRS[d][0], Y = (i / this.w | 0) + DIRS[d][1]; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const j = Y * this.w + X; if (!this.air[j]) continue; const r = this.between(x, y, ...this.at(j));
      if (r.open) this.wind[i * 8 + d] = j; if (r.foot && this.ok[i]) { const k = this.onto(i, j); if (k >= 0) this.walk[i * 8 + d] = k; } if (r.door) this.gate.set(i * 8 + d, r.door);
    }
    for (let i = N; i < M; i++) { const c = this.more[i - N][3]; for (let d = 0; d < 8; d++) { const X = c % this.w + DIRS[d][0], Y = (c / this.w | 0) + DIRS[d][1]; if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue; const k = this.onto(i, Y * this.w + X); if (k >= 0) this.walk[i * 8 + d] = k; } }
    // the same net backwards, for sounds: from where one gets here (k ^ 2 is the opposite of direction k)
    this.back = new Int32Array(N * 8).fill(-1); for (let i = 0; i < N * 8; i++) if (this.wind[i] >= 0) this.back[this.wind[i] * 8 + ((i & 7) ^ 2)] = i >> 3;
    this.doors = [...new Set(this.gate.values())]; this.shut = new Int8Array(this.doors.length).fill(-1); this.sndD = new Float64Array(N); this.sndF = new Int32Array(N); this.sndAt = -1; this.sndFar = 0;
    // the part of the net that hangs together: the largest one that starting places lie in (some levels have closed waiting rooms)
    const flood = (from, step) => { const q = [from], seen = new Uint8Array(M); seen[q[0]] = 1; for (let k = 0; k < q.length; k++) for (const j of step(q[k])) if (j >= 0 && !seen[j]) { seen[j] = 1; q.push(j); } return [q, seen]; };
    const rev = Array.from({ length: M }, () => []); for (let i = 0; i < M * 8; i++) if (this.walk[i] >= 0) rev[this.walk[i]].push(i >> 3);
    const all = level.things.filter(t => t.type === 11 || t.type === 1).map(t => [t.x, t.y, t.a * Math.PI / 180]); let q = [], tried = new Set();
    for (const s of all) { const c = this.cell(s[0], s[1]); if (c < 0 || tried.has(c)) continue; const [q1, there] = flood(c, i => this.walk.subarray(i * 8, i * 8 + 8)), [, back] = flood(c, i => rev[i]), both = q1.filter(i => back[i]); for (const i of both) tried.add(i); if (both.length > q.length) { q = both; this.home = there.map((v, i) => v & back[i]); } }       // (there and back again: not the pits one cannot leave)
    // where fighters may start: only in that part, and at least eight places, far from each other
    this.begin = all.filter(s => { const c = this.cell(s[0], s[1]); return c >= 0 && this.home?.[c] && this.free(s[0], s[1], L.sectorAt(s[0], s[1]).floor); }); const room = q.filter(i => i < N && this.sec[i] && !this.sec[i].door && !this.sec[i].lift && !(this.sec[i].sp & 31)).map(i => this.flat(i));
    while (this.begin.length < 8 && room.length) { let best = null, far = -1; for (const p of room) { const d = Math.min(1e9, ...this.begin.map(s => Math.hypot(s[0] - p[0], s[1] - p[1]))); if (d > far) { far = d; best = p; } } if (far < 100) break; this.begin.push([...best, Math.atan2((this.y0 + level.y1) / 2 - best[1], (this.x0 + level.x1) / 2 - best[0])]); }
    this.places = q; this.dist = new Float64Array(M); this.from = new Int32Array(M);
  }
  starts() { return this.begin; }
  push(h, v) { push(h, v); } pop(h) { return pop(h); }
  // how many squares wide the narrower way across a square is (up to 9)
  wide(i) { const f = d => { let n = 1; for (const k of [d, -d]) for (let j = i + k; j < this.N && this.ok[j] && n < 9; j += k) n++; return n; }; return Math.min(f(1), f(this.w)); }
  // no solid thing in the way of a body standing there?
  free(x, y, z, r = RADIUS - 2) { for (const s of this.level.solidsNear(x, y)) { if (s.z1 - z <= STEP || s.z0 >= z + TALL) continue; const q = s.near(x, y); if (q.d < r && s.topAt(q.px, q.py) - z > STEP && s.underAt(q.px, q.py) < z + TALL) return false; } return true; }
  // walking from a square of the net into the one beside it (j, of the floors): where does one stand then? -1: no way
  onto(i, j) {
    const L = this.level, a = this.at(i), b = this.at(j); if (!this.air[j]) return -1; if (i < this.N && !L.solidsNear(a[0], a[1]).length && !L.solidsNear(b[0], b[1]).length) return this.ok[j] ? j : -1;
    let [x, y, z] = a; for (let k = 1; k <= 6; k++) { const X = a[0] + (b[0] - a[0]) * k / 6, Y = a[1] + (b[1] - a[1]) * k / 6; if (i >= this.N && L.crosses(x, y, X, Y, z, TALL)) return -1; if (!this.free(X, Y, z, 6)) return -1; if (i < this.N && L.sectorAt(X, Y).lift) z = Math.max(z, L.sectorAt(X, Y).floor); const g = L.ground(X, Y, z, 6); z = g; x = X; y = Y; }
    let best = this.ok[j] && Math.abs(L.sectorAt(b[0], b[1]).floor - z) < 9 ? j : -1; for (const k of this.over.get(j) || []) if (Math.abs(this.more[k - this.N][2] - z) < 9) best = k; if (i < this.N && best < 0 && this.ok[j] && z <= L.sectorAt(b[0], b[1]).floor + 1) best = j; return best;
  }
  at(i) { if (i >= this.N) return this.more[i - this.N]; const p = this.flat(i); p.push(this.sec?.[i] ? this.sec[i].floor : 0); return p; }
  flat(i) { return [this.x0 + (i % this.w + 0.5) * CELL, this.y0 + ((i / this.w | 0) + 0.5) * CELL]; }
  cellAt(x, y) { const X = Math.floor((x - this.x0) / CELL), Y = Math.floor((y - this.y0) / CELL); return X < 0 || Y < 0 || X >= this.w || Y >= this.h ? -1 : Y * this.w + X; }
  // the nearest square of the net (ok) or of the open air
  cell(x, y, set = this.ok, z = null) {
    const c = this.cellAt(x, y); if (z !== null && this.more.length) { const k = this.layer(x, y, z); if (k >= 0) return k; } if (c >= 0 && set[c]) return c; let best = -1, bd = 1e9; const X = Math.floor((x - this.x0) / CELL), Y = Math.floor((y - this.y0) / CELL);
    for (let r = 1; r < 5 && best < 0; r++) for (let j = Y - r; j <= Y + r; j++) for (let i = X - r; i <= X + r; i++) { if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue; const k = j * this.w + i; if (!set[k]) continue; const [a, b] = this.at(k), d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = k; } }
    return best;
  }
  // the square on top of something solid that somebody at height z stands on, or -1
  layer(x, y, z) { let best = -1, bd = 40; const X = Math.floor((x - this.x0) / CELL), Y = Math.floor((y - this.y0) / CELL), f = Math.abs(this.level.sectorAt(x, y).floor - z); if (f < 6) return -1; for (let j = Y - 1; j <= Y + 1; j++) for (let i = X - 1; i <= X + 1; i++) for (const k of this.over.get(j * this.w + i) || []) { const p = this.more[k - this.N], d = Math.hypot(p[0] - x, p[1] - y) * 0.5 + Math.abs(p[2] - z); if (d < bd) { bd = d; best = k; } } return best; }
  inside(x, y) {      // in the level at all? an odd number of outer walls to one side
    let n = 0; for (const l of this.level.lines) if (!l.back && l.y1 > y !== l.y2 > y && l.x1 + (y - l.y1) / l.dy * l.dx > x) n++; return n % 2 === 1;
  }
  fits(x, y) {
    for (const l of this.level.near(x, y)) { if (l.back && !(l.flags & 1)) continue; const q = Math.max(0, Math.min(1, ((x - l.x1) * l.dx + (y - l.y1) * l.dy) / (l.len * l.len))); if (Math.hypot(x - l.x1 - l.dx * q, y - l.y1 - l.dy * q) < RADIUS + 0.5) return false; }
    return true;
  }
  // from one square to the next: is there air, can feet go there, through which door
  between(x, y, tx, ty) {
    const L = this.level, hit = [], dx = tx - x, dy = ty - y;
    for (const l of L.near(x, y)) {
      const den = dx * l.dy - dy * l.dx; if (Math.abs(den) < 1e-9) continue;
      const t = ((l.x1 - x) * l.dy - (l.y1 - y) * l.dx) / den, u = ((l.x1 - x) * dy - (l.y1 - y) * dx) / den; if (t < 0 || t > 1 || u < 0 || u > 1) continue; hit.push([t, l, den < 0]);
    }
    hit.sort((a, b) => a[0] - b[0]); let foot = true, open = true, door = null; const S = L.sectorAt(x, y), D = L.sectorAt(tx, ty); const low = s => s.sink ? s.downTo : s.rise && s.barred0 ? s.upTo : s.floor, shut = s => s.door || s.sink || (s.rise && s.barred0); if (shut(S)) door = S; if (shut(D)) door = D;
    for (const [, l, front] of hit) {
      if (!l.back) return { open: false }; const a = front ? l.front : l.back, b = front ? l.back : l.front; if (shut(b)) door = b; else if (shut(a)) door = a;
      const c = Math.min(a.door ? a.openTo : a.ceil, b.door ? b.openTo : b.ceil), f = Math.max(low(a), low(b)); const stop = (q, o) => q.lift && !q.sink ? Math.max(q.downTo, Math.min(q.floor0, low(o))) : low(q), g = L.mission ? Math.max(stop(a, b), stop(b, a)) : f; if (c - f < 8) { if (c - g < TALL) return { open: false }; open = false; }
      const up = (b.lift ? b.downTo : low(b)) - (a.lift && !a.sink ? a.floor0 : low(a));       // (a lift: on at the bottom, off at the top)
      // (missions: a lift may rise past the ceiling of the room below: what counts is where it stands when one steps on or off)
      if (l.flags & 1 || up > STEP || c - g < TALL) foot = false;
    }
    return { open, foot, door };
  }
  // spreads from a point; net: walk or wind; until: stops there. Leaves this.dist and this.from
  spread(start, net, { until = -1, far = 1e9, doors = 40, only = null } = {}) {
    const D = this.dist.fill(1e9), F = this.from.fill(-1), heap = [[0, start]]; D[start] = 0;
    while (heap.length) {
      const [d, i] = pop(heap); if (d > D[i]) continue; if (i === until || d > far) break;
      for (let k = 0; k < 8; k++) { const j = net[i * 8 + k]; if (j < 0 || (only && !only[j])) continue; const g = this.gate.get(i * 8 + k); if (net === this.walk && ((g && g.barred) || this.sec?.[j]?.barred)) continue; const n = d + CELL * (k > 3 ? 1.414 : 1) + (g && g.ceil - g.floor < 20 ? doors : 0); if (n < D[j]) { D[j] = n; F[j] = i; push(heap, [n, j]); } }
    }
    return D;
  }
  // the squares a large body fits on, as the level stands now (half as broad as r, as high as tall)
  roomy(r, tall) { const L = this.level, O = new Uint8Array(this.M); for (let i = 0; i < this.N; i++) if (this.ok[i]) { const [x, y, z] = this.at(i), s = this.sec[i]; if (s.ceil - s.floor < tall) continue; O[i] = L.near(x, y).some(l => { const q = Math.max(0, Math.min(1, ((x - l.x1) * l.dx + (y - l.y1) * l.dy) / (l.len * l.len))); return Math.hypot(x - l.x1 - l.dx * q, y - l.y1 - l.dy * q) < r && L.blocks(l, z, tall); }) ? 0 : 1; } return O; }
  // the squares one may walk on, but for those near a place
  without(q, far) { const o = Uint8Array.from(this.ok); for (let i = 0; i < o.length; i++) if (o[i]) { const a = this.at(i); if (Math.hypot(a[0] - q.x, a[1] - q.y) < far) o[i] = 0; } return o; }
  path(x, y, tx, ty, z = null, tz = null, only = null) {      // [[x, y, z], …] or null; only: on these squares
    const a = this.cell(x, y, only || this.ok, z), b = this.cell(tx, ty, only || this.ok, tz); if (a < 0 || b < 0) return null; this.spread(a, this.walk, { until: b, only }); if (this.dist[b] > 1e8) return null;
    const out = [this.at(b)]; for (let i = this.from[b]; i >= 0 && i !== a; i = this.from[i]) out.push(this.at(i)); return out.reverse();
  }
  // can one walk straight there? (three lines side by side)
  straight(o, tx, ty, tz = null) {
    const L = this.level, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy); if (d < 1) return true; const W = o.big ? 25 : 13, T = TALL * (o.big || 1), nx = -dy / d * W, ny = dx / d * W, n = Math.ceil(d / 24);
    for (const k of [0, 1, -1]) { let x = o.x + nx * k, y = o.y + ny * k, z = L.ground(o.x, o.y, o.z); for (let i = 0; i < n; i++) { const X = x + dx / n, Y = y + dy / n; if (L.crosses(x, y, X, Y, z, T) || L.sectorAt(X, Y, z).lift || !this.free(X, Y, z, 2)) return false; x = X; y = Y; const g = L.under(x, y, z); if (z - g > 40) return false; z = g; } if (tz !== null && Math.abs(z - tz) > 40) return false; }
    return true;
  }
  // How a sound spreads from its square, against the arrows of the net (so the way is the one from an ear to the sound).
  // Worked out once for each sound; everybody who listens reads from it. Kept until another sound, or a door, changes it.
  sound(b, far) {
    let same = this.sndAt === b && this.sndFar >= far; for (let i = 0; i < this.doors.length; i++) { const s = this.doors[i], v = s.ceil - s.floor < 20 ? 1 : 0; if (this.shut[i] !== v) { this.shut[i] = v; same = false; } } if (same) return;
    this.sndAt = b; this.sndFar = far; const D = this.sndD.fill(1e9), F = this.sndF.fill(-1), heap = [[0, b]]; D[b] = 0;
    while (heap.length) {
      const [d, j] = pop(heap); if (d > D[j]) continue; if (d > far) break;
      for (let k = 0; k < 8; k++) { const i = this.back[j * 8 + k]; if (i < 0) continue; const g = this.gate.get(i * 8 + (k ^ 2)), n = d + CELL * (k > 3 ? 1.414 : 1) + (g && g.ceil - g.floor < 20 ? SHUT : 0); if (n < D[i]) { D[i] = n; F[i] = j; push(heap, [n, i]); } }
    }
  }
  // how far a noise can matter: the same for everybody who listens, so that `sound` need not be done again
  static far(loud) { return Math.max(600, loud * 1.1); }
  // how a sound at s reaches ears at e: { d: the way it travels, x, y: where it seems to come from }
  hear(sx, sy, ex, ey, far = 3500) {
    const a = this.cell(ex, ey, this.air), b = this.cell(sx, sy, this.air); if (a < 0 || b < 0) return null; this.sound(b, far);
    const d = this.sndD[a]; if (d > 1e8) return null;
    const chain = []; for (let i = a; i >= 0; i = this.sndF[i]) chain.push(i); chain.reverse();
    let p = [sx, sy]; if (!this.clear(ex, ey, sx, sy)) for (let k = 1; k < chain.length; k += 2) { const q = this.at(chain[k]); if (this.clear(ex, ey, ...q)) { p = q; break; } p = q; }
    return { d: Math.max(d, Math.hypot(sx - ex, sy - ey)), x: p[0], y: p[1], open: p[0] === sx && p[1] === sy };
  }
  clear(x, y, tx, ty) {
    for (const l of this.level.lines) {
      if (l.back && Math.min(l.front.ceil, l.back.ceil) - Math.max(l.front.floor, l.back.floor) > 8) continue;
      const a = (x - l.x1) * l.dy - (y - l.y1) * l.dx, b = (tx - l.x1) * l.dy - (ty - l.y1) * l.dx; if (a > 0 === b > 0) continue;
      const c = (l.x1 - x) * (ty - y) - (l.y1 - y) * (tx - x), d = (l.x2 - x) * (ty - y) - (l.y2 - y) * (tx - x); if (c > 0 !== d > 0) return false;
    }
    return true;
  }
}
function push(h, v) { let i = h.length; h.push(v); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= v[0]) break; h[i] = h[p]; i = p; } h[i] = v; }
function pop(h) { const r = h[0], v = h.pop(), n = h.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && h[c + 1][0] < h[c][0]) c++; if (h[c][0] >= v[0]) break; h[i] = h[c]; i = c; } h[i] = v; } return r; }
