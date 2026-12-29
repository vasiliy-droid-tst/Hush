// Hush: the page itself: loads the level, runs the hunt, shows it.
import { Wad } from './wad.js'; import { Level } from './level.js'; import { Nav } from './nav.js'; import { Sim, eyeOf } from './sim.js'; import { Bot } from './bot.js'; import { View } from './view.js'; import { Sound } from './sound.js'; import { Input, isTouch } from './input.js'; import { Smooth } from './smooth.js'; import * as R from './rules.js'; import * as M from './models.js'; import { robotPose, firstPerson } from './pose.js'; import { all, tr, rx, ry, rz } from './shape.js';
const $ = id => document.getElementById(id), STEP = 1 / 60, NAMES = { bullets: 'Bullets', shells: 'Shells', medkits: 'Repair kit', lures: 'Noise maker', armour: 'Armour' };
const puff = (pic, seq, e, o = {}) => fx.push({ pic, seq, each: 0.07, x: e.x, y: e.y, z: e.z, t: 0, ...o });
let choice = localStorage.getItem('hush.special') || 'double', armed = false, glows = [];
const NEXT = 20;                         // seconds until another hunter comes in
let wad, level, nav, view, sound, input, sim, me, bots = [], play = false, over = false, nextIn = 0, panel = null, order = {}, fx = [], camZ = 0, red = 0, last = 0, left = 0, peekL = false, peekR = false, peekT = 0, shotT = 9, bellShow = 0, bellDir = 0, lift = 0; const FIRE = [1.15, 0.95, 0.7], BLUE = [0.45, 0.6, 1.5]; let shake = 0, crossNow = 20; const smooth = new Smooth();
document.body.classList.toggle('touch', isTouch());

async function load() {
  const r = await fetch('data/map02.wad', { cache: 'no-cache' }); if (!r.ok) throw new Error('The level could not be loaded.');
  wad = new Wad(await r.arrayBuffer()); level = new Level(wad.level('MAP02')); nav = new Nav(level); view = new View($('c'), wad, level); sound = new Sound(wad, nav); input = new Input($('c'), $);
  input.playing = () => play; input.onKey = key; input.onLock = on => { if (!on && play && !isTouch() && performance.now() > settling) pause(); };
  const opt = (id, get, set) => { $(id).value = get; $(id).oninput = e => set(+e.target.value); }; view.gamma = +(localStorage.getItem('hush.bright') || 1.15);
  if (!navigator.keyboard?.lock || isTouch()) $('fullRow').hidden = true; $('oFull').checked = localStorage.getItem('hush.full') !== '0'; $('oFull').onchange = e => localStorage.setItem('hush.full', e.target.checked ? '1' : '0');
  opt('oBright', view.gamma, v => { view.gamma = v; localStorage.setItem('hush.bright', v); }); opt('oSens', input.sens, v => { input.sens = v; localStorage.setItem('hush.sens', v); }); opt('oVol', sound.vol, v => sound.volume(v));
  choose(); begin(); $('go').disabled = false; $('go').textContent = 'Start the hunt'; $('go').onclick = go; best(); requestAnimationFrame(frame);
}
const best = () => { const b = +(localStorage.getItem('hush.best') || 0); $('best').textContent = b ? `Best: ${b} hunter${b > 1 ? 's' : ''} in one life` : ''; };

// the special weapon for this life
function choose() { if (!R.SPECIALS.includes(choice)) choice = 'double'; const el = $('specials'); el.innerHTML = ''; for (const k of R.SPECIALS) { const b = document.createElement('button'); b.textContent = R.WEAPONS[k].name; b.className = k === choice ? 'on' : ''; b.onclick = () => { choice = k; localStorage.setItem('hush.special', k); choose(); }; el.append(b); } $('about').textContent = armed && !over ? `You carry: ${me.special ? R.WEAPONS[me.special].name : 'none'}. Your choice counts from the next life.` : R.WEAPONS[choice].about; }

