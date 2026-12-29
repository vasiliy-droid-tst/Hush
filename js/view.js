// Draws the level, the fighters and the weapon in your hands with the graphics chip (WebGL 2), lit the way Doom is:
// every room has its own light, and the dark swallows what is far away.
import { STEP, NOT } from './level.js';
import { tallOf } from './sim.js';
const TEXW = 256;
const LIGHT = `
uniform vec4 uFlash[8]; uniform vec3 uTint[8]; uniform float uGamma;
vec3 lit(vec3 c, float light, float dist, vec3 p) {
  float shade = 2.0 - (light + 12.0) / 128.0, dark = clamp(shade - min(0.72, 46.0 / max(dist, 1.0)), 0.0, 0.965), q; vec3 k = vec3(1.0 - dark);
  for (int i = 0; i < 8; i++) { if (uFlash[i].w <= 0.0) break; q = max(0.0, 1.0 - distance(p, uFlash[i].xyz) / 520.0); k += uTint[i] * uFlash[i].w * q * q; }
  return pow(c * min(k, vec3(1.4)), vec3(uGamma));
}`;
const WORLD_V = `#version 300 es
precision highp float; precision highp sampler2D;
layout(location=0) in vec2 aPos; layout(location=1) in float aU; layout(location=2) in vec4 aRef; layout(location=3) in vec4 aMore;
uniform sampler2D uSec; uniform mat4 uVP; uniform vec2 uSize; out vec2 vUV; out vec3 vP; out float vL;
float plane(float r) { int i = int(r + 0.5); vec4 s = texelFetch(uSec, ivec2((i >> 1) % ${TEXW}, (i >> 1) / ${TEXW}), 0); return (i & 1) == 0 ? s.x : s.y; }
void main() {
  float z = plane(aRef.x); int mode = int(aRef.w + 0.5); if (mode == 1) z = max(z, plane(aRef.y)); if (mode == 2) z = min(z, plane(aRef.y)); if (mode == 4) z += aRef.y;
  vUV = mode == 3 ? vec2(aPos.x, -aPos.y) / 64.0 : vec2(aU, plane(aRef.z) + aMore.x - z) / uSize;
  int s = int(aMore.y + 0.5); vL = texelFetch(uSec, ivec2(s % ${TEXW}, s / ${TEXW}), 0).z + aMore.z; vP = vec3(aPos, z); gl_Position = uVP * vec4(vP, 1.0);
}`;
const WORLD_F = `#version 300 es
precision highp float; in vec2 vUV; in vec3 vP; in float vL; uniform sampler2D uTex; uniform vec3 uEye; uniform float uFull; out vec4 o; ${LIGHT}
void main() { vec4 c = texture(uTex, vUV); if (c.a < 0.5) discard; o = vec4(lit(c.rgb, vL, distance(vP, uEye), vP), 1.0); }`;
const SKY_F = `#version 300 es
precision highp float; in vec2 vUV; in vec3 vP; in float vL; uniform sampler2D uTex; uniform vec3 uEye; out vec4 o;
void main() { vec3 d = normalize(vP - uEye); o = vec4(texture(uTex, vec2(-atan(d.y, d.x) * 0.63662, clamp(0.72 - d.z * 0.9, 0.02, 0.98))).rgb, 1.0); }`;
const SPR_V = `#version 300 es
precision highp float; layout(location=0) in vec3 aPos; layout(location=1) in vec2 aUV; layout(location=2) in vec2 aL; uniform mat4 uVP; out vec2 vUV; out vec3 vP; out vec2 vL;
void main() { vUV = aUV; vP = aPos; vL = aL; gl_Position = uVP * vec4(aPos, 1.0); }`;
const SPR_F = `#version 300 es
precision highp float; in vec2 vUV; in vec3 vP; in vec2 vL; uniform sampler2D uTex; uniform vec3 uEye; uniform float uBlob; out vec4 o; ${LIGHT}
void main() {
  if (uBlob > 0.5) { vec2 q = vUV * 2.0 - 1.0; float a = atan(q.y, q.x); if (length(q) > 0.72 + 0.2 * sin(a * 5.0 + vL.y) + 0.08 * sin(a * 11.0)) discard; o = vec4(lit(vec3(0.33, 0.02, 0.02), vL.x, distance(vP, uEye), vP), 1.0); return; }
  vec4 c = texture(uTex, vUV); if (c.a < 0.5) discard; o = vec4(lit(c.rgb, vL.x, uEye.z > 90000.0 ? 60.0 : distance(vP, uEye), vP), 1.0);
}`;

