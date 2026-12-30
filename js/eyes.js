// The small eyes: finds robots in a 320x180 picture. No screen, no server. net = { layers: [{ i, o, st, d, k: Float32Array, b: Float32Array }], cut }
export function unpack(buf) {
  const v = new DataView(buf), n = v.getUint32(0, true), L = []; let at = 8; const cut = v.getFloat32(4, true);
  for (let q = 0; q < n; q++) { const [i, o, st, d, s] = [0, 1, 2, 3, 4].map(j => v.getUint32(at + j * 4, true)); at += 20; const m = o * s * s * i, k = new Float32Array(buf.slice(at, at + m * 4)); at += m * 4; const b = new Float32Array(buf.slice(at, at + o * 4)); at += o * 4; L.push({ i, o, st, d, s, k, b, last: q === n - 1 }); } return { L, cut };
}
function conv(x, w, h, l) {
  const { i: I, o: O, st, d, s, k, b } = l, p = s === 3 ? d : 0, W = Math.floor((w + 2 * p - d * (s - 1) - 1) / st) + 1, H = Math.floor((h + 2 * p - d * (s - 1) - 1) / st) + 1, y = new Float32Array(W * H * O), I4 = I - I % 4;
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const t = (Y * W + X) * O;
    for (let o = 0; o < O; o++) { let a = b[o], q = o * s * s * I;
      for (let v = 0; v < s; v++) { const r = Y * st + v * d - p; if (r < 0 || r >= h) { q += s * I; continue; }
        for (let u = 0; u < s; u++, q += I) { const c = X * st + u * d - p; if (c < 0 || c >= w) continue; const e = (r * w + c) * I; let j = 0, a0 = 0, a1 = 0; for (; j < I4; j += 4) { a0 += x[e + j] * k[q + j] + x[e + j + 1] * k[q + j + 1]; a1 += x[e + j + 2] * k[q + j + 2] + x[e + j + 3] * k[q + j + 3]; } for (; j < I; j++) a0 += x[e + j] * k[q + j]; a += a0 + a1; } }
      y[t + o] = l.last || a > 0 ? a : 0; } }
  return [y, W, H];
}
const ROOT = Float32Array.from({ length: 256 }, (_, i) => Math.sqrt(i / 255) * 2 - 0.6);
// rgb: Uint8 320x180x3, top row first → { sure (0..1), x, y (0..1 of the picture), map }
export function see(net, rgb) {
  const x = new Float32Array(320 * 184 * 3); for (let i = 0; i < 320 * 180 * 3; i++) x[i] = ROOT[rgb[i]]; let a = [x, 320, 184]; const L = net.L; for (let q = 0; q < 4; q++) a = conv(...a, L[q]); let b = a; for (let q = 4; q < 8; q++) b = conv(...b, L[q]);
  const C = L[7].o, [f, w, h] = a; for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { const s = ((Y * b[2] / h | 0) * b[1] + (X * b[1] / w | 0)) * C, t = (Y * w + X) * C; for (let c = 0; c < C; c++) f[t + c] += b[0][s + c]; }
  a = conv(f, w, h, L[8]); a = conv(...a, L[9]); const m = a[0]; let k = 0; for (let i = 1; i < m.length; i++) if (m[i] > m[k]) k = i; return { sure: 1 / (1 + Math.exp(-m[k])), x: (k % w + 0.5) / w, y: ((k / w | 0) + 0.5) * 8 / 180, map: m };
}
