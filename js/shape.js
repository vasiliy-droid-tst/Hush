// A small workshop for hard-edged things: bevelled boxes, turned pieces and cut plates, joined into one model with moving
// joints. x = forward, y = left, z = up. Pure geometry (no screen needed).
export const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const tr = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; };
export const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };      // + looks down
export const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };      // + turns left
export const sc = k => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1];
export const all = (...m) => m.reduce(mul);
export const at = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
export const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const basis = (x, y, z, p) => [...x, 0, ...y, 0, ...z, 0, ...p, 1];
// a frame for a limb that hangs from p towards q (its own -z), with its front towards `front`
export const limb = (p, q, front) => { const z = unit(sub3(p, q)); let y = cross(z, front); if (Math.hypot(...y) < 1e-4) y = [0, 1, 0]; y = unit(y); return basis(cross(y, z), y, z, p); };
// two bones from s to t: where the middle joint goes (towards `pole`), and the end it can really reach
export function bend(s, t, a, b, pole) { let d = sub3(t, s), l = Math.hypot(...d) || 1e-3; const u = [d[0] / l, d[1] / l, d[2] / l]; l = Math.max(Math.abs(a - b) + 0.1, Math.min(a + b - 0.05, l)); const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)), p = unit(add3(pole, u, -dot3(pole, u))); return [add3(add3(s, u, x), p, h), add3(s, u, l)]; }

