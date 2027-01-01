// The mind that guesses where the others are. A robot with it imagines many possible opponents ("shades") walking about the level. Those it would have seen, were they there,
// vanish; a noise or a glimpse draws them together; then they walk on. Where most of them will soon be is where it goes next. It knows nothing a player does not know:
// the map, what this robot sees and hears itself, and how many are still standing. A rattle thrown to mislead draws them like any other noise. (No screen needed.)
import * as R from './rules.js'; import { eyeAt, eyeOf, wrap } from './sim.js';
export const SHADES = 120, EVERY = 0.5;
const BLOCK = 128, rand = n => Math.random() * n | 0, far = (a, b) => Math.hypot(a[0] - b.x, a[1] - b.y);
// the level in larger pieces, about 4 metres wide, and the ways between them; made once for each level
export class Parts {
  static of(nav) { return nav.parts ||= new Parts(nav); }
  constructor(nav) {
    const home = new Set(nav.places), of = this.of = new Int32Array(nav.M).fill(-1), P = this.at = [], next = i => { const l = []; for (let k = 0; k < 8; k++) { const j = nav.walk[i * 8 + k]; if (j >= 0) l.push(j); } for (const j of nav.up?.get(i) || []) l.push(j); return l; }, key = a => Math.floor(a[0] / BLOCK) + ',' + Math.floor(a[1] / BLOCK);
    for (const s of nav.places) { if (of[s] >= 0) continue; const n = P.length, k = key(nav.at(s)), q = [s]; of[s] = n; for (let c = 0; c < q.length; c++) for (const j of next(q[c])) if (of[j] < 0 && home.has(j) && key(nav.at(j)) === k && Math.abs(nav.at(j)[2] - nav.at(s)[2]) < 72) { of[j] = n; q.push(j); } const l = q.map(i => nav.at(i)), x = l.reduce((v, a) => v + a[0], 0) / l.length, y = l.reduce((v, a) => v + a[1], 0) / l.length; P.push(l.reduce((b, a) => Math.hypot(a[0] - x, a[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? a : b)); }
    const N = this.N = P.length; this.out = Array.from({ length: N }, () => new Set()); this.in = Array.from({ length: N }, () => []); this.nav = nav; for (const s of nav.places) for (const j of next(s)) if (of[j] >= 0 && of[j] !== of[s]) this.out[of[s]].add(of[j]); this.out.forEach((l, i) => { for (const j of l) this.in[j].push(i); }); this.ways = new Map();
  }
  part(x, y, z) { const c = this.nav.cell(x, y, this.nav.ok, z ?? null); if (c >= 0 && this.of[c] >= 0) return this.of[c]; let b = 0, d = 1e9; this.at.forEach((a, i) => { const e = Math.hypot(a[0] - x, a[1] - y) + Math.abs(a[2] - (z ?? a[2])) * 2; if (e < d) { d = e; b = i; } }); return b; }
  // from every part the next one on the way to a part, and how far it is
  to(t) { let w = this.ways.get(t); if (w) return w; const go = new Int16Array(this.N).fill(-1), d = new Float32Array(this.N).fill(1e9), q = [t], A = this.at; d[t] = 0; const inq = new Uint8Array(this.N); for (let k = 0; k < q.length; k++) { const j = q[k]; inq[j] = 0; for (const i of this.in[j]) { const e = d[j] + Math.hypot(A[i][0] - A[j][0], A[i][1] - A[j][1]); if (e < d[i] - 0.01) { d[i] = e; go[i] = j; if (!inq[i]) { inq[i] = 1; q.push(i); } } } } w = { go, d }; if (this.ways.size > 300) this.ways.delete(this.ways.keys().next().value); this.ways.set(t, w); return w; }
}
// how many of the imagined opponents are of the kind that sits and waits
const CAMP = 0.4, SITS = Object.assign(R.newFighter(0, ''), { low: 1, gait: 'still' });
export class Guess {
  constructor(bot) { this.bot = bot; this.P = Parts.of(bot.sim.nav); this.wait = Math.random() * EVERY; this.heard = bot.sim.t; this.hadT = -99; this.shades = Array.from({ length: SHADES }, () => this.shade(rand(this.P.N))); }
  // one possible opponent (camp: one who waits in one place for long; without these nobody ever looked into the far corners): in which part (r), where to, how fast, how long it still stands
  shade(r, to = rand(this.P.N)) { const v = Math.random(); return { r, to, v: v < 0.25 ? R.MOVE.crouch : v < 0.85 ? R.MOVE.walk : R.MOVE.run * 0.8, left: Math.random(), still: 0, sit: 0, camp: Math.random() < CAMP }; }
  get foes() { return this.bot.sim.fighters.filter(o => o !== this.bot.f && !o.dead && !R.mates(this.bot.f, o)).length || 1; }
  // somebody was noticed there: a share of the shades gather. wide: how unsure the place is; way: which way they were going
  gather(x, y, z, share, wide, way = null) {
    const P = this.P, here = P.part(x, y, z), near = [here]; if (wide > 90) for (let i = 0; i < P.N; i++) if (i !== here && far(P.at[i], { x, y }) < wide && Math.abs(P.at[i][2] - P.at[here][2]) < 150) near.push(i);
    for (const s of this.shades) if (Math.random() < share) { let to = rand(P.N); if (way !== null) for (let i = 0; i < 6; i++) { const a = P.at[to]; if (Math.abs(wrap(Math.atan2(a[1] - y, a[0] - x) - way)) < 1) break; to = rand(P.N); } Object.assign(s, this.shade(near[rand(near.length)], to)); }
  }
  // seen, and now out of sight: many run away from this robot, not across the whole level, and then sit still for a while; a few duck behind the nearest corner and wait
  flee(x, y, z) { const P = this.P, f = this.bot.f, near = P.to(P.part(x, y, z)).d; for (const s of this.shades) if (far(P.at[s.r], { x, y }) < 200) { const v = Math.random(); if (v > 0.85) { s.still = 4 + Math.random() * 14; continue; } if (v > 0.6) continue; let best = s.to, top = -1e9; for (let i = 0; i < 5; i++) { const q = rand(P.N), a = P.at[q], v = far(a, f) - 0.7 * Math.abs(near[q] - 300 - Math.random() * 1000); if (near[q] < 1e8 && v > top) { top = v; best = q; } } s.to = best; s.v = Math.random() < 0.6 ? R.MOVE.run * 0.9 : R.MOVE.walk; s.sit = 6 + Math.random() * 16; } }
  walk(s, dt) { if (s.still > 0) { s.still -= dt; return; } for (let n = 0; dt > 0 && n < 8; n++) { if (s.r === s.to) { s.to = rand(this.P.N); s.still = s.sit || (s.camp ? 25 + Math.random() * 95 : Math.random() < 0.5 ? Math.random() * 9 : 0); s.sit = 0; s.v = Math.min(s.v, R.MOVE.walk); return; } const W = this.P.to(s.to), j = W.go[s.r]; if (j < 0) { s.to = rand(this.P.N); return; } const t = (W.d[s.r] - W.d[j]) / s.v * s.left; if (t > dt) { s.left -= dt / t * s.left; return; } dt -= t; s.r = j; s.left = 1; } }
  tick(dt) {
    const b = this.bot, S = b.sim, f = b.f, L = b.last; if (b.foe) { this.hadT = S.t; return; } if ((this.wait -= dt) > 0) return; this.wait += EVERY; const one = 1 / this.foes;
    for (const s of this.shades) this.walk(s, EVERY);
    // a glimpse, or a hit: since the last time it thought about it
    if (L && L.t !== this.was && S.t - L.t < 6) { this.was = L.t; const v = Math.hypot(L.vx || 0, L.vy || 0); this.gather(L.x, L.y, L.z, Math.max(0.5, one * 0.97), L.o ? 40 : 160, v > 40 ? Math.atan2(L.vy, L.vx) : null); if (L.o) this.flee(L.x, L.y, L.z); this.heard = Math.max(this.heard, L.t); }
    // noises of somebody else. Steps and shots say more than a rattle: but a rattle is a noise like others, and can mislead
    for (const h of b.log) if (h.t > this.heard && h.who) { this.heard = h.t; this.gather(h.x, h.y, h.z, Math.max(0.4, 0.85 * one), 60 + Math.hypot(h.x - f.x, h.y - f.y) * 0.15); }
    // silence says something too: who runs not far away, or walks close by, would have been heard (not while it makes noise itself)
    const quiet = f.gait !== 'run' && !f.daze && S.t - this.heard > 1.5, hush = s => quiet && !s.still && s.v > 100 && far(this.P.at[s.r], f) < (s.v > 150 ? 700 : 190) && Math.random() < 0.35;
    // who would have been seen? In the dark and far away less surely
    const E = eyeAt(f), eye = { x: E.x, y: E.y, z: eyeOf(f) }, sure = new Map(), gone = [], left = []; for (const s of this.shades) { const sits = s.camp && s.still > 0, key = sits ? s.r + this.P.N : s.r; let p = sure.get(key); if (p === undefined) { const a = this.P.at[s.r], d = far(a, f), off = Math.abs(wrap(Math.atan2(a[1] - f.y, a[0] - f.x) - f.yaw)); p = 0; if (Math.abs(a[2] - f.z) < 60 && d < 70) p = 1; else if (d < 1500 && off < 1.05 && S.level.sees(eye, { x: a[0], y: a[1], z: a[2] + 36 })) p = sits ? this.spot(a, d, off) : (off < 0.6 ? 0.9 : 0.6) * Math.min(1, 0.15 + S.level.lightAt(a[0], a[1], a[2] + 30) / 130) * Math.min(1, 520 / d); sure.set(key, p); } (Math.random() < p || hush(s) ? gone : left).push(s); }
    if (!gone.length) return; if (left.length < SHADES * 0.04) { for (const s of gone) { let r = rand(this.P.N); for (let i = 0; i < 8 && (sure.get(r) || far(this.P.at[r], f) < 500); i++) r = rand(this.P.N); Object.assign(s, this.shade(r)); } return; }       // (wrong about everything: it starts anew)
    for (const s of gone) { const o = left[rand(left.length)]; Object.assign(s, this.shade(o.r, Math.random() < 0.5 ? o.to : undefined)); if (o.still > 0 && o.camp) Object.assign(s, { camp: true, still: o.still }); }
  }
  // how surely somebody crouched there would have been noticed in this half second: by the same rule as the robot's own eyes (bot.js eyes)
  spot(a, d, off) { const s = R.shown(SITS, this.bot.sim.level.lightAt(a[0], a[1], a[2] + 30)); return Math.min(1, EVERY * 3.4 * this.bot.k.eyes * s * s * (off < 0.6 ? 1 : 0.5) * Math.max(0.15, Math.min(1.5, 260 / d)) * (d < 130 ? 2.5 : 1)); }
  // how many are likely near a part, from 0 to 1
  weight(r, wide = 260) { const a = this.P.at[r]; let n = 0; for (const s of this.shades) { const q = this.P.at[s.r]; if (Math.hypot(a[0] - q[0], a[1] - q[1]) < wide && Math.abs(a[2] - q[2]) < 100) n++; } return n / SHADES; }
  // where to go: many likely ones, not too far; each is taken where it will be by the time one gets there. roam: no further than that
  goal(roam = 0) {
    const P = this.P, f = this.bot.f, D = P.to(P.part(f.x, f.y, f.z)).d, sum = new Map(); for (const s of this.shades) { const d = Math.min(D[s.r], 4000), t = Math.min(5, d / R.MOVE.walk * 0.6), q = { ...s }; if (t > 0.5) this.walk(q, t); sum.set(q.r, (sum.get(q.r) || 0) + 1); }
    const l = [...sum.keys()].filter(r => D[r] < 1e8 && (!roam || far(P.at[r], f) < roam)); let best = null, top = 0; for (const r of l) { const a = P.at[r]; let n = 0; for (const [q, k] of sum) { const b = P.at[q]; if (Math.abs(a[2] - b[2]) < 100 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 260) n += k; } const v = n / (3000 + D[r]) * (0.8 + Math.random() * 0.4); if (v > top) { top = v; best = r; } }
    if (best === null) return null; const a = P.at[best]; return { x: a[0], y: a[1], z: a[2], r: best, w: this.weight(best) };
  }
  // is somebody likely close by, and did something say so lately? (then it is better to let them come)
  close(reach = 650) { const f = this.bot.f; if (this.bot.sim.t - this.heard > 14) return 0; let n = 0; for (const s of this.shades) { const a = this.P.at[s.r]; if (far(a, f) < reach && Math.abs(a[2] - f.z) < 150) n++; } return n / SHADES; }
  // which way to look: where the most likely ones near by are (null: nobody likely near)
  side(reach = 700) { const f = this.bot.f; let x = 0, y = 0, n = 0; for (const s of this.shades) { const a = this.P.at[s.r], d = far(a, f); if (d < 60 || d > reach || Math.abs(a[2] - f.z) > 150) continue; const k = 1 / (150 + d); x += (a[0] - f.x) / d * k; y += (a[1] - f.y) / d * k; n++; } return n < SHADES * 0.05 || Math.hypot(x, y) < 1e-4 ? null : Math.atan2(y, x); }
}
