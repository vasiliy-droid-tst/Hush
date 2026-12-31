// gjs -m tools/net3.js <map id>: works out the way net of a slow level beforehand -> data/private/<id>.net.json; the level's file gets `net: true`.
// Do it again after every change of the net builder (js/nav3.js) or of the level.
import GLib from 'gi://GLib'; import { here } from '../tests/load.js'; import { Level3 } from '../js/level3.js'; import { Nav3 } from '../js/nav3.js';
const f = here + `/../data/private/${ARGV[0]}`, d = JSON.parse(new TextDecoder().decode(GLib.file_get_contents(f + '.json')[1])), L = new Level3(d), N = new Nav3(L), r = v => Math.round(v * 1000) / 1000;
GLib.file_set_contents(f + '.net.json', JSON.stringify({ P: N.nodes.map(p => [r(p[0]), r(p[1]), r(p[2]), p[3] ? p[3].i : -1, p[4]]), walk: [...N.walk], up: [...N.up], wind: N.wind.map(l => l.map(([j, d]) => [j, Math.round(d * 10) / 10])) })); d.net = true; GLib.file_set_contents(f + '.json', JSON.stringify(d)); print(ARGV[0], N.nodes.length, 'points,', N.places.length, 'joined');
