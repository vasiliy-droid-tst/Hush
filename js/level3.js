// A level that is truly 3D: any shape of rooms, floors above floors, slopes. Made of flat pieces instead of a drawing seen from above.
// It answers the same questions as Level (level.js), so the rules, the bots and the picture need not know which kind they play in;
// but every question must say how high it is asked (z). d: the converted file (see fetchMap in maps.js). Sizes as in level.js.
import { STEP, RADIUS, TALL } from './level.js';
import { CELL as DOT, WIDE, SIZE } from './geo.js';
const G = 64, WALK = 0.7, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
class Room { constructor(L, x, y, floor, ceil) { this.i = -1; this.L = L; this.x = x; this.y = y; this.floor = this.floor0 = floor; this.ceil = this.ceil0 = ceil; } get light() { return this.L.lightAt(this.x, this.y, this.floor + 40); } }
Object.assign(Room.prototype, { lines: [], sp: 0, tag: 0, door: false, lift: false, mover: null, sky: false });

export class Level3 {
  constructor(d) {
    this.three = true; this.data = d; this.light = null; this.lines = []; this.solids = []; this.sides = []; this.on = null; this.changed = true; this.strict = false; this.pics = d.pics || 'data/private/tex/';
    const piece = (s, pts, up = 0) => {
      const n = s.n, P = pts.map(p => [p[0], p[1], p[2] - up]), mid = [0, 1, 2].map(k => P.reduce((a, p) => a + p[k], 0) / P.length), e = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; let m = cross(n, [b[0] - a[0], b[1] - a[1], b[2] - a[2]]); const l = Math.hypot(...m); if (l < 1e-4) return; m = m.map(c => c / l); if (dot(m, mid) < dot(m, a)) m = m.map(c => -c); e.push([...m, dot(m, a) - 0.06]); });
      const box = k => [Math.min(...P.map(p => p[k])), Math.max(...P.map(p => p[k]))], [x0, x1] = box(0), [y0, y1] = box(1), [z0, z1] = box(2), h = Math.hypot(n[0], n[1]);
      const o = { n, d: dot(n, P[0]), e, P, x0, x1, y0, y1, z0, z1, what: s.tex === 'sky' ? 'sky' : n[2] >= WALK ? 'floor' : n[2] <= -WALK ? 'ceil' : 'wall', sky: s.tex === 'sky', stops: n[2] < WALK, mark: 0, room: null };
      if (h > 0.01) { const len = 32, dx = -n[1] / h * len, dy = n[0] / h * len; o.line = { x1: mid[0] - dx / 2, y1: mid[1] - dy / 2, x2: mid[0] + dx / 2, y2: mid[1] + dy / 2, dx, dy, len, front: null, back: null, sp: 0, flags: 1 }; } return o;
    };
    this.polys = []; for (const s of d.surfs) if (!(s.flags & 8)) s.polys.forEach((p, i) => { const o = piece(s, p); o.hot = !!s.hot?.[i]; this.polys.push(o); }); this.gates = d.gates || [];       // (hot: the ground under lava, slime and the like burns)
    const B = d.trim; if (B) this.polys = this.polys.filter(p => p.x1 > B[0] && p.x0 < B[1] && p.y1 > B[2] && p.y0 < B[3]);       // (a small arena in a huge empty world: only the part where one plays; the rest is just seen)
    const all = this.polys, lo = k => Math.min(...all.map(p => p[k])), hi = k => Math.max(...all.map(p => p[k])); this.x0 = lo('x0'); this.x1 = hi('x1'); this.y0 = lo('y0'); this.y1 = hi('y1'); this.z0 = lo('z0'); this.z1 = hi('z1'); this.now = 0; if (B) { this.x0 = Math.max(this.x0, B[0]); this.x1 = Math.min(this.x1, B[1]); this.y0 = Math.max(this.y0, B[2]); this.y1 = Math.min(this.y1, B[3]); }
    this.gw = Math.floor((this.x1 - this.x0) / G) + 1; this.gh = Math.floor((this.y1 - this.y0) / G) + 1; const net = m => { const g = Array.from({ length: this.gw * this.gh }, () => []); for (const p of all) for (let y = this.gy(p.y0 - m); y <= this.gy(p.y1 + m); y++) for (let x = this.gx(p.x0 - m); x <= this.gx(p.x1 + m); x++) g[y * this.gw + x].push(p); return g; }; this.rays = net(0.1); this.grid = net(24);
    // lifts: they rest at the bottom, go up when somebody steps on them, and come down again
    this.sectors = d.lifts.map((l, i) => {
      const f = l.faces.flatMap(s => s.polys.flat()), top = Math.max(...f.map(p => p[2])), b = k => [Math.min(...f.map(p => p[k])), Math.max(...f.map(p => p[k]))], [x0, x1] = b(0), [y0, y1] = b(1);
      const s = { i, lift: true, door: false, sky: false, sp: 0, tag: 0, lines: [], floor: top, floor0: top, downTo: top, upTo: top + l.up, ceil: 1e4, ceil0: 1e4, light: 128, mover: null, speed: l.up / l.time, wait: l.wait, x0, x1, y0, y1, mid: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }, faces: l.faces, thick: top - Math.min(...f.map(p => p[2])) };
      s.polys = l.faces.flatMap(q => q.polys.map(p => Object.assign(piece(q, p, top), { lift: s }))); for (const p of s.polys) if (p.line) p.line.front = s; return s;
    });
    for (const s of this.sectors) { let far = -1; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = this.cast(s.mid.x, s.mid.y, s.floor0 + 30, s.mid.x + x * 400, s.mid.y + y * 400, s.floor0 + 30).t; if (t > far) { far = t; s.out = [x, y]; } } }
    this.things = d.starts.map(s => ({ type: 11, x: s[0], y: s[1], z: s[2], a: s[3] }));
  }
  gx(x) { return Math.max(0, Math.min(this.gw - 1, Math.floor((x - this.x0) / G))); }
  gy(y) { return Math.max(0, Math.min(this.gh - 1, Math.floor((y - this.y0) / G))); }
  solidsNear() { return this.solids; }
  height(z) { if (z === undefined) { if (this.strict) throw new Error('a question without a height'); return 1e9; } return z; }

  // ---- what lies above and below a point
  // the highest floor not above `most`; flat: only level ones. (Steep slopes count too: nobody falls through them.)
  below(x, y, most, flat = false) {
    let best = -1e9; this.found = null; if (x < this.x0 || x > this.x1 || y < this.y0 || y > this.y1) return best;
    for (const p of this.rays[this.gy(y) * this.gw + this.gx(x)]) { const n = p.n; if (n[2] < (flat ? 0.99 : 0.05) || p.z0 > most || p.z1 <= best || x < p.x0 - 0.1 || x > p.x1 + 0.1 || y < p.y0 - 0.1 || y > p.y1 + 0.1) continue; const z = (p.d - n[0] * x - n[1] * y) / n[2]; if (z <= best || z > most) continue; if (holds(p, x, y, z)) { best = z; this.found = p; } }
    for (const s of this.sectors) if (s.floor > best && s.floor <= most && x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) { best = s.floor; this.found = s; } return best;
  }
  above(x, y, least) {
    let best = 1e9; if (x < this.x0 || x > this.x1 || y < this.y0 || y > this.y1) return best;
    for (const p of this.rays[this.gy(y) * this.gw + this.gx(x)]) { const n = p.n; if (n[2] > -0.05 || p.z1 < least || p.z0 >= best || x < p.x0 - 0.1 || x > p.x1 + 0.1 || y < p.y0 - 0.1 || y > p.y1 + 0.1) continue; const z = (p.d - n[0] * x - n[1] * y) / n[2]; if (z >= best || z < least) continue; if (holds(p, x, y, z)) best = z; }
    for (const s of this.sectors) { const u = s.floor - s.thick; if (u < best && u >= least && x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1) best = u; } return best;
  }
  // in the open, or inside a wall?
  inAir(x, y, z) { let best = -1e9, up = false; if (x < this.x0 || x > this.x1 || y < this.y0 || y > this.y1) return false; for (const p of this.rays[this.gy(y) * this.gw + this.gx(x)]) { const n = p.n; if (Math.abs(n[2]) < 0.02 || p.z0 > z || p.z1 <= best) continue; const h = (p.d - n[0] * x - n[1] * y) / n[2]; if (h > best && h <= z && holds(p, x, y, h)) { best = h; up = n[2] > 0; } } return up; }
  // does the ground burn there? And the teleporter somebody walks into, or null
  hot(x, y, z) { const h = this.below(x, y, this.height(z) + 8); return z < h + 2 && !!this.found?.hot; }
  gate(o) { for (const g of this.gates) if (Math.hypot(o.x - g.at[0], o.y - g.at[1]) < 30 && Math.abs(o.z + 28 - g.at[2]) < 45) return g; return null; }
  sectorAt(x, y, z) {
    z = this.height(z); for (const s of this.sectors) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && (Math.abs(z - s.floor) < 9 || Math.abs(z - s.floor0) < 9)) return s;      // (asked for at the bottom while it is up: still the lift)
    const f = this.below(x, y, z + 8), s = this.found; if (s?.lift === true) return s; const floor = f < -1e8 ? this.z0 : f; return new Room(this, x, y, floor, Math.min(this.z1, this.above(x, y, Math.max(z, floor + 1))));
  }
  roof(x, y, z = -1e9) { return this.above(x, y, z + 20); }
  under(x, y, z) { const g = this.below(x, y, this.height(z) + STEP); return g < -1e8 ? this.z0 : g; }
  // the floor that carries a body: under its middle, or a level edge its rim rests on
  ground(x, y, z, r = RADIUS) { const most = this.height(z) + STEP; let g = this.below(x, y, most); for (let i = 0; i < 8; i++) { const h = this.below(x + RIM[i][0] * r * 0.92, y + RIM[i][1] * r * 0.92, most, true); if (h > g) g = h; } return g < -1e8 ? this.z0 : g; }
  lightAt(x, y, z) { return this.light ? this.light.at(x, y, this.height(z)) : 128; }

  // ---- sight and shots, as in Level
  cast(x, y, z, tx, ty, tz, stops = false) {
    const dx = tx - x, dy = ty - y, dz = tz - z, now = ++this.now; let bt = 1, hit = null;
    const test = (p, z) => { const n = p.n, den = n[0] * dx + n[1] * dy + n[2] * dz; if (den > -1e-9) return; const t = (p.d - n[0] * x - n[1] * y - n[2] * z) / den; if (t < -1e-6 || t >= bt) return; if (holds(p, x + dx * t, y + dy * t, z + dz * t)) { bt = Math.max(0, t); hit = p; } };
    let X = Math.floor((x - this.x0) / G), Y = Math.floor((y - this.y0) / G); const X1 = Math.floor((tx - this.x0) / G), Y1 = Math.floor((ty - this.y0) / G), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    let ax = dx ? (this.x0 + (X + (sx > 0 ? 1 : 0)) * G - x) / dx : 1e9, ay = dy ? (this.y0 + (Y + (sy > 0 ? 1 : 0)) * G - y) / dy : 1e9; const ux = dx ? G / Math.abs(dx) : 1e9, uy = dy ? G / Math.abs(dy) : 1e9;
    for (let n = Math.abs(X1 - X) + Math.abs(Y1 - Y); n >= 0; n--) { if (X >= 0 && Y >= 0 && X < this.gw && Y < this.gh) for (const p of this.rays[Y * this.gw + X]) if (p.mark !== now && (!stops || p.stops)) { p.mark = now; test(p, z); } if (Math.min(ax, ay) > bt) break; if (ax < ay) { ax += ux; X += sx; } else { ay += uy; Y += sy; } }
    for (const s of this.sectors) if (Math.min(x, tx) <= s.x1 && Math.max(x, tx) >= s.x0 && Math.min(y, ty) <= s.y1 && Math.max(y, ty) >= s.y0) for (const p of s.polys) if (!stops || p.stops) test(p, z - s.floor);
    const o = { t: bt, x: x + dx * bt, y: y + dy * bt, z: z + dz * bt, what: hit ? hit.what : null, line: hit?.line }; if (stops) return o; const L = this; let sec; Object.defineProperty(o, 'sec', { enumerable: true, get() { return sec ??= hit?.lift || L.sectorAt(o.x + (hit ? hit.n[0] : 0), o.y + (hit ? hit.n[1] : 0), o.z + (hit ? hit.n[2] : 0)); } }); if (o.line && !o.line.front) o.line.front = Object.assign(new Room(this, o.x, o.y, o.z - 40, o.z + 40), {}); return o;
  }
  sees(a, b) { return this.cast(a.x, a.y, a.z, b.x, b.y, b.z).what === null; }

  // ---- walking
  // what a body would touch there: how deep and which way out, or null. (Its feet pass over what is no higher than a step.)
  touch(x, y, z, tall, r, deep = 1e-4) {
    let best = null; const a = z + STEP, b = z + tall - 0.5; const one = (p, up) => {
      if (!p.stops || p.x1 < x - r || p.x0 > x + r || p.y1 < y - r || p.y0 > y + r || p.z1 + up <= a || p.z0 + up >= b) return; const n = p.n, side = n[0] * x + n[1] * y - p.d; if (side + n[2] * ((n[2] < 0 ? a : b) - up) < -1) return;       // (behind it)
      const q = near(p.P, a - up, b - up, x, y); if (!q || r - q.d <= deep) return; if (q.d < 1e-6) { const h = Math.hypot(n[0], n[1]); best = h > 0.05 ? [n[0] / h, n[1] / h] : [0, 0]; deep = h > 0.05 ? Math.min(r, 6) : r; return; } deep = r - q.d; best = [(x - q.x) / q.d, (y - q.y) / q.d]; };
    for (const p of this.grid[this.gy(y) * this.gw + this.gx(x)]) one(p, 0); for (const s of this.sectors) if (x > s.x0 - r && x < s.x1 + r && y > s.y0 - r && y < s.y1 + r) for (const p of s.polys) one(p, s.floor); return best && { deep, n: best };
  }
  move(o, dx, dy, tall, r = RADIUS) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)); let hit = false;
    for (let i = 0; i < n; i++) {
      let x = o.x + dx / n, y = o.y + dy / n;
      for (let k = 0; k < 4; k++) { const t = this.touch(x, y, o.z, tall, r); if (!t) break; hit = true; if (!t.n[0] && !t.n[1]) { x = o.x; y = o.y; break; } x += t.n[0] * t.deep; y += t.n[1] * t.deep; if (k === 3) { x = o.x; y = o.y; } }
      if (this.crosses(o.x, o.y, x, y, o.z, tall)) return true; if (this.below(x, y, o.z + STEP) < -1e8) return true;      // (never out of the world)
      const g = this.ground(x, y, o.z, r); if (g > o.z + 0.01 && this.above(x, y, g + 1) - g < tall && this.above(o.x, o.y, o.z + 1) - o.z >= tall - 1) return true;      // (no room for the head further up)
      o.x = x; o.y = y; if (g > o.z) o.z = g;
    }
    return hit;
  }
  crosses(x, y, tx, ty, z, tall) { if (Math.abs(tx - x) + Math.abs(ty - y) < 1e-6) return false; for (const h of [STEP + 0.5, (STEP + tall) / 2, tall - 1]) if (this.cast(x, y, z + h, tx, ty, z + h, true).what) return true; return false; }

  // ---- lifts (there are no doors here)
  reach() { return null; } use() { return null; } moveDoor() { return false; } centre(s) { return s.mid; }
  callLift(s) { if (s.mover) return false; s.mover = { lift: true, dir: 1, speed: s.speed, wait: 0 }; this.on?.({ t: 'lift', sec: s }); return true; }
  over(s, b) { return b.x > s.x0 && b.x < s.x1 && b.y > s.y0 && b.y < s.y1; }
  crossed(o) { for (const s of this.sectors) if (!s.mover && this.over(s, o) && Math.abs(o.z - s.floor) < 4) { if (this.callLift(s)) s.by = o; } }
  tick(dt, bodies = []) {
    for (const s of this.sectors) {
      const m = s.mover; if (!m) continue; this.changed = true; const was = s.floor;
      if (m.dir === 0) { if ((m.wait -= dt) <= 0) { m.dir = -1; this.on?.({ t: 'lift', sec: s }); } continue; }
      // somebody under it when it comes down: it pushes them out of the shaft and waits so long
      if (m.dir < 0) { let wait = false; for (const b of bodies) if (this.over(s, b) && b.z < s.floor - 8 && b.z + b.tall > s.floor - s.thick - 6) { wait = true; this.move(b, s.out[0] * 90 * dt, s.out[1] * 90 * dt, Math.min(b.tall, 40)); } if (wait) continue; }
      s.floor += m.dir * m.speed * dt; if (m.dir > 0 && s.floor >= s.upTo) { s.floor = s.upTo; m.dir = 0; m.wait = s.wait; } if (m.dir < 0 && s.floor <= s.floor0) { s.floor = s.floor0; s.mover = null; this.on?.({ t: 'liftstop', sec: s }); }
      for (const b of bodies) if (b.x > s.x0 - 8 && b.x < s.x1 + 8 && b.y > s.y0 - 8 && b.y < s.y1 + 8 && Math.abs(b.z - was) < 4) { b.z = s.floor; const t = m.dir > 0 && this.touch(b.x, b.y, b.z, b.tall, RADIUS); if (t) { b.x += t.n[0] * t.deep; b.y += t.n[1] * t.deep; } }      // (a shaft that gets narrower: away from the wall)
    }
  }

  // ---- for the picture and the light (as `faces` in geo.js)
  dims(key) { const p = this.data.dims[key.slice(2)] || [64, 64]; return { w: p[0], h: p[1] }; }
  url(key) { return this.pics + `w_${key.slice(2)}.webp`; }
  faces() {
    const parts = new Map(), charts = []; let sx = 0, sy = 0, row = 0; const put = (k, v) => { if (!parts.has(k)) parts.set(k, []); const l = parts.get(k); for (const c of v) l.push(c); }, place = (w, h) => { if (sx + w > WIDE) { sx = 0; sy += row; row = 0; } const p = [sx, sy]; sx += w; row = Math.max(row, h); return p; };
    const add = (s, lift) => {
      const n = s.n, h = Math.hypot(n[0], n[1]), t = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [-n[1] / h, n[0] / h, 0], tt = dot(t, n), T = t.map((c, k) => c - n[k] * tt), tl = Math.hypot(...T), a = T.map(c => c / tl), b = cross(n, a), key = s.tex === 'sky' ? 'sky' : 'w:' + s.tex, all = s.polys.flat(); let at = null;
      if (key !== 'sky' && !lift) { const A = all.map(p => dot(p, a)), B = all.map(p => dot(p, b)), a0 = Math.min(...A), b0 = Math.min(...B), w = Math.ceil((Math.max(...A) - a0) / DOT) + 2, hh = Math.ceil((Math.max(...B) - b0) / DOT) + 2, d = dot(n, all[0]); if (!(this.data.trim && (w > 500 || hh > 500))) { const [x, y] = place(w, hh); charts.push({ x, y, w, h: hh, n, a, b, s, at: (i, j) => [0, 1, 2].map(k => a[k] * (a0 + (i - 0.5) * DOT) + b[k] * (b0 + (j - 0.5) * DOT) + n[k] * d) }); at = p => [x + 1 + (dot(p, a) - a0) / DOT, y + 1 + (dot(p, b) - b0) / DOT, 1e6]; } }
      const v = p => { const q = p.map((c, k) => c - s.base[k]), u = dot(q, s.u) + s.pan[0], w = dot(q, s.v) + s.pan[1]; return lift ? [p[0], p[1], u, p[2] - lift.floor0, w, lift.i * 2, 6, 0, 0, 0, ...n, -1, -1, 1e6] : [p[0], p[1], u, p[2], w, 0, 5, 0, 0, 0, ...n, ...(at ? at(p) : [-1, -1, 1e6])]; };
      for (const p of s.polys) for (let i = 1; i + 1 < p.length; i++) for (const q of [p[0], p[i], p[i + 1]]) put(key, v(q));
    };
    for (const s of this.data.surfs) add(s, null); for (const l of this.sectors) for (const s of l.faces) if (s.tex) add(s, l); if (parts.size && [...parts.values()][0].length % SIZE) throw new Error('faces'); return { parts, charts, w: WIDE, h: sy + row };
  }
}
const RIM = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
function holds(p, x, y, z) { for (const e of p.e) if (e[0] * x + e[1] * y + e[2] * z < e[3]) return false; return true; }
// the part of a piece between two heights, seen from above: how far from it a point is
const buf = new Float64Array(96);
function near(P, a, b, x, y) {
  let n = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dz = q[2] - p[2]; let s = 0, e = 1; if (Math.abs(dz) < 1e-9) { if (p[2] < a || p[2] > b) continue; } else { let u = (a - p[2]) / dz, v = (b - p[2]) / dz; if (u > v) [u, v] = [v, u]; s = Math.max(0, u); e = Math.min(1, v); if (s > e) continue; } buf[n++] = p[0] + (q[0] - p[0]) * s; buf[n++] = p[1] + (q[1] - p[1]) * s; buf[n++] = p[0] + (q[0] - p[0]) * e; buf[n++] = p[1] + (q[1] - p[1]) * e; }
  if (!n) return null; const N = n / 2; let bd = 1e18, bx = 0, by = 0, pos = false, neg = false, area = 0;
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, x1 = buf[i * 2], y1 = buf[i * 2 + 1], dx = buf[j * 2] - x1, dy = buf[j * 2 + 1] - y1, l = dx * dx + dy * dy, q = l < 1e-9 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)), px = x1 + dx * q, py = y1 + dy * q, d = (x - px) ** 2 + (y - py) ** 2; if (d < bd) { bd = d; bx = px; by = py; } const c = dx * (y - y1) - dy * (x - x1); if (c > 1e-6) pos = true; if (c < -1e-6) neg = true; area += x1 * (y1 + dy) - (x1 + dx) * y1; }
  return Math.abs(area) > 1 && !(pos && neg) ? { d: 0, x, y } : { d: Math.sqrt(bd), x: bx, y: by };
}
