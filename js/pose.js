// How robots stand, walk, hold, reload and fall, and how a weapon's parts move: numbers in, joint matrices out. (No screen needed.)
import { mul, tr, rx, ry, rz, sc, all, at, sub3, add3, dot3, limb, bend, basis } from './shape.js';
import { BODY as B, HELD, NEAR, HINGE, DRUM, WHEEL, BELT, DISC, gun as gunMesh, shapeOf } from './models.js';
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const NONE = sc(0.0001), dirOf = (m, v) => sub3(at(m, ...v), at(m, 0, 0, 0));
export const STRIDE = { walk: 36, run: 56, crouch: 30 };       // ground covered by one step (sim.js makes the sound of it)

// st: { q: how far through reloading 0..1 or -1, s: seconds since the last shot, turn: the barrels' angle, mag, t: time, cut: the saw is cutting }
// the fresh rocket: the hand brings it up from below to the mouth of the launcher, then pushes it in (how far it is from its place)
const fetch = q => Math.sin(clamp((q - 0.18) / 0.34) * Math.PI), fresh = q => { const w = fetch(q); return [9.6 * (1 - ease((q - 0.5) / 0.22)) - 6 * w, w, -10 * w]; };
export function gunJoints(name, G, st) {
  const { q = -1, s = 9, turn = 0, mag = 1, t = 0 } = st; let a = G, b = G;
  if (name === 'pistol') { const back = mag < 1 && q < 0.85 ? 1 : s < 0.05 ? s / 0.05 : clamp(1 - (s - 0.05) / 0.09); a = mul(G, tr(-2 * back, 0, 0)); if (q >= 0) b = q < 0.22 ? all(G, ry(0.28), tr(0, 0, -q * 60), ry(-0.28)) : q < 0.5 ? NONE : all(G, ry(0.28), tr(0, 0, -6 * (1 - ease((q - 0.5) / 0.22))), ry(-0.28)); }
  if (name === 'shotgun') a = mul(G, tr(-3.8 * (s > 0.34 && s < 0.78 ? Math.sin((s - 0.34) / 0.44 * Math.PI) : 0), 0, 0));
  if (name === 'double') { const o = q < 0 ? 0 : ease(q / 0.12) * (1 - ease((q - 0.84) / 0.1)); a = all(G, tr(HINGE[0], 0, HINGE[1]), ry(0.62 * o), tr(-HINGE[0], 0, -HINGE[1])); b = q >= 0 && q < 0.3 ? (q < 0.12 ? a : all(a, tr(-(q - 0.12) * 70, 0, (q - 0.12) * 20))) : q >= 0.3 && q < 0.5 ? NONE : q >= 0.5 && q < 0.72 ? mul(a, tr(-7 * (1 - ease((q - 0.5) / 0.22)), 0, 0)) : a; }
  // (what holds the shots drops out, and a fresh one goes in)
  const cell = tip => { if (q < 0) return G; const [x, z] = HELD[name].cell, d = HELD[name].drop || [0, 0, -11], off = q < 0.26 ? ease(q / 0.26) : q < 0.42 ? 9 : 1 - ease((q - 0.42) / 0.26); return off > 1 ? NONE : all(G, tr(x + d[0] * off, d[1] * off, z + d[2] * off), ry(-0.5 * off * tip), tr(-x, 0, -z)); };
  if (name === 'smg' || name === 'rifle' || name === 'sniper') { a = mul(G, tr(-1.7 * (q > 0.78 && q < 0.92 ? Math.sin((q - 0.78) / 0.14 * Math.PI) : s < 0.03 ? s / 0.03 : clamp(1 - (s - 0.03) / 0.05)), 0, 0)); b = cell(1); }
  if (name === 'plasma') b = cell(0.2); if (name === 'chain') b = cell(0.2);
  // the drum turns on by one chamber after each shot; while loading the whole drum comes out to the left
  if (name === 'launcher') b = all(cell(0), tr(0, 0, DRUM[0]), rx((mag + (q < 0 ? 1 - ease((s - 0.18) / 0.26) : 0)) * Math.PI / 3), tr(0, 0, -DRUM[0]));
  // the revolver: the hammer goes back while the cylinder turns on to the next chamber; to load, the cylinder swings out to the left
  if (name === 'revolver') {
    const o = q < 0 ? 0 : ease((q - 0.1) / 0.12) * (1 - ease((q - 0.8) / 0.08)), w = s > 0.12 && s < 0.42 ? ease((s - 0.12) / 0.26) : 0; a = all(G, tr(1.6, 0, 1.4), ry(s < 0.12 ? 0.12 : 0.12 - 0.5 * w), tr(-1.6, 0, -1.4));
    b = all(G, tr(0, 0, 0.3), rx(-1.5 * o), tr(0, 0, WHEEL[0] - 0.3), rx((mag + (q < 0 ? 1 - ease((s - 0.12) / 0.26) : 0)) * Math.PI / 3), tr(0, 0, -WHEEL[0]));
  }
  // the belt hangs with its pouch and climbs by one cartridge with every shot
  if (name === 'chain') a = q >= 0 ? b : mag < 1 ? NONE : mul(G, tr(0, 0, -BELT * (1 - clamp(s / 0.07))));
  if (name === 'rocket') a = q >= 0 ? (q < 0.34 ? NONE : mul(G, tr(...fresh(q)))) : mag < 1 ? NONE : s < 0.9 ? mul(G, tr(-6 * (1 - ease((s - 0.4) / 0.5)), 0, 0)) : G;
  if (name === 'saw') { const v = mag > 0 ? (st.cut ? t * 37 : t * 1.2) % 6.2832 : 0; a = all(G, tr(DISC[0], 0, DISC[1]), ry(v), tr(-DISC[0], 0, -DISC[1])); }       // (the disc; idling, the clutch hardly turns it)
  const [mx, mz] = HELD[name].mz || [0, 0], fl = s < 0.055 && name !== 'saw' ? all(G, tr(mx, 0, mz), rx(t * 50), sc(0.8 + (t * 37) % 0.5), tr(-mx, 0, -mz)) : name === 'saw' ? cell(0.3) : NONE; return [G, a, b, fl];
}

