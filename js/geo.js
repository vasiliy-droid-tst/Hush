// The faces of a map: walls, floors, ceilings and solid things, each with its place in the light map. Used by the picture (view.js) and by
// tools/bake.js, which works out the light: both must count alike. (No screen needed.)
import { NOT } from './level.js';
export const CELL = 8, WIDE = 2048;      // a dot of the light map is 8 units; the light map is this wide
export const PROBE = 32, PROBEZ = 24;    // the net of points in the air whose light is known: robots, weapons and the rules use it
const F = s => s.i * 2, C = s => s.i * 2 + 1;
// → { parts: Map(picture → [vertex numbers…]), charts: [{ x, y, w, h, at(i, j) → [x, y, z], n }], w, h, floor, ceil }
// a vertex: [x, y, u, ref0, ref1, ref2, mode, offset, room, glow, nx, ny, nz, lu, lv, lz] (see WORLD_V in view.js)
export const SIZE = 16;
export function faces(L, dims, lamps = []) {
  const parts = new Map(), charts = [], put = (k, v) => { if (!parts.has(k)) parts.set(k, []); parts.get(k).push(...v); };
  const gw = Math.ceil((L.x1 - L.x0) / CELL) + 3, gh = Math.ceil((L.y1 - L.y0) / CELL) + 3; let sx = 0, sy = 0, row = 0;
  const place = (w, h) => { if (sx + w > WIDE) { sx = 0; sy += row; row = 0; } const p = [sx, sy]; sx += w; row = Math.max(row, h); return p; };
  const flats = (up) => { const [x, y] = place(gw, gh); charts.push({ x, y, w: gw, h: gh, flat: up, n: [0, 0, up ? 1 : -1], at: (i, j) => { const X = L.x0 + (i - 1) * CELL, Y = L.y0 + (j - 1) * CELL, s = L.sectorAt(X, Y); return [X, Y, up ? s.floor0 : s.ceil0]; } }); return [x + 1.5 - L.x0 / CELL, y + 1.5 - L.y0 / CELL]; };
  const lf = flats(true), lc = flats(false), moves = s => s && (s.door || s.lift || s.rise);
  const wall = (key, l, back, u0, top, bot, anchor, off, sec, still) => {
    const [x1, y1, x2, y2] = back ? [l.x2, l.y2, l.x1, l.y1] : [l.x1, l.y1, l.x2, l.y2], n = [(y2 - y1) / l.len, -(x2 - x1) / l.len, 0]; let lu = -1, lv = -1, lz = 0, du = 0;
    if (still) { const [z0, z1] = still; if (z1 - z0 < 0.5) return; const w = Math.max(2, Math.round(l.len / CELL) + 1), h = Math.max(2, Math.ceil((z1 - z0) / CELL) + 1), [x, y] = place(w, h); du = w - 1; lu = x + 0.5; lv = y + 0.5; lz = z0; charts.push({ x, y, w, h, n, at: (i, j) => [x1 + (x2 - x1) * i / du, y1 + (y2 - y1) * i / du, Math.min(z1, z0 + j * CELL)] }); }
    const v = (x, y, u, r, a) => [x, y, u, r[0], r[1], anchor, r[2], off, sec.i, 0, ...n, lu < 0 ? -1 : lu + a * du, lv, lz], a = v(x1, y1, u0, top, 0), b = v(x2, y2, u0 + l.len, top, 1), c = v(x2, y2, u0 + l.len, bot, 1), d = v(x1, y1, u0, bot, 0); put(key, [...a, ...b, ...c, ...a, ...c, ...d]);
  };
  for (const l of L.lines) for (const back of [false, true]) {
    const n = back ? l.l : l.r; if (n === NOT) continue; const s = L.sides[n], me = back ? l.back : l.front, o = back ? l.front : l.back, low = l.flags & 16, up = l.flags & 8, mv = moves(me) || moves(o);
    if (!o) { if (s.mid !== '-') wall('w:' + s.mid, l, back, s.x, [C(me), 0, 0], [F(me), 0, 0], low ? F(me) : C(me), (low ? dims('w:' + s.mid).h : 0) + s.y, me, mv ? null : [me.floor0, me.ceil0]); continue; }
    if (me.sky && o.sky) wall('sky', l, back, 0, [C(me), 0, 0], [C(me), C(o), 2], 0, 0, me, null);
    else if (s.up !== '-') wall('w:' + s.up, l, back, s.x, [C(me), 0, 0], [C(me), C(o), 2], up ? C(me) : C(o), (up ? 0 : dims('w:' + s.up).h) + s.y, me, mv ? null : [Math.max(me.floor0, Math.min(me.ceil0, o.ceil0)), me.ceil0]);
    if (s.low !== '-') wall('w:' + s.low, l, back, s.x, [F(me), F(o), 1], [F(me), 0, 0], low ? C(me) : F(o), s.y, me, mv ? null : [me.floor0, Math.max(me.floor0, o.floor0)]);
    if (s.mid !== '-') { const h = dims('w:' + s.mid).h, ref = low ? (me.floor > o.floor ? F(me) : F(o)) : (me.ceil < o.ceil ? C(me) : C(o)), top = (low ? h : 0) + s.y; wall('w:' + s.mid, l, back, s.x, [ref, top, 4], [ref, top - h, 4], ref, top, me, null); }
  }
  for (const p of L.pieces()) {
    const s = L.sectors[p.sec]; for (const [r, pic, o, z] of [[F(s), s.fpic, lf, 1], [C(s), s.cpic, lc, -1]]) { const out = []; for (let i = 1; i + 1 < p.pts.length; i++) for (const q of [p.pts[0], p.pts[i], p.pts[i + 1]]) out.push(q[0], q[1], 0, r, 0, 0, 3, 0, s.i, 0, 0, 0, z, ...(moves(s) ? [-1, -1] : [o[0] + q[0] / CELL, o[1] + q[1] / CELL]), 1e6); put(pic === 'F_SKY1' ? 'sky' : 'f:' + pic, out); }
  }
  // ---- solid things. a flat face: corner, two edges, how the picture lies on it
  const quad = (key, o, a, b, n, uv, { lit = true, glow = 0, sec }) => {
    const la = Math.hypot(...a), lb = Math.hypot(...b); let lu = -1, lv = -1, du = 0, dv = 0; if (lit) { const w = Math.max(2, Math.ceil(la / CELL) + 1), h = Math.max(2, Math.ceil(lb / CELL) + 1), [x, y] = place(w, h); du = w - 1; dv = h - 1; lu = x + 0.5; lv = y + 0.5; charts.push({ x, y, w, h, n, at: (i, j) => o.map((c, k) => c + a[k] * i / du + b[k] * j / dv) }); }
    const v = (p, q) => [o[0] + a[0] * p + b[0] * q, o[1] + a[1] * p + b[1] * q, uv[0] + uv[2] * p, o[2] + a[2] * p + b[2] * q, uv[1] + uv[3] * q, 0, 5, 0, sec.i, glow, ...n, lu < 0 ? -1 : lu + du * p, lu < 0 ? -1 : lv + dv * q, 1e6]; put(key, [...v(0, 1), ...v(1, 1), ...v(1, 0), ...v(0, 1), ...v(1, 0), ...v(0, 0)]);
  };
  // a box between two points, w wide and h high (rails, cables, lamps); skin: picture
  const bar = (p, q, w, h, key, o) => {
    const d = q.map((c, i) => c - p[i]), l = Math.hypot(...d) || 1, x = d.map(c => c / l), y = Math.abs(x[2]) > 0.9 ? [0, 1, 0] : [-x[1] / Math.hypot(x[0], x[1]), x[0] / Math.hypot(x[0], x[1]), 0], z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], at = (i, j) => p.map((c, k) => c + y[k] * i * w / 2 + z[k] * j * h / 2), s = (v, k) => v.map(c => c * k), N = v => v;
    quad(key, at(-1, 1), d, s(y, w), N(z), [0, 0, l, w], o); quad(key, at(-1, -1), d, s(y, w), s(z, -1), [0, 0, l, w], o); quad(key, at(1, -1), d, s(z, h), N(y), [0, 0, l, h], o); quad(key, at(-1, -1), d, s(z, h), s(y, -1), [0, 0, l, h], o);
    if (o.ends) { quad(key, at(-1, -1), s(y, w), s(z, h), s(x, -1), [0, 0, w, h], o); quad(key, at(-1, -1).map((c, k) => c + d[k]), s(y, w), s(z, h), x, [0, 0, w, h], o); }
  };
  for (const s of L.solids) {
    const sec = L.sectorAt(...s.mid), P = s.pts, H = (x, y) => [x, y, s.topAt(x, y)], U = (x, y) => [x, y, s.underAt(x, y)], T = H(...P[0]), sub = (a, b) => a.map((c, i) => c - b[i]), A = sub(H(...P[1]), T), B = sub(H(...P[3]), T), la = Math.hypot(...A), lb = Math.hypot(...B), up = [-s.top[1], -s.top[2], 1], un = Math.hypot(...up), n = up.map(c => c / un), o = { sec }, crate = s.look === 'crate', kind = ['CRATE1', 'CRATE3', 'CRATWIDE'][s.i % 3];
    const top = crate ? 'f:CRATOP' + (1 + s.i % 2) : s.look === 'post' ? 'w:SUPPORT3' : 'w:METAL2', side = crate ? 'w:' + kind : 'w:SUPPORT3', fit = crate ? [0, 0, 64, 64] : null;
    if (s.look !== 'post') quad(top, T, A, B, n, crate ? [0, 0, 64, 64] : [0, 0, la, lb], o); if (s.look === 'deck') quad('w:METAL5', U(...P[0]), A, B, n.map(c => -c), [0, 0, la, lb], o);
    s.edges.forEach((e, i) => { const a = U(e.x1, e.y1), b = U(e.x2, e.y2), h = s.topAt(e.x1, e.y1) - s.underAt(e.x1, e.y1), d = kind === 'CRATWIDE' ? [0, 64, 128, -64] : [0, 64, 64, -64]; quad(side, a, sub(b, a), [0, 0, h], [e.nx, e.ny, 0], crate ? d : [0, h, e.len, -h], o); });
    // handrails: they are thin, one sees and shoots through them, and may step over
    for (const i of s.rail || []) { const e = s.edges[i], k = 2, p = [e.x1 - e.nx * k, e.y1 - e.ny * k], q = [e.x2 - e.nx * k, e.y2 - e.ny * k], R = { sec, lit: false }, up3 = (c, h) => { const t = H(...c); t[2] += h; return t; }, m = Math.max(1, Math.round(e.len / 56)); for (const h of [15, 28]) bar(up3(p, h), up3(q, h), h > 20 ? 1.7 : 1, h > 20 ? 1.7 : 1, 'w:SUPPORT2', R); for (let j = 0; j <= m; j++) { const c = [p[0] + (q[0] - p[0]) * j / m, p[1] + (q[1] - p[1]) * j / m]; bar(up3(c, 0), up3(c, 28), 1.6, 1.6, 'w:SUPPORT2', R); } }
  }
  // ---- the lamps: a housing, a glowing glass, and a cable if they hang
  for (const l of lamps) { if (l.wall || l.bare) continue; const sec = L.sectorAt(l.x, l.y), c = sec.ceil0, w = l.big ? 15 : 10, z = l.z + 3, x = [l.x - w, l.y, z + 2], y = [l.x + w, l.y, z + 2], turn = l.turn ? ([a, b, d]) => [l.x + b - l.y, l.y + a - l.x, d] : v => v; bar(turn(x), turn(y), 9, 4, 'w:METAL', { sec, lit: false, ends: true }); quad('lamp', turn([l.x - w + 1, l.y - 3.4, z - 0.2]), turn([l.x + w - 1, l.y - 3.4, z - 0.2]).map((v, i) => v - turn([l.x - w + 1, l.y - 3.4, z - 0.2])[i]), turn([l.x - w + 1, l.y + 3.4, z - 0.2]).map((v, i) => v - turn([l.x - w + 1, l.y - 3.4, z - 0.2])[i]), [0, 0, -1], l.color, { sec, lit: false, glow: 1 }); if (c - z > 8) bar([l.x, l.y, z + 4], [l.x, l.y, c], 1.2, 1.2, 'w:METAL', { sec, lit: false }); }
  return { parts, charts, w: WIDE, h: sy + row, gw, gh };
}
// the light in the air: a box of points; a: 4 numbers each (red, green, blue: 255 = 1.5 times full light; the way it mostly comes from is in d, 128 = 0)
export class Air {
  constructor(h, a, d) { Object.assign(this, h); this.a = a; this.d = d; }
  at(x, y, z) {
    const { nx, ny, nz, a } = this, c = (v, n) => Math.max(0, Math.min(n - 1.001, v)), X = c((x - this.x0) / PROBE, nx), Y = c((y - this.y0) / PROBE, ny), Z = c((z - this.z0) / PROBEZ, nz), i = X | 0, j = Y | 0, k = Z | 0, fx = X - i, fy = Y - j, fz = Z - k; let s = 0;
    for (let q = 0; q < 8; q++) { const w = (q & 1 ? fx : 1 - fx) * (q & 2 ? fy : 1 - fy) * (q & 4 ? fz : 1 - fz); if (!w) continue; const n = ((k + (q >> 2)) * ny + j + (q >> 1 & 1)) * nx + i + (q & 1); s += w * (a[n * 4] * 0.35 + a[n * 4 + 1] * 0.5 + a[n * 4 + 2] * 0.15); }
    return Math.min(255, s * 1.5);
  }
  // the file: one line of JSON (sizes, lamps), then a, then d
  static read(buf) { const u = new Uint8Array(buf), n = u.indexOf(10), h = JSON.parse(new TextDecoder().decode(u.subarray(0, n))), N = h.nx * h.ny * h.nz * 4; return new Air(h, u.slice(n + 1, n + 1 + N), u.slice(n + 1 + N, n + 1 + 2 * N)); }
}
