// Draws the game with Babylon.js: the map with its worked-out light and shadows, robots with moving shadows, the weapon in your hands.
// Our own camera and shaders on Babylon's scene, meshes, textures and picture effects. The rules know nothing of this file.
import * as B from '../vendor/babylon.js'; import { faces, SIZE, PROBE, PROBEZ } from './geo.js';
const TEXW = 256, SHADOWS = 4, TILE = 512, REACH = 560, MOON = (v => v.map(c => c / Math.hypot(...v)))([0.42, 0.3, 0.86]);
const HEAD = 'precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;\n';
// ---- what all share: how bright a light value looks (as in Hush: the dark swallows what is far away), flashes, special sight, night vision
const LIGHT = `
uniform vec4 uFlash[8]; uniform vec3 uTint[8]; uniform float uGamma; uniform float uNight; uniform float uSight; uniform vec3 uEye;
uniform sampler3D uAir; uniform sampler3D uDir; uniform vec3 uA0; uniform vec3 uAn;
vec3 seen(vec3 c) { if (uSight < 0.5) return c; float g = 0.8 * pow(min(1.0, dot(c, vec3(0.35, 0.5, 0.15)) * 1.9), 0.8); return uSight > 1.5 ? g * vec3(0.3, 0.38, 0.55) + vec3(0.02, 0.025, 0.05) : vec3(g); }
vec3 inAir(vec3 p) { return ((p - uA0) / vec3(${PROBE}.0, ${PROBE}.0, ${PROBEZ}.0) + 0.5) / uAn; }
vec3 air(vec3 p) { return texture(uAir, inAir(p)).rgb * 1.5; }
vec3 from(vec3 p) { return texture(uDir, inAir(p)).rgb * 2.0 - 1.004; }
float lum(vec3 c) { return dot(c, vec3(0.35, 0.5, 0.15)); }
vec3 bright(vec3 e, float dist) {
  float l = lum(e), v = mix(l, 0.72 + l * 0.6, uNight), x = (v * 255.0 + 12.0) / 128.0 - 1.0 + min(0.72, 44.0 / max(dist, 1.0)) * 0.92, k = 0.5 * (x + sqrt(x * x + 0.115));
  return min(k, 1.35 + 1.2 * uNight) * mix(vec3(1.0), e / max(l, 0.02), 0.62);
}
vec3 flashes(vec3 p, vec3 n) { vec3 k = vec3(0.0); for (int i = 0; i < 8; i++) { if (uFlash[i].w <= 0.0) break; vec3 d = uFlash[i].xyz - p; float r = length(d), q = max(0.0, 1.0 - r / 520.0); k += uTint[i] * uFlash[i].w * q * q * (0.35 + 0.9 * max(0.0, dot(n, d / max(r, 1.0)))); } return k; }
vec3 done(vec3 c) { return seen(pow(max(c, vec3(0.0)), vec3(uGamma))); }`;
// the shadows of the robots: each has a small picture of its own from the lamp that lights it most
const SHADE = `
uniform mat4 uShM[${SHADOWS}]; uniform vec4 uShL[${SHADOWS}]; uniform vec4 uShN[${SHADOWS}]; uniform sampler2D uSh;
float fall(float d) { float k = 1.0 - d / ${REACH}.0; return k <= 0.0 ? 0.0 : k * k / (1.0 + d * d / 11025.0) * 1.55; }
float taken(vec3 p, vec3 n) {
  float t = 0.0; for (int i = 0; i < ${SHADOWS}; i++) { if (uShL[i].w <= 0.0) continue; vec4 q = uShM[i] * vec4(p, 1.0); if (q.w < 1.0) continue; vec2 s = q.xy / q.w * 0.5 + 0.5; if (s.x < 0.01 || s.y < 0.01 || s.x > 0.99 || s.y > 0.99) continue;
    float a = 0.0; vec2 o = vec2(float(i - (i / 2) * 2), float(i / 2)); for (int j = 0; j < 9; j++) { vec2 h = (vec2(float(j - (j / 3) * 3), float(j / 3)) - 1.0) * (0.0032 + 0.000012 * uShN[i].x); float z = texture2D(uSh, (clamp(s + h, 0.005, 0.995) + o) * 0.5).r; a += z > 0.0 && z * 1000.0 < q.w - 2.5 ? 1.0 : 0.0; } if (a <= 0.0) continue;
    vec3 d = uShL[i].xyz - p; float r = length(d), moon = uShN[i].y; t += a / 9.0 * uShN[i].z * uShL[i].w * max(0.0, dot(n, d / r) * 0.86 + 0.14) * (moon > 0.5 ? 1.0 : fall(r) * 1.12); }
  return t;
}`;
const WORLD_V = HEAD + `
attribute vec3 position; attribute float aU; attribute vec4 aRef; attribute vec3 aMore; attribute vec3 aN; attribute vec3 aLm;
uniform sampler2D uSec; uniform mat4 uVP; uniform vec2 uSize; varying vec2 vUV; varying vec3 vP; varying vec3 vN; varying vec2 vLm; varying float vG;
float plane(float r) { int i = int(r + 0.5); vec4 s = texelFetch(uSec, ivec2((i >> 1) % ${TEXW}, (i >> 1) / ${TEXW}), 0); return (i & 1) == 0 ? s.x : s.y; }
void main() {
  int mode = int(aRef.w + 0.5); float z;
  if (mode == 5) { z = aRef.x; vUV = vec2(aU, aRef.y) / uSize; }
  else if (mode == 6) { z = aRef.x + plane(aRef.z); vUV = vec2(aU, aRef.y) / uSize; }       // (on a lift)
  else { z = plane(aRef.x); if (mode == 1) z = max(z, plane(aRef.y)); if (mode == 2) z = min(z, plane(aRef.y)); if (mode == 4) z += aRef.y; vUV = mode == 3 ? vec2(position.x, -position.y) / 64.0 : vec2(aU, plane(aRef.z) + aMore.x - z) / uSize; }
  vP = vec3(position.xy, z); vN = aN; vG = aMore.z; vLm = aLm.x < 0.0 ? vec2(-1.0) : vec2(aLm.x, aLm.y + (aLm.z > 9e5 ? 0.0 : (z - aLm.z) / 8.0)); gl_Position = uVP * vec4(vP, 1.0);
}`;
const WORLD_F = HEAD + `
varying vec2 vUV; varying vec3 vP; varying vec3 vN; varying vec2 vLm; varying float vG; uniform sampler2D uTex; uniform sampler2D uLm; uniform vec2 uLmS; uniform vec2 uTx; uniform float uEmis; uniform float uWet; uniform float uTime; ${LIGHT} ${SHADE}
float h3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float grime(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  vec2 uv = vUV; vec3 V = uEye - vP; float dist = length(V); V /= dist;
  if (uWet > 0.5) uv += vec2(sin(vP.y * 0.05 + uTime * 0.9), cos(vP.x * 0.045 + uTime * 0.8)) * 0.035;
  vec4 c = texture2D(uTex, uv); if (c.a < 0.5) discard;
  // relief out of the picture: light parts stand out, dark joints lie deep
  vec3 n = vN, dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vUV), uy = dFdy(vUV); vec3 T = cross(dy, n) * ux.x + cross(n, dx) * uy.x, K = cross(dy, n) * ux.y + cross(n, dx) * uy.y; float m = 1.0 / sqrt(max(max(dot(T, T), dot(K, K)), 1e-12));
  float h = lum(c.rgb), hx = lum(texture2D(uTex, uv + vec2(uTx.x, 0.0)).rgb), hy = lum(texture2D(uTex, uv + vec2(0.0, uTx.y)).rgb), near = clamp(1.4 - dist / 700.0, 0.0, 1.0); vec3 N = normalize(n - (T * m * (hx - h) + K * m * (hy - h)) * 3.2 * near);
  if (uWet > 0.5) N = normalize(n + vec3(sin(vP.x * 0.11 + uTime * 1.7) + sin(vP.y * 0.17 - uTime), cos(vP.y * 0.13 + uTime * 1.4) + cos(vP.x * 0.19 + uTime), 0.0) * 0.045);
  vec3 q = vP + n * 6.0, e; if (vLm.x < 0.0) e = air(q); else { e = texture2D(uLm, vLm * uLmS).rgb; e = e * e * 2.0; }
  vec3 D = from(q); float dl = length(D); D /= max(dl, 0.01);
  float s = taken(vP, n); if (s > 0.0) { float l = lum(e); e *= max(0.1, 1.0 - 1.5 * s / max(l, 0.02)); }
  e *= clamp(1.0 + (dot(N, D) - dot(n, D)) * 1.5 * min(1.0, dl * 1.4), 0.35, 1.9);
  // years of dirt: stains, streaks down the walls, fine grain close by
  if (uWet < 0.5) { float up = abs(n.z), g1 = grime(vP * vec3(0.021, 0.021, mix(0.007, 0.021, up))), g2 = grime(vP * vec3(0.09, 0.09, mix(0.02, 0.09, up)) + 7.0), g3 = grime(vP * 0.7); float d = smoothstep(0.35, 0.85, g1 * 0.6 + g2 * 0.4); c.rgb *= mix(vec3(1.0), vec3(0.5, 0.45, 0.39), d * 0.75) * (0.93 + 0.14 * mix(0.5, g3, near)); }
  vec3 k = bright(e, dist) + flashes(vP, N); float gloss = uWet > 0.5 ? 0.9 : clamp(0.42 - abs(h - 0.3), 0.05, 0.4), sp = pow(max(0.0, dot(reflect(-V, N), D)), uWet > 0.5 ? 60.0 : 18.0) * gloss * dl;
  vec3 col = c.rgb * k * 1.12 + e * sp * 0.9 * (uWet > 0.5 ? 1.0 : 0.55); if (uWet > 0.5) col += e * pow(1.0 - max(0.0, dot(N, V)), 4.0) * 0.35;
  float g = uEmis * smoothstep(0.5, 0.85, max(c.r, max(c.g, c.b))); col = mix(col, c.rgb * vec3(1.0, 0.96, 0.9) * 0.92, g); gl_FragColor = vec4(done(col), 1.0);
}`;
// the glass of a lamp (its colour lies in aU, aRef) and its glow in the air
const LAMP_F = HEAD + `varying vec2 vUV; varying vec3 vP; varying vec3 vN; varying vec2 vLm; varying float vG; ${LIGHT} void main() { vec3 a = air(vP - vec3(0.0, 0.0, 12.0)); gl_FragColor = vec4(seen(min(vec3(1.0), a / max(lum(a), 0.05) * 0.5 + 0.62)), 1.0); }`;
const SKY_F = HEAD + `varying vec2 vUV; varying vec3 vP; varying vec3 vN; varying vec2 vLm; varying float vG; uniform sampler2D uTex; uniform float uPan; ${LIGHT}
float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
void main() { vec3 d = normalize(vP - uEye); if (uPan > 0.5) { gl_FragColor = vec4(seen(textureLod(uTex, vec2(fract(-atan(d.y, d.x) * 0.1591549), 0.5 - asin(clamp(d.z, -1.0, 1.0)) * 0.3183099), 0.0).rgb * 0.7), 1.0); return; } vec3 M = vec3(${MOON.map(c => c.toFixed(4))}); vec3 c = texture2D(uTex, vec2(-atan(d.y, d.x) * 0.63662, clamp(0.72 - d.z * 0.9, 0.02, 0.98))).rgb * vec3(0.5, 0.56, 0.72); float m = dot(d, M); c += vec3(0.75, 0.82, 1.0) * (smoothstep(0.9990, 0.9994, m) + pow(max(m, 0.0), 220.0) * 0.35 + pow(max(m, 0.0), 14.0) * 0.1); gl_FragColor = vec4(seen(c), 1.0); }`;
// robots and weapons: painted metal, worn; lit by the light in the air around them, from the side it comes from
const MOD_V = HEAD + `attribute vec3 position; attribute vec3 aN; attribute vec3 aC; attribute vec3 aK; uniform mat4 uVP; uniform mat4 uB[16]; varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec3 vO; varying vec2 vK;
void main() { mat4 m = uB[int(aK.z + 0.5)]; vec4 p = m * vec4(position, 1.0); vP = p.xyz; vN = mat3(m) * aN; vC = aC; vO = position + aK.z * 7.0; vK = aK.xy; gl_Position = uVP * p; }`;
const MOD_F = HEAD + `varying vec3 vP; varying vec3 vN; varying vec3 vC; varying vec3 vO; varying vec2 vK; uniform float uLight; uniform float uNear; uniform float uGlow; uniform float uPink; ${LIGHT}
float h(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), R = reflect(-V, N); float d = distance(vP, uEye), toy = step(7.5, vK.x), kx = vK.x - 8.0 * toy, cloth = step(3.5, kx), edge = step(1.5, kx) * (1.0 - cloth), g0 = kx - 2.0 * edge - 4.0 * cloth, own = (1.0 - vK.y) * (1.0 - cloth) * (1.0 - toy); if (dot(N, V) < 0.0) N = normalize(N - 1.02 * dot(N, V) * V);
  float w = n3(vO * 0.9) * 0.6 + n3(vO * 3.7) * 0.4, fine = n3(vO * 6.0), painted = step(0.29, g0) * step(g0, 0.6);
  float chip = smoothstep(0.62, 0.7, w) * painted, worn = edge * smoothstep(0.3, 0.55, w * 0.6 + fine * 0.4) * step(0.15, g0), scr = smoothstep(0.8, 0.88, n3(vO * vec3(0.5, 7.0, 9.0) + 31.0)) * smoothstep(0.35, 0.6, n3(vO * 0.6 + 9.0)) * painted, bare = max(max(chip * 0.8, worn * 0.85), scr * 0.6) * own;
  float dirt = smoothstep(0.35, 0.8, n3(vO * 0.33 + 5.0) * 0.65 + fine * 0.35) * own;
  // cloth and leather: no paint to chip, a fine weave that fades with the distance, soft light along the rims
  float weave = cloth * smoothstep(60.0, 12.0, d) * (sin(vO.x * 21.0 + vO.y * 9.0) * sin(vO.z * 21.0 + vO.y * 9.0)); vec3 base = vC * mix(mix(0.7 + 0.45 * w, 0.95 + 0.06 * w, toy), 0.9 + 0.14 * w + 0.13 * weave, cloth); base = mix(base, vec3(0.17, 0.16, 0.15) * (0.7 + 0.6 * fine), bare); base = mix(base, base * vec3(0.42, 0.37, 0.32), dirt * mix(0.85, 0.25, step(g0, 0.25) * smoothstep(0.08, 0.15, vC.r)));
  vec3 e = uLight > 254.5 ? vec3(1.1) : air(vP), D = from(vP); float dl = length(D); D = dl > 0.02 ? D / dl : vec3(0.0, 0.0, 1.0); dl = min(1.0, dl * 1.25);
  vec3 k = (bright(e, uNear > 0.0 ? uNear : d) + flashes(vP, N)) * (uLight > 300.0 ? 2.8 : 1.0); float gloss = mix(g0 * 0.5, 0.42, bare) * mix(0.5 + 0.6 * fine, 0.85, toy) * (1.0 - 0.75 * dirt);
  float side = max(dot(N, D), 0.0), dif = mix(0.34 + 0.5 * max(dot(N, normalize(vec3(0.35, 0.25, 0.85))), 0.0) + 0.24 * (N.z * 0.5 + 0.5), 0.27 + 0.95 * side + 0.12 * (N.z * 0.5 + 0.5), dl * 0.85), rim = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  float env = 0.45 * smoothstep(0.05, 0.9, R.z) + 0.22 * smoothstep(0.55, 0.95, sin(R.x * 5.0 + R.y * 3.0)) * smoothstep(-0.3, 0.5, R.z), hot = pow(max(dot(R, D), 0.0), 26.0) * dl * 1.6;
  vec3 c = (base * dif * 1.25 + gloss * (env * 0.4 + hot + rim * 0.3) * mix(vec3(0.6), base * 2.0, 0.5)) * k; c += cloth * vC * k * pow(1.0 - max(dot(N, V), 0.0), 2.0) * 0.55; c = mix(c, vC * (0.85 + 0.3 * w), vK.y * uGlow);
  gl_FragColor = vec4(uSight > 0.5 && uPink > 0.5 ? (uSight > 1.5 ? mix(vec3(0.95, 0.3, 0.03), vec3(1.0, 0.95, 0.7), min(1.0, dif * 0.8)) : vec3(1.0, 0.0, 0.78) * (0.55 + 0.45 * min(1.0, dif))) : done(c), 1.0);
}`;
const CAST_V = HEAD + `attribute vec3 position; attribute vec3 aK; uniform mat4 uB[16]; uniform mat4 uS; uniform vec2 uO; varying vec3 vQ;
void main() { vec4 p = uS * (uB[int(aK.z + 0.5)] * vec4(position, 1.0)); vQ = vec3(p.xy / max(p.w, 0.01), p.w); gl_Position = vec4(p.xy * 0.5 + (uO - 0.5) * p.w, p.z, p.w); }`;
const CAST_F = HEAD + `varying vec3 vQ; void main() { if (abs(vQ.x) > 1.0 || abs(vQ.y) > 1.0) discard; gl_FragColor = vec4(vQ.z / 1000.0, 0.0, 0.0, 1.0); }`;
// what floats or lies: oil, smoke, sparks, fire, balls of plasma, the haze round a lamp. aW: [kind, age 0..1, seed, light]
const FX_V = HEAD + `attribute vec3 position; attribute vec2 aQ; attribute vec4 aW; uniform mat4 uVP; varying vec2 vQ; varying vec4 vW; varying vec3 vP; void main() { vQ = aQ; vW = aW; vP = position; gl_Position = uVP * vec4(position, 1.0); }`;
const FX_F = HEAD + `varying vec2 vQ; varying vec4 vW; varying vec3 vP; ${LIGHT}
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
float n2(vec2 x) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return n2(p) * 0.5 + n2(p * 2.1 + 3.0) * 0.3 + n2(p * 4.3 + 7.0) * 0.2; }
void main() {
  int k = int(vW.x + 0.5); float r = length(vQ), t = vW.y, a = atan(vQ.y, vQ.x); vec3 e = air(vP + vec3(0.0, 0.0, 3.0)), lit = bright(e, distance(vP, uEye)) + flashes(vP, vec3(0.0, 0.0, 1.0)) * 0.6; vec4 c = vec4(0.0);
  if (k == 0) { float R = 0.72 + 0.2 * sin(a * 5.0 + vW.z) + 0.08 * sin(a * 11.0); if (r > R) discard; float s = pow(max(0.0, dot(reflect(normalize(vP - uEye), vec3(0.0, 0.0, 1.0)), normalize(from(vP) + 0.001))), 24.0); c = vec4(vec3(0.05, 0.03, 0.012) * lit + e * s * 0.6, 0.93 * smoothstep(R, R - 0.12, r)); }
  else if (k == 1) { float f = fbm(vQ * 2.2 + vW.z + vec2(0.0, -t)), d = smoothstep(1.0, 0.15, r + (f - 0.5) * 0.9); c = vec4(vec3(0.42, 0.39, 0.36) * (lit + 0.05), d * (1.0 - t) * 0.55); }
  else if (k == 2) { float g = smoothstep(1.0, 0.0, r); c = vec4(mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.9, 0.6), g) * 1.3, g * (1.0 - t)); }
  else if (k == 3) { float g = pow(max(0.0, 1.0 - r), 1.6), f = 0.8 + 0.4 * sin(a * 6.0 + uFlash[0].x + vW.z * 9.0); c = vec4(mix(vec3(0.1, 0.4, 1.0), vec3(0.85, 0.95, 1.0), g) * 1.3, min(1.0, g * 2.2 * f)); }
  else if (k == 4) { float f = fbm(vQ * 2.6 + vW.z * 3.0 + t * 0.8), d = 1.0 - smoothstep(0.45, 1.0, r / (0.5 + 0.5 * sqrt(t)) + (f - 0.5) * 1.0), hot = clamp((1.15 - t * 1.7) * (0.45 + f) * (1.25 - 0.5 * r), 0.0, 1.0); c = vec4(mix(vec3(0.1, 0.09, 0.08) * (lit + 0.2), mix(vec3(0.95, 0.28, 0.03), vec3(1.0, 0.85, 0.45), hot) * 1.4, smoothstep(0.1, 0.45, hot)), d * (1.0 - t * t * t)); }
  else if (k == 5) { float g = pow(max(0.0, 1.0 - r), 1.4) * (1.0 - t); c = vec4(vec3(0.35, 0.65, 1.0) * 1.3, g); }
  else { float g = pow(max(0.0, 1.0 - r), 2.4); c = vec4(e / max(lum(e), 0.05) * 0.8, g * 0.2 * (1.0 - uSight)); }
  if (c.a < 0.004) discard; gl_FragColor = vec4(uSight > 0.5 ? seen(c.rgb) : pow(c.rgb, vec3(uGamma)), c.a);
}`;
const COMMON = ['uVP', 'uFlash', 'uTint', 'uGamma', 'uNight', 'uSight', 'uEye', 'uA0', 'uAn', 'uTime'], AIR = ['uAir', 'uDir'];
const EMIS = /^w:(LITE|COMP|EXITSIGN|PLANET|FIRE|BFALL|SW)|^f:(TLITE|GRNLITE|CEIL1_2|CEIL3_[3456]|LAVA|NUKAGE|FLAT(22|17|2)$)/, WET = /^f:(FWATER|NUKAGE|BLOOD|LAVA|SLIME0)/;

