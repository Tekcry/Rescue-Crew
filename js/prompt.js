// Buttons on things. Whatever a player can use right now carries a small badge with the button for their own controller, keyboard or screen.
// Things a step further off show a dot. What the hands can do appears along the bottom for a few seconds when it changes.
(function () {
const PAD = { act: 'A', lift: 'X', swap: 'Y', mode: 'B', use: 'RT', low: 'LT', left: 'LT', spray: 'RB', out: 'RT', in: 'LT', order: 'LB', order2: 'D-pad right', reel: 'D-pad', fix: 'RB', haul: 'Y' }, SONY = { A: '✕', B: '○', X: '□', Y: '△', RT: 'R2', LT: 'L2', RB: 'R1', LB: 'L1' };
const KEYS = { keysL: { act: 'Space', lift: 'X', swap: 'R', mode: 'F', use: 'E', low: 'Q', left: 'Q', spray: 'E', out: 'R', in: 'F', order: 'V', order2: 'V', reel: 'T / G', fix: 'R', haul: 'B' }, keysR: { act: 'L', lift: 'J', swap: 'I', mode: 'K', use: 'O', low: 'U', left: 'U', spray: 'O', out: 'I', in: 'K', order: '/', order2: '/', reel: 'Y / H', fix: 'I', haul: 'N' } };
const TOUCH = { act: 'touchS act', lift: 'touchS clip', swap: 'touchS flare', mode: 'touchS float', use: 'touchS handR 1', left: 'touchS handL 1', fix: 'touchS use 1', haul: 'touchS top 1' }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const box = document.createElement('div'); box.id = 'asks'; box.setAttribute('aria-hidden', 'true'); document.getElementById('play').append(box);
const pool = [], strips = {}, used = []; let n = 0; const base = new Map();
const cap = (id, key) => { if (!key) return null; if (id.startsWith('pad')) { const k = PAD[key], p = Input.pads.find(p => p.id === id); return [p && p.sony && SONY[k] || k, 'c' + k.split(' ')[0]]; } return [KEYS[id] ? KEYS[id][key] : '', 'key']; };
const node = i => { let e = pool[i]; if (!e) { e = pool[i] = document.createElement('div'); e.b = document.createElement('b'); e.s = document.createElement('span'); e.append(e.b, e.s); box.append(e); } return e; };
const put = (cls, x, y, k, label) => { const e = node(n++); if (cls === 'dot' && e.bar) { e.bar = ''; e.style.background = e.style.borderRadius = e.style.padding = ''; } if (e.className !== cls) e.className = cls; const [t, c] = k || ['', '']; if (e.b.textContent !== t) e.b.textContent = t; if (e.b.className !== c) e.b.className = c; if (e.s.textContent !== label) e.s.textContent = label; e.style.display = ''; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; };
const Ask = globalThis.Ask = {
  begin() { n = 0; used.length = 0; },
  // asks: what sim.asks() returned. r: the player's part of the screen in pixels. see(point): where it is on screen, 0 to 1, or null when behind the camera
  show(id, asks, r, see) {
    if (Orders.open(id)) return; // the order wheel is in the way
    const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1, touch = id.startsWith('touch'), dy = 29 * z;
    for (const d of asks.dots) { const q = see(d); if (q && q[0] > .03 && q[0] < .97 && q[1] > .05 && q[1] < .95) put('dot', r.x + q[0] * r.w, r.y + q[1] * r.h, null, ''); }
    // players side by side with the same choice share one label
    for (const a of asks.l) { let q = see(a.at); if (!q) q = [.5, .8]; let x = r.x + clamp(q[0], .14, .86) * r.w, y = r.y + clamp(q[1], .12, .84) * r.h; const glyph = a.label + (touch ? '' : cap(id, a.key)?.[0]); if (!a.done && used.some(u => u[2] === glyph && (a.label === 'Throw ring' ? Math.abs(u[0] - x) < r.w : Math.hypot(u[0] - x, u[3] - y) < 60 * z))) continue; const y0 = y; const bar = a.done === undefined ? '' : `linear-gradient(90deg,#ffd21f66 ${a.done * 100 | 0}%,#0c161fcc 0)`; while (used.some(u => Math.abs(u[1] - y) < dy && Math.abs(u[0] - x) < 170 * z)) y -= dy; used.push([x, y, glyph, y0]); if (touch) { put(a.key ? 'ask tap' : 'ask', x, y, null, a.label); if (a.key) this.tap(a.key, a.label); } else put('ask', x, y, cap(id, a.key), a.label); const e = pool[n - 1]; if (e.bar !== bar) { e.bar = bar; e.style.background = bar; e.style.borderRadius = bar ? '10px' : ''; e.style.padding = bar && !touch ? '5px 9px' : ''; } }
  },
  hands(id, list, r, t) {
    if (id.startsWith('touch')) { for (const [k, l] of list) this.tap(k, l); return; } const key = list.map(l => l.join()).join('|'), s = strips[id] || (strips[id] = { key: '', t: 0 }); if (s.key !== key) { s.key = key; s.t = t; } const e = s.e || (s.e = document.createElement('div')); if (!e.parentNode) box.append(e); e.className = 'strip'; const on = list.length && t - s.t < 7 && t >= s.t; if (s.on !== on) { s.on = on; e.style.opacity = on ? 1 : 0; }
    if (on) { const h = id + key; if (s.made !== h) { s.made = h; e.replaceChildren(...list.map(([k, l]) => { const d = document.createElement('i'), b = document.createElement('b'), [c, g] = cap(id, k); b.textContent = c; b.className = g; d.append(b, l); return d; })); } e.style.transform = `translate(${r.x + r.w / 2}px,${r.y + r.h - 16}px) translate(-50%,-100%)`; } s.seen = true;
  },
  // Touch buttons change their own names
  tap(k, label) { if (!TOUCH[k]) return; const e = document.querySelector(`.fire .fireB [data-b^="${TOUCH[k]}"],.space .spaceB [data-b^="${TOUCH[k]}"]`); if (!e) return; if (!base.has(e)) base.set(e, e.textContent); if (e.textContent !== label) this.name(e, label); e.told = true; },
  name(e, text) { e.textContent = text; e.classList.toggle('long', text.length > 8); },
  end() { for (let i = n; i < pool.length; i++) pool[i].style.display = 'none'; for (const k in strips) { const s = strips[k]; if (!s.seen && s.e) { s.e.style.opacity = 0; s.on = false; s.key = ''; } s.seen = false; } for (const [e, t] of base) { if (!e.told && e.textContent !== t) Ask.name(e, t); e.told = false; } },
  clear() { this.begin(); this.end(); }
};
})();
