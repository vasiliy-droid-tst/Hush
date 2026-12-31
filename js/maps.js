// The levels to choose from: Freedoom's and FreeDM's, packed with tools/pack.py. In what is sent online a map goes by its id.
import { EXTRA } from './extra3d.js'; import { Wad } from './wad.js'; import { Level } from './level.js'; import { Nav } from './nav.js'; import { Air } from './geo.js';
export const MAPS = [
  { id: 'map02', lump: 'MAP02', name: 'The old works', about: 'Halls, stairs and water, with bridges over both great halls and a high walk in the yard. Middle-sized: 2 to 6.' },
  { id: 'e2m5', lump: 'E2M5', name: 'The vaults', about: 'No bridges yet. Dark halls behind bars and doors. The largest map: long, quiet hunts. The best one for 8.' },
  { id: 'map08', lump: 'MAP08', name: 'The laboratory', about: 'No bridges yet. Many rooms, short views, glowing screens. Large: 3 to 8.' },
  { id: 'map06', lump: 'MAP06', name: 'The ravine', about: 'No bridges yet. Banks of earth under the open sky, and dark caves. Middle-sized: 2 to 6.' },
  { id: 'dm23', lump: 'MAP23', name: 'The yard', about: 'Narrow ways round open courts, a gallery round the hall, a lookout in the yard. Small: you meet soon, 2 to 4.' },
  { id: 'e2m2', lump: 'E2M2', name: 'The station', about: 'A few dim rooms close together, and a crossing high over the great hall. The smallest map, best for two or three.' },
];
export const mapOf = id => MAPS.find(m => m.id === id) || MAPS[0];
export async function fetchMap(id) {
  const m = mapOf(id), r = await fetch(`data/${m.id}.wad`, { cache: 'no-cache' }); if (!r.ok) throw new Error('The map could not be loaded.');
  const wad = new Wad(await r.arrayBuffer()), level = new Level(wad.level(m.lump), EXTRA[m.id]); const l = await fetch(`data/${m.id}.light`, { cache: 'no-cache' }).catch(() => null);
  if (l?.ok) { level.light = Air.read(await l.arrayBuffer()); level.lm = `data/${m.id}.lm.png?${level.light.w}x${level.light.h}-${l.headers.get('last-modified') || ''}`; } return { id: m.id, wad, level, nav: new Nav(level) };
}
