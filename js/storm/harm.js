// What the helicopter's rotors are touching. The main rotor is a disc 16.7 m across turning 3.5 m above the middle of the cabin floor; the tail rotor is a small disc standing on edge
// at the end of the boom, a little to the right. Both are tried against everything solid there is: ships and their masts and cargo, the rig's decks, legs, crane and derrick and the
// pieces of it coming down, the town's roofs, poles and trees, the hillside, rocks, an upturned hull, and the sea. Nothing here changes the game on its own: it only answers.
(function () {
const { Sim, HULL } = Rescue, KC = Math.cos(HULL.roll), KS = Math.sin(HULL.roll), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), l1 = V(), l2 = V(), l3 = V(), l4 = V(), W = {}, NONE = [], FAR = 11.6 /* nothing of the helicopter's is farther than this from its middle */, QI = new THREE.Quaternion(), l5 = V(), l6 = V(), l7 = V(), UPY = V(0, 1, 0), SIDE = V(1, 0, 0), clampTo = (q, b) => { q.x = Math.min(b.x1, Math.max(b.x0, q.x)); q.y = Math.min(b.y1, Math.max(b.y0, q.y)); q.z = Math.min(b.z1, Math.max(b.z0, q.z)); return q; };
const { G, DT } = { G: 9.81, DT: Rescue.DT };
// The main rotor: its hub, and points round two rings, out at the tips and half way in. The blades are thin and ride up a little towards the tips under load
const HUB = V(0, 3.52, 0), REACH = 8.34, THIN = .22, MAIN = [V(0, 3.52, 0)]; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; MAIN.push(V(Math.cos(a) * REACH, 3.72, Math.sin(a) * REACH)); } for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; MAIN.push(V(Math.cos(a) * REACH * .55, 3.62, Math.sin(a) * REACH * .55)); }
// The tail rotor: its hub and four points round its edge, in the plane that stands fore and aft; and the boom that carries it, as three points along it
const TAILHUB = V(.3, 2.03, 10.28), TREACH = 1.3, TAIL = [V(.3, 2.03, 10.28)]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; TAIL.push(V(.3, 2.03 + Math.sin(a) * TREACH, 10.28 + Math.cos(a) * TREACH)); } const BOOM = [V(0, 1.5, 5.2), V(0, 1.7, 7), V(0, 1.9, 8.8)], TAILSEE = [TAILHUB, BOOM[2], BOOM[1]];
// The helicopter's body, as balls: nose, cabin fore and aft, the engine cowl on top, three along the boom and the fin. The skids are the deck code's own (touchdown), and stay so
const BODY = [[0, -.3, -3.7, 1.45, 'nose'], [0, -.1, -1.8, 2.05, 'cabin'], [0, .1, 1.3, 2.05, 'cabin'], [0, 1.7, .3, 1.3, 'engine'], [0, 1.35, 4.6, .75, 'boom'], [0, 1.6, 6.6, .55, 'boom'], [0, 1.85, 8.6, .5, 'boom'], [.1, 2.3, 10.3, .75, 'fin']].map(([x, y, z, r, part], i) => ({ l: V(x, y, z), r, part, i }));
const b1 = V(), b2 = V(), b3 = V(), b4 = V(), b5 = V(), b6 = V(), b7 = V(), bq = new THREE.Quaternion(), HIT = { depth: 0, n: V(), v: null, b: null }, STREET = { kind: 'street' };
// A ball against a box, in the box's own frame: how deep it is in, with the way out in b2. open: the box has no underside to come out of (it stands on the ground or in the water)
function ballBox(l, r, x0, x1, y0, y1, z0, z1, open) {
  const dx = l.x - Math.min(x1, Math.max(x0, l.x)), dy = l.y - Math.min(y1, Math.max(y0, l.y)), dz = l.z - Math.min(z1, Math.max(z0, l.z)), d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r) return 0; if (d2 > 1e-8) { const d = Math.sqrt(d2); b2.set(dx / d, dy / d, dz / d); return r - d; }
  /* its middle is inside the box: out by the nearest face */ let k = 0, m = l.x - x0, e = x1 - l.x; if (e < m) { m = e; k = 1; } e = y1 - l.y; if (e < m) { m = e; k = 3; } if (!open) { e = l.y - y0; if (e < m) { m = e; k = 2; } } e = l.z - z0; if (e < m) { m = e; k = 4; } e = z1 - l.z; if (e < m) { m = e; k = 5; } b2.set(k === 0 ? -1 : k === 1 ? 1 : 0, k === 2 ? -1 : k === 3 ? 1 : 0, k === 4 ? -1 : k === 5 ? 1 : 0); return r + m;
}
const p1 = V(), p2 = V(), p3 = V();
// Not in the helicopter's way: gone already, safe, or sitting in it or on it
// How fast a thing is moving at a point. A loose block of the rig (wreck.js) is asked in its own way: x, y, z and not a point
function velOf(v, p, o) { return v.ab ? v.velAt(p.x, p.y, p.z, o) : v.velAt(p, o); }
function harmSpared(d) { if (d.corpse) return true; /* a body is past killing */ if (d.state === 'pinned' && d.p.hL.w === 0) return true; /* strapped into a seat */ if (d.own) return d.mode === 'dead' || d.mode === 'in' || d.mode === 'out' || d.mode === 'skid' || d.own.holdE > 0 && d.mode === 'off' /* on the hook at the door, held in to it (seats.js doorHold) */ || d.mode === 'sill' || d.mode === 'gun' || d.mode === 'fly' || d.mode === 'held'; return d.state === 'lost' || d.state === 'safe' || d.state === 'aboard' || d.state === 'boarding' || d.state === 'leaving'; }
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
    const h = this.heli, cw = h.point(mid, l5).addScaledVector(h.v, lead); let best = null, bn = 1e9; const small = R < 2; /* the tail rotor: of all it touches, what is nearest its middle, for that is what it is in. The main one is eleven metres across and can be in two things at once: the first found */ for (const v of decks) { if (!v.close) continue; const c = v.local(cw, l6), n = l7.copy(axis).applyQuaternion(h.q).applyQuaternion(QI.copy(v.q).conjugate());
      for (const b of v.close(c, R + 1)) { const q = this.discBox(c, n, R, thin, b, l1); if (!q) continue; const near = q.distanceToSquared(c); if (near >= bn) continue; bn = near; const p = v.world(q.x, q.y, q.z, V()), nn = V().copy(cw).sub(p); nn.addScaledVector(l2.copy(axis).applyQuaternion(h.q), -nn.dot(l2)); if (nn.lengthSq() < 1e-6) nn.copy(l2); nn.normalize(); const u = h.velAt(p, V()); if (v.velAt) u.sub(v.velAt(p, l3)); best = { kind: v.rig ? 'rig' : v.type || v.kind || 'ship', v, b, p, n: nn, s: Math.max(0, u.dot(nn) * -1) }; if (!small) return best; } } return best;
  },
  rotors() {
    const h = this.heli, o = { main: null, tail: null, boom: null }, n = l3, P = h.pos, near = this.nearList || (this.nearList = []), bl = this.nearBlocks || (this.nearBlocks = []); near.length = bl.length = 0;
    for (const v of this.decks) { if (v.raft || v.gone || !v.local) continue; if (Math.abs(P.x - v.pos.x) + Math.abs(P.z - v.pos.z) > ((v.span ? v.span * 1.1 : v.half * 1.5) + FAR) * 1.42 || v.tall !== undefined && P.y - FAR > v.pos.y + v.tall + 2) continue; near.push(v); }
    if (this.rig) for (const b of this.rig.fall.blocks) { const A = b.ab; if (!b.dead && P.x > A[0] - FAR && P.x < A[3] + FAR && P.y > A[1] - FAR && P.y < A[4] + FAR && P.z > A[2] - FAR && P.z < A[5] + FAR) bl.push(b); }
    const sea = P.y < FAR + 16, boat = this.boats.some(b => Math.abs(P.x - b.pos.x) + Math.abs(P.z - b.pos.z) < 40 && P.y < b.pos.y + 20); if (!near.length && !bl.length && !sea && !boat) return o;
    const at = (list, r) => { for (const q of list) { const p = h.point(q, l4), c = this.solidNear(p, r, n, near, bl, sea); if (!c) continue; const u = h.velAt(p, V()); if (c.v && c.v.velAt) u.sub(velOf(c.v, p, l5)); return { kind: c.kind, v: c.v, p: p.clone(), n: n.clone(), s: Math.max(0, -u.dot(n)) }; } return null; };
    o.main = this.discHit(HUB, UPY, REACH, THIN, near) || at(MAIN, THIN); o.tail = this.discHit(TAILHUB, SIDE, TREACH, .12, near) || at(TAIL, .12); o.boom = at(BOOM, .42); return o;
  },
  // ---- Nothing passes through anything ----
  // Everything near enough to the helicopter to be touched by any part of it
  nearDecks() { const P = this.heli.pos, near = this.nearList || (this.nearList = []); near.length = 0; for (const v of this.decks) { if (v.raft || v.gone || !v.local) continue; if (Math.abs(P.x - v.pos.x) + Math.abs(P.z - v.pos.z) > ((v.span ? v.span * 1.1 : v.half * 1.5) + FAR) * 1.42 || v.tall !== undefined && P.y - FAR > v.pos.y + v.tall + 2) continue; near.push(v); } return near; },
  // A ball (middle c, radius r) against everything solid: the deepest it is into anything, with which way out, in HIT. Boxes are met as boxes, on whichever face is nearest; hulls, slopes and hillsides by their own shape.
  // Leaves are not solid to a cabin. Wires and cross-arms are
  ballHit(c, r, near) {
    HIT.depth = 0; HIT.v = HIT.b = null; const take = (d, v, b) => { if (d > HIT.depth) { HIT.depth = d; HIT.n.copy(b2).applyQuaternion(v.q); HIT.v = v; HIT.b = b; } };
    for (const v of near) { const l = v.local(c, b1); if (v.close) for (const b of v.close(l, r + .3)) if (!b.leaves) take(ballBox(l, r, b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, b.y0 <= 0 && !b.slab && !b.air), v, b);
      if (v.rig) { /* a floor of the rig: a slab of steel, with whatever holes have been burnt or broken through it */ if (v.thick && !(v.holes && v.hole[v.cell(l.x, l.z)])) { const top = v.slope(l.x, l.z); take(ballBox(l, r, -v.hw, v.hw, top - v.thick, top, -v.half, v.half, false), v, null); } }
      else if (v.kind === 'roof') { if (v.pitch && !v.cavedIn && !v.bare) { /* a pitched roof is a solid wedge: two slopes that push back square to themselves, and a gable wall at each end */ const k = 1 / Math.hypot(1, v.pitch), sx = l.x < 0 ? -1 : 1, ds = ((v.hw - Math.abs(l.x)) * v.pitch - l.y) * k, dz = Math.abs(l.z) - v.half, ox = Math.abs(l.x) - v.hw; let d = 0;
          /* out past the eave the slope has ended: what is there to meet is its edge. The slope's plane used to carry on down and out through the air, and stopped a nose 4 m short of the house */ if (ox > 0 && ox > l.y * v.pitch) { const oz = Math.max(0, dz), e = Math.hypot(ox, l.y, oz); d = r - e; b2.set(sx * ox / e, l.y / e, (l.z < 0 ? -1 : 1) * oz / e); } else
          if (l.y > -r && ds > -r && dz < r) { if (dz <= 0) { if (ds + r < r - dz) { d = ds + r; b2.set(sx * v.pitch * k, k, 0); } else { d = r - dz; b2.set(0, 0, l.z < 0 ? -1 : 1); } } else if (ds >= 0) { d = r - dz; b2.set(0, 0, l.z < 0 ? -1 : 1); } else { const e = Math.hypot(dz, ds); d = r - e; b2.set(sx * v.pitch * k * -ds / e, k * -ds / e, (l.z < 0 ? -1 : 1) * dz / e); } } take(d, v, null); } /* a flat roof is the top of its own walls, which are a box already */ }
      else if (v.out) { let d = v.out(l, r, b2, false, NONE); if (d > 0 && v.width && v.taper !== undefined && b2.y === 1) { /* a ship or a rock met from the side or end on: out by the nearest way, not up through her deck */ const side = v.width(l.z) + r - Math.abs(l.x), end = v.half + r - Math.abs(l.z); if (side > 0 && side < d && side <= end) { d = side; b2.set(l.x < 0 ? -1 : 1, 0, 0); } else if (end > 0 && end < d) { d = end; b2.set(0, 0, l.z < 0 ? -1 : 1); } } take(d, v, null); } }
    for (const b of this.boats) { if (b.pos.y < -20 || Math.abs(c.x - b.pos.x) + Math.abs(c.z - b.pos.z) > HULL.half * 1.5 + r) continue; const l = b1.copy(c).sub(b.pos).applyQuaternion(QI.copy(b.q).conjugate()), u = Math.abs(l.z) / (HULL.half + r); if (u >= .97) continue; const f = Math.sqrt(1 - u * u * u), A = HULL.beam * f + r, B = HULL.deep * f + r, X = (KC * l.x + KS * l.y) / A, Y = (KC * l.y - KS * l.x - HULL.cy) / B, s = Math.hypot(X, Y); if (s >= 1) continue; const d = (1 - s) * Math.min(A, B); if (d > HIT.depth) { HIT.depth = d; HIT.n.set(KC * X / A - KS * Y / B, KS * X / A + KC * Y / B, 0).normalize().applyQuaternion(b.q); HIT.v = b; HIT.b = null; } }
    return HIT.depth > 0 ? HIT : null;
  },
  // How far into anything any part of the body is now, in metres: for the tests, which hold it to nothing
  bodyIn(o) { const near = this.nearDecks(); let m = 0; for (const B of BODY) { const hit = this.ballHit(this.heli.point(B.l, b3), B.r, near); if (hit && hit.depth > m) { m = hit.depth; if (o) { o.v = hit.v; o.b = hit.b; o.part = B.part; } } } return m; },
  // Each ball of the body is put back outside whatever it is in, and what speed it had into the thing is taken off it there, as a blow on the airframe at that place: it stops, slews and tips as a solid thing does.
  // A blow of any size is passed on: to the helicopter's own part, and to the thing where it was struck
  bodyStep(t) {
    const h = this.heli; if (this.parked || this.demo) return; const near = this.nearDecks(), bed = this.downT !== null && !!this.town; if (!near.length && !this.boats.length && !bed) return; const inv = 1 / h.m, bt = this.blowT || (this.blowT = []);
    /* gone over a few times, since putting one part right can put another wrong */ for (let pass = 0; pass < 4; pass++) { let any = false; for (const B of BODY) { const c = h.point(B.l, b3).addScaledVector(h.v, DT) /* where it is about to be: met before it is in, not after */, hit = this.ballHit(c, B.r, near) || (bed ? this.bedHit(c, B.r) : null); if (!hit) continue; any = true; const n = b4.copy(hit.n), v = hit.v, at = b5.copy(c).addScaledVector(n, -B.r), u = h.velAt(at, b6); if (v && v.velAt) u.sub(velOf(v, at, b7)); const vn = u.dot(n);
      h.pos.addScaledVector(n, Math.min(hit.depth, 1.2) * (pass ? .6 : .9)); if (vn >= 0) continue;
      /* the blow that stops that point of a body of this weight and shape */ const ra = b7.copy(at).sub(h.pos), rn = b1.crossVectors(ra, n).applyQuaternion(bq.copy(h.q).conjugate()); rn.set(rn.x / h.I.x, rn.y / h.I.y, rn.z / h.I.z).applyQuaternion(h.q); const k = inv + b2.crossVectors(rn, ra).dot(n), j = -1.08 * vn / k; h.v.addScaledVector(n, j * inv); h.w.addScaledVector(rn, j);
      /* and it drags along the face */ u.addScaledVector(n, -vn); const ut = u.length(); if (ut > .05) { const jt = Math.min(.45 * j, ut / inv * .5); h.v.addScaledVector(u, -jt * inv / ut); }
      if (-vn > 1.5 && t > (bt[B.i] || 0)) { bt[B.i] = t + .25; this.bodyBlow(B, v, hit.b, at.clone(), n.clone(), -vn, j); } } if (!any) break; }
  },
  // A wreck in the flood lies on the street: the water is only as deep as the street is under it
  bedHit(c, r) { const d = this.town.floor(c.x, c.z) + r - c.y; if (d <= 0) return null; HIT.depth = d; HIT.n.set(0, 1, 0); HIT.v = STREET; HIT.b = STREET; return HIT; },
  // What a blow does to the part of the helicopter that took it. The thing struck gets the same blow (blowOn)
  bodyBlow(B, v, b, at, n, vn, j) {
    const kind = v.rig ? 'rig' : v.type || v.kind || (this.boats.includes(v) ? 'hull' : 'ship'), sev = clamp((vn - 1.5) / 10.5, 0, 1); this.bodyHits = (this.bodyHits || 0) + 1; this.lastBlow = { t: this.t, part: B.part, kind, vn, j }; this.emit('crunch', at, clamp(vn / 10, .3, 1.5));
    if (this.downT === null && !this.over) {
      if (B.part === 'boom' || B.part === 'fin') { if (this.tailLoss < 1 && this.blades) this.tailStrike({ kind, p: at, v: null }, clamp(vn / 9, .15, 1)); }
      else if (B.part === 'engine') { this.engineHp = Math.max(0, this.engineHp - sev * 1.3); if (this.engineHp < .6 && Dice.roll() < (1 - this.engineHp) * 1.2) this.ignite(); }
      else { this.cabinHp = Math.max(0, this.cabinHp - sev); if (vn > 9 && Dice.roll() < (vn - 9) / 8) this.ignite(); }
      this.hull = vn > 12 || this.cabinHp <= 0 ? 0 : Math.max(0, this.hull - sev * .5); }
    /* come down on a thing belly first, it is a weight landing on it as much as a blow */ if (n.y > .6 && vn > 3.4 && !b && !(this.fellOn && this.t - this.fellOn.t < .6)) this.impact(v, vn, at); else this.blowOn(v, b, at, n, vn, j);
  },
  // ---- What is struck takes the same blow, where it was struck ----
  // j is the push of the blow (N s). The rig's steel takes it as it takes any other. In the town a chimney is knocked off its roof, a wire or a cross-arm is cut, a pole or a tree goes over. Walls hold
  blowOn(v, b, at, n, vn, j) {
    if (!v || v.gone) return; if (v.rig) { if (v.bay && this.rig && j > 8000) { v.jolt = j * 3; v.hurtAt = at.clone(); v.by = { tag: 'heli' }; this.rig.fall.strike(v); v.jolt = 0; } return; } if (v.kind !== 'roof') return;
    const cut = keep => { v.solid = v.solid.filter(keep); v.harmN = (v.harmN || 0) + 1; };
    if (b && b.chimney) { if (j > 6000) { cut(x => x !== b); this.emit('debris', at, 1); } }
    else if (b && b.wire) { const sp = this.town && this.town.spans.find(x => x.deck === v && x.wire === b.n); if (sp) { this.town.part(this, sp, ((at.x - sp.a.x) * (sp.b.x - sp.a.x) + (at.z - sp.a.z) * (sp.b.z - sp.a.z)) / ((sp.b.x - sp.a.x) * (sp.b.x - sp.a.x) + (sp.b.z - sp.a.z) * (sp.b.z - sp.a.z))); } else { cut(x => x !== b); this.emit('snap', at, .4); } this.arc(at); } /* the whole cable comes down, parted where it was struck (js/storm/town.js) */
    else if (b && b.arm) { const T = this.town; if (T && T.net) { cut(x => x !== b); if (!b.hv) v.cross = false; v.timber = null; T.loose(this, v, b.hook ? false /* a service pole has no arm, only the hooks at its top: all of its cables */ : b.hv ? 'hv' : 'lv'); } else cut(x => !x.wire && !x.arm); this.emit('snap', at, .7); this.arc(at); }
    else if (v.type === 'pole' && j > 40000 && !v.trafo) { if (!v.felled) { const h = this.heli.v, x = v.pos.x - at.x, z = v.pos.z - at.z, far = Math.hypot(x, z) > 1 /* a blast, not a knock */, flat = Math.hypot(n.x, n.z) > .3; this.town.topple(this, v, far ? x : flat ? -n.x : h.x, far ? z : flat ? -n.z : h.z, Math.min(1.5, j / 60000)); } } /* it goes over away from the blow, and everything tied to it comes down (js/storm/town.js) */
    else if (v.type === 'tree' && j > 60000) { v.gone = true; v.felled = { t: this.t, x: n.x, z: n.z }; this.emit('snap', at, 1); }
  },
  // A power line parting on the airframe arcs across it, and may set it alight
  arc(at) { this.emit('arc', at, 1); if (this.heli.pos.distanceTo(at) < 13 && Dice.roll() < .35) this.ignite(); },
  // ---- People ----
  // Anybody who meets a turning rotor is killed at once and thrown. Anybody the helicopter is dropped on is killed; anybody it runs into or is set down on is knocked over or killed, by how fast. Those sitting in it or on it are not in its way
  peopleStep() {
    if (this.demo || this.over) return; const h = this.heli, turning = this.blades && this.rotor > .3, moving = h.v.lengthSq() > .3 || h.w.lengthSq() > .05; if (!turning && !moving) return;
    for (const d of this.dolls) { const c = d.f.c; if (Math.abs(c.x - h.pos.x) + Math.abs(c.z - h.pos.z) > 24 || Math.abs(c.y - h.pos.y) > 9 || harmSpared(d) || d.thrownT > this.t /* just out of the wreck, and not from under it */) continue;
      if (turning) { const hit = this.inRotor(d.p.hd, .2) || this.inRotor(c, .25) || this.inRotor(d.p.hL, .12) || this.inRotor(d.p.hR, .12); if (hit) { /* thrown the way the blade was going */ const r = p1.copy(c).sub(h.pos), up = p2.set(0, 1, 0).applyQuaternion(h.q); if (hit === 'main') p3.crossVectors(up, r).normalize().multiplyScalar(11).addScaledVector(up, 3); else p3.set(1, .3, 0).applyQuaternion(h.q).multiplyScalar(8); this.harmKill(d, hit === 'main' ? 'rotor' : 'tail rotor', p3.add(h.v)); continue; } }
      if (!moving || d.own && d.mode !== 'free' || d.own && this.t - (d.own.diveT == null ? -9 : d.own.diveT) < 1.2 /* leaving it in a dive (owner, 2 Jan: 'dies immediately if diving directly from the seat'): they go straight down and no longer carry its speed, so with it flying at over 5 m/s the cabin they had just left counted as striking them */ || !d.own && (d.state === 'hung' || d.state === 'carried')) continue; /* on the wire they are meant to be against the cabin */
      for (const B of BODY) { const b = h.point(B.l, p1), top = d.p.hd, dc = b.distanceTo(c), dh = Math.hypot(b.x - top.x, b.y - top.y, b.z - top.z); if (Math.min(dc, dh) > B.r + .22) continue; const u = h.velAt(c, p2), q = d.p.hL; u.x -= q.vx || 0; u.y -= q.vy || 0; u.z -= q.vz || 0; const sp = u.length(), under = b.y > c.y + .4 && u.y < -2.5 && d.state !== 'water'; /* set down on at a walking pace they are pushed over and out from under it; dropped on, they are under it */
        if (under || sp > 5) this.harmKill(d, under ? 'landed on' : 'struck', u.clone(), sp); else if (sp > .8) this.knock(d, u.multiplyScalar(.6), 1.2); break; } }
  },
  // Killed by the helicopter. Their body is thrown with what struck it (v). Crew are dead as the game has it for crew; anybody else is lost
  harmKill(d, by, v, sp = 0) {
    if (d.corpse || (d.own ? d.mode === 'dead' : d.state === 'lost')) return false; (this.harmDead || (this.harmDead = [])).push({ t: this.t, who: d.name || 'rescuer', by, crew: !!d.own, sp }); this.emit('struck', d.f.c, 1);
    if (d.own) this.die(d); else { this.slack0(d); for (const m of this.swimmers) this.as(m, () => { if (this.tows.includes(d)) { this.loosen(d); this.freed(d); } }); d.snag = null; d.tail = null; d.state = 'lost'; this.emit('lost', d.f.c, 1); }
    if (v) for (const q of d.all) { q.vx += v.x; q.vy += v.y; q.vz += v.z; } d.down = Math.max(d.down || 0, 9); d.rise = 0; return true;
  },
  // Is anybody standing under it, within `deep` metres below the skids? What a pilot sees looking down before landing
  underfoot(deep = 6) { const h = this.heli; for (const d of this.dolls) { if (harmSpared(d) || d.own && d.mode !== 'free' || !d.own && d.state !== 'deck' && d.state !== 'held' && d.state !== 'hull') continue; const c = d.f.c, y = h.pos.y - 2.62 - c.y; if (y < -1 || y > deep) continue; const l = p1.copy(c).sub(h.pos).applyQuaternion(QI.copy(h.q).conjugate()); if (Math.abs(l.x) < 2.6 && l.z > -5.4 && l.z < 3.6) return d; } return null; },
  // ---- Fire ----
  // The engine or the fuel has been hit and it is alight. A burning engine loses its power, and the fire reaches the fuel in its own time: sooner in a wreck than in the air, and at once if it comes down hard
  ignite() { if (this.fireT || this.heliBlown) return; this.fireT = DT; this.fuse = this.downT !== null || !this.blades ? 3 + Dice.roll() * 9 : 18 + Dice.roll() * 25; this.emit('fire', this.heli.pos, 1); },
  fireStep() {
    if (!this.fireT) return; const h = this.heli; this.fireT += DT; if (h.pos.y + 1.6 < this.sea.at(h.pos.x, h.pos.z, this.t, W).h) { this.fireT = 0; this.fuse = null; return; } /* under the water it is out */
    if (this.downT === null) this.engineHp = Math.max(0, this.engineHp - DT / 22); if ((this.fuse -= DT) <= 0) this.explode();
  },
  explode() {
    const h = this.heli, at = h.point(l4.set(0, .6, .8), V()); this.heliBlown = { t: this.t, x: at.x, y: at.y, z: at.z }; this.fireT = 0; this.fuse = null; this.hull = 0; this.engine = this.thrust = 0; this.cabinHp = this.engineHp = 0; if (this.blades) { this.blades = 0; this.bladeHit = { t: this.t, kind: 'fire', x: at.x, y: at.y, z: at.z }; this.emit('blades', at, 1); }
    this.emit('explode', at, 1); h.v.y += 2.5; for (const d of this.dolls) { if (d.own ? d.mode === 'dead' : d.state === 'lost' || d.state === 'safe') continue; const c = d.f.c, r = p1.copy(c).sub(at), n = r.length(); if (n > 18 || !d.own && (d.state === 'aboard' || d.state === 'boarding') /* those inside are the crash's own business */ || d.own && d.mode !== 'free' && d.mode !== 'off') continue; r.y += 1.2; r.normalize(); if (n < 9) this.harmKill(d, 'explosion', r.multiplyScalar(11 - n * .6)); else this.knock(d, r.multiplyScalar(5 - n * .2), 1.6); } h.w.x += (Dice.roll() - .5) * 3; h.w.z += (Dice.roll() - .5) * 3;
    /* and what it stands on or beside takes the blast */ for (const v of this.nearDecks().slice()) { const l = v.local(at, b1); if (v.rig) { if (Math.abs(l.x) < v.hw + 6 && Math.abs(l.z) < v.half + 6 && Math.abs(l.y) < 7) this.blowOn(v, null, at, UPY, 20, 60000); } else if (v.kind === 'roof') { if (v.bare) { if (Math.hypot(l.x, l.z) < 7 && l.y < 7) this.blowOn(v, null, at, b2.set(v.pos.x - at.x, 0, v.pos.z - at.z).normalize().clone(), 20, 70000); } else if (Math.abs(l.x) < v.hw + 1 && Math.abs(l.z) < v.half + 1 && l.y > -1 && l.y < 6) { for (const x of v.solid.slice()) if (x.chimney) this.blowOn(v, x, at, UPY, 20, 9000); if (STRONG[v.type] !== undefined && STRONG[v.type] < 100000 && !v.caved) this.cave(v, .6); } } }
  },
  // Coming down hard: the skids take it first, then the cabin floor. With the skids gone there is nothing to stand on: put down with any speed on, it goes over
  landBlow(vn) {
    if (this.downT !== null || this.over) { if (this.fireT && vn > 5) this.fuse = Math.min(this.fuse, .3); return; }
    this.skidHp = Math.max(0, this.skidHp - (vn - 3.4) / 4); if (vn > 6) this.cabinHp = Math.max(0, this.cabinHp - (vn - 6) / 8); this.hull = vn > 13 || this.cabinHp <= 0 ? 0 : Math.max(0, this.hull - (vn - 3.4) * .06);
    if (this.fireT) this.fuse = Math.min(this.fuse, .3); else if (vn > 9 && Dice.roll() < (vn - 9) / 6) { this.ignite(); if (vn > 14) this.fuse = .2 + Dice.roll(); }
  },
  // ---- Losing the main rotor ----
  // Every step, before the helicopter flies: are the blades in anything? If they are, that is the end of flying. There is no hard and soft about it: the tips go round at 200 m/s
  harmStep(t) {
    if (this.blades === undefined) this.blades = 1; const h = this.heli;
    if (this.tailLoss === undefined) this.tailLoss = this.tailSpin = 0; if (this.cabinHp === undefined) { this.cabinHp = this.engineHp = this.skidHp = 1; this.fireT = 0; this.fuse = null; this.heliBlown = null; }
    if (this.blades && this.downT === null && !this.over && !this.demo && this.rotor > .3) { const r = this.rotors(); if (r.main) this.bladeStrike(r.main);
      else if (this.tailLoss < 1) { if (r.tail) this.tailStrike(r.tail, 1); else if (r.boom && r.boom.s > 1.5 && t > (this.boomT || 0)) { this.boomT = t + .6; this.tailStrike(r.boom, clamp(r.boom.s / 9, .15, 1)); } } }
    this.tailStep(); this.fireStep(); this.peopleStep();
    /* a hurt engine gives what it has left; one burnt out gives nothing */ if (this.engineHp < 1 && this.blades && this.downT === null) { this.engine = Math.min(this.engine, .5 + .5 * this.engineHp); if (this.engineHp <= 0 && this.fireT) this.engine *= .985; }
    if (!this.blades) { this.engine = 0; this.thrust = 0; /* nothing holds it up or holds it level, and with no disc over it there is far less to slow it: it falls as eight tonnes falls */ const sp = h.v.length(); h.f.y += h.m * h.v.y * (.042 + .0062 * sp) * .7;
      /* and on the way down its body may meet what its skids never would: a catwalk, a jib, a pipe rack */ if (sp > 3.4 && t > (this.bodyT || 0)) { const p = h.point(l4.set(0, -.6, 0), l5), c = this.solidNear(p, 2.1, l6); if (c && c.v && c.v.rig && c.v.bay && c.v !== this.skids) { const u = h.velAt(p, l7); if (c.v.velAt) u.sub(c.v.velAt(p, l1)); const vn = -u.dot(l6); if (vn > 3.4) { this.bodyT = t + .5; this.impact(c.v, vn, p.clone()); } } } }
  },
  // The blades have met something (c, from rotors()). They break up and are gone; what turning they had left goes into the airframe, which is swung round and thrown off the thing it hit
  bladeStrike(c) {
    const h = this.heli; this.blades = 0; this.engine = 0; this.thrust = 0; this.hull = 0; this.bladeHit = { t: this.t, kind: c.kind, x: c.p.x, y: c.p.y, z: c.p.z }; this.emit('blades', c.p, 1);
    const arm = l1.copy(c.p).sub(h.pos), push = l2.copy(c.n).multiplyScalar(2.5 + Math.min(4, c.s * .3)); h.v.add(push); h.w.add(l3.crossVectors(arm, push).multiplyScalar(.035)); h.w.addScaledVector(l4.set(0, 1, 0).applyQuaternion(h.q), 2.6 + Dice.roll() * .8);
    const v = c.v; if (v && v.rig && v.bay && this.rig) { v.jolt = 90000; v.hurtAt = c.p.clone(); v.by = { tag: 'blades' }; this.rig.fall.strike(v); v.jolt = 0; } /* the rig's own steel takes it as it takes any other blow */ else if (v && !v.rig) this.blowOn(v, c.b, c.p.clone(), c.n.clone(), 30, 12000); /* a wire is cut, a chimney knocked off */
  },
  // ---- Losing the tail ----
  // The tail rotor has met something and is gone (k = 1), or the boom has been bent or broken by a knock (k, by how hard). Without it there is nothing to hold the airframe against the turning of the main rotor
  tailStrike(c, k) {
    const h = this.heli; this.tailLoss = Math.min(1, this.tailLoss + k); this.tailHit = { t: this.t, kind: c.kind, k, x: c.p.x, y: c.p.y, z: c.p.z }; this.hull = Math.max(.05, this.hull - .18 * k); this.emit('tail', c.p, this.tailLoss); h.w.addScaledVector(l4.set(0, 1, 0).applyQuaternion(h.q), -.9 * k);
    const v = c.v; if (v && v.rig && v.bay && this.rig) { v.jolt = 30000; v.hurtAt = c.p.clone(); v.by = { tag: 'tail' }; this.rig.fall.strike(v); v.jolt = 0; } else if (v && !v.rig && k >= 1) this.blowOn(v, c.b, c.p.clone(), l1.set(0, 1, 0).clone(), 10, 5000);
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
    const bl = this.roomBlocks || (this.roomBlocks = []), F = FAR + room + 12; bl.length = 0; if (this.rig) for (const b of this.rig.fall.blocks) { const A = b.ab; if (!b.dead && P.x > A[0] - F && P.x < A[3] + F && P.y > A[1] - F && P.y < A[4] + F && P.z > A[2] - F && P.z < A[5] + F) bl.push(b); }
    for (const k of [0, lead]) { const c = near.length && this.discHit(HUB, UPY, REACH + room, THIN + room * .7, near, k); if (c) { c.over = c.p.y - (h.pos.y + h.v.y * k + HUB.y); return c; }
      /* and what has fallen and lies about: wreckage is as hard as what it came off */ if (bl.length) for (const q of MAIN) { const p = h.point(q, l4).addScaledVector(h.v, k), w = this.solidNear(p, THIN + room * .7, l3, NONE, bl, false); if (w) return { kind: w.kind, v: w.v, p: p.clone(), n: V(l3.x, 0, l3.z).normalize(), over: l3.y < -.5 ? 1 : 0 }; } if (!lead) break; } return null;
  },
  // The same for the tail: the boom and the tail rotor, now and where they will be in `lead` seconds, counting the swing of a turn. Call rotorRoom first: it is what has looked round. n is the way out, at the part that is close
  tailRoom(room, lead = 0) {
    const h = this.heli, P = h.pos, near = this.roomList || NONE, bl = this.roomBlocks || NONE; if (!near.length && !bl.length) return null;
    for (const k of [0, lead]) { const a = h.w.y * k, ca = Math.cos(a), sa = Math.sin(a); for (const q of TAILSEE) { const p = h.point(q, l4), x = p.x - P.x, z = p.z - P.z; p.x = P.x + x * ca + z * sa + h.v.x * k; p.z = P.z - x * sa + z * ca + h.v.z * k; p.y += h.v.y * k; const c = this.solidNear(p, (q === TAILHUB ? TREACH : .45) + room, l3, near, bl, false); if (c) return { kind: c.kind, v: c.v, p: p.clone(), n: l3.clone(), at: h.point(q, V()) }; } if (!lead) break; } return null;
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
  heliStep(c, t) { this.harmStep(t); if (this.tailLoss && c.yaw) c = { ...c, yaw: c.yaw * (1 - this.tailLoss) }; /* the pedals work what is left of the tail rotor */ if (this.cabinHp < 1 && (c.x || c.y)) { const k = .3 + .7 * this.cabinHp; c = { ...c, x: c.x * k, y: c.y * k }; } /* and with the cabin crushed in the stick is heavy: it gives less for the same push */ return heliStep0.call(this, c, t); },
  fresh() { this.blades = 1; this.tailLoss = this.tailSpin = 0; this.cabinHp = this.engineHp = this.skidHp = 1; this.fireT = 0; this.fuse = null; this.heliBlown = null; this.lastBlow = null; this.blowT = []; this.bladeHit = this.tailHit = this.fellOn = null; this.airT = 0; return fresh0.call(this); },
  // The moment it meets a deck or a roof: how fast it was closing on it just before
  touchdown() {
    const h = this.heli; pv.copy(h.v); touch0.call(this); this.bodyStep(this.t); const on = this.skids; if (!on) { this.airT = (this.airT || 0) + DT; return; } 
    /* set down still going round: the skids catch, it goes over, and the blades are in the ground */ if (this.blades && this.tailSpin > 1.25 && this.downT === null && !this.over) this.bladeStrike({ kind: on.rig ? 'rig' : on.type || on.kind || 'ship', v: on, p: h.point(l2.set(REACH * .8, 2.2, 0), V()), n: V(0, 1, 0), s: this.tailSpin * 3 });
    const air = this.airT || 0; this.airT = 0; if (air < .25) return;
    const n = on.n || l1.set(0, 1, 0), u = pv.sub(on.velAt ? velOf(on, h.pos, pw) : pw.set(0, 0, 0)), vn = -u.dot(n), lat = u.addScaledVector(n, vn).length(); if (vn > 3.4) { this.landBlow(vn); if (!(this.fellOn && this.t - this.fellOn.t < .6)) this.impact(on, vn, h.point(l2.set(0, -2.6, 0), V())); }
    if (this.blades && this.skidHp <= 0 && this.downT === null && !this.over && (vn > 1.5 || lat > 1.2)) this.bladeStrike({ kind: on.rig ? 'rig' : on.type || on.kind || 'ship', v: on, p: h.point(l2.set(3, 0, 0), V()), n: V(0, 1, 0), s: 0 });
  }
});
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(harm));
Object.assign(Rescue, { BODY, ROTOR: { HUB, REACH, TAILHUB, TREACH } });
})();
