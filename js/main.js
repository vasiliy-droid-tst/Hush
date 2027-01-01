// Hush: the page itself: loads the level, runs the hunt, shows it.
import { Board, record, find, found } from './missions.js'; import { NotePage } from './notepage.js'; import { RANGE, Range, fitsOn } from './range.js'; import { RangeView, sums } from './rangeview.js'; import { ModelView } from './modelview.js'; import { effects, sign } from './effects.js'; import { OFFERED, RIFLES } from './rifle.js'; import { Watcher } from './habits.js'; import { Music, TUNES } from './music.js'; import { MAPS, fetchMap, mapOf, ownMaps } from './maps.js'; import { Placing, blend } from './place.js'; import { Sight } from './sight.js'; import { Mind, STYLES, pickStyle, setFor } from './mind.js'; import { bent, eyeAt, Sim, eyeOf, tallOf, wrap } from './sim.js'; import { Nav } from './nav.js'; import { goodCrew, LEVELS, lines, member } from './crew.js'; import { CAPTAINS, goodLead } from './captain.js'; import { Bot } from './bot.js'; import { View } from './view.js'; import { Sound } from './sound.js'; import { Input, isTouch } from './input.js'; import { Smooth } from './smooth.js'; import * as R from './rules.js'; import * as M from './models.js'; import { Mission, startOf, keysOf, pack, unpack } from './mission.js'; import { Chart } from './chart.js'; import { mood as moodOf, stride, stand, LIMBS } from './limbs.js'; import { grasp, firstPerson, gunJoints } from './pose.js'; import { all, mul, tr, rx, ry, rz, sc, at, sub3, cross, basis } from './shape.js'; import { Net } from './net.js'; import { SEATS, Host, Guest, resetLevel } from './online.js';
const $ = id => document.getElementById(id), STEP = 1 / 60, NAMES = { bullets: 'Bullets', shells: 'Shells', rounds: 'Revolver rounds', cells: 'Arc cells', medkits: 'Repair kit', lures: 'Noise maker', armour: 'Armour' };
const puff = (pic, seq, e, o = {}) => fx.push({ pic, seq, each: 0.07, x: e.x, y: e.y, z: e.z, t: 0, ...o });
let choice = R.goodSet((() => { try { return JSON.parse(localStorage.getItem('hush.set')); } catch (e) { return null; } })() || { [R.placeOf(localStorage.getItem('hush.special')) || 'x']: localStorage.getItem('hush.special') }), armed = false, glows = [];
const NEXT = 20;
// the hunters' minds: the game itself or Qwen, and in which style they hunt
const mind = new Mind({ store: localStorage }); let led = localStorage.getItem('hush.mind') === 'qwen', style = localStorage.getItem('hush.style') || 'plain'; const sight = new Sight(); let small = localStorage.getItem('hush.mind') === 'eyes'; const sees = () => small && sight.ready, thinks = () => led && mind.ready, styleNow = () => pickStyle(style === 'plain' && (thinks() || sees()) ? 'mix' : style);
function minds() {
  const S = $('oStyle'), M = $('oMind'), names = [['plain', 'As before'], ['mix', 'A different style each time'], ...Object.entries(STYLES).map(([k, s]) => [k, s.name])]; S.innerHTML = names.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); if (!names.some(n => n[0] === style)) style = 'plain'; S.value = style; M.value = led ? 'qwen' : small ? 'eyes' : 'game';
  const tell = () => { if (host) { host.style = style === 'plain' && (thinks() || sees()) ? 'mix' : style; host.led = thinks(); host.small = sees(); } $('aboutStyle').textContent = STYLES[style]?.about || (style === 'mix' || thinks() || sees() ? 'Ghost, Spider, Brawler, Marksman or Fox: you find out which.' : ''); }, says = t => { $('mindSays').textContent = led || small ? t : ''; };
  const ask = async () => { if (small) { says('Loading the small eyes…'); const ok = await sight.load(); if (small) says(ok ? 'Ready. The next contestant knows of you only what it finds in the picture from its own eyes, and what it hears.' : 'The small eyes do not work here. The contestants have the ordinary ones.'); tell(); return; } if (!led) { says(''); tell(); return; } says('Looking for Qwen…'); const ok = await mind.find(); if (ok) mind.prepare(styleNow()); says(ok ? 'Qwen is ready. It plays the next contestant that comes in.' : 'Qwen cannot be reached from here. The game thinks for the contestants.'); tell(); };
  mind.onStatus = says; mind.camera = b => look(b); sight.camera = shoot; mind.onLesson = learned; learned(); $('forget').onclick = () => { const B = $('forget'); if (B.dataset.sure) { mind.forget(); delete B.dataset.sure; learned(); } else { B.dataset.sure = 1; B.textContent = 'Really forget everything?'; setTimeout(() => { delete B.dataset.sure; B.textContent = 'Forget everything'; }, 4000); } }; S.onchange = () => { style = S.value; localStorage.setItem('hush.style', style); tell(); }; M.onchange = () => { led = M.value === 'qwen'; small = M.value === 'eyes'; localStorage.setItem('hush.mind', M.value); ask(); }; minds.tell = tell; ask();
}
// what Qwen has learned about you, in the menu
function learned() {
  const l = $('lessons'); $('memory').hidden = !(mind.lessons.length || mind.won || mind.lost); $('learnedHead').textContent = `What Qwen knows about you (it won ${mind.won}, you won ${mind.lost})`; $('journalAt').textContent = mind.file ? 'From its journal, the file qwen-journal.md in the Hush folder. It reads it before every hunt; you may change it.' : ''; l.innerHTML = ''; for (const t of mind.lessons.length ? mind.lessons : ['Nothing yet.']) { const e = document.createElement('li'); e.textContent = t; l.append(e); } if (!$('forget').dataset.sure) $('forget').textContent = 'Forget everything';
}
// noise makers, grenades and mines, in the air and on the floor. A mine blinks once a second when it is armed
const flat = o => { const a = Math.abs(o.n[2]) > 0.5 ? [1, 0, 0] : [0, 0, 1], y = cross(o.n, a); return basis(cross(y, o.n), y, o.n, [o.x, o.y, o.z]); };
// (a grenade comes out of the muzzle you see, as the shots do, and is on its true way a third of a second later)
const tossed = new WeakMap(), out = o => { if (o.kind !== 'grenade' || o.t > 0.35) return o; let b = tossed.get(o.by); if (!b || b.id !== o.id) { const m = muzzle(o.by); b = { id: o.id, off: m ? [m[0] - o.x, m[1] - o.y, m[2] - o.z] : [0, 0, 0] }; if (o.by) tossed.set(o.by, b); } const k = 1 - o.t / 0.35; return { ...o, x: o.x + b.off[0] * k, y: o.y + b.off[1] * k, z: o.z + b.off[2] * k }; };
const lying = () => sim.lures.map(out).map(o => ({ mesh: view.mesh(o.kind || 'lure', () => M.thing(o.kind || 'lure')), joints: [o.kind === 'mine' ? flat(o) : all(tr(o.x, o.y, o.z), rz(o.id + o.t * (o.rest ? 0 : 9)), rx(o.rest ? 0 : o.x * 0.05))], light: level.lightAt(o.x, o.y, o.z), glow: o.kind === 'mine' ? (o.t < R.MINE.arm || o.t % 1 < 0.18 ? 1 : 0.05) : o.kind ? 0.4 + 0.6 * (o.t * 8 % 2 | 0) : o.rest && (o.t * 4 | 0) % 2 ? 1 : 0.2 }));
// the trails of shots, dashed: they fly out from the gun in its colour, hang in the air for a moment and lead back to whoever fired
const TRAIL = { speed: 9000, stay: 0.9 };
function trace(e) {
  const yaw = Math.atan2(e.ty - e.y, e.tx - e.x), own = e.f === me, side = own ? ({ left: 5, middle: 0, hidden: 0 }[held.side] ?? -5) * (1 - 0.6 * me.aim) : -3, on = own ? 40 : 20, a = [e.x + Math.cos(yaw) * on - Math.sin(yaw) * side, e.y + Math.sin(yaw) * on + Math.cos(yaw) * side, e.z - (own ? 5 : 6)], v = sub3([e.tx, e.ty, e.tz], a), l = Math.hypot(...v); if (l < 24 || Math.hypot(e.tx - e.x, e.ty - e.y) < on + 8) return;
  traces.push({ a, v, l, w: e.w, t: 0, f: e.f, to: [e.tx, e.ty, e.tz], fresh: true }); if (traces.length > 60) traces.shift();
}
// where the muzzles are that you see. Your own weapon is drawn with a lens of its own: `mine(d)` is the place in the hall, d in front of your eye, that lies
// behind its muzzle in the picture. Shots start there, so that they leave the barrel (the rules do not change: they hit where the cross is)
let mine = null; const muzzles = new WeakMap(), flown = new Map(), muzzle = f => f === me ? mine?.(40) : f && muzzles.get(f);
function leave() {
  for (const o of traces) if (o.fresh) { o.fresh = false; const m = muzzle(o.f); if (!m) continue; const v = sub3(o.to, m), l = Math.hypot(...v); if (l > 12 && v[0] * o.v[0] + v[1] * o.v[1] + v[2] * o.v[2] > 0) Object.assign(o, { a: m, v, l }); }
}
// a rocket or a glowing ball: it leaves the muzzle too and comes onto its true path bit by bit, until where it will hit
function shown(o) {
  let b = flown.get(o.id); if (!b) {
    if (flown.size > 60) for (const id of flown.keys()) if (!sim.bolts.some(q => q.id === id)) flown.delete(id);
    const r = Math.hypot(o.vx, o.vy, o.vz) || 1, u = [o.vx / r, o.vy / r, o.vz / r], s = [o.x - o.vx * o.t, o.y - o.vy * o.t, o.z - o.vz * o.t], m = muzzle(o.by); b = { u, s, d: 0, far: 1, off: [0, 0, 0] };
    if (m) { const w = sub3(m, s), d = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], c = level.cast(...s, s[0] + u[0] * 2600, s[1] + u[1] * 2600, s[2] + u[2] * 2600); b.d = d; b.off = w.map((n, i) => n - u[i] * d); b.far = Math.max(d + 60, Math.min(1, c.t ?? 1) * 2600); } flown.set(o.id, b);
  }
  const d = (o.x - b.s[0]) * b.u[0] + (o.y - b.s[1]) * b.u[1] + (o.z - b.s[2]) * b.u[2], k = Math.max(0, Math.min(1, 1 - (d - b.d) / (b.far - b.d))); return { ...o, x: o.x + b.off[0] * k, y: o.y + b.off[1] * k, z: o.z + b.off[2] * k };
}
// as seen from P: pieces, each as thick as its distance asks for, so that a far trail does not vanish
function trails(P) {
  const out = []; for (const o of traces) {
    const head = Math.min(1, (o.t + 0.012) * TRAIL.speed / o.l), fade = 1 - o.t / TRAIL.stay, n = Math.max(1, Math.min(16, Math.ceil(o.l * head / 170))), u = o.v.map(c => c / o.l), y0 = Math.abs(u[2]) > 0.9 ? [1, 0, 0] : [-u[1], u[0], 0], yl = Math.hypot(...y0), z0 = cross(u, y0.map(c => c / yl));
    for (let i = 0; i < n; i++) { const p = o.a.map((c, j) => c + o.v[j] * head * i / n), k = Math.max(2, Math.min(24, Math.hypot(p[0] - P.x, p[1] - P.y) * 0.02)) * fade; out.push({ mesh: view.mesh('+trace-' + o.w, () => M.extra('trace-' + o.w)), joints: [basis(o.v.map(c => c * head / n), y0.map(c => c / yl * k), z0.map(c => c * k), p)], light: 255, glow: 1 }); }
  } return out;
}
// the picture one of the hunters sees: from its eyes, by the light there is. With the special sight it is the same grey and pink picture that you get with V
const EYES = [640, 360], SMALL = [288, 162], WIDE = [512, 288];
async function shoot(b) {
  const special = b.f.sight;
  const f = b.f, S = sim; if (b.sim !== S || f.dead) return null; const P = f.lean > 0.5 && f.peekAt || f, yaw = f.yaw, cam = { x: P.x, y: P.y, z: eyeOf(f), yaw, pitch: f.pitch, roll: 0, fov: Math.PI / 2 * 1.02, zoom: 1 - (1 - R.zoomOf(f)) * f.aim }, solid = [], people = [], made = o => !o.dead && !R.mates(f, o) && R.madeOut(o, Math.max(S.lightAt(o), f.night ? 170 : 0), Math.hypot(o.x - P.x, o.y - P.y) * R.dizzy(f, wrap(Math.atan2(o.y - P.y, o.x - P.x) - yaw)), f), heat = R.warm(f) && !b.small;
  for (const o of S.fighters) if (o !== f) { const l = robot(o, 0); if (heat ? !o.dead : made(o)) l[0].pink = true; solid.push(...l); }
  solid.push(...lying(), ...trails(P)); const shot = view.snap(cam, ...EYES, { solid, blood: S.blood, fx, bits, bolts: S.bolts }, f.night ? 1 : 0, heat ? 2 : special ? 1 : 0, 1.7), here = S.fighters.filter(o => o !== f && !o.dead && !R.mates(f, o) && [0.6, 0.92].some(k => level.sees({ x: P.x, y: P.y, z: cam.z }, { ...bent(o, k), z: o.z + tallOf(o) * k }))).map(o => ({ o, made: made(o), wx: bent(o, 0.7).x, wy: bent(o, 0.7).y, d: Math.hypot(o.x - P.x, o.y - P.y), light: S.lightAt(o) }));
  const pic = await shot, wide = pic.wide, mates = S.fighters.filter(o => o !== f && !o.dead && R.mates(f, o)).map(o => wrap(Math.atan2(o.y - P.y, o.x - P.x) - yaw)).filter(a => Math.abs(a) < 1.2).map(a => 500 - Math.tan(a) / wide * 500); for (const o of here) { const a = Math.atan2(Math.sin(Math.atan2(o.wy - P.y, o.wx - P.x) - yaw), Math.cos(Math.atan2(o.wy - P.y, o.wx - P.x) - yaw)); if (Math.abs(a) < 1.2) { const x = 500 - Math.tan(a) / wide * 500; if (x > -20 && x < 1020) people.push({ ...o, x }); } }
  return { data: pic.data, people: people.filter(p => p.made), hidden: people.filter(p => !p.made), mates, yaw, wide, special };
}
// a blow to the head: the edges of the picture blurred, for Qwen as for you (style.css, #edge) and for the small eyes (sight-worker.js)
function edges(k, c, [w, h], dz) {
  if (dz < 0.03) return; const t = edges.t ||= document.createElement('canvas'), g = Object.assign(t, { width: w, height: h }).getContext('2d'); g.filter = `blur(${dz * w / 110}px)`; g.drawImage(c, 0, 0, w, h); g.filter = 'none'; g.globalCompositeOperation = 'destination-in'; g.setTransform(w / 2, 0, 0, h / 2, w / 2, h / 2); const m = g.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2); m.addColorStop(0.28, 'transparent'); m.addColorStop(0.6, '#000'); g.fillStyle = m; g.fillRect(-1, -1, 2, 2); k.drawImage(t, 0, 0);
}
async function look(b) {
  const pic = await shoot(b); if (!pic) return null; const { people, yaw, wide, special } = pic, SENT = special ? SMALL : WIDE;
  const [w, h] = EYES, c = look.c ||= Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(pic.data.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0);
  // small: Qwen finds people in it just as well, and half a second sooner
  const s = Object.assign(look.s ||= document.createElement('canvas'), { width: SENT[0], height: SENT[1] }), k = s.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, ...SENT); edges(k, c, SENT, Math.min(1, b.f.daze / 2.5));
  const blob = await new Promise(r => s.toBlob(r, 'image/jpeg', 0.8)), url = await new Promise(r => { const q = new FileReader(); q.onload = () => r(q.result); q.readAsDataURL(blob); }); return look.last = { url, people, yaw, wide, special };
}
// what a hunter had in mind, told when it is over
const thought = b => b?.led && b.thought ? `Qwen the ${STYLES[b.style].name} thought: “${b.thought}”` : '';
// attachments: switched on or off before the game (online: by the host), and what you take along
let extras = localStorage.getItem('hush.extras') === '1', fit = R.goodFit(JSON.parse(localStorage.getItem('hush.fit') || 'null')); if (!localStorage.getItem('hush.fit')) fit = R.goodFit({ sight: 'red', mag: 'quick', under: 'vertical', muzzle: 'silencer', self: 'goggles' });
let limbs = localStorage.getItem('hush.limbs') !== '0';       // (shots hit the limbs where they are seen)
let keeps = localStorage.getItem('hush.keeps') !== '0';       // (found weapons are kept beside your own)
let guess = localStorage.getItem('hush.guess') !== '0';       // (the computer's hunters guess where the others are: guess.js)
let shoves = localStorage.getItem('hush.shove') !== '0';       // (heavy hits push)
let special = localStorage.getItem('hush.sight') !== '0'; const specialOn = () => host ? host.special : guest ? guest.special !== false : special;
// the kind of game (rules.js TYPES), how many computer players, how large the teams, which team you want
const kept = (k, d, l) => { const v = localStorage.getItem(k); return l.includes(v) ? v : d; }; let kind = kept('hush.type', 'duel', Object.keys(R.TYPES)), foes = +kept('hush.foes', '3', [...'01234567']), size = +kept('hush.size', '3', [...'234']), side = kept('hush.side2', '', ['', '0', '1']);
const extrasOn = () => host ? host.extras : guest ? guest.extras : extras;                         // seconds until another hunter comes in
let wad, level, nav, view, sound, input, sim, me, bots = [], play = false, over = false, nextIn = 0, panel = null, order = {}, fx = [], camZ = 0, red = 0, last = 0, left = 0, peekL = false, peekR = false, peekT = 0, shotT = 9, bellShow = 0, bellDir = 0, lift = 0; let traces = []; const FIRE = [1.15, 0.95, 0.7], BLUE = [0.45, 0.6, 1.5]; let shake = 0, crossNow = 20; const smooth = new Smooth();
document.body.classList.toggle('touch', isTouch());

