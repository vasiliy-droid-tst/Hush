// The robots and what they carry, built from simple hard-edged pieces (see shape.js). Every weapon points along x with its
// grip at 0; joints: 0 the weapon itself, 1 and 2 its moving parts, 3 the flash at the muzzle. (No screen needed.)
import { Shape, all, tr, rx, ry, rz, sc, limb } from './shape.js';
import { HAND, FORE } from './hands.js'; import { rifle as newRifle, RIFLES, arc as bend, ring as hoop } from './rifle.js';
const T = Math.PI / 2, STEEL = [0.2, 0.205, 0.215, 0.65], DARK = [0.095, 0.1, 0.11, 0.45], BLACK = [0.05, 0.05, 0.06, 0.25], RUBBER = [0.075, 0.075, 0.08, 0.12], BRIGHT = [0.32, 0.32, 0.33, 0.7], RED = [0.55, 0.07, 0.05, 0.4], YELLOW = [0.72, 0.46, 0.05, 0.35], CYAN = [0.25, 0.6, 1, 0.5, 1], HOLE = [0.01, 0.01, 0.012, 0];

const flash = (s, x, z, k = 1, c = [1, 0.62, 0.2, 0, 1]) => { s.on(3); for (let i = 0; i < 5; i++) { s.paint(i ? c : [1, 0.95, 0.75, 0, 1]).put(tr(x, 0, z), rx(i * 1.257), ry(i ? -0.75 : 0), sc(k)).turn([[0, 0], [1.2, i ? 0.8 : 1.3], [i ? 5 : 8, 0]], 5); } };
// one family of weapons, of our own design: dull, worn armour shells over a dark core, open rails instead of barrels, and power lines
// in each weapon's own colour (they dim as it empties: main.js)
const CORE = [0.06, 0.062, 0.068, 0.27], ORANGE = [0.72, 0.25, 0.04, 0.3, 1], ROSE = [0.68, 0.06, 0.1, 0.3, 1], LIME = [0.26, 0.55, 0.1, 0.3, 1], GOLD = [0.68, 0.46, 0.07, 0.3, 1], ICE = [0.12, 0.42, 0.6, 0.3, 1], MINT = [0.08, 0.5, 0.33, 0.3, 1], BONE = [0.62, 0.55, 0.4, 0.3, 1], VIOLET = [0.36, 0.18, 0.66, 0.3, 1];
// the shells: each weapon in a dull service paint of its own
let CERAM = [0.17, 0.175, 0.18, 0.42]; const COAT = { pistol: [0.15, 0.165, 0.185, 0.42], shotgun: [0.075, 0.078, 0.082, 0.45], double: [0.175, 0.13, 0.12, 0.42], chain: [0.14, 0.16, 0.115, 0.42], rocket: [0.19, 0.18, 0.13, 0.42], plasma: [0.15, 0.145, 0.17, 0.42], saw: [0.2, 0.15, 0.1, 0.42], smg: [0.082, 0.087, 0.09, 0.42], rifle: [0.125, 0.128, 0.135, 0.42], launcher: [0.085, 0.086, 0.088, 0.45], sniper: [0.07, 0.073, 0.08, 0.45], revolver: [0.215, 0.215, 0.22, 0.285] }, FROST = [0.36, 0.45, 0.56, 0.3, 1], EMBER = [0.78, 0.2, 0.03, 0.3, 1], CARVED = [0.017, 0.017, 0.019, 0.12], JET = [0.036, 0.037, 0.041, 0.36];
const both = (s, y, f) => { for (const k of [-1, 1]) f(k * y, k); };
const grip = (s, c) => { s.put(ry(0.28)).paint(CORE).plate([[-1.2, 0.6], [1.3, 0.6], [0.9, -1], [1.25, -2.4], [0.9, -4], [-1.3, -4], [-1.6, -2]], 1.5, 0.35); s.paint(CERAM).plate([[-1.35, 0.4], [-0.7, 0.4], [-1.1, -3.9], [-1.95, -3.9], [-2.1, -2]], 1.2, 0.25); s.paint(c).box(-0.1, 0.76, -1.6, 0.22, 0.06, 2.6, 0).box(-0.1, -0.76, -1.6, 0.22, 0.06, 2.6, 0); s.put(); };
const guard = s => { s.paint(CORE).put().plate([[1.1, 0.4], [1.5, -1.1], [3.4, -1.1], [4.6, 0.4], [4, 0.4], [3.1, -0.6], [1.9, -0.6], [1.6, 0.4]], 0.6, 0.1); s.paint(BRIGHT).put(tr(2, 0, 0.1), ry(0.3)).box(0, 0, -0.1, 0.25, 0.35, 0.8, 0.08); s.put(); };
// the little display at the back, towards your eye
const dial = (s, x, y, z, c) => { s.put(tr(x, y, z), ry(-0.6)).paint(CORE).box(0, 0, 0, 0.35, 1.5, 1.1, 0.1); s.paint(c); for (let i = 0; i < 4; i++) s.box(-0.2, -0.48 + i * 0.32, 0, 0.06, 0.2, 0.7, 0); s.put(); };
const coils = (s, x0, n, step, r, z, c) => { for (let i = 0; i < n; i++) { s.put(tr(x0 + i * step, 0, z)).paint(CORE).turn([[0, r * 0.6], [0, r], [step * 0.34, r], [step * 0.34, r * 0.6]], 8); } s.paint(c).put(tr(0, 0, z)).rod(x0 - 0.4, x0 + n * step - 0.3, r * 0.5, 8); s.put(); };

