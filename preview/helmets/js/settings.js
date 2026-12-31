// The settings panel: a page for sound, one for controls and one for the display.
// The rows are the same left-and-right rows as the main menu's (ROWS in js/main.js).
{
const $ = i => document.getElementById(i);
const Settings = globalThis.Settings = {
  open: false, from: '', tab: 0, alive: null, was: {},
  get pages() { return [...document.querySelectorAll('#set .page')].filter(p => [...p.children].some(e => !e.hidden)); }, // a page with nothing to offer here is left out
  show(from, alive) { this.from = from; this.alive = alive; this.open = true; this.tab = 0; $(from).hidden = true; $('set').hidden = false; this.arm(); this.draw(); this.first(); },
  arm() { for (const p of Input.pads) this.was[p.id] = [p.b(4) > .5, p.b(5) > .5]; },
  first() { const e = Menu.buttons(this.pages[this.tab])[0]; if (Input.last === 'pad') Menu.focus(e); else e?.focus({ preventScroll: true }); },
  // Put away without going back anywhere: the rescue is running again, or the game needs the screen
  shut() { if (!this.open) return; this.open = false; $('bounds').hidden = true; if ($('set').contains(document.activeElement)) document.activeElement.blur(); $('set').hidden = true; if (Menu.sel && $('set').contains(Menu.sel)) Menu.clear(); if (this.from === 'title') $('title').hidden = false; },
  close() { if (!this.open) return; const from = this.from, b = $(from === 'title' ? 'setT' : 'setP'); this.shut(); $(from).hidden = false; if (Input.last === 'pad') Menu.focus(b); else b.focus({ preventScroll: true }); },
  pick(n) { const c = this.pages.length; this.tab = (n + c) % c; this.draw(); this.first(); },
  tick() { if (!this.open) return; if (this.alive && !this.alive()) return this.shut(); if (Keys.open) return this.arm(); for (const p of Input.pads) { const w = this.was[p.id] || [true, true], now = [p.b(4) > .5, p.b(5) > .5]; if (now[0] && !w[0]) this.pick(this.tab - 1); if (now[1] && !w[1]) this.pick(this.tab + 1); this.was[p.id] = now; } },
  draw() { const l = this.pages; $('bounds').hidden = !this.open || l[this.tab]?.dataset.name !== 'Display'; /* what the margins do, as they are set */ document.querySelectorAll('#set .page').forEach(p => p.hidden = p !== l[this.tab]); $('setTabs').replaceChildren(...l.map((p, i) => { const b = document.createElement('button'); b.className = 'tab'; b.textContent = p.dataset.name; b.setAttribute('aria-pressed', i === this.tab); b.onclick = () => this.pick(i); return b; })); }
};
}
