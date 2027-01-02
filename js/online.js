// Playing together. The host's PC runs the whole game (Host); a guest's PC (Guest) sends what is pressed, foresees its own
// robot's moves so that nothing feels late, and shows the others a tenth of a second behind. Knows nothing of pictures or
// of how messages travel: `net` needs send(msg) and sendTo(id, msg). Tested in tests/online.js.
import * as R from './rules.js'; import { Sim } from './sim.js'; import { Bot } from './bot.js'; import { STYLES, setFor } from './mind.js'; import { member, OWN } from './crew.js'; import { Captain, NETS, goodLead } from './captain.js'; import { Watcher, Notebook } from './habits.js'; import { Hill, HILL, backAt, revive } from './hill.js'; import { Mission, startsOf, beside, guardsFor, unpack } from './mission.js';
export const STEP = 1 / 60, SEATS = 8, REST = 7, BEHIND = 0.1; const SEND = 3;      // the host tells everybody 20 times a second
const GUNS = R.ALL, GAITS = ['still', 'walk', 'run', 'crouch'], BUSY = ['swap', 'reload', 'heal', 'search', 'fit', 'mine', 'help'], TAKE = [...Object.keys(R.MOST), 'special', 'all', ...R.FITPLACES.map(p => 'fit:' + p), 'sidearm', 'main', ...R.ALL];
// (three bits for each place, then night vision, special sight, thermal switched off)
const fitNo = f => R.FITPLACES.reduce((n, p, i) => n + (R.SLOTS[p].indexOf(f.fit[p]) + 1 << 3 * i), 0) + (f.night ? 1 << 15 : 0) + (f.sight ? 1 << 16 : 0) + (f.cold ? 1 << 17 : 0);
const num = (v, a = -1, b = 1) => Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : 0, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;

// ---- one command (what is pressed during one step), as a short list
const BITS = ['run', 'crouch', 'fire', 'aim', 'firePressed', 'use', 'usePressed', 'reload', 'lure', 'done', 'night', 'sight', 'mine'];
export const packCmd = c => [BITS.reduce((s, k, i) => s | (c[k] ? 1 << i : 0), 0), Math.round((c.fwd || 0) * 100), Math.round((c.side || 0) * 100), Math.round((c.yaw || 0) * 1e4), Math.round((c.pitch || 0) * 1e4), Math.round(c.lean || 0), c.weapon ? GUNS.indexOf(c.weapon) + 1 : 0, c.heal === 'limbs' ? 2 : c.heal ? 1 : 0, c.take ? TAKE.indexOf(c.take) + 1 : 0];
export function openCmd(a) {
  if (!Array.isArray(a)) a = []; const c = { fwd: num(a[1] / 100), side: num(a[2] / 100), yaw: num(a[3] / 1e4, -1e4, 1e4), pitch: num(a[4] / 1e4, -1.4, 1.4), lean: num(a[5]) }; BITS.forEach((k, i) => { c[k] = !!(a[0] >> i & 1); });
  if (GUNS[a[6] - 1]) c.weapon = GUNS[a[6] - 1]; if (a[7]) c.heal = a[7] === 2 ? 'limbs' : 'health'; if (TAKE[a[8] - 1]) c.take = TAKE[a[8] - 1]; return c;
}
// ---- what everybody can see of a fighter
const packF = f => [f.id, r2(f.x), r2(f.y), r2(f.z), r3(f.yaw), r3(f.pitch), r2(f.low), r2(f.aim), r2(f.spin), r3(f.phase), r2(f.vx || 0), r2(f.vy || 0), r2(f.speed), GAITS.indexOf(f.gait), GUNS.indexOf(f.weapon), GUNS.indexOf(f.special), r2(f.mag[f.weapon] ?? 1), Math.ceil(f.hp), (f.dead ? 1 : 0) | (f.wounds.legR >= R.WOUND ? 2 : 0) | (f.wounds.legL >= R.WOUND ? 4 : 0) | (f.down ? 8 : 0), f.busy ? BUSY.indexOf(f.busy.k) + 1 : 0, r2(f.busy?.t || 0), r2(f.busy?.all || 1), fitNo(f), r2(f.carry), r2(f.lean), r2(f.lx || 0), r2(f.ly || 0)];
const goods = f => ({ mag: { ...f.mag }, sidearm: f.sidearm, main: f.main, special: f.special, extra: [...f.extra], ...Object.fromEntries(R.OWN.map(k => [k, f[k]])), rounds: f.rounds, cells: f.cells, fit: { ...f.fit }, battery: Math.round(f.battery), mines: f.mines, bullets: f.bullets, shells: f.shells, medkits: f.medkits, lures: f.lures, armour: f.armour });
// everything about yourself
const SKIP = new Set(['calm', 'id', 'name', 'color', 'door', 'doorT', 'tall', 'see', 'peek']);
function packMe(f) { const o = {}; for (const k in f) { const v = f[k]; if (SKIP.has(k) || v === undefined) continue; o[k] = k === 'busy' && v ? { ...v, body: v.body ? v.body.id : 0 } : k === 'looting' ? (v ? v.id : 0) : Array.isArray(v) ? [...v] : v && typeof v === 'object' ? { ...v } : v; } return o; }
// ---- something that happened: fighters travel as numbers
const WHO = ['f', 'by', 'from', 'body'];
function packE(e) { const o = {}; for (const k in e) { const v = e[k]; if (k === 'sec' || k === 'l' || v === undefined) continue; o[k] = WHO.includes(k) ? (v ? v.id : 0) : typeof v === 'number' ? r2(v) : v; } if (e.t === 'dead' || e.t === 'back') o.inv = goods(e.f); if (e.t === 'searched') o.inv = goods(e.body); return o; }
const LATER = new Set(['pain', 'die', 'thump', 'take']);      // noises of your own that you cannot foresee
const foreseen = e => e.t === 'fire' ? e.f : e.t === 'noise' && e.by && !LATER.has(e.kind) ? e.by : null;
export function resetLevel(level) { for (const s of level.sectors) { s.floor = s.floor0; if (s.door) s.ceil = s.ceil0; s.mover = null; s.barred = s.barred0; } level.keys?.clear(); level.changed = true; }

