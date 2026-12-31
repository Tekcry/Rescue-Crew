// The two faults that get worse by themselves: a propellant module whose tanks leak into each other's company, and a fire. Built on the same Job as the rest (faults.js).
// No drawing in here, and nothing but the rescue's own dice.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { near, HUB, LAB, HAB, OUT, HALF, HULL, Job, ROOMS } = Space, a1 = V(), nn = V();

// ---------- The propellant module ----------
// It stands out from the back of the hull. Fuel and what burns it leak side by side, and they need no air to go off together: frost, a creak through the hull, a glow, and at last the whole thing.
// The valve in the wall behind it slows that down and takes the pressure off its four clamps. They are let go one at a time, the one with its lamp lit first: any other is under load and kicks back. One of them has always jammed.
// Then it is pushed off, straight: it leans further by itself the way it leans, and only a hand on the stick keeps it true. Let it lean too far and it swings back
const LONG = 4.1, WIDE = .95, LEAN = .3, PUSH = 4.5, OUTER = 1.24;
class Pod extends Job {
  constructor(sim, { m, x }) {
    super(sim, 'pod', ROOMS[m]); const r = sim.rnd; this.m = m; this.x = x; this.heat = 0; this.go = 0; this.tx = this.ty = 0; this.kick = V(); this.out = 0; this.v = 0; this.n = V(0, 0, -1); this.body = sim.st.pod;
    this.valve = this.spot('valve', 'Shut valve', m, V(x, -.02, -HALF + .16), V(0, 0, 1), 3); this.shut = false; { const a = r() * 4 | 0, k = r() < .5 ? 1 : 3; this.order = [0, 1, 2, 3].map(i => (a + i * k) % 4); } /* round the neck, one way or the other */ this.jam = r() * 4 | 0;
    this.clamps = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b], i) => { const y = b * OUTER, z = Math.sqrt(HULL * HULL - y * y); return this.spot('clamp' + i, 'Release clamp', OUT, V(x + a * OUTER, y, -z - .14), V(0, y / HULL, -z / HULL), 2.4, { i, off: false }); });
    this.pushes = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b], i) => this.spot('push' + i, 'Shove it off', OUT, V(x + a * .7, b * .7, -HULL - .75), V(a * Math.SQRT1_2, b * Math.SQRT1_2, 0), PUSH, { both: true, near: .7, push: true }));
  }
  get due() { return this.order.find(i => !this.clamps[i].off); } // the one with its lamp lit
  get loose() { return this.due === undefined; }
  open(q) { if (this.done || this.go) return false; return q === this.valve ? !this.shut : q.push ? this.loose && !this.towed : this.shut && !q.off && !(this.rest > this.s.t); }
  dead(q) { return this.done || this.go || q.off || q === this.valve || q.push ? null : this.shut ? 'Jammed' : 'Under pressure'; }
  hold(d, j) {
    const q = j.ref, s = this.s; if (!this.open(q)) return true; if (q === this.valve) { if (j.t < q.take) return false; this.shut = true; s.emit('valve', q.p, 1, { m: this.m, solid: 1 }); return true; }
    if (!q.push) { const long = q.i === this.jam ? 6 : q.take; j.take = long; if (Math.floor(j.t * 1.6) !== Math.floor((j.t - DT) * 1.6)) s.emit('strain', q.p, .5, { m: OUT, solid: 1 }); if (j.t < long) return false; if (q.i !== this.due) { this.heat += .07; this.rest = s.t + 3.5; this.kick.set(q.p.x > this.x ? -1 : 1, q.p.y > 0 ? -1 : 1, 0).multiplyScalar(.12); s.emit('snap', q.p, 1, { m: OUT, solid: 1 }); s.hurt(d, .16, a1.copy(q.n).multiplyScalar(.6).clone()); return true; } q.off = true; s.emit('couple', q.p, 1, { m: OUT, solid: 1 }); return true; }
    const i = d.i || {}, at = c => c.own.job && c.own.job.ref && c.own.job.ref.f === this && c.own.job.ref.push, two = s.crew.some(c => c !== d && at(c)) ? .5 : 1; if (this.work === undefined || !this.work) { this.work = 0; const r = s.rnd; this.tx = (r() - .5) * .09; this.ty = (r() - .5) * .09; } this.pushed = s.t; if (two === .5 && s.crew.find(at) !== d) { this.tx += (i.x || 0) * .1 * DT; this.ty += (i.y || 0) * .1 * DT; return false; } /* a second pair of hands: it leans more slowly, and either can right it */
    this.tx += (this.tx * .5 * two + (i.x || 0) * .19) * DT; this.ty += (this.ty * .5 * two + (i.y || 0) * .19) * DT; const l = Math.sqrt(this.tx * this.tx + this.ty * this.ty); this.work += DT * (1.15 - Math.min(1, l / LEAN) * .6); for (const p of this.pushes) p.k = this.work / PUSH;
    if (l > LEAN) { this.kick.set(-this.tx, -this.ty, 0); this.work = 0; for (const p of this.pushes) p.k = 0; this.heat += .05; s.emit('thud', q.p, 1, { m: OUT, solid: 1 }); s.hurt(d, .14, V(this.tx * 1.4, .5, -.1)); return true; } if (this.work < PUSH) return false; this.go = s.t; this.v = .34; s.emit('part', q.p, 1, { m: OUT, solid: 1 }); return true;
  }
  step() {
    const s = this.s, S = s.st, L = s.level, B = this.body; if (this.gone) return; if (!this.go) {
      if (this.towed); else if (this.work && s.t - (this.pushed || 0) > .3) { this.work = 0; for (const p of this.pushes) p.k = 0; } if (!this.work && !this.towed) { this.tx += this.kick.x * DT * 2 - this.tx * DT * 1.6; this.ty += this.kick.y * DT * 2 - this.ty * DT * 1.6; this.kick.multiplyScalar(1 - DT * 2.5); }
      this.heat += DT / L.pod * (s.dockT === undefined ? .1 : 1) * (this.shut ? .45 : 1); if (this.heat > .35 && s.t > (this.groan || 0)) { this.groan = s.t + 9 - 7 * Math.min(1, this.heat) + s.rnd() * 3; s.emit('groan', this.where(), this.heat, { solid: 1 }); } if (this.heat >= 1) this.blow(this.out > 9); return; }
    this.v = Math.min(1.6, this.v + DT * .05); this.out += this.v * DT; B.a = -HULL - LONG - this.out; B.b = -HULL - .25 - this.out; this.tx += this.tx * .1 * DT; if (this.out > 2.5 && !this.clear) { this.clear = true; S.chain(); } if (this.out > 6) this.done = true; /* well away: that is all there was to do */ if (this.out > (this.heat > .5 ? 16 : 34)) this.blow(true);
  }
  // Out there it is only a flash. Against the hull it takes the wall with it, and whoever is near
  blow(far) {
    const s = this.s, S = s.st, p = this.where(); this.done = true; this.gone = true; S.solid = S.solid.filter(o => o !== this.body); S.chain(); s.emit('boom', p, 1, { far, solid: 1 }); if (far) { for (const d of s.crew) if (d.z.room === OUT && near(d.z.c, p) < 9) s.hurt(d, .3, a1.copy(d.z.c).sub(p).setLength(1.2).clone()); return; }
    this.burst = true; const h = S.hole(this.m, this.x, -1, .15); h.flow = 1.1; S.holes.push(h); if (s.holed) s.holed(h); for (const d of s.crew) { const n = near(d.z.c, p); if (d.z.room === OUT && n < 13) s.hurt(d, 1.15 - n / 16, a1.copy(d.z.c).sub(p).setLength(2.4 - n * .12).clone()); else if (d.z.room === this.m && n < 7) s.hurt(d, .4, V(0, 0, .9)); } S.flick = 2; S.bat = Math.max(0, S.bat - .3);
  }
  right() { return { x: clamp(-this.tx * 7, -1, 1), y: clamp(-this.ty * 7, -1, 1) }; } // what a careful hand does about it
  next(d) { if (this.done || this.go) return null; if (!this.shut) return this.valve; if (this.loose) return this.pushes.slice().sort((a, b) => near(a.p, d.z.c) - near(b.p, d.z.c))[0]; return this.clamps[this.due]; }
  where() { return V(this.x + (this.slide || 0) + this.tx * 2, this.ty * 2, -HULL - LONG / 2 - this.out); }
  sum(add) { for (const v of [this.heat, this.tx, this.ty, this.out, this.work || 0]) add(v); }
}

