// The minds of the computer's hunters. STYLES: how each kind hunts (works without any AI). Mind: Qwen, a language model on the
// host's own computer, that plays one of them: every few seconds it is shown what that robot sees (camera) and told what it has heard,
// nothing more, and decides everything: where to go, whether to shoot, hide, peek or flee, which gun. bot.js is only its hands and legs: a model needs seconds to answer. (No screen needed.)
import * as R from './rules.js';
// firm: what it never does outside a fight, whatever happens: 'quiet' never walks upright or runs (but for its life), 'loud' never creeps
export const STYLES = {
  ghost:    { name: 'Ghost', about: 'Silent and patient. Creeps through the dark and wants to stand behind you.', firm: 'quiet', creep: 1, hold: 3, chase: 0.7, near: 0.8, guns: ['smg', 'revolver', 'sniper'], fit: { sight: 'red', mag: 'quick', under: 'grip', muzzle: 'silencer', self: 'soles' }, say: 'You are the Ghost: silent, patient, always in the dark. You creep, never run unless you must, and like to come up from behind.' },
  spider:   { name: 'Spider', about: 'Lies in wait in a dark spot and lets you come.', firm: 'quiet', creep: 1, hold: 40, roam: 800, chase: 0.12, near: 0.7, guns: ['shotgun', 'pistol', 'launcher'], fit: { sight: 'holo', mag: 'long', under: 'laser', muzzle: 'barrel', self: 'mines' }, say: 'You are the Spider: you choose a dark spot where others must pass, hide there and wait. You do not run after noises. You change your spot when nothing comes.' },
  brawler:  { name: 'Brawler', about: 'Comes straight at every sound and fights close up.', firm: 'loud', creep: 0, hold: 0.5, run: true, chase: 1, near: 0.45, guns: ['double', 'pistol', 'saw'], fit: { sight: 'red', mag: 'long', under: 'angled', muzzle: 'brake', self: 'plating' }, say: 'You are the Brawler: loud, bold, always moving towards the enemy, happiest at arm\'s length. You walk or run to every sound; you hardly ever sneak, hide or wait: that bores you. When all is quiet you go through room after room at a walk until you find somebody. Badly hurt, you break off.' },
  marksman: { name: 'Marksman', about: 'Keeps far away, with a long view and one good shot.', creep: 0.4, hold: 9, chase: 0.4, near: 1.9, guns: ['rifle', 'revolver', 'sniper'], fit: { sight: 'p2x', mag: 'quick', under: 'vertical', muzzle: 'barrel', self: 'soles' }, say: 'You are the Marksman: you want distance and a long view, never a brawl. When somebody comes close you fall back to another spot. You go to a spot and stay there a good while, watching. You like the Battle rifle and keep it in your hands.' },
  fox:      { name: 'Fox', about: 'Tricks you: noise makers, detours, sudden changes.', creep: 0.6, hold: 6, chase: 0.5, near: 1.1, tricks: true, guns: ['plasma', 'pistol', 'launcher'], fit: { sight: 'heat', mag: 'quick', under: 'angled', muzzle: 'silencer', self: 'goggles' }, say: 'You are the Fox: you deceive. Throw a noise maker, slip away and wait where they will come looking. Never do the same thing twice in a row; use your noise maker early, and change between walking, hiding and circling.' },
};
export const KINDS = Object.keys(STYLES), pickStyle = s => STYLES[s] ? s : s === 'mix' ? KINDS[Math.random() * KINDS.length | 0] : null;
// what it always carries, in words
export const carries = s => STYLES[s] ? `Carries: ${STYLES[s].guns.map(g => R.WEAPONS[g].name).join(', ')}.` : '';
// what a hunter of this kind takes along: always the same three guns (the user, 2027-01-01); without a style anything
export const setFor = s => R.anySet(s ? STYLES[s].guns : []);

