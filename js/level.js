// A level you can walk in: floors, walls, doors and lifts, what you see and what a shot hits. (No screen needed.)
// Sizes are Doom's: a player is 56 high and 32 wide, a step is at most 24. x = east, y = north, z = up.
import { Solid } from './solid.js';
export const STEP = 24, RADIUS = 14, TALL = 56, LOW = 34;
const DOOR = { 1: 'use', 26: 'use', 27: 'use', 28: 'use', 31: 'stay', 32: 'stay', 33: 'stay', 34: 'stay', 117: 'use', 118: 'stay' };      // (locks are ignored: there are no keys here)
const SWITCH = { 103: 'open', 133: 'open', 135: 'open', 137: 'open', 62: 'lift', 123: 'lift' };
const WALK = { 88: 'lift', 120: 'lift' };
// missions (mission.js) only: doors that need a key, doors opened by walking past, floors that sink for good, the way out
const LOCK = { 26: 'blue', 32: 'blue', 27: 'yellow', 34: 'yellow', 28: 'red', 33: 'red', 133: 'blue', 135: 'red', 137: 'yellow' }, PRESS = { ...SWITCH, 23: 'sink', 71: 'sink', 102: 'sink', 63: 'open', 7: 'stairs', 20: 'rise', 61: 'open', 112: 'open', 114: 'open', 11: 'exit', 51: 'exit' }, PASS = { ...WALK, 2: 'open', 109: 'open', 38: 'sink', 19: 'sink', 36: 'sink', 58: 'rise', 22: 'rise', 105: 'open', 107: 'close', 75: 'close', 53: 'lift', 52: 'out' }, SHOT = { 46: 'open' };       // (105, 114: in the original such a door shuts again after a while; here it stays open, so nobody is locked in. 107, 75: slams shut behind you. 53: a platform that from then on goes up and down by itself. SHOT: opened by hitting it)
// (how far a floor sinks: to the lowest floor beside it, or to the highest, or to 8 above that)
const DEEP = { 23: 0, 38: 0, 19: 1, 102: 1, 71: 2, 36: 2 };
export const NOT = 0xffff;

