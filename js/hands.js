// Your own hands and forearms as you see them on a weapon. A hand holds a bar that runs along its z, palm towards +y (k = 1: right
// hand, -1: left); the wrist is at x = -1.6, the fingers go forward (x) and curl round the bar. (No screen needed.)
import { tr, rx, ry, rz, basis, unit, cross, sub3 } from './shape.js';
const T = Math.PI / 2, STEEL = [0.15, 0.155, 0.165, 0.28], DARK = [0.095, 0.1, 0.11, 0.45], BLACK = [0.05, 0.05, 0.06, 0.25], RUBBER = [0.07, 0.07, 0.074, 0.12], CLOTH = [0.115, 0.11, 0.1, 0.08], HIDE = [0.15, 0.125, 0.095, 0.16];
// a rounded piece from p to q, a thick at p and b at q
function bone(s, p, q, a, b, n = 12) { const d = sub3(q, p), l = Math.hypot(...d), x = unit(d), y = unit(cross([0, 0, 1], x)), P = []; for (let i = 0; i <= 4; i++) { const t = T * i / 4; P.push([-Math.cos(t) * a, Math.sin(t) * a]); } for (let i = 0; i <= 4; i++) { const t = T * i / 4; P.push([l + Math.sin(t) * b, Math.max(0, Math.cos(t) * b)]); } s.put(basis(x, y, cross(x, y), p)).turn(P, n, true).put(); }
// a shell on the outer side of such a piece
function shell(s, p, q, w, h, off, k, out) { const x = unit(sub3(q, p)), z = [0, 0, 1], y = cross(z, x), l = Math.hypot(...sub3(q, p)), side = out * k; s.put(basis(x, y, z, [(p[0] + q[0]) / 2 + y[0] * off * side, (p[1] + q[1]) / 2 + y[1] * off * side, p[2]])).box(0, 0, 0, l * 0.92, h, w, h * 0.42).put(); }
const FINGERS = [[1.42, 0.52, 0], [0.47, 0.56, 0.12], [-0.48, 0.53, 0.05], [-1.38, 0.46, -0.16]];
const chain = (k, long) => [[1.0, -0.72 * k], [2.55 + long, -0.42 * k], [3.0 + long, 1.12 * k], [1.95 + long * 0.6, 2.05 * k]];
const thumb = k => k > 0 ? [[-0.75, -0.1, 1.5], [-0.75, 1.35, 1.95], [0.75, 2.2, 1.95]] : [[-0.5, 0.05, 1.3], [-0.6, -1.05, 2.4], [0.25, -1.7, 3.6]];
const palm = (s, k, g = 1) => s.put(ry(T)).loft([[-2.3, 1.05 * g, 0.8 * g, 0, -0.35 * k], [-1.5, 1.35 * g, 0.92 * g, 0, -0.42 * k], [-0.4, 1.8 * g, 1 * g, 0, -0.5 * k], [0.7, 1.98 * g, 0.92 * g, 0, -0.6 * k], [1.25, 1.9 * g, 0.62 * g, 0, -0.62 * k], [1.5, 1.7 * g, 0.3 * g, 0, -0.62 * k]], 2.9, 24).put();