// another map: the picture, the sounds and the game move over
let mapId = null, moving = 0;
function land(m) { if (m.id === mapId && m.level === level) return; ({ id: mapId, wad, level, nav } = m); view.land(wad, level); sound.wad = wad; sound.nav = nav; chooseMap(); }
function chooseMap() {
  const el = $('oMap'); if (!el.options.length) for (const m of [...MAPS, RANGE]) el.append(new Option(m.name, m.id)); for (const o of el.options) o.hidden = o.disabled = veiled(mapOf(o.value)) || (o.value === RANGE.id && online() && !alone()); $('toRange').hidden = online() && !alone(); $('toRange').textContent = inRange() ? 'Back to the hunt' : 'Try weapons on the range'; const now = host?.land?.id || mapId; el.value = now; el.disabled = !!guest; $('aboutMap').textContent = (host?.land && host.sim ? 'From the next round. ' : guest ? 'The host has chosen it. ' : '') + mapOf(now).about;
  el.onchange = () => travel(el.value);
}
// a secret mission nobody here has found yet
function veiled(m) { return !!m.secret && !found(localStorage).includes(m.id) && m.id !== (host?.land?.id || mapId); }
async function travel(id) {
    const n = ++moving; if (id !== RANGE.id) localStorage.setItem('hush.map', id); $('go').disabled = true; $('aboutMap').textContent = 'Loading …';
    try { const m = await fetchMap(id); if (n !== moving || guest) return; if (alone()) drop(); if (host) { host.land = m; chooseKind(); } else { land(m); begin(); $('go').textContent = first(); choose(); } } catch (e) { $('netSays').textContent = e.message; }
    if (n === moving) { $('go').disabled = false; chooseMap(); }
}

async function load() {
  await ownMaps();
  ({ id: mapId, wad, level, nav } = await fetchMap(localStorage.getItem('hush.map')).catch(() => fetchMap(mapOf(null).id))); view = new View($('c'), wad, level); sound = new Sound(wad, nav); input = new Input($('c'), $);
  input.playing = () => play; input.onKey = key; input.onLock = on => { if (!on && play && !isTouch() && performance.now() > settling) pause(); };
  const opt = (id, get, set) => { $(id).value = get; $(id).oninput = e => set(+e.target.value); }; view.gamma = +(localStorage.getItem('hush.bright') || 1.15);
  if (isTouch() || !document.documentElement.requestFullscreen) $('fullRow').hidden = true; $('fullSays').textContent = `Full screen (${keysToo() ? 'a short Esc pauses, holding Esc leaves it' : 'Esc pauses and leaves it'})`; $('oFull').checked = localStorage.getItem('hush.full') !== '0'; $('oFull').onchange = e => localStorage.setItem('hush.full', e.target.checked ? '1' : '0');
  $('oAim').value = input.aimClick ? 'click' : 'hold'; $('oAim').onchange = e => { input.aimClick = e.target.value === 'click'; input.unaim(); localStorage.setItem('hush.aim', e.target.value); }; if (isTouch()) $('aimRow').hidden = true;
  $('oFree').checked = input.free.on; $('oFree').onchange = e => { input.free.on = e.target.checked; localStorage.setItem('hush.free', e.target.checked ? '1' : '0'); };
  $('oNear').value = held.near ? '1' : '0'; $('oNear').onchange = e => { held.near = e.target.value === '1'; localStorage.setItem('hush.near', e.target.value); };
  $('oZones').checked = zonesOn; $('oZones').onchange = e => showZones(e.target.checked);
  { const q = $('oRifle'); q.innerHTML = ''; for (const k of OFFERED) q.append(new Option(RIFLES[k].name, k)); const kept = localStorage.getItem('hush.rifle2');
    // a look may bring its own name (title): shown on this device wherever the rifle is named
    const plain = R.WEAPONS.rifle.name, hushed = R.EXTRAS.silencer.about, named = k => { const t = RIFLES[k]?.title || plain; R.WEAPONS.rifle.name = t; R.EXTRAS.silencer.about = hushed.replace(plain, t); return k; };
    q.value = named(M.dress(OFFERED.includes(kept) ? kept : OFFERED[0])); q.onchange = () => { localStorage.setItem('hush.rifle2', named(M.dress(q.value))); shapes.delete('rifle'); choose(); }; } $('oKind').value = held.kind; $('oKind').onchange = e => { held.kind = e.target.value; localStorage.setItem('hush.kind2', held.kind); };
  $('oSide').value = held.side; $('oSide').onchange = e => { held.side = e.target.value; localStorage.setItem('hush.side', held.side); }; for (const [id, k] of [['oSmall', 'small'], ['oHands', 'hands']]) { $(id).checked = held[k]; $(id).onchange = e => { held[k] = e.target.checked; localStorage.setItem('hush.' + (k === 'hands' ? 'hands2' : k), held[k] ? '1' : '0'); }; }
  places(); minds();
  $('oLooks').value = looks; $('oLooks').onchange = e => { looks = e.target.value; localStorage.setItem('hush.looks', looks); };
  { const b = $('oFine'); b.checked = view.isFine; b.onchange = () => { view.fine(b.checked); localStorage.setItem('hush.fine', b.checked ? '1' : '0'); }; } opt('oBright', view.gamma, v => { view.gamma = v; localStorage.setItem('hush.bright', v); }); opt('oSens', input.sens, v => { input.sens = v; localStorage.setItem('hush.sens', v); }); opt('oVol', sound.vol, v => sound.volume(v)); opt('oMusic', music.vol, v => music.volume(v)); { const b = $('oMusicIn'); b.checked = music.inside; b.onchange = () => music.within(b.checked); } for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { sound.start(); music.start(sound.c, sound.master); }, { once: true, capture: true });
  chooseMap(); choose(); begin(); lobby(); $('go').disabled = false; $('go').textContent = first(); $('go').onclick = go; $('toRange').onclick = async () => { if (inRange()) { await travel(homeMap()); return; } await travel(RANGE.id); if (inRange()) go(); }; $('toBoard').onclick = () => board.board(); best(); requestAnimationFrame(frame);
}
const best = () => { const b = +(localStorage.getItem('hush.best') || 0); $('best').textContent = b ? `Best: ${b} contestant${b > 1 ? 's' : ''} in one life` : ''; };

