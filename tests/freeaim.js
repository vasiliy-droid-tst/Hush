// free aim: first the gun moves inside its box, then the view turns; the aim itself never jumps (gjs -m tests/freeaim.js)
import { FreeAim, BOX } from '../js/freeaim.js'; let bad = 0; const ok = (c, t) => { print((c ? 'ok   ' : 'BAD  ') + t); if (!c) bad++; }, near = (a, b) => Math.abs(a - b) < 1e-9;
const f = new FreeAim(); let yaw = 0; const mv = d => { yaw += d; f.move(d, 0); }, eye = () => yaw - f.x;
f.step(0.016, 0, false); mv(0.05); ok(near(eye(), 0.05), 'gun down: the view turns at once');
f.step(0.016, 1, true); mv(0.08); ok(near(eye(), 0.05) && near(yaw, 0.13), 'gun up: the aim moves, the view stays'); mv(0.05); ok(near(f.x, BOX.x) && near(eye(), 0.08), 'past the edge the view turns by the rest');
mv(-0.15); ok(near(eye(), 0.08) && near(f.x, -0.05), 'back again: first across the box'); const e = eye(), y = yaw; f.step(0.016, 0.5, true); ok(yaw === y && eye() === e, 'a box half open moves nothing by itself');
let most = 0; for (let i = 0; i < 150; i++) { const was = eye(), [a] = f.step(1 / 60, 0.5, false); yaw += a; most = Math.max(most, Math.abs(eye() - was)); } ok(most < 1e-9 && f.x === 0, 'let go: the gun drifts back to the middle, the picture stands still');
f.on = false; f.step(0.016, 1, true); const b = eye(); mv(0.03); ok(near(eye() - b, 0.03), 'switched off in the menu: the view always turns'); print(bad ? bad + ' BAD' : 'ALL GOOD');
