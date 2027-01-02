// The voices of the weapons, made from nothing but arithmetic (pure: no browser needed, tests/voices.js). Old, heavy machines: a snap,
// a body, ringing metal, a tail. `loud` is the level of the loudest twentieth of a second: hearing is part of the game, so keep it.
export const RATE = 32000;
const TAU = Math.PI * 2;
class Cut {
  constructor(sec, seed) { this.d = new Float32Array(sec * RATE | 0); this.s = seed * 7919 + 12345; }
  rnd() { this.s = (Math.imul(this.s, 1664525) + 1013904223) | 0; return this.s / 2147483648; }        // -1 .. 1
  // f(t, k): t seconds since `at`, k 0..1 through the piece
  lay(at, dur, f) { const a = at * RATE | 0, n = dur * RATE | 0; for (let i = 0; i < n && a + i < this.d.length; i++) { const k = i / n; this.d[a + i] += f(i / RATE, k) * Math.min(1, (1 - k) * 12); } return this; }
  // air through a filter that slides from f0 to f1. mode: 0 low, 1 band, 2 high; q: how much it whistles
  air(at, dur, f0, f1, g, { mode = 0, q = 0.7, fall = 5, rise = 0.0008 } = {}) {
    let a = 0, b = 0; return this.lay(at, dur, (t, k) => { const w = Math.tan(Math.PI * Math.min(0.45, f0 * (f1 / f0) ** k / RATE)), r = 1 / q, h = (this.rnd() - (r + w) * a - b) / (1 + r * w + w * w), v = w * h + a, l = w * v + b; a = w * h + v; b = w * v + l; return [l, v * r, h][mode] * g * Math.exp(-fall * k) * Math.min(1, t / rise); });
  }
  // a tone that slides; shape: 0 round, 1 buzzing; rough: how much a second tone shakes it
  tone(at, dur, f0, f1, g, { shape = 0, fall = 5, rise = 0.001, rough = 0, by = 0.37, bend = 1 } = {}) {
    let p = 0, m = 0; return this.lay(at, dur, (t, k) => { const f = f0 * (f1 / f0) ** (k ** bend); m += f * by / RATE; p += f * (1 + rough * Math.sin(TAU * m)) / RATE; const s = Math.sin(TAU * p); return (shape ? Math.tanh(s * (1 + shape * 5)) * 0.7 : s) * g * Math.exp(-fall * k) * Math.min(1, t / rise); });
  }
  // struck metal: tones that do not belong together, the high ones die first
  ring(at, base, dur, g, n = 5) { for (let i = 0; i < n; i++) { const f = base * [1, 1.51, 2.27, 2.94, 4.18, 5.43][i] * (1 + this.rnd() * 0.02); this.tone(at, dur / (1 + i * 0.45), f, f * 0.995, g / (1 + i * 0.5), { fall: 6 }); } return this; }
  // a latch: a tick and a small knock
  latch(at, base, g) { return this.air(at, 0.012, 5000, 3000, g, { mode: 1, q: 1.2, fall: 4 }).ring(at, base, 0.07, g * 0.45, 4).air(at + 0.004, 0.05, 700, 250, g * 1.3); }
  // electric sparks: many tiny snaps, thinning out
  sparks(at, dur, g, many, fall = 3) { let e = 0, y = 0, x = 0; return this.lay(at, dur, (t, k) => { if ((this.rnd() + 1) / 2 < many / RATE * Math.exp(-fall * k)) e = (0.4 + 0.6 * Math.abs(this.rnd())); e *= 0.965; const n = this.rnd() * e; y = 0.72 * (y + n - x); x = n; return y * g * 2.2; }); }
  // the pressure wave of a shot: straight up, down through nothing and back. T: seconds (small: a sharp crack, large: a blow in the chest)
  wave(at, T, g) { return this.lay(at, T * 7, t => g * (1 - t / T) * Math.exp(-1.3 * t / T) * Math.min(1, t * 9000)); }
  // a small petrol motor: one bang after another in a short exhaust, none quite like the last. f: bangs a second
  motor(at, dur, f, g, { res = 210, uneven = 0.25, fall = 0.4, rise = 0.01 } = {}) { let p = 1, e = 0, a = 0, b = 0; return this.lay(at, dur, (t, k) => { p += f / RATE; if (p >= 1) { p -= 1; e = 1 + uneven * this.rnd(); a = 0; } a += 1 / RATE; const n = this.rnd(); b += (n - b) * 0.25; return e * (Math.sin(TAU * res * a) * 0.9 + Math.sin(TAU * res * 2.7 * a) * 0.35 + b * 1.1) * Math.exp(-a * 210) * g * Math.exp(-fall * k) * Math.min(1, t / rise); }); }
  // worn metal: everything a little overdriven, then set to its level
  done(loud, dirt = 1.5) {
    const d = this.d; let mean = 0, pk = 0; for (let i = 0; i < d.length; i++) { mean += (d[i] - mean) * 0.002; d[i] -= mean; pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / pk * dirt * 1.6);
    const src = d.slice(); let g = 1; for (let n = 0; n < 12; n++) { for (let i = 0; i < d.length; i++) { const v = src[i] * g; d[i] = Math.abs(v) < 0.7 ? v : Math.sign(v) * (0.7 + 0.29 * Math.tanh((Math.abs(v) - 0.7) / 0.29)); } const l = loudest(d); if (Math.abs(l / loud - 1) < 0.02) break; g *= Math.min(1.8, loud / l); }
    for (let i = 0, n = Math.min(d.length, RATE * 0.006 | 0); i < n; i++) d[d.length - 1 - i] *= i / n; return d;
  }
}
export function loudest(d, rate = RATE) { const w = rate * 0.05 | 0; let best = 0, l = 0; for (let i = 0; i < d.length; i += w) { let e = 0; for (let j = i; j < Math.min(d.length, i + w); j++) { l += (d[j] - l) * 0.03; e += (d[j] - l) ** 2; } best = Math.max(best, Math.sqrt(e / w)); } return best; }

