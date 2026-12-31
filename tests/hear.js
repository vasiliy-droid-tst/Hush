// gjs -m tests/hear.js : a sound is followed once for everybody (nav.js `sound`). Is it heard as if each ear had searched for itself?
import { open } from './load.js'; import { MAPS } from '../js/maps.js'; import { Nav, SHUT } from '../js/nav.js';
let bad = 0; const ok = (b, s) => { print((b ? 'ok  ' : 'BAD ') + s); if (!b) bad++; }, R = n => Math.random() * n;
// the slow way: from the ear, for one listener
function slow(N, sx, sy, ex, ey, far) {
  const a = N.cell(ex, ey, N.air), b = N.cell(sx, sy, N.air); if (a < 0 || b < 0) return null; N.spread(a, N.wind, { far, doors: SHUT }); const d = N.dist[b]; if (d > 1e8) return null;
  const c = [b]; for (let i = N.from[b]; i >= 0; i = N.from[i]) c.push(i); let p = [sx, sy]; if (!N.clear(ex, ey, sx, sy)) for (let k = 1; k < c.length; k += 2) { const q = N.at(c[k]); if (N.clear(ex, ey, ...q)) { p = q; break; } p = q; }
  return { d: Math.max(d, Math.hypot(sx - ex, sy - ey)), x: p[0], y: p[1], open: p[0] === sx && p[1] === sy };
}
for (const m of MAPS) {
  const { level: L, nav: N } = open(m.id, m.lump), A = [...N.air.keys()].filter(i => N.air[i]), spot = () => { const [x, y] = N.at(A[R(A.length) | 0]); return [x + R(24) - 12, y + R(24) - 12]; };
  let n = 0, heard = 0, wrong = 0, open_ = 0, turned = 0, much = 0, worst = 0;
  for (let s = 0; s < 60; s++) {
    if (s % 3 === 0) for (const D of N.doors) D.ceil = Math.random() < 0.5 ? D.floor : D.openTo ?? D.ceil;       // doors open and close
    const loud = [160, 700, 1500, 3000][s % 4], far = Nav.far(loud), S = s % 5 === 4 && N.last ? N.last : (N.last = spot());       // (now and then the same place again, after the doors have changed)
    for (let k = 0; k < 9; k++) {
      const E = spot(), q = N.hear(...S, ...E, far), w = slow(N, ...S, ...E, far); n++; const a = q && q.d <= far, b = w && w.d <= far; if (!a && !b) continue; heard++;
      if (!a !== !b) { if (Math.abs((q || w).d - far) > 1e-6) wrong++; continue; } worst = Math.max(worst, Math.abs(q.d - w.d)); if (q.open !== w.open) open_++;
      let t = Math.abs(Math.atan2(q.y - E[1], q.x - E[0]) - Math.atan2(w.y - E[1], w.x - E[0])); t = Math.min(t, 2 * Math.PI - t); if (t > 0.01) turned++; if (t > 0.6) much++;
    }
  }
  ok(!wrong && worst < 1e-6 && !open_, `${m.name}: ${heard} of ${n} heard, the way equally long for all (${wrong} wrong, largest difference ${worst.toExponential(0)}), ${open_} in the open or not`);
  ok(much / heard < 0.05, `   from another side: ${turned} a little (two ways equally long), ${much} by more than 35 degrees`);
}
print(bad ? `${bad} BAD` : 'ALL GOOD');
