// How a rescue went: what happened to each of the crew, stars out of five, the best on this device, and the page that says so.
// It only reads the rescue, after each step, and changes nothing in it. Every computer in an online game takes the same steps, so all of them come to the same result.
(function () {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LONGEST = 1200 /* seconds: no rescue is meant to last longer */, FINE = 0, HURT = 1, LOST = 2;
// ---------- What happens to the crew ----------
// Lost: dead at any time, even if somebody took their place half a minute later. Hurt: the fire and the space station keep a wound.
// The sea rescues keep none, so there it is: worn out in the water, strength burnt away, a shock from the live wire, or flat under a falling plate (two seconds down; nothing else takes that long). A stumble is not a wound.
const PLATE = 1.95, harm = (d, staged) => { const o = d.own; if (staged) return o.mode === 'dead' ? LOST : o.mode === 'down' || o.wound > 0 ? HURT : FINE; return d.mode === 'dead' ? LOST : typeof o.fade === 'number' || o.cook > 0 || d.shockT > 0 || d.down > PLATE ? HURT : FINE; };
class Log {
  constructor(s) { this.s = s; this.worst = new Map(); this.end = null; this.painted = !s.staged && !s.flyer; /* the AI pilot has no body of its own among the swimmers, but is one of the crew */ this.pilot = FINE; }
  note() {
    const s = this.s; if (this.end) return; const crew = s.staged ? s.crew : s.swimmers; for (const d of crew) this.worst.set(d, Math.max(this.worst.get(d) || FINE, harm(d, s.staged)));
    if (this.painted && s.downT !== null && !s.flyer && !this.wreck) this.pilot = LOST; this.wreck = !s.staged && s.downT !== null; /* whoever flew it when it went down, not whoever takes the seat afterwards */
    if (!s.over) return; if (s.over === 'left') for (const d of crew) if (d.own.mode === 'down' && !d.z.afloat) this.worst.set(d, LOST); /* the ship has gone without them */
    const l = [...this.worst.values(), ...(this.painted ? [this.pilot] : [])], n = k => l.filter(v => v === k).length; this.end = { saved: s.saved, of: s.people.length, fine: n(FINE), hurt: n(HURT), lost: n(LOST), t: s.t };
  }
}
const logs = new WeakMap();
// ---------- The sums ----------
// Everybody saved is worth 70, the crew 20 and the time 10. Short of that each person is worth an equal part of the 70, and the crew and the time only move a run about inside the part of the next one:
// so nothing done for the clock or the crew is ever worth more than one more person. Time is judged against the longest a rescue may take.
function rate(r) {
  const crew = r.fine + r.hurt + r.lost, c = crew ? (r.fine + r.hurt / 2) / crew : 1, t = 1 - clamp(r.t / LONGEST, 0, 1), q = (2 * c + t) / 3, all = r.saved >= r.of, points = all ? 70 + 30 * q : 70 * (r.saved + q) / r.of;
  return { points, stars: all && !r.hurt && !r.lost ? 5 : !all && !r.saved ? 0 : clamp(Math.floor(points / 20), 1, 4) };
}
const share = r => r.of ? r.saved / r.of : 1, better = (a, b) => !b || (a.stars - b.stars || share(a) - share(b) || Math.floor(b.t) - Math.floor(a.t)) > 0;
// ---------- The best on this device ----------
const KEY = 'results', kept = {}, sound = b => !!b && typeof b === 'object' && ['stars', 'saved', 'of', 't'].every(k => Number.isFinite(b[k]) && b[k] >= 0) && b.stars <= 5; // kept: for as long as the page is open, where the browser keeps nothing
function best(store, key) { let b = null; try { b = store.get(KEY, {})?.[key]; } catch {} b = sound(b) ? b : null; const k = kept[key]; return k && better(k, b) ? k : b; }
// Is this one better than any before? If so it is kept
function keep(store, key, r) {
  const old = best(store, key), won = r.stars > 0 && better(r, old); if (!won) return { best: old, won };
  const b = kept[key] = { stars: r.stars, saved: r.saved, of: r.of, t: r.t }; try { const l = store.get(KEY, {}); store.set(KEY, { ...(l && typeof l === 'object' && !Array.isArray(l) ? l : {}), [key]: b }); } catch {} return { best: b, won };
}
// ---------- The page ----------
const clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, STAR = '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg>';
function stars(n) { const e = document.createElement('span'); e.className = 'stars'; e.setAttribute('role', 'img'); e.setAttribute('aria-label', `${n} out of 5 stars`); e.innerHTML = STAR.repeat(5); [...e.children].forEach((s, i) => s.classList.toggle('on', i < n)); return e; }
function show(head, r, name, b) {
  let l = document.getElementById('endL'); if (!l) { l = document.createElement('dl'); l.id = 'endL'; head.after(l); } head.replaceChildren(stars(r.stars)); const p = document.createElement('p'); p.textContent = name; head.append(p);
  const row = (k, ...v) => { const w = document.createElement('div'), a = document.createElement('dt'), c = document.createElement('dd'); a.textContent = k; c.append(...v); w.append(a, c); return w; };
  l.replaceChildren(row('Saved', `${r.saved} of ${r.of}`), row('Crew', [[r.fine, 'unharmed'], [r.hurt, 'hurt'], [r.lost, 'lost']].filter(([n], i) => n || !i).map(([n, w]) => `${n} ${w}`).join(', ')), row('Time', clock(r.t)));
  if (b.best) { const w = row(b.won ? 'New best' : 'Best', stars(b.best.stars), clock(b.best.t)); w.className = b.won ? 'won' : ''; l.append(w); }
}
globalThis.Result = {
  rate, better, best, keep, clock,
  watch(s) { if (logs.has(s) || s.demo) return; const g = new Log(s), step = s.step; logs.set(s, g); s.step = function (i) { const v = step.call(this, i); g.note(); return v; }; },
  of(s) { const g = logs.get(s), r = g && g.end; return r ? { ...r, ...rate(r) } : null; },
  finish(head, s, store, key, name) { const r = this.of(s); if (r) show(head, r, name, keep(store, key, r)); return r; }
};
})();
