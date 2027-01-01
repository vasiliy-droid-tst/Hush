// Placing the weapons by hand: how the player likes to see each one, on top of where it is held from the start (HELD in models.js).
// For each weapon and each of four moments (reload: on top of walk, while the weapon is turned to be loaded) six numbers: [further, left, up (Doom units), turn, tip, roll (radians)]. Only the
// picture changes: shots go to the cross as ever. (The first half needs no screen: tests/place.js.)
// saim: aiming with a sight fitted. The game itself puts the middle of that sight on the cross (line in pose.js), here and while playing, so it needs numbers of its own (the user, 2027-01-01: set by
// hand it was off in the game, because the two were added up). As long as nothing was set for it, only how near the weapon is comes from `aim`.
// iaim: the same for a weapon whose own sights the game puts on the cross (HELD.line: the assault rifle).
// Held close, a weapon has places of its own (NEAR + the moment), so the two ways of holding never disturb each other.
export const NEAR = 'n', MOMENTS = ['walk', 'aim', 'run', 'reload', 'nwalk', 'naim', 'nrun', 'nreload', 'saim', 'nsaim', 'iaim', 'niaim'], LIMIT = [[-8, 24], [-22, 22], [-16, 22], [-1.6, 1.6], [-1.2, 1.2], [-1.6, 1.6]], NONE6 = [0, 0, 0, 0, 0, 0];
const fit = a => LIMIT.map(([lo, hi], i) => { const v = Math.max(lo, Math.min(hi, +a?.[i])); return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0; });
// whatever was saved or pasted, made safe; null = nothing to use
export function clean(o, names) { if (!o || typeof o !== 'object') return null; const out = {}; for (const n of names) for (const m of MOMENTS) if (Array.isArray(o[n]?.[m])) { const v = fit(o[n][m]); if (v.some(x => x) || /[si]aim$/.test(m)) (out[n] ??= {})[m] = v; } return out; }
// by: 's' a fitted sight, 'i' its own sights, '' = nothing is lined up by the game
export const aimed = (w, n, by) => by ? w?.[n + by + 'aim'] || [w?.[n + 'aim']?.[0] || 0, 0, 0, 0, 0, 0] : w?.[n + 'aim'] || NONE6;
// what counts right now: u = how far it is aimed, s = how far it is lowered for running
// walking and aiming, a barrel points at the cross by itself; turning and tipping come on top of that (the user, 2026-12-31). Shots go to the cross all the same
export function blend(all, name, u, s, near, by) { const w = all[name]; if (!w) return NONE6; const n = near ? NEAR : '', a = w[n + 'walk'] || NONE6, b = aimed(w, n, by), c = w[n + 'run'] || NONE6; return a.map((v, i) => (v * (1 - u) + b[i] * u) * (1 - s) + c[i] * s); }
// positions saved before that may hold turns that never showed: without them, so that nothing moves by itself
export function still(o) { for (const n in o || {}) if (n !== 'saw') for (const m of ['walk', 'aim']) if (o[n][m]) o[n][m][3] = o[n][m][4] = 0; return o; }

