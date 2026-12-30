// The minds of the computer's hunters. STYLES: how each kind hunts (works without any AI). Mind: Qwen, a language model on the
// host's own computer, that leads them: every few seconds it is told what that robot itself has seen and heard, nothing more, and
// answers with where to go and how. Aiming and walking stay with bot.js: a model needs seconds to answer. (No screen needed.)
import * as R from './rules.js';
export const STYLES = {
  ghost:    { name: 'Ghost', about: 'Silent and patient. Creeps through the dark and wants to stand behind you.', creep: 1, hold: 3, chase: 0.7, near: 0.8, guns: ['smg', 'rifle'], fit: { gun: 'silencer', self: 'soles' }, say: 'You are the Ghost: silent, patient, always in the dark. You creep, never run unless you must, and like to come up from behind.' },
  spider:   { name: 'Spider', about: 'Lies in wait in a dark spot and lets you come.', creep: 0.8, hold: 18, chase: 0.2, near: 0.7, guns: ['double', 'chain'], fit: { gun: 'long', self: 'goggles' }, say: 'You are the Spider: you choose a dark spot where others must pass, hide there and wait. You do not run after noises. You change your spot when nothing comes.' },
  brawler:  { name: 'Brawler', about: 'Comes straight at every sound and fights close up.', creep: 0, hold: 0.5, run: true, chase: 1, near: 0.45, guns: ['double', 'saw', 'chain'], fit: { gun: 'long', self: 'plating' }, say: 'You are the Brawler: loud, bold, always moving towards the enemy, happiest at arm\'s length. Even you are not stupid: badly hurt, you break off.' },
  marksman: { name: 'Marksman', about: 'Keeps far away, with a long view and one good shot.', creep: 0.4, hold: 9, chase: 0.4, near: 1.9, guns: ['rifle', 'rocket'], fit: { gun: 'laser', self: 'soles' }, say: 'You are the Marksman: you want distance and a long view, never a brawl. When somebody comes close you fall back to another spot.' },
  fox:      { name: 'Fox', about: 'Tricks you: noise makers, detours, sudden changes.', creep: 0.6, hold: 6, chase: 0.5, near: 1.1, tricks: true, guns: ['plasma', 'smg'], fit: { gun: 'silencer', self: 'goggles' }, say: 'You are the Fox: you deceive. Throw a noise maker, slip away and wait where they will come looking. Never do the same thing twice in a row.' },
};
export const KINDS = Object.keys(STYLES), pickStyle = s => STYLES[s] ? s : s === 'mix' ? KINDS[Math.random() * KINDS.length | 0] : null;
export const gunFor = s => { const g = s ? STYLES[s].guns : R.SPECIALS; return g[Math.random() * g.length | 0]; };

// ---- what it may answer
export const DO = { sneak: 'go there crouched and silent', walk: 'go there at a normal pace', run: 'run there, loud', hide: 'sneak there, then lie in wait', lure: 'throw your noise maker here, then sneak there and hide', stay: 'stay where you are, crouched, and listen' }, FIGHT = { close: 'get close', range: 'keep your distance', flee: 'break off when hurt' };
const RULES = `You lead one robot in Hush, a slow, stealthy first-person deathmatch in dark halls. The last robot standing wins. Light and noise decide: running is heard very far, walking some way, crouching not at all; in the dark you are hard to see; every shot tells everybody where you are. Close-range guns kill at once close up.
You only know what your robot has seen and heard. Each turn you get that. Decide what to do next.
Do: ${Object.entries(DO).map(([k, v]) => `${k} (${v})`).join('; ')}.
Place: one of the listed places. Fight (how to behave once you see somebody): ${Object.entries(FIGHT).map(([k, v]) => `${k} (${v})`).join('; ')}.
Why: your thought in the first person, at most 14 words, in character, no bad language.
Do not go to the same place again and again. Learn from how earlier hunts ended.
Answer with JSON only: {"do":"...","place":"...","fight":"...","why":"..."}`;
export const shape = places => ({ type: 'object', properties: { do: { type: 'string', enum: Object.keys(DO) }, place: { type: 'string', enum: places }, fight: { type: 'string', enum: Object.keys(FIGHT) }, why: { type: 'string', maxLength: 120 } }, required: ['do', 'place', 'fight', 'why'] });
export function read(text, places) {
  const t = String(text).replace(/<think>[\s\S]*?<\/think>/g, ''), a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('no answer in the right form'); const j = JSON.parse(t.slice(a, b + 1)); if (!DO[j.do]) throw new Error('an unknown order');
  return { do: j.do, place: places.includes(j.place) ? j.place : places[0], fight: FIGHT[j.fight] ? j.fight : 'range', why: String(j.why || '').replace(/\s+/g, ' ').trim().slice(0, 120) };
}

