// What the weapon range (range.js) shows: the workbench at the left (key T, stays open while you shoot), the metres over every target, the damage where a shot landed, and the sums at the top right.
import * as R from './rules.js'; import { effects, sign } from './effects.js'; import { POSES, fitsOn } from './range.js'; import { eyeOf, tallOf } from './sim.js';
const PART = { head: 'head', body: 'body', armL: 'left arm', armR: 'right arm', legL: 'left leg', legR: 'right leg' }, LIFE = 1.5, r1 = n => n < 10 ? Math.round(n * 10) / 10 : Math.round(n);
export const parts = h => Object.entries(h.parts).sort((a, b) => b[1] - a[1]).map(([z, d]) => `${r1(d)} ${PART[z]}`).join(', ');
// the sums, in words
export function sums(R0, name) {
  const h = R0.last, l = [name]; if (R0.shots) l.push(`${R0.shots} shot${R0.shots > 1 ? 's' : ''}, ${Math.min(R0.met, R0.shots)} on target`); if (!h) return [...l, 'Shoot a target.'].join('\n');
  l.push(`${r1(h.sum)} damage from ${r1(h.m)} m: ${parts(h)}`); if (h.soaked > 0.5) l.push(`its armour took ${r1(h.soaked)} more`); const n = `${h.run.n} hit${h.run.n > 1 ? 's' : ''}, ${r1(h.run.sum)} damage`; l.push(h.killed ? `Down after ${n}${h.run.n > 1 ? ` in ${h.run.time.toFixed(2)} s` : ''}` : `This target so far: ${n}`); return l.join('\n');
}
export class RangeView {
  // o: { touch, weapon(k), model(): looks at the weapon, slot(s): this place was changed, keep() → words, say(t) }
  constructor(box, o) { this.box = box; this.o = o; this.on = false; this.floats = []; this.told = null; this.tags = new Map(); box.innerHTML = '<div id="bench"></div><div id="metres"></div>'; this.bench = box.firstChild; this.sky = box.lastChild; this.was = ''; }
  show(range) { this.range = range; this.floats = []; this.sky.innerHTML = ''; this.tags.clear(); this.about = ''; this.was = ''; this.told = null; this.box.style.display = range ? 'block' : 'none'; if (range) this.fill(); }
  rows() {
    const g = this.range, f = g.me, w = f.busy?.k === 'swap' ? f.busy.to : f.weapon, row = slot => { const l = fitsOn(slot, w), n = f.fit[slot], ok = l.includes(n); return { text: R.FITNAMES[slot], n: l.length < 2 ? 'nothing fits this gun' : ok && n ? R.EXTRAS[n].name : 'none', off: l.length < 2, go: () => { if (f.busy?.k === 'swap') return; const to = g.swap(slot); this.o.slot(slot); this.about = to ? [R.EXTRAS[to].name, ...effects(f, to).map(e => `${sign(e)} ${e.text}`)].join('\n') : ''; } }; };
    return [{ text: 'Weapon', n: R.WEAPONS[w].name, go: () => { this.about = ''; this.o.weapon(g.next()); } }, ...R.FITPLACES.map(row), { text: 'Targets', n: POSES[g.pose], go: () => g.turn() }, { text: 'Their armour', n: g.armour ? `${R.MOST.armour}, as in a game` : 'none', go: () => g.plates() }, { text: 'Use this gun and these pieces in my games', n: '', go: () => { this.about = this.o.keep(f); } }];
  }
  // a key while it is open: 1 to 9 (taken: true)
  key(n, all) { const r = (this.on || all) && this.rows()[n - 1]; if (!r) return false; if (!r.off) r.go(); this.fill(); return true; }
  flip() { this.on = !this.on; this.fill(); }
  fill() {
    const rows = this.on ? this.rows() : [], k = JSON.stringify([this.on, rows.map(r => [r.text, r.n, r.off]), this.about]); if (k === this.was) return; this.was = k; const B = this.bench, t = this.o.touch; B.innerHTML = ''; B.className = this.on ? 'on' : '';
    const but = (a, b, go, off) => { const e = document.createElement('button'), x = document.createElement('span'), y = document.createElement('b'); x.textContent = a; y.textContent = b; e.append(x, y); e.disabled = !!off; e.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); if (!off) { go(); this.fill(); } }; B.append(e); return e; };
    but((t ? '' : 'T  ') + 'Workbench', this.on ? 'close' : 'open', () => this.flip()).className = 'top'; but((t ? '' : 'L  ') + 'Look at the weapon', '', () => this.o.model()).className = 'top'; rows.forEach((r, i) => but((t ? '' : `${i + 1}  `) + r.text, r.n, r.go, r.off)); if (this.on && this.about) { const p = document.createElement('p'); p.textContent = this.about; B.append(p); }
  }
  // spot: where something stands on the screen, [x, y] from the middle
  draw(dt, view, yaw, eye) {
    const g = this.range; if (!g) return; this.fill(); const me = g.me, Z = eyeOf(me), round = R.glass(me) && me.aim > 0.7 ? innerHeight * 0.37 : 1e9, place = (x, y, z, el, up, side = 0) => { const dx = x - eye.x, dy = y - eye.y, a = Math.atan2(dy, dx), on = Math.cos(a - yaw) > 0.3; el.style.display = on ? '' : 'none'; if (on) { const [X, Y] = view.spot(a, Math.atan2(Z - z, Math.hypot(dx, dy))); if (Math.hypot(X, Y) > round) el.style.display = 'none'; el.style.transform = side ? `translate(${(X + side).toFixed(1)}px,${(Y - up).toFixed(1)}px)` : `translate(${X.toFixed(1)}px,${(Y - up).toFixed(1)}px) translate(-50%,-100%)`; } };
    for (const t of g.targets) { let el = this.tags.get(t); if (!el) { el = document.createElement('span'); this.sky.append(el); this.tags.set(t, el); } const m = Math.round(Math.hypot(t.x - me.x, t.y - me.y) / 32), s = `${m} m${t.dead ? '' : t.run ? `\n${Math.ceil(t.hp)} left` : ''}`; if (el.textContent !== s) el.textContent = s; place(t.x, t.y, t.z + (t.dead ? 20 : tallOf(t)) + 4, el, 4); }
    while (g.hits.length) { const h = g.hits.shift(), el = document.createElement('i'); this.sky.append(el); this.floats.push({ h, el, t: 0 }); }
    this.floats = this.floats.filter(q => { q.t += dt; if (q.t > LIFE) { q.el.remove(); return false; } const s = parts(q.h), c = q.h.killed ? 'down' : q.h.parts.head ? 'head' : ''; if (q.el.textContent !== s) q.el.textContent = s; q.el.className = c; q.el.style.opacity = Math.min(1, (LIFE - q.t) * 2.5); place(q.h.x, q.h.y, q.h.z, q.el, 10 + q.t * 46, 24); return true; });
  }
}