// (o.t: a thumb of another shape, three points; o.only: 'hand' without its thumb, or 'thumb' alone)
export const HAND = {
  // a combat glove: rounded, padded, with a guard over the knuckles
  glove(s, k, tint, o = {}) {
    if (o.only !== 'thumb') { s.paint(HIDE); palm(s, k); for (const [z, r, l] of FINGERS) { const P = chain(k, l).map(p => [...p, z]); s.paint(HIDE); bone(s, P[0], P[1], r * 1.08, r); bone(s, P[1], P[2], r, r * 0.94); s.paint(RUBBER); bone(s, P[2], P[3], r * 0.96, r * 0.82); s.paint(tint); shell(s, P[0], P[1], r * 1.5, 0.34, r * 0.92, k, -1); }
    s.paint(HIDE).ball(-0.6, 0.0, 1.05, 1.02, 14); s.paint(tint).put(tr(0.95, -1.42 * k, 0)).box(0, 0, 0, 1.0, 0.5, 3.7, 0.2).put(tr(-0.7, -1.46 * k, 0)).box(0, 0, 0, 1.7, 0.36, 2.5, 0.16).put(); s.paint(RUBBER).ball(-1.7, -0.25 * k, 0, 1.42, 18); }
    if (o.only !== 'hand') { const t = o.t || thumb(k); s.paint(HIDE); bone(s, t[0], t[1], 0.74, 0.62); s.paint(RUBBER); bone(s, t[1], t[2], 0.62, 0.5); }
  },
  // an armoured gauntlet: overlapping plates on every joint
  gauntlet(s, k, tint, o = {}) {
    if (o.only !== 'hand') { const t = o.t || thumb(k); s.paint(BLACK); bone(s, t[0], t[1], 0.72, 0.62); bone(s, t[1], t[2], 0.62, 0.5); s.paint(tint); for (const [a, b, w] of [[t[0], t[1], 1.35], [t[1], t[2], 1.15]]) { const m = a.map((v, i) => (v + b[i]) / 2), x = unit(sub3(b, a)), z = unit(cross(x, [0, 1, 0])), y = cross(z, x), u = o.up || [-1, 0, 0.29]; s.put(basis(x, y, z, m.map((v, i) => v + u[i] * 0.42))).box(0, 0, 0, Math.hypot(...sub3(b, a)) * 0.95, w * 0.7, w, 0.25).put(); } } if (o.only === 'thumb') return;
    s.paint(BLACK); palm(s, k, 0.98); for (const [z, r, l] of FINGERS) { const P = chain(k, l).map(p => [...p, z]); s.paint(BLACK); bone(s, P[0], P[1], r, r * 0.95); bone(s, P[1], P[2], r * 0.95, r * 0.9); bone(s, P[2], P[3], r * 0.9, r * 0.75); s.paint(tint); shell(s, P[0], P[1], r * 1.85, 0.62, r * 0.75, k, -1); s.paint(STEEL); shell(s, P[1], P[2], r * 1.8, 0.56, r * 0.72, k, -1); shell(s, P[2], P[3], r * 1.65, 0.48, r * 0.66, k, -1); s.ball(P[0][0], P[0][1] - 0.32 * k, z, r * 1.12, 12); }
    s.paint(BLACK).ball(-0.6, 0.0, 1.05, 1, 14);
    s.paint(tint).put(ry(T)).loft([[-1.7, 1.5, 0.62, 0, -1.02 * k], [-0.5, 1.95, 0.72, 0, -1.08 * k], [0.55, 2.1, 0.66, 0, -1.08 * k], [0.85, 2, 0.4, 0, -1.02 * k]], 4, 24).put(); s.paint(BLACK).ball(-1.7, -0.25 * k, 0, 1.45, 18);
  },
  // a heavy machine hand: three broad fingers, drums for joints
  machine(s, k, tint, o = {}) {
    if (o.only !== 'hand') { const t = o.t || thumb(k); s.paint(STEEL); bone(s, t[0], t[1], 0.72, 0.66); s.paint(RUBBER); bone(s, t[1], t[2], 0.74, 0.58); s.paint(DARK).ball(...t[1], 0.84, 14); } if (o.only === 'thumb') return;
    s.paint(DARK); palm(s, k, 1.04); for (const [z, r, l] of [[1.32, 0.72, 0.05], [0, 0.76, 0.18], [-1.32, 0.7, -0.05]]) { const P = chain(k, l).map(p => [...p, z]); s.paint(STEEL); bone(s, P[0], P[1], r * 0.78, r * 0.74); bone(s, P[1], P[2], r * 0.74, r * 0.7); s.paint(RUBBER); bone(s, P[2], P[3], r * 0.86, r * 0.7); s.paint(tint); shell(s, P[0], P[1], r * 1.6, 0.6, r * 0.62, k, -1); shell(s, P[1], P[2], r * 1.55, 0.55, r * 0.6, k, -1); s.paint(DARK); for (const i of [0, 1, 2]) s.put(tr(P[i][0], P[i][1], z), ry(T)).rod(-r * 0.88, r * 0.88, r * (0.98 - i * 0.06), 14, 0.12).put(); }
    s.paint(DARK).ball(-0.6, 0, 1.15, 1.08, 14);
    s.paint(tint).put(tr(-0.35, -1.42 * k, 0)).box(0, 0, 0, 2.2, 0.62, 3.1, 0.28).put(); s.paint(BLACK).put(tr(-2.2, -0.35 * k, 0), ry(T)).rod(-1.35, 1.35, 1.15, 18, 0.2).put(); s.paint(BLACK).ball(-1.7, -0.25 * k, 0, 1.08, 18);
  },
};
// a forearm hanging from the elbow along -z, l long, its front towards +x
export const FORE = {
  glove(s, l, tint) { s.put().paint(CLOTH).ball(0, 0, 0, 2.1, 14); s.loft([[0, 2.2, 2.1], [-2, 2.75, 2.55], [-4.4, 2.7, 2.5], [-l + 3.2, 2.05, 1.95], [-l + 1.7, 1.75, 1.7], [-l + 0.5, 1.62, 1.6]], 2.15, 24); s.paint(RUBBER); s.loft([[-l + 1.7, 1.7, 1.65], [-l + 1.5, 1.95, 1.9], [-l + 0.4, 1.9, 1.85], [-l + 0.2, 1.6, 1.55]], 2.2, 24); s.loft([[-l + 3.3, 2.3, 2.2], [-l + 2.7, 2.15, 2.05]], 2.2, 24); s.paint(tint).loft([[-1.4, 1.1, 2.1, 1.75], [-2.2, 1.35, 2.3, 1.8], [-5.4, 1.2, 2.1, 1.6], [-l + 2.2, 0.85, 1.4, 1.2]], 3.4, 20); },
  gauntlet(s, l, tint) { s.put().paint(BLACK).ball(0, 0, 0, 2.2, 14); s.loft([[-0.5, 1.9, 1.9], [-l + 0.6, 1.35, 1.35]], 2, 18); s.paint(tint).loft([[-0.8, 2.35, 2.25], [-1.6, 2.95, 2.8], [-3.6, 3.05, 2.85], [-6, 2.55, 2.4], [-l + 2.6, 2.05, 1.95], [-l + 2.2, 1.85, 1.75]], 2.9, 24); s.paint(STEEL).loft([[-l + 2.3, 2.15, 2.1], [-l + 1.5, 2.25, 2.2], [-l + 0.2, 1.95, 1.9], [-l, 1.6, 1.55]], 2.8, 24); s.loft([[-3.2, 3.15, 2.95], [-3.8, 3.15, 2.95]], 2.9, 24); s.paint(DARK).box(2.75, 0, -4.6, 0.8, 1.9, 3.4, 0.3); },
  machine(s, l, tint) { s.put().paint(BLACK).put(rz(T)).rod(-2.1, 2.1, 1.8, 18, 0.25).put(); s.paint(DARK).loft([[-0.8, 2, 2], [-3, 2.3, 2.2], [-l + 1.2, 1.45, 1.45]], 2.4, 20); s.paint(tint).loft([[-1.3, 1.5, 2.5, 1.35], [-2, 1.8, 2.75, 1.4], [-5.2, 1.65, 2.5, 1.25], [-l + 3, 1.15, 1.9, 0.95]], 3.6, 22); s.paint(STEEL); for (const y of [-1.9, 1.9]) { s.put(tr(-1.3, y, 0), ry(T)).rod(1, l - 2.2, 0.5, 12, 0.1).put(); s.paint(BRIGHT2).put(tr(-1.3, y * 0.9, 0), ry(T)).rod(l - 2.4, l - 0.9, 0.3, 10, 0.05).put(); s.paint(STEEL); } s.loft([[-l + 1.8, 1.6, 1.6], [-l + 1.6, 1.8, 1.8], [-l + 0.5, 1.75, 1.75], [-l + 0.3, 1.5, 1.5]], 2.1, 22); },
};
const BRIGHT2 = [0.32, 0.32, 0.33, 0.7];
