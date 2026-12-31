// Solid things standing or hanging in the rooms: crates, bridges, galleries, ramps, pipes. This is what makes the maps truly 3D: one can walk
// on them AND under them. Each is an upright prism over a convex outline, its top and underside level or sloping. (No screen needed.)
// pts: [[x, y], …] counterclockwise; top, under: [height at x = y = 0, rise per x, rise per y]
export class Solid {
  constructor(o) {
    Object.assign(this, o); const P = this.pts; this.x0 = Math.min(...P.map(p => p[0])); this.x1 = Math.max(...P.map(p => p[0])); this.y0 = Math.min(...P.map(p => p[1])); this.y1 = Math.max(...P.map(p => p[1]));
    this.mid = [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length]; this.level = !this.top[1] && !this.top[2];
    this.edges = P.map((p, i) => { const q = P[(i + 1) % P.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy); return { x1: p[0], y1: p[1], x2: q[0], y2: q[1], dx, dy, len, nx: dy / len, ny: -dx / len, solid: this }; });
    const hs = P.map(p => this.at(this.top, ...p)), us = P.map(p => this.at(this.under, ...p)); this.z1 = Math.max(...hs); this.z0 = Math.min(...us);
  }
  at(f, x, y) { return f[0] + f[1] * x + f[2] * y; }
  topAt(x, y) { return this.at(this.top, x, y); }
  underAt(x, y) { return this.at(this.under, x, y); }
  // how far outside the outline (negative: inside), and the nearest point of it
  near(x, y) {
    let deep = -1e9, best = null, inside = true; for (const e of this.edges) { const d = (x - e.x1) * e.nx + (y - e.y1) * e.ny; if (d > 0) inside = false; if (d > deep) { deep = d; best = e; } }
    if (inside) return { d: deep, px: x + 0, py: y + 0, e: best };
    let bd = 1e9, px = 0, py = 0; for (const e of this.edges) { const q = Math.max(0, Math.min(1, ((x - e.x1) * e.dx + (y - e.y1) * e.dy) / (e.len * e.len))), a = e.x1 + e.dx * q, b = e.y1 + e.dy * q, d = Math.hypot(x - a, y - b); if (d < bd) { bd = d; px = a; py = b; best = e; } }
    return { d: bd, px, py, e: best };
  }
  // a straight line: where it goes in, as { t, what, line } or null. (Starting inside counts as nothing in the way.)
  cut(x, y, z, dx, dy, dz) {
    let a = -1e-9, b = 1, what = null, line = null; const T = this.top, U = this.under;
    const side = (s, v, w, e) => { if (Math.abs(v) < 1e-12) return s <= 0; const t = -s / v; if (v < 0) { if (t > a) { a = t; what = w; line = e; } } else if (t < b) b = t; return a < b; };      // s: how far outside, v: how that changes
    for (const e of this.edges) if (!side((x - e.x1) * e.nx + (y - e.y1) * e.ny, dx * e.nx + dy * e.ny, 'wall', e)) return null;
    if (!side(z - this.at(T, x, y), dz - T[1] * dx - T[2] * dy, 'floor', null) || !side(this.at(U, x, y) - z, U[1] * dx + U[2] * dy - dz, 'ceil', null)) return null;
    return what && a > 1e-7 && a <= 1 ? { t: a, what, line } : null;
  }
}
