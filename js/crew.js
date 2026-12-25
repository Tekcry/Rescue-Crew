// Crew: who is playing, which role they hold in this rescue, and the screen where they choose.
{
const $ = i => document.getElementById(i), COLORS = ['#ffd21f', '#5cc8ff', '#ff9fcb', '#9be564'], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
const Crew = globalThis.Crew = {
  rescue: 'storm', members: new Map(), away: {}, open: false, onGo: null, onBack: null, store: null,
  get roles() { return RESCUES[this.rescue].roles; },
  holder(role) { for (const [id, m] of this.members) if (m.role === role) return id; return null; },
  player(role) { const id = this.holder(role); return id && this.members.get(id); },
  // Roles are remembered separately for each rescue
  prefs() { return this.store.get('roles', {})[this.rescue] || {}; },
  save() { const all = this.store.get('roles', {}), p = all[this.rescue] || (all[this.rescue] = {}); for (const [id, m] of this.members) p[id] = m.role; this.store.set('roles', all); },
  can: (id, role) => id === 'touchP' ? role === 'pilot' : id === 'touchS' ? role === 'swimmer' : true,
  join(id, want) {
    if (this.members.has(id) || this.members.size >= 4) return; const free = Object.keys(this.roles).filter(r => !this.holder(r) && this.can(id, r)); if (!free.length) return;
    const pref = want || this.prefs()[id], used = [...this.members.values()].map(m => m.n); this.members.set(id, { role: free.includes(pref) ? pref : free[0], n: [0, 1, 2, 3].find(n => !used.includes(n)), ready: false }); this.save(); this.draw();
  },
  leave(id) { this.members.delete(id); this.draw(); },
  move(id, d) { const m = this.members.get(id), l = Object.keys(this.roles); let i = l.indexOf(m.role); for (let n = 0; n < l.length; n++) { i = (i + d + l.length) % l.length; if (!this.holder(l[i]) && this.can(id, l[i])) { m.role = l[i]; break; } } m.ready = false; this.save(); this.draw(); },
  gone(id) { const m = this.members.get(id); if (!m) return false; this.away[id] = m.role; this.members.delete(id); this.draw(); return true; },
  came(id) { if (this.away[id] && !this.holder(this.away[id])) this.join(id, this.away[id]); delete this.away[id]; this.draw(); },
  hit({ id, k }) {
    const m = this.members.get(id); k = k.replace('stick-', '');
    if (!m) { if (k === 'act' || k === 'menu') this.join(id); else if (k === 'back' && id.startsWith('pad')) this.onBack(); return; }
    if (k === 'left' || k === 'right') this.move(id, k === 'right' ? 1 : -1);
    else if (k === 'act') { m.ready = true; this.draw(); if ([...this.members.values()].every(m => m.ready)) this.go(); }
    else if (k === 'back') { if (m.ready) { m.ready = false; this.draw(); } else this.leave(id); }
    else if (k === 'menu') this.go();
  },
  // Clicking a role card hands it round the keyboard halves. Tapping it gives it to the touch screen.
  tap(role, touch) {
    const now = this.holder(role); if (now?.startsWith('pad')) return;
    if (touch) { const id = role === 'pilot' ? 'touchP' : role === 'swimmer' ? 'touchS' : null; if (!id) return; if (now) this.leave(now); if (now !== id) this.join(id, role); return; }
    const next = now === 'keysL' ? 'keysR' : now === 'keysR' ? null : 'keysL'; if (now) this.members.delete(now); if (next) { this.members.delete(next); this.join(next, role); } this.draw();
  },
  go(touch) { if (!this.members.size) { this.join(touch ? 'touchP' : 'keysL', touch ? 'pilot' : undefined); } this.show(false); this.onGo(); },
  show(v, playing) { this.open = v; if (v) this.playing = !!playing; $('crew').hidden = !v; document.body.classList.toggle('crewing', v); if (v) { for (const m of this.members.values()) m.ready = false; this.draw(); $('crewGo').focus({ preventScroll: true }); } },
  badge(role) { const m = this.player(role); if (!m) return null; const b = el('span', 'chip', 'P' + (m.n + 1)); b.style.background = COLORS[m.n]; return b; },
  draw() {
    if (!this.open) return; const box = $('roles'), had = box.contains(document.activeElement) ? document.activeElement.dataset.role : null; box.replaceChildren();
    for (const [k, r] of Object.entries(this.roles)) {
      const id = this.holder(k), m = id && this.members.get(id), b = el('button', 'role' + (m ? ' held' : '') + (m?.ready ? ' ready' : '')); b.dataset.role = k; if (m) b.style.setProperty('--p', COLORS[m.n]);
      const who = el('span', 'who'); if (m) who.append(this.badge(k), el('span', '', m.ready ? 'Ready' : Input.name(id))); else who.textContent = r.empty;
      b.append(el('b', '', r.name), who, ...(this.help ? [el('span', 'job', r.help[id ? Input.kind(id) : 'pad'])] : [])); b.onclick = e => { this.tap(k, e.pointerType === 'touch'); document.querySelector(`[data-role=${k}]`)?.focus(); }; box.append(b);
    }
    if (had) box.querySelector(`[data-role=${had}]`)?.focus();
    const touch = document.body.classList.contains('touch') && !Input.pads.length, n = this.members.size;
    $('crewP').textContent = touch ? 'Tap Pilot or Swimmer to take it. Tap both for two players. AI fills the other.' : n ? 'Left or right changes role. Press A again when ready.' : 'Press A on each controller to join.';
    $('crewK').textContent = touch ? '' : 'Keyboard: Space joins on W A S D, L joins on the arrows. AI covers an empty pilot or swimmer.';
    $('crewB').textContent = Input.blocked && !Input.pads.length ? 'This browser blocks controllers on this page. Try Chrome or Edge.' : '';
    $('crewHelp').setAttribute('aria-pressed', !!this.help); $('crewGo').textContent = this.playing ? 'Back to it' : 'Start rescue';
  }
};
}
