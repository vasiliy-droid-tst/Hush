// The notebook on the screen: what the hunters say after a round, and the page about you in the menu (what is kept and how: habits.js)
import { Shelf, goodNotes, Notebook } from './habits.js';
const $ = id => document.getElementById(id), put = (tag, text, c) => { const e = document.createElement(tag); e.textContent = text; if (c) e.className = c; return e; };
export class NotePage {
  // here() → { id, level, nav, name, mission }: the map that is chosen
  constructor(here) {
    this.here = here; this.on = localStorage.getItem('hush.notes.on') !== '0'; const home = !location.hostname.endsWith('github.io'), post = async d => { const r = await fetch('save/notes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); if (!r.ok) throw new Error(r.status); return r.json(); };
    this.shelf = new Shelf(localStorage, home ? post : null); const box = $('oNotes'), use = $('oNoteUse'), name = $('noteName'), says = t => { $('noteSays').textContent = t; }; this.says = says;
    box.onchange = () => { this.on = box.checked; localStorage.setItem('hush.notes.on', this.on ? '1' : '0'); this.show(); };
    this.uses = localStorage.getItem('hush.notes.use') !== '0'; use.onchange = () => { this.uses = use.checked; localStorage.setItem('hush.notes.use', this.uses ? '1' : '0'); this.show(); };
    name.onchange = () => { const n = name.value.trim(); localStorage.setItem('hush.name', n); $('name').value = n; says(''); this.open(); };
    $('noteSave').onclick = () => { const a = document.createElement('a'), d = this.shelf.book; a.href = URL.createObjectURL(new Blob([JSON.stringify(d.d)], { type: 'application/json' })); a.download = `hush-notes-${d.name.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
    $('noteLoad').onclick = () => $('noteFile').click(); $('noteFile').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 200000) throw 0; const d = JSON.parse(await f.text()), g = goodNotes(d, this.shelf.book.name); if (!g.rounds) throw 0; g.t = Date.now(); this.shelf.book.d = g; await this.shelf.save(); says(`Loaded: ${g.rounds} rounds.`); } catch { says('That is not a notebook of this game.'); } this.show(); };
    $('noteForget').onclick = async () => { const b = $('noteForget'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Really forget me?'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'Forget me'; }, 4000); return; } delete b.dataset.sure; b.textContent = 'Forget me'; await this.shelf.forget(); says('Forgotten.'); this.tell([]); this.show(); };
    this.open();
  }
  get name() { return (localStorage.getItem('hush.name') || '').trim().slice(0, 14) || 'Player'; }
  // the notebook for the robots to go by, or null: switched off, or not this person's
  get wise() { return this.on && this.uses && this.shelf.book.name === this.name ? this.shelf.book : null; }
  async open() { await this.shelf.open(this.name); this.show(); }
  // what the hunters have seen of you in the round that is over
  async learn(list, map) { if (!this.on || !list.length) return; if (this.shelf.book.name !== this.name) await this.shelf.open(this.name); const l = this.shelf.book.learn(list, map); this.tell(l); this.show(); this.shelf.save(); }
  tell(l) { for (const id of ['learnt', 'learntMenu']) { const b = $(id); b.innerHTML = ''; for (const o of l) { const p = put('p', ''); p.append(put('b', o.by + ': '), o.text); b.append(p); } } const b = $('learnt'); b.className = l.length ? 'on' : ''; clearTimeout(this.gone); this.gone = setTimeout(() => { b.className = ''; }, 9000); }
  show() {
    const H = this.here(), B = this.shelf.book; $('notes').hidden = H.mission; if (H.mission) return; $('oNotes').checked = this.on; $('noteIs').textContent = this.on ? 'on' : 'off'; $('notePage').hidden = !this.on; if (!this.on) return; $('oNoteUse').checked = this.uses; $('noteUseIs').textContent = this.uses ? 'on' : 'off'; if (document.activeElement !== $('noteName')) $('noteName').value = localStorage.getItem('hush.name') || '';
    const l = B.lines(H.id), box = $('noteLines'); box.innerHTML = ''; for (const o of l) box.append(put('li', o.text, o.sure ? 'sure' : '')); if (!l.length) box.append(put('li', 'Nothing yet. They write after each round, if they have met you.'));
    $('noteAt').textContent = `${B.d.rounds ? `${B.d.rounds} rounds. Gold: they are sure of it. ` : ''}${this.shelf.home ? 'Kept on the PC at home, for all devices there.' : 'Kept in this browser only.'}`; this.draw(H, B);
  }
  // the map from above, and where they found you waiting (round) or after you had slipped away (square)
  draw(H, B) {
    const c = $('noteMap'), L = H.level, w = B.seen('wait', H.id), r = B.seen('refuge', H.id); c.hidden = !L || !(w.length + r.length); if (c.hidden) return; const W = 480, k = (W - 16) / Math.max(L.x1 - L.x0, (L.y1 - L.y0) * 1.3), hh = Math.round((L.y1 - L.y0) * k) + 16; c.width = W; c.height = hh; const g = c.getContext('2d'), X = x => (W - (L.x1 - L.x0) * k) / 2 + (x - L.x0) * k, Y = y => hh - 8 - (y - L.y0) * k;
    if (L.lines?.length) for (const l of L.lines) { g.strokeStyle = l.back ? '#4a443a' : '#9a907e'; g.lineWidth = l.back ? 0.6 : 1.3; g.beginPath(); g.moveTo(X(l.x1), Y(l.y1)); g.lineTo(X(l.x2), Y(l.y2)); g.stroke(); } else { g.fillStyle = '#4a443a'; for (const i of H.nav.places) { const p = H.nav.at(i); g.fillRect(X(p[0]) - 1, Y(p[1]) - 1, 2, 2); } }
    const top = B.top('wait', H.id), one = B.top('refuge', H.id); g.lineWidth = 2; for (const p of r) { g.strokeStyle = one?.sure && Math.hypot(one.v.x - p.x, one.v.y - p.y) < 320 ? '#e6ab50' : '#8fb4c8'; g.strokeRect(X(p.x) - 5, Y(p.y) - 5, 10, 10); } for (const p of w) { g.fillStyle = top?.sure && Math.hypot(top.v.x - p.x, top.v.y - p.y) < 320 ? '#e6ab50bb' : '#8fb4c899'; g.beginPath(); g.arc(X(p.x), Y(p.y), 6, 0, 7); g.fill(); }
  }
}
