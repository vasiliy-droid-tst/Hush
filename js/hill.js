// King of the hill: one marked place, somewhere on any map, two teams. A team's clock runs while only its own robots stand there; who has held it long enough wins. Who falls comes back after a few seconds near the own side.
// Hill: the place and the clocks (the same for host and guests). task: what a computer player does about it, each character in its own way; a captain (captain.js) can give it a part: in, cover or gather. (No screen needed.)
import * as R from './rules.js'; import { stand } from './hunch.js';
export const HILL = { wide: [8, 12, 16, 20], tall: 70, back: 10, minutes: [1, 2, 3, 5], most: m => m * 240 + 180 }, goodHold = m => HILL.minutes.includes(+m) ? +m : 2, goodWide = m => HILL.wide.includes(+m) ? +m : 12;      // (wide: how many metres across; 32 units are a metre)
// how the computer players go about it; to be measured, not guessed (see CLAUDE.md). share: how many of the living go in while it is not theirs; stay: how many stay in while it is; cover: how gladly the others watch it from outside;
// chase: so far beyond the rim they still go after somebody; ears: how often a noise near by draws them off their way; creep, dash, far: how often they creep, how often and from how far they run; hush: the quiet ones creep only this near;
// rest: how long they keep a place; pair: how often one who would be alone waits for the next one; bomb: who throws a grenade in first (0: the Fox and those without a character, 1: everybody who has one);
// post: the Marksman watches it from afar as soon as one other is in there, whatever the rest do
// (found on 2027-01-01 by about 2,600 rounds, Hush-captain/hill: wins about 60% on unseen maps against the first guess: share .5, stay 1, cover 1, chase 220, dash .5, far 900, rest 1, pair 0, bomb 0, post 0)
export const TUNE = { share: 1, stay: 3, cover: 0.5, chase: 60, ears: 0.35, creep: 0.6, dash: 1, far: 600, hush: 620, rest: 4, pair: 0.5, bomb: 1, post: 1 }, tuneOf = (H, t) => H.tune?.[t] || TUNE;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), QUIET = ['ghost', 'spider'], REACH = { shotgun: 0, double: 0, smg: 1, plasma: 1, rifle: 2 };
export class Hill {
  // at: [x, y, z]; goal: seconds; r: half as wide
  constructor(level, nav, at, goal, r = 192) {
    this.level = level; this.nav = nav; [this.x, this.y, this.z] = at; this.r = r; this.goal = goal; this.time = [0, 0]; this.on = [0, 0]; this.holder = null; this.both = false; this.told = null; this.wait = 0; this.cells = Hill.area(nav, at, r); this.spots = [...this.cells].filter(i => dist(this, { x: nav.at(i)[0], y: nav.at(i)[1] }) < this.r - 30); if (!this.spots.length) this.spots = [...this.cells];
  }
  // the floor that belongs to it: near by, and on foot too (not the room behind the wall)
  static area(nav, [x, y, z], r) { const s = nav.cell(x, y, nav.ok, z), D = nav.spread(s, nav.walk, { far: r * 1.7 }), l = new Set(); for (const i of nav.places) if (D[i] < r * 1.7) { const p = nav.at(i); if (Math.hypot(p[0] - x, p[1] - y) < r + 24 && Math.abs(p[2] - z) < HILL.tall) l.add(i); } return l; }
  // a place drawn at random, anywhere on the map (the user's wish): only room to stand is needed, no door, lift or acid; not the last one again
  static choose(level, nav, r, last = null) {
    let best = null, top = -1; for (let n = 0; n < 60; n++) { const i = nav.places[Math.random() * nav.places.length | 0]; if (i >= nav.N) continue; const p = nav.at(i), s = level.sectorAt(...p); if (!s || s.door || s.lift || s.sp & 31 || level.hot?.(...p) || (last && n < 40 && Math.hypot(p[0] - last.x, p[1] - last.y) < 500)) continue; const k = this.area(nav, p, r).size / (Math.PI * (r / 32) ** 2); if (k > 0.45) return p; if (k > top) { top = k; best = p; } } return best || nav.at(nav.places[0]);
  }
  // the two sides begin about equally far from it on foot, and away from each other: however the place falls, nobody has the shorter way. Two lists of four places
  bases(S) {
    const N = this.nav, L = this.level, D = Float64Array.from(N.spread(N.cell(this.x, this.y, N.ok, this.z), N.walk)), good = i => { const s = L.sectorAt(...N.at(i)); return i < N.N && D[i] < 1e8 && !s.door && !s.lift && !(s.sp & 31) && !L.hot?.(...N.at(i)); }, all = N.places.filter(good), far = Math.max(...all.map(i => D[i])), want = Math.min(1100, far * 0.6), l = []; for (let n = 0; n < 170; n++) { const i = all[Math.random() * all.length | 0], p = N.at(i); l.push({ i, p, d: D[i] }); }
    let best = null, top = -1e9; for (const a of l) for (const b of l) if (a.i < b.i) { const k = -6 * Math.abs(a.d - b.d) / (a.d + b.d + 1) - Math.max(0, want - Math.min(a.d, b.d)) / 250 - Math.max(0, Math.max(a.d, b.d) - 2600) / 900 + Math.min(1400, Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])) / 500 - Math.max(0, 1000 - Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])) / 200; if (k > top) { top = k; best = [a, b]; } }
    const taken = [], T = best.map(o => { const out = []; for (const [gap, apart] of [[95, 330], [60, 330], [60, 230], [0, 100]]) for (const i of all.filter(i => Math.hypot(N.at(i)[0] - o.p[0], N.at(i)[1] - o.p[1]) < 420 && Math.abs(D[i] - o.d) < 300).sort((i, j) => Math.hypot(N.at(i)[0] - o.p[0], N.at(i)[1] - o.p[1]) - Math.hypot(N.at(j)[0] - o.p[0], N.at(j)[1] - o.p[1]))) { const [x, y, z] = N.at(i); if (out.length < 4 && out.every(q => Math.hypot(q[0] - x, q[1] - y) >= gap) && taken.every(q => Math.hypot(q[0] - x, q[1] - y) >= apart)) out.push([x, y, Math.atan2(this.y - y, this.x - x), z]); } taken.push(...out); return out; }); return Math.random() < 0.5 ? T : T.reverse();
  }
  has(f) { return dist(f, this) < this.r && Math.abs(f.z - this.z) < HILL.tall + 20 && this.cells.has(this.nav.cell(f.x, f.y, this.nav.ok, f.z)); }
  tick(dt, sim) {
    if ((this.wait -= dt) <= 0) { this.wait += 0.1; this.on = [0, 0]; for (const f of sim.fighters) if (!f.dead && f.team !== null && this.has(f)) this.on[f.team]++; this.both = !!(this.on[0] && this.on[1]); this.holder = this.both ? null : this.on[0] ? 0 : this.on[1] ? 1 : null; if (this.holder !== null && this.holder !== this.told) { this.told = this.holder; sim.tell({ t: 'hill', team: this.holder }); } }
    if (this.holder !== null) this.time[this.holder] += dt;
  }
  // who has won: 0, 1, null (time is up and nobody is ahead); undefined: it goes on
  won(t) { for (const k of [0, 1]) if (this.time[k] >= this.goal) return k; return t < HILL.most(this.goal / 60) ? undefined : this.time[0] === this.time[1] ? null : this.time[0] > this.time[1] ? 0 : 1; }
  state() { return [this.holder ?? -1, this.both ? 1 : 0, ...this.time.map(v => Math.round(v * 10) / 10)]; }
  apply(s) { if (!Array.isArray(s)) return; this.holder = s[0] === 0 || s[0] === 1 ? s[0] : null; this.both = !!s[1]; this.time = [+s[2] || 0, +s[3] || 0]; }
}
// back into the game: a place near the own side, away from opponents and out of their sight
export function backAt(S, team, bases) {
  const foes = S.fighters.filter(f => !f.dead && f.team !== team), N = S.nav, L = S.level, b = bases[team][0], l = bases[team].map(s => [s[0], s[1], s[3] ?? null]); for (let i = 0; i < 300 && l.length < 24; i++) { const p = N.at(N.places[Math.random() * N.places.length | 0]), s = L.sectorAt(...p); if (!s.door && !s.lift && !(s.sp & 31) && Math.hypot(p[0] - b[0], p[1] - b[1]) < 600) l.push(p); }
  const good = l.map(([x, y, z]) => { const h = L.sectorAt(x, y, z).floor, d = Math.min(1e4, ...foes.map(f => Math.hypot(f.x - x, f.y - y))), seen = foes.some(f => L.sees({ x: f.x, y: f.y, z: f.z + 42 }, { x, y, z: h + 40 })), near = S.fighters.some(f => !f.dead && Math.hypot(f.x - x, f.y - y) < 45); return { x, y, z, k: Math.min(900, d) / 900 - (seen ? 1 : 0) - (near ? 3 : 0) - (S.hill && Math.hypot(x - S.hill.x, y - S.hill.y) < 420 ? 0.7 : 0) + Math.random() * 0.25 }; }).sort((p, q) => q.k - p.k)[0];
  if (good.k < 0.15) return S.farStart(); return [good.x, good.y, Math.atan2(S.hill.y - good.y, S.hill.x - good.x), good.z];
}
// the same robot, as new
export function revive(S, f, at, set, fit) {
  const { id, name, color, team, kills } = f; Object.assign(f, R.newFighter(id, name), { color, team, kills, x: at[0], y: at[1], yaw: at[2], z: S.level.ground(at[0], at[1], S.level.sectorAt(at[0], at[1], at[3]).floor), vx: 0, vy: 0, lx: 0, ly: 0, down: false, looting: null, peek: null, suit: 0, pit: 0, burnT: 0.5 }); R.equip(f, set); if (fit) R.outfit(f, fit);
  for (const o of S.fighters) { if (o.looting === f) o.looting = null; if (o.busy?.body === f) o.busy = null; } S.tell({ t: 'back', f });
}
// what a computer player does now: a goal as in hunch.js
export function task(b) {
  const S = b.sim, H = S.hill, f = b.f, t = f.team, s = b.style, d = dist(f, H), theirs = H.holder === 1 - t || H.both, K = tuneOf(H, t), mates = S.fighters.filter(o => o !== f && !o.dead && o.team === t), jobs = H.jobs ||= new Map(), inn = mates.filter(o => jobs.get(o) === 'in' || H.has(o)).length, need = H.holder === t ? K.stay : Math.max(1, Math.ceil((mates.length + 1) * K.share));
  // (without a captain: who likes distance covers it from outside, but only when others are in there)
  const part = b.role || (s === 'marksman' && K.post && inn ? 'cover' : inn >= need && Math.random() < K.cover && (s === 'marksman' || (H.holder === t && (QUIET.includes(s) || (s === 'fox' && Math.random() < 0.5)))) ? 'cover' : 'in'); jobs.set(f, part); const o = { hill: true, was: H.holder, creep: s !== 'brawler' && (QUIET.includes(s) || Math.random() < K.creep) };
  if (part === 'gather') { const p = stand(b, H, 230, 480, false); if (p) return { ...p, ...o, face: H, rest: 16 }; }
  // (one by one they only fall one by one)
  if (theirs && !b.role && mates.length && S.t > (b.pairT ?? 0) && d > H.r + 150 && !mates.some(m => dist(m, H) < 700) && Math.random() < K.pair) { b.pairT = S.t + 20; const p = stand(b, H, 300, 650, false); if (p) return { ...p, ...o, face: H, rest: 7 }; }
  if (theirs && (K.bomb || s === 'fox' || !s) && R.grenades(f) > 0 && S.t > (b.hillBomb ?? 0)) { const p = stand(b, H, 270, 640, true); if (p) { b.hillBomb = S.t + 25; return { ...p, ...o, face: H, rest: 3, bomb: { x: H.x, y: H.y, z: H.z } }; } }
  if (part === 'cover') { const p = s === 'marksman' ? stand(b, H, 420, 1200, true) || stand(b, H, 230, 420, true) : stand(b, H, 210, 520, true); if (p) return { ...p, ...o, face: H, rest: 12 + Math.random() * 10 }; }
  // in: a place of one's own, the quiet ones where it is dark
  let best = null, top = -1e9; for (let i = 0; i < 14; i++) { const p = H.nav.at(H.spots[Math.random() * H.spots.length | 0]), near = mates.some(m => Math.hypot(m.x - p[0], m.y - p[1]) < 80), k = -S.level.lightAt(p[0], p[1], p[2] + 40) / (QUIET.includes(s) ? 60 : 300) - (near ? 1.5 : 0) + Math.random(); if (k > top) { top = k; best = p; } }
  return { x: best[0], y: best[1], z: best[2], ...o, dash: s === 'brawler' || (theirs && b.wave) || (d > K.far && !QUIET.includes(s) && Math.random() < K.dash), rest: K.rest * (s === 'spider' ? 14 + Math.random() * 12 : s === 'brawler' ? 3 + Math.random() * 4 : 6 + Math.random() * 8) };
}
// the captain's plan for the hill. Pack: everybody in, and back in together when it is lost. Trappers: once it is theirs, two lie in wait round it. Tactician: one covers it from outside; a lost hill is taken together by those who are near
export function plan(C, up) {
  const S = C.sim, H = S.hill, t = C.team, lost = H.holder === 1 - t, set = (b, p) => { b.wave = !!C.wave?.go; if (b.role === p) return; b.role = p; if (b.state === 'patrol' && !b.foe) { b.path = null; b.wait = Math.random() * 0.6; } }, say = what => S.tell({ t: 'plan', team: t, what });
  const l = [...up].sort((a, b) => (REACH[a.f.main] ?? 1) - (REACH[b.f.main] ?? 1) || dist(a.f, H) - dist(b.f, H));
  if (C.kind === 'trapper') { const n = H.holder === t ? Math.max(1, l.length - 2) : l.length; if (H.holder === t && C.said !== 'trap') { C.said = 'trap'; say('trap'); } if (lost) C.said = ''; l.forEach((b, i) => set(b, i < n ? 'in' : 'cover')); return; }
  // (who is far off still just comes; gathering is for those who are nearly there, or it costs too much time)
  if (!lost || l.filter(b => dist(b.f, H) < 900).length < 2) { if (C.wave && !H.both) C.wave = null; } else if (!C.wave || (C.wave.go && S.t - C.wave.t > 30)) { C.wave = { t: S.t, go: false }; say('gather'); }
  if (C.wave && !C.wave.go) { const there = b => b.role === 'gather' && b.state === 'patrol' && !b.path && b.goal?.hill && dist(b.f, H) < 700; if ((S.t - C.wave.t > 1.5 && l.filter(there).length >= Math.min(2, l.length)) || S.t - C.wave.t > 9 || l.some(b => b.foe)) { C.wave.go = true; C.wave.t = S.t; say('go'); } }
  const held = H.holder === t && C.kind === 'tactician', n = Math.max(1, l.length - 1); if (held && C.said !== 'split' && l.length > 1) { C.said = 'split'; say('split'); } if (lost) C.said = ''; l.forEach((b, i) => set(b, C.wave && !C.wave.go && dist(b.f, H) < 900 ? 'gather' : held && i >= n ? 'cover' : 'in'));
}
export const PLANS = { gather: 'Captain: we have lost it. Gather round the hill, we go in together.', go: 'Captain: now, all together!', split: 'Captain: hold it. One of us watches it from outside.', trap: 'Captain: let them come. Two of us lie in wait round it.' };
