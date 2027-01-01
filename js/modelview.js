// The weapon by itself, to be looked at from all sides: on the weapon range (key L, or the button under "Workbench"). The mouse turns it, the wheel zooms, the right button held moves it; on a
// phone one finger turns, two fingers zoom and move. It is drawn in front of everything, on a grey sheet, in full light. (Sums only in the first half: tests/modelview.js.)
import { all, tr, rz, ry, sc, at } from './shape.js';
// (the weapon is made SMALL and stands FAR away: the same as looking from three times further, so its near end does not bulge and it still fits before the lens' end)
export const FAR = 62, SMALL = 0.35, AWAY = FAR / SMALL, ZOOM = [0.7, 9], SIDES = [['Right side', -1.5708, 0], ['Front', 3.1416, 0], ['Left side', 1.5708, 0], ['From behind', 0, 0.12], ['From above', -1.5708, -1.45], ['At an angle', -1.05, -0.22]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// how large a model is: its middle and half its length, width, height (moving parts at rest; the muzzle flash, joint 3, left out), with the pieces on it: more = [[data, joints]]
export function bounds(d, J, more = []) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const [d1, J1] of [[d, J], ...more]) for (let i = 0; i < d1.length; i += 12) { const j = d1[i + 11]; if (j >= 3) continue; const p = at(J1[j] || J1[0], d1[i], d1[i + 1], d1[i + 2]); for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } } return { mid: lo.map((v, k) => (v + hi[k]) / 2), half: lo.map((v, k) => (hi[k] - v) / 2) }; }
export class Turntable {
  constructor() { this.face(5); }
  face(i) { this.n = i; [this.name, this.yaw, this.pitch] = SIDES[i]; this.k = 1; this.x = this.y = 0; }
  next() { this.face((this.n + 1) % SIDES.length); }
  // dots on the screen: what is nearest to you goes with the mouse
  turn(dx, dy) { this.yaw += dx * 0.0085; this.pitch = clamp(this.pitch - dy * 0.0085, -1.55, 1.55); this.name = ''; }
  zoom(f) { this.k = clamp(this.k * f, ...ZOOM); }
  move(dx, dy) { this.x += dx; this.y += dy; }
  // so that all eight corners of its box are in the picture from the side it was last set to (the near end looks larger); turned by hand it keeps that size
  need(b, w, h) { const [, yaw, pitch] = SIDES[this.n], M = all(ry(pitch), rz(yaw)); let most = 0; for (let i = 0; i < 8; i++) { const p = at(M, ...b.half.map((v, k) => i >> k & 1 ? v : -v)), near = AWAY / (AWAY + p[0]); most = Math.max(most, Math.abs(p[1]) * near * 2.08 / w, Math.abs(p[2]) * near * 2.08 / h); } return most; }
  // W, H: the screen; free: the part of it nothing stands on [left, top, right, bottom]; b: bounds. C: the eye. Returns where the weapon stands and the lens to draw it with
  frame(C, b, W, H, free) {
    const wide = Math.max(1, W / H), w = free[2] - free[0], h = free[3] - free[1], dot = Math.max(b.half[0] * 2.4 / w, this.need(b, w, h)) / this.k;       // (dot: how much one dot is at the weapon)
    const lim = b.half[0] * 1.3 / dot; this.x = clamp(this.x, -lim, lim); this.y = clamp(this.y, -lim, lim); const X = (free[0] + free[2]) / 2 - W / 2 + this.x, Y = (free[1] + free[3]) / 2 - H / 2 + this.y;
    return { G: all(C, tr(FAR, -X * dot * SMALL, -Y * dot * SMALL), sc(SMALL), ry(this.pitch), rz(this.yaw), tr(-b.mid[0], -b.mid[1], -b.mid[2])), sheet: all(C, tr(FAR + 48, 0, 0)), lens: dot * W / 2 / AWAY / wide };
  }
}