const GUNS = {
  pistol(s) {      // a short coil gun: the shell on top jumps back
    grip(s, ICE); guard(s); s.paint(CORE).plate([[-1.6, 0.2], [-2, 1.5], [8.2, 1.5], [9, 0.9], [7.6, 0.1], [4.2, 0.1], [3.8, 0.4], [-0.6, 0.4]], 1.4, 0.25); s.paint(ICE); both(s, 0.72, y => s.box(5.6, y, 0.75, 2.6, 0.06, 0.2, 0)); coils(s, 3.6, 5, 1.05, 0.62, 2.2, ICE);
    s.on(1).put().paint(CERAM).plate([[-2.6, 1.6], [-3, 2.4], [-1.8, 3.3], [2.6, 3.3], [3.6, 2.5], [3.6, 1.6]], 1.9, 0.35); both(s, 0.82, y => s.plate([[3.2, 1.6], [3.2, 2.2], [8.6, 2.2], [9.3, 1.6]], 0.35, 0.1, y)); s.paint(CERAM).plate([[3, 3.25], [3.4, 2.85], [8.4, 2.85], [9, 3.05], [8.2, 3.3]], 1.1, 0.12); s.paint(CORE).box(-0.2, 0, 3.3, 2.6, 0.8, 0.2, 0.05); dial(s, -2.75, 0, 2.7, ICE);
    s.on(2).put(ry(0.28)).paint(CORE).box(-0.1, 0, -2.4, 1.4, 0.9, 4.2, 0.12).paint(ICE).box(-0.1, 0, -4.55, 1.7, 1.1, 0.28, 0.08); flash(s, 9.4, 2.2, 0.75, [0.4, 0.75, 1, 0, 1]);
  },
  shotgun(s) {     // the scattergun: a pump gun with a stock and a sliding handguard in black, a long barrel with a pierced rib, the tube with the shells below it
    guard(s); s.put().paint(JET).plate([[-1.4, 2.7], [-3.2, 1.9], [-5.2, 0.9], [-6.6, 0.75], [-7.6, 0.95], [-15, 0], [-15.5, -6], [-9.8, -4.1], [-7.4, -3.5], [-6, -4.3], [-5.2, -4.2], [-3.9, -2], [-2.6, -0.4], [-1.4, 0.1]], 2, 0.6); s.paint(RUBBER).plate([[-14.8, 0.15], [-15.7, 0], [-16.2, -6.2], [-15.3, -6.1]], 2.05, 0.2);
    // the cut pattern where the hand lies
    both(s, 0.99, y => { s.paint(CARVED).plate([[-2.6, 1.2], [-4.6, 0.3], [-6.4, -2.4], [-5.6, -3.5], [-4.2, -1.6], [-2.6, 0.2]], 0.08, 0.02, y); });
    // the body: black, its back rounded down to the stock
    s.paint(CERAM).plate([[-1.7, 0.1], [-1.9, 2.3], [-1.1, 2.95], [0.4, 3.4], [2, 3.6], [8, 3.6], [8, 0], [5.4, -0.3], [1, -0.3]], 2.3, 0.45); s.paint(ORANGE); both(s, 1.16, y => s.box(1.8, y, 1, 4.6, 0.06, 0.18, 0)); s.paint(HOLE).box(4.6, 0, -0.3, 2.6, 1.1, 0.08, 0).box(5.2, -1.12, 2.7, 4, 0.1, 0.95, 0.02); s.paint(STEEL).box(5.2, -1.15, 2.7, 3.6, 0.1, 0.7, 0.03); dial(s, 6.7, 0, 4, ORANGE);
    // barrel, rib with its windows and a bead of light at the end
    s.paint(CORE).put(tr(0, 0, 2.5)).turn([[7.6, 0.6], [7.6, 1], [10, 0.95], [10.6, 0.78], [10.6, 0.6]], 16).pipe(8, 30, 0.74, 0.52, 16).turn([[28.8, 0.74], [28.8, 0.84], [30, 0.84], [30.1, 0.6]], 16); s.put().plate([[8, 3.3], [8, 3.75], [10.4, 3.95], [30, 3.95], [30, 3.72], [10.8, 3.72], [10.4, 3.3]], 0.72, 0.05); for (let i = 0; i < 9; i++) s.box(11.8 + i * 2.2, 0, 3.45, 0.5, 0.5, 0.6, 0); s.paint(ORANGE).box(20.4, 0, 3.28, 18, 0.2, 0.1, 0).ball(29.6, 0, 4.08, 0.2, 8);
    // the tube with the shells, its collar and clamp
    s.paint(CORE).put(tr(0, 0, 0.95)).rod(7.6, 24, 0.66, 14, 0.12); s.paint(STEEL).turn([[20.2, 0.6], [20.2, 0.82], [21.6, 0.82], [21.6, 0.6]], 14); s.paint(CORE).put().box(21, 0, 1.75, 0.9, 0.7, 1.2, 0.1); s.paint(ORANGE).put(tr(0, 0, 0.95)).turn([[23.2, 0.6], [23.2, 0.7], [23.5, 0.7], [23.5, 0.6]], 14); s.put();
    // the handguard that slides
    s.on(1).put().paint(JET).plate([[11.4, -0.1], [11.4, 1.9], [15.4, 1.9], [15.8, 2.3], [18.4, 2.2], [19.4, 1.7], [19.4, 0.2], [18.6, -0.3], [12, -0.4]], 2.5, 0.6); s.paint(CARVED); both(s, 1.24, y => s.plate([[12.4, 0.2], [13.2, 1.4], [18.2, 1.4], [17.6, 0.2]], 0.08, 0.02, y)); s.paint(JET); both(s, 1.29, y => { for (let i = 0; i < 4; i++) s.box(15.3, y, 0.42 + i * 0.25, 4.4, 0.04, 0.07, 0); }); s.paint(CORE).put(tr(0, 0, 0.95)).turn([[19.2, 0.6], [19.2, 0.95], [19.9, 0.9], [19.9, 0.6]], 14); flash(s, 30, 2.5, 1.3);
  },
  double(s) {      // the twin: two square throats that tip open for fresh charges
    grip(s, ROSE); guard(s); s.paint(CORE).plate([[-1, 1.6], [-8.6, 1.2], [-10.4, 0.4], [-10.8, -3.2], [-9.6, -3.4], [-8.4, -0.6], [-1, 0.1]], 1.5, 0.35); s.paint(CERAM).plate([[-8.6, 1.7], [-10.8, 1.1], [-11.5, -3.4], [-10.5, -3.6], [-9.6, 0.2]], 2, 0.35);
    s.paint(CORE).plate([[-1.6, 0.1], [-1.8, 2], [2.8, 2], [2.8, 1.2], [5.8, 1], [5.8, 0], [4, -0.3]], 2.6, 0.35); s.paint(CERAM).plate([[-2.4, 1.6], [-2.7, 2.7], [-1.2, 3.7], [2.4, 3.7], [2.8, 3.1], [2.8, 1.7]], 3.3, 0.55); s.paint(ROSE); both(s, 1.66, y => s.plate([[-0.8, 2.2], [0.2, 3.1], [1.8, 3.1], [1.8, 2.8], [0.4, 2.8], [-0.4, 2]], 0.08, 0.01, y)); dial(s, -2.4, 0, 3.2, ROSE);
    s.on(1).put(); both(s, 0.98, y => { s.paint(CORE).box(9.6, y, 2.3, 12.8, 1.7, 1.8, 0.35); s.paint(CERAM).box(15.6, y, 2.3, 3, 1.9, 2.1, 0.45); s.paint(HOLE).box(17.08, y, 2.3, 0.1, 1.2, 1.3, 0.02).box(3.18, y, 2.3, 0.08, 1.2, 1.3, 0.02); s.paint(ROSE).box(17.15, y, 2.3, 0.06, 0.8, 0.18, 0); }); s.paint(CERAM).plate([[4.4, 3.2], [5.4, 3.75], [11.6, 3.75], [13, 3.2]], 2.2, 0.3).plate([[5.4, 1.4], [6, 0.3], [11.8, 0.3], [13, 1.4]], 2.7, 0.45); s.paint(ROSE).box(8.6, 0, 3.78, 4.6, 0.3, 0.1, 0); both(s, 1.86, y => s.box(9, y, 2.3, 7, 0.06, 0.24, 0));
    s.on(2); both(s, 0.98, y => { s.paint(ROSE).put(tr(0, y, 2.3)).rod(3.2, 5.4, 0.55, 6, 0.05); s.paint(CORE).rod(2.8, 3.3, 0.66, 6, 0.05); }); flash(s, 17.6, 2.3, 1.5, [1, 0.45, 0.3, 0, 1]);
  },
  chain(s) {       // the rotary gun: three pairs of rails turning round a glowing core
    s.put(tr(-1, 0, 0)); grip(s, LIME); guard(s); s.paint(CORE).plate([[-5, 3.6], [-5.6, 0.8], [-4, 0], [4.6, 0], [6.2, 1], [6.2, 4.4], [4.6, 5], [-3.4, 5]], 3.6, 0.6); both(s, 1.95, y => { s.paint(CERAM).plate([[-6, 3], [-6.4, 1.4], [-4.6, 0.4], [-1, 1.2], [4.6, 0.7], [6, 1.8], [5.8, 4.2], [4.2, 5.1], [-4, 5.1]], 0.9, 0.3, y); s.paint(LIME).plate([[-3.6, 2.3], [0.4, 2.7], [4, 2.3], [4, 2], [0.4, 2.35], [-3.6, 2]], 0.1, 0.01, y * 1.24); });
    s.paint(CERAM).turn([[5.6, 0], [5.6, 2.4], [6.4, 2.7], [7, 2.2], [7, 0]].map(([x, r]) => [x, r]), 6); s.put().paint(CORE).plate([[-3.4, 5], [-2.6, 7.2], [-1.6, 7.6], [2.4, 7.6], [2.8, 7.2], [2, 7], [-1.6, 6.8], [-2.2, 5]], 0.9, 0.2); s.paint(LIME).box(0.6, 0, 7.64, 2.6, 0.3, 0.08, 0); dial(s, -5.4, 0, 5, LIME); s.put().paint(CORE).box(8.5, 0, -0.15, 7, 1.3, 0.7, 0.2);
    s.on(2).put();
    s.paint(CORE).put(tr(0.4, 3.7, 1.4), rz(T)).turn([[-1.2, 0], [-1.2, 1.7], [-0.8, 2.1], [1.2, 2.1], [1.6, 1.7], [1.6, 0]], 6); s.paint(LIME).turn([[1.62, 0], [1.62, 1.1], [1.6, 1.1]], 6); s.put(); s.on(0);
    s.on(1).put(tr(0, 0, 2.6)).paint(LIME).rod(6.4, 18.4, 0.42, 8); for (let i = 0; i < 3; i++) { s.put(tr(0, 0, 2.6), rx(i * 2.094)); s.paint(CERAM).plate([[6.8, 1], [6.8, 1.9], [18.4, 1.9], [21, 1.4], [21, 1]], 1.1, 0.2); s.paint(CORE).box(12.6, 0, 0.85, 11, 0.7, 0.5, 0.1); } for (const x of [9.4, 14, 18]) s.put(tr(0, 0, 2.6)).paint(CORE).turn([[x, 0.9], [x, 1.65], [x + 0.7, 1.65], [x + 0.7, 0.9]], 6); flash(s, 21, 3.9, 1.1, [0.7, 1, 0.35, 0, 1]);
  },
  rocket(s) {      // the launcher: an eight-sided cradle, open in front, so that the rocket shows
    s.put(); grip(s, GOLD); guard(s); s.paint(CORE).put(tr(0, 0, 3.6), rx(0.3927)).turn([[-12.6, 1.7], [-12, 2.5], [-9.6, 2.2], [6, 2.2], [6, 1.9], [0, 1.9], [0, 0]], 8); s.paint(HOLE).turn([[-12.6, 1.7], [-9, 1.3], [-9, 0]], 8); s.paint(CERAM).turn([[-8.6, 2.2], [-8.2, 2.75], [-3, 2.75], [-2.4, 2.2]], 8).turn([[-0.6, 2.2], [-0.2, 2.85], [5, 2.85], [6.4, 2.2]], 8).turn([[14.4, 2.1], [14.4, 2.8], [16, 2.9], [16.4, 2.5], [16.4, 2.1]], 8);
    for (let i = 0; i < 4; i++) { s.put(tr(0, 0, 3.6), rx(i * T + T / 2)).paint(CORE).box(10.4, 0, 2.3, 8.6, 0.9, 0.5, 0.12); s.paint(GOLD).box(10.4, 0, 2.58, 6.4, 0.24, 0.08, 0); } s.put().paint(CORE).box(1.2, 0, 0.7, 6.6, 1.6, 1.2, 0.3).box(9.4, 0, 0.5, 1.4, 1.2, 2.6, 0.35); s.paint(GOLD); both(s, 2.72, y => s.box(-5.6, y, 3.6, 4, 0.06, 0.3, 0));
    s.put().paint(CORE).box(2.4, 1.6, 6.3, 2.4, 0.8, 0.5, 0.12); s.paint(CERAM).put(tr(2.4, 1.6, 7.3)).turn([[-0.3, 0.85], [-0.3, 1.05], [0.3, 1.05], [0.3, 0.85], [-0.3, 0.85]], 6); s.put().paint(GOLD).box(2.4, 1.6, 6.62, 0.2, 0.16, 0.2, 0); s.paint(CERAM).plate([[-10.4, 1.3], [-9.8, 0.2], [-5, 0.2], [-4.4, 1.3]], 2.2, 0.35);
    s.on(1).put(tr(0, 0, 3.6)).paint(CERAM).turn([[7, 1.1], [12.6, 1.2], [14.6, 0.9], [16.8, 0]], 8); s.paint(GOLD).turn([[9.4, 1.24], [9.4, 1.28], [10.2, 1.3], [10.2, 1.24]], 8).turn([[13.4, 1.12], [13.4, 1.16], [13.9, 1.08], [13.9, 1.02]], 8); flash(s, 16.4, 3.6, 1.7);
  },
  plasma(s) {      // the arc rifle: two long prongs with the charge between them
    s.put(); grip(s, VIOLET); guard(s); s.paint(CORE).plate([[-1, 1.6], [-8.2, 2.4], [-9.6, 1.8], [-9.8, -1.8], [-8.6, -2], [-7.4, 0.4], [-1, 0.1]], 1.5, 0.35); s.paint(CERAM).plate([[-7.6, 3], [-10, 2.5], [-10.6, -1.8], [-9.6, -2.1], [-8.8, 1.4]], 2, 0.35);
    s.paint(CORE).plate([[-1.8, 0.1], [-2, 2.6], [8.4, 2.6], [8.4, 0.8], [6.4, 0]], 2.2, 0.35); s.paint(CERAM).plate([[-3, 1.9], [-3.4, 3], [-1.2, 4.4], [4.6, 4.4], [8.4, 3.6], [8.4, 2.5], [4, 2.3], [1.6, 3]], 2.7, 0.55).plate([[3, -0.1], [2.6, 1], [6.6, 1.5], [9, 1.3], [8.2, 0.2], [6.4, -0.6]], 2.5, 0.4); s.paint(VIOLET); both(s, 1.37, y => s.plate([[-1.6, 3.1], [2, 3.7], [6.8, 3.2], [6.8, 2.95], [2, 3.4], [-1.6, 2.85]], 0.08, 0.01, y)); dial(s, -3.1, 0, 3.7, VIOLET);
    s.paint(CERAM).plate([[8, 3.7], [8, 3], [16.4, 3], [19, 2.6], [18.2, 3.2], [15, 3.8]], 1.5, 0.3).plate([[8.4, 0.3], [8.4, 1.1], [16.4, 1.2], [19, 1.6], [18.2, 1], [15, 0.3]], 1.5, 0.3); s.paint(CORE); for (let i = 0; i < 4; i++) s.box(9.6 + i * 2, 0, 3.02, 0.7, 1.1, 0.5, 0.1).box(9.6 + i * 2, 0, 1.16, 0.7, 1.1, 0.5, 0.1); s.box(12, 0, 0.1, 6, 1.2, 0.5, 0.15); s.paint(VIOLET).put(tr(0, 0, 2.1)).turn([[8.4, 0], [8.4, 0.5], [10, 0.34], [12, 0.5], [14, 0.34], [16, 0.5], [17.6, 0]], 8, true);
    s.on(2).put().paint(CORE).box(4.8, 0, -1.7, 2, 1.5, 2.6, 0.3); s.paint(VIOLET).box(4.8, 0, -1.7, 1.2, 1.62, 1.6, 0.05); flash(s, 18.6, 2.1, 1.1, [0.6, 0.35, 1, 0, 1]);
  },
  smg(s) {         // the repeater: short and black. A domed body, a pierced rail round the barrel, a broad curved magazine, a folding stock of tubes
    const tube = (x0, z0, x1, z1, r) => s.put(tr(x0, 0, z0), ry(Math.atan2(z0 - z1, x1 - x0))).rod(0, Math.hypot(x1 - x0, z1 - z0), r, 10).put();
    grip(s, MINT); s.put(ry(0.28)).paint(JET); for (let i = 0; i < 6; i++) s.box(-0.25, 0, -1.2 - i * 0.48, 2.95, 1.62, 0.2, 0); s.plate([[-2, -3.7], [1, -3.7], [1.5, -4.5], [-2.5, -4.5]], 1.9, 0.2); guard(s);
    // the body, smooth and rounded on top
    s.put().paint(CERAM).plate([[-3.4, 0.4], [-3.4, 2.5], [8, 2.5], [8, 0.2], [7, -0.5], [2.8, -0.5], [2.2, 0.1], [-2.8, 0.1]], 2.3, 0.22); s.put(tr(0, 0, 2.5)).turn([[-3.5, 0], [-3.5, 0.6], [-2.5, 1.15], [7, 1.15], [7, 0]], 18).put(); s.paint(CORE); both(s, 1.16, y => s.plate([[5.2, 1.2], [5.2, 2.6], [7.6, 2.6], [7.6, 1.2]], 0.1, 0.04, y).plate([[2.7, -0.3], [2.7, 0.6], [6.9, 0.6], [6.9, -0.3]], 0.1, 0.04, y));
    s.paint(MINT); both(s, 1.17, y => s.box(-0.6, y, 1.3, 3.8, 0.06, 0.18, 0)); dial(s, -3.5, 0, 3.2, MINT); s.paint(HOLE).box(3.2, -1.12, 2.55, 3.4, 0.1, 0.5, 0.02); s.paint(STEEL).plate([[0.2, 1.9], [0.8, 2.1], [4.6, 1.8], [4.7, 1.4], [0.6, 1.5]], 0.14, 0.04, -1.22);
    // round the barrel: toothed rails at the sides and on top, a shell with round holes, light deep inside
    s.paint(CORE).box(12.1, 0, 1.6, 8.6, 2.1, 1.7, 0.2); s.paint(JET); for (let i = 0; i < 11; i++) { s.box(8.35 + i * 0.75, 0, 1.6, 0.42, 2.6, 1, 0); s.box(8.35 + i * 0.75, 0, 0.7, 0.42, 1.3, 0.5, 0); }
    s.paint(CERAM).plate([[6.6, 2.5], [6.9, 4], [16, 4], [16.5, 3.4], [16.5, 2.5]], 1.9, 0.4); both(s, 0.93, y => { for (let i = 0; i < 6; i++) { s.paint(HOLE).put(tr(9 + i * 1.25, y, 3.2), rz(T)).rod(-0.05, 0.05, 0.42, 12, 0); s.paint(MINT).rod(-0.07, 0.07, 0.17, 8, 0); } s.put(); });
    s.paint(CORE).box(11.4, 0, 4.05, 9.4, 1, 0.24, 0.05); for (let i = 0; i < 9; i++) s.box(10 + i * 0.62, 0, 4.28, 0.34, 1.1, 0.26, 0);
    // the front sight, folded up, with its window
    s.paint(CERAM).plate([[14.4, 4.1], [14.8, 5.5], [15.3, 5.8], [16, 5.5], [16.4, 4.1]], 0.9, 0.18); s.paint(HOLE).box(15.4, 0, 4.85, 0.8, 0.94, 0.6, 0);
    // the muzzle: slots, and a crown of teeth
    s.paint(STEEL).put(tr(0, 0, 2.1)).pipe(8, 17.4, 0.58, 0.34, 10); s.paint(CORE).turn([[16.6, 0.5], [16.6, 0.82], [18.6, 0.82], [18.6, 0.5]], 12); s.paint(HOLE).rod(18.55, 18.64, 0.5, 10, 0); s.paint(CORE); for (let i = 0; i < 6; i++) s.put(tr(0, 0, 2.1), rx(i * Math.PI / 3)).box(18.8, 0, 0.66, 0.7, 0.36, 0.3, 0); s.paint(HOLE); for (let i = 0; i < 6; i++) s.put(tr(0, 0, 2.1), rx(i * Math.PI / 3)).box(17.5, 0, 0.82, 1, 0.24, 0.06, 0); s.put();
    // (no grip and no sight of its own any more: the attachments go there, the user, 2027-01-01) on top one long rail; behind it a notch, low enough to look over when a sight is fitted
    s.paint(CORE).plate([[1, 3.3], [1.3, 4.17], [6.9, 4.17], [6.9, 3.3]], 1.3, 0.12); for (let i = 0; i < 13; i++) s.box(1.9 + i * 0.62, 0, 4.28, 0.34, 1.1, 0.26, 0);
    s.paint(CORE).plate([[-1.1, 3.3], [-0.8, 4.9], [0.3, 4.9], [0.7, 3.3]], 1.5, 0.14); both(s, 0.52, y => s.plate([[-0.7, 4.7], [-0.6, 5.8], [0, 5.8], [0.25, 4.7]], 0.42, 0.06, y)); s.paint(MINT); both(s, 0.52, y => s.box(-0.72, y, 5.5, 0.08, 0.14, 0.14, 0));
    // the stock: a joint, two tubes, a ribbed pad
    s.paint(CORE).box(-4.1, 0, 1.7, 1.6, 1.9, 1.7, 0.25); s.paint(STEEL).put(tr(-4.3, 0, 0.8), ry(T)).rod(-2, 0.2, 0.42, 10).put(); s.paint(CERAM); tube(-4.6, 2, -12.8, 1.1, 0.42); tube(-4.6, 1.2, -8, 0.4, 0.36); tube(-7.9, 0.5, -12.8, -3.5, 0.36); s.paint(CORE).box(-7.6, 0, 1, 0.4, 0.5, 1.2, 0.08); s.paint(JET).plate([[-12.2, 1.7], [-13.6, 1.8], [-14.4, 1], [-14.6, -4.2], [-13.9, -4.7], [-12.6, -4], [-12.9, -1.4]], 1.7, 0.4); for (let i = 0; i < 6; i++) s.box(-14.35 - i * 0.03, 0, 0.6 - i * 0.8, 0.5, 1.5, 0.3, 0);
    s.on(1).put().paint(STEEL).put(tr(4.6, 0, 2.55), rz(-T)).rod(1, 2.3, 0.28, 10, 0.08).put(); s.box(4.1, -1.17, 2.55, 2, 0.14, 0.4, 0.04);
    // the broad magazine: bent round a point far in front, banded, a row of lights in it
    const at = (r, a) => [4.8 + 15 - r * Math.cos(a), -r * Math.sin(a)], bow = (r0, r1, a0, a1, n = 6) => { const P = []; for (let i = 0; i <= n; i++) P.push(at(r0, a0 + (a1 - a0) * i / n)); for (let i = n; i >= 0; i--) P.push(at(r1, a0 + (a1 - a0) * i / n)); return P; };
    s.on(2).put().paint(JET).plate(bow(13.2, 16.9, -0.03, 0.54), 1.55, 0.25); s.paint(CORE).plate(bow(13, 17.1, 0.51, 0.57, 1), 1.85, 0.15); for (let i = 0; i < 5; i++) s.plate(bow(13.1, 17, 0.07 + i * 0.09, 0.085 + i * 0.09, 1), 1.75, 0.04); both(s, 0.78, y => { s.paint(CORE).plate(bow(15, 15.12, 0.03, 0.51), 0.12, 0.02, y); s.paint(MINT); for (let i = 0; i < 5; i++) s.plate(bow(16.1, 16.4, 0.1 + i * 0.09, 0.145 + i * 0.09, 1), 0.06, 0.01, y); }); flash(s, 19, 2.1, 0.8, [0.5, 1, 0.75, 0, 1]);
  },
  rifle(s) {       // the battle rifle: an AK of the future. Its outline (curved magazine, tube over the barrel, tall front sight, slanted muzzle), but an open stock, armour plates, coils and a split muzzle
    const METAL = CERAM; CERAM = JET; grip(s, BONE); CERAM = METAL; guard(s);
    // the stock: an open frame, black pads where the cheek and the shoulder lie
    s.paint(CORE).plate([[-2.6, 2.7], [-5, 2.5], [-5.6, 0.2], [-2.6, 0]], 1.8, 0.3).plate([[-4.6, 0.9], [-5.4, -0.1], [-12.6, -4.3], [-12.6, -3.1]], 1.1, 0.2); s.paint(JET).plate([[-4.6, 2.6], [-12.6, 1.5], [-13, 0.1], [-10, 0.4], [-4.9, 1.4]], 1.7, 0.4); s.paint(CERAM).plate([[-12.2, 1.7], [-13.8, 1.4], [-14.3, -4.4], [-13.2, -4.8], [-12, -3.8], [-12.6, -1.4]], 1.9, 0.35); s.paint(BONE); both(s, 0.86, y => s.plate([[-6, 1.75], [-11.4, 0.98], [-11.4, 0.76], [-6, 1.5]], 0.06, 0.01, y));
    // the body: a dark core between two cut plates of armour, with light in the seam
    s.paint(CORE).plate([[-3, 0.1], [-3, 3], [9.4, 3], [9.4, 0.3], [8.4, -0.4], [4.2, -0.4], [3.6, 0.1]], 2, 0.2); s.paint(CERAM); both(s, 1.05, y => s.plate([[-3.2, 0.3], [-2.6, 1.9], [2.6, 1.9], [3.6, 1], [9, 1], [9.2, 0.2], [8.2, -0.6], [4.4, -0.6], [3.4, 0.2]], 0.5, 0.16, y)); s.paint(BONE); both(s, 1.02, y => s.plate([[-2.6, 2.26], [2.76, 2.26], [3.76, 1.34], [7.4, 1.34], [7.4, 1.22], [3.7, 1.22], [2.7, 2.14], [-2.6, 2.14]], 0.08, 0.01, y));
    // the lid: a faceted shell in three overlapping plates
    s.paint(CERAM).plate([[-3.4, 2.5], [-3.6, 3.3], [-2.6, 4], [0.7, 4], [1.1, 3.6], [0.4, 2.5]], 2.3, 0.6).plate([[0.7, 2.7], [1.4, 3.85], [3.9, 3.85], [4.3, 3.45], [3.7, 2.7]], 2.15, 0.55).plate([[4, 2.7], [4.6, 3.7], [7, 3.7], [7, 2.7]], 2, 0.5); dial(s, -3.4, 0, 3.6, BONE);
    // right side: the slot of the bolt and the long safety lever
    s.paint(HOLE).box(5.6, -1.02, 2.5, 4.4, 0.1, 0.55, 0.02); s.paint(STEEL).plate([[0.2, 1.5], [1, 1.75], [2.6, 1.6], [3.4, 0.8], [6.4, 0.7], [6.4, 0.35], [3.2, 0.4], [2.3, 1.2], [0.6, 1.2]], 0.14, 0.04, -1.38);
    // the rear sight: a low block with two fins
    s.paint(CORE).plate([[6.6, 2.4], [6.8, 4], [8, 4.5], [9.8, 4.2], [9.8, 1.4]], 1.8, 0.35); s.paint(CERAM); both(s, 0.62, y => s.plate([[6.8, 4], [6.4, 4.95], [7.1, 4.95], [9.4, 4.3], [9.4, 4]], 0.24, 0.06, y));
    // handguard: two black shells, cut at a slant and standing off a dark core; three slanted vents with light behind them
    s.paint(CORE).box(13.2, 0, 2.2, 7.4, 1.7, 3.6, 0.3); s.paint(JET).plate([[9.6, 0.5], [10.2, 2.2], [17.4, 2.2], [16.6, 0.2], [15.4, -0.3], [10.6, -0.3]], 2.5, 0.55).plate([[10, 3.1], [10.6, 4.4], [15.2, 4.4], [16.8, 3.5], [16.6, 3.1]], 2, 0.5); s.paint(BONE).box(13.4, 0, 2.65, 6.2, 1.8, 0.22, 0); both(s, 1.25, y => { for (let i = 0; i < 3; i++) { const x = 11.2 + i * 1.8; s.paint(HOLE).plate([[x, 0.4], [x + 0.6, 1.6], [x + 1.7, 1.6], [x + 1.1, 0.4]], 0.08, 0.02, y); s.paint(BONE).plate([[x + 0.35, 0.6], [x + 0.75, 1.4], [x + 1.05, 1.4], [x + 0.65, 0.6]], 0.08, 0.01, y * 1.03); } });
    // barrel in an angular jacket, over it the gas tube, now a row of coils
    s.paint(STEEL).put(tr(0, 0, 2.2)).pipe(9, 30, 0.6, 0.36, 8); s.put(); coils(s, 17, 7, 1.02, 0.72, 3.65, BONE); s.paint(CERAM).plate([[16.8, 1.2], [17.6, 2.9], [27.8, 2.9], [27.8, 1.5], [26.6, 1.2]], 1.6, 0.35); s.paint(CORE).plate([[24, 2.6], [24, 4.3], [24.8, 4.3], [27.4, 2.6]], 1.3, 0.2);
    // the front sight: a swept fin, split, with a line of light in it
    s.paint(CORE).plate([[27.2, 1], [27.4, 3], [29.4, 3], [29.8, 1]], 1.5, 0.3); s.paint(CERAM); both(s, 0.42, y => s.plate([[27.4, 2.8], [28.4, 5.4], [29, 5.4], [29.4, 2.8]], 0.26, 0.08, y)); s.paint(BONE).plate([[28.4, 4], [28.6, 5.2], [28.85, 5.2], [28.9, 4]], 0.16, 0);
    // the muzzle: slanted, split into an upper and a lower jaw, light between them
    s.paint(CERAM).plate([[29.6, 2.45], [29.6, 3.3], [30.6, 3.3], [31.7, 2.45]], 1.7, 0.3).plate([[29.6, 1], [29.6, 1.95], [32.1, 1.95], [32.7, 1]], 1.7, 0.3); s.paint(BONE).box(30.2, 0, 2.2, 1, 1.3, 0.3, 0); s.paint(HOLE).put(tr(0, 0, 2.2)).rod(30.6, 31.2, 0.3, 8, 0);
    s.on(1).put().paint(BRIGHT).put(tr(5.6, 0, 2.5)).plate([[-0.6, -0.3], [-0.3, 0.3], [0.7, 0.3], [0.4, -0.3]], 1.3, 0.12, -1.7).put(); s.box(5, -1.08, 2.5, 2.6, 0.16, 0.42, 0.04);
    // the curved magazine: bent round a point far in front; a dark window with the charge glowing in it
    const at = (r, a) => [6.2 + 15 - r * Math.cos(a), -r * Math.sin(a)], bow = (r0, r1, a0, a1, n = 7) => { const P = []; for (let i = 0; i <= n; i++) P.push(at(r0, a0 + (a1 - a0) * i / n)); for (let i = n; i >= 0; i--) P.push(at(r1, a0 + (a1 - a0) * i / n)); return P; };
    s.on(2).put().paint(CORE).plate(bow(13.7, 16.3, -0.05, 0.6), 1.3, 0.25); s.paint(JET).plate(bow(15.5, 16.6, 0.05, 0.58), 1.6, 0.3); s.paint(CERAM).plate(bow(13.4, 14.1, 0.05, 0.58), 1.5, 0.2).plate(bow(13.2, 16.8, 0.55, 0.64, 2), 1.8, 0.2); both(s, 0.66, y => { s.paint(BONE); for (let i = 0; i < 7; i++) s.plate(bow(14.35, 15.25, 0.09 + i * 0.063, 0.125 + i * 0.063, 1), 0.08, 0.01, y); }); flash(s, 32.4, 2.2, 1.15, [1, 0.8, 0.45, 0, 1]);
  },
  sniper(s) {      // the sniper rifle: very long and thin; a stock with a hole for the thumb, a short ribbed magazine, a slotted handguard, and a big scope on a bracket at its side
    // the stock, one piece with the grip
    s.paint(JET).plate([[-2, 0.9], [-2, 3.1], [-3.4, 3.1], [-5, 2.5], [-13.2, 2.1], [-13.5, 1.6], [-13.5, 0.7], [-8.4, 0.9], [-5, 1.2], [-3.6, 0.7]], 1.5, 0.35).plate([[-8.2, 1.2], [-9, -2], [-8.6, -3.4], [-13.2, -4.4], [-13.4, 1.2]], 1.5, 0.35).plate([[-1.4, -3], [-8.9, -2.1], [-8.9, -3.35], [-2.2, -4.5]], 1.4, 0.3); s.put(ry(0.3)).plate([[-1.5, 1.2], [1.2, 1.2], [0.9, -1], [1.2, -2.4], [0.8, -4.1], [-1.4, -4.1], [-1.7, -2]], 1.6, 0.4).put(); s.paint(CORE).plate([[-13.2, 2.2], [-14, 1.9], [-14, -4.3], [-13.2, -4.6]], 1.6, 0.25); s.put(tr(0, 0, 2.7)).turn([[-10.4, 0], [-10.4, 0.8], [-10, 1], [-5.8, 1], [-5.4, 0.8], [-5.4, 0]], 12).put(); s.paint(FROST); both(s, 0.77, y => s.plate([[-9.4, 0.1], [-9.7, -1.6], [-9.5, -1.65], [-9.2, 0.1]], 0.06, 0.01, y)); guard(s);
    // the body: long and low, ribs pressed into the lid
    s.paint(CERAM).plate([[-2.6, 0.7], [-2.6, 3], [-1.8, 3.7], [9.8, 3.7], [10.8, 3.2], [10.8, 0.6], [6, 0.2], [5.4, 0.7]], 2, 0.35); s.paint(CORE); for (let i = 0; i < 5; i++) s.box(1.4 + i * 1.8, 0, 3.72, 0.5, 1.2, 0.14, 0.03); both(s, 1.02, y => s.box(5.4, y, 1.15, 7.4, 0.1, 0.34, 0.03)); s.paint(FROST); both(s, 1.03, y => s.box(3, y, 1.75, 5.6, 0.06, 0.12, 0)); s.paint(HOLE).box(4.6, -1.02, 2.6, 4.6, 0.1, 0.6, 0.02); s.paint(DARK).plate([[-1.6, 1.9], [-1, 2.3], [0.6, 2.2], [1.6, 1.5], [1.6, 1.2], [0.4, 1.6]], 0.14, 0.04, -1.08);
    // the handguard: two black shells that swell towards the body, two rows of slots
    s.paint(CORE).plate([[10.6, 0.5], [10.6, 3.7], [11.4, 3.8], [11.4, 0.4]], 2.3, 0.2); s.paint(JET).plate([[11.3, 0.4], [11.3, 3.7], [15, 3.6], [22.4, 3.4], [22.6, 3], [22.6, 1.4], [22.2, 1.1], [17, 0.6], [14, 0.2]], 2.2, 0.6); both(s, 1.09, y => { for (let i = 0; i < 6; i++) { s.paint(HOLE).box(13.6 + i * 1.45, y, i % 2 ? 1.7 : 2.6, 1.3, 0.06, 0.26, 0.02); if (i % 2) s.paint(FROST).box(13.6 + i * 1.45, y, 1.7, 0.9, 0.08, 0.08, 0); } });
    // gas tube, barrel, front sight, and the long slotted muzzle
    s.paint(BLACK).put(tr(0, 0, 3)).rod(22.4, 26, 0.36, 10).put(tr(0, 0, 2.2)).pipe(22, 35.6, 0.5, 0.3, 14); s.paint(CORE).turn([[22.4, 0.5], [22.4, 0.9], [23.2, 0.9], [23.2, 0.5]], 14).turn([[34, 0.5], [34, 0.72], [35.4, 0.72], [35.8, 0.62], [36.2, 0.62]], 14); s.paint(CERAM).pipe(35.8, 39.4, 0.66, 0.36, 14); s.put(); s.paint(CORE).plate([[25.4, 1.6], [25.4, 3.5], [26.6, 3.5], [27.6, 2.7], [27.6, 1.6]], 1.1, 0.2).plate([[33.6, 1.6], [33.8, 3.2], [34.2, 4.3], [35, 4.3], [35, 1.6]], 0.8, 0.15); s.paint(BLACK).put(tr(34.6, 0, 4.7)).turn([[-0.35, 0.36], [-0.35, 0.55], [0.35, 0.55], [0.35, 0.36], [-0.35, 0.36]], 12).put(); s.paint(HOLE); both(s, 0.62, y => s.box(37.6, y, 2.2, 2.3, 0.1, 0.24, 0.02)); s.box(37.6, 0, 2.82, 2.3, 0.24, 0.1, 0.02);
    // the scope: its bracket on the left side, the tube with its two bells, the turrets, dark glass
    s.paint(CORE).box(3.6, 1.05, 2.5, 3.4, 0.5, 1.3, 0.12).plate([[2.2, 2.6], [2.2, 4.9], [3.2, 4.9], [3.2, 2.6]], 0.7, 0.12, 0.85).plate([[5, 2.6], [5, 4.9], [6.4, 4.9], [6.4, 2.6]], 0.7, 0.12, 0.85).box(4.2, 0.2, 4.7, 4.8, 1.3, 0.5, 0.1); s.put(tr(0, 0, 5.6)).paint(JET).turn([[-3.4, 0.85], [-3.6, 1.05], [-3, 1.12], [-2.6, 0.95], [-2, 1.08], [-1.5, 0.95], [-0.6, 1], [0.4, 0.86], [0.9, 0.66], [1.8, 0.62], [1.8, 0.86], [2.6, 0.86], [2.6, 0.72], [7.6, 0.72], [9, 1.08], [12.4, 1.12], [12.4, 1.24], [13.8, 1.24], [13.8, 1.02], [13.3, 0.98]], 20); s.paint([0.03, 0.05, 0.075, 0.9]).turn([[13.3, 0.98], [13.35, 0]], 20).turn([[-3.2, 0], [-3.4, 0.85]], 20); s.paint(FROST).turn([[11.9, 1.13], [11.9, 1.16], [12.1, 1.16], [12.1, 1.13]], 20); s.paint(STEEL).put(tr(4.6, 0, 6.2), ry(-T)).turn([[0, 0.62], [0.35, 0.62], [0.35, 0.5], [0.8, 0.5], [0.8, 0]], 12).put(tr(4.6, 0.6, 5.6), rz(T)).turn([[0, 0.5], [0.5, 0.5], [0.5, 0]], 12).put(); dial(s, -2.7, 0, 3.9, FROST);
    s.on(1).put().paint(BRIGHT).box(4.6, -1.1, 2.6, 2.4, 0.14, 0.42, 0.04).put(tr(5.4, 0, 2.6)).plate([[-0.4, -0.25], [-0.2, 0.25], [0.6, 0.25], [0.4, -0.25]], 1.2, 0.12, -1.7);
    // the magazine: short, a little curved, pressed ribs
    s.on(2).put().paint(CORE).plate([[6.6, 0.8], [6.7, -3.3], [10, -3.9], [10, 0.8]], 1.2, 0.2); s.paint(JET).plate([[6.4, -3], [6.4, -3.7], [10.2, -4.3], [10.2, -3.6]], 1.4, 0.15); both(s, 0.62, y => { for (let i = 0; i < 4; i++) s.box(7.2 + i * 0.75, y, -1.2, 0.24, 0.16, 2.6, 0.05); s.paint(FROST).box(8.3, y, -2.9, 2.2, 0.08, 0.14, 0).paint(JET); }); flash(s, 39.4, 2.2, 1.3, [1, 0.85, 0.6, 0, 1]);
  },
  revolver(s) {    // the revolver (after the user's pictures, without any maker's name): worn grey steel, a black grip with grooves for the fingers, six chambers that turn, a full rib under the barrel, a red mark on the front sight
    // the grip: rubber, a rough field on each side, a screw
    s.soft = true; const SOFT = [0.034, 0.035, 0.038, 0.2]; s.paint(SOFT).plate([[-0.7, 1.25], [-1.5, 0.3], [-2, -1.2], [-2.5, -3.2], [-2.9, -4.9], [-2.5, -5.2], [-0.4, -5.2], [0, -4.8], [-0.25, -4.1], [0.05, -3.4], [-0.1, -2.7], [0.45, -2.1], [0.55, -1.5], [1.2, -1], [1.7, -0.7], [1.1, 0.2], [0.5, 1.2]], 1.75, 0.55); both(s, 0.86, y => { s.paint(CARVED).plate([[-1.4, -0.7], [-2.25, -4.4], [-0.6, -4.5], [-0.75, -3.4], [-0.5, -2.3], [0, -1.4], [-0.3, -0.7]], 0.08, 0.02, y); s.paint(SOFT); for (let i = 0; i < 14; i++) for (let k = 0; k < 7; k++) { const z = -0.95 - i * 0.25, x = -1.36 + z * 0.17 + k * 0.23 + (i % 2) * 0.115; if (x < -0.5 + (z + 3) * 0.14) s.box(x, y * 1.05, z, 0.15, 0.04, 0.15, 0); } s.paint(STEEL).put(tr(-0.95, y, -2.3), rz(T)).rod(-0.07, 0.07, 0.2, 10, 0.02).put(); });
    // the frame round the cylinder: the back, the strap above it, the bridge below, the block in front that holds the barrel
    s.paint(CERAM).plate([[-0.75, 1.3], [-0.2, 1.45], [0.7, 1.75], [1.4, 2.3], [1.75, 3.25], [2.45, 3.25], [2.45, -0.5], [1.8, -0.75], [1.1, 0.1], [0.5, 1.1]], 1.3, 0.22).plate([[1.8, 3.02], [1.8, 3.3], [6.2, 3.3], [6.4, 3.02]], 1.05, 0.12).plate([[2, -0.55], [2, 0.5], [5.2, 0.5], [5.5, 0.9], [6.3, 0.9], [6.2, 0.1], [5.6, -0.5]], 1.2, 0.2).plate([[5.5, 0.4], [5.5, 3.3], [6.5, 3.3], [6.5, 0.6]], 1.25, 0.2); s.paint(STEEL); both(s, 0.66, y => { s.put(tr(4.9, y, -0.05), rz(T)).rod(-0.05, 0.05, 0.2, 10, 0.02).put(tr(1.75, y, -0.35), rz(T)).rod(-0.05, 0.05, 0.13, 8, 0.02).put(); }); s.paint(CORE).box(1.6, 0.72, 1.6, 0.9, 0.16, 0.4, 0.06);
    // the guard, a wide loop, and the curved trigger
    s.paint(CERAM).plate([[1.75, -0.45], [1.8, -1.5], [2.35, -2.2], [3.2, -2.45], [4.1, -2.2], [4.8, -1.4], [5.1, -0.4], [4.8, -0.4], [4.5, -1.25], [3.95, -1.9], [3.2, -2.12], [2.5, -1.9], [2.05, -1.35], [2.05, -0.45]], 0.75, 0.12); s.paint(CORE).plate([[2.7, -0.4], [3, -1.1], [3.5, -1.75], [3.75, -1.7], [3.45, -1.05], [3.4, -0.4]], 0.42, 0.1);
    // the barrel with its rib on top and the heavy rib below; the mouth
    s.soft = false; s.paint(CERAM).put(tr(0, 0, 2.52)).pipe(6.3, 11.2, 0.62, 0.3, 18).put(tr(0, 0, 1.5)).turn([[6.4, 0], [6.4, 0.42], [10.7, 0.42], [11, 0.25], [11, 0]], 14).put(); s.box(8.7, 0, 2, 4.5, 0.74, 0.9, 0.08).box(8.6, 0, 3.12, 4.5, 0.6, 0.34, 0.06); s.paint(CORE); for (let i = 0; i < 14; i++) s.box(6.8 + i * 0.22, 0, 3.3, 0.08, 0.44, 0.03, 0); s.paint(HOLE).put(tr(0, 0, 2.52)).rod(10.9, 11.1, 0.3, 12, 0).put(); s.paint(CARVED); both(s, 0.38, y => s.box(8.6, y, 1.98, 4, 0.05, 0.1, 0));
    // the sights: a black leaf with its notch behind, a ramp with a red mark in front
    s.paint(BLACK).plate([[1.9, 3.28], [1.9, 3.45], [4.6, 3.4], [4.9, 3.28]], 0.56, 0.05).box(1.95, 0.28, 3.62, 0.3, 0.3, 0.4, 0.04).box(1.95, -0.28, 3.62, 0.3, 0.3, 0.4, 0.04).box(1.95, 0, 3.48, 0.3, 0.86, 0.2, 0.04).plate([[9.1, 3.25], [10.4, 3.95], [10.75, 3.95], [10.9, 3.25]], 0.34, 0.05); s.paint([0.62, 0.09, 0.04, 0.3, 1]).put(tr(10.02, 0, 3.77), ry(-0.49)).box(0, 0, 0, 0.62, 0.3, 0.07, 0.01).put();
    // the hammer: falls with the shot
    s.on(1).put().paint(STEEL).plate([[1.2, 1.4], [1, 2.3], [0.3, 2.75], [-0.35, 3], [-0.3, 3.2], [0.5, 3.1], [1.4, 2.75], [1.95, 2.4], [2, 1.4]], 0.5, 0.1); s.paint(CORE); for (let i = 0; i < 4; i++) s.box(-0.2 + i * 0.2, 0, 3.17 - i * 0.03, 0.08, 0.5, 0.08, 0);
    // the cylinder: round behind, hollowed between the chambers in front; it turns, and swings out to the left to be loaded
    const [cz, cr, ch] = WHEEL, rim = []; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, d = Math.abs(((i + 4) % 8) - 4) / 4, r = cr - 0.3 * Math.max(0, 1 - d / 0.62) ** 0.6; rim.push([Math.sin(a + Math.PI / 6) * r, Math.cos(a + Math.PI / 6) * r]); }
    s.on(2).put(tr(0, 0, cz)).paint(CERAM).turn([[2.6, 0], [2.6, cr - 0.08], [2.68, cr], [3.45, cr], [3.6, cr - 0.12], [3.6, 0]], 36).put(tr(4.42, 0, cz), rz(T)).plate(rim, 1.84, 0.07); s.paint(STEEL).put(tr(0, 0, cz)).rod(2.52, 5.45, 0.2, 10); for (let i = 0; i < 6; i++) { s.put(tr(0, 0, cz), rx(i * Math.PI / 3), tr(0, 0, ch)).paint(HOLE).rod(5.3, 5.36, 0.3, 12, 0).paint([0.3, 0.22, 0.1, 0.4]).rod(2.52, 2.62, 0.33, 12, 0.02).paint(HOLE).put(tr(0, 0, cz), rx((i + 0.5) * Math.PI / 3)).box(2.95, 0, cr, 0.34, 0.2, 0.04, 0); } s.put(); flash(s, 11.3, 2.52, 1.15, [1, 0.72, 0.35, 0, 1]);
  },
  launcher(s) {    // the grenade launcher: a drum of six wide chambers, a short fat barrel with an upright grip, a tube over it all that carries the shoulder pad
    const [dz, dr] = DRUM; grip(s, EMBER); s.put(ry(0.28)).paint(JET); both(s, 0.77, y => { for (let i = 0; i < 7; i++) s.box(-0.1, y, -0.5 - i * 0.45, 1.5, 0.08, 0.2, 0); }); s.put();
    // the frame: grip, a big round guard, and the lever under it
    s.paint(CERAM).plate([[-2.4, 0.3], [-2.4, 2.4], [-1.4, 3.4], [5, 3.4], [5, 1.4], [1.4, 0.9], [0.8, 0.1]], 1.7, 0.25); s.paint(CORE).plate([[1.2, 0.8], [1.5, -1.3], [2.4, -2], [4, -2], [5.2, -1.2], [5.2, -0.5], [3.9, -1.3], [2.6, -1.3], [2, -0.8], [1.9, 0.8]], 0.7, 0.12); s.paint(BRIGHT).put(tr(2.9, 0, 0.6), ry(0.25)).box(0, 0, -0.5, 0.28, 0.4, 1.3, 0.08).put(); s.paint(STEEL).box(4.4, 1, 1.9, 1.1, 0.5, 0.6, 0.12).box(4.4, -1, 1.9, 1.1, 0.5, 0.6, 0.12);
    // the tube on top, its rings, the pad for the shoulder
    s.paint(CERAM).put(tr(0, 0, 5)).rod(-8.6, 15.2, 0.8, 14).turn([[13, 0.8], [13, 1], [15.4, 1], [15.4, 0.7]], 14).turn([[-4.4, 0.8], [-4.4, 0.95], [-3.4, 0.95], [-3.4, 0.8]], 14); s.put().paint(CORE).box(4.9, 0, 4.4, 2.2, 2, 2.2, 0.3).box(-1.6, 0, 3.9, 1.4, 1.2, 1.4, 0.2); s.paint(JET).plate([[-8.2, 6.2], [-9.4, 6.4], [-10.2, 5.4], [-10.2, -0.6], [-9.2, -1.6], [-7.8, -0.6], [-7.6, 3.4]], 1.8, 0.45); s.paint(HOLE); for (let i = 0; i < 3; i++) s.box(-10.2, 0, 4.4 - i * 1.7, 0.1, 1.1, 0.8, 0); s.paint(CORE).plate([[-7.8, 3.6], [-2.2, 2.4], [-2.2, 1.7], [-7.8, 2.6]], 0.7, 0.15); s.paint(EMBER); both(s, 0.88, y => s.box(1.2, y, 2.5, 3.4, 0.06, 0.18, 0)); dial(s, -1.4, 0, 6, EMBER);
    // the plates behind and before the drum, held together by a rod below
    s.paint(CERAM).put(tr(0, 0, dz)).turn([[5, 0], [5, 4.6], [5.4, 5], [6.4, 5], [6.4, 4.6], [5.8, 4.5], [5.8, 0]], 24).put(); s.plate([[13.8, 5.6], [15, 5.6], [15.3, 3.8], [15, -5.4], [13.8, -5.4]], 3.8, 0.4); s.paint(STEEL).put(tr(0, 0, dz - 5)).rod(5, 14.4, 0.28, 8).put(tr(0, 0, dz)).rod(5, 14, 0.7, 10).put();
    // the barrel, wide and short; the sight on its bracket; the grip below
    s.paint(CERAM).put(tr(0, 0, 2.6)).pipe(14.8, 25.6, 1.95, 1.55, 20).turn([[15.2, 1.95], [15.2, 2.15], [16.2, 2.15], [16.2, 1.95]], 20); s.paint(EMBER).turn([[24.2, 1.96], [24.2, 2.02], [24.5, 2.02], [24.5, 1.96]], 20); s.put().paint(CORE).plate([[16.6, 4.3], [16.4, 5.6], [17.4, 6.2], [23.8, 6.7], [24.4, 6.4], [24.4, 4.3], [23.4, 4.3], [23, 5.7], [18.4, 5.3], [18, 4.3]], 0.9, 0.12); s.paint(STEEL).box(21.4, 0, 5.4, 2.4, 0.7, 0.7, 0.12); s.paint(EMBER).box(24, 0, 6.8, 0.3, 0.2, 0.4, 0);
    s.paint(CORE).box(17.7, 0, 0.5, 2.8, 1.4, 0.7, 0.15); s.paint(JET).put(tr(17.7, 0, 0), ry(T)).turn([[-0.3, 0], [-0.3, 0.9], [0.5, 0.75], [2, 0.8], [4.4, 0.85], [4.9, 0.8], [4.9, 0]], 14); for (let i = 0; i < 4; i++) s.turn([[2 + i * 0.65, 0.76], [2.15 + i * 0.65, 0.96], [2.4 + i * 0.65, 0.96], [2.55 + i * 0.65, 0.76]], 14); s.put();
    // the drum turns: six chambers, each with its grenade
    s.on(2); for (let i = 0; i < 6; i++) { s.put(tr(0, 0, dz), rx(i * Math.PI / 3), tr(0, 0, dr)).paint(JET).turn([[6.6, 0], [6.6, 1.35], [7.6, 1.45], [9.4, 1.45]], 16).turn([[9.4, 1.45], [9.5, 1.55], [9.9, 1.55], [10, 1.45], [12, 1.45]], 16); s.paint(CERAM).turn([[12, 1.45], [12.1, 1.62], [13.5, 1.62], [13.5, 1.3], [13.2, 1.2], [13.2, 0]], 16); s.paint(EMBER).box(8.4, 0, 1.44, 1, 0.24, 0.08, 0).turn([[13.22, 0.55], [13.24, 0.75], [13.22, 0.95]], 12); } s.paint(CORE).put(tr(0, 0, dz)).rod(7, 13, 2.1, 12).put(); flash(s, 25.6, 2.6, 1.1);
  },
  saw(s) {         // the power cutter: a dark blade with an edge of running light
    s.paint(CORE).plate([[-5.4, 2.6], [-6, -0.6], [-4.4, -1.7], [4.6, -1.7], [6.2, -0.8], [6.2, 2], [4.4, 3]], 3, 0.5); both(s, 1.7, y => { s.paint(CERAM).plate([[-4.8, 3.2], [-6.4, 1.2], [-5, -0.6], [-1.6, -1.4], [1, 0.2], [5.4, 0.4], [5.8, 1.8], [3.4, 3.4]], 0.9, 0.35, y); s.paint(ORANGE).plate([[-3.6, 0.5], [0, 1.7], [4.4, 1.7], [4.4, 1.4], [0.2, 1.4], [-3.4, 0.2]], 0.08, 0.01, y * 1.28); });
    s.put().paint(CORE).plate([[-6, 2.4], [-9.4, 2], [-10.4, 0.5], [-9.7, -1.4], [-6, -1.2], [-6, -0.6], [-9.1, -0.6], [-9.4, 0.4], [-8.9, 1.2], [-6, 1.5]], 1.2, 0.3); s.plate([[-0.6, 3], [-0.4, 6.4], [0.4, 7.2], [5, 7.2], [5.4, 6.8], [4.6, 6.3], [0.9, 6.3], [0.7, 3]], 1.1, 0.25); s.paint(CERAM).box(6.2, 0, 0.5, 1.2, 2.6, 3.4, 0.4); dial(s, -5.2, 0, 3.1, ORANGE);
    s.paint(CORE).plate([[6.4, 1.5], [6.4, -0.6], [21.6, -0.4], [24, 0.5], [21.6, 1.35]], 0.5, 0.15); s.paint(CERAM).plate([[6.6, 0.9], [6.6, 0.1], [17, 0.25], [18, 0.5], [17, 0.75]], 0.62, 0.1);
    s.on(3).put().paint(CORE).plate([[-3.6, -1.4], [2.6, -1.4], [2.2, -4.4], [-3, -4.4]], 2.2, 0.3); s.paint(CERAM).box(-0.4, 0, -4.6, 5.8, 2.5, 0.6, 0.2); s.paint(ORANGE); both(s, 1.12, y => s.box(-0.5, y, -2.9, 3.8, 0.06, 0.5, 0));
    for (const [j, z, k] of [[1, 1.5, 1], [2, -0.6, -1]]) { s.on(j).paint(ORANGE); for (let i = 0; i < 10; i++) s.put(tr(6.9 + i * 1.5, 0, z - k * i * 0.014)).plate([[0, 0], [1.05, 0], [0.9, 0.42 * k], [0.3, 0.42 * k]], 0.34, 0.04); }
  },
};
// where hands go, how high the sights are, how the weapon sits in front of the eye (from the hip), what the second hand holds
export const HELD = {
  // line: aimed without a fitted sight, this height (and `side` to the left) comes onto the cross: the tip of the front sight (smg, revolver, launcher), the middle of the loop (rocket) or of the
  // scope (sniper), and where a gun has only a ridge on top, a hair above it, so that nothing of the gun hides the target (the user, 2027-01-01: all guns like the assault rifle)
  fist: { hip: [15, -6, -8] }, pistol: { hip: [15, -4.2, -6.6], sight: 3.55, eye: 13, fore: [0.6, 0.9, -2.2], cup: true, kick: 1.7, mz: [9.4, 2.2], line: 3.46 }, shotgun: { hip: [11, -4.6, -7], sight: 4.05, eye: 8, fore: [14, 0, -0.5], neck: [0.8, -2.3, 0.9], kick: 2.6, mz: [30, 2.5], line: 4.56 }, double: { hip: [11, -4.8, -7], sight: 3.65, eye: 9, fore: [9, 0, 0], kick: 3.2, mz: [17.6, 2.3], line: 3.9 },
  chain: { hip: [10, -5, -9.5], sight: 8.4, eye: 10, fore: [9, 0, -0.5], cell: [0.4, 1.4], drop: [0, 9, -7], kick: 0.5, mz: [21, 3.9], line: 7.76 }, rocket: { hip: [9, -5.6, -9], dip: 1.9, sight: 7.1, side: 1.6, eye: 8, fore: [9.4, 0, -0.8], kick: 3, mz: [16.4, 3.6], line: 7.38 }, plasma: { hip: [10, -5, -7.5], sight: 5, eye: 10, fore: [11.5, 0, -0.3], cell: [4.8, -0.4], kick: 0.45, mz: [18.6, 2.1], line: 4.46 }, saw: { hip: [13, -8.5, -10], turn: 0.34, tip: 0.2, fore: [2.6, 0, 6.7], grip: [-9.6, 0, 0.2], top: true, cell: [-0.4, -1.4], kick: 0, mz: [24, 0] },
  // cell: where the magazine sits, for reloading
  smg: { hip: [13, -4.6, -7.4], sight: 5.8, eye: 12, fore: [10.9, 0, 0.3], cell: [4.8, -0.4], kick: 0.55, mz: [19, 2.1], line: 5.82 }, rifle: { hip: [10.5, -4.9, -7.4], sight: 4.5, eye: 9, fore: [13.4, 0, -0.5], cell: [6.2, 0], kick: 1.3, mz: [32.4, 2.2] },
  sniper: { hip: [13.5, -5.6, -9.2], sight: 5.6, eye: 9, fore: [14.4, 0, -0.1], cell: [8.2, 0.4], kick: 2.8, mz: [39.4, 2.2], line: 5.6 },
  revolver: { hip: [14.6, -4.3, -7], sight: 3.9, eye: 13, neck: [0.34, 0.15, 0.4], fore: [0.6, 0.9, -2.4], cup: true, kick: 2.6, mz: [11.3, 2.52], line: 3.97 },
  launcher: { hip: [9.5, -5.6, -8.6], sight: 6.6, eye: 9, fore: [17.7, 0, -2.1], post: true, cell: [9.6, -0.7], drop: [0, 8, -10], kick: 2.4, mz: [25.6, 2.6], line: 7.01 },
};
// held close (the user, 2026-12-31: as Fortnite does it in first person): near the eye and well to the side, so that you look along its left flank, the back end
// runs out of the picture and both hands are seen. at: where the grip is, roll: leaning over towards you, load: extra for reloading [further, left, up, tip up, lean]
export const NEAR = {
  pistol: { at: [13, -5, -4.8], roll: 0.05 }, revolver: { at: [12.4, -5, -5], roll: 0.05 },
  shotgun: { at: [7.5, -6, -5.6], roll: 0.1, aim: 5 }, double: { at: [9.5, -6.2, -5.7], roll: 0.1, aim: 3 }, smg: { at: [10, -6.1, -6.6], roll: 0.1, aim: 3 }, rifle: { at: [7.5, -6, -5.8], roll: 0.1, aim: 3.5 }, plasma: { at: [9, -6.4, -6], roll: 0.1, aim: 3 },
  sniper: { at: [9, -6.6, -7.4], roll: 0.08, aim: 3 }, launcher: { at: [8, -7.2, -7.4], roll: 0.08, aim: 9 }, rocket: { at: [10, -8.2, -8.6], roll: 0.06, aim: 4 }, chain: { at: [10, -7.6, -9.6], roll: 0.06, aim: 3 },
  saw: { at: [18, -7.5, -9.5], roll: 0.75, turn: 0.2, tip: 0.38, elbow: [-6, 5, -9] },
};
// the middle of its drum, and how far out the six chambers lie: the top one stands behind the barrel
// the revolver's cylinder: the height of its middle, how thick it is, how far out its chambers lie
export const WHEEL = [1.72, 1.24, 0.8];
export const DRUM = [-0.7, 3.3];
export const HINGE = [4.4, 0.7];

