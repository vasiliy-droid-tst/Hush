// gjs -m tests/limbs-online.js [delay in ms]: a guest shoots at the head it sees, of a host who runs, crouches and turns; late by the network. Does it count as a head?
import GLib from 'gi://GLib'; import { open } from './load.js'; import { Host, Guest, STEP } from '../js/online.js'; import { eyeOf } from '../js/sim.js'; import { mood, stride, stand, spot } from '../js/limbs.js'; import * as R from '../js/rules.js';
const lag = +(ARGV[0] || 60) / 1000, H = open(), G = open(), line = []; let now = 0, g; const post = (m, f) => line.push([now + lag, JSON.parse(JSON.stringify(m)), f]);
const host = new Host(H.level, H.nav, { send: m => post(m, q => g.message(q)), sendTo: (id, m) => post(m, q => g.message(q)) }, 'Ann', 'double'); host.hunters = 0; g = new Guest(G.level, G.nav, { send: m => post(m, q => host.message(1, q)) }); host.join(1, 'Ben'); host.start();
const seen = new WeakMap(), hits = []; let off = 0, n = 0, most = 0, shots = 0, heads = 0, any = 0; const look = f => { let m = seen.get(f); if (!m) seen.set(f, m = mood()); return m; };
let host0 = null, a0 = 0; for (let t = 0; t < 45; t += STEP) {
  now += STEP; for (let i = 0; i < line.length; i++) if (line[i][0] <= now) { const [, m, f] = line.splice(i--, 1)[0]; f(m); } const me = host.sim && [...host.players.values()][0].f; if (me) { me.hp = 100; me.dead = false; } a0 += STEP * 0.9 * Math.sin(t * 0.7);
  const k = Math.floor(t / 3) % 3; host.tick({ fwd: 1, side: Math.sin(t) > 0 ? 0.4 : -0.4, yaw: a0, pitch: 0.2 * Math.sin(t), run: k === 0, crouch: k === 1 });
  if (g.sim && g.ready) { g.tick({ fwd: 0, side: 0, yaw: 0, pitch: 0 }); g.show(STEP); const o = g.sim.fighters.find(f => f !== g.me); stride(look(o), o, STEP, false); if (t < 2 || Math.round(t / STEP) % 6) continue;
    const q = spot(stand(o, look(o), G.level, g.sim.t).body, 'head'), S = host.sim, who = [...host.players.values()][1].f, past = S.then({ see: g.clock - 0.1 }), was = past?.get(me); if (!was) continue; const p = spot(S.joints(was), 'head'), d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); if (Math.hypot(o.x - me.x, o.y - me.y) > 200) continue; off += d; most = Math.max(most, d); n++;
    // (from beside, 300 away, straight at the head seen by the guest)
    const x = q.x - Math.sin(o.yaw) * 300, y = q.y + Math.cos(o.yaw) * 300, z = q.z + 4, h = S.body(who, x, y, z, q.x - x, q.y - y, q.z - z, 1.3, false, past); shots++; if (h) any++; if (h?.zone === 'head') heads++; }
}
const good = n > 100 && heads > shots * 0.85; print(`${n} moments, delay ${lag * 1000} ms: the head as the guest sees it and as the host judges it lie ${(off / n).toFixed(1)} apart (at most ${most.toFixed(1)}; a head is 10 wide); shots at the head seen: ${heads} of ${shots} count as the head, ${any} hit`); print(good ? 'ALL GOOD' : 'BAD');
