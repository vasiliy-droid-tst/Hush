// How hunters use grenades and mines. They work out a throw with the real rules of flight, and choose narrow places where people pass.
// They know the map, as a practised player does; about others only what they have seen or heard themselves (bot.memo).
import * as R from './rules.js';
import { eyeOf, glide, bounce, wrap } from './sim.js';
const far2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rand = l => l[Math.random() * l.length | 0];

// where a grenade or mine would end, thrown from here at this angle
export function trial(S, f, kind, yaw, pitch) {
  const K = kind === 'mine' ? R.MINE : R.GRENADE, L = S.level, cp = Math.cos(pitch), dt = 1 / 60, o = { x: f.x, y: f.y, z: eyeOf(f) - 6, vx: Math.cos(yaw) * cp * K.fly, vy: Math.sin(yaw) * cp * K.fly, vz: K.up - Math.sin(pitch) * K.fly };
  for (let t = 0; t < (K.fuse || 3); t += dt) {
    const c = glide(L, o, dt); if (!c) continue;
    if (kind === 'mine') { const s = c.what === 'wall' ? [c.line.front, c.line.back] : [c.sec]; return c.what === 'sky' || c.what === 'ceil' || s.some(s => s && (s.door || s.lift)) ? null : { x: c.x, y: c.y, z: c.z }; }
    bounce(o, c); if (c.what === 'floor' && Math.abs(o.vz) < 60) { o.z = c.z; break; }
  }
  return kind === 'mine' ? null : { x: o.x, y: o.y, z: o.z };
}

// from where a place can be mined: far enough away, in sight of it
const stands = (nav, L, p) => nav.places.map(i => nav.at(i)).filter(([x, y, h]) => { const d = Math.hypot(x - p.x, y - p.y), s = L.sectorAt(x, y); return d > 210 && d < 430 && !s.door && !s.lift && L.sees({ x, y, z: h + 40 }, { x: p.x, y: p.y, z: p.z + 6 }); }).map(([x, y]) => ({ x, y, light: L.lightAt(x, y) }));

// the narrow places of a level where many ways lead through; worked out a little at a time
export function sites(nav, level) {
  const W = nav.traffic ||= { n: 0, count: new Map() }; if (W.list) { const p = W.list.find(p => !p.from); if (p) p.from = stands(nav, level, p); return p ? null : W.list; }
  if (W.n++ < 90) { const a = nav.at(rand(nav.places)), b = nav.at(rand(nav.places)); for (const [x, y, z] of nav.path(a[0], a[1], b[0], b[1], a[2], b[2]) || []) { if (z > level.sectorAt(x, y).floor + 20) continue; const i = nav.cellAt(x, y); W.count.set(i, (W.count.get(i) || 0) + 1); } return null; }
  const wide = (i, d) => { let n = 1; for (const k of [d, -d]) for (let j = i + k; j < nav.N && nav.ok[j] && n < 9; j += k) n++; return n; }, all = [];
  for (const [i, n] of W.count) { const [x, y] = nav.at(i), s = level.sectorAt(x, y); if (s.door || s.lift || Math.min(wide(i, 1), wide(i, nav.w)) > 4) continue; all.push({ x, y, z: s.floor, n }); }
  all.sort((a, b) => b.n - a.n); const out = []; for (const p of all) if (out.length < 24 && out.every(o => far2(o, p) > 170)) out.push(p); for (const p of out) p.n /= out[0].n; W.list = out; return null;
}

// which place to mine now, and where to stand for it: { site, x, y }
export function ambush(b) {
  const S = b.sim, f = b.f, L = S.level, list = sites(S.nav, L); if (!list) return null;
  const worth = p => p.n + 1.5 * Math.min(1.5, b.memo.reduce((s, m) => s + Math.exp(-far2(m, p) / 350 - (S.t - m.t) / 90), 0)) + Math.random() * 0.5 - far2(p, f) / 2500 - (b.mined.some(m => far2(m, p) < 150) || S.lures.some(o => b.wary?.has(o.id) && far2(o, p) < 150) ? 9 : 0);
  for (const p of list.map(p => ({ p, k: worth(p) })).sort((a, b) => b.k - a.k).slice(0, 4).map(q => q.p)) {
    if (!p.from.length) continue; const q = Array.from({ length: 12 }, () => rand(p.from)).sort((a, b) => a.light + far2(a, f) * 0.15 - b.light - far2(b, f) * 0.15)[0]; return { site: p, x: q.x, y: q.y };
  }
  return null;
}

// how high to hold the launcher so that a grenade comes down at a point d away and h higher than the muzzle (pitch: down is positive)
export const arc = (d, h) => { const G = R.GRENADE; let q = 0; for (let i = 0; i < 4; i++) { const t = d / (G.fly * Math.cos(q)); q = Math.asin(Math.max(-0.7, Math.min(0.7, (h / t + 350 * t - G.up) / G.fly))); } return -q; };
// a throw being worked out: it stands still, tries angles in its head (two each step), aims, lets go
export const lob = (b, kind, p) => { b.job = { kind, x: p.x, y: p.y, z: p.z ?? b.sim.level.sectorAt(p.x, p.y).floor, i: 0, best: null, t: b.sim.t, sx: b.f.x, sy: b.f.y }; };
const ANGLES = Array.from({ length: 18 }, (_, i) => -0.85 + i * 0.075);
export function work(b, c) {
  const S = b.sim, f = b.f, J = b.job, end = () => { b.job = null; }, ready = J.kind === 'mine' ? f.mines > 0 : R.grenades(f) > 0;
  if (!ready || S.t - J.t > 4.5 || far2(f, { x: J.sx, y: J.sy }) > 40) return end();
  c.fwd = c.side = 0; c.run = c.aim = c.fire = c.firePressed = c.reload = false; delete c.heal; delete c.weapon; b.dir = null; b.look = Math.atan2(J.y - f.y, J.x - f.x);
  for (let n = 0; n < 2 && J.i < ANGLES.length; n++) {
    const pitch = ANGLES[J.i++], e = trial(S, f, J.kind, b.look, pitch); if (!e || far2(e, f) < (J.kind === 'mine' ? 170 : 185)) continue;
    const off = Math.hypot(e.x - J.x, e.y - J.y, e.z - J.z) + (J.kind === 'mine' || S.level.sees({ x: e.x, y: e.y, z: e.z + 6 }, { x: J.x, y: J.y, z: J.z + 30 }) ? 0 : 300); if (!J.best || off < J.best.off) J.best = { off, pitch };
  }
  if (J.i < ANGLES.length) return; if (!J.best || J.best.off > (J.kind === 'mine' ? 60 : 85)) return end();
  b.tilt = J.best.pitch; if (J.kind === 'grenade' && f.weapon !== 'launcher') { if (!f.busy) c.weapon = 'launcher'; return; } if (f.busy || f.carry || f.cool > 0) return;
  if (Math.abs(wrap(b.look - f.yaw)) < 0.04 && Math.abs(b.tilt - f.pitch) < 0.04) { if (J.kind === 'mine') c.mine = true; else c.fire = c.firePressed = true; if (J.kind === 'mine') b.mined.push({ x: J.x, y: J.y }); end(); }
}