export class Level {
  constructor(raw, solids = [], mission = false) {
    Object.assign(this, raw); this.mission = mission; this.keys = new Set(); this.SWITCH = mission ? PRESS : SWITCH; this.WALK = mission ? PASS : WALK; this.light = null;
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
    // the same without a margin, for lines of sight; and the solid things (solid.js)
    this.rays = Array.from({ length: this.gw * this.gh }, () => []); this.stamp = new Int32Array(this.lines.length); this.now = 0;
    for (const l of this.lines) for (let y = this.gy(l.by0 - 1); y <= this.gy(l.by1 + 1); y++) for (let x = this.gx(l.bx0 - 1); x <= this.gx(l.bx1 + 1); x++) this.rays[y * this.gw + x].push(l);
    // (posts and crates stand on the floor, wherever that is)
    this.solids = solids.map((s, i) => new Solid({ ...s, i, under: s.look === 'deck' ? s.under : [Math.min(...s.pts.map(p => this.sectorAt(...p).floor)), 0, 0] })); this.solidGrid = Array.from({ length: this.gw * this.gh }, () => []);
    for (const s of this.solids) for (let y = this.gy(s.y0 - 48); y <= this.gy(s.y1 + 48); y++) for (let x = this.gx(s.x0 - 48); x <= this.gx(s.x1 + 48); x++) this.solidGrid[y * this.gw + x].push(s);
    // doors: the sector behind a door line, or the one a switch opens
    this.doors = new Set(); this.lifts = new Set();
    for (const l of this.lines) {
      if (DOOR[l.sp] && l.back) { this.doors.add(l.back); l.back.stay = DOOR[l.sp] === 'stay'; }
      const k = this.SWITCH[l.sp] || this.WALK[l.sp] || (mission && SHOT[l.sp]); if (k && k !== 'exit' && k !== 'out') for (const s of this.sectors) if (s.tag === l.tag && l.tag) { if (k === 'stairs') { this.stairs(s); continue; } if (k === 'rise') { s.rise = true; if (l.sp === 20 || l.sp === 22) { if (s.upTo) continue; s.upTo = Math.min(...this.around(s).map(q => q.floor0).filter(f => f > s.floor0)); s.barred = true; s.fpic = l.front.fpic; s.sp = 0; /* (in the original it changes when it comes up: here it is a platform from the start, not acid) */ } else s.upTo = s.floor0 + 24; continue; } (k === 'lift' || k === 'sink' ? this.lifts : this.doors).add(s); if (l.sp === 53) s.always = true; if (k === 'sink') { s.sink = s.barred = true; s.deep = DEEP[l.sp]; } } if (mission && LOCK[l.sp] && DOOR[l.sp] && l.back) l.back.barred = true;
    }
    for (const s of this.doors) { s.door = true; s.openTo = Math.min(...this.around(s).map(q => q.ceil)) - 4; s.byHand = this.lines.some(l => DOOR[l.sp] && l.back === s); }
    // a mission with 'acid': every pool burns, and nobody of the computer's walks into one (nav.js)
    if (mission === 'acid') for (const s of this.sectors) if ([4, 5, 7, 16].includes(s.sp & 31)) s.acid = true;
    // what only a hidden switch would open stands open from the start: the level becomes a round, and nobody is locked in
    for (const s of [...this.doors]) if (!s.byHand && mission) s.barred = true; else if (!s.byHand) { s.ceil = s.openTo; s.door = false; this.doors.delete(s); }
    for (const s of this.lifts) { s.lift = true; const F = this.around(s).filter(q => q !== s).map(q => q.floor0); s.downTo = Math.min(s.floor, s.deep ? Math.max(...F) + (s.deep > 1 ? 8 : 0) : Math.min(...F)); }
    for (const s of this.sectors) s.barred0 = !!s.barred;       // (barred: nobody gets through yet; the way net knows it, nav.js)
    this.on = null; this.changed = true;
  }
  gx(x) { return Math.max(0, Math.min(this.gw - 1, Math.floor((x - this.x0) / 128))); }
  gy(y) { return Math.max(0, Math.min(this.gh - 1, Math.floor((y - this.y0) / 128))); }
  near(x, y) { return this.grid[this.gy(y) * this.gw + this.gx(x)]; }
  solidsNear(x, y) { return this.solidGrid[this.gy(y) * this.gw + this.gx(x)]; }
  // the lines a straight way may meet: those of the squares it passes through
  along(x, y, tx, ty) {
    const out = [], S = this.stamp, now = ++this.now, dx = tx - x, dy = ty - y; let X = Math.floor((x - this.x0) / 128), Y = Math.floor((y - this.y0) / 128); const X1 = Math.floor((tx - this.x0) / 128), Y1 = Math.floor((ty - this.y0) / 128), sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
    let ax = dx ? (this.x0 + (X + (sx > 0 ? 1 : 0)) * 128 - x) / dx : 1e9, ay = dy ? (this.y0 + (Y + (sy > 0 ? 1 : 0)) * 128 - y) / dy : 1e9; const ux = dx ? 128 / Math.abs(dx) : 1e9, uy = dy ? 128 / Math.abs(dy) : 1e9;
    for (let n = Math.abs(X1 - X) + Math.abs(Y1 - Y); n >= 0; n--) { if (X >= 0 && Y >= 0 && X < this.gw && Y < this.gh) for (const l of this.rays[Y * this.gw + X]) if (S[l.i] !== now) { S[l.i] = now; out.push(l); } if (ax < ay) { ax += ux; X += sx; } else { ay += uy; Y += sy; } }
    return out;
  }
  around(s) { const out = []; for (const l of s.lines) { const o = l.front === s ? l.back : l.front; if (o && o !== s && !out.includes(o)) out.push(o); } return out; }
  sectorAt(x, y) {
    let n = this.nodes.length - 1;
    while (!(n & 0x8000)) { const q = this.nodes[n]; n = q.kids[(x - q.x) * q.dy - (y - q.y) * q.dx > 0 ? 0 : 1]; }
    const g = this.segs[this.subs[n & 0x7fff].at], l = this.lines[g.line]; return this.sectors[this.sides[g.side ? l.l : l.r].sec];
  }

