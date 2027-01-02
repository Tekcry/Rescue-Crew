// How a rescue went: what happened to each of the crew, stars out of five, the best on this device, and the page that says so.
// It only reads the rescue, after each step, and changes nothing in it. Every computer in an online game takes the same steps, so all of them come to the same result.
(function () {
const FINE = 0, HURT = 1, LOST = 2;
// ---------- What happens to the crew ----------
// Lost: dead at any time, even if somebody took their place half a minute later. A relief is a new start in the same place: the one before stays lost, and whoever stands in the crew's places at the end is counted as they are: of a crew of two with one dead and replaced, two are unharmed and one is lost. For the stars the crew is still as many as set out, so a death costs the same with a relief or without.
// A relief is seen either way it can be built: the same body alive again, or a new body in the list in place of the dead one. Brought back in the same body at sea, the marks of the one before (fade, cook, shockT, down) have to be cleared, or the relief reads as hurt. Hurt: the fire and the space station keep a wound.
// The sea rescues keep none, so there it is: worn out in the water, strength burnt away, a shock from the live wire, or flat under a falling plate (two seconds down; nothing else takes that long). A stumble is not a wound.
const PLATE = 1.95, harm = (d, staged) => { const o = d.own; if (staged) return o.mode === 'dead' ? LOST : o.mode === 'down' || o.wound > 0 ? HURT : FINE; return d.mode === 'dead' ? LOST : typeof o.fade === 'number' || o.cook > 0 || d.shockT > 0 || d.down > PLATE ? HURT : FINE; };
class Log {
  constructor(s) { this.s = s; this.worst = new Map(); this.gone = new Map(); this.dead = 0; this.seats = 0; this.end = null; this.painted = !s.staged && !s.flyer; /* the AI pilot has no body of its own among the swimmers, but is one of the crew */ this.pilot = FINE; }
  note() {
    const s = this.s; if (this.end) return; const crew = s.staged ? s.crew : s.swimmers; if (!this.seats) this.seats = crew.length + (this.painted ? 1 : 0); for (const d of crew) { const h = harm(d, s.staged), was = this.gone.get(d); if (h === LOST && !was) this.dead++; this.gone.set(d, h === LOST); this.worst.set(d, h === LOST ? LOST : Math.max(was ? FINE : this.worst.get(d) || FINE, h)); /* alive again: somebody new */ }
    if (this.painted && s.downT !== null && !s.flyer && !this.wreck) this.pilot = LOST; this.wreck = !s.staged && s.downT !== null; /* whoever flew it when it went down, not whoever takes the seat afterwards */
    if (!s.over) return; if (s.over === 'left') for (const d of crew) if (d.own.mode === 'down' && !d.z.afloat) { this.worst.set(d, LOST); this.dead++; } /* the ship has gone without them */
    const l = [...crew.map(d => this.worst.get(d)), ...(this.painted ? [this.pilot] : [])], n = k => l.filter(v => v === k).length; /* those alive in the crew's places now, and everyone who died on the way */ this.end = { saved: s.saved, of: s.people.length, fine: n(FINE), hurt: n(HURT), lost: this.dead + (this.pilot === LOST ? 1 : 0), crew: this.seats, t: s.t, ...(s.ending ? Rescue.Ending.card(s) : {}) };
  }
}
const logs = new WeakMap();
// ---------- The sums ----------
// Everybody saved is worth 80 and a crew who are all still alive 20: a hundred for both, however long it took and whoever came back hurt.
// Short of that each person is worth an equal part of the 80, and the crew only move a run about inside the first half of the next person's part:
// so nothing done for the crew is ever worth as much as one more person. The time only decides between runs that are otherwise the same.
function rate(r) {
  const crew = r.crew || r.fine + r.hurt + r.lost, c = crew ? Math.max(0, 1 - r.lost / crew) : 1, /* crew: how many set out. A relief adds nobody to it, so a death costs the same with one or without */ all = r.saved >= r.of, percent = Math.floor(all ? 80 + 20 * c : r.saved ? 80 * (r.saved + c / 2) / r.of : 0);
  return { percent, stars: percent ? Math.max(1, Math.floor(percent / 20)) : 0 };
}
const better = (a, b) => !b || (a.percent - b.percent || Math.floor(b.t) - Math.floor(a.t)) > 0;
// ---------- The best on this device ----------
const KEY = 'results', kept = {}, sound = b => !!b && typeof b === 'object' && ['stars', 'percent', 't'].every(k => Number.isFinite(b[k]) && b[k] >= 0) && b.stars <= 5 && b.percent <= 100; // kept: for as long as the page is open, where the browser keeps nothing
function best(store, key) { let b = null; try { b = store.get(KEY, {})?.[key]; } catch {} b = sound(b) ? b : null; const k = kept[key]; return k && better(k, b) ? k : b; }
// Is this one better than any before? If so it is kept
function keep(store, key, r) {
  const old = best(store, key), won = r.stars > 0 && better(r, old); if (!won) return { best: old, won };
  const b = kept[key] = { stars: r.stars, percent: r.percent, t: r.t }; try { const l = store.get(KEY, {}); store.set(KEY, { ...(l && typeof l === 'object' && !Array.isArray(l) ? l : {}), [key]: b }); } catch {} return { best: b, won };
}
// ---------- The page ----------
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>';
function stars(n) { const e = document.createElement('span'); e.className = 'stars'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n} out of 5 stars`); e.innerHTML = STAR.repeat(5); [...e.children].forEach((s, i) => s.classList.toggle('on', i < n)); return e; }
function show(head, r, name, b) {
  let l = document.getElementById('endL'); if (!l) { l = document.createElement('dl'); l.id = 'endL'; head.after(l); } head.replaceChildren(stars(r.stars)); const p = document.createElement('p'), n = document.createElement('b'); n.textContent = r.percent + '%'; p.textContent = name; head.append(n, p);
  const row = (k, ...v) => { const w = document.createElement('div'), a = document.createElement('dt'), c = document.createElement('dd'); a.textContent = k; c.append(...v.map(x => { if (typeof x !== 'string') return x; const s = document.createElement('span'); s.textContent = x; return s; })); /* each in a box of its own, so that there is a gap between them */ w.append(a, c); return w; };
  l.replaceChildren(row('Saved', `${r.saved} of ${r.of}`), row('Crew', [[r.fine, 'unharmed'], [r.hurt, 'hurt'], [r.lost, 'lost']].filter(([n], i) => n || !i).map(([n, w]) => `${n} ${w}`).join(', ')), row('Time', clock(r.t))); if (r.why) l.prepend(row('Ending', r.why)); if (r.together) l.append(row('Together', `${r.together} brought in by two`));
  if (b.best) { const w = row(b.won ? 'New best' : 'Best', stars(b.best.stars), `${b.best.percent}%`, clock(b.best.t)); w.className = b.won ? 'won' : ''; l.append(w); }
}
globalThis.Result = {
  rate, better, best, keep, clock,
  watch(s) { if (logs.has(s) || s.demo) return; const g = new Log(s), step = s.step; logs.set(s, g); s.step = function (i) { const v = step.call(this, i); g.note(); return v; }; },
  of(s) { const g = logs.get(s), r = g && g.end; return r ? { ...r, ...rate(r) } : null; },
  finish(head, s, store, key, name) { const r = this.of(s); if (r) show(head, r, name, keep(store, key, r)); return r; }
};
})();