export class ModelView {
  // o: { touch, bench() → its element, changed(on), places: { slot: name }, list(slot) → the pieces for it [{ key, name, on, lines: [[good, text]] }], fit(slot, key) }
  constructor(box, o) {
    this.o = o; this.on = false; this.table = new Turntable(); this.sizes = new Map(); const el = this.el = document.createElement('div'); el.id = 'model'; el.innerHTML = '<div id="modelSays"><p></p><button data-a="side">Next side</button><button data-a="less" aria-label="Smaller">−</button><button data-a="more" aria-label="Larger">+</button><button data-a="done">Back</button></div>'; const does = this.does = document.createElement('div'); does.id = 'does'; el.append(does); this.slot = Object.keys(o.places)[0]; this.shown = true; this.was = ''; box.prepend(el); does.addEventListener('pointerdown', e => e.stopPropagation()); does.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
    const T = this.table, act = { side: () => T.next(), less: () => T.zoom(0.8), more: () => T.zoom(1.25), done: () => this.flip() }; for (const b of el.querySelectorAll('button')) b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); act[b.dataset.a](); };
    const F = new Map(), mid = () => { const [a, b] = [...F.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])]; };
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (F.size < 2) F.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
    el.addEventListener('pointermove', e => { const p = F.get(e.pointerId); if (!p) return; e.stopPropagation(); if (F.size > 1) { const a = mid(); F.set(e.pointerId, [e.clientX, e.clientY]); const b = mid(); T.move(b[0] - a[0], b[1] - a[1]); if (a[2] > 20) T.zoom(b[2] / a[2]); } else { this.mouse(e.clientX - p[0], e.clientY - p[1], e.buttons); F.set(e.pointerId, [e.clientX, e.clientY]); } });
    const off = e => F.delete(e.pointerId); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('wheel', e => { if (!document.pointerLockElement) this.wheel(e.deltaY); }, { passive: true });
  }
  mouse(dx, dy, buttons = 0) { if (buttons & 2) this.table.move(dx, dy); else this.table.turn(dx, dy); }
  wheel(d) { this.table.zoom(d > 0 ? 1 / 1.12 : 1.12); }
  // a key while it is open (true: taken; everything but the workbench and the menu is)
  key(k) { if (k === 'KeyL') this.flip(); else if (!this.on) return false; else if (k === 'KeyT') return false; else if (k === 'KeyF') this.table.next(); else if (k === 'KeyI') this.place(); else if (k === 'Next' || k === 'Prev') this.wheel(k === 'Next' ? 1 : -1); else if (k === 'Equal' || k === 'NumpadAdd') this.table.zoom(1.25); else if (k === 'Minus' || k === 'NumpadSubtract') this.table.zoom(0.8); return true; }
  flip(on = !this.on) { if (on === this.on) return; this.on = on; if (on) this.table.face(5); document.body.classList.toggle('model', on); this.o.changed(on); }
  // what every piece does, one place on the gun at a time. On small screens the workbench and this list take turns
  place() { const l = Object.keys(this.o.places); this.slot = l[(l.indexOf(this.slot) + 1) % l.length]; this.does.scrollTop = 0; }
  fill() {
    const q = this.o.bench(), small = innerWidth < 1000 && q?.classList.contains('on'), l = this.o.list(this.slot), k = JSON.stringify([this.slot, small, l]); if (k === this.was) return; this.was = k; const D = this.does, old = D.scrollTop, add = (tag, text, to = D, c = '') => { const e = document.createElement(tag); e.textContent = text; e.className = c; to.append(e); return e; }; D.hidden = small; this.el.classList.toggle('full', small); D.innerHTML = '';
    const b = add('button', this.o.places[this.slot]); add('b', this.o.touch ? 'next place' : 'I: next place', b); b.onclick = () => this.place(); if (!l.length) add('p', 'Nothing for this place fits this gun.');
    for (const e of l) { const d = add('div', '', D, e.on ? 'on' : ''), h = add('h4', e.name, d); if (e.on) add('b', 'fitted', h); for (const [good, t] of e.lines) add('p', t, d, good > 0 ? 'good' : good < 0 ? 'less' : ''); if (!e.lines.length) add('p', 'Changes nothing on this gun.', d); d.onclick = () => this.o.fit(this.slot, e.key); } D.scrollTop = old; const on = D.querySelector('.on'); if (on && !small) { const a = on.offsetTop, b = a + on.offsetHeight; if (a < D.scrollTop) D.scrollTop = a - 6; else if (b > D.scrollTop + D.clientHeight) D.scrollTop = b - D.clientHeight + 6; }
  }
  says(name) { this.fill(); const t = `${name}${this.table.name ? ': ' + this.table.name.toLowerCase() : ''}\n${this.o.touch ? 'One finger turns it, two fingers zoom and move it.' : 'Mouse: turn. Wheel: zoom. Right button: move. F: next side.\n1 to 6: change weapon and pieces. L: back.'}`, p = this.el.querySelector('p'); if (p.textContent !== t) p.textContent = t; }
  // key: which shape; make() → [its mesh data, its joints at rest]
  frame(C, key, make) { let b = this.sizes.get(key); if (!b) this.sizes.set(key, b = bounds(...make())); const W = innerWidth, H = innerHeight, q = this.o.bench(), r = q && q.children.length ? [...q.children].map(e => e.getBoundingClientRect()).reduce((a, c) => ({ right: Math.max(a.right, c.right), bottom: Math.max(a.bottom, c.bottom) })) : null, free = [0, 0, W, H - 70]; if (r) { if (W > H) free[0] = r.right; else free[1] = Math.min(r.bottom, H * 0.78); } if (!this.does.hidden) { const d = this.does.getBoundingClientRect(); if (W > H) free[2] = d.left; else free[3] = d.top; } return this.table.frame(C, b, W, H, free); }
}
