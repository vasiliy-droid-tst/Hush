// gjs -m tests/level.js : does the level hang together?
import { open } from './load.js';
const t0 = Date.now(), { wad, level: L, nav: N } = open(); let bad = 0; const ok = (c, t) => { print((c ? 'ok   ' : 'BAD  ') + t); if (!c) bad++; };
print('read in', Date.now() - t0, 'ms; net', N.w, 'x', N.h, 'places', N.places.length);
const P = L.pieces(), area = p => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const own = new Map(); for (const l of L.lines) for (const [s, k] of [[l.front, 1], [l.back, -1]]) if (s) own.set(s, (own.get(s) || 0) + k * l.dx * (l.y1 + l.y2) / 2);
const a = P.reduce((s, p) => s + area(p.pts), 0), b = [...own.values()].reduce((s, v) => s + Math.abs(v), 0); ok(Math.abs(a / b - 1) < 0.01, 'floors cover the plan: ' + (a / b).toFixed(4));
ok(L.sides.every(s => [s.up, s.low, s.mid].every(t => t === '-' || wad.texture(t))), 'every wall picture is there');
ok(L.sectors.every(s => [s.fpic, s.cpic].every(t => t === 'F_SKY1' || wad.has(t))), 'every floor picture is there');
const S = N.starts(); print('on the round:', S.filter(s => N.home[N.cell(s[0], s[1])]).length, 'of', S.length, 'starting places (the rest are ledges to drop from)'); let far = 0;
for (const s of S) for (const t of S.filter(s => N.home[N.cell(s[0], s[1])])) { const p = N.path(s[0], s[1], t[0], t[1]); if (!p) { ok(false, 'no way ' + s + ' -> ' + t); } else far = Math.max(far, p.length * 32); } print('longest way about', far);
// a body thrown about for a long time never leaves the level
let out = 0; for (let k = 0; k < 60; k++) { const s = S[k % S.length], o = { x: s[0], y: s[1], z: L.sectorAt(s[0], s[1]).floor }; let a = Math.random() * 7; for (let i = 0; i < 1500; i++) { if (L.move(o, Math.cos(a) * 9, Math.sin(a) * 9, 56) && Math.random() < 0.3) a = Math.random() * 7; o.z = L.ground(o.x, o.y, o.z); if (!N.inside(o.x, o.y)) { out++; break; } if (i % 100 === 0) for (const d of L.doors) if (Math.random() < 0.2) L.moveDoor(d); L.tick(0.05, [{ ...o, tall: 56 }]); } }
ok(out === 0, 'nobody walked out of the level (' + out + ' of 60)');
print('doors', L.doors.size, 'lifts', L.lifts.size, 'rooms reached', new Set(N.places.map(i => N.sec[i]?.i)).size, 'of', L.sectors.length); print(bad ? bad + ' BAD' : 'ALL GOOD', Date.now() - t0, 'ms');
