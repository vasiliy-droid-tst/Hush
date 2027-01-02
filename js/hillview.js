// King of the hill on the screen: the ring on the floor, the sign that shows the way, the clocks (the rules: hill.js)
import * as R from './rules.js'; import { eyeOf } from './sim.js'; import { HILL, goodHold, goodWide, PLANS } from './hill.js'; import { fitsOn } from './range.js';
const $ = id => document.getElementById(id), COLOURS = [[0.17, 0.3, 0.56], [0.56, 0.16, 0.12], [0.42, 0.38, 0.3]], clock = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// a band on the floor along the rim, only where the floor belongs to the hill. 12 numbers a corner, as in models.js
function ring(H, c) {
  const v = [], N = H.nav, n = 120, at = (a, r) => [H.x + Math.cos(a) * r, H.y + Math.sin(a) * r], h = a => { const [x, y] = at(a, H.r - 14), i = N.cell(x, y, N.ok, H.z); if (i < 0 || !H.cells.has(i)) return null; const p = N.at(i); return Math.hypot(p[0] - x, p[1] - y) < 40 ? p[2] : null; };
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2, p = h(a), q = h(b); if (p === null || q === null || Math.abs(p - q) > 30) continue; const z = Math.max(p, q) + 1.4, [o1, o2, i1, i2] = [at(a, H.r), at(b, H.r), at(a, H.r - 7), at(b, H.r - 7)]; for (const t of [o1, o2, i2, o1, i2, i1]) v.push(t[0], t[1], z, 0, 0, 1, ...c, 0.1, 0.5, 0); }
  return new Float32Array(v.length ? v : 36);
}
// the model for the picture, in the colour of who holds it
export const hillModel = (view, H, tr) => { const c = H.holder ?? 2, head = `hill ${Math.round(H.x)} ${Math.round(H.y)} ${H.r} `; if (view.hillAt !== head) { view.drop('hill '); view.hillAt = head; } return { mesh: view.mesh(head + c, () => ring(H, COLOURS[c])), joints: [tr(0, 0, 0)], light: 150, glow: 1 }; };
// the sign: where it is and how far, at the edge of the screen when it is not in front
export function hillSign(H, me, view, yaw) {
  const e = $('hillAt'), inn = !!H && !me.dead && H.has(me); if (!H || me.late || $('board').style.display === 'block') { e.style.display = 'none'; return; } if (me.dead) { e.style.display = ''; e.className = ''; e.textContent = `You are back in ${Math.max(0, Math.ceil(HILL.back - me.deadT))} s`; e.style.transform = `translate(-50%,${(-innerHeight * 0.3).toFixed(0)}px)`; return; } e.style.display = ''; e.className = H.both ? 'both' : H.holder === null ? '' : 't' + H.holder;
  const dx = H.x - me.x, dy = H.y - me.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), off = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)), W = innerWidth / 2 - 70, T = inn ? (H.both ? 'Both teams are here' : 'You are holding the hill') : `Hill ${Math.round(d / 32)} m`; if (e.textContent !== T) e.textContent = T;
  // (always above the cross, never on it: one has to be able to aim at who stands on the hill)
  let x = 0, y = -innerHeight * 0.3; if (!inn) { if (Math.cos(off) > 0.3) [x, y] = view.spot(a, Math.atan2(eyeOf(me) - H.z - 62, d)); else x = off > 0 ? -W : W; x = Math.max(-W, Math.min(W, x)); y = Math.max(-innerHeight * 0.3, Math.min(-innerHeight * 0.19, -72, y)); } e.style.transform = `translate(calc(${x.toFixed(0)}px - 50%),${y.toFixed(0)}px)`;
}
// the countdown: what the team that holds it still needs. beep(last): called once for each of the last ten seconds
let beeped = -1;
export function hillCount(H, me, beep) {
  const e = $('hillCount'), on = H && !me.late && $('board').style.display !== 'block' && (H.holder !== null || H.both); if (!on) { if (e.style.display !== 'none') e.style.display = 'none'; beeped = -1; return; }
  const t = H.holder, left = t === null ? 0 : Math.max(0, Math.ceil(H.goal - H.time[t])), T = H.both ? 'Both teams are in there: the clock stands still' : `${t === me.team ? 'Your team wins' : R.TEAMS[t] + ' wins'} in `, b = H.both ? '' : clock(left);
  e.style.display = ''; e.className = H.both ? 'both' : `t${t}${left <= 10 ? ' last' : ''}`; if (e.firstChild.textContent !== T) e.firstChild.textContent = T; if (e.lastChild.textContent !== b) e.lastChild.textContent = b;
  if (!H.both && left <= 10 && left > 0 && left !== beeped) { beeped = left; beep(t === me.team); }
}
// other attachments while the round goes on (key T): a list at the left for the gun in the hands. o: { touch, fit, me(), on(): are attachments switched on, pick(slot, key), say(t) }
export class FitList {
  constructor(box, o) { this.box = box; this.o = o; this.open = false; this.was = ''; }
  rows() { const f = this.o.me(), w = f.busy?.k === 'swap' ? f.busy.to : f.weapon; return R.GUNFITS.map(slot => { const l = fitsOn(slot, w), n = l.includes(this.o.fit[slot]) ? this.o.fit[slot] : null; return { text: R.FITNAMES[slot], n: l.length < 2 ? 'nothing fits this gun' : (n ? R.EXTRAS[n].name : 'none') + ((f.fit[slot] ?? null) === (this.o.fit[slot] ?? null) ? '' : ' …'), off: l.length < 2, go: () => this.o.pick(slot, l[(l.indexOf(n) + 1) % l.length]) }; }); }
  flip() { if (!this.o.on()) { this.open = false; this.o.say('Attachments are switched off. The switch is in the menu (Esc), further down.'); return; } this.open = !this.open; this.draw(true); }
  // 1 to 4 while it is open (true: taken)
  key(n) { const r = this.open && this.rows()[n - 1]; if (!r) return false; if (!r.off) r.go(); return true; }
  draw(shown) {
    const on = shown && this.o.on(); if (!on) this.open = false; const rows = this.open ? this.rows() : [], k = on ? JSON.stringify([this.open, rows.map(r => [r.text, r.n])]) : ''; if (k === this.was) return; this.was = k; const B = this.box, t = this.o.touch; B.innerHTML = ''; B.className = this.open ? 'on' : ''; B.style.display = on ? 'block' : 'none'; if (!on) return; if (this.open) B.style.display = '';
    const but = (a, b, go, off) => { const e = document.createElement('button'), x = document.createElement('span'), y = document.createElement('b'); x.textContent = a; y.textContent = b; e.append(x, y); e.disabled = !!off; e.onpointerdown = v => { v.preventDefault(); v.stopPropagation(); if (!off) go(); }; B.append(e); return e; };
    but((t ? '' : 'T  ') + 'Attachments', this.open ? 'close' : '', () => this.flip()).className = 'top'; rows.forEach((r, i) => but((t ? '' : `${i + 1}  `) + r.text, r.n, r.go, r.off));
  }
}
// the lines at the top right
export const hillScores = (H, me, round) => [`Round ${round}, hold it for ${clock(H.goal)}`, ...R.TEAMS.map((n, t) => `${n}${me.team === t ? ' (you)' : ''}: ${clock(Math.min(H.goal, H.time[t]))}${H.holder === t ? ' holds it' : ''}`), H.both ? 'Both are in there: no clock runs' : H.holder === null ? 'Nobody is on the hill' : ''].filter(Boolean).join('\n');
// what is said when something happens
export function hillNews(e, H, me) {
  if (e.t === 'hill') return e.team === me.team ? 'Your team holds the hill.' : `${R.TEAMS[e.team]} holds the hill.`; if (e.t === 'plan' && e.team === me.team && Object.hasOwn(PLANS, e.what)) return PLANS[e.what]; return '';
}
export const hillAbout = (min, wide) => `Blue against Red. Somewhere on the map a round area ${wide} m across is marked. Your clock runs while only your team stands in it; with both teams in there, none does. The first team with ${min} minute${min > 1 ? 's' : ''} wins. Who falls is back after ${HILL.back} seconds. Your shots do not hurt your team.`;
export const hillOver = (h, w) => R.TEAMS.map((n, t) => `${n}: ${clock(h[t] || 0)} on the hill, ${w[t]} won`);
// the two choices in the menu
export function hillRows(shown, now, set, guest) {
  $('holdRow').hidden = $('wideRow').hidden = !shown; if (!shown) return; const fill = (s, l, unit, v, go) => { s.innerHTML = ''; for (const k of l) s.append(new Option(unit(k), k)); s.value = v; s.disabled = guest; s.onchange = () => go(+s.value); };
  fill($('oHold'), HILL.minutes, k => `${k} minute${k > 1 ? 's' : ''}`, goodHold(now.mins), v => set('mins', v)); fill($('oWide'), HILL.wide, k => `${k} m across`, goodWide(now.wide), v => set('wide', v));
}