// ---- what it is told
// a dozen places spread over the level, always the same
export function spots(level, nav) {
  if (nav.spots) return nav.spots; const P = nav.places.map(p => nav.at(p)), out = [P[0]]; while (out.length < 12 && out.length < P.length) { let best = null, bd = -1; for (const p of P) { const d = Math.min(...out.map(o => Math.hypot(o[0] - p[0], o[1] - p[1]))); if (d > bd) { bd = d; best = p; } } out.push(best); }
  return nav.spots = out.map(([x, y], i) => ({ id: 'P' + (i + 1), x, y, light: level.sectorAt(x, y).light }));
}
const WAY = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'], metres = d => Math.max(1, Math.round(d / 32));
const where = (f, x, y) => { const d = Math.hypot(x - f.x, y - f.y); return d < 60 ? 'right here' : `${metres(d)} m ${WAY[Math.round(Math.atan2(y - f.y, x - f.x) / Math.PI * 4 + 8) % 8]}`; }, lit = l => l < 100 ? 'dark' : l < 165 ? 'dim' : 'bright';
const REACH = { pistol: 'any distance', shotgun: 'deadly close, weak far', saw: 'arm\'s length only', double: 'deadly very close only', chain: 'middle distance', rocket: 'far, dangerous to yourself close', plasma: 'middle distance', smg: 'close and middle', rifle: 'any distance, best far' };
const HEARD = { step: 'steps', open: 'a door', close: 'a door', lift: 'a lift', reload: 'reloading', lure: 'a rattle (perhaps a noise maker)', pain: 'somebody hit', die: 'a robot falling', breath: 'panting', swap: 'a gun being changed', heal: 'repairs', search: 'somebody searching a wreck' };
export function report(bot, level, nav, past = []) {
  const f = bot.f, S = bot.sim, places = spots(level, nav).map(p => ({ ...p })), L = [], ago = t => `${Math.round(S.t - t)} s ago`;
  if (bot.last && S.t - bot.last.t < 60) places.unshift({ id: 'SEEN', x: bot.last.x, y: bot.last.y }); const n = bot.log?.at(-1); if (n && S.t - n.t < 40) places.unshift({ id: 'NOISE', x: n.x, y: n.y }); const w = S.fighters.filter(b => b.dead && b.deadT > 1 && bot.knows?.has(b))[0]; if (w) places.push({ id: 'WRECK', x: w.x, y: w.y });
  L.push(`You: hull ${Math.ceil(f.hp)} of 100${R.hurtLegs(f) ? ', legs damaged (slow)' : ''}${R.hurtArms(f) ? ', arms damaged' : ''}, stamina ${Math.round(f.stamina)}. You stand in a ${lit(S.lightAt(f))} spot${f.low > 0.5 ? ', crouched' : ''}.`);
  L.push(`Weapons: ${R.guns(f).filter(k => k !== 'fist').map(k => `${R.WEAPONS[k].name} (${f.mag[k] ?? 0} loaded; ${REACH[k]})`).join(', ')}. Your robot picks the right one for the distance by itself. Noise makers: ${f.lures}. Repair kits: ${f.medkits}.`);
  const fits = [f.fit.gun, f.fit.self].filter(Boolean).map(k => R.EXTRAS[k].name.toLowerCase()); if (fits.length) L.push(`Fitted: ${fits.join(', ')}.`);
  L.push(bot.foe ? `You SEE ${bot.foe.name} now, ${where(f, bot.foe.x, bot.foe.y)}.` : bot.last && S.t - bot.last.t < 60 ? `Last seen: somebody ${where(f, bot.last.x, bot.last.y)}, ${ago(bot.last.t)}.` : 'You have seen nobody lately.');
  const h = (bot.log || []).filter(e => S.t - e.t < 40).slice(-4).reverse(); L.push(h.length ? 'Heard: ' + h.map(e => `${HEARD[e.kind] || (R.WEAPONS[e.kind] ? 'shots' : 'a noise')} ${where(f, e.x, e.y)}, ${ago(e.t)}`).join('; ') + '.' : 'You have heard nothing lately.');
  L.push(`Others alive: ${S.fighters.filter(o => o !== f && !o.dead).length}. The hunt has lasted ${Math.round(S.t)} s.`);
  L.push('Places: ' + places.map(p => `${p.id}: ${where(f, p.x, p.y)}${p.light !== undefined ? ', ' + lit(p.light) : ''}`).join('; ') + '.');
  if (bot.order && bot.path) L.push(`You are still on your way to ${bot.did.at(-1)?.split(' ')[1]}, ${where(f, bot.order.x, bot.order.y)}: change your mind only for a good reason.`); else if (bot.lurk) L.push('You lie in wait here.');
  if (bot.did?.length) L.push('Your last orders: ' + bot.did.slice(-3).join(', ') + '.'); if (past.length) L.push('Earlier hunts: ' + past.slice(-4).join(' ')); return { text: L.join('\n'), places };
}

