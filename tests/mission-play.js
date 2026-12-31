// gjs -m tests/mission-play.js [tries] [sneak | walk] [force=0.5 hp=50 …: other GUARD numbers]: the computer plays the mission, walking (or creeping) to the key and then to the exit, fighting whoever it meets: can it be won, how long does it take?
import { open } from './load.js'; import * as R from '../js/rules.js'; import { Sim } from '../js/sim.js'; import { Bot } from '../js/bot.js'; import { Mission, startOf, GUARD } from '../js/mission.js'; import { resetLevel } from '../js/online.js';
const { level: L, nav: N } = open('e1m1', 'E1M1'), n = +(ARGV[0] || 20), sneak = ARGV[1] === 'sneak', STEP = 1 / 30, exit = L.lines.find(l => l.sp === 11); for (const a of ARGV.slice(2)) { const [k, v] = a.split('='); GUARD[k] = +v; } let won = 0, time = 0, down = 0, seen = 0, lost = 0, still = 0, slow = 0; const by = {};
for (let k = 0; k < n; k++) {
  resetLevel(L); const S = new Sim(L, N), me = R.equip(S.add('You', startOf(L)), R.anySet()), M = new Mission(S, me), P = new Bot(S, me), key = M.items.find(o => o.key); let t = 0; const goal = () => M.left.length ? [key.x, key.y, key.z] : [(exit.x1 + exit.x2) / 2 + exit.dy / exit.len * 28, (exit.y1 + exit.y2) / 2 - exit.dx / exit.len * 28, exit.front.floor]; S.on(e => { if (e.t === 'dead' && e.f === me) by[e.w] = (by[e.w] || 0) + 1; });
  for (; t < 600 && !me.dead && !M.done; t += STEP) {
    const g = goal(); if (P.state === 'patrol' && !P.path && P.wait < 1.5) { P.order = { do: sneak ? 'sneak' : 'walk', x: g[0], y: g[1], z: g[2] }; P.wait = 0; }
    if (!M.left.length && Math.hypot(me.x - g[0], me.y - g[1]) < 40) { me.yaw = Math.atan2(-exit.dx * 0 + (exit.y1 + exit.y2) / 2 - me.y, (exit.x1 + exit.x2) / 2 - me.x); S.open(me); }
    const q = Date.now(), c = new Map([[me, P.think(STEP)]]); for (const b of M.bots) c.set(b.f, b.think(STEP)); S.step(STEP, c); slow = Math.max(slow, Date.now() - q); }
  if (M.done) { won++; time += t; } else if (me.dead) lost++; else still++; down += M.down; seen += M.seen;
}
print(`${ARGV.slice(2).join(' ')} ${n} tries${sneak ? ', creeping' : ''}: won ${won}, killed ${lost}, not finished in ten minutes ${still}; a win takes ${(time / (won || 1)).toFixed(0)} s; guards down ${(down / n).toFixed(1)}, noticed by ${(seen / n).toFixed(1)}; slowest step ${slow} ms; killed by ${JSON.stringify(by)}`); print(won > n * 0.1 && !still ? 'ALL GOOD' : 'BAD');
