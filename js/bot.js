// A hunter played by the computer. It knows only what it sees and hears: light, noise and walls count for it as for you.
import * as R from './rules.js';
import { TALL } from './level.js'; import { Nav } from './nav.js';
import { bent, eyeAt, eyeOf, tallOf, wrap } from './sim.js';
import { Recoil } from './recoil.js'; import { STYLES } from './mind.js'; import { ambush, lob, sites, arc, work } from './tactics.js'; import { Guess } from './guess.js'; import { Hunch } from './hunch.js'; import { task, tuneOf } from './hill.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = () => Math.random() - Math.random();
export const SKILL = { react: 0.42, turn: 4.2, aim: 0.075, ears: 1, eyes: 1 };

// how well each gun suits a distance: [up to here, 0..1]
const SUITS = { pistol: [[260, 0.5], [450, 0.4], [1e9, 0.25]], revolver: [[130, 0.45], [1e9, 0.7]], shotgun: [[210, 1], [300, 0.75], [380, 0.35], [1e9, 0.1]], double: [[130, 1], [190, 0.9], [300, 0.35], [1e9, 0.06]], smg: [[90, 0.7], [330, 0.9], [450, 0.55], [1e9, 0.35]], rifle: [[150, 0.65], [1e9, 0.85]], plasma: [[130, 0.6], [600, 0.85], [1e9, 0.4]],
  launcher: [[230, 0], [620, 0.86], [1e9, 0.02]], sniper: [[260, 0.05], [1e9, 0.95]], rocket: [[240, 0], [900, 0.9], [1e9, 0.2]], chain: [[130, 0.6], [400, 0.85], [650, 0.5], [1e9, 0.25]], saw: [[110, 0.95], [1e9, 0.03]] };