const ROWS = ['Closer / further', 'Left / right', 'Down / up', 'Turn left / right', 'Tip down / up', 'Lean left / right'];
export const OPEN = !/\.github\.io$/.test(globalThis.location?.hostname || '');       // (at home for everybody, on the public page only for the designer)
export class Placing {
  // names: [[key, shown name], …]; look: { scale(depth) → units per pixel [across, up], depth(name) , side() , shoot(), done() }
  constructor(el, canvas, names, look) {
    this.el = el; this.names = names; this.look = look; this.on = false; this.w = names[0][0]; this.moment = 'walk'; this.turning = false; this.up = this.run = 0; this.q = -1; this.at = 0.5; this.past = []; this.all = {}; this.game = {}; this.own = this.designer = false; this.ready = this.load();
    const $ = s => el.querySelector(s); this.$ = $;
    el.innerHTML = `<h3>Place your weapons</h3><div class="two"><select data-a="w" aria-label="Weapon">${names.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select><select data-a="moment" aria-label="Moment"><option value="walk">Walking</option><option value="aim">Aiming</option><option value="run">Running</option><option value="reload">Reloading</option></select></div><div class="rows" data-b="menu"></div>
<p class="how pc">Drag: move it. Right button: turn it. Wheel: closer or further. Shift and right button: lean it over.</p><div class="two touch"><button data-a="move" class="on">Finger moves it</button><button data-a="turn">Finger turns it</button></div>
<label class="still" hidden>Reload stopped at<input type="range" data-a="at" min="0.14" max="0.84" step="0.01"></label><div class="rows">${ROWS.map((t, i) => `<label>${t}<input type="range" data-i="${i}" min="${LIMIT[i][0]}" max="${LIMIT[i][1]}" step="${i < 3 ? 0.1 : 0.01}"></label>`).join('')}</div><p class="how" data-b="fixed">With turn and tip in the middle the barrel points at the cross. Turned, it only looks different: shots still go to the cross.</p>
<p class="how" data-b="sight" hidden></p>
<div class="two"><button data-a="shoot">Shoot</button><button data-a="reload">Reload</button><button data-a="undo">Undo</button></div><div class="two"><button data-a="same">Same for all</button><button data-a="zero">Back to original</button></div><div class="two"><button data-a="code">Copy my settings</button><button data-a="done" class="main">Done</button></div><div class="two"><button data-a="all" class="main">Save all to the game</button></div><p class="how" data-b="said" role="status" hidden></p><textarea hidden readonly rows="3" aria-label="Your settings"></textarea>`;
    $('[data-a=w]').onchange = e => { this.w = e.target.value; this.q = -1; this.show(); }; $('[data-a=moment]').onchange = e => { this.moment = e.target.value; this.q = -1; this.show(); };
    for (const r of el.querySelectorAll('input[data-i]')) { let fresh = true; r.oninput = () => { if (fresh) this.keep(); fresh = false; const v = [...this.now()]; v[r.dataset.i] = +r.value * this.way(+r.dataset.i); this.set(v); }; r.onchange = () => { fresh = true; }; }
    $('[data-a=at]').oninput = e => { this.at = +e.target.value; this.q = -1; };
    // how it is held, and by which hands: the same choices as in the menu (look.menu: their ids there); changed here, they change there too
    this.twins = []; for (const id of look.menu || []) { const from = document.getElementById(id), row = from.closest('label').cloneNode(true), to = row.querySelector('select, input'), k = to.type === 'checkbox' ? 'checked' : 'value'; to.removeAttribute('id'); to.dataset.m = id; row.firstChild.data = { oSide: 'Side ', oSmall: 'Small ', oHands: 'Show hands ' }[id] || row.firstChild.data; if (k === 'checked') row.className = 'half'; to.querySelector('option[value=hidden]')?.remove(); to.onchange = () => { from[k] = to[k]; from.dispatchEvent(new Event('change')); this.q = -1; this.show(); }; $('[data-b=menu]').append(row); this.twins.push(() => { to[k] = from[k]; if (k === 'value' && to.selectedIndex < 0) to.selectedIndex = 0; }); }
    const act = { move: () => this.mode(false), turn: () => this.mode(true), shoot: () => look.shoot(), reload: () => { this.q = 0; }, undo: () => { const p = this.past.pop(); if (p) { this.all = JSON.parse(p); this.save(); } }, zero: () => { this.keep(); this.set([...NONE6]); }, same: () => { this.keep(); const v = this.now(); for (const [k] of names) (this.all[k] ??= {})[this.slot] = [...v]; this.save(); }, code: () => this.code(), all: () => this.saveAll(), done: () => this.close() };
    for (const b of el.querySelectorAll('button')) b.onclick = () => act[b.dataset.a]();
    // dragging on the picture
    const fingers = new Map(); let gap = 0;
    canvas.addEventListener('pointerdown', e => { if (!this.on) return; e.preventDefault(); if (!fingers.size) this.keep(); fingers.set(e.pointerId, [e.clientX, e.clientY, e.button === 2 || this.turning]); try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } gap = 0; });
    canvas.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!this.on || !f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY;
      if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.nudge([(gap - d) * 0.05, 0, 0, 0, 0, 0]); gap = d; return; }
      const s = look.side(); if (f[2]) this.nudge(e.shiftKey ? [0, 0, 0, 0, 0, dx * 0.006 * s] : [0, 0, 0, -dx * 0.005 * s, -dy * 0.005, 0]); else { const [kx, ky] = look.scale(this.now()[0]); this.nudge([0, -dx * kx * s, -dy * ky, 0, 0, 0]); } });
    const off = e => { fingers.delete(e.pointerId); gap = 0; }; canvas.addEventListener('pointerup', off); canvas.addEventListener('pointercancel', off);
    let rolled = 0; canvas.addEventListener('wheel', e => { if (!this.on) return; e.preventDefault(); if (performance.now() - rolled > 600) this.keep(); rolled = performance.now(); this.nudge([-Math.sign(e.deltaY) * 0.5, 0, 0, 0, 0, 0]); }, { passive: false });
    addEventListener('keydown', e => { if (!this.on) return; if (e.code === 'Escape') this.close(); if (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); act.undo(); } });
  }
  // a slider to the right always means: to the right on the screen, on whichever side the weapon is held
  way(i) { return i === 1 || i === 3 ? -this.look.side() : i === 5 ? this.look.side() : 1; }
  // where the numbers of this moment are kept, for the way of holding that is chosen now
  get slot() { return (this.look.near?.() ? NEAR : '') + (this.by ? this.by + 'aim' : this.moment); }
  // the sight on this weapon, if that is what you see now
  get by() { return this.moment === 'aim' ? this.look.by?.(this.w) || '' : ''; }
  get sight() { return this.moment === 'aim' ? this.look.sight?.(this.w) || '' : ''; }
  now() { return this.by ? aimed(this.all[this.w], this.look.near?.() ? NEAR : '', this.by) : this.all[this.w]?.[this.slot] || NONE6; }
  keep() { this.past.push(JSON.stringify(this.all)); if (this.past.length > 60) this.past.shift(); }
  set(v) { (this.all[this.w] ??= {})[this.slot] = fit(v); this.save(); }
  get fixed() { return this.w !== 'saw' && (this.moment === 'walk' || this.moment === 'aim'); }
  nudge(d) { this.set(this.now().map((v, i) => v + d[i])); }
  // OPEN: for now everybody finds the placing in the menu (the user, 2026-12-31); false = only the designer again. Saving to the game stays the designer's.
  // the positions built into the game (data/places.json) count for everybody. Only the designer may change them: at the PC itself, or on a device that was
  // opened once with the designer's link (#designer=…). The server decides (tools/play-server.py); on GitHub nobody is asked
  async check() {
    const m = location.hash.match(/^#designer=([\w-]+)$/); if (m) { localStorage.setItem('hush.designer', m[1]); history.replaceState(null, '', location.pathname + location.search); }
    this.key = localStorage.getItem('hush.designer') || ''; if (!this.key && !['localhost', '127.0.0.1'].includes(location.hostname)) return false; try { return (await fetch('save/places', { headers: { 'X-Designer': this.key } })).ok; } catch (e) { return false; }
  }
  async load() { try { const r = await fetch('data/places.json', { cache: 'no-cache' }); if (r.ok) this.game = clean(await r.json(), this.names.map(n => n[0])) || {}; } catch (e) { /* none */ } this.may = await this.check(); this.designer = OPEN || this.may; let old = null; if (this.designer) try { const N = this.names.map(n => n[0]); old = clean(JSON.parse(localStorage.getItem('hush.place2')), N) || clean(still(clean(JSON.parse(localStorage.getItem('hush.place')), N)), N); } catch (e) { /* none */ } this.own = !!old; this.all = old || JSON.parse(JSON.stringify(this.game)); this.show(); return this.designer; }
  // makes what you see now the game's own positions. Only the game's server on the PC can write them (tools/play-server.py)
  async saveAll() {
    if (!this.may) return this.say('Your positions are kept on this device only. To make them the start for everybody, open the game on the PC itself (localhost) and save there.'); const b = this.$('[data-a=all]'), all = clean(this.all, this.names.map(n => n[0])) || {}; if (b.disabled) return; b.disabled = true; let ok = false; try { const r = await fetch('save/places', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Designer': this.key }, body: JSON.stringify(all) }); ok = r.ok; } catch (e) { /* no server */ } b.disabled = false;
    if (ok) { this.game = all; if (JSON.stringify(clean(this.all, this.names.map(n => n[0]))) === JSON.stringify(all)) { this.own = false; localStorage.removeItem('hush.place'); localStorage.removeItem('hush.place2'); } } this.say(ok ? 'Saved: all weapons, all moments. This is now how the game starts for everybody who opens it from this PC.' : 'Not saved: the game on the PC did not answer. Your positions are still kept in this browser.');
  }
  say(t) { const p = this.$('[data-b=said]'); p.textContent = t; p.hidden = !t; }
  save() { this.own = true; this.say(''); localStorage.setItem('hush.place2', JSON.stringify(clean(this.all, this.names.map(n => n[0])))); this.show(); }
  mode(t) { this.turning = t; this.$('[data-a=move]').classList.toggle('on', !t); this.$('[data-a=turn]').classList.toggle('on', t); }
  show() { for (const f of this.twins || []) f(); const v = this.now(); for (const r of this.el.querySelectorAll('input[data-i]')) { r.value = v[r.dataset.i] * this.way(+r.dataset.i); } this.$('[data-b=fixed]').hidden = !this.fixed; { const s = this.sight, p = this.$('[data-b=sight]'); p.hidden = !this.by; p.textContent = s ? `With the ${s} on it. "Back to original" puts the sight exactly round the cross. Aiming without a sight keeps its own position.` : 'With its own sights. "Back to original" puts them exactly on the cross. Aiming with a fitted sight keeps its own position.'; } this.$('[data-a=w]').value = this.w; this.$('[data-a=moment]').value = this.moment; this.$('textarea').hidden = true; this.$('.still').hidden = this.moment !== 'reload'; this.$('[data-a=at]').value = this.at; }
  // how far the reload is that you see: running, or stopped where the slider is; -1 = none
  get loading() { return this.q >= 0 ? this.q : this.moment === 'reload' ? this.at : -1; }
  code() { const t = this.$('textarea'), b = this.$('[data-a=code]'); t.value = JSON.stringify(clean(this.all, this.names.map(n => n[0])) || {}); t.hidden = false; t.select(); const said = s => { b.textContent = s; setTimeout(() => { b.textContent = 'Copy my settings'; }, 1500); }; if (navigator.clipboard) navigator.clipboard.writeText(t.value).then(() => said('Copied'), () => said('Copy it from the box')); else said('Copy it from the box'); }
  open(w) { if (!this.designer) return; this.on = true; if (this.names.some(n => n[0] === w)) this.w = w; this.q = -1; document.body.classList.add('place'); this.say(''); this.show(); }
  close() { this.on = false; document.body.classList.remove('place'); this.look.done(); }
  // the weapon goes over from one moment to the next as in the game; time: how long this weapon reloads
  step(dt, time) { const k = Math.min(1, dt * 9); this.up += ((this.moment === 'aim') - this.up) * k; this.run += ((this.moment === 'run') - this.run) * k; if (this.q >= 0) { this.q += dt / time; if (this.q >= 1) this.q = -1; } }
}
