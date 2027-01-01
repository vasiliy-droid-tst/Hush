// The map of a mission (Tab): only what you have really seen. No guards on it, and what is hidden looks like a wall until you find it.
export const LOOK = { rays: 34, wide: 1.05, far: 2600, every: 0.12, across: 2300 };       // (rays: how many looks at a time; wide: to each side, in radians; across: how much the map shows, in Doom's units)
const KEYS = { 26: 'blue', 32: 'blue', 27: 'yellow', 34: 'yellow', 28: 'red', 33: 'red' }, COLOUR = { blue: '#7d9ce0', yellow: '#d9c25a', red: '#d8685a' };
export class Chart {
  constructor(level, items = []) { this.level = level; this.items = items; this.seen = new Uint8Array(level.lines.length); this.known = new Set(); this.t = 0; this.turn = 0; this.zoom = 1; this.on = false; }
  // hidden: a door only a switch or a walk past opens, or a line the makers marked as secret
  hidden(l) { const shut = s => s && s.door && !s.byHand && s.barred && s.ceil - s.floor < 24; return !!(l.flags & 32) || shut(l.front) || shut(l.back); }
  // E: where the eye is ({ x, y, z }); every line a look meets on its way is known from now on
  look(E, yaw, dt) {
    if ((this.t -= dt) > 0) return; this.t = LOOK.every; const L = this.level, s = this.seen; this.turn = (this.turn + 0.382) % 1;
    for (let i = 0; i < LOOK.rays; i++) {
      const a = yaw + ((i + this.turn) / LOOK.rays * 2 - 1) * LOOK.wide, X = E.x + Math.cos(a) * LOOK.far, Y = E.y + Math.sin(a) * LOOK.far, c = L.castRoom(E.x, E.y, E.z, X, Y, E.z), dx = c.x - E.x, dy = c.y - E.y; if (c.line) s[c.line.i] = 1;
      for (const l of L.along(E.x, E.y, c.x, c.y)) { if (s[l.i]) continue; const den = dx * l.dy - dy * l.dx; if (Math.abs(den) < 1e-9) continue; const t = ((l.x1 - E.x) * l.dy - (l.y1 - E.y) * l.dx) / den, u = ((l.x1 - E.x) * dy - (l.y1 - E.y) * dx) / den; if (t >= 0 && t < 1 && u >= 0 && u <= 1) s[l.i] = 1; }
    }
    for (const o of this.items) if (!this.known.has(o)) { const d = Math.hypot(o.x - E.x, o.y - E.y), a = Math.atan2(o.y - E.y, o.x - E.x) - yaw; if (d < 60 || (d < 1500 && Math.cos(a) > 0.5 && L.sees(E, { x: o.x, y: o.y, z: o.z + 14 }))) this.known.add(o); }
  }
  // how a line is drawn: [colour, width], or null
  style(l) {
    if (l.flags & 128) return null; const wall = ['#cdbfa6', 1.7]; if (l.sp === 11 || l.sp === 52) return ['#7fc48c', 4]; if (!l.back || this.hidden(l)) return wall;
    if (KEYS[l.sp]) return [COLOUR[KEYS[l.sp]], 4]; const d = l.front.door && l.front.byHand ? l.front : l.back.door && l.back.byHand ? l.back : null; if (d) { const k = d.lines.map(q => KEYS[q.sp]).find(Boolean); return k ? [COLOUR[k], 3] : ['#b98a45', 2.4]; }
    if (l.back.ceil <= l.back.floor || l.front.ceil <= l.front.floor) return wall; if (l.sp === 97) return ['#b18ad0', 3]; const h = s => s.lift && !s.sink ? s.floor0 : s.floor, step = Math.abs(h(l.front) - h(l.back)); return step > 24 ? ['#8d806a', 1.2] : step >= 8 ? ['#8d806a77', 1] : null;
  }
  draw(cv, me, yaw, mates = []) {
    const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (!W) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const g = cv.getContext('2d'), z = Math.min(W, H) / LOOK.across * this.zoom, X = x => W / 2 + (x - me.x) * z, Y = y => H / 2 - (y - me.y) * z;
    g.clearRect(0, 0, W, H); g.lineCap = 'round'; const by = new Map(); for (const l of this.level.lines) if (this.seen[l.i]) { const q = this.style(l); if (!q) continue; const n = q.join(); if (!by.has(n)) by.set(n, [q, []]); by.get(n)[1].push(l); }
    for (const [[c, w], ls] of [...by.values()].sort((a, b) => a[0][1] - b[0][1])) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); for (const l of ls) { g.moveTo(X(l.x1), Y(l.y1)); g.lineTo(X(l.x2), Y(l.y2)); } g.stroke(); }
    for (const o of this.known) if (!o.gone) { const x = X(o.x), y = Y(o.y), r = (o.key ? 5 : 2.6) * k; g.fillStyle = o.key ? COLOUR[o.key] : '#a89c86'; g.beginPath(); if (o.key) { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); } else g.arc(x, y, r, 0, 7); g.fill(); }
    for (const o of mates) { g.fillStyle = o.dead ? '#d2452f' : '#9cc4ff'; g.strokeStyle = '#000'; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(X(o.x), Y(o.y), 5 * k, 0, 7); g.fill(); g.stroke(); }
    const c = Math.cos(yaw), s = -Math.sin(yaw), r = 9 * k, P = (a, b) => [W / 2 + (c * a - s * b) * r, H / 2 + (s * a + c * b) * r]; g.fillStyle = '#d8a24a'; g.strokeStyle = '#000'; g.lineWidth = 1.5 * k; g.beginPath(); for (const p of [[1, 0], [-0.8, 0.65], [-0.4, 0], [-0.8, -0.65]]) g.lineTo(...P(...p)); g.closePath(); g.fill(); g.stroke();
  }
}
