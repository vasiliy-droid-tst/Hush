// The game itself: everybody's moves, shots, wounds, bodies and noises. Knows nothing of pictures or keys: it is given one
// command per fighter and tells what happened through this.on(event). (Later the host of an online game runs this.)
import { TALL, LOW } from './level.js';
import * as R from './rules.js';
import { STRIDE } from './pose.js';
import { mood, stride, stand, keep, meet, spot } from './limbs.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = () => Math.random() - Math.random();
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// things thrown: a step through the air (returns what they hit), and how they bounce off it
export const glide = (L, o, dt) => { o.vz -= 700 * dt; const c = L.cast(o.x, o.y, o.z, o.x + o.vx * dt, o.y + o.vy * dt, o.z + o.vz * dt); if (c.what) return c; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; return null; };
export const bounce = (o, c) => { if (c.what === 'wall' && c.line) { const nx = c.line.dy / c.line.len, ny = -c.line.dx / c.line.len, k = 2 * (o.vx * nx + o.vy * ny); o.vx = (o.vx - k * nx) * 0.45; o.vy = (o.vy - k * ny) * 0.45; } else { o.vz *= -0.35; o.vx *= 0.5; o.vy *= 0.5; } };
export const tallOf = f => (TALL + (LOW - TALL) * f.low) * (f.big || 1), eyeOf = f => f.z + (R.MOVE.eye + (R.MOVE.eyeLow - R.MOVE.eye) * f.low) * (f.big || 1), wideOf = f => f.big ? R.GIANT.wide : undefined;       // (big: the heavy robot)

// leaning round a corner: the feet stay, the body tilts, the eyes and the gun are out there. bent: where the body is at height h (0 feet, 1 top),
// so whoever leans out can be seen and hit there. eyeAt: from where somebody looks and shoots
export const bent = (o, h) => { const k = o.lean > 0.02 ? o.lean * clamp(h / 0.8, 0, 1.2) : 0; return { x: o.x + (o.lx || 0) * k, y: o.y + (o.ly || 0) * k }; };
export const eyeAt = f => f.peek && f.lean > 0.5 ? f.peek : f;

export class Sim {
  constructor(level, nav) {
    this.level = level; this.nav = nav; this.fighters = []; this.bodies = []; this.lures = []; this.bolts = []; this.blood = []; this.t = 0; this.quiet = 0; this.bell = 0; this.next = 1; this.listeners = []; this.guest = false; this.silent = false; this.shoves = false; this.limbs = true; this.keeps = false; this.meter = null; this.moods = new WeakMap(); this.past = null;      // (limbs: a shot hits the part of the body that is really there; off: the simple rule, a flat figure across the line of sight, R.zoneAt. guest: somebody else's PC runs this game, here only my own moves are foreseen; silent: moves done over again)
    level.on = e => { const c = level.centre(e.sec); this.tell({ ...e, x: c.x, y: c.y, z: e.sec.floor + 40 }); if (e.t !== 'shut' && e.t !== 'liftstop') this.noise(c.x, c.y, e.sec.floor, e.t === 'lift' ? R.LOUD.lift : e.quiet ? R.LOUD.doorQuiet : R.LOUD.door, e.t, null); };
    this.tele = level.lines.filter(l => l.sp === 97).map(l => ({ l, to: level.things.find(t => t.type === 14 && level.sectorAt(t.x, t.y).tag === l.tag) })).filter(t => t.to);
  }
  // the acid pits of this map: burning ground with no way back to where the fight is (nav.home)
  get acid() { if (this.pits) return this.pits; const N = this.nav, L = this.level, on = new Set(); for (const i of N.places) if (i < N.N) on.add(L.sectorAt(...N.at(i))); return this.pits = new Set(L.sectors.filter(s => R.ACID.kinds.includes(s.sp & 31) && (!on.has(s) || L.wade?.includes(s.i)))); }
  burn(f, dt) {
    if (this.guest || f.dead) return; if (f.suit > 0) { f.burnT = 0.1; return; } if (this.level.three) { if ((f.pitT = (f.pitT || 0) - dt) <= 0) { f.pitT = 0.5; f.pit = f.vz || !this.nav.lost(f.x, f.y, f.z) ? 0 : (f.pit || 0) + 0.5; } if (!this.level.hot(f.x, f.y, f.z) && !(f.pit > 8)) { /* (after eight seconds in a pit without a way out it burns too, or the round would never end) */ f.burnT = 0.1; return; } } else { if (!this.acid.size) return; const s = this.level.sectorAt(f.x, f.y, f.z); if (!this.acid.has(s) || f.z > s.floor + 1) { f.burnT = 0.1; return; } }
    if ((f.burnT = (f.burnT ?? 0.1) - dt) > 0) return; f.burnT = R.ACID.every; const r = this.blow(null, 'acid', null, f, 'body', this.level.burn || (this.level.mission === 'acid' ? R.ACID.mild : R.ACID.dmg), { blast: true }); if (r) this.hurt(f, f, r, { x: f.x, y: f.y, z: f.z + 12 }, 'acid');
  }
  on(fn) { this.listeners.push(fn); }
  tell(e) { if (this.silent || (this.guest && e.t !== 'noise' && e.t !== 'fire')) return; for (const f of this.listeners) f(e); }
  noise(x, y, z, loud, kind, by, from = by) { if (by) by.noise = Math.max(by.noise, loud); this.tell({ t: 'noise', x, y, z, loud, kind, by, from }); }
  add(name, [x, y, a, z]) { const f = R.newFighter(this.next++, name); Object.assign(f, { x, y, yaw: a, z: this.level.ground(x, y, this.level.sectorAt(x, y, z).floor) }); this.fighters.push(f); return f; }
  lightAt(f) { return this.level.lightAt(f.x, f.y, f.z + tallOf(f) * 0.6); }
  // a starting place out of everybody's sight, and as far off as can be
  farStart() {
    let best = null, bs = -1; for (const s of this.nav.starts()) { const z = this.level.sectorAt(s[0], s[1], s[3]).floor + 40; let d = 1e9; for (const f of this.fighters) if (!f.dead) { d = Math.min(d, Math.hypot(f.x - s[0], f.y - s[1])); if (this.level.sees({ x: f.x, y: f.y, z: eyeOf(f) }, { x: s[0], y: s[1], z })) d *= 0.1; } d *= 0.8 + Math.random() * 0.4; if (d > bs) { bs = d; best = s; } } return best;
  }

