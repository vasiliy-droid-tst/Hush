// gjs -m tests/acid.js : pits of acid with no way back burn; water, and acid one can walk out of, do not
import { open } from './load.js'; import { MAPS } from '../js/maps.js'; import { Sim } from '../js/sim.js'; import { Bot } from '../js/bot.js'; import * as R from '../js/rules.js';
let bad = 0; const ok = (c, t) => { print(c ? 'ok  ' : 'BAD ', t); if (!c) bad++; }, dt = 1 / 60, has = [];
for (const m of MAPS.filter(m => !ARGV[0] || m.id === ARGV[0])) {
  const { level: L, nav: N } = open(m.id, m.lump), P = new Set(N.places), seen = new Set(N.places), q = [...N.places]; for (let k = 0; k < q.length; k++) for (let j = 0; j < 8; j++) { const n = N.walk[q[k] * 8 + j]; if (n >= 0 && !seen.has(n)) { seen.add(n); q.push(n); } }
  const pit = [...seen].filter(i => !P.has(i) && i < N.N), S0 = new Sim(L, N); if (!pit.length) continue; let burnt = 0, safe = 0, bots = 0; const some = Array.from({ length: 6 }, (_, k) => pit[(k + 0.5) / 6 * pit.length | 0]);
  for (const i of some) { const S = new Sim(L, N), f = S.add('A', [...N.at(i).slice(0, 2), 0]), acid = S.acid.has(L.sectorAt(f.x, f.y)); let dead = null; S.on(e => { if (e.t === 'dead') dead = e; }); let t = 0; for (; t < 20 && !f.dead; t += dt) S.step(dt, new Map([[f, {}]])); if (f.dead) { burnt++; ok(acid && dead?.w === 'acid' && R.fell(dead, true) === 'the acid' && t > 2 && f.kills === 0, `${m.id}: burnt in ${t.toFixed(1)} s`); } else { safe++; ok(!acid && f.hp === 100, `${m.id}: safe ground in the pit`); }
    if (!acid) { const S = new Sim(L, N), b = S.add('B', [...N.at(i).slice(0, 2), 0]), o = S.add('O', S.farStart()), B = new Bot(S, b); for (let t = 0; t < 60 && !P.has(N.cell(b.x, b.y)); t += dt) S.step(dt, new Map([[b, B.think(dt)], [o, {}]])); if (P.has(N.cell(b.x, b.y))) bots++; } }
  has.push(`${m.id}: ${pit.length} m2, ${burnt} burnt, ${safe} safe, hunters out by themselves ${bots}/${safe}`);
}
print(has.join('\n')); print(bad ? bad + ' BAD' : 'ALL GOOD');
