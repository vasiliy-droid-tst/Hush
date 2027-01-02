// The captain of a side: shares out the jobs among its computer players. It knows only what they have reported: whoever sees an opponent says so by radio, and that is a noise others can hear close by.
// It decides by a few plain rules. A small trained net can take their place (made in ~/Projects/Hush-captain; the ones so far did no better on unseen maps, so none is built in). The bodies stay as they are: style, skill, eyes and ears are the bots' own. (No screen needed.)
import * as R from './rules.js'; import { KINDS } from './mind.js'; import { plan } from './hill.js';
export const JOBS = ['free', 'push', 'flank', 'hold', 'fallback', 'group', 'scout', 'strike', 'cover', 'guard', 'help'], EVERY = 1.5, KNOWN = 20;       // (EVERY: seconds between two decisions; KNOWN: after so many seconds a report is forgotten)
// what each kind of captain may choose at all: firm, so that they stay different
export const CAPTAINS = {
  pack:     { name: 'Wolf pack', about: 'They stay together, go at you and come from several sides.', may: ['free', 'push', 'flank', 'group', 'strike', 'help'] },
  trapper:  { name: 'Trappers', about: 'They let you come: some lie in wait, others go round you.', may: ['free', 'flank', 'hold', 'fallback', 'cover', 'guard', 'help'] },
  tactician:{ name: 'Tactician', about: 'Uses everything, as the moment asks for it.', may: JOBS },
};
const STRIKE = JOBS.indexOf('strike'), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const SIZE = 60;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), pick = l => l[Math.random() * l.length | 0];
const REACH = { pistol: 1, revolver: 2, shotgun: 0, double: 0, smg: 1, rifle: 2, plasma: 1, launcher: 2, sniper: 2, rocket: 2, chain: 1, saw: 0, fist: 0 };
// the net: rows of numbers, two hidden layers with tanh. Returns one score for each job
export function think(net, x) { let v = x; for (let l = 0; l < net.w.length; l++) { const W = net.w[l], b = net.b[l], n = b.length, m = v.length, o = new Float64Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let j = 0; j < m; j++) s += W[i * m + j] * v[j]; o[i] = l < net.w.length - 1 ? Math.tanh(s) : s; } v = o; } return v; }
// trained nets by kind; empty: the plain rules decide
export const NETS = {};
export const goodLead = v => [0, 1].map(i => Array.isArray(v) && Object.hasOwn(CAPTAINS, v[i]) ? v[i] : '');
export const goodNet = n => !!n && Array.isArray(n.w) && Array.isArray(n.b) && n.w.length === n.b.length && n.b.at(-1).length === JOBS.length && n.w[0].length === SIZE * n.b[0].length;
export class Captain {
  // kind: one of CAPTAINS; net: the trained numbers, or null for the plain rules; dice: the numbers Math.random would give (tests)
  constructor(sim, bots, { kind = 'tactician', net = null, firm = 1, note = null } = {}) { this.sim = sim; this.bots = bots; this.may = JOBS.map(j => CAPTAINS[kind].may.includes(j)); this.kind = kind; this.net = net; this.firm = firm; this.note = note; this.wait = 1 + Math.random(); this.know = new Map(); this.trail = []; this.team = bots[0]?.f.team; this.raid = null; this.shots = new Map(); sim.on(e => { if (e.t === 'fire' && e.f.team === this.team) this.shots.set(e.f, sim.t); }); for (const b of bots) b.duty = b.deal = null; }
  // everybody of the side who stands: its own robots, and who is not led (a person): of them it knows where they are, how hurt, and whether they have just fired
  get all() { const S = this.sim, own = new Map(this.bots.map(b => [b.f, b])); return S.fighters.filter(f => !f.dead && f.team === this.team).map(f => own.get(f) || { f, foe: S.t - (this.shots.get(f) ?? -99) < 2 ? f : null, duty: null, guest: true }); }
  // a person of the side, and the robot that looks after them: the nearest one. In need: hurt or just firing
  buddy(b, up) { for (const m of up) if (m.guest && up.filter(o => !o.guest).reduce((x, o) => dist(o.f, m.f) < dist(x.f, m.f) ? o : x) === b) return m; return null; }
  need(m) { return !!m && (m.f.hp < 45 || !!m.foe); }
  get up() { return this.bots.filter(b => !b.f.dead); }
  tick(dt) { if (this.raid) this.ready(); if ((this.wait -= dt) > 0) return; this.wait = EVERY; const up = this.up; if (!up.length) return; this.listen(up); if (this.sim.hill) { plan(this, up); return; } const all = this.all; for (const b of up) if (this.ripe(b, all)) this.give(b, all); }
  // attacking together: everybody goes to a place of their own round the one reported, out of its sight; when all are there (or it takes too long: sooner when one of them is fighting already) they come at the same moment
  ready() {
    const S = this.sim, R0 = this.raid, up = this.up; for (const b of up) if (b.foe && b.duty?.job === STRIKE) b.duty.go = true;       // (who is in a fight keeps them busy while the others take their places)
    const l = up.filter(b => b.duty?.job === STRIKE && !b.duty.go); if (!l.length) { this.raid = null; return; }
    const there = b => dist(b.f, b.duty.p) < 70 || (b.state === 'patrol' && !b.path && b.order?.done); if (S.t - R0.t < (up.some(b => b.foe) ? 7 : 15) && !(l.every(there) && S.t - R0.t > 1)) return;
    const q = this.near(l[0].f); this.raid = null; for (const b of l) { b.duty.go = true; b.duty.t = S.t; b.deal = { t: S.t, foe: !!b.foe, hp: b.f.hp, q }; if (q) b.assign('push', dist(q, b.f) > 260 ? 'run' : 'walk', { x: q.x, y: q.y, z: q.z }, 'close', q); }
  }
  // a job is given time to be done; a new one only when it is over, or when something has changed: a new report elsewhere, a fight begun or ended, hurt
  ripe(b, all) { const S = this.sim, d = b.deal, m = this.buddy(b, all), need = this.need(m), left = m && d?.at && dist(m.f, d.at) > 250, q = this.near(b.f), w = b.duty; if (q && S.t - q.t < 6 && dist(q, b.f) < 1100) b.warned = S.t + 4; if (w?.job === STRIKE && !w.go && this.raid && !b.foe && d && d.hp - b.f.hp < 25) return false; if (d && !(need && !d.need) && !left && S.t - d.t < 6 && !!b.foe === d.foe && d.hp - b.f.hp < 25 && !!q === !!d.q && (!q || dist(q, d.q) < 320)) return false; b.deal = { t: S.t, foe: !!b.foe, hp: b.f.hp, q: q && { x: q.x, y: q.y }, need, at: m && { x: m.f.x, y: m.f.y } }; return true; }
  radio(b, up) { const S = this.sim; if (S.t - (b.said ?? -99) > 4 && up.length > 1) { b.said = S.t; S.noise(b.f.x, b.f.y, b.f.z + 45, R.LOUD.radio, 'radio', b.f); } }
  // the reports
  listen(up) {
    const S = this.sim;
    // (heard, not seen: the newest noise of somebody else, if nobody is known near there; a rattle thrown to mislead is reported too)
    for (const b of up) { const h = b.log.at(-1); if (!h?.who || S.t - h.t > EVERY + 0.2 || b.foe || [...this.know].some(([k, q]) => k !== 'heard' && S.t - q.t < 8 && dist(q, h) < 500)) continue; const old = this.know.get('heard'); if (old && old.t >= h.t) continue; this.know.set('heard', { x: h.x, y: h.y, z: h.z ?? b.f.z, t: h.t, vx: 0, vy: 0, yaw: null, by: b }); this.radio(b, up); }
    for (const b of up) { const L = b.last; if (!L || S.t - L.t > EVERY + 0.2) continue; const key = L.o || 'somebody', old = this.know.get(key); if (old && old.t >= L.t) continue; this.know.set(key, { x: L.x, y: L.y, z: L.z, t: L.t, vx: L.vx || 0, vy: L.vy || 0, yaw: L.o ? L.o.yaw : null, by: b });
      if (L.o) this.know.delete('heard'); this.radio(b, up); }
    for (const [k, q] of this.know) if (S.t - q.t > KNOWN || k.dead) this.know.delete(k); this.trail.push(...up.map(b => ({ x: b.f.x, y: b.f.y }))); if (this.trail.length > 60) this.trail.splice(0, this.trail.length - 60);
  }
  near(f) { let best = null, d = 1e9; for (const q of this.know.values()) { const e = dist(q, f) + (this.sim.t - q.t) * 25; if (e < d) { d = e; best = q; } } return best; }
  // what it knows about one of them, as numbers
  sees(b, up) {
    const S = this.sim, f = b.f, q = this.near(f), W = R.WEAPONS[f.weapon], x = new Float64Array(SIZE); let i = 0; const put = v => { x[i++] = v; }, mates = up.filter(m => m !== b), dm = mates.map(m => dist(m.f, f)), g = [f.main, f.special, f.sidearm].find(w => w && R.rounds(f, w) > 0) || f.weapon;
    put(f.hp / 100); put(f.armour / 100); put(f.medkits ? 1 : 0); put(f.stamina / 100); put(W.mag ? f.mag[f.weapon] / R.magOf(f, f.weapon) : 1); put(f.busy ? 1 : 0); put(R.hurtLegs(f) ? 1 : 0); for (const s of ['patrol', 'check', 'search', 'fight']) put(b.state === s ? 1 : 0); for (const s of KINDS) put(b.style === s ? 1 : 0); for (const r of [0, 1, 2]) put(REACH[g] === r ? 1 : 0);
    put(mates.length / 3); const foes = S.fighters.filter(o => !o.dead && o.team !== f.team).length; put(foes / 4); put((S.fighters.filter(o => !o.dead && o.team === f.team).length - foes) / 4); put(this.know.size / 4); put(q ? 1 : 0); put(q ? clamp(dist(q, f) / 1200, 0, 2) : 0); put(q ? clamp((S.t - q.t) / 10, 0, 2) : 0); put(b.foe ? 1 : 0); put(q && q.yaw !== null ? Math.cos(Math.atan2(f.y - q.y, f.x - q.x) - q.yaw) : 0);
    put(dm.length ? clamp(Math.min(...dm) / 1200, 0, 2) : 0); const dq = q ? mates.map(m => dist(m.f, q)) : []; put(dq.length ? clamp(Math.min(...dq) / 1200, 0, 2) : 0); put(q && dq.length ? dq.filter(d => d < dist(f, q)).length / dq.length : 0); put(mates.filter(m => m.foe).length / 3); put(mates.filter(m => m.f.hp < 40).length / 3); put(S.lightAt(f) / 255); put(clamp(S.t / 120, 0, 2));
    for (let k = 0; k < JOBS.length; k++) put(b.duty?.job === k ? 1 : 0); for (const k of [1, 2, 3, 7, 8, 9]) put(mates.filter(m => m.duty?.job === k).length / 3); const weak = mates.filter(m => m.f.hp < 45 || m.foe).map(m => dist(m.f, f)); put(weak.length ? clamp(Math.min(...weak) / 1200, 0, 2) : 2); put(this.raid ? 1 : 0); put(mates.some(m => m.guest) ? 1 : 0); return x;
  }
  // the plain rules, found by measuring (Hush-captain/README): lie in wait until somebody is reported, then round them; the pack has no patience: its nearest goes straight at them. Whoever looks after a person stays near them, and comes when they are hurt or shooting
  rules(b, up) { const q = this.near(b.f), may = (...l) => { for (const j of l) if (this.may[JOBS.indexOf(j)]) return JOBS.indexOf(j); return 0; }, man = this.buddy(b, up); if (man && !b.foe) { if (this.need(man)) return may('help'); if (!q || dist(man.f, b.f) > 600) return may('cover', 'group'); } if (!q) return may('hold', 'free'); const first = !up.some(m => m !== b && dist(m.f, q) < dist(b.f, q)); return first && up.length > 1 ? this.kind === 'pack' ? may('push') : this.kind === 'trapper' ? may('hold') : may('flank') : may('flank'); }
  give(b, up) {
    let k; if (this.net) { const x = this.sees(b, up), v = think(this.net, x), p = new Float64Array(JOBS.length); let top = -1e9, sum = 0; for (let j = 0; j < p.length; j++) if (this.may[j]) top = Math.max(top, v[j]); for (let j = 0; j < p.length; j++) { p[j] = this.may[j] ? Math.exp((v[j] - top) * this.firm) : 0; sum += p[j]; } let r = Math.random() * sum; k = 0; for (let j = 0; j < p.length; j++) { if (!p[j]) continue; k = j; if ((r -= p[j]) <= 0) break; } this.note?.(b, x, k, Math.log(p[k] / sum)); } else k = this.rules(b, up);
    this.order(b, k, up);
  }
  order(b, k, up) {
    const S = this.sim, f = b.f, job = JOBS[k], q = this.near(f), d = b.duty, same = d?.job === k && S.t - d.t < 12 && (!q || !d.q || dist(q, d.q) < 160) && !(d.of && (Math.hypot(d.of.f.x - d.of.x, d.of.f.y - d.of.y) > 200 || (S.t - d.t > 5 && dist(f, d.of.f) > 400))); if (same) return; if (!k) { b.duty = null; b.stance = null; return; }
    let p = null, how = 'walk', stance = null, of = null; const at = (ok, n = 40) => { let best = null, top = -1e9; for (let i = 0; i < n; i++) { const a = S.nav.at(pick(S.nav.places)), v = ok({ x: a[0], y: a[1], z: a[2] }); if (v !== null && v > top) { top = v; best = { x: a[0], y: a[1], z: a[2] }; } } return best; };
    if (job === 'push') { if (!q) return; p = { x: q.x, y: q.y, z: q.z }; how = dist(q, f) > 500 && up.some(m => m !== b && m.foe) ? 'run' : 'walk'; stance = 'close'; }
    else if (job === 'flank') { if (!q) return; const o = up.filter(m => m !== b), a = o.length ? Math.atan2(o.reduce((s, m) => s + m.f.y, 0) / o.length - q.y, o.reduce((s, m) => s + m.f.x, 0) / o.length - q.x) : q.yaw ?? Math.atan2(f.y - q.y, f.x - q.x); how = 'sneak'; p = at(c => { const e = dist(c, q); return e < 90 || e > 520 ? null : -Math.cos(Math.atan2(c.y - q.y, c.x - q.x) - a) - dist(c, f) / 1500; }, 90); }
    else if (job === 'hold') { const far = [150, 320, 600][REACH[f.weapon] ?? 1]; how = 'hide'; stance = 'range'; p = q ? at(c => { const e = dist(c, q), w = dist(c, f); return w > 700 || e < 100 ? null : (S.level.sees({ ...c, z: c.z + 40 }, { x: q.x, y: q.y, z: q.z + 40 }) ? 1 : 0) - Math.abs(e - far) / 500 - w / 700 - S.level.lightAt(c.x, c.y, c.z + 20) / 400; }) : at(c => dist(c, f) > 600 ? null : -S.level.lightAt(c.x, c.y, c.z + 20) / 255 - dist(c, f) / 900); }
    else if (job === 'fallback') { const m = up.filter(m => m !== b).sort((m, n) => dist(m.f, f) - dist(n.f, f))[0]; p = at(c => (q ? Math.min(900, dist(c, q)) / 900 : 0) - dist(c, f) / 1100 - (m ? dist(c, m.f) / 2500 : 0) + (q && !S.level.sees({ ...c, z: c.z + 40 }, { x: q.x, y: q.y, z: q.z + 40 }) ? 0.5 : 0)); }
    else if (job === 'group') { const m = up.filter(m => m !== b).sort((m, n) => (n.guest ? 1 : 0) - (m.guest ? 1 : 0) || dist(m.f, f) - dist(n.f, f))[0]; if (!m) return; of = m.f; if (m.guest) how = dist(m.f, f) > 500 ? 'run' : 'hide'; p = at(c => dist(c, m.f) > 260 ? null : -dist(c, m.f) / 260, 120) || { x: m.f.x, y: m.f.y, z: m.f.z }; }
    else if (job === 'strike') { if (!q) return; const o = up.filter(m => m !== b && m.duty?.job === k && !m.duty.go).map(m => Math.atan2(m.duty.p.y - q.y, m.duty.p.x - q.x)); how = 'hide'; p = at(c => { const e = dist(c, q), a = Math.atan2(c.y - q.y, c.x - q.x); return e < 220 || e > 560 || S.level.sees({ ...c, z: c.z + 40 }, { x: q.x, y: q.y, z: q.z + 40 }) ? null : (o.length ? Math.min(1.6, ...o.map(v => Math.abs(wrap(v - a)))) / 2 : 0) - dist(c, f) / 800; }, 70); if (p) this.raid ||= { t: S.t }; }
    else if (job === 'cover') { const m = up.filter(m => m !== b).sort((m, n) => (n.guest ? 1 : 0) - (m.guest ? 1 : 0) || (n.foe ? 1 : 0) - (m.foe ? 1 : 0) || dist(m.f, f) - dist(n.f, f))[0]; if (!m) return; of = m.f; how = dist(m.f, f) > 500 ? 'run' : 'hide'; stance = 'range'; p = at(c => { const e = dist(c, m.f); return e < 60 || e > 420 ? null : (q && S.level.sees({ ...c, z: c.z + 40 }, { x: q.x, y: q.y, z: q.z + 40 }) ? 0.9 : 0) + (S.level.sees({ ...c, z: c.z + 40 }, { x: m.f.x, y: m.f.y, z: m.f.z + 40 }) ? 0.6 : 0) - S.level.lightAt(c.x, c.y, c.z + 20) / 400 - dist(c, f) / 900; }, 80); }
    else if (job === 'guard') { if (!q) return; const o = up.filter(m => m !== b), cx = o.length ? o.reduce((s, m) => s + m.f.x, 0) / o.length : f.x, cy = o.length ? o.reduce((s, m) => s + m.f.y, 0) / o.length : f.y; how = 'hide'; stance = 'range';
      // (the way it would run: from where it was reported to a place far from the others; this one waits where it sees that way)
      const end = at(c => dist(c, q) < 500 ? null : Math.hypot(c.x - cx, c.y - cy) / 1000 - dist(c, q) / 1500, 16), way = end && S.nav.path(q.x, q.y, end.x, end.y, q.z, end.z), spot = way?.find(v => Math.hypot(v[0] - q.x, v[1] - q.y) > 300); if (!spot) return; const z = S.level.under(spot[0], spot[1], spot[2] ?? q.z); p = at(c => { const e = Math.hypot(c.x - spot[0], c.y - spot[1]); return e > 420 || dist(c, q) < 200 || !S.level.sees({ ...c, z: c.z + 40 }, { x: spot[0], y: spot[1], z: z + 40 }) ? null : -dist(c, f) / 900 - S.level.lightAt(c.x, c.y, c.z + 20) / 400; }, 90); if (p) p.face = { x: spot[0], y: spot[1] }; }
    else if (job === 'help') { const m = up.filter(m => m !== b && (m.f.hp < 45 || m.foe)).sort((m, n) => (n.guest ? 1 : 0) - (m.guest ? 1 : 0) || dist(m.f, f) - dist(n.f, f))[0]; if (!m) return; of = m.f; how = dist(m.f, f) > 350 ? 'run' : 'walk'; const w = q || m.f; p = at(c => { const e = dist(c, m.f); return e > 240 ? null : -dist(c, w) / 700 - dist(c, f) / 1500; }, 110) || { x: m.f.x, y: m.f.y, z: m.f.z }; }
    else p = at(c => Math.min(...this.trail.map(t => dist(t, c)), 1500) / 700 - dist(c, f) / 2200, 24);
    if (!p) return; b.duty = { job: k, t: S.t, p, of: of && { f: of, x: of.x, y: of.y }, q: q && { x: q.x, y: q.y } }; b.assign(job, how, p, stance, p.face || (q && { x: q.x, y: q.y }));
  }
}
