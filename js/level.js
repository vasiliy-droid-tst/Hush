// A level you can walk in: floors, walls, doors and lifts, what you see and what a shot hits. (No screen needed.)
// Sizes are Doom's: a player is 56 high and 32 wide, a step is at most 24. x = east, y = north, z = up.
export const STEP = 24, RADIUS = 14, TALL = 56, LOW = 34;
const DOOR = { 1: 'use', 26: 'use', 27: 'use', 28: 'use', 31: 'stay', 32: 'stay', 33: 'stay', 34: 'stay', 117: 'use', 118: 'stay' };      // (locks are ignored: there are no keys here)
const SWITCH = { 103: 'open', 133: 'open', 135: 'open', 137: 'open', 62: 'lift', 123: 'lift' };
const WALK = { 88: 'lift', 120: 'lift' };
export const NOT = 0xffff;

export class Level {
  constructor(raw) {
    Object.assign(this, raw);
    const V = this.verts;
    this.sectors.forEach((s, i) => { s.i = i; s.lines = []; s.sky = s.cpic === 'F_SKY1'; s.floor0 = s.floor; s.ceil0 = s.ceil; s.mover = null; s.light0 = s.light; });
    this.lines.forEach((l, i) => {
      l.i = i; l.x1 = V[l.a].x; l.y1 = V[l.a].y; l.x2 = V[l.b].x; l.y2 = V[l.b].y; l.dx = l.x2 - l.x1; l.dy = l.y2 - l.y1; l.len = Math.hypot(l.dx, l.dy);
      l.front = this.sectors[this.sides[l.r].sec]; l.back = l.l === NOT ? null : this.sectors[this.sides[l.l].sec];
      l.front.lines.push(l); if (l.back && l.back !== l.front) l.back.lines.push(l);
      l.bx0 = Math.min(l.x1, l.x2); l.bx1 = Math.max(l.x1, l.x2); l.by0 = Math.min(l.y1, l.y2); l.by1 = Math.max(l.y1, l.y2);
    });
    this.x0 = Math.min(...V.map(v => v.x)); this.x1 = Math.max(...V.map(v => v.x)); this.y0 = Math.min(...V.map(v => v.y)); this.y1 = Math.max(...V.map(v => v.y));
    // lines by squares of 128, so that walking only looks at the near ones
    this.gw = Math.ceil((this.x1 - this.x0) / 128) + 1; this.gh = Math.ceil((this.y1 - this.y0) / 128) + 1; this.grid = Array.from({ length: this.gw * this.gh }, () => []);
    for (const l of this.lines) for (let y = this.gy(l.by0 - 64); y <= this.gy(l.by1 + 64); y++) for (let x = this.gx(l.bx0 - 64); x <= this.gx(l.bx1 + 64); x++) this.grid[y * this.gw + x].push(l);
    // doors: the sector behind a door line, or the one a switch opens
    this.doors = new Set(); this.lifts = new Set();
    for (const l of this.lines) {
      if (DOOR[l.sp] && l.back) { this.doors.add(l.back); l.back.stay = DOOR[l.sp] === 'stay'; }
      const k = SWITCH[l.sp] || WALK[l.sp]; if (k) for (const s of this.sectors) if (s.tag === l.tag && l.tag) (k === 'lift' ? this.lifts : this.doors).add(s);
    }
    for (const s of this.doors) { s.door = true; s.openTo = Math.min(...this.around(s).map(q => q.ceil)) - 4; s.byHand = this.lines.some(l => DOOR[l.sp] && l.back === s); }
    // what only a hidden switch would open stands open from the start: the level becomes a round, and nobody is locked in
    for (const s of [...this.doors]) if (!s.byHand) { s.ceil = s.openTo; s.door = false; this.doors.delete(s); }
    for (const s of this.lifts) { s.lift = true; s.downTo = Math.min(s.floor, ...this.around(s).map(q => q.floor)); }
    this.on = null; this.changed = true;
  }
  gx(x) { return Math.max(0, Math.min(this.gw - 1, Math.floor((x - this.x0) / 128))); }
  gy(y) { return Math.max(0, Math.min(this.gh - 1, Math.floor((y - this.y0) / 128))); }
  near(x, y) { return this.grid[this.gy(y) * this.gw + this.gx(x)]; }
  around(s) { const out = []; for (const l of s.lines) { const o = l.front === s ? l.back : l.front; if (o && o !== s && !out.includes(o)) out.push(o); } return out; }
  sectorAt(x, y) {
    let n = this.nodes.length - 1;
    while (!(n & 0x8000)) { const q = this.nodes[n]; n = q.kids[(x - q.x) * q.dy - (y - q.y) * q.dx > 0 ? 0 : 1]; }
    const g = this.segs[this.subs[n & 0x7fff].at], l = this.lines[g.line]; return this.sectors[this.sides[g.side ? l.l : l.r].sec];
  }