function begin() {
  for (const s of level.sectors) { s.floor = s.floor0; if (s.door) s.ceil = s.ceil0; s.mover = null; } level.changed = true;
  sim = new Sim(level, nav); sim.on(event); const S = nav.starts(); me = sim.add('You', S[Math.random() * S.length | 0]); input.yaw = me.yaw; input.pitch = 0; camZ = eyeOf(me); sound.me = me; bots = []; fx = []; over = false; panel = null; nextIn = 0; order = {}; red = 0; armed = false; glows = []; bits = []; for (const q of cues.values()) q.el.remove(); cues.clear(); $('log').innerHTML = ''; $('panel').style.display = 'none'; hunter();
}
// each hunter that comes sees and shoots a little better than the last
function hunter() { const f = R.arm(sim.add('Hunter', sim.farStart()), R.SPECIALS[Math.random() * R.SPECIALS.length | 0]), n = Math.min(6, me.kills); f.color = 1 + (Math.random() * (PAINT.length - 1) | 0); bots.push(new Bot(sim, f, { react: 0.62 - n * 0.05, aim: 0.095 - n * 0.008, eyes: 0.85 + n * 0.06, ears: 0.9 + n * 0.05 })); }
// Chrome and Edge can hand every key to a full-screen page (only on https or localhost): then Ctrl+W reaches the game
let settling = 0;
function fullscreen() {
  if (!navigator.keyboard?.lock || !$('oFull').checked) return; settling = performance.now() + 1500;
  const grab = () => { if (play && !input.locked) $('c').requestPointerLock?.(); };          // going full screen can let go of the mouse
  (document.fullscreenElement ? Promise.resolve() : document.documentElement.requestFullscreen()).then(() => navigator.keyboard.lock()).then(() => { input.ctrl = !!document.fullscreenElement; grab(); setTimeout(() => { settling = 0; if (play && !input.locked) pause('Click to go on.'); }, 1500); }).catch(() => { settling = 0; input.ctrl = false; });
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { input.ctrl = false; navigator.keyboard?.unlock?.(); } });
function go() { if (over) begin(); if (!armed) { armed = true; R.arm(me, choice); } sound.start(); play = true; document.body.classList.add('play'); input.reset(); if (!isTouch()) { $('c').requestPointerLock?.(); fullscreen(); } else document.documentElement.requestFullscreen?.()?.catch?.(() => {}); }
function pause(text) { play = false; document.body.classList.remove('play'); $('sub').textContent = text || 'Paused.'; $('go').textContent = over ? 'Hunt again' : 'Go on'; document.exitPointerLock?.(); best(); choose(); }

