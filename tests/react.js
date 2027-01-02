// gjs -m tests/react.js : how soon a computer player notices somebody and fires. In plain view at once; who crouches in the dark is safe for long; guards of the missions are slower
import { open } from './load.js'; import { Sim } from '../js/sim.js'; import { Bot } from '../js/bot.js'; import * as R from '../js/rules.js'; import { member } from '../js/crew.js';
let bad = 0; const ok = (c, t) => { print((c ? 'ok   ' : 'BAD  ') + t); if (!c) bad++; }, { level: L, nav: N } = open(); L.sees = () => true;
function once(light, d, how, k, post) {
  const S = new Sim(L, N), b = S.add('b', [640, -576, 0]), p = S.add('p', [640, -576, 0]); R.equip(b, { sidearm: 'pistol', main: 'rifle' }); const B = new Bot(S, b, k); if (post) B.post = { x: b.x, y: b.y, z: b.z, far: 100 }; B.state = 'patrol'; p.low = how === 'crouch' ? 1 : 0; p.gait = how; S.lightAt = () => light; let seen = 0, shot = 0; S.on(e => { if (e.t === 'fire' && e.f === b) shot ||= S.t; });
  for (let i = 0; i < 60 * 20 && !shot; i++) { Object.assign(p, { x: b.x + d, y: b.y, z: b.z, hp: 100, dead: false, gait: how, low: how === 'crouch' ? 1 : 0 }); if (!seen) { b.yaw = 0; B.look = 0; } const c = B.think(1 / 60); if (!seen && B.foe) seen = S.t; S.step(1 / 60, new Map([[b, c]])); } return [seen || 20, shot || 20];
}
const mid = (...a) => { const l = Array.from({ length: 9 }, () => once(...a)); return [0, 1].map(i => l.map(q => q[i]).sort((x, y) => x - y)[4]); }, t = v => v.map(x => x.toFixed(1) + ' s').join(', fires ');
const K = l => member({ skill: l, each: [] }, 0).skill, reg = K('regular');
for (const [light, d] of [[240, 300], [150, 700], [150, 1300]]) { const q = mid(light, d, 'walk', reg); ok(q[0] < 0.7 && q[1] < 1.8, `light ${light}, ${Math.round(d / 32)} m, walking: noticed after ${t(q)}`); }
{ const q = mid(70, 400, 'crouch', reg); ok(q[0] > 4, `in the dark, 12 m, crouching: noticed after ${t(q)}`); }
{ const a = mid(200, 600, 'walk', reg)[0], g = mid(200, 600, 'walk', reg, true)[0]; ok(g > a + 0.3, `a guard at its post needs ${g.toFixed(1)} s where a contestant needs ${a.toFixed(1)} s`); }
{ const l = ['recruit', 'regular', 'veteran', 'elite'].map(k => mid(200, 500, 'walk', K(k))[1]); ok(l[0] > l[1] && l[1] > l[3], `first shot by skill, 16 m: ${l.map(x => x.toFixed(2)).join(', ')} s`); }
print(bad ? `${bad} BAD` : 'ALL GOOD');