  // ---- sight and shots: the first thing a straight line meets. Returns { t: 0..1, x, y, z, what: 'wall'|'floor'|'ceil'|'sky'|null, line, sec }
  cast(x, y, z, tx, ty, tz) {
    const dx = tx - x, dy = ty - y, dz = tz - z, hits = [], bx0 = Math.min(x, tx), bx1 = Math.max(x, tx), by0 = Math.min(y, ty), by1 = Math.max(y, ty);
    for (const l of this.lines) {
      if (l.bx1 < bx0 || l.bx0 > bx1 || l.by1 < by0 || l.by0 > by1) continue;
      const den = dx * l.dy - dy * l.dx; if (Math.abs(den) < 1e-9) continue;
      const u = ((l.x1 - x) * dy - (l.y1 - y) * dx) / den; if (u < -1e-6 || u > 1 + 1e-6) continue;       // (a hair more, so nothing slips between two walls)
      const t = ((l.x1 - x) * l.dy - (l.y1 - y) * l.dx) / den; if (t < 1e-7 || t > 1) continue;
      hits.push([t, l, den < 0]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    let s = this.sectorAt(x, y);
    const end = (t, what, line) => ({ t, x: x + dx * t, y: y + dy * t, z: z + dz * t, what, line, sec: s });
    const flat = upto => {
      if (dz < 0) { const t = (s.floor - z) / dz; if (t >= 0 && t < upto) return end(t, 'floor'); }
      if (dz > 0) { const t = (s.ceil - z) / dz; if (t >= 0 && t < upto) return end(t, s.sky ? 'sky' : 'ceil'); }
      return null;
    };
    for (const [t, l, fromFront] of hits) {
      const f = flat(t); if (f) return f;
      s = fromFront || !l.back ? l.front : l.back; const o = l.back && (fromFront ? l.back : l.front), h = z + dz * t;
      if (!o) return end(t, 'wall', l);
      if (h <= o.floor || h >= o.ceil) return end(t, h >= o.ceil && s.sky && o.sky ? 'sky' : 'wall', l);
      s = o;
    }
    return flat(1) || end(1, null);
  }
  sees(a, b) { return this.cast(a.x, a.y, a.z, b.x, b.y, b.z).what === null; }

  // ---- walking
  // may a body standing at z with its height cross this line?
  blocks(l, z, tall, any = false) {
    if (!l.back || l.flags & 1) return true;
    const f = Math.max(l.front.floor, l.back.floor), c = Math.min(l.front.ceil, l.back.ceil);
    return f - z > STEP || c - Math.max(f, z) < tall || (any && Math.abs(l.front.floor - l.back.floor) > STEP);
  }
  // moves a body by (dx, dy), sliding along walls. o: { x, y, z }. Returns true when something was in the way
  move(o, dx, dy, tall, r = RADIUS) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)); let hit = false;
    for (let i = 0; i < n; i++) {
      let x = o.x + dx / n, y = o.y + dy / n;
      for (let k = 0; k < 4; k++) {
        let push = null, deep = 1e-4;
        for (const l of this.near(x, y)) {
          if (l.bx1 < x - r || l.bx0 > x + r || l.by1 < y - r || l.by0 > y + r) continue;
          const q = Math.max(0, Math.min(1, ((x - l.x1) * l.dx + (y - l.y1) * l.dy) / (l.len * l.len))), px = x - l.x1 - l.dx * q, py = y - l.y1 - l.dy * q, d = Math.hypot(px, py);
          if (r - d > deep && this.blocks(l, o.z, tall)) { deep = r - d; push = d > 1e-6 ? [px / d, py / d] : [-dx / (Math.hypot(dx, dy) || 1), -dy / (Math.hypot(dx, dy) || 1)]; }
        }
        if (!push) break;
        hit = true; x += push[0] * deep; y += push[1] * deep; if (k === 3) { x = o.x; y = o.y; }
      }
      // never through a wall, however it was pushed
      if (this.crosses(o.x, o.y, x, y, o.z, tall)) return true;
      o.x = x; o.y = y; const g = this.ground(x, y, o.z, r); if (g > o.z) o.z = g;
    }
    return hit;
  }
  crosses(x, y, tx, ty, z, tall) {
    for (const l of this.near(x, y)) {
      const a = (x - l.x1) * l.dy - (y - l.y1) * l.dx, b = (tx - l.x1) * l.dy - (ty - l.y1) * l.dx; if (a > 0 === b > 0) continue;
      const mx = tx - x, my = ty - y, c = (l.x1 - x) * my - (l.y1 - y) * mx, d = (l.x2 - x) * my - (l.y2 - y) * mx; if (c > 0 === d > 0) continue;
      if (this.blocks(l, z, tall)) return true;
    }
    return false;
  }
  // the floor that carries a body: the highest its edge rests on
  ground(x, y, z, r = RADIUS) {
    let g = this.sectorAt(x, y).floor;
    for (const l of this.near(x, y)) {
      if (!l.back || l.bx1 < x - r || l.bx0 > x + r || l.by1 < y - r || l.by0 > y + r) continue;
      const q = Math.max(0, Math.min(1, ((x - l.x1) * l.dx + (y - l.y1) * l.dy) / (l.len * l.len))); if (Math.hypot(x - l.x1 - l.dx * q, y - l.y1 - l.dy * q) >= r) continue;
      const f = Math.max(l.front.floor, l.back.floor); if (f > g && f - z <= STEP) g = f;
    }
    return g;
  }
  roof(x, y) { return this.sectorAt(x, y).ceil; }

  // ---- doors, switches and lifts. by: who does it; quiet: slowly, by a crouching hand
  // the door or switch in front of somebody's hand: a line, or null
  reach(o, yaw, far = 64) {
    const c = Math.cos(yaw), s = Math.sin(yaw); let best = null, bt = 1;
    for (const l of this.lines) {
      const den = c * far * l.dy - s * far * l.dx; if (Math.abs(den) < 1e-9) continue;
      const t = ((l.x1 - o.x) * l.dy - (l.y1 - o.y) * l.dx) / den, u = ((l.x1 - o.x) * s - (l.y1 - o.y) * c) * far / den; if (t < 0 || t > bt || u < 0 || u > 1) continue;
      const solid = !l.back || l.back.ceil - l.back.floor < 40 || l.front.ceil - l.front.floor < 40 || Math.abs(l.back.floor - o.z) > 40;
      if ((DOOR[l.sp] && l.back) || SWITCH[l.sp]) { best = l; bt = t; } else if (solid) { best = null; bt = t; }
    }
    return best;
  }
  use(l, quiet = false) {
    if (DOOR[l.sp]) return this.moveDoor(l.back, quiet) ? 'door' : null;
    const k = SWITCH[l.sp]; if (!k) return null; let any = false;
    for (const s of this.sectors) if (s.tag === l.tag) any = (k === 'lift' ? this.callLift(s) : s.ceil < s.openTo - 1 && this.moveDoor(s, quiet, true)) || any;
    return any ? 'switch' : null;
  }
  moveDoor(s, quiet = false, stay = s.stay) {
    const m = s.mover, speed = quiet ? 34 : 70;
    if (m && m.dir > 0) { if (stay) return false; m.dir = -1; m.speed = speed; m.quiet = quiet; }
    else if (m && m.dir === 0) { m.dir = -1; m.speed = speed; m.quiet = quiet; }
    else if (m) { m.dir = 1; m.speed = speed; m.quiet = quiet; }
    else if (s.ceil >= s.openTo - 1) { if (stay) return false; s.mover = { door: true, dir: -1, speed, quiet, wait: 0 }; }
    else s.mover = { door: true, dir: 1, speed, quiet, wait: 0, stay };
    this.on?.({ t: s.mover.dir > 0 ? 'open' : 'close', sec: s, quiet }); return true;
  }
  callLift(s) { if (s.mover) return false; s.mover = { lift: true, dir: -1, speed: 110, wait: 0 }; this.on?.({ t: 'lift', sec: s }); return true; }
  crossed(o, px, py) {      // somebody walked from (px, py) to where they are: lifts that notice feet
    for (const l of this.near(o.x, o.y)) if (WALK[l.sp]) {
      const a = (px - l.x1) * l.dy - (py - l.y1) * l.dx, b = (o.x - l.x1) * l.dy - (o.y - l.y1) * l.dx; if (a > 0 === b > 0) continue;
      const q = ((o.x - l.x1) * l.dx + (o.y - l.y1) * l.dy) / (l.len * l.len); if (q >= 0 && q <= 1) for (const s of this.sectors) if (s.tag === l.tag) { if (this.callLift(s)) s.by = o; }
    }
  }
  centre(s) { return s.mid ||= { x: s.lines.reduce((a, l) => a + l.x1 + l.x2, 0) / s.lines.length / 2, y: s.lines.reduce((a, l) => a + l.y1 + l.y2, 0) / s.lines.length / 2 }; }
  // bodies: [{ x, y, z, tall }]: a closing door opens again over somebody
  tick(dt, bodies = []) {
    for (const s of this.sectors) {
      const m = s.mover; if (!m) continue; this.changed = true;
      if (m.dir === 0) { if (m.wait > 0) { m.wait -= dt; if (m.wait <= 0) { m.dir = m.door ? -1 : 1; this.on?.({ t: m.door ? 'close' : 'lift', sec: s, quiet: m.quiet }); } } continue; }
      if (m.door) {
        s.ceil += m.dir * m.speed * dt;
        if (m.dir > 0 && s.ceil >= s.openTo) { s.ceil = s.openTo; if (m.stay) s.mover = null; else { m.dir = 0; m.wait = 5; } }
        if (m.dir < 0) {
          if (bodies.some(b => s.ceil < b.z + b.tall && this.touches(s, b))) { m.dir = 1; continue; }
          if (s.ceil <= s.floor) { s.ceil = s.floor; s.mover = null; this.on?.({ t: 'shut', sec: s, quiet: m.quiet }); }
        }
      } else {
        const was = s.floor; s.floor += m.dir * m.speed * dt;
        if (m.dir < 0 && s.floor <= s.downTo) { s.floor = s.downTo; m.dir = 0; m.wait = 3; }
        if (m.dir > 0 && s.floor >= s.floor0) { s.floor = s.floor0; s.mover = null; this.on?.({ t: 'liftstop', sec: s }); }
        for (const b of bodies) if ((Math.abs(b.z - was) < 2 || b.z < s.floor) && this.sectorAt(b.x, b.y) === s) b.z = s.floor;
      }
    }
  }
  touches(s, b, r = RADIUS) {
    if (this.sectorAt(b.x, b.y) === s) return true;
    return s.lines.some(l => { const q = Math.max(0, Math.min(1, ((b.x - l.x1) * l.dx + (b.y - l.y1) * l.dy) / (l.len * l.len))); return Math.hypot(b.x - l.x1 - l.dx * q, b.y - l.y1 - l.dy * q) < r; });
  }

  // the shape of every floor: convex pieces, cut out by the level's own tree. [{ sec, pts: [[x, y], …] }]
  pieces() {
    const out = [], cut = (P, x, y, dx, dy) => {
      const R = [], side = p => (p[0] - x) * dy - (p[1] - y) * dx;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = side(a), v = side(b); if (u >= 0) R.push(a); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const k = u / (u - v); R.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } }
      return R;
    };
    const walk = (n, P) => {
      if (P.length < 3) return;
      if (n & 0x8000) {
        const s = this.subs[n & 0x7fff]; let sec = null;
        for (let i = 0; i < s.n; i++) { const g = this.segs[s.at + i], a = this.verts[g.a], b = this.verts[g.b], l = this.lines[g.line]; sec = this.sides[g.side ? l.l : l.r].sec; if (Math.hypot(b.x - a.x, b.y - a.y) > 0.5) P = cut(P, a.x, a.y, b.x - a.x, b.y - a.y); if (P.length < 3) return; }
        out.push({ sec, pts: P }); return;
      }
      const q = this.nodes[n]; walk(q.kids[0], cut(P, q.x, q.y, q.dx, q.dy)); walk(q.kids[1], cut(P, q.x, q.y, -q.dx, -q.dy));
    };
    const m = 64; walk(this.nodes.length - 1, [[this.x0 - m, this.y0 - m], [this.x0 - m, this.y1 + m], [this.x1 + m, this.y1 + m], [this.x1 + m, this.y0 - m]]);
    return out;
  }
}