// ---------- A fire ----------
// With no weight there is no up for a flame to go. It burns as a ball, faint and round, wherever the air brings it something to burn, and drifts with whatever stirs that air. Still air chokes it: switch off the line it feeds on and it
// shrinks away in a minute or so, dark and unpleasant as that is for whoever is in there. An extinguisher is quicker, and pushes whoever holds it backwards
const MOST = 7;
class Fire extends Job {
  constructor(sim, { m, x }) { super(sim, 'fire', ROOMS[m]); this.m = m; this.line = m === LAB ? 0 : 1; this.b = Array.from({ length: MOST }, (_, i) => ({ i, p: V(x, .1, 0), v: V(), r: i ? 0 : .15, seed: sim.rnd() * 9 })); this.balls = this.b.map((q, i) => this.spot('ball' + i, 'Put it out', m, q.p, V(m === HAB ? -1 : 1, 0, 0), 1.6, { b: q, still: true, needs: 'extinguisher' })); this.split = 24 + sim.rnd() * 10; }
  get fed() { const S = this.s.st; return S.feed(this.m) && S.p[this.m] > .3; }
  get big() { let n = 0; for (const q of this.b) n += q.r; return n; }
  open(q) { return !this.done && q.b.r > 0; }
  hold(d, j) {
    const q = j.ref.b, s = this.s, z = d.z; if (!this.open(j.ref) || !s.has(d, 'extinguisher')) return true; j.p.copy(q.p); q.r = Math.max(0, q.r - .13 * DT); q.v.addScaledVector(z.look, .5 * DT); if (!z.held) z.v.addScaledVector(z.look, -.55 * DT); this.s.st.stale[this.m] = Math.min(1, this.s.st.stale[this.m] + DT * .004);
    if (Math.floor(j.t * 10) !== Math.floor((j.t - DT) * 10)) s.emit('spray', a1.set(d.p.hd.x, d.p.hd.y - .3, d.p.hd.z).addScaledVector(z.look, .5), 1, { m: this.m, to: { x: q.p.x, y: q.p.y, z: q.p.z } }); if (q.r > .045) return false; q.r = 0; s.emit('puffed', q.p, 1, { m: this.m }); return true;
  }
  step() {
    const s = this.s, S = s.st, t = s.t; if (this.done) return; let n = 0; const fed = this.fed, slow = s.dockT === undefined ? .15 : 1; for (const q of this.b) { if (!q.r) continue; n++;
      q.r = fed ? Math.min(.36, q.r + .0022 * slow * DT) : q.r - (S.p[this.m] < .2 ? .05 : .0052) * DT; if (q.r < .04) { q.r = 0; s.emit('puffed', q.p, .6, { m: this.m }); continue; }
      S.wind(q.p, this.m, a1); q.v.addScaledVector(a1, .6 * DT); if (fed) { q.v.x += Math.sin(t * .23 + q.seed) * .05 * DT; q.v.y += Math.sin(t * .31 + q.seed * 2) * .04 * DT; q.v.z += Math.cos(t * .27 + q.seed * 3) * .05 * DT; } q.v.multiplyScalar(1 - .35 * DT); q.p.addScaledVector(q.v, DT); const g = S.room(q.p.x, q.p.y, q.p.z, q.r + .25, S.open, nn); if (g < 0) { q.p.addScaledVector(nn, -g); const u = q.v.dot(nn); if (u < 0) q.v.addScaledVector(nn, -1.6 * u); } if (S.at(q.p) !== this.m) { const M = Space.MODS[this.m]; q.p.x = clamp(q.p.x, M.a + .5, M.b - .5); }
      for (const d of s.crew) if (d.own.mode === 'on' && d.z.room === this.m && near(d.z.c, q.p) < q.r + .42 && t > (d.burnT || 0)) { d.burnT = t + 1.6; s.hurt(d, .13, a1.copy(d.z.c).sub(q.p).setLength(.5).clone()); } }
    if (fed && n && n < MOST && slow === 1 && (this.split -= DT) < 0) { this.split = 22 + s.rnd() * 16; const q = this.b.filter(q => q.r > .19).sort((a, b) => b.r - a.r)[0], e = this.b.find(q => !q.r); if (q && e) { e.p.copy(q.p); e.r = q.r = q.r * .72; const a = s.rnd() * 6.28; e.v.set(Math.cos(a), (s.rnd() - .5) * .6, Math.sin(a)).multiplyScalar(.3); q.v.addScaledVector(e.v, -1); s.emit('flare', q.p, 1, { m: this.m }); } }
    if (n) { S.stale[this.m] = Math.min(1, S.stale[this.m] + this.big * .0035 * slow * DT); S.tank = Math.max(0, S.tank - this.big * .25 * slow * DT); } else if (S.sw[this.line] || S.torn[this.line]) this.done = true;
  }
  next(d) { const S = this.s, sw = S.panel.l[this.line], l = this.balls.filter(q => q.b.r > 0).sort((a, b) => near(a.p, d.z.c) - near(b.p, d.z.c)); if (l.length) return S.st.sw[this.line] && !S.st.torn[this.line] ? sw : S.has(d, 'extinguisher') || (S.tools || []).some(q => q.kind === 'extinguisher' && q.at === 'rack') ? l[0] : null; return S.st.sw[this.line] || S.st.torn[this.line] ? null : sw; } // the line on again when it is out
  where() { return (this.b.filter(q => q.r > 0).sort((a, b) => b.r - a.r)[0] || this.b[0]).p; } sum(add) { for (const q of this.b) { add(q.r); add(q.p.x); add(q.p.y); add(q.p.z); } }
}
Object.assign(Space, { Pod, Fire, PODLONG: LONG, PODWIDE: WIDE }); void HUB;
})();
