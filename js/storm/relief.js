// A lost helicopter, by the lives rule. sim.js has the rule itself for a crew member who dies (die, relieve, RELIEF, reliefT, reliefs): this file puts the crash on the same rule and the same clock.
// Those aboard a crash ride it down, and are killed or thrown clear by how hard it hit. The relief from base, if there is one to come, is another helicopter with new crew in the dead ones' places;
// the dead stay where they lie. Crew who were not aboard play on, with no winch and no lift, until it comes. With nobody left who can act and nothing coming, the rescue ends there.
// It also leaves the body of anybody else who dies out of the water. It stands in for ditch, rules and end of sim.js. All of it is sim state, and the same on every machine.
(function () {
const { Sim, DT, clamp } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), P = Sim.prototype, W = {};
const BODIES = 8, WAIT = Rescue.RELIEF || { squall: [45, 1e9], storm: [90, 1], monster: [0, 0] } /* RELIEF of sim.js, or the same numbers where it keeps them to itself */, NEVER = 1e9, STRAND = 12;
const die0 = P.die, rules0 = P.rules, end0 = P.end;
const relief = {
  // Base is told the helicopter is lost. If a relief is already on its way, the helicopter comes with it; if there is one left to send, it is sent; if not, nothing comes
  heliCall() { if (this.reliefT != null) return true; const R = WAIT[this.weather] || WAIT.storm; if ((this.reliefs || 0) >= R[1]) return false; this.reliefs = (this.reliefs || 0) + 1; this.reliefT = this.t + R[0]; this.emit('relief', this.heli.pos, R[0]); return true; },
  die(d) { if (d.mode !== 'dead') d.own.deadAt = this.t; return die0.call(this, d); },
  // The helicopter is finished. Whoever is on the wire falls free of it; whoever is in it rides it down (crashOut settles what becomes of them when it stops)
  ditch() {
    const h = this.heli; this.hull = 0; this.downT = NEVER; this.downAt = this.t; this.parked = null; this.emit('crash', h.pos, 1); this.line = null; this.spool = false; const l = this.lead;
    if (this.hung) { const d = this.hung; this.hung = null; this.links = []; this.freed(d); } if (this.hung2) { const d = this.hung2; this.hung2 = null; this.links2 = []; this.freed(d); } if (this.carry) this.drop('release'); if (l && !this.seated(l) && l.mode === 'off') { l.mode = 'free'; this.lead = null; this.freeHook(); }
    for (const d of this.people) if (d.state === 'leaving') { this.arrive(d); d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; }
    this.crash = { t: this.t, v: 0, sp: h.v.length() }; this.heliCall();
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
    const clear = (d, dir) => { const a = n++ * 1.05 + 1.57, x = h.pos.x + Math.cos(a) * 6, z = h.pos.z + Math.sin(a) * 6, y = Math.max(sea - .3, h.pos.y); d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(V(x, y, z), V(-Math.cos(a), 0, -Math.sin(a))); d.thrownT = this.t + 2; return V(x, 0, z); };
    for (const d of this.people) if (d.state === 'aboard' || d.state === 'boarding') { const dead = !d.dead && dies(), at = clear(d); d.state = d.dead ? 'lost' : 'water'; d.home = at; d.homeT = 0; d.ves = null; d.warm = Math.min(d.warm, clamp(.85 - sev * .05, .2, .75)); if (dead && this.harmKill) this.harmKill(d, 'crash', null, sev); this.crashed[dead ? 'dead' : 'lived']++; }
    for (const d of [...this.swimmers]) if (this.seated(d) || d.mode === 'in' || d.mode === 'out' || d.mode === 'skid') {
      if (dies()) { d.own.withHeli = true; /* their relief is the one that comes with the helicopter */ this.die(d); this.crashed.dead++; if (this.harmDead) this.harmDead.push({ t: this.t, who: d.name || 'rescuer', by: 'crash', crew: true, sp: sev }); continue; }
      /* out of it alive: let go of everything, as one who dies does, and lying where they were thrown */ const o = d.own; this.as(d, () => { if (this.tow) this.letGo(); }); if (this.lead === d) { if (this.carry) this.drop('slip'); this.lead = null; this.freeHook(); } if (d.ring) { d.ring.on = null; d.ring = null; }
      Object.assign(o, { fade: null, float: false, dive: null, to: null, wind: 0, step: null, left: false, crewed: false }); Object.assign(d, { g: null, g0: null, step: null, brace: 0 }); clear(d); d.mode = 'free'; d.down = 2.5 + sev * .3; d.rise = 0; this.crashed.lived++; }
    for (const d of this.dolls) if (d.own && d.own.laid && !d.inside) { d.own.laid = false; d.laid = d.lean = null; clear(d); } /* bodies they had brought in */
    if (this.lead) { this.lead = null; this.freeHook(); } this.emit('crashed', h.pos, clamp(sev / 14, 0, 1));
  },
  // The relief is here, and the helicopter was lost: another one, at base or in the air where there is no base, with somebody new in the place of each of those who died in the last. The dead stay where they lie
  heliRelief() {
    if (this.crash) this.crashOut(this.crash.v); const dead = this.swimmers.filter(d => d.mode === 'dead' && d.own.withHeli); for (const d of dead) d.own.withHeli = false; this.fresh();
    for (const d of dead) { const nd = this.newSwimmer(false, d.n); nd.bay = d.bay; nd.own.flew = d.own.flew; nd.own.withHeli = true; /* in the helicopter, not waiting at base */ d.relieved = true; this.pts = this.bods = this.keep = null; this.revive(nd); }
    this.emit('relieved', this.heli.pos, dead.length);
  },
  // ---- Bodies ----
  // Nobody who dies out of the water vanishes. A dead crew member is left lying by sim.js, and so is a survivor killed by a fall or a blow (slay, in ships.js: lost, and marked a corpse, which keeps them in
  // the world, limp). Here the same is done for anybody else who is lost with their chest out of the water: burnt, crushed, struck by the rotor. The body is the one who died, thrown by what killed them
  leaveBody(d) { const l = this.corpses = (this.corpses || []).filter(b => b.corpse); d.corpse = true; d.warm = 0; d.at = this.t; if (!l.includes(d)) l.push(d); if (l.length > BODIES) l.shift().corpse = false; /* more than a screen can show: the oldest is let go */ return d; },
  corpseStep() { for (const d of this.people) if (d.state === 'lost' && !d.bodied) { d.bodied = true; if (d.corpse || d.f.c.y > this.sea.at(d.f.c.x, d.f.c.z, this.t, W).h - .6) this.leaveBody(d); } },
  rules(live) {
    this.corpseStep(); if (!this.over) { if (this.crash) this.crashStep(); if (this.downT !== null && this.reliefT != null && this.t >= this.reliefT) this.heliRelief(); /* before sim.js brings the rest of the relief: they need a helicopter to come in */ }
    const r = rules0.call(this, live); if (this.downT !== null) this.downT = NEVER; /* nothing comes of itself: it is not a clock any more */
    /* nobody left who can act, and nothing coming: it ends here */ if (!this.over && this.reliefT == null && !this.crash && this.swimmers.every(d => d.mode === 'dead')) end0.call(this, 'crew');
    /* the helicopter is lost, no other is coming and there is no boat: whoever of the crew still lives can save nobody more and cannot be fetched. The rescue ends once the wreck has come to rest and the crew have had STRAND seconds to see how it stands - not never */ if (!this.over && this.downT !== null && this.reliefT == null && !this.crash && !this.rib && this.t >= this.downAt + STRAND) end0.call(this, 'crew');
    return r;
  },
  // sim.js ends the rescue the moment everybody is dead with the helicopter down. That holds only when no relief is coming, and not while those aboard have yet to come to rest
  end(why) { if (why === 'crew' && (this.reliefT != null || this.crash)) return; return end0.call(this, why); }
};
Object.defineProperties(P, Object.getOwnPropertyDescriptors(relief));
})();
