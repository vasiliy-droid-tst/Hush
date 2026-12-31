// The small eyes: finds robots in a 320x180 picture. No screen, no server. net = { layers: [{ i, o, st, d, k: Float32Array, b: Float32Array }], cut }
export function unpack(buf) {
  const v = new DataView(buf), n = v.getUint32(0, true), L = []; let at = 8; const cut = v.getFloat32(4, true);
  for (let q = 0; q < n; q++) { const [i, o, st, d, s] = [0, 1, 2, 3, 4].map(j => v.getUint32(at + j * 4, true)); at += 20; const m = o * s * s * i, k = new Float32Array(buf.slice(at, at + m * 4)); at += m * 4; const b = new Float32Array(buf.slice(at, at + o * 4)); at += o * 4; L.push({ i, o, st, d, s, k, b, last: q === n - 1 }); } const net = { L, cut }; net.fast = quick(net); return net;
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
// the same four numbers at a time, where the browser can (WebAssembly; made by tools/fast-eyes.py): several times faster
const FAST = 'AGFzbQEAAAABDgFgCn9/f39/f39/f38AAwIBAAUDAQABBwsCAW0CAANyb3cAAArIBAHFBAIWfwN7A0AgACEKIAogAWohCyALIAFqIQwgCiACaiENIA0gAWohDiAOIAFqIQ8gDSACaiEQIBAgAWohESARIAFqIRIgAyEeIAchHyAFIR0DQCAeIRMgEyAEaiEUIBQgBGohFSAVIARqIRYgFiAEaiEXIBcgBGohGCAYIARqIRkgGSAEaiEaIBogBGohG/0MAAAAAAAAAAAAAAAAAAAAACEg/QwAAAAAAAAAAAAAAAAAAAAAISH9DAAAAAAAAAAAAAAAAAAAAAAhIkEAIRwDQCAgIAogHGr9AAIAIBMgHGr9AAIA/eYB/eQBISAgISALIBxq/QACACAUIBxq/QACAP3mAf3kASEhICIgDCAcav0AAgAgFSAcav0AAgD95gH95AEhIiAgIA0gHGr9AAIAIBYgHGr9AAIA/eYB/eQBISAgISAOIBxq/QACACAXIBxq/QACAP3mAf3kASEhICIgDyAcav0AAgAgGCAcav0AAgD95gH95AEhIiAgIBAgHGr9AAIAIBkgHGr9AAIA/eYB/eQBISAgISARIBxq/QACACAaIBxq/QACAP3mAf3kASEhICIgEiAcav0AAgAgGyAcav0AAgD95gH95AEhIiAcQRBqIRwgHCAESQ0ACyAgICH95AEgIv3kASEgIAYgIP0fACAg/R8BkiAg/R8CkiAg/R8DkiAfKgIAkkMAAAAAlzgCACAGQQRqIQYgH0EEaiEfIBsgBGohHiAdQQFrIR0gHQ0ACyAAIAlqIQAgCEEBayEIIAgNAAsL';
function quick(net) {
  let e; try { const t = atob(FAST), b = Uint8Array.from({ length: t.length }, (_, i) => t.charCodeAt(i)); e = new WebAssembly.Instance(new WebAssembly.Module(b)).exports; } catch { return null; }
  // the weights stay in its memory; behind them room for one layer's input (with a border of zeros) and output
  let at = 0, most = 0; const Q = net.L.map(l => { if (l.s !== 3) return null; const I = l.i + 3 & ~3, q = { I, k: at, b: at + l.o * 9 * I * 4 }; at = q.b + (l.o + 3 & ~3) * 4; return q; }); at = at + 15 & ~15;
  return { e, Q, at, room(n) { const need = this.at + n; if (need > e.m.buffer.byteLength) { const old = e.m.buffer.byteLength; e.m.grow(Math.ceil((need - old) / 65536)); } return new Float32Array(e.m.buffer); }, fill() { const F = this.room(0); net.L.forEach((l, n) => { const q = Q[n]; if (!q) return; for (let o = 0; o < l.o; o++) for (let t = 0; t < 9; t++) for (let i = 0; i < l.i; i++) F[q.k / 4 + (o * 9 + t) * q.I + i] = l.k[(o * 9 + t) * l.i + i]; F.set(l.b, q.b / 4); }); return this; } }.fill();
}
function layer(net, n, x, w, h) {
  const l = net.L[n], z = net.fast, q = z?.Q[n]; if (!q || l.last) return conv(x, w, h, l);
  const { st, d, o: O, i: I0 } = l, I = q.I, W = Math.floor((w - 1) / st) + 1, H = Math.floor((h - 1) / st) + 1, w2 = w + 2 * d, size = w2 * (h + 2 * d) * I, F = z.room((size + W * H * O) * 4 + 16), A = z.at / 4, Y = A + size;
  F.fill(0, A, Y); for (let r = 0; r < h; r++) { const a = A + ((r + d) * w2 + d) * I; if (I === I0) F.set(x.subarray(r * w * I, (r + 1) * w * I), a); else for (let c = 0; c < w; c++) for (let i = 0; i < I0; i++) F[a + c * I + i] = x[(r * w + c) * I0 + i]; }
  for (let r = 0; r < H; r++) z.e.row((A + r * st * w2 * I) * 4, d * I * 4, d * w2 * I * 4, q.k, I * 4, O, (Y + r * W * O) * 4, q.b, W, st * I * 4); return [F.slice(Y, Y + W * H * O), W, H];
}
const ROOT = Float32Array.from({ length: 256 }, (_, i) => Math.sqrt(i / 255) * 2 - 0.6);
// rgb: Uint8 320x180x3, top row first → { sure (0..1), x, y (0..1 of the picture), map }
export function see(net, rgb) {
  const x = new Float32Array(320 * 184 * 3); for (let i = 0; i < 320 * 180 * 3; i++) x[i] = ROOT[rgb[i]]; let a = [x, 320, 184]; const L = net.L; for (let q = 0; q < 4; q++) a = layer(net, q, ...a); let b = a; for (let q = 4; q < 8; q++) b = layer(net, q, ...b);
  const C = L[7].o, [f, w, h] = a; for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { const s = ((Y * b[2] / h | 0) * b[1] + (X * b[1] / w | 0)) * C, t = (Y * w + X) * C; for (let c = 0; c < C; c++) f[t + c] += b[0][s + c]; }
  a = layer(net, 8, f, w, h); a = conv(...a, L[9]); const m = a[0]; let k = 0; for (let i = 1; i < m.length; i++) if (m[i] > m[k]) k = i; return { sure: 1 / (1 + Math.exp(-m[k])), x: (k % w + 0.5) / w, y: ((k / w | 0) + 0.5) * 8 / 180, map: m };
}
