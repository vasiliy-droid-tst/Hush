// THE numbers of the game: weapons, wounds, stamina, noise and being seen. Change the feel here. (No screen needed.)
export const MOVE = { walk: 118, run: 250, crouch: 56, eye: 45, eyeLow: 27 };
export const STAMINA = { max: 100, run: 16, legs: 2, walk: 9, still: 13, crouch: 18, winded: 4, again: 25 };      // a full ring runs for about 6 seconds
// damage, seconds between shots, magazine, seconds to reload (each: shell by shell), spread (radians), pellets, how far it is heard
export const WEAPONS = {
  fist:    { name: 'Fist', dmg: 18, every: 0.55, reach: 58, back: 5, loud: 170, hit: 320, draw: 0.5 },      // back: from behind it kills
  pistol:  { name: 'Pistol', recoil: [0.005, 0.013], dmg: 28, every: 0.18, auto: true, mag: 12, ammo: 'bullets', reload: 1.8, climb: 0.03, spread: 0.055, aimed: 0.016, zoom: 0.68, loud: 2300, draw: 0.8, more: { bullets: 12 }, about: 'Fires as long as you hold the trigger, but strays: good near, luck across a hall. Quick to draw. Shares its bullets with the Submachine gun and the Battle rifle.' },
  shotgun: { name: 'Pump shotgun', recoil: [0.012, 0.062], dmg: 17, pellets: 9, every: 1.05, mag: 4, ammo: 'shells', reload: 0.75, each: true, spread: 0.08, aimed: 0.045, zoom: 0.8, loud: 3200, draw: 1.1, full: 130, weak: 370, least: 0.12, more: { shells: 6 }, about: 'One blast close up kills. The pellets spread and lose their force: across a room it only stings. Loads shell by shell.' },
  // more: what goes into the pocket with it; ammo 'for_…', 'rounds', 'cells': shots for this weapon alone (one pocket for each specialty gun, as one can carry several). auto: keeps going while held; fly: a thing that flies, so fast
  saw:     { name: 'Power cutter', recoil: [0.004, 0.001], special: true, dmg: 15, every: 0.11, auto: true, reach: 62, mag: 60, ammo: 'for_saw', spare: 60, reload: 2, loud: 1700, idle: 420, draw: 1.1, about: 'Kills at arm\'s length in a second. A motor saw with a cutting disc: hums while you hold it, roars when it cuts. Two tanks, 6 seconds each.' },
  double:  { name: 'Double shotgun', recoil: [0.02, 0.09], special: true, dmg: 17, pellets: 14, every: 0.45, mag: 2, ammo: 'shells', more: { shells: 8 }, reload: 2.6, spread: 0.13, aimed: 0.09, zoom: 0.85, loud: 3600, draw: 1.2, full: 90, weak: 260, least: 0.08, about: 'Two shots that kill even somebody crouching, very close only. Then a long reload. Eight more shells.' },
  chain:   { name: 'Machine gun', recoil: [0.016, 0.024], special: true, dmg: 19, every: 0.1, auto: true, mag: 40, ammo: 'for_chain', spare: 30, reload: 5.5, brace: 0.7, climb: 0.11, spread: 0.075, aimed: 0.034, zoom: 0.8, loud: 2500, draw: 1.3, about: '40 bullets in 4 seconds, 30 more to load. Kicks harder than any other automatic gun and strays more with every shot: near, or a few shots at a time. Firing slows you down, and a new belt takes very long.' },
  rocket:  { name: 'Rocket launcher', recoil: [0.01, 0.055], special: true, dmg: 50, every: 1.2, mag: 1, ammo: 'for_rocket', spare: 2, reload: 2.4, fly: 640, blast: 135, radius: 170, spread: 0.012, aimed: 0.003, zoom: 0.75, loud: 2600, draw: 1.4, about: 'One rocket at a time, two more to load. The blast ignores crouching, and hurts you too if you stand near.' },
  plasma:  { name: 'Arc rifle', recoil: [0.004, 0.0075], special: true, dmg: 21, every: 0.12, auto: true, mag: 20, ammo: 'cells', more: { cells: 20 }, reload: 2, fly: 900, spread: 0.028, aimed: 0.01, zoom: 0.75, loud: 1900, draw: 1.1, about: '20 fast glowing shots, 20 more to load. They light up the room, and you.' },
  // light: how little moving spoils the aim (1: like a rifle, less: easier)
  smg:     { name: 'Submachine gun', recoil: [0.0055, 0.0075], special: true, dmg: 14, every: 0.075, auto: true, mag: 25, ammo: 'bullets', reload: 1.5, more: { bullets: 25 }, light: 0.35, climb: 0.025, spread: 0.05, aimed: 0.024, zoom: 0.8, loud: 1700, draw: 0.6, full: 220, weak: 620, least: 0.3, about: 'Small and very fast. Quick to draw, steady while you walk, not as loud as the rest. Weak across a hall. Shares bullets with the pistol; 25 more.' },
  rifle:   { name: 'Battle rifle', recoil: [0.005, 0.021], special: true, dmg: 25, every: 0.15, auto: true, mag: 20, ammo: 'bullets', reload: 2.3, more: { bullets: 10 }, climb: 0.055, lean: -0.004, spread: 0.055, aimed: 0.008, zoom: 0.66, loud: 2900, draw: 1.15, about: 'Heavy and hard-hitting at any distance. Climbs when you hold the trigger: fire two or three at a time. Shares bullets with the pistol; 10 more.' },
  // scope: aimed, you look through it; up: how much longer it takes to bring it to the eye
  sniper:  { name: 'Sniper rifle', recoil: [0.008, 0.045], special: true, scope: true, up: 1.8, dmg: 80, every: 1.3, mag: 5, ammo: 'for_sniper', spare: 5, reload: 2.8, spread: 0.11, aimed: 0.0008, zoom: 0.24, loud: 3700, draw: 1.5, about: 'One shot to the head kills, two to the body. Aim to look through the scope: four times nearer, but you see nothing beside it. Useless from the hip, slow to raise, and heard everywhere. Five shots, five more to load.' },
  // one shot for each pull of the trigger, and it goes exactly where you aim (the user, 2026-12-31)
  revolver: { name: 'Revolver', recoil: [0.007, 0.046], special: true, dmg: 56, every: 0.5, mag: 6, ammo: 'rounds', more: { rounds: 12 }, reload: 2.7, light: 0.8, spread: 0.03, aimed: 0.0015, zoom: 0.6, loud: 3100, draw: 0.85, about: 'One shot for each pull of the trigger, very exact, as hard far away as close up. One to the head kills, three to the body. Kicks hard and is heard far. Six shots, twelve more to load.' },
  // lobs: throws grenades (GRENADE below) in an arc
  launcher: { name: 'Grenade launcher', recoil: [0.008, 0.045], special: true, lobs: true, dmg: 74, every: 0.9, mag: 6, ammo: 'for_launcher', spare: 3, reload: 3.6, spread: 0.022, aimed: 0.006, zoom: 0.85, loud: 1500, draw: 1.35, about: 'Six grenades in a turning drum, three more to load. They fly in an arc and bounce: aim above whoever is far off, or round a corner. They burst on a robot or after 1.8 seconds, and hurt you too.' },
};
// ---- kinds of game. In teams nobody can hurt a team-mate (yourself you can), and mines let them pass
// a mission together: seconds to help somebody up, and the health they get up with
// an acid suit from a rack in a mission: so many seconds without burns; the rack never runs empty (a new one when less than `again` is left)
export const SUIT = { time: 60, again: 40 };
export const HELP = { time: 3, hp: 40 };
export const TYPES = { duel: 'Duel, 1 against 1', all: 'Free for all', team: 'Team deathmatch', hill: 'King of the hill' }, TEAMS = ['Blue', 'Red'], sided = k => k === 'team' || k === 'hill';
export const mates = (a, b) => !!a && !!b && a !== b && a.team !== null && a.team === b.team;
// ---- attachments (only when switched on before the game; the user's list, 2027-01-01): four places on the guns (sight, magazine, under the barrel, muzzle; each
// counts for every gun it fits) and one on yourself. on: the weapons it fits
// zoom: of what the gun shows by itself when aimed, or `own`: that much of the plain picture; glass: one looks through a round glass; up: how long it takes to raise
// pull: what is left of the kick, held: the same but only aimed; aims: speed of raising; walks: pace while aiming; far: how much further it keeps its force; true: spread left when aimed
const MOSTLY = ['pistol', 'shotgun', 'double', 'chain', 'plasma', 'smg', 'rifle', 'revolver'], LONG = ['shotgun', 'double', 'smg', 'rifle', 'plasma'];
export const EXTRAS = {
  red:      { slot: 'sight', name: 'Red eye sight', on: MOSTLY, zoom: 1 / 1.15, up: 0.8, about: 'A small window with a red point. The quickest sight: at your eye a fifth sooner, a little nearer (1.15 times). Close and middle distance.' },
  holo:     { slot: 'sight', name: 'Holo sight', on: ['shotgun', 'chain', 'plasma', 'smg', 'rifle'], zoom: 1 / 1.3, up: 0.9, bulk: 1.1, about: 'A large clear window with a ring and a point: 1.3 times nearer, at your eye a tenth sooner. A heavy block: the gun comes up a little slower when you draw it.' },
  p2x:      { slot: 'sight', name: '2x scope', on: ['plasma', 'smg', 'rifle'], zoom: 1 / 2, glass: true, up: 1.15, about: 'Twice as near, for long halls. You see nothing beside the glass, and it takes a little longer to raise.' },
  heat:     { slot: 'sight', name: 'Thermal scope', on: ['plasma', 'smg', 'rifle'], zoom: 1 / 2.1, glass: true, up: 1.25, about: 'Twice as near, and while you aim everybody glows with warmth, however dark it is. Not through walls. N while aiming switches the warmth off and on. Slower to raise.' },
  scope:    { slot: 'sight', name: 'Sniper scope', on: ['plasma', 'rifle'], own: 0.25, glass: true, glint: true, up: 1.5, about: 'Four times nearer. But it is slow to raise, and the glass flashes: whoever you aim at can see it, even in the dark.' },
  long:     { slot: 'mag', name: 'Drum magazine', on: ['pistol', 'shotgun', 'chain', 'plasma', 'smg', 'rifle'], about: 'Half as many shots again before reloading. No extra ammunition; reloading takes longer and the gun comes up slower.' },
  quick:    { slot: 'mag', name: 'Speed magazine', on: [...MOSTLY, 'sniper', 'launcher', 'rocket'], about: 'Reloading takes a third less time.' },
  angled:   { slot: 'under', name: 'Angled grip', on: LONG, aims: 0.65, about: 'The gun is at your eye a third sooner.' },
  vertical: { slot: 'under', name: 'Upright grip', on: LONG, held: 0.65, about: 'Aimed, the gun kicks a third less and strays less when you keep firing.' },
  laser:    { slot: 'under', name: 'Laser pointer', on: MOSTLY, about: 'Shots from the hip stray only half as far. But everybody can see the dot and the beam, and you are easier to spot.' },
  grip:     { slot: 'under', name: 'Speed grip', on: LONG, walks: 0.62, about: 'You walk much faster while aiming.' },
  brake:    { slot: 'muzzle', name: 'Muzzle brake', on: [...MOSTLY, 'sniper'], pull: 0.72, about: 'The gun kicks a quarter less, aimed or not.' },
  silencer: { slot: 'muzzle', name: 'Silencer', on: ['pistol', 'smg', 'rifle'], about: 'Pistol, Submachine gun, Battle rifle: heard only close by, no flash and no coloured trail. Hits 15% less hard, and the gun comes up slower.' },
  barrel:   { slot: 'muzzle', name: 'Extended barrel', on: ['pistol', 'shotgun', 'double', 'smg', 'rifle', 'revolver'], far: 1.4, true: 0.7, about: 'Shots keep their force almost half as far again and stray less when aimed. The gun comes up a little slower.' },
  goggles:  { slot: 'self', name: 'Night vision', about: 'Press N to see in the dark. The battery lasts 45 seconds in all. Bright rooms blind you, and the goggles glow and hum a little.' },
  soles:    { slot: 'self', name: 'Soft soles', about: 'Your steps carry about half as far. You run a little slower.' },
  plating:  { slot: 'self', name: 'Extra plating', about: 'Arms and legs take about half the damage. Your steps are louder and running tires you sooner.' },
  mines:    { slot: 'self', name: 'Mine gun', about: 'Press X to spit one of two sticky mines where you aim. It clings to the first wall, ceiling or floor it hits and is live after 1.5 seconds. Mines burst when somebody else walks or runs near; who crouches can sneak past. A small light blinks on them, a shot sets them off, and the blast hurts you too.' },
};
export const SLOTS = { sight: ['red', 'holo', 'p2x', 'heat', 'scope'], mag: ['long', 'quick'], under: ['angled', 'vertical', 'laser', 'grip'], muzzle: ['brake', 'silencer', 'barrel'], self: ['goggles', 'soles', 'plating', 'mines'] }, FITPLACES = Object.keys(SLOTS), BATTERY = 45, FIT = 2.5;       // (sent by number online: only add at the end)
export const FITNAMES = { sight: 'Sight', mag: 'Magazine', under: 'Under the barrel', muzzle: 'Muzzle', self: 'On yourself' };
// (mines stick to the first wall, ceiling or floor they hit; from a ceiling the blast goes `above` far, and it feels bodies up to `high` below it)
// what they throw and lay. fuse, arm: seconds; near: how close somebody on foot sets a mine off; under: how close when crouching
export const GRENADE = { fly: 700, up: 90, fuse: 1.8, blast: 74, radius: 160 }, MINE = { count: 2, fly: 640, up: 60, arm: 1.5, near: 62, under: 20, wait: 0.3, blast: 80, radius: 120, above: 185, high: 100 };
// how somebody went down, in words: with what, where it hit, from how far (32 units are a metre)
// acid one cannot walk out of burns, as Doom's own does (sector kinds 4, 5, 7, 11, 16): so much every so many seconds
export const ACID = { kinds: [4, 5, 7, 11, 16], dmg: 11, mild: 5, every: 0.5 };
export const fell = (e, own = false) => { if (e.w === 'acid') return 'the acid'; const k = called(e.w).toLowerCase(), b = e.by, blast = ['mine', 'grenade', 'rocket'].includes(e.w), d = b && Math.round(Math.hypot(b.x - e.f.x, b.y - e.f.y) / 32); return (own ? `your own ${k}` : `with the ${k}`) + (e.zone === 'head' && !blast ? ', in the head' : '') + (!own && d > 1 && !['fist', 'saw', 'mine'].includes(e.w) ? `, from ${d} m` : ''); };
export const called = k => WEAPONS[k]?.name || { grenade: 'Grenade', mine: 'Mine', acid: 'Acid' }[k] || 'Gun';
export const fitted = (f, name, w = f.weapon) => { const e = EXTRAS[name]; return f.fit[e.slot] === name && (!e.on || e.on.includes(w)); };
// what one piece does for this gun, or `none` when there is no such piece on it
const does = (f, slot, what, none = 1, w = f.weapon) => { const n = f.fit[slot]; return n && fitted(f, n, w) ? EXTRAS[n][what] ?? none : none; };
// how near everything seems when aimed (1: as always, 0.5: twice as near), and does one look through a round glass
export const zoomOf = (f, k = f.weapon) => does(f, 'sight', 'own', (WEAPONS[k].zoom || 1) * does(f, 'sight', 'zoom', 1, k), k);
export const glass = (f, k = f.weapon) => WEAPONS[k].scope ? 'sniper' : does(f, 'sight', 'glass', false, k) ? f.fit.sight : '';
// the warm picture of the thermal scope; the flash of a sniper scope towards somebody in front of it
export const warm = f => f.aim > 0.8 && !f.cold && !f.dead && fitted(f, 'heat');
export const glint = (f, to) => f.aim > 0.7 && !f.dead && !!does(f, 'sight', 'glint', false) && (!to || Math.cos(Math.atan2(to.y - f.y, to.x - f.x) - f.yaw) > 0.94);
export const aimTime = f => AIM.up * (WEAPONS[f.weapon].up || 1) * slow(f) * does(f, 'sight', 'up') * does(f, 'under', 'aims');
export const aimPace = f => does(f, 'under', 'walks', AIM.pace);
export const loadTime = f => { const w = WEAPONS[f.weapon]; return w.reload * slow(f) * (fitted(f, 'long') && !w.each ? 1.25 : fitted(f, 'quick') ? 0.67 : 1); };
export const reachOf = f => does(f, 'muzzle', 'far');
export const magOf = (f, k) => { const m = WEAPONS[k].mag; return m && fitted(f, 'long', k) ? Math.round(m * 1.5) : m; };
export const loudOf = (f, k) => WEAPONS[k].loud * (fitted(f, 'silencer', k) ? 0.2 : 1);
export const steps = f => f.big ? GIANT.steps : f.fit.self === 'soles' ? 0.55 : f.fit.self === 'plating' ? 1.3 : 1;
export const beam = f => fitted(f, 'laser') && !f.dead && !f.busy && f.carry < 0.4;       // is its laser to be seen
export const softer = f => fitted(f, 'silencer') ? 0.85 : 1, tires = f => f.fit.self === 'plating' ? 1.3 : 1, limbs = (f, zone) => zone in f.wounds && f.fit.self === 'plating' ? 0.55 : 1;       // what is left of a hit; how fast running tires; what arms and legs take
const heavy = (f, k) => does(f, 'sight', 'bulk', 1, k) * (fitted(f, 'silencer', k) ? 1.2 : 1) * (fitted(f, 'long', k) ? 1.2 : 1) * (fitted(f, 'barrel', k) ? 1.12 : 1);
// what does not go into the magazine goes back into the pocket
export function trim(f) { for (const k in f.mag) { const w = WEAPONS[k], over = f.mag[k] - magOf(f, k); if (over > 0 && w.ammo) { f.mag[k] -= over; f[w.ammo] += over; } } return f; }
// other attachments on the guns in the middle of a game (King of the hill). What one wears oneself stays as it is
export const GUNFITS = FITPLACES.filter(p => p !== 'self'), REFIT = 1.2;
export function refit(f, q) { const g = goodFit(q); f.fit = { ...f.fit, ...Object.fromEntries(GUNFITS.map(p => [p, g[p]])) }; f.cold = false; return trim(f); }
// (gun: as it was saved when there was one place on the guns)
export const goodFit = q => Object.fromEntries(FITPLACES.map(p => [p, SLOTS[p].includes(q?.[p]) ? q[p] : SLOTS[p].includes(q?.gun) ? q.gun : null]));
export const anyFit = () => Object.fromEntries(FITPLACES.map(p => [p, SLOTS[p][Math.random() * SLOTS[p].length | 0]]));
// is a grenade ready in the drum of its launcher
export const grenades = f => f.special === 'launcher' ? f.mag.launcher || 0 : 0;
// at the start of a life: the longer magazines are filled from the pocket
export function outfit(f, q) { f.fit = goodFit(q); f.battery = f.fit.self === 'goggles' ? BATTERY : 0; f.night = f.cold = false; f.mines = f.fit.self === 'mines' ? MINE.count : 0; for (const k in f.mag) { const w = WEAPONS[k], n = Math.min(magOf(f, k) - f.mag[k], f[w.ammo] || 0); if (n > 0) { f.mag[k] += n; f[w.ammo] -= n; } } return trim(f); }
// one attachment exchanged with a wreck
export function swapFit(f, b, slot) { [f.fit[slot], b.fit[slot]] = [b.fit[slot], f.fit[slot]]; if (slot === 'self') { [f.battery, b.battery] = [b.battery, f.battery]; [f.mines, b.mines] = [b.mines, f.mines]; f.night = b.night = false; } trim(f); trim(b); }
// ---- what everybody carries besides the fists: one of each, chosen before each life (the user, 2026-12-31). The first of each: when nothing is chosen
export const SET = { sidearm: ['pistol', 'revolver'], main: ['shotgun', 'double', 'smg', 'rifle', 'plasma'], special: ['launcher', 'sniper', 'rocket', 'chain', 'saw'] }, SETNAMES = { sidearm: 'Side arm', main: 'Main gun', special: 'Specialty gun' };
export const ALL = ['fist', 'pistol', 'shotgun', 'saw', 'double', 'chain', 'rocket', 'plasma', 'smg', 'rifle', 'launcher', 'sniper', 'revolver'];       // (sent by number online: only add at the end)
export const SPECIALS = SET.special, PLACES = Object.keys(SET), placeOf = k => PLACES.find(p => SET[p].includes(k));
// (extra: weapons found and kept beside the chosen ones, in the order they were found; so the keys of the chosen ones never change)
export const guns = f => ['fist', f.sidearm, f.main, f.special, ...(f.extra || [])].filter(Boolean), owns = (f, k) => guns(f).includes(k), OWN = SPECIALS.map(k => 'for_' + k);
// a whole set, whatever came in: every place filled with something that belongs there
export const goodSet = q => Object.fromEntries(PLACES.map(p => [p, SET[p].includes(q?.[p]) ? q[p] : SET[p][0]]));
export const anySet = (likes = []) => Object.fromEntries(PLACES.map(p => { const own = SET[p].filter(k => likes.includes(k)), l = own.length ? own : SET[p]; return [p, l[Math.random() * l.length | 0]]; }));
// one gun into the place where it belongs, full, with its shots; what was there goes, and its shots too
export function arm(f, kind) {
  const p = placeOf(kind), old = f[p], w = WEAPONS[kind]; if (old) { delete f.mag[old]; const m = WEAPONS[old].more; for (const k in m) f[k] = Math.max(0, f[k] - m[k]); if (WEAPONS[old].spare) f[WEAPONS[old].ammo] = 0; } f[p] = kind; f.mag[kind] = w.mag; if (w.spare) f[w.ammo] = w.spare; for (const k in w.more) f[k] = Math.min(MOST[k], f[k] + w.more[k]); if (f.weapon === old) f.weapon = kind; return trim(f);
}
export const equip = (f, set) => { const q = goodSet(set); for (const p of PLACES) arm(f, q[p]); f.weapon = f.main; return f; };
// shots left in the special weapon and in the pocket for it
export const rounds = (f, k) => (f.mag[k] || 0) + (f[WEAPONS[k].ammo] || 0);       // all the shots for one gun
export const left = f => !f.special ? 0 : f.mag[f.special] + (f[WEAPONS[f.special].ammo] || 0);
export const START = { mag: { pistol: 12, shotgun: 4 }, bullets: 12, shells: 6, medkits: 1, lures: 1, armour: 40 };
export const MOST = { bullets: 45, shells: 16, rounds: 24, cells: 60, medkits: 2, lures: 3, armour: 40 };
// the gun held up to the eye: seconds to raise it, walking speed left, and how much quieter such slow steps are
export const AIM = { up: 0.25, pace: 0.38, hush: 0.5 };
// changing weapons: half the time the old one goes down, half the new one comes up (draw: how long that new one takes)
export const switchTime = (f, to) => WEAPONS[to].draw * slow(f) * heavy(f, to);
// after running the weapon has to come up before it can shoot: heavier ones take longer, a hurt arm too. DUCK: seconds to go down or up
export const raise = f => 0.32 * WEAPONS[f.weapon].draw * slow(f) * heavy(f, f.weapon);
export const DUCK = 0.38;
export const SEARCH = 3, HEAL = 3.2, HEALS = 60;
export const HIT = { head: 2, body: 1, armL: 0.6, armR: 0.6, legL: 0.6, legR: 0.6 };
export const CROUCH = 2 / 3;              // what gets through to a crouching body (not to the head, not from blasts)
export const ARMOUR = 0.25;               // the part of a blow to the body that armour takes
export const WOUND = 14;                  // this much in one arm or leg and it is hurt until treated
export const DAZE = 5;                    // seconds after a blow to the head during which the edges of the picture are blurred
export const SLOWARM = 1.5, LIMP = [1, 0.72, 0.55];
// how far a sound carries along corridors
export const LOUD = { walk: 300, run: 1250, crouch: 0, limp: 1.6, door: 650, doorQuiet: 130, lift: 700, reload: 340, swap: 140, search: 230, heal: 280, breath: 480, lure: 1500, land: 420, pain: 600, die: 900, dry: 160, boom: 4200, splash: 500, tele: 1200, radio: 230 };
export const BELL = { after: 240, every: 15 };      // nobody found the other for so long: the bell gives both away

