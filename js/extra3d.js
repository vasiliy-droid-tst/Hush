// What Hush3D adds to the old maps: bridges, galleries, ramps, crates and pipes (solids, see solid.js). Sizes as in level.js: a player is 56 high.
// look: how it is drawn (geo.js): deck (grating with rails), ramp, crate, box, post, pipe. rail: the sides with a handrail, by number (0 south, 1 east, 2 north, 3 west)
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const turned = (x, y, w, d, a) => { const c = Math.cos(a), s = Math.sin(a); return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + (p * c - q * s) / 2, y + (p * s + q * c) / 2]); };
const box = (x, y, w, d, z0, h, a = 0, look = 'crate', tex = null) => ({ pts: turned(x, y, w, d, a), top: [z0 + h, 0, 0], under: [z0, 0, 0], look, tex });
const deck = (x0, y0, x1, y1, z, rail = [], thick = 8) => ({ pts: rect(x0, y0, x1, y1), top: [z, 0, 0], under: [z - thick, 0, 0], look: 'deck', rail });
// a ramp from height a to height b, going along x or y (from the smaller to the larger number)
const ramp = (x0, y0, x1, y1, a, b, along, rail = [], thick = 8) => { const k = (b - a) / (along === 'x' ? x1 - x0 : y1 - y0), g = along === 'x' ? [k, 0] : [0, k], c = a - k * (along === 'x' ? x0 : y0); return { pts: rect(x0, y0, x1, y1), top: [c, ...g], under: [c - thick, ...g], look: 'deck', rail }; };
const post = (x, y, z0, z1) => box(x, y, 8, 8, z0, z1 - z0, 0, 'post');
const posts = (l, z0, z1) => l.map(([x, y]) => post(x, y, z0, z1));
// crates to climb: each a step higher than the last
const steps = (x, y, z, a, n = 3, size = 40) => Array.from({ length: n }, (_, i) => box(x + Math.cos(a) * i * (size + 1), y + Math.sin(a) * i * (size + 1), size, size, z, 21 * (i + 1), a));
export const EXTRA = {
  dm23: [
    deck(-136, 1206, -88, 1354, 32, [1, 3]),                                                                                  // over the pit in the hall
    ramp(-372, 1196, -316, 1408, 24, 120, 'y', [1]), deck(-372, 1408, 196, 1466, 120, [0]), ramp(140, 1104, 196, 1316, 24, 120, 'y', [1, 3]), deck(140, 1316, 196, 1408, 120, [1, 3]),       // the gallery round the hall
    ...posts([[-250, 1414], [-130, 1414], [20, 1414], [136, 1410], [146, 1310], [190, 1310], [-320, 1402]], 24, 112),
    deck(-790, 1160, -541, 1208, 24, [0, 2]), ramp(-790, 1208, -738, 1350, 24, -40, 'y', [1, 3]), ...posts([[-735, 1166], [-735, 1203], [-640, 1166]], -40, 16),       // over the court
    deck(-40, 2150, 120, 2262, 80, [0, 2, 3]), ramp(120, 2178, 372, 2234, 80, -48, 'x', [0, 2]), ...posts([[-34, 2156], [-34, 2256], [114, 2156], [114, 2256]], -48, 72),       // the lookout in the yard
    box(-356, 1946, 136, 56, -32, 60, 0.12), ...steps(-466, 1960, -32, 0.12, 1), box(-290, 1890 + 118, 44, 44, -32, 44, 0.5), box(300, 1950, 44, 44, -32, 44, 0), box(352, 2020, 40, 40, -48, 40, 0.7), box(-700, 2430, 70, 70, 80, 48, 0.3), box(-620, 2400, 44, 44, 80, 40, 1), box(560, 2330, 72, 72, 80, 50, 0.1),
    ramp(-4, 498, 196, 556, 104, 24, 'x', [0, 2]), deck(-60, 498, -4, 1008, 104, [1]), ramp(-4, 952, 196, 1008, 104, 24, 'x', [0]), ...posts([[-8, 560], [-8, 700], [-8, 840], [-8, 946]], 24, 96),       // the upper walk in the south house
    box(430, 560, 52, 52, 24, 52, 0.2), box(470, 920, 60, 60, 24, 56, 0), box(410, 936, 40, 40, 24, 40, 0.4), box(330, 420, 48, 48, 24, 48, 0.1), box(250, 1130, 56, 56, 24, 56, 0.1),
  ],
  map02: [
    deck(376, -336, 640, -288, 64, [0, 2]), ramp(640, -336, 834, -288, 64, 96, 'x', [0, 2]), ...posts([[460, -331], [460, -293], [640, -331], [640, -293]], -32, 56),       // over the great hall
    deck(-514, -326, 4, -278, 64, [0, 2]), ...posts([[-430, -321], [-430, -283], [-170, -321], [-170, -283], [-300, -321], [-300, -283]], -32, 56),       // over the west hall
    ramp(984, -1440, 1040, -1230, 24, 120, 'y', [1, 3]), deck(556, -1230, 1040, -1174, 120, [0, 2]), ...posts([[984, -1180], [860, -1226], [860, -1180]], 24, 112), ...posts([[620, -1180], [700, -1180]], -32, 112),       // the high walk in the south yard
    ramp(300, -56, 356, 98, 8, 72, 'y', [1, 3]),
    box(880, -1400, 64, 64, 24, 60, 0.2), box(620, -1330, 60, 60, -32, 56, 0.1), box(676, -1370, 40, 40, -32, 40, 0.5), box(560, 40, 60, 60, 8, 58, 0.15), box(618, 20, 40, 40, 8, 40, 0.6), box(500, -400, 48, 48, -32, 48, 0.2), box(-120, -80, 56, 56, 0, 56, 0.2), box(-300, -130, 48, 48, 0, 48, 0),
    box(1400, -640, 72, 72, -96, 64, 0.1), box(1440, -1180, 72, 72, -96, 64, 0.2), box(1380, -1210, 40, 40, -96, 40, 0.6), box(-150, -960, 56, 56, -32, 52, 0.1), box(420, -1330, 56, 56, -32, 52, 0.2),
  ],
  e2m2: [
    deck(130, 380, 186, 582, 120, [1, 3]), deck(130, 324, 288, 380, 120, [2]), ramp(232, 126, 288, 324, 96, 120, 'y', [1, 3]), ramp(-96, 324, 130, 380, 0, 120, 'x', [0, 2]), ...posts([[136, 480], [180, 480], [136, 374], [282, 374], [282, 330], [238, 220], [282, 220]], -24, 100),       // the crossing in the great hall
    box(-300, 480, 64, 64, -24, 60, 0.1), box(-250, 520, 44, 44, -24, 44, 0.5), box(-180, 190, 60, 60, 0, 56, 0.2), box(390, 480, 60, 60, -24, 56, 0), box(330, 520, 40, 40, -24, 40, 0.3), box(20, 200, 44, 44, 0, 44, 0.4), box(-560, -400, 52, 52, -24, 50, 0.2), box(-200, -560, 48, 48, -12, 46, 0.1), box(250, 1000, 56, 56, 56, 54, 0.1), box(330, -260, 48, 48, -76, 46, 0.3),
  ],
};