// ---- a hand holding a bar that runs along its z, palm towards +y (k = 1: right hand, -1: left)
function hand(s, k, plate) {
  const F = (m) => s.put(...m); s.paint(DARK); F([tr(0, 0, 0)]); s.box(0.1, -0.25 * k, 0, 2.6, 0.9, 2.9, 0.25); s.paint(plate).box(0.2, -0.85 * k, 0, 2, 0.5, 2.4, 0.2); s.paint(STEEL);
  for (let i = 0; i < 4; i++) { const z = 1.05 - i * 0.7; s.paint(STEEL).box(1.75, 0.05 * k, z, 1.1, 0.62, 0.58, 0.15); s.paint(DARK).put(tr(2.25, 0.75 * k, z)).box(0, 0, 0, 0.6, 1.1, 0.54, 0.14); s.paint(STEEL).put(tr(1.7, 1.5 * k, z)).box(0, 0, 0, 1.1, 0.55, 0.52, 0.14); s.put(); }
  s.paint(STEEL).put(tr(-0.2, 0.75 * k, 1.25), rz(0.5 * k)).box(0.5, 0, 0, 1.9, 0.62, 0.62, 0.16); s.paint(BLACK).put(tr(-1.6, -0.2 * k, 0), ry(0)).ball(0, 0, 0, 0.95, 10); s.put();
}
// a forearm hanging from the elbow along -z, `l` long
function fore(s, l, plate) {
  s.put().paint(BLACK).ball(0, 0, 0, 1.45, 12); s.paint(DARK).loft([[-0.6, 1.1, 1.1], [-l + 0.2, 0.85, 0.85]], 2, 12);
  s.paint(plate).loft([[-0.9, 1.45, 1.4], [-1.5, 1.85, 1.75], [-3.2, 2.05, 1.9], [-5.6, 1.7, 1.6], [-l + 1.9, 1.3, 1.25], [-l + 1.5, 1.1, 1.1]], 2.8); s.paint(STEEL).loft([[-l + 1.4, 1.25, 1.25], [-l + 0.7, 1.2, 1.2]], 2.4, 14); s.paint(DARK).box(1.75, 0, -3.6, 0.6, 1.5, 3, 0.2);
}

