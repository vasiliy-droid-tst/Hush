// What the computer's hunters learn about a person, from round to round. Two parts:
// Watcher: during a round, notes down what a hunter really saw or felt of a person (never what the person did unseen).
// (and what a robot did with what it knew, and a usual place found empty: hunch.js)
// Notebook: one for each person, by name. Keeps the last ten of each habit, bets on the next one before it looks, and says only what is hardly chance. (No screen needed.)
import { STYLES } from './mind.js'; import * as R from './rules.js';
export const LAST = 10, VERSION = 1;
// the habits that are one of a few things, once a round; and the places, for each map
export const HABITS = { meet: ['still', 'creep', 'walk', 'run'], hurt: ['away', 'closer', 'stand'], range: ['close', 'middle', 'far'], gun: Object.keys(R.WEAPONS), lure: ['came', 'not'] }, SPOTS = ['wait', 'refuge'];
const NEAR = 320, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), num = (v, a, b) => Number.isFinite(+v) ? Math.max(a, Math.min(b, +v)) : 0;
const AREA = ['in the south-west', 'in the south', 'in the south-east', 'in the west', 'in the middle', 'in the east', 'in the north-west', 'in the north', 'in the north-east'];
export const areaOf = (L, x, y) => { const t = (v, a, b) => Math.max(0, Math.min(2, (v - a) / Math.max(1, b - a) * 3 | 0)); return t(y, L.y0, L.y1) * 3 + t(x, L.x0, L.x1); };

