// Freedoom's tunes (data/music, notes only, no recordings) played by a small synthesiser of our own: no sound files.
// Outside the missions: the title once, then the intermission tune. During a mission its own tune, only if switched on, and low while you hear somebody.
// name, composer, how much louder to make it (measured, so that all are about as loud)
export const TUNES = { title: ['Fight for Freedom', 'Korp', 1.05], inter: ['YOU LIVE!!!!', 'Stratos', 1.15], e1m1: ['Stanky Leg Specialist', 'Lola "BlueWorrior" Harvey', 0.74], e1m2: ["Look At Me I'm Underhalls Too", 'Mark "TheMisterCat" McGill-Smith', 3], e1m3: ['Alone with Colors', 'Kevin "Velvetic" Martins and Jonathan "julnen" Martins', 3], e1m4: ['Flood the City', 'Kevin "Velvetic" Martins and Jonathan "julnen" Martins', 2.9], e1m5: ['The Raging Sun', 'Kevin "Velvetic" Martins and Jonathan "julnen" Martins, modified by Goji', 1.2], e1m6: ['Oxidine', 'Korp', 0.81], e1m9: ['Hidden Between Spades', 'Korp', 0.89], e1m7: ['Totally Surrounded', 'Josephus "DH4050" Astartes', 1.06], e1m8: ['On the Next Day', 'Kevin "Velvetic" Martins', 2.4] };

// ---- the notes: a MIDI file → { notes: [{ t, d, ch, key, vel, prog }], moves: [{ t, ch, k: 'vol' | 'pan' | 'bend', v }], end } in seconds
export function parse(buf) {
  const b = new Uint8Array(buf), w = (p, n) => { let v = 0; for (let i = 0; i < n; i++) v = v * 256 + b[p + i]; return v; }; if (w(0, 4) !== 0x4d546864) throw new Error('no MIDI file'); const div = w(12, 2), ev = []; let p = 8 + w(4, 4), order = 0;
  for (let t = w(10, 2); t > 0 && p < b.length - 8; t--) {
    const end = Math.min(b.length, p + 8 + w(p + 4, 4)); p += 8; let T = 0, st = 0; const len = () => { let v = 0, c; do { c = b[p++]; v = v * 128 + (c & 127); } while (c > 127 && p < end); return v; };
    while (p < end) { T += len(); if (b[p] > 127) st = b[p++]; if (st === 255) { const k = b[p++], n = len(); if (k === 0x51) ev.push([T, order++, 'tempo', 0, w(p, 3)]); p += n; } else if (st === 0xf0 || st === 0xf7) p += len(); else { const k = st >> 4, a = b[p++], c = k === 12 || k === 13 ? 0 : b[p++]; ev.push([T, order++, k, st & 15, a, c]); } } p = end;
  }
  ev.sort((a, c) => a[0] - c[0] || a[1] - c[1]); const notes = [], moves = [], prog = new Array(16).fill(0), range = new Array(16).fill(2), rpn = Array.from({ length: 16 }, () => [127, 127]), open = new Map(); let t = 0, last = 0, tempo = 500000;
  const off = (ch, key) => { const q = open.get(ch * 128 + key); if (q) { q.d = Math.max(0.03, t - q.t); open.delete(ch * 128 + key); } };
  for (const [T, , k, ch, a, c] of ev) {
    t += (T - last) * tempo / 1e6 / div; last = T;
    if (k === 'tempo') tempo = a; else if (k === 9 && c) { off(ch, a); const n = { t, d: 0.1, ch, key: a, vel: c / 127, prog: prog[ch] }; notes.push(n); open.set(ch * 128 + a, n); } else if (k === 8 || k === 9) off(ch, a); else if (k === 12) prog[ch] = a;
    else if (k === 14) moves.push({ t, ch, k: 'bend', v: ((c * 128 + a) - 8192) / 8192 * range[ch] * 100 });
    else if (k === 11) { if (a === 7) moves.push({ t, ch, k: 'vol', v: (c / 127) ** 1.6 }); if (a === 10) moves.push({ t, ch, k: 'pan', v: (c - 64) / 64 }); if (a === 101) rpn[ch][0] = c; if (a === 100) rpn[ch][1] = c; if (a === 6 && !rpn[ch][0] && !rpn[ch][1]) range[ch] = Math.min(24, c); }
  }
  for (const q of open.values()) q.d = Math.min(4, Math.max(0.1, t - q.t)); return { notes, moves, end: Math.max(t, ...notes.map(n => n.t + Math.min(n.d, 2))) };
}