// as high (56) and as broad (36 over the arms, legs 22) as the player of the original game: a broad, armoured body on human
// bones. BULK: how much wider each part is than drawn below, [depth, width], by joint (tests/size.js measures it)
const BULK = [[1.25, 1.5], [1.25, 1.66], [1.25, 1.35], ...[0, 1].flatMap(() => [[1.35, 1.35], [1.3, 1.3], [1, 1]]), ...[0, 1].flatMap(() => [[1.35, 1.45], [1.15, 1.4], [1.15, 1.35]])];
function broad(v) { for (let i = 0; i < v.length; i += 12) { const [a, b] = BULK[v[i + 11]]; v[i] *= a; v[i + 1] *= b; const x = v[i + 3] / a, y = v[i + 4] / b, l = Math.hypot(x, y, v[i + 5]) || 1; v[i + 3] = x / l; v[i + 4] = y / l; v[i + 5] /= l; } return v; }
// joints: 0 hips 1 chest 2 head 3-5 right arm, forearm, hand 6-8 left 9-11 right thigh, shin, foot 12-14 left
export const BODY = { hip: 27.6, waist: 2.6, neck: 17.4, shoulder: [-0.2, 13.7, 13.6], arm: 9.6, fore: 9, leg: [5.2, 13, 12.6], ankle: 2.9 };
export function robot(accent = [0.7, 0.24, 0.05]) {
  const s = new Shape(), P = [...accent, 0.35], Q = [accent[0] * 0.5, accent[1] * 0.5, accent[2] * 0.5, 0.35], EYE = [1, 0.35, 0.08, 0.3, 1];
  // hips
  s.on(0).paint(DARK).loft([[2.6, 2.9, 4.4], [0.6, 3.3, 5], [-1.6, 3.1, 4.6], [-3.6, 2.2, 2.4], [-4.4, 1.4, 1.2]], 2.8); s.paint(P).loft([[2.9, 3.1, 4.7], [2.4, 3.5, 5.2], [0.9, 3.65, 5.4], [0.4, 3.4, 5.1]], 2.8); s.paint(P).plate([[3, 0.7], [3.9, 0.3], [3.2, -2.6], [1.9, -4.3], [1.4, -3]], 2.6, 0.4); s.paint(STEEL).box(3.7, 0, 1.7, 0.5, 1.8, 1.1, 0.2);
  // belly: bands that slide over each other; ribcage, breastplates, back
  s.on(1).put().paint(BLACK).loft([[-1.4, 2.7, 4], [1, 2.6, 3.8], [5.4, 3, 4.5]], 2.5); s.paint(DARK); for (let i = 0; i < 3; i++) s.loft([[-0.5 + i * 1.75, 2.75, 3.9 + i * 0.12], [0, 3.05, 4.15 + i * 0.15].map((v, k) => k ? v : 0.1 + i * 1.75), [0.7 + i * 1.75, 3.05, 4.15 + i * 0.15], [0.95 + i * 1.75, 2.75, 3.9 + i * 0.12]], 2.7);
  s.paint(P).loft([[4.6, 3, 4.4], [5.2, 3.6, 5.1], [8, 4.2, 6.1], [11.2, 4.4, 6.8], [13.8, 4.1, 6.9], [15.6, 3.3, 5.4], [16.6, 2.4, 3.4]], 2.7, 24);
  for (const k of [-1, 1]) { s.paint(Q).put(tr(3.2, 2.95 * k, 11.7), rz(0.2 * k), ry(-0.06)).loft([[-2.7, 0.6, 1.7], [-2.2, 1.45, 2.4], [0.4, 1.7, 2.6], [2.2, 1.2, 2.4], [2.7, 0.5, 1.8]], 3.4); s.paint(BLACK).put(tr(3.55, 3.4 * k, 6.9), rz(0.35 * k)); for (let i = 0; i < 3; i++) s.box(0, 0, i * 0.85, 0.7, 2, 0.4, 0.05); }
  s.put().paint(EYE).put(tr(4.45, 0, 9)).turn([[0, 0.75], [0.35, 0.65], [0.35, 0]], 14); s.paint(STEEL).turn([[-0.6, 1.2], [0.35, 1.1], [0.45, 0.75]], 14); s.put().paint(DARK).loft([[6.2, 1.2, 2.6, -4], [7, 2, 3.6, -4.1], [13.6, 2.1, 4, -3.9], [15, 1.2, 3, -3.4]], 3.4); s.paint(STEEL).loft([[3, 0.5, 0.7, -3], [16, 0.5, 0.7, -5.7]], 2.6, 10); s.paint(BLACK); for (const y of [-2.2, 2.2]) for (let i = 0; i < 4; i++) s.box(-5.9, y, 9 + i * 1.1, 0.7, 2.1, 0.45, 0.05);
  s.paint(DARK).loft([[15.8, 2.4, 3.8, -0.3], [16.9, 1.9, 2.3, -0.2]], 2.4);
  // head: a skull-shaped helmet with a dark face and a glowing visor
  s.on(2).put().paint(BLACK).loft([[-2.2, 1.55, 1.6, -0.2], [1.6, 1.5, 1.55, 0]], 2, 14); s.paint(STEEL); for (const y of [-1.3, 1.3]) s.loft([[-1.6, 0.3, 0.3, 1.1, y], [1.4, 0.3, 0.3, 1.3, y * 1.15]], 2, 8);
  s.paint(P).loft([[1.5, 2.2, 1.9, -0.5], [2.6, 3, 2.6, -0.3], [4.6, 3.55, 2.95, -0.1], [6.2, 3.4, 2.85, -0.2], [7.4, 2.6, 2.2, -0.4], [8.1, 1.2, 1, -0.5]], 2.3, 22); s.paint(BLACK).loft([[2.3, 1.2, 1.7, 1.9], [3.4, 1.7, 2.3, 1.95], [5, 1.8, 2.5, 1.95], [5.8, 1.2, 2.2, 2]], 2.6); s.paint(EYE).loft([[3.95, 1.82, 2.3, 2.05], [4.7, 1.86, 2.4, 2.08]], 2.6); s.paint(DARK).loft([[0.6, 1.1, 1, 1.9], [1.3, 1.5, 1.6, 1.8], [2.7, 1.5, 2.1, 1.95]], 2.8);
  s.paint(STEEL); for (const y of [-2.9, 2.9]) s.put(tr(-0.4, y, 4.2), rz(T)).rod(-0.35, 0.35, 1.15, 14); s.put().paint(Q).loft([[6.6, 3.2, 0.5, -0.3], [8.45, 1.6, 0.35, -0.4]], 2.2, 12);
  for (const [j, k] of [[3, -1], [6, 1]]) {
    s.on(j).paint(BLACK).ball(0, 0, 0, 2.1); s.paint(P).put(tr(0, 0.7 * k, 0.1), rx(-0.22 * k)).loft([[-3.3, 1.9, 1.7], [-2.7, 2.6, 2.2], [-0.2, 2.9, 2.5], [1.6, 2.4, 2.1], [2.7, 1.1, 1]], 2.5);
    s.put().paint(DARK).loft([[-1.5, 1.5, 1.4], [-4.6, 1.8, 1.65], [-8.6, 1.2, 1.2]], 2.3, 14); s.paint(P).loft([[-4.2, 1.6, 1.5, 0.2], [-4.6, 2, 1.8, 0.15], [-6.6, 1.8, 1.65, 0.1], [-7.9, 1.4, 1.35]], 2.8); s.on(j + 1); fore(s, BODY.fore, P); s.on(j + 2); hand(s, -k, Q);
  }
  const [, a, b] = BODY.leg; for (const [j, k] of [[9, -1], [12, 1]]) {
    s.on(j).put().paint(BLACK).ball(0, 0, 0, 2.4); s.paint(DARK).loft([[-0.6, 2.1, 2.1], [-a + 0.4, 1.5, 1.5]], 2.2, 14); s.paint(P).loft([[-1, 2.2, 2.1, 0.2, 0.2 * k], [-1.7, 2.9, 2.6, 0.2, 0.3 * k], [-4.6, 3.05, 2.7, 0.3, 0.25 * k], [-8.4, 2.45, 2.2, 0.3], [-a + 2.3, 1.95, 1.85, 0.2], [-a + 1.9, 1.6, 1.6, 0.1]], 2.6); s.paint(Q).box(0.2, 2.75 * k, -4.6, 2.2, 0.6, 4.4, 0.2);
    s.on(j + 1).put().paint(BLACK).ball(0, 0, 0, 1.75); s.paint(Q).loft([[-1.7, 0.7, 1, 1.3], [-0.6, 1.1, 1.5, 1.3], [0.7, 1, 1.4, 1.2], [1.5, 0.5, 0.8, 1]], 2.6, 14); s.paint(DARK).loft([[-0.8, 1.4, 1.4], [-b + 0.6, 0.95, 0.95]], 2.2, 12); s.paint(P).loft([[-1.7, 1.5, 1.4, 0], [-2.3, 2, 1.8, -0.2], [-4.8, 2.35, 2.05, -0.45], [-8, 1.75, 1.6, -0.25], [-b + 2, 1.35, 1.35, 0], [-b + 1.6, 1.1, 1.15, 0]], 2.6);
    s.on(j + 2).put().paint(BLACK).ball(0, 0, 0, 1.35); s.paint(P).loft([[1.2, 1.4, 1.35, -0.3], [-0.6, 1.8, 1.6, -0.2], [-2.1, 2.3, 1.75, 0]], 2.6); s.paint(DARK).plate([[-2.6, -0.8], [0.6, 0.2], [2.4, -0.4], [5, -1.5], [5.6, -2.2], [5.4, -2.9], [-2.8, -2.9]], 3.5, 0.7); s.paint(RUBBER).box(1.3, 0, -2.75, 8.2, 3.6, 0.5, 0.15);
  }
  return broad(s.done());
}
// the second robot, the scout: narrow and angular, one round eye, blades on the shoulders; same bones, height and reach as the
// first, so that both are equally easy to hit
const SHELL = [0.115, 0.12, 0.13, 0.4], EYE1 = [0.07, 0.46, 0.42, 0.3, 1];
function thin(s, l, P) { s.put().paint(BLACK).ball(0, 0, 0, 1.5, 12); s.paint(STEEL).loft([[-0.8, 0.8, 0.8, 0.7], [-l + 0.4, 0.6, 0.6, 0.5]], 2, 10).loft([[-0.8, 0.6, 0.6, -0.9], [-l + 0.4, 0.5, 0.5, -0.5]], 2, 10); s.paint(P).plate([[0.9, -0.8], [2.7, -2], [2.2, -l + 2], [1.1, -l + 1]], 2.4, 0.4); s.paint(SHELL).loft([[-1.8, 1.3, 1.5], [-3, 1.7, 1.9], [-5, 1.2, 1.4]], 5, 16).loft([[-l + 1.8, 1.4, 1.4], [-l + 0.6, 1.3, 1.3]], 5, 16); }
export function scout(accent = [0.1, 0.27, 0.32]) {
  const s = new Shape(), P = [...accent, 0.35], Q = [...accent.map(v => v * 0.5), 0.35];
  s.on(0).paint(SHELL).loft([[2.6, 2.6, 4], [0.4, 3.4, 5.4], [-2.4, 2.6, 3.4], [-4.6, 1.2, 1.2]], 5, 20); s.paint(P).plate([[2.6, 1.8], [4.4, 0.8], [3.2, -3], [1.8, -4.8]], 3.2, 0.5); s.paint(STEEL); for (const k of [-1, 1]) s.put(tr(0, 5.2 * k, 0), rz(T * k)).rod(-0.8, 2.6, 1.5, 6); s.put();
  // an open spine with two struts, over it a wedge that widens to the shoulders
  s.on(1).put().paint(BLACK); for (let i = 0; i < 4; i++) s.box(-1, 0, 0.2 + i * 1.7, 3, 3.6, 1.2, 0.3); s.paint(STEEL); for (const k of [-1, 1]) s.loft([[-0.8, 0.55, 0.55, 1.4, 3 * k], [7, 0.55, 0.55, 2.2, 4.6 * k]], 2, 10);
  s.paint(SHELL).loft([[5.6, 2.6, 4.6, -0.4], [8, 4, 7.2, -0.2], [13.4, 4.4, 10, 0], [15.4, 3.4, 9.2, 0], [16.6, 2.2, 5, 0]], 5, 24); for (const k of [-1, 1]) { s.paint(P).put(tr(2.6, 4.4 * k, 11.2), rz(0.3 * k), rx(-0.18 * k)).plate([[0, -4.6], [2.2, -3], [2.9, 1.8], [1.6, 4.2], [-1, 4.2]], 6, 0.7); s.paint(BLACK).put(tr(5, 3.4 * k, 8.2), rz(0.3 * k)).box(0, 0, 0, 0.5, 2.6, 0.5, 0.08).box(0, 0, 1, 0.5, 2.6, 0.5, 0.08); }
  s.put().paint(Q).plate([[-3.4, 6.6], [-6.4, 8], [-7.4, 14], [-5.4, 17.4], [-3.4, 16.4]], 3.4, 0.6); s.paint(EYE1).box(-7.2, 0, 11.4, 0.3, 0.7, 3.4, 0.08); s.paint(STEEL).box(4.3, 0, 11.4, 1, 1.2, 6, 0.3);
  // a long low head, pointed in front, one big lens a little to the right, two swept-back blades
  s.on(2).put().paint(BLACK).loft([[-2, 1.4, 1.4, -0.3], [1.8, 1.2, 1.2, 0]], 2, 12); s.paint(SHELL).loft([[1.2, 2.6, 2, 0.6], [2.6, 4.6, 3.2, 0.5], [5, 4.9, 3.5, 0.1], [6.8, 3.7, 2.7, -0.5], [7.6, 2.2, 1.6, -0.9]], 4, 20); s.paint(P).plate([[4.9, 5.4], [1.4, 8], [-3.6, 7.6], [-5, 5.8], [-2, 6.4], [1.6, 6.6]], 2, 0.4);
  s.paint(STEEL).put(tr(4.4, -0.9, 4)).turn([[-0.8, 2.2], [0.9, 2.1], [1.2, 1.6]], 18); s.paint(EYE1).turn([[0.7, 0], [1.05, 0.9], [0.8, 1.6]], 18, true); s.paint([1, 0.3, 0.1, 0, 1]).put(tr(5, 2.2, 4.7)).rod(-0.3, 0.2, 0.42, 8); s.put(); for (const k of [-1, 1]) s.paint(P).put(tr(-1, 3.6 * k, 4.6), rz(0.16 * k)).plate([[2, -1], [2.4, 1], [-4.4, 3.4], [-5.4, 2.6], [-1.6, -1.2]], 0.7, 0.15);
  for (const [j, k] of [[3, -1], [6, 1]]) {
    s.on(j).put().paint(BLACK).ball(0, 0, 0, 2, 12); s.paint(P).put(tr(0, 1.8 * k, 0.6), rx(-0.3 * k)).plate([[3.4, -2.6], [4, 1], [1.6, 3.4], [-3.2, 4.2], [-4.8, 2.6], [-2.6, -3.6], [0.4, -4.6]], 1.5, 0.4); s.paint(SHELL).put(tr(0, 0.2 * k, 0.4)).loft([[-1.8, 2.2, 1.8], [1, 2.6, 2.1], [2.6, 1.6, 1.3]], 4, 16);
    s.put().paint(STEEL).loft([[-1.4, 0.9, 0.9, 0.6], [-BODY.arm + 0.6, 0.7, 0.7, 0.4]], 2, 10); s.paint(SHELL).loft([[-3.2, 1.5, 1.4], [-4.4, 1.9, 1.7], [-7.6, 1.3, 1.3]], 5, 16); s.on(j + 1); thin(s, BODY.fore, P); s.on(j + 2); hand(s, -k, Q);
  }
  const [, a, b] = BODY.leg; for (const [j, k] of [[9, -1], [12, 1]]) {
    s.on(j).put().paint(BLACK).ball(0, 0, 0, 2.5, 12); s.paint(STEEL).loft([[-1, 1.2, 1.2, -1], [-a + 0.6, 0.9, 0.9, -0.6]], 2, 10); s.paint(SHELL).loft([[-1.4, 2.4, 2.2, 0.4, 0.4 * k], [-3.4, 3, 2.7, 0.5, 0.5 * k], [-a + 3, 1.9, 1.8, 0.3], [-a + 2, 1.4, 1.4, 0.2]], 5, 20); s.paint(P).put(tr(0, 3.2 * k, -4.6), rx(0.08 * k)).plate([[2.6, 3], [3, -1.6], [0.8, -5], [-2, -2.4], [-2.4, 2.6]], 1.1, 0.3);
    s.on(j + 1).put().paint(BLACK).ball(0, 0, 0, 2, 12); s.paint(P).plate([[1.2, 2.4], [2.8, 1.2], [2.6, -1.4], [1.2, -2]], 2.8, 0.4); s.paint(STEEL).loft([[-0.8, 1, 1], [-b + 0.6, 0.8, 0.8]], 2, 10); s.paint(SHELL).loft([[-2.4, 1.8, 1.9, 0.2], [-4, 2.4, 2.4, 0], [-b + 3.4, 1.6, 1.7, 0.1], [-b + 2, 1.3, 1.4, 0.1]], 5, 18); s.paint(P).plate([[-1.6, -2.4], [-4.4, -4], [-3.6, -6], [-1.4, -8.6]], 1.6, 0.3);
    s.on(j + 2).put().paint(BLACK).ball(0, 0, 0, 1.5, 12); s.paint(SHELL).plate([[-2.8, -0.8], [-1, 1], [1.8, 0.8], [6.4, -1.7], [6.8, -2.5], [6.2, -2.9], [-3.2, -2.9]], 3.6, 0.6); s.paint(P).plate([[1.6, 1.1], [5.6, -1], [5.4, -1.8], [1.4, -0.4]], 2.2, 0.3); s.paint(RUBBER).box(1.5, 0, -2.75, 8.6, 3.8, 0.5, 0.15);
  }
  return s.done();
}
// the heavy robot of the last mission: on the same joints as the others (drawn larger: `f.big` in limbs.js), but a walking strongbox: no neck,
// thick plates with scuffed warning edges, a slit for an eye, and on its back the hot vents, the one place without armour
const IRON = [0.085, 0.088, 0.09, 0.22], PLATE = [0.125, 0.12, 0.105, 0.2], WARN = [0.3, 0.19, 0.035, 0.18], HOT = [1, 0.3, 0.05, 0.2, 1], SLIT = [1, 0.1, 0.04, 0.2, 1];
export function giant() {
  const s = new Shape(), bolts = (x, y, z, n, dy) => { s.paint(STEEL); for (let i = 0; i < n; i++) s.put(tr(x, y + i * dy, z)).rod(-0.2, 0.35, 0.45, 6); s.put(); };
  // hips: a broad girdle with a hanging apron plate, in front and on both sides
  s.on(0).put().paint(IRON).loft([[3, 5, 8], [0.5, 5.8, 9.2], [-2.4, 5, 7.4], [-4.6, 3, 3.6]], 3.6, 24); s.paint(PLATE).plate([[5.2, 2.6], [6.9, 1.8], [6.2, -4.6], [4.4, -7], [3.6, -4]], 6.4, 0.6); s.paint(WARN).box(6.5, 0, 1.2, 0.5, 5.6, 0.9, 0.15); for (const k of [-1, 1]) s.paint(PLATE).put(tr(0, 9.4 * k, -1), rx(0.18 * k)).plate([[3.6, 2.6], [4.2, -2.6], [0, -5.6], [-4.2, -2.6], [-3.6, 2.6]], 1.4, 0.4); s.put();
  // belly of thick rings, over it the strongbox: a slab of a chest that juts forward
  s.on(1).put().paint(BLACK).loft([[-1.6, 4.4, 7], [6, 4.8, 7.6]], 3, 20); s.paint(IRON); for (let i = 0; i < 3; i++) s.loft([[0.1 + i * 1.9, 4.8, 7.3], [0.4 + i * 1.9, 5.5, 8], [1.3 + i * 1.9, 5.5, 8], [1.6 + i * 1.9, 4.8, 7.3]], 3, 20);
  s.paint(PLATE).loft([[4.8, 5.2, 8.4, 0.3], [6.4, 7.4, 11, 0.5], [10, 8.4, 12.6, 0.7], [15.4, 8.2, 12.8, 0.3], [18.4, 6.4, 10.6, -0.4], [19.4, 4.6, 8, -0.8]], 4.2, 28);
  s.paint(IRON).put(tr(8.3, 0, 11), ry(-0.1)).plate([[0, -4.6], [1.5, -3.8], [1.8, 3.4], [0.4, 4.8]], 17.6, 0.5); s.paint(WARN).put(tr(9.5, 0, 15.2)).box(0, 0, 0, 0.5, 16, 0.9, 0.15).box(-0.3, 0, -7.9, 0.5, 13, 0.8, 0.15); s.paint(BLACK).put(tr(10, 0, 10.9)); for (let i = 0; i < 4; i++) s.box(-0.25, 0, -2.2 + i * 1.5, 0.6, 7, 0.6, 0.1); s.put(); for (const k of [-1, 1]) bolts(9.7, 6.6 * k, 13.6, 1, 0), bolts(9.5, 6.6 * k, 8.6, 1, 0);
  // the back: two tanks, and between them the open vents that glow
  s.paint(BLACK).loft([[6, 2.4, 6.4, -7.4], [17, 2.6, 6.8, -7]], 4, 18); for (const k of [-1, 1]) { s.paint(IRON).put(tr(-8.4, 7.6 * k, 11.4), ry(T)).turn([[-7, 0], [-7, 1.8], [-6, 3], [5.6, 3], [6.8, 1.8], [6.8, 0]], 16); s.paint(WARN).put(tr(-8.4, 7.6 * k, 14), ry(T)).turn([[-0.5, 3.02], [-0.5, 3.25], [0.5, 3.25], [0.5, 3.02]], 16); s.paint(STEEL).put(tr(-7.4, 6.2 * k, 19), ry(-0.5)).rod(-0.5, 3.6, 0.7, 10); }
  s.put().paint(HOT); for (let i = 0; i < 4; i++) s.box(-9.7, 0, 7.6 + i * 2.2, 0.5, 6.4, 0.9, 0.1); s.paint(IRON); for (let i = 0; i < 5; i++) s.put(tr(-10.1, 0, 6.5 + i * 2.2), ry(0.5)).box(0, 0, 0, 1.6, 7.4, 0.4, 0.08); s.put();
  // the head: sunk between the shoulders, a helmet like the front of an engine, one long slit
  s.on(2).put().paint(BLACK).loft([[-2, 3.4, 4], [1.6, 3, 3.6]], 2.6, 16); s.paint(PLATE).loft([[-0.6, 4, 4.6, 0.8], [1.4, 5, 5.2, 1], [4, 5, 5, 0.9], [5.8, 4, 4.2, 0.3], [6.6, 2.4, 2.8, -0.2]], 3.8, 24); s.paint(BLACK).loft([[2, 1.6, 4, 5], [4, 1.5, 3.9, 4.9]], 4, 18); s.paint(SLIT).box(6.45, 0, 3.05, 0.5, 6, 0.75, 0.1); s.paint(IRON).put(tr(5.9, 0, 4.9), ry(0.25)).box(0, 0, 0, 2.6, 8.8, 0.9, 0.25).put(tr(5.4, 0, 0.5), ry(-0.2)).plate([[0, -1.9], [1.6, -1.2], [1.3, 1.1], [0, 1.4]], 6.2, 0.35); s.put();
  for (const [j, k] of [[3, -1], [6, 1]]) {
    // shoulders like anvils; arms of pistons and plates
    s.on(j).put().paint(BLACK).ball(0, 0, 0, 3.2, 14); s.paint(PLATE).put(tr(-0.2, 2.2 * k, 1.8), rx(-0.16 * k)).loft([[-5, 4.6, 2.6], [-3.6, 6, 4.2], [0.6, 6.4, 4.8], [3.4, 5.4, 4.2], [4.6, 3.4, 2.6]], 4, 22); s.paint(WARN).put(tr(-0.2, 2.2 * k, 1.8), rx(-0.16 * k)).loft([[-3.5, 6.12, 4.32], [-2.6, 6.3, 4.5]], 4, 22); s.paint(STEEL).put(tr(-0.2, 6.9 * k, 2.2), rz(T)).rod(-0.5, 0.5, 1.5, 8);
    s.put().paint(IRON).loft([[-2, 2.6, 2.6], [-5, 3.1, 3], [-9, 2.3, 2.3]], 3, 18); s.on(j + 1).put().paint(BLACK).ball(0, 0, 0, 2.5, 12); s.paint(PLATE).loft([[-0.6, 2.6, 2.6], [-1.8, 3.6, 3.5], [-5.4, 3.5, 3.4], [-7.6, 2.5, 2.5]], 3.8, 20); s.paint(WARN).loft([[-6.1, 3.35, 3.25], [-6.8, 3.1, 3]], 3.8, 20); s.paint(STEEL).put(tr(-2.9, 0, -4), ry(T)).rod(-2.6, 2.6, 0.7, 10); s.put().paint(STEEL).loft([[-7.4, 2, 2], [-8.6, 1.9, 1.9]], 2.4, 14); s.on(j + 2); hand(s, -k, IRON);
  }
  const [, a, b] = BODY.leg; for (const [j, k] of [[9, -1], [12, 1]]) {
    // legs like pillars, a knee plate, feet that cover the floor
    s.on(j).put().paint(BLACK).ball(0, 0, 0, 3.6, 14); s.paint(IRON).loft([[-1, 3.4, 3.4, 0, 0.8 * k], [-a + 1, 2.8, 2.8, 0, 0.4 * k]], 3, 18); s.paint(PLATE).loft([[-1.4, 3.6, 3.4, 0.6, 1.4 * k], [-2.6, 4.9, 4.3, 0.7, 1.6 * k], [-7.6, 4.6, 4.1, 0.6, 1.2 * k], [-a + 2.4, 3.4, 3.2, 0.4, 0.6 * k]], 4, 22);
    s.on(j + 1).put().paint(BLACK).ball(0, 0, 0, 2.9, 12); s.paint(WARN).plate([[2.4, 2.6], [4.6, 1.2], [4.3, -2], [2.4, -3.2]], 4.6, 0.5); s.paint(IRON).loft([[-1, 2.6, 2.6], [-b + 1, 2.2, 2.2]], 3, 16); s.paint(PLATE).loft([[-2.4, 3, 3, 0], [-3.6, 4.2, 4, -0.2], [-7.4, 4.4, 4.2, -0.2], [-b + 1.6, 3.6, 3.6, 0]], 4, 22); s.paint(STEEL).put(tr(-4.4, 0, -5.6), ry(T)).rod(-3.4, 3.4, 0.8, 10);
    s.on(j + 2).put().paint(BLACK).ball(0, 0, 0, 2.4, 12); s.paint(IRON).plate([[-4.6, -2.9], [-4.6, -0.8], [-2.4, 1.6], [2, 1.6], [6.2, -0.6], [7.6, -2], [7.6, -2.9]], 7.4, 0.7); s.paint(WARN).box(7.3, 0, -2, 0.7, 5.8, 0.8, 0.15); s.paint(RUBBER).box(1.4, 0, -2.75, 12, 7.2, 0.5, 0.15);
  }
  return s.done();
}
// your own arms: 0 right forearm 1 hand, 2 left forearm 3 hand, 4 and 5 upper arms (hanging from the elbow towards the shoulder);
// slimmer than on the figures, so that they do not fill the picture
const SLIM = 0.74, slim = v => { for (let i = 0; i < v.length; i += 12) if (v[i + 11] !== 1 && v[i + 11] !== 3) { v[i] *= SLIM; v[i + 1] *= SLIM; } return v; };
export function scoutArms(accent) { const s = new Shape(), P = [...accent, 0.35], Q = accent.map(v => v * 0.5).concat(0.35); for (const [j, k, u] of [[0, 1, 4], [2, -1, 5]]) { s.on(j); thin(s, BODY.fore, P); s.on(j + 1); hand(s, k, Q); s.on(u).paint(STEEL).loft([[0, 0.9, 0.9], [-26, 1.1, 1.1]], 2, 10); s.paint(SHELL).loft([[-2.4, 1.6, 1.5], [-4, 2.2, 2], [-26, 2.3, 2.2]], 5, 16); } return slim(s.done()); }
// grasp (pose.js): how the left thumb lies on this weapon. Joint 6 is that thumb, 7 the ordinary one, for reloading
export function arms(accent, kind, grasp, trigger) { if (kind) { const s = new Shape(), g = accent.reduce((a, b) => a + b) / 3, P = [...accent.map(v => (v * 0.55 + g * 0.45) * 0.85), 0.27]; for (const [j, k, u] of [[0, 1, 4], [2, -1, 5]]) { s.on(j); const n0 = s.v.length; FORE[kind](s, BODY.fore, P); for (let i = n0; i < s.v.length; i += 12) { s.v[i] *= 0.84; s.v[i + 1] *= 0.84; } s.on(j + 1); if (j === 2 && grasp) { HAND[kind](s, k, P, { only: 'hand' }); s.on(6); HAND[kind](s, k, P, { only: 'thumb', ...grasp }); s.on(7); HAND[kind](s, k, P, { only: 'thumb' }); } else HAND[kind](s, k, P, { trigger: trigger && j === 0 }); s.on(u); if (kind === 'tactical') { s.cloth = true; s.paint([0.062, 0.064, 0.068, 0.05]).loft([[0, 1.7, 1.7], [-3, 2.2, 2.1], [-26, 2.7, 2.6]], 2.2, 22); s.cloth = false; } else s.paint(DARK).loft([[0, 2, 2], [-3, 2.6, 2.5], [-26, 3, 2.9]], 2.3, 18); } return s.done(); }
  const s = new Shape(), P = [...accent, 0.35], Q = accent.map(v => v * 0.55).concat(0.35); for (const [j, k, u] of [[0, 1, 4], [2, -1, 5]]) { s.on(j); fore(s, BODY.fore, P); s.on(j + 1); hand(s, k, Q); s.on(u).paint(DARK).loft([[0, 1.3, 1.3], [-26, 1.8, 1.8]], 2.2, 14); s.paint(P).loft([[-2, 1.7, 1.6], [-2.6, 2.1, 2], [-6, 2.3, 2.2], [-26, 2.4, 2.3]], 2.6); } return slim(s.done()); }