export const newFighter = (id, name) => ({
  id, name, x: 0, y: 0, z: 0, vz: 0, yaw: 0, pitch: 0, low: 0, lean: 0, aim: 0, hp: 100, stamina: STAMINA.max, winded: 0, daze: 0, wounds: { armL: 0, armR: 0, legL: 0, legR: 0 },
  team: null, weapon: 'shotgun', sidearm: 'pistol', main: 'shotgun', special: null, fit: goodFit(null), cold: false, battery: 0, mines: 0, night: false, sight: false, power: SIGHT.max, extra: [], ...Object.fromEntries(OWN.map(k => [k, 0])), carry: 0, wish: 0, spin: 0, heat: 0, mag: { ...START.mag }, bullets: START.bullets, shells: START.shells, rounds: 0, cells: 0, medkits: START.medkits, lures: START.lures, armour: START.armour,
  cool: 0, busy: null, flash: 0, pain: 0, phase: 0, speed: 0, gait: 'still', trail: 0, pushX: 0, pushY: 0, dead: false, deadT: 0, kills: 0, shots: 0, seen: 0, noise: 0,
});
export const hurtArms = f => (f.wounds.armL >= WOUND || f.wounds.armR >= WOUND) ? 1 : 0;
export const hurtLegs = f => (f.wounds.legL >= WOUND ? 1 : 0) + (f.wounds.legR >= WOUND ? 1 : 0);
// after a blow to the head only the middle of the picture is clear. off: how far from the middle (radians) → how much further away it seems
export const dizzy = (f, off) => f.daze > 0 && Math.abs(off) > 0.35 ? 2 : 1;
export const slow = f => hurtArms(f) ? SLOWARM : 1;
export const canRun = f => !f.big && !f.winded && !hurtLegs(f) && f.low < 0.3 && !f.busy && f.stamina > 0;
// how far a shot may stray (radians): from the hip or aimed, standing or moving, crouched, with a hurt arm
export function stray(f) {
  const w = WEAPONS[f.weapon]; if (!w.spread) return 0; const k = f.weapon === 'pistol' ? 1 : 0.5 * (w.light ?? 1), move = (f.gait === 'run' ? 0.07 : f.gait === 'still' ? 0 : 0.022) * k * (1 - 0.7 * f.aim);
  const best = w.aimed * does(f, 'muzzle', 'true'), hip = beam(f) ? Math.max(w.aimed, w.spread * 0.5) : w.spread; return (hip + (best - hip) * f.aim) * (1 - 0.25 * f.low) + move + (w.climb || 0) * f.heat * steady(f) + (hurtArms(f) ? 0.02 * (1 - 0.5 * f.aim) : 0) + (f.winded ? 0.022 : 0);       // (out of breath: the hands shake, aimed or not)
}
// what the grip under the barrel leaves of the kick, aimed
const steady = f => 1 - (1 - does(f, 'under', 'held')) * f.aim;
// how a shot throws the aim (radians) [side, up]; lean: always a little to one side. Aimed, crouched: better held; a hurt arm, no breath: worse
export function recoil(f, name = f.weapon, dice = Math.random) {
  const w = WEAPONS[name]; if (!w.recoil) return [0, 0]; const k = (1 - 0.25 * f.aim) * (1 - 0.2 * f.low) * (hurtArms(f) ? 1.4 : 1) * (f.winded ? 1.2 : 1) * steady(f) * does(f, 'muzzle', 'pull');
  return [((dice() * 2 - 1) * w.recoil[0] + (w.lean || 0)) * k, w.recoil[1] * (0.85 + 0.3 * dice()) * k];
}
// what is left of a pellet's force: all of it up to `full`, hardly any from `weak` on
// how far a heavy hit moves whoever it hits, when switched on (32 = 1 metre): shot weapons with every pellet home, blasts right beside it
export const SHOVE = { rifle: 3, revolver: 5, sniper: 8, shotgun: 18, double: 34, blast: 64, most: 72, low: 0.5, fade: 6 };
export const force = (w, d) => !w.full || d <= w.full ? 1 : Math.max(w.least, 1 - (1 - w.least) * (d - w.full) / (w.weak - w.full));
// the heavy robot of the last mission: how large, how broad, its health for one, two, three (then there are three of them) and four players; its armour: what is left of a hit from the front, and what a hit
// on the open vents of its back does; how slow it walks and turns, how far its steps are heard; rest: how long it waits after each rocket; force: what is left of them
export const GIANT = { size: 1.5, color: 10, wide: 24, hp: [250, 680, 560, 1000], front: 0.42, back: 1.5, open: 2, pace: 0.62, turn: 1.25, steps: 4.6, rest: 3.5, force: 0.28, react: 1.1, aim: 0.09, far: 1500 };
export const giant = f => Object.assign(f, { big: GIANT.size, color: GIANT.color });
// what its armour leaves of a blow that comes from (x, y): 1 for everybody else
export const plate = (f, x, y) => { if (!f.big) return 1; const a = Math.atan2(y - f.y, x - f.x) - f.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > GIANT.open ? GIANT.back : GIANT.front; };
export const pace = (f, gait) => (f.big ? GIANT.pace : 1) * MOVE[gait] * LIMP[hurtLegs(f)] * (gait === 'run' && f.fit.self === 'soles' ? 0.88 : 1);
// one blow: takes health and armour, leaves wounds. Returns what it did
export function strike(f, zone, dmg, { blast = false } = {}) {
  if (f.dead) return null; let d = dmg * (HIT[zone] ?? 1); d *= limbs(f, zone);
  if (f.low > 0.9 && zone !== 'head' && !blast) d *= CROUCH;
  if (zone === 'body' && f.armour > 0) { const a = Math.min(f.armour, d * ARMOUR); f.armour -= a; d -= a; }
  f.hp -= d; const before = (f.wounds[zone] ?? 0) >= WOUND; if (zone in f.wounds && !f.big) f.wounds[zone] += d; if (zone === 'head' && !f.big) f.daze = DAZE;
  if (f.hp <= 0) { f.hp = 0; f.dead = true; }
  return { zone, dmg: d, wounded: zone in f.wounds && !before && f.wounds[zone] >= WOUND, killed: f.dead };
}
export function treat(f, what) { if (what === 'limbs') for (const k in f.wounds) f.wounds[k] = 0; else f.hp = Math.min(100, f.hp + HEALS); f.medkits--; }
// where on the body: h = height above the feet (0..1 of the body), side = metres to its right of the middle, in Doom's sizes
export function zoneAt(h, side) {
  if (h > 0.84) return Math.abs(side) < 6 ? 'head' : null; if (h < 0.44) return Math.abs(side) > 11.5 ? null : side > 0 ? 'legR' : 'legL';
  return side > 10 ? 'armR' : side < -10 ? 'armL' : 'body';
}
// the same as frames, for showing them (tests/zones.js holds them to zoneAt): [zone, from, to (to the right), from, to (height, 1 = as tall as it stands)]. Sides as in zoneAt, seen from behind
export const FRAMES = [['head', -6, 6, 0.84, 1.02], ['body', -10, 10, 0.44, 0.84], ['armR', 10, 17, 0.44, 0.84], ['armL', -17, -10, 0.44, 0.84], ['legR', 0, 11.5, 0, 0.44], ['legL', -11.5, 0, 0, 0.44]];
// seen from behind the sides are as they are, from the front the other way round
export const framesFor = back => back ? FRAMES : FRAMES.map(([n, a, b, ...r]) => [n, -b, -a, ...r]);
// how easily somebody is seen, 0..1: the light where they stand, crouching, moving, a shot just fired
// the special sight: everybody has it, people and Qwen alike (seconds of power, how fast it comes back, how far its hum is heard)
export const SIGHT = { max: 20, back: 0.5, hum: 130 };
// can somebody far away d make out f at all? (an ordinary hunter would need less than 5 seconds: the rule for Qwen's picture)
export const madeOut = (f, light, d, by = null) => f.flash > 0 || 3.4 * shown(f, light, by) ** 2 * Math.max(0.15, Math.min(1.5, 260 / Math.max(1, d))) > 0.2;
// how fast a computer player becomes aware of somebody in its sight (1 = sure of it), by how well they show and how far off they are. Who stands in the light is noticed at once, as by a person; who keeps to the dark is as safe as ever.
// post: the guards of the missions, slower, as the missions were made for stealing past them
export const notice = (s, d, post = false) => 3.4 * Math.max(s * s * Math.max(0.15, Math.min(1.5, 260 / d)), post ? 0 : Math.min(1, (s / 0.45) ** 5) * Math.max(0.45, Math.min(1.5, 700 / d)));
// by: who looks (the glass of a sniper scope flashes only towards those in front of it)
export function shown(f, light, by = null) {
  const v = (0.12 + 0.88 * Math.min(1, light / 220)) * (1 - 0.4 * f.low) * (f.gait === 'run' ? 1.3 : f.gait === 'walk' ? 1 : 0.8); return Math.min(1, Math.max(v, f.flash > 0 ? 1 : 0, beam(f) ? 0.32 : 0, f.night ? 0.22 : 0, by && glint(f, by) ? 0.75 : 0));
}
// the guns of a body that load from this pocket: their loaded shots count too
const loads = (b, k) => guns(b).filter(g => g !== 'fist' && WEAPONS[g].ammo === k && b.mag[g] > 0);
export const has = (b, k) => k === 'special' ? (b.special ? 1 : 0) : k === 'sidearm' || k === 'main' ? (b[k] ? 1 : 0) : b[k] + loads(b, k).reduce((n, g) => n + b.mag[g], 0);
// shots on a body that one of your own guns can use
export const useful = (f, b) => ['bullets', 'shells', 'rounds', 'cells'].reduce((n, k) => n + (guns(f).some(g => WEAPONS[g].ammo === k) ? has(b, k) : 0), 0);
// takes one kind of thing from a body, as much as one can carry. Returns how many
// the same gun twice: only a specialty gun gives its shots, up to twice its first supply
function more(f, b, n) { const w = WEAPONS[n], a = w.ammo; if (!w.spare) return 0; const m = Math.min(b.mag[n], magOf(f, n) - f.mag[n]); f.mag[n] += m; b.mag[n] -= m; const q = Math.max(0, Math.min(b.mag[n] + b[a], 2 * w.spare - f[a])), s = Math.min(q, b[a]); f[a] += q; b[a] -= s; if (q > s) b.mag[n] -= q - s; return m + q; }
const pocket = (from, to, n) => { const w = WEAPONS[n]; if (w.spare) { to[w.ammo] = from[w.ammo]; from[w.ammo] = 0; } };
// a gun of a wreck beside one's own
function gain(f, b, n) {
  if (!n || n === 'fist' || !owns(b, n)) return 0; if (owns(f, n)) return more(f, b, n); const p = placeOf(n), over = Math.max(0, (b.mag[n] || 0) - magOf(f, n)); if (over) { b.mag[n] -= over; b[WEAPONS[n].ammo] += over; } if (f[p]) f.extra = [...f.extra, n]; else f[p] = n; f.mag[n] = b.mag[n] || 0; delete b.mag[n]; pocket(b, f, n); if (b[p] === n) b[p] = null; else b.extra = b.extra.filter(g => g !== n); if (b.weapon === n) b.weapon = 'fist'; trim(f); return 1;
}
// keep: found guns are kept beside one's own (k: the gun), or else exchanged for that of the same place (k: the place)
export function take(f, b, k, keep = false) {
  if (keep && (WEAPONS[k] || SET[k])) return gain(f, b, SET[k] ? b[k] : k);
  if (SET[k]) {      // a gun: the same kind adds its shots (only the specialty gun has its own), another kind is exchanged
    const n = b[k]; if (!n) return 0;
    if (owns(f, n)) return more(f, b, n);
    const old = f[k], left = old ? f.mag[old] : 0; if (old) { delete f.mag[old]; if (f.weapon === old) f.weapon = 'fist'; } f[k] = n; f.mag[n] = b.mag[n] || 0; delete b.mag[n]; b[k] = old; if (old) b.mag[old] = left; pocket(b, f, n); if (old) pocket(f, b, old); trim(f); trim(b); return 1;
  }
  const n = Math.min(Math.floor(has(b, k)), Math.max(0, Math.ceil(MOST[k] - f[k]))); if (n <= 0) return 0; f[k] += n; let m = n;
  const a = Math.min(m, b[k]); b[k] -= a; m -= a; for (const g of loads(b, k)) { const q = Math.min(m, b.mag[g]); b.mag[g] -= q; m -= q; } return n;
}
