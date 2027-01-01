// A mission: one player, a level with a key, guards on their rounds, supplies, secrets and a way out. The rules only; pictures: main.js, models.js `item`.
// The level brings its own doors, keys and places (level.js with `mission`); who stands there and what lies about is decided here
import * as R from './rules.js';
import { Bot } from './bot.js'; import { TALL } from './level.js';
export const GUARD = { most: 7, hp: 45, force: 0.5, far: 420, react: 1, aim: 0.16, eyes: 0.72, ears: 0.85, start: 650, apart: 260, pair: 3, each: 2 };       // (many against one: they are weaker than an equal in a duel. force: what is left of a blow by them. far: how far from its post a guard walks; start: nobody this near to where you come in)
const ARMS = ['smg', 'shotgun', null, 'rifle', 'smg', null, 'shotgun', 'smg', 'rifle'];       // (null: only a pistol)
const MONSTERS = new Set([3004, 9, 3001, 3002, 58, 3005, 3003, 3006]), KEY = { 5: 'blue', 40: 'blue', 6: 'yellow', 39: 'yellow', 13: 'red', 38: 'red' }, GOODS = { 2012: 'kit', 2048: 'ammo', 2049: 'ammo', 17: 'ammo', 2046: 'ammo', 2018: 'armour', 2019: 'armour', 2025: 'suit' };
export const here = t => (t.flags & 2) && !(t.flags & 16);       // (as in the original's middle difficulty, one player)
export const startOf = level => { const t = level.things.find(t => t.type === 1); return [t.x, t.y, t.a * Math.PI / 180]; };
// together: the level's own places for the second, third and fourth player; for more, or for who comes later, the nearest free ground
export const startsOf = level => [1, 2, 3, 4].map(k => level.things.find(t => t.type === k)).filter(Boolean).map(t => [t.x, t.y, t.a * Math.PI / 180]);
export function beside(sim, x, y) { const N = sim.nav, z = sim.level.sectorAt(x, y).floor; let best = null, d0 = 1e9; const look = l => { for (const i of l) { const p = N.at(i), d = Math.hypot(p[0] - x, p[1] - y); if (d < d0 && Math.abs(p[2] - z) < 30 && !sim.fighters.some(f => Math.hypot(f.x - p[0], f.y - p[1]) < 34)) { d0 = d; best = p; } } }; look(N.places);
  if (d0 > 400) { const c = N.cell(x, y), D = c >= 0 ? N.spread(c, N.walk, { far: 400 }) : []; d0 = 1e9; best = null; look([...D.keys()].filter(i => D[i] < 400)); }       // (a way in one cannot come back to is not among the places)
  return best && d0 < 400 ? [best[0], best[1]] : [x, y]; }
