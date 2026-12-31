// Reads Doom's own file format: a level, its wall and floor pictures, sprites and sounds. (No screen needed.)
const s8 = (b, o) => { let s = ''; for (let i = 0; i < 8 && b[o + i]; i++) s += String.fromCharCode(b[o + i]); return s.toUpperCase(); };
export class Wad {
  constructor(buf) {
    this.u8 = new Uint8Array(buf); this.dv = new DataView(buf); this.lumps = []; this.at = new Map();
    const n = this.dv.getInt32(4, true), o = this.dv.getInt32(8, true);
    for (let i = 0; i < n; i++) { const q = o + i * 16, name = s8(this.u8, q + 8); this.lumps.push({ name, at: this.dv.getInt32(q, true), size: this.dv.getInt32(q + 4, true) }); this.at.set(name, i); }
  }
  has(n) { return this.at.has(n); }
  lump(n) { const l = this.lumps[this.at.get(n)]; return l && this.u8.subarray(l.at, l.at + l.size); }
  recs(l, size, fn) { const out = []; for (let o = l.at; o + size <= l.at + l.size; o += size) out.push(fn(o)); return out; }

  level(name) {
    const at = this.at.get(name), m = {}, d = this.dv, u = this.u8;
    for (let i = 1; i < 11 && this.lumps[at + i]; i++) { const l = this.lumps[at + i]; if (!(l.name in m)) m[l.name] = l; }
    const h = o => d.getInt16(o, true), w = o => d.getUint16(o, true);
    return {
      name,
      verts: this.recs(m.VERTEXES, 4, o => ({ x: h(o), y: h(o + 2) })),
      lines: this.recs(m.LINEDEFS, 14, o => ({ a: w(o), b: w(o + 2), flags: w(o + 4), sp: w(o + 6), tag: w(o + 8), r: w(o + 10), l: w(o + 12) })),
      sides: this.recs(m.SIDEDEFS, 30, o => ({ x: h(o), y: h(o + 2), up: s8(u, o + 4), low: s8(u, o + 12), mid: s8(u, o + 20), sec: w(o + 28) })),
      sectors: this.recs(m.SECTORS, 26, o => ({ floor: h(o), ceil: h(o + 2), fpic: s8(u, o + 4), cpic: s8(u, o + 12), light: h(o + 20), sp: h(o + 22), tag: h(o + 24) })),
      segs: this.recs(m.SEGS, 12, o => ({ a: w(o), b: w(o + 2), line: w(o + 6), side: w(o + 8) })),
      subs: this.recs(m.SSECTORS, 4, o => ({ n: w(o), at: w(o + 2) })),
      nodes: this.recs(m.NODES, 28, o => ({ x: h(o), y: h(o + 2), dx: h(o + 4), dy: h(o + 6), kids: [w(o + 24), w(o + 26)] })),
      things: this.recs(m.THINGS, 10, o => ({ x: h(o), y: h(o + 2), a: h(o + 4), type: h(o + 6), flags: w(o + 8) })),
    };
  }

  // ---- pictures, as { w, h, data: RGBA }
  pal() { return this._pal ||= this.lump('PLAYPAL').subarray(0, 768); }
  flat(name) {
    const b = this.lump(name), p = this.pal(), data = new Uint8Array(64 * 64 * 4);
    if (b) for (let i = 0; i < 4096; i++) { const c = b[i] * 3; data[i * 4] = p[c]; data[i * 4 + 1] = p[c + 1]; data[i * 4 + 2] = p[c + 2]; data[i * 4 + 3] = 255; }
    return { w: 64, h: 64, data };
  }
  // a picture in columns; dye: turns the green of the player's suit into another row of the palette
  patch(name, dye = null) {
    const l = this.lumps[this.at.get(name)]; if (!l) return null;
    const d = this.dv, u = this.u8, o = l.at, w = d.getInt16(o, true), h = d.getInt16(o + 2, true), p = this.pal(), data = new Uint8Array(w * h * 4);
    for (let x = 0; x < w; x++) {
      let q = o + d.getInt32(o + 8 + x * 4, true), top = -1;
      while (u[q] !== 255) {
        const t = u[q]; top = t <= top ? top + t : t; const n = u[q + 1];          // (tall pictures count on from the last piece)
        for (let i = 0; i < n; i++) {
          const y = top + i; if (y >= h) break; let c = u[q + 3 + i]; if (dye !== null && c >= 112 && c < 128) c = dye + c - 112;
          const j = (y * w + x) * 4; data[j] = p[c * 3]; data[j + 1] = p[c * 3 + 1]; data[j + 2] = p[c * 3 + 2]; data[j + 3] = 255;
        }
        q += n + 4;
      }
    }
    return { w, h, left: d.getInt16(o + 4, true), top: d.getInt16(o + 6, true), data };
  }
  texture(name) {
    if (!this.texAt) {
      this.texAt = new Map(); const pn = this.lumps[this.at.get('PNAMES')], d = this.dv;
      this.pnames = Array.from({ length: d.getInt32(pn.at, true) }, (_, i) => s8(this.u8, pn.at + 4 + i * 8));
      for (const k of ['TEXTURE2', 'TEXTURE1']) { const t = this.lumps[this.at.get(k)]; if (t) for (let i = 0, n = d.getInt32(t.at, true); i < n; i++) { const q = t.at + d.getInt32(t.at + 4 + i * 4, true); this.texAt.set(s8(this.u8, q), q); } }
    }
    const q = this.texAt.get(name); if (q === undefined) return null;
    const d = this.dv, w = d.getInt16(q + 12, true), h = d.getInt16(q + 14, true), data = new Uint8Array(w * h * 4); let holes = false;
    for (let i = 0, n = d.getInt16(q + 20, true); i < n; i++) {
      const o = q + 22 + i * 10, ox = d.getInt16(o, true), oy = d.getInt16(o + 2, true), p = this.patch(this.pnames[d.getInt16(o + 4, true)]); if (!p) continue;
      for (let y = Math.max(0, -oy); y < p.h && y + oy < h; y++) for (let x = Math.max(0, -ox); x < p.w && x + ox < w; x++) {
        const a = (y * p.w + x) * 4, b = ((y + oy) * w + x + ox) * 4; if (p.data[a + 3]) { data[b] = p.data[a]; data[b + 1] = p.data[a + 1]; data[b + 2] = p.data[a + 2]; data[b + 3] = 255; }
      }
    }
    for (let i = 3; i < data.length; i += 4) if (!data[i]) { holes = true; break; }
    return { w, h, data, holes };
  }
  // a sound: { rate, data: -1..1 }
  sound(name) {
    const b = this.lump('DS' + name); if (!b) return null;
    const rate = b[2] | b[3] << 8, n = Math.min(b.length - 8, b[4] | b[5] << 8 | b[6] << 16), data = new Float32Array(Math.max(1, n - 32));
    for (let i = 0; i < data.length; i++) data[i] = (b[24 + i] - 128) / 128;
    return { rate, data };
  }
}
