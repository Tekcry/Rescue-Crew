// Stands in for an empty seat. With people playing it keeps to simple things: it goes where they go, brings back anyone of the crew who has passed out, and does as it is told.
// With nobody playing at all the two of them do the whole job. Everything it remembers is its own: it may only press buttons, never touch the rescue.
(function () {
const { HUB, LOCK, LAB, HAB, OUT, LX, DZ, SIDES, PLAN } = Space, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), REST = {};
class SpaceMate {
  constructor(i) { this.i = i; this.nav = {}; this.led = false; this.lead = 0; this.order = null; this.note = null; this.t = 0; }
  tell(o) { this.order = o; this.jump = undefined; }
  done(text) { this.order = null; if (text) this.note = { text }; }
  think(s) { const d = this.d = s.crew[this.i]; this.s = s; this.t = s.t; if (d.own.mode !== 'on' || s.over) return REST; return (this.order ? this.obey(this.order) : this.led ? this.beside() : this.alone()) || this.rest(); }

  // ---------- Things it can do. Each gives what to press this step ----------
  rest() { const m = this.towing(); return m ? { ...this.look(m.z.c), ...this.keep } : REST; }
  look(p) { const { s, d } = this, z = d.z, a = s.toward(z, V(p.x - z.c.x, p.y - z.c.y, p.z - z.c.z)), e = Math.atan2(Math.sin(a.yaw - z.yaw), Math.cos(a.yaw - z.yaw)), q = 1.2 / 60; return { yaw: z.yaw + Math.max(-q, Math.min(q, e)), pitch: z.pitch + Math.max(-q, Math.min(q, a.pitch - z.pitch)), off: Math.abs(e) }; }
  go(room, p, slow) { return { ...this.keep, ...this.s.steer(this.nav, this.d, room, p, slow) }; }
  // Goes up to a thing and holds Use on it until it is done
  use(ref, room, p, n) { const { s, d } = this, z = d.z, o = d.own, at = V(p.x + n.x * .85, p.y + n.y * .85, p.z + n.z * .85); if (o.job && o.job.ref === ref) return { ...this.keep, use: true, ...this.look(p) }; if (z.room !== room || near(z.c, p) > 1.35) return this.go(room, at); const l = this.look(p); if (o.job || o.spent || l.off > .5) return { ...this.keep, ...l }; const q = s.can(d).find(e => !e.dead); return q && q.ref === ref ? { ...this.keep, use: true, ...l } : near(z.c, at) > .15 ? this.go(room, at) : { ...this.keep, ...l }; }
  // Works the lever on this side of a hatch. Nothing back means it is as it should be
  crank(h, want) { const { s, d } = this, z = d.z, S = s.st, e = z.room === h.sides[0] ? 0 : z.room === h.sides[1] ? 1 : this.side(h), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); if (h.k === want) return null; const door = h.id === 'inner' || h.id === 'outer', other = door && S.hatches.find(q => q !== h && (q.id === 'inner' || q.id === 'outer')); /* not in the face of somebody on their way through the other door */ if (h.to === want || door && S.lock || z.room !== LOCK && other && other.k > 0 && s.crew.some(c => c !== d && c.own.mode === 'on' && c.z.room === LOCK && !c.z.by) || want && !S.free(h) || s.crew.some(c => c !== d && c.own.job && c.own.job.ref === h)) { const p = h.lev[e]; return near(z.c, p) > 2 ? this.go(h.sides[e], V(p.x + n.x, p.y, p.z + n.z)) : this.rest(); } return this.use(h, h.sides[e], h.lev[e], n); }
  side(h) { const r = this.s.st.route(this.d.z.room, h.a), q = this.s.st.route(this.d.z.room, h.b); return r.length <= q.length ? 0 : 1; }
  // On to a room, opening whatever is shut on the way. Nothing back means it is there
  to(room) { const { s, d } = this, S = s.st, r = d.z.room; if (r === room) return null; const w = S.route(r, room), h = S.between(r, w[1]); if (h.k < .95) return this.crank(h, 1); return this.go(room, room === OUT ? V(3, .1, 2.95) : room === LOCK ? V(LX, 0, DZ) : V(room === HUB ? 1 : room === LAB ? 9 : 21, 0, 0)); }
  towing() { const { d } = this; for (const k of SIDES) if (d.z.g[k] && d.z.g[k].k === 'doll') return d.z.g[k].d; return null; }
  get keep() { return this.towing() || this.s.hauls(this.d) ? { L: true } : {}; }
  // Takes hold of somebody
  fetch(m) { const { s, d } = this, z = d.z; if (this.towing() === m) return null; const o = this.to(m.z.room); if (o) return o; if (near(m.z.c, z.c) > 1.4) return this.go(m.z.room, m.z.c); const l = this.look(m.z.c), g = s.grasp(d); return { ...l, L: l.off < .9 && !!g && g.d === m && !(this.t % 1 < .05) }; }
  // Brings whoever is in hand to the Hub
  bring() { return this.to(HUB) || this.go(HUB, V(-2.4, 0, 0)); }
  waiting() { const { s, d } = this; let b = null, bn = 1e9; for (const p of s.people) { if (p.state !== 'in' || p.plight === 'pinned' || p.z.by && p.z.by !== d || !p.out || s.crew.some((c, i) => c !== d && c.buddy && c.buddy.after1 === p && i < this.i)) continue; const n = near(p.z.c, d.z.c); if (n < bn) { bn = n; b = p; } } return this.after1 = b; }

  // ---------- With nobody playing ----------
  alone() {
    const { s, d } = this, z = d.z, S = s.st, o = d.own, m = this.towing(), first = !s.crew.some((c, i) => i < this.i && c.own.mode === 'on'), big = S.holes[0], drift = s.people.find(p => p.plight === 'drift' && p.state === 'drift' && !(p.z.by && p.z.by !== d)); if (m && m.state !== 'safe' && m.state !== 'lost' && (!m.own || m.own.mode === 'down')) return z.held || z.room !== OUT ? this.bring() : this.home();
    const hurt = s.crew.find(c => c !== d && c.own.mode === 'down'); if (hurt && !hurt.z.by) return hurt.z.room === OUT ? this.after(hurt) : this.fetch(hurt);
    if (o.weld) return this.weld(); if (big.open && first) { if (!o.plate && !big.seam) { const q = s.plates.find(q => q.at === 'rack'); if (q) return this.use(q, q.m, q.p, q.n); } else return this.fix(big); }
    if (drift && (!first || !big.open) && !s.crew.some(c => c !== d && c.buddy && c.buddy.jump !== undefined)) return this.after(drift); this.jump = undefined; if (big.open) return z.room === LOCK || z.room === OUT ? this.to(HUB) : REST;
    const small = S.holes.find(h => h !== big && h.open); if (small && S.p[small.m] < .4 && !m && !s.crew.some(c => c !== d && (c.own.job && c.own.job.ref === small || near(c.z.c, small.in) < near(z.c, small.in)))) return this.fix(small);
    if (!s.left.some(p => p.state === 'in')) return this.to(HUB); if (z.room === OUT || z.room === LOCK) return this.to(HUB); if (z.room === HUB && S.p[LAB] < .85 && S.hatches[2].k < .1) return this.go(HUB, V(3, 0, first ? -.6 : .5)); if (S.hatches[2].k < .95) return this.crank(S.hatches[2], 1); if (S.hatches[3].k < .95) return this.to(HAB);
    const p = s.people.find(p => p.state === 'in' && p.plight === 'pinned' && p.behind.moor); if (p && first) return this.unpin(p); const w = this.waiting(); if (w) return this.fetch(w); if (p) return this.unpin(p); return REST;
  }
  fix(h) { const out = h === this.s.st.holes[0], { d } = this; if (out && d.z.room !== OUT) return this.to(OUT); return this.use(h, out ? OUT : h.m, out ? h.out : h.in, out ? h.n : V(0, 0, -h.s)); }
  // Tacks the corners, then walks the tool round the edge: well enough, and in no hurry
  weld() { /* a steady hand, but no quick one */
    const w = this.d.own.weld, B = w.h.seam, l = this.look(w.q), N = B.seal.length; if (!B.pinned) return { ...l, pow: .42 }; if (w.u === null) return l; const i = Math.floor(w.u) % N; let best = null; for (let k = 0; k < N; k++) for (const g of [1, -1]) { const j = (i + g * k + N * 2) % N; if (!B.seal[j] && B.burnt[j] !== 1) { best = { k, g }; k = N; break; } } if (!best) return l; const need = !B.seal[i] && B.burnt[i] !== 1, g = best.k ? best.g : this.way || 1; if (best.k) this.way = best.g;
    const t = B.along(w.u + g * .6, V()).multiplyScalar(g), v = need ? .176 : best.k ? .352 : 0; /* the computer works at a steady, unhurried pace: half a person's */ return { ...l, x: t.dot(B.ex) * v, y: t.dot(B.ey) * v, pow: need ? .31 : 0 };
  }
  unpin(p) { const b = p.behind, { d } = this, o = this.to(HAB); if (o) return o; const n = V(d.z.c.x - b.p.x, 0, d.z.c.z - b.p.z).normalize(); if (near(d.z.c, b.p) > 1.5) return this.go(HAB, V(b.p.x - 1, 0, b.p.z + .5)); return this.use(b, HAB, b.p, n); }
  // Somebody drifting away: climb to wherever is nearest to where they will be, push off so as to meet them, take hold, and be wound in
  after(m) {
    const { s, d } = this, z = d.z, c = m.z.c; if (z.room !== OUT) return this.to(OUT); const n = near(c, z.c), v = 1.15, on = V(); if (z.held || z.wind) {
      const from = this.spot || (this.spot = V(LX + .2, Math.min(13.4, Math.max(5, c.y - .3)), 1.2)); if (n < 1.6) return this.fetch(m); if (this.jump !== undefined && this.t - this.jump > 6) { this.jump = this.spot = undefined; this.aim = 0; return null; } if (!z.wind && this.jump === undefined && near(from, z.c) > 1.3) { this.aim = 0; return this.go(OUT, from); }
      let t = n / v; for (let k = 0; k < 4; k++) { on.copy(c).addScaledVector(m.z.v, t + .7); t = near(on, z.c) / v; } const l = this.look(on); this.aim = (this.aim || 0) + 1; if (l.off > .03 || this.aim < 40) return l; if (z.wind < 1) return { ...l, push: true }; this.jump = this.t; return l; }
    const l = this.look(c); if (this.towing() === m) return this.home(); if (n < 1.7) return { ...l, L: true }; if (s.hauls(d)) return { ...l, L: true, reel: true }; if (this.t - (this.jump ?? this.t - 99) > 40) return { reel: true };
    const r = V(c.x - z.c.x, c.y - z.c.y, c.z - z.c.z).normalize(), w = z.v.clone().sub(m.z.v), go = w.dot(r), miss = w.addScaledVector(r, -go), need = r.clone().multiplyScalar(Math.max(0, .7 - go)).addScaledVector(miss, -1); if (d.own.jets >= 1 && !z.push && !z.jet && need.length() > .12 && (miss.length() * n / Math.max(.4, go) > .9 || go < .3)) { const b = this.look(V(z.c.x + need.x * 9, z.c.y + need.y * 9, z.c.z + need.z * 9)); return { ...b, mode: b.off < .15 && Math.abs(z.pitch - s.toward(z, need).pitch) < .15 && this.t % .5 < .02 }; } return l; // the jets put right a push that is going wide
  }
  home() { return { L: true, reel: true, yaw: this.d.z.yaw, pitch: this.d.z.pitch }; }

  // ---------- With people playing ----------
  // Goes where they go, a little behind, and out of the way of whatever they are working at. Anyone of the crew who has passed out it brings in
  beside() {
    const { s, d } = this, z = d.z, m = this.towing(), by = s.crew[this.lead]; if (m && m.own && m.own.mode === 'down') return z.held || z.room !== OUT ? this.bring() : this.home(); if (m) return this.follow(by); const hurt = s.crew.find(c => c !== d && c.own.mode === 'down' && !c.z.by); if (hurt) return hurt.z.room === OUT && near(hurt.z.c, z.c) > 3 && !hurt.z.held ? this.wind(hurt) : this.fetch(hurt); return this.follow(by);
  }
  follow(by) { const { s, d } = this, z = d.z; if (!by || by === d || by.own.mode !== 'on') return null; if (by.own.weld && near(by.z.c, z.c) < 1.5) return { ...this.look(by.z.c), L: true }; /* keeps them steady */ if (by.z.room === OUT && !by.z.held && z.room !== OUT) return this.rest(); if (by.z.room !== z.room) { const S = s.st, w = S.route(z.room, by.z.room), h = S.between(z.room, w[1]); if (h.k > .9) return near(by.z.c, z.c) > 2.1 ? this.go(by.z.room, by.z.c) : this.rest(); return this.crank(h, 1); } const n = near(by.z.c, z.c), far = by.own.weld ? 1.4 : by.own.job ? 1.7 : 2.3; return n > far ? this.go(by.z.room, by.z.c) : { ...this.look(by.z.c), ...this.keep }; }
  // Winds in somebody on a line, from beside the ring it runs out of
  wind(m) { const { s, d } = this, L = m.line || m.tail, z = d.z; if (z.room !== OUT) return this.to(OUT); if (!L || near(m.z.c, z.c) < 2) return this.fetch(m); const g = s.hauls(d); if (g && g.line === L) return { L: true, reel: true, ...this.look(m.z.c) }; const q = m.line ? L.n[2] : L.n[0]; if (near(q, z.c) > 1.2) return this.go(OUT, V(PLAN.ring.x + .7, PLAN.ring.y, PLAN.ring.z)); return { ...this.look(q), L: this.t % 1 > .1 }; }
  obey(o) {
    const { s, d } = this, z = d.z, S = s.st, by = s.crew[o.by]; switch (o.kind) {
      case 'wait': case 'stay': return this.rest();
      case 'follow': this.order = null; this.lead = o.by; return null;
      case 'reel': if (!by || by.z.room !== OUT) return this.done('Not on a line'); if (by.z.held) return this.done(); return this.wind(by);
      case 'shut': case 'open': { const h = S.hatches.find(h => h.id === o.hatch); if (!h) return this.done(); if (o.kind === 'open' && !S.free(h)) return this.done('It will not move'); const r = this.crank(h, o.kind === 'open' ? 1 : 0); return r || this.done(o.kind === 'open' ? 'It is open' : 'Shut'); }
      case 'get': { const m = s.people[o.who]; if (!m || m.state === 'safe' || m.state === 'lost') return this.done(); if (this.towing() === m) return z.held || z.room !== OUT ? this.bring() : this.home(); if (m.z.by && m.z.by !== d) return this.done(); if (m.plight === 'pinned' && m.behind.moor) return this.unpin(m); if (m.z.room === OUT) return this.after(m); return this.fetch(m); }
    } return this.done();
  }
}
globalThis.SpaceMate = SpaceMate;
})();