function say(t) { const p = document.createElement('p'); p.textContent = t; $('log').prepend(p); while ($('log').children.length > 4) $('log').lastChild.remove(); setTimeout(() => { p.style.opacity = 0; }, 4500); setTimeout(() => p.remove(), 5600); }
const PART = { head: 'head', body: 'body', armL: 'left arm', armR: 'right arm', legL: 'left leg', legR: 'right leg' };
function event(e) {
  if (e.t === 'noise') { sound.noise(e); cue(e); return; }
  if (e.t === 'puff') { puff('PUFF', 'ABCD', e); sparks(e.x, e.y, e.z, 2, 80); } if (e.t === 'splash') { puff('PLSE', 'ABCDE', e, { bright: true }); glows.push({ x: e.x, y: e.y, z: e.z, t: 0.18, all: 0.18, k: 0.7, c: BLUE }); }
  if (e.t === 'boom') { puff('MISL', 'BCD', e, { each: 0.12, size: 1.7, bright: true }); glows.push({ x: e.x, y: e.y, z: e.z + 20, t: 0.45, all: 0.45, k: 2.2, c: FIRE }); shake = Math.max(shake, 1 - Math.hypot(e.x - me.x, e.y - me.y) / 700); }
  if (e.t === 'hit') { sparks(e.x, e.y, e.z, 6 + Math.min(14, e.dmg / 4)); glows.push({ x: e.x, y: e.y, z: e.z, t: 0.08, all: 0.08, k: 0.5, c: FIRE }); if (e.f === me) { red = Math.min(1, red + e.dmg / 45); if (e.wounded) say(`Your ${PART[e.zone]} is damaged.`); } else if (e.by === me && !e.killed) say(e.wounded ? `You damaged their ${PART[e.zone]}.` : `Hit: ${PART[e.zone]}.`); }
  if (e.t === 'fire') { const m = mood(e.f); m.s = 0; m.kick = 1; }
  if (e.t === 'fire' && e.f === me) { shotT = 0; if (e.w === 'chain') input.kick((Math.random() - 0.5) * 0.012, -0.006); if (e.w === 'shotgun') sound.pump(); }
  if (e.t === 'took' && e.f === me) say(e.what === 'special' ? `You have the ${R.WEAPONS[me.special].name.toLowerCase()} now (key 4).` : `+${e.n} ${NAMES[e.what].toLowerCase()}`);
  if (e.t === 'healed' && e.f === me) say(e.what === 'limbs' ? 'Arms and legs repaired.' : 'Hull repaired.');
  if (e.t === 'searched' && e.f === me) loot(e.body);
  if (e.t === 'bell') { sound.bell(); const o = e.who.find(w => w.id !== me.id); if (o) { bellShow = 6; bellDir = Math.atan2(o.y - me.y, o.x - me.x); } }
  if (e.t === 'dead') {
    if (e.f === me) { over = true; const b = Math.max(me.kills, +(localStorage.getItem('hush.best') || 0)); localStorage.setItem('hush.best', b); setTimeout(() => { if (over) pause(e.by === me ? `Your own rocket got you. You brought down ${me.kills}.` : `The hunter got you${e.zone === 'head' ? ' in the head' : ''}. You brought down ${me.kills}.`); }, 2600); }
    else { say(`The hunter is down${R.has(e.f, 'special') ? `. It carried a ${R.WEAPONS[e.f.special].name.toLowerCase()}` : ''}. Search the wreck before the next one comes.`); nextIn = NEXT; bots = bots.filter(b => b.f !== e.f); }
  }
}

// ---- seeing what you hear: a mark on a ring round the middle, towards where the sound comes from (through the doorway it
// came by, just as your ears tell it), stronger the nearer it is. Only what is really within hearing.
const CUE = { step: 'step', land: 'step', breath: 'step', pistol: 'shot', shotgun: 'shot', saw: 'shot', double: 'shot', chain: 'shot', rocket: 'shot', plasma: 'shot', boom: 'shot', open: 'door', close: 'door', lift: 'door' }, cues = new Map();
const ICON = { step: '<ellipse cx="8" cy="8" rx="3.300" ry="5.500"/><circle cx="8" cy="17.500" r="2.600"/><ellipse cx="16" cy="5.500" rx="3.300" ry="5" /><circle cx="16" cy="14.500" r="2.600"/>', shot: '<path d="M12 1l2.500 7 7-2.500-4 6.500 4 6.500-7-2.500-2.500 7-2.500-7-7 2.500 4-6.500-4-6.500 7 2.500z"/>', door: '<path d="M5 22V2h14v20h-3V5H8v17z"/><circle cx="13.500" cy="13" r="1.500"/>', other: '<path d="M4 9h4l6-5v16l-6-5H4z"/><path d="M17 8q3 4 0 8" fill="none" stroke="currentColor" stroke-width="2"/>' };
function cue(e) {
  if (!play || me.dead || e.from === me || !e.loud) return; const type = CUE[e.kind] || 'other';
  if (type === 'door' && me.door && sim.t - me.doorT < 9) { const c = level.centre(me.door); if (c.x === e.x && c.y === e.y) return; }      // (your own door)
  const reach = e.loud * (me.daze > 0 ? 0.5 : 1); if (Math.hypot(e.x - me.x, e.y - me.y) > reach) return; const h = nav.hear(e.x, e.y, me.x, me.y); if (!h || h.d > reach) return;
  const id = (e.from ? e.from.id : `${e.x | 0},${e.y | 0}`) + type; let q = cues.get(id); if (!q) { const el = document.createElement('div'); el.className = type; el.innerHTML = `<i></i><svg viewBox="0 0 24 24">${ICON[type]}</svg>`; $('cues').append(el); cues.set(id, q = { el }); }
  q.a = Math.atan2(h.y - me.y, h.x - me.x); q.t = 0; q.k = 0.35 + 0.65 * (1 - h.d / reach); q.last = type === 'step' ? 1 : 1.6;
}
function showCues(dt) {
  for (const [id, q] of cues) { q.t += dt; if (q.t > q.last || me.dead) { q.el.remove(); cues.delete(id); continue; } const a = input.yaw - q.a; q.el.style.opacity = (q.k * Math.min(1, (q.last - q.t) / q.last * 1.8)).toFixed(2); q.el.style.transform = `rotate(${a.toFixed(3)}rad)`; q.el.lastChild.style.transform = `rotate(${(-a).toFixed(3)}rad) scale(${(0.75 + 0.45 * q.k).toFixed(2)})`; }
}

