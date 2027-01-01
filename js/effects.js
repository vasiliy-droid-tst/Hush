// What a piece does to the gun in your hands, for the weapon range: the same gun is asked with it and without it, by the rules the game itself plays by (rules.js). So the list cannot promise
// anything the game does not do. What no number says (a flash, a glow) is in TOLD. good: 1 a help, -1 a drawback. (No screen needed: tests/effects.js.)
import * as R from './rules.js';
const m = d => `${d / 32 < 10 ? (d / 32).toFixed(1).replace('.0', '') : Math.round(d / 32)} m`, s = v => `${v.toFixed(2)} s`, x = v => `${v.toFixed(1)} times nearer`, n = v => String(Math.round(v * 10) / 10), W = f => R.WEAPONS[f.weapon], flat = () => 0.5;
// [what, how it is measured, how it is written ('%': only how much more or less), is more better]
const ASK = [
  ['Aimed, everything seems', f => 1 / R.zoomOf(f), x, true], ['Up to your eye in', R.aimTime, s, false], ['Your pace while aiming', R.aimPace, '%', true], ['Shots in the magazine', f => R.magOf(f, f.weapon), n, true], ['Reloading', R.loadTime, s, false], ['Drawing it', f => R.switchTime(f, f.weapon), s, false],
  ['Kick from the hip', f => R.recoil({ ...f, aim: 0 }, f.weapon, flat)[1], '%', false], ['Kick, aimed', f => R.recoil({ ...f, aim: 1 }, f.weapon, flat)[1], '%', false], ['Spread from the hip', f => R.stray({ ...f, aim: 0 }), '%', false], ['Spread, aimed', f => R.stray({ ...f, aim: 1 }), '%', false],
  ['Extra spread when you keep firing, aimed', f => R.stray({ ...f, aim: 1, heat: 1 }) - R.stray({ ...f, aim: 1 }), '%', false], ['Damage of a hit', f => (W(f).dmg || 0) * R.softer(f), n, true], ['Full force up to', f => (W(f).full || 0) * R.reachOf(f), m, true], ['A shot is heard from', f => R.loudOf(f, f.weapon), m, false],
  ['Your steps, walking, are heard from', f => R.LOUD.walk * R.steps(f), m, false], ['Running, from', f => R.LOUD.run * R.steps(f), m, false], ['Running speed', f => R.pace(f, 'run'), '%', true], ['Running tires you', R.tires, '%', false], ['Damage to arms and legs', f => R.limbs(f, 'armL'), '%', false] ];
const TOLD = {
  red: [[1, 'Its red point glows: easy to find in the dark'], [-1, 'The smaller window of the two']], holo: [[1, 'Its ring glows: easy to find in the dark'], [1, 'A large window: you see more round the ring']],
  p2x: [[-1, 'Aimed, you see nothing beside the glass']], heat: [[1, 'Aimed, everybody glows with warmth, even in the dark (not through walls)'], [-1, 'Aimed, you see nothing beside the glass']], scope: [[-1, 'Aimed, you see nothing beside the glass'], [-1, 'The glass flashes: whoever you aim at can see you, even in the dark']],
  laser: [[1, 'A red dot shows where the barrel points'], [-1, 'Everybody sees the dot and the beam, and you are easier to spot in the dark']], silencer: [[1, 'No flash and no coloured trail']],
  goggles: [[1, `You see in the dark (key N), ${R.BATTERY} seconds in all`], [-1, 'Bright rooms blind you while they are on'], [-1, 'They glow a little, and their hum is heard from 4 m']],
  mines: [[1, `${R.MINE.count} sticky mines (key X), live after ${R.MINE.arm} s`], [1, `Up to ${R.MINE.blast} damage, ${m(R.MINE.radius)} around`], [-1, 'The blast hurts you too'], [-1, 'They blink, a shot sets them off, and who crouches can sneak past']],
};
// what piece `name` changes on weapon w of fighter f: [{ good, text }]
export function effects(f, name, w = f.weapon) {
  const slot = R.EXTRAS[name].slot, calm = { ...f, weapon: w, aim: 0, low: 0, heat: 0, gait: 'still', busy: null, carry: 0, winded: 0, dead: false, daze: 0, big: 0, wounds: { armL: 0, armR: 0, legL: 0, legR: 0 } }, a = { ...calm, fit: { ...f.fit, [slot]: null } }, b = { ...calm, fit: { ...f.fit, [slot]: name } }, out = [];
  if (R.EXTRAS[name].on && !R.EXTRAS[name].on.includes(w)) return out;
  for (const [what, ask, as, more] of ASK) { const p = ask(a), q = ask(b); if (!Number.isFinite(p) || !Number.isFinite(q) || Math.abs(q - p) < 1e-6 * Math.max(1, Math.abs(p))) continue; const d = Math.round((q / p - 1) * 100); out.push({ good: (q > p) === more ? 1 : -1, text: as === '%' ? `${what}: ${Math.abs(d)}% ${d > 0 ? 'more' : 'less'}` : `${what}${/from$|to$|in$|seems$/.test(what) ? ' ' : ': '}${as(q)} (without: ${as(p).replace(' times nearer', ' times')})`, what, p, q }); }
  for (const [good, text] of TOLD[name] || []) out.push({ good, text }); if (name === 'barrel' && !W(calm).full) out.push({ good: 0, text: 'No longer reach: this gun keeps its full force at any distance anyway' });
  return out.sort((u, v) => v.good - u.good);
}
// the gun's own sights, when nothing is fitted there: [[good, text]]
export const irons = (f, w = f.weapon) => { const r = effects(f, 'red', w).find(e => e.what === 'Up to your eye in'); return R.WEAPONS[w].scope ? [[1, 'This gun has a scope of its own']] : [[1, 'Always there, adds no weight'], [-1, 'No glowing point: hard to find in the dark'], ...(r ? [[-1, `Up to your eye in ${s(r.p)} (with the red eye: ${s(r.q)})`]] : [])]; };
export const sign = e => e.good > 0 ? '+' : e.good < 0 ? '−' : '·';
