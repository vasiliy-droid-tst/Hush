// The robots and what they carry, built from simple hard-edged pieces (see shape.js). Every weapon points along x with its
// grip at 0; joints: 0 the weapon itself, 1 and 2 its moving parts, 3 the flash at the muzzle. (No screen needed.)
import { Shape, tr, rx, ry, rz, sc } from './shape.js';
const T = Math.PI / 2, STEEL = [0.44, 0.46, 0.5, 0.8], DARK = [0.13, 0.14, 0.16, 0.55], BLACK = [0.05, 0.05, 0.06, 0.25], WOOD = [0.34, 0.17, 0.075, 0.28], BRASS = [0.72, 0.5, 0.17, 0.8], RUBBER = [0.075, 0.075, 0.08, 0.12], BRIGHT = [0.7, 0.72, 0.75, 1], RED = [0.55, 0.07, 0.05, 0.4], OLIVE = [0.2, 0.23, 0.13, 0.3], YELLOW = [0.72, 0.46, 0.05, 0.35], CYAN = [0.25, 0.6, 1, 0.5, 1], HOLE = [0.01, 0.01, 0.012, 0];

const flash = (s, x, z, k = 1, c = [1, 0.62, 0.2, 0, 1]) => { s.on(3); for (let i = 0; i < 5; i++) { s.paint(i ? c : [1, 0.95, 0.75, 0, 1]).put(tr(x, 0, z), rx(i * 1.257), ry(i ? -0.75 : 0), sc(k)).turn([[0, 0], [1.2, i ? 0.8 : 1.3], [i ? 5 : 8, 0]], 5); } };
const grip = (s, c = RUBBER, k = 1) => { s.paint(c).put(ry(0.28), sc(k)).box(0, 0, -1.6, 2.1, 1.5, 4.6, 0.35); for (let i = 0; i < 4; i++) s.box(1.0, 0, -0.2 - i * 0.95, 0.35, 1.2, 0.5, 0.1); s.put(); };
const guard = s => { s.paint(DARK).put(); s.plate([[1.2, 0.2], [1.2, -0.25], [3.6, -0.25], [3.6, 0.2], [4, 0.2], [4, -0.65], [0.9, -0.65], [0.9, 0.2]], 0.7, 0.1); s.paint(BRIGHT).put(tr(2, 0, 0.1), ry(0.3)).box(0, 0, -0.1, 0.3, 0.35, 1, 0.08); s.put(); };
const screws = (s, y, list) => { s.paint(BRIGHT); for (const [x, z] of list) for (const k of [-1, 1]) s.put(tr(x, y * k, z), rz(T * k)).rod(-0.05, 0.12, 0.22, 6, 0.04); s.put(); };

