// The levels to choose from: Freedoom's and FreeDM's, packed with tools/pack.py. In what is sent online a map goes by its id.
// plain: nothing added to it. v2: with the bridges and crates of extra3d.js; its original (id …-org) uses the same file (of).
import { EXTRA } from './extra3d.js'; import { Wad } from './wad.js'; import { Level } from './level.js'; import { Nav } from './nav.js'; import { Level3 } from './level3.js'; import { Nav3 } from './nav3.js'; import { Air } from './geo.js'; import { RANGE } from './range.js';
export const MAPS = [
  { id: 'e1m1', lump: 'E1M1', plain: true, mission: true, next: 'e1m2', guards: 7, name: 'Mission 1: Outer Prison', about: 'Alone or together (1 to 4): get in, find the blue key and the way out. Guards walk their rounds. Stay in the dark, or fight.' },
  { id: 'e1m2', lump: 'E1M2', plain: true, mission: true, next: 'e1m3', guards: 7, name: 'Mission 2: Communications Center', about: 'Alone or together (1 to 4): three keys, a teleporter, floors that sink, and more guards. What you carried out of Mission 1 comes along.' },
  { id: 'e1m3', lump: 'E1M3', plain: true, mission: 'acid', next: 'e1m4', hidden: 'e1m9', guards: 8, name: 'Mission 3: Waste Disposal', about: 'Alone or together (1 to 4): one key, many lifts, acid that burns, stairs that build themselves and eight secrets. What you carried out of Mission 2 comes along.' },
  // (reached only by the hidden way out of Mission 3: until then the lists do not show it)
  { id: 'e1m9', lump: 'E1M9', plain: true, mission: 'acid', secret: true, burn: 2, wade: [41, 44], next: 'e1m4', guards: 7, name: 'Secret mission: Nutrient Recycling', about: 'Alone or together (1 to 4): two keys among vats and pipes, many lifts, and doors that only a shot opens. There is no way round the first basin: wade through it quickly, it burns less here. Afterwards it goes on with Mission 4. What you carried out of Mission 3 comes along.' },
  { id: 'e1m4', lump: 'E1M4', without: [[-976, -768]], plain: true, mission: 'acid', next: 'e1m5', guards: 8, name: 'Mission 4: Supply Depot', about: 'Alone or together (1 to 4): two keys. One lies in a cellar full of acid: put on a suit from the rack first, it keeps you safe for a minute. Out in the open you are seen from far away. What you carried out of Mission 3 comes along.' },
  { id: 'e1m5', lump: 'E1M5', plain: true, mission: true, next: 'e1m6', guards: 9, name: 'Mission 5: Armory', about: 'Alone or together (1 to 4): one key among crates, computers and flooded halls, with nine guards. Many corners to listen at. What you carried out of Mission 4 comes along.' },
  { id: 'e1m6', lump: 'E1M6', plain: true, mission: 'acid', next: 'e1m7', guards: 7, name: 'Mission 6: Training Facility', about: 'Alone or together (1 to 4): the largest so far, with three keys, a yard full of acid, and a door that slams shut behind you. What you carried out of Mission 5 comes along.' },
  { id: 'e1m7', lump: 'E1M7', plain: true, mission: 'acid', next: 'e1m8', leaps: true, guards: 8, name: 'Mission 7: Xenobiotic Materials Lab', about: 'Alone or together (1 to 4): three keys in a huge laboratory with many lifts, acid basins and eight secrets. One key wants a running leap from a high ledge. What you carried out of Mission 6 comes along.' },
  { id: 'e1m8', lump: 'E1M8', plain: true, mission: 'acid', giants: true, wade: [10], guards: 2, name: 'Mission 8: Outpost Quarry', about: 'Alone or together (1 to 4): the end of the first chapter. No keys and no guards, but two heavy robots with rocket launchers (three of them from three players on). Their front is thick, their back is not. Gather what lies about before you step on the plate in the western hall.' },
  { id: 'map02-org', of: 'map02', lump: 'MAP02', plain: true, name: 'The old works', about: 'Halls, stairs and water. Middle-sized: 2 to 6.' },
  { id: 'map02', lump: 'MAP02', name: 'The old works v2', about: 'Halls, stairs and water, with bridges over both great halls and a high walk in the yard. Middle-sized: 2 to 6.' },
  { id: 'e2m5', lump: 'E2M5', plain: true, name: 'The vaults', about: 'Dark halls behind bars and doors. Very large: long, quiet hunts. The best one for 8.' },
  { id: 'map08', lump: 'MAP08', plain: true, name: 'The laboratory', about: 'Many rooms, short views, glowing screens. Large: 3 to 8.' },
  { id: 'map06', lump: 'MAP06', plain: true, name: 'The ravine', about: 'Banks of earth under the open sky, and dark caves. Middle-sized: 2 to 6.' },
  { id: 'dm23-org', of: 'dm23', lump: 'MAP23', plain: true, name: 'The yard', about: 'Narrow ways round open courts. Small: you meet soon, 2 to 4.' },
  { id: 'dm23', lump: 'MAP23', name: 'The yard v2', about: 'Narrow ways round open courts, a gallery round the hall, a lookout in the yard. Small: you meet soon, 2 to 4.' },
  { id: 'e2m2-org', of: 'e2m2', lump: 'E2M2', plain: true, name: 'The station', about: 'A few dim rooms close together. The smallest map, best for two or three.' },
  { id: 'e2m2', lump: 'E2M2', name: 'The station v2', about: 'A few dim rooms close together, and a crossing high over the great hall. The smallest map, best for two or three.' },
  { id: 'dm28-org', of: 'dm28', lump: 'MAP28', plain: true, name: 'The depot', about: 'A great store full of stacked crates, a dark lower store beside it. Large and open: 3 to 8.' },
  { id: 'dm28', lump: 'MAP28', name: 'The depot v2', about: 'A great store full of stacked crates, catwalks high across it, a dark lower store beside it. Large and open: 3 to 8.' },
  { id: 'dm26-org', of: 'dm26', lump: 'MAP26', plain: true, name: 'The cisterns', about: 'Mossy stone, a long green cistern, halls on three heights. Middle-sized: 2 to 5.' },
  { id: 'dm26', lump: 'MAP26', name: 'The cisterns v2', about: 'Mossy stone, a long green cistern, halls on three heights and a ramp up through the great room. Middle-sized: 2 to 5.' },
  { id: 'dm04-org', of: 'dm04', lump: 'MAP04', plain: true, name: 'The bunker', about: 'Wide iron passages round an open court. Middle-sized: 2 to 6.' },
  { id: 'dm04', lump: 'MAP04', name: 'The bunker v2', about: 'Wide iron passages round an open court, a gallery between the stairs, a lookout in the court. Middle-sized: 2 to 6.' },
  { id: 'dm10-org', of: 'dm10', lump: 'MAP10', plain: true, name: 'The canyon', about: 'A yard with two towers, a canyon, winding ways round it. Middle-sized: 2 to 6.' },
  { id: 'dm10', lump: 'MAP10', name: 'The canyon v2', about: 'A bridge over a canyon, a yard with a lookout between two towers, winding ways round it. Middle-sized: 2 to 6.' },
  { id: 'dm09-org', of: 'dm09', lump: 'MAP09', plain: true, name: 'The outpost', about: 'Two courts under the open sky and a great hall. Middle-sized: 3 to 7.' },
  { id: 'dm09', lump: 'MAP09', name: 'The outpost v2', about: 'Two courts under the open sky, a bridge to the high ground, a gallery round the great hall. Middle-sized: 3 to 7.' },
  { id: 'dm01', lump: 'MAP01', plain: true, name: 'The garrison', about: 'Steel blocks round wide yards under the night sky. Large and open, long shots: 4 to 8.' },
  { id: 'dm02', lump: 'MAP02', plain: true, name: 'The stone cellars', about: 'Low rooms of rough stone close together. Very small: you meet at once, 2 or 3.' },
  { id: 'dm05', lump: 'MAP05', plain: true, name: 'The brickworks', about: 'Brick walls and walkways round a sunken court, few doors. Large: 3 to 8.' },
  { id: 'dm06', lump: 'MAP06', plain: true, name: 'The desert temple', about: 'Sandstone, old picture-writing and a moat of water. Dark corners. Middle-sized: 2 to 6.' },
  { id: 'dm12', lump: 'MAP12', plain: true, name: 'The crossing', about: 'Wood and stone, a few rooms that all lead into each other. Very small and quick: 2 or 3.' },
  { id: 'dm13', lump: 'MAP13', plain: true, name: 'The dungeon', about: 'Grey stone under a low roof, many passages, red light. Middle-sized: 2 to 5.' },
  { id: 'dm14', lump: 'MAP14', plain: true, name: 'The terraces', about: 'Brown stone, stairs and ledges round a green court. Middle-sized: 2 to 5.' },
  { id: 'dm16', lump: 'MAP16', plain: true, name: 'The ruins', about: 'Dark brick blocks under the moon, few rooms, long sharp shadows. Middle-sized and open: 2 to 6.' },
  { id: 'dm18', lump: 'MAP18', plain: true, name: 'The gardens', about: 'Grass, mossy brick and open halls; dark under the roofs. Large: 3 to 8.' },
  { id: 'dm25', lump: 'MAP25', plain: true, name: 'The bath house', about: 'A pool in the middle, shelves and stores round it, many passages. Middle-sized: 2 to 5.' },
  { id: 'dm29', lump: 'MAP29', plain: true, name: 'The stockade', about: 'Wooden walls, stone houses and dark lanes between them. Long, quiet hunts: 2 to 6.' },
  { id: 'dm03', lump: 'MAP03', plain: true, name: 'The moss court', about: 'Brown brick, moss and a blue channel. Small: you meet soon, 2 to 4.' },
  { id: 'dm07', lump: 'MAP07', plain: true, name: 'The loading yard', about: 'Stacks of crates under a floodlight, dark sheds beside them. Middle-sized and open: 2 to 6.' },
  { id: 'dm08', lump: 'MAP08', plain: true, name: 'The encampment', about: 'A wide mossy field with steel houses round it, little cover in the middle. Middle-sized: 2 to 5.' },
  { id: 'dm11', lump: 'MAP11', plain: true, name: 'The acid works', about: 'Stone walkways between two lakes of acid, dark halls in the middle. Middle-sized: 2 to 5.' },
  { id: 'dm15', lump: 'MAP15', plain: true, name: 'The pump house', about: 'All indoors: low passages, water and yellow stripes. Very small: 2 or 3.' },
  { id: 'dm17', lump: 'MAP17', plain: true, name: 'The grotto', about: 'A low cave with hanging plants. The water pit has a way out: the teleporters in it. Very small: 2 or 3.' },
  { id: 'dm19', lump: 'MAP19', plain: true, name: 'The island', about: 'A fortress alone in the sea, with a shore all round it. The largest map, long shots: 4 to 8.' },
  { id: 'dm20', lump: 'MAP20', plain: true, name: 'The goods station', about: 'Crates, wire fences and mossy yards, teleporters. Large: 3 to 8.' },
  { id: 'dm21', lump: 'MAP21', plain: true, name: 'The round halls', about: 'Round rooms in a ring, beside a deep pit of acid that burns. Middle-sized: 2 to 5.' },
  { id: 'dm22', lump: 'MAP22', plain: true, name: 'The white cliffs', about: 'A square court over deep trenches, pale rock and dark stone. Middle-sized: 2 to 5.' },
  { id: 'dm24', lump: 'MAP24', plain: true, name: 'The reservoir', about: 'Stone walls, water under low roofs, winding ways. Very large: long, quiet hunts, 3 to 8.' },
  { id: 'dm27', lump: 'MAP27', plain: true, name: 'The desert fort', about: 'Sandy ground, wooden blocks, high walls. Large and open: 3 to 8.' },
  { id: 'dm30', lump: 'MAP30', plain: true, name: 'The great works', about: 'Halls, yards and a pit of acid that burns; many ways round. Very large: 4 to 8.' },
  { id: 'dm31', lump: 'MAP31', plain: true, name: 'The brick alleys', about: 'Narrow brick lanes, dark corners, low roofs. Middle-sized: 2 to 6.' },
  { id: 'dm32', lump: 'MAP32', plain: true, name: 'The star', about: 'Four arms round a stone square, moonlit. Large and open: 3 to 8.' },
];
// maps that stay on this PC and the home network (data/private, which git ignores): there or not there
export async function ownMaps() { try { const r = await fetch('data/private/maps.json', { cache: 'no-cache' }); if (r.ok) for (const m of await r.json()) if (!MAPS.some(q => q.id === m.id)) MAPS.push({ ...m, private: true }); } catch {} }
// (the weapon range is no map for a game: it is not in the table)
export const mapOf = id => id === RANGE.id ? RANGE : MAPS.find(m => m.id === id) || MAPS.find(m => !m.mission);
export async function fetchMap(id) {
  const m = mapOf(id), P = m.private ? 'data/private/' : 'data/', r = await fetch(`data/${m.of || m.id}.wad`, { cache: 'no-cache' }); if (!r.ok) throw new Error('The map could not be loaded.');
  const wad = new Wad(await r.arrayBuffer()), level = m.private ? new Level3(await (await fetch(`${P}${m.id}.json`, { cache: 'no-cache' })).json()) : new Level(wad.level(m.lump), EXTRA[m.id], m.mission); level.guards = m.guards; level.without = m.without; level.burn = m.burn; level.leaps = m.leaps; level.giants = m.giants; level.wade = m.wade;       // (without: things nobody can get at; burn: how much acid hurts there; wade: pools nobody can avoid)
  if (level.data?.net) level.net = await (await fetch(`${P}${m.id}.net.json`, { cache: 'no-cache' })).json(); const l = await fetch(`${P}${m.id}.light`, { cache: 'no-cache' }).catch(() => null);
  if (l?.ok) { level.light = Air.read(await l.arrayBuffer()); level.lm = `${P}${m.id}.lm.png?${level.light.w}x${level.light.h}-${l.headers.get('last-modified') || ''}`; } return { id: m.id, wad, level, nav: m.private ? new Nav3(level) : new Nav(level) };
}