// ---- the instruments. w = waves [shape, factor of the pitch, strength, cents off]; a, d, s, r = how the loudness goes; f = brightness [times the pitch, plus Hz, how much it opens at the start]; g = level; dist = through a guitar amplifier
const SAW = 'sawtooth', SQ = 'square', TRI = 'triangle', SIN = 'sine', I = {
  keys: { w: [[TRI, 1, 0.8, 0], [SIN, 2, 0.35, 3], [SIN, 4, 0.1, -4]], a: 0.004, d: 1.3, s: 0.12, r: 0.16, f: [5, 900, 1.5], g: 0.34 }, organ: { w: [[SIN, 1, 0.6, 0], [SIN, 2, 0.4, 2], [SIN, 3, 0.25, -2]], a: 0.01, d: 0.1, s: 0.9, r: 0.06, f: [6, 1200, 0], g: 0.24 },
  pluck: { w: [[SAW, 1, 0.55, -3], [TRI, 1, 0.6, 3]], a: 0.003, d: 0.7, s: 0.08, r: 0.1, f: [2.5, 500, 2.5], g: 0.36 }, amp: { w: [[SAW, 1, 0.5, -6], [SAW, 1, 0.5, 6]], a: 0.004, d: 2.2, s: 0.55, r: 0.05, f: [8, 1500, 0], g: 0.55, dist: true },
  bass: { w: [[SAW, 1, 0.6, 0], [TRI, 1, 0.35, 0]], a: 0.005, d: 0.6, s: 0.5, r: 0.06, f: [5, 380, 1.6], g: 0.27 }, sbass: { w: [[SAW, 1, 0.5, -5], [SQ, 1, 0.35, 5], [SIN, 0.5, 0.12, 0]], a: 0.004, d: 0.35, s: 0.55, r: 0.05, f: [5, 420, 2.5], g: 0.24 },
  strings: { w: [[SAW, 1, 0.4, -9], [SAW, 1, 0.4, 8], [SAW, 2, 0.12, 2]], a: 0.11, d: 0.5, s: 0.85, r: 0.3, f: [3.5, 700, 0], g: 0.25 }, brass: { w: [[SAW, 1, 0.5, -4], [SAW, 1, 0.5, 5]], a: 0.035, d: 0.3, s: 0.75, r: 0.1, f: [3, 500, 1.5], g: 0.27 },
  flute: { w: [[SIN, 1, 0.8, 0], [TRI, 2, 0.15, 3]], a: 0.04, d: 0.2, s: 0.85, r: 0.09, f: [6, 1500, 0], g: 0.27 }, square: { w: [[SQ, 1, 0.42, -4], [SQ, 1, 0.3, 5]], a: 0.005, d: 0.3, s: 0.7, r: 0.06, f: [4, 900, 1], g: 0.2 },
  lead: { w: [[SAW, 1, 0.45, -8], [SAW, 1, 0.45, 8]], a: 0.006, d: 0.4, s: 0.72, r: 0.08, f: [4, 800, 1.5], g: 0.23 }, pad: { w: [[SAW, 1, 0.35, -11], [TRI, 1, 0.5, 9], [SAW, 0.5, 0.2, 4]], a: 0.35, d: 0.8, s: 0.8, r: 0.6, f: [2.5, 400, 0.6], g: 0.24 }, bell: { w: [[SIN, 1, 0.7, 0], [SIN, 2.76, 0.3, 0], [TRI, 2, 0.15, 5]], a: 0.003, d: 1.4, s: 0.05, r: 0.4, f: [7, 2000, 0], g: 0.25 } };