// the battle rifle has several shapes to choose from (rifle.js; menu "Your rifle"); '' = the first one. Only a look: nothing else about it changes
const FIRST = NEAR.rifle; let look = ''; export const shapeOf = name => name === 'rifle' && look ? name + '-' + look : name;
export function dress(k) { look = RIFLES[k] ? k : ''; Object.assign(HELD.rifle, look ? { sight: RIFLES[look].high, mz: RIFLES[look].mz || [34.9, 2.2], fore: RIFLES[look].fore || [13.9, 0, -1] } : { sight: 4.5, mz: [32.4, 2.2], fore: [13.4, 0, -0.5] }); HELD.rifle.line = RIFLES[look]?.line || 0; HELD.rifle.dip = RIFLES[look]?.dip || 0; FITS.laser.rifle = RIFLES[look]?.laser || [15.6, -0.75]; NEAR.rifle = look ? { at: RIFLES[look].near || [16.5, -5.4, -7.9], roll: 0.1, aim: 0 } : FIRST; return look; }
export function gun(name) { const s = new Shape(); s.on(0); CERAM = COAT[name]; if (shapeOf(name) !== name) (RIFLES[look].make || newRifle)(s, RIFLES[look], { guard, flash }); else GUNS[name](s); return s.done(); }
export const GUNNAMES = Object.keys(GUNS);
// a rocket in the air (its middle at 0), and the noise maker
// the hit zones as thin frames standing across the line of sight (y to the left, z up, height 1): main.js stretches and turns them
export function zones(frames) { const s = new Shape(), C = { head: [1, 0.12, 0.08], body: [1, 0.62, 0.05], arm: [0.12, 0.42, 1], leg: [0.15, 0.8, 0.14] }; s.on(0); for (const [k, a, b, lo, hi] of frames) { s.paint([...C[k.slice(0, 3)] || C[k], 0.1]); const w = 0.45, l = -b + 0.3, r = -a - 0.3, z0 = lo * 56 + 0.3, z1 = hi * 56 - 0.3, y = (l + r) / 2, z = (z0 + z1) / 2; for (const q of [z0, z1]) s.box(0, y, q, w, r - l + w, w); for (const q of [l, r]) s.box(0, q, z, w, w, z1 - z0); } return s.done(); }
export function thing(name) { const s = new Shape();
  if (name === 'grenade') { s.paint(CORE).put(tr(0, 0, 1.7), ry(T)).turn([[-2.2, 0], [-2.2, 1.1], [-1.4, 1.7], [1.2, 1.7], [2, 1.1], [2, 0]], 12); s.paint([1, 0.45, 0.1, 0, 1]).turn([[-0.3, 1.74], [-0.3, 1.86], [0.3, 1.86], [0.3, 1.74]], 12); return s.done(); }
  if (name === 'mine') { s.paint(CORE).put(ry(-T)).turn([[0, 0], [0, 5.2], [0.9, 5.2], [1.9, 3.6], [2, 0]], 12); s.put().paint(STEEL); for (let i = 0; i < 3; i++) s.put(rz(i * 2.094)).box(5.2, 0, 0.5, 2.6, 1.4, 0.7, 0.2); s.put().paint([1, 0.12, 0.05, 0, 1]).ball(0, 0, 2.2, 0.75, 8); return s.done(); }
  if (name === 'missile') { s.paint(CERAM).turn([[-4, 1], [2, 1.2], [4, 0.9], [6.4, 0]], 8); s.paint(GOLD).turn([[-1, 1.12], [-1, 1.24], [0, 1.28], [0, 1.16]], 8); s.paint(CORE); for (let i = 0; i < 3; i++) s.put(rx(i * 2.094)).plate([[-2.6, 0.8], [-5.6, 2.8], [-6.2, 2.8], [-5.4, 0.8]], 0.25, 0.05); s.put().paint([1, 0.75, 0.3, 0, 1]).turn([[-10.5, 0], [-6.4, 0.8], [-4, 0.6], [-4, 0]], 8); } else { s.paint(DARK).put(tr(0, 0, 2), ry(-T)).turn([[-2, 0], [-2, 1.8], [-1.4, 2.2], [1.4, 2.2], [2, 1.8], [2, 0]], 14); s.put(tr(0, 0, 2)).paint(YELLOW).box(0, 0, 0, 4.7, 4.7, 0.9, 0.2); s.paint([1, 0.2, 0.1, 0, 1]).ball(0, 0, 2.2, 0.7, 8); } return s.done(); }
