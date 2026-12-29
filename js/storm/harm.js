// What the helicopter's rotors are touching. The main rotor is a disc 16.7 m across turning 3.5 m above the middle of the cabin floor; the tail rotor is a small disc standing on edge
// at the end of the boom, a little to the right. Both are tried against everything solid there is: ships and their masts and cargo, the rig's decks, legs, crane and derrick and the
// pieces of it coming down, the town's roofs, poles and trees, the hillside, rocks, an upturned hull, and the sea. Nothing here changes the game on its own: it only answers.
(function () {
const { Sim, HULL } = Rescue, KC = Math.cos(HULL.roll), KS = Math.sin(HULL.roll), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), l1 = V(), l2 = V(), l3 = V(), l4 = V(), W = {}, NONE = [], FAR = 11.6 /* nothing of the helicopter's is farther than this from its middle */, QI = new THREE.Quaternion(), l5 = V(), l6 = V(), l7 = V(), UPY = V(0, 1, 0), SIDE = V(1, 0, 0), clampTo = (q, b) => { q.x = Math.min(b.x1, Math.max(b.x0, q.x)); q.y = Math.min(b.y1, Math.max(b.y0, q.y)); q.z = Math.min(b.z1, Math.max(b.z0, q.z)); return q; };
const { G, DT } = { G: 9.81, DT: Rescue.DT };
// The main rotor: its hub, and points round two rings, out at the tips and half way in. The blades are thin and ride up a little towards the tips under load
const HUB = V(0, 3.52, 0), REACH = 8.34, THIN = .22, MAIN = [V(0, 3.52, 0)]; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; MAIN.push(V(Math.cos(a) * REACH, 3.72, Math.sin(a) * REACH)); } for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; MAIN.push(V(Math.cos(a) * REACH * .55, 3.62, Math.sin(a) * REACH * .55)); }
// The tail rotor: its hub and four points round its edge, in the plane that stands fore and aft; and the boom that carries it, as three points along it
const TAILHUB = V(.3, 2.03, 10.28), TREACH = 1.3, TAIL = [V(.3, 2.03, 10.28)]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; TAIL.push(V(.3, 2.03 + Math.sin(a) * TREACH, 10.28 + Math.cos(a) * TREACH)); } const BOOM = [V(0, 1.5, 5.2), V(0, 1.7, 7), V(0, 1.9, 8.8)];
const harm = {
  // Is there anything solid within r of this point? Answers null, or what it is: its kind, the thing itself where there is one, and which way its face looks (o, if given)
  solidNear(p, r, o, decks = this.decks, blocks = this.rig ? this.rig.fall.blocks : NONE, sea = true) {
    for (const v of decks) { if (v.raft || v.gone || !v.out || !v.local) continue; const far = (v.span ? v.span * 1.1 : v.half * 1.5) + 14 + r; if (Math.abs(p.x - v.pos.x) + Math.abs(p.z - v.pos.z) > far * 1.5) continue; const l = v.local(p, l1); if (v.out(l, r, l2, false, v.close(l, r + 1.5)) > 0) { if (o) o.copy(l2).applyQuaternion(v.q); return { kind: v.rig ? 'rig' : v.type || v.kind || 'ship', v }; } }
    for (const b of this.boats) { if (b.pos.y < -20 || Math.abs(p.x - b.pos.x) + Math.abs(p.z - b.pos.z) > HULL.half * 1.5 + r) continue; /* an upturned hull: a long round back, fuller amidships */ const l = l1.copy(p).sub(b.pos).applyQuaternion(QI.copy(b.q).conjugate()), u = Math.abs(l.z) / (HULL.half + r); if (u >= .97) continue; const f = Math.sqrt(1 - u * u * u), X = (KC * l.x + KS * l.y) / (HULL.beam * f + r), Y = (KC * l.y - KS * l.x - HULL.cy) / (HULL.deep * f + r); if (X * X + Y * Y < 1) { if (o) o.set(KC * X - KS * Y, KS * X + KC * Y, 0).normalize().applyQuaternion(b.q); return { kind: 'hull', v: b }; } }
    if (blocks.length) { const F = this.rig.fall; for (const b of blocks) { const A = b.ab; if (b.dead || p.x < A[0] - r || p.x > A[3] + r || p.y < A[1] - r || p.y > A[4] + r || p.z < A[2] - r || p.z > A[5] + r) continue; if (F.gap(b, p, l2) < r) { if (o) o.set(p.x - b.pos.x, p.y - b.pos.y, p.z - b.pos.z).normalize(); return { kind: 'wreckage', v: b }; } } }
    if (sea && p.y - r < 18 && this.sea.at(p.x, p.z, this.t, W).h > p.y - r) { if (o) o.set(0, 1, 0); return { kind: 'sea', v: null }; } return null;
  },
  // What each rotor is touching now, if anything: { main, tail, boom }, each null or { kind, v, p: where, n: the face it met, s: how fast that point of the helicopter was closing on it, m/s }.
  // The blades themselves go round at some 200 m/s at the tips, so whatever they touch they strike hard: s is for what the rest of the helicopter then does
  // A thin disc (middle c, facing n, R across the half of it, all in the thing's own frame) against one of its boxes: the nearest point of the box that lies in the disc's plane, or null.
  // A wire, a pole, a mast and a jib are all boxes, and far too thin to be found by trying points round the rim
  discBox(c, n, R, thin, b, o) {
    const q = clampTo(o.copy(c), b); for (let i = 0; i < 5; i++) { const d = (q.x - c.x) * n.x + (q.y - c.y) * n.y + (q.z - c.z) * n.z; if (d * d < 1e-6) break; q.addScaledVector(n, -d); clampTo(q, b); }
    const d = (q.x - c.x) * n.x + (q.y - c.y) * n.y + (q.z - c.z) * n.z; if (Math.abs(d) > thin) return null; const x = q.x - c.x - n.x * d, y = q.y - c.y - n.y * d, z = q.z - c.z - n.z * d; return x * x + y * y + z * z < R * R ? q : null;
  },
  // One disc of the helicopter's (its middle and the way it faces, in the helicopter's frame) against the boxes of everything near
  discHit(mid, axis, R, thin, decks, lead = 0) {
    const h = this.heli, cw = h.point(mid, l5).addScaledVector(h.v, lead); for (const v of decks) { if (!v.close) continue; const c = v.local(cw, l6), n = l7.copy(axis).applyQuaternion(h.q).applyQuaternion(QI.copy(v.q).conjugate());
      for (const b of v.close(c, R + 1)) { const q = this.discBox(c, n, R, thin, b, l1); if (!q) continue; const p = v.world(q.x, q.y, q.z, V()), nn = V().copy(cw).sub(p); nn.addScaledVector(l2.copy(axis).applyQuaternion(h.q), -nn.dot(l2)); if (nn.lengthSq() < 1e-6) nn.copy(l2); nn.normalize(); const u = h.velAt(p, V()); if (v.velAt) u.sub(v.velAt(p, l3)); return { kind: v.rig ? 'rig' : v.type || v.kind || 'ship', v, b, p, n: nn, s: Math.max(0, u.dot(nn) * -1) }; } } return null;
  },
  rotors() {
    const h = this.heli, o = { main: null, tail: null, boom: null }, n = l3, P = h.pos, near = this.nearList || (this.nearList = []), bl = this.nearBlocks || (this.nearBlocks = []); near.length = bl.length = 0;
    for (const v of this.decks) { if (v.raft || v.gone || !v.local) continue; if (Math.abs(P.x - v.pos.x) + Math.abs(P.z - v.pos.z) > ((v.span ? v.span * 1.1 : v.half * 1.5) + FAR) * 1.42 || v.tall !== undefined && P.y - FAR > v.pos.y + v.tall + 2) continue; near.push(v); }
    if (this.rig) for (const b of this.rig.fall.blocks) { const A = b.ab; if (!b.dead && P.x > A[0] - FAR && P.x < A[3] + FAR && P.y > A[1] - FAR && P.y < A[4] + FAR && P.z > A[2] - FAR && P.z < A[5] + FAR) bl.push(b); }
    const sea = P.y < FAR + 16, boat = this.boats.some(b => Math.abs(P.x - b.pos.x) + Math.abs(P.z - b.pos.z) < 40 && P.y < b.pos.y + 20); if (!near.length && !bl.length && !sea && !boat) return o;
    const at = (list, r) => { for (const q of list) { const p = h.point(q, l4), c = this.solidNear(p, r, n, near, bl, sea); if (!c) continue; const u = h.velAt(p, V()); if (c.v && c.v.velAt) u.sub(c.v.velAt(p, l5)); return { kind: c.kind, v: c.v, p: p.clone(), n: n.clone(), s: Math.max(0, -u.dot(n)) }; } return null; };
    o.main = this.discHit(HUB, UPY, REACH, THIN, near) || at(MAIN, THIN); o.tail = this.discHit(TAILHUB, SIDE, TREACH, .12, near) || at(TAIL, .12); o.boom = at(BOOM, .42); return o;
  },
  // ---- Losing the main rotor ----
  // Every step, before the helicopter flies: are the blades in anything? If they are, that is the end of flying. There is no hard and soft about it: the tips go round at 200 m/s
  harmStep(t) {
    if (this.blades === undefined) this.blades = 1; const h = this.heli;
    if (this.tailLoss === undefined) this.tailLoss = this.tailSpin = 0;
    if (this.blades && this.downT === null && !this.over && !this.demo && this.rotor > .3) { const r = this.rotors(); if (r.main) this.bladeStrike(r.main);
      else if (this.tailLoss < 1) { if (r.tail) this.tailStrike(r.tail, 1); else if (r.boom && r.boom.s > 1.5 && t > (this.boomT || 0)) { this.boomT = t + .6; this.tailStrike(r.boom, clamp(r.boom.s / 9, .15, 1)); } } }
    this.tailStep();
    if (!this.blades) { this.engine = 0; this.thrust = 0; /* nothing holds it up or holds it level, and with no disc over it there is far less to slow it: it falls as eight tonnes falls */ const sp = h.v.length(); h.f.y += h.m * h.v.y * (.042 + .0062 * sp) * .7;
      /* and on the way down its body may meet what its skids never would: a catwalk, a jib, a pipe rack */ if (sp > 3.4 && t > (this.bodyT || 0)) { const p = h.point(l4.set(0, -.6, 0), l5), c = this.solidNear(p, 2.1, l6); if (c && c.v && c.v.rig && c.v.bay && c.v !== this.skids) { const u = h.velAt(p, l7); if (c.v.velAt) u.sub(c.v.velAt(p, l1)); const vn = -u.dot(l6); if (vn > 3.4) { this.bodyT = t + .5; this.impact(c.v, vn, p.clone()); } } } }
  },
  // The blades have met something (c, from rotors()). They break up and are gone; what turning they had left goes into the airframe, which is swung round and thrown off the thing it hit
  bladeStrike(c) {
    const h = this.heli; this.blades = 0; this.engine = 0; this.thrust = 0; this.hull = 0; this.bladeHit = { t: this.t, kind: c.kind, x: c.p.x, y: c.p.y, z: c.p.z }; this.emit('blades', c.p, 1);
    const arm = l1.copy(c.p).sub(h.pos), push = l2.copy(c.n).multiplyScalar(2.5 + Math.min(4, c.s * .3)); h.v.add(push); h.w.add(l3.crossVectors(arm, push).multiplyScalar(.035)); h.w.addScaledVector(l4.set(0, 1, 0).applyQuaternion(h.q), 2.6 + Dice.roll() * .8);
    const v = c.v; if (v && v.rig && v.bay && this.rig) { v.jolt = 90000; v.hurtAt = c.p.clone(); v.by = { tag: 'blades' }; this.rig.fall.strike(v); v.jolt = 0; } /* the rig's own steel takes it as it takes any other blow */
  },
  // ---- Losing the tail ----
  // The tail rotor has met something and is gone (k = 1), or the boom has been bent or broken by a knock (k, by how hard). Without it there is nothing to hold the airframe against the turning of the main rotor
  tailStrike(c, k) {
    const h = this.heli; this.tailLoss = Math.min(1, this.tailLoss + k); this.tailHit = { t: this.t, kind: c.kind, k, x: c.p.x, y: c.p.y, z: c.p.z }; this.hull = Math.max(.05, this.hull - .18 * k); this.emit('tail', c.p, this.tailLoss); h.w.addScaledVector(l4.set(0, 1, 0).applyQuaternion(h.q), -.9 * k);
    const v = c.v; if (v && v.rig && v.bay && this.rig) { v.jolt = 30000; v.hurtAt = c.p.clone(); v.by = { tag: 'tail' }; this.rig.fall.strike(v); v.jolt = 0; }
  },
  // The spin. It is the main rotor's own turning force that swings the airframe round, so it is as strong as the power being asked of the rotor: lower the lever and go down and it eases, pull it to stop the descent and it winds up again.
  // Flying fast the fin does some of the lost rotor's work, so there is a way down: keep the speed on, come in long and low, and take the power off as the skids touch
  tailStep() {
    if (!this.tailLoss || this.downT !== null || this.parked || !this.blades) { this.tailSpin = 0; return; } const h = this.heli, pw = clamp(this.thrust / G, 0, 1.6) * clamp(1 + h.v.y / 12, .35, 1.3) /* going down takes less power than staying up, and climbing takes more */, ahead = Math.abs(h.v.x * Math.sin(this.yaw) + h.v.z * Math.cos(this.yaw)), fin = clamp((ahead - 9) / 20, 0, .85);
    this.tailSpin += (this.tailLoss * 2.6 * pw * pw * (1 - fin) - this.tailSpin) * (this.landed ? .12 : .04); this.yaw -= this.tailSpin * DT;
    /* and it does not turn about a fixed point: it wanders as it goes round */ const a = this.yaw * .31, k = h.m * Math.min(2.5, this.tailSpin * 1.1); h.f.x += Math.cos(a) * k; h.f.z += Math.sin(a) * k;
  },
  // ---- Coming down on something ----
  // How hard it has come down on a thing, as the push of its whole weight stopping (N s). The thing holds or it does not
  impact(on, vn, at) {
    const h = this.heli, J = h.m * vn; this.fellOn = { t: this.t, kind: on.rig ? 'rig' : on.type || on.kind || 'ship', J, vn, broke: false }; this.emit('crunch', at, clamp(vn / 12, .3, 1.5));
    if (on.rig && on.bay && this.rig) { on.jolt = J * 3; on.hurtAt = at.clone(); on.by = { tag: 'heli' }; on.hurtT = 0; const b = on.bay, hp = b.hp, fell = b.fell, sev = b.severed; this.rig.fall.strike(on); on.jolt = 0; this.fellOn.broke = !fell && (b.fell || b.hp <= 0 || !!b.severed && !sev); this.fellOn.hp = [hp, b.hp]; }
    else if (on.type && STRONG[on.type] !== undefined && J > STRONG[on.type] && !on.caved) { this.fellOn.broke = true; this.cave(on, clamp((J - STRONG[on.type]) / STRONG[on.type], .25, 1)); }
  },
  // A roof that could not take it: the ridge and rafters go, and what was the roof is a hollow of broken timber as deep as the attic was. Whoever stood on it goes down with it
  cave(v, k) { const dry = v.pos.y - this.sea.at(v.pos.x, v.pos.z, this.t, W).h, deep = Math.max(.3, Math.min(k * Math.max(v.hw * (v.pitch || 0), 1.3), dry > 30 ? 9 : dry - .15)); /* no deeper than the water lying in the house lets it go */ v.caved = k; v.cavedIn = deep; for (const b of v.solid) if (b.body) b.y1 -= deep; this.emit('cave', v.pos, k); },
  // How a pilot sees it: is there anything within `room` metres of the main rotor, now or where it will be in `lead` seconds? The same answer as rotors().main, or null.
  // The way out is along n, level; whether the thing is above or below the disc is in `over`
  rotorRoom(room, lead = 0) {
    const h = this.heli, P = h.pos, near = this.roomList || (this.roomList = []); near.length = 0; for (const v of this.decks) { if (v.raft || v.gone || !v.local) continue; if (Math.abs(P.x - v.pos.x) + Math.abs(P.z - v.pos.z) > ((v.span ? v.span * 1.1 : v.half * 1.5) + FAR + room + 12) * 1.42 || v.tall !== undefined && P.y - FAR - room > v.pos.y + v.tall + 2) continue; near.push(v); }
    for (const k of [0, lead]) { const c = near.length && this.discHit(HUB, UPY, REACH + room, THIN + room * .7, near, k); if (c) { c.over = c.p.y - (h.pos.y + h.v.y * k + HUB.y); return c; } if (!lead) break; } return null;
  },
  // Is this point inside the sweep of a turning rotor? 'main', 'tail' or null: for a person, a falling plate, a wire
  inRotor(p, r = 0) {
    const h = this.heli, l = l1.copy(p).sub(h.pos).applyQuaternion(QI.copy(h.q).conjugate()); if (Math.abs(l.y - 3.6) < .35 + r && Math.hypot(l.x, l.z) < REACH + r) return 'main';
    if (Math.abs(l.x - TAILHUB.x) < .25 + r && Math.hypot(l.y - TAILHUB.y, l.z - TAILHUB.z) < TREACH + r) return 'tail'; return null;
  }
};
// What a roof will take from above before it gives, as the push of a weight stopping on it (N s). Eight tonnes set down gently is nothing to any of them; eight tonnes falling ten metres is 110 000
const STRONG = { canopy: 26000, bus: 34000, house: 52000, flat: 420000, tower: 300000, church: 260000, bridge: 900000 }, clamp = Rescue.clamp;
const heliStep0 = Sim.prototype.heliStep, fresh0 = Sim.prototype.fresh, touch0 = Sim.prototype.touchdown, pv = V(), pw = V();
Object.assign(harm, {
  heliStep(c, t) { this.harmStep(t); if (this.tailLoss && c.yaw) c = { ...c, yaw: c.yaw * (1 - this.tailLoss) }; /* the pedals work what is left of the tail rotor */ return heliStep0.call(this, c, t); },
  fresh() { this.blades = 1; this.tailLoss = this.tailSpin = 0; this.bladeHit = this.tailHit = this.fellOn = null; this.airT = 0; return fresh0.call(this); },
  // The moment it meets a deck or a roof: how fast it was closing on it just before
  touchdown() {
    const h = this.heli; pv.copy(h.v); touch0.call(this); const on = this.skids; if (!on) { this.airT = (this.airT || 0) + DT; return; } 
    /* set down still going round: the skids catch, it goes over, and the blades are in the ground */ if (this.blades && this.tailSpin > 1.25 && this.downT === null && !this.over) this.bladeStrike({ kind: on.rig ? 'rig' : on.type || on.kind || 'ship', v: on, p: h.point(l2.set(REACH * .8, 2.2, 0), V()), n: V(0, 1, 0), s: this.tailSpin * 3 });
    const air = this.airT || 0; this.airT = 0; if (air < .25) return;
    const n = on.n || l1.set(0, 1, 0), vn = -(pv.sub(on.velAt ? on.velAt(h.pos, pw) : pw.set(0, 0, 0)).dot(n)); if (vn > 3.4) this.impact(on, vn, h.point(l2.set(0, -2.6, 0), V()));
  }
});
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(harm));
Object.assign(Rescue, { ROTOR: { HUB, REACH, TAILHUB, TREACH } });
})();