const GUNS = {
  pistol(s) {
    grip(s, RUBBER, 0.92); guard(s); s.paint(DARK).plate([[-1.4, 0.2], [-1.6, 1.3], [8.4, 1.3], [8.4, 0.35], [4.2, 0.35], [3.8, 0.1], [-0.8, 0.1]], 1.5, 0.2); screws(s, 0.75, [[0.2, 0.7], [4.6, 0.8]]); s.paint([0.75, 0.2, 0.08, 0.3]).box(6.4, 0, 0.35, 2.6, 0.9, 0.7, 0.2); s.paint(CYAN).box(7.75, 0, 0.35, 0.12, 0.5, 0.35, 0.05);
    s.on(1).paint(STEEL).plate([[-1.9, 1.35], [-2.1, 2.5], [-1.6, 3], [8.3, 3], [8.9, 2.5], [8.9, 1.35]], 1.7, 0.3); s.paint(BLACK); for (let i = 0; i < 5; i++) s.box(-1.2 + i * 0.5, 0, 2.2, 0.2, 1.78, 1.1, 0.04); s.box(3.6, -0.5, 2.75, 2, 0.9, 0.6, 0.1); s.paint(DARK).box(8.1, 0, 3.2, 0.5, 0.3, 0.6, 0.08); for (const y of [-0.42, 0.42]) s.box(-1.5, y, 3.25, 0.5, 0.42, 0.65, 0.08); s.paint([0.3, 1, 0.4, 0, 1]).box(7.84, 0, 3.38, 0.06, 0.16, 0.16, 0);
    s.on(0).paint(BRIGHT).put(tr(0, 0, 2.2)).pipe(5, 9.3, 0.52, 0.32); s.on(2).paint(DARK).put(ry(0.28)).box(0, 0, -2.4, 1.5, 0.95, 4.4, 0.15).paint(STEEL).box(0.1, 0, -4.75, 2, 1.3, 0.5, 0.12); flash(s, 9.4, 2.2, 0.75);
  },
  shotgun(s) {
    s.paint(WOOD).plate([[-1.2, 1.7], [-3.5, 1.4], [-12.5, 1], [-13.2, 0.6], [-13, -4], [-11.8, -4.3], [-4, -1.1], [-1.6, -3.4], [0.2, -3.6], [0.8, -2.9], [0.2, 0]], 1.8, 0.5); s.paint(RUBBER).plate([[-13, 0.9], [-13.8, 0.7], [-13.7, -4.2], [-12.9, -4.2]], 1.9, 0.25); guard(s);
    s.paint(DARK).plate([[-1.6, 1.9], [-1.4, 0.1], [7.4, 0.1], [8.2, 0.8], [8.2, 3], [-0.4, 3]], 2, 0.35); screws(s, 1, [[0.4, 1], [6.4, 1]]); s.paint(HOLE).box(4, -0.72, 2.1, 3.2, 0.7, 1.1, 0.1).box(4.2, 0, 0.12, 3.4, 1.1, 0.2, 0.04); s.paint(BRASS).put(tr(0, -0.62, 2.1)).rod(2.8, 5.2, 0.4, 10); s.put();
    s.paint(STEEL).put(tr(0, 0, 2.35)).pipe(8, 24, 0.82, 0.58, 18); s.paint(DARK).put(tr(0, 0, 0.95)).rod(8, 21, 0.72, 14); s.paint(STEEL).put().box(20.3, 0, 1.65, 0.8, 1.4, 2.4, 0.2); for (let i = 0; i < 9; i++) s.box(9 + i * 1.6, 0, 3.32, 0.35, 0.35, 0.35, 0); s.paint(DARK).box(15.8, 0, 3.55, 15.4, 0.5, 0.2, 0.05); s.paint([1, 0.45, 0.1, 0, 0.8]).ball(23.4, 0, 3.8, 0.22, 8);
    s.on(1).paint(WOOD).put(tr(0, 0, 0.95)).turn([[9.6, 0.72], [9.7, 1.25], [10.2, 1.45], [15.4, 1.45], [16, 1.2], [16.1, 0.72]], 12); s.paint([0.17, 0.08, 0.035, 0.2]); for (let i = 0; i < 6; i++) s.put(tr(10.7 + i * 0.8, 0, 0.95)).rod(0, 0.3, 1.5, 12, 0.03); flash(s, 24, 2.35, 1.3);
  },
  double(s) {
    s.paint(WOOD).plate([[-0.8, 1.9], [-3, 1.5], [-10.5, 0.7], [-10.8, -3.8], [-9.8, -4], [-3.6, -1.2], [-1.8, -3.2], [0, -3.4], [0.6, -2.7], [0.3, 0]], 2, 0.55); s.paint(BRASS).plate([[-10.4, 0.9], [-11.1, 0.7], [-11.1, -4], [-10.4, -4]], 2.1, 0.2); guard(s); s.paint(STEEL).plate([[-1.2, 2], [-1, 0], [4, 0], [5.4, 0.3], [5.4, 1.1], [3, 1.3], [3, 3.2], [0.2, 3.2]], 2.7, 0.4); screws(s, 1.35, [[4.4, 0.7], [0.3, 1]]); s.paint(BRASS); for (const y of [-1.36, 1.36]) s.plate([[0.8, 0.5], [2.6, 0.5], [2.9, 1.3], [1.6, 2.2], [0.5, 1.4]], 0.08, 0.02, y); s.paint(BRIGHT).box(0.2, 0, 3.5, 1.7, 0.5, 0.4, 0.12);
    // the barrels turn on the hinge at (4.4, 0.7)
    s.on(1); for (const y of [-0.92, 0.92]) { s.paint(DARK).put(tr(0, y, 2.3)).pipe(3.1, 17.5, 0.95, 0.66, 18); s.paint(HOLE).put(tr(0, y, 2.3)).rod(3.04, 3.09, 0.72, 14, 0); } s.put().paint(STEEL).box(10.5, 0, 2.95, 14, 0.55, 0.5, 0.12).box(17, 0, 2.3, 0.8, 3.1, 1.3, 0.3).box(4.6, 0, 1.3, 2.6, 2.7, 1.1, 0.25); s.paint(WOOD).plate([[5.8, 1.9], [5.8, 0.5], [7, 0], [12.2, 0.5], [13, 1.4], [13, 1.9]], 2.9, 0.5); s.paint([1, 0.45, 0.1, 0, 0.8]).ball(17, 0, 3.35, 0.2, 8);
    s.on(2); for (const y of [-0.92, 0.92]) { s.paint(RED).put(tr(0, y, 2.3)).rod(3.1, 5.4, 0.62, 12, 0.05); s.paint(BRASS).put(tr(0, y, 2.3)).rod(2.85, 3.3, 0.72, 12, 0.05); } flash(s, 17.6, 2.3, 1.5);
  },
  chain(s) {
    s.put(tr(-1, 0, 0)); grip(s); guard(s); s.paint(OLIVE).plate([[-5, 3.4], [-5.4, 0.4], [-4, 0], [5, 0], [6.4, 0.8], [6.4, 4.4], [5, 5], [-3.6, 5]], 4.2, 0.7); s.paint(DARK).box(-0.5, 0, 5.1, 7, 2.6, 0.6, 0.2).box(5.9, 0, 2.6, 1.2, 4.7, 4.7, 0.6); screws(s, 2.12, [[-3.6, 1.2], [-3.6, 3.7], [3.6, 1.2], [3.6, 3.7]]); s.paint(YELLOW).box(0, 2.13, 2.5, 4, 0.1, 0.7, 0.02).box(0, -2.13, 2.5, 4, 0.1, 0.7, 0.02);
    s.paint(DARK).plate([[-2.6, 5], [-2.2, 7.4], [3.6, 7.4], [4.4, 5], [3.3, 5], [2.9, 6.5], [-1.4, 6.5], [-1.6, 5]], 1, 0.2); s.paint(RUBBER).put(tr(0, 0, 6.95)).rod(-1.4, 2.8, 0.72, 10); s.put().paint(DARK).box(8.5, 0, -0.15, 7, 1.3, 0.7, 0.2); s.paint(DARK).put(tr(0.5, 3.6, 0.6), rz(T)).rod(-1.5, 1.7, 2.7, 16, 0.4); s.paint(BRASS); for (let i = 0; i < 7; i++) s.put(tr(0.6, 2.2 + Math.sin(i * 0.5) * 1.3, 2.9 + i * 0.05 - i * 0.28), rz(0)).rod(-1.1, 1.1, 0.28, 7); s.put();
    s.on(1); s.paint(STEEL); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.put(tr(0, Math.cos(a) * 1.35, 2.6 + Math.sin(a) * 1.35)).pipe(6, 21, 0.5, 0.32, 10); } s.paint(DARK).put(tr(0, 0, 2.6)).rod(6, 20, 0.6, 10); for (const x of [7, 12.8, 19]) s.put(tr(0, 0, 2.6)).turn([[x, 0], [x, 1.9], [x + 0.2, 2.1], [x + 0.9, 2.1], [x + 1.1, 1.9], [x + 1.1, 0]], 18); flash(s, 21, 3.9, 1.1);
  },
  rocket(s) {
    s.put(); grip(s); guard(s); s.paint(OLIVE).put(tr(0, 0, 3.6)).turn([[-13, 2.1], [-12.4, 2.9], [-11, 2.9], [-10, 2.45], [12, 2.45], [13, 3], [15.6, 3.1], [16, 2.8], [16, 2.15], [4, 2.05], [4, 0]], 20); s.paint(HOLE).put(tr(0, 0, 3.6)).turn([[-13, 2.1], [-9, 1.6], [-9, 0]], 16); s.paint(DARK); for (const x of [-7, -2, 5, 10]) s.put(tr(0, 0, 3.6)).turn([[x, 2.4], [x, 2.75], [x + 0.9, 2.75], [x + 0.9, 2.4]], 20); s.put().paint(DARK).box(1.2, 0, 0.7, 7.5, 1.9, 1.3, 0.3).box(9.4, 0, 0.6, 1.4, 1.2, 3, 0.35); s.paint(YELLOW).put(tr(0, 0, 3.6)).turn([[7.2, 2.47], [7.2, 2.5], [8.4, 2.5], [8.4, 2.47]], 20);
    s.put().paint(DARK); for (const y of [0.55, 2.65]) s.box(2.4, y, 7.1, 1.6, 0.22, 2.1, 0.06); s.box(2.4, 1.6, 8.15, 1.6, 2.3, 0.22, 0.06).box(2.4, 1.6, 6, 2.6, 2.3, 0.5, 0.12).box(6.4, 1.6, 6.2, 0.4, 0.3, 1, 0.05); s.paint([1, 0.25, 0.1, 0, 1]).ball(6.4, 1.6, 6.85, 0.14, 6); s.paint(RUBBER).put(tr(0, 0, 3.6)).box(-7.5, 0, -2.9, 6, 2.6, 1, 0.4);
    s.on(1).paint(RED).put(tr(0, 0, 3.6)).turn([[9, 1.7], [13.6, 1.7], [15, 1.35], [16.4, 0.6], [16.8, 0]], 14, true); flash(s, 16.4, 3.6, 1.7);
  },
  plasma(s) {
    s.put(); grip(s); guard(s); s.paint(DARK).plate([[-9.4, 2.6], [-9.6, -1.6], [-8.6, -2], [-4.6, 0.2], [-1, 0], [6, 0], [7.4, 0.8], [8.6, 0.8], [8.6, 3.4], [6, 4.3], [-1, 4.3], [-3.2, 3.2]], 2.6, 0.5); s.paint([0.42, 0.43, 0.46, 0.6]).plate([[-2, 4.4], [-3, 3.3], [-2, 2.4], [6.2, 2.4], [7.8, 3.1], [6, 4.6]], 3, 0.4).plate([[-9, 2.3], [-9, 0.6], [-5.6, 1.2], [-4, 2.4]], 2.9, 0.3); screws(s, 1.5, [[-1.4, 3.3], [6.2, 3.3]]);
    for (let i = 0; i < 5; i++) { s.paint(CYAN).put(tr(0, 0, 2.1)).turn([[8.8 + i * 1.5, 0.6], [8.8 + i * 1.5, 1.05], [9.5 + i * 1.5, 1.05], [9.5 + i * 1.5, 0.6]], 14); s.paint(STEEL).turn([[9.5 + i * 1.5, 0.7], [9.5 + i * 1.5, 1.45], [10.3 + i * 1.5, 1.45], [10.3 + i * 1.5, 0.7]], 14); } s.paint(DARK).put(tr(0, 0, 2.1)).turn([[16, 0.7], [16.2, 1.7], [18.4, 1.9], [18.8, 1.6], [18.6, 0.9], [16.6, 0.5], [16.6, 0]], 14); s.put().paint(DARK).box(12, 0, 0.25, 7.5, 1.4, 0.9, 0.25).box(12, 0, 4, 8, 0.8, 0.6, 0.15); s.paint(CYAN).box(3, 1.52, 1.4, 3.6, 0.1, 0.5, 0).box(3, -1.52, 1.4, 3.6, 0.1, 0.5, 0).paint(DARK).box(-1.4, 0.5, 4.95, 0.5, 0.35, 0.8, 0.08).box(-1.4, -0.5, 4.95, 0.5, 0.35, 0.8, 0.08).box(15.5, 0, 4.55, 0.4, 0.25, 0.7, 0.05);
    s.on(2).paint(DARK).put().box(4.6, 0, -1.6, 2.4, 1.8, 3.2, 0.3); s.paint(CYAN).box(4.6, 0, -1.6, 1.4, 1.95, 2, 0.1); flash(s, 18.6, 2.1, 1.1, [0.3, 0.5, 1, 0, 1]);
  },
  saw(s) {
    s.paint([0.72, 0.2, 0.04, 0.4]).plate([[-5.5, 3.2], [-6, -0.6], [-4.4, -1.8], [4.6, -1.8], [6, -0.6], [6, 2.4], [4.4, 3.8], [-3.6, 3.8]], 4.6, 0.8); s.paint(DARK).box(0.5, 0, -1.9, 8, 3.6, 0.6, 0.2).box(5.9, 0, 0.6, 1, 4, 3.4, 0.3); for (let i = 0; i < 6; i++) s.box(-4.4 + i * 1.1, 2.3, 1.2, 0.45, 0.25, 2.6, 0.08); s.paint(STEEL).put(tr(-1.5, -2.5, 1.3), rz(-T)).turn([[-0.3, 0], [-0.3, 1.9], [0.3, 1.9], [0.7, 1.3], [0.7, 0]], 16); s.put().paint(BLACK).box(3.4, -2.5, -0.4, 1.8, 0.7, 1.2, 0.2);
    s.paint(RUBBER).plate([[-6, 2.8], [-9.4, 2.4], [-10.6, 0.6], [-9.8, -1.8], [-6, -1.6], [-6, -0.6], [-8.8, -0.7], [-9.2, 0.6], [-8.6, 1.5], [-6, 1.7]], 1.4, 0.3); s.paint(DARK).put(tr(3.4, 0, 0)).plate([[-0.8, 3.6], [-1.6, 6.6], [-0.6, 7.2], [1.6, 7], [1.8, 6.2], [-0.3, 6.1], [0.4, 3.6]], 4.4, 0.25); s.put().paint(STEEL).plate([[6, 1.8], [6, -0.9], [23, -0.7], [24.2, 0], [24.4, 0.5], [24.2, 1], [23, 1.6]], 0.45, 0.1); s.paint(HOLE); for (const x of [10, 14, 18]) s.plate([[x, 0.1], [x + 2.4, 0.1], [x + 2.4, 0.8], [x, 0.8]], 0.5, 0.05);
    s.on(1).paint([0.25, 0.25, 0.27, 0.9]); for (let i = 0; i < 11; i++) { const x = 6.8 + i * 1.5; s.put(tr(x, 0, 1.75 - i * 0.012)).plate([[0, 0], [0.9, 0], [0.75, 0.75], [0.35, 0.4]], 0.7, 0.08); } s.on(2).paint([0.25, 0.25, 0.27, 0.9]); for (let i = 0; i < 11; i++) { const x = 6.8 + i * 1.5; s.put(tr(x, 0, -0.85 + i * 0.012)).plate([[0.9, 0], [0, 0], [0.15, -0.75], [0.55, -0.4]], 0.7, 0.08); }
  },
};
// where hands go, how high the sights are, how the weapon sits in front of the eye (from the hip), what the second hand holds
export const HELD = {
  fist: { hip: [15, -6, -8] }, pistol: { hip: [15, -4.2, -6.6], sight: 3.55, eye: 13, fore: [0.6, 0.9, -2.2], cup: true, kick: 1.3, mz: [9.4, 2.2] }, shotgun: { hip: [11, -4.6, -7], sight: 4.05, eye: 8, fore: [12.6, 0, -0.4], kick: 2.6, mz: [24, 2.35] }, double: { hip: [11, -4.8, -7], sight: 3.65, eye: 9, fore: [9, 0, 0], kick: 3.2, mz: [17.6, 2.3] },
  chain: { hip: [10, -5, -9.5], sight: 8.4, eye: 10, fore: [9, 0, -0.5], kick: 0.5, mz: [21, 3.9] }, rocket: { hip: [9, -5.6, -9], dip: 1.9, sight: 7.1, side: 1.6, eye: 8, fore: [9.4, 0, -0.8], kick: 3, mz: [16.4, 3.6] }, plasma: { hip: [10, -5, -7.5], sight: 5, eye: 10, fore: [11.5, 0, -0.3], kick: 0.45, mz: [18.6, 2.1] }, saw: { hip: [13, -8.5, -10], turn: 0.34, tip: 0.2, fore: [2.6, 0, 6.7], grip: [-9.6, 0, 0.2], top: true, kick: 0, mz: [24, 0] },
};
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
const SHELL = [0.2, 0.21, 0.23, 0.4], EYE1 = [0.07, 0.46, 0.42, 0.3, 1];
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
// your own arms: 0 right forearm 1 hand, 2 left forearm 3 hand, 4 and 5 upper arms (hanging from the elbow towards the shoulder);
// slimmer than on the figures, so that they do not fill the picture
const SLIM = 0.74, slim = v => { for (let i = 0; i < v.length; i += 12) if (v[i + 11] !== 1 && v[i + 11] !== 3) { v[i] *= SLIM; v[i + 1] *= SLIM; } return v; };
export function scoutArms(accent) { const s = new Shape(), P = [...accent, 0.35], Q = accent.map(v => v * 0.5).concat(0.35); for (const [j, k, u] of [[0, 1, 4], [2, -1, 5]]) { s.on(j); thin(s, BODY.fore, P); s.on(j + 1); hand(s, k, Q); s.on(u).paint(STEEL).loft([[0, 0.9, 0.9], [-26, 1.1, 1.1]], 2, 10); s.paint(SHELL).loft([[-2.4, 1.6, 1.5], [-4, 2.2, 2], [-26, 2.3, 2.2]], 5, 16); } return slim(s.done()); }
export function arms(accent) { const s = new Shape(), P = [...accent, 0.35], Q = accent.map(v => v * 0.55).concat(0.35); for (const [j, k, u] of [[0, 1, 4], [2, -1, 5]]) { s.on(j); fore(s, BODY.fore, P); s.on(j + 1); hand(s, k, Q); s.on(u).paint(DARK).loft([[0, 1.3, 1.3], [-26, 1.8, 1.8]], 2.2, 14); s.paint(P).loft([[-2, 1.7, 1.6], [-2.6, 2.1, 2], [-6, 2.3, 2.2], [-26, 2.4, 2.3]], 2.6); } return slim(s.done()); }
export function gun(name) { const s = new Shape(); s.on(0); GUNS[name](s); return s.done(); }
export const GUNNAMES = Object.keys(GUNS);
// a rocket in the air (its middle at 0), and the noise maker
export function thing(name) { const s = new Shape(); if (name === 'missile') { s.paint(RED).turn([[-4, 1.1], [2, 1.2], [4, 0.9], [6, 0]], 12, true); s.paint(DARK).turn([[-6, 0.8], [-4, 1.25], [-3, 1.25]], 12); s.paint(STEEL).box(-4.6, 0, 0, 2.4, 5, 0.25, 0.05).box(-4.6, 0, 0, 2.4, 0.25, 5, 0.05); s.paint([1, 0.6, 0.15, 0, 1]).turn([[-10, 0], [-6.4, 0.9], [-6, 0]], 8); } else { s.paint(DARK).put(tr(0, 0, 2), ry(-T)).turn([[-2, 0], [-2, 1.8], [-1.4, 2.2], [1.4, 2.2], [2, 1.8], [2, 0]], 14); s.put(tr(0, 0, 2)).paint(YELLOW).box(0, 0, 0, 4.7, 4.7, 0.9, 0.2); s.paint([1, 0.2, 0.1, 0, 1]).ball(0, 0, 2.2, 0.7, 8); } return s.done(); }