// the colour of each gun's shots in the air ('trace-pistol' ...)
export const TRACE = { pistol: [0.3, 0.8, 1], shotgun: [1, 0.5, 0.1], double: [1, 0.16, 0.24], chain: [0.6, 1, 0.2], smg: [0.2, 1, 0.65], rifle: [1, 0.9, 0.55], revolver: [1, 0.35, 0.2] };
// what can be fitted to a gun. silencer: from its muzzle forward (x); laser: a small box under the barrel; long: a block under the
// magazine; beam: a line one unit long; spot: where it ends
// a hood from x0 to x1 that one looks through: its opening is 2 * w wide, from z0 to z1, its upper corners rounded with r, the lower ones with q; d: how thick
function windowed(s, x0, x1, w, z0, z1, r, q, d) {
  s.paint(BLACK); const mx = (x0 + x1) / 2, L = x1 - x0; s.box(mx, 0, z0 - d / 2, L, (w - q) * 2 + 0.02, d, 0.03).box(mx, 0, z1 + d / 2, L, (w - r) * 2 + 0.02, d, 0.03);
  for (const k of [-1, 1]) { s.put().box(mx, k * (w + d / 2), (z0 + q + z1 - r) / 2, L, d, z1 - r - z0 - q + 0.02, 0.03); s.put(tr(0, k * (w - r), z1 - r)); bend(s, x0, x1, r, r + d, k > 0 ? 0 : T, k > 0 ? T : 2 * T, 8); s.put(tr(0, k * (w - q), z0 + q)); bend(s, x0, x1, q, q + d, k > 0 ? -T : 2 * T, k > 0 ? 0 : 3 * T, 4); } s.put();
}
const BAND = [0.13, 0.022, 0.016, 0.285], TRIM = [0.085, 0.088, 0.095, 0.32], LASER = [1, 0.05, 0.03, 0, 1];      // (TRIM: their rings and edges: dark, no bright steel)
export function extra(name) {
  const s = new Shape(); if (name === 'silencer') { s.paint(CORE).turn([[-1.2, 0], [-1.2, 1.1], [-0.8, 1.35], [6.8, 1.35], [7.3, 1.1], [7.3, 0.45], [6.4, 0.4], [6.4, 0]], 14); s.paint(TRIM).turn([[-0.7, 1.4], [-0.3, 1.5], [0.4, 1.5], [0.8, 1.4]], 14).turn([[5.6, 1.4], [5.8, 1.48], [6.4, 1.48], [6.6, 1.4]], 14); }
  if (name === 'laser') { s.paint(CORE).box(0, 0, 0, 3.4, 1.1, 1.1, 0.25); s.paint(TRIM).box(0, 0, 0.7, 2, 0.8, 0.5, 0.1); s.paint(LASER).put(tr(1.6, 0, 0)).rod(0, 0.25, 0.28, 10, 0.05); }
  if (name === 'mines') { s.paint(CORE).box(-1.6, -1.35, -0.1, 1.5, 1.3, 0.7, 0.1).box(1.7, -1.35, -0.1, 1.1, 1.3, 0.7, 0.1).pipe(-3, 3.6, 1.05, 0.75, 10); s.paint(TRIM).box(-1.6, 0, 0, 2.6, 2.4, 2.2, 0.3).box(1.4, -0.9, 0, 2, 1, 0.9, 0.15); s.paint([1, 0.12, 0.05, 0, 1]).box(-1.6, 1.24, 0, 1.4, 0.08, 0.35, 0.02); }
  // a drum tight under the gun (after the user's picture, 2027-01-01): a short neck that goes into the gun, the flat side looks forward; a raised rim, curved slots, a hub with three pockets, a dull red
  // band between the two halves. 0 is the underside of the gun ('long' is the block that lengthens the shotgun's tube)
  if (name === 'drum') {
    s.soft = true; s.paint(CORE).plate([[-1.65, 1], [1.65, 1], [1.65, -0.5], [1.3, -1.7], [-1.3, -1.7], [-1.65, -0.5]], 1.72, 0.2); s.paint(BLACK).plate([[-1.85, -0.15], [1.85, -0.15], [1.85, -0.6], [-1.85, -0.6]], 1.95, 0.12); s.paint(TRIM); for (const k of [-1, 1]) for (const x of [-0.75, 0, 0.75]) s.box(x, k * 0.86, -1.05, 0.3, 0.14, 0.75, 0.05);
    const c = tr(0, 0, -3.75); s.put(c).paint(BAND).turn([[-0.75, 2.5], [-0.75, 2.84], [0.75, 2.84], [0.75, 2.5]], 40); s.paint(BLACK); for (const k of [-1, 1]) { const q = k > 0 ? c : all(c, rz(T * 2)); s.put(q).paint(BLACK).turn([[0.5, 2.6], [0.5, 2.98], [0.62, 3.1], [1.3, 3.1], [1.46, 2.95], [1.46, 2.58], [1.34, 2.48], [1.34, 0]], 40);
      s.paint(HOLE).turn([[1.345, 1.45], [1.35, 1.46], [1.35, 2.16], [1.345, 2.17]], 36); s.paint(CORE); for (let i = 0; i < 6; i++) { const a = i * T / 1.5; bend(s, 1.3, 1.47, 1.42, 2.2, a - 0.13, a + 0.13, 2); } hoop(s, 1.3, 1.5, 1.18, 1.5, 32); hoop(s, 1.3, 1.47, 2.12, 2.34, 36);
      s.paint(HOLE); for (let i = 0; i < 3; i++) { const a = i * T / 0.75 + T; bend(s, 1.3, 1.36, 0.62, 1.05, a - 0.62, a + 0.62, 5); } s.paint(TRIM).turn([[1.34, 0.5], [1.56, 0.46], [1.62, 0.36], [1.62, 0]], 18); s.paint(HOLE).turn([[1.63, 0.16], [1.63, 0]], 6); s.paint(CORE); for (let i = 0; i < 6; i++) { const a = (i + 0.5) * T / 1.5; s.put(all(q, tr(0, Math.cos(a) * 2.74, Math.sin(a) * 2.74))).rod(1.4, 1.54, 0.13, 8, 0.03); } } s.put();
  }
  if (name === 'long') { s.paint(CORE).box(0, 0, 0, 2.7, 1.7, 3, 0.25); s.paint(TRIM).box(0, 0, -1.6, 3, 1.9, 0.5, 0.15).box(0, 0, 1.2, 2.9, 1.85, 0.35, 0.1); }
  // sights: their foot at 0, the middle of the window or glass `EYE` above it
  // the two open sights, after the user's chart (2027-01-01). Red eye: small, an arched hood round a small window, a knob and a battery cap on its right
  if (name === 'red') {
    s.soft = true; s.paint(CORE).box(0.2, 0, 0.3, 4.2, 1.9, 0.6, 0.12); s.paint(BLACK).plate([[-1.9, 0.5], [-1.75, 1.15], [-0.7, 1.4], [1.9, 1.4], [2.3, 1], [2.3, 0.5]], 2.3, 0.16); windowed(s, 0.1, 1.9, 1.05, 1.42, 3.22, 0.95, 0.24, 0.3); s.paint(TRIM).plate([[-0.05, 1.3], [-0.05, 2.4], [0.25, 3], [0.25, 1.3]], 0.2, 0.05, 1.28).plate([[-0.05, 1.3], [-0.05, 2.4], [0.25, 3], [0.25, 1.3]], 0.2, 0.05, -1.28);
    s.put(tr(1, -1.1, 0.95), rz(-T)).paint(CORE).rod(0, 0.55, 0.42, 16, 0.07).paint(TRIM).rod(0.5, 0.62, 0.26, 12, 0.03).put(tr(-0.5, -1.1, 0.9), rz(-T)).paint(CORE).rod(0, 0.3, 0.27, 12, 0.05).put(); s.paint(HOLE).box(-1.1, 0, 1.3, 0.5, 0.5, 0.12, 0.02); s.paint(LASER).box(-1.1, 0, 1.34, 0.18, 0.18, 0.09, 0.01);
  }
  // Holo: a long block with a deep square hood round a large window, behind it the battery case with a knob between two screws, two round buttons on its right, a lever clamp on its left
  if (name === 'holo') {
    s.soft = true; s.paint(CORE).box(0, 0, 0.3, 5.6, 2, 0.6, 0.12); s.paint(BLACK).plate([[-2.9, 0.45], [-2.9, 1.25], [-2.6, 1.5], [3, 1.5], [3, 0.45]], 3, 0.16); windowed(s, -0.6, 2.7, 1.42, 1.5, 3.9, 0.42, 0.3, 0.3); both(s, 1.6, y => s.paint(BLACK).plate([[-1.5, 1.3], [-0.5, 3.3], [-0.5, 1.3]], 0.28, 0.07, y));
    s.paint(CORE).put(tr(-2.9, 0, 0.98), rz(T * 2)).rod(-0.05, 0.32, 0.3, 14, 0.06); for (const k of [-1, 1]) s.put(tr(-2.9, k * 1.02, 0.85), rz(T * 2)).paint(TRIM).rod(-0.05, 0.12, 0.2, 10, 0.03).paint(HOLE).rod(0.1, 0.13, 0.08, 6, 0);
    for (const x of [-1.5, -0.3]) s.put(tr(x, -1.45, 0.98), rz(-T)).paint(TRIM).rod(0, 0.28, 0.42, 16, 0.05).paint(HOLE).rod(0.25, 0.3, 0.24, 12, 0); s.put().paint(CORE).box(1.5, 1.6, 0.55, 1.5, 0.35, 0.55, 0.08).box(1.5, -1.6, 0.55, 1.5, 0.35, 0.55, 0.08);
  }
  // what floats in their windows, drawn in light: a point; a ring with four marks and a point
  if (name === 'point') { s.paint(LASER); s.put(tr(0.9, 0, EYE.red)).rod(-0.02, 0.02, 0.1, 14, 0).put(); }
  if (name === 'rings') { s.paint(LASER).put(tr(0.9, 0, EYE.holo)).rod(-0.02, 0.02, 0.055, 12, 0); hoop(s, -0.02, 0.02, 0.5, 0.56, 32); for (let i = 0; i < 4; i++) s.put(tr(0.9, 0, EYE.holo), rx(i * T)).box(0, 0, 0.64, 0.03, 0.06, 0.16, 0); s.put(); }
  if (['red', 'holo', 'p2x', 'scope', 'heat'].includes(name)) s.paint(CORE).box(0.2, 0, -0.45, 3.2, 1.5, 1, 0.1);      // (a riser: sinks into the gun where it is not needed)
  const tube = (r, a, b, eye, rings) => { s.soft = true; s.paint(CORE).box((rings[0][0] + rings[1][0]) / 2, 0, 0.2, rings[1][0] - rings[0][0] + 1, 1.5, 0.45, 0.1);      // (rings: [x, radius of the tube there])
    for (const [x, R] of rings) { s.put().paint(CORE).box(x, 0, 0.8, 0.8, 0.8, 1.2, 0.08); s.paint(TRIM).put(tr(0, 0, 2.3)).turn([[x - 0.38, R - 0.04], [x - 0.38, R + 0.12], [x - 0.3, R + 0.2], [x + 0.3, R + 0.2], [x + 0.38, R + 0.12], [x + 0.38, R - 0.04]], 18); for (const k of [-1, 1]) s.box(x, k * (R + 0.2), 0, 0.5, 0.3, 0.5, 0.06); } s.put(); s.paint(BLACK).put(tr(0, 0, 2.3)).turn([[a, 0], [a, eye], [a + 0.3, eye + 0.1], [a + 1.6, eye + 0.1], [a + 2.3, 0.78], [b - 2.6, 0.78], [b - 1.6, r], [b - 0.2, r], [b, r - 0.12], [b, r - 0.3], [b - 0.5, r - 0.34], [b - 0.5, 0]], 18); s.paint(TRIM).put(tr(0.3, 0, 3), rz(0)).rod(-0.5, 0.5, 0.42, 10, 0.06).put(); s.paint([0.06, 0.1, 0.16, 0.9]).put(tr(0, 0, 2.3)).turn([[b - 0.42, r - 0.34], [b - 0.3, 0]], 16); s.put(); };
// the 2x scope, after the user's picture (2027-01-01): short and thick; a wide smooth front with blue glass deep in it, an eight-sided block in the middle with ribbed knobs on top and on the right and a large
  // dial on the left, a thick rear half that ends in a ribbed ring; one foot, clamped to the rail with two screws
  if (name === 'p2x') {
    const c = tr(0, 0, EYE.p2x), ribs = (m, x0, x1, r, n) => { s.put(m).turn([[x0, 0], [x0, r - 0.1], [x0 + 0.08, r], [x1 - 0.08, r], [x1, r - 0.1], [x1, 0]], n); for (let i = 0; i < n / 2; i++) s.put(all(m, rx(i * 4 * T * 2 / n))).box((x0 + x1) / 2, 0, r, (x1 - x0) * 0.82, r * 0.24, 0.16, 0.04); };
    s.soft = true; s.put(c).paint(BLACK).turn([[0.9, 0], [0.9, 1.02], [1.25, 1.2], [1.6, 1.24], [3.9, 1.24], [4, 1.18], [4, 1.05], [2.9, 0.98], [2.9, 0]], 36).paint(CORE).turn([[2.95, 0.98], [3.05, 0.98], [3.05, 0.8], [2.95, 0.8]], 28).paint([0.02, 0.1, 0.2, 0.75]).turn([[2.9, 0.84], [3.02, 0.6], [3.06, 0]], 28);
    s.paint(BLACK).turn([[-2.75, 0], [-2.75, 1.08], [-2.68, 1.14], [-1.2, 1.14], [-1.05, 1.05], [-0.7, 1], [-0.7, 0]], 36); s.paint(CORE).turn([[-1.34, 1.13], [-1.34, 1.18], [-1.22, 1.18], [-1.22, 1.13]], 36); ribs(c, -3.65, -2.75, 1.16, 24); s.put(c).paint(CORE).turn([[-3.75, 0.8], [-3.75, 1], [-3.6, 1.04], [-3.6, 0.8]], 30).paint([0.015, 0.03, 0.05, 0.7]).turn([[-3.68, 0], [-3.66, 0.8]], 24);
    s.put(all(c, rx(T / 4))).paint(BLACK).turn([[-0.85, 0], [-0.85, 1.12], [-0.68, 1.27], [0.85, 1.27], [1.02, 1.12], [1.02, 0]], 8);
    for (const [m, h, r] of [[all(c, tr(0.08, 0, 0), ry(-T)), 1.1, 0.62], [all(c, tr(0.08, 0, 0), rz(-T)), 1.1, 0.62], [all(c, tr(0.08, 0, 0), rz(T)), 1.1, 0.78]]) { s.put(m).paint(BLACK).turn([[h - 0.1, 0], [h - 0.1, r + 0.1], [h + 0.12, r + 0.06], [h + 0.16, 0]], 8); s.paint(CORE); ribs(m, h + 0.14, h + (r > 0.7 ? 0.85 : 0.52), r, 20); s.put(m).paint(HOLE).box(h + (r > 0.7 ? 0.85 : 0.52), 0, 0, 0.03, 0.14, r * 1.1, 0); }
    s.put().paint(BLACK).plate([[-1.15, 1.45], [1.35, 1.45], [1.35, 0.75], [1.6, 0.55], [-1.4, 0.55], [-1.15, 0.75]], 1.15, 0.1).plate([[-2.1, 0.5], [-1.9, 0.68], [2.1, 0.68], [2.3, 0.5], [2.3, -0.02], [-2.1, -0.02]], 2, 0.1); s.paint(CORE).plate([[-1.9, 0.48], [-1.7, 0.62], [-0.45, 0.62], [-0.25, 0.4], [0.45, 0.4], [0.65, 0.62], [1.9, 0.62], [2.1, 0.48], [2.1, -0.28], [-1.9, -0.28]], 0.42, 0.1, -1.1).plate([[-1.9, 0.5], [2.1, 0.5], [2.1, -0.28], [-1.9, -0.28]], 0.3, 0.1, 1.05);
    for (const x of [-1.1, 1.3]) s.put(tr(x, -1.28, 0.16), rz(-T)).paint(TRIM).rod(0, 0.24, 0.3, 14, 0.05).paint(HOLE).rod(0.22, 0.25, 0.14, 6, 0); s.put();
  }
  if (name === 'scope') tube(1.45, -5, 6.4, 1.05, [[-1.5, 0.78], [2.4, 0.78]]);
  if (name === 'heat') { tube(1.25, -3.2, 3.2, 1, [[-2, 1.1], [2.55, 1.25]]); s.paint(CORE).box(0.4, 0, 2.3, 3.6, 2.5, 2.2, 0.3).box(0.2, 1.5, 2.3, 2, 0.6, 1.2, 0.15); s.paint([1, 0.4, 0.05, 0, 1]).box(-1, 0, 3.46, 0.4, 0.4, 0.1, 0.02); }
  // under the barrel: their top at 0
  if (name === 'angled') { s.soft = true; s.paint(CORE).box(0, 0, -0.2, 4.6, 1.2, 0.5, 0.1); s.paint(BLACK).plate([[-2.6, -0.3], [2.3, -0.3], [2.1, -1], [-1.6, -2.9], [-2.5, -2.7]], 1.25, 0.25); }
  if (name === 'vertical') { s.soft = true; s.paint(CORE).box(0, 0, -0.2, 2.6, 1.3, 0.5, 0.1); s.paint(BLACK).put(ry(T)).turn([[0.3, 0], [0.3, 0.78], [1, 0.66], [4.4, 0.72], [4.9, 0.85], [5.3, 0.7], [5.3, 0]], 14).put(); s.paint(RUBBER).put(ry(T)); for (let i = 0; i < 4; i++) s.turn([[1.4 + i * 0.75, 0.68], [1.4 + i * 0.75, 0.8], [1.75 + i * 0.75, 0.8], [1.75 + i * 0.75, 0.68]], 14); s.put(); }
  if (name === 'grip') { s.soft = true; s.paint(CORE).box(0, 0, -0.2, 3, 1.2, 0.5, 0.1); s.paint(BLACK).plate([[-1, -0.3], [1.2, -0.3], [0.5, -3.6], [-1.5, -3.6]], 1.05, 0.22); s.paint(HOLE).plate([[-0.5, -1], [0.45, -1], [0.1, -2.9], [-0.85, -2.9]], 1.1, 0.02); }
  // on the muzzle (x forward from its end)
  if (name === 'brake') { s.soft = true; s.paint(BLACK).turn([[-1.2, 0], [-1.2, 1.1], [-0.8, 1.3], [0.4, 1.3], [0.4, 0.7], [0.9, 0.7], [0.9, 1.3], [1.7, 1.3], [1.7, 0.7], [2.2, 0.7], [2.2, 1.3], [3, 1.3], [3.3, 1.1], [3.3, 0.5], [2.9, 0.45], [2.9, 0]], 16); s.paint(CORE); for (const k of [-1, 1]) s.box(1, k * 0.95, 0, 2.8, 0.5, 0.7, 0.08); }
  if (name === 'barrel') { s.soft = true; s.paint(CORE).turn([[-1.2, 0], [-1.2, 1], [-0.8, 1.2], [0.5, 1.2], [0.8, 0.85], [6.2, 0.78], [6.4, 1], [7.2, 1], [7.4, 0.85], [7.4, 0.42], [6.8, 0.38], [6.8, 0]], 16); s.paint(TRIM).turn([[0.9, 0.86], [1, 0.95], [1.4, 0.95], [1.5, 0.86]], 16); }
  // a loop under the magazine to pull it out by
  if (name === 'quick') { s.soft = true; s.paint(BLACK).box(0, 0, -1.2, 2.9, 1.9, 0.6, 0.15); s.paint(RUBBER).plate([[-1.2, -1.4], [-0.8, -1.4], [-0.5, -2.7], [0.5, -2.7], [0.8, -1.4], [1.2, -1.4], [0.9, -3.2], [-0.9, -3.2]], 0.7, 0.08); }
  if (name === 'sheet') s.paint([0.33, 0.325, 0.31, 0, 1]).box(0, 0, 0, 0.5, 900, 900, 0);       // (what stands behind a weapon that is looked at: modelview.js)
  if (name === 'glint') { s.paint([1, 0.97, 0.86, 0, 1]).ball(0, 0, 0, 1, 8); for (let i = 0; i < 4; i++) s.put(rx(i * T / 2)).plate([[-0.05, -4.5], [0.05, -4.5], [0.25, 0], [0.05, 4.5], [-0.05, 4.5], [-0.25, 0]], 0.3, 0.02); s.put(); }
  if (TRACE[name.slice(6)]) { s.paint([...TRACE[name.slice(6)], 0, 1]); for (let i = 0; i < 4; i++) s.turn([[i / 4, 0], [i / 4, 0.045], [i / 4 + 0.13, 0.105], [i / 4 + 0.14, 0]], 5); }       // (four dashes, thicker in front: so you see which way it flew)
  if (name === 'beam') s.paint(LASER).turn([[0, 0.09], [1, 0.09]], 5); if (name === 'spot') s.paint(LASER).ball(0, 0, 0, 1, 8); return s.done();
}
// where they sit on each gun: [x, z] of the laser and of the longer magazine (and how it leans)
// (sight: where its foot stands, [x, z]; EYE: how high above that its middle is; under: top of a grip)
export const EYE = { red: 2.32, holo: 2.7, p2x: 2.3, heat: 2.3, scope: 2.3 };
// where a sight stands on a gun: high enough that the gun's own front sight stays under its middle. Returns [x, z of its foot, z of its middle]
export function mount(w, name) { const own = w === 'rifle' && RIFLES[look], [x, z] = own?.rail || FITS.sight[w], foot = Math.max(z, (own?.front ?? HELD[w].sight) + 0.3 - EYE[name]); return [x, foot, foot + EYE[name]]; }
// where a grip hangs under the barrel: [x, z of its top]
export const hang = w => w === 'rifle' && RIFLES[look] ? RIFLES[look].grip_at || [17.2, RIFLES[look].make ? -0.8 : -1.1] : FITS.under[w];
// the larger magazine or the loop under the magazine: [x, z, how it leans]
// how slim the muzzle pieces are on this gun
export const slimmer = w => (w === 'rifle' && RIFLES[look]?.thin) || 1;
// the larger magazine on this gun: its shape (a drum, on the shotgun a longer tube), how large, how far pushed up so that it touches
export const larger = w => ({ shotgun: ['long', 1, 0], rifle: ['drum', 1, 0], pistol: ['drum', 0.6, 0.6], chain: ['drum', 0.72, 0] })[w] || ['drum', 0.88, 0];
// guns whose own magazine comes off for the drum: where it goes in [x, underside of the gun]; on the Rotary gun on its left side: [x, z, y, rolled over]
export const SEAT = { rifle: [6.35, 0.1], smg: [4.8, -0.5], plasma: [4.8, -0.5], chain: [0.4, 1.4, 2.7, T] };
export const below = (w, what) => what === 'long' && SEAT[w] ? [SEAT[w][0], SEAT[w][1], 0] : (w === 'rifle' && ((what === 'quick' && RIFLES[look]?.loop) || RIFLES[look]?.foot)) || (what === 'quick' && LOOP[w]) || FITS.long[w];
// the loop close under the magazine: [x, z, lean, how large]
export const LOOP = { pistol: [-1.24, -3.95, 0.28, 0.65], smg: [6.67, -7.41, -0.57, 1] };
// where the left hand closes round a fitted upright grip (not on the shotguns: there it works the pump and the hinge)
export const post = (w, under) => ['smg', 'rifle', 'plasma'].includes(w) && hang(w) && { vertical: [hang(w)[0], 0, hang(w)[1] - 2.3], grip: [hang(w)[0] - 0.3, 0, hang(w)[1] - 1.9] }[under] || null;
export const FITS = { sight: { pistol: [2, 3.3], shotgun: [3, 3.5], double: [1.5, 3.6], chain: [2, 7.6], plasma: [3, 4.3], smg: [7, 4.4], rifle: [3, 3.8], revolver: [3, 3.7] }, under: { shotgun: [20, 0.1], double: [11, 0.15], plasma: [14, -0.1], smg: [14.4, 0.45], rifle: [17.4, 0] }, mines: { pistol: [1.7, 1.6], shotgun: [2.35, 3.4], double: [3, 3.2], chain: [3.6, 4.6], plasma: [2.4, 3.6], smg: [2.35, 2.5], rifle: [2.35, 3.4], revolver: [1.7, 1.9] }, laser: { revolver: [8.6, 0.5], pistol: [6.6, 0.2], shotgun: [21.4, -0.5], double: [12, -1.4], chain: [10, -2.2], plasma: [12, -1.5], smg: [15, 0.1], rifle: [15.6, -0.75] }, long: { pistol: [-1.35, -5.8, 0.28], shotgun: [25, 0.35, 1.571], chain: [0.4, 6.1, 0], plasma: [4.8, -4.4, 0], smg: [7.8, -9.1, -0.62], rifle: [10, -9.9, -0.68] } };

