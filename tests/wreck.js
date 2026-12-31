// a wreck beside a door must not lock it: a short press opens the door you look at, holding the key searches (gjs -m tests/wreck.js)
import { open } from './load.js'; import { Sim } from '../js/sim.js'; import * as R from '../js/rules.js';
let bad = 0; const ok = (c, t) => { print((c ? 'ok  ' : 'BAD ') + t); if (!c) bad++; };
for (const wreck of [false, true]) for (const [x, y, yaw, i] of [[1075, -300, Math.PI, 156], [-550, -1007, Math.PI, 162]]) {
  const { level: L, nav: N } = open(), S = new Sim(L, N), f = S.add('A', [x, y, yaw]), o = S.add('B', [x + 25, y, 0]), door = L.sectors[i]; f.yaw = yaw; f.x = x; f.y = y; f.z = o.z = L.sectorAt(x, y).floor; o.x = x + 25; o.y = y;
  if (wreck) { R.strike(o, 'body', 999); o.deadT = 2; o.dead = true; } else o.x += 300;
  const step = c => S.step ? S.step(1 / 60, new Map([[f, { yaw, ...c }]])) : S.tick(1 / 60, new Map([[f, { yaw, ...c }]]));
  step({ use: true, usePressed: true }); for (let k = 0; k < 90; k++) step({}); ok(door.ceil > door.floor + 40, `door ${i}, ${wreck ? 'wreck beside it' : 'nobody near'}: a short press opens it`);
  if (wreck) { for (let k = 0; k < 200 && !f.looting; k++) step({ use: true, usePressed: k === 0 }); ok(!!f.looting, `door ${i}: holding the key still searches the wreck`); }
}
print(bad ? bad + ' BAD' : 'ALL GOOD');