function key(k) {
  if (k === 'Pause' || k === 'Escape') { pause(); return; } if (!play || me.dead) return;
  if (panel) { const n = +(/^(?:Digit|Numpad)(\d)$/.exec(k)?.[1] || 0); if (n && panel.pick[n - 1]) { panel.pick[n - 1](); return; } if (k === 'KeyH' && panel.kind === 'heal') { shut(); return; } }
  if (k === 'KeyH') { heal(); return; }
  const G = R.guns(me), i = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[k]; if (i !== undefined && G[i]) order.weapon = G[i]; if (k === 'Next' || k === 'Prev') order.weapon = G[(G.indexOf(me.busy?.k === 'swap' ? me.busy.to : me.weapon) + (k === 'Next' ? 1 : G.length - 1)) % G.length];
}
function show(kind, title, rows) { panel = { kind, pick: rows.map(r => r.off ? () => {} : r.go) }; const el = $('panel'); el.innerHTML = ''; const h = document.createElement('h3'); h.textContent = title; el.append(h); rows.forEach((r, i) => { const b = document.createElement('button'), a = document.createElement('span'), c = document.createElement('span'); a.textContent = (isTouch() ? '' : `${i + 1}  `) + r.text; c.textContent = r.n ?? ''; b.append(a, c); b.disabled = !!r.off; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (!r.off) r.go(); }; el.append(b); }); el.style.display = 'block'; }
function shut() { panel = null; $('panel').style.display = 'none'; }
function heal() { if (me.medkits < 1) { say('No repair kit.'); return; } const w = R.hurtArms(me) + R.hurtLegs(me); show('heal', 'Use the repair kit on', [{ text: 'Hull', n: `+${R.HEALS}`, off: me.hp >= 100, go: () => { order.heal = 'health'; shut(); } }, { text: 'Arms and legs', n: w ? 'damaged' : 'undamaged', off: !w, go: () => { order.heal = 'limbs'; shut(); } }, { text: 'Keep it', go: shut }]); }
const shots = (f, k) => k === 'saw' ? `${Math.round(f.mag.saw / R.WEAPONS.saw.mag * 100)}% fuel` : f.mag[k];
function loot(b) { const rows = Object.keys(R.MOST).filter(k => Math.floor(R.has(b, k)) > 0).map(k => { const full = me[k] >= R.MOST[k]; return { text: NAMES[k] + (full ? ' (you are full)' : ''), n: Math.floor(R.has(b, k)), off: full, go: () => { order.take = k; setTimeout(() => { if (me.looting === b) loot(b); }, 40); } }; }); if (R.has(b, 'special')) { const s = b.special, w = R.WEAPONS[s], same = s === me.special; rows.push({ text: w.name + (me.special && !same ? ` (for your ${R.WEAPONS[me.special].name.toLowerCase()})` : ''), n: shots(b, s), off: same && (me.mag[s] >= w.mag || !b.mag[s]), go: () => { order.take = 'special'; setTimeout(() => { if (me.looting === b) loot(b); }, 40); } }); } if (!rows.length) { say('Nothing left on this wreck.'); order.done = true; shut(); return; } show('loot', 'The wreck carries', [...rows, { text: 'Take everything', go: () => { order.take = 'all'; order.later = true; shut(); } }, { text: 'Leave it', go: () => { order.done = true; shut(); } }]); }