export class View {
  constructor(canvas, wad, level) {
    this.canvas = canvas; const E = this.engine = new B.Engine(canvas, false, { alpha: false, stencil: false, powerPreference: 'high-performance', audioEngine: false }, false); if (E.webGLVersion < 2) throw new Error('This browser cannot draw 3D (WebGL 2 is missing).');
    const S = this.scene = new B.Scene(E, { useGeometryUniqueIdsMap: true }); S.autoClear = true; S.clearColor = new B.Color4(0, 0, 0, 1); S.skipPointerMovePicking = true; S.detachControl(); S.skipFrustumClipping = true; S.ambientColor = new B.Color3(0, 0, 0);
    this.cam = new B.FreeCamera('cam', B.Vector3.Zero(), S); this.cam.minZ = 1; S.activeCamera = this.cam; this.geos = new Map(); this.pool = new Map(); this.tex = new Map(); this.used = [];
    this.sharp = 1; this.gamma = 1; this.flash = new Float32Array(32); this.tint = new Float32Array(24); this.time = 0; this.g = E._gl; this.vpM = new Float32Array(16);
    const mat = (name, v, f, attributes, uniforms, samplers, o = {}) => { B.Effect.ShadersStore['hush' + name + 'VertexShader'] = v; B.Effect.ShadersStore['hush' + name + 'FragmentShader'] = f; const m = new B.ShaderMaterial(name, S, 'hush' + name, { attributes, uniforms: [...COMMON, ...uniforms], samplers: [...AIR, ...samplers], needAlphaBlending: !!o.blend }); m.backFaceCulling = false; m.forceDepthPrepass = false; if (o.blend) m.alphaMode = o.blend; return m; };
    this.mat = mat; this.world = []; const WA = ['position', 'aU', 'aRef', 'aMore', 'aN', 'aLm']; this.WA = WA;
    this.make = { world: n => mat('World', WORLD_V, WORLD_F, WA, ['uSize', 'uTx', 'uEmis', 'uWet', 'uLmS', 'uShM', 'uShL', 'uShN'], ['uSec', 'uTex', 'uLm', 'uSh']), sky: () => mat('Sky', WORLD_V, SKY_F, WA, ['uSize', 'uPan'], ['uSec', 'uTex']), lamp: () => mat('Lamp', WORLD_V, LAMP_F, WA, ['uSize'], ['uSec']) };
    // robots and weapons: one material; what is each one's own goes in while it is drawn
    this.mod = mat('Mod', MOD_V, MOD_F, ['position', 'aN', 'aC', 'aK'], ['uB', 'uLight', 'uNear', 'uGlow', 'uPink'], []); this.mod.onBindObservable.add(q => { const h = q.hush, e = this.mod.getEffect(); if (!h || !e) return; e.setMatrices('uB', h.b); e.setFloat('uLight', h.light); e.setFloat('uNear', h.near); e.setFloat('uGlow', h.glow); e.setFloat('uPink', h.pink); e.setMatrix('uVP', h.vp); }); this.commons = [this.mod];
    this.castM = new B.ShaderMaterial('Cast', S, (B.Effect.ShadersStore.hushCastVertexShader = CAST_V, B.Effect.ShadersStore.hushCastFragmentShader = CAST_F, 'hushCast'), { attributes: ['position', 'aK'], uniforms: ['uB', 'uS', 'uO'] }); this.castM.backFaceCulling = false; this.castM.onBindObservable.add(q => { const h = q.hush, e = this.castM.getEffect(); if (!h || !e || h.slot < 0) return; e.setMatrices('uB', h.b); e.setMatrix('uS', this.shM[h.slot]); e.setFloat2('uO', h.slot & 1, h.slot >> 1); });
    const R = this.shT = new B.RenderTargetTexture('shadows', TILE * 2, S, { generateMipMaps: false, type: B.Constants.TEXTURETYPE_HALF_FLOAT, format: B.Constants.TEXTUREFORMAT_RGBA, samplingMode: B.Texture.NEAREST_SAMPLINGMODE, generateDepthBuffer: true }); R.clearColor = new B.Color4(0, 0, 0, 0); R.wrapU = R.wrapV = 0; R.activeCamera = this.cam; R.renderParticles = false; R.renderList = []; R.refreshRate = 0; this.shM = Array.from({ length: SHADOWS }, () => new B.Matrix()); this.shMa = new Float32Array(16 * SHADOWS); this.shL = new Float32Array(4 * SHADOWS); this.shN = new Float32Array(4 * SHADOWS); this.lampOf = new WeakMap();
    // things that float: one mesh, filled anew every frame
    this.fxM = mat('Fx', FX_V, FX_F, ['position', 'aQ', 'aW'], [], [], { blend: B.Constants.ALPHA_COMBINE }); this.commons.push(this.fxM); this.fxM.disableDepthWrite = true; this.fxMax = 700; const F = this.fxMesh = new B.Mesh('fx', S), n = this.fxMax * 6; this.fxB = { position: new Float32Array(n * 3), aQ: new Float32Array(n * 2), aW: new Float32Array(n * 4) }; for (const [k, s] of [['position', 3], ['aQ', 2], ['aW', 4]]) F.setVerticesBuffer(new B.VertexBuffer(E, this.fxB[k], k, true, false, s)); this.whole(F, n); F.material = this.fxM; F.alphaIndex = 5;
    this.pipe = null; this.fine(localStorage.getItem('hush.fine') !== '0'); this.land(wad, level);
  }
  // glow and smooth edges (menu); off for weak computers
  fine(on) { this.isFine = on; if (this.pipe) { this.pipe.dispose(); this.pipe = null; } if (!on) return; const P = this.pipe = new B.DefaultRenderingPipeline('fine', false, this.scene, [this.cam]); P.samples = 4; P.fxaaEnabled = true; P.bloomEnabled = true; P.bloomThreshold = 0.72; P.bloomWeight = 0.42; P.bloomKernel = 48; P.bloomScale = 0.5; P.imageProcessingEnabled = false; }
  whole(m, n) { const i = new Uint32Array(n); for (let k = 0; k < n; k++) i[k] = k; m.setIndices(i, n); m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.isPickable = false; m.freezeWorldMatrix(); }
  picture(key) { if (key === 'pan') { this.tex.get('pan')?.dispose(); this.tex.delete('pan'); } if (!this.tex.has(key)) { const t = new B.Texture(this.level.three && key !== 'w:SKY1' ? key === 'pan' ? this.level.pics + (this.level.data.sky || 'sky.webp') : this.level.url(key) : `data/tex/${key[0]}_${key.slice(2)}.webp`, this.scene, false, false, B.Texture.TRILINEAR_SAMPLINGMODE); t.anisotropicFilteringLevel = 8; t.hasAlpha = true; this.tex.set(key, t); } return this.tex.get(key); }
  dims(key) { if (this.level.three) return this.level.dims(key); const p = key[0] === 'f' ? { w: 64, h: 64 } : this.wad.texture(key.slice(2)); return p ? { w: p.w, h: p.h } : { w: 64, h: 128 }; }