// the shapes of limbs.js as thin cages on the joints of the robot: hoops round them and staves along them, a hair outside
export function cages(limbs) {
  const s = new Shape(), C = { head: [1, 0.12, 0.08], body: [1, 0.62, 0.05], arm: [0.12, 0.42, 1], leg: [0.15, 0.8, 0.14] }, w = 0.32, N = 16;
  for (const [j, zone, x, y, z0, z1, rx, ry, rz] of limbs) {
    s.on(j).paint([...C[zone] || C[zone.slice(0, 3)], 0.1]); const rod = (p, q) => { const m = [0, 1, 2].map(i => (p[i] + q[i]) / 2), d = [0, 1, 2].map(i => q[i] - p[i]), l = Math.hypot(...d); s.put(limb(m, p, Math.abs(d[2]) > l * 0.9 ? [1, 0, 0] : [0, 0, 1])).box(0, 0, 0, w, w, l + w * 0.5); };
    const ring = (z, k) => { const P = Array.from({ length: N }, (_, i) => [x + Math.cos(i / N * 2 * Math.PI) * rx * k, y + Math.sin(i / N * 2 * Math.PI) * ry * k, z]); P.forEach((p, i) => rod(p, P[(i + 1) % N])); };
    ring(z0, 1); ring(z1, 1); for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2) * rx, n = Math.sin(a * Math.PI / 2) * ry, L = []; for (let i = 0; i <= 4; i++) { const b = i / 8 * Math.PI; L.push([x + c * Math.sin(b), y + n * Math.sin(b), z0 - rz * Math.cos(b)]); } for (let i = 4; i >= 0; i--) { const b = i / 8 * Math.PI; L.push([x + c * Math.sin(b), y + n * Math.sin(b), z1 + rz * Math.cos(b)]); } for (let i = 1; i < L.length; i++) rod(L[i - 1], L[i]); }
  } s.put(); return s.done();
}

