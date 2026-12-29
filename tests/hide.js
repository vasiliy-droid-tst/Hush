// gjs -m tests/hide.js : how long a hunter needs to notice you, by light, distance and what you do
import { open } from './load.js'; import * as R from '../js/rules.js'; import { Sim } from '../js/sim.js'; import { Bot } from '../js/bot.js';
const { level: L, nav: N } = open(), s = L.sectorAt(640, -576), was = s.light, out = {};
for (const light of [240, 144, 80]) for (const d of [150, 300, 600]) for (const how of ['walk', 'crouch']) {
  let sum = 0; const n = 5; for (let k = 0; k < n; k++) { const S = new Sim(L, N), b = S.add('b', [640, -576, 0]), p = S.add('p', [640, -576, 0]), B = new Bot(S, b, { react: 0.62, eyes: 0.85, ears: 0.9 }); p.low = how === 'crouch' ? 1 : 0; p.gait = how; S.lightAt = () => light; L.sees = () => true; p.x = b.x + d; p.y = b.y; let t = 0; for (; t < 30 && !B.foe; t += 0.1) { B.eyes(0.1); } sum += t; }
  out[light] ??= {}; out[light][d + ' ' + how] = sum / n >= 29.9 ? 'never' : (sum / n).toFixed(1) + ' s';
}
for (const l in out) print('light', l, JSON.stringify(out[l]));