// how many guards for so many players
export const guardsFor = (most, n) => most + (n > 1 ? GUARD.pair + GUARD.each * (n - 2) : 0);
// "the blue key", "the blue and the red key"
export const keysOf = l => l.length < 2 ? `the ${l[0]} key` : `the ${l.slice(0, -1).join(', the ')} and the ${l.at(-1)} key`;
// what somebody brings along to the next mission: weapons, shots, kits, armour, health (never less than half)
const KIT = ['weapon', 'sidearm', 'main', 'special', 'extra', 'mag', 'fit', 'battery', 'mines', 'bullets', 'shells', 'rounds', 'cells', 'medkits', 'lures', 'armour', 'hp', ...R.OWN];
export const pack = f => JSON.parse(JSON.stringify(Object.fromEntries(KIT.map(k => [k, f[k]]))));
export function unpack(f, k) {       // (it comes out of the browser's store: nothing in it is taken on trust)
  const n = (v, top) => Math.max(0, Math.min(top, Math.floor(+v || 0))); if (!k || !R.PLACES.some(p => R.SET[p].includes(k[p]))) return false; f.mag = {}; for (const p of R.PLACES) f[p] = R.SET[p].includes(k[p]) ? k[p] : null; const have = [f.sidearm, f.main, f.special]; f.extra = [...new Set(Array.isArray(k.extra) ? k.extra : [])].filter(g => R.placeOf(g) && !have.includes(g)); f.fit = R.goodFit(k.fit);
  for (const g of R.guns(f)) if (g !== 'fist') f.mag[g] = n(k.mag?.[g], R.magOf(f, g)); for (const q of R.OWN) f[q] = n(k[q], 2 * R.WEAPONS[q.slice(4)].spare); for (const q in R.MOST) f[q] = n(k[q], R.MOST[q]); f.battery = n(k.battery, R.BATTERY); f.mines = n(k.mines, R.MINE.count); f.hp = Math.max(50, n(k.hp, 100)); f.weapon = R.guns(f).includes(k.weapon) ? k.weapon : R.guns(f)[1]; return true;
}
// room enough for a round? (not in a closet)
const round = (N, c) => { const D = N.spread(c, N.walk, { far: 500 }); let n = 0; for (const i of N.places) if (D[i] < 450) n++; return n > 50; };
export class Mission {
  constructor(sim, who, most = GUARD.most, shown = false) {       // (who: one player or several; shown: on a guest's device, where only what the host tells counts: `apply`)
   
    const L = sim.level, N = sim.nav, S = startOf(L); this.sim = sim; this.players = [who].flat(); this.me = this.players[0]; for (const f of this.players) f.team = 0; sim.mission = this; this.done = false; this.down = 0; this.seen = 0; this.t = 0; this.found = new Set(); this.secrets = L.sectors.filter(s => (s.sp & 31) === 9).length; this.bots = []; this.alarmed = new Set();
    // (at least four repair kits: if the level has fewer, some of its small medicine packs become kits, well apart)
    const goods = L.things.filter(t => here(t) && (KEY[t.type] || GOODS[t.type]) && !L.without?.some(p => p[0] === t.x && p[1] === t.y)), kits = goods.filter(t => GOODS[t.type] === 'kit'), packs = L.things.filter(t => here(t) && t.type === 2011); while (kits.length < 4 && packs.length) { const far = t => Math.min(1e6, ...kits.map(q => Math.hypot(q.x - t.x, q.y - t.y))), t = packs.reduce((a, b) => far(b) > far(a) ? b : a); if (far(t) < 400) break; packs.splice(packs.indexOf(t), 1); kits.push(t); goods.push(t); }
    while (kits.length > 7) { const lone = t => Math.min(...kits.filter(q => q !== t).map(q => Math.hypot(q.x - t.x, q.y - t.y))), t = kits.reduce((a, b) => lone(b) < lone(a) ? b : a); kits.splice(kits.indexOf(t), 1); goods.splice(goods.indexOf(t), 1); }       // (and no more than seven)
    this.items = goods.map((t, i) => ({ i, what: KEY[t.type] ? 'key' : GOODS[t.type] || 'kit', key: KEY[t.type], x: t.x, y: t.y, sec: L.sectorAt(t.x, t.y), get z() { return this.sec.floor; } }));       // (some lie on floors that sink)
    this.keys = [...new Set(this.items.filter(o => o.key).map(o => o.key))];
    if (shown) return;
    // a mission with heavy robots: one on each of the original's places for them, asleep in a pillar that is shut until somebody steps on the plate between them. Three from three players on
    if (L.giants) { const G = R.GIANT, T = L.things.filter(t => t.type === 3003 && (t.flags & (this.players.length > 2 ? 2 : 1)) && !(t.flags & 16)); for (const t of T) { const f = R.giant(sim.add('Heavy robot', [t.x, t.y, t.a * Math.PI / 180])); f.team = 1; f.guard = true; f.force = G.force; f.hp = G.hp[Math.min(G.hp.length, this.players.length) - 1]; f.main = f.sidearm = null; f.extra = []; f.special = f.weapon = 'rocket'; f.mag.rocket = 1; f.for_rocket = 2; f.medkits = f.lures = f.armour = 0;
      const b = new Bot(sim, f, { react: G.react, aim: G.aim, turn: G.turn, eyes: GUARD.eyes, ears: GUARD.ears }); b.asleep = true; b.post = { x: t.x, y: t.y, z: f.z, far: G.far }; this.bots.push(b); } }
    // the posts: some of the original's places for monsters, well apart, none near the way in
    const all = L.things.filter(t => here(t) && MONSTERS.has(t.type)).map(t => ({ x: t.x, y: t.y, a: t.a * Math.PI / 180, z: L.sectorAt(t.x, t.y).floor })).filter(p => { const c = N.cell(p.x, p.y); return c >= 0 && N.home[c] && !L.sectorAt(p.x, p.y).sink && !L.sectorAt(p.x, p.y).acid && startsOf(L).every(s => Math.hypot(p.x - s[0], p.y - s[1]) > GUARD.start) && round(N, c); }), posts = []; if (L.giants) all.length = 0; const near = q => all.reduce((a, b) => Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b); for (const key of this.items) if (key.key && all.length) { const p = near(key); if (!posts.some(q => Math.hypot(q.x - p.x, q.y - p.y) < GUARD.apart)) posts.push(p); }       // (somebody always watches a key)
    while (posts.length < most && all.length) { let best = null, far = GUARD.apart; for (const p of all) { const d = Math.min(...posts.map(q => Math.hypot(q.x - p.x, q.y - p.y))); if (d > far) { far = d; best = p; } } if (!best) break; posts.push(best); }
    posts.forEach((p, i) => { const f = sim.add('Guard', [p.x, p.y, p.a]); f.team = 1; f.guard = true; f.force = GUARD.force; f.hp = GUARD.hp; f.color = 1 + i % 7; if (ARMS[i % ARMS.length]) { R.arm(f, ARMS[i % ARMS.length]); f.weapon = f.main; } else { f.main = null; f.weapon = 'pistol'; } const b = new Bot(sim, f, { react: GUARD.react, aim: GUARD.aim, eyes: GUARD.eyes, ears: GUARD.ears }); b.post = { ...p, far: GUARD.far }; this.bots.push(b); });
    sim.on(e => { if (e.t === 'dead') { if (e.f.guard) this.down++; else if (this.room && e.w !== 'left' && this.players.includes(e.f)) e.f.down = true; } });       // (room: played together, so whoever falls can be helped up)
  }
  get left() { return this.keys.filter(k => !this.sim.level.keys.has(k)); }
  tick(dt) {
    const S = this.sim, up = this.players.filter(f => !f.dead); if (this.done || !up.length) return; this.t += dt;
    if (S.level.giants) this.giants();
    for (const b of this.bots) if (b.state === 'fight' && !this.alarmed.has(b)) { this.alarmed.add(b); this.seen++; }
    for (const me of up) {
      if (me.suit > 0) me.suit = Math.max(0, me.suit - dt);
    // (as far as in the original: some lie in niches one can only reach into)
    for (const o of this.items) if (!o.gone && Math.max(Math.abs(o.x - me.x), Math.abs(o.y - me.y)) < 36 && Math.abs(o.z - me.z) < 45) this.pick(o, me);
    const s = S.level.sectorAt(me.x, me.y, me.z); if ((s.sp & 31) === 9 && !this.found.has(s) && me.z < s.floor + 2) { this.found.add(s); S.tell({ t: 'secret', f: me, n: this.found.size, of: this.secrets }); }
    }
  }
  // the heavy robots: awake as soon as their pillars have sunk; never short of rockets; when the last one is down, the wall to the way out sinks
  giants() {
    const S = this.sim, L = S.level; let woke = 0; for (const b of this.bots) { const f = b.f; if (f.dead) continue; f.for_rocket = 2; if (!b.asleep) continue;
      b.ring ||= L.sectors.filter(s => s.sink && s.lines.some(l => Math.hypot((l.x1 + l.x2) / 2 - f.x, (l.y1 + l.y2) / 2 - f.y) < 70)); if (b.ring.some(s => s.floor > s.downTo)) { if (b.ring.some(s => s.mover) && !this.stir) { this.stir = true; S.tell({ t: 'giants' }); } continue; }
      b.asleep = false; woke++; b.room = S.nav.roomy(R.GIANT.wide + 1, TALL * f.big); const me = this.players.filter(p => !p.dead).sort((p, q) => Math.hypot(p.x - f.x, p.y - f.y) - Math.hypot(q.x - f.x, q.y - f.y))[0]; if (me) b.check(me.x, me.y, 2, me.z); }
    if (!this.cleared && this.bots.every(b => b.f.dead)) { this.cleared = true; for (const s of L.sectors) if (s.tag === 666 && s.sink) L.sinks(s); S.tell({ t: 'cleared' }); }
    // the way out is a place one walks into
    this.out ||= L.lines.filter(l => L.WALK[l.sp] === 'out').reduce((b, l) => [Math.min(b[0], l.x1, l.x2), Math.min(b[1], l.y1, l.y2), Math.max(b[2], l.x1, l.x2), Math.max(b[3], l.y1, l.y2)], [1e9, 1e9, -1e9, -1e9]); const o = this.out;
    if (this.cleared && this.t > (this.outT || 0)) for (const f of this.players) if (!f.dead && !this.done && f.x > o[0] && f.y > o[1] && f.x < o[2] && f.y < o[3]) { this.outT = this.t + 4; this.finish(f); break; }
  }
  // what guests have to know, and how their copy takes it over
  state() { return { k: [...this.sim.level.keys], g: this.items.filter(o => o.gone).map(o => o.i), d: this.down, b: this.bots.length, s: this.found.size, t: Math.round(this.t), n: this.seen, x: this.done ? (this.hidden ? 2 : 1) : 0, u: this.players.filter(f => f.suit > 0).map(f => [f.id, Math.ceil(f.suit)]) }; }
  apply(q) { if (!q) return; const K = this.sim.level.keys; K.clear(); for (const k of q.k || []) K.add(k); const gone = new Set(q.g || []); for (const o of this.items) o.gone = gone.has(o.i); this.down = q.d; this.bots = { length: q.b }; this.found = { size: q.s }; this.t = q.t; this.seen = q.n; this.done = !!q.x; this.hidden = q.x === 2; const U = new Map(q.u || []); for (const f of this.sim.fighters) f.suit = U.get(f.id) || 0; }
  pick(o, f) {
    const S = this.sim; let said = null; if (o.what === 'key') { S.level.keys.add(o.key); said = `the ${o.key} key`; }
    else if (o.what === 'suit') { if (f.suit > R.SUIT.again) return; f.suit = R.SUIT.time; S.noise(f.x, f.y, f.z, R.LOUD.swap, 'take', f); S.tell({ t: 'got', f, what: 'suit', said: `an acid suit for ${R.SUIT.time} seconds` }); return; }
    else if (o.what === 'kit') { if (f.medkits >= R.MOST.medkits) return; f.medkits++; said = 'a repair kit'; }
    else if (o.what === 'armour') { if (f.armour >= R.MOST.armour) return; f.armour = R.MOST.armour; said = 'fresh armour'; }
    else { const before = JSON.stringify([f.bullets, f.shells, f.rounds, f.cells]); const give = {}; for (const g of R.guns(f)) { const w = R.WEAPONS[g], k = w.ammo; if (R.MOST[k]) give[k] = Math.max(give[k] || 2, Math.ceil(w.mag * 0.5)); } for (const k in give) f[k] = Math.min(R.MOST[k], f[k] + give[k]); if (JSON.stringify([f.bullets, f.shells, f.rounds, f.cells]) === before) return; said = 'ammunition'; }
    o.gone = true; S.noise(f.x, f.y, f.z, R.LOUD.swap, 'take', f); S.tell({ t: 'got', f, what: o.what, key: o.key, said });
  }
  // the way out counts only with every key of the level (in the originals some are not needed: one could walk straight out)
  // together: whoever still stands has to be there too; who is down is carried out
  finish(f = this.me, hidden = false) {       // (hidden: by the hidden way out, which may lead to another level)
    if (this.done) return; if (this.left.length) { this.sim.tell({ t: 'notyet', f, key: this.left[0] }); return; }
    const away = this.players.filter(p => p !== f && !p.dead && Math.hypot(p.x - f.x, p.y - f.y) > 330); if (away.length) { this.sim.tell({ t: 'gather', f, n: away.map(p => p.name).join(', ') }); return; } this.done = true; this.hidden = hidden; this.sim.tell({ t: 'finished', f });
  }
}
