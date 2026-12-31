// Menu movement: up, down, left and right go to the button that is actually there. No button that way means no move.
{
let column = null; // the sideways spot you were on, kept while moving up and down past full-width buttons
const mid = r => r.left + r.width / 2;
globalThis.Menu = {
  // The element in direction k from `from`, or null
  next(from, all, k) {
    const c = from.getBoundingClientRect(), l = all.filter(e => e !== from).map(e => ({ e, r: e.getBoundingClientRect() }));
    if (k === 'left' || k === 'right') {
      const s = k === 'right' ? 1 : -1, row = l.filter(({ r }) => Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) > Math.min(r.height, c.height) * .5 && s * (mid(r) - mid(c)) > 1);
      row.sort((a, b) => s * (mid(a.r) - mid(b.r))); if (row[0]) column = mid(row[0].r); return row[0]?.e || null;
    }
    const s = k === 'down' ? 1 : -1, gap = r => s > 0 ? r.top - c.bottom : c.top - r.bottom, on = l.filter(({ r }) => gap(r) > -4); if (!on.length) return null;
    const near = Math.min(...on.map(o => gap(o.r))), x = column !== null && column >= c.left && column <= c.right ? column : mid(c), off = r => Math.max(r.left - x, x - r.right, 0) * 1e3 + Math.abs(mid(r) - x);
    column = x; return on.filter(o => gap(o.r) < near + 12).sort((a, b) => off(a.r) - off(b.r))[0].e;
  },
  buttons: box => [...box.querySelectorAll('button,input,textarea')].filter(e => e.offsetParent && !e.disabled),
  // The highlight is drawn by the game (.sel), because some browsers do not show focus unless a keyboard moved it
  sel: null,
  at(list) { return list.includes(this.sel) ? this.sel : list.includes(document.activeElement) ? document.activeElement : null; },
  clear() { this.sel?.classList.remove('sel'); this.sel = null; document.activeElement?.blur?.(); },
  focus(e) { if (!e) return; this.sel?.classList.remove('sel'); this.sel = e; e.classList.add('sel'); e.focus({ focusVisible: true, preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); },
  move(box, k) { const b = this.buttons(box), at = this.at(b); this.focus(at ? this.next(at, b, k) : box.querySelector('.main:not([hidden])') || b[0]); }
};
addEventListener('pointerdown', () => { Menu.sel?.classList.remove('sel'); Menu.sel = null; }, true); // touch and mouse need no highlight
}
