// What you have done in the missions (kept on this device), the screen after a mission, and the mission board: every mission, what was reached, and where to go next.
// A record: n = how often done, t = best time in seconds, s = most secrets found, of = secrets there are, q = once done without being noticed
const KEY = 'hush.done', clock = t => `${t / 60 | 0}:${String(Math.round(t) % 60).padStart(2, '0')}`;
export const num = v => Number.isFinite(+v) && +v >= 0 ? +v : 0;
export function records(store) { try { const o = JSON.parse(store.getItem(KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } }
// r: { t, s, of, seen }. Returns the record and what is new in it
export function record(store, id, r) {
  const all = records(store), old = all[id] && num(all[id].n) ? all[id] : null, t = Math.max(1, Math.round(num(r.t))), now = { n: (old ? num(old.n) : 0) + 1, t: old ? Math.min(num(old.t) || 1e9, t) : t, s: Math.max(num(old?.s), num(r.s)), of: num(r.of), q: old?.q || !r.seen ? 1 : 0 };
  all[id] = now; try { store.setItem(KEY, JSON.stringify(all)); } catch {} return { ...now, first: !old, faster: !!old && t < num(old.t) };
}
// the mission to go on with: the first one not done yet, or none
export const nextOf = (list, done) => list.find(m => !done[m.id] && !m.secret) || null;
// the secret missions somebody here has found the way to
const FOUND = 'hush.found';
export const found = store => { try { const l = JSON.parse(store.getItem(FOUND)); return Array.isArray(l) ? l.filter(v => typeof v === 'string') : []; } catch { return []; } };
export const find = (store, id) => { const l = found(store); if (!l.includes(id)) try { store.setItem(FOUND, JSON.stringify([...l, id])); } catch {} };
const put = (tag, text, c) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (c) e.className = c; return e; };

// the screen itself. how: { list() → missions, room() → '' alone | 'host' | 'guest', here() → { id, on } the mission that is under way, start(id) → promise, menu() }
export class Board {
  constructor(el, how) { this.el = el; this.how = how; this.open = false; addEventListener('keydown', e => { if (this.open && e.key === 'Escape') { e.stopImmediatePropagation(); this.close(); } }, true); }
  show() { this.open = true; document.body.classList.add('done'); this.el.scrollTop = 0; }
  hide() { this.open = false; document.body.classList.remove('done'); }
  close() { this.hide(); this.how.menu(); }
  buttons(...l) { const p = put('p', undefined, 'go'); for (const [t, fn, main] of l) { const b = put('button', t, main ? 'main' : ''); b.type = 'button'; b.onclick = fn; p.append(b); } return p; }
  async begin(id, b) { b.disabled = true; const t = b.textContent; b.textContent = 'Loading …'; const ok = await this.how.start(id).catch(() => false); if (!ok && this.open) { b.disabled = false; b.textContent = t; } }
  // after a mission. r: { id, won, why, t, down, guards, seen, s, of, rec }
  result(r) {
    const L = this.how.list(), m = L.find(q => q.id === r.id), next = r.won && L.find(q => q.id === (r.next || m.next)), box = put('div'); box.append(put('small', r.won ? 'Finished' : r.why), put('h1', m.name)); const T = put('table'); const row = (a, b, c) => { const tr = put('tr'); tr.append(put('td', a), put('td', b), put('td', c || '')); T.append(tr); };
    row('Time', clock(r.t), !r.won ? '' : r.rec.first ? 'first time' : r.rec.faster ? 'your best so far' : `best ${clock(r.rec.t)}`); row('Guards down', `${r.down} of ${r.guards}`); row('Noticed you', r.seen ? `${r.seen} guard${r.seen > 1 ? 's' : ''}` : 'nobody', r.won && !r.seen ? 'like a ghost' : ''); row('Secrets', `${r.s} of ${r.of}`, r.won && r.rec.s > r.s ? `best ${r.rec.s}` : r.of && r.s === r.of ? 'all of them' : ''); box.append(T);
    if (next) box.append(put('small', next.secret ? 'You found the hidden way out' : 'Next'), put('h2', next.name), put('p', next.about, 'about')); else if (r.won) box.append(put('p', 'That was the last mission so far.'));
    const again = ['Once more', e => this.begin(r.id, e.target), !r.won], board = ['Mission board', () => this.board(), r.won && !next], menu = ['Main menu', () => this.close()]; box.append(next ? this.buttons(['Next mission', e => this.begin(next.id, e.target), true], again, board, menu) : r.won ? this.buttons(board, again, menu) : this.buttons(again, board, menu)); this.fill(box);
  }
  board(id) {
    const L = this.how.list(), D = records(localStorage), here = this.how.here(), room = this.how.room(), on = L.find(m => m.id === id) || (here.on && L.find(m => m.id === here.id)) || nextOf(L, D) || L[0], box = put('div'), n = L.filter(m => D[m.id]).length; box.append(put('small', `${n} of ${L.length} done`), put('h1', 'Mission board')); const G = put('div', undefined, 'list');
    for (const m of L) { const d = D[m.id], b = put('button', undefined, (m === on ? 'on ' : '') + (d ? 'did' : '')); b.type = 'button'; b.append(put('b', m.name), put('span', d ? `Done. Best ${clock(num(d.t))}, secrets ${num(d.s)} of ${num(d.of)}${d.q ? ', once unnoticed' : ''}` : m === nextOf(L, D) ? 'Your next one' : 'Not done yet')); b.onclick = () => this.board(m.id); G.append(b); } if (this.how.unfound?.()) { const q = put('button', undefined, 'un'); q.type = 'button'; q.disabled = true; q.append(put('b', 'A secret mission'), put('span', 'One of the missions has a hidden way out')); G.append(q); }
    const going = here.on && here.id === on.id; box.append(G, put('p', on.about)); if (room === 'guest') box.append(put('p', 'The host chooses the mission.')); box.append(this.buttons(...(room === 'guest' ? [] : [[room === 'host' ? 'Play this one next' : going ? 'Go on' : 'Begin', e => this.begin(on.id, e.target), true]]), ['Main menu', () => this.close()])); this.fill(box);
  }
  fill(box) { this.el.replaceChildren(box); this.show(); this.el.querySelector('.main')?.focus({ preventScroll: true }); }
}
