// A mission: one player, a level with a key, guards on their rounds, supplies, secrets and a way out. The rules only; pictures: main.js, models.js `item`.
// The level brings its own doors, keys and places (level.js with `mission`); who stands there and what lies about is decided here
import * as R from './rules.js';
import { Bot } from './bot.js';
export const GUARD = { most: 7, hp: 45, force: 0.5, far: 420, react: 1, aim: 0.16, eyes: 0.72, ears: 0.85, start: 650, apart: 260 };       // (many against one: they are weaker than an equal in a duel. force: what is left of a blow by them. far: how far from its post a guard walks; start: nobody this near to where you come in)
const ARMS = ['smg', 'shotgun', null, 'rifle', 'smg', null, 'shotgun', 'smg', 'rifle'];       // (null: only a pistol)
const MONSTERS = new Set([3004, 9, 3001, 3002, 58, 3005, 3003, 3006]), KEY = { 5: 'blue', 40: 'blue', 6: 'yellow', 39: 'yellow', 13: 'red', 38: 'red' }, GOODS = { 2012: 'kit', 2048: 'ammo', 2049: 'ammo', 17: 'ammo', 2046: 'ammo', 2018: 'armour', 2019: 'armour' };
export const here = t => (t.flags & 2) && !(t.flags & 16);       // (as in the original's middle difficulty, one player)
export const startOf = level => { const t = level.things.find(t => t.type === 1); return [t.x, t.y, t.a * Math.PI / 180]; };
// room enough for a round? (not in a closet)
const round = (N, c) => { const D = N.spread(c, N.walk, { far: 500 }); let n = 0; for (const i of N.places) if (D[i] < 450) n++; return n > 50; };
export class Mission {
  constructor(sim, me) {
    const L = sim.level, N = sim.nav, S = startOf(L); this.sim = sim; this.me = me; me.team = 0; sim.mission = this; this.done = false; this.down = 0; this.seen = 0; this.t = 0; this.found = new Set(); this.secrets = L.sectors.filter(s => (s.sp & 31) === 9).length; this.bots = []; this.alarmed = new Set();
    this.items = L.things.filter(t => here(t) && (KEY[t.type] || GOODS[t.type])).map((t, i) => ({ i, what: KEY[t.type] ? 'key' : GOODS[t.type], key: KEY[t.type], x: t.x, y: t.y, z: L.sectorAt(t.x, t.y).floor })); this.keys = [...new Set(this.items.filter(o => o.key).map(o => o.key))];
    // the posts: some of the original's places for monsters, well apart, none near the way in
    const all = L.things.filter(t => here(t) && MONSTERS.has(t.type)).map(t => ({ x: t.x, y: t.y, a: t.a * Math.PI / 180, z: L.sectorAt(t.x, t.y).floor })).filter(p => { const c = N.cell(p.x, p.y); return c >= 0 && N.home[c] && !L.sectorAt(p.x, p.y).sink && Math.hypot(p.x - S[0], p.y - S[1]) > GUARD.start && round(N, c); }), posts = []; const key = this.items.find(o => o.key);
    if (key) posts.push(all.reduce((a, b) => Math.hypot(a.x - key.x, a.y - key.y) < Math.hypot(b.x - key.x, b.y - key.y) ? a : b));       // (somebody always watches the key)
    while (posts.length < GUARD.most) { let best = null, far = GUARD.apart; for (const p of all) { const d = Math.min(...posts.map(q => Math.hypot(q.x - p.x, q.y - p.y))); if (d > far) { far = d; best = p; } } if (!best) break; posts.push(best); }
    posts.forEach((p, i) => { const f = sim.add('Guard', [p.x, p.y, p.a]); f.team = 1; f.guard = true; f.force = GUARD.force; f.hp = GUARD.hp; f.color = 1 + i % 7; if (ARMS[i % ARMS.length]) { R.arm(f, ARMS[i % ARMS.length]); f.weapon = f.main; } else { f.main = null; f.weapon = 'pistol'; } const b = new Bot(sim, f, { react: GUARD.react, aim: GUARD.aim, eyes: GUARD.eyes, ears: GUARD.ears }); b.post = { ...p, far: GUARD.far }; this.bots.push(b); });
    sim.on(e => { if (e.t === 'dead' && e.f.guard) this.down++; });
  }
  get left() { return this.keys.filter(k => !this.sim.level.keys.has(k)); }
  tick(dt) {
    const S = this.sim, me = this.me; if (this.done || me.dead) return; this.t += dt;
    for (const b of this.bots) if (b.state === 'fight' && !this.alarmed.has(b)) { this.alarmed.add(b); this.seen++; }
    for (const o of this.items) if (!o.gone && Math.hypot(o.x - me.x, o.y - me.y) < 30 && Math.abs(o.z - me.z) < 40) this.pick(o, me);
    const s = S.level.sectorAt(me.x, me.y, me.z); if ((s.sp & 31) === 9 && !this.found.has(s) && me.z < s.floor + 2) { this.found.add(s); S.tell({ t: 'secret', f: me, n: this.found.size, of: this.secrets }); }
  }
  pick(o, f) {
    const S = this.sim; let said = null; if (o.what === 'key') { S.level.keys.add(o.key); said = `the ${o.key} key`; }
    else if (o.what === 'kit') { if (f.medkits >= R.MOST.medkits) return; f.medkits++; said = 'a repair kit'; }
    else if (o.what === 'armour') { if (f.armour >= R.MOST.armour) return; f.armour = R.MOST.armour; said = 'fresh armour'; }
    else { const before = JSON.stringify([f.bullets, f.shells, f.rounds, f.cells]); const give = {}; for (const g of R.guns(f)) { const w = R.WEAPONS[g], k = w.ammo; if (R.MOST[k]) give[k] = Math.max(give[k] || 2, Math.ceil(w.mag * 0.5)); } for (const k in give) f[k] = Math.min(R.MOST[k], f[k] + give[k]); if (JSON.stringify([f.bullets, f.shells, f.rounds, f.cells]) === before) return; said = 'ammunition'; }
    o.gone = true; S.noise(f.x, f.y, f.z, R.LOUD.swap, 'take', f); S.tell({ t: 'got', f, what: o.what, key: o.key, said });
  }
  // the way out counts only with every key of the level (in the originals some are not needed: one could walk straight out)
  finish() { if (this.done) return; if (this.left.length) { this.sim.tell({ t: 'notyet', f: this.me, key: this.left[0] }); return; } this.done = true; this.sim.tell({ t: 'finished', f: this.me }); }
}
