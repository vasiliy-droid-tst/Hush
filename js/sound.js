// What you hear. Shots, doors and cries come from Freedoom; steps, breath and the bell are made here. Every noise reaches you
// the way it reaches a hunter: along corridors and through doorways (nav.hear), duller the further it had to go.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const KINDS = { pistol: ['PISTOL', 1], shotgun: ['SHOTGN', 1], open: ['DOROPN', 0.7], close: ['DORCLS', 0.7], shut: ['DORCLS', 0.3], lift: ['PSTART', 0.7], thump: ['PUNCH', 0.8], dry: ['TINK', 0.6], swap: ['WPNUP', 0.35], take: ['ITEMUP', 0.4], tele: ['TELEPT', 0.7], tink: ['TINK', 0.6], saw: ['SAWFUL', 0.55], sawidle: ['SAWIDL', 0.4], double: ['DSHTGN', 1], chain: ['PISTOL', 0.8], rocket: ['RLAUNC', 1], plasma: ['PLASMA', 0.6], boom: ['BAREXP', 1.2], splash: ['FIRXPL', 0.45] };
export class Sound {
  constructor(wad, nav) { this.wad = wad; this.nav = nav; this.buf = new Map(); this.me = null; this.vol = +(localStorage.getItem('hush.vol') ?? 0.8); }
  start() {
    if (this.c) { this.c.resume?.(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.c = new AC(); c.resume?.();
    this.master = c.createGain(); this.master.gain.value = this.vol; this.head = c.createBiquadFilter(); this.head.type = 'lowpass'; this.head.frequency.value = 20000; this.head.connect(this.master); this.master.connect(c.destination);
    const n = c.sampleRate * 1.6 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l = l * 0.7 + (Math.random() * 2 - 1) * 0.3; d[i] = l * (1 - i / n) ** 4; } }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.55; this.verb.connect(wet); wet.connect(this.head);
    // the hum of the place
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = o2.type = 'sawtooth'; o.frequency.value = 41; o2.frequency.value = 41.6; f.type = 'lowpass'; f.frequency.value = 95; g.gain.value = 0.035; o.connect(f); o2.connect(f); f.connect(g); g.connect(this.head); o.start(); o2.start();
  }
  volume(v) { this.vol = v; localStorage.setItem('hush.vol', v); if (this.master) this.master.gain.value = v; }
  daze(k) { this.head?.frequency.setTargetAtTime(20000 * Math.pow(0.03, k), this.c.currentTime, 0.15); }
  sample(n) { if (!this.buf.has(n)) { const s = this.wad.sound(n); let b = null; if (s) { b = this.c.createBuffer(1, s.data.length, clamp(s.rate, 8000, 48000)); b.copyToChannel(s.data, 0); } this.buf.set(n, b); } return this.buf.get(n); }
  // the way to your ears: from where it seems to come, how loud, how dull. null: too far
  route(e, gain) {
    const c = this.c, me = this.me, g = c.createGain(); if (!me || e.by === me || e.x === undefined) { g.gain.value = gain * 0.55; g.connect(this.head); const v = c.createGain(); v.gain.value = 0.3; g.connect(v); v.connect(this.verb); return g; }
    const h = this.nav.hear(e.x, e.y, me.x, me.y); if (!h || h.d > e.loud * 1.1) return null; const near = clamp(1 - h.d / (e.loud * 1.1), 0, 1); g.gain.value = gain * near ** 1.6;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp((h.open ? 16000 : 5200) * (1 - h.d / 4500), 500, 16000);
    const a = Math.atan2(h.y - me.y, h.x - me.x) - me.yaw, p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0; const X = -Math.sin(a), Z = -Math.cos(a), dz = clamp((e.z - me.z) / Math.max(120, h.d), -0.6, 0.6); if (p.positionX) { p.positionX.value = X; p.positionY.value = dz; p.positionZ.value = Z; } else p.setPosition(X, dz, Z);
    g.connect(f); f.connect(p); p.connect(this.head); const v = c.createGain(); v.gain.value = h.open ? 0.35 : 0.7; f.connect(v); v.connect(this.verb); return g;
  }
  play(n, out, rate = 1, delay = 0) { const b = this.sample(n); if (!b || !out) return; const s = this.c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; s.connect(out); s.start(this.c.currentTime + delay); }
  hiss(out, dur, freq, gain, { type = 'lowpass', q = 1, decay = 2, delay = 0, soft = 0 } = {}) {
    const c = this.c, n = Math.max(1, c.sampleRate * dur | 0), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decay * (soft ? Math.min(1, i / n / soft) : 1);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(out); s.start(c.currentTime + delay);
  }
  tone(out, f0, f1, dur, gain, { type = 'sine', delay = 0 } = {}) { const c = this.c, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); }
  noise(e) {
    if (!this.c || this.c.state === 'suspended') return; const k = KINDS[e.kind];
    if (k) { const o = this.route(e, k[1] * (e.loud < 200 && e.kind !== 'dry' ? 0.45 : 1)); if (!o) return; this.play(k[0], o, e.by ? 0.92 + (e.by.id % 3) * 0.05 : 1); return; }
    if (e.kind === 'step') { const own = e.by === this.me, v = e.loud > 500 ? 1 : e.loud > 100 ? 0.6 : 0.16, o = this.route(e, (own ? 0.55 : 1.5) * v); if (!o) return; this.hiss(o, 0.09, e.loud > 500 ? 420 : 300, 1, { decay: 3 }); this.hiss(o, 0.04, 1900, 0.35, { type: 'bandpass', decay: 4 }); this.tone(o, 210 + Math.random() * 60, 150, 0.07, 0.16, { type: 'triangle' }); if (e.loud > 260 && e.loud < 600) this.hiss(o, 0.22, 700, 0.35, { type: 'bandpass', decay: 1.5, delay: 0.08 }); return; }
    const o = this.route(e, 1); if (!o) return;
    if (e.kind === 'spin') { this.tone(o, 70 + 90 * e.by.spin, 100 + 110 * e.by.spin, 0.32, 0.16, { type: 'sawtooth' }); this.hiss(o, 0.3, 900 + 900 * e.by.spin, 0.25, { type: 'bandpass', q: 2, decay: 0.6 }); }
    // robots: a blow rings, a fall runs down and crashes, a landing thuds
    if (e.kind === 'pain') { this.tone(o, 620 + Math.random() * 300, 560, 0.16, 0.22, { type: 'square' }); this.tone(o, 1730, 1650, 0.28, 0.14, { type: 'triangle' }); this.hiss(o, 0.09, 2600, 0.7, { type: 'bandpass', q: 1.5, decay: 4 }); }
    if (e.kind === 'die') { this.tone(o, 520, 38, 1.1, 0.3, { type: 'sawtooth' }); this.tone(o, 260, 30, 1.25, 0.22, { type: 'square' }); for (const d of [0.7, 0.82, 1.0]) { this.hiss(o, 0.25, 260, 1.4, { decay: 2.5, delay: d }); this.tone(o, 900 - d * 300, 700, 0.2, 0.12, { type: 'triangle', delay: d }); } }
    if (e.kind === 'land') { this.hiss(o, 0.16, 170, 1.3, { decay: 2.5 }); this.tone(o, 340, 300, 0.12, 0.12, { type: 'triangle' }); }
    if (e.kind === 'breath') { this.hiss(o, 0.42, 1300, 0.5, { type: 'bandpass', q: 1.2, decay: 1, soft: 0.4 }); this.hiss(o, 0.35, 700, 0.55, { type: 'bandpass', q: 1.2, decay: 1.2, soft: 0.3, delay: 0.45 }); }
    if (e.kind === 'reload') { if (e.by?.weapon === 'double') { this.play('DBOPN', o, 1); this.play('DBLOAD', o, 1, 1.0); this.play('DBCLS', o, 1, 2.1); } else if (e.by?.busy?.each) this.play('DBLOAD', o, 1.5); else { this.hiss(o, 0.05, 2500, 0.6, { type: 'bandpass', q: 3, decay: 4 }); this.play('SGCOCK', o, 1.3, 1.1); } }
    if (e.kind === 'heal' || e.kind === 'search') for (let i = 0; i < 6; i++) this.hiss(o, 0.16, 1500 + Math.random() * 1200, 0.35, { type: 'bandpass', q: 0.8, decay: 1.5, soft: 0.3, delay: i * (e.kind === 'heal' ? 0.5 : 0.45) + Math.random() * 0.1 });
    if (e.kind === 'lure') for (let i = 0; i < 4; i++) this.hiss(o, 0.05, 2600 + Math.random() * 900, 0.9, { type: 'bandpass', q: 5, decay: 4, delay: i * 0.09 });
  }
  pump() { if (this.c) this.play('SGCOCK', this.route({ by: this.me }, 0.35), 1, 0.35); }
  bell() { if (!this.c) return; const o = this.route({ by: this.me }, 1); for (const [f, g, d] of [[98, 0.5, 5], [196.5, 0.3, 4], [294, 0.14, 3], [411, 0.1, 2], [523, 0.05, 1.4]]) this.tone(o, f, f * 0.995, d, g); this.hiss(o, 0.06, 900, 0.3, { decay: 4 }); }
}
