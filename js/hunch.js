// What a robot makes of the habits it knows about a person (habits.js). Each character does something else with the same knowledge: the Ghost comes round the back of your
// usual place, the Spider lies in wait where you slip away to, the Brawler runs straight there, the Marksman watches it from afar, the Fox sends a grenade or a rattle.
// It is a bet, never knowledge: a robot knows only what the notebook is sure of, does not always trust it, and a place found empty counts against the note. What it sees and hears comes first.
import * as R from './rules.js'; import { eyeOf } from './sim.js';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), TRUST = 0.9, LONG = 110;
// a spot for robot b to stand, between lo and hi away from q, in sight of it or hidden from it; rather dark, and not too far to walk
export function stand(b, q, lo, hi, sees) {
  const S = b.sim, L = S.level, N = S.nav, f = b.f, P = N.places, l = []; for (let i = 0; i < 400 && l.length < 30; i++) { const [x, y, z] = N.at(P[Math.random() * P.length | 0]), d = Math.hypot(x - q.x, y - q.y); if (d < lo || d > hi || Math.abs(z - q.z) > 160) continue; const s = L.sectorAt(x, y, z); if (s.door || s.lift || L.sees({ x, y, z: z + 42 }, { x: q.x, y: q.y, z: q.z + 30 }) !== sees) continue; l.push({ x, y, z, k: L.lightAt(x, y, z + 40) + Math.hypot(x - f.x, y - f.y) * 0.05 + Math.random() * 20 }); }
  return l.sort((p, q) => p.k - q.k)[0] || null;
}
export class Hunch {
  // lore: person → what is known of them ({ wait: { v, p }, … } from Notebook.ideas); rivals: how many robots there are (not all of them go to the same place)
  constructor(bot, lore, rivals = 1) {
    this.bot = bot; this.lore = lore; this.said = []; this.i = 0; this.tries = 0; this.bets = new Map(); this.t0 = bot.sim.t; const share = Math.min(1, Math.sqrt(2 / Math.max(1, rivals)));
    for (const [p, T] of lore) { const B = new Set(); for (const k in T) if (Math.random() < T[k].p * TRUST * (k === 'wait' || k === 'refuge' ? share : 1)) B.add(k); this.bets.set(p, B); }
    const l = [...lore.keys()].filter(p => !R.mates(p, bot.f) && ['wait', 'refuge'].some(k => this.bets.get(p).has(k))); this.who = l[Math.random() * l.length | 0] || null;
    if (this.who) for (const k of ['wait', 'refuge']) { const q = this.place(k); if (q) bot.memo.push({ x: q.x, y: q.y, t: bot.sim.t }); }       // (mines go there too: tactics.js)
  }
  trusts(p, k) { return !!p && !R.mates(p, this.bot.f) && !!this.bets.get(p)?.has(k) && this.lore.get(p)[k].v; }
  place(k) { return this.trusts(this.who, k) || null; }
  stand(q, a, b, sees) { return stand(this.bot, q, a, b, sees); }
  // the plan of this character, in steps
  make() {
    const W = this.place('wait'), G = this.place('refuge'), s = this.bot.style, go = (p, q, o) => p && { x: p.x, y: p.y, z: p.z, face: q, ...o }, look = (say, o) => go(W, null, { test: true, say, about: W, ...o });
    const round = say => { const c = this.stand(W, 250, 480, false); return [c && go(c, W, { creep: true, rest: 1.5, round: W }), look(say, { creep: true, rest: 3 })]; }; let l = [];
    if (s === 'spider') { const q = G || W, p = G ? this.stand(G, 130, 340, true) : this.stand(W, 220, 620, false); l = [go(p, q, { creep: true, rest: 32 + Math.random() * 16, say: G ? 'ambush' : 'way', about: q }), look('after', { creep: true, rest: 4 })]; }       // (nobody came: it goes and looks)
    else if (!W) l = [];
    else if (s === 'ghost') l = round('behind');
    else if (s === 'brawler') l = [look('rush', { dash: true, rest: 0.5 })];
    else if (s === 'marksman') l = [go(this.stand(W, 480, 1300, true) || this.stand(W, 300, 480, true), W, { rest: 22 + Math.random() * 10, say: 'watch', about: W })];
    else if (s === 'fox') { const p = R.grenades(this.bot.f) > 0 && this.stand(W, 270, 660, true); l = p ? [go(p, W, { creep: true, rest: 3, bomb: W, say: 'grenade', about: W }), look('after', { creep: true, rest: 3 })] : round('behind'); }
    else l = [look('look', { creep: Math.random() < 0.3, rest: 1 + Math.random() * 2 })];
    return l.filter(Boolean);
  }
  // where to go now, or null: nothing to bet on, or the plan is done
  next() {
    const b = this.bot, S = b.sim, f = b.f; const bait = this.bait(); if (bait) return bait; if (!this.who || this.who.dead || S.t - this.t0 > LONG || this.tries > 8) return null;
    if (f.mines > 0 && b.style === 'spider' && S.t > (b.mineT ?? 0)) return null;       // (its mines first)
    this.plan ||= this.make(); const g = this.plan[this.i]; if (!g) return null; this.tries++; return g;
  }
  // somebody who comes to every rattle: one is thrown, and the Fox lies down in sight of it
  bait() {
    const b = this.bot, f = b.f, S = b.sim; if (b.style !== 'fox' || f.lures < 1 || S.t < (this.baitT ?? this.t0 + 12)) return null; const p = [...this.lore.keys()].find(p => !p.dead && this.trusts(p, 'lure') === 'came'); if (!p) return null; this.baitT = S.t + 30;
    const c = { x: f.x, y: f.y, z: f.z }, q = this.stand(c, 200, 460, true); if (!q) return null; b.toss = true; return { ...q, face: c, creep: true, rest: 16, say: 'rattle', who: p };
  }
  // how often the Fox throws its rattle just so
  get tricks() { for (const p of this.lore.keys()) { const v = this.trusts(p, 'lure'); if (v) return v === 'came' ? 0.6 : 0.05; } return 0.35; }
  // it has arrived (met: or it has run into the person on the way): what it did is told after the round; and was anybody there?
  there(g, met = null) {
    const b = this.bot; if (g.told || (met && (met !== (g.who || this.who) || g.bomb))) return; g.told = true; if (this.plan?.[this.i] === g) this.i++; if (g.bomb) { b.lobT = 0; if (!b.bomb(g.bomb, 1, 5)) return; } const empty = !!g.test && !b.foe && !met; if (g.say && !(g.say === 'after' && !empty)) this.said.push({ p: g.who || this.who, k: 'used', v: g.say, a: g.about?.a ?? -1, d: g.about?.d || 0, gone: empty ? 1 : 0, by: b.style || '' });
    if (empty) this.said.push({ p: this.who, k: 'miss', v: 'wait', by: b.style || '' });
  }
  // out of sight: straight to where they always slip away to; the Brawler also runs after who always breaks away. (Not the Marksman: it stays where it is)
  cut(last) {
    const b = this.bot, S = b.sim, p = last?.o; if (!p || b.style === 'marksman' || S.t < (this.cutT ?? 0)) return null; const r = this.trusts(p, 'refuge'), d = r ? dist(r, last) : 0; if (r && d > 200 && d < 2600) { this.cutT = S.t + 15; return { x: r.x, y: r.y, z: r.z, rush: b.style === 'brawler', say: 'cut', about: r, who: p }; }
    if (b.style === 'brawler' && this.trusts(p, 'hurt') === 'away') { this.cutT = S.t + 15; return { x: last.x, y: last.y, z: last.z, rush: true }; } return null;
  }
  // how far off it fights this person: away from who likes it close, nearer to who likes it far
  gap(p) { if (this.bot.style === 'brawler' || this.bot.style === 'spider') return 1; const v = this.trusts(p, 'range'); return (v === 'close' ? 1.35 : v === 'far' ? 0.7 : 1) * (this.trusts(p, 'hurt') === 'closer' ? 1.2 : 1); }
  // who holds their ground gets a grenade sooner
  patience(p) { return this.trusts(p, 'hurt') === 'stand' ? 0.5 : 1.2; }
  // what it did with what it knew of this person, once
  tell(p) { const l = this.said.filter(o => o.p === p).map(({ p, ...o }) => o); this.said = this.said.filter(o => o.p !== p); return l; }
}
