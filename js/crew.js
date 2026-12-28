// Crew: who is playing, which role they hold in this rescue, and the screen where they choose.
{
const $ = i => document.getElementById(i), COLORS = ['#ffd21f', '#5cc8ff', '#ff9fcb', '#9be564'], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const Crew = globalThis.Crew = {
  COLORS, rescue: 'trawler', members: new Map(), away: {}, open: false, playing: false, limit: () => 4, onGo: null, onBack: null, store: null,
  get roles() { return RESCUES[this.rescue].roles; },
  // Who has which body. It stays with its player until they leave. suit: which one a newcomer in this role gets, once the rescue is running
  suit: null,
  bodies(fresh) { const l = [null, null, null, null], wait = []; for (const [id, m] of this.members) { const many = !!(this.roles[m.role]?.max || this.roles[m.role]?.body); if (!many || fresh) m.body = undefined; if (!many) continue; if (m.body !== undefined && !l[m.body]) l[m.body] = id; else wait.push([id, m]); }
    if (fresh) wait.sort(([, a], [, b]) => (a.role === 'pilot') - (b.role === 'pilot')); /* the pilot comes last, and never first: with nobody else in the crew the first is the AI's */ for (const [id, m] of wait) { const n = fresh ? m.role === 'pilot' && !l[0] ? 1 : l.indexOf(null) : this.suit ? this.suit(m.role, l) : l.indexOf(null); m.body = n < 0 || l[n] ? l.indexOf(null) : n; l[m.body] = id; } return l; },
  here() { return this.bodies().map(id => Net.mine(id) ? id : null); }, // only the suits worn at this computer
  holders(role) { return [...this.members].filter(([, m]) => m.role === role).map(([id]) => id); },
  full(role) { return this.holders(role).length >= (this.roles[role].max || 1); },
  // The seats this player may have. Mid-rescue there is no spare suit for another swimmer or firefighter, only the ones AI is wearing
  free(id) { const worn = this.playing || this.live ? this.bodies().filter((i, k) => i && i !== id).length : 0; return Object.keys(this.roles).filter(r => !this.full(r) && this.can(id, r) && (!worn || !this.roles[r].max || worn < this.limit())); },
  holder(role) { for (const [id, m] of this.members) if (m.role === role) return id; return null; },
  player(role) { const id = this.holder(role); return id && this.members.get(id); },
  // Roles are remembered separately for each rescue
  prefs() { return this.store.get('roles', {})[this.rescue] || {}; },
  save() { const all = this.store.get('roles', {}), p = all[this.rescue] || (all[this.rescue] = {}); for (const [id, m] of this.members) if (Net.mine(id)) p[id] = m.role; this.store.set('roles', all); },
  can: (id, role) => { const d = id.split('/').pop(); return d.startsWith('touch') ? Crew.roles[role].touch === d : true; },
  // A different kind of rescue has different roles: everyone keeps the matching seat, or their last one there
  turn(m) { if (m === this.rescue) return; const was = this.roles; this.rescue = m; if (was === this.roles) return; const l = [...this.members]; this.members.clear(); for (const [id, o] of l) { const k = this.prefs()[id], j = Object.keys(was).indexOf(o.role), f = Object.keys(this.roles).filter(r => !this.full(r) && this.can(id, r)); if (f.length) this.members.set(id, { ...o, body: undefined, role: f.includes(k) ? k : f.includes(Object.keys(this.roles)[j]) ? Object.keys(this.roles)[j] : f[0] }); } },
  join(id, want) {
    if (this.members.has(id) || this.members.size >= 4) return; const free = this.free(id); if (!free.length) return;
    const pref = want || this.prefs()[id], used = [...this.members.values()].map(m => m.n); this.members.set(id, { role: free.includes(pref) ? pref : free[0], n: [0, 1, 2, 3].find(n => !used.includes(n)), ready: false }); this.save(); this.draw();
  },
  // A controller picked up mid-rescue takes over from a lone touch or keyboard player, or joins. Returns how many seats there were to choose from: 0 if they could not join
  drop(id) {
    const [only] = this.members.keys(); if (this.members.size === 1 && !only.startsWith('pad') && Net.mine(only)) { const m = this.members.get(only); this.members.clear(); this.members.set(id, m); this.save(); return 1; }
    this.live = true; const n = this.free(id).length; this.join(id); this.live = false; return this.members.has(id) ? n : 0;
  },
  leave(id) { this.members.delete(id); this.draw(); if (this.playing && ![...this.members.values()].some(m => !m.kept)) this.onBack(); },
  off() { for (const [id, m] of [...this.members]) if (!m.kept) this.members.delete(id); }, // whoever was still choosing
  card: role => document.querySelector(`[data-role=${role}]`), row: () => [...document.querySelectorAll('#crew .row button')],
  // Move to the free role in that direction. Below the roles are the buttons.
  move(id, k) {
    const m = this.members.get(id), free = this.free(id), here = this.card(m.role), to = Menu.next(here, [...$('roles').children].filter(e => free.includes(e.dataset.role)), k), held = Menu.at([here]) === here;
    if (to) { m.role = to.dataset.role; m.ready = false; this.save(); this.draw(); if (held) Menu.focus(this.card(m.role)); } else if (k === 'down') { m.low = true; m.ready = false; this.draw(); Menu.focus(Menu.next(here, this.row(), 'down')); }
  },
  gone(id) { const m = this.members.get(id); if (!m) return false; this.away[id] = m.role; this.members.delete(id); this.draw(); return true; },
  came(id) { if (this.away[id] && !this.full(this.away[id])) this.join(id, this.away[id]); delete this.away[id]; this.draw(); },
  hit({ id, k }) {
    const m = this.members.get(id); k = k.replace('stick-', '');
    if (!m) { if (k === 'act' || k === 'menu') { if (this.members.size === 1 && [...this.members.keys()][0].startsWith('touch')) { this.drop(id); this.draw(); } else this.join(id); } else if (k === 'back' && id.startsWith('pad')) this.onBack(); return; }
    if (m.kept) return; // already in the rescue: that seat is theirs until it is over
    if (m.low) { // on the buttons under the roles
      const row = this.row(), at = Menu.at(row) || $('crewGo');
      if (k === 'act') at.click(); else if (k === 'menu') this.go(); else if (k === 'back') { m.low = false; Menu.clear(); }
      else if (['up', 'down', 'left', 'right'].includes(k)) { const to = Menu.next(at, row, k); if (to) Menu.focus(to); else if (k === 'up') { m.low = false; Menu.clear(); } }
      return;
    }
    if (['up', 'down', 'left', 'right'].includes(k)) this.move(id, k);
    else if (k === 'act') { m.ready = true; this.draw(); if ([...this.members.values()].every(m => m.ready)) this.go(); }
    else if (k === 'back') { if (m.ready) { m.ready = false; this.draw(); } else this.leave(id); }
    else if (k === 'menu') this.go();
  },
  // Clicking a role card hands it round the keyboard halves. Tapping it gives it to the touch screen.
  tap(role, touch) {
    const all = this.holders(role), now = all.find(id => Net.mine(id) && !id.startsWith('pad')); if (!now && this.full(role) || now && this.members.get(now).kept || this.playing && !this.free('keysL').includes(role) && !now) return;
    if (touch) { const id = this.roles[role].touch; if (!id) return; if (now) this.leave(now); if (now !== id) this.join(id, role); return; }
    const next = now === 'keysL' ? 'keysR' : now === 'keysR' ? null : 'keysL'; if (now) this.members.delete(now); if (next) { this.members.delete(next); this.join(next, role); } this.draw();
  },
  // Someone at another computer took, left or changed a seat. Theirs if it is free; otherwise they stay where they were, or get the first one open
  theirs(key, l) {
    for (const id of [...this.members.keys()]) if (id.startsWith(key + '/') && !l.some(([i]) => key + '/' + i === id)) this.members.delete(id);
    for (const [i, role, ready] of l) { const id = key + '/' + i, m = this.members.get(id); if (!this.roles[role] || !this.can(id, role)) continue; if (m) { if (m.role !== role && !this.full(role)) { m.role = role; m.body = undefined; } m.ready = m.role === role && !!ready; } else { this.join(id, role); const o = this.members.get(id); if (o) o.ready = o.role === role && !!ready; } }
    this.draw(); if (this.open && this.members.size && [...this.members.values()].every(m => m.ready)) this.go();
  },
  go(touch) { if (Net.guest) { if (![...this.members.keys()].some(Net.mine)) { const free = Object.keys(this.roles).filter(r => !this.full(r)); this.join(Input.pads[0]?.id || (touch ? this.roles[free[0]]?.touch || 'touchS' : 'keysL')); } for (const [id, m] of this.members) if (Net.mine(id)) m.ready = true; this.draw(); return; } const pad = Input.pads[0]?.id; if (pad && (!this.members.size || (this.members.size === 1 && [...this.members.keys()][0].startsWith('touch')))) this.drop(pad); if (!this.members.size) { const own = RESCUES[this.rescue].stage; this.join(touch ? own ? 'touchS' : 'touchP' : 'keysL', own && !this.prefs().keysL ? Object.keys(this.roles).find(r => this.roles[r].max > 1) : undefined); } const joining = this.playing; this.show(false); this.onGo(joining); },
  // newcomer: who is dropping in mid-rescue. Everyone already in it keeps their seat
  show(v, newcomer) { this.open = v; this.playing = !!(v && newcomer); $('crew').hidden = !v; document.body.classList.toggle('crewing', v); if (v) { for (const [id, m] of this.members) { m.kept = this.playing && id !== newcomer; m.ready = m.kept; m.low = false; } this.draw(); if (Input.last !== 'pad') $('crewGo').focus({ preventScroll: true }); else Menu.clear(); } },
  badge(role, id = this.holder(role)) { const m = id && this.members.get(id); if (!m) return null; const b = el('span', 'chip', 'P' + (m.n + 1)); b.style.background = COLORS[m.n]; return b; },
  draw() {
    if (!this.open) return; const box = $('roles'); box.classList.toggle('two', Object.values(this.roles).every(r => r.body) && Object.keys(this.roles).length < 3); const had = box.contains(document.activeElement) ? document.activeElement.dataset.role : null; box.replaceChildren();
    for (const [k, r] of Object.entries(this.roles)) {
      const ids = this.holders(k), id = ids[0], m = id && this.members.get(id), b = el('button', 'role' + (m ? ' held' : '') + (m && ids.every(i => this.members.get(i).ready) ? ids.every(i => this.members.get(i).kept) ? ' kept' : ' ready' : '')); b.dataset.role = k; if (m) b.style.setProperty('--p', COLORS[m.n]);
      const who = el('span', 'who'); if (m) for (const i of ids) { const e = el('span', 'one'); e.append(this.badge(k, i), el('span', '', this.members.get(i).ready && !this.members.get(i).kept ? 'Ready' : Input.short(i))); who.append(e); } else if (r.ai) { who.append(el('span', 'chip', 'AI')); }
      b.append(el('b', '', r.many || r.name), who); if (r.body) b.append(el('span', 'places', `${ids.length}/${r.max || 1}`)); b.onclick = e => { this.tap(k, e.pointerType === 'touch'); document.querySelector(`[data-role=${k}]`)?.focus(); }; box.append(b);
    }
    if (had) box.querySelector(`[data-role=${had}]`)?.focus();
    const touch = document.body.classList.contains('touch') && !Input.pads.length, n = this.members.size;
    const loc = [...this.members.keys()].some(Net.mine); $('crewP').textContent = Net.guest && loc && [...this.members].every(([id, m]) => !Net.mine(id) || m.ready) ? 'Waiting for the host' : Input.blocked && !Input.pads.length && !touch ? 'Controllers blocked by this browser. Space or L to join' : touch ? 'Controller: press any button' : loc ? '' : 'A to join. Keyboard: Space or L';
    $('crewGo').textContent = Net.guest ? 'Ready' : this.playing ? 'Join' : 'Start';
  }
};
}
