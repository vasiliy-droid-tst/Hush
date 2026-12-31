// gjs -m tests/range.js : each gun by distance, aimed at the chest of somebody unhurt, in the open
import { open } from './load.js'; import * as R from '../js/rules.js'; import { Sim } from '../js/sim.js';
const { level: L, nav: N } = open(), S = new Sim(L, N), P = N.starts()[0]; L.cast = (x, y, z, tx, ty, tz) => ({ t: 1, x: tx, y: ty, z: tz, what: null });
for (const w of ARGV.length ? ARGV : ['shotgun', 'pistol']) for (const aim of [0, 1]) print(w, aim ? 'aimed   ' : 'from hip', [40, 90, 130, 200, 300, 450, 700].map(d => {
  let first = 0, all = 0, left = 0; const n = 300; for (let k = 0; k < n; k++) { S.fighters.length = S.blood.length = 0; const a = S.add('a', P), b = S.add('b', P); Object.assign(a, { yaw: 0, aim, weapon: w }); Object.assign(b, { x: a.x + d, y: a.y, z: a.z, yaw: Math.PI }); a.pitch = Math.atan2(42 - 34, d); let i = 0; while (!b.dead && i < 60) { a.cool = 0; a.mag[w] = 4; S.fire(a); for (let j = 0; j < 90 && S.bolts.length; j++) S.flying(1 / 60); if (++i === 1) { first += b.dead; left += b.hp; } } all += i; }
  return `${d}: ${(all / n).toFixed(1)} shots (first kills ${(first / n * 100).toFixed(0)}%, leaves ${(left / n).toFixed(0)})`; }).join('  '));