  // ---- sight and shots: the first thing a straight line meets. Returns { t: 0..1, x, y, z, what: 'wall'|'floor'|'ceil'|'sky'|null, line, sec }
  cast(x, y, z, tx, ty, tz) {
    const c = this.castRoom(x, y, z, tx, ty, tz); if (!this.solids.length) return c; const dx = tx - x, dy = ty - y, dz = tz - z, x0 = Math.min(x, c.x), x1 = Math.max(x, c.x), y0 = Math.min(y, c.y), y1 = Math.max(y, c.y), z0 = Math.min(z, c.z), z1 = Math.max(z, c.z); let best = null;
    for (const s of this.solids) { if (s.x0 > x1 || s.x1 < x0 || s.y0 > y1 || s.y1 < y0 || s.z0 > z1 || s.z1 < z0) continue; const h = s.cut(x, y, z, dx, dy, dz); if (h && h.t < (best ? best.t : c.t)) best = { ...h, solid: s }; }
    if (!best) return c; const t = best.t, X = x + dx * t, Y = y + dy * t; return { ...best, x: X, y: Y, z: z + dz * t, sec: this.sectorAt(X, Y) };
  }
  castRoom(x, y, z, tx, ty, tz) {
    const dx = tx - x, dy = ty - y, dz = tz - z, hits = [], bx0 = Math.min(x, tx), bx1 = Math.max(x, tx), by0 = Math.min(y, ty), by1 = Math.max(y, ty);
    for (const l of this.along(x, y, tx, ty)) {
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
        for (const s of this.solidsNear(x, y)) {
          if (s.x1 < x - r || s.x0 > x + r || s.y1 < y - r || s.y0 > y + r || s.z1 - o.z <= STEP || s.z0 >= o.z + tall) continue;
          const q = s.near(x, y); if (r - q.d <= deep) continue; const top = s.topAt(q.px, q.py), un = s.underAt(q.px, q.py); if (top - o.z <= STEP || un >= o.z + tall) continue;
          if (q.d > 1e-6) { deep = r - q.d; push = [(x - q.px) / q.d, (y - q.py) / q.d]; }
          else { const g = Math.hypot(s.under[1], s.under[2]); if (g > 0.01 && !(s.underAt(o.x, o.y) < o.z + tall - 1)) { const k = Math.min(8, (o.z + tall - un) / g); if (k > deep) { deep = k; push = [s.under[1] / g, s.under[2] / g]; } } else if (r - q.d < 40) { deep = r - q.d; push = [q.e.nx, q.e.ny]; } }      // (under a ramp, where it comes down to the head)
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
    if (this.solids.length) for (const s of this.solidsNear(x, y)) for (const k of [0.5, 1]) { const X = x + (tx - x) * k, Y = y + (ty - y) * k; if (s.z1 - z > STEP && s.z0 < z + tall && s.near(X, Y).d < 0 && s.topAt(X, Y) - z > STEP && s.underAt(X, Y) < z + tall && !(s.near(x, y).d < 0)) return true; }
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
    for (const s of this.solidsNear(x, y)) { if (s.x1 < x - r || s.x0 > x + r || s.y1 < y - r || s.y0 > y + r) continue; const q = s.near(x, y); if (q.d >= (s.level ? r : Math.min(r, 4))) continue; const f = s.topAt(q.px, q.py); if (f > g && f - z <= STEP) g = f; }
    return g;
  }
  roof(x, y, z = -1e9) { let c = this.sectorAt(x, y).ceil; for (const s of this.solidsNear(x, y)) if (s.near(x, y).d < 8) { const u = s.underAt(x, y); if (u > z + 20 && u < c) c = u; } return c; }
  // what lies straight under a point (a lamp's light, oil, mines): the floor, or the top of something solid
  under(x, y, z) { let g = this.sectorAt(x, y).floor; for (const s of this.solidsNear(x, y)) if (s.near(x, y).d <= 0) { const f = s.topAt(x, y); if (f > g && f - z <= STEP) g = f; } return g; }
  // how bright it is somewhere, 0 to 255: the light the picture shows (tools/bake.js); without it, that of the room
  lightAt(x, y, z = this.sectorAt(x, y).floor + 40) { return this.light ? this.light.at(x, y, z) : this.sectorAt(x, y).light; }

  // ---- doors, switches and lifts. by: who does it; quiet: slowly, by a crouching hand
  // the door or switch in front of somebody's hand: a line, or null
  reach(o, yaw, far = 64) {
    const c = Math.cos(yaw), s = Math.sin(yaw); let best = null, bt = 1;
    for (const l of this.lines) {
      const den = c * far * l.dy - s * far * l.dx; if (Math.abs(den) < 1e-9) continue;
      const t = ((l.x1 - o.x) * l.dy - (l.y1 - o.y) * l.dx) / den, u = ((l.x1 - o.x) * s - (l.y1 - o.y) * c) * far / den; if (t < 0 || t > bt || u < 0 || u > 1) continue;
      const low = q => q.ceil - q.floor < (this.mission && !q.door ? 8 : 40), solid = !l.back || low(l.back) || low(l.front) ||       // (missions: some switches sit in low recesses)
        Math.abs(l.back.floor - o.z) > 40;
      if ((DOOR[l.sp] && l.back) || this.SWITCH[l.sp]) { best = l; bt = t; } else if (solid) { best = null; bt = t; }
    }
    return best;
  }
  use(l, quiet = false) {
    if (this.mission && LOCK[l.sp] && !this.keys.has(LOCK[l.sp])) return 'locked ' + LOCK[l.sp];
    if (DOOR[l.sp]) { l.back.barred = false; return this.moveDoor(l.back, quiet) ? 'door' : null; }
    const k = this.SWITCH[l.sp]; if (!k) return null; if (k === 'exit') return 'exit'; let any = false;
    for (const s of this.sectors) if (s.tag === l.tag) any = (k === 'sink' ? this.sinks(s) : k === 'rise' || k === 'stairs' ? this.rises(s) : k === 'lift' ? this.callLift(s) : s.ceil < s.openTo - 1 && (s.barred = false, this.moveDoor(s, quiet, true))) || any;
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
  // slams shut behind somebody, and only another switch opens it again
  slam(s) { if (s.ceil <= s.floor + 1 || (s.mover && s.mover.dir < 0)) return false; s.barred = true; s.mover = { door: true, dir: -1, speed: 140, wait: 0 }; this.on?.({ t: 'close', sec: s }); return true; }
  // a shot has hit this line: some open a hidden door
  struck(l) { let any = false; if (this.mission && l && SHOT[l.sp]) for (const s of this.sectors) if (s.tag === l.tag && s.barred) { s.barred = false; any = this.moveDoor(s, false, true) || any; } return any; }
  callLift(s) { if (s.mover) return false; s.mover = { lift: true, dir: -1, speed: 110, wait: 0 }; this.on?.({ t: 'lift', sec: s }); return true; }
  sinks(s) { if (s.mover || s.floor <= s.downTo) return false; s.mover = { sink: true, dir: -1, speed: 40, wait: 0 }; this.on?.({ t: 'lift', sec: s }); return true; }
  // stairs that build themselves: from room to room with the same floor picture, each 8 higher than the one before
  stairs(s) { const c = []; for (let q = s; q; q = q.lines.filter(l => l.front === q && l.back && l.back !== q && l.back.fpic === s.fpic && !c.includes(l.back)).map(l => l.back)[0]) { c.push(q); q.rise = q.barred = true; q.upTo = s.floor0 + 8 * c.length; } s.chain = c.slice(1); }
  rises(s) { for (const q of s.chain || []) this.rises(q); if (s.mover || s.floor >= s.upTo) return false; s.mover = { rise: true, dir: 1, speed: 40, wait: 0 }; this.on?.({ t: 'lift', sec: s }); return true; }
  crossed(o, px, py) {      // somebody walked from (px, py) to where they are: lifts that notice feet
    for (const l of this.near(o.x, o.y)) if (this.WALK[l.sp] && this.WALK[l.sp] !== 'out') {       // (out: mission.js)
      const a = (px - l.x1) * l.dy - (py - l.y1) * l.dx, b = (o.x - l.x1) * l.dy - (o.y - l.y1) * l.dx; if (a > 0 === b > 0) continue;
      const q = ((o.x - l.x1) * l.dx + (o.y - l.y1) * l.dy) / (l.len * l.len); if (q < 0 || q > 1) continue; if (this.WALK[l.sp] === 'close') { if (!o.guard) for (const s of this.sectors) if (s.tag === l.tag) this.slam(s); continue; } if (this.WALK[l.sp] === 'open') { if (!o.guard) for (const s of this.sectors) if (s.tag === l.tag && s.barred) { s.barred = false; this.moveDoor(s, false, true); } continue; }       // (guards do not open what is hidden)
      if (this.WALK[l.sp] === 'sink' || this.WALK[l.sp] === 'rise') { if (!o.guard) for (const s of this.sectors) if (s.tag === l.tag) this.WALK[l.sp] === 'sink' ? this.sinks(s) : this.rises(s); continue; }
      for (const s of this.sectors) if (s.tag === l.tag) { if (this.callLift(s)) s.by = o; }
    }
  }
  centre(s) { return s.mid ||= { x: s.lines.reduce((a, l) => a + l.x1 + l.x2, 0) / s.lines.length / 2, y: s.lines.reduce((a, l) => a + l.y1 + l.y2, 0) / s.lines.length / 2 }; }
  // bodies: [{ x, y, z, tall }]: a closing door opens again over somebody
  tick(dt, bodies = []) {
    for (const s of this.sectors) {
      const m = s.mover; if (!m) continue; this.changed = true;
      if (m.dir === 0) { if (m.wait > 0) { m.wait -= dt; if (m.wait <= 0) { m.dir = m.door || (s.always && s.floor > s.downTo + 1) ? -1 : 1; if (!s.always) this.on?.({ t: m.door ? 'close' : 'lift', sec: s, quiet: m.quiet }); } } continue; }
      if (m.door) {
        s.ceil += m.dir * m.speed * dt;
        if (m.dir > 0 && s.ceil >= s.openTo) { s.ceil = s.openTo; if (m.stay) s.mover = null; else { m.dir = 0; m.wait = 5; } }
        if (m.dir < 0) {
          if (bodies.some(b => s.ceil < b.z + b.tall && this.touches(s, b))) { m.dir = 1; continue; }
          if (s.ceil <= s.floor) { s.ceil = s.floor; s.mover = null; this.on?.({ t: 'shut', sec: s, quiet: m.quiet }); }
        }
      } else {
        const was = s.floor; s.floor += m.dir * m.speed * dt;
        if (m.sink && s.floor <= s.downTo) { s.floor = s.downTo; s.mover = null; s.barred = false; this.on?.({ t: 'liftstop', sec: s }); }
        else if (m.dir < 0 && s.floor <= s.downTo) { s.floor = s.downTo; m.dir = 0; m.wait = 3; }
        if (m.rise) { if (s.floor >= s.upTo) { s.floor = s.upTo; s.mover = null; s.barred = false; this.on?.({ t: 'liftstop', sec: s }); } }
        else if (m.dir > 0 && s.always && s.floor >= s.floor0) { s.floor = s.floor0; m.dir = 0; m.wait = 3; }
        else if (m.dir > 0 && s.floor >= s.floor0) { s.floor = s.floor0; s.mover = null; this.on?.({ t: 'liftstop', sec: s }); }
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