export class Bot {
  constructor(sim, f, skill = {}) {
    this.sim = sim; this.f = f; this.k = { ...SKILL, ...skill }; this.state = 'patrol'; this.t = 0; this.wait = 1; this.path = null; this.aware = new Map(); this.foe = null; this.last = null; this.look = f.yaw; this.pitch = 0; this.sense = 0; this.locked = 0; this.err = [0, 0]; this.errT = 0; this.stuck = 0; this.press = 0;
    this.style = skill.style || null; this.way = STYLES[this.style] || null; this.led = !!skill.led; this.small = !!skill.small; if (this.small) this.sightWish = 'alert'; /* (small: with the small eyes, sight.js) */ this.log = []; this.did = []; this.knows = new Set(); this.order = null; this.stance = null; this.flee = -1; this.thought = ''; this.eyed = false; this.spotted = new Set(); this.diary = []; this.holding = false; this.cue = false; this.gunWish = 'any';       // (style, and orders from Qwen: mind.js)
    this.memo = []; this.mined = []; this.job = null; this.tilt = null;       // (where it noticed others, what it has mined, the throw it is working on: tactics.js)
    this.hunch = skill.lore?.size && !this.led ? new Hunch(this, skill.lore, skill.rivals) : null;       // (what it makes of a person's habits: hunch.js)
    this.recoil = new Recoil(); this.off = [0, 0]; this.ear = e => { if (e.t === 'fire' && e.f === f) this.recoil.shot(R.recoil(f, e.w)); this.hears(e); }; sim.on(this.ear);
  }
  hears(e) {
    const f = this.f, S = this.sim; if (f.dead || this.asleep) return;
    if (e.t === 'bell') { const o = e.who.filter(w => w.id !== f.id && !R.mates(f, S.fighters.find(o => o.id === w.id))).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0]; if (o && this.state !== 'fight') this.check(o.x, o.y, 2, o.z); return; }
    if (e.t === 'hit' && e.f === f && e.by) { this.last = { x: e.by.x + rnd() * 80, y: e.by.y + rnd() * 80, z: e.by.z, t: S.t }; this.spotted.add(e.by); if (this.led) this.aware.set(e.by, 1.4); /* (the flash gives them away) */ this.holding = false; this.stance = this.stance === 'wait' ? null : this.stance; this.fresh = true; this.stirT = S.t; this.note(`hit ${Math.abs(wrap(Math.atan2(e.by.y - f.y, e.by.x - f.x) - f.yaw)) > 1.6 ? 'from behind' : 'from the front'} with the ${R.called(e.w).toLowerCase()}, ${Math.round(Math.hypot(e.by.x - f.x, e.by.y - f.y) / 32)} m away`); if (!this.foe) { this.look = Math.atan2(e.by.y - f.y, e.by.x - f.x); this.go('search'); } return; }
    if (e.t !== 'noise' || e.from === f) return;
    // its own team: steps and doors mean nothing, but a shot or a cry does: it comes to help
    if ((R.mates(f, e.from) || R.mates(f, e.by)) && e.loud < 1500 && !['pain', 'die'].includes(e.kind)) return;
    if (Math.hypot(e.x - f.x, e.y - f.y) > e.loud) return;
    const h = S.nav.hear(e.x, e.y, f.x, f.y, Nav.far(e.loud), e.z, f.z); const reach = e.loud * this.k.ears * (0.85 + Math.random() * 0.25) * (f.gait === 'run' ? 0.6 : 1) * (f.daze ? 0.5 : 1); if (!h || h.d > Math.min(reach, Math.max(600, e.loud))) return;
    if (e.kind === 'lift' && S.level.sectorAt(e.x, e.y, e.z).by === f) return;       // (it has walked over the line that starts this lift)
    if (!e.by && (e.kind === 'open' || e.kind === 'close' || e.kind === 'lift') && this.mine > S.t - (e.kind === 'lift' ? 16 : 7) && (e.kind !== 'lift' || h.d < 500)) return;       // its own door or lift
    const near = 1 - h.d / reach, err = 30 + h.d * 0.18; if (this.state === 'fight') return;
    this.log.push({ kind: e.kind, x: e.x + rnd() * err, y: e.y + rnd() * err, z: e.z, t: S.t, who: !!(e.from || e.by) && !R.mates(f, e.from) && !R.mates(f, e.by) }); if (this.log.length > 8) this.log.shift();       // (who: somebody else's, worth a report to the captain)
    if (e.kind !== 'lift' && e.kind !== 'lure') this.recall(e.x + rnd() * err, e.y + rnd() * err);
    if (this.led && S.t > (this.wrote || 0)) { this.wrote = S.t + 4; this.note(`heard ${R.WEAPONS[e.kind] ? 'a shot' : e.kind === 'step' ? (e.loud > 800 ? 'running steps' : 'steps') : e.kind === 'lure' ? 'a rattle' : e.kind} ${Math.round(h.d / 32)} m away`); }
    const keen = e.loud >= 1500 || ['pain', 'die', 'breath'].includes(e.kind) ? 2 : near > 0.25 ? 1 : 0.5;
    if (this.state === 'check' && this.keen > keen && this.sim.t - this.heardAt < 4) return;
    if (h.d < 260) this.glance = { a: Math.atan2(h.y - f.y, h.x - f.x), t: 1.2 };
    if (this.duty && h.d > 300 && Math.random() > 0.2) return;
    // the hill comes first: who stands on it turns that way and stays; on the way there only what is close by, or near the hill, counts
    if (S.hill) { if (S.hill.has(f)) { if (h.d < 900) { this.glance = { a: Math.atan2(h.y - f.y, h.x - f.x), t: 1.5 + Math.random() }; } return; } if ((h.d > 220 && Math.hypot(e.x - S.hill.x, e.y - S.hill.y) > S.hill.r + 250) || Math.random() > tuneOf(S.hill, f.team).ears) return; }       // (busy with a job: only what is close matters)
    // (not every kind of hunter runs after every noise; one with orders follows them unless it is close)
    if (this.way && Math.random() > (this.order ? (h.d < 350 ? 0.7 : 0.15) : this.way.chase)) return;
    this.check(e.x + rnd() * err, e.y + rnd() * err, keen, e.z);
  }
  check(x, y, keen, z) { this.keen = keen; this.heardAt = this.sim.t; this.goal = { x, y, z }; if (this.state !== 'check') { this.go('check'); this.wait = 0.35 + Math.random() * 0.5; } else this.path = null; }
  // it has fallen and is back (hill.js): a clear head; and what it knew of somebody who is back elsewhere is worth nothing
  anew() { this.go('patrol'); Object.assign(this, { wait: 0.5, foe: null, last: null, look: this.f.yaw, pitch: 0, locked: 0, holding: false, stance: null, order: null, lurk: false, rob: null, job: null, tilt: null, trap: null, glance: null, peek: null, toss: false, goal: null, cutTo: null, mindful: null, flee: -1, log: [], memo: [], off: [0, 0], duty: null, deal: null, role: null, base: undefined, spot: null }); this.aware.clear(); this.spotted.clear(); }
  forget(o) { this.aware.delete(o); this.spotted.delete(o); this.knows.delete(o); if (this.foe === o) this.foe = null; if (this.last?.o === o) this.last = null; if (this.rob === o) this.rob = null; }
  recall(x, y) { const m = this.memo.at(-1); if (m && this.sim.t - m.t < 2) return; this.memo.push({ x, y, t: this.sim.t }); if (this.memo.length > 14) this.memo.shift(); }
  note(t) { this.diary.push(`${Math.round(this.sim.t)} s: ${t}`); if (this.diary.length > 60) this.diary.shift(); }
  // what Qwen has seen in the picture: a: { robot, x, fight }; pic: who really stood where in it; t: when it was taken
  saw(a, pic, t) {
    if (!a.robot || !pic) { if (this.foe && this.holding) this.holding = this.sim.t - this.heldAt < 6; return; }
    const near = pic.people.map(p => ({ ...p, off: Math.abs(p.x - a.x) })).filter(p => !p.o.dead && p.off < 90).sort((p, q) => p.off - q.off)[0];
    // nobody there: a shadow. It looks that way, no more
    if (!near) { this.glance = { a: pic.yaw - Math.atan((a.x / 500 - 1) * pic.wide), t: 1 }; return; }
    const o = near.o, fresh = !this.spotted.has(o); this.stirT = this.sim.t; this.spotted.add(o); this.aware.set(o, Math.max(1.25, this.aware.get(o) || 0)); if (!this.foe) this.last = { x: near.wx, y: near.wy, z: o.z, t, o };
    if (fresh) this.note(`you saw the opponent ${Math.round(near.d / 32)} m away, ${o.gait === 'run' ? 'running' : o.low > 0.5 ? 'crouched' : o.speed > 8 ? 'walking' : 'standing still'}, in ${near.light < 100 ? 'the dark' : near.light < 165 ? 'dim light' : 'bright light'}; you chose: ${a.fight}`);
    this.react(a.fight);
  }
  react(how) {
    const f = this.f, o = this.last?.o; this.stance = how; if (how === 'wait') { if (!this.holding) this.heldAt = this.sim.t; this.holding = true; return; } this.holding = false;
    if (how === 'flee' && o) { const p = [...this.sim.nav.spots || []].map(p => ({ ...p, k: Math.hypot(p.x - o.x, p.y - o.y) - 0.7 * Math.hypot(p.x - f.x, p.y - f.y) })).sort((a, b) => b.k - a.k)[0]; if (p && this.sim.t > (this.fled ?? -99) + 8) { this.fled = this.sim.t; this.run(p); } }
  }
  // an order from Qwen: { do, place, fight, why }, and where that place is
  obey(o, p) {
    this.stance = o.fight; this.thought = o.why; this.gunWish = o.gun || 'any'; this.also = o.also === 'none' ? null : o.also; this.alsoT = this.sim.t; if (o.sight) this.sightWish = o.sight; if (o.do !== 'keep') { this.did.push(`${o.do} ${o.place}`); this.note(`${o.do} ${o.place}: ${o.why}`); if (this.did.length > 4) this.did.shift(); } if (this.state === 'fight') { if (this.foe) this.react(o.fight); return; }
    if (S0(this) || (o.do === 'keep' && (this.path || this.lurk || this.state !== 'patrol'))) return; if (o.do === 'keep') o = { ...o, do: 'sneak' };
    if (o.do === 'stay' && Math.hypot(p.x - this.f.x, p.y - this.f.y) > 130) o = { ...o, do: 'hide' };       // (to stay at a place it has not reached yet: it goes there first)
    if (o.do === 'lure' && this.f.lures > 0) this.toss = true; const same = this.order && this.order.do === o.do && Math.hypot(this.order.x - p.x, this.order.y - p.y) < 80 && (this.path || this.lurk); this.order = { do: o.do, x: p.x, y: p.y, body: p.body }; if (same) return;
    this.go('patrol'); this.last = this.foe ? this.last : null; this.lurk = false; if (o.do === 'stay') { this.lurk = true; this.wait = 9; this.base = this.look; }
  }
  // a job from the captain of its side (captain.js). In a fight it only changes how it fights
  assign(job, how, p, stance, face) {
    this.stance = stance; this.face = face || null; if (job === 'fallback') { if (this.sim.t > (this.fled ?? -99) + 6) { this.fled = this.sim.t; this.run(p); } return; } if (this.state === 'fight' || S0(this) || this.sim.t < this.flee) return;
    if (this.state !== 'patrol' && this.last && this.sim.t - this.last.t < 3) return;       // (still on somebody's heels itself)
    this.go('patrol'); this.lurk = false; this.order = { do: how, x: p.x, y: p.y, z: p.z, round: ['flank', 'strike', 'guard'].includes(job) && face ? face : null };       // (round: a wide way about the one reported)
  }
  // away from a fight, back turned, for a few seconds
  run(p) { this.flee = this.sim.t + 3.5; this.order = { do: 'run', x: p.x, y: p.y, z: p.z }; this.foe = null; this.go('patrol'); }
  go(s) { this.state = s; this.t = 0; this.path = null; this.wait = 0; this.sweep = 0; }

  // what it sees, ten times a second
  eyes(dt) {
    const S = this.sim, f = this.f, E = eyeAt(f), me = { x: E.x, y: E.y, z: eyeOf(f) }, heat = R.warm(f), tube = f.aim > 0.8 && !!f.fit.sight && !!R.glass(f); let best = null;       // (through a round glass one sees little beside it, like people)
    for (const o of S.fighters) {
      if (o === f || o.dead || R.mates(f, o)) continue; let v = this.aware.get(o) || 0; const dx = o.x - f.x, dy = o.y - f.y, d = Math.hypot(dx, dy), off = Math.abs(wrap(Math.atan2(dy, dx) - f.yaw)), t = tallOf(o);
      const field = off < 0.6 ? 1 : off < 1.05 ? (this.post ? 0.5 : 0.75) : d < 80 && off < 1.8 ? 0.6 : 0; let sees = false;
      if (field && d < 1800) { const mid = S.level.sees(me, S.mark(o, 'body', 0.6)); sees = mid || S.level.sees(me, S.mark(o, 'head', 0.92)); if (sees) this.part = mid ? 0.62 : 0.92; }
      // the small eyes: what the picture has shown fades within a second, nothing else counts
      if (this.small && this.eyed) v -= dt * 0.35; else if (sees) { const s = R.shown(o, Math.max(S.lightAt(o), f.night ? 170 : 0, heat && off < 0.35 ? 230 : 0), f) * (tube && off > 0.35 ? 0.3 : 1) * (R.dizzy(f, off) > 1 ? 0.35 : 1) * (f.night && S.lightAt(f) > 175 ? 0.4 : 1); v += dt * R.notice(s, d, !!this.post) * this.k.eyes * field * (this.state === 'patrol' && S.t > (this.warned ?? -1) ? 1 : 1.7) * (d < 130 ? 2.5 : 1) + (v > 0.95 ? dt : 0); } else v -= dt * (v >= 1 ? 1.2 : 0.18);
      v = clamp(v, 0, 1.6);
      // with Qwen's eyes: nobody is recognised until Qwen has seen them in the picture (or they stand right there); a movement makes it look at once
      if (this.small && this.eyed) { if (v < 0.3) this.spotted.delete(o); } else if (this.eyed && !this.spotted.has(o)) { if (sees && field && d < 170 && v >= 1) { this.spotted.add(o); this.note(`suddenly the opponent stood right in front of you${o.low > 0.5 ? ', crouched' : o.gait === 'run' ? ', running' : ''}`); } else if (v > 0.99) { v = 0.99; this.stirT = S.t; this.cue = true; } } else if (v < 0.3) this.spotted.delete(o);
      this.aware.set(o, v); if (sees && v >= 1 && (!best || d < best.d)) best = { o, d }; if (sees && v > 0.45 && v < 1 && this.state !== 'fight') this.glance = { a: Math.atan2(dy, dx), t: 0.8 };
    }
    if (best) { if (this.foe !== best.o) { this.foe = best.o; const gone = this.last?.o === best.o ? S.t - this.last.t : 99; if (gone > 0.5) this.locked = gone < 4 ? this.k.react * 0.6 : 0; }       // (a flicker at the edge of a ledge does not start the aiming anew)
      this.last = { x: best.o.x, y: best.o.y, z: best.o.z, t: S.t, o: best.o, vx: best.o.vx || 0, vy: best.o.vy || 0 }; this.recall(best.o.x, best.o.y); this.lurk = false; if (this.stance === 'wait' && !this.holding && this.state !== 'fight') { this.holding = true; this.heldAt = S.t; } /* (somebody seen a moment ago is known again at once) */ if (this.state !== 'fight' && S.t > this.flee) { if (this.goal?.say && this.state !== 'check') this.hunch?.there(this.goal, best.o); this.go('fight'); } } else { this.foe = null; this.holding = false; }
    // a mine: noticed sooner in the light and near by
    for (const o of S.lures) if (o.kind === 'mine' && o.by !== f && !R.mates(f, o.by) && !this.wary?.has(o.id)) { const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < 300 && Math.abs(wrap(Math.atan2(o.y - f.y, o.x - f.x) - f.yaw)) < 0.7 && Math.random() < 0.09 * (1 - d / 330) * (0.3 + S.level.lightAt(o.x, o.y, o.z + 10) / 200) && S.level.sees(me, { x: o.x + o.n[0] * 5, y: o.y + o.n[1] * 5, z: o.z + o.n[2] * 5 })) (this.wary ||= new Set()).add(o.id); }
    for (const o of S.fighters) if (o.dead && !o.down && !this.knows.has(o) && Math.hypot(o.x - f.x, o.y - f.y) < 700 && S.level.sees(me, { x: o.x, y: o.y, z: o.z + 12 })) this.knows.add(o);
  }

  // does it guess where the others are (guess.js)? Not the guards at their posts, nor who has orders from Qwen
  get wits() { return (this.k.guess ?? this.sim.guess) && !this.post && !this.led && !this.asleep && !this.f.big; }
  // on a long way to the hill even the quiet ones walk upright
  get hasty() { const H = this.sim.hill; return !!H && this.state === 'patrol' && !!this.path && Math.hypot(this.f.x - H.x, this.f.y - H.y) > tuneOf(H, this.f.team).hush; }
  think(dt) { this.f.calm = this.state === 'patrol'; if (!this.wits || this.f.dead) this.mindful = null; else (this.mindful ||= new Guess(this)).tick(dt);
    const S = this.sim, f = this.f, c = { fwd: 0, side: 0 }; if (f.dead || this.asleep) return c;       // (asleep: a heavy robot in its closed pillar, mission.js)
    this.t += dt; if (this.eyed && this.sightWish && S.special !== false && S.t > (this.blinkT || 0)) {
      // its special sight, as Qwen wants it: off, on, or whenever something stirs near by
      const n = this.log.at(-1), stir = Math.max(this.stirT ?? -99, n && Math.hypot(n.x - f.x, n.y - f.y) < 900 ? n.t : -99, this.foe ? S.t : -99), want = this.sightWish === 'on' || (this.sightWish === 'alert' && S.t - stir < 4.5); if (want !== f.sight && (!want || f.power > 2)) { c.sight = true; this.blinkT = S.t + 0.6; if (want) this.wake = true; }
    } if (this.also && this.state !== 'fight') this.extra(c); if (f.fit.self === 'goggles' && !(this.eyed && this.led) && (this.lampT = (this.lampT || 0) - dt) <= 0) { this.lampT = 1; const l = S.lightAt(f), want = this.state !== 'patrol' && l < 110; if (want !== f.night && (f.night || f.battery > 0)) c.night = true; } if ((this.sense -= dt) <= 0) { this.eyes(0.1); this.sense += 0.1; if (S.level.sectorAt(f.x, f.y, f.z).lift) this.mine = S.t; } this.press -= dt;
    const w = R.WEAPONS[f.weapon], rounds = R.guns(f).reduce((n, g) => n + (g === 'fist' || g === f.special ? 0 : f.mag[g]), 0) + ['bullets', 'shells', 'rounds', 'cells'].reduce((n, k) => n + (R.guns(f).some(g => R.WEAPONS[g].ammo === k) ? f[k] : 0), 0), hurt = f.hp < 45 || R.hurtLegs(f) > 1; this.wait -= dt;
    if (this.state === 'fight') this.fight(c, dt);
    else {
      const calm = S.t - (this.last?.t ?? -99) > 3.5;
      if (this.state === 'patrol' && !this.path && this.wait <= 0) {
        // short of shots: the fallen have some
        const b = rounds < 6 ? S.fighters.filter(b => b.dead && b.deadT > 1 && R.useful(f, b) > 0).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0] : null;
        this.trap = null; const W = this.way, O = this.order && !this.order.done ? this.order : null, H = b || O || this.post ? null : S.hill ? task(this) : this.hunch?.next(); this.lurk = false;
        if (b && !O) { this.goal = { x: b.x, y: b.y, z: b.z, body: b }; } else if (O) { O.done = true; this.goal = { x: O.x, y: O.y, z: O.z, body: O.body }; } else if (H) this.goal = H; else { const p = S.nav.places; let g; const P = this.post; for (let i = 0; i < (P || W?.roam ? 40 : 6); i++) { g = S.nav.at(p[Math.random() * p.length | 0]); if (P ? Math.hypot(g[0] - P.x, g[1] - P.y) < P.far && Math.abs(g[2] - P.z) < 48 && Math.hypot(g[0] - f.x, g[1] - f.y) > 120 : Math.hypot(g[0] - f.x, g[1] - f.y) > (W?.roam ? 250 : 500) && !(Math.hypot(g[0] - f.x, g[1] - f.y) > W?.roam)) break;       // (roam: one that lies in wait does not wander far)
          if (P) g = [P.x, P.y, P.z]; }       // (a guard: about its post, mission.js)
          this.goal = { x: g[0], y: g[1], z: g[2] }; const q = this.mindful?.goal(W?.roam); if (q) this.goal = q;       // (rather where somebody is likely)
          // a mine to spare: to a place from where it can mine a doorway or passage
          if (f.mines > 0 && !this.led && S.t > (this.mineT ?? 0)) { const a = ambush(this); if (a) { this.goal = { x: a.x, y: a.y, z: a.z }; this.trap = a.site; this.mineT = S.t + (W?.hold > 10 ? 6 : 20); } } }
        if ((!this.plan(this.goal.x, this.goal.y, this.goal.z) || (this.post && this.path.length > (f.big ? 110 : 34) && this.goal.x !== this.post.x)) && this.post) { this.path = null; this.wait = 0.5; }       // (no way there, or a long way round: another place)
        this.creep = H ? !!H.creep : this.post ? false : O ? !['run', 'walk'].includes(O.do) : Math.random() < (W ? W.creep : 0.3); this.dash = H ? !!H.dash : O ? O.do === 'run' : !!W?.run && !this.creep; this.rest = H ? H.rest : O ? (['hide', 'lure'].includes(O.do) ? 22 : 3) : W ? W.hold * (0.6 + Math.random() * 0.8) : this.post ? 4 + Math.random() * 8 : this.mindful ? 0.3 + Math.random() : 0; if (W?.tricks && !this.led && f.lures > 0 && !H && S.t > 12 && Math.random() < (this.hunch ? this.hunch.tricks : 0.35)) this.toss = true;
      }
      if (this.state === 'check' && !this.path && this.wait <= 0 && !this.sweep) { if (!this.plan(this.goal.x, this.goal.y, this.goal.z)) this.go('patrol'); }
      if (this.state === 'search' && !this.path && !this.sweep) { if (this.t < (this.hold ??= 0.4 + Math.random() * 2)) { c.crouch = true; } else { const k = this.cutTo, q = k || this.mindful?.goal() || this.last; this.cutTo = null; if (!q || !this.plan(q.x, q.y, q.z)) this.go('patrol'); else if (k || this.mindful) this.goal = q; } }
      const far = this.goal ? Math.hypot(this.goal.x - f.x, this.goal.y - f.y) : 999;
      // somebody is likely close: it stops, lies low and looks that way, for a few seconds. (Not the Brawler)
      if (this.mindful && this.state === 'patrol' && !this.way?.run && !this.duty && !this.rob && !this.trap && !S.hill && S.t > (this.letT ?? 0) && (this.nearT = (this.nearT || 0) - dt) <= 0) { this.nearT = 0.5; if (this.mindful.close() > 0.35) { this.path = null; this.lurk = true; this.wait = 4 + Math.random() * 5; this.letT = S.t + this.wait + 8; this.base = this.look; } }
      // nobody likely there any more: on to the next place. And from time to time it thinks again, when elsewhere has become much likelier
      if (this.mindful && this.state === 'patrol' && this.path && this.goal?.r !== undefined && (this.weighT = (this.weighT || 0) - dt) <= 0) { this.weighT = 0.7; if (this.mindful.weight(this.goal.r) < this.goal.w * 0.3) { this.path = null; this.wait = 0.2 + Math.random() * 0.4; this.trap = null; } }
      // (the hill has changed hands while it waited outside: it thinks again)
      if (S.hill && this.state === 'patrol' && !this.path && this.goal?.hill && this.goal.was !== S.hill.holder) { this.goal.was = S.hill.holder; if (!S.hill.has(f)) this.wait = Math.min(this.wait, Math.random() * 1.5); }
      if (this.path && this.wait <= 0) {
        const done = this.follow(c, dt); c.crouch = this.state === 'patrol' ? this.creep && !this.hasty : far < 260 || this.state === 'search'; c.run = (this.state === 'search' && !!this.goal?.rush && far > 130 && f.stamina > 15) || (this.state === 'check' && this.keen >= 2 && far > 900 && f.stamina > 45) || (this.state === 'patrol' && (this.dash || S.t < this.flee) && far > 200 && f.stamina > (S.t < this.flee ? 5 : 45));
        if (done) { this.path = null; if (this.goal?.hill) { if (this.goal.bomb) { this.lobT = 0; this.bomb(this.goal.bomb, 1, 5); } } else if (this.goal?.rest !== undefined || this.goal?.say) this.hunch?.there(this.goal); if (this.goal?.body && this.state === 'patrol') this.rob = this.goal.body; if (this.state === 'patrol') { this.wait = this.rest || 1 + Math.random() * 4; this.lurk = this.wait > 5 && !this.post; this.base = this.goal?.face ? Math.atan2(this.goal.face.y - f.y, this.goal.face.x - f.x) : this.look; if (this.trap && f.mines > 0) { const p = this.trap; lob(this, 'mine', p); this.wait = Math.max(this.wait, 3); this.base = Math.atan2(p.y - f.y, p.x - f.x); } this.trap = null; } else { this.sweep = 1; this.base = this.look; this.wait = 0; this.t = 0; } }
      } else if (this.sweep) { const q = this.mindful?.side(); c.crouch = true; this.look = q != null ? q + Math.sin(this.t * 1.6) * 0.5 : this.base + Math.sin(this.t * 1.1) * 1.7; if (this.t > (this.mindful ? 2.5 : 5.5)) { this.last = null; this.hold = undefined; this.go('patrol'); } }
      else if (this.state === 'patrol' && this.base !== undefined && !this.path) this.look = this.duty && this.face ? Math.atan2(this.face.y - f.y, this.face.x - f.x) + Math.sin(this.t * 0.8) * 0.4 : this.goal?.face ? this.base + Math.sin(this.t * 0.8) * 0.35 : (this.mindful?.side() ?? this.base) + Math.sin(this.t * 0.8) * 0.9;       // (with a job: towards where somebody was reported)
      if (this.lurk && !this.path && this.state === 'patrol') c.crouch = true; if (this.toss && !f.busy) { this.toss = false; c.lure = true; }
      if (this.rob) { if (R.useful(f, this.rob) <= 0 || Math.hypot(this.rob.x - f.x, this.rob.y - f.y) > 70) this.rob = null; else if (f.looting) { c.take = 'all'; this.rob = null; } else { c.use = true; c.fwd = c.side = 0; this.wait = 1; this.path = null; } }
      if (this.eyed && this.led && calm && !f.busy && !this.rob) { const g = this.gunWish; if (g !== 'any' && g !== f.weapon && R.guns(f).includes(g) && R.rounds(f, g) > 0) c.weapon = g; else if (w.mag && !f.mag[f.weapon] && f[w.ammo] > 0) c.reload = true; }
      else if (calm && !f.busy && !this.rob) {
        if (f.medkits && (hurt || R.hurtLegs(f)) && this.state !== 'check') { c.heal = R.hurtLegs(f) && f.hp > 40 ? 'limbs' : 'health'; if (f.hp >= 100) c.heal = 'limbs'; }
        else if (w.mag && f.mag[f.weapon] < R.magOf(f, f.weapon) && f[w.ammo] > 0) c.reload = true;
        else { const low = R.guns(f).find(g => g !== 'fist' && g !== f.weapon && f.mag[g] < R.magOf(f, g) * 0.5 && f[R.WEAPONS[g].ammo] > 0), own = [f.main, f.sidearm, f.special, ...f.extra].find(g => g && R.rounds(f, g) > 0); if (low) c.weapon = low; else if (own && f.weapon !== own) c.weapon = own; }       // (quiet now: load the others too, then the main gun)
      }
    }
    if (this.peek && S.t < this.peek.t && !f.busy) { c.lean = this.peek.way; c.fwd = c.side = 0; this.dir = null; c.run = false; } if (f.busy?.k === 'heal') { c.fwd = c.side = 0; c.crouch = true; }
    // (the limits of its style: firm, or in the end all would play alike)
    if (this.way?.firm && !this.led && this.state !== 'fight' && S.t > this.flee) { if (this.way.firm === 'quiet') { if (!this.hasty) c.crouch = true; c.run = false; } else if (f.busy?.k !== 'heal') c.crouch = false; }
    if (this.glance && (this.glance.t -= dt) > 0 && this.state !== 'fight') this.look = this.glance.a;
    // a noise not far away: now and then a grenade instead of a visit
    if (this.state === 'check' && this.goal && S.t - this.heardAt < 2) this.bomb(this.goal, 0.75, 6);
    if (f.mines > 0) sites(S.nav, S.level);
    if (this.job) { if (this.foe && !this.job.hot) this.job = null; else work(this, c); }
    if (this.wary && this.state !== 'fight' && S.lures.some(o => this.wary.has(o.id) && Math.hypot(o.x - f.x, o.y - f.y) < 130)) { c.crouch = true; c.run = false; }
    // its own recoil throws its aim too, and it pulls back about as fast as a practised hand
    const kick = this.recoil.step(dt); for (let i = 0; i < 2; i++) this.off[i] = (this.off[i] + kick[i]) * Math.exp(-dt * 3);
    const turn = this.k.turn * (this.state === 'fight' ? 1.35 : 0.75) * dt, d = wrap(this.look + this.off[0] - f.yaw), yaw = f.yaw + clamp(d * Math.min(1, dt * 9), -turn, turn);
    // the way it wants to go, seen from where it looks
    if (this.dir !== undefined && this.dir !== null) { const a = this.dir - yaw; c.fwd = Math.cos(a) * (this.gas ?? 1); c.side = -Math.sin(a) * (this.gas ?? 1); this.dir = null; if (c.fwd < 0.3) c.run = false; }
    c.yaw = yaw; c.pitch = f.pitch + clamp((this.tilt ?? (this.state === 'fight' ? this.pitch : 0)) + this.off[1] - f.pitch, -turn, turn); if (!this.job) this.tilt = null; return c;
  }
  // is a grenade worth it: a place not too near and not too far
  bomb(p, chance, rest) { const f = this.f, S = this.sim, d = Math.hypot(p.x - f.x, p.y - f.y); if (this.job || R.grenades(f) < 1 || this.led || S.t < (this.lobT || 0) || (this.foe && f.weapon !== 'launcher') || (f.busy && f.busy.k !== 'swap') || d < 200 || d > 720) return false; this.lobT = S.t + rest; if (Math.random() > chance) return false; lob(this, 'grenade', p); return true; }

  // the small things Qwen asks for
  extra(c) {
    const f = this.f, w = R.WEAPONS[f.weapon], a = this.also; if (this.sim.t - this.alsoT > 5) { this.also = null; return; } if (f.busy) return; this.also = null;
    if (a === 'reload') c.reload = true; else if (a === 'repair') c.heal = R.hurtLegs(f) && f.hp > 40 || f.hp >= 100 ? 'limbs' : 'health'; else if (a === 'night') c.night = true; else if (a === 'mine') c.mine = true; else if (a.startsWith('peek')) this.peek = { way: a === 'peek left' ? -1 : 1, t: this.sim.t + 3.2 };
  }
  // which gun for this distance: how well each one suits it. What is in the hands gets the benefit of the doubt: changing takes a second,
  // and nobody loads a gun in somebody's face while another one is ready
  // (first: it has just met somebody: it shoots with what is in its hands, if that is any good)
  gun(d) {
    const f = this.f, first = !this.post && this.state === 'fight' && this.locked < 2.5 && f.mag[f.weapon] > 0; let best = 'fist', top = d < 60 ? 0.3 : 0.01; for (const g of R.guns(f)) if (g !== 'fist' && R.rounds(f, g) > 0) { const v = SUITS[g].find(([to]) => d < to)[1] * (f.mag[g] > 0 ? 1 : d < 380 ? 0.3 : 0.75) * (g === f.weapon ? (first ? 2.6 : 1.3) : 1); if (v > top) { top = v; best = g; } } return best;
  }

  fight(c, dt) {
    const S = this.sim, f = this.f, o = this.foe;
    // out of sight: a grenade after them, a little further the way they went
    if (!o) { const gone = S.t - this.last.t, L = this.last; if (this.job) return; if (gone > 0.3) { const k = S.level.sees({ x: L.x, y: L.y, z: eyeOf(f) }, { x: L.x + (L.vx || 0) * 0.6, y: L.y + (L.vy || 0) * 0.6, z: eyeOf(f) }) ? 0.6 : 0; if (this.bomb({ x: L.x + (L.vx || 0) * k, y: L.y + (L.vy || 0) * k }, 0.85, 4)) return; }
      if (this.t > 0.6 && gone > 0.5) { this.hold = undefined; this.goal = { x: L.x, y: L.y, z: L.z }; if (S.hill && Math.hypot(L.x - S.hill.x, L.y - S.hill.y) > S.hill.r + tuneOf(S.hill, f.team).chase) { this.go('patrol'); return; } /* (not away from the hill after them) */ this.go('search'); this.cutTo = this.hunch?.cut(L); if (this.cutTo) this.hold = this.cutTo.rush ? 0 : 0.3; } return; }
    const E = eyeAt(f), head = this.part > 0.9, at = S.mark(o, head ? 'head' : 'body', head ? 0.92 : 0.62), dx = at.x - E.x, dy = at.y - E.y, d = Math.hypot(dx, dy); this.locked += dt; if ((this.errT -= dt) <= 0) { this.errT = 0.35; this.err = [rnd(), rnd()]; }
    const sharp = this.k.aim * (1.5 - Math.min(1, this.locked / 2.5)) * (1 + o.speed / 200) * (f.daze ? 1.3 : 1) * (R.hurtArms(f) ? 1.4 : 1) * (R.shown(o, R.warm(f) ? 230 : S.lightAt(o)) < 0.35 ? 1.5 : 1) * (1 - 0.4 * f.aim * (1 - R.zoomOf(f) / (R.WEAPONS[f.weapon].zoom || 1)));       // (nearer in the sight: better aimed, as for people)
    const lobs = f.weapon === 'launcher', fly = lobs ? R.GRENADE.fly : R.WEAPONS[f.weapon].fly, lead = fly ? d / fly * 0.75 : 0, high = f.weapon === 'rocket' && !head ? o.z + tallOf(o) * 0.12 : at.z;       // (rockets go to the feet; what flies is aimed ahead)
    this.look = Math.atan2(dy + (o.vy || 0) * lead, dx + (o.vx || 0) * lead) + this.err[0] * sharp; this.pitch = Math.atan2(eyeOf(f) - 3 - high, d) + this.err[1] * sharp * 0.6; if (lobs) this.pitch = arc(Math.max(60, d), o.z + tallOf(o) * 0.45 - eyeOf(f) + 6) + this.err[1] * sharp * 0.6;
    const g = this.gunWish, want = f.big ? f.weapon : this.eyed && this.led && g !== 'any' && R.guns(f).includes(g) && R.rounds(f, g) > 0 && (g === f.weapon || d > 200) ? g : this.gun(d), w = R.WEAPONS[f.weapon]; if (want !== f.weapon && !f.busy) c.weapon = want;
    // holding its fire: it lies low and keeps the gun on them, until they are close, or it has been hit, or too long
    if (this.holding) { if (d < 260 || S.t - this.heldAt > 14) { this.holding = false; this.stance = null; } else { c.crouch = true; c.aim = d > 170 && !f.busy; return; } }
    // somebody who stays put a good way off: a grenade
    this.camp = o.speed < 20 ? (this.camp || 0) + dt : 0; if (this.camp > (this.hunch ? this.hunch.patience(o) : 1.2) && d > 260 && this.bomb(o, 0.5, 5)) { this.job.hot = true; return; } if (this.job) return;
    // (somebody of its own team in the line of fire: it waits and steps aside)
    const barred = f.team !== null && S.fighters.some(m => R.mates(f, m) && !m.dead && Math.hypot(m.x - f.x, m.y - f.y) < d && Math.abs(wrap(Math.atan2(m.y - f.y, m.x - f.x) - f.yaw)) < Math.max(0.04, 20 / Math.hypot(m.x - f.x, m.y - f.y))); if (barred && !this.sideK) this.sideK = Math.random() < 0.5 ? 1 : -1;
    const on = !barred && Math.abs(wrap(this.look - f.yaw)) < Math.max(0.05, 14 / d) && this.locked > this.k.react * (f.daze ? 1.2 : 1);
    if (w.reach) { this.close(c, dt, o, d); c.run = d > 120; if (d < w.reach - 5 && on) c.firePressed = c.fire = true; return; }
    // nothing better than shells, and too far for them: get nearer, out of the line of fire if there is a way round
    if ((f.weapon === 'shotgun' || f.weapon === 'double') && want === f.weapon && d > 330 && !f.busy) { this.close(c, dt, o, d); c.run = f.stamina > 30; return; }
    c.aim = !f.busy && f.mag[f.weapon] > 0 && d > 170;
    if (on && !f.carry && f.cool <= 0 && f.mag[f.weapon] > 0 && (f.aim > 0.8 || !c.aim)) { if (w.auto) { if (!['rifle', 'pistol', 'chain'].includes(f.weapon) || d < 160 || f.heat < 0.3 || (f.heat < 0.6 && f.ease)) { c.fire = true; f.ease = f.heat < 0.55; } } else if ((f.weapon === 'rocket' || lobs) && d < 200 && !f.big) { /* too near */ } else if (Math.random() < (f.weapon === 'revolver' ? 0.12 : 0.3)) c.firePressed = true; }
    if (!f.mag[f.weapon] && want === f.weapon) c.reload = true;
    // small steps: nearer with the shotgun, away when hurt, else to the side; crouched at long range
    if ((this.sideT = (this.sideT || 0) - dt) <= 0) { this.sideT = 0.7 + Math.random() * 1.3; this.sideK = Math.random() < 0.35 ? 0 : Math.random() < 0.5 ? 1 : -1; }
    // (rooted to one spot for long: then it moves, even if that costs it the sight of the other)
    if (!this.spot || Math.hypot(f.x - this.spot[0], f.y - this.spot[1]) > 40 || S.t - this.spot[3] > 3) this.spot = [f.x, f.y, S.t, S.t]; this.spot[3] = S.t; const rooted = S.t - this.spot[2] > 5; if (rooted && !this.sideK) this.sideK = Math.random() < 0.5 ? 1 : -1;
    const a = Math.atan2(dy, dx), near = ({ shotgun: 140, double: 100, plasma: 300, rocket: 450, smg: 170, sniper: 640 }[f.weapon] || 380) * (this.stance === 'close' ? 0.55 : this.stance === 'range' ? 1.4 : (this.way ? this.way.near : 1) * (this.hunch ? this.hunch.gap(o) : 1)), go = f.hp < 35 ? -0.8 : d > near ? 0.7 : d < 110 ? -0.5 : 0, x = Math.cos(a) * go - Math.sin(a) * this.sideK * 0.8, y = Math.sin(a) * go + Math.cos(a) * this.sideK * 0.8;
    if (Math.hypot(x, y) > 0.1) { const b = Math.atan2(y, x), g = S.level.under(f.x + Math.cos(b) * 34, f.y + Math.sin(b) * 34, f.z); const blind = !rooted && f.hp >= 35 && f.mag[f.weapon] > 0 && !S.level.sees({ x: f.x + Math.cos(b) * 34, y: f.y + Math.sin(b) * 34, z: eyeOf(f) }, { x: o.x, y: o.y, z: o.z + tallOf(o) * 0.6 }); if (f.z - g < 30 && !blind) { this.dir = b; this.gas = Math.min(1, Math.hypot(x, y)); } } c.crouch = d > 520 && go <= 0;
  }

  // straight at somebody, or round whatever ledge or wall is between
  close(c, dt, o, d) {
    const S = this.sim, f = this.f, look = this.look; if (d < 60 || S.nav.straight(f, o.x, o.y, o.z)) { this.path = null; this.dir = Math.atan2(o.y - f.y, o.x - f.x); this.gas = 1; return; }
    if (!this.path || S.t - (this.planT || 0) > 2) { this.planT = S.t; this.plan(o.x, o.y, o.z); } if (this.path && this.follow(c, dt)) this.path = null; if (d < 300) this.look = look;
  }

  // ---- walking a planned way
  plan(x, y, z) { const N = this.sim.nav, to = this.order?.round && this.order.x === x && this.order.y === y ? this.order : this.goal?.round && this.goal.x === x && this.goal.y === y ? this.goal : null, V = to?.round, free = V && this.state === 'patrol' && !this.room ? N.without?.(V, 240) : null, p = (free && N.path(this.f.x, this.f.y, x, y, this.f.z, z, free)) || N.path(this.f.x, this.f.y, x, y, this.f.z, z, this.room); if (p && this.sim.level.three) this.aboard(p); this.path = p; this.at = 0; this.stuck = 0; this.mark = [this.f.x, this.f.y]; return !!p; }
  // (levels with floors above floors: well onto a lift, not only with the rim of the feet)
  aboard(p) { const L = this.sim.level, m = 24; for (const q of p) { const s = L.sectorAt(...q); if (!s.lift) continue; q[0] = clamp(q[0], Math.min(s.x0 + m, s.mid.x), Math.max(s.x1 - m, s.mid.x)); q[1] = clamp(q[1], Math.min(s.y0 + m, s.mid.y), Math.max(s.y1 - m, s.mid.y)); } }
  follow(c, dt) {
    const S = this.sim, f = this.f, L = S.level, P = this.path;
    const high = p => p[2] !== undefined && (!L.three ? f.z - p[2] > 30 : L.sectorAt(...p).lift ? Math.abs(f.z - p[2]) > 30 && !L.sectorAt(f.x, f.y, f.z).lift : f.z - p[2] > 30 || p[2] - f.z > (Math.hypot(p[0] - f.x, p[1] - f.y) > 6 ? 13 : 40));       // (still above it: over the edge first)
    while (this.at < P.length && Math.hypot(P[this.at][0] - f.x, P[this.at][1] - f.y) < 15 && !high(P[this.at])) this.at++;
    if (this.at >= P.length) return true;
    if ((this.cut = (this.cut || 0) - dt) <= 0 && !(L.three && f.z - P[this.at][2] > 30)) { this.cut = 0.25; for (let i = Math.min(P.length - 1, this.at + 9); i > this.at; i--) if (S.nav.straight(f, ...P[i])) { this.at = i; break; } }
    const [x, y] = P[this.at]; if (Math.hypot(x - f.x, y - f.y) > 8 || this.wayWas === undefined) this.wayWas = Math.atan2(y - f.y, x - f.x); this.dir = this.wayWas; this.gas = 1;
    // looks where it goes, a little ahead, and now and then to the side
    const q = P[Math.min(P.length - 1, this.at + 2)]; this.look = Math.atan2(q[1] - f.y, q[0] - f.x) + (this.state === 'patrol' ? Math.sin(S.t * 0.9 + f.id) * 0.45 : 0); if (this.mindful && this.state !== 'fight') { const a = this.mindful.side(450), d = a === null ? 9 : wrap(a - this.look); if (Math.abs(d) < 1.6) this.look += clamp(d, -0.8, 0.8); }       // (looks into the corners where somebody may be)
    if ((this.stuck += dt) > 1.2) { const m = Math.hypot(f.x - this.mark[0], f.y - this.mark[1]); this.mark = [f.x, f.y]; this.stuck = 0; if (m < 14 && !this.held) { this.jam = (this.jam || 0) + 1; if (this.jam > 5) { this.jam = 0; this.path = null; this.go('patrol'); return false; } const g = P[P.length - 1]; if (!this.plan(...g)) { this.path = null; return true; } this.shove = { a: Math.random() * 7, t: 0.35 }; } else if (!this.held) this.jam = 0; } this.held = false;
    if (this.shove && (this.shove.t -= dt) > 0) this.dir = this.shove.a;
    // doors: open them, and wait for them; lifts: call them, and ride them
    for (let i = this.at; i < Math.min(P.length, this.at + 3); i++) {
      let s = L.sectorAt(...P[i]); const d = Math.hypot(P[i][0] - f.x, P[i][1] - f.y); if (d > 85) break;
      if (!s.door && i === this.at) s = S.nav.between(f.x, f.y, ...P[i]).door || s;       // (a door thinner than the squares of the net)
      if (s.door && s.ceil - s.floor < TALL && L.sectorAt(f.x, f.y, f.z) !== s) { const l = s.lines.filter(l => l.back === s).sort((a, b) => dist(a, f) - dist(b, f))[0]; if (dist(l, f) > 60) break; this.held = true; if (dist(l, f) < 30) this.gas = 0; this.look = Math.atan2(clampOn(l, f)[1] - f.y, clampOn(l, f)[0] - f.x); if (this.press <= 0 && (!s.mover || s.mover.dir < 0)) { this.press = 0.6; this.mine = S.t; L.moveDoor(s, f.low > 0.5); } break; }
      if (s.lift && s.floor - f.z > 24 && (!L.three || s.floor > s.floor0 + 4)) { this.held = true; this.gas = 0; if (!s.mover && this.press <= 0) { this.press = 1; this.mine = S.t; L.callLift(s); } break; }
      if (s.lift && s.mover?.dir > 0) { this.held = true; this.gas = 0; break; }
      { const m = L.sectorAt(f.x, f.y, f.z); if (!s.lift && !s.door && m.lift && !m.sink && m.downTo < m.floor - 24 && s.floor < f.z - 24 && s.ceil - f.z < TALL) { this.held = true; this.gas = 0; if (!m.mover && this.press <= 0) { this.press = 1; this.mine = S.t; L.callLift(m); } break; } }       // (up on a lift, and the way on is below, behind the wall: down with it)
      if (!s.lift && s.floor - f.z > 24 && L.sectorAt(f.x, f.y, f.z).lift) { this.held = true; this.gas = 0; const m = L.sectorAt(f.x, f.y, f.z); if (!m.mover && m.floor < s.floor - 24) L.callLift(m); break; }
    }
    return false;
  }
}
// (searching a wreck or healing is finished first)
const S0 = b => !!b.rob || b.f.busy?.k === 'heal' || b.f.busy?.k === 'search';
const clampOn = (l, f) => { const q = clamp(((f.x - l.x1) * l.dx + (f.y - l.y1) * l.dy) / l.len / l.len, 0.15, 0.85); return [l.x1 + l.dx * q, l.y1 + l.dy * q]; };
const dist = (l, f) => { const [x, y] = clampOn(l, f); return Math.hypot(x - f.x, y - f.y); };