export const kind = p => p < 8 ? 'keys' : p < 16 ? 'bell' : p < 24 ? 'organ' : p === 29 || p === 30 ? 'amp' : p < 32 ? 'pluck' : p < 36 ? 'bass' : p < 40 ? 'sbass' : p === 45 || p === 46 ? 'pluck' : p < 56 ? 'strings' : p < 72 ? 'brass' : p < 80 ? 'flute' : p === 80 ? 'square' : p < 88 ? 'lead' : p < 96 ? 'pad' : p < 104 ? 'bell' : p < 112 ? 'pluck' : p < 120 ? 'bell' : null;
// drums: body [Hz from, to, seconds, strength], noise [kind of filter, Hz, sharpness, seconds, strength]
const D = {}, drum = (l, body, noise) => { for (const k of l) D[k] = { body, noise }; };
drum([35, 36], [165, 52, 0.19, 0.72], ['bandpass', 2600, 0.7, 0.02, 0.5]); drum([38, 40], [235, 165, 0.1, 0.4], ['bandpass', 1900, 0.5, 0.17, 0.85]); drum([37, 31, 32, 33], [820, 600, 0.03, 0.25], ['bandpass', 2400, 2, 0.03, 0.3]); drum([39], null, ['bandpass', 1300, 1.3, 0.14, 0.6]); drum([42, 44], null, ['highpass', 7200, 0.8, 0.045, 0.34]); drum([46], null, ['highpass', 6600, 0.8, 0.28, 0.3]);
drum([49, 57, 52, 55], null, ['highpass', 4200, 0.6, 1.15, 0.34]); drum([51, 59], [3100, 3090, 0.25, 0.035], ['highpass', 6000, 0.8, 0.4, 0.09]); drum([53, 56, 80, 81], [2500, 2495, 0.3, 0.07], ['highpass', 7000, 0.8, 0.12, 0.05]); drum([27, 28, 29, 30], [1100, 420, 0.05, 0.16], ['bandpass', 3000, 1.5, 0.05, 0.14]); [41, 43, 45, 47, 48, 50].forEach((k, i) => drum([k], [[98, 115, 135, 155, 180, 205][i] * 1.3, [98, 115, 135, 155, 180, 205][i] * 0.8, 0.28, 0.62], ['lowpass', 1400, 0.7, 0.04, 0.16]));

