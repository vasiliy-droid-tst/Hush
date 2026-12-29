// gjs -m tests/rules.js : the user's rules, one by one
import { open } from './load.js'; import * as R from '../js/rules.js'; import { Sim } from '../js/sim.js';
let bad = 0; const ok = (c, t) => { print((c ? 'ok   ' : 'BAD  ') + t); if (!c) bad++; };
const { level: L, nav: N } = open(), S = new Sim(L, N), dt = 1 / 60, run = (f, c, s) => { for (let i = 0; i < s * 60; i++) S.step(dt, new Map([[f, typeof c === 'function' ? c(i) : c]])); };
let ev = []; S.on(e => ev.push(e));
// how many hits it takes
const hits = (zone, dmg, low = 0) => { const f = R.newFighter(1); f.low = low; let n = 0; while (!f.dead) { R.strike(f, zone, dmg); n++; } return n; };
ok([3, 4].includes(hits('body', R.WEAPONS.pistol.dmg)), 'pistol to the body kills in 3-4: ' + hits('body', R.WEAPONS.pistol.dmg)); ok(hits('head', R.WEAPONS.pistol.dmg) === 2, 'pistol to the head kills in 2');
{ const f = R.newFighter(1); R.strike(f, 'body', 17 * 9); ok(f.dead, 'a full shotgun blast kills somebody standing'); const g = R.newFighter(1); g.low = 1; R.strike(g, 'body', 17 * 9); ok(!g.dead, 'crouching survives it (' + g.hp.toFixed(0) + ' left)'); }
{ const f = R.newFighter(1), g = R.newFighter(2); f.armour = g.armour = 0; g.low = 1; R.strike(f, 'body', 30); R.strike(g, 'body', 30); ok(Math.abs((100 - g.hp) / (100 - f.hp) - 2 / 3) < 0.01, 'crouching takes a third less'); f.hp = g.hp = 100; R.strike(f, 'head', 20); R.strike(g, 'head', 20); ok(f.hp === g.hp, 'but not to the head'); ok(f.daze === 5, 'a blow to the head blurs for 5 s'); }
{ const f = R.newFighter(1); R.strike(f, 'legL', 34); ok(R.pace(f, 'walk') < R.MOVE.walk && R.canRun(f), 'one leg: slower'); R.strike(f, 'legR', 34); ok(!R.canRun(f), 'both legs: no running'); R.strike(f, 'armR', 30); ok(R.slow(f) === 1.5, 'arm: half as long again'); f.hp = 50; R.treat(f, 'limbs'); ok(R.canRun(f) && R.slow(f) === 1 && f.hp === 50 && f.medkits === 0, 'medkit on arms and legs heals no health'); }
// stamina
const place = N.starts()[0], f = S.add('one', place); let secs = 0; { const seen = []; run(f, i => { if (f.gait === 'run') secs += dt; if (f.winded) seen.push(1); return { fwd: 1, run: true, yaw: i / 40 }; }, 9); ok(secs > 5 && secs < 7.5, 'runs ' + secs.toFixed(1) + ' s on a full ring'); ok(seen.length && ev.some(e => e.kind === 'breath'), 'then pants aloud'); }
run(f, {}, 12); ok(f.stamina > 95, 'rests again');
// noise
const loud = c => { ev = []; run(f, i => ({ ...c, yaw: i / 40 }), 2); return Math.max(0, ...ev.filter(e => e.kind === 'step').map(e => e.loud)); }; const a = loud({ fwd: 1, crouch: true }), b = loud({ fwd: 1 }), c = loud({ fwd: 1, run: true }); ok(a === 0 && b < c && c >= b * 3, `crouch ${a} < walk ${b} < run ${c}`);
// peeking
const spots = []; for (const i of N.places) { const [x, y] = N.at(i); f.x = x; f.y = y; f.z = L.sectorAt(x, y).floor; f.low = 0; for (let k = 0; k < 8; k++) { f.yaw = k * Math.PI / 4; for (const w of [-1, 1]) { const p = S.corner(f, w); if (p) spots.push([x, y, f.yaw, w, p]); } } }
ok(spots.length > 200, 'corners to peek round: ' + spots.length + ' of ' + N.places.length * 16 + ' stances'); ok(spots.every(s => N.inside(s[4].x, s[4].y) && L.cast(s[0], s[1], 60 + L.sectorAt(s[0], s[1]).floor - 15, s[4].x, s[4].y, 60 + L.sectorAt(s[0], s[1]).floor - 15).what === null), 'never through a wall');
{ const s = spots[50]; Object.assign(f, { x: s[0], y: s[1], yaw: s[2], z: L.sectorAt(s[0], s[1]).floor, vx: 0, vy: 0, cool: 0, busy: null }); const shots = f.shots, at = [f.x, f.y]; run(f, i => ({ yaw: s[2], lean: s[3], fwd: 1, firePressed: true }), 1); ok(f.lean > 0.9 && f.shots === shots && Math.hypot(f.x - at[0], f.y - at[1]) < 1, 'peeking: no step, no shot, the body stays'); }
// two of them, a body, a search
Object.assign(f, R.newFighter(f.id), { x: place[0], y: place[1], yaw: Math.PI / 2, z: L.sectorAt(place[0], place[1]).floor }); const g = S.add('two', place); g.x = f.x; g.y = f.y + 110; g.yaw = -Math.PI / 2; g.bullets = 3; const both = (cf, s) => { for (let i = 0; i < s * 60; i++) S.step(dt, new Map([[f, typeof cf === 'function' ? cf(i) : cf]])); };
both(i => ({ yaw: Math.PI / 2, pitch: 0.12, firePressed: i % 70 === 0 }), 3); ok(g.dead && f.kills === 1, 'shotgun at 110: down after ' + f.shots + ' shots, by the ' + (ev.filter(e => e.t === 'dead').pop()?.w));
both(i => ({ yaw: Math.PI / 2, fwd: Math.hypot(g.x - f.x, g.y - f.y) > 40 ? 1 : 0 }), 2); const B = f.bullets; both({ yaw: Math.PI / 2, use: true }, 2.5); ok(!f.looting, 'searching takes time'); both({ yaw: Math.PI / 2, use: true }, 1); ok(f.looting === g, 'then the pockets are open'); both({ yaw: Math.PI / 2, take: 'bullets' }, dt); ok(f.bullets === B + 13 && R.has(g, 'bullets') === 0, 'takes the 13 bullets that were left'); both({ yaw: Math.PI / 2, take: 'all' }, dt); ok(f.medkits === 2 && f.lures === 2, 'and the rest');
// from behind
const h = S.add('three', place); Object.assign(f, { x: place[0], y: place[1], yaw: Math.PI / 2, weapon: 'fist', busy: null, looting: null, cool: 0 }); h.x = f.x; h.y = f.y + 40; h.yaw = Math.PI / 2; both(i => ({ yaw: Math.PI / 2, firePressed: i === 1 }), 0.2); ok(h.dead, 'a fist from behind kills');
print(bad ? bad + ' BAD' : 'ALL GOOD');
