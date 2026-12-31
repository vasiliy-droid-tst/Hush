// How a shot throws the aim: a quick push up (and a little aside), and then a slow way back, but only part of it. Pulling the
// mouse down meanwhile counts: what you have pulled back yourself is not given back a second time. (No screen needed.)
export const BACK = 0.55, WAIT = 0.11;       // the part that comes back by itself, and how long after the last shot it starts
export class Recoil {
  constructor() { this.clear(); }
  clear() { this.push = [0, 0]; this.back = [0, 0]; this.t = 9; }
  shot([side, up]) { this.push[0] += side; this.push[1] -= up; this.t = 0; }
  // the mouse moved by so much (pitch: down is more)
  pull(dy) { if (dy > 0) this.back[1] = Math.max(0, this.back[1] - dy); }
  // how far the view moves now: [yaw, pitch]
  step(dt) {
    const out = [0, 0], k = 1 - Math.exp(-dt * 38), r = this.t > WAIT ? 1 - Math.exp(-dt * 6) : 0; this.t += dt;
    for (let i = 0; i < 2; i++) { const p = this.push[i] * k; this.push[i] -= p; this.back[i] -= p * BACK; const b = this.back[i] * r; this.back[i] -= b; out[i] = p + b; } return out;
  }
}