// ---- one tune under way in an audio context. fill(from, to) puts its next notes into the context's timetable
export class Player {
  constructor(c, song, out, at = c.currentTime + 0.08, loud = 1) {
    this.c = c; this.song = song; this.at = at; this.i = this.j = 0; this.gain = c.createGain(); this.gain.gain.value = loud; this.gain.connect(out); const room = this.room = c.createConvolver(), n = c.sampleRate * 0.9 | 0, h = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = h.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * 0.35; d[i] = y * Math.exp(-i / n * 6); } } room.buffer = h; const wet = c.createGain(); wet.gain.value = 0.2; room.connect(wet); wet.connect(this.gain);
    const m = this.noise = c.createBuffer(1, c.sampleRate * 1.5 | 0, c.sampleRate), d = m.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.ch = []; this.always = [];
  }
  channel(i) {
    if (this.ch[i]) return this.ch[i]; const c = this.c, q = { vol: c.createGain(), pan: c.createStereoPanner(), bend: c.createConstantSource(), clean: c.createGain() }; q.vol.gain.value = 0.67; q.bend.offset.value = 0; q.bend.start(); this.always.push(q.bend); q.clean.connect(q.vol); q.vol.connect(q.pan); q.pan.connect(this.gain); const send = c.createGain(); send.gain.value = i === 9 ? 0.5 : 0.8; q.pan.connect(send); send.connect(this.room); return this.ch[i] = q;
  }
  // (a guitar amplifier: everything on this channel is overdriven together, then what a loudspeaker would let through)
  amp(q) { if (q.amp) return q.amp; const c = this.c, pre = c.createGain(), s = c.createWaveShaper(), lo = c.createBiquadFilter(), hi = c.createBiquadFilter(), g = c.createGain(), v = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; v[i] = Math.tanh(x * 7) * 0.9; } s.curve = v; s.oversample = '2x'; pre.gain.value = 0.8; lo.type = 'lowpass'; lo.frequency.value = 3900; lo.Q.value = 0.9; hi.type = 'highpass'; hi.frequency.value = 130; g.gain.value = 0.3; pre.connect(s); s.connect(hi); hi.connect(lo); lo.connect(g); g.connect(q.vol); return q.amp = pre; }
  fill(until) {
    const { notes, moves, end } = this.song; for (let r = 0; r < 50; r++) {
      for (; this.j < moves.length && this.at + moves[this.j].t < until; this.j++) { const m = moves[this.j], q = this.channel(m.ch), t = Math.max(this.c.currentTime, this.at + m.t); if (m.k === 'vol') q.vol.gain.setTargetAtTime(m.v, t, 0.012); else if (m.k === 'pan') q.pan.pan.setTargetAtTime(Math.max(-0.7, Math.min(0.7, m.v)), t, 0.012); else q.bend.offset.setTargetAtTime(m.v, t, 0.006); }
      for (; this.i < notes.length && this.at + notes[this.i].t < until; this.i++) this.note(notes[this.i], this.at + notes[this.i].t);
      if (this.i < notes.length || this.j < moves.length || this.at + end >= until) return; if (!this.again) { this.over = true; return; } this.at += end; this.i = this.j = 0;
    }
  }
  note(n, t) {
    const c = this.c; if (t < c.currentTime - 0.25) return; t = Math.max(t, c.currentTime); const q = this.channel(n.ch); if (n.ch === 9) { this.hit(n, t, q); return; } const name = kind(n.prog); if (!name) return;
    const v = I[name], hz = 440 * 2 ** ((n.key - 69) / 12), loud = v.g * n.vel ** 1.4, g = c.createGain(), f = c.createBiquadFilter(), off = t + Math.max(n.d, v.a), stop = off + v.r * 4; f.type = 'lowpass'; f.Q.value = 0.8; const top = Math.min(11000, (hz * v.f[0] + v.f[1]) * (0.6 + 0.5 * n.vel)); f.frequency.setValueAtTime(Math.min(12000, top * (1 + v.f[2])), t); f.frequency.setTargetAtTime(top, t, 0.09);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + v.a); g.gain.setTargetAtTime(loud * v.s, t + v.a, v.d / 2.5); g.gain.cancelScheduledValues(off); g.gain.setTargetAtTime(0, off, v.r);
    for (const [shape, k, s, cents] of v.w) { const o = c.createOscillator(), m = c.createGain(); o.type = shape; o.frequency.value = hz * k; o.detune.value = cents; q.bend.connect(o.detune); m.gain.value = s; o.connect(m); m.connect(f); o.start(t); o.stop(stop); o.onended = () => { q.bend.disconnect(o.detune); m.disconnect(); }; }
    f.connect(g); g.connect(v.dist ? this.amp(q) : q.clean);
  }
  hit(n, t, q) {
    const c = this.c, d = D[n.key] || D[37], v = n.vel ** 1.3 * 0.85;
    if (d.body) { const [a, b, s, k] = d.body, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + s * 0.45); g.gain.setValueAtTime(k * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + s); o.connect(g); g.connect(q.clean); o.start(t); o.stop(t + s + 0.01); }
    if (d.noise) { const [type, hz, Q, s, k] = d.noise, o = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); o.buffer = this.noise; f.type = type; f.frequency.value = hz; f.Q.value = Q; g.gain.setValueAtTime(k * v, t); g.gain.exponentialRampToValueAtTime(0.0005, t + s); o.connect(f); f.connect(g); g.connect(q.clean); o.start(t, (n.t * 7.3) % 0.3); o.stop(t + s + 0.01); }
  }
  end(s = 0.5) { const t = this.c.currentTime; this.gain.gain.setTargetAtTime(0, t, s / 4); setTimeout(() => { for (const o of this.always) o.stop(); this.gain.disconnect(); }, s * 1000 + 200); }
}
// a finished recording (a map may bring one along: `song` in maps.json = { file, back, title, by }); back = where it goes on after its end, in seconds
class Tape {
  constructor(c, song, out) { const a = this.a = new Audio(song.url); this.gain = c.createGain(); this.from = c.createMediaElementSource(a); this.from.connect(this.gain); this.gain.connect(out); this.c = c; a.loop = !song.back; a.onended = () => { a.currentTime = song.back; this.go(); }; this.go(); }
  go() { this.a.play().catch(() => {}); } fill() {}
  end(s = 0.5) { this.gain.gain.setTargetAtTime(0, this.c.currentTime, s / 4); this.a.onended = null; setTimeout(() => { this.a.pause(); this.from.disconnect(); this.gain.disconnect(); }, s * 1000 + 200); }
}
// what all tunes go through: a compressor against peaks, and the top taken off (dull rather than shiny)
export function desk(c, to) { const g = c.createGain(), p = c.createDynamicsCompressor(), f = c.createBiquadFilter(); p.threshold.value = -20; p.ratio.value = 4; p.attack.value = 0.006; p.release.value = 0.18; f.type = 'lowpass'; f.frequency.value = 9000; f.Q.value = 0.5; const lo = c.createBiquadFilter(), mid = c.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 130; lo.gain.value = -6; mid.type = 'peaking'; mid.frequency.value = 2200; mid.Q.value = 0.6; mid.gain.value = 5; g.connect(lo); lo.connect(mid); mid.connect(p); p.connect(f); f.connect(to); return g; }