// somebody who only watches this round
const idle = () => Object.assign(R.newFighter(0, ''), { dead: true, deadT: 99, late: true });
export class Host {
  constructor(level, nav, net, name, set) { this.level = level; this.nav = nav; this.net = net; this.players = new Map(); this.hunters = 2; this.type = this.kind = 'all'; this.size = 3; this.mins = 2; this.wide = 12; this.teamWins = [0, 0]; this.queue = []; this.fill = []; this.extras = false; this.special = true; this.shoves = false; this.guess = false; this.limbs = true; this.keeps = true; this.style = null; this.crew = null; this.lead = ['', '']; this.captains = []; this.led = false; this.small = false; this.newBot = null; this.round = 0; this.sim = null; this.bots = []; this.map = null; this.land = null; this.onRound = this.onOver = this.onWho = this.onMap = this.onSeen = () => {}; this.watch = null; this.seat(0, name); this.players.get(0).set = R.goodSet(set); }
  seat(id, name) { const base = String(name || 'Guest').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Guest'; let n = base, k = 2; while ([...this.players.values()].some(p => p.name === n)) n = `${base} ${k++}`; this.players.set(id, { id, name: n, set: R.goodSet(), fit: null, side: null, wins: 0, f: null, q: [], ack: 0, idle: 0 }); }
  who() { return [...this.players.values()].map(p => ({ name: p.name, wins: p.wins, alive: !!p.f && !p.f.dead, team: R.sided(this.kind) && p.f ? p.f.team : null })); }
  // the kind of game and the size of the teams count from the next round; another kind starts counting anew
  setType(type, size = this.size) { if (!(type in R.TYPES)) return; this.size = Math.max(2, Math.min(4, size | 0)); if (type !== this.type) { this.type = type; this.teamWins = [0, 0]; for (const p of this.players.values()) p.wins = 0; } this.tellWho(); }
  // a duel with more than two in the room: the winner stays, the loser goes to the end of the line
  line() { this.queue = this.queue.filter(id => this.players.has(id)); for (const id of this.players.keys()) if (!this.queue.includes(id)) this.queue.push(id); return this.queue.map(id => this.players.get(id)); }
  // who is in which team: as they wish, as long as there is room. this.fill: the teams of the computer players, the host's opponents first
  sides(play) {
    const n = Math.min(4, Math.max(this.size, Math.ceil(play.length / 2))), count = [0, 0], T = new Map(), put = (p, t) => { if (count[t] >= n) t = 1 - t; T.set(p, t); count[t]++; };
    for (const p of play) if (p.side !== null) put(p, p.side); for (const p of play) if (p.side === null) put(p, count[0] <= count[1] ? 0 : 1);
    const foe = this.foe = 1 - (T.get(this.players.get(0)) ?? 0); this.fill = []; for (const t of [foe, 1 - foe]) while (count[t] < n) { this.fill.push(t); count[t]++; } return T;
  }
  tellWho() { const list = this.who(); this.net.send({ t: 'who', list, x: this.extras, v: this.special, u: this.shoves, p: this.limbs, k: this.keeps, g: this.type, z: this.size, o: this.mins, d: this.wide, w: this.teamWins }); this.onWho(list); }
  join(id, name) { this.seat(id, name); this.net.sendTo(id, { t: 'welcome', name: this.players.get(id).name }); if (this.sim && !this.sim.mission) this.net.sendTo(id, this.roundFor(this.players.get(id))); this.tellWho(); if (this.sim && this.waiting) this.end = 2; }
  leave(id) { const p = this.players.get(id); if (!p) return; this.players.delete(id); if (p.f) p.f.down = false; if (p.f && !p.f.dead && this.sim) { R.strike(p.f, 'body', 1e4, { blast: true }); p.f.deadT = 0; p.f.busy = null; this.sim.tell({ t: 'dead', f: p.f, by: null, w: 'left', zone: 'body' }); } this.tellWho(); }
  message(id, m) {
    const p = this.players.get(id); if (!p || !m) return; if (m.t === 'pick') { p.set = R.goodSet(m.set); p.fit = R.goodFit(m.fit); p.side = m.side === 0 || m.side === 1 ? m.side : null; p.kits = m.kits && typeof m.kits === 'object' ? m.kits : null; if (this.sim?.mission && !p.f && !(this.end > 0)) this.enter(p); }
    if (m.t === 'c' && Array.isArray(m.l) && m.r === this.round) for (const a of m.l.slice(0, 30)) { const c = openCmd(a); c.n = num(a[9], 0, 1e9); c.see = num(m.see, 0, 1e9); p.q.push(c); if (p.q.length > 60) p.q.shift(); }
  }
  // a mission: who comes later drops in beside somebody who stands (once their choice of weapons is here)
  ready(p) { const f = p.f; if (!(p.kits && unpack(f, p.kits[this.map]))) { R.equip(f, p.set); if (this.extras) R.outfit(f, p.fit); } f.color = 8; f.team = 0; }
  enter(p) {
    const S = this.sim, M = S.mission, o = M.players.find(f => !f.dead) || M.me, [x, y] = beside(S, o.x, o.y); p.f = S.add(p.name, [x, y, o.yaw]); p.q = []; this.ready(p); M.players.push(p.f); const m = { t: 'more', who: [[p.f.id, p.f.name, p.f.color, 0]] };
    for (const q of this.players.values()) if (q.id && q !== p) this.net.sendTo(q.id, m); this.net.sendTo(p.id, this.roundFor(p)); this.tellWho();
  }
  mission() {
    this.kind = this.sim.kind = 'mission'; const S = this.sim, all = [...this.players.values()], at = startsOf(this.level); all.forEach((p, i) => { const s = at[i] || [...beside(S, at[0][0], at[0][1]), at[0][2]]; p.f = S.add(p.name, s); p.q = []; p.ack = 0; p.idle = 0; this.ready(p); });
    const M = new Mission(S, all.map(p => p.f), guardsFor(this.level.guards || 7, all.length)); M.room = true; this.bots = M.bots; this.waiting = false; this.hold = false; for (const p of all) if (p.id) this.net.sendTo(p.id, this.roundFor(p)); this.onRound(S, this.players.get(0).f, this.round); this.onWho(this.who());
  }
  roundFor(p) { return { t: 'round', n: this.round, m: this.map, g: this.kind, who: this.sim.fighters.map(f => [f.id, f.name, f.color, f.team]), you: p.f ? p.f.id : 0, q: this.sim.mission?.state(), h: this.sim.hill ? [r2(this.sim.hill.x), r2(this.sim.hill.y), r2(this.sim.hill.z), this.sim.hill.goal, this.sim.hill.r, this.sim.hill.state()] : undefined, list: this.who(), sec: this.level.sectors.filter(s => s.floor !== s.floor0 || s.ceil !== s.ceil0).map(s => [s.i, r2(s.floor), r2(s.ceil)]) }; }
  // (land: the map chosen for the next round, already loaded: { id, wad, level, nav })
  start() {
    if (this.land) { this.map = this.land.id; this.level = this.land.level; this.nav = this.land.nav; this.onMap(this.land); this.land = null; } resetLevel(this.level); this.round++; this.end = 0; this.over = false; this.n = 0; this.ev = []; this.bots = []; this.captains = []; this.watch = null; this.known = new Map(); const S = this.sim = new Sim(this.level, this.nav); S.special = this.special; S.guess = this.guess; S.shoves = this.shoves; S.limbs = this.limbs; S.keeps = this.keeps; S.past = []; S.on(e => { if (e.t !== 'loaded' && !e.sec) this.ev.push([packE(e), foreseen(e)]); }); if (this.level.mission) { this.mission(); return; } let color = 0;
    // who takes part, in which team, and how many computer players come in
    this.kind = this.type; S.kind = this.kind; const T = R.sided(this.kind), all = [...this.players.values()], play = this.kind === 'duel' ? this.line().slice(0, 2) : all, sides = T ? this.sides(play) : null, hill = this.kind === 'hill' ? S.hill = new Hill(this.level, this.nav, Hill.choose(this.level, this.nav, this.wide * 16, this.lastHill), this.mins * 60, this.wide * 16) : null, spots = hill ? hill.bases(S) : T ? S.teamStarts() : null, free = SEATS - all.length;
    for (const p of all) { p.f = null; p.q = []; p.ack = 0; p.idle = 0; }
    this.bases = hill ? spots.map(l => [...l]) : null; this.lastHill = hill && { x: hill.x, y: hill.y };
    const place = t => T ? spots[t].shift() || S.farStart() : S.farStart(), dress = (f, t) => { f.team = t; f.color = T ? 8 + t : color++; return f; };
    for (const p of play) { const t = T ? sides.get(p) : null; p.f = dress(R.equip(S.add(p.name, place(t)), p.set), t); if (this.extras) R.outfit(p.f, p.fit); p.fitKey = null; }
    const bots = T ? this.fill : Array(this.kind === 'duel' ? Math.max(0, 2 - play.length) : Math.min(this.hunters, free)).fill(null);
    // what the robots know of each person's habits: the host's from their own notebook, a guest's from the rounds in this room (only while the host's switch is on)
    const own = this.book?.(), lore = new Map(); if (own) for (const p of play) { const B = p.id ? p.book : own, T = B?.ideas(this.map); if (T && S.hill) { delete T.wait; delete T.refuge; } if (T && Object.keys(T).length) lore.set(p.f, T); }
    const nth = [0, 0]; bots.forEach((t, k) => { const i = k + 1, c = member(this.crew, !T ? k : t === this.foe ? nth[t]++ : OWN + nth[t]++, this.style), led = this.led && i === 1, n = led ? this.kit?.() : null, st = n ? n.style : c.style, f = dress(R.equip(S.add((led || this.small ? (led ? 'Qwen' : 'Small eyes') + (st ? ` the ${STYLES[st].name}` : '') : c.name) + ' ' + i, place(t)), n ? n.kit.set : setFor(st)), t); if (this.extras) R.outfit(f, n ? n.kit.fit : st ? STYLES[st].fit : R.anyFit()); this.bots.push(new Bot(S, f, { ...c.skill, style: st, led, small: this.small && !led, lore, rivals: bots.length })); if (n) this.bots.at(-1).scheme = n.kit.plan; });
    // the captains: lead[0] for the host's opponents, lead[1] for the host's own side; two computer players at least, or one beside a person
    if (T) goodLead(this.lead).forEach((kind, i) => { const l = this.bots.filter(b => !b.led && (b.f.team === this.foe) === !i); if (kind && l.length && (l.length > 1 || S.fighters.some(f => f.team === l[0].f.team && f !== l[0].f))) this.captains.push(new Captain(S, l, { kind, net: NETS[kind] || null, firm: 3 })); });
    this.watch = new Watcher(S, [...this.players.values()].map(p => p.f).filter(Boolean));
    this.waiting = S.fighters.length < 2; for (const p of this.players.values()) if (p.id) this.net.sendTo(p.id, this.roundFor(p)); this.late = 0; this.onRound(S, this.players.get(0).f || idle(), this.round); this.onWho(this.who());
  }
  tick(c) {
    const S = this.sim; if (!S) return; const cmds = new Map(); for (const c of this.captains) c.tick(STEP); this.watch?.tick(STEP, this.bots); for (const b of this.bots) if (!b.f.dead) cmds.set(b.f, b.think(STEP));
    for (const p of this.players.values()) {
      if (!p.f) continue; if (!p.id) { cmds.set(p.f, c); continue; }
      // one step for each command that came; a guest who falls silent stands still, one who lags catches up
      const k = p.q.length, l = p.q.splice(0, k > 12 ? 3 : k > 5 ? 2 : 1); if (l.length) { p.idle = 0; p.ack = l[l.length - 1].n; for (const q of l) if (q.see) p.f.see = q.see; } else if ((p.idle += STEP) > 0.4) l.push({ yaw: p.f.yaw, pitch: p.f.pitch }); cmds.set(p.f, l);
    }
    S.step(STEP, cmds); if (S.hill && !(this.end > 0)) { S.hill.tick(STEP, S); this.again(); this.refits(); } this.judge(); if (++this.n % SEND === 0) this.tell();
  }
  // King of the hill: somebody has chosen other attachments for the guns: they go on at once, which takes a moment (on the body itself: when one is back)
  refits() {
    for (const p of this.players.values()) {
      const f = p.f; if (!f || f.dead) { p.fitKey = null; continue; } if (!this.extras) { p.fitKey = ''; continue; } const k = JSON.stringify(R.GUNFITS.map(s => p.fit?.[s] ?? null)); if (p.fitKey === null || p.fitKey === undefined) { p.fitKey = k; continue; }
      if (k !== p.wantKey) { p.wantKey = k; p.wantT = this.sim.t; } if (k === p.fitKey || f.busy || f.looting || this.sim.t - p.wantT < 0.35) continue;       // (who taps through a list: only the last one counts)
      p.fitKey = k; const t = R.REFIT * R.slow(f); f.busy = { k: 'fit', to: { ...p.fit }, t, all: t }; this.sim.noise(f.x, f.y, f.z, R.LOUD.search, 'search', f);
    }
  }
  // King of the hill: who has fallen comes back near the own side, with what they chose
  again() {
    const S = this.sim; for (const f of S.fighters) if (f.dead && f.deadT > HILL.back) { const b = this.bots.find(b => b.f === f), p = [...this.players.values()].find(p => p.f === f); if (!b && !p) continue; revive(S, f, backAt(S, f.team, this.bases), b ? (b.led ? { sidearm: f.sidearm, main: f.main, special: f.special } : setFor(b.style)) : p.set, this.extras ? (b ? (b.style ? STYLES[b.style].fit : R.anyFit()) : p.fit) : null); if (p) { p.q = []; } b?.anew(); for (const o of this.bots) if (o !== b) o.forget(f); for (const c of this.captains) c.know.delete(f); }
  }
  judge() {
    if (this.end > 0) { if ((this.end -= STEP) <= 0) { if (this.hold) this.end = 0.2; else this.start(); } return; }       // (hold: the next mission is still being loaded)
    if (this.sim.mission) { const M = this.sim.mission, won = M.done; if (!won && [...this.players.values()].some(p => p.f && !p.f.dead)) return; const m = { t: 'over', mission: true, won, name: '', id: 0, list: this.who() }; this.end = REST; this.tell(); this.net.send(m); this.onOver(m); this.pages(); return; } if (this.waiting) return; const alive = this.sim.fighters.filter(f => !f.dead), people = [...this.players.values()].filter(p => p.f && !p.f.dead);
    if (this.sim.hill) {
      const H = this.sim.hill, t = H.won(this.sim.t); if (t === undefined) return; if (t !== null) { this.teamWins[t]++; for (const p of this.players.values()) if (p.f?.team === t) p.wins++; } const m = { t: 'over', name: t === null ? '' : 'Team ' + R.TEAMS[t], id: 0, team: t, w: this.teamWins, h: H.time.map(v => Math.round(v)), list: this.who() }; this.end = REST; this.net.send(m); this.onOver(m); this.pages(); return;
    }
    if (this.kind === 'team') {
      // the round ends with one team; when no person is left, the computer players may finish it, but not for ever: then the larger team wins
      const n = [0, 1].map(t => alive.filter(f => f.team === t).length); if (n[0] && n[1] && (people.length || (this.late += STEP) < 40)) return; const t = n[0] > n[1] ? 0 : n[1] > n[0] ? 1 : null; if (t !== null) { this.teamWins[t]++; for (const p of this.players.values()) if (p.f?.team === t) p.wins++; }
      const m = { t: 'over', name: t === null ? '' : 'Team ' + R.TEAMS[t], id: 0, team: t, w: this.teamWins, list: this.who() }; this.end = REST; this.net.send(m); this.onOver(m); this.pages(); return;
    }
    if (alive.length > 1 && people.length) return; const w = alive.length === 1 ? people[0] : null; if (w) w.wins++; const m = { t: 'over', name: w ? w.name : alive.length ? (this.kind === 'duel' ? alive[0].name : 'The computer') : '', id: w ? w.f.id : 0, list: this.who() };
    if (this.kind === 'duel') for (const p of this.line().slice(0, 2)) if (p !== w && p.f) { this.queue = this.queue.filter(id => id !== p.id); this.queue.push(p.id); } this.end = REST; this.net.send(m); this.onOver(m); this.pages();
  }
  // what the computer's hunters have seen of each person goes to that person, for their own notebook (habits.js)
  pages() { if (!this.watch) return; for (const p of this.players.values()) { let l = this.watch.take(p.f); if (this.sim.hill) l = l.filter(o => !['wait', 'refuge', 'meet'].includes(o.k)); /* (where one stands on a hill is no habit) */ if (!l.length) continue; if (p.id) { (p.book ||= new Notebook(p.name)).learn(l, this.map); this.net.sendTo(p.id, { t: 'seen', l }); } else this.onSeen(l); } }
  tell() {
    const S = this.sim, sec = []; for (const s of this.level.sectors) { const k = this.known.get(s.i) || [s.floor0, s.ceil0]; if (k[0] !== s.floor || k[1] !== s.ceil) { this.known.set(s.i, [s.floor, s.ceil]); sec.push([s.i, r2(s.floor), r2(s.ceil)]); } }
    const all = { t: 's', r: this.round, T: S.t, q: S.mission?.state(), h: S.hill?.state(), f: S.fighters.map(packF), sec, lures: S.lures.map(o => [o.id, r2(o.x), r2(o.y), r2(o.z), o.rest ? 1 : 0, r2(o.t), o.kind === 'mine' ? 2 : o.kind ? 1 : 0, o.by?.id || 0, ...(o.n || []).map(v => Math.round(v * 1000) / 1000)]), bolts: S.bolts.map(b => [b.id, b.kind === 'rocket' ? 1 : 0, r2(b.x), r2(b.y), r2(b.z), r2(b.vx), r2(b.vy), r2(b.vz), b.by?.id || 0]) };
    for (const p of this.players.values()) if (p.id) { const f = p.f, m = { ...all, n: p.ack, ev: this.ev.filter(e => !f || e[1] !== f).map(e => e[0]) }; if (f) { m.me = packMe(f); if (f.looting) m.inv = [f.looting.id, goods(f.looting)]; } this.net.sendTo(p.id, m); } this.ev = [];
  }
}

export class Guest {
  constructor(level, nav, net) { this.level = level; this.nav = nav; this.net = net; this.sim = null; this.me = null; this.round = 0; this.onRound = this.onOver = this.onWho = this.onGoods = this.onMap = this.onSeen = this.onLost = () => {}; this.map = null; this.wait = null; this.fetch = null; this.off = [0, 0, 0]; this.slip = 0; }
  // another map than mine: it is fetched first, what comes meanwhile waits (the news of the round do not have to)
  message(m) {
    if (this.wait) { if (m.t !== 's') this.wait.push(m); return; }
    if (m.t === 'round' && m.m && m.m !== this.map && this.fetch) { const w = this.wait = [m]; this.ready = false; this.sim = null; const go = () => { this.wait = null; for (const q of w) this.message(q); }; this.fetch(m.m).then(l => { this.map = l.id; this.level = l.level; this.nav = l.nav; this.onMap(l); go(); }, () => { this.map = m.m; this.wait = null; this.onLost(); }); return; }
    if (m.t === 'who') { this.extras = !!m.x; this.special = m.v !== false; this.shoves = !!m.u; this.limbs = m.p !== false; this.keeps = m.k !== false; this.type = m.g || 'all'; this.size = m.z || 3; this.mins = m.o || 2; this.wide = m.d || 12; this.teamWins = m.w || [0, 0]; if (this.sim) { this.sim.special = this.special; this.sim.limbs = this.limbs; } this.onWho(m.list); } if (m.t === 'over') { if (m.w) this.teamWins = m.w; this.onOver(m); this.onWho(m.list); } if (m.t === 'seen' && Array.isArray(m.l)) this.onSeen(m.l.slice(0, 60)); if (m.t === 'more' && this.sim) for (const w of m.who) if (!this.by.has(w[0])) this.newcomer(w); if (m.t === 'round') this.begin(m); if (m.t === 's' && this.sim && m.r === this.round) this.news(m);
  }
  newcomer([id, name, color, team]) { const f = R.newFighter(id, name); f.color = color; if (color === R.GIANT.color) R.giant(f); f.team = team ?? null; f.vx = f.vy = 0; this.sim.fighters.push(f); this.by.set(id, f); return f; }
  begin(m) {
    resetLevel(this.level); this.round = m.n; const S = this.sim = new Sim(this.level, this.nav); S.guest = true; S.special = this.special !== false; S.limbs = this.limbs !== false; S.kind = this.kind = m.g || 'all'; this.level.on = null; this.by = new Map(); for (const w of m.who) this.newcomer(w); if (m.q && this.level.mission) new Mission(S, [], 0, true).apply(m.q); if (Array.isArray(m.h)) { S.hill = new Hill(this.level, this.nav, m.h.slice(0, 3), +m.h[3] || 120, +m.h[4] || 192); S.hill.apply(m.h[5]); }
    if (S.mission) S.mission.me = this.by.get(m.you);
    this.goal = new Map(); for (const [i, a, b] of m.sec) { const s = this.level.sectors[i]; s.floor = a; s.ceil = b; } this.snaps = []; this.clock = null; this.seq = 0; this.pending = []; this.out = []; this.off = [0, 0, 0]; this.ready = false; this.quiet = 0;
    this.me = this.by.get(m.you) || idle(); this.held = m;
  }
  goods(id, g) { const f = this.by.get(id); if (f && f !== this.me && g) Object.assign(f, g); return f; }
  news(m) {
    this.quiet = 0; this.snaps.push({ T: m.T, f: new Map(m.f.map(a => [a[0], a])) }); if (this.snaps.length > 30) this.snaps.shift(); if (this.clock === null || Math.abs(m.T - this.clock) > 0.6) this.clock = m.T; else this.clock += (m.T - this.clock) * 0.08; const S = this.sim, me = this.me;
    for (const [i, a, b] of m.sec) this.goal.set(i, [a, b]); let fresh = false; if (m.inv) { const o = this.by.get(m.inv[0]); fresh = !!o && JSON.stringify(goods(o)) !== JSON.stringify(m.inv[1]); this.goods(...m.inv); }
    S.mission?.apply(m.q); S.hill?.apply(m.h); if (m.me) this.correct(m); if (!this.ready) { this.show(0); this.ready = true; this.onRound(S, me, this.round, this.held.list); }
    S.lures = m.lures.map(([id, x, y, z, rest, t, k, by, ...n]) => ({ id, x, y, z, n: n.length === 3 ? n : [0, 0, 1], rest: !!rest, t, kind: [undefined, 'grenade', 'mine'][k | 0], by: this.by.get(by) })); const old = new Map(S.bolts.map(b => [b.id, b])); S.bolts = m.bolts.map(([id, k, x, y, z, vx, vy, vz, by]) => ({ id, kind: k ? 'rocket' : 'plasma', x, y, z, vx, vy, vz, yaw: Math.atan2(vy, vx), t: old.get(id)?.t || 0, smoke: old.get(id)?.smoke, by: this.by.get(by) }));
    for (const e of m.ev) { for (const k of WHO) if (k in e) e[k] = this.by.get(e[k]) || null; if (e.inv) this.goods((e.t === 'dead' || e.t === 'back' ? e.f : e.body)?.id, e.inv); if (e.t === 'blood') S.stain(e.x, e.y, e.z, e.r); if (e.t === 'hit' && e.f && e.f !== me) { e.f.pain = 0.25; e.f.hitFrom = e.by ? Math.atan2(e.by.y - e.f.y, e.by.x - e.f.x) : null; } if (e.t === 'fire' && e.f && !R.fitted(e.f, 'silencer', e.w)) e.f.flash = 0.12; if (e.t === 'dead' && e.f && !e.f.dead) { e.f.dead = true; e.f.deadT = 0; e.f.busy = null; } if ((e.t === 'up' || e.t === 'back') && e.f) { e.f.dead = e.f.down = false; e.f.deadT = 0; e.f.upT = this.clock; } for (const fn of S.listeners) fn(e); }
    if (fresh) this.onGoods(me.looting);
  }
  // the host's word on me, then everything I did since then once more on top of it; a small difference is smoothed away
  correct(m) {
    const me = this.me, S = this.sim, x = me.x, y = me.y, z = me.z, s = m.me; if (s.busy) s.busy.body = this.by.get(s.busy.body); s.looting = this.by.get(s.looting) || null; Object.assign(me, s); this.pending = this.pending.filter(c => c.n > m.n); if (!me.dead) { S.silent = true; for (const c of this.pending) S.move(me, c, STEP); S.silent = false; } if (!this.ready) return;
    const d = [x - me.x, y - me.y, z - me.z], l = Math.hypot(d[0], d[1]); this.slip = l; if (l < 110 && Math.abs(d[2]) < 40) for (let i = 0; i < 2; i++) this.off[i] = Math.max(-110, Math.min(110, this.off[i] + d[i])); else this.off = [0, 0, 0];
  }
  tick(c) {
    const S = this.sim, me = this.me; if (!S || !this.ready) return; S.t += STEP; this.quiet += STEP; for (const [i, [a, b]] of this.goal) { const s = this.level.sectors[i], n = (v, t) => Math.abs(t - v) < 0.4 ? t : v + (t - v) * 0.35; s.floor = n(s.floor, a); s.ceil = n(s.ceil, b); this.level.changed = true; if (s.floor === a && s.ceil === b) this.goal.delete(i); }
    if (me.dead) { me.deadT += STEP; if (!me.late) S.fall(me, STEP); return; } const a = packCmd(c), q = openCmd(a); q.n = a[9] = ++this.seq; S.move(me, q, STEP); this.pending.push(q); if (this.pending.length > 180) this.pending.shift(); this.out.push(a); if (this.out.length >= 2) { this.net.send({ t: 'c', r: this.round, see: r3((this.clock || 0) - BEHIND), l: this.out }); this.out = []; }
  }
  // the others, a tenth of a second ago: between two reports
  show(dt) {
    if (this.clock == null || !this.sim) return; this.clock += dt; const T = this.clock - BEHIND, L = this.snaps; let i = L.length - 1; while (i > 0 && L[i - 1].T >= T) i--; const B = L[i], A = L[i - 1] || B, k = B.T > A.T ? Math.max(0, Math.min(1, (T - A.T) / (B.T - A.T))) : 1; for (let j = 0; j < 3; j++) this.off[j] *= Math.exp(-dt * 12);
    for (const [id, b] of B.f) {
      const f = this.by.get(id); if (!f || f === this.me) continue; const a = A.f.get(id) || b, far = Math.hypot(a[1] - b[1], a[2] - b[2]) > 90, q = far ? 1 : k, m = j => a[j] + (b[j] - a[j]) * q; f.x = m(1); f.y = m(2); f.z = m(3); f.yaw = a[4] + Math.atan2(Math.sin(b[4] - a[4]), Math.cos(b[4] - a[4])) * q; f.pitch = m(5); f.low = m(6); f.aim = m(7); f.spin = m(8); f.phase = (a[9] + ((b[9] - a[9] + 1.5) % 1 - 0.5) * q + 1) % 1; f.vx = b[10]; f.vy = b[11]; f.speed = b[12]; f.gait = GAITS[b[13]]; f.weapon = GUNS[b[14]]; f.special = GUNS[b[15]] || null; f.hp = b[17]; if (!f.dead) f.mag[f.weapon] = b[16]; f.wounds.legR = b[18] & 2 ? 99 : 0; f.wounds.legL = b[18] & 4 ? 99 : 0;
      const n = b[22] | 0; R.FITPLACES.forEach((p, i) => { f.fit[p] = R.SLOTS[p][(n >> 3 * i & 7) - 1] || null; }); f.night = !!(n >> 15 & 1); f.sight = !!(n >> 16 & 1); f.cold = !!(n >> 17 & 1); f.carry = b[23] || 0; f.lean = (a[24] || 0) + ((b[24] || 0) - (a[24] || 0)) * q; if (b[24] > 0.02) { f.lx = b[25] || 0; f.ly = b[26] || 0; }
      f.busy = b[19] ? { k: BUSY[b[19] - 1], t: b[20], all: b[21] } : null; for (const t of ['flash', 'pain']) f[t] = Math.max(0, f[t] - dt); f.down = !!(b[18] & 8); if (b[18] & 1 && !f.dead && !(this.clock - f.upT < 0.5)) { f.dead = true; f.deadT = 9; } else if (f.dead && !(b[18] & 1) && f.deadT > 0.6) { f.dead = false; f.deadT = 0; } else if (f.dead) f.deadT += dt;
    }
    for (const b of this.sim.bolts) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; }
  }
}
