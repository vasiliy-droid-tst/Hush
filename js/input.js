// Keyboard and mouse, or fingers, turned into one command per step.
import { Recoil } from './recoil.js'; import { FreeAim } from './freeaim.js';
export const isTouch = () => { const o = localStorage.getItem('hush.controls'); return o ? o === 'touch' : matchMedia('(pointer: coarse)').matches; };
const clamp1 = v => Math.max(-1, Math.min(1, v));
export class Input {
  constructor(canvas, $) {
    this.canvas = canvas; this.keys = new Set(); this.yaw = 0; this.pitch = 0; this.sens = +(localStorage.getItem('hush.sens') || 1); this.k = 1; this.once = {}; this.fire = false; this.aim = this.aimTap = false; this.aimClick = localStorage.getItem('hush.aim') === 'click'; this.lean = 0; this.low = false; this.useHeld = false; this.stick = { id: null, x: 0, y: 0, run: false }; this.playing = () => false; this.onKey = () => {};
    addEventListener('keydown', e => { if (!this.playing()) return; if (!['F5', 'F11', 'F12'].includes(e.code)) e.preventDefault(); if (e.repeat) return; this.keys.add(e.code); if (e.code === 'ControlLeft' || e.code === 'ControlRight') this.duck(); if (e.code === 'KeyF') this.once.use = true; if (e.code === 'KeyR') this.once.reload = true; if (e.code === 'KeyG') this.once.lure = true; this.onKey(e.code); });
    // Ctrl: a tap goes down, a tap comes up (the user, 2026-12-31); C crouches while it is held. Held together with W, Ctrl would close the tab
    // unless the browser hands us its own shortcuts (fullscreen() in main.js); elsewhere it at least asks first
    this.recoil = new Recoil(); this.free = new FreeAim(); this.free.on = localStorage.getItem('hush.free') !== '0';
    addEventListener('beforeunload', e => { if (this.playing()) { e.preventDefault(); e.returnValue = ''; } });
    addEventListener('keyup', e => this.keys.delete(e.code)); const drop = () => { this.keys.clear(); this.fire = this.aim = false; }; addEventListener('blur', drop);
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; if (!this.locked) drop(); this.onLock?.(this.locked); });
    addEventListener('mousemove', e => { if (!this.locked) return; if (this.spin) this.spin(e.movementX, e.movementY, e.buttons); else this.turn(e.movementX * 0.0022, e.movementY * 0.0022); });
    canvas.addEventListener('mousedown', e => { if (this.locked && e.button === 0) { this.fire = true; this.once.fire = true; } if (this.locked && e.button === 2) { if (this.aimClick) this.tapAim(); else this.aim = true; } }); addEventListener('mouseup', e => { if (e.button === 0) this.fire = false; if (e.button === 2) this.aim = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('wheel', e => { if (this.locked) { e.preventDefault(); this.onKey(e.deltaY > 0 ? 'Next' : 'Prev'); } }, { passive: false });
    // fingers: the left half walks (push past the ring to run), the right half looks; buttons for the rest
    const stop = e => { e.preventDefault(); e.stopPropagation(); }, zone = $('move'), base = $('stick'), knob = $('knob'), S = this.stick, R = 52, looks = new Map();
    zone.addEventListener('pointerdown', e => { stop(e); if (S.id !== null) return; zone.setPointerCapture(e.pointerId); Object.assign(S, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); base.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; base.className = 'on'; knob.style.transform = ''; });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== S.id) return; stop(e); let x = e.clientX - S.ox, y = e.clientY - S.oy; const d = Math.hypot(x, y); S.run = d > R * 1.35 && -y > Math.abs(x) * 0.7; if (d > R) { x *= R / d; y *= R / d; } S.x = x / R; S.y = y / R; knob.style.transform = `translate(${x}px,${y}px)`; base.className = S.run ? 'on run' : 'on'; });
    const end = e => { if (e.pointerId === S.id) { Object.assign(S, { id: null, x: 0, y: 0, run: false }); base.className = ''; } }; zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    const look = el => { el.addEventListener('pointerdown', e => { stop(e); el.setPointerCapture(e.pointerId); looks.set(e.pointerId, [e.clientX, e.clientY]); }); el.addEventListener('pointermove', e => { const p = looks.get(e.pointerId); if (!p) return; stop(e); this.turn((e.clientX - p[0]) * 0.0055, (e.clientY - p[1]) * 0.0055); looks.set(e.pointerId, [e.clientX, e.clientY]); }); const off = e => looks.delete(e.pointerId); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); };
    look($('look')); look($('bFire')); look($('bPeekL')); look($('bPeekR'));
    const hold = (id, on, off = () => {}) => { const el = $(id); el.addEventListener('pointerdown', e => { stop(e); el.setPointerCapture(e.pointerId); el.classList.add('down'); on(); }); const o = () => { el.classList.remove('down'); off(); }; el.addEventListener('pointerup', o); el.addEventListener('pointercancel', o); };
    hold('bFire', () => { this.fire = true; this.once.fire = true; }, () => { this.fire = false; }); hold('bPeekL', () => { this.lean = -1; }, () => { this.lean = 0; }); hold('bPeekR', () => { this.lean = 1; }, () => { this.lean = 0; });
    hold('bUse', () => { this.useHeld = true; this.once.use = true; }, () => { this.useHeld = false; }); hold('bReload', () => { this.once.reload = true; }); hold('bNight', () => this.onKey('KeyN')); hold('bSight', () => this.onKey('KeyV')); hold('bMine', () => this.onKey('KeyX')); hold('bLure', () => { this.once.lure = true; }); hold('bHeal', () => this.onKey('KeyH')); hold('bSwap', () => this.onKey('Next')); hold('bMap', () => this.onKey('Tab')); hold('bPause', () => this.onKey('Pause'));
    $('bLow').addEventListener('pointerdown', e => { stop(e); this.duck(); }); this.lowBtn = $('bLow');
    $('bAim').addEventListener('pointerdown', e => { stop(e); this.tapAim(); }); this.aimBtn = $('bAim');
  }
  turn(dx, dy) { const k = this.sens * this.k, p = this.pitch; this.recoil.pull(dy * k); this.yaw -= dx * k; this.pitch = Math.max(-1.4, Math.min(1.4, p + dy * k)); this.free.move(-dx * k, this.pitch - p); }
  // where the picture looks: the aim without its place in the box
  get eyeYaw() { return this.yaw - this.free.x; }
  get eyePitch() { return this.pitch - this.free.y; }
  // (recoil: the view moves, so that you really have to aim again)
  settle(dt, up = 0) { const [a, b] = this.recoil.step(dt), [c, d] = this.free.step(dt, up, this.aim || this.aimTap); this.yaw += a + c; this.pitch = Math.max(-1.4, Math.min(1.4, this.pitch + b + d)); }
  duck(on = !this.low) { this.low = on; this.lowBtn.classList.toggle('down', on); }
  tapAim() { this.aimTap = !this.aimTap; this.aimBtn.classList.toggle('down', this.aimTap); }
  unaim() { if (this.aimTap) { this.aimTap = false; this.aimBtn.classList.remove('down'); } }
  reset() { this.recoil.clear(); this.yaw = this.eyeYaw; this.pitch = this.eyePitch; this.free.x = this.free.y = 0; this.unaim(); this.aim = false; this.keys.clear(); this.once = {}; this.fire = false; this.lean = 0; this.duck(false); this.useHeld = false; Object.assign(this.stick, { id: null, x: 0, y: 0, run: false }); }
  command() {
    const k = (...c) => c.some(x => this.keys.has(x)) ? 1 : 0, S = this.stick, o = this.once; this.once = {};
    const c0 = { yaw: this.yaw, pitch: this.pitch, fwd: clamp1(k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') - S.y), side: clamp1(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + S.x), run: !!k('ShiftLeft', 'ShiftRight') || S.run, crouch: !!k('KeyC') || this.low, lean: clamp1(k('KeyE') - k('KeyQ') + this.lean), fire: this.fire, aim: this.aim || this.aimTap, firePressed: !!o.fire, use: !!k('KeyF') || this.useHeld, usePressed: !!o.use, reload: !!o.reload, lure: !!o.lure };
    if (this.free.x) { const q = this.free.x, c = Math.cos(q), n = Math.sin(q), f = c0.fwd, d = c0.side; c0.fwd = f * c - d * n; c0.side = d * c + f * n; } return c0;       // (forward is where the picture looks, not the gun)
  }
}
