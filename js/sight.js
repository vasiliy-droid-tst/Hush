// The small eyes: a vision model trained only for this game (made in the folder Hush-eyes). A hunter with them knows of others only
// what they find in the picture from its own eyes, a few times a second. No server needed.
export const EVERY = 0.2;       // seconds from one look to the next
export class Sight {
  constructor() { this.ready = false; this.busy = false; this.wait = 0; this.turn = 0; this.n = 0; this.looks = 0; this.found = 0; this.took = 0; this.lost = 0; this.camera = null; }
  async load() {
    if (this.ready) return true; if (this.coming) return this.coming;
    return this.coming = (async () => { try {
      const r = await fetch(new URL('../data/eyes.bin', import.meta.url)); if (!r.ok) throw new Error('eyes ' + r.status); const net = await r.arrayBuffer(), w = this.worker = new Worker(new URL('./sight-worker.js', import.meta.url), { type: 'module' });
      await new Promise((yes, no) => { w.onerror = e => no(new Error(e.message || 'worker')); w.onmessage = yes; setTimeout(() => no(new Error('no answer')), 8000); w.postMessage({ net }, [net]); });
      w.onmessage = e => { const a = this.answer; this.answer = null; a?.(e.data); }; w.onerror = () => { this.ready = false; }; this.ready = true;
    } catch (e) { this.error = String(e); } this.coming = null; return this.ready; })();
  }
  see(pic, daze) { return new Promise(r => { this.answer = r; this.worker.postMessage({ id: ++this.n, data: pic.data.buffer, special: pic.special, daze }, [pic.data.buffer]); }); }
  // while the eyes are not there, or do not answer, the hunter has the ordinary ones
  tick(dt, bots) {
    const l = bots.filter(b => b.small && !b.f.dead); this.lost = this.busy ? this.lost + dt : 0; for (const b of l) b.eyed = this.ready && !!this.camera && this.lost < 2;
    this.wait -= dt; if (!this.ready || this.busy || this.wait > 0 || !l.length) return; const b = l[this.turn++ % l.length], S = b.sim, t = S.t, t0 = performance.now(); this.busy = true; this.wait = EVERY / l.length;
    (async () => {
      const pic = await this.camera(b); if (!pic) return; const a = await this.see(pic, Math.min(1, b.f.daze / 2.5)); this.took = performance.now() - t0; this.looks++; if (b.sim !== S || b.f.dead || !a.yes) return;
      // its own side it knows by the colour, as people do: then whoever else is in the picture counts
      const mate = v => (pic.mates || []).some(m => Math.abs(m - v) < 45) && !pic.people.some(p => Math.abs(p.x - v) < 45), x = (a.all || [a.x]).map(v => v * 1000).find(v => !mate(v)); if (x === undefined) return; const near = q => q.some(p => Math.abs(p.x - x) < 70);
      // somebody hidden well enough is not noticed (the same rule as for the special sight: R.madeOut)
      if (!near(pic.people) && near(pic.hidden)) return; this.found++; b.saw({ robot: true, x, fight: null }, pic, t);
    })().catch(e => { this.error = String(e); }).finally(() => { this.busy = false; });
  }
}