// host and guests: what you have chosen
function tellPick() { if (host) Object.assign(host.players.get(0), { set: { ...choice }, fit: { ...fit }, side: side === '' ? null : +side, kits: kits() }); if (guest) net.send({ t: 'pick', set: choice, fit, side: side === '' ? null : +side, kits: kits() }); }
// what you carried out of each mission, on this device
const kits = () => { const o = {}; for (const m of MAPS) if (m.mission) try { const k = JSON.parse(localStorage.getItem('hush.kit.' + m.id)); if (k) o[m.id] = k; } catch {} return o; };
function chooseKind() {
  if (!online() && inRange()) { $('kinds').style.display = 'none'; $('aboutKind').textContent = 'No game: nobody shoots back. Walk about, go as near as you like, and try everything.'; $('foesRow').hidden = $('sizeRow').hidden = $('sideRow').hidden = true; return; }
  const solo = !!mapOf(host?.land?.id || mapId).mission, crew = solo && online() && !alone(); $('kinds').style.display = solo ? 'none' : ''; if (solo) { $('aboutKind').textContent = crew ? 'A mission together: keys count for everybody. Who falls stays down until a partner stands beside and holds F (or Search). It is lost when all are down. Everybody who stands has to be at the exit. More players, more guards. Key Tab shows the map, with your partners.' : 'A mission: find every key, then the way out. Key Tab shows the map. One life. Guards who see or hear you come after you; a shot is heard far away. Supplies and secrets lie about.'; $('foesRow').hidden = $('sizeRow').hidden = $('sideRow').hidden = true; return; }
  const now = host ? host.type : guest ? guest.type || 'all' : kind, room = online() && !alone(), el = $('kinds'); el.innerHTML = '';
  for (const k in R.TYPES) { const b = document.createElement('button'); b.textContent = R.TYPES[k]; b.className = k === now ? 'on' : ''; b.disabled = !!guest; b.onclick = () => { if (k === now) return; kind = k; localStorage.setItem('hush.type', k); if (alone()) drop(); if (host) host.setType(k); if (!online()) $('go').textContent = armed && !over && k === 'duel' ? 'Go on' : 'Start the hunt'; choose(); }; el.append(b); }
  $('aboutKind').textContent = (guest ? 'The host has chosen it. ' : room && sim ? 'A change counts from the next round. ' : '') + (now === 'duel' ? (room ? 'Two play, one life each, the others watch. The winner stays in. With nobody else here, a computer player comes in.' : 'You and one contestant. When it falls, another one comes after 20 seconds.') : now === 'all' ? 'Everybody against everybody, up to 8, one life each round. The last one standing wins.' : 'Blue against Red, one life each round. Your shots do not hurt your team. Computer players fill the empty places.');
  const F = $('oFoes'), least = now === 'all' && !room ? 1 : 0; F.innerHTML = ''; for (let i = least; i < 8; i++) F.append(new Option(i, i)); foes = Math.max(least, foes); F.value = foes; $('foesRow').hidden = now !== 'all' || !!guest; F.onchange = () => { foes = +F.value; localStorage.setItem('hush.foes', foes); if (host) host.hunters = foes; chooseCrew(); };
  const Z = $('oSize'); Z.value = guest ? guest.size : size; Z.disabled = !!guest; $('sizeRow').hidden = $('sideRow').hidden = now !== 'team'; Z.onchange = () => { size = +Z.value; localStorage.setItem('hush.size', size); if (host) host.setType(host.type, size); chooseCrew(); };
  const W = $('oTeam'); W.value = side; W.onchange = () => { side = W.value; localStorage.setItem('hush.side2', side); tellPick(); };
}
// the computer players one by one: style and skill (crew.js). Counts from the next round, in a duel for the next hunter
let crew = (() => { try { return goodCrew(JSON.parse(localStorage.getItem('hush.crew'))); } catch { return goodCrew(null); } })();
// who shares out the jobs among the computer players of a team (captain.js): [opponents, own side], '' = nobody
let lead = (() => { try { return goodLead(JSON.parse(localStorage.getItem('hush.lead'))); } catch { return goodLead(null); } })();
function chooseCrew() {
  const hide = !!guest || (!online() && inRange()) || !!mapOf(host?.land?.id || mapId).mission; notebook.show(); $('crew').hidden = $('guessRow').hidden = $('aboutGuess').hidden = $('skillRow').hidden = $('aboutSkill').hidden = hide; $('leads').hidden = hide || (host ? host.type : kind) !== 'team'; if (hide) return; { const b = $('oGuess'); b.checked = guess; $('guessSays').textContent = guess ? 'on' : 'off'; b.onchange = () => { guess = b.checked; localStorage.setItem('hush.guess', guess ? '1' : '0'); if (host) { host.guess = guess; if (host.sim) host.sim.guess = guess; } else if (sim) sim.guess = guess; chooseCrew(); }; } const type = host ? host.type : kind, keep = () => { localStorage.setItem('hush.crew', JSON.stringify(crew)); if (host) host.crew = crew; chooseCrew(); };
  const fill = (el, list, v, set, label) => { el.innerHTML = ''; for (const [k, n] of list) el.append(new Option(n, k)); el.value = v; if (label) el.setAttribute('aria-label', label); el.onchange = () => { set(el.value); keep(); }; }, skills = Object.entries(LEVELS).map(([k, l]) => [k, l.name]), like = 'Like all';
  fill($('oSkill'), [['', type === 'duel' && !(host && net) ? 'As before: each a little better' : 'As before'], ...skills], crew.skill, v => { crew.skill = v; }); $('aboutSkill').textContent = crew.skill ? `${LEVELS[crew.skill].name}: ${LEVELS[crew.skill].about}.` : '';
  for (const i of [0, 1]) fill($('oLead' + i), [['', 'Nobody: each for itself'], ...Object.entries(CAPTAINS).map(([k, c]) => [k, c.name])], lead[i], v => { lead[i] = v; localStorage.setItem('hush.lead', JSON.stringify(lead)); if (host) host.lead = lead; });
  $('aboutLead').textContent = [...new Set(lead.filter(Boolean))].map(k => `${CAPTAINS[k].name}: ${CAPTAINS[k].about}`).concat('A captain shares out the jobs; it knows only what its robots report by radio, and you can hear that from close by. On your own side one of them stays near you and comes when you are hurt or shooting. It takes two computer players on a side, or one beside a person.').join(' ');
  const box = $('crewList'); box.innerHTML = ''; for (const [i, name] of lines(type, foes, host ? host.size : size)) { const e = crew.each[i], row = document.createElement('div'), t = document.createElement('span'), a = document.createElement('select'), b = document.createElement('select'); t.textContent = name; fill(a, [['', like], ['plain', 'No style'], ...Object.entries(STYLES).map(([k, s]) => [k, s.name]), ['mix', 'Surprise me']], e.s, v => { e.s = v; }, `${name}: style`); fill(b, [['', like], ...skills], e.k, v => { e.k = v; }, `${name}: skill`); row.append(t, a, b); box.append(row); }
  $('crewSays').textContent = box.children.length ? `Like all: what is chosen above. ${type === 'duel' ? 'Counts for the next contestant.' : 'Counts from the next round.'}${type === 'team' ? ' People who join take the places of computer players on their side, the last ones first.' : ''}` : 'No computer players are chosen.';
}
function chooseExtras() {
  { const on = specialOn(), b = $('oSight'); b.checked = on; b.disabled = !!guest; $('sightSays').textContent = on ? 'on, for everybody' : 'off, for everybody'; b.onchange = () => { special = b.checked; localStorage.setItem('hush.sight', special ? '1' : '0'); if (host) { host.special = special; if (host.sim) host.sim.special = special; host.tellWho(); } else if (sim) sim.special = special; chooseExtras(); }; }
  { const on = host ? host.shoves : guest ? !!guest.shoves : shoves, b = $('oShove'); b.checked = on; b.disabled = !!guest; $('shoveSays').textContent = guest ? (on ? 'on: the host has chosen so' : 'off: the host has chosen so') : on ? 'on, for everybody' : 'off'; b.onchange = () => { shoves = b.checked; localStorage.setItem('hush.shove', shoves ? '1' : '0'); if (host) { host.shoves = shoves; if (host.sim) host.sim.shoves = shoves; host.tellWho(); } else if (sim) sim.shoves = shoves; chooseExtras(); }; }
  { const on = host ? host.keeps : guest ? guest.keeps !== false : keeps, b = $('oKeeps'); b.checked = on; b.disabled = !!guest; $('keepsSays').textContent = guest ? (on ? 'on: the host has chosen so' : 'off: the host has chosen so') : on ? 'on, for everybody' : 'off: they are exchanged'; b.onchange = () => { keeps = b.checked; localStorage.setItem('hush.keeps', keeps ? '1' : '0'); if (host) { host.keeps = keeps; if (host.sim) host.sim.keeps = keeps; host.tellWho(); } else if (sim) sim.keeps = keeps; chooseExtras(); }; }
  { const on = host ? host.limbs : guest ? guest.limbs !== false : limbs, b = $('oLimbs'); b.checked = on; b.disabled = !!guest; $('limbsSays').textContent = guest ? (on ? 'on: the host has chosen so' : 'off: the host has chosen so') : on ? 'on, for everybody' : 'off: a simple flat figure'; b.onchange = () => { limbs = b.checked; localStorage.setItem('hush.limbs', limbs ? '1' : '0'); if (host) { host.limbs = limbs; if (host.sim) host.sim.limbs = limbs; host.tellWho(); } else if (sim) sim.limbs = limbs; chooseExtras(); }; }
  const on = extrasOn(), tick = $('oExtras'); tick.checked = on; tick.disabled = !!guest; $('extraSays').textContent = guest ? (on ? 'on: the host has chosen so' : 'off: the host has chosen so') : on ? 'on, for everybody' : 'off'; $('extras').hidden = !on; tick.onchange = () => { extras = tick.checked; localStorage.setItem('hush.extras', extras ? '1' : '0'); if (host) { host.extras = extras; host.tellWho(); } chooseExtras(); };
  const list = $('extras'); list.innerHTML = '';
  for (const slot of R.FITPLACES) {
    const el = t => list.appendChild(document.createElement(t)), head = el('h3'), box = el('div'), about = el('p'); head.textContent = R.FITNAMES[slot]; box.className = 'picks'; for (const k of [...R.SLOTS[slot], null]) { const b = document.createElement('button'); b.textContent = k ? R.EXTRAS[k].name : 'Nothing'; b.className = fit[slot] === k ? 'on' : ''; b.onclick = () => { fit[slot] = k; localStorage.setItem('hush.fit', JSON.stringify(fit)); tellPick(); chooseExtras(); }; box.append(b); }
    const e = R.EXTRAS[fit[slot]], mine = e?.on && Object.values(choice).filter(k => e.on.includes(k)); about.textContent = !e ? 'Nothing gained, nothing lost.' : e.about + (!mine ? '' : mine.length ? ` Fits your guns: ${mine.map(k => R.WEAPONS[k].name).join(', ')}.` : ' It fits none of your guns.');
  }
}
// the weapons for this life: a side arm, a main gun, a specialty gun
function choose() {
  chooseKind(); chooseCrew(); const later = (armed || (online() && sim && me.id)) && !over; for (const p of R.PLACES) { const el = $('set-' + p); el.innerHTML = ''; for (const k of R.SET[p]) { const b = document.createElement('button'); b.textContent = R.WEAPONS[k].name; b.className = k === choice[p] ? 'on' : ''; b.onclick = () => { choice[p] = k; localStorage.setItem('hush.set', JSON.stringify(choice)); tellPick(); choose(); }; el.append(b); } $('about-' + p).textContent = R.WEAPONS[choice[p]].about; }
  $('setNow').textContent = later ? `You carry: ${R.guns(me).slice(1).map(k => R.WEAPONS[k].name).join(', ')}. Your choice counts from the next ${online() ? 'round' : 'life'}.` : ''; const kit = !later && inMission() && brought(); if (kit) { const f = R.newFighter(0, ''); if (unpack(f, kit)) { $('setNow').textContent = `You bring from the mission before: ${R.guns(f).slice(1).map(k => R.WEAPONS[k].name).join(', ')}. `; const b = document.createElement('button'); b.textContent = 'Begin with the set chosen above instead'; b.onclick = () => { localStorage.removeItem('hush.kit.' + mapId); localStorage.removeItem('hush.kit'); tellPick(); choose(); }; $('setNow').append(b); } } chooseExtras();
}

function begin() {
  resetLevel(level);
  sim = new Sim(level, nav); sim.guess = guess; sim.shoves = shoves; sim.limbs = limbs; sim.keeps = keeps; sim.on(event); if (inMission()) { me = sim.add('You', startOf(level)); fresh(); mission = new Mission(sim, me, mapOf(mapId).guards); bots = mission.bots; chart = new Chart(level, mission.items); return; } if (inRange()) { watcher = null; me = sim.add('You', startOf(level)); fresh(); sim.shoves = false; range = new Range(sim, me); return; } const S = nav.starts(); me = sim.add('You', S[Math.random() * S.length | 0]); fresh(); watcher = new Watcher(sim, [me]); hunter();
}
// what the hunters learn about you (habits.js): looked at during the hunt, written down after it
let watcher = null; const notebook = new NotePage(() => ({ id: host?.land?.id || mapId, level: host?.land?.level || level, nav: host?.land?.nav || nav, mission: !!mapOf(host?.land?.id || mapId).mission || (!online() && inRange()) }));
// one player against guards on a level of its own rules (mission.js)
let mission = null, chart = null; const inMission = () => !!mapOf(mapId).mission;
// the weapon range (range.js): a hall with targets, only alone
let range = null; const inRange = () => mapId === RANGE.id, first = () => inRange() ? 'To the range' : 'Start the hunt', homeMap = () => mapOf(localStorage.getItem('hush.map')).id;
const bench = new RangeView($('range'), { touch: isTouch(), weapon: k => { order.weapon = k; range.fresh(); }, model: () => model.flip(), slot: s => { model.slot = s; }, keep: f => {
  const p = R.placeOf(f.weapon); if (p) { choice[p] = f.weapon; localStorage.setItem('hush.set', JSON.stringify(choice)); } Object.assign(fit, f.fit); localStorage.setItem('hush.fit', JSON.stringify(fit)); tellPick(); chooseExtras(); return `From now on in your games: ${p ? `the ${R.WEAPONS[f.weapon].name}, ` : ''}${R.FITPLACES.map(s => f.fit[s]).filter(Boolean).map(k => R.EXTRAS[k].name).join(', ') || 'no attachments'}.${extras ? '' : ' (The switch "Attachments" in the menu is off: they count once it is on.)'}`; } });
// the weapon by itself, to be turned and zoomed (range only)
const model = new ModelView($('range'), { touch: isTouch(), bench: () => bench.bench, places: R.FITNAMES, fit: (slot, k) => { if (me.busy?.k !== 'swap') range.put(slot, me.fit[slot] === k ? null : k); },
  list: slot => { const w = me.busy?.k === 'swap' ? me.busy.to : me.weapon; return fitsOn(slot, w).filter(Boolean).map(k => ({ key: k, name: R.EXTRAS[k].name, on: me.fit[slot] === k, lines: effects(me, k, w).map(e => [e.good, `${sign(e)} ${e.text}`]) })); }, changed: on => { input.spin = on ? (x, y, b) => model.mouse(x, y, b) : null; input.fire = input.aim = false; input.once = {}; input.unaim(); } });
function fresh() { input.yaw = me.yaw; input.pitch = 0; camZ = eyeOf(me); sound.me = me; watched = null; bots = []; mission = chart = range = null; bench.show(null); model.flip(false); $('plan').style.display = 'none'; fx = []; over = false; panel = null; nextIn = 0; order = {}; red = 0; armed = false; glows = []; bits = []; traces = []; for (const q of cues.values()) q.el.remove(); cues.clear(); $('log').innerHTML = ''; $('panel').style.display = $('board').style.display = $('fell').style.display = 'none'; }
// each hunter that comes sees and shoots a little better than the last
function hunter() { const kit = armed && thinks() ? mind.take(STYLES[style] ? style : null) : null, c = member(crew, 0, styleNow()), st = kit ? kit.style : c.style, f = R.equip(sim.add(thinks() ? `Qwen the ${STYLES[st].name}` : sees() ? `Small eyes the ${STYLES[st].name}` : c.level ? c.name : 'Contestant', sim.farStart()), kit ? kit.kit.set : setFor(st)), n = Math.min(6, me.kills); if (armed && extras) R.outfit(f, kit ? kit.kit.fit : st ? STYLES[st].fit : R.anyFit()); f.color = 1 + (Math.random() * 7 | 0); bots.push(new Bot(sim, f, { ...(c.level ? c.skill : { react: 0.62 - n * 0.05, aim: 0.095 - n * 0.008, eyes: 0.85 + n * 0.06, ears: 0.9 + n * 0.05 }), style: st, led: thinks(), small: sees() })); if (kit) bots.at(-1).scheme = kit.kit.plan; }
// Full screen from the first click, in every browser (the user, 2026-12-31). Chrome and Edge can hand every key to a full-screen page (only on https or localhost): then Ctrl+W reaches the game, a short
// Esc only pauses, and the browser itself leaves full screen when Esc is held. Elsewhere Esc leaves at once, and the next click goes back
let settling = 0; const keysToo = () => !!navigator.keyboard?.lock;
function fullscreen() {
  if (!document.documentElement.requestFullscreen || !$('oFull').checked) return; settling = performance.now() + 1500;
  const grab = () => { if (play && !input.locked) $('c').requestPointerLock?.(); };          // going full screen can let go of the mouse
  (document.fullscreenElement ? Promise.resolve() : document.documentElement.requestFullscreen()).then(() => navigator.keyboard?.lock?.()).then(() => { grab(); setTimeout(() => { settling = 0; if (play && !input.locked) pause('Click to go on.'); }, 1500); }).catch(() => { settling = 0; });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) navigator.keyboard?.unlock?.(); });
function go() {
  if (!online() && kind !== 'duel' && !inMission() && !inRange()) { host = newHost({ send() {}, sendTo() {} }, 'You'); sim = null; tellPick(); }
  if (host && !host.sim) host.start(); if (guest && !guest.ready) return; if (!online()) { if (over) begin(); sim.special = special; sim.guess = guess; sim.shoves = shoves && !range; sim.limbs = limbs; sim.keeps = keeps; if (!armed) { armed = true; if (range) { range.arm(choice, fit); bench.show(range); say(isTouch() ? 'Swap at the workbench, at the left.' : 'Key T: the workbench. It stays open while you shoot.'); } else if (mission) say(task()); else { for (const b of bots) sim.fighters.splice(sim.fighters.indexOf(b.f), 1); bots = []; hunter(); } if (!range && !(mission && unpack(me, brought()))) { R.equip(me, choice); if (extras) R.outfit(me, fit); } } }
  sound.start(); play = true; document.body.classList.add('play'); input.reset(); if (!isTouch()) { $('c').requestPointerLock?.(); fullscreen(); } else document.documentElement.requestFullscreen?.()?.catch?.(() => {}); }
function pause(text) { play = false; document.body.classList.remove('play'); $('sub').textContent = text || 'Paused.'; $('go').textContent = over && !online() ? (mission ? 'Try again' : 'Hunt again') : 'Go on'; if (online() && !alone() && !text) $('sub').textContent = 'The game goes on without you: stay hidden.'; document.exitPointerLock?.(); best(); choose(); }