// what lies about in a mission (mission.js), standing on its joint: a key card upright, a repair kit, a box of ammunition, a breastplate
export function item(what, key) {
  const s = new Shape(), K = { blue: [0.12, 0.32, 1], yellow: [0.9, 0.62, 0.08], red: [0.9, 0.1, 0.07] }[key] || [1, 1, 1], OLIVE = [0.13, 0.15, 0.1, 0.3], BRASS = [0.45, 0.32, 0.1, 0.6]; s.on(0).put();
  if (what === 'key') { s.paint([...K, 0.4]).box(0, 0, 0, 0.9, 7, 10, 0.3); s.paint(BLACK).box(0, 0, 3.1, 1.1, 7.05, 1.6, 0.1); s.paint([...K, 0.3, 1]).box(0, 0, -1.4, 1.2, 4, 3.4, 0.15); s.paint(BRIGHT).box(0, -2, -4.1, 1.15, 1.6, 1, 0.1); }
  if (what === 'kit') { s.paint([0.2, 0.2, 0.2, 0.35]).box(0, 0, 4, 9, 15, 8, 0.9); s.paint(BLACK).box(0, 0, 5.2, 9.3, 15.3, 0.6, 0.1).box(0, 0, 9, 1.4, 5, 0.9, 0.3).box(0, 2.4, 8.4, 1.4, 0.8, 1.6, 0.2).box(0, -2.4, 8.4, 1.4, 0.8, 1.6, 0.2); s.paint([0.72, 0.25, 0.04, 0.3, 1]).box(0, 0, 2.7, 9.25, 9, 0.8, 0).box(0, 0, 8.1, 5, 0.8, 0.2, 0); }
  if (what === 'ammo') { s.paint(OLIVE).box(0, 0, 3.4, 8, 13, 6.8, 0.6); s.paint(BLACK).box(0, 0, 6.9, 6.6, 11.6, 0.5, 0.1); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) s.paint(BRASS).put(tr(-2.3 + i * 1.55, -4.6 + j * 1.55, 6.8)).turn([[0, 0.55], [1.7, 0.55], [2.6, 0.12]], 8); s.put(); }
  if (what === 'armour') { s.put(ry(-0.25)).paint([0.09, 0.14, 0.11, 0.45]).loft([[0.4, 3, 5.4], [3, 3.6, 6.4], [9, 4.2, 7.6], [13, 3.6, 7.2], [14.4, 2.4, 4.6]], 2.7, 20); s.paint(BLACK).loft([[2.4, 3.8, 6.4], [3.4, 3.95, 6.7]], 2.7, 20).loft([[13.9, 2.7, 4.4], [15, 2, 3.2]], 2.6, 16); s.paint(STEEL).box(4.1, 0, 9.6, 0.5, 3.4, 2.2, 0.2); s.put(); }
  // an acid suit on its rack: hood with a dark pane, dull ochre cloth, boots
  if (what === 'suit') { const C = [0.34, 0.25, 0.07, 0.55]; s.paint(BLACK).box(-2.6, 0, 1, 8, 15, 2, 0.4).box(-4.6, 0, 22, 1.4, 2.4, 42, 0.3); s.paint(C).loft([[14, 3.4, 5.6], [22, 3.3, 5.4], [33, 3.6, 7.2], [37, 2.6, 5.2]], 2.6, 18).loft([[37, 2.6, 3], [41, 3.4, 3.8], [45, 2.6, 2.8], [46.4, 0.8, 0.9]], 2.4, 16); for (const k of [-1, 1]) s.paint(C).box(0, k * 2.9, 9, 4.4, 4.6, 14, 1.4).box(0, k * 7.6, 25, 3.6, 3, 17, 1.3).paint(BLACK).box(0.6, k * 2.9, 2.8, 6.4, 4.8, 3.4, 0.9).box(0, k * 7.6, 15.6, 3.8, 3.2, 3.4, 1); s.paint([0.03, 0.04, 0.05, 0.9]).box(3, 0, 41.4, 1.2, 4.4, 3, 0.4); }
  return s.done();
}