// ---- in the game: want(name, level) says what should be heard now; duck() = somebody was heard
export class Music {
  constructor() { this.vol = Math.max(0, Math.min(1, +(localStorage.getItem('hush.music') ?? 0.6) || 0)); this.inside = localStorage.getItem('hush.musicIn') !== '0'; this.songs = new Map(); this.low = 0; this.titled = false; this.now = null; }
  volume(v) { this.vol = v; localStorage.setItem('hush.music', v); } within(on) { this.inside = on; localStorage.setItem('hush.musicIn', on ? '1' : '0'); }
  start(c, to) { if (this.c || !c) return; this.c = c; this.level = c.createGain(); this.level.gain.value = 0; this.level.connect(to); this.desk = desk(c, this.level); this.timer = setInterval(() => this.tick(), 100); }
  duck(k = 1) { this.low = Math.max(this.low, 1.5 + 2 * k); }
  want(name, level = 1, tape = null) { this.wish = tape ? tape.file : name; this.tape = tape; this.loud = level; }      // tape: the map's own recording
  record(t) { let p = this.songs.get(t.file); if (!p) { this.songs.set(t.file, p = { song: null }); fetch(t.file).then(r => { if (!r.ok) throw new Error('not there'); return r.blob(); }).then(b => { p.song = { url: URL.createObjectURL(b), back: t.back || 0 }; }).catch(() => { p.none = true; }); } return p; }
  load(name) { let p = this.songs.get(name); if (!p) { this.songs.set(name, p = { song: null }); fetch(`data/music/${name}.mid`).then(r => { if (!r.ok) throw new Error('not there'); return r.arrayBuffer(); }).then(b => { p.song = parse(b); }).catch(() => { p.none = true; }); } return p; }
  tick() {
    const c = this.c; if (c.state !== 'running') return; let name = document.hidden || this.vol < 0.01 ? null : this.wish || null; if (name === 'inter' && !this.titled) name = 'title'; this.low = Math.max(0, this.low - 0.1); this.level.gain.setTargetAtTime(this.vol * this.vol * 1.2 * (this.loud ?? 1) * (this.low > 0 ? (this.tape ? 0.35 : 0.12) : 1), c.currentTime, this.low > 0 ? 0.08 : 0.9);
    if (name !== this.now) { this.player?.end(); this.player = null; this.now = name; } if (!name) return; if (!this.player) { const t = this.tape && name === this.tape.file ? this.tape : null, p = t ? this.record(t) : this.load(name); if (p.none) { if (name === 'title') this.titled = true; return; } if (!p.song) return; if (t) { this.player = new Tape(c, p.song, this.level); return; } this.player = new Player(c, p.song, this.desk, undefined, TUNES[name][2]); this.player.again = name !== 'title'; this.ends = c.currentTime + p.song.end + 0.4; }
    this.player.fill(c.currentTime + 0.6); if (name === 'title' && c.currentTime > this.ends) this.titled = true;
  }
  get says() { if (this.tape && this.now === this.tape.file) return `“${this.tape.title}”${this.tape.by ? ' by ' + this.tape.by : ''}`; const t = TUNES[this.now]; return t ? `“${t[0]}” by ${t[1]}` : ''; }
}