const MID = tr(0, 0, 0);
export class Shape {
  // soft: rubber and bare steel, no paint that chips off along the edges
  // cloth: woven or leather, drawn without wear (see the program for models in view.js)
  // toy: smooth coloured plastic, no wear and no dirt either
  constructor() { this.soft = this.cloth = this.toy = false; this.v = []; this.joint = 0; this.m = MID; this.c = [0.5, 0.5, 0.5]; this.gloss = 0.5; this.glow = 0; this.stack = []; }
  on(j) { this.joint = j; this.m = MID; return this; }
  put(...m) { this.m = m.length ? all(...m) : MID; return this; }
  paint([r, g, b, gloss = 0.5, glow = 0]) { this.c = [r, g, b]; this.gloss = gloss; this.glow = glow; return this; }
  tri(a, b, c, na, nb, nc) { const m = this.m; for (const [p, n] of [[a, na], [b, nb], [c, nc]]) { const q = at(m, ...p), k = [m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]], l = Math.hypot(...k) || 1; this.v.push(...q, k[0] / l, k[1] / l, k[2] / l, ...this.c, this.gloss + (this.toy ? 8 : this.cloth ? 4 : this.edge && !this.soft ? 2 : 0), this.glow, this.joint); } }
  face(ps, out) { let n = unit(cross(sub3(ps[1], ps[0]), sub3(ps[2], ps[0]))); if (dot3(n, out) < 0) n = [-n[0], -n[1], -n[2]]; for (let i = 1; i + 1 < ps.length; i++) this.tri(ps[0], ps[i], ps[i + 1], n, n, n); }
  // a box with cut edges, its middle at (x, y, z)
  box(x, y, z, w, d, h, b = Math.min(w, d, h) * 0.14) {
    const X = w / 2, Y = d / 2, Z = h / 2, P = (a, i, j, k) => [x + i * (a === 0 ? X : X - b), y + j * (a === 1 ? Y : Y - b), z + k * (a === 2 ? Z : Z - b)], S = [-1, 1];
    for (const s of S) { this.face([P(0, s, -1, -1), P(0, s, 1, -1), P(0, s, 1, 1), P(0, s, -1, 1)], [s, 0, 0]); this.face([P(1, -1, s, -1), P(1, 1, s, -1), P(1, 1, s, 1), P(1, -1, s, 1)], [0, s, 0]); this.face([P(2, -1, -1, s), P(2, 1, -1, s), P(2, 1, 1, s), P(2, -1, 1, s)], [0, 0, s]); }
    if (b > 0) { this.edge = true; for (const s of S) for (const t of S) { this.face([P(0, s, t, -1), P(0, s, t, 1), P(1, s, t, 1), P(1, s, t, -1)], [s, t, 0]); this.face([P(0, s, -1, t), P(0, s, 1, t), P(2, s, 1, t), P(2, s, -1, t)], [s, 0, t]); this.face([P(1, -1, s, t), P(1, 1, s, t), P(2, 1, s, t), P(2, -1, s, t)], [0, s, t]); for (const u of S) this.face([P(0, s, t, u), P(1, s, t, u), P(2, s, t, u)], [s, t, u]); } this.edge = false; }
    return this;
  }
  // turned on a lathe round the x axis: [[x, radius], …]; smooth: rounded along its length too
  turn(prof, n = 14, smooth = false) {
    const N = prof.slice(1).map((p, i) => { const dx = p[0] - prof[i][0], dr = p[1] - prof[i][1], l = Math.hypot(dx, dr) || 1; return [-dr / l, dx / l]; }), nn = (i, k) => { if (!smooth) return N[i]; const j = k ? i + 1 : i - 1; if (j < 0 || j >= N.length) return N[i]; const a = N[i][0] + N[j][0], b = N[i][1] + N[j][1], l = Math.hypot(a, b) || 1; return [a / l, b / l]; };
    for (let i = 0; i < N.length; i++) for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, p = (q, t) => [q[0], Math.cos(t) * q[1], Math.sin(t) * q[1]], v = (m, t) => [m[0], Math.cos(t) * m[1], Math.sin(t) * m[1]], A = prof[i], B = prof[i + 1], u = nn(i, 0), w = nn(i, 1);
      if (A[1] > 1e-4) this.tri(p(A, a), p(B, b), p(A, b), v(u, a), v(w, b), v(u, b)); if (B[1] > 1e-4) this.tri(p(A, a), p(B, a), p(B, b), v(u, a), v(w, a), v(w, b));
    }
    return this;
  }
  rod(x0, x1, r, n = 12, b = Math.min(r * 0.25, Math.abs(x1 - x0) * 0.3)) { return this.turn([[x0, 0], [x0, r - b], [x0 + b, r], [x1 - b, r], [x1, r - b], [x1, 0]], n); }
  pipe(x0, x1, r, inner, n = 14) { const b = (r - inner) * 0.35; return this.turn([[x0, 0], [x0, r - b], [x0 + b, r], [x1 - b, r], [x1, r - b], [x1, inner], [x1 - r * 3, inner * 0.9], [x1 - r * 3, 0]], n); }
  ball(x, y, z, r, n = 12) { const o = this.m; this.m = mul(o, tr(x, y, z)); const p = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * (i / 8); p.push([-Math.cos(a) * r, Math.max(0, Math.sin(a) * r)]); } this.turn(p, n, true); this.m = o; return this; }
  // a plate: an outline in x and z, cut out w thick across y, with bevelled rims
  plate(line, w, b = 0.35, y = 0) {
    let area = 0; line.forEach((p, i) => { const q = line[(i + 1) % line.length]; area += p[0] * q[1] - q[0] * p[1]; }); const P = area < 0 ? [...line].reverse() : line, n = P.length;
    const nor = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
    const inn = P.map((p, i) => { const a = nor[(i + n - 1) % n], c = nor[i], k = b / Math.max(0.35, 1 + a[0] * c[0] + a[1] * c[1]); return [p[0] - (a[0] + c[0]) * k, p[1] - (a[1] + c[1]) * k]; }), H = w / 2, h = Math.max(0, H - b);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, o = nor[i]; this.face([[P[i][0], y - h, P[i][1]], [P[j][0], y - h, P[j][1]], [P[j][0], y + h, P[j][1]], [P[i][0], y + h, P[i][1]]], [o[0], 0, o[1]]); this.edge = true; for (const s of [-1, 1]) this.face([[P[i][0], y + s * h, P[i][1]], [P[j][0], y + s * h, P[j][1]], [inn[j][0], y + s * H, inn[j][1]], [inn[i][0], y + s * H, inn[i][1]]], [o[0], s, o[1]]); this.edge = false; }
    // the two faces, ear by ear
    const idx = P.map((_, i) => i), cr = (a, c, d) => (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]); let guard = 200;
    while (idx.length > 2 && guard--) for (let i = 0; i < idx.length; i++) { const a = inn[idx[(i + idx.length - 1) % idx.length]], c = inn[idx[i]], d = inn[idx[(i + 1) % idx.length]]; if (cr(a, c, d) <= 1e-9 && idx.length > 3) continue; if (idx.some(k => { const p = inn[k]; return p !== a && p !== c && p !== d && cr(a, c, p) > 1e-9 && cr(c, d, p) > 1e-9 && cr(d, a, p) > 1e-9; })) continue; for (const s of [-1, 1]) this.face([[a[0], y + s * H, a[1]], [c[0], y + s * H, c[1]], [d[0], y + s * H, d[1]]], [0, s, 0]); idx.splice(i, 1); break; }
    return this;
  }
  // a rounded body part: rings one above the other, [z, half depth, half width, forward, sideways]; sq: 2 = oval, more = squarer
  loft(rings, sq = 2.6, n = 18) {
    const P = rings.map(([z, a, b, x = 0, y = 0]) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [x + Math.sign(c) * Math.abs(c) ** (2 / sq) * a, y + Math.sign(s) * Math.abs(s) ** (2 / sq) * b, z]; })), last = rings.length - 1;
    const mid = rings.map(r => [r[3] || 0, r[4] || 0, r[0]]), N = P.map((ring, j) => ring.map((p, i) => { const v = cross(sub3(ring[(i + 1) % n], ring[(i + n - 1) % n]), sub3(P[Math.min(last, j + 1)][i], P[Math.max(0, j - 1)][i])); return unit(dot3(v, sub3(p, mid[j])) < 0 ? [-v[0], -v[1], -v[2]] : v); }));
    for (let j = 0; j < last; j++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; this.tri(P[j][i], P[j + 1][i], P[j + 1][k], N[j][i], N[j + 1][i], N[j + 1][k]); this.tri(P[j][i], P[j + 1][k], P[j][k], N[j][i], N[j + 1][k], N[j][k]); }
    for (const j of [0, last]) { const up = [0, 0, (rings[j][0] > rings[last - j][0]) ? 1 : -1]; for (let i = 0; i < n; i++) this.tri(mid[j], P[j][i], P[j][(i + 1) % n], up, up, up); }
    return this;
  }
  done() { return new Float32Array(this.v); }
}
