// gjs -m tests/hunt.js [hunts] : bots against each other, thousands of seconds of play
import { open } from './load.js'; import * as R from '../js/rules.js'; import { Sim } from '../js/sim.js'; import { Bot } from '../js/bot.js';
const n = +(ARGV[0] || 12), t0 = Date.now(), { level: L, nav: N } = open(), wins = {}, by = {}; let time = 0, stuck = 0, bells = 0, searches = 0, wounds = 0, heals = 0, longest = 0, slowest = 0, met = 0;
for (let k = 0; k < n; k++) {
  const S = new Sim(L, N), a = S.add('A', N.starts()[k % 7]), b = S.add('B', S.farStart()), bots = [new Bot(S, a), new Bot(S, b)]; S.on(e => { if (e.t === 'bell') bells++; if (e.t === 'searched') searches++; if (e.t === 'hit' && e.wounded) wounds++; if (e.t === 'healed') heals++; if (e.t === 'dead') by[e.w] = (by[e.w] || 0) + 1; });
  let s = 0, m = bots.map(() => ({ x: 0, y: 0, t: 0 })); for (; s < 600 && !a.dead && !b.dead; s += 1 / 30) { const q = Date.now(); S.step(1 / 30, new Map(bots.map(o => [o.f, o.think(1 / 30)]))); slowest = Math.max(slowest, Date.now() - q); bots.forEach((o, i) => { const p = m[i]; if (Math.hypot(o.f.x - p.x, o.f.y - p.y) > 60) { p.x = o.f.x; p.y = o.f.y; p.t = s; } else if (s - p.t > 25) { stuck++; print('stood still 25 s', o.state, o.f.x | 0, o.f.y | 0, 'path', !!o.path, JSON.stringify(o.path?.[o.at]), o.f.busy?.k || ''); p.t = s; } if (!N.inside(o.f.x, o.f.y)) print('OUTSIDE'); }); }
  time += s; longest = Math.max(longest, s); if (!a.dead && !b.dead) met++;
}
print(`${n} hunts, ${time.toFixed(0)} s played in ${((Date.now() - t0) / 1000).toFixed(1)} s; mean ${(time / n).toFixed(0)} s, longest ${longest.toFixed(0)}; undecided ${met}; bells ${bells}; stood still ${stuck}; wounds ${wounds}, heals ${heals}, slowest step ${slowest} ms; killed by ${JSON.stringify(by)}`);
