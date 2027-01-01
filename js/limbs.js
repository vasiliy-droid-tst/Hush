// Where a robot can be hit: rounded shapes on the same joints that carry its picture, so that head, body, arms and legs are hit where they are seen. (No screen needed.)
// stride(): how its walk and its arms swing on; stand(): its joints this moment, for the picture (main.js) and for the shots (sim.js) alike
import { robotPose } from './pose.js';
import { WOUND, fitted } from './rules.js'; import { post } from './models.js';
import { TALL, LOW } from './level.js';
export const mood = () => ({ go: 0, run: 0, way: 0, ready: 0, s: 9, turn: 0, kick: 0, cut: 9 });
export function stride(m, f, dt, calm) {
  const v = Math.hypot(f.vx || 0, f.vy || 0), k = Math.min(1, dt * 9); m.go += ((f.speed > 8 ? Math.min(1, v / 50) : 0) - m.go) * k; m.run += ((f.gait === 'run' ? 1 : 0) - m.run) * k; if (v > 12) { const w = Math.atan2(f.vy, f.vx) - f.yaw; m.way += Math.atan2(Math.sin(w - m.way), Math.cos(w - m.way)) * k; }
  m.s += dt; m.turn += (f.spin || 0) * 24 * dt; m.kick = Math.max(0, m.kick - dt * 6); const alert = f.gait !== 'run' && (f.aim > 0.1 || m.s < 2.5 || f.cool > 0 || !calm); m.ready += ((alert ? 1 : 0) - m.ready) * Math.min(1, dt * 6); return m;
}
export function stand(f, m, level, t) {
  const b = f.busy, p = robotPose({ x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.dead ? 0 : f.pitch, low: f.low, phase: f.phase, bulk: !!f.big, go: m.go, run: m.run, way: m.way, weapon: f.weapon, ready: m.ready, aim: f.aim, kick: m.kick, hurt: f.pain > 0 ? f.pain * 4 : 0, s: m.s, turn: m.turn, cut: m.s < 0.15, drum: f.fit?.mag === 'long', post: f.fit?.under && fitted(f, f.fit.under) ? post(f.weapon, f.fit.under) : null, q: b?.k === 'reload' ? 1 - b.t / b.all : -1, mag: f.mag[f.weapon] ?? 1, t, swap: b?.k === 'swap' ? 1 - Math.abs(1 - 2 * b.t / b.all) : 0, dead: f.dead ? f.deadT : -1, fall: (f.hitFrom ?? f.yaw) + Math.PI, limp: [f.wounds.legR >= WOUND, f.wounds.legL >= WOUND], ground: (x, y) => level.under(x, y, f.z) });
  if (f.lean > 0.02 && !f.dead) { const h = 0.8 * (TALL + (LOW - TALL) * f.low), sx = (f.lx || 0) * f.lean / h, sy = (f.ly || 0) * f.lean / h; for (const l of [p.body, p.gun || []]) for (const j of l) for (let i = 0; i < 16; i += 4) { const z = j[i + 2] - (i === 12 ? f.z : 0); j[i] += sx * z; j[i + 1] += sy * z; } }       // (leaning out: tilted from the feet, as sim.js says with `bent`)
  // a larger one (`big`: how many times as large): everything grows from its feet
  if (f.big) for (const j of new Set([...p.body, ...(p.gun || [])])) { for (let i = 0; i < 12; i++) if (i % 4 < 3) j[i] *= f.big; j[12] = f.x + (j[12] - f.x) * f.big; j[13] = f.y + (j[13] - f.y) * f.big; j[14] = f.z + (j[14] - f.z) * f.big; }
  return p;
}
// what the game must remember of a moment, to know afterwards how somebody stood
export const keep = (f, m) => ({ x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch, low: f.low, lean: f.lean, lx: f.lx, ly: f.ly, phase: f.phase, weapon: f.weapon, aim: f.aim, pain: f.pain, busy: f.busy && { k: f.busy.k, t: f.busy.t, all: f.busy.all }, mag: f.mag, wounds: { legR: f.wounds.legR, legL: f.wounds.legL }, m: { ...m } });
// [joint, zone, middle x, y, from z, to z, how thick in x, y, and rounded beyond the ends by z]: about a thumb's width more than what is seen (tests/limbs.js holds them to both robots)
const two = (j, n, l) => [-1, 1].flatMap((k, i) => l.map(([a, x, y, ...r]) => [j + i * 3 + a, n + 'RL'[i], x, y * k, ...r]));
export const LIMBS = [[2, 'head', 0.1, 0, 1, 5.2, 5, 4.8, 3.6], [1, 'body', 0, 0, 0, 6, 4.8, 8.2, 2], [1, 'body', -0.7, 0, 7.5, 13.6, 7.2, 11, 4], [0, 'body', 0, 0, -2, 1, 5, 8, 3], ...two(3, 'arm', [[0, 0, 0.6, -7.4, 0.8, 4.2, 4, 2.6], [1, 0, 0, -7.6, 0.4, 3.2, 3, 2], [2, 0, 0, -1, 1, 3, 2.6, 1.6]]), ...two(9, 'leg', [[0, 0.3, 0.4, -11, 0.5, 4.5, 4.4, 2.4], [1, -0.2, 0, -11, 0.8, 3.7, 3.3, 2], [2, 1.6, 0, -1.6, 0, 5.4, 3, 2]])];
const inv = m => { const [a, b, c, , d, e, f, , g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, q = 1 / (a * A + b * B + c * C); return [A * q, (c * h - b * i) * q, (b * f - c * e) * q, B * q, (a * i - c * g) * q, (c * d - a * f) * q, C * q, (b * g - a * h) * q, (a * e - b * d) * q]; };
// the first part a line from p meets on its way d (0..upto of it). grow: thicker by that much (what flies is not a point). Returns { t, zone } or null
export function meet(J, p, d, upto, grow = 0) {
  let best = null, last = -1, P, D; for (const [j, zone, x, y, z0, z1, rx, ry, rz] of LIMBS) {
    if (j !== last) { last = j; const m = J[j], v = inv(m), a = p[0] - m[12], b = p[1] - m[13], c = p[2] - m[14], go = (a, b, c) => [v[0] * a + v[3] * b + v[6] * c, v[1] * a + v[4] * b + v[7] * c, v[2] * a + v[5] * b + v[8] * c]; P = go(a, b, c); D = go(d[0], d[1], d[2]); }
    const X = rx + grow, Y = ry + grow, Z = rz + grow, t = pill((P[0] - x) / X, (P[1] - y) / Y, P[2] / Z, D[0] / X, D[1] / Y, D[2] / Z, z0 / Z, z1 / Z); if (t !== null && t <= upto && (!best || t < best.t)) best = { t, zone };
  } return best;
}
// a line and a pill one thick round the z axis from a to b: where it goes in (0: it starts inside), or null
function pill(x, y, z, dx, dy, dz, a, b) {
  const c = Math.max(a, Math.min(b, z)); if (x * x + y * y + (z - c) ** 2 <= 1) return 0; let best = null; const put = t => { if (t >= 0 && (best === null || t < best)) best = t; };
  const A = dx * dx + dy * dy, B = x * dx + y * dy, q = B * B - A * (x * x + y * y - 1); if (A > 1e-12 && q >= 0) { const t = (-B - Math.sqrt(q)) / A, h = z + dz * t; if (h >= a && h <= b) put(t); }
  for (const e of [a, b]) { const w = z - e, A2 = A + dz * dz, B2 = B + w * dz, q2 = B2 * B2 - A2 * (x * x + y * y + w * w - 1); if (A2 > 1e-12 && q2 >= 0) put((-B2 - Math.sqrt(q2)) / A2); } return best;
}
// a point of the body to aim at: 'head', 'body' or 'feet'
export const spot = (J, what) => { const m = J[what === 'head' ? 2 : what === 'feet' ? 11 : 1], z = what === 'head' ? 4 : what === 'feet' ? 0 : 7; return { x: m[8] * z + m[12], y: m[9] * z + m[13], z: m[10] * z + m[14] }; };