// ---- every picture
function frame(now) {
  requestAnimationFrame(frame); const ms = now - last, dt = Math.min(0.1, ms / 1000); last = now; if (play && smooth.frame(ms)) view.sharp = smooth.k;
  if (play) { left += dt; let c = null; while (left >= STEP) { left -= STEP; c = input.command(); Object.assign(c, order); order = {}; if (panel) c.firePressed = c.firePressed && panel.kind !== 'heal'; tick(c); } }
  draw(dt);
}
function tick(c) {
  const cmds = new Map([[me, c]]); for (const b of bots) cmds.set(b.f, b.think(STEP)); sim.step(STEP, cmds); if (Math.abs(me.yaw - input.yaw) > 0.5) input.yaw = me.yaw;      // (the teleporter turns you)
  if (panel?.kind === 'loot' && !me.looting) shut(); if (panel && c.firePressed && panel.kind === 'loot') shut(); if (nextIn > 0 && !me.dead && (nextIn -= STEP) <= 0) { hunter(); say('Another hunter has come in. Somewhere.'); }
}
// ---- robots and weapons as they stand this moment
const PAINT = [[0.1, 0.27, 0.32], [0.68, 0.2, 0.03], [0.55, 0.42, 0.06], [0.4, 0.05, 0.05], [0.24, 0.3, 0.1], [0.3, 0.32, 0.36]], moods = new WeakMap();
const mood = f => { let m = moods.get(f); if (!m) moods.set(f, m = { go: 0, run: 0, way: 0, ready: 0, s: 9, turn: 0, kick: 0, cut: 9 }); return m; };
const shotOf = f => ({ q: f.busy?.k === 'reload' ? 1 - f.busy.t / f.busy.all : -1, mag: f.mag[f.weapon] ?? 1, t: now });
function robot(f, dt) {
  const m = mood(f), v = Math.hypot(f.vx || 0, f.vy || 0), k = Math.min(1, dt * 9); m.go += ((f.speed > 8 ? Math.min(1, v / 50) : 0) - m.go) * k; m.run += ((f.gait === 'run' ? 1 : 0) - m.run) * k; if (v > 12) { const w = Math.atan2(f.vy, f.vx) - f.yaw; m.way += Math.atan2(Math.sin(w - m.way), Math.cos(w - m.way)) * k; }
  m.s += dt; m.turn += f.spin * 24 * dt; m.kick = Math.max(0, m.kick - dt * 6); const alert = f.aim > 0.1 || m.s < 2.5 || f.cool > 0 || bots.some(b => b.f === f && b.state !== 'patrol'); m.ready += ((alert ? 1 : 0) - m.ready) * Math.min(1, dt * 6);
  const b = f.busy, light = sim.lightAt(f), glow = f.dead ? Math.max(0, 1 - f.deadT) * (Math.sin(now * 60) > 0 ? 1 : 0.2) : 1 - 0.7 * f.low;
  const p = robotPose({ x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.dead ? 0 : f.pitch, low: f.low, phase: f.phase, go: m.go, run: m.run, way: m.way, weapon: f.weapon, ready: m.ready, aim: f.aim, kick: m.kick, hurt: f.pain > 0 ? f.pain * 4 : 0, s: m.s, turn: m.turn, cut: m.s < 0.15, ...shotOf(f), swap: b?.k === 'swap' ? 1 - Math.abs(1 - 2 * b.t / b.all) : 0, dead: f.dead ? f.deadT : -1, fall: (f.hitFrom ?? f.yaw) + Math.PI, limp: [f.wounds.legR >= R.WOUND, f.wounds.legL >= R.WOUND], ground: (x, y) => level.sectorAt(x, y).floor });
  const c = f.color ?? 1, out = [{ mesh: view.mesh('robot' + c, () => M.robot(PAINT[c])), joints: p.body, light, glow }]; if (p.gun) out.push({ mesh: view.mesh(f.weapon, () => M.gun(f.weapon)), joints: p.gun, light, glow: f.weapon === 'plasma' && f.mag.plasma < 1 ? 0.1 : 1 }); return out;
}
let now = 0;
function hand(dt, cam) {
  const w = me.weapon, m = mood(me), b = me.busy, want = b ? (b.k === 'swap' ? 1 - Math.abs(1 - 2 * b.t / b.all) : b.k === 'reload' ? 0 : 1) : me.lean > 0.3 ? 0.9 : 0; if (b?.k === 'swap') lift = want; else lift += (want - lift) * Math.min(1, dt * 11);
  m.turn += me.spin * 24 * dt; m.kick = Math.max(0, m.kick - dt * (w === 'chain' || w === 'plasma' ? 12 : 4.5)); const g = Math.min(1, me.speed / 120), a = me.phase * Math.PI * 2, C = all(tr(cam.x, cam.y, cam.z), rz(cam.yaw), ry(cam.pitch), rx(-(cam.roll || 0)));
  sway[0] += (Math.max(-1.2, Math.min(1.2, (input.yaw - sway[2]) * 14)) - sway[0]) * Math.min(1, dt * 9); sway[1] += (Math.max(-0.8, Math.min(0.8, (input.pitch - sway[3]) * 10)) - sway[1]) * Math.min(1, dt * 9); sway[2] = input.yaw; sway[3] = input.pitch;
  const p = firstPerson(w, C, { up: me.aim, lift, bx: Math.sin(a) * 0.55 * g - sway[0], bz: -Math.abs(Math.cos(a)) * 0.5 * g + Math.sin(now * 1.6) * 0.07 + sway[1], kick: m.kick, s: shotT, turn: m.turn, cut: shotT < 0.15, ...shotOf(me) }), light = Math.min(255, sim.lightAt(me) + 14);
  const list = [{ mesh: view.mesh('arms', () => M.arms(PAINT[0])), joints: p.arms, light }]; if (p.gun) list.push({ mesh: view.mesh(w, () => M.gun(w)), joints: p.gun, light, glow: w === 'plasma' ? 0.15 + 0.85 * Math.min(1, me.mag.plasma / 8) : 1 }); return { list, lens: 0.62 - 0.14 * me.aim };
}
const sway = [0, 0, 0, 0]; let bits = [];
function sparks(x, y, z, n, v = 130) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, u = Math.random(); bits.push({ x, y, z, vx: Math.cos(a) * v * u, vy: Math.sin(a) * v * u, vz: (Math.random() - 0.2) * v, t: 0, all: 0.25 + Math.random() * 0.4 }); } if (bits.length > 160) bits.splice(0, bits.length - 160); }
function draw(dt) {
  shotT += dt; now += dt; const want = me.dead ? me.z + 12 : eyeOf(me) + Math.cos(me.phase * Math.PI * 4) * 1.3 * Math.min(1, me.speed / 120) * (1 - me.low * 0.5); camZ = Math.abs(want - camZ) > 70 ? want : camZ + (want - camZ) * Math.min(1, dt * (me.dead ? 4 : 16));
  const k = me.lean, P = me.peekAt || me, limp = R.hurtLegs(me) && me.speed > 20 ? Math.sin(me.phase * Math.PI * 2) * 0.02 : 0, side = k > 0.01 ? Math.sign((P.x - me.x) * Math.sin(me.yaw) - (P.y - me.y) * Math.cos(me.yaw)) : 0, wide = Math.PI / 2 * 1.02;
  view.flash.fill(0); let n = 0; const glow = (x, y, z, k, c) => { if (n < 8 && k > 0) { view.flash.set([x, y, z, k], n * 4); view.tint.set(c, n * 3); n++; } };
  for (const o of glows) { o.t -= dt; glow(o.x, o.y, o.z, o.k * o.t / o.all, o.c); } glows = glows.filter(o => o.t > 0).slice(-5); for (const f of sim.fighters) if (f.flash > 0) glow(f.x + Math.cos(f.yaw) * 26, f.y + Math.sin(f.yaw) * 26, eyeOf(f) - 4, 1.1 * f.flash / 0.12, f.weapon === 'plasma' ? BLUE : FIRE);
  for (const b of [...sim.bolts].reverse()) { glow(b.x, b.y, b.z, b.kind === 'plasma' ? 0.55 : 0.8, b.kind === 'plasma' ? BLUE : FIRE); if (b.kind === 'rocket' && (b.smoke = (b.smoke || 0) - dt) <= 0) { b.smoke = 0.05; puff('PUFF', 'BCD', b); } } shake = Math.max(0, shake - dt * 1.6);
  for (const o of fx) o.t += dt; fx = fx.filter(o => o.t < o.each * o.seq.length); for (const o of bits) { o.t += dt; o.vz -= 420 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; } bits = bits.filter(o => o.t < o.all);
  for (const f of sim.fighters) if (!f.dead && f !== me && f.hp < 45 && Math.random() < dt * 2.5) sparks(f.x, f.y, f.z + 20 + Math.random() * 20, 3, 60);       // a badly hurt robot sparks now and then
  const cam = { x: me.x + (P.x - me.x) * k, y: me.y + (P.y - me.y) * k, z: camZ + Math.sin(performance.now() / 19) * shake * 5, yaw: play ? input.yaw : me.yaw, pitch: play && !me.dead ? input.pitch : me.pitch * (me.dead ? 0 : 1), roll: me.dead ? 0.5 * Math.min(1, me.deadT * 2) : -side * k * 0.09 + limp, fov: wide, zoom: (1 - 0.38 * k) * (1 - (1 - (R.WEAPONS[me.weapon].zoom || 1)) * me.aim) };
  input.k = (1 - 0.35 * k) * (1 - 0.45 * me.aim); const solid = []; for (const f of sim.fighters) if (f !== me) solid.push(...robot(f, dt));
  for (const o of sim.lures) solid.push({ mesh: view.mesh('lure', () => M.thing('lure')), joints: [all(tr(o.x, o.y, o.z), rz(o.id + o.t * (o.rest ? 0 : 9)), rx(o.rest ? 0 : o.x * 0.05))], light: level.sectorAt(o.x, o.y).light, glow: o.rest && (o.t * 4 | 0) % 2 ? 1 : 0.2 }); for (const o of sim.bolts) if (o.kind === 'rocket' && o.t > 0.03) solid.push({ mesh: view.mesh('missile', () => M.thing('missile')), joints: [all(tr(o.x, o.y, o.z), rz(o.yaw), ry(-Math.atan2(o.vz, Math.hypot(o.vx, o.vy))), rx(o.t * 9))], light: level.sectorAt(o.x, o.y).light });
  view.draw(cam, dt, { solid, blood: sim.blood, fx, bits, bolts: sim.bolts, hand: me.dead || !play ? null : hand(dt, cam) }); if (play) hud(dt);
}
const text = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
function hud(dt) {
  red = Math.max(0, red - dt * 0.9); $('red').style.opacity = Math.max(red, me.hp < 30 ? 0.35 : 0); const dz = Math.min(1, me.daze / 2.5); $('dark').style.opacity = Math.max(dz, me.lean * 0.55); $('c').style.filter = dz > 0.02 ? `blur(${(dz * 3.2).toFixed(1)}px)` : ''; if (dz !== hud.dz) { hud.dz = dz; sound.daze(dz); }
  text('hp', String(Math.ceil(me.hp))); $('hp').className = me.hp < 35 ? 'low' : ''; text('arm', me.armour > 0.5 ? `Armour ${Math.ceil(me.armour)}` : 'No armour'); const w = R.WEAPONS[me.weapon]; text('mag', w.mag ? String(shots(me, me.weapon)).replace(' fuel', '') : '–'); text('rest', w.ammo ? `${w.name}, ${me[w.ammo]} more` : w.name); text('four', me.special && me.weapon !== me.special ? `4: ${R.WEAPONS[me.special].name}, ${shots(me, me.special)}` : ''); text('bag', `Repair kits ${me.medkits}, noise makers ${me.lures}`);
  for (const e of $('man').children) { const z = e.dataset.z, h = z === 'head' ? me.daze > 0 : z === 'body' ? me.hp < 35 : me.wounds[z] >= R.WOUND; e.setAttribute('class', h ? 'hurt' : ''); }
  $('ringV').style.strokeDasharray = `${me.stamina} 100`; $('ring').setAttribute('class', me.winded || me.stamina < 20 ? 'low' : ''); $('ring').style.opacity = me.stamina > 99 ? 0 : 1; $('dot').className = me.lean > 0.3 || me.dead ? 'off' : '';
  // the cross opens and closes with how far a shot may stray
  const gap = Math.max(3, Math.tan(R.stray(me)) / (view.wide || 1) * innerWidth / 2), cr = $('cross'); crossNow += (gap - crossNow) * Math.min(1, dt * 14); cr.style.setProperty('--g', crossNow.toFixed(1) + 'px'); cr.style.opacity = me.lean > 0.3 || me.dead || w.reach || me.busy ? 0 : 0.85; if (input.aimTap && (me.busy || me.gait === 'run')) input.unaim();
  const s = R.shown(me, sim.lightAt(me)); $('seen').style.transform = `scaleX(${s.toFixed(2)})`; $('heard').style.transform = `scaleX(${Math.min(1, Math.sqrt(me.noise / 2300)).toFixed(2)})`;
  const b = me.busy; $('bar').style.opacity = b && b.k !== 'swap' ? 1 : 0; if (b && b.k !== 'swap') { $('bar').firstChild.style.transform = `scaleX(${(1 - b.t / b.all).toFixed(3)})`; $('bar').lastChild.textContent = { reload: 'Reloading', heal: 'Repairing', search: 'Searching' }[b.k]; }
  text('score', `Hunters down: ${me.kills}` + (nextIn > 0 ? `\nThe next one in ${Math.ceil(nextIn)} s` : '')); $('score').style.whiteSpace = 'pre-line';
  // what is at hand
  if ((peekT -= dt) <= 0) { peekT = 0.15; const free = !me.busy && !me.dead; peekL = free && !!sim.corner(me, -1); peekR = free && !!sim.corner(me, 1); const body = sim.bodyNear(me), door = !body && level.reach(me, me.yaw), t = isTouch(); hud.use = me.dead ? '' : body && !me.looting ? 'Search' : door ? 'Open' : ''; text('hint', t || me.busy || panel || me.dead ? '' : [body ? 'Hold F: search the wreck' : door ? (me.low > 0.5 ? 'F: open quietly' : 'F: open') : '', peekL && !me.lean ? 'Q: peek left' : '', peekR && !me.lean ? 'E: peek right' : ''].filter(Boolean).join('     ')); if (t) { const keep = input.lean; $('bPeekL').style.display = peekL || keep < 0 ? 'block' : 'none'; $('bPeekR').style.display = peekR || keep > 0 ? 'block' : 'none'; $('bUse').style.display = hud.use || input.useHeld ? 'block' : 'none'; if (hud.use) text('bUse', hud.use); } }
  showCues(dt); bellShow -= dt; $('bellAt').style.opacity = bellShow > 0 ? 1 : 0; $('bellAt').firstChild.style.transform = `rotate(${(input.yaw - bellDir).toFixed(3)}rad)`;
}
window.__hush = { get sim() { return sim; }, get me() { return me; }, get bots() { return bots; }, set bots(v) { bots = v; }, get view() { return view; }, get input() { return input; }, get level() { return level; }, get nav() { return nav; }, get play() { return play; }, go, tick, draw, key, R, order: o => Object.assign(order, o) };
load().catch(e => { $('go').textContent = 'It did not start'; $('sub').textContent = e.message; console.error(e); });