export class Mind {
  // ask(body) → the server's answer (tests give their own); base: where the server is
  constructor({ base = 'ai/v1', post = null } = {}) { this.base = base; this.post = post || (async (path, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { const r = await fetch(this.base + path, { signal: c.signal, ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (!r.ok) throw new Error('the server answered ' + r.status); return await r.json(); } finally { clearTimeout(t); } });
    this.model = ''; this.ready = false; this.busy = false; this.wait = 0.5; this.turn = 0; this.failed = 0; this.answers = 0; this.past = {}; this.onStatus = () => {}; }
  async find() { try { const j = await this.post('/models'); this.model = (j.data || j.models || []).map(m => m.id || m.name).filter(Boolean)[0] || ''; } catch (e) { this.model = ''; } this.ready = !!this.model; return this.ready; }
  // how a hunt ended: the next one of the same style remembers it
  ended(bot, text) { if (bot.style) (this.past[bot.style] ??= []).push(text); }
  // something has happened: do not wait for the next turn
  hurry(t = 0.6) { this.wait = Math.min(this.wait, t); }
  tick(dt, bots, level, nav) {
    if (!this.ready || this.busy || (this.wait -= dt) > 0) return; // (one on its way or lying in wait is left in peace for a while, unless something new has happened)
    const l = bots.filter(b => b.led && !b.f.dead && !(b.order && (b.path || b.lurk) && b.sim.t - (b.asked ?? -99) < 14 && !b.log.some(e => e.t > b.asked) && !(b.last?.t > b.asked))); if (!l.length) return; const bot = l[this.turn++ % l.length], S = bot.sim, q = report(bot, level, nav, this.past[bot.style]), ids = q.places.map(p => p.id); this.wait = Math.max(1.5, 5 / l.length); this.busy = true; bot.asked = S.t; const t0 = Date.now();
    this.post('/chat/completions', { model: this.model, temperature: 0.8, max_tokens: 160, stream: false, messages: [{ role: 'system', content: RULES + '\n' + (STYLES[bot.style]?.say || '') }, { role: 'user', content: q.text }], response_format: { type: 'json_schema', json_schema: { name: 'order', strict: true, schema: shape(ids) } }, chat_template_kwargs: { enable_thinking: false } })
      .then(j => { const o = read(j.choices?.[0]?.message?.content ?? '', ids); this.failed = 0; this.answers++; this.took = (Date.now() - t0) / 1000; if (!bot.f.dead && bot.sim === S) bot.obey(o, q.places.find(p => p.id === o.place)); this.onStatus(`Qwen is thinking along (${this.took.toFixed(1)} s an answer).`, true); })
      .catch(e => { this.failed++; this.wait = Math.min(60, 5 * (1 + this.failed)); this.onStatus('Qwen does not answer. The hunters carry on by themselves.', false); }).finally(() => { this.busy = false; });
  }
}
