// Stands in for an empty seat. With people playing it keeps to simple things and does as it is told: the engineer minds the hatches, the spacewalker minds the lines at the airlock.
// With nobody playing at all the two of them do the whole job. Everything it remembers is its own: it may only press buttons, never touch the rescue.
(function () {
const { MODS, HUB, LOCK, LAB, HAB, OUT, LX, RING, SIDES, THIN } = Space, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), REST = { L: true, R: true, rail: true };
class SpaceMate {
  constructor(i) { this.i = i; this.nav = {}; this.led = false; this.order = null; this.note = null; this.n = 0; this.t = 0; this.did = {}; }
  tell(o) { this.order = o; this.step = 0; this.t0 = this.t; }
  done(text) { this.order = null; if (text) this.note = { text }; }
  think(s) {
    const d = this.d = s.crew[this.i], z = d.z; this.s = s; this.t = s.t; if (d.own.mode !== 'on' || s.over) return {}; const o = this.order ? this.obey(this.order) : this.led ? d.role === 'engineer' ? this.mind() : this.watch() : d.role === 'engineer' ? this.inside() : this.outside(); return o || REST;
  }
  // ---------- Things it can do. Each gives what to press this step ----------
  go(room, p, slow) { return this.s.steer(this.nav, this.d, room, p, slow); }
  tap(k, gap = .7) { if (this.t - (this.did[k] ?? -9) < gap) return false; this.did[k] = this.t; return true; }
  // Stands at the crank on this side of a hatch and works it
  crank(h, want) { const { s, d } = this, z = d.z, e = z.room === h.sides[0] ? 0 : z.room === h.sides[1] ? 1 : this.side(h), p = h.lev[e], n = Math.min(near(p, d.f.c), near(p, d.p.hd)); if (h.k === want) return null; if (h.sides[e] === z.room && n < (this.at === h ? 1.7 : 1.3)) { this.at = h; if (d.own.job && d.own.job.h === h && d.own.job.want !== want) return REST; return { use: true }; } this.at = null; const X = h.ax === 'x', u = e ? .6 : -.6; return this.go(h.sides[e], V(p.x + (X ? u : 0), p.y, p.z + (X ? 0 : u))); }
  side(h) { const r = this.s.st.route(this.d.z.room, h.a), q = this.s.st.route(this.d.z.room, h.b); return r.length <= q.length ? 0 : 1; }
  // Every hatch between here and a room has to be open, the nearest first
  open(room) { const { s, d } = this, S = s.st, w = S.route(d.z.room, room); for (let i = 1; i < w.length; i++) { const h = S.between(w[i - 1], w[i]); if (h.k < 1 && i === 1) return this.crank(h, 1); if (h.k < .95) return i > 1 ? this.go(w[i - 1], h.c) : this.crank(h, 1); } return null; }
  towing() { const { s, d } = this; for (const k of SIDES) if (d.z.g[k] && d.z.g[k].k === 'doll') return d.z.g[k].d; return d.z.clip && d.z.clip.d || null; }
  // Gets hold of somebody and fastens them on
  fetch(m) {
    const { s, d } = this, z = d.z, c = m.f.c; if (z.clip && z.clip.d === m) return null; if (this.towing() === m) return { ...REST, lift: this.tap('clip', 1) }; const n = near(c, d.p.hd); if (m.z.room !== z.room) { const o = this.open(m.z.room); if (o) return o; } if (n > 1.35 || near(c, d.f.c) > 1.7) { const o = this.go(m.z.room, c); this.reach = 0; return o; }
    const a = s.toward(z, V(c.x - d.p.hd.x, c.y - d.p.hd.y, c.z - d.p.hd.z)), k = z.g.L && z.g.L.k === 'rail' ? 'R' : 'L', turn = Math.abs(Math.atan2(Math.sin(a.yaw - z.yaw), Math.cos(a.yaw - z.yaw))) < .5; this.reach = (this.reach || 0) + 1; const other = k === 'R' ? 'L' : 'R'; return { [other]: !!z.g[other], [k]: turn && this.reach % 30 > 4, ...a };
  }
  // Brings whoever is in tow to the Hub, through whatever is shut
  bring() {
    const { s, d } = this, z = d.z, S = s.st; if (!z.clip && SIDES.some(k => z.g[k] && z.g[k].k === 'doll') && this.tap('clip', 1)) return { ...REST, lift: true }; /* fastened on: now both hands are free for the rails */ if (z.clip && SIDES.some(k => z.g[k] && z.g[k].k === 'doll')) return {}; if (z.room === HUB) return this.go(HUB, V(0, 0, 0)); if (z.room === OUT) { const o = this.go(LOCK, V(LX, 0, 4.4)); return near(d.f.c, V(LX, 0, 8)) > 6 && !s.fixed(d) ? { ...o, reel: true } : o; }
    if (z.room === LOCK) { const m = this.towing(), q = S.hatches[1], n = S.hatches[0]; if (q.k > 0) { if (m && m.f.c.z > 6.5) return this.go(LOCK, V(LX, 0, 3.6)); return this.crank(q, 0); } if (n.k < 1) return this.crank(n, 1); } return this.open(HUB) || this.go(HUB, V(0, 0, 0));
  }
  // ---------- On its own ----------
  outside() {
    const { s, d } = this, z = d.z, S = s.st, o = d.own, m = this.towing(), h = S.holes.find(h => h.open && h.m === LAB), adrift = s.people.find(p => p.plight === 'drift' && p.state === 'drift' && !s.holder(p)); if (m && (m.own || m.state !== 'lost' && m.state !== 'safe')) return this.bring();
    if (h && (o.plate || h.patch > 0 || s.plates.some(q => q.at === 'rack'))) { // the leak first
      if (!o.plate && !h.patch) { const q = s.plates.find(q => q.at === 'rack'); if (z.room !== LOCK) return this.bringSelf(LOCK); if (near(q.p, d.p.hd) < 1.4) return { ...REST, lift: this.tap('plate') }; return this.go(LOCK, V(q.p.x + .9, q.p.y, q.p.z)); }
      if (z.room !== OUT) return S.hatches[1].k < 1 ? this.crank(S.hatches[1], 1) : this.go(OUT, h.out); const l = S.loops[1]; if (z.loop) return { use: true, ...s.toward(z, V(h.out.x - d.p.hd.x, h.out.y - d.p.hd.y, h.out.z - d.p.hd.z)) }; if (s.loopBy(d) === l) return { ...REST, lift: this.tap('loop') }; const g = this.go(OUT, V(h.x + .7, -.5, h.out.z + .6)); return g;
    } if (z.loop) return { lift: this.tap('loop') };
    if (adrift) return this.after(adrift); if (z.room === OUT) return this.go(LOCK, V(LX, 0, 5)); const w = this.waiting(p => p.z.room === LAB || p.z.room === HAB); if (w && S.p[LAB] > THIN) return this.fetch(w); if (z.room === LOCK && S.hatches[1].k > 0 && S.hatches[0].k < .05) return this.crank(S.hatches[1], 0); return REST;
  }
  bringSelf(room) { const S = this.s.st; return this.open(room) || this.go(room, V(LX, 0, 4)); void S; }
  // Somebody drifting away: climb to wherever is nearest to where they will be, jump so as to meet them, take hold, and be reeled in
  after(m) {
    const { s, d } = this, z = d.z, S = s.st, c = m.f.c; if (z.room !== OUT) return S.hatches[1].k < 1 ? this.crank(S.hatches[1], 1) : this.go(OUT, V(LX, 3, 1)); const n = near(c, d.p.hd); if (s.fixed(d)) {
      const from = this.spot || (this.spot = V(LX, Math.min(13, Math.max(7, c.y - 1)), 1)); if (this.jump === undefined || this.t - this.jump > 60) { if (near(from, d.p.hd) > 1.5) { this.aim = 0; return this.go(OUT, from); } } else if (this.t - this.jump > 3) { this.spot = null; this.jump = undefined; }
      const v = 1.9, t = n / v, at = V(c.x + m.f.v.x * t, c.y + m.f.v.y * t, c.z + m.f.v.z * t), a = s.toward(z, V(at.x - d.p.hd.x, at.y - d.p.hd.y, at.z - d.p.hd.z)); this.aim = (this.aim || 0) + 1; if (this.aim < 25) return { ...REST, ...a }; if (this.aim < 25 + 60 * .56) return { ...REST, push: true, ...a }; this.jump = this.t; return a; }
    if (z.kick) return { yaw: z.yaw, pitch: z.pitch }; const a = s.toward(z, V(c.x - d.p.hd.x, c.y - d.p.hd.y, c.z - d.p.hd.z)); if (n < 1.5) { this.reach = (this.reach || 0) + 1; const h = this.reach % 30 > 3; return { ...a, L: h, R: h }; } if (n < 2.4 || this.lineNear(m)) return { ...a, L: true, R: true, reel: !!s.hauls(d) }; if (this.t - (this.jump ?? 0) > 22) return { ...REST, reel: true };
    const v = d.f.v.clone().sub(m.f.v), dir = V(c.x - d.f.c.x, c.y - d.f.c.y, c.z - d.f.c.z).normalize(), on = v.dot(dir), need = dir.clone().multiplyScalar(Math.max(1.1, on)).sub(v), miss = v.addScaledVector(dir, -on).length() * n / Math.max(.6, on); // the jets are for putting a jump right that is going to go wide
    if (d.own.jets >= 1 && (miss > .7 || on < .5) && need.length() > .25) { const b = s.toward(z, need), e = z.look.dot(need.normalize()); return { ...b, mode: e > .93 && this.tap('jet', .8) }; } return a;
  }
  lineNear(m) { const L = m.tail; if (!L) return false; for (const q of L.n) if (near(q, this.d.p.hd) < 1.4) return true; return false; }
  waiting(f) { const { s, d } = this; let b = null, bn = 1e9; for (const p of s.people) { if (p.state !== 'in' || p.plight === 'pinned' || s.holder(p) && s.holder(p) !== d || s.crew.some(c => c !== d && c.z.clip && c.z.clip.d === p) || !f(p) || !(p.out || p.plight === 'faint')) continue; const n = near(p.f.c, d.f.c); if (n < bn) { bn = n; b = p; } } return b; }
  inside() {
    const { s, d } = this, z = d.z, S = s.st, H = S.hatches, leak = S.leaking(LAB), m = this.towing(), labby = s.people.some(p => p.state === 'in' && p.z.room === LAB && (!p.out || s.holder(p))); if (m && m.state !== 'safe' && m.state !== 'lost') return this.bring();
    if (H[0].k < .05 && H[1].k === 0 && s.dolls.some(p => p !== d && p.z.room === LOCK && !p.gone && p.state !== 'safe') && z.room === HUB && !s.crew.some(c => c.own.job && c.own.job.h === H[0])) return this.crank(H[0], 1); // somebody is waiting in the airlock
    if (leak && S.p[HUB] > .8) { const w = this.waiting(p => p.z.room === LAB); if (w && H[2].k > .9) return this.fetch(w); } if (leak && S.p[HUB] < .66 && z.room === HUB && H[2].k > 0 && !(labby && S.p[HUB] > .5)) return this.crank(H[2], 0); if (z.room === LAB && leak && S.p[LAB] < .5) return this.go(HUB, V(2, 0, 0));
    if (leak) return z.room === HUB ? this.go(HUB, V(3.4, -.3, -.8)) : this.go(HUB, V(2, 0, 0)); if (H[2].k < 1) return S.p[LAB] > .5 || H[2].valve ? this.crank(H[2], 1) : REST; const far = s.people.some(p => p.state === 'in' && p.z.room === HAB); if (far && H[3].k < 1) return z.room === LAB || z.room === HUB ? z.room === HUB ? this.go(LAB, V(15.5, 0, 0)) : this.crank(H[3], 1) : null;
    const w = this.waiting(() => true); if (w) return this.fetch(w); const p = s.people.find(p => p.state === 'in' && p.plight === 'pinned'); if (p) return this.unpin(p); return z.room === HUB ? REST : this.go(HUB, V(1, 0, 0));
  }
  // Takes hold of the rack and hauls it back until the cable goes
  unpin(p) { const { s, d } = this, z = d.z, b = p.behind; if (z.room !== HAB) return this.open(HAB) || this.go(HAB, b.p); const has = SIDES.find(k => z.g[k] && z.g[k].k === 'crate'); if (has) return { ...this.go(HAB, V(21, 0, 0)), [has]: true }; const n = near(b.p, d.p.hd); if (n > 1.5) return this.go(HAB, V(b.p.x - .9, b.p.y, b.p.z)); this.reach = (this.reach || 0) + 1; return { L: !!z.g.L, R: this.reach % 40 > 5, ...s.toward(z, V(b.p.x - d.p.hd.x, b.p.y - d.p.hd.y, b.p.z - d.p.hd.z)) }; }
  // ---------- With people playing ----------
  // The engineer: opens up for anybody who is waiting at a hatch, and saves the Hub if nobody else does
  mind() {
    const { s, d } = this, z = d.z, S = s.st, H = S.hatches; if (this.towing()) return this.bring(); if (z.room !== HUB) return this.go(HUB, V(2.5, -.3, -.6)); if (H[0].k < .05 && H[1].k === 0 && s.dolls.some(p => p !== d && p.z.room === LOCK && !p.gone) && !s.crew.some(c => c !== d && c.own.job && c.own.job.h === H[0])) return this.crank(H[0], 1);
    if (S.leaking(LAB) && S.p[HUB] < .6 && H[2].k > 0 && !s.dolls.some(p => p !== d && !p.gone && p.state !== 'lost' && p.z.room === LAB && p.f.c.x < 8.5 && !p.out)) return this.crank(H[2], 0); if (H[2].k < 1 && !S.leaking(LAB) && S.p[LAB] > .45 && s.dolls.some(p => p !== d && !p.gone && p.z.room === LAB)) return this.crank(H[2], 1); return this.go(HUB, V(3.4, -.3, -.8));
  }
  // The spacewalker: by the ring outside the door, and winds in anyone on a line who has gone limp
  watch() { const { s, d } = this, z = d.z; if (this.towing()) return this.bring(); const m = s.crew.find(c => c !== d && c.own.mode === 'down' && c.z.room === OUT); if (m) return this.wind(m); if (z.room === OUT) return this.go(OUT, V(LX + .9, .9, 8.3)); if (s.st.hatches[1].k > .9) return this.go(OUT, V(LX + .9, .9, 8.3)); return REST; }
  wind(m) { const { s, d } = this, L = m.line; if (near(m.f.c, d.f.c) < 2.2 || !L) return this.fetch(m); const g = s.hauls(d); if (g && g.line === L) return { ...REST, reel: true }; const q = L.n[2]; if (near(q, d.p.hd) > 1.2) return this.go(OUT, V(RING.x, RING.y - .4, RING.z + .5)); this.reach = (this.reach || 0) + 1; return { L: !!d.z.g.L, R: this.reach % 30 > 4, ...s.toward(d.z, V(q.x - d.p.hd.x, q.y - d.p.hd.y, q.z - d.p.hd.z)) }; }
  obey(o) {
    const { s, d } = this, z = d.z, S = s.st, by = s.crew[o.by]; switch (o.kind) {
      case 'wait': case 'stay': return this.towing() ? { ...REST } : REST;
      case 'follow': if (!by || by.own.mode === 'dead') return this.done(); if (by.z.room !== z.room) { const q = this.open(by.z.room); if (q) return q; } return near(by.f.c, d.f.c) > 2.4 ? this.go(by.z.room, by.f.c) : REST;
      case 'reel': { const m = by; if (!m || m.z.room !== OUT) return this.done('Not on a line'); return this.wind(m); }
      case 'shut': case 'open': { const h = S.hatches.find(h => h.id === o.hatch); if (!h) return this.done(); const r = this.crank(h, o.kind === 'open' ? 1 : 0); if (!r) return this.done(o.kind === 'open' ? 'It is open' : 'Shut'); return r; }
      case 'get': { const m = s.people[o.who]; if (!m || m.state === 'safe' || m.state === 'lost') { if (this.towing()) return this.bring(); return this.done(); } if (this.towing() === m && z.clip && z.clip.d === m || s.hauls(d) && this.towing()) return this.bring(); if (m.z.room === OUT) return d.suit ? this.after(m) : this.done('No suit'); if (m.plight === 'pinned') return this.unpin(m); return this.fetch(m); }
    } return this.done();
  }
}
globalThis.SpaceMate = SpaceMate; void MODS;
})();