  // where two teams begin: each together in its own part of the map, as far from the other as can be. Returns two lists of places
  teamStarts() {
    const S = this.nav.starts(), way = (a, b) => { const p = this.nav.path(a[0], a[1], b[0], b[1], a[3], b[3]) || [[1e4, 0]]; let l = 0, q = a; for (const n of p) { l += Math.hypot(n[0] - q[0], n[1] - q[1]); q = n; } return l; };
    let best = [-1]; for (let i = 0; i < 4; i++) { const a = S[Math.random() * S.length | 0]; for (const b of S) if (a !== b) { const d = way(a, b); if (d > best[0]) best = [d, a, b]; } }
    const [, a, b] = best, l = S.map(s => ({ s, k: (s === a ? 0 : way(a, s)) - (s === b ? 0 : way(b, s)) })).sort((p, q) => p.k - q.k).map(o => o.s), n = Math.min(4, l.length >> 1), near = (l, a) => l.sort((p, q) => Math.hypot(p[0] - a[0], p[1] - a[1]) - Math.hypot(q[0] - a[0], q[1] - a[1])), T = [near(l.slice(0, n), a), near(l.slice(-n), b)]; this.part(T, [a, b]); return Math.random() < 0.5 ? T : T.reverse();
  }
  // opponents who would begin within APART of each other (some maps have such places): the one further from their own side gets another place, near that side
  part(T, ends) {
    const APART = 260, N = this.nav, L = this.level, gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); let room = null;
    for (let turn = 0; turn < 8; turn++) {
      let hit = null; for (const p of T[0]) for (const q of T[1]) if (gap(p, q) < APART) hit = [p, q]; if (!hit) return;
      room ??= N.places.filter(i => i < N.N && N.sec[i] && !N.sec[i].door && !N.sec[i].lift && !(N.sec[i].sp & 31)).map(i => N.flat(i)).filter(p => N.free(p[0], p[1], L.sectorAt(...p).floor));
      const k = gap(hit[0], ends[0]) > gap(hit[1], ends[1]) ? 0 : 1, own = T[k], foes = T[1 - k], i = own.indexOf(hit[k]), good = room.filter(p => foes.every(f => gap(p, f) >= APART) && own.every((o, j) => j === i || gap(p, o) > 90)); if (!good.length) return;
      const best = good.reduce((m, p) => gap(p, ends[k]) < gap(m, ends[k]) ? p : m); own[i] = [best[0], best[1], own[i][2], best[2]];
    }
  }

  step(dt, commands) {
    this.t += dt; const alive = this.fighters.filter(f => !f.dead);
    this.level.tick(dt, alive.map(f => { f.tall = tallOf(f); return f; }));
    if (this.past) { this.past.push({ t: this.t, at: new Map(alive.map(f => [f, keep(f, this.mood(f))])) }); if (this.past.length > 24) this.past.shift(); }
    for (const f of alive) { const c = commands.get(f); for (const q of Array.isArray(c) ? c : [c || {}]) if (!f.dead) this.move(f, q, dt); }
    for (const f of alive) if (!f.dead) stride(this.mood(f), f, dt, f.calm && !this.past);
    for (const f of this.fighters) if (f.dead) { f.deadT += dt; this.fall(f, dt); }
    this.throwing(dt); this.flying(dt); this.mission?.tick(dt);
    // nobody has met anybody for a long time: the bell
    if (!this.mission && alive.some(f => f !== alive[0] && !R.mates(f, alive[0]))) { this.quiet += dt; if (this.quiet > R.BELL.after && (this.bell -= dt) <= 0) { this.bell = R.BELL.every; this.tell({ t: 'bell', who: alive.map(f => ({ id: f.id, x: f.x + rnd() * 160, y: f.y + rnd() * 160 })) }); } }
  }
  fall(f, dt) {
    const g = this.level.ground(f.x, f.y, f.z); if (f.z > g + 0.5) { f.vz -= 900 * dt; f.z += f.vz * dt; if (f.z <= g) { if (f.vz < -280 && !f.dead) this.noise(f.x, f.y, g, R.LOUD.land, 'land', f); f.z = g; f.vz = 0; } } else { f.z = g; f.vz = 0; }
  }

  move(f, c, dt) {
    const L = this.level, W = R.WEAPONS;
    if (c.yaw !== undefined) { f.yaw = c.yaw; f.pitch = clamp(c.pitch || 0, -1.4, 1.4); }
    for (const k of ['cool', 'flash', 'daze', 'winded', 'pain']) f[k] = Math.max(0, f[k] - dt); f.noise = Math.max(0, f.noise - dt * 1500);
    // the special sight: on and off, until its power is used up; off, it comes back
    if (c.sight && this.special !== false) f.sight = !f.sight && f.power > 1; if (f.sight) { f.power = Math.max(0, f.power - dt); if (!f.power || this.special === false) f.sight = false; if ((f.humS = (f.humS || 0) - dt) <= 0) { f.humS = 0.8; this.noise(f.x, f.y, f.z + 45, R.SIGHT.hum, 'hum', f); } } else f.power = Math.min(R.SIGHT.max, f.power + dt * R.SIGHT.back);
    // night vision: on and off, until the battery is empty
    if (c.night && f.aim > 0.5 && R.fitted(f, 'heat')) f.cold = !f.cold; else if (c.night && f.fit.self === 'goggles') f.night = !f.night && f.battery > 0; if (f.night) { f.battery = Math.max(0, f.battery - dt); if (!f.battery) f.night = false; if ((f.humT = (f.humT || 0) - dt) <= 0) { f.humT = 0.8; this.noise(f.x, f.y, f.z + 45, 130, 'hum', f); } }
    // leaning round a corner: the feet stay, so no walking; it can shoot from there, but others see and hit what is out (bent)
    const peek = c.lean && !f.busy ? this.lean(f, c.lean) : null; if (peek) { f.lx = peek.x - f.x; f.ly = peek.y - f.y; } f.peek = peek; f.lean += ((peek ? 1 : 0) - f.lean) * Math.min(1, dt * 9); if (peek) f.peekAt = peek; const still = !!peek, swing = peek ? f.lean < 0.6 : f.lean > 0.4;       // (swing: on its way out or back, the gun is not free yet)
    let want = c.crouch && !f.big ? 1 : 0; if (!want && f.low > 0 && L.roof(f.x, f.y, f.z) - f.z < TALL && !f.big) want = 1; f.low = clamp(f.low + Math.sign(want - f.low) * dt / R.DUCK, 0, 1); if (Math.abs(want - f.low) < 0.03) f.low = want;
    // walking, running, stamina
    let fx = clamp(c.fwd || 0, -1, 1), sx = clamp(c.side || 0, -1, 1), n = Math.hypot(fx, sx); if (n > 1) { fx /= n; sx /= n; n = 1; } if (still || n < 0.08) { fx = sx = n = 0; }
    // sprinting wins over everything: no aiming and no shooting until it is over
    const run = c.run && n > 0.5 && fx > -0.3 && R.canRun(f), gait = !n ? 'still' : run ? 'run' : f.low > 0.5 ? 'crouch' : 'walk'; f.gait = gait;
    f.carry = clamp(f.carry + (run ? dt / 0.2 : -dt / R.raise(f)), 0, 1);
    // (a press of the trigger while the weapon is still coming up after a sprint is kept until it can shoot)
    if (run) f.wish = 0; else if (c.firePressed && (f.carry > 0 || swing) && !f.busy) f.wish = 0.7; else f.wish = Math.max(0, f.wish - dt);
    const up = c.aim && !run && f.carry < 0.5 && !f.busy && !f.looting && !!R.WEAPONS[f.weapon].spread; f.aim = clamp(f.aim + (up ? 1 : -1.4) * dt / R.aimTime(f), 0, 1);
    const S = R.STAMINA; if (run) { f.stamina -= S.run * (R.hurtLegs(f) ? S.legs : 1) * (f.fit.self === 'plating' ? 1.3 : 1) * dt; if (f.stamina <= 0) { f.stamina = 0; f.winded = S.winded; f.puff = 0; } }
    else f.stamina = Math.min(S.max, f.stamina + (f.low > 0.5 ? S.crouch : n ? S.walk : S.still) * dt * (f.winded ? 0.5 : 1));
    if (f.winded && (f.puff = (f.puff || 0) - dt) <= 0) { f.puff = 0.9; this.noise(f.x, f.y, f.z + 45, R.LOUD.breath, 'breath', f); }
    const v = n ? R.pace(f, gait) * (1 - 0.45 * f.spin) * (1 - (1 - (gait === 'crouch' ? Math.max(0.65, R.aimPace(f)) : R.aimPace(f))) * f.aim) * (['heal', 'search', 'fit', 'help'].includes(f.busy?.k) ? 0 : 1) : 0, cs = Math.cos(f.yaw), sn = Math.sin(f.yaw), px = f.x, py = f.y;
    const tx = (cs * fx + sn * sx) * v, ty = (sn * fx - cs * sx) * v, k = Math.min(1, dt * 10); f.vx = (f.vx || 0) + (tx - (f.vx || 0)) * k; f.vy = (f.vy || 0) + (ty - (f.vy || 0)) * k;
    if (Math.hypot(f.vx, f.vy) > 1) { L.move(f, f.vx * dt, f.vy * dt, tallOf(f), wideOf(f)); this.apart(f); if (!this.guest) L.crossed(f, px, py); this.teleport(f, px, py); }
    // pushed by a heavy hit: it dies away by itself, walls stop it, and no steps are heard
    const gone = Math.hypot(f.x - px, f.y - py), pu = Math.hypot(f.pushX, f.pushY); f.speed = gone / dt;
    if (pu > 4) { const qx = f.x, qy = f.y; L.move(f, f.pushX * dt, f.pushY * dt, tallOf(f)); this.apart(f); if (!this.guest) L.crossed(f, qx, qy); this.teleport(f, qx, qy); const q = Math.exp(-dt * R.SHOVE.fade); f.pushX *= q; f.pushY *= q; } else f.pushX = f.pushY = 0;
    this.fall(f, dt); this.burn(f, dt); if (f.dead) return;
    // a sound each time a foot comes down (phase: 0..1 for two steps; the picture of the legs uses the same)
    const was = f.phase * 2 | 0; f.phase += gone / 2 / STRIDE[gait === 'still' ? 'walk' : gait] / (f.big || 1); const now = f.phase * 2 | 0; f.phase %= 1; if (now !== was) { const limp = R.hurtLegs(f); f.foot = !f.foot; this.noise(f.x, f.y, f.z, R.LOUD[gait === 'still' ? 'walk' : gait] * (limp && gait !== 'crouch' ? (f.foot || limp > 1 ? R.LOUD.limp : 1) : 1) * (1 - (1 - R.AIM.hush) * f.aim) * R.steps(f), 'step', f); }
    this.engines(f, c, dt);
    if (R.hurtLegs(f) && (f.trail += gone) > 70) { f.trail = 0; this.bleed(f.x + rnd() * 6, f.y + rnd() * 6, f.z, 3 + Math.random() * 3); }

    // beside a wreck the use key does two things: a short press opens the door you look at, holding it searches
    if (f.tap > 0) { if (!c.use) { f.tap = 0; this.open(f); } else f.tap = Math.max(0, f.tap - dt); }
    // hands: one thing at a time
    const b = f.busy;
    if (b) {
      b.t -= dt; if (b.k === 'swap' && b.t < b.all / 2) f.weapon = b.to;       // (half way: the old one is down, the new one comes up)
      if ((b.k === 'search' || b.k === 'help') && (!b.body || (b.k === 'help' && !b.body.dead) || !c.use || n > 0.3 || Math.hypot(b.body.x - f.x, b.body.y - f.y) > 60)) f.busy = null;
      else if (b.k === 'reload' && b.each && c.firePressed && f.mag[f.weapon] > 0) f.busy = null;
      else if (b.t <= 0) {
        f.busy = null;
        if (b.k === 'heal') { R.treat(f, b.what); this.tell({ t: 'healed', f, what: b.what }); }

        if (b.k === 'help' && !this.guest) this.helpUp(b.body, f);
        if (b.k === 'search') { f.looting = b.body; b.body.searched = true; this.tell({ t: 'searched', f, body: b.body }); }
        if (b.k === 'fit' && b.body) { R.swapFit(f, b.body, b.slot); this.tell({ t: 'fitted', f, what: f.fit[b.slot], body: b.body }); }
        if (b.k === 'reload') { const w = W[f.weapon], full = R.magOf(f, f.weapon), add = w.each ? 1 : Math.min(full - f.mag[f.weapon], f[w.ammo]); f.mag[f.weapon] += add; f[w.ammo] -= add; this.tell({ t: 'loaded', f }); if (w.each && f.mag[f.weapon] < full && f[w.ammo] > 0) this.reload(f); }
      }
    }
    if (f.looting && (Math.hypot(f.looting.x - f.x, f.looting.y - f.y) > 64 || c.done)) f.looting = null;
    if (f.looting && c.take?.startsWith?.('fit:') && R.SLOTS[c.take.slice(4)] && !this.guest) { const slot = c.take.slice(4), b = f.looting; if (b.fit[slot] && !f.busy) { const t = R.FIT * R.slow(f); f.busy = { k: 'fit', slot, body: b, t, all: t }; f.looting = null; this.noise(f.x, f.y, f.z, R.LOUD.search, 'search', f); } }
    else if (f.looting && c.take && !this.guest) { const b = f.looting, swap = !f.special || R.left(f) <= 0 || f.special === f.looting.special;       // (everything: but never your own guns for theirs, unless the specialty gun is spent)
      for (const k of c.take === 'all' ? this.keeps ? [...R.guns(b).filter(g => g !== 'fist'), ...Object.keys(R.MOST)] : [...Object.keys(R.MOST), ...(swap ? ['special'] : [])] : [c.take]) { const n = R.take(f, b, k, this.keeps); if (n) this.tell({ t: 'took', f, what: k, n }); } this.noise(f.x, f.y, f.z, R.LOUD.swap, 'take', f); }
    const E = eyeAt(f); if (!f.busy) {
      if (c.weapon && c.weapon !== f.weapon && R.guns(f).includes(c.weapon)) { const t = R.switchTime(f, c.weapon); f.busy = { k: 'swap', to: c.weapon, t, all: t }; this.noise(f.x, f.y, f.z + 40, R.LOUD.swap, 'swap', f); }
      else if (c.reload) this.reload(f);
      else if (c.heal && f.medkits > 0 && (c.heal === 'limbs' ? R.hurtArms(f) + R.hurtLegs(f) > 0 : f.hp < 100)) { f.busy = { k: 'heal', what: c.heal, t: R.HEAL, all: R.HEAL }; this.noise(f.x, f.y, f.z + 40, R.LOUD.heal, 'heal', f); }
      else if (c.lure && f.lures > 0) { f.lures--; const cp = Math.cos(f.pitch); if (!this.guest) this.lures.push({ x: E.x, y: E.y, z: eyeOf(f) - 6, vx: cs * cp * 430, vy: sn * cp * 430, vz: 130 - Math.sin(f.pitch) * 430, t: 0, by: f, id: this.next++ }); this.tell({ t: 'threw', f }); }
      else if (c.mine && f.mines > 0 && f.cool <= 0 && !f.carry) { f.mines--; f.cool = 0.9; const cp = Math.cos(f.pitch), M = R.MINE; if (!this.guest) this.lures.push({ kind: 'mine', n: [0, 0, 1], x: E.x, y: E.y, z: eyeOf(f) - 6, vx: cs * cp * M.fly, vy: sn * cp * M.fly, vz: M.up - Math.sin(f.pitch) * M.fly, t: 0, by: f, id: this.next++ }); this.noise(f.x, f.y, f.z + 40, 600, 'launch', f); this.tell({ t: 'threw', f }); }
      else if (c.usePressed && !still) this.use(f, c);
      else if (c.use && !still && !f.looting) { const m = this.downNear(f), d = this.bodyNear(f); if (m) { f.busy = { k: 'help', body: m, t: R.HELP.time, all: R.HELP.time }; this.noise(f.x, f.y, f.z, R.LOUD.search, 'search', f); } else if (d) { const t = R.SEARCH * R.slow(f); f.busy = { k: 'search', body: d, t, all: t }; this.noise(f.x, f.y, f.z, R.LOUD.search, 'search', f); } }
      const w = W[f.weapon], held = c.fire && (w.auto || f.weapon === 'fist'), full = !w.mag || f.mag[f.weapon] > 0;
      if (!f.busy && !f.carry && !swing && f.cool <= 0 && (c.firePressed || f.wish || (held && full)) && (!w.spin || f.spin >= 1 || !full)) { f.wish = 0; this.fire(f); }
    }
  }
  // the chaingun has to turn before it fires; the saw hums as long as it is in the hands
  engines(f, c, dt) {
    const w = R.WEAPONS[f.weapon], on = !!w.spin && c.fire && !f.busy && !f.carry && f.mag[f.weapon] > 0; f.spin = clamp(f.spin + (on ? 1 : -1.5) * dt / (w.spin || 0.4), 0, 1); f.heat = Math.max(0, f.heat - dt * (c.fire ? 0.1 : 1.6));
    if (!on && !(w.idle && !f.busy && f.mag[f.weapon] > 0 && f.cool <= 0)) { f.hum = 0; return; } if ((f.hum = (f.hum || 0) - dt) > 0) return; f.hum = on ? 0.3 : 0.45; this.noise(f.x, f.y, f.z + 40, on ? R.LOUD.spin : w.idle, on ? 'spin' : 'sawidle', f);
  }
  apart(f) { for (const o of this.fighters) if (o !== f && !o.dead && Math.abs(o.z - f.z) < 50) { const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy); if (d < 32 && d > 0.01) this.level.move(f, dx / d * (32 - d), dy / d * (32 - d), tallOf(f)); } }
  bodyNear(f, far = 52) { let best = null, bd = far; for (const b of this.fighters) if (b.dead && !b.down && b.deadT > 1 && Math.abs(b.z - f.z) < 40) { const d = Math.hypot(b.x - f.x, b.y - f.y); if (d < bd) { bd = d; best = b; } } return best; }
  // a partner who is down (missions together, mission.js): whoever stands beside and holds the use key helps them up
  downNear(f, far = 60) { let best = null, bd = far; for (const b of this.fighters) if (b.dead && b.down && b.deadT > 0.8 && R.mates(f, b) && Math.abs(b.z - f.z) < 40) { const d = Math.hypot(b.x - f.x, b.y - f.y); if (d < bd) { bd = d; best = b; } } return best; }
  helpUp(d, f) { Object.assign(d, { dead: false, down: false, deadT: 0, hp: R.HELP.hp, busy: null, looting: null, winded: 0, daze: 0, pain: 0, vz: 0, vx: 0, vy: 0, pushX: 0, pushY: 0, aim: 0, burnT: 0.5, wounds: { armL: 0, armR: 0, legL: 0, legR: 0 } }); this.tell({ t: 'up', f: d, by: f }); }
  use(f, c) {
    if (this.bodyNear(f) || this.downNear(f)) f.tap = 0.3; else this.open(f);
  }
  open(f) {
    const l = this.level.reach(f, f.yaw); if (!l) return; f.door = l.back; f.doorT = this.t; if (this.guest) return; const how = this.level.use(l, f.low > 0.5); if (how?.startsWith('locked')) { this.noise(f.x, f.y, f.z + 40, R.LOUD.dry, 'dry', f); this.tell({ t: 'locked', f, key: how.slice(7) }); } if (how === 'exit') this.mission?.finish(f, l.sp === 51); if (how === 'switch') this.tell({ t: 'switch', l, x: f.x, y: f.y, z: f.z + 40 });
  }
  teleport(f, px, py) {
    // (level3.js: a place to walk into; who has just come out of one has to leave it first)
    if (this.level.gates?.length) { const L = this.level, g = L.gate(f); if (!g) f.gated = false; else if (!f.gated) { const [x, y, z, a] = g.to, t = { x: f.x, y: f.y, z: f.z }; f.x = x; f.y = y; f.z = L.under(x, y, z); f.yaw = a * Math.PI / 180; f.vx = f.vy = f.vz = 0; f.gated = true; this.tell({ t: 'tele', f, x, y, z: f.z }); this.noise(t.x, t.y, t.z, R.LOUD.tele, 'tele', f); this.noise(x, y, f.z, R.LOUD.tele, 'tele', f); } }
    for (const { l, to } of this.tele) { const a = (px - l.x1) * l.dy - (py - l.y1) * l.dx, b = (f.x - l.x1) * l.dy - (f.y - l.y1) * l.dx; if (a > 0 === b > 0) continue; const q = ((f.x - l.x1) * l.dx + (f.y - l.y1) * l.dy) / l.len / l.len; if (q < 0 || q > 1) continue;
      f.x = to.x; f.y = to.y; f.z = this.level.sectorAt(to.x, to.y).floor; f.yaw = to.a * Math.PI / 180; f.vx = f.vy = 0; this.tell({ t: 'tele', f, x: f.x, y: f.y, z: f.z }); this.noise(f.x, f.y, f.z, R.LOUD.tele, 'tele', f); return; }
  }
  reload(f) { const w = R.WEAPONS[f.weapon]; if (!w.mag || !w.ammo || f.mag[f.weapon] >= R.magOf(f, f.weapon) || f[w.ammo] <= 0) return; const t = R.loadTime(f); f.busy = { k: 'reload', each: w.each, t, all: t }; this.noise(f.x, f.y, f.z + 40, R.LOUD.reload, 'reload', f); }

  // once out, it stays out while the key is held and the look does not turn far away: one has to be able to aim
  lean(f, way) { const p = f.peek; if (p && p.way === way && Math.hypot(f.x - p.fx, f.y - p.fy) < 3 && Math.abs(wrap(f.yaw - p.yaw)) < 1) return p; const q = this.corner(f, way); return q && { ...q, way, fx: f.x, fy: f.y, yaw: f.yaw }; }
  // is there a corner to look round? way: -1 left, +1 right. Returns where the sight would be, or null
  corner(f, way) {
    const L = this.level, z = eyeOf(f), rx = Math.sin(f.yaw) * way, ry = -Math.cos(f.yaw) * way, far = 700;
    const look = (x, y, a) => { const c = L.cast(x, y, z, x + Math.cos(f.yaw + a) * far, y + Math.sin(f.yaw + a) * far, z); return c.t * far; };
    const fan = [0, 0.25, -0.25, 0.5 * -way], here = fan.map(a => look(f.x, f.y, a)); if (Math.min(...here) > 90) return null;      // no wall at hand
    for (const d of [22, 32, 42, 52]) {
      const w = L.cast(f.x, f.y, z, f.x + rx * (d + 5), f.y + ry * (d + 5), z); if (w.what) return null; const x = f.x + rx * d, y = f.y + ry * d;
      if (fan.some((a, i) => here[i] < 90 && look(x, y, a) > here[i] + 130)) return { x: x + rx * 4, y: y + ry * 4 };
    }
    return null;
  }

  // ---- shooting
  fire(f) {
    const w = R.WEAPONS[f.weapon]; f.cool = (f.big ? R.GIANT.rest : 0) + w.every * (f.weapon === 'fist' ? R.slow(f) : 1); f.looting = null;
    if (w.mag && f.mag[f.weapon] <= 0) { this.noise(f.x, f.y, f.z + 40, R.LOUD.dry, 'dry', f); this.reload(f); return; }
    const z = eyeOf(f) - 3; f.shots++; this.tell({ t: 'fire', f, w: f.weapon }); this.noise(f.x, f.y, z, R.loudOf(f, f.weapon), f.weapon, f); if (w.mag) { f.mag[f.weapon]--; if (!w.reach && !R.fitted(f, 'silencer')) f.flash = 0.12; } if (w.climb) f.heat = Math.min(1, f.heat + 0.09);
    if (this.guest) return; const M = this.mood(f); M.s = 0; M.kick = 1; const sway = R.stray(f), hits = new Map(), then = this.then(f), E = eyeAt(f);
    for (let i = 0; i < (w.pellets || 1); i++) {
      const a = f.yaw + rnd() * sway, p = f.pitch + rnd() * sway * 0.7, r = w.reach || 2600, dx = Math.cos(a) * Math.cos(p) * r, dy = Math.sin(a) * Math.cos(p) * r, dz = -Math.sin(p) * r;
      if (w.lobs) { const G = R.GRENADE, cp = Math.cos(p); this.lures.push({ kind: 'grenade', x: E.x, y: E.y, z: z - 3, vx: Math.cos(a) * cp * G.fly, vy: Math.sin(a) * cp * G.fly, vz: G.up - Math.sin(p) * G.fly, t: 0, by: f, id: this.next++ }); continue; }
      if (w.fly) { this.bolts.push({ kind: f.weapon, x: E.x, y: E.y, z: z - 5, vx: dx / r * w.fly, vy: dy / r * w.fly, vz: dz / r * w.fly, yaw: a, by: f, t: 0, id: this.next++ }); continue; }
      const wall = this.level.cast(E.x, E.y, z, E.x + dx, E.y + dy, z + dz), h = this.body(f, E.x, E.y, z, dx, dy, dz, wall.t, !!w.reach, then); if (!w.reach) this.shotAt(E, z, dx, dy, dz, h ? h.t : wall.t); if (!h && !w.reach) this.struck(f, wall);
      // the coloured trail everybody sees (a silencer leaves none; a blast of shot: four trails, not all)
      if (!w.reach && i < 4 && !R.fitted(f, 'silencer')) { const q = h || { x: E.x + dx * wall.t, y: E.y + dy * wall.t, z: z + dz * wall.t }; this.tell({ t: 'trace', f, w: f.weapon, x: E.x, y: E.y, z, tx: q.x, ty: q.y, tz: q.z }); }
      if (h) { const e = hits.get(h.f) || { n: 0, zones: {} }; e.n++; e.zones[h.zone] = (e.zones[h.zone] || 0) + R.force(w, h.t * r / R.reachOf(f)); e.at = h; hits.set(h.f, e); }
      else if (wall.what && wall.what !== 'sky') this.tell({ t: 'puff', x: wall.x - dx / r * 3, y: wall.y - dy / r * 3, z: wall.z - dz / r * 3, fist: !!w.reach });
    }
    for (const [o, e] of hits) {
      if (R.mates(f, o)) continue;
      let dmg = w.dmg * (R.fitted(f, 'silencer') ? 0.85 : 1) * (f.guard ? f.force : 1); if (w.back && Math.cos(f.yaw - o.yaw) > 0.5) { dmg *= w.back * 1.6; } let worst = null; dmg *= R.plate(o, f.x, f.y);
      for (const [zone, n] of Object.entries(e.zones)) { const r = this.blow(f, f.weapon, e.at, o, zone, dmg * n); if (r) { if (!worst || r.killed || r.dmg > worst.dmg) worst = r; } }
      if (worst) this.hurt(f, o, worst, e.at, f.weapon); if (worst && R.SHOVE[f.weapon]) this.shove(o, Math.cos(f.yaw), Math.sin(f.yaw), R.SHOVE[f.weapon] * Object.values(e.zones).reduce((a, b) => a + b, 0) / (w.pellets || 1));
    }
  }
  // a mine in the air has hit something, c: there it stays. Not on doors and lifts, which move: it falls off them
  stick(o, c) {
    const moves = s => s && (s.door || s.lift); if (c.what === 'sky') { o.vz = -20; return; }
    if (c.what === 'wall') { const l = c.line; let nx = l.dy / l.len, ny = -l.dx / l.len; const k = o.vx * nx + o.vy * ny; if (k > 0) { nx = -nx; ny = -ny; } if (moves(l.front) || moves(l.back)) { o.vx = nx * 60; o.vy = ny * 60; return; } o.x = c.x + nx * 0.3; o.y = c.y + ny * 0.3; o.z = c.z; o.n = [nx, ny, 0]; }
    else if (c.what === 'ceil') { if (moves(c.sec)) { o.vz = -20; return; } o.x = c.x; o.y = c.y; o.z = c.z - 0.2; o.n = [0, 0, -1]; } else { o.x = c.x; o.y = c.y; o.z = c.z; o.n = [0, 0, 1]; }
    o.rest = true; o.t = 0; this.noise(o.x, o.y, o.z, 250, 'tink', null, o.by); this.tell({ t: 'laid', f: o.by, high: o.n[2] < 1 && o.z - this.level.under(o.x + o.n[0] * 20, o.y + o.n[1] * 20, o.z - 30) - tallOf({ low: 0 }) > (o.n[2] < 0 ? R.MINE.high : 40) });
  }
  // a shot that passes a mine sets it off
  shotAt(f, z, dx, dy, dz, upto) { const l2 = dx * dx + dy * dy + dz * dz; for (const o of this.lures) if (o.kind === 'mine' && !o.trip) { const [a, b, c] = o.n, X = o.x + a * 2, Y = o.y + b * 2, Z = o.z + c * 2, k = clamp(((X - f.x) * dx + (Y - f.y) * dy + (Z - z) * dz) / l2, 0, upto + 0.004); if (Math.hypot(f.x + dx * k - X, f.y + dy * k - Y, z + dz * k - Z) < 7) o.trip = 0.02; } }
  // a mine on the floor, a wall or the ceiling: who comes near, and when it bursts
  mine(o, dt) {
    if (o.n[2] > 0) o.z = this.level.under(o.x, o.y, o.z - 20); o.t += dt; const M = R.MINE; if (o.trip) { if ((o.trip -= dt) <= 0) { o.gone = true; this.boom(o.x + o.n[0] * 6, o.y + o.n[1] * 6, o.z + o.n[2] * 6, o.n[2] < 0 ? { ...M, radius: M.above } : M, { by: o.lit || o.by, kind: 'mine' }); } return; } if (o.t < M.arm) return;
    for (const f of this.fighters) { if (f === o.by || f.dead || R.mates(f, o.by)) continue; const gap = Math.max(0, o.z - f.z - tallOf(f), f.z - o.z); if (gap > (o.n[2] < 0 ? M.high : 40)) continue; const d = Math.hypot(f.x - o.x, f.y - o.y); if ((d < M.under && gap < 12) || (d < M.near && ((f.speed > 8 && f.gait !== 'crouch') || Math.hypot(f.pushX, f.pushY) > 40) && this.level.sees({ x: o.x + o.n[0] * 6, y: o.y + o.n[1] * 6, z: o.z + (o.n[2] > 0 ? 12 : o.n[2] * 6) }, { x: f.x, y: f.y, z: f.z + 20 }))) { o.trip = M.wait; this.noise(o.x, o.y, o.z, 420, 'click', null, o.by); return; } }
  }
  // far: how far it should move, in the direction dx, dy. Who crouches stands firmer
  shove(o, dx, dy, far) {
    if (!this.shoves || o.dead || o.big || far < 0.5) return; const S = R.SHOVE, l = Math.hypot(dx, dy); if (l < 0.01) { dx = -Math.cos(o.yaw); dy = -Math.sin(o.yaw); } const k = far * S.fade * (1 - (1 - S.low) * o.low) / (l < 0.01 ? 1 : l);
    o.pushX += dx * k; o.pushY += dy * k; const v = Math.hypot(o.pushX, o.pushY), m = S.most * S.fade; if (v > m) { o.pushX *= m / v; o.pushY *= m / v; }
  }
  // one blow to one part of the body; the weapon range measures each of them (range.js)
  blow(by, w, at, o, zone, dmg, how) { const a = o.armour, r = R.strike(o, zone, dmg, how); if (r && this.meter && !this.silent) { const p = at || { x: o.x, y: o.y, z: o.z + tallOf(o) / 2 }; this.meter({ by, f: o, w, zone, dmg: r.dmg, soaked: a - o.armour, killed: r.killed, x: p.x, y: p.y, z: p.z }); } return r; }
  hurt(f, o, r, at, w) {
    this.quiet = 0; this.bell = 0; o.pain = 0.25; o.hitFrom = f ? Math.atan2(f.y - o.y, f.x - o.x) : null; if (o.busy && o.busy.k !== 'swap') o.busy = null; this.tell({ t: 'hit', by: f, f: o, ...r, x: at.x, y: at.y, z: at.z, w }); if (w === 'fist') this.noise(o.x, o.y, o.z, R.WEAPONS.fist.hit, 'thump', f);
    this.bleed(o.x + rnd() * 14, o.y + rnd() * 14, o.z, 5 + Math.random() * 5); this.noise(o.x, o.y, o.z + 40, r.killed ? R.LOUD.die : R.LOUD.pain, r.killed ? 'die' : 'pain', o);
    if (r.killed) { if (f && f !== o) f.kills++; o.busy = null; o.deadT = 0; this.bleed(o.x, o.y, o.z, 20); this.tell({ t: 'dead', f: o, by: f, w, zone: r.zone }); }
  }
  // where everybody was at the moment the shooter saw (online: a guest sees the others a little late, and that must be fair)
  then(f) { if (!this.past || !f.see) return null; const t = Math.max(this.t - 0.35, f.see); let best = null; for (const p of this.past) if (!best || Math.abs(p.t - t) < Math.abs(best.t - t)) best = p; return best && best.at; }
  mood(f) { let m = this.moods.get(f); if (!m) this.moods.set(f, m = mood()); return m; }
  // the joints of somebody now, or as they were at an earlier moment (then)
  joints(o) { return stand(o, o.m || this.mood(o), this.level, this.t).body; }
  // where to aim at them: 'head' or 'body', with tall: how high that is without looking at the limbs
  mark(o, what, tall) { return this.limbs && !o.dead ? spot(this.joints(o), what) : { ...bent(o, tall), z: o.z + tallOf(o) * tall }; }
  // grow: how thick the thing is that flies (a bullet: nothing)
  body(me, x, y, z, dx, dy, dz, upto, fist, then, grow = 0) {
    let best = null; if (this.limbs && !fist) {
      const l = Math.hypot(dx, dy, dz) || 1, far = dx * dx + dy * dy || 1; for (const who of this.fighters) {
        if (who === me || who.dead) continue; const o = then?.get(who) || who, k = clamp(((o.x - x) * dx + (o.y - y) * dy) / far, 0, upto); if (Math.hypot(x + dx * k - o.x, y + dy * k - o.y) > 60 * (who.big || 1)) continue;
        const h = meet(this.joints(o), [x, y, z], [dx, dy, dz], best ? best.t : upto, grow); if (h) best = { f: who, t: h.t, zone: h.zone, x: x + dx * h.t - dx / l, y: y + dy * h.t - dy / l, z: z + dz * h.t - dz / l };
      } return best;
    } const d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
    for (const who of this.fighters) {
      if (who === me || who.dead) continue; const o = then?.get(who) || who; let c = o, t = ((c.x - x) * dx + (c.y - y) * dy) / d2; if (o.lean > 0.02) for (let i = 0; i < 2; i++) { c = bent(o, (z + dz * t - o.z) / tallOf(o)); t = ((c.x - x) * dx + (c.y - y) * dy) / d2; } if (t < 0 || t > upto || (best && t > best.t)) continue;
      const side = ((c.x - x) * dy - (c.y - y) * dx) / d, h = (z + dz * t - o.z) / tallOf(o); if (Math.abs(side) > (fist ? 24 : 17)) continue; if (h < 0 || h > 1.02) { if (!fist) continue; }
      // (right of the line for the shooter is the left of somebody who faces them)
      const facing = dx * Math.cos(o.yaw) + dy * Math.sin(o.yaw) > 0 ? 1 : -1, zone = fist ? (h > 0.8 ? 'head' : 'body') : R.zoneAt(h, -side * facing); if (zone) best = { f: who, t, zone, x: x + dx * t - dx / d * 8, y: y + dy * t - dy / d * 8, z: z + dz * t };
    }
    return best;
  }
  bleed(x, y, z, r) { if (this.guest) return; z = this.level.under(x, y, z - 10); this.stain(x, y, z, r); this.tell({ t: 'blood', x, y, z, r }); }
  stain(x, y, z, r) { this.blood.push({ x, y, z, r }); if (this.blood.length > 150) this.blood.shift(); }

  // ---- rockets and plasma
  // a player's shot into a wall: some walls answer (missions)
  struck(f, c) { if (!this.guest && this.mission && c.line && !f?.guard && this.level.struck(c.line)) this.tell({ t: 'switch', l: c.line, x: c.x, y: c.y, z: c.z }); }
  flying(dt) {
    for (const b of this.bolts) {
      b.t += dt; const w = R.WEAPONS[b.kind], dx = b.vx * dt, dy = b.vy * dt, dz = b.vz * dt, c = this.level.cast(b.x, b.y, b.z, b.x + dx, b.y + dy, b.z + dz), h = this.body(b.by, b.x, b.y, b.z, dx, dy, dz, c.t, false, null, b.kind === 'rocket' ? 3 : 2);
      if (!h && !c.what) { b.x += dx; b.y += dy; b.z += dz; if (b.t > 6) b.gone = true; continue; }
      b.gone = true; if (!h) this.struck(b.by, c); const q = h || c, s = Math.hypot(dx, dy, dz) || 1, x = q.x - dx / s * 6, y = q.y - dy / s * 6, z = q.z - dz / s * 6;
      if (h && !R.mates(b.by, h.f)) { const r = this.blow(b.by, b.kind, h, h.f, h.zone, w.dmg * (b.by?.guard ? b.by.force : 1) * R.plate(h.f, h.f.x - b.vx, h.f.y - b.vy), { blast: !!w.blast }); if (r) this.hurt(b.by, h.f, r, h, b.kind); }
      if (w.blast) this.boom(x, y, z, w, b); else if (c.what !== 'sky' || h) { this.tell({ t: 'splash', x, y, z }); this.noise(x, y, z, R.LOUD.splash, 'splash', null, b.by); }
    }
    this.bolts = this.bolts.filter(b => !b.gone);
  }
  boom(x, y, z, w, b) {      // hurts everybody it can see, the one who fired too; crouching does not help
    this.tell({ t: 'boom', x, y, z }); this.noise(x, y, z, R.LOUD.boom, 'boom', null, b.by);
    for (const o of this.lures) if (o.kind === 'mine' && !o.trip && !o.gone && Math.hypot(o.x - x, o.y - y, o.z - z) < w.radius * 0.8) { o.trip = 0.12; o.lit = b.by; }       // (set off by another blast: that counts for whoever began it)
    for (const o of this.fighters) {
      if (o.dead || R.mates(b.by, o) || (o.big && o === b.by)) continue; const t = tallOf(o), mid = o.z + t / 2, d = Math.max(0, Math.hypot(o.x - x, o.y - y, Math.max(0, Math.abs(z - mid) - t / 2)) - 14); if (d >= w.radius || !(this.level.sees({ x, y, z }, { x: o.x, y: o.y, z: mid }) || this.level.sees({ x, y, z }, { ...bent(o, 0.9), z: o.z + t * 0.9 }))) continue;
      const k = w.blast * (1 - d / w.radius) * (b.by?.guard ? b.by.force : 1) * R.plate(o, x, y), l = this.blow(b.by, b.kind, null, o, Math.random() < 0.5 ? 'legL' : 'legR', k * 0.35, { blast: true }), r = o.dead ? l : this.blow(b.by, b.kind, null, o, 'body', k * 0.8, { blast: true }); if (l?.wounded && !r.killed) r.wounded = true, r.zone = l.zone; this.hurt(b.by, o, r, { x: o.x, y: o.y, z: mid }, b.kind); this.shove(o, o.x - x, o.y - y, R.SHOVE.blast * (1 - d / w.radius));
    }
  }

  // ---- noise makers: fly, bounce, then rattle a few times
  throwing(dt) {
    for (const o of this.lures) {
      if (o.kind === 'mine' && o.rest) { this.mine(o, dt); continue; }
      if (o.kind === 'grenade') { o.t += dt; const h = o.t > 0.05 && !o.rest && this.body(o.by, o.x, o.y, o.z, o.vx * dt, o.vy * dt, o.vz * dt, 1, false, null, 3); if ((h && !R.mates(h.f, o.by)) || o.t >= R.GRENADE.fuse) { o.gone = true; this.boom(o.x, o.y, o.z + 6, R.GRENADE, { by: o.by, kind: 'grenade' }); continue; } if (o.rest) continue; }
      if (o.rest) { o.t += dt; if (o.rattles < 5 && o.t > 0.9 + o.rattles * 1.1) { o.rattles++; this.noise(o.x, o.y, o.z, R.LOUD.lure, 'lure', null, o.by); } continue; }
      const c = glide(this.level, o, dt); if (!c) continue; if (o.kind === 'mine') { this.stick(o, c); continue; }
      bounce(o, c);
      this.noise(o.x, o.y, o.z, 250, 'tink', null, o.by);
      if (c.what === 'floor' && Math.abs(o.vz) < 60) { o.z = c.z; o.rest = true; if (!o.kind) o.t = 0; o.rattles = 0; }
    }
    this.lures = this.lures.filter(o => !o.gone && (o.kind || !(o.rest && o.t > 20)));
  }
}
