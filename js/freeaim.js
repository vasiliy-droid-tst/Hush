// Free aim, as with the crossbow in Catacombs: while the gun is up it moves inside a small box round the middle of the screen, and
// only what pushes past the edge turns the view. `yaw`, `pitch` (input.js) are always where the shots go; x, y here = how far that
// is from the middle of the picture (x > 0: left, y > 0: down). (No screen needed.)
export const BOX = { x: 0.1, y: 0.06 }, HOME = 5;       // radians each way; how fast the gun comes back to the middle
export class FreeAim {
  constructor() { this.x = this.y = 0; this.open = 0; this.on = true; }
  // the aim has moved by so much: the part that stays inside the box does not turn the view
  move(dx, dy) { const c = (v, d, m) => { m = Math.max(m, Math.abs(v)); return Math.max(-m, Math.min(m, v + d)); }; this.x = c(this.x, dx, BOX.x * this.open); this.y = c(this.y, dy, BOX.y * this.open); }
  // up: 0..1, how far the gun is up; held: is it meant to be. Returns how much the aim itself moves back to the middle
  step(dt, up, held) { this.open = this.on && held ? up : 0; if (this.open > 0) return [0, 0]; const k = Math.abs(this.x) + Math.abs(this.y) < 1e-4 ? 1 : 1 - Math.exp(-dt * HOME), a = -this.x * k, b = -this.y * k; if (k === 1) this.x = this.y = 0; else { this.x += a; this.y += b; } return [a, b]; }
}
