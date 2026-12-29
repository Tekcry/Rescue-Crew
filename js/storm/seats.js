// Seats: who sits where in the helicopter, changing over in flight, stepping out of it on the ground and getting back in, and the helicopter itself once it is down.
// There is a pilot's seat, a camera seat beside it and three places in the doorway. Every person in the crew has a body of their own and can take any seat that is free.
// Same sums on every computer: no Math.random, no ** and nothing here knows about drawing, about the AI or about who is playing.
(function () {
const { Sim, DT, clamp, HELI, GUNSEAT, _ } = Rescue, { V, Q, UP, G, BELLY } = _;
const F = V(0, 0, -1), s1 = V(), s2 = V(), s3 = V(), s4 = V(), q1 = Q(), q2 = Q(), W = {}, IN = { sill: 1, gun: 1, fly: 1 };
const ORDER = ['sill', 'gun', 'fly'], PLACE = { fly: HELI.pilot, gun: GUNSEAT }, DOOR = { fly: V(2.6, -.95, -2.95), gun: V(-2.6, -.95, -2.95) }, REACH = 1.9; // the two front doors, one each side
const AISLE = V(-.02, -.5, -1.9), SWAP = .8, SOFT = 2.5; // the way through between the front seats, how long a change takes, and how long the controls take to pass from one pair of hands to another
const FOOT = 2.62, STEEP = .3; // from the middle of the helicopter to the bottom of its skids, and the steepest it can be left standing on

const extra = {
  // ---------- Who sits where ----------
  seatOf(d) { return d.own.to || (IN[d.mode] ? d.mode : null); },
  get flyer() { return this.swimmers.find(d => d.mode === 'fly') || null; }, // a body in the pilot's seat, hands on the controls. With nobody there the AI has them
  vacant(kind, d) { const l = this.swimmers.filter(o => o !== d && o.mode !== 'dead'); return kind === 'sill' ? l.filter(o => this.seatOf(o) === 'sill' || !o.own.to && ['in', 'out', 'skid'].includes(o.mode)).length < 3 : !l.some(o => this.seatOf(o) === kind); },
  // The next one round that is free, or null
  nextSeat(d) { const at = this.seatOf(d), i = ORDER.indexOf(at); if (i < 0) return null; for (let k = 1; k < 3; k++) { const s = ORDER[(i + k) % 3]; if (this.vacant(s, d)) return s; } return null; },
  // Straight into a seat, at the start or after a crash
  seatAt(d, kind) { if (kind === 'sill') return this.sit(d); d.done = d.bow = null; this.pin(d, PLACE[kind], F); d.mode = kind; d.own.to = null; if (this.lead === d) this.letHook(); if (kind === 'fly') this.given = this.t; },
  // Through the cabin into another seat. Out of the pilot's the controls are let go of at once; into it, they are taken on arrival
  takeSeat(kind) {
    const s = this.swimmer, was = this.seatOf(s); if (!IN[s.mode] || kind === was || !IN[kind] || this.downT !== null || this.t < (this.lockT || 0) || !this.vacant(kind, s)) return false;
    if (was === 'fly') this.given = this.t; if (this.lead === s) this.letHook(); s.mode = 'in'; s.own.to = kind; s.own.wind = 0; s.own.float = false; this.lockT = this.t + SWAP + .1; this.emit('climb', s.f.c, .5); if (kind === 'sill') { this.place(s); if (!this.lead && this.claim(s)) this.holdHook(this.C.hold.clone(), SWAP); }
    const to = kind === 'sill' ? this.C.sills[s.bay] : PLACE[kind], from = was === 'sill' ? this.C.sills[s.bay] : PLACE[was]; this.glide(s, to, kind === 'sill' ? V(1, 0, 0) : F.clone(), SWAP, () => this.settled(s, kind), .1); s.bow = V().copy(from).add(to).multiplyScalar(-.5).add(AISLE); if (was !== 'sill' && kind !== 'sill') s.bow.z -= .55; return true;
  },
  settled(s, kind) { s.mode = kind; s.own.to = null; if (kind === 'fly') { this.given = this.t; if (this.swimmers.length === 1) this.joinSwimmer(); } }, // whoever was here on their own and takes the controls gets a rescuer to fly for
  // The buttons of someone sitting in the helicopter. True when they have been used up
  seatStep(inp) {
    const s = this.swimmer; if (!IN[s.mode]) return false; if (inp.seat && this.takeSeat(inp.seat === true || inp.seat === 1 ? this.nextSeat(s) : inp.seat)) return true; if (s.mode === 'sill') return false;
    if (inp.grab && this.t > (this.lockT || 0)) { const to = this.doorstep(s); if (s.mode === 'fly') this.given = this.t; this.spent = true; if (to) this.stepOff(to); else this.bail(s); } return true;
  },
  // Out of one of the front doors: on to whatever is near enough below to step down on to
  doorstep(s) { return DOOR[s.mode] ? this.ledge(s, DOOR[s.mode]) : null; },
  // Out of a front door with nothing near enough below to step on to: out they go all the same, and down
  bail(s) { const h = this.heli, side = DOOR[s.mode].x > 0 ? 1 : -1, o = s1.set(side, 0, 0).applyQuaternion(h.q).setY(0).normalize(), p = h.point(s2.copy(DOOR[s.mode]).setX(DOOR[s.mode].x + side * .5), s3); s.mode = 'free'; s.seat = s.done = null; s.own.to = null; s.down = 0; for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; s.place(p.clone(), o.clone()); for (const q of s.all) { q.vx = h.v.x + o.x * 1.5; q.vy = h.v.y; q.vz = h.v.z + o.z * 1.5; q.px = q.x - q.vx * DT; q.py = q.y - q.vy * DT; q.pz = q.z - q.vz * DT; } this.lockT = this.t + .6; this.emit('climb', s.f.c, 1); },
  // Back in from the ground. The door they are nearest decides the seat, if it is free
  doorSeat(s) { if (!this.parked || this.downT !== null) return null; let b = null, bd = Math.min(REACH, this.doorGap(s)); for (const k of ['fly', 'gun']) { const n = this.heli.point(s1.copy(DOOR[k]).setY(-1.5), s1).distanceTo(s.f.hip); if (n < bd && this.vacant(k, s)) { bd = n; b = k; } } return b; },
  boardStep() { const s = this.swimmer, k = this.doorSeat(s); if (!k) return false; const o = s.own; this.rail.L = this.rail.R = null; Object.assign(o, { crewed: false, float: false, step: null, to: k, wind: 0 }); s.brace = 0; s.mode = 'in'; this.lockT = this.t + 1.2; this.emit('climb', s.f.c, 1); this.glide(s, PLACE[k], F.clone(), 1, () => this.settled(s, k), .35); return true; },

  // ---------- Hands on the controls ----------
  // They pass from one pilot to the next over a couple of seconds, so the helicopter never feels the difference
  soften(c) {
    const o = this.hand || (this.hand = { x: 0, y: 0, yaw: 0, up: 0 }), n = this.t - (this.given ?? -99), k = n >= SOFT ? 1 : .012 + .988 * (n / SOFT) * (n / SOFT) * (n / SOFT); for (const a of ['x', 'y', 'yaw', 'up']) o[a] += ((c[a] || 0) - o[a]) * k; return o;
  },

  // ---------- Down on the ground ----------
  // With its skids on something solid and nobody asking for power the helicopter is parked: rotor turning, it stands where it was put and goes wherever the deck under it goes. The wind has no say in it. Only power takes it off again
  // The way it would stand on this deck: level across the skids, or null where they would not all have something under them
  stance(v) {
    const h = this.heli, l = v.local(h.pos, s1).clone(), f = s2.copy(F).applyQuaternion(h.q).applyQuaternion(v.qi), a = Math.atan2(-f.x, -f.z), c = Math.cos(a), n = Math.sin(a), y = []; for (let i = 0; i < 4; i++) { const b = BELLY[i], x = l.x + b.x * c + b.z * n, z = l.z - b.x * n + b.z * c, g = v.floor(x, l.y - FOOT + .8, z); if (g < -50 || Math.abs(g - (l.y - FOOT)) > 1.1) return null; y.push(g); }
    const pitch = Math.atan2((y[0] + y[1] - y[2] - y[3]) / 2, BELLY[2].z - BELLY[0].z), roll = Math.atan2((y[0] + y[2] - y[1] - y[3]) / 2, BELLY[0].x - BELLY[1].x); if (Math.abs(pitch) > STEEP || Math.abs(roll) > STEEP) return null;
    return { l: l.setY((y[0] + y[1] + y[2] + y[3]) / 4 + (FOOT - .02) * Math.cos(pitch) * Math.cos(roll)), q: Q().setFromAxisAngle(UP, a).multiply(q1.setFromAxisAngle(s3.set(1, 0, 0), pitch)).multiply(q1.setFromAxisAngle(s3.set(0, 0, 1), roll)) };
  },
  // Looked at after every step in the air
  alight(c) {
    const v = this.skids || this.hillside; this.skids = this.hillside = null; /* a hillside is not a deck, and says so for itself: see town.js */ if (!v || this.downT !== null || this.over || (c.up || 0) > .05 || v.gone || v.raft || v.bay && v.bay.fell || v.tilt > .4) { this.downFor = 0; return; } const h = this.heli, u = v.velAt(h.pos, s4);
    if (Math.hypot(h.v.x - u.x, h.v.y - u.y, h.v.z - u.z) > 1.5 || s3.copy(UP).applyQuaternion(h.q).dot(v.n) < .93) { this.downFor = 0; return; } if ((this.downFor = (this.downFor || 0) + DT) < .12) return; const p = this.stance(v); if (!p) return;
    this.parked = { v, ...p, t: this.t, l0: v.local(h.pos, V()), q0: v.q.clone().conjugate().multiply(h.q) }; this.downFor = 0; this.emit('land', h.pos, .6);
  },
  // Still parked? Everything a flying helicopter keeps track of is held at rest, ready for when it goes
  resting(c, t) {
    const p = this.parked, v = p.v, h = this.heli; if ((c.up || 0) > .05 || this.downT !== null || v.gone || v.bay && v.bay.fell || v.tilt > .5) { this.parked = null; this.thrust = G * .85; this.alt = h.pos.y + .3; this.holdAt.copy(h.pos); this.hand = null; return false; }
    const st = this.stick; st.x += clamp((c.x || 0) - st.x, -.22, .22); st.y += clamp((c.y || 0) - st.y, -.22, .22); st.z = c.up || 0; this.tip?.set(0, 0, 0); this.yawR = this.trim = 0; this.thrust += (G * .3 - this.thrust) * .05; this.alt = h.pos.y; this.holdAt.copy(h.pos); this.warn = false; this.rough = 0; this.pull?.set(0, 0, 0); this.air.set(0, 0, 0);
    this.rotor = this.engine; h.f.set(0, 0, 0); h.tq.set(0, 0, 0); const w = this.sea.at(h.pos.x, h.pos.z, t, W).h; this.above = h.pos.y - w;
    const dip = w - (h.pos.y - 1.7); if (dip > 0 && !this.over) { this.damage(dip * .02, 'water'); this.wetT += dip > .8 ? DT : 0; if (this.wetT > .8) this.hull = 0; } else this.wetT = 0; return true; // the sea can still have it, deck and all
  },
  // Once the decks have moved it goes with the one it stands on, exactly
  ride() {
    const p = this.parked, h = this.heli, v = p.v, n = Math.min(1, (this.t - p.t) / .6), k = n * n * (3 - 2 * n); v.world(0, 0, 0, s1); s1.lerpVectors(p.l0, p.l, k); v.world(s1.x, s1.y, s1.z, h.pos); q2.copy(p.q0).slerp(p.q, k); h.q.copy(v.q).multiply(q2).normalize(); v.velAt(h.pos, h.v); h.w.copy(v.w); const f = s2.copy(F).applyQuaternion(h.q); this.yaw = Math.atan2(-f.x, -f.z);
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { SEATS: { PLACE, DOOR, SWAP } });
})();
