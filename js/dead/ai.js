// The AI partner in "Dead Air". With people playing it does as it is told and follows; with nobody it goes and fetches everybody, which is how the tests know that it can be done.
(function () {
const { BOAT, OUT, PILOT, near } = Space, { ID, LIST, FAN, FLASK } = Space.Dead, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
class DeadMate extends SpaceMate {
  // On to a room: what holds a hatch is seen to first, and in the airlock the door behind
  to(room) {
    const { s, d } = this, S = s.st, r = d.z.room; if (r === room) return null; if (r === OUT) return this.go(room, V(S.outer1.t, 0, 15)); const w = S.route(r, room), h = w.length > 1 && S.between(r, w[1]); if (!h) return this.rest(); if (h.block) { const e = r === h.a ? 0 : 1, n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); return this.use(h, r, h.lev[e], n); }
    const p = S.pair(h); if (p && h.k < .95 && (p.k > 0 || p.to)) { if (p.to && (r === ID.lock || p.id === 'inner1')) return s.crew.some(c => c !== d && c.own.mode === 'on' && c.z.room === ID.lock) && r !== ID.lock ? this.rest() : super.crank(p, 0) || this.still(); return this.rest(); }
    if (h.k < .95) return this.crank(h, 1); if (w[1] === OUT) return this.go(OUT, V(h.t, 0, h.s1 + .9)); const M = LIST[w[1]]; return this.go(room, w[1] === BOAT ? s.berth(5) : V(M.ax === 'x' ? Math.max(M.a + 1.5, Math.min(M.b - 1.5, d.z.c.x)) : M.t, 0, M.ax === 'x' ? M.t : (M.a + M.b) / 2));
  }
  // Nobody waits in a doorway: always on to the same side of it, whichever half of it they are in, and clear of it
  rest() { const { s, d } = this, z = d.z; if (z.held && z.room !== BOAT) for (const h of s.st.hatches) if (h.k > .6 && h.id !== 'port' && Math.abs(s.st.along(h, z.c)) < (h.s1 - h.s0) / 2 + .75 && s.st.aside(h, z.c) < h.half) { const r = LIST[h.b] && LIST[h.b].kind !== 'crawl' ? h.b : h.a, M = LIST[r], n = r === h.b ? 1 : -1, p = V(h.c.x, 0, h.c.z), k = h.ax === 'x' ? 'z' : 'x', half = (h.s1 - h.s0) / 2; if (!M) continue; const wide = M.ax === h.ax ? M.b - M.a > 4 : M.h > 2; p[h.ax] = h.mid + n * (half + (wide ? 1.9 : 1)); p[k] += this.i ? 1.3 : -1.3; if (M.ax === h.ax) p[k] = h.t + (this.i ? .6 : -.6) * Math.min(1, M.h - .6); else p[M.ax] = Math.max(M.a + .8, Math.min(M.b - .8, p[M.ax])); return this.go(r, p); } return this.still(); }
  // What holds a hatch is broken before it is cranked, whoever asked
  crank(h, want) { if (!want || !h.block) return super.crank(h, want); const e = this.d.z.room === h.a ? 0 : this.d.z.room === h.b ? 1 : this.side(h), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); return this.use(h, h.sides[e], h.lev[e], n); }
  obey(o) { if (o.kind === 'open') { const h = this.s.st.hatches.find(h => h.id === o.hatch); if (h && h.block) return this.crank(h, 1); } return super.obey(o); }
  // Somebody awake is spoken to and led; only who is not is carried
  fetch(m) { return m.own || m.out ? super.fetch(m) : m.lead === this.s.crew.indexOf(this.d) ? this.lead1(m) : this.call(m); }
  lead1(m) { const z = this.d.z; return near(m.z.c, z.c) > (m.z.room === z.room ? 4.5 : 7) ? this.rest() : this.bring(); }
  // Somebody who has come round in its hand is let go of: they can come along by themselves
  get keep() { const m = this.towing(); return m && !m.own && !m.out && !m.z.tied ? {} : super.keep; }
  still() { const m = this.towing(); return m && !m.own && !m.out && !m.z.tied ? { ...this.look(m.z.c) } : super.still(); }
  open(room) { const w = this.s.st.route(this.d.z.room, room); return w.length > 1 || this.d.z.room === room; }
  get haven() { const s = this.s; if (s.grid && s.grid.stay) return ID.lifeA; const b = ID[s.st.plan.boat], m = this.d.z.room, far = r => s.st.route(m, r).reduce((n, q) => n + (LIST[q] ? LIST[q].b - LIST[q].a : 6), 0); return s.boatFree <= 0 ? s.seatsLeft <= 0 ? ID.lifeA : BOAT : s.seatsLeft <= 0 || far(b) < far(BOAT) ? b : BOAT; }
  bring() { const g = this.haven; return this.to(g) || this.go(g, g === BOAT ? this.s.berth(this.i) : V(LIST[g].t, 0, (LIST[g].a + LIST[g].b) / 2)); }
  // ---------- The station itself ----------
  // The next thing to do about it, or nothing if there is none or somebody else is at it
  tech() {
    const { s, d } = this, g = s.grid, T = g.threat, S = s.ship, o = d.own; if (!g) return null; if (this.adrift) return this.back(); const other = q => s.crew.some(c => c !== d && c.own.mode === 'on' && c.buddy && c.buddy.fixing === q && (c.buddy.d && c.buddy.fixT > s.t - 3)); this.fixing = null;
    const fly = T && T.kind === 'orbit' && !T.over ? { lift: 1 } : g.boxed && !g.fed && g.sun < .85 && s.sun >= 5.9 ? { x: this.way1(g) } : null; if (fly && !other('seat')) { this.fixing = 'seat'; this.fixT = s.t; if (o.spot === PILOT) return o.glide ? {} : fly; if (o.spot >= 0) return { seat: !(s.t % 1 > .2), k: PILOT }; if (s.vacant(PILOT, d)) { const w = this.to(BOAT); if (w) return w; return this.use(PILOT, BOAT, S.at(Space.SPOTS[PILOT].c, V()), V(0, 0, 0)); } } if (o.spot >= 0) return null;
    let q = g.next(d); if (g.fires.length && !g.fires.some(f => f.m === d.z.room && s.has(d, 'extinguisher')) && !s.has(d, 'extinguisher') && !g.carried(d)) { const e = s.tools.filter(q => q.kind === 'extinguisher' && q.at === 'rack' && !(q.m === BOAT)).sort((a, b) => near(a.p, d.z.c) - near(b.p, d.z.c))[0]; if (e && !other(e)) { this.fixing = e; this.fixT = s.t; return this.use(e, e.m, e.p, e.n); } } if (!q || other(q)) return null; const v = g.say(q, d); if (!v || v.dead || v.why) return null; this.fixing = q; this.fixT = s.t; return this.use(q, q.room, q.p, q.n);
  }
  // Beside somebody who plays: never at the airlock's doors while they are in it or out there, and when they bring people home, the next one is taken along
  follow(by) {
    const { s, d } = this, z = d.z, lock = r => r === OUT || r === ID.lock; if (by && by !== d && lock(by.z.room) && !lock(z.room)) return z.room === ID.suits ? this.go(ID.suits, V(LIST[ID.suits].t + .9, 0, 8)) : this.to(ID.suits); if (by && by !== d && !lock(by.z.room) && lock(z.room)) return this.to(ID.suits);
    if (by && by !== d && !this.towing() && (s.tiedTo(by).length || s.people.some(p => p.lead === s.crew.indexOf(by) && p.state === 'in'))) { const me = s.crew.indexOf(d), m = s.people.filter(p => p.state === 'in' && !p.z.by && p.z.room === z.room && (p.out ? true : p.lead !== s.crew.indexOf(by) && p.lead !== me)).sort((a, b) => near(a.z.c, z.c) - near(b.z.c, z.c))[0]; if (m && near(m.z.c, z.c) < 9) return m.out ? this.fetch(m) : this.call(m); } return super.follow(by);
  }
  get adrift() { const z = this.d.z; return z.room === OUT && !z.held && !z.wind && !z.by && !z.inn && z.gap > 1.25 && this.s.t - z.pushT > 1.5; }
  way1(g) { const s = this.s, a = s.sun, x = Math.cos(a), z = Math.sin(a) * .368, T = s.ship.turned, f = t => Math.abs(Math.cos(t) * x - Math.sin(t) * z); return f(T + .15) < f(T - .15) ? 1 : -1; }
  aboard() { const o = this.d.own, s = this.s; if (s.ship.held && o.spot >= 0) { if (!this.led || this.order && this.order.kind === 'turn') { const r = this.tech(); if (r) return r; } } return super.aboard(); }
  alone() {
    const { s, d } = this, z = d.z, m = this.towing() || s.people.find(p => p.z.tied && p.z.by === d), me = s.crew.indexOf(d), T = s.grid.threat; if (T && T.kind === 'orbit' && !T.over) { const r = this.tech(); if (r) return r; } /* she is falling: the seat comes before everything, and whoever is on the line comes along */ if (m && !m.own && m.state === 'in') return this.bring(); const hurt = s.crew.find(c => c !== d && c.own.mode === 'down' && !c.z.by); if (hurt) return this.fetch(hurt);
    if (this.solo || me === 0 || s.grid.threat && !s.grid.threat.over) { const r = this.tech(); if (r) return r; } if (this.adrift) return this.back(); if (z.room === OUT || z.room === ID.lock) return this.to(ID.suits);
    const mine = s.people.filter(p => p.state === 'in' && p.lead === me && !p.out); if (mine.length) { const far = mine.reduce((a, p) => near(p.z.c, z.c) > near(a.z.c, z.c) ? p : a), more = s.people.find(p => p.state === 'in' && !p.out && p.lead !== me && !p.z.by && p.z.room === z.room && (p.lead === null || p.lead === undefined)); if (more) return this.call(more); const out = s.people.find(p => p.state === 'in' && p.out && !p.z.by && p.z.room === z.room); if (out) return this.fetch(out); return this.lead1(far); }
    const L = s.people.filter(p => p.state === 'in' && !p.z.by && (p.lead === null || p.lead === undefined || p.out || this.solo && p.lead !== me)), S = s.st, cost = p => { const w = S.route(z.room, p.z.room); return w.length * 6 + near(p.z.c, z.c) * .4 + (p.out ? 0 : 3) + (s.crew.some(c => c !== d && c.buddy && c.buddy.goes && c.buddy.goes !== p && c.buddy.goes.z.room === p.z.room) ? 14 : 0) + (this.goes === p ? -8 : 0) - (p.hood > 60 ? 0 : S.stale[p.z.room] * 24); /* the worst air first */ }; let b = null, bn = 1e9; for (const p of L) { if (s.crew.some(c => c !== d && c.buddy && c.buddy.goes === p && c.buddy.d && c.own.mode === 'on')) continue; const n = cost(p); if (n < bn) { bn = n; b = p; } } this.goes = b; if (!b) return this.to(ID.hall) || this.rest(); return b.out ? this.fetch(b) : this.call(b);
  }
  // Goes up to somebody and speaks to them
  call(p) { const { s, d } = this, z = d.z, w = this.to(p.z.room); if (w) return w; if (near(p.z.c, z.c) > 1.4) return this.go(p.z.room, p.z.c); const l = this.look(p.z.c), q = s.can(d).find(e => !e.dead); return { ...this.keep, ...l, use: l.off < .6 && !d.own.spent && (!!d.own.job || !!q && q.kind === 'lead') }; }
  tasks() { return []; }
}
Space.Dead.Mate = DeadMate; void FAN; void FLASK;
})();
