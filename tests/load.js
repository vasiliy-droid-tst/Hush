// gjs -m helper: opens the packed level
import { EXTRA } from '../js/extra3d.js'; import { Air } from '../js/geo.js'; import GLib from 'gi://GLib'; import { Wad } from '../js/wad.js'; import { Level } from '../js/level.js'; import { Nav } from '../js/nav.js';
export const here = GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0]);
export const open = (id = 'map02', lump = 'MAP02') => { const b = GLib.file_get_contents(here + `/../data/${id}.wad`)[1]; const wad = new Wad(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); const level = new Level(wad.level(lump), EXTRA[id]); try { level.light = Air.read(GLib.file_get_contents(here + `/../data/${id}.light`)[1].slice().buffer); } catch {} return { wad, level, nav: new Nav(level) }; };
