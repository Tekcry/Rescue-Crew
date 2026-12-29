// Lives and relief in the helicopter missions. Death is real: whoever dies stays dead. A relief comes from base after 45 s on the easiest setting, as often as it is needed; after 90 s on the middle one, once;
// and on the hardest never. If the helicopter was lost the relief is another helicopter with crew in the dead ones' places; if only crew were lost, they are brought to it. Those aboard a crash ride it down, and are
// killed or thrown clear by how hard it hit. Crew who were not aboard play on, with no winch and no lift, until the relief comes. With nobody left who can act and nothing coming, the rescue ends there.
// It takes the place of the old rule in sim.js (a new helicopter after 30 s with everyone back in their seats), by standing in for die, ditch, rules and end. All of it is sim state, and the same on every machine.
(function () {
const { Sim, DT, clamp } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), P = Sim.prototype, W = {};
const BODIES = 8, RULE = { squall: { wait: 45, many: 1e9 }, storm: { wait: 90, many: 1 }, monster: { wait: 0, many: 0 } }, NEVER = 1e9;
const die0 = P.die, rules0 = P.rules, end0 = P.end;
const relief = {
  reliefRule() { return RULE[this.weather] || RULE.squall; },
  // Is there a relief still to be had? (Counting one already on its way)
  reliefLeft() { return this.reliefAt != null || (this.reliefs || 0) < this.reliefRule().many; },
  // Base is told, and sends one if it has one to send. The crew hear on the radio that it is coming and roughly how long it will be
  reliefCall() { if (this.reliefAt != null) return true; const r = this.reliefRule(); if ((this.reliefs || 0) >= r.many) return false; this.reliefAt = this.t + r.wait; this.emit('relief', this.heli.pos, r.wait); return true; },
  die(d) { if (d.mode === 'dead') return; die0.call(this, d); d.own.back = NEVER; d.own.deadAt = this.t; if (!this.over) this.reliefCall(); },
  // The helicopter is finished. Whoever is on the wire falls free of it; whoever is in it rides it down (crashOut settles what becomes of them when it stops)
  ditch() {
    const h = this.heli; this.hull = 0; this.downT = NEVER; this.downAt = this.t; this.parked = null; this.emit('crash', h.pos, 1); this.line = null; this.spool = false; const l = this.lead;
    if (this.hung) { const d = this.hung; this.hung = null; this.links = []; this.freed(d); } if (this.hung2) { const d = this.hung2; this.hung2 = null; this.links2 = []; this.freed(d); } if (this.carry) this.drop('release'); if (l && !this.seated(l) && l.mode === 'off') { l.mode = 'free'; this.lead = null; this.freeHook(); }
    for (const d of this.people) if (d.state === 'leaving') { this.arrive(d); d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; }
    this.crash = { t: this.t, v: 0, sp: h.v.length() }; this.reliefCall();
  },
  // While it is coming down: how hard it has been stopped (the hardest blow, or the most speed lost in a moment), and whether it has come to rest, gone under or blown up
  crashStep() {
    const c = this.crash, h = this.heli, f = this.fellOn, b = this.lastBlow; if (f && f.t >= c.t - DT) c.v = Math.max(c.v, f.vn); if (b && b.t >= c.t - DT) c.v = Math.max(c.v, b.vn);
    /* and how much speed it has lost in a sixth of a second, whatever took it */ const sp = h.v.length(), age = this.t - c.t, was = c.was || (c.was = []); for (const o of was) c.v = Math.max(c.v, o - sp); was.push(sp); if (was.length > 10) was.shift();
    const wet = h.pos.y - 2.7 < this.sea.at(h.pos.x, h.pos.z, this.t, W).h; if (wet) c.v = Math.max(c.v, sp * .8); /* the sea is hard too, at speed: taken as the skids meet it, since it slows a helicopter over metres and not at once */ if (this.heliBlown || wet || age > 1 && sp < 1.5 && c.sp < 1.5 || age > 14) this.crashOut(this.heliBlown ? 99 : c.v); else c.sp = sp;
  },
  // It has stopped. Each of those aboard is killed or lives by how hard it hit: under 5 m/s everybody lives, by 14 nobody does, and nobody lives through its blowing up. The living are thrown clear, hurt
  crashOut(sev) {
    const h = this.heli, dies = () => sev >= 99 || Dice.roll() < clamp((sev - 5) / 9, 0, 1), sea = this.sea.at(h.pos.x, h.pos.z, this.t, W).h; this.crash = null; this.crashed = { t: this.t, sev, dead: 0, lived: 0 }; let n = 0;
    const clear = (d, dir) => { const a = n++ * 1.05 + 1.57, x = h.pos.x + Math.cos(a) * 6, z = h.pos.z + Math.sin(a) * 6, y = Math.max(sea - .3, h.pos.y); d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(V(x, y, z), V(-Math.cos(a), 0, -Math.sin(a))); return V(x, 0, z); };
    for (const d of this.people) if (d.state === 'aboard' || d.state === 'boarding') { const dead = dies(), at = clear(d); d.state = 'water'; d.home = at; d.homeT = 0; d.ves = null; d.warm = Math.min(d.warm, clamp(.85 - sev * .05, .2, .75)); if (dead && this.harmKill) this.harmKill(d, 'crash', null, sev); this.crashed[dead ? 'dead' : 'lived']++; }
    for (const d of this.swimmers) if (this.seated(d) || d.mode === 'in' || d.mode === 'out' || d.mode === 'skid') {
      if (dies()) { this.die(d); d.own.withHeli = true; this.crashed.dead++; if (this.harmDead) this.harmDead.push({ t: this.t, who: d.name || 'rescuer', by: 'crash', crew: true, sp: sev }); continue; }
      /* out of it alive: let go of everything, as one who dies does, and lying where they were thrown */ const o = d.own; this.as(d, () => { if (this.tow) this.letGo(); }); if (this.lead === d) { if (this.carry) this.drop('slip'); this.lead = null; this.freeHook(); } if (d.ring) { d.ring.on = null; d.ring = null; }
      Object.assign(o, { fade: null, float: false, dive: null, to: null, wind: 0, step: null, left: false, crewed: false }); Object.assign(d, { g: null, g0: null, step: null, brace: 0 }); clear(d); d.mode = 'free'; d.down = 2.5 + sev * .3; d.rise = 0; this.crashed.lived++; }
    if (this.lead) { this.lead = null; this.freeHook(); } this.emit('crashed', h.pos, clamp(sev / 14, 0, 1));
  },
  // The relief is here. A lost helicopter is replaced by one at base (or in the air where there is no base) with new crew in the dead ones' seats; with the helicopter still flying, new crew are waiting at base, or are put aboard where there is none
  relieve() {
    this.reliefAt = null; this.reliefs = (this.reliefs || 0) + 1; const dead = this.swimmers.filter(d => d.mode === 'dead'); for (const d of dead) { d.own.relief = (d.own.relief || 0) + 1; if (d.f.c.y > this.sea.at(d.f.c.x, d.f.c.z, this.t, W).h - .6) this.leaveBody(d); /* the dead one stays where they lie */ } /* not the one who died: somebody else in their place */
    if (this.downT !== null) { if (this.crash) this.crashOut(this.crash.v); for (const d of this.swimmers) if (d.mode === 'dead') d.own.withHeli = true; this.fresh(); } else for (const d of dead) { d.own.withHeli = false; this.revive(d); }
    this.emit('relieved', this.heli.pos, dead.length);
  },
  // ---- Bodies ----
  // Nobody who dies out of the water vanishes. What is left of them lies where it fell or was thrown: limp, with its weight and its joints, lying on what is under it, for as long as the rescue lasts.
  // It is somebody new in the list of bodies the game moves, with the dead one's build, clothes, place and speed; the dead one is out of the game as before. Nobody can do anything with it
  leaveBody(d) {
    const b = this.add({ name: d.name, look: d.look, scale: d.S }), l = this.corpses || (this.corpses = []); for (const k in d.p) { const q = b.p[k], a = d.p[k]; if (!q) continue; q.x = q.px = a.x; q.y = q.py = a.y; q.z = q.pz = a.z; q.vx = a.vx; q.vy = a.vy; q.vz = a.vz; }
    Object.assign(b, { state: 'body', corpse: true, warm: 0, of: d, at: this.t }); b.frame(); l.push(b); if (l.length > BODIES) l.shift().state = 'lost'; /* more than a screen can show: the oldest is let go */ return b;
  },
  // Anybody newly lost with their chest out of the water leaves one. (Lost under it, they are gone)
  corpseStep() { for (const d of this.people) if (d.state === 'lost' && !d.bodied) { d.bodied = true; if (d.f.c.y > this.sea.at(d.f.c.x, d.f.c.z, this.t, W).h - .6) this.leaveBody(d); } },
  rules(live) {
    this.corpseStep(); if (!this.over) { if (this.crash) this.crashStep(); if (this.reliefAt != null && this.t >= this.reliefAt) this.relieve(); }
    const r = rules0.call(this, live); if (this.downT !== null) this.downT = NEVER; /* nothing comes of itself: it is not a clock any more */
    /* nobody left who can act, and nothing coming: it ends here */ if (!this.over && this.reliefAt == null && !this.crash && this.swimmers.every(d => d.mode === 'dead')) end0.call(this, 'crew');
    return r;
  },
  // The old rule ended the rescue the moment everybody was dead with the helicopter down. Now that only holds when no relief is coming, or while those aboard have yet to come to rest
  end(why) { if (why === 'crew' && (this.reliefAt != null || this.crash)) return; return end0.call(this, why); }
};
Object.defineProperties(P, Object.getOwnPropertyDescriptors(relief));
Object.assign(Rescue, { RELIEF: RULE });
})();