// name: [how many different ones, make(variant)]
export const VOICES = {
  // pistol: a sharp crack, a short blow, the slide goes back and comes forward
  pistol: [3, v => new Cut(0.5, v + 1).wave(0, 0.0011 + v * 0.00005, 2.4).air(0, 0.02, 7500, 3200, 1.5, { mode: 2, fall: 4 }).air(0.001, 0.1, 4200 + v * 200, 520, 1.9, { fall: 5 }).tone(0, 0.085, 245 + v * 9, 82, 1.1, { fall: 4.5 }).latch(0.042, 1480 + v * 60, 0.4).latch(0.078, 1120 + v * 40, 0.34).air(0.04, 0.44, 1400, 260, 0.34, { fall: 4.5, rise: 0.01 }).done(0.52, 1.7)],
  // pump shotgun: a heavy blow, wide torn air, the hall after it
  shotgun: [2, v => new Cut(0.95, v + 11).wave(0, 0.0034, 2.6).tone(0, 0.3, 128 + v * 5, 36, 1.8, { fall: 4.5, shape: 0.2 }).air(0, 0.045, 6500, 2200, 1.4, { fall: 4 }).air(0.002, 0.34, 2700, 230, 2.1, { fall: 6 }).air(0.06, 0.85, 760, 120, 0.9, { fall: 4.6, rise: 0.015 }).done(0.585, 1.8)],
  // double shotgun: deeper and longer, two waves almost at once
  double: [2, v => new Cut(1.15, v + 21).wave(0, 0.0046, 2.6).wave(0.011 + v * 0.003, 0.004, 1.8).tone(0, 0.44, 104, 31, 1.7, { fall: 4.5, shape: 0.35 }).air(0, 0.06, 5200, 1600, 1.4, { fall: 4 }).air(0.003, 0.5, 2300, 190, 2.7, { fall: 5.5 }).air(0.1, 1, 460, 85, 1.3, { fall: 4, rise: 0.02 }).done(0.59, 1.8)],
  // machine gun: a hard blow for each shot, the links of the belt clatter behind it; four kinds, so that a burst does not stutter
  chain: [4, v => new Cut(0.34, v + 31).wave(0, 0.0021 + v * 0.0001, 2.5).air(0, 0.02, 6000, 2600, 1.2, { mode: 1, q: 0.8, fall: 4 }).tone(0, 0.12, 158 + v * 7, 54, 1.8, { fall: 4.5, shape: 0.3 }).air(0.001, 0.12, 3600 + v * 220, 420, 1.9, { fall: 5.5 }).latch(0.046 + v * 0.002, 900 + v * 70, 0.42).ring(0.06 + v * 0.004, 2100 + v * 130, 0.05, 0.16, 3).air(0.04, 0.29, 900, 190, 0.45, { fall: 4.5, rise: 0.01 }).done(0.5, 1.9)],
  // submachine gun: small, dry and quick, the light bolt ticks behind every shot
  smg: [4, v => new Cut(0.19, v + 201).wave(0, 0.0008 + v * 0.00003, 2).air(0, 0.014, 8000, 4200, 1.6, { mode: 2, fall: 4 }).tone(0, 0.045, 330 + v * 14, 130, 0.9, { fall: 4 }).air(0.001, 0.065, 4300 + v * 200, 900, 1.5, { mode: 1, q: 0.6, fall: 5 }).latch(0.032, 1750 + v * 60, 0.45).air(0.02, 0.15, 1300, 420, 0.3, { fall: 5 }).done(0.4, 1.6)],
  // battle rifle: a hard crack, a blow behind it, the heavy bolt, the hall answering
  rifle: [3, v => new Cut(0.62, v + 211).air(0, 0.03, 8000, 3000, 2, { fall: 4 }).tone(0, 0.16, 260 + v * 8, 74, 1.4, { fall: 4.5, shape: 0.5 }).air(0.001, 0.2, 3400, 480, 1.9, { fall: 5.5 }).latch(0.055, 700 + v * 20, 0.55).ring(0.01, 445, 0.3, 0.14).air(0.05, 0.55, 1100, 240, 0.5, { fall: 4.5 }).done(0.55, 2)],
  // rocket launcher: a cough in the tube, then the motor catches and leaves
  rocket: [1, v => new Cut(1.25, 41).tone(0, 0.2, 150, 48, 1.5, { fall: 4 }).air(0, 0.14, 1500, 300, 1.5, { fall: 5 }).ring(0.01, 210, 0.35, 0.2).latch(0.045, 620, 0.35).air(0.07, 1.15, 900, 2600, 1.1, { mode: 1, q: 0.8, fall: 3.4, rise: 0.09 }).air(0.07, 1.1, 320, 170, 1.7, { fall: 3.5, rise: 0.07 }).tone(0.08, 0.9, 88, 128, 0.4, { shape: 0.8, fall: 4, rise: 0.1, rough: 0.6, by: 0.21 }).done(0.45, 1.6)],
  // sniper rifle: one very hard crack, a deep blow under it, and the whole hall answers for a second
  sniper: [2, v => new Cut(1.5, v + 231).air(0, 0.02, 9000, 4200, 2.4, { mode: 2, fall: 3 }).air(0, 0.06, 7000, 1800, 2.2, { fall: 4 }).tone(0, 0.3, 190 + v * 6, 44, 1.6, { fall: 4.5, shape: 0.4 }).air(0.002, 0.3, 3000, 300, 1.8, { fall: 5 }).air(0.09, 1.35, 1500, 160, 0.9, { fall: 3.4, rise: 0.03 }).air(0.3, 1.1, 900, 200, 0.4, { mode: 1, fall: 3, rise: 0.05 }).latch(0.5, 820 + v * 25, 0.4).latch(0.62, 610, 0.5).done(0.6, 2)],
  // revolver: a big round in a short barrel: a flat slap, a deep blow, a short roll down the hall, then the cylinder clicks on
  revolver: [3, v => new Cut(0.95, v + 241).air(0, 0.035, 8500, 2600, 1.7, { mode: 1, q: 0.7, fall: 3.5 }).tone(0, 0.26, 165 + v * 6, 46, 2, { fall: 4.2, shape: 0.3 }).air(0.001, 0.24, 2300, 300, 1.7, { fall: 5 }).air(0.06, 0.85, 850, 140, 0.8, { fall: 4.2, rise: 0.01 }).latch(0.2, 1150 + v * 30, 0.4).latch(0.34, 900 + v * 20, 0.5).done(0.57, 1.9)],
  // grenade launcher: a hollow knock in a wide tube, then the drum turns on by one
  launcher: [2, v => new Cut(0.62, v + 221).tone(0, 0.22, 300 + v * 12, 96, 1.6, { fall: 5, bend: 0.6 }).tone(0, 0.14, 128, 60, 1, { fall: 4 }).air(0, 0.09, 1300, 420, 1.1, { mode: 1, q: 1.6, fall: 4 }).ring(0.006, 262 + v * 9, 0.3, 0.22, 3).latch(0.24, 560 + v * 30, 0.55).latch(0.33, 430, 0.4).done(0.42, 1.5)],
  // arc rifle: a tearing arc with a hum under it
  plasma: [4, v => new Cut(0.34, v + 51).sparks(0, 0.24, 1.5, 1500, 2.5).tone(0, 0.16, 760 + v * 45, 210, 0.7, { shape: 0.6, fall: 4, rough: 1.4, by: 0.73 }).tone(0, 0.22, 118, 92, 0.8, { shape: 0.5, fall: 3.5 }).air(0, 0.1, 4200, 1500, 0.8, { mode: 1, q: 1.4, fall: 5 }).tone(0.03, 0.26, 2900 - v * 90, 1900, 0.09, { fall: 4 }).done(0.31, 1.4)],
  // the blast: a crack, the floor moves, pieces come down
  boom: [2, v => { const c = new Cut(1.7, v + 61); c.air(0, 0.05, 7000, 2500, 1.3, { fall: 4 }).tone(0, 0.7, 92, 26, 1.2, { fall: 4.5, shape: 0.6 }).air(0.004, 0.7, 2300, 190, 3, { fall: 4.5 }).air(0.1, 1.5, 380, 70, 1.5, { fall: 3.6, rise: 0.05 }); for (let i = 0; i < 7; i++) c.ring(0.35 + i * 0.15 + c.rnd() * 0.06, 500 + 420 * Math.abs(c.rnd()), 0.12, 0.06 * (1 - i / 9), 4); return c.done(0.45, 2.4); }],
  // the arc bolt goes out on a wall
  splash: [3, v => new Cut(0.42, v + 71).air(0, 0.05, 3400, 1200, 1, { mode: 1, q: 1, fall: 5 }).sparks(0, 0.4, 1.4, 900, 3.5).tone(0, 0.1, 420, 130, 0.5, { shape: 0.4, fall: 4 }).done(0.17, 1.2)],
  // motor saw: full throttle, the disc singing in the steel (one piece for each bite, they overlap; 16 bangs fit between two), and idling
  saw: [4, v => new Cut(0.27, v + 81).motor(0, 0.27, 145.5, 1.5, { res: 330, uneven: 0.2, fall: 1, rise: 0.02 }).tone(0, 0.27, 291, 291, 0.35, { shape: 1, fall: 1, rise: 0.02 }).air(0, 0.27, 4600 - v * 250, 3900, 1.3, { mode: 1, q: 2.4, fall: 1.4, rise: 0.02 }).ring(0.01, 1900 + v * 90, 0.22, 0.14, 3).done(0.36, 1.5)],
  sawidle: [2, v => new Cut(0.56, v + 91).motor(0, 0.56, 40, 1.6, { res: 130 + v * 6, uneven: 0.45, fall: 0.4, rise: 0.05 }).air(0, 0.56, 900, 850, 0.25, { mode: 1, q: 1, fall: 0.4, rise: 0.06 }).done(0.16, 1.1)],
  // an empty weapon: the hammer falls on nothing
  dry: [1, () => new Cut(0.16, 101).latch(0, 1350, 1).latch(0.022, 820, 0.45).done(0.19, 1.2)],
  // another weapon comes up: straps and cloth, a knock, a click
  swap: [2, v => new Cut(0.45, v + 111).air(0, 0.18, 900, 1600, 0.7, { mode: 1, q: 0.8, fall: 2, rise: 0.05 }).latch(0.15, 480 + v * 40, 1).latch(0.28, 980, 0.6).air(0.27, 0.16, 1200, 700, 0.3, { mode: 1, q: 0.8, fall: 2, rise: 0.03 }).done(0.45, 1.5)],
  fist: [2, v => new Cut(0.3, v + 121).tone(0, 0.12, 170, 70, 1.4, { fall: 4 }).air(0, 0.07, 1500, 400, 1.2, { fall: 5 }).ring(0.002, 390 + v * 45, 0.26, 0.35, 5).done(0.44, 1.7)],
  // the hands at work: a cell out, a cell in, the charge building; one charge pushed in; the twin tipped open and shut; the slide
  // real guns: a magazine out and in, the bolt pulled back and let go; the belt of the machine gun; the cartridge cases of the revolver; the cord of the motor saw
  magout: [2, v => new Cut(0.28, 301 + v).latch(0, 1050 + v * 60, 0.8).air(0.02, 0.13, 1500, 2300, 0.45, { mode: 1, q: 1, fall: 2, rise: 0.02 }).latch(0.15, 420, 0.35).done(0.2, 1.3)],
  magin: [2, v => new Cut(0.3, 311 + v).air(0, 0.08, 1900, 1200, 0.4, { mode: 1, q: 1, fall: 2, rise: 0.02 }).latch(0.08, 560 + v * 30, 1.3).latch(0.105, 1250, 0.5).tone(0.08, 0.08, 150, 80, 0.7, { fall: 4 }).done(0.3, 1.5)],
  rack: [2, v => new Cut(0.36, 321 + v).latch(0, 1300 + v * 50, 0.6).air(0.01, 0.09, 1900, 1100, 0.6, { mode: 1, q: 1.2, fall: 1.5, rise: 0.01 }).latch(0.15, 760 + v * 40, 1.3).ring(0.152, 1900, 0.09, 0.2, 3).tone(0.15, 0.07, 190, 95, 0.6, { fall: 4 }).done(0.34, 1.6)],
  belt: [1, () => { const c = new Cut(0.62, 331); for (let i = 0; i < 9; i++) c.ring(0.02 + i * 0.055 + c.rnd() * 0.012, 1700 + 500 * c.rnd(), 0.06, 0.35, 3).air(0.02 + i * 0.055, 0.02, 3200, 1800, 0.4, { mode: 1, fall: 3 }); return c.done(0.16, 1.2); }],
  cases: [1, () => { const c = new Cut(0.6, 341); c.latch(0, 900, 0.8); for (let i = 0; i < 6; i++) c.ring(0.16 + i * 0.05 + Math.abs(c.rnd()) * 0.04, 3100 + 700 * c.rnd(), 0.12, 0.4, 3); return c.done(0.16, 1.1); }],
  cord: [1, () => new Cut(0.75, 351).air(0, 0.24, 700, 2600, 0.9, { mode: 1, q: 1.5, fall: 0.6, rise: 0.03 }).motor(0.16, 0.14, 24, 1.1, { res: 120, uneven: 0.5 }).motor(0.3, 0.45, 52, 1.5, { res: 150, uneven: 0.4, fall: 0.8 }).done(0.24, 1.3)],
  cellout: [1, () => new Cut(0.3, 131).latch(0, 900, 0.8).air(0.03, 0.2, 1100, 2100, 0.6, { mode: 1, q: 1, fall: 3, rise: 0.04 }).tone(0.02, 0.24, 520, 90, 0.25, { shape: 0.3, fall: 2 }).done(0.2, 1.3)],
  cellin: [1, () => new Cut(0.3, 141).air(0, 0.08, 1700, 1000, 0.4, { mode: 1, q: 1, fall: 2, rise: 0.02 }).latch(0.08, 520, 1.3).tone(0.08, 0.1, 160, 75, 0.9, { fall: 4 }).done(0.3, 1.5)],
  charge: [1, () => new Cut(0.42, 151).tone(0, 0.4, 190, 760, 0.6, { shape: 0.35, fall: 1, rise: 0.05, rough: 0.12, by: 0.5 }).tone(0, 0.4, 382, 1530, 0.2, { fall: 1, rise: 0.05 }).sparks(0.1, 0.3, 0.3, 200, 0).latch(0.36, 980, 0.8).done(0.12, 1.1)],
  shell: [3, v => new Cut(0.22, v + 161).air(0, 0.07, 1500, 900, 0.5, { mode: 1, q: 1, fall: 2, rise: 0.015 }).latch(0.07, 640 + v * 45, 1.1).done(0.2, 1.4)],
  tipopen: [1, () => new Cut(0.5, 171).latch(0, 420, 1).ring(0.03, 260, 0.35, 0.3).air(0.05, 0.4, 3800, 1700, 0.5, { mode: 1, fall: 3, rise: 0.03 }).latch(0.2, 300, 0.7).done(0.24, 1.4)],
  tipshut: [1, () => new Cut(0.42, 181).tone(0, 0.14, 150, 58, 1.3, { fall: 4 }).latch(0, 350, 1.4).ring(0.004, 285, 0.32, 0.3).latch(0.09, 800, 0.6).done(0.3, 1.6)],
  slide: [1, () => new Cut(0.5, 191).latch(0, 520, 1).air(0.02, 0.12, 1300, 800, 0.6, { mode: 1, q: 1, fall: 2 }).latch(0.17, 410, 1.4).tone(0.17, 0.12, 170, 80, 0.8, { fall: 4 }).tone(0.2, 0.28, 240, 620, 0.16, { shape: 0.3, fall: 1.5, rise: 0.05 }).done(0.42, 1.6)],
};
export const voice = (name, v = 0) => VOICES[name][1](v % VOICES[name][0]);
