// Letting go of the station again, and what a ship is good for once it has: to catch somebody adrift, to pull a loose module clear, to stand between people and a shower, to light the dark side, and in the end to leave.
// All of it is done with the ring at the end of the shaft, flown by its picture as in joining on. No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { Ship, SpaceSim, SHIP, OUT, BOAT, HULL, MID, near, PODLONG } = Space, a1 = V(), a2 = V(), a3 = V();
Object.assign(Ship.prototype, {
  // Only with the hatch shut, nobody in the shaft, and everybody who is passed out strapped into a seat
  loosen() { const S = this.sim, st = S.st, h = st.hatch; return this.held && !!h && !S.over && (!!S.hazard /* nothing stops it (hazard.js) */ || h.k === 0 && h.to === 0 && !S.people.some(m => S.loosePerson(m) && m.state !== 'safe') && !S.dolls.some(d => !d.gone && !d.z.base && Math.abs(st.along(h, d.z.c)) < (h.s1 - h.s0) / 2 + .1 && st.aside(h, d.z.c) < 1)); },
  undock() {
    const S = this.sim, st = S.st, n = st.port.n; if (!this.loosen()) return false; S.emit('undock', this.ring(a1), 1, { solid: 1, ship: 1 }); this.air = st.p[BOAT];
    for (const d of S.dolls) if (!d.gone && d.z.room === BOAT && !d.strapped && !d.buckle && !(d.own && d.own.spot >= 0)) { if (d.z.by) S.loose(d.z.by, d); if (d.own) { S.letAll(d); d.own.job = d.own.via = d.own.weld = null; d.z.task = null; } S.float(d); }
    st.holes = st.holes.filter(h => !h.ship); for (const h of this.leaks) { h.in.copy(h.loc.in); h.out.copy(h.loc.out); h.q.copy(h.loc.q); h.n.copy(h.loc.n); h.x = h.in.x; } st.undock(SHIP); this.mode = 'free'; this.pose = null; this.far = 0; this.hooks = this.calm = 0; this.crank = null; this.said = false; this.touched = true; this.freeT = S.t + 8; this.v.copy(n).multiplyScalar(.45); this.w.set(0, 0, 0); S.pts = null; for (const d of S.crew) if (d.own.spot >= 0) { d.own.scope = 0; d.own.close = true; } return true;
  },
  // Somebody with nothing to hold on to, near enough for the petals to close on; and the module, once its clamps are off
  fetch() {
    const S = this.sim, t = this.tun; this.after = false; if (this.mode !== 'free' || S.dockT === undefined) return; const r = this.ring(a1), f = this.faces(a2); if (this.tow) return this.pull(r); if (S.t < this.freeT) return;
    for (const d of S.dolls) { const z = d.z; if (d.gone || z.room !== OUT || z.by || z.held || d.state === 'lost' || !(d.own ? d.own.mode !== 'dead' && d.own.spot < 0 && !d.line && !S.hooked(d) : d.plight === 'drift')) continue; const n = near(z.c, r); if (n > 9) continue; this.after = true; const v = Math.hypot(z.v.x - this.v.x, z.v.y - this.v.y, z.v.z - this.v.z); if (n < 1.6 && t.petals > .7 && v < 1.2 && a3.copy(z.c).sub(r).dot(f) > -.4) this.gather(d); }
    const P = S.jobs.find(j => j.kind === 'pod' && !j.done && !j.go && j.loose); if (P) { const tip = a3.set(P.x, 0, -HULL - PODLONG), n = near(tip, r); if (n < 9) this.after = true; if (n < .8 && t.petals > .7 && f.z > .9 && Math.abs(this.v.z) < .45) { this.tow = P; P.towed = true; S.emit('soft', r, 1, { solid: 1, ship: 1 }); } }
  },
  gather(d) { const S = this.sim, c = this.at(SHIP.places[S.dolls.indexOf(d) % SHIP.places.length], V()); S.emit('hook', d.z.c, 1, { solid: 1, ship: 1 }); if (d.tail) S.untail(d); S.put(d, c, this.dir(a3.set(0, 0, -1), V())); d.z.room = BOAT; d.z.inn = true; d.z.held = false; d.z.v.copy(this.v); S.float(d); if (!d.own) { S.free(d); d.stowed = true; } S.pts = null; },
  // The module goes where the ring goes. It has to come off straight; well clear of everything it is let go
  pull(r) { const P = this.tow, S = this.sim, B = P.body, dx = r.x - P.x, dy = r.y, far = -r.z - HULL - PODLONG, skew = Math.hypot(dx, dy); if (P.gone) { this.tow = null; return; } if (far < 1 && skew > .8) { this.tow = null; P.towed = false; P.out = 0; P.kick.set(dx, dy, 0).setLength(.2); P.heat += .06; S.emit('thud', P.where(), 1, { solid: 1 }); return; } P.out = Math.max(0, far); P.tx += (clamp(dx / 4, -.5, .5) - P.tx) * DT * 3; P.ty += (clamp(dy / 4, -.5, .5) - P.ty) * DT * 3; P.slide = P.out > 1 ? dx : 0; B.t = P.x + P.slide; B.a = -HULL - PODLONG - P.out; B.b = B.a + PODLONG - .25; if (P.out > 12) { this.tow = null; P.go = S.t; P.v = Math.max(.7, -this.v.z + .5); P.towed = false; S.emit('part', r, 1, { solid: 1, ship: 1 }); } },
  // Is a place inside the hull? For whoever shelters behind it
  covers(p) { const q = this.back(p, a3); return SHIP.boxes.some(o => q.x > o.x0 && q.x < o.x1 && q.y > o.y0 && q.y < o.y1 && q.z > o.z0 && q.z < o.z1); }
});
// The spare plates and tools ride along with the ship, and are where they belong when it joins on again
SpaceSim.prototype.stow = function () { const S = this.ship; for (const q of [...this.plates || [], ...this.tools || []]) if (q.stock && q.loc && q.at === 'rack') { S.at(q.loc, q.p); S.dir(q.ln, q.n); if (q.home) q.home.copy(q.p); if (q.q) q.q.copy(S.Q); } };
// Gone with whoever is aboard, once nobody of the crew is left behind who could still do anything
SpaceSim.prototype.leaving = function () { const S = this.ship; if (this.dockT === undefined || S.mode !== 'free' || near(S.P, this.st.middle || MID) < (this.st.span || 60) + 18 || this.crew.some(d => d.own.mode === 'on' && d.own.spot < 0 && !d.z.afloat)) return false; this.end(this.saved ? 'left' : 'lost'); return true; };
void OUT;
})();