// ---- what it may answer
export const DO = { keep: 'go on with what you are doing', sneak: 'go there crouched and silent', walk: 'go there at a normal pace', run: 'run there, loud', hide: 'sneak there, then lie in wait', lure: 'throw your noise maker here, then sneak there and hide', stay: 'stay where you are, crouched, and listen' };
// how to behave on seeing somebody
export const FIGHT = { shoot: 'shoot at once', close: 'get close and shoot', range: 'keep far away and shoot', wait: 'hold your fire, hidden, until they are close', flee: 'get away' };
export const ALSO = { none: '', reload: 'reload the gun', repair: 'use a repair kit', night: 'switch night vision on or off', mine: 'shoot a sticky mine straight ahead (then keep away from it)', 'peek left': 'look round the corner on your left', 'peek right': 'look round the corner on your right' };
const list = o => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k} (${v})`).join('; ');
const RULES = `You are a robot in Hush, a slow, stealthy first-person deathmatch in dark halls. The last robot standing wins. You make every decision; your body only walks, turns and aims for you. The picture is what you see right now.
Light and noise decide: running is heard very far, walking some way, crouching not at all; in the dark you are hard to see; every shot tells everybody where you are. Close-range guns kill at once close up.
robot: is another live robot in the picture? x: where, 0 is the left edge, 1000 the right edge; 0 if none.
do: ${list(DO)}. place: one of the listed places. To take shots, kits and attachments from a wreck, go to WRECK.
fight, what you do when you see somebody: ${list(FIGHT)}.
gun: the one you want in your hands; "any" lets your hands take what suits the distance. also: ${list(ALSO)}; or none.
why: your thought in the first person, at most 8 words, in character, no bad language.
Your way of hunting (below) comes before all general advice. Do not go to the same place again and again. Use what you have learned.
JSON on one line, nothing else.`;
// what it is told about its picture: without the special sight, and with it
const SEES = ['Look for another live robot: a humanoid figure, standing or crouching, often small, far away or in the dark. Statues in walls, lamps and wrecks on the floor do not count; thin dashed coloured lines are the trails of shots, one end is where the shooter was.', 'Your special sight is on: the place is all grey, a live robot is painted bright pink (magenta), standing or crouching. Usually nobody is there: say true only if you really see pink; grey shapes, thin dashed lines (trails of shots), lights and flames in the sky are not robots.'];
const POWER = `sight: your special sight: off; on; or alert (your body switches it on by itself for a few seconds, whenever you hear or glimpse something near). On: the place is grey and robots shine bright pink, you find nearly all of them; with your normal eyes you miss about half. But it lasts only ${R.SIGHT.max} s, comes back at half that speed while off, and hums: whoever is within 4 m hears it. Have power left when you need it. Your opponent has the same sight.`;
const LOOK = `You are the eyes of a robot in a stealthy first-person shooter. The picture is what it sees right now.
robot: is another live robot in the picture? x: where, 0 is the left edge, 1000 the right edge; 0 if none. fight, if there is one: ${list(FIGHT)}.
JSON on one line, nothing else.`;
const obj = p => ({ type: 'object', properties: p, required: Object.keys(p) }), one = l => ({ type: 'string', enum: l }), SEE = { robot: { type: 'boolean' }, x: { type: 'integer', minimum: 0, maximum: 1000 } };
export const shape = (places, guns = ['any'], also = ['none'], sight = false) => obj({ ...SEE, ...(sight ? { sight: one(['off', 'on', 'alert']) } : {}), do: one(Object.keys(DO)), place: one(places), fight: one(Object.keys(FIGHT)), gun: one(guns), also: one(also), why: { type: 'string', maxLength: 70 } }), GLANCE = obj({ ...SEE, fight: one(Object.keys(FIGHT)) });
const json = text => { const t = String(text).replace(/<think>[\s\S]*?<\/think>/g, ''), a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('no answer in the right form'); return JSON.parse(t.slice(a, b + 1)); }, line = (t, n = 120) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
const seen = j => ({ robot: j.robot === true, x: Math.max(0, Math.min(1000, +j.x || 0)), fight: FIGHT[j.fight] ? j.fight : 'shoot' });
export function read(text, places, guns = ['any'], also = ['none']) {
  const j = json(text); if (!DO[j.do]) throw new Error('an unknown order');
  return { ...seen(j), do: j.do, place: places.includes(j.place) ? j.place : places[0], gun: guns.includes(j.gun) ? j.gun : 'any', also: also.includes(j.also) ? j.also : 'none', sight: ['on', 'off', 'alert'].includes(j.sight) ? j.sight : null, why: line(j.why) };
}

// ---- what it is told
// a dozen places spread over the level, always the same
export function spots(level, nav) {
  if (nav.spots) return nav.spots; const P = nav.places.map(p => nav.at(p)), out = [P[0]]; while (out.length < 12 && out.length < P.length) { let best = null, bd = -1; for (const p of P) { const d = Math.min(...out.map(o => Math.hypot(o[0] - p[0], o[1] - p[1]))); if (d > bd) { bd = d; best = p; } } out.push(best); }
  return nav.spots = out.map(([x, y, z], i) => ({ id: 'P' + (i + 1), x, y, z, light: level.lightAt(x, y, z + 40) }));
}
const WAY = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'], metres = d => Math.max(1, Math.round(d / 32));
const where = (f, x, y) => { const d = Math.hypot(x - f.x, y - f.y); return d < 60 ? 'right here' : `${metres(d)} m ${WAY[Math.round(Math.atan2(y - f.y, x - f.x) / Math.PI * 4 + 8) % 8]}`; }, lit = l => l < 100 ? 'dark' : l < 165 ? 'dim' : 'bright';
const REACH = { pistol: 'close and middle, weak far', revolver: 'any distance, exact: one hit to the head kills', shotgun: 'deadly close, weak far', saw: 'arm\'s length only', double: 'deadly very close only', chain: 'middle distance', rocket: 'far, dangerous to yourself close', plasma: 'middle distance', smg: 'close and middle', rifle: 'any distance, best far', sniper: 'far only, aimed: one hit to the head kills; useless close up', launcher: 'middle distance, thrown in an arc, dangerous to yourself close' };
const HEARD = { step: 'steps', open: 'a door', close: 'a door', lift: 'a lift', reload: 'reloading', lure: 'a rattle (a noise maker: often a trick to draw you out)', pain: 'somebody hit', die: 'a robot falling', breath: 'panting', swap: 'a gun being changed', heal: 'repairs', search: 'somebody searching a wreck' };
const SIDE = ['ahead', 'to the left', 'behind you', 'to the right'], side = (f, x, y) => SIDE[Math.round(Math.atan2(Math.sin(Math.atan2(y - f.y, x - f.x) - f.yaw), Math.cos(Math.atan2(y - f.y, x - f.x) - f.yaw)) / Math.PI * 2 + 4) % 4];
export function report(bot, level, nav, past = [], lessons = []) {
  const f = bot.f, S = bot.sim, places = spots(level, nav).map(p => ({ ...p })), L = [], ago = t => `${Math.round(S.t - t)} s ago`;
  if (bot.last && S.t - bot.last.t < 60) places.unshift({ id: 'SEEN', x: bot.last.x, y: bot.last.y }); const n = bot.log?.at(-1); if (n && S.t - n.t < 40) places.unshift({ id: 'NOISE', x: n.x, y: n.y }); const w = S.fighters.filter(b => b.dead && b.deadT > 1 && bot.knows?.has(b))[0]; if (w) places.push({ id: 'WRECK', x: w.x, y: w.y, body: w });
  L.push(`You: hull ${Math.ceil(f.hp)} of 100${R.hurtLegs(f) ? ', legs damaged (slow)' : ''}${R.hurtArms(f) ? ', arms damaged' : ''}, stamina ${Math.round(f.stamina)}. You stand in a ${lit(S.lightAt(f))} spot${f.low > 0.5 ? ', crouched' : ''}.`);
  L.push(`Weapons: ${R.guns(f).filter(k => k !== 'fist').map(k => `${k} = ${R.WEAPONS[k].name} (${Math.floor(f.mag[k] ?? 0)} loaded, ${Math.floor(f[R.WEAPONS[k].ammo] || 0)} spare; ${REACH[k]})`).join(', ')}. Noise makers: ${f.lures}. Repair kits: ${f.medkits}.${f.busy ? ` Busy: ${f.busy.k}.` : ''}`);
  const fits = Object.values(f.fit).filter(Boolean).map(k => R.EXTRAS[k].name.toLowerCase()); if (fits.length) L.push(`Fitted: ${fits.join(', ')}.`);
  L.push(bot.foe ? `You SEE ${bot.foe.name} now, ${where(f, bot.foe.x, bot.foe.y)}.` : bot.last && S.t - bot.last.t < 60 ? `Last seen: somebody ${where(f, bot.last.x, bot.last.y)}, ${ago(bot.last.t)}.` : 'You have seen nobody lately.');
  const h = (bot.log || []).filter(e => S.t - e.t < 40).slice(-4).reverse(); L.push(h.length ? 'Heard: ' + h.map(e => `${HEARD[e.kind] || (R.WEAPONS[e.kind] ? 'shots' : 'a noise')} ${where(f, e.x, e.y)}, ${ago(e.t)}`).join('; ') + '.' : 'You have heard nothing lately.');
  if (bot.scheme) L.push('Your plan for this hunt: ' + bot.scheme); { const m = S.fighters.filter(o => R.mates(f, o) && !o.dead); if (f.team !== null) L.push(`You are in team ${R.TEAMS[f.team]}. The ${R.TEAMS[f.team].toLowerCase()} robots are your team (${m.length} beside you): never fight them and do not report them. Your opponents are ${R.TEAMS[1 - f.team].toLowerCase()}.`); }
  L.push(`Opponents alive: ${S.fighters.filter(o => o !== f && !o.dead && !R.mates(f, o)).length}. The hunt has lasted ${Math.round(S.t)} s.`);
  L.push('Places: ' + places.map(p => `${p.id}: ${where(f, p.x, p.y)}, ${side(f, p.x, p.y)}${p.light !== undefined ? ', ' + lit(p.light) : ''}`).join('; ') + '.');
  if (bot.order && bot.path) L.push(`You are still on your way to ${bot.did.at(-1)?.split(' ')[1]}, ${where(f, bot.order.x, bot.order.y)}: keep on, unless there is a good reason to change your mind.`); else if (bot.lurk) L.push('You lie in wait here.');
  if (bot.did?.length) L.push('Your last orders: ' + bot.did.slice(-3).join(', ') + '.'); if (past.length) L.push('Earlier hunts: ' + past.slice(-4).join(' ')); if (lessons.length) L.push('What you have learned about your opponent:\n' + lessons.map(l => '- ' + l).join('\n')); 
  const guns = ['any', ...R.guns(f).filter(k => k !== 'fist' && R.rounds(f, k) > 0)], also = ['none']; if (R.WEAPONS[f.weapon].mag && f.mag[f.weapon] < R.magOf(f, f.weapon) && f[R.WEAPONS[f.weapon].ammo] > 0) also.push('reload'); if (f.medkits && (f.hp < 85 || R.hurtLegs(f) || R.hurtArms(f))) also.push('repair'); if (f.fit.self === 'goggles' && (f.night || f.battery > 0)) also.push('night'); if (f.mines > 0 && !f.busy) also.push('mine'); for (const [k, w] of [['peek left', -1], ['peek right', 1]]) if (!f.busy && S.corner(f, w)) also.push(k);
  if (f.night) L.push('Night vision is on.'); if (S.special !== false) L.push(`Special sight: ${f.sight ? 'on' : 'off'}, power for ${Math.floor(f.power)} s.`); return { text: L.join('\n'), places, guns, also };
}

// Lessons and how hunts ended stay on this computer (store: localStorage in the game).
// The journal: a file on the host's computer (qwen-journal.md, through play-server.py), which a person may read and change too.
const KEEP = 'hush.qwen', MOST = 12, HUNTS = 40;
const KNOW = '## What I know about my opponent', MINE = '## My hunts';
export function toJournal(m) { return `# Qwen's journal\n\nI write this after every hunt and read it before the next one. You may read it, correct it or delete lines.\n\nWon ${m.won}, lost ${m.lost}.\n\n${KNOW}\n\n${m.lessons.map(l => '- ' + l).join('\n') || '(nothing yet)'}\n\n${MINE}\n\n${m.hunts.map(l => '- ' + l).join('\n') || '(none yet)'}\n`; }
export function fromJournal(text) {
  const out = { won: 0, lost: 0, lessons: [], hunts: [] }; let at = null; for (const l of String(text).split(/\r?\n/)) { const s = /^Won (\d+), lost (\d+)/i.exec(l); if (s) { out.won = +s[1]; out.lost = +s[2]; } if (/^#/.test(l)) at = /know/i.test(l) ? 'lessons' : /hunts/i.test(l) ? 'hunts' : null; const b = /^\s*[-*]\s+(.+)/.exec(l); if (at && b) out[at].push(line(b[1], 240)); }
  out.lessons = out.lessons.slice(-MOST); out.hunts = out.hunts.slice(-HUNTS); return out;
}
export class Mind {
  // post(path, body) → the server's answer (tests give their own); base: where the server is
  // camera(bot) → Promise of { url, people: [{ o, x }] }: the picture its robot sees, and who really stands where in it (set by main.js)
  constructor({ base = 'ai/v1', post = null, store = null } = {}) { this.base = base; this.post = post || (async (path, body) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { const r = await fetch(this.base + path, { signal: c.signal, ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) }); if (!r.ok) throw new Error('the server answered ' + r.status); return await r.json(); } finally { clearTimeout(t); } });
    this.model = ''; this.ready = false; this.busy = false; this.wait = 0.5; this.turn = 0; this.failed = 0; this.answers = 0; this.looks = 0; this.waited = 0; this.camera = null; this.next = null; this.store = store; this.queue = Promise.resolve(); this.onStatus = () => {}; this.onLesson = () => {}; this.load(); }
  // ---- memory
  load() { let m = null; try { m = JSON.parse(this.store?.getItem(KEEP) || 'null'); } catch (e) { m = null; } const strings = (l, n) => Array.isArray(l) ? l.filter(t => typeof t === 'string').map(t => line(t, 200)).slice(-n) : []; this.lessons = strings(m?.lessons, MOST); this.hunts = strings(m?.hunts, HUNTS); this.recall(); this.won = +m?.won || 0; this.lost = +m?.lost || 0; }
  // how the last hunts of each style went
  recall() { this.past = {}; for (const k of KINDS) this.past[k] = this.hunts.filter(h => h.includes(`, ${STYLES[k].name}, `)).slice(-4).map(h => h.slice(h.indexOf(`, ${STYLES[k].name}, `) + STYLES[k].name.length + 4)); }
  save() { try { this.store?.setItem(KEEP, JSON.stringify({ lessons: this.lessons, hunts: this.hunts, won: this.won, lost: this.lost })); } catch (e) { /* no room: it forgets */ } if (this.file) this.wrote = Promise.resolve(this.wrote).then(() => this.post('/journal', { text: toJournal(this) })).catch(() => {}); }
  // read the journal again: before every hunt, for a person may have changed it
  async open() {
    let j; try { await this.wrote; j = await this.post('/journal'); } catch (e) { j = null; } this.file = typeof j?.text === 'string'; if (!this.file) return;
    if (j.text.trim()) { Object.assign(this, fromJournal(j.text)); this.recall(); this.onLesson(); } else if (this.lessons.length || this.hunts.length) this.save();
  }
  forget() { this.lessons = []; this.hunts = []; this.recall(); this.won = this.lost = 0; this.era = (this.era || 0) + 1; this.save(); }
  async find() { try { const j = await this.post('/models'); this.model = (j.data || j.models || []).map(m => m.id || m.name).filter(Boolean)[0] || ''; } catch (e) { this.model = ''; } this.ready = !!this.model; this.failed = 0; if (this.ready) await this.open(); return this.ready; }
  // one question; they are asked one after the other
  ask(system, text, schema, { url = null, max = 160, temp = 0.7 } = {}) {
    const go = () => this.post('/chat/completions', { model: this.model, temperature: temp, max_tokens: max, stream: false, messages: [{ role: 'system', content: system }, { role: 'user', content: url ? [{ type: 'image_url', image_url: { url } }, { type: 'text', text }] : text }], response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } }, chat_template_kwargs: { enable_thinking: false } }).then(j => j.choices?.[0]?.message?.content ?? '');
    const p = this.queue.then(go); this.queue = p.catch(() => {}); return p;
  }
  // how a hunt ended. It is remembered, and Qwen writes down one thing it has learned from it
  ended(bot, won, how) { return this.ending = this.write(bot, won, how).catch(() => {}); }
  async write(bot, won, how) {
    const st = bot.style; if (!st || !bot.led) return; if (this.ready && this.file) await this.open(); const era = this.era, d = new Date(), two = n => String(n).padStart(2, '0'), text = `${won ? 'won' : 'lost'} ${how}, last order: ${bot.did.at(-1) || 'none'}`;
    this.hunts.push(`${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}, ${STYLES[st].name}, ${text}${bot.scheme ? `. My plan was: ${bot.scheme}` : ''}`); this.hunts = this.hunts.slice(-HUNTS); this.recall(); won ? this.won++ : this.lost++; this.save(); if (!this.ready) return;
    try {
      const old = this.lessons.map((l, i) => `${i + 1}. ${l}`).join('\n') || '(none yet)', j = json(await this.ask(`You are a robot in Hush, a slow, stealthy first-person deathmatch, and always hunt the same human player. After each hunt you may note one lesson about how this player behaves or what works against them, to use in the next hunts. A rattle is a noise maker the player throws as a trick, to draw you out. The notes after a colon are your own thoughts, not facts about the player. A lesson needs a fact: something you saw, heard, or how it ended. Never guess; if there is no such fact, or it is already in your lessons, give an empty lesson. One plain sentence of at most 20 words, no place numbers unless they matter. replaces: the number of an older lesson that is now wrong or says the same, or 0. JSON on one line.`, `Your lessons so far:\n${old}\n\nDiary of this hunt:\n${bot.diary.slice(-24).join('\n')}\nYou ${text}.`, obj({ lesson: { type: 'string', maxLength: 180 }, replaces: { type: 'integer', minimum: 0, maximum: MOST } }), { max: 90, temp: 0.4 }));
      const l = line(j.lesson, 180); if (l.length < 8 || era !== this.era) return; const k = (j.replaces | 0) - 1; if (this.lessons[k]) this.lessons.splice(k, 1); if (!this.lessons.includes(l)) this.lessons.push(l); this.lessons = this.lessons.slice(-MOST); this.save(); this.onLesson(l);
    } catch (e) { /* no lesson this time */ }
  }
  // before a hunt it reads its journal, makes a plan from it, and chooses its weapon and attachments
  async prepare(style) {
    if (!this.ready || !STYLES[style]) return; const me = this.next = { style, kit: null }; try {
      await this.ending; if (this.file) await this.open();
      const j = json(await this.ask(`You are a robot in Hush, a slow, stealthy first-person deathmatch. ${STYLES[style].say} Before the next hunt you read your journal. plan: what you will do this time and why, from what the journal shows: repeat what won, change what lost; one sentence of at most 25 words, first person, no place numbers. Then choose what you take along for that plan: a side arm, a main gun, a specialty gun, and the attachments. JSON on one line.`, `${R.PLACES.map(p => `${R.SETNAMES[p]} (${p}): ${R.SET[p].map(k => `${k} = ${R.WEAPONS[k].name}: ${R.WEAPONS[k].about}`).join(' ')}`).join('\n')}\n${R.FITPLACES.map(p => `${R.FITNAMES[p]} (${p}): ${R.SLOTS[p].map(k => `${k}: ${R.EXTRAS[k].about}`).join(' ')}`).join('\n')}\n\nYour journal:\n${toJournal({ ...this, hunts: this.hunts.slice(-15) })}`, obj({ plan: { type: 'string', maxLength: 200 }, sidearm: one(R.SET.sidearm), main: one(R.SET.main), special: one(R.SET.special), ...Object.fromEntries(R.FITPLACES.map(p => [p, one(R.SLOTS[p])])) }), { max: 120, temp: 0.8 }));
      if (R.PLACES.every(p => R.SET[p].includes(j[p]))) me.kit = { set: R.goodSet(j), fit: R.goodFit(j), plan: line(j.plan, 200) };
    } catch (e) { /* then it takes what its kind likes */ }
  }
  take(style) { const n = this.next; if (!n?.kit || (style && n.style !== style)) return null; this.next = null; return n; }
  // something has happened: do not wait for the next turn
  hurry(t = 0.05, bot = null) { this.wait = Math.min(this.wait, t); if (bot) bot.fresh = true; }
  tick(dt, bots, level, nav) {
    const l = this.ready ? bots.filter(b => b.led && !b.f.dead) : []; this.waited = this.busy ? this.waited + dt : 0;
    // while Qwen does not answer, a robot has the ordinary eyes and wits of the game
    for (const b of bots) b.eyed = b.led && !!this.camera && this.ready && !this.failed && this.waited < 8;
    if (l.some(b => (b.cue && !b.cued) || b.wake)) this.hurry(); for (const b of l) b.wake = false; for (const b of l) b.cued = b.cue;
    for (const b of l) if (!b.scheme && this.next?.kit && this.next.style === b.style) { b.scheme = this.next.kit.plan; this.next = null; }
    if (this.busy || (this.wait -= dt) > 0 || !l.length) return; const bot = l[this.turn++ % l.length], S = bot.sim; this.busy = true; const t0 = Date.now(), t1 = S.t;
    // a quick look, or (every few seconds, or when something has happened) a thought about it all
    const think = !this.camera || bot.fresh || S.t - (bot.asked ?? -99) > (bot.foe ? 6 : bot.path || bot.lurk ? 9 : 4); if (think) { bot.asked = S.t; bot.fresh = false; }
    const live = () => bot.sim === S && !bot.f.dead;
    (async () => {
      const pic = this.camera ? await this.camera(bot) : null; if (!live()) return; let a;
      if (think) { const q = report(bot, level, nav, this.past[bot.style], this.lessons), ids = q.places.map(p => p.id); a = read(await this.ask(RULES + '\n' + (S.special !== false ? POWER + '\n' : '') + (STYLES[bot.style]?.say || ''), (pic ? SEES[pic.special ? 1 : 0] + '\n' : '') + q.text, shape(ids, q.guns, q.also, S.special !== false), { url: pic?.url }), ids, q.guns, q.also); if (live()) { bot.saw(a, pic, t1); if (!bot.fresh) /* (hit while it was thinking: that thought is out of date) */ bot.obey(a, q.places.find(p => p.id === a.place)); } }
      else { const f = bot.f, state = bot.foe ? `You are fighting a robot ${metres(Math.hypot(bot.foe.x - f.x, bot.foe.y - f.y))} m away${bot.holding ? ', it has not noticed you as far as you know, and you hold your fire' : ''}.` : bot.lurk ? 'You lie in wait.' : bot.cue ? 'Something moved in the corner of your eye.' : 'You are on your way.'; a = seen(json(await this.ask(LOOK + '\n' + (STYLES[bot.style]?.say || ''), `${SEES[pic?.special ? 1 : 0]}\n${state} Hull ${Math.ceil(f.hp)} of 100, in hand: ${f.weapon}.`, GLANCE, { url: pic?.url, max: 40, temp: 0.2 }))); this.looks++; if (live()) bot.saw(a, pic, t1); }
      this.failed = 0; this.answers++; this.took = (Date.now() - t0) / 1000; this.wait = Math.max(this.wait, 0) + (bot.foe || bot.cue ? 0.05 : 0.2); if (bot.fresh) this.wait = 0.05; bot.cue = false; this.onStatus(`Qwen is playing (${this.took.toFixed(1)} s an answer).`, true);
    })().catch(e => { this.error = String(e); this.failed++; this.wait = Math.min(60, 5 * (1 + this.failed)); this.onStatus('Qwen does not answer. The contestants carry on by themselves.', false); }).finally(() => { this.busy = false; });
  }
}
