// The weapon range (the user, 2027-01-01): one hall, seven targets from 5 to 60 metres, every weapon and every attachment to change on the spot, and each hit measured.
// Only alone, never in a room. What one chooses here counts here only, until `keepIt`. (No screen needed; the screen's part is rangeview.js.)
import * as R from './rules.js';
export const RANGE = { id: 'range', lump: 'RANGE', range: true, name: 'Weapon range', about: 'Not a game: a hall to try weapons in. Seven targets from 5 to 60 metres, every weapon and attachment to swap while you shoot, and each hit shows its damage and where it landed. Nobody shoots back, and shots never run out.' };
// how far each target stands from the firing line in metres, and how far to the side in units: none hides another for somebody standing in the middle
export const SPOTS = [[5, 100], [10, -142], [15, 156], [20, -160], [30, 160], [40, -157], [60, 0]];
export const POSES = { stand: 'Standing', low: 'Crouching', walk: 'Walking to and fro' }, LIE = 1.8, CALM = 4;       // (seconds a target lies before it gets up; seconds without a hit until it is whole again)
const LIMBS = () => ({ armL: 0, armR: 0, legL: 0, legR: 0 });
// what can be swapped: one row each. values(f): the choices for the gun in the hands
export const gunsAll = [...R.PLACES.flatMap(p => R.SET[p]), 'fist'];
export const fitsOn = (slot, w) => [...R.SLOTS[slot].filter(k => !R.EXTRAS[k].on || R.EXTRAS[k].on.includes(w)), null];

export class Range {
  constructor(sim, me) {
    this.sim = sim; this.me = me; this.pose = 'stand'; this.armour = true; this.last = null; this.hits = []; this.fresh();
    this.targets = SPOTS.map(([m, y], i) => { const f = sim.add('Target', [Math.sqrt((m * 32) ** 2 - y * y), y, Math.PI]); Object.assign(f, { color: 1 + i % 7, home: [f.x, f.y], metres: m, run: null, calm0: 0 }); return f; });
    sim.meter = b => this.measure(b); sim.on(e => this.event(e)); this.ready();
  }
  // every weapon in the pack, whatever was chosen before the game
  arm(set, fit) { const f = this.me; R.equip(f, set); f.extra = gunsAll.filter(k => k !== 'fist' && !R.owns(f, k)); for (const k of f.extra) f.mag[k] = R.WEAPONS[k].mag; f.fit = R.goodFit(fit); this.filled(); this.fresh(); }
  filled() { const f = this.me; for (const k of R.guns(f)) if (R.WEAPONS[k].mag) f.mag[k] = R.magOf(f, k); f.battery = R.BATTERY; f.night = f.cold = false; this.ready(); }
  // the pockets never run empty: magazines still have to be changed
  ready() { const f = this.me; for (const k of R.guns(f)) { const w = R.WEAPONS[k]; if (w.ammo) f[w.ammo] = R.MOST[w.ammo] || 2 * w.spare; } f.medkits = R.MOST.medkits; f.lures = R.MOST.lures; f.armour = R.MOST.armour; f.mines = f.fit.self === 'mines' && this.sim.lures.filter(o => o.kind === 'mine' && o.by === f).length < 4 ? R.MINE.count : f.fit.self === 'mines' ? f.mines : 0; if (f.fit.self === 'goggles') f.battery = Math.max(f.battery, 20); }
  // counting begins again: another gun, another attachment
  fresh() { this.last = null; this.shots = 0; this.met = 0; this.metAt = -1; }
  swap(slot, dir = 1) {
    const l = fitsOn(slot, this.me.weapon), i = l.indexOf(this.me.fit[slot]); return this.put(slot, l[(i + dir + l.length) % l.length]);
  }
  put(slot, to) {
    const f = this.me; f.fit = { ...f.fit, [slot]: to }; if (f.busy && f.busy.k !== 'swap') f.busy = null; this.filled(); this.fresh(); return to;
  }
  // the next gun of the list (the swap itself goes through the game, with its time)
  next(dir = 1) { const f = this.me, l = R.guns(f), now = f.busy?.k === 'swap' ? f.busy.to : f.weapon; return l[(l.indexOf(now) + dir + l.length) % l.length]; }
  turn() { const l = Object.keys(POSES); this.pose = l[(l.indexOf(this.pose) + 1) % l.length]; for (const t of this.targets) this.up(t); }
  plates() { this.armour = !this.armour; for (const t of this.targets) this.up(t); }
  up(t) { Object.assign(t, { dead: false, down: false, deadT: 0, hp: 100, armour: this.armour ? R.MOST.armour : 0, wounds: LIMBS(), searched: false, busy: null, looting: null, winded: 0, daze: 0, pain: 0, flash: 0, vx: 0, vy: 0, vz: 0, pushX: 0, pushY: 0, x: t.home[0], y: t.home[1], yaw: Math.PI, run: null, calm0: 0 }); t.z = this.sim.level.ground(t.x, t.y, 0); }
  // what the targets do in this step
  commands(cmds) { for (const t of this.targets) { if (this.pose === 'walk') { if (!t.way || Math.abs(t.y - t.home[1]) > 60) t.way = t.y > t.home[1] ? 1 : -1; } cmds.set(t, { yaw: Math.PI, pitch: 0, crouch: this.pose === 'low', side: this.pose === 'walk' ? -t.way : 0 }); } return cmds; }
  tick(dt) {
    this.sim.quiet = 0; this.ready(); const f = this.me;
    for (const t of this.targets) { if (t.dead) { if (t.deadT > LIE) this.up(t); } else if (t.run && (t.calm0 += dt) > CALM) this.up(t); }
    if (f.dead) { if (f.deadT > 1.6) { Object.assign(f, { dead: false, deadT: 0, hp: 100, wounds: LIMBS(), busy: null, looting: null, daze: 0, pain: 0, winded: 0, vx: 0, vy: 0, vz: 0, pushX: 0, pushY: 0, aim: 0 }); this.sim.tell({ t: 'again', f }); } } else if (f.pain <= 0 && f.hp < 100) { f.hp = Math.min(100, f.hp + 12 * dt); f.wounds = LIMBS(); }
  }
  event(e) { if (e.t === 'fire' && e.f === this.me) this.shots++; }
  // one blow has landed (sim.js tells every one, each part of the body by itself). Everything one shot does to one target in the same moment is one hit
  measure({ by, f, w, zone, dmg, soaked, killed, x, y, z }) {
    if (by !== this.me || !this.targets.includes(f)) return; const t = this.sim.t, old = this.last; let h = old && old.f === f && old.t === t && old.w === w ? old : null;
    if (!h) { const r = f.run ||= { n: 0, sum: 0, from: t }; r.n++; h = this.last = { f, t, w, parts: {}, sum: 0, soaked: 0, killed: false, x, y, z, m: Math.hypot(f.x - by.x, f.y - by.y) / 32, run: r }; this.hits.push(h); if (this.metAt !== t) { this.met++; this.metAt = t; } }
    h.parts[zone] = (h.parts[zone] || 0) + dmg; h.sum += dmg; h.soaked += soaked; h.run.sum += dmg; h.killed ||= killed; h.run.time = t - h.run.from; f.calm0 = 0;
  }
}