// ---- playing together: a room with a 4-letter code (net.js), the shared game itself (online.js)
let net = null, host = null, guest = null, people = [], watched = null, b0 = 0; const online = () => !!(host || guest), alone = () => !!host && !net;       // (alone: rounds against computer players only, without a room; then the game stops when you pause)
const living = () => { const l = sim.fighters.filter(f => !f.dead && f !== me), m = l.filter(f => R.mates(me, f)); return m.length ? m : l; }, next = o => { const l = living(); return l[(l.indexOf(o) + 1) % l.length] || null; };
// whose eyes you see through: your own, or once you are down somebody else's
function eyes() { if (!online() || !me.dead || me.deadT < 2.5) return me; if (!watched || (watched.dead && watched.deadT > 2)) watched = next(null) || watched; return watched || me; }
const scores = () => {
  const H = host || guest, n = t => sim.fighters.filter(f => !f.dead && (t === undefined || f.team === t)).length; if (sim.kind === 'team') return [`Round ${H.round}`, ...R.TEAMS.map((name, t) => `${name}${me.team === t ? ' (you)' : ''}: ${n(t)} standing, ${H.teamWins[t]} won`)].join('\n');
  return [`Round ${H.round}${sim.kind === 'all' ? `, ${n()} standing` : ''}`, ...[...people].sort((a, b) => b.wins - a.wins).map(p => `${p.name}  ${p.wins}`)].join('\n');
};
// the names of your team over their heads, as long as you can see them
const tags = new Map(); let tagT = 0;
function showTags(dt) {
  const box = $('tags'); if ((tagT -= dt) <= 0) { tagT = 0.12; const E = me.team !== null && !me.dead && (sim.kind === 'team' || mission) ? eyeAt(me) : null, now = new Set(E ? sim.fighters.filter(o => R.mates(me, o) && (mission ? !o.dead || o.down : !o.dead && level.sees({ x: E.x, y: E.y, z: eyeOf(me) }, { ...bent(o, 0.9), z: o.z + tallOf(o) * 0.9 }))) : []); box.className = me.team === 1 ? 'red' : ''; for (const [o, el] of tags) if (!now.has(o)) { el.remove(); tags.delete(o); } for (const o of now) if (!tags.has(o)) { const el = document.createElement('span'); el.textContent = o.name; box.append(el); tags.set(o, el); } }
  for (const [o, el] of tags) { if (mission) { const t = o.down ? `${o.name}: down!` : o.name; if (el.textContent !== t) { el.textContent = t; el.style.color = o.down ? '#ff8a6a' : ''; } } const dx = o.x - me.x, dy = o.y - me.y, a = Math.atan2(dy, dx), front = Math.cos(a - input.eyeYaw) > 0.35; el.style.display = front ? '' : 'none'; if (!front) continue; let [x, y] = view.spot(a, Math.atan2(eyeOf(me) - o.z - (o.down ? 14 : tallOf(o)) - 9, Math.hypot(dx, dy))); if (mission) y = Math.max(70 - innerHeight / 2, Math.min(innerHeight / 2 - 90, y)); el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px) translate(-50%,-100%)`; }
}
// a game with rounds: in a room, or alone against computer players
function newHost(net, name) { const h = new Host(level, nav, net, name, choice); Object.assign(h, { hunters: foes, crew, lead, type: kind, size, extras, special, guess, shoves, limbs, keeps, map: mapId, onMap: land, onWho: whole, onRound: round, onOver: ended, onSeen: l => notebook.learn(l, h.map), kit: () => mind.take(STYLES[style] ? style : null) }); host = h; if (net) net.most = () => mapOf(h.land?.id || mapId).mission ? 4 : 8; minds.tell(); return h; }
// away from the rounds against the computer: back to the menu's picture
function drop() { host = null; level.on = null; begin(); $('go').textContent = 'Start the hunt'; }
const whole = l => { people = l; $('people').textContent = l.map(p => p.name + (p.wins ? ` (${p.wins} won)` : '')).join(', '); };
function round(S, f) {
  sim = S; if (S.guest) S.moods = moods; S.on(event); me = f; fresh(); if (S.mission) { mission = S.mission; chart = new Chart(level, mission.items); say(task()); } choose(); if (!alone()) beat(); $('go').disabled = false; $('go').textContent = 'Go on'; if (!play) $('sub').textContent = 'A round has begun: go in!'; const o = S.fighters.filter(q => q !== me), m = o.filter(q => R.mates(me, q)).map(q => q.name);
  say(me.late && !S.mission ? (S.kind === 'duel' ? `${o.map(q => q.name).join(' against ')}. You watch; the winner stays in.` : 'A round is on. You are in the next one.') : `Round ${(host || guest).round}. ` + (S.kind === 'duel' ? `You against ${o[0]?.name}.` : S.kind === 'team' ? `You are ${R.TEAMS[me.team]}, with ${m.join(', ')}.` : S.mission ? (m.length ? `Together with ${m.join(', ')}.` : 'You are alone so far.') : `${S.fighters.length} fighters, one life each.`));
}
const task = () => level.giants ? 'Gather what you can. Then bring down the heavy robots in the western hall.' : `Find ${keysOf(mission.keys)}. Then the way out.`;
const goals = () => [level.giants ? (mission.down < mission.bots.length ? 'Bring down the heavy robots' : 'Find the way out') : mission.left.length ? `Find: ${mission.left.join(', ')} key${mission.left.length > 1 ? 's' : ''}` : 'All keys: find the way out', `${level.giants ? 'Heavy robots' : 'Guards'} down: ${mission.down} of ${mission.bots.length}`, `Secrets: ${mission.found.size} of ${mission.secrets}`, ...(me.suit > 0 ? [`Acid suit: ${Math.ceil(me.suit)} s`] : []), ...sim.fighters.filter(f => R.mates(me, f) && (!f.dead || f.down)).map(f => `${f.name}: ${f.down ? 'down!' : Math.ceil(f.hp)}`)].join('\n');
const tally = () => { const M = mission, t = Math.round(M.t); return `Time ${t / 60 | 0}:${String(t % 60).padStart(2, '0')}. Guards down: ${M.down} of ${M.bots.length}; ${M.seen ? `noticed by ${M.seen}` : 'nobody noticed you'}. Secrets: ${M.found.size} of ${M.secrets}.`; };
// what was carried out of one mission comes along into the next one, on this device; who falls there begins with it again
const brought = () => { try { const k = JSON.parse(localStorage.getItem('hush.kit.' + mapId)); if (k) return k; const old = JSON.parse(localStorage.getItem('hush.kit')); return old?.to === mapId ? old.kit : null; } catch { return null; } };
// (together: everybody keeps what they carry on their own device; the host's fetches the next level)
const onward = () => { const m = mapOf(mapId), to = MAPS.find(q => q.id === ((mission?.hidden && m.hidden) || m.next)); if (to?.secret) find(localStorage, to.id); return to; };       // (where it goes on: the hidden way out may lead somewhere else)
function keepKit() { const next = onward(); if (next) localStorage.setItem('hush.kit.' + next.id, JSON.stringify(pack(me))); tellPick(); return next; }
// how it went, kept on this device (every player's own); then the screen with the way on, without the main menu in between
const heavy = () => { const n = mission.bots.length - mission.down; return n > 0 ? `A heavy robot is down. ${n} left.` : 'The last heavy robot is down.'; };
const went = won => { const M = mission, r = { id: mapId, won, t: M.t, down: M.down, guards: M.bots.length, seen: M.seen, s: M.found.size, of: M.secrets }; if (won) r.rec = record(localStorage, mapId, r); return r; };
const missions = () => MAPS.filter(m => m.mission && !veiled(m));
const board = new Board($('done'), { list: missions, unfound: () => MAPS.some(veiled), room: () => guest ? 'guest' : host && net ? 'host' : '', here: () => ({ id: host?.land?.id || mapId, on: !!mission && armed && !over && !online() }), menu: () => { choose(); chooseMap(); if (over) $('go').textContent = mission ? 'Try again' : 'Hunt again'; },
  start: async id => {
    if (host && net) { await travel(id); board.close(); return true; }
    if (id !== mapId || !(mission && armed && !over)) { if (id !== mapId || online()) { await travel(id); if (mapId !== id) return false; } else begin(); }
    if (!board.open) return true;       // (left for the main menu while it was loading)
    if (!isTouch() && navigator.userActivation?.isActive === false) { board.fill(ready(id)); return true; }       // (loading took so long that the browser wants another click before it gives the mouse away)
    board.hide(); go(); return true;
  } });
const ready = id => { const b = document.createElement('div'), h = document.createElement('h1'); h.textContent = mapOf(id).name; b.append(h, board.buttons(['Begin', () => { board.hide(); go(); }, true])); return b; };
// (away from the game, without the main menu)
function halt() { play = false; document.body.classList.remove('play'); document.exitPointerLock?.(); $('sub').textContent = 'Listen, wait, strike first.'; }
function finished() {
  if (online()) return;
  over = true; const r = went(true), next = onward(); r.next = next?.id; if (next) localStorage.setItem('hush.kit.' + next.id, JSON.stringify(pack(me)));
  setTimeout(() => { if (!mission?.done || online() || r.id !== mapId) return; halt(); board.result(r); }, 600);
}
function ended(m) {
  if (m.mission) {
    const el = $('board'), next = m.won ? keepKit() : null; el.innerHTML = ''; for (const [t, s] of [['h3', m.won ? 'Mission done' : 'Everybody is down'], ['p', mission ? tally() : ''], ['p', !m.won ? 'Once more from the start.' : next ? `Next: ${next.name}. Your weapons come along.` : 'That was the last mission so far. It begins again.']]) { const e = document.createElement(t); e.textContent = s; el.append(e); } el.style.display = 'block'; b0 = 6.5; if (m.won) { sound.bell(); if (mission) went(true); }
    if (next && host) { host.hold = true; travel(next.id).finally(() => { if (host) host.hold = false; }); } return;
  }
  const el = $('board'), T = m.team !== undefined, add = (tag, t, c) => { const e = document.createElement(tag); e.textContent = t; if (c) e.className = c; el.append(e); }; el.innerHTML = '';
  add('h3', !m.name ? 'Nobody has won the round' : T ? (m.team === me.team ? 'Your team won the round' : `${m.name} won the round`) : m.id && m.id === me.id ? 'You won the round' : `${m.name} won the round`);
  if (T) R.TEAMS.forEach((n, t) => add('p', `${n}: ${m.w[t]} won`, 't' + t)); else for (const p of [...m.list].sort((a, b) => b.wins - a.wins)) add('p', `${p.name}: ${p.wins}`); el.style.display = 'block'; b0 = 6.5;
}
function lobby() {
  const name = $('name'); name.value = localStorage.getItem('hush.name') || ''; name.onchange = () => localStorage.setItem('hush.name', name.value.trim()); const mine = () => { localStorage.setItem('hush.name', name.value.trim()); return name.value.trim() || 'Player'; }, room = new URLSearchParams(location.search).get('room'); if (room) $('code').value = room.slice(0, 4).toUpperCase();
  const busy = on => { $('make').disabled = $('join').disabled = $('go').disabled = on; }, note = t => { $('netSays').textContent = t; }, sit = () => { $('alone').hidden = true; $('room').hidden = false; $('go').disabled = false; };
  $('make').onclick = async () => {
    if (alone()) drop(); if (inRange()) await travel(homeMap()); busy(true); net = new Net(); net.onStatus = note; const free = () => { for (let i = 1; i < SEATS; i++) if (!host.players.has(i)) return i; return null; };
    try { const n = mine(), h = newHost(net, n); net.pickId = free; net.onJoin = (id, nm) => { h.join(id, nm); say(`${h.players.get(id).name} has come in.`); }; net.onMessage = (m, id) => h.message(id, m); net.onLeave = id => h.leave(id); tellPick(); const code = await net.host(n); sim = null; sit(); $('roomCode').textContent = code; $('sub').textContent = 'Give your friends this code. Start when they are here; who comes later joins ' + (inMission() ? 'you on the way.' : 'the next round.'); $('go').textContent = inMission() ? 'Start the mission' : 'Start the round'; note(''); whole(h.who()); chooseKind(); }
    catch (e) { host = null; net.close(); net = null; if (!sim) begin(); busy(false); }
  };
  $('join').onclick = async () => {
    const code = $('code').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(code)) { note('The code has four letters.'); return; } if (alone()) drop(); if (inRange()) await travel(homeMap()); busy(true); net = new Net(); net.onStatus = note; const g = new Guest(level, nav, net); g.onWho = l => { whole(l); if (guest) { chooseKind(); chooseExtras(); } }; g.map = mapId; g.fetch = async id => { if (!MAPS.some(m => m.id === id)) throw new Error('not here'); return fetchMap(id); }; g.onMap = land; g.onLost = () => { pause('The map of this room could not be loaded.'); quit(); }; g.onRound = round; g.onOver = ended; g.onSeen = l => notebook.learn(l, g.map); g.onGoods = b => { if (panel?.kind === 'loot' && me.looting === b) loot(b); }; net.onMessage = m => { if (guest || m.t !== 's') g.message(m); };
    net.onLeave = () => { pause('The host has gone. The game is over.'); quit(); };
    try { await net.join(code, mine()); guest = g; if (!g.ready) sim = null; tellPick(); sit(); $('roomCode').textContent = code; note(''); if (!g.ready) { $('go').disabled = true; $('go').textContent = 'Waiting for the host to start'; $('sub').textContent = 'You are in. Choose your weapons.'; } }
    catch (e) { guest = null; net.close(); net = null; if (!sim) begin(); busy(false); }
  };
  $('leave').onclick = () => { quit(); $('sub').textContent = 'You have left the game.'; };
}
function quit() { const n = net; net = host = guest = null; if (n) { n.onLeave = null; n.close(); } level.on = null; begin(); $('alone').hidden = false; $('room').hidden = true; for (const id of ['make', 'join', 'go']) $(id).disabled = false; $('go').textContent = 'Start the hunt'; choose(); }
// browsers stop drawing a page in the background; the others must not freeze because the host looks at another window
let beatW = null, beatT = 0;
function beat() { if (beatW) return; try { beatW = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)']))); beatW.onmessage = () => { const t = performance.now(); if (document.hidden && online() && !alone() && sim) run(Math.min(0.25, (t - beatT) / 1000)); beatT = t; }; } catch (e) { console.warn(e); } }

function say(t) { const p = document.createElement('p'); p.textContent = t; $('log').prepend(p); while ($('log').children.length > 4) $('log').lastChild.remove(); setTimeout(() => { p.style.opacity = 0; }, 4500); setTimeout(() => p.remove(), 5600); }
const PART = { head: 'head', body: 'body', armL: 'left arm', armR: 'right arm', legL: 'left leg', legR: 'right leg' };
const human = f => !!f && !(host ? host.bots : bots).some(b => b.f === f);
function event(e) {
  if (e.t === 'noise') { sound.noise(e); cue(e); return; }
  if (e.t === 'puff') { puff('PUFF', 'ABCD', e); sparks(e.x, e.y, e.z, 2, 80); } if (e.t === 'splash') { puff('PLSE', 'ABCDE', e, { bright: true }); glows.push({ x: e.x, y: e.y, z: e.z, t: 0.18, all: 0.18, k: 0.7, c: BLUE }); }
  if (e.t === 'laid' && e.f === me) say(e.high ? 'The mine sticks, but too high up to notice anybody below. A shot still sets it off.' : 'The mine sticks. Live in 1.5 seconds; it does not react to you.');
  if (e.t === 'boom') { puff('MISL', 'BCD', e, { each: 0.2, size: 1.7, bright: true }); glows.push({ x: e.x, y: e.y, z: e.z + 20, t: 0.45, all: 0.45, k: 2.2, c: FIRE }); shake = Math.max(shake, 1 - Math.hypot(e.x - me.x, e.y - me.y) / 700); }
  if (e.t === 'hit') { sparks(e.x, e.y, e.z, 6 + Math.min(14, e.dmg / 4)); glows.push({ x: e.x, y: e.y, z: e.z, t: 0.08, all: 0.08, k: 0.5, c: FIRE }); if (e.f === me) { red = Math.min(1, red + e.dmg / 45); if (e.wounded) say(`Your ${PART[e.zone]} is damaged.`); } else if (e.by === me && !e.killed && !range) say(e.wounded ? `You damaged their ${PART[e.zone]}.` : `Hit: ${PART[e.zone]}.`); }
  if (e.t === 'trace') trace(e);
  if (e.t === 'fire') { const m = mood(e.f); m.s = 0; m.kick = 1; }
  if (e.t === 'fire' && e.f === me) { shotT = 0; input.recoil.shot(R.recoil(me, e.w)); if (e.w === 'shotgun') sound.pump(); }
  if (e.t === 'took' && e.f === me) say(R.SET[e.what] || R.WEAPONS[e.what] ? tookGun(R.SET[e.what] ? me[e.what] : e.what, e.n) : `+${e.n} ${NAMES[e.what].toLowerCase()}`);
  if (e.t === 'fitted' && e.f === me) say(e.what ? `Fitted: ${R.EXTRAS[e.what].name.toLowerCase()}.${e.what === 'goggles' ? ' Press N.' : ''}` : 'Taken off.');
  if (e.t === 'healed' && e.f === me) say(e.what === 'limbs' ? 'Arms and legs repaired.' : 'Hull repaired.');
  // Qwen: something heard or a hit is a reason to think at once; how a hunt ends is remembered
  if (led && !guest && !mission) { const l = host ? host.bots : bots, b = l.find(b => b.f === e.f); if (e.t === 'hit' && b) mind.hurry(0.05, b); if (e.t === 'dead') { if (b) { const t = thought(b); if (t) say(t); const o = e.by; if (e.w !== 'left' && o !== b.f && human(o)) { const v = Math.abs(Math.atan2(Math.sin(Math.atan2(o.y - b.f.y, o.x - b.f.x) - b.f.yaw), Math.cos(Math.atan2(o.y - b.f.y, o.x - b.f.x) - b.f.yaw))); mind.ended(b, false, `with the ${R.called(e.w).toLowerCase()} from ${Math.round(Math.hypot(o.x - b.f.x, o.y - b.f.y) / 32)} m ${v > 1.6 ? 'behind you' : 'in front of you'}${o.low > 0.5 ? ', the player was crouched' : ''}`); if (!host) mind.prepare(styleNow()); } } const k = l.find(b => b.f === e.by); if (k && k !== b && human(e.f)) { mind.ended(k, true, `with the ${R.called(e.w).toLowerCase()} from ${Math.round(Math.hypot(e.f.x - k.f.x, e.f.y - k.f.y) / 32)} m`); mind.prepare(styleNow()); if (e.f === me && thought(k)) say(thought(k)); } } }
  if (e.t === 'locked' && e.f === me) say(`Locked. It needs the ${e.key} key.`); if (e.t === 'gather') say(e.f === me ? `Everybody has to be here. Still missing: ${e.n}.` : `${e.f.name} is at the exit. Go there too.`); if (e.t === 'up') { say(e.f === me ? `${e.by.name} has helped you up.` : `${e.f.name} is up again.`); if (e.f === me) { $('fell').style.display = 'none'; watched = null; input.yaw = me.yaw; input.pitch = 0; order = {}; } }
  if (e.t === 'got' && e.f !== me) { if (e.what === 'key') { say(`${e.f.name} has ${e.said}.${mission.left.length ? ` Still missing: ${keysOf(mission.left)}.` : ' Now find the way out.'}`); sound.bell(); } } else if (e.t === 'got') { say(`You have ${e.said}.${e.what === 'key' ? (mission.left.length ? ` Still missing: ${keysOf(mission.left)}.` : ' Now find the way out.') : ''}`); if (e.what === 'key') sound.bell(); } if (e.t === 'secret') say(`A secret place. ${e.n} of ${e.of} found.`); if (e.t === 'notyet' && e.f === me) say(`Not without the ${e.key} key.`); if (e.t === 'finished') finished();
  if (e.t === 'giants') { say('The pillars are sinking. Something heavy is moving in there.'); sound.bell(); } if (e.t === 'cleared') { say('The last of them is down. A wall is sinking in the western hall: the way out.'); sound.bell(); }
  if (e.t === 'hit' && e.by === me && e.f.big && !e.f.dead && !mission.told && R.plate(e.f, me.x, me.y) < 1) { mission.told = true; say('Its front is thick. The glowing vents on its back are not.'); }
  if (e.t === 'searched' && e.f === me) loot(e.body);
  if (e.t === 'bell') { sound.bell(); const o = e.who.filter(w => w.id !== me.id && !R.mates(me, sim.fighters.find(o => o.id === w.id))).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0]; if (o && !me.dead) { bellShow = 6; bellDir = Math.atan2(o.y - me.y, o.x - me.x); } }
  // what brought you down stays on the screen
  const own = e.t === 'dead' && (!e.by || e.by === e.f), who = e.by && e.by.name === 'Guard' ? 'A guard' : e.by && e.by.big ? 'A heavy robot' : e.by && e.by.name !== 'Contestant' ? e.by.name : 'The contestant'; if (e.t === 'dead' && e.f === me && e.w !== 'left') { $('fell').firstChild.textContent = own ? 'You brought yourself down' : `${who} brought you down`; $('fell').lastChild.textContent = R.fell(e, own); $('fell').style.display = 'block'; }
  if (e.t === 'again') { $('fell').style.display = 'none'; input.pitch = 0; order = {}; }
  if (e.t === 'dead' && range) { if (e.f === me) order = {}; } else if (e.t === 'dead' && online() && mission && e.w !== 'left') {
    if (e.f.big) say(heavy()); else if (e.f.name === 'Guard') say(`A guard is down. ${mission.bots.length - mission.down} left.`); else if (e.f === me) { say(living().some(f => R.mates(me, f)) ? 'You are down. A partner can help you up.' : 'You are down.'); shut(); order = {}; } else { say(`${e.f.name} is down! Stand beside and hold ${isTouch() ? 'Search' : 'F'} to help.`); sound.bell(); }
  } else if (e.t === 'dead' && online()) {
    if (e.w === 'left') say(`${e.f.name} has left.`); else if (e.f === me) say(own ? `${e.w === 'acid' ? 'The acid' : 'Your own ' + R.called(e.w).toLowerCase()} got you.` : `${e.by.name} got you ${R.fell(e)}.`); else say(e.by === me ? `You brought down ${e.f.name}.` : !e.by || e.by === e.f ? `${e.f.name} is down.` : `${e.by.name} brought down ${e.f.name} with the ${R.called(e.w).toLowerCase()}.`); if (e.f === me) { shut(); order = {}; }
  } else if (e.t === 'dead' && mission) {
    if (e.f === me) { over = true; const at = mission, why = `${own ? 'You brought yourself down' : `${e.by?.big ? 'A heavy robot' : 'A guard'} got you ${R.fell(e)}`}`; setTimeout(() => { if (over && mission === at) { const r = went(false); halt(); board.result({ ...r, why }); } }, 2600); } else { say(e.f.big ? heavy() : `A guard is down. ${mission.bots.length - mission.down} left.`); bots = bots.filter(b => b.f !== e.f); }
  } else if (e.t === 'dead') {
    { const w = watcher, p = me; if (w) setTimeout(() => notebook.learn(w.take(p), mapId), 700); }       // (one hunt is over: what did it see of you?)
    if (e.f === me) { over = true; const b = Math.max(me.kills, +(localStorage.getItem('hush.best') || 0)); localStorage.setItem('hush.best', b); setTimeout(() => { if (over) pause(own ? `${e.w === 'acid' ? 'The acid' : 'Your own ' + R.called(e.w).toLowerCase()} got you. You brought down ${me.kills}.` : `${who} got you ${R.fell(e)}. You brought down ${me.kills}. ${thought(bots.find(b => b.f === e.by))}`); }, 2600); }
    else { say(`The contestant is down${R.has(e.f, 'special') ? `. It carried a ${R.WEAPONS[e.f.special].name.toLowerCase()}` : ''}. Search the wreck before the next one comes.`); nextIn = NEXT; bots = bots.filter(b => b.f !== e.f); }
  }
}

// ---- seeing what you hear: a mark on a ring round the middle, towards where the sound comes from (through the doorway it
// came by, just as your ears tell it), stronger the nearer it is. Only what is really within hearing.
const CUE = { step: 'step', land: 'step', breath: 'step', pistol: 'shot', shotgun: 'shot', saw: 'shot', double: 'shot', chain: 'shot', rocket: 'shot', launcher: 'shot', sniper: 'shot', revolver: 'shot', launch: 'shot', click: 'step', plasma: 'shot', smg: 'shot', rifle: 'shot', boom: 'shot', open: 'door', close: 'door', lift: 'door' }, cues = new Map();
const ICON = { step: '<ellipse cx="8" cy="8" rx="3.300" ry="5.500"/><circle cx="8" cy="17.500" r="2.600"/><ellipse cx="16" cy="5.500" rx="3.300" ry="5" /><circle cx="16" cy="14.500" r="2.600"/>', shot: '<path d="M12 1l2.500 7 7-2.500-4 6.500 4 6.500-7-2.500-2.500 7-2.500-7-7 2.500 4-6.500-4-6.500 7 2.500z"/>', door: '<path d="M5 22V2h14v20h-3V5H8v17z"/><circle cx="13.500" cy="13" r="1.500"/>', other: '<path d="M4 9h4l6-5v16l-6-5H4z"/><path d="M17 8q3 4 0 8" fill="none" stroke="currentColor" stroke-width="2"/>' };
function cue(e) {
  if (range || !play || me.dead || e.from === me || !e.loud) return; const type = R.mates(me, e.from) || R.mates(me, e.by) ? 'mate' : e.kind === 'step' && e.loud > 500 ? 'run' : CUE[e.kind] || 'other';
  if (type === 'door' && me.door && sim.t - me.doorT < 9) { const c = level.centre(me.door); if (c.x === e.x && c.y === e.y) return; }      // (your own door)
  const reach = e.loud * (me.daze > 0 ? 0.5 : 1); if (Math.hypot(e.x - me.x, e.y - me.y) > reach) return; const h = nav.hear(e.x, e.y, me.x, me.y, Nav.far(e.loud), e.z, me.z); if (!h || h.d > reach) return;
  const id = (e.from ? e.from.id : `${e.x | 0},${e.y | 0}`) + type; let q = cues.get(id); if (!q) { const el = document.createElement('div'); el.className = type; el.innerHTML = `<i></i><svg viewBox="0 0 24 24">${ICON[type === 'mate' ? CUE[e.kind] || 'other' : type === 'run' ? 'step' : type]}</svg>`; $('cues').append(el); cues.set(id, q = { el }); }
  const rise = e.z - me.z; q.el.classList.toggle('up', rise > 58); q.el.classList.toggle('down', rise < -58);       // (from above or below: a small arrow at the mark)
  if (type !== 'mate') music.duck(1 - h.d / reach);
  q.a = Math.atan2(h.y - me.y, h.x - me.x); q.t = 0; q.k = 0.35 + 0.65 * (1 - h.d / reach); q.last = type === 'step' || type === 'run' ? 1 : 1.6; if (type === 'run') { const w = cues.get(id.slice(0, -3) + 'step'); if (w) w.t = 9; }
}
function showCues(dt) {
  for (const [id, q] of cues) { q.t += dt; if (q.t > q.last || me.dead) { q.el.remove(); cues.delete(id); continue; } const a = input.eyeYaw - q.a; q.el.style.opacity = (q.k * Math.min(1, (q.last - q.t) / q.last * 1.8)).toFixed(2); q.el.style.transform = `rotate(${a.toFixed(3)}rad)`; q.el.lastChild.style.transform = `rotate(${(-a).toFixed(3)}rad) scale(${(0.75 + 0.45 * q.k).toFixed(2)})`; }
}

function key(k) {
  if (board.open) return;
  if (k === 'Pause' || k === 'Escape') { pause(); return; } if (!play || me.dead) return;
  if (panel) { const n = +(/^(?:Digit|Numpad)(\d)$/.exec(k)?.[1] ?? -1) || 10; if (n > 0 && panel.pick[n - 1]) { panel.pick[n - 1](); return; } if (k === 'KeyH' && panel.kind === 'heal') { shut(); return; } }
  if (chart && k === 'Tab') { chart.on = !chart.on; $('plan').style.display = chart.on ? 'block' : 'none'; return; } if (chart?.on && (k === 'Equal' || k === 'NumpadAdd' || k === 'Minus' || k === 'NumpadSubtract')) { chart.zoom = Math.max(0.4, Math.min(3, chart.zoom * (/Equal|Add/.test(k) ? 1.25 : 0.8))); return; }
  if (range && k === 'KeyT') { bench.flip(); return; } if (range && !/^(?:Digit|Numpad)\d$/.test(k) && model.key(k)) return; if (range && (bench.key(+(/^(?:Digit|Numpad)(\d)$/.exec(k)?.[1] ?? 0), model.on) || model.on)) return;
  if (k === 'KeyB') { showZones(!zonesOn); say(zonesOn ? 'Hit zones shown.' : 'Hit zones hidden.'); return; }
  if (k === 'KeyH') { heal(); return; } if (k === 'KeyV') { if (sim.special === false) return; if (!me.sight && me.power <= 1) say('The special sight has no power yet.'); order.sight = true; return; } if (k === 'KeyX' && me.fit.self === 'mines') { if (me.mines < 1) say('No mines left.'); order.mine = true; return; }
  if (k === 'KeyN') { if (me.aim > 0.5 && R.fitted(me, 'heat')) { order.night = true; say(me.cold ? 'Thermal picture on.' : 'Thermal picture off.'); return; } if (me.fit.self !== 'goggles') return; if (!me.night && me.battery <= 0) say('The battery is empty.'); order.night = true; return; }
  const G = R.guns(me), n = /^Digit(\d)$/.exec(k)?.[1], i = n === undefined ? -1 : (+n + 9) % 10; if (G[i]) order.weapon = G[i]; if (k === 'Next' || k === 'Prev') order.weapon = G[(G.indexOf(me.busy?.k === 'swap' ? me.busy.to : me.weapon) + (k === 'Next' ? 1 : G.length - 1)) % G.length];
}
function show(kind, title, rows) { panel = { kind, pick: rows.map(r => r.off ? () => {} : r.go) }; const el = $('panel'); el.innerHTML = ''; el.className = rows.length > 8 ? 'many' : ''; const h = document.createElement('h3'); h.textContent = title; el.append(h); rows.forEach((r, i) => { const b = document.createElement('button'), a = document.createElement('span'), c = document.createElement('span'); a.textContent = (isTouch() || i > 9 ? '' : `${(i + 1) % 10}  `) + r.text; c.textContent = r.n ?? ''; b.append(a, c); b.disabled = !!r.off; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (!r.off) r.go(); }; el.append(b); }); el.style.display = 'block'; }
function shut() { panel = null; $('panel').style.display = 'none'; }
function heal() { if (me.medkits < 1) { say('No repair kit.'); return; } const w = R.hurtArms(me) + R.hurtLegs(me); show('heal', 'Use the repair kit on', [{ text: 'Hull', n: `+${R.HEALS}`, off: me.hp >= 100, go: () => { order.heal = 'health'; shut(); } }, { text: 'Arms and legs', n: w ? 'damaged' : 'undamaged', off: !w, go: () => { order.heal = 'limbs'; shut(); } }, { text: 'Keep it', go: shut }]); }
const shots = (f, k) => k === 'saw' ? `${Math.round(f.mag.saw / R.WEAPONS.saw.mag * 100)}% fuel` : f.mag[k];
function loot(b) { const goods = Object.keys(R.MOST).filter(k => Math.floor(R.has(b, k)) > 0).map(k => { const full = me[k] >= R.MOST[k]; return { text: NAMES[k] + (full ? ' (you are full)' : ''), n: Math.floor(R.has(b, k)), off: full, go: () => { order.take = k; setTimeout(() => { if (me.looting === b) loot(b); }, 40); } }; }); const rows = [], keep = host ? host.keeps : guest ? guest.keeps !== false : keeps; if (keep) for (const g of R.guns(b)) { const w = R.WEAPONS[g], own = R.owns(me, g); if (g === 'fist' || (own && !w.spare)) continue; rows.push({ text: w.name + (own ? ' (its shots)' : ''), n: shots(b, g), off: own && !b.mag[g] && !b[w.ammo], go: () => { order.take = g; setTimeout(() => { if (me.looting === b) loot(b); }, 40); } }); } else for (const p of R.PLACES) { const s = b[p], w = R.WEAPONS[s], own = me[p], same = s === own; if (!s || (same && p !== 'special')) continue; rows.push({ text: w.name + (own && !same ? ` (for your ${R.WEAPONS[own].name.toLowerCase()})` : ''), n: shots(b, s), off: same && !b.mag[s] && !b[w.ammo], go: () => { order.take = p; setTimeout(() => { if (me.looting === b) loot(b); }, 40); } }); } for (const slot of R.FITPLACES) { const take = 'fit:' + slot; const e = R.EXTRAS[b.fit[slot]], own = R.EXTRAS[me.fit[slot]]; if (e) rows.push({ text: e.name + (own && own !== e ? ` (for your ${own.name.toLowerCase()})` : ''), n: b.fit[slot] === 'goggles' ? `${Math.ceil(b.battery)} s` : `${R.FIT} s`, off: own === e && slot !== 'self', go: () => { order.take = take; shut(); } }); }
  rows.push(...goods); if (!rows.length) { say('Nothing left on this wreck.'); order.done = true; shut(); return; } show('loot', 'The wreck carries', [{ text: keep ? 'Take everything, the weapons too' : 'Take everything (your guns stay)', go: () => { order.take = 'all'; order.later = true; shut(); } }, ...rows, { text: 'Leave it', go: () => { order.done = true; shut(); } }]); }

// ---- every picture
// music: outside a game; during one only the map's own tune, if wished (missions; maps at home that bring a recording); other hunts stay silent
const music = new Music(); let tuneT = 0;
function tune() { const under = online() ? !!sim : armed && !over; const own = under && music.inside ? MAPS.find(m => m.id === mapId)?.song : null; music.want(!under ? 'inter' : mission && music.inside && TUNES[mapId] ? mapId : null, under ? 0.45 : 1, own); if (!play) { const s = music.says; text('tune', s ? 'Now playing: ' + s : ''); } }
function frame(now) {
  if (now - tuneT > 200) { tuneT = now; tune(); }
  requestAnimationFrame(frame); const ms = now - last, dt = Math.min(0.1, ms / 1000); last = now; if (play && smooth.frame(ms)) view.sharp = smooth.k;
  run(dt); if (sim) draw(dt);
}
// (online the game does not wait for a menu, nor for a page in the background: see `beat`)
function run(dt) {
  if (!play && (alone() || !(online() && sim))) return; if (play) input.settle(dt, R.glass(me) ? 0 : me.aim); left += dt; while (left >= STEP) { left -= STEP; let c = { yaw: input.yaw, pitch: input.pitch, crouch: me.low > 0.5 }; if (play) { c = input.command(); if (model.on) c = { yaw: input.yaw, pitch: input.pitch, crouch: me.low > 0.5 }; Object.assign(c, order); order = {}; if (panel) c.firePressed = c.firePressed && panel.kind !== 'heal'; if (me.dead && c.firePressed) watched = next(watched); } tick(c); } if (guest) guest.show(dt);
}
function tick(c) {
  if (small && !guest) sight.tick(STEP, host ? host.bots : bots); if (led && !guest) mind.tick(STEP, host ? host.bots : bots, level, nav);
  if (host) host.tick(c); else if (guest) guest.tick(c); if (online()) { if (Math.abs(Math.atan2(Math.sin(me.yaw - input.yaw), Math.cos(me.yaw - input.yaw))) > 0.5 && !me.dead) input.yaw = me.yaw; if (panel?.kind === 'loot' && (!me.looting || c.firePressed)) shut(); return; }
  if (watcher && !mission && !range) watcher.tick(STEP, bots); const cmds = new Map([[me, c]]); for (const b of bots) cmds.set(b.f, b.think(STEP)); if (range) { range.commands(cmds); range.tick(STEP); } sim.step(STEP, cmds); if (Math.abs(me.yaw - input.yaw) > 0.5) input.yaw = me.yaw;      // (the teleporter turns you)
  if (panel?.kind === 'loot' && !me.looting) shut(); if (panel && c.firePressed && panel.kind === 'loot') shut(); if (nextIn > 0 && !me.dead && (nextIn -= STEP) <= 0) { hunter(); say('Another contestant has come in. Somewhere.'); }
}
// ---- robots and weapons as they stand this moment
const PAINT = [[0.07, 0.17, 0.2], [0.36, 0.12, 0.035], [0.3, 0.22, 0.05], [0.24, 0.04, 0.035], [0.13, 0.17, 0.07], [0.19, 0.2, 0.22], [0.16, 0.065, 0.19], [0.4, 0.37, 0.3], /* the teams: */ [0.028, 0.09, 0.27], [0.31, 0.034, 0.026]], moods = new WeakMap(); let looks = localStorage.getItem('hush.looks'); if (!['robot', 'scout', 'both'].includes(looks)) looks = 'robot'; const slender = c => looks === 'scout' || (looks === 'both' && c % 2 === 1);
const mood = f => { let m = moods.get(f); if (!m) moods.set(f, m = moodOf()); return m; };
const shotOf = f => ({ q: f.busy?.k === 'reload' ? 1 - f.busy.t / f.busy.all : -1, mag: f.mag[f.weapon] ?? 1, t: now });
function robot(f, dt) {
  const m = stride(mood(f), f, dt, !online() && !bots.some(b => b.f === f && b.state !== 'patrol')), light = f.big ? Math.max(150, sim.lightAt(f)) : sim.lightAt(f), glow = f.dead ? Math.max(0, 1 - f.deadT) * (Math.sin(now * 60) > 0 ? 1 : 0.2) : 1 - 0.7 * f.low, p = stand(f, m, level, now);       // (limbs.js: the shots are judged on the same joints)
  if (p.gun && M.HELD[f.weapon].mz) muzzles.set(f, at(p.gun[0], M.HELD[f.weapon].mz[0], 0, M.HELD[f.weapon].mz[1]));
  const c = f.color ?? 1, out = [{ mesh: f.big ? view.mesh('giant', () => M.giant()) : slender(c) ? view.mesh('scout' + c, () => M.scout(PAINT[c])) : view.mesh('robot' + c, () => M.robot(PAINT[c])), joints: p.body, light, glow }]; if (p.gun) out.push({ mesh: view.mesh(M.shapeOf(f.weapon), () => M.gun(f.weapon)), joints: p.gun, light, glow: f.weapon === 'plasma' && f.mag.plasma < 1 ? 0.1 : 1 }, ...parts(f, f.weapon, p.gun, light)); if (p.gun && R.beam(f) && f.gait !== 'run') laser(f, at(p.gun[0], M.HELD[f.weapon].mz[0], 0, M.FITS.laser[f.weapon][1]), out); return out;
}
let now = 0;
// what is fitted to a gun, on the joints of that gun
function parts(f, w, J, light) {
  const out = [], add = (n, m) => out.push({ name: n, mesh: view.mesh('+' + n, () => M.extra(n)), joints: [m], light }), [mx, mz] = M.HELD[w].mz || [0, 0];
  const { sight, under, muzzle } = f.fit, on = n => n && R.fitted(f, n, w);
  if (on(muzzle)) { const k = M.slimmer(w); add(muzzle, all(J[0], tr(mx, 0, mz), sc(k))); J[3] = muzzle === 'silencer' ? sc(0.0001) : mul(J[3], tr((muzzle === 'brake' ? 3 : 7) * k, 0, 0)); }
  if (on(sight)) { const [x, z] = M.mount(w, sight); add(sight, mul(J[0], tr(x, 0, z))); }
  if (on(under) && under !== 'laser' && M.hang(w)) { const [x, z] = M.hang(w); add(under, mul(J[0], tr(x, 0, z))); }
  if (R.fitted(f, 'laser', w)) { const [x, z] = M.FITS.laser[w]; add('laser', mul(J[0], tr(x, 0, z))); }
  if (f.fit.self === 'mines' && M.FITS.laser[w]) { const [x, z] = M.FITS.laser[w], [y, up] = M.FITS.mines[w]; add('mines', mul(J[0], tr(x - 3, y, z + up))); }
  if (on(f.fit.mag) && M.below(w) && !(f.fit.mag === 'quick' && ['shotgun', 'chain', 'plasma'].includes(w))) { const [x, z, a] = M.below(w, f.fit.mag); const [name, k, up] = f.fit.mag === 'long' ? M.larger(w) : ['quick', 1, 0]; add(name, all(['shotgun'].includes(w) ? J[0] : J[2], tr(x, 0, z), ry(a), tr(0, 0, up), sc(k))); } return out;
}
// the glass of a sniper scope flashes towards whoever it is aimed at
function flash(f, cam, out) { const p = muzzles.get(f); if (!p) return; const E = eyeAt(f), q = [E.x + (p[0] - E.x) * 0.3, E.y + (p[1] - E.y) * 0.3, eyeOf(f) + 2], far = Math.hypot(q[0] - cam.x, q[1] - cam.y); out.push({ mesh: view.mesh('+glint', () => M.extra('glint')), joints: [all(tr(...q), rz(Math.atan2(cam.y - q[1], cam.x - q[0])), sc(Math.max(1, far * 0.006) * (0.85 + 0.15 * Math.sin(now * 9 + f.id))))], light: 255 }); }
// the laser: a dot where the gun points, and from another's gun the beam to it
function laser(f, from, out) {
  const z = eyeOf(f) - 3, cp = Math.cos(f.pitch), d = 2600, yaw = f === me ? input.yaw : f.yaw, pitch = f === me ? input.pitch : f.pitch, dx = Math.cos(yaw) * Math.cos(pitch) * d, dy = Math.sin(yaw) * Math.cos(pitch) * d, dz = -Math.sin(pitch) * d, E = eyeAt(f), c = level.cast(E.x, E.y, z, E.x + dx, E.y + dy, z + dz), h = sim.body(f, E.x, E.y, z, dx, dy, dz, c.t, false), q = h || c; if (!h && (!c.what || c.what === 'sky')) return;
  const p = h ? [h.x, h.y, h.z] : [c.x - dx / d * 0.6, c.y - dy / d * 0.6, c.z - dz / d * 0.6], far = Math.hypot(p[0] - me.x, p[1] - me.y); out.push({ mesh: view.mesh('+spot', () => M.extra('spot')), joints: [mul(tr(...p), sc(Math.max(0.7, far * 0.0035)))], light: 255 });
  if (from) { const v = sub3(p, from), l = Math.hypot(...v), x = v.map(n => n / l), y = Math.abs(x[2]) > 0.9 ? [1, 0, 0] : [-x[1], x[0], 0], k = Math.max(1, Math.min(3, Math.hypot(from[0] - me.x, from[1] - me.y) * 0.004)), yy = y.map(n => n / Math.hypot(...y) * k), zz = cross(x, yy); out.push({ mesh: view.mesh('+beam', () => M.extra('beam')), joints: [basis(v, yy, zz, from)], light: 255 }); }
}
function hand(dt, cam) {
  if (model.on) { const w = me.busy?.k === 'swap' ? me.busy.to : me.weapon, C = all(tr(cam.x, cam.y, cam.z), rz(cam.yaw), ry(cam.pitch)), still = { t: 0, s: 9, mag: 1 }; model.says(R.WEAPONS[w].name); mine = null; if (w === 'fist') return { list: [], lens: 0.5 };
    const f = model.frame(C, M.shapeOf(w) + JSON.stringify(me.fit), () => { const J = gunJoints(w, tr(0, 0, 0), still); return [M.gun(w), J, parts(me, w, J, 400).map(p => [M.extra(p.name), p.joints])]; }), J = gunJoints(w, f.G, still); return { lens: f.lens, list: [{ mesh: view.mesh('+sheet', () => M.extra('sheet')), joints: [f.sheet], light: 255 }, ...parts(me, w, J, 400), { mesh: view.mesh(M.shapeOf(w), () => M.gun(w)), joints: J, light: 400, glow: 1 }] }; }       // (light over 300: a lamp held to it)
  const ed = placing?.on ? placing : null, w = ed ? ed.w : me.weapon, up = ed ? ed.up : me.aim, run = ed ? ed.run : me.busy ? 0 : me.carry, m = mood(me), b = ed ? null : me.busy, want = b ? (b.k === 'swap' ? 1 - Math.abs(1 - 2 * b.t / b.all) : b.k === 'reload' ? 0 : 1) : 0; if (ed) ed.step(dt, R.WEAPONS[w].reload || 2); if (b?.k === 'swap') lift = want; else lift += (want - lift) * Math.min(1, dt * 11);
  m.turn += me.spin * 24 * dt; m.kick = Math.max(0, m.kick - dt * (w === 'chain' || w === 'plasma' || w === 'smg' ? 12 : w === 'rifle' ? 8 : 4.5)); const g = Math.min(1, me.speed / 120), a = me.phase * Math.PI * 2, C = all(tr(cam.x, cam.y, cam.z), rz(cam.yaw), ry(cam.pitch), rx(-(cam.roll || 0))), keep = lens(up) * Math.max(1, innerWidth / innerHeight) / (view.wide || 1);       // (keep: the hand has a lens of its own; so much more must the gun turn to stay with the cross)
  sway[0] += (Math.max(-1.2, Math.min(1.2, (input.eyeYaw - sway[2]) * 14)) - sway[0]) * Math.min(1, dt * 9); sway[1] += (Math.max(-0.8, Math.min(0.8, (input.eyePitch - sway[3]) * 10)) - sway[1]) * Math.min(1, dt * 9); sway[2] = input.eyeYaw; sway[3] = input.eyePitch;
  const p = firstPerson(w, C, { to: [input.free.x * keep, input.free.y * keep], side: { left: -1, middle: 0 }[held.side] ?? 1, small: held.small ? 1 : 0, tall: high(), up, lift, sprint: run, near: held.near, line: sightOn(w) ? M.mount(w, sightOn(w))[2] : 0, own: placing ? blend(placing.all, w, up, run, held.near, lined(w)) : null, load: placing?.all[w]?.[held.near ? 'nreload' : 'reload'], full: held.kind !== 'old', bx: Math.sin(a) * 0.55 * g - sway[0], bz: -Math.abs(Math.cos(a)) * 0.5 * g + Math.sin(now * 1.6) * 0.07 + sway[1], kick: m.kick, s: shotT, turn: m.turn, cut: shotT < 0.15, ...shotOf(me), ...(ed ? { q: ed.loading, mag: ed.loading < 0 ? R.WEAPONS[w].mag : 0 } : {}) }), light = Math.max(ed ? 170 : 0, Math.min(255, sim.lightAt(me) + 14));
  { const z = M.HELD[w].mz; mine = null; if (p.gun && z && held.side !== 'hidden') { const q = at(p.gun[0], z[0], 0, z[1]), d = sub3(q, [C[12], C[13], C[14]]), [X, Y, Z] = [0, 4, 8].map(i => d[0] * C[i] + d[1] * C[i + 1] + d[2] * C[i + 2]); if (X > 1) mine = far => at(C, far, Y / X / keep * far, Z / X / keep * far); } }
  const list = (held.side === 'hidden' && !ed) || (!held.hands && p.gun) ? [] : [{ mesh: held.kind !== 'old' ? view.mesh(held.kind + (me.color || 0) + M.shapeOf(w), () => M.arms(PAINT[me.color || 0], held.kind, grasp(w), w !== 'fist' && w !== 'saw')) : slender(me.color || 0) ? view.mesh('scoutArms' + (me.color || 0), () => M.scoutArms(PAINT[me.color || 0])) : view.mesh('arms' + (me.color || 0), () => M.arms(PAINT[me.color || 0])), joints: p.arms, light }]; if (p.gun && (ed || held.side !== 'hidden')) list.push(...parts(me, w, p.gun, light),{ mesh: view.mesh(M.shapeOf(w), () => M.gun(w)), joints: p.gun, light, glow: R.WEAPONS[w].mag && !ed ? 0.12 + 0.88 * Math.min(1, me.mag[w] / R.WEAPONS[w].mag) ** 0.7 : 1 }); return { list, lens: lens(up) };
}
const sightOn = w => me.fit?.sight && R.fitted(me, me.fit.sight, w) ? me.fit.sight : '';       // (the sight you have on this weapon)
const lined = w => sightOn(w) ? 's' : M.HELD[w].line ? 'i' : '';       // (what the game itself puts on the cross: place.js)
const lens = up => 0.577 - 0.1 * up + 0.1 * high();
// the screen where you place the weapons yourself
let placing = null;
function places() {
  placing = new Placing($('place'), $('c'), R.ALL.filter(k => R.WEAPONS[k].mag).map(k => [k, R.WEAPONS[k].name]), {
    menu: ['oNear', 'oKind', 'oSide', 'oSmall', 'oHands'], near: () => held.near, by: lined, sight: w => sightOn(w) && R.EXTRAS[sightOn(w)].name.toLowerCase(), side: () => held.side === 'left' ? -1 : 1, shoot: () => { mood(me).kick = 1; shotT = 0; }, done: () => { best(); choose(); },
    // how much one pixel is, at the distance of the weapon: so it stays under the mouse
    scale: far => { const q = lens(placing.up), asp = innerWidth / innerHeight, a = Math.max(1, asp), h = M.HELD[placing.w], d = (held.near ? M.NEAR[placing.w].at : h.hip)[0] + (held.small ? 8 : 0) + far + 3 + (placing.moment === 'reload' ? 6 + (h.across || 0) + (placing.all[placing.w]?.[held.near ? 'nwalk' : 'walk']?.[0] || 0) : 0); return [2 / innerWidth * d * q * a, 2 / innerHeight * d * q * a / asp]; } });
  addEventListener('hashchange', () => { if (location.hash.startsWith('#designer=')) location.reload(); }); placing.ready.then(yes => { $('placeRow').hidden = !yes; }); $('placeGo').onclick = () => { placing.open(me.weapon); };
}
// how the weapon is shown (menu): right, left, middle, hidden; small; with hands or, as here from the start, the weapon alone
const held = { near: localStorage.getItem('hush.near') !== '0', side: localStorage.getItem('hush.side') || 'right', small: localStorage.getItem('hush.small') === '1', hands: localStorage.getItem('hush.hands2') !== '0', kind: ['tactical', 'glove', 'gauntlet', 'machine', 'old'].find(k => k === localStorage.getItem('hush.kind2')) || 'tactical' };
const high = () => Math.max(0, Math.min(1, (innerHeight / innerWidth - 0.8) / 1));      // a phone held upright: 1
const sway = [0, 0, 0, 0]; let bits = [];
function sparks(x, y, z, n, v = 130) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(); bits.push({ x, y, z, vx: Math.cos(a) * v * u, vy: Math.sin(a) * v * u, vz: (Math.random() - 0.2) * v, t: 0, all: 0.25 + Math.random() * 0.4 }); } if (bits.length > 160) bits.splice(0, bits.length - 160); }
// where a shot counts as what: the frames of rules.js, standing across the line of sight as the shot is judged (sim.js `body`). A little nearer to the eye and that much
// smaller, so that they lie in front of the body and still cover the same spot. They take the light of the place: nobody stands out in the dark because of them
let zonesOn = localStorage.getItem('hush.zones') === '1'; const showZones = on => { zonesOn = on; $('oZones').checked = on; localStorage.setItem('hush.zones', on ? '1' : '0'); };
function zoneFrames(o, cam, joints) {
  const dx = o.x - cam.x, dy = o.y - cam.y, d = Math.hypot(dx, dy); if (o.dead) return []; if (sim.limbs) return [{ mesh: view.mesh('limbs', () => M.cages(LIMBS)), joints, light: sim.lightAt(o) }]; if (d < 45) return []; const back = dx * Math.cos(o.yaw) + dy * Math.sin(o.yaw) > 0, h = tallOf(o), k = 1 - 22 / d, up = h / 56, sx = o.lean > 0.02 ? (o.lx || 0) * o.lean / 0.8 / 56 : 0, sy = o.lean > 0.02 ? (o.ly || 0) * o.lean / 0.8 / 56 : 0, c = dx / d, s = dy / d;
  const m = [c, s, 0, 0, -s, c, 0, 0, sx, sy, up, 0, o.x, o.y, o.z, 1]; for (let i = 0; i < 16; i += 4) for (let j = 0; j < 3; j++) m[i + j] = i === 12 ? [cam.x, cam.y, cam.z][j] + (m[i + j] - [cam.x, cam.y, cam.z][j]) * k : m[i + j] * k;
  return [{ mesh: view.mesh('zones' + (back ? 'B' : 'F'), () => M.zones(R.framesFor(back))), joints: [m], light: sim.lightAt(o) }];
}
let ghost = {};       // (your own body: only its shadow is seen)
function draw(dt) {
  shotT += dt; now += dt; const w = eyes(), own = w === me, want = w.dead ? w.z + 12 : eyeOf(w) + Math.cos(w.phase * Math.PI * 4) * 1.3 * Math.min(1, w.speed / 120) * (1 - w.low * 0.5); camZ = Math.abs(want - camZ) > 70 ? want : camZ + (want - camZ) * Math.min(1, dt * (w.dead ? 4 : 16)); sound.me = w;
  const k = own ? me.lean : 0, P = own ? me.peekAt || me : w, off = own && guest ? guest.off : [0, 0], limp = R.hurtLegs(me) && me.speed > 20 ? Math.sin(me.phase * Math.PI * 2) * 0.02 : 0, side = k > 0.01 ? Math.sign((P.x - me.x) * Math.sin(me.yaw) - (P.y - me.y) * Math.cos(me.yaw)) : 0, wide = Math.PI / 2 * 1.02;
  view.flash.fill(0); let n = 0; const glow = (x, y, z, k, c) => { if (n < 8 && k > 0) { view.flash.set([x, y, z, k], n * 4); view.tint.set(c, n * 3); n++; } };
  for (const o of glows) { o.t -= dt; glow(o.x, o.y, o.z, o.k * o.t / o.all, o.c); } glows = glows.filter(o => o.t > 0).slice(-5); for (const f of sim.fighters) if (f.flash > 0) glow(bent(f, 0.7).x + Math.cos(f.yaw) * 26, bent(f, 0.7).y + Math.sin(f.yaw) * 26, eyeOf(f) - 4, 1.1 * f.flash / 0.12, f.weapon === 'plasma' ? BLUE : FIRE);
  for (const b of [...sim.bolts].reverse()) { glow(b.x, b.y, b.z, b.kind === 'plasma' ? 0.55 : 0.8, b.kind === 'plasma' ? BLUE : FIRE); if (b.kind === 'rocket' && (b.smoke = (b.smoke || 0) - dt) <= 0) { b.smoke = 0.05; puff('PUFF', 'BCD', shown(b)); } } shake = Math.max(0, shake - dt * 1.6);
  for (const o of traces) o.t += dt; traces = traces.filter(o => o.t < TRAIL.stay); for (const o of fx) o.t += dt; fx = fx.filter(o => o.t < o.each * o.seq.length); for (const o of bits) { o.t += dt; o.vz -= 420 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; } bits = bits.filter(o => o.t < o.all);
  for (const f of sim.fighters) if (!f.dead && f !== me && f.hp < 45 && Math.random() < dt * 2.5) sparks(f.x, f.y, f.z + 20 + Math.random() * 20, 3, 60);       // a badly hurt robot sparks now and then
  const cam = { x: w.x + off[0] + (P.x - w.x) * k, y: w.y + off[1] + (P.y - w.y) * k, z: camZ + Math.sin(performance.now() / 19) * shake * 5, yaw: play && own ? input.eyeYaw : w.yaw, pitch: play && own && !me.dead ? input.eyePitch : w.pitch * (w.dead ? 0 : 1), roll: own && me.dead ? 0.5 * Math.min(1, me.deadT * 2) : -side * k * 0.09 + limp, fov: wide, zoom: (1 - 0.12 * k) * (1 - (1 - (placing?.on ? R.WEAPONS[placing.w].zoom || 1 : R.zoomOf(w))) * (placing?.on ? placing.up : w.aim)) };
  input.k = (1 - 0.1 * k) * (1 - ((me.fit.sight && R.fitted(me, me.fit.sight)) ? 1 - 0.83 * R.zoomOf(me) : R.WEAPONS[me.weapon].scope ? 0.72 : 0.45) * me.aim); const heat = own && !placing?.on && R.warm(me), solid = []; for (const f of sim.fighters) if (f !== w) { const l = robot(f, dt); if (own && me.sight && !f.dead && !R.mates(me, f) && R.madeOut(f, Math.max(sim.lightAt(f), me.night ? 170 : 0), Math.hypot(f.x - me.x, f.y - me.y) * R.dizzy(me, wrap(Math.atan2(f.y - me.y, f.x - me.x) - input.eyeYaw)), me)) l[0].pink = true; if (heat) l[0].pink = !f.dead; else if (R.glint(f, me)) flash(f, cam, solid); for (const o of l) o.who = f; solid.push(...l); if (zonesOn) solid.push(...zoneFrames(f, cam, l[0].joints)); } view.sight = heat ? 2 : own && me.sight && !me.dead ? 1 : 0; if (own && !me.dead && play && R.beam(me) && me.gait !== 'run') laser(me, null, solid);
  // night vision, and how much a bright room or a shot dazzles it
  { const on = own && me.night && !me.dead && !heat; view.night = on ? 1 : 0; if (on !== draw.night) { draw.night = on; $('night').classList.toggle('on', on); } }
  solid.push(...lying()); const balls = sim.bolts.map(shown), own1 = placing?.on ? hand(dt, cam) : me.dead || !play ? null : hand(dt, cam), scoped = !placing?.on && !w.dead && w.aim > 0.8 ? R.glass(w) : ''; if (scoped !== draw.scope) { draw.scope = scoped; $('scope').className = scoped ? 'on ' + scoped : ''; } if (scoped && own1) own1.list = [];       // (at the eye: you see through it, not the gun)
  leave(); for (const o of balls) if (o.kind === 'rocket' && o.t > 0.03) solid.push({ mesh: view.mesh('missile', () => M.thing('missile')), joints: [all(tr(o.x, o.y, o.z), rz(o.yaw), ry(-Math.atan2(o.vz, Math.hypot(o.vx, o.vy))), rx(o.t * 9))], light: level.lightAt(o.x, o.y, o.z) });
  if (mission) for (const o of mission.items) if (!o.gone && Math.hypot(o.x - cam.x, o.y - cam.y) < 1800) { const f = o.what === 'key'; solid.push({ mesh: view.mesh('item ' + o.what + (o.key || ''), () => M.item(o.what, o.key)), joints: [all(tr(o.x, o.y, level.under(o.x, o.y, o.z + 8) + (f ? 13 + Math.sin(now * 2) * 1.5 : 0)), rz(f ? now * 1.4 : o.i * 1.3))], light: level.lightAt(o.x, o.y, o.z + 12), glow: 1 }); }
  solid.push(...trails(cam)); let shade = []; if (!w.dead) { if (Object.getPrototypeOf(ghost) !== w) ghost = Object.create(w); shade = robot(ghost, dt); for (const o of shade) o.who = ghost; }
  view.draw(cam, dt, { solid, shade, blood: sim.blood, fx, bits, bolts: balls, hand: own1 }); if (play) hud(dt);
}
const needs = f => { const w = R.WEAPONS[f.weapon]; return !!w.mag && f[w.ammo] > 0 && f.mag[f.weapon] <= Math.max(w.mag > 1 ? 1 : 0, R.magOf(f, f.weapon) * 0.25); };
// what is in the gun / what is spare, and the spare magazines as small bars (shells and rockets one by one). Red = nearly empty
function magazines(w) {
  const pc = me.weapon === 'saw' ? n => Math.round(n / w.mag * 100) + '%' : n => String(Math.floor(n)), n = me.mag[me.weapon], more = w.ammo ? me[w.ammo] : 0, full = R.magOf(me, me.weapon), one = w.each || w.mag <= 2, size = one ? 1 : full, k = Math.ceil(more / size), what = { shotgun: 'shell', double: 'shell', rocket: 'rocket', saw: 'cell', launcher: 'drum', revolver: 'load' }[me.weapon] || 'magazine';
  $('shots').className = w.ammo ? '' : 'none'; text('mag', w.mag ? pc(n) : '–'); text('spare', pc(more)); $('mag').className = w.mag && n < full && n <= Math.max(1, full * 0.25) ? 'low' : ''; $('spare').className = more <= 0 ? 'low' : '';
  text('rest', w.ammo ? `${w.name}, ${k || 'no'} spare ${what}${k === 1 ? '' : 's'}` : w.name);
  const key = `${size} ${more}`, box = $('mags'); if (box.dataset.k !== key) { box.dataset.k = key; box.className = one ? 'single' : ''; box.innerHTML = Array.from({ length: k }, (_, i) => `<i style="--f:${(Math.min(1, more / size - i) * 100).toFixed(0)}%"></i>`).join(''); }
}
// the bar at the bottom: every weapon you carry with its key, its shape and its shots (in the gun / in the pocket); what is in your hands is lit. A finger can tap it
const shapes = new Map(); function shape(k) {
  if (shapes.has(k)) return shapes.get(k); const c = Object.assign(document.createElement('canvas'), { width: 128, height: 44 }), g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#e9dfcd';
  if (k === 'fist') { g.beginPath(); g.roundRect(44, 13, 32, 24, 7); g.fill(); g.beginPath(); g.roundRect(72, 18, 24, 16, 3); g.fill(); g.strokeStyle = '#14110e'; g.lineWidth = 2; for (const x of [52, 60, 68]) { g.beginPath(); g.moveTo(x, 13); g.lineTo(x, 24); g.stroke(); } }
  else { const d = M.gun(k), J = gunJoints(k, tr(0, 0, 0), {}), P = []; for (let i = 0; i < d.length; i += 12) if (d[i + 11] < 3) P.push(at(J[d[i + 11]], d[i], d[i + 1], d[i + 2])); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, , z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const s = Math.min(120 / (x1 - x0), 40 / (z1 - z0)), X = x => 64 + (x - (x0 + x1) / 2) * s, Y = z => 22 - (z - (z0 + z1) / 2) * s; for (let i = 0; i < P.length; i += 3) { g.beginPath(); for (let j = 0; j < 3; j++) g.lineTo(X(P[i + j][0]), Y(P[i + j][2])); g.closePath(); g.fill(); g.stroke(); } }
  const u = c.toDataURL(); shapes.set(k, u); return u;
}
const tookGun = (g, n) => { const i = R.guns(me).indexOf(g); return n > 1 ? `More shots for the ${R.WEAPONS[g].name.toLowerCase()}.` : `You have the ${R.WEAPONS[g].name.toLowerCase()} now${isTouch() ? '' : i < 10 ? ` (key ${(i + 1) % 10})` : ' (mouse wheel)'}.`; };
function belt() {
  const G = R.guns(me), el = $('belt'), k = G.join(); if (el.dataset.k !== k) { el.dataset.k = k; el.className = G.length > 7 ? 'many' : ''; el.innerHTML = G.map((g, i) => `<div data-g="${g}"><img src="${shape(g)}" alt="${R.WEAPONS[g].name}"><p><i>${i < 10 ? (i + 1) % 10 : ''}</i><b></b></p></div>`).join(''); for (const d of el.children) d.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (play && !me.dead) order.weapon = d.dataset.g; }; }
  const now = me.busy?.k === 'swap' ? me.busy.to : me.weapon; for (const d of el.children) { const g = d.dataset.g, w = R.WEAPONS[g], pc = n => g === 'saw' ? Math.round(n / w.mag * 100) : Math.floor(n), t = w.mag ? `${pc(me.mag[g] || 0)}/${pc(me[w.ammo] || 0)}` : '', c = (g === now ? 'on' : '') + (w.mag && R.rounds(me, g) <= 0 ? ' out' : ''), b = d.querySelector('b'); if (b.textContent !== t) b.textContent = t; if (d.className !== c) d.className = c; }
}
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
function hud(dt) {
  red = Math.max(0, red - dt * 0.9); $('red').style.opacity = eyes() !== me ? 0 : Math.max(red, me.hp < 30 ? 0.35 : 0); const dz = Math.min(1, me.daze / 2.5); $('dark').style.opacity = Math.max(dz * 0.5, me.lean * 0.15); { /* the picture just drawn, tiny and stretched again: blurred; the middle is cut out by style.css */ const e = $('edge'), on = dz > 0.02 && eyes() === me; e.style.display = on ? 'block' : 'none'; if (on) { const c = $('c'), w = 128, h = Math.max(2, Math.round(w * c.height / c.width)), g = e.getContext('2d'); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } g.filter = 'blur(1.2px)'; g.drawImage(c, 0, 0, w, h); e.style.opacity = dz; } } if (dz !== hud.dz) { hud.dz = dz; sound.daze(dz); }
  text('hp', String(Math.ceil(me.hp))); $('hp').className = me.hp < 35 ? 'low' : ''; text('arm', me.armour > 0.5 ? `Armour ${Math.ceil(me.armour)}` : 'No armour'); const w = R.WEAPONS[me.weapon]; magazines(w); belt(); text('bag', `Repair kits ${me.medkits}, noise makers ${me.lures}`); text('fits', [...R.FITPLACES.slice(0, 4).map(p => me.fit[p]).filter(n => n && R.fitted(me, n)).map(n => R.EXTRAS[n].name + (n === 'heat' ? (isTouch() ? '' : ', N') + (me.cold ? ', off' : '') : '')), me.fit.self && R.EXTRAS[me.fit.self].name + (me.fit.self === 'goggles' ? `, ${isTouch() ? '' : 'N, '}${Math.ceil(me.battery)} s` : me.fit.self === 'mines' ? `, ${isTouch() ? '' : 'X, '}${me.mines}` : '')].filter(Boolean).join(' · ')); $('bMap').style.display = chart ? 'block' : 'none'; if (chart) { if (!me.dead) chart.look({ ...eyeAt(me), z: eyeOf(me) }, me.yaw, dt); if (chart.on) chart.draw($('chart'), me, me.yaw, sim.fighters.filter(f => R.mates(me, f) && (!f.dead || f.down))); } $('bSight').style.display = sim.special !== false ? 'block' : 'none'; $('bMine').style.display = me.fit.self === 'mines' ? 'block' : 'none'; $('bNight').style.display = (me.fit.self === 'goggles' || (me.aim > 0.5 && R.fitted(me, 'heat'))) ? 'block' : 'none';
  // the special sight, at the top: running out while it is on, filling up again while it is off
  { const P = $('power'), on = me.sight, all = R.SIGHT.max; P.className = me.dead || sim.special === false || (!on && me.power > all - 0.5) ? '' : 'on' + (!on ? ' rest' : me.power < 5 ? ' low' : ''); P.children[1].firstChild.style.width = me.power / all * 100 + '%'; const t = on ? Math.ceil(me.power) + ' s' : ''; if (P.lastChild.textContent !== t) P.lastChild.textContent = t; const n = on ? 'Special sight' : 'Sight charging'; if (P.firstChild.textContent !== n) P.firstChild.textContent = n; }
  for (const e of $('man').children) { const z = e.dataset.z, h = z === 'head' ? me.daze > 0 : z === 'body' ? me.hp < 35 : me.wounds[z] >= R.WOUND; e.setAttribute('class', h ? 'hurt' : ''); }
  $('breath').style.transform = `scaleX(${(Math.max(0, me.stamina) / 100).toFixed(2)})`; $('breath').className = me.winded || me.stamina < 20 ? 'low' : ''; $('dot').className = me.dead || (R.glass(me) && me.aim > 0.8) ? 'off' : '';
  // the cross stands where the gun points: free aim moves it round the middle
  { const f = input.free, [x, y] = f.x || f.y ? view.spot(input.yaw, input.pitch) : [0, 0], t = x || y ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` : ''; for (const id of ['cross', 'dot']) $(id).style.transform = t; }
  // it opens and closes with how far a shot may stray
  const gap = Math.max(3, Math.tan(R.stray(me)) / (view.wide || 1) * innerWidth / 2), cr = $('cross'); crossNow += (gap - crossNow) * Math.min(1, dt * 14); cr.style.setProperty('--g', crossNow.toFixed(1) + 'px'); cr.style.opacity = me.dead || w.reach || (R.glass(me) && me.aim > 0.5) || me.busy ? 0 : 0.85 - 0.6 * me.carry; if (input.aimTap && (me.busy || me.gait === 'run')) input.unaim();
  const s = R.shown(me, sim.lightAt(me)); $('seen').style.transform = `scaleX(${s.toFixed(2)})`; $('heard').style.transform = `scaleX(${Math.min(1, Math.sqrt(me.noise / 2300)).toFixed(2)})`;
  const b = me.busy; $('bar').style.opacity = b && b.k !== 'swap' ? 1 : 0; if (b && b.k !== 'swap') { $('bar').firstChild.style.transform = `scaleX(${(1 - b.t / b.all).toFixed(3)})`; $('bar').lastChild.textContent = { reload: 'Reloading', heal: 'Repairing', search: 'Searching', fit: 'Fitting', help: 'Helping up' }[b.k]; }
  showTags(dt); if (online()) { text('score', mission ? goals() : scores()); const o = eyes(); if (me.dead) text('hint', o === me ? '' : `Watching ${o.name}. ${isTouch() ? 'Fire' : 'Click'}: somebody else`); if (b0 > 0 && (b0 -= dt) <= 0) $('board').style.display = 'none'; }
  else if (range) { text('score', sums(range, R.WEAPONS[me.busy?.k === 'swap' ? me.busy.to : me.weapon].name)); bench.draw(dt, view, input.eyeYaw, eyeAt(me)); } else if (mission) text('score', goals());
  else text('score', `Contestants down: ${me.kills}` + (nextIn > 0 ? `\nThe next one in ${Math.ceil(nextIn)} s` : '')); $('score').style.whiteSpace = 'pre-line';
  // what is at hand
  if ((peekT -= dt) <= 0) { peekT = 0.15; const free = !me.busy && !me.dead; peekL = free && !!sim.corner(me, -1); peekR = free && !!sim.corner(me, 1); const pal = !me.dead && sim.downNear(me), body = !pal && sim.bodyNear(me), door = level.reach(me, me.yaw), t = isTouch(); hud.use = me.dead ? '' : pal ? 'Help' : body && !me.looting ? 'Search' : door ? 'Open' : ''; if (!online() || !me.dead) text('hint', t || me.busy || panel || me.dead ? '' : [pal ? `Hold F: help ${pal.name} up` : body ? (door ? 'Hold F: search the wreck     Tap F: open' : 'Hold F: search the wreck') : door ? (me.low > 0.5 ? 'F: open quietly' : 'F: open') : '', needs(me) ? 'R: reload' : '', peekL && !me.lean ? 'Q: lean left' : '', peekR && !me.lean ? 'E: lean right' : ''].filter(Boolean).join('     ')); if (t) { const keep = input.lean; $('bPeekL').style.display = peekL || keep < 0 ? 'block' : 'none'; $('bPeekR').style.display = peekR || keep > 0 ? 'block' : 'none'; $('bUse').style.display = hud.use || input.useHeld ? 'block' : 'none'; if (hud.use) text('bUse', hud.use); } }
  showCues(dt); bellShow -= dt; $('bellAt').style.opacity = bellShow > 0 ? 1 : 0; $('bellAt').firstChild.style.transform = `rotate(${(input.eyeYaw - bellDir).toFixed(3)}rad)`;
}
window.__hush = { model, notebook, get watcher() { return watcher; }, music, sight, shoot, get host() { return host; }, get guest() { return guest; }, get net() { return net; }, eyes, run, get sim() { return sim; }, get sound() { return sound; }, get me() { return me; }, get bots() { return bots; }, mind, look, get led() { return led; }, get range() { return range; }, bench, set bots(v) { bots = v; }, get view() { return view; }, get input() { return input; }, get level() { return level; }, get nav() { return nav; }, get play() { return play; }, go, tick, draw, key, R, order: o => Object.assign(order, o) };
load().catch(e => { $('go').textContent = 'It did not start'; $('sub').textContent = e.message; console.error(e); });
