// Looks at the pictures for the small eyes, beside the game, so that it never stutters. In: a picture 640x360 (RGBA, bottom row first)
import { unpack, see } from './eyes.js';
let net = null; const W = 640, H = 360, w = 320, h = 180, rgb = new Uint8Array(w * h * 3);
onmessage = e => {
  const m = e.data; if (m.net) { net = unpack(m.net); postMessage({ ready: true }); return; }
  const d = new Uint8Array(m.data);
  // with the special sight: where most of the pink is
  if (m.special) { const n = new Uint32Array(64); let all = 0; for (let y = 0; y < H; y++) for (let x = 0, r = y * W * 4; x < W; x++, r += 4) if (d[r] - d[r + 1] > 60 && d[r + 2] - d[r + 1] > 40) { n[x / 10 | 0]++; all++; } let k = 0; for (let i = 1; i < 64; i++) if (n[i] > n[k]) k = i; postMessage({ id: m.id, yes: all > 24, x: (k + 0.5) / 64, sure: 1 }); return; }
  let o = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((H - 1 - 2 * y) * W + 2 * x) * 4, b = a - W * 4; for (let c = 0; c < 3; c++) rgb[o++] = d[a + c] + d[a + 4 + c] + d[b + c] + d[b + 4 + c] + 2 >> 2; }
  if (m.daze > 0.02) dazed(rgb, m.daze); const r = see(net, rgb); postMessage({ id: m.id, yes: r.sure > net.cut, x: r.x, y: r.y, sure: r.sure, all: several(r.map, Math.log(net.cut / (1 - net.cut))) });
};
// everybody it is sure of, the surest first: where they are from left to right (0..1). The picture has 40 columns of squares
function several(map, least) { const top = new Float32Array(40).fill(-1e9), l = []; map.forEach((v, i) => { if (v > top[i % 40]) top[i % 40] = v; }); for (let n = 0; n < 6; n++) { let k = 0; for (let i = 1; i < 40; i++) if (top[i] > top[k]) k = i; if (top[k] <= least) break; l.push((k + 0.5) / 40); for (let i = Math.max(0, k - 2); i <= k + 2 && i < 40; i++) top[i] = -1e9; } return l; }
// a blow to the head: the edges blurred and a little darker, the middle clear, as on the player's own screen (style.css, #edge and #dark)
function dazed(p, k) {
  const v = k * w / 110, R = 6, a = Float32Array.from({ length: R + 1 }, (_, i) => Math.exp(-0.5 * (i / v) ** 2)), all = a.reduce((s, x, i) => s + (i ? 2 * x : x), 0), t = new Float32Array(p.length), q = new Float32Array(p.length), lim = (i, n) => i < 0 ? 0 : i >= n ? n - 1 : i;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let i = -R; i <= R; i++) s += a[i < 0 ? -i : i] * p[(y * w + lim(x + i, w)) * 3 + c]; t[(y * w + x) * 3 + c] = s / all; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let i = -R; i <= R; i++) s += a[i < 0 ? -i : i] * t[(lim(y + i, h) * w + x) * 3 + c]; q[(y * w + x) * 3 + c] = s / all; }
  const f = (r, a, b) => Math.max(0, Math.min(1, (r - a) / (b - a))); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.hypot((x / w - 0.5) * 2, (y / h - 0.5) * 2) / Math.SQRT2, m = f(r, 0.28, 0.6), d = 1 - 0.5 * k * f(r, 0.3, 0.95), j = (y * w + x) * 3; for (let c = 0; c < 3; c++) p[j + c] = (p[j + c] * (1 - m) + q[j + c] * m) * d; }
}