export class Watcher {
  // people: the fighters that are persons
  constructor(sim, people = []) { this.sim = sim; this.people = new Map(); for (const p of people) this.follow(p); this.wait = 0; this.lures = []; this.bots = []; this.all = new Set(); sim.on(e => this.event(e)); }
  follow(p) { if (p && !this.people.has(p)) this.people.set(p, { on: false, lostT: -99, last: null, list: [], hit: null, feltT: -99 }); }
  note(q, k, v, b) { q.list.push({ k, ...(typeof v === 'string' ? { v } : v), by: b?.style || '' }); if (q.list.length > 60) q.list.shift(); }
  place(p) { const L = this.sim.level; return { x: Math.round(p.x), y: Math.round(p.y), z: Math.round(p.z), a: areaOf(L, p.x, p.y), d: this.sim.lightAt(p) < 90 ? 1 : 0 }; }
  // who of the hunters sees this person now, and knows them
  eyes(p) { return this.bots.filter(b => !b.f.dead && b.foe === p); }
  event(e) {
    const S = this.sim; if (e.t === 'noise' && e.kind === 'lure' && this.bots.some(b => b.f === e.by)) this.lures.push({ x: e.x, y: e.y, t: S.t, b: this.bots.find(b => b.f === e.by) }); if (e.t !== 'hit') return;
    // it was hit by a person: it feels from how far and with what
    const hurt = this.people.get(e.by), b = this.bots.find(b => b.f === e.f); if (hurt && b && R.WEAPONS[e.w] && e.w !== 'fist' && S.t - hurt.feltT > 5) { hurt.feltT = S.t; const d = dist(e.by, e.f); this.note(hurt, 'range', d < 260 ? 'close' : d < 620 ? 'middle' : 'far', b); this.note(hurt, 'gun', e.w, b); }
    // it has hit a person it sees: what do they do now?
    const q = this.people.get(e.f), by = this.bots.find(b => b.f === e.by); if (q && by && !q.hit && e.dmg >= 12 && !e.f.dead && by.foe === e.f) q.hit = { t: S.t, d: dist(by.f, e.f), b: by };
  }
  tick(dt, bots) {
    this.bots = bots; for (const b of bots) if (b.hunch) this.all.add(b); if ((this.wait -= dt) > 0) return; this.wait = 0.1; const S = this.sim; this.lures = this.lures.filter(l => S.t - l.t < 14);
    for (const [p, q] of this.people) {
      if (q.met && (p.dead || S.t - q.met.t > 1.5 || !this.eyes(p).length)) this.settle(p, q);
      if (p.dead) { q.on = false; q.hit = null; q.last = null; continue; } const l = this.eyes(p), b = l[0];
      if (q.hit && S.t - q.hit.t > 2.5) { const h = q.hit; q.hit = null; if (!h.b.f.dead) { if (!b) this.note(q, 'hurt', 'away', h.b); else if (h.b.foe === p) { const d = dist(h.b.f, p) - h.d; this.note(q, 'hurt', d > 90 ? 'away' : d < -90 ? 'closer' : 'stand', h.b); } } }
      if (!b) { if (q.on) { q.on = false; q.lostT = S.t; } continue; }
      const gone = S.t - q.lostT; if (!q.on && gone > 4) {
        const still = p.speed < 12, how = still ? 'still' : p.low > 0.5 ? 'creep' : p.gait === 'run' ? 'run' : 'walk'; this.note(q, 'meet', how, b); q.met = { t: S.t, at: this.place(p), x: p.x, y: p.y, b, still };
        if (q.last && gone < 45 && dist(q.last, p) > 200) this.note(q, 'refuge', this.place(p), b);
        const r = this.lures.find(r => S.t - r.t > 1); if (r) { const d = dist(r, p); if (d < 340) this.note(q, 'lure', 'came', r.b); else if (d > 800) this.note(q, 'lure', 'not', r.b); this.lures = this.lures.filter(o => o !== r); }
      }
      q.on = true; q.last = { x: p.x, y: p.y };
    }
  }
  // found, and still about the same place a moment later: a place to wait (stepping aside in a fight does not count as leaving)
  settle(p, q) { const m = q.met, t = this.sim.t - m.t; q.met = null; if (t < 0.5 ? m.still : Math.hypot(p.x - m.x, p.y - m.y) / t < 65) this.note(q, 'wait', m.at, m.b); }
  // what was seen of a person since the last time
  take(p) { const q = this.people.get(p); if (!q) return []; if (q.met) this.settle(p, q); const l = q.list; q.list = []; for (const b of this.all) l.push(...b.hunch.tell(p)); return l; }
}
// how likely so many of the same would be if there were no habit at all (n seen, m the same, each of k things equally likely)
export function luck(n, m, k) { let s = 0, c = 1; const p = 1 / k; for (let i = 0; i <= n; i++) { if (i) c = c * (n - i + 1) / i; if (i >= m) s += c * p ** i * (1 - p) ** (n - i); } return Math.min(1, s * k); }
const empty = name => ({ v: VERSION, name, t: 0, rounds: 0, h: {}, maps: {}, bets: {} });
// nothing but what belongs there gets in, from a file or the store
export function goodNotes(d, name) {
  const o = empty(name); if (!d || typeof d !== 'object' || d.v !== VERSION) return o; o.t = num(d.t, 0, 1e14); o.rounds = num(d.rounds, 0, 1e6) | 0;
  for (const k in HABITS) if (Array.isArray(d.h?.[k])) o.h[k] = d.h[k].filter(v => HABITS[k].includes(v)).slice(-LAST);
  if (d.maps && typeof d.maps === 'object') for (const m of Object.keys(d.maps).slice(0, 120)) if (/^[a-z0-9-]{1,40}$/i.test(m) && m !== '__proto__' && m !== 'constructor') { const q = {}; for (const k of SPOTS) if (Array.isArray(d.maps[m]?.[k])) q[k] = d.maps[m][k].filter(p => p && typeof p === 'object').slice(-LAST).map(p => ({ x: num(p.x, -1e5, 1e5), y: num(p.y, -1e5, 1e5), z: num(p.z, -1e5, 1e5), a: num(p.a, 0, 8) | 0, d: p.d ? 1 : 0 })); o.maps[m] = q; }
  for (const k of [...Object.keys(HABITS), ...SPOTS]) if (Array.isArray(d.bets?.[k])) o.bets[k] = d.bets[k].slice(-LAST).map(v => v ? 1 : 0); return o;
}
export class Notebook {
  constructor(name = 'Player', d = null) { this.name = name; this.d = goodNotes(d, name); }
  seen(k, map) { return (SPOTS.includes(k) ? this.d.maps[map]?.[k] : this.d.h[k]) || []; }
  // the most usual one of a habit: { v or p (a place), m of n, sure }
  top(k, map) {
    const l = this.seen(k, map), n = l.length; if (!n) return null; let best = null, m = 0;
    if (SPOTS.includes(k)) { for (const p of [...l].reverse()) { const c = l.filter(q => dist(p, q) < NEAR && Math.abs(p.z - q.z) < 130).length; if (c > m) { m = c; best = p; } } } else for (const v of new Set([...l].reverse())) { const c = l.filter(q => q === v).length; if (c > m) { m = c; best = v; } }
    const B = this.d.bets[k] || [], won = B.reduce((s, v) => s + v, 0), kinds = SPOTS.includes(k) ? 10 : k === 'gun' ? 6 : HABITS[k].length; return { k, v: best, m, n, won, bets: B.length, sure: m >= 3 && m / n >= 0.5 && luck(n, m, kinds) < 0.05 && (B.length < 2 || won / B.length >= 0.5) };
  }
  // what the robots may go by: only what is sure. { wait: { v, p }, … }, p: how often it was so
  ideas(map) { const o = {}; for (const k of [...SPOTS, ...Object.keys(HABITS)]) { const t = this.top(k, map); if (t?.sure) o[k] = { v: t.v, p: t.m / t.n }; } return o; }
  // what the hunters saw in one round. Returns what they have to say about it: [{ by, text }]
  learn(list, map, now = Date.now()) {
    if (!Array.isArray(list) || !list.length) return []; const D = this.d, out = [], rounds = [], usual = this.top('wait', map); D.t = now; if (list.some(o => o && !['used', 'miss'].includes(o.k))) D.rounds++;
    // its usual place was empty, and nobody found it there later: a bet lost, so a habit that is over is soon no longer sure
    if (usual && list.some(o => o?.k === 'miss') && !list.some(o => o?.k === 'wait' && dist(o, usual.v) < NEAR)) { const B = D.bets.wait ||= []; B.push(0); if (B.length > LAST) B.shift(); }
    { const done = new Set(); for (const o of list) if (o?.k === 'used' && Object.hasOwn(USED, o.v) && !done.has(o.v) && done.size < 2) { done.add(o.v); out.push({ by: STYLES[o.by]?.name || 'Contestant', rank: 2.8, text: USED[o.v].replace('#', where({ a: num(o.a, 0, 8) | 0, d: o.d })) + (o.gone ? ' You were not there.' : '') }); } }
    for (const k in HABITS) { const l = list.filter(o => o && o.k === k && HABITS[k].includes(o.v)); if (!l.length) continue; const c = {}; for (const o of l) c[o.v] = (c[o.v] || 0) + 1; const v = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; rounds.push({ k, v, by: l.find(o => o.v === v).by }); }
    for (const k of SPOTS) { const l = []; for (const o of list) if (o?.k === k && Number.isFinite(o.x) && Number.isFinite(o.y) && !l.some(q => dist(q, o) < NEAR)) l.push(o); for (const o of l.slice(0, 3)) rounds.push({ k, v: { x: o.x, y: o.y, z: o.z || 0, a: num(o.a, 0, 8) | 0, d: o.d ? 1 : 0 }, by: o.by }); }
    for (const { k, v, by } of rounds) {
      const spot = SPOTS.includes(k), was = this.top(k, map), same = was && (spot ? dist(was.v, v) < NEAR * 1.1 : was.v === v), bet = was && was.m >= 2 && was.m / was.n >= 0.4; if (bet) { const B = D.bets[k] ||= []; B.push(same ? 1 : 0); if (B.length > LAST) B.shift(); }
      const l = spot ? ((D.maps[map] ||= {})[k] ||= []) : (D.h[k] ||= []); l.push(v); if (l.length > LAST) l.shift(); const now = this.top(k, map), hit = now.sure && (spot ? dist(now.v, v) < NEAR * 1.1 : now.v === v);
      const who = STYLES[by]?.name || 'Contestant'; if (hit) out.push({ by: who, rank: was?.sure ? 2 : 3, text: `${say(k, v, true)} That makes ${now.m} of the last ${now.n} times.` }); else if (was?.sure && !same) out.push({ by: who, rank: 2.5, text: `${say(k, v)} I had expected something else: ${short(k, was.v)}.` }); else out.push({ by: who, rank: spot ? 1 : k === 'gun' || k === 'range' ? 0.3 : 0.6, text: `${say(k, v)} I have made a note of it.` });
    }
    out.sort((a, b) => b.rank - a.rank); const sure = out.filter(o => o.rank >= 2).slice(0, 3); return (sure.length ? sure : out.slice(0, 1)).map(({ by, text }) => ({ by, text }));
  }
  // the whole notebook for the menu: [{ k, text, sure }]
  lines(map) { const l = []; for (const k of [...SPOTS, ...Object.keys(HABITS)]) { const t = this.top(k, map); if (t) l.push({ k, sure: t.sure, text: t.n > 1 && (t.m < 2 || t.m / t.n < 0.4) ? `${HEAD[k]}: nothing usual yet, seen ${t.n} times` : `${HEAD[k]}: ${short(k, t.v)}, ${t.n === 1 ? 'seen once' : `${t.m} of the last ${t.n} times`}${t.bets ? ` (bets won: ${t.won} of ${t.bets})` : ''}` }); } return l; }
}
// what a robot did with what it knew (#: where)
const USED = { behind: 'I know where you like to wait, #. I came round the back way.', ambush: 'I lay in wait where you always slip away to, #.', way: 'I lay in wait close to your usual place, #.', rush: 'I ran straight to your usual place, #.', watch: 'I watched your usual place from afar, #.', grenade: 'I sent a grenade to your usual place, #.', after: 'I went to look at your usual place, #.', look: 'I looked for you at your usual place, #.', rattle: 'You always come to a rattle, so I threw one and lay down beside it.', cut: 'I lost sight of you and went straight to where you always slip away to, #.' };
const where = v => `${AREA[v.a]}${v.d ? ', in the dark' : ''}`, HEAD = { wait: 'You wait', refuge: 'You slip away to', meet: 'When they find you', hurt: 'When you are hit', range: 'You fight', gun: 'Your gun', lure: 'A rattle' };
const SHORT = { meet: { still: 'standing still', creep: 'creeping', walk: 'walking', run: 'running' }, hurt: { away: 'you break away', closer: 'you come at them', stand: 'you hold your ground' }, range: { close: 'close up', middle: 'from the middle distance', far: 'from far away' }, lure: { came: 'you go and look', not: 'you do not fall for it' } };
export const short = (k, v) => SPOTS.includes(k) ? (k === 'refuge' ? where(v).replace(/^in /, '') : where(v)) : k === 'gun' ? R.called(v).toLowerCase() : SHORT[k][v];
function say(k, v, again = false) {
  const a = again ? ' again' : ''; if (k === 'wait') return `You were waiting ${where(v)}${a}.`; if (k === 'refuge') return `You slipped away, and I found you ${where(v)}${a}.`; if (k === 'meet') return `You were ${SHORT.meet[v]}${a} when I found you.`; if (k === 'gun') return `You used the ${short(k, v)}${a}.`;
  if (k === 'hurt') return { away: `I hit you, and you broke away${a}.`, closer: `I hit you, and you came at me${a}.`, stand: `I hit you, and you held your ground${a}.` }[v]; if (k === 'range') return `You fought ${SHORT.range[v]}${a}.`; return v === 'came' ? `You went to look at my rattle${a}.` : `You did not fall for my rattle${a}.`;
}

// Where the notebooks are kept: in this browser, and at home also in a file on the PC that runs the game (tools/play-server.py). The newer one counts
const KEY = n => 'hush.notes.' + n.toLowerCase();
export class Shelf {
  constructor(store, post = null) { this.store = store; this.post = post; this.home = false; this.book = new Notebook(); }
  read(name) { try { return JSON.parse(this.store.getItem(KEY(name))); } catch { return null; } }
  async open(name) { const b = this.book = new Notebook(name, this.read(name)); if (!this.post) return b; try { const r = await this.post({ name }); this.home = !!r.ok; const d = goodNotes(r.notes, name); if (this.book === b && d.t > b.d.t) { b.d = d; this.keep(); } } catch { this.home = false; } return b; }
  keep() { try { this.store.setItem(KEY(this.book.name), JSON.stringify(this.book.d)); } catch { /* no room: it forgets */ } }
  save() { this.keep(); return this.home && this.post ? this.post({ name: this.book.name, notes: this.book.d }).catch(() => { this.home = false; }) : Promise.resolve(); }
  async forget() { const n = this.book.name; this.store.removeItem(KEY(n)); this.book = new Notebook(n); if (this.home && this.post) await this.post({ name: n, forget: true }).catch(() => {}); }
}