export class View {
  constructor(canvas, wad, level) {
    this.canvas = canvas; this.wad = wad; this.level = level; const g = this.g = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('This browser cannot draw 3D (WebGL 2 is missing).');
    this.tex = new Map(); this.prog = { world: this.program(WORLD_V, WORLD_F), sky: this.program(WORLD_V, SKY_F), spr: this.program(SPR_V, SPR_F) };
    this.sharp = 1; this.gamma = 1; this.flash = new Float32Array(32); this.tint = new Float32Array(24); this.time = 0; this.build();
    this.dyn = g.createBuffer(); this.dynA = g.createVertexArray(); g.bindVertexArray(this.dynA); g.bindBuffer(g.ARRAY_BUFFER, this.dyn); [[3, 0], [2, 12], [2, 20]].forEach(([n, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, g.FLOAT, false, 28, o); }); g.bindVertexArray(null);
    this.frames(); g.enable(g.DEPTH_TEST);
  }
  program(v, f) {
    const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = g.getUniformLocation(p, a.name); } return { p, u };
  }
  picture(p, wrap = true) {
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, p.w, p.h, 0, g.RGBA, g.UNSIGNED_BYTE, p.data);
    if (wrap) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, wrap ? (p.holes ? g.NEAREST_MIPMAP_NEAREST : g.NEAREST_MIPMAP_LINEAR) : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); if (p.holes) g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LOD, 1);
    const w = wrap ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); return { t, w: p.w, h: p.h, left: p.left, top: p.top };
  }
  sprite(name, dye = null) { const k = name + (dye ?? ''); if (!this.tex.has(k)) { const p = this.wad.patch(name, dye); this.tex.set(k, p && this.picture(p, false)); } return this.tex.get(k); }

  // walls and floors, once: heights are looked up while drawing, so doors and lifts move by themselves
  build() {
    const L = this.level, g = this.g, groups = new Map(), F = s => s.i * 2, C = s => s.i * 2 + 1;
    const put = (key, v) => { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(...v); };
    const quad = (key, l, back, u0, top, bot, anchor, off, sec) => {
      const [x1, y1, x2, y2] = back ? [l.x2, l.y2, l.x1, l.y1] : [l.x1, l.y1, l.x2, l.y2], con = l.dy === 0 ? -10 : l.dx === 0 ? 10 : 0, u1 = u0 + l.len, v = (x, y, u, r) => [x, y, u, r[0], r[1], anchor, r[2], off, sec.i, con, 0];
      const a = v(x1, y1, u0, top), b = v(x2, y2, u1, top), c = v(x2, y2, u1, bot), d = v(x1, y1, u0, bot); put(key, [...a, ...b, ...c, ...a, ...c, ...d]);
    };
    const dims = n => { const p = this.pic('w:' + n); return p || { w: 64, h: 128 }; };
    for (const l of L.lines) for (const back of [false, true]) {
      const n = back ? l.l : l.r; if (n === NOT) continue; const s = L.sides[n], me = back ? l.back : l.front, o = back ? l.front : l.back, low = l.flags & 16, up = l.flags & 8;
      if (!o) { if (s.mid !== '-') { const h = dims(s.mid).h; quad('w:' + s.mid, l, back, s.x, [C(me), 0, 0], [F(me), 0, 0], low ? F(me) : C(me), (low ? h : 0) + s.y, me); } continue; }
      if (me.sky && o.sky) quad('sky', l, back, 0, [C(me), 0, 0], [C(me), C(o), 2], 0, 0, me);
      else if (s.up !== '-') { const h = dims(s.up).h; quad('w:' + s.up, l, back, s.x, [C(me), 0, 0], [C(me), C(o), 2], up ? C(me) : C(o), (up ? 0 : h) + s.y, me); }
      if (s.low !== '-') quad('w:' + s.low, l, back, s.x, [F(me), F(o), 1], [F(me), 0, 0], low ? C(me) : F(o), s.y, me);
      if (s.mid !== '-') { const h = dims(s.mid).h, ref = low ? (me.floor > o.floor ? F(me) : F(o)) : (me.ceil < o.ceil ? C(me) : C(o)), top = (low ? h : 0) + s.y; quad('w:' + s.mid, l, back, s.x, [ref, top, 4], [ref, top - h, 4], ref, top, me); }
    }
    for (const p of L.pieces()) {
      const s = L.sectors[p.sec]; for (const [r, pic] of [[F(s), s.fpic], [C(s), s.cpic]]) { const out = []; for (let i = 1; i + 1 < p.pts.length; i++) for (const q of [p.pts[0], p.pts[i], p.pts[i + 1]]) out.push(q[0], q[1], 0, r, 0, 0, 3, 0, s.i, 0, 0); put(pic === 'F_SKY1' ? 'sky' : 'f:' + pic, out); }
    }
    let n = 0; for (const v of groups.values()) n += v.length; const all = new Float32Array(n); this.parts = []; n = 0;
    for (const [key, v] of [...groups].sort((a, b) => a[0] === 'sky' ? 1 : b[0] === 'sky' ? -1 : 0)) { all.set(v, n); this.parts.push({ key, at: n / 11, n: v.length / 11 }); n += v.length; }
    this.vao = g.createVertexArray(); g.bindVertexArray(this.vao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, all, g.STATIC_DRAW);
    // position 2, u 1, [plane, second plane, anchor plane, mode] 4, [offset, room, contrast, -] 4
    [[2, 0], [1, 8], [4, 12], [4, 28]].forEach(([k, o], i) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, k, g.FLOAT, false, 44, o); }); g.bindVertexArray(null);
    this.secH = Math.ceil(L.sectors.length / TEXW); this.secData = new Float32Array(TEXW * this.secH * 4); this.secT = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.secT); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.NEAREST); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, TEXW, this.secH, 0, g.RGBA, g.FLOAT, this.secData); L.changed = true;
    for (const p of this.parts) if (p.key !== 'sky') this.pic(p.key); this.sky = this.picture(this.wad.texture('SKY1'));
  }
  pic(key) { if (!this.tex.has(key)) { const p = key[0] === 'f' ? this.wad.flat(key.slice(2)) : this.wad.texture(key.slice(2)); this.tex.set(key, p && this.picture(p)); } return this.tex.get(key); }
  moving(key) { const m = /^f:(FWATER|NUKAGE|BLOOD|LAVA)\d$/.exec(key); return m ? this.pic('f:' + m[1] + (1 + (this.time * 4 | 0) % (m[1] === 'NUKAGE' || m[1] === 'BLOOD' ? 3 : 4))) || this.pic(key) : this.pic(key); }
  // which picture shows a player from which side: { A: [[name, mirrored] × 8] }
  frames() {
    this.fr = {}; for (const { name } of this.wad.lumps) { const m = /^PLAY[A-N]/.test(name) ? '' : /^MISLA/.test(name) ? 'rocket' : null; if (m === null) continue; for (let i = 4; i + 1 < name.length; i += 2) { const f = this.fr[m || name[i]] ||= [], r = +name[i + 1]; if (r === 0) for (let k = 0; k < 8; k++) f[k] = [name, false]; else f[r - 1] = [name, i > 4]; } }
  }

  size() { const c = this.canvas, k = Math.min(devicePixelRatio || 1, 1.75) * this.sharp, w = Math.max(1, Math.round(c.clientWidth * k)), h = Math.max(1, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  // cam: { x, y, z, yaw, pitch, roll, fov }; people: [{ f, frame, yaw, dye, crouch }]
  draw(cam, dt, { people = [], blood = [], fx = [], lures = [], bolts = [], hand = null }) {
    const g = this.g, L = this.level; this.time += dt; this.size(); const W = this.canvas.width, H = this.canvas.height; g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    if (L.changed) { L.changed = false; const d = this.secData; for (const s of L.sectors) { d[s.i * 4] = s.floor; d[s.i * 4 + 1] = Math.max(s.floor, s.ceil); d[s.i * 4 + 2] = s.light; } g.bindTexture(g.TEXTURE_2D, this.secT); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, TEXW, this.secH, g.RGBA, g.FLOAT, d); }
    // the camera
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), f = [cy * cp, sy * cp, -sp], r0 = [sy, -cy, 0], u0 = [cy * sp, sy * sp, cp], cr = Math.cos(cam.roll || 0), sr = Math.sin(cam.roll || 0), r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr);
    const asp = W / H, ty = Math.min(Math.tan(cam.fov / 2) / asp, 0.95) * (cam.zoom || 1), sx = 1 / (ty * asp), s = 1 / ty, n = 3, far = 6000, A = (far + n) / (far - n), B = -2 * far * n / (far - n), dot = v => -(v[0] * cam.x + v[1] * cam.y + v[2] * cam.z);
    this.wide = ty * asp;      // (half the picture's width at a distance of 1)
    const M = new Float32Array([r[0] * sx, u[0] * s, f[0] * A, f[0], r[1] * sx, u[1] * s, f[1] * A, f[1], r[2] * sx, u[2] * s, f[2] * A, f[2], dot(r) * sx, dot(u) * s, dot(f) * A + B, dot(f)]);
    const common = P => { g.useProgram(P.p); g.uniformMatrix4fv(P.u.uVP, false, M); g.uniform3f(P.u.uEye, cam.x, cam.y, cam.z); if (P.u.uFlash) { g.uniform4fv(P.u.uFlash, this.flash); g.uniform3fv(P.u.uTint, this.tint); g.uniform1f(P.u.uGamma, 1 / this.gamma); } if (P.u.uTex) g.uniform1i(P.u.uTex, 0); if (P.u.uSec) { g.uniform1i(P.u.uSec, 1); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.secT); g.activeTexture(g.TEXTURE0); } };
    g.disable(g.BLEND); g.bindVertexArray(this.vao); common(this.prog.world); const U = this.prog.world.u;
    for (const p of this.parts) { if (p.key === 'sky') { common(this.prog.sky); g.bindTexture(g.TEXTURE_2D, this.sky.t); g.uniform2f(this.prog.sky.u.uSize, 64, 64); } else { const t = this.moving(p.key); if (!t) continue; g.bindTexture(g.TEXTURE_2D, t.t); g.uniform2f(U.uSize, t.w, t.h); } g.drawArrays(g.TRIANGLES, p.at, p.n); }
    // blood on the floor, then everybody and everything that stands
    const S = this.prog.spr; common(S); g.bindVertexArray(this.dynA); g.bindBuffer(g.ARRAY_BUFFER, this.dyn);
    if (blood.length) { const v = []; for (const b of blood) { const z = b.z + 0.4, k = b.r, li = L.sectorAt(b.x, b.y).light, e = b.x * 7 + b.y; const q = (x, y) => [b.x + x * k, b.y + y * k, z, (x + 1) / 2, (y + 1) / 2, li, e]; v.push(...q(-1, -1), ...q(1, -1), ...q(1, 1), ...q(-1, -1), ...q(1, 1), ...q(-1, 1)); } g.uniform1f(S.u.uBlob, 1); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(-1, -2); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, v.length / 7); g.disable(g.POLYGON_OFFSET_FILL); }
    g.uniform1f(S.u.uBlob, 0); const right = [sy, -cy];
    const stand = (t, x, y, z, k, flip, light, squash = 1) => { if (!t) return; const l = (flip ? t.w - t.left : t.left) * k, a = -l, b = t.w * k - l, h = t.h * k * squash, z0 = z, [u, v] = flip ? [1, 0] : [0, 1], q = (s, zz, uu, vv) => [x + right[0] * s, y + right[1] * s, zz, uu, vv, light, 0]; const d = [...q(a, z0 + h, u, 0), ...q(b, z0 + h, v, 0), ...q(b, z0, v, 1), ...q(a, z0 + h, u, 0), ...q(b, z0, v, 1), ...q(a, z0, u, 1)]; g.bindTexture(g.TEXTURE_2D, t.t); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.DYNAMIC_DRAW); g.drawArrays(g.TRIANGLES, 0, 6); };
    const turned = (o, fr) => fr[Math.floor((((Math.atan2(o.y - cam.y, o.x - cam.x) - o.yaw) / (Math.PI / 4) + 4.5) % 8 + 8) % 8)] || fr[0];
    for (const p of people) { const [name, flip] = turned(p.f, this.fr[p.frame]); stand(this.sprite(name, p.dye), p.f.x, p.f.y, p.f.z, 1, flip, L.sectorAt(p.f.x, p.f.y).light, p.f.dead ? 1 : 1 - 0.37 * p.f.low); }
    for (const o of lures) stand(this.sprite('CLIPA0'), o.x, o.y, o.z, 0.7, false, L.sectorAt(o.x, o.y).light + 40);
    for (const o of bolts) { const [n, flip] = o.kind === 'rocket' ? turned(o, this.fr.rocket) : ['PLSS' + 'AB'[(this.time * 12 | 0) % 2] + '0', false], t = this.sprite(n); if (t && Math.hypot(o.x - cam.x, o.y - cam.y) > 30) stand(t, o.x, o.y, o.z - t.h / 2, 1, flip, 400); }
    for (const o of fx) { const t = this.sprite(o.pic + o.seq[Math.min(o.seq.length - 1, o.t / o.each | 0)] + '0'), k = o.size || 1; if (t) stand(t, o.x, o.y, o.z - t.h * k / 2, k, false, o.bright || (o.pic === 'PUFF' && o.t < 0.1) ? 400 : L.sectorAt(o.x, o.y).light); }
    // what is in your hands: Doom's picture for a screen of 320 × 200, standing on the bottom edge
    if (hand) {
      g.clear(g.DEPTH_BUFFER_BIT); const k = Math.min(H / 200, W / 190) * (W < H ? 1 : 0.95); g.uniform3f(S.u.uEye, 0, 0, 99999); g.uniformMatrix4fv(S.u.uVP, false, new Float32Array([2 / W, 0, 0, 0, 0, -2 / H, 0, 0, 0, 0, 0, 0, -1, 1, 0, 1]));
      for (const [name, bright] of hand.pics) { const t = this.sprite(name); if (!t) continue; const m = k * (hand.big || 1), x = W / 2 + (1 - t.left - 160 + hand.x) * m, y = H + (32 - t.top - 200 + 14 + hand.y) * m, w = t.w * m, h = t.h * m, li = bright ? 255 : hand.light, q = (a, b, c, d) => [a, b, 0, c, d, li, 0]; g.bindTexture(g.TEXTURE_2D, t.t); g.bufferData(g.ARRAY_BUFFER, new Float32Array([...q(x, y, 0, 0), ...q(x + w, y, 1, 0), ...q(x + w, y + h, 1, 1), ...q(x, y, 0, 0), ...q(x + w, y + h, 1, 1), ...q(x, y + h, 0, 1)]), g.DYNAMIC_DRAW); g.disable(g.DEPTH_TEST); g.drawArrays(g.TRIANGLES, 0, 6); g.enable(g.DEPTH_TEST); }
    }
    g.bindVertexArray(null);
  }
}