// hands on the weapon. Returns [right hand, left hand] in the world; q as above
const RIGHT = all(ry(0.28), tr(-1.25, -0.85, -1.5)), REAR = tr(-1.25, -0.85, 0);
function hands(name, G, J, st) {
  const h = st.post ? { ...HELD[name], fore: st.post, post: true } : HELD[name], q = st.q ?? -1, right = h.grip ? all(G, tr(...h.grip), rx(-Math.PI / 2), REAR) : h.neck ? all(G, tr(h.neck[1], 0, h.neck[2]), ry(h.neck[0]), tr(-1.25, -0.85, -2)) : mul(G, RIGHT); if (!h.fore) return [right, null]; let f = h.fore, M = G;
  if (name === 'shotgun') M = J[1]; if (name === 'double') M = J[1];
  // while reloading the left hand goes down for more and comes back to where it belongs
  const go = q < 0 ? 0 : name === 'shotgun' ? Math.sin(clamp(q) * Math.PI) : ease(q / 0.18) * (1 - ease((q - 0.72) / 0.14)), port = { pistol: [0.3, 0.6, -5.5], shotgun: [3.6, 0, -0.9], double: [1.4, 0.4, 1.4], smg: [5.6, 0.4, -4.4], rifle: [6.6, 0.4, -4.4], plasma: [4.8, 0.4, -2.4], chain: [6.4, 1, -4.6], saw: [-0.4, 0.4, -4], rocket: [15, 0, 1.2], launcher: [9.6, 3, -3.4], sniper: [8.2, 0.4, -3.6], revolver: [1.6, 2.6, -0.4], ...(st.drum ? { smg: [4.8, 0.4, -4.9], rifle: [6.35, 0.4, -4.9], plasma: [4.8, 0.4, -4.9], chain: [6.4, 1, -5] } : null) }[name] || f, away = name === 'shotgun' ? 0 : Math.sin(clamp((q - 0.18) / 0.34) * Math.PI);
  if (name === 'rocket') { const k = ease((q - 0.18) / 0.14), e = 1 - ease((q - 0.5) / 0.22); port[0] += k * (3.4 + 2.4 * e); port[2] += k * (0.5 + 1.5 * e); }       // (on the shaft in front of the mouth, at last under the head)
  f = mix(f, port, go); f = add3(f, [-6, 1, -10], away);
  const X = h.cup || h.post ? (go > 0.5 ? [[0, -1, 0], [0, 0, -1], [1, 0, 0]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) : h.top ? [[0, -1, 0], [0, 0, 1], [-1, 0, 0]] : [[0, -1, 0], [0, 0, -1], [1, 0, 0]], bar = h.cup ? (go > 0.5 ? 0.4 : 0.2) : h.post && go <= 0.5 ? 0.5 : 0.85;
  const roll = st.full && !h.cup && !h.top && !h.post ? 1 - go : 0;       // (your own left hand lies at a slant under the barrel, the wrist behind and below)
  return [right, all(M, tr(f[0] + roll * 1.5, f[1], f[2]), rx(roll * 0.3), rz(roll * 0.85), ry(roll * -0.35), basis(...X, [0, 0, 0]), tr(-1.25, bar + (st.full ? 0.35 : 0), 0))];
}
// how the left thumb lies along the side of this weapon, in the hand's own measures: { t: three points, up: away from the gun }. The hand comes from
// behind at a slant, so an ordinary thumb would point past the gun into the air. null: the hand holds it another way
const held = new Map(), I4 = tr(0, 0, 0), back = (m, p) => { const d = [p[0] - m[12], p[1] - m[13], p[2] - m[14]]; return [0, 4, 8].map(c => d[0] * m[c] + d[1] * m[c + 1] + d[2] * m[c + 2]); };
export function grasp(name, post) {
  const key = shapeOf(name) + (post ? '+' : ''); if (held.has(key)) return held.get(key); const h = post ? { ...HELD[name], post } : HELD[name]; let out = h?.post ? { t: [[-0.75, 0.1, 1.5], [-0.75, -1.35, 1.95], [0.75, -2.2, 1.95]] } : null;       // (an upright grip: the thumb closes round it)
  if (h?.fore && !h.cup && !h.top && !h.post) {
    const H = hands(name, I4, [I4, I4, I4, I4], { q: -1, full: true })[1], V = gunMesh(name), a = at(H, -0.5, 0.05, 1.3);
    // how far the gun reaches to the left at x, z (-9: there is nothing)
    const side = (x, z) => { let y = -9; for (let i = 0; i < V.length; i += 36) { if (V[i + 11] === 3) continue; const [A, B2, C] = [0, 12, 24].map(k => [V[i + k], V[i + k + 1], V[i + k + 2]]), d = (B2[0] - A[0]) * (C[2] - A[2]) - (C[0] - A[0]) * (B2[2] - A[2]); if (Math.abs(d) < 1e-9) continue; const u = ((x - A[0]) * (C[2] - A[2]) - (C[0] - A[0]) * (z - A[2])) / d, v = ((B2[0] - A[0]) * (z - A[2]) - (x - A[0]) * (B2[2] - A[2])) / d; if (u < 0 || v < 0 || u + v > 1) continue; y = Math.max(y, A[1] + (B2[1] - A[1]) * u + (C[1] - A[1]) * v); } return y; };
    const rest = (x, z, r) => { let best = null; for (let k = -0.9; k <= 0.9; k += 0.3) { const y = Math.max(side(x, z + k - r * 0.6), side(x, z + k), side(x, z + k + r * 0.6), side(x + 0.4, z + k)); if (y > -8 && (!best || y - Math.abs(k) * 0.4 > best[3])) best = [x, y + r * 0.86, z + k, y - Math.abs(k) * 0.4]; } return best && best.slice(0, 3); };
    let b = null, c = null; for (const [k, up] of [[1, 0], [0.75, 0.5], [0.5, 0.9], [0.3, 1.2], [0.6, 2], [0.3, 2.6]]) { b = rest(a[0] + 1.5 * k, a[2] + 0.95 + up * 0.5, 0.62); c = b && rest(b[0] + 1.75 * k, b[2] + 0.1 + up, 0.5); if (c) break; }       // (a short gun: the thumb goes up more steeply)
    if (c) out = { t: [a, b, c].map(p => back(H, p)), up: back(H, [H[12], H[13] + 1, H[14]]), at: [a, b, c] };
  }
  held.set(key, out); return out;
}
const WRIST = [-1.6, 0, 0];

// (side: 1 weapon on the right, -1 left, 0 the middle; small: 1 = further off; tall: 1 = a phone held upright)
// (aiming: up and towards the middle, but below the cross, so that the gun never hides what you aim at)
// your own view. C: the eye (x forward, y left, z up). v: { up (aimed), lift (lowered), bx, bz (swing), kick, … as in gunJoints }. Returns { gun, arms }
// (v.sprint 0..1: the weapon turned sideways, across the body)
const GRIP = 0.85;
export function firstPerson(name, C, v) {
  const h0 = v.near && NEAR[name]?.turn ? { ...HELD[name], ...NEAR[name] } : HELD[name], h = v.line ? { ...h0, line: v.line } : h0, u = v.near && name === 'saw' ? 0 : ease(v.up || 0), sp = ease(v.sprint || 0), low = Math.max(v.lift || 0, name === 'fist' ? sp * 0.42 : 0); const sd = v.side ?? 1, m = sd || 0.3, far = (v.small || 0) * 8, near = v.near ? NEAR[name] : null, H0 = near ? near.at : h.hip, hip = [H0[0] + far, H0[1] * sd, H0[2] - (v.tall || 0) * 5 - (sd ? 0 : 1.5)]; let p = mix(hip, h.sight ? [hip[0] + (near ? near.aim ?? 2 : 1), hip[1] * (near ? 0.16 : 0.42), (hip[2] - h.sight) / 2 + 0.2 - (h.dip || 0)] : hip, u); if (h.line) p = mix(hip, [hip[0] + (near?.aim ?? 1), v.line ? 0 : -(h.side || 0), -h.line], u);       // (an open sight comes round the cross)
  const k = (v.kick || 0) * (h.kick || 0);
  // free aim: the grip goes GRIP of the way with the cross, and the barrel always points straight at the cross (`more`), so a shot leaves along the barrel
  // (aimed through a window, the whole weapon goes with the cross, or the cross would leave the window)
  const to = v.to || [0, 0], gs = h.mz ? GRIP + (h.line ? (1 - GRIP) * u : 0) : 1; if (to[0] || to[1]) C = all(C, rz(to[0] * gs), ry(to[1] * gs));
  const q = v.q ?? -1, shake = name === 'saw' && v.mag > 0 ? Math.sin(v.t * 90) * (v.cut ? 0.16 : 0.05) : 0;
  p = [p[0] - k * 0.75 - low * 2, p[1] + v.bx * (1 - 0.85 * u), p[2] + v.bz * (1 - 0.85 * u) - low * 13 + k * 0.12 + shake];
  const over = sd || 1, ld = q < 0 ? 0 : ease(q / 0.14) * (1 - ease((q - 0.84) / 0.16)); if (ld) p = add3(p, [(h.across || 0) + 6, over * 1.2, (name === 'saw' ? 3.4 : 2.6) + (v.tall || 0) * 2], ld); if (name !== 'fist') p = add3(p, [(h.across || 0) + 5, over * -0.5 + v.bx * 0.9, -1.2 + v.bz * 1.2], sp);
  if (name === 'fist') {
    const s = v.s, z = s < 0.12 ? ease(s / 0.12) : clamp(1 - (s - 0.12) / 0.26), R = all(C, tr(p[0] + z * 11, p[1] + z * 4.5, p[2] + z * 5), rz(0.25 + z * 0.2), rx(-0.3 - z * 1.1), ry(-0.35 * (1 - z))), L = all(C, tr(14 - z * 2, 6.5 + v.bx, -8.5 - v.bz - low * 12), rz(-0.3), rx(0.35), ry(-0.35)); return { gun: null, arms: limbs(C, R, L) };
  }
  if (near && ld) p = add3(p, near.load || [1, 0, -1.4], ld);
  // (as the player has placed it by hand: place.js)
  const o = v.own || [0, 0, 0, 0, 0, 0], z = v.load || [0, 0, 0, 0, 0, 0], [a, b, c, d, e, f] = o.map((n, i) => (i < 3 ? n : n * (1 - ld)) + z[i] * ld); p = add3(p, [a, b * over, c]);
  const G = all(C, tr(...p), ry(-to[1] * gs), rz(to[0] * (1 - gs)), ry(to[1]), rz(d * over), ry(-e), rx(f * over), rz(((h.turn || 0) * (1 - u)) * (sd ? m : 0) + over * sp * (1.12 - (h.turn || 0)) + over * ld * (0.95 - (h.turn || 0))), ry(sp * -0.1 - ld * 0.22), rx(over * (sp * -0.3 + ld * 0.22)), ry(-(h.tip || 0) * (1 - u) - k * 0.035 + low * 0.75), rx(near ? near.roll * over * (1 - u) * (1 - ld) : 0)), J = gunJoints(name, G, v), [r, l] = hands(name, G, J, v); const A = limbs(C, r, l, v.full, near), rest = l && (v.q ?? -1) < 0; if (grasp(name, v.post)) A.push(rest ? l : NONE, rest ? NONE : l); return { gun: J, arms: A };
}
// forearms go steeply down, close under the weapon; the upper arms run from the elbows to shoulders below and behind the eye,
// so that an arm always leaves the picture and never just ends (joints: forearm, hand, forearm, hand, two upper arms)
// (held close: the elbows stand further out, so the left forearm comes up from below in plain sight)
function limbs(C, R, L, full, near) {
  const f = dirOf(C, [0, 0, 1]), one = (H, side) => { const E = side > 0 && near?.elbow, w = at(H, ...WRIST), l = at(C, 0, 0, 0), k = d => dot3(sub3(w, l), dirOf(C, d)), e0 = at(C, k([1, 0, 0]) - (E ? -E[0] : full ? 6 : 7), k([0, 1, 0]) + side * (E ? E[1] : near ? 3.6 : full ? 2.6 : 1.6), k([0, 0, 1]) + (E ? E[2] : near ? -8 : -11)), d = sub3(e0, w), n = Math.hypot(...d) || 1, e = add3(w, d, (B.fore - 0.6) / n); return [limb(e, w, f), limb(e, at(C, -9, side * 8, -26), f)]; };
  const r = one(R, -1), q = L ? one(L, 1) : [NONE, NONE]; return [r[0], R, q[0], L || NONE, r[1], q[1]];
}

// a whole robot. o: { x, y, z, yaw, pitch, low, phase, go (0..1 how much it walks), way (towards where, seen from the front), run, weapon, ready (0 relaxed .. 1), aim, kick, dead (seconds, or -1), fall (the way it falls), limp: [right, left], ground(x, y) }
const CARRY = { pistol: [11, -2.6, -2.5], revolver: [11, -2.6, -2.5], shotgun: [6.5, -4.6, -4.5], double: [6.5, -4.6, -4.5], chain: [6.5, -4.8, -4.8], rocket: [2.5, -7.4, -0.8], plasma: [7, -4.6, -4], saw: [11, -4, -7], smg: [10, -3.6, -3.2], rifle: [7, -4.6, -4.2], launcher: [3, -4.8, -4.2], sniper: [6.2, -4.6, -4.2] };
export function robotPose(o) {
  const w = o.weapon, D = o.dead ?? -1, down = D < 0 ? 0 : ease(D / 0.75), knees = D < 0 ? 0 : ease(D / 0.35), low = Math.max(o.low, 0.45 * knees), go = o.go * (1 - knees), run = o.run * go, face = rz(o.yaw), t = o.t || 0;
  // falling: over the feet, away from the shot, with a small bounce
  let root = tr(o.x, o.y, o.z); if (D >= 0) { const a = 1.5 * Math.min(1, (D / 0.75) ** 2) - (D > 0.75 && D < 1 ? 0.09 * Math.sin((D - 0.75) / 0.25 * Math.PI) : 0); root = all(root, tr(0, 0, 5.6 * down), rz(o.fall), ry(a), rz(-o.fall)); } root = mul(root, face);
  const bob = Math.cos(o.phase * Math.PI * 4) * 0.8 * go, breath = Math.sin(t * 1.7) * 0.18, h = lerp(27.2 - 2.1 * go - run * 0.8, 12.4, low) + bob + breath * (1 - go);
  const hips = all(root, tr(-2.5 * low, Math.sin(o.phase * Math.PI * 2) * 0.7 * go, h), rz(o.way ? Math.max(-0.5, Math.min(0.5, Math.sin(o.way) * 0.5)) * go : 0), ry(low * 0.3 + run * 0.12)), two = w === 'fist' ? 0.1 : w === 'pistol' || w === 'revolver' ? 0.15 : 0.5;
  const p = clamp(o.pitch, -0.9, 0.9), chest = all(hips, tr(0, 0, B.waist), rz(-two * (1 - down) + Math.sin(o.phase * Math.PI * 2) * 0.08 * go), ry(low * 0.5 + run * 0.14 + p * 0.35 - (o.hurt || 0) * 0.25)), neck = at(chest, 0, 0, B.neck), look = D < 0 ? all(face, ry(p * 0.75)) : null;
  const head = look ? all(tr(...neck), look) : all(chest, tr(0, 0, B.neck), ry(0.55 * down), rx(0.4 * down)), J = new Array(15); J[0] = hips; J[1] = chest; J[2] = head;
  // the weapon, and the arms that hold it
  const mid = at(chest, 0, 0, 12.4), out = [Math.cos(o.yaw), Math.sin(o.yaw), 0], lft = [-out[1], out[0], 0]; let gun = null, R, L;
  const ready = Math.max(o.ready ?? 1, o.aim || 0), k = (o.kick || 0) * (HELD[w].kick || 0);
  if (D >= 0) { const g = ease(D / 0.6); R = all(chest, tr(6 + 3 * g, -13 - 2 * g, 12 - 4 * g), rz(-0.6), ry(1.1 - g)); L = all(chest, tr(4 - 2 * g, 14, 9 + 7 * g), rz(0.8), ry(1.2 - g)); if (w !== 'fist') { const gx = o.x + Math.cos(o.yaw - 1) * 17, gy = o.y + Math.sin(o.yaw - 1) * 17; gun = gunJoints(w, all(tr(gx, gy, lerp(o.z + 26, (o.ground ? o.ground(gx, gy) : o.z) + 1.2, Math.min(1, (D / 0.5) ** 2))), rz(o.yaw - 0.7 - g), rx(1.5 * g)), { ...o, q: -1, s: 9 }); } }
  else if (w === 'fist') { const s = o.s ?? 9, z = s < 0.12 ? ease(s / 0.12) : clamp(1 - (s - 0.12) / 0.26), H = (x, y, zz, r) => all(tr(...add3(add3(add3(mid, out, x), lft, y), [0, 0, 1], zz)), face, ry(p - 0.5), rx(r)); R = H(9 + 8 * z, -4.5 + 2 * z, lerp(-7, 1, ready), -0.4 - z); L = H(10 - 2 * z, 4.5, lerp(-8, 0, ready), 0.4); }
  else {
    const c = CARRY[w], q = o.q ?? -1, tl = q < 0 ? 0 : Math.sin(clamp(q) * Math.PI), lower = (1 - ready) * (w === 'rocket' ? 0.1 : 0.55), up = o.aim || 0, off = [c[0] - k * 0.6, c[1] * (1 - 0.45 * up), c[2] + up * (w === 'rocket' ? 0.5 : 4) - (1 - ready) * 3]; if (o.bulk) { off[0] += 7; off[1] -= 7.5; off[2] -= 3.5; } /* (past the thick chest of the heavy robot) */ const F = all(tr(...mid), face, ry(p)), G = all(F, tr(...off), rz((1 - ready) * 0.5 + (w === 'rocket' ? 0 : run * 0.6)), ry(lower * (1 - 0.6 * run) - k * 0.05 - tl * 0.3), rx(-tl * 0.5), ry((o.swap || 0) * 1.1)); gun = gunJoints(w, G, o); [R, L] = hands(w, G, gun, o); if (!L) L = all(chest, tr(6, 10, 2), ry(1));
  }
  const front = add3([0, 0, 0.35], out), arm = (H, i, side) => { const s = at(chest, B.shoulder[0], B.shoulder[1] * side, B.shoulder[2]), wr = at(H, ...WRIST), [e, end] = bend(s, wr, B.arm, B.fore, D < 0 ? add3(add3([0, 0, -1], lft, side * 0.75), out, -0.35) : add3([0, 0, 1], lft, side * 0.9)), d = sub3(end, wr); J[i] = limb(s, e, front); J[i + 1] = limb(e, end, front); J[i + 2] = mul(tr(...d), H); };
  arm(R, 3, -1); arm(L, 6, 1);
  // legs: a foot on the ground stays where it is while the body passes over it
  const duty = lerp(0.42, 0.29, o.run), S = lerp(lerp(STRIDE.walk, STRIDE.run, o.run), STRIDE.crouch, low), A = duty * S, cw = Math.cos(o.way || 0), sw = Math.sin(o.way || 0);
  for (const [i, side, off] of [[9, -1, 0], [12, 1, 0.5]]) {
    const ph = ((o.phase + off) % 1 + 1) % 1, st = ph < duty, u = st ? ph / duty : (ph - duty) / (1 - duty), step = st ? A * (1 - 2 * u) : A * (2 * ease(u) - 1), lift = st ? 0 : Math.sin(u * Math.PI) * lerp(4.5, 9, o.run) * (o.limp?.[side < 0 ? 0 : 1] ? 0.35 : 1);
    const rest = [lerp(side > 0 ? 3 : -3.5, side > 0 ? 7 : -7.5, low), side * lerp(6.8, 8, low)], fx = lerp(rest[0], step * cw, go) + (D >= 0 ? side * 3 * knees : 0), fy = lerp(rest[1], side * 5.4 + step * sw, go), hip = at(hips, 0, B.leg[0] * side, 0), foot = at(root, fx, fy, 0);
    let g = 0; if (o.ground && D < 0) g = clamp(o.ground(foot[0], foot[1]) - o.z, -14, 14) * (st || go < 0.1 ? 1 : 0.6); const heel = go > 0.1 ? (st ? clamp((u - 0.6) / 0.4) * 0.45 : (1 - u) * 0.5 - u * 0.25) * go : side < 0 ? low * 0.7 : 0, up = dirOf(root, [0, 0, 1]), ank = add3(foot, up, B.ankle + lift * go + g + Math.abs(heel) * 4.2), [kn, an] = bend(hip, ank, B.leg[1], B.leg[2], add3(dirOf(root, [1, side * 0.18, 0]), up, 0.1));
    const fr = dirOf(root, [1, 0, 0.2]); J[i] = limb(hip, kn, fr); J[i + 1] = limb(kn, an, fr); const o3 = root.slice(); o3[12] = an[0]; o3[13] = an[1]; o3[14] = an[2]; J[i + 2] = all(o3, rz(side * 0.14), ry(heel));
  }
  return { body: J, gun };
}
