// gjs -m helper: opens the packed level
import GLib from 'gi://GLib'; import { Wad } from '../js/wad.js'; import { Level } from '../js/level.js'; import { Nav } from '../js/nav.js';
export const here = GLib.path_get_dirname(GLib.filename_from_uri(import.meta.url)[0]);
export const open = () => { const b = GLib.file_get_contents(here + '/../data/map02.wad')[1]; const wad = new Wad(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); const level = new Level(wad.level('MAP02')); return { wad, level, nav: new Nav(level) }; };