  // another level: everything of the old one goes
  land(wad, level) {
    for (const w of this.world) { w.mesh.dispose(); w.mat.dispose(); } for (const k of ['secT', 'airT', 'dirT', 'lmT']) this[k]?.dispose(); this.world = []; this.wad = wad; const L = this.level = level, S = this.scene, E = this.engine, T = B.Texture, C = B.Constants, seen = new Map(), dims = k => { if (!seen.has(k)) seen.set(k, this.dims(k)); return seen.get(k); };
    const A = L.light, G = this.geo = L.three ? L.faces() : faces(L, dims, A ? A.lamps : []); this.lamps = A ? A.lamps : [];
    this.secH = Math.ceil(L.sectors.length / TEXW); this.secData = new Float32Array(TEXW * this.secH * 4); L.changed = true; this.secT = new B.RawTexture(this.secData, TEXW, this.secH, C.TEXTUREFORMAT_RGBA, S, false, false, T.NEAREST_SAMPLINGMODE, C.TEXTURETYPE_FLOAT);
    const box = A || { nx: 2, ny: 2, nz: 2, x0: L.x0, y0: L.y0, z0: 0, a: new Uint8Array(32).fill(90), d: new Uint8Array(32).fill(128) }, t3 = d => { const t = new B.RawTexture3D(d, box.nx, box.ny, box.nz, C.TEXTUREFORMAT_RGBA, S, false, false, T.BILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = t.wrapR = T.CLAMP_ADDRESSMODE; return t; }; this.airT = t3(box.a); this.dirT = t3(box.d); this.box = box;
    this.lmT = L.lm ? new T(L.lm, S, true, false, T.BILINEAR_SAMPLINGMODE) : B.RawTexture.CreateRGBATexture(new Uint8Array(16).fill(150), 2, 2, S, false, false); this.lmT.wrapU = this.lmT.wrapV = T.CLAMP_ADDRESSMODE;
    for (const [key, v] of G.parts) {
      const n = v.length / SIZE, m = new B.Mesh(key, S), pick = (k, from, size, name, z) => { const a = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) a[i * size + c] = z && c === 2 ? 0 : v[i * SIZE + from + c]; m.setVerticesBuffer(new B.VertexBuffer(E, a, name, false, false, size)); };
      pick(key, 0, 3, 'position', true); pick(key, 2, 1, 'aU'); const r = new Float32Array(n * 4), o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = i * SIZE; r.set([v[q + 3], v[q + 4], v[q + 5], v[q + 6]], i * 4); o.set([v[q + 7], v[q + 8], v[q + 9]], i * 3); } m.setVerticesBuffer(new B.VertexBuffer(E, r, 'aRef', false, false, 4)); m.setVerticesBuffer(new B.VertexBuffer(E, o, 'aMore', false, false, 3)); pick(key, 10, 3, 'aN'); pick(key, 13, 3, 'aLm'); this.whole(m, n);
      const kind = key === 'sky' ? 'sky' : key === 'lamp' ? 'lamp' : 'world', M = this.make[kind](), d = kind === 'world' ? dims(key) : { w: 64, h: 64 }; M.setTexture('uSec', this.secT); M.setVector2('uSize', new B.Vector2(d.w, d.h)); if (kind === 'sky') { M.setTexture('uTex', this.picture(L.three ? 'pan' : 'w:SKY1')); M.setFloat('uPan', L.three ? 1 : 0); }
      if (kind === 'world') { M.setTexture('uTex', this.picture(key)); M.setTexture('uLm', this.lmT); M.setTexture('uSh', this.shT); M.setVector2('uTx', new B.Vector2(0.4 / d.w, 0.4 / d.h)); M.setFloat('uEmis', EMIS.test(key) || (L.three && /LITE|LIT_|LIQUID.*(LAVA|SLIME)/i.test(key)) ? 1 : 0); M.setFloat('uWet', WET.test(key) || (L.three && /LIQUID/.test(key)) ? 1 : 0); M.setVector2('uLmS', L.lm ? new B.Vector2(1 / G.w, 1 / G.h) : new B.Vector2(1e-5, 1e-5)); }
      m.material = M; this.world.push({ key, mesh: m, mat: M, kind });
    }
    for (const M of [...this.commons, ...this.world.map(w => w.mat)]) { M.setTexture('uAir', this.airT); M.setTexture('uDir', this.dirT); M.setVector3('uA0', new B.Vector3(box.x0, box.y0, box.z0)); M.setVector3('uAn', new B.Vector3(box.nx, box.ny, box.nz)); }
  }
  // true when every picture has arrived and the shaders are made
  ready() { return this.world.every(w => w.mat.isReady(w.mesh)) && this.fxM.isReady(this.fxMesh); }
  // a model made in models.js: 12 numbers a corner (place, normal, colour, [gloss, glow, joint])
  mesh(key, make) { let g = this.geos.get(key); if (!g) { const d = make(), n = d.length / 12, part = o => { const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) a[i * 3 + c] = d[i * 12 + o + c]; return a; }; this.geos.set(key, g = { key, n, p: part(0), v: [['aN', part(3)], ['aC', part(6)], ['aK', part(9)]] }); } return g; }
  // models that are no longer needed (their key begins with this)
  drop(head) { for (const [k, g] of this.geos) if (k.startsWith(head)) { for (const m of this.pool.get(g)?.all || []) { const i = this.used.indexOf(m); if (i >= 0) this.used.splice(i, 1); m.dispose(); } this.pool.delete(g); this.geos.delete(k); } }
  one(g) { let l = this.pool.get(g); if (!l) this.pool.set(g, l = { n: 0, all: [] }); let m = l.all[l.n++]; if (!m) { m = l.all[0] ? l.all[0].clone(g.key + l.n, null, true) : new B.Mesh(g.key, this.scene); if (!l.all[0]) { m.setVerticesBuffer(new B.VertexBuffer(this.engine, g.p, 'position', false, false, 3)); for (const [k, a] of g.v) m.setVerticesBuffer(new B.VertexBuffer(this.engine, a, k, false, false, 3)); this.whole(m, g.n); } m.alwaysSelectAsActiveMesh = true; m.isPickable = false; m.material = this.mod; m.hush = { b: new Float32Array(256), light: 0, near: 0, glow: 1, pink: 0, slot: -1, vp: null }; this.shT.setMaterialForRendering(m, this.castM); l.all.push(m); } m.setEnabled(true); this.used.push(m); return m; }
  // list: [{ mesh, joints: [matrix…], light, glow, pink, who }]
  models(list, vp, near, group, slots = null, hidden = false) { for (const o of list) { const m = this.one(o.mesh), h = m.hush; o.joints.forEach((j, i) => h.b.set(j, i * 16)); h.light = o.light; h.glow = o.glow ?? 1; h.pink = o.pink ? 1 : 0; h.near = near; h.vp = vp; h.slot = slots && o.who ? slots.get(o.who) ?? -1 : -1; m.renderingGroupId = group; m.isVisible = !hidden; if (h.slot >= 0) this.shT.renderList.push(m); } }
  clear() { for (const m of this.used) m.setEnabled(false); this.used.length = 0; for (const l of this.pool.values()) l.n = 0; this.shT.renderList.length = 0; }

  size() { const c = this.canvas, k = Math.min(devicePixelRatio || 1, 1.75) * this.sharp, w = Math.max(1, Math.round(c.clientWidth * k)), h = Math.max(1, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) this.engine.setSize(w, h); }
  // where on the screen a direction lies, in pixels from the middle
  spot(yaw, pitch) { const { f, r, u, ty, asp } = this.at, c = Math.cos(pitch), d = [Math.cos(yaw) * c, Math.sin(yaw) * c, -Math.sin(pitch)], k = v => v[0] * d[0] + v[1] * d[1] + v[2] * d[2], z = k(f); return [k(r) / z / (ty * asp) * innerWidth / 2, -k(u) / z / ty * innerHeight / 2]; }
  // the lamp that lights a robot most: it throws the shadow. Kept until another is clearly stronger
  lamp(f) {
    let q = this.lampOf.get(f); if (!q) this.lampOf.set(f, q = { t: 0, l: null, k: 0 }); const z = f.z + 30, fall = d => { const k = 1 - d / REACH; return k <= 0 ? 0 : k * k / (1 + (d / 105) ** 2) * 1.55; };
    if (this.time >= q.t) { q.t = this.time + 0.12; let best = null, bv = 0; for (const l of this.lamps) { const d = Math.hypot(l.x - f.x, l.y - f.y, l.z - z); if (d > REACH - 40 || l.z < z + 14) continue; const v = l.k * fall(d) * (0.3 + 0.7 * (l.z - z) / d) * (l === q.l ? 1.25 : 1); if (v > bv && this.level.sees({ x: f.x, y: f.y, z }, { x: l.x, y: l.y, z: l.z - 4 })) { bv = v; best = l; } } const s = this.level.sectorAt(f.x, f.y, f.z); if (s.sky && 0.7 * s.light / 255 > bv && this.level.cast(f.x, f.y, z, f.x + MOON[0] * 3000, f.y + MOON[1] * 3000, z + MOON[2] * 3000).what === 'sky') best = { moon: true, k: s.light / 255 * 0.72 * (this.box.moon || 1) }; q.want = best; }
    if (q.want !== q.l && !(q.want?.moon && q.l?.moon)) { q.k -= 0.12; if (q.k <= 0) { q.k = 0; q.l = q.want; } } else q.k = Math.min(1, q.k + 0.12); return q.l && q.k > 0 ? q : null;
  }
  shadows(cam, who) {
    this.shL.fill(0); const slots = new Map(), l = [...who].map(f => ({ f, d: Math.hypot(f.x - cam.x, f.y - cam.y) })).filter(o => o.d < 1100).sort((a, b) => a.d - b.d); let n = 0;
    for (const { f } of l) { if (n >= SHADOWS) break; const q = this.lamp(f); if (!q) continue; const tall = f.dead ? 24 : 56, c = [f.x, f.y, f.z + tall / 2], p = q.l.moon ? c.map((v, i) => v + MOON[i] * 700) : [q.l.x, q.l.y, q.l.z - 2], d = c.map((v, i) => v - p[i]), r = Math.hypot(...d), F = d.map(v => v / r), up = Math.abs(F[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1], X = [F[1] * up[2] - F[2] * up[1], F[2] * up[0] - F[0] * up[2], F[0] * up[1] - F[1] * up[0]], xl = Math.hypot(...X), x = X.map(v => v / xl), y = [x[1] * F[2] - x[2] * F[1], x[2] * F[0] - x[0] * F[2], x[0] * F[1] - x[1] * F[0]], s = Math.min(3, r / 46), a = 4, b = 2400, A = (b + a) / (b - a), Bz = -2 * b * a / (b - a), o = v => -(v[0] * p[0] + v[1] * p[1] + v[2] * p[2]);
      const M = [x[0] * s, y[0] * s, F[0] * A, F[0], x[1] * s, y[1] * s, F[1] * A, F[1], x[2] * s, y[2] * s, F[2] * A, F[2], o(x) * s, o(y) * s, o(F) * A + Bz, o(F)]; B.Matrix.FromArrayToRef(M, 0, this.shM[n]); this.shMa.set(M, n * 16); this.shL.set([...p, q.l.k], n * 4); this.shN.set([q.l.moon ? 60 : r, q.l.moon ? 1 : 0, q.k, 0], n * 4); slots.set(f, n++); }
    return slots;
  }
  // the camera's matrices; cam: { x, y, z, yaw, pitch, roll, fov, zoom }
  look(cam, W, H) {
    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), f = [cy * cp, sy * cp, -sp], r0 = [sy, -cy, 0], u0 = [cy * sp, sy * sp, cp], cr = Math.cos(cam.roll || 0), sr = Math.sin(cam.roll || 0), r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr);
    const asp = W / H, ty = Math.min(Math.tan(cam.fov / 2) / asp, 0.95) * (cam.zoom || 1), dot = v => -(v[0] * cam.x + v[1] * cam.y + v[2] * cam.z), M = (hx, hy, n, far) => { const A = (far + n) / (far - n), Z = -2 * far * n / (far - n); return B.Matrix.FromArray([r[0] * hx, u[0] * hy, f[0] * A, f[0], r[1] * hx, u[1] * hy, f[1] * A, f[1], r[2] * hx, u[2] * hy, f[2] * A, f[2], dot(r) * hx, dot(u) * hy, dot(f) * A + Z, dot(f)]); };
    this.at = { f, r, u, ty, asp }; this.wide = ty * asp; return { vp: M(1 / (ty * asp), 1 / ty, 3, 6000), lens: q => { const a = Math.max(1, asp); return M(1 / (q * a), asp / (q * a), 1, 120); } };
  }
  fill(cam, vp, { blood = [], fx = [], bits = [], bolts = [] }) {
    const b = this.fxB, L = this.level; let n = 0; const { r, u } = this.at, all = [], quad = (P, X, Y, w, alpha) => { all.push([P, X, Y, w, (P[0] - cam.x) ** 2 + (P[1] - cam.y) ** 2 + (P[2] - cam.z) ** 2]); };
    for (const o of blood) quad([o.x, o.y, o.z + 0.5], [o.r, 0, 0], [0, o.r, 0], [0, 0, o.x * 7 + o.y, 0]); const face = (P, k, w) => quad(P, r.map(c => c * k), u.map(c => c * k), w);
    for (const o of bolts) if (o.kind === 'plasma' && Math.hypot(o.x - cam.x, o.y - cam.y) > 30) face([o.x, o.y, o.z], 11, [3, this.time * 5 % 1, this.time * 3, 0]); for (const o of bits) face([o.x, o.y, o.z], 1 + 0.9 * (1 - o.t / o.all), [2, o.t / o.all, 0, 0]);
    for (const o of fx) { const t = Math.min(1, o.t / (o.each * o.seq.length)), k = o.size || 1, s = (o.x * 13 + o.y * 7) % 9; if (o.pic === 'MISL') face([o.x, o.y, o.z], 40 * k, [4, t, s, 0]); else if (o.pic === 'PLSE') face([o.x, o.y, o.z], 16 * k, [5, t, s, 0]); else { face([o.x, o.y, o.z + t * 7], (5 + 9 * t) * k, [1, t, s, 0]); if (t < 0.25) face([o.x, o.y, o.z], 3 * k, [2, t * 3, s, 0]); } }
    for (const l of this.lamps) if (!l.wall && !l.bare && Math.hypot(l.x - cam.x, l.y - cam.y) < 1500) face([l.x, l.y, l.z - 3], l.big ? 44 : 32, [6, 0, 0, 0]);
    all.sort((p, q) => (q[3][0] ? 0 : 1) - (p[3][0] ? 0 : 1) || q[4] - p[4]); for (const [P, X, Y, w] of all.slice(-this.fxMax)) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { for (let c = 0; c < 3; c++) b.position[n * 3 + c] = P[c] + X[c] * i + Y[c] * j; b.aQ[n * 2] = i; b.aQ[n * 2 + 1] = j; b.aW.set(w, n * 4); n++; } }
    this.fxMesh.isVisible = n > 0; if (n) { for (const [k, s] of [['position', 3], ['aQ', 2], ['aW', 4]]) this.fxMesh.getVertexBuffer(k).updateDirectly(b[k].subarray(0, n * s), 0); this.fxMesh.subMeshes[0].indexCount = n; this.fxMesh.subMeshes[0].verticesCount = n; }
  }
  common(cam, vp) {
    const g = 1 / (this.sight ? Math.max(1.7, this.gamma) : this.gamma), eye = new B.Vector3(cam.x, cam.y, cam.z); for (const M of [...this.commons, ...this.world.map(w => w.mat)]) { M.setMatrix('uVP', vp); M.setArray4('uFlash', this.flash); M.setArray3('uTint', this.tint); M.setFloat('uGamma', g); M.setFloat('uNight', this.night || 0); M.setFloat('uSight', this.sight || 0); M.setVector3('uEye', eye); M.setFloat('uTime', this.time); }
    for (const w of this.world) if (w.kind === 'world') { w.mat.setMatrices('uShM', this.shM); w.mat.setArray4('uShL', this.shL); w.mat.setArray4('uShN', this.shN); }
    const L = this.level; if (L.changed) { L.changed = false; const d = this.secData; for (const s of L.sectors) { d[s.i * 4] = s.floor; d[s.i * 4 + 1] = Math.max(s.floor, s.ceil); d[s.i * 4 + 2] = s.light; } this.secT.update(d); }
  }
  // what: { solid, shade (cast shadows but are not seen: your own body), blood, fx, bits, bolts, hand }
  draw(cam, dt, what) {
    this.time += dt; this.size(); this.clear(); const { vp, lens } = this.look(cam, this.canvas.width, this.canvas.height), solid = what.solid || [], shade = what.shade || [], who = new Set(); for (const o of solid) if (o.who) who.add(o.who); for (const o of shade) who.add(o.who); const slots = this.shadows(cam, who);
    this.models(solid, vp, 0, 0, slots); this.models(shade.filter(o => slots.has(o.who)), vp, 0, 0, slots, true); if (what.hand) this.models(what.hand.list, lens(what.hand.lens || 0.6), 60, 1); this.fill(cam, vp, what); this.common(cam, vp);
    for (const m of this.shT.renderList) if (!m.isVisible) m.isVisible = true, m.hushOnly = true; if (this.shT.renderList.length) this.shT.render(); for (const m of this.shT.renderList) if (m.hushOnly) { m.isVisible = false; m.hushOnly = false; } this.scene.render(false);
  }
  // a second, small picture, read back without holding up the game: → { data (RGBA, bottom row first), w, h }
  async snap(cam, w, h, what, night, sight, gamma = 1) {
    let T = this.snapT; if (!T || T.w !== w || T.h !== h) { T?.t.dispose(); const t = new B.RenderTargetTexture('snap', { width: w, height: h }, this.scene, { generateMipMaps: false, generateDepthBuffer: true }); t.activeCamera = this.snapCam ||= new B.FreeCamera('snap', B.Vector3.Zero(), this.scene); t.clearColor = new B.Color4(0, 0, 0, 1); this.snapT = T = { t, w, h }; }
    const keep = [this.at, this.wide, this.night, this.gamma, this.sight]; let wide; this.night = night; this.sight = sight; this.gamma = gamma; this.shL.fill(0); this.clear();
    try { const { vp } = this.look(cam, w, h); wide = this.wide; this.models(what.solid || [], vp, 0, 0); this.fill(cam, vp, what); this.common(cam, vp); T.t.renderList = [...this.world.map(q => q.mesh), ...this.used, this.fxMesh]; T.t.render(); } finally { [this.at, this.wide, this.night, this.gamma, this.sight] = keep; }
    const d = await T.t.readPixels(); return { data: new Uint8Array(d.buffer, d.byteOffset, w * h * 4).slice(), w, h, wide };
  }
}
