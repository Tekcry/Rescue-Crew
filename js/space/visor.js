// What the helmet's glass shows its wearer, and the canopy and the cameras of the ship theirs: a mark on everything that has been found and needs doing, and, while it is in another room, on the next door on the way there.
// One mark is bright, the next sensible thing for this person as things stand; the rest are faint. Drawing only: it reads the rescue and changes nothing.
(function () {
const { MODS, OUT, BOAT, PLAN, SHIP, SPOTS, PILOT, TUNNEL } = Space, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ICON = {
  hole: '<path d="M12 2l2.2 5.4L20 5l-2.4 5.8L23 13l-5.6 1.8L19 21l-5.4-3.4L10 23l-.8-6.4L3 18l3.6-4.6L1 10l6.2-.6L6 3l5 4.2z"/>', plate: '<path d="M4 4h16v16H4z M9 9h6v2H9z M9 13h6v2H9z" fill-rule="evenodd"/>', people: '<circle cx="12" cy="7" r="4.2"/><path d="M4 21c0-5 3.4-8 8-8s8 3 8 8z"/>',
  adrift: '<circle cx="12" cy="12" r="3.4"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5" stroke="currentColor" stroke-width="2.4" fill="none"/>', safe: '<path d="M12 2l10 9h-3v10h-5v-6h-4v6H5V11H2z"/>', port: '<path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 4a6 6 0 110 12 6 6 0 010-12z" fill-rule="evenodd"/><circle cx="12" cy="12" r="2.4"/>', shaft: '<path d="M7 2h10v4H7zM7 18h10v4H7zM9 8h6v2H9zM9 11h6v2H9zM9 14h6v2H9z"/>',
  welder: '<path d="M2 7h13l3 2v3h-6l-2 9H5l2-9H2z"/><path d="M18 10h4" stroke="currentColor" stroke-width="2"/>',
  tool: '<path d="M21 6a6 6 0 01-8 6L6 20a2.6 2.6 0 01-4-4l8-7a6 6 0 017-8l-3 4 3 3z"/>',
  // for the faults to come, each by its own mark: Space.SpaceSim.fault(kind, ...)
  cable: '<path d="M2 12h6l2-4 3 9 2-5h7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round"/>', wing: '<path d="M2 5h8v6H2zM14 5h8v6h-8zM2 13h8v6H2zM14 13h8v6h-8zM11 3h2v18h-2z"/>', pod: '<path d="M8 2h8v3H8zM6 7h12v11a4 4 0 01-4 4h-4a4 4 0 01-4-4z"/>', life: '<path d="M12 21C5 15 2 12 2 8a5 5 0 0110-1 5 5 0 0110 1c0 4-3 7-10 13z"/>', fire: '<path d="M13 2c1 4 6 6 6 12a7 7 0 01-14 0c0-3 2-5 3-7 1 2 2 2 2 2 1-2 2-4 3-7z"/>'
};
// Everything there is to do, the most pressing for this person first: { kind, label, room, p, rank, shut, dim }. shut: nobody can get there yet. dim: worth knowing, but not theirs to go to now. Only what the crew have found is here
const name = m => m === OUT ? 'Outside' : m === BOAT ? SHIP.name : (Visor.mods || MODS)[m].name;
function goals(s, d) {
  const S = s.st, z = d.z, B = s.ship, l = [], F = s.faults || [], known = f => f.found && !f.done, big = h => h.r >= .18, found = h => F.some(f => f.hole === h && known(f)), spot = SPOTS[d.own.spot], hands = ['L', 'R'].map(k => z.g[k] && z.g[k].d).filter(q => q && !q.own), add = (rank, kind, label, room, p, shut, dim) => l.push({ rank, kind, label, room, p, shut: !!shut, dim: !!dim });
  if (!B.held && (spot || z.afloat)) { // still in the ship: the port to join on to, the shaft when it is wanted, and what has been found so far
    const free = s.vacant(TUNNEL, d) && s.worth(TUNNEL), wanted = free && d.own.spot !== TUNNEL && (B.mode === 'soft' || B.far < 2 && s.crew.filter(m => m.own.mode === 'on' && m.own.spot !== PILOT).length === 0 || B.far < 6 && d.own.spot !== PILOT); if (wanted) add(0, 'shaft', 'Shaft', BOAT, B.at(SPOTS[TUNNEL].c, V()));
    if (spot && spot.role === 'pilot' || d.own.scope) add(1, 'port', 'Port', OUT, S.port.p, false, !spot || spot.role !== 'pilot'); for (const f of F) if (known(f)) add(f.kind === 'adrift' ? 3 : 4, f.kind, f.place, OUT, f.p(), false, true); return l.sort((a, b) => a.rank - b.rank);
  }
  if (hands.length) add(0, 'safe', name(PLAN.safe.room), PLAN.safe.room, s.berth(0));
  for (const h of S.holes) if (h.open && found(h)) { if (!big(h)) { add(1, 'hole', `Hole, ${name(h.m)}`, h.m, h.in); continue; }
    const iron = h.seam && !d.own.tool && (s.tools || []).filter(q => q.at === 'rack').sort((a, b) => near(a.p, z.c) - near(b.p, z.c))[0]; if (iron) { add(1, 'welder', 'Welder', iron.m, iron.p); add(4, 'hole', `Hole, ${name(h.m)}`, OUT, h.out); } else if (h.seam || d.own.plate) add(1, 'hole', `Hole, ${name(h.m)}`, OUT, h.out); else { const q = s.plates.filter(q => q.at === 'rack').sort((a, b) => near(a.p, z.c) - near(b.p, z.c))[0], other = s.crew.some(m => m !== d && m.own.plate); if (q && !other) add(2, 'plate', 'Plate', q.m, q.p); add(other ? 2 : 4, 'hole', `Hole, ${name(h.m)}`, OUT, h.out); } }
  if (!s.left.length && s.saved && !s.alive && z.room !== BOAT) add(3.4, 'safe', SHIP.name, BOAT, s.berth(0)); // everybody is aboard: go as soon as they like
  const by = new Map(); for (const p of s.people) { if (p.gone || p.state === 'safe' || p.state === 'lost' || p.z.by || !F.some(f => f.found && f.who && f.who.includes(p))) continue; if (p.plight === 'drift' || p.z.room === OUT) { add(z.room === OUT ? 3 : 3.7, 'adrift', 'Adrift', OUT, p.z.c); continue; } const m = p.z.room; if (m === PLAN.safe.room) continue; const g = by.get(m); if (!g) by.set(m, { n: 1, p: p.z.c, b: near(p.z.c, z.c) }); else { g.n++; const b = near(p.z.c, z.c); if (b < g.b) { g.b = b; g.p = p.z.c; } } }
  for (const [m, g] of by) { const way = S.route(m, PLAN.safe.room), shut = z.room !== m && way.some(r => r !== OUT && S.press(r) < Space.GOOD); add(shut ? 5 : 3.5, 'people', `${g.n} ${g.n === 1 ? 'person' : 'people'}, ${name(m)}`, m, g.p, shut); }
  for (const f of F) if (known(f) && f.job) { // the next step of it: the switch, the tool, or the place itself
    const q = f.job.next(d), k = q && (q.needs || q.room === OUT && !(f.job.mine && f.job.mine(d)) && f.job.tool), t = k && !s.has(d, k) && (s.tools || []).filter(q => q.at === 'rack' && q.kind === k).sort((a, b) => near(a.p, z.c) - near(b.p, z.c))[0]; if (!q) continue; if (t) { add(f.rank ?? 3, 'tool', k[0].toUpperCase() + k.slice(1), t.m, t.p); add(4, f.kind, f.place, q.room, q.p); } else add(f.rank ?? 3, f.kind, q.mark || (q.f.kind === 'panel' ? 'Switches' : f.place), q.room, q.p);
  } else if (known(f) && ICON[f.kind] && !['hole', 'people', 'adrift'].includes(f.kind)) add(f.rank ?? 3, f.kind, f.place, f.room ?? OUT, f.p()); // whatever else can go wrong brings its own place along
  return l.sort((a, b) => a.rank - b.rank);
}
// Where to go for it from here: the thing itself, or the next door: its lever while it is shut, the middle of it once it is open
const lead = (s, d, g) => { const S = s.st, z = d.z; if (g.room === z.room || !s.ship.held) return { key: '', p: g.p }; const way = S.route(z.room, g.room), h = way.length > 1 && S.between(z.room, way[1]); if (!h) return { key: '', p: g.p }; const e = z.room === h.sides[0] ? 0 : 1; return { key: h.id, p: h.k < .6 ? h.lev[e] : h.c }; };
const box = document.createElement('div'); box.id = 'vis'; box.setAttribute('aria-hidden', 'true'); document.getElementById('play').prepend(box); const pool = {}, v = V(), M = new THREE.Matrix4();
const Visor = globalThis.Visor = {
  goals, lead, ICON, now: 0, seen: new Set(),
  begin(t) { this.seen.clear(); this.now = t * 1000; },
  // i: whose glass. c: their camera. r: their part of the screen in pixels
  show(i, s, d, c, r, cam = {}) {
    if (d.own.mode !== 'on' || s.over || d.own.weld || d.own.glide || cam.scope && (cam.dock || cam.eye === 'dock') && s.dockT === undefined) return; const lens = !!cam.scope; /* through a camera the marks stand on what is in the picture, and none is bright */ const all = goals(s, d), by = new Map(); for (const g of all) { const w = lead(s, d, g), k = w.key || g.kind + (g.kind === 'people' ? g.room : all.filter(q => q.kind === g.kind).indexOf(g)), o = by.get(k); if (o) o.l.push(g); else by.set(k, { l: [g], w }); }
    const first = lens || !all[0] || all[0].dim ? null : all[0]; M.copy(c.matrixWorld).invert(); const e5 = c.projectionMatrix.elements;
    for (const [k, o] of by) {
      const g = o.l[0], main = g === first, id = i + k, T = pool[id] || (pool[id] = this.make()), fresh = this.now - T.t > 400 || this.now < T.t, dt = Math.min(.1, (this.now - T.t) / 1000); T.t = this.now; this.seen.add(id); const n = near(o.w.p, d.z.c), far = n + (o.w.key ? near(o.w.p, g.p) : 0);
      v.copy(o.w.p).applyMatrix4(M); let x = v.x * e5[0], y = v.y * e5[5], off = v.z > -.15; if (!off) { x /= -v.z; y /= -v.z; off = Math.abs(x) > .84 || Math.abs(y) > .74; } let a = 0; if (off) { const q = Math.hypot(x / .84, y / .74) || 1; a = Math.atan2(-y, x); x /= q; y /= q; if (v.z > -.15 && Math.abs(y) < .3 && q < .2) y = -.7; } /* out of sight: at the rim of the glass, pointing the way */
      const lift = parseFloat(document.documentElement.style.getPropertyValue('--z')) || 1, bx = View.inset(r), hold = (v, a, b) => off ? Math.max(a, Math.min(b, v)) : v, X = hold(r.x + (x * .5 + .5) * r.w, bx.x + 40 * lift, bx.x + bx.w - 40 * lift), Y = Math.max(r.y + 70 * lift, r.y + (.5 - y * .5) * r.h - (off ? 0 : (main ? 52 : 36) * lift)), /* it stands above the thing, whose own label is beside it */ j = fresh ? 1 : 1 - Math.exp(-(off || T.off ? 9 : 24) * dt); T.x += (X - T.x) * j; T.y += (Y - T.y) * j; if (fresh) { T.x = X; T.y = Y; T.a = 0; } T.off = off; if (off && (lens || g.dim)) { T.a *= .8; T.e.style.opacity = T.a.toFixed(2); continue; } const close = !off && !o.w.key && n < 2.4, want = g.shut ? .45 : main ? 1 : .7; T.a += ((close ? .0 : want) - T.a) * (1 - Math.exp(-6 * dt));
      const kinds = o.l.map(q => q.kind).filter((q, u, l) => l.indexOf(q) === u).slice(0, 3), html = kinds.map(q => `<svg viewBox="0 0 24 24" class="${q}">${ICON[q]}</svg>`).join(''), cls = 'vmark' + (main ? ' first' : '') + (off ? ' off' : '') + (g.shut ? ' shut' : ''); if (T.html !== html) { T.html = html; T.i.innerHTML = html; } if (T.cls !== cls) { T.cls = cls; T.e.className = cls; } const words = main ? `${g.label}  ${Math.round(far)} m` : ''; if (T.words !== words) { T.words = words; T.b.textContent = words; }
      T.e.style.opacity = T.a.toFixed(2); T.e.style.transform = `translate(${T.x.toFixed(1)}px,${T.y.toFixed(1)}px) translate(-50%,-50%)`; T.p.style.transform = `rotate(${a.toFixed(3)}rad)`;
    }
  },
  make() { const e = document.createElement('div'), p = document.createElement('u'), i = document.createElement('i'), b = document.createElement('b'); e.append(p, i, b); box.append(e); return { e, p, i, b, t: -1e9, x: 0, y: 0, a: 0 }; },
  end() { for (const k in pool) if (!this.seen.has(k)) { const T = pool[k]; if (T.t > 0) { T.t = -1e9; T.e.style.opacity = 0; } } }
};
})();
