// The rescue ship in the rescue: how it flies, who sits where in it, what its cameras find, and how it joins on to the station by its shaft. What the ship is like (sizes, seats, thrusters, cameras, how it handles) all comes from Space.SHIP; nothing here knows one ship from another.
// Everything happens in the station's own frame. The station turns slowly, so to anybody riding with it the stars go round, and a ship that only drifts seems to slide away sideways.
(function () {
const { DT, clamp, _ } = Rescue, { V, Q, UP } = _, { SHIP, Inside, near, OUT, BOAT } = Space, FLY = SHIP.fly, TN = SHIP.tunnel;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), b1 = V(), b2 = V(), q1 = Q(), q2 = Q(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const MID = V(10, 0, 0), SWAP = .8, TILT = .24 * SHIP.person; // the middle of the station, seconds to change seats, and from somebody's hips up to the middle of their chest
// How near the shaft's ring has to be for the petals to catch: along, across (m), leaning, turned (rad) and closing (m/s)
const CATCH = { along: .12, tilt: .16, turn: .3, speed: .2 }, HOOKS = TN.hooks.length, TURNS = 3, TUBE = 5, LOG = 1, PACE = .15; // PACE: how much faster it may close for each metre there still is
// The seats, and after them the place under the shaft from which it is worked
const SPOTS = [...SHIP.seats.map(q => ({ id: q.id, role: q.role, c: V().copy(q.p).setY(q.p.y + TILT), yaw: q.yaw, cam: q.cam, L: q.L, R: q.R, exit: q.exit, sat: true })), { id: 'tunnel', role: 'tunnel', c: V().copy(TN.lid.c).addScaledVector(TN.axis, -1.15).addScaledVector(TN.fwd, -.62), yaw: Math.atan2(-TN.fwd.x, -TN.fwd.z), exit: V().copy(TN.lid.c).addScaledVector(TN.axis, Math.abs(TN.axis.y) > .7 ? -1.2 : -1.9), sat: false }], TUNNEL = SPOTS.length - 1, PILOT = SPOTS.findIndex(q => q.role === 'pilot');
// Points all over the skin of the hull, for feeling what it touches
const SKIN = []; for (const o of SHIP.boxes) { const n = [o.x1 - o.x0, o.y1 - o.y0, o.z1 - o.z0].map(l => Math.max(1, Math.round(l / 1.15))); for (let i = 0; i <= n[0]; i++) for (let j = 0; j <= n[1]; j++) for (let k = 0; k <= n[2]; k++) { if (i % n[0] && j % n[1] && k % n[2]) continue; const p = V(o.x0 + (o.x1 - o.x0) * i / n[0], o.y0 + (o.y1 - o.y0) * j / n[1], o.z0 + (o.z1 - o.z0) * k / n[2]); if (!SHIP.boxes.some(b => b !== o && p.x > b.x0 && p.x < b.x1 && p.y > b.y0 && p.y < b.y1 && p.z > b.z0 && p.z < b.z1)) SKIN.push(p); } }
const SPAN = Math.max(...SKIN.map(p => p.length()));

class Ship {
  constructor(sim, o) {
    const r = sim.rnd, a = r() * Math.PI * 2, far = o.far ?? (o.n === 1 ? 68 : 88), /* somebody on their own has all of it to do */ h = (r() - .4) * 26; this.sim = sim; this.P = V(Math.cos(a) * far, h, Math.sin(a) * far).add(MID); this.Q = Q(); this.v = V(); this.w = V(); this.mode = 'free'; this.hull = 1; this.air = 1; this.leaks = []; this.assist = o.hold !== false; this.spin = .13 * Math.PI / 180 * (r() < .5 ? -1 : 1) * (.75 + r() * .5); this.turned = 0;
    this.v.copy(MID).sub(this.P).setLength(1.5); this.face(a1.copy(MID).sub(this.P)); this.dogs = this.bleed = 0; this.acc = V(); this.tq = V(); if (!this.tun) this.tun = { reach: TN.reach[0], sx: 0, sz: 0, bx: 0, bz: 0, petals: 0 }; this.hooks = 0; this.crank = null; this.calm = 0; this.touched = false; this.pose = null; this.gap = this.far = 99; this.cams = SHIP.cams.map(() => ({ y: 0, p: 0, z: 1, ir: 0, on: 0 })); this.hitT = -9;
    this.away = this.P.clone(); if (o.far === undefined && !o.front) this.arrive(r); this.inside = new Inside(SHIP); this.inside.holes = this.leaks;
    this.wreck = Array.from({ length: 11 }, (_, i) => { const k = (i + .7) / 11, side = (r() - .5) * 26, p = V().copy(this.away).lerp(MID, .12 + k * .72); p.x += side; p.y += (r() - .5) * 16; p.z += (r() - .5) * 26; return { p, v: V(r() - .5, r() - .5, r() - .5).multiplyScalar(.24), r: .35 + r() * r() * 1.5, q: Q(), spin: V(r() - .5, r() - .5, r() - .5).multiplyScalar(.5), kind: i % 3 }; }).filter(w => near(w.p, this.P) > 27 && sim.st.clear(w.p.x, w.p.y, w.p.z) > 4);
  }
  // Where a rescue begins: tail to the port and some fifteen metres off it, a little to one side, not quite square, and already closing
  arrive(r) { this.arrived = true; const p = this.sim.st.port, n = p.n, s = r() < .5 ? -1 : 1, side = a2.crossVectors(UP, n); this.P.set(0, 0, 0); this.Q.copy(this.square().q).multiply(q1.setFromAxisAngle(UP, s * (.1 + r() * .08))); this.tun = { reach: TN.reach[0] + .5, sx: 0, sz: 0, bx: 0, bz: 0, petals: 0 }; const R = this.ring(V()); this.P.copy(p.p).addScaledVector(n, 15).addScaledVector(side, s * (1.1 + r() * .9)).sub(R); this.P.y += (r() - .5) * 2; this.v.copy(n).multiplyScalar(-.55).addScaledVector(side, -s * .05); this.w.set(0, 0, 0); }
  // Nose along f, level
  face(f) { this.Q.setFromAxisAngle(UP, Math.atan2(-f.x, -f.z)); }
  at(v, o = V()) { return o.copy(v).applyQuaternion(this.Q).add(this.P); }
  dir(v, o = V()) { return o.copy(v).applyQuaternion(this.Q); }
  back(v, o = V()) { return o.copy(v).sub(this.P).applyQuaternion(q1.copy(this.Q).conjugate()); }
  get held() { return this.mode === 'hard'; }
  // The middle of the shaft's ring, and which way it faces
  ring(o = V()) { const t = this.tun, b = a5.copy(TN.at).addScaledVector(TN.axis, t.reach); this.across(t.sx - Math.sin(t.bz * .6) * t.reach, t.sz + Math.sin(t.bx * .6) * t.reach, b); return this.at(b, o); }
  across(x, z, o) { const s = b2.crossVectors(TN.fwd, TN.axis); return o.addScaledVector(s, x).addScaledVector(TN.fwd, -z); } // sideways on the ship, as somebody facing the shaft's front has it
  faces(o = V()) { const t = this.tun; o.copy(TN.axis); this.across(-Math.sin(t.bz), Math.sin(t.bx), o); return this.dir(o.normalize(), o); }
  // Which way round it is to the port: the ship may come in on any of the four quarters, or for a shaft that points level in just the one
  square() { const n = this.sim.st.port.n; if (Math.abs(TN.axis.y) > .7) { const f = this.dir(a1.set(0, 0, -1), a1), a = Math.atan2(-f.x, -f.z), k = Math.round(a / (Math.PI / 2)) * Math.PI / 2; return { off: wrap(a - k), q: Q().setFromAxisAngle(UP, k) }; } const f = this.dir(TN.axis, a1), a = Math.atan2(f.x, f.z), k = Math.atan2(-n.x, -n.z), y = Math.atan2(TN.axis.x, TN.axis.z); return { off: wrap(a - k), q: Q().setFromAxisAngle(UP, k - y) }; }

  // ---------- One step ----------
  // c: the pilot's hands, or null when the seat is empty and the ship keeps its place by itself
  step(c) {
    const S = this.sim, st = S.st; this.turned += this.spin * DT; for (const w of this.wreck) { w.p.addScaledVector(w.v, DT); const l = w.spin.length(); w.q.premultiply(q1.setFromAxisAngle(a1.copy(w.spin).divideScalar(l), l * DT)).normalize(); } this.breathe();
    this.acc.set(0, 0, 0); this.tq.set(0, 0, 0); if (this.mode === 'hard') { const h = st.hatch; if (this.bleed >= 1 || !S.begun) h.tube = Math.min(1, h.tube + DT / (this.bleed >= 1 ? 2 : TUBE)); if (h.tube >= 1 && !this.said) { this.said = true; S.emit('match', h.c, 1, { solid: 1 }); } return; }
    if (c && (Math.abs(c.x) + Math.abs(c.y) + Math.abs(c.lift) + Math.abs(c.up) + Math.abs(c.u) + Math.abs(c.v) > .1)) this.touched = true; this.gap = near(this.P, st.middle || MID) < (st.span || 60) ? this.range() : 60; { const t = this.tun; this.far = this.portGap(); t.petals = clamp(t.petals + (this.far < 6 || this.after || this.tow ? 1 : -1) * DT / 1.5, 0, 1); } // they come up by themselves near a port
    // what the turning does to it, and what the thrusters are asked for, both as the ship has them
    const w = this.spin, F = a4.set(-2 * w * this.v.z + w * w * (this.P.x - MID.x), 0, 2 * w * this.v.x + w * w * (this.P.z - MID.z)), qi = q2.copy(this.Q).conjugate(), P = FLY.push, soft = this.mode === 'soft', near1 = this.pace = clamp(.14 + (Math.min(this.gap, this.portGap()) - 1.2) * PACE, this.tow && this.tow.out > .5 ? .9 : .16, FLY.top), help = !c || this.assist || c.help, A = this.acc;
    if (help) { const idle = !this.touched && (this.gap > 34 || S.dockT === undefined && this.far > 7), X = c ? c.x : 0, Y = c ? clamp(c.y + c.up, -1, 1) : 0, Z = c ? -c.lift : 0; if (!idle) { a1.set(X * Math.min(near1, FLY.top * .55), Y * Math.min(near1, FLY.top * .55), Z * near1); if (S.t < this.freeT) a1.addScaledVector(a2.copy(st.port.n).applyQuaternion(qi), .4); /* just let go of the station: a gentle way off it */ a1.sub(a2.copy(this.v).applyQuaternion(qi)).multiplyScalar(1.1).sub(a3.copy(F).applyQuaternion(qi)); A.copy(a1); } } else A.set(c.x * P.side, clamp(c.y + c.up, -1, 1) * P.up, -c.lift * (c.lift > 0 ? P.ahead : P.back));
    A.x = clamp(A.x, -P.side, P.side); A.y = clamp(A.y, -P.up, P.up); A.z = clamp(A.z, -P.ahead, P.back); 
    this.v.addScaledVector(this.dir(A, a1), DT).addScaledVector(F, DT);
    // turning, in its own axes: nose up, nose left, over to the left
    const T = this.tq, wb = a2.copy(this.w).applyQuaternion(qi); if (help) { const up = this.dir(a1.set(0, 1, 0), a1), rx = a3.set(1, 0, 0).applyQuaternion(this.Q), f = this.dir(b1.set(0, 0, -1), b1), roll = Math.asin(clamp(rx.y, -1, 1)), calm = !c || Math.abs(c.v) < .1, pitch = Math.asin(clamp(f.y, -1, 1)); void up; T.set((c ? c.v * FLY.rate : 0) - (calm ? clamp(pitch * .5, -.12, .12) : 0), c ? -c.u * FLY.rate : 0, -clamp(roll * .6, -.15, .15)).sub(wb).multiplyScalar(2.2); } else T.set(c.v, -c.u, c.roll || 0).multiplyScalar(FLY.turn);
    T.x = clamp(T.x, -FLY.turn, FLY.turn); T.y = clamp(T.y, -FLY.turn, FLY.turn); T.z = clamp(T.z, -FLY.turn, FLY.turn); if (soft) T.multiplyScalar(.4); this.w.addScaledVector(this.dir(T, a1), DT); if (soft) this.sway();
    this.P.addScaledVector(this.v, DT); const l = this.w.length(); if (l > 1e-6) this.Q.premultiply(q1.setFromAxisAngle(a1.copy(this.w).divideScalar(l), l * DT)).normalize(); this.touch(); this.join(); if (this.fetch) this.fetch();
  }
  // ---------- Its own air ----------
  // A hard knock lets some of it out, through a hole small enough for a patch. While it is joined on the hole is in the station's books, and drinks from the station's tanks
  breathe() { const st = this.sim.st; if (this.held) { this.air = st.p[BOAT]; return; } let f = 0; for (const h of this.leaks) { if (h.open) f += h.flow * (1 - h.patch); } this.air = clamp(this.air + (f ? -f / 45 : 1 / 90) * DT, 0, 1); st.p[BOAT] = this.inside.p[BOAT] = this.air; }
  // Where on the inside a wall is bare enough to see a hole and get at it, as near as may be to where the knock came
  bareWall(l) { const R = SHIP.rooms || [SHIP.cabin], m = SHIP.map, y = l.y > 0 ? .3 : 0; let b = null, bn = 1e9; for (const o of R) for (const s of [-1, 1]) for (let z = o.z0 + .45; z <= o.z1 - .4; z += .3) { const x = s < 0 ? o.x0 : o.x1, n = Math.abs(z - l.z) + (s * l.x < 0 ? 3 : 0); if (n > bn || (SHIP.walls || []).some(w => (s < 0 ? w.x0 < x + .2 : w.x1 > x - .2) && y > w.y0 - .25 && y < w.y1 + .25 && z > w.z0 - .3 && z < w.z1 + .3) || m && m.p.x * s > 0 && Math.abs(m.p.z - z) < m.w / 2 + .3 || (SHIP.lockers || []).some(q => q.p.x * s > .9 && Math.abs(q.p.z - z) < q.size[0] / 2 + .25 && Math.abs(q.p.y - y) < q.size[1] / 2 + .2) || SHIP.seats.some(q => Math.abs(q.p.z - z) < .5 && q.p.x * s > 0) || SHIP.hatch.c.x * s > 0 && Math.abs(SHIP.hatch.c.z - z) < 1.2) continue; bn = n; b = { x, y, z, s }; } return b; }
  puncture(p, u) { const w = this.bareWall(this.back(p, V())); if (!w) return; const { s } = w, at = V(w.x, w.y, w.z); if (this.leaks.length > 3 || this.leaks.some(h => h.open && near(h.loc.in, at) < .7)) return; const h = { m: BOAT, ship: true, x: at.x, y: at.y, s, r: .08, flow: .08 + .05 * u, open: true, patch: 0, side: null, in: at, out: V(at.x + s * .25, at.y, at.z), q: V(-s, 0, 0), n: V(s, 0, 0) }; h.loc = { in: h.in.clone(), out: h.out.clone(), q: h.q.clone(), n: h.n.clone() }; this.leaks.push(h); if (this.held) this.landed(h); const S = this.sim; if (S.holed) { const f = S.holed(h); f.p = () => this.held ? h.out : this.at(h.loc.out, f.at || (f.at = V())); f.found = true; f.t = S.t; f.room = BOAT; } }
  landed(h) { const k = h.loc; this.at(k.in, h.in); this.at(k.out, h.out); this.dir(k.q, h.q); this.dir(k.n, h.n); h.x = h.in.x; this.sim.st.holes.push(h); }
  range() { let b = 60; const c = this.sim.st; const m = c.clear(this.P.x, this.P.y, this.P.z); if (m > SPAN + 14) return m - SPAN; for (let i = 0; i < SKIN.length; i += 3) { this.at(SKIN[i], a1); const d = c.clear(a1.x, a1.y, a1.z); if (d < b) b = d; } return b; }
  portGap() { return near(this.ring(a1), this.sim.st.port.p); }

  // ---------- Knocks ----------
  touch() {
    const S = this.sim, st = S.st; if (this.gap < 3 && this.mode === 'free') { let b = 0, bp = null; for (const p of SKIN) { this.at(p, a1); const d = st.clear(a1.x, a1.y, a1.z); if (d < b) { b = d; bp = p; } } if (bp) { this.at(bp, a1); st.off(a1, a2); this.P.addScaledVector(a2, -b); this.bounce(a1, a2, 0); } }
    for (const w of this.wreck) { const p = this.back(w.p, a1); if (p.lengthSq() > (SPAN + w.r) * (SPAN + w.r)) continue; for (const o of SHIP.boxes) { const x = clamp(p.x, o.x0, o.x1), y = clamp(p.y, o.y0, o.y1), z = clamp(p.z, o.z0, o.z1), dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > w.r || d < 1e-4) continue; const n = this.dir(a2.set(-dx / d, -dy / d, -dz / d), a2), at = this.at(a3.set(x, y, z), a3), m = Math.min(.5, w.r * w.r * w.r * .12), u = this.closing(at, n, w.v); w.p.addScaledVector(n, -(w.r - d)); if (u > 0) { this.v.addScaledVector(n, u * m * 1.3); w.v.addScaledVector(n, -u * (1 - m) * 1.4); this.knock(Math.min(2, u * Math.sqrt(m) * .95), at); /* it gives way: bad enough, but no single piece is the end of a ship */ } break; } }
  }
  closing(p, n, v) { const r = b1.copy(p).sub(this.P), k = b2.crossVectors(this.w, r).add(this.v); if (v) k.sub(v); return -(k.x * n.x + k.y * n.y + k.z * n.z); }
  bounce(p, n) { const u = this.closing(p, n); if (u <= 0) return; const r = b1.copy(p).sub(this.P), c = V().crossVectors(r, n), k = 1 + c.lengthSq() / (SHIP.length * SHIP.length / 9), j = u * 1.35 / k; this.v.addScaledVector(n, j); this.w.addScaledVector(c, j / (SHIP.length * SHIP.length / 9)); this.v.multiplyScalar(.96); this.knock(u, p); }
  knock(u, p) { const S = this.sim; if (u < .06 || S.t - this.hitT < .15 && u < .5) return; this.hitT = S.t; S.emit('knock', p, Math.min(1, u / 1.5), { solid: 1, ship: 1 }); if (u < FLY.dent) return; const k = (u - FLY.dent) / (FLY.wreck - FLY.dent); this.hull -= k * k * 1.02 + k * .05; if (u > FLY.hole) { this.puncture(p, u); S.emit('holed', p, 1, { solid: 1, ship: 1 }); } if (this.hull <= 0) { this.hull = 0; S.emit('burst', this.P, 1, { solid: 1 }); S.end('ship'); } }

  // ---------- Joining on ----------
  // The one at the shaft: runs it out and in, slides its ring about and leans it. With the helper on it leans to the port by itself. i.x, i.y: across, i.lift: out and in, i.u, i.v: lean
  shaft(i) {
    const t = this.tun, st = this.sim.st, m = v => clamp(v, -1, 1); if (this.mode === 'free') { t.reach = clamp(t.reach + m(i.lift || 0) * .34 * DT, ...TN.reach); t.sx = clamp(t.sx + m(i.x || 0) * .16 * DT, -TN.slide, TN.slide); t.sz = clamp(t.sz - m(i.y || 0) * .16 * DT, -TN.slide, TN.slide); const g = this.portGap(); if (this.assist || i.help) { if (g < 6) { const n = a1.copy(st.port.n).negate().applyQuaternion(q1.copy(this.Q).conjugate()), s = a2.crossVectors(TN.fwd, TN.axis); const zx = -(n.x * s.x + n.y * s.y + n.z * s.z), zz = -(n.x * TN.fwd.x + n.y * TN.fwd.y + n.z * TN.fwd.z); t.bz += clamp(Math.asin(clamp(zx, -1, 1)) - t.bz, -.12 * DT, .12 * DT); t.bx += clamp(Math.asin(clamp(zz, -1, 1)) - t.bx, -.12 * DT, .12 * DT); } } else { t.bz += m(-(i.u || 0)) * .1 * DT; t.bx += m(-(i.v || 0)) * .1 * DT; } t.bx = clamp(t.bx, -TN.bend, TN.bend); t.bz = clamp(t.bz, -TN.bend, TN.bend); return; }
    if (this.mode !== 'soft' || this.calm < .4) { this.crank = null; return; } // the hooks: one after another round the ring, by winding
    const was = Math.floor(this.hooks), r = Math.hypot(i.x || 0, i.y || 0); if (r > .55) { const a = Math.atan2(i.y, i.x); if (this.crank !== null) { const e = wrap(a - this.crank); if (Math.abs(e) < 2.2) this.hooks += Math.min(Math.abs(e), 1.6) * HOOKS / (Math.PI * 2 * TURNS); } this.crank = a; } else this.crank = null; if (i.use) this.hooks += DT / .42; if (Math.floor(this.hooks) > was) this.sim.emit('hook', this.ring(a1), 1, { solid: 1, ship: 1 }); if (this.hooks >= HOOKS) { this.hooks = HOOKS; this.fast(); }
  }
  // How nearly the ring looks at the port: 1 is straight at it
  ahead() { const r = this.ring(a1), p = a2.copy(this.sim.st.port.p).sub(r).normalize(); return p.dot(this.faces(a3)); }
  // How fast the ring and the port are coming together, and how fast is still safe from here
  closeUp() { const p = this.sim.st.port, r = this.ring(V()); return { v: this.closing(r, p.n), safe: CATCH.speed * .9 + Math.max(0, near(r, p.p) - 1.2) * PACE }; }
  // Has the ring found the port, or only hit it?
  join() {
    if (this.mode !== 'free' || this.gap > 9 || this.sim.t < this.freeT || this.tow) return; const S = this.sim, p = S.st.port, r = this.ring(V()), d = a2.copy(r).sub(p.p), out = d.dot(p.n), side = Math.sqrt(Math.max(0, d.lengthSq() - out * out)); if (out > CATCH.along || out < -.5 || side > .9) return; const lean = Math.acos(clamp(-this.faces(a3).dot(p.n), -1, 1)), sq = this.square(), v = this.closing(r, p.n), wide = S.level.wide; this.tried = { side, lean, turn: sq.off, v };
    if (side < wide && lean < CATCH.tilt && Math.abs(sq.off) < CATCH.turn && Math.abs(v) < CATCH.speed && this.tun.petals > .8) { this.mode = 'soft'; this.calm = 0; this.hooks = 0; this.aim = sq.q; S.emit('soft', r, 1, { solid: 1, ship: 1 }); return; }
    if (out < 0) { this.P.addScaledVector(p.n, -out); if (v > 0) { this.v.addScaledVector(p.n, v * 1.45); this.w.multiplyScalar(.9); this.w.addScaledVector(b1.copy(r).sub(this.P).cross(p.n), v * .02); this.knock(v * .9, r); } }
  }
  // Held by the petals: it swings on them and comes to rest. Pull too hard and they let go
  sway() {
    const S = this.sim, p = S.st.port, t = this.tun, k = DT * .12; t.reach += clamp(Math.max(TN.reach[0] + .15, Math.min(t.reach, 1.5)) - t.reach, -k, k); for (const a of ['sx', 'sz', 'bx', 'bz']) t[a] += clamp(-t[a], -k, k);
    const d = a1.copy(p.p).sub(this.ring(a2)), far = d.length(); q1.copy(this.aim).multiply(q2.copy(this.Q).conjugate()); if (q1.w < 0) q1.set(-q1.x, -q1.y, -q1.z, -q1.w); const e = a3.set(q1.x, q1.y, q1.z).multiplyScalar(2); if (this.hooks < 3 && (far > .42 || e.length() > .42)) { this.mode = 'free'; this.hooks = 0; S.emit('part', this.ring(a1), 1, { solid: 1, ship: 1 }); return; }
    this.v.addScaledVector(d, .95 * DT).multiplyScalar(1 - 1.05 * DT); this.w.addScaledVector(e, 1.6 * DT).multiplyScalar(1 - 1.9 * DT); this.calm = far < .09 && this.v.length() < .07 && e.length() < .08 ? Math.min(2, this.calm + DT) : Math.max(0, this.calm - DT * 2);
  }
  // All hooks home: ship and station are one piece from here on
  fast() { const S = this.sim, p = S.st.port, t = this.tun; t.sx = t.sz = t.bx = t.bz = 0; this.Q.copy(this.aim); this.P.copy(p.p).sub(this.dir(a5.copy(TN.at).addScaledVector(TN.axis, t.reach), a1)); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.mode = 'hard'; this.pose = { P: this.P.clone(), q: this.Q.clone() }; S.st.dock(SHIP, this.pose); S.st.p[BOAT] = this.air; for (const h of this.leaks) this.landed(h); S.pts = null; if (S.dockT === undefined) S.dockT = S.t; this.freeT = undefined; if (S.stow) S.stow(); S.ashore(); S.emit('fast', p.p, 1, { solid: 1, ship: 1 }); }
}

const Aboard = {
  // ---------- Seats ----------
  spotOf(d) { return d.own && d.own.spot >= 0 ? SPOTS[d.own.spot] : null; },
  vacant(k, d) { return !this.crew.some(m => m !== d && !m.gone && m.own.spot === k); },
  worth(k) { return k !== TUNNEL || this.ship.mode !== 'hard' && this.ship.far < 14; }, // nobody needs to stand at the shaft with nothing near it
  nextSpot(d) { const n = SPOTS.length; if (d.own.spot === PILOT && this.worth(TUNNEL) && this.vacant(TUNNEL, d)) return TUNNEL; /* what a pilot on their own needs next */ for (let k = 1; k < n; k++) { const j = (d.own.spot + k) % n; if (this.worth(j) && this.vacant(j, d)) return j; } return -1; },
  // Into a seat: at once, or across the cabin in a moment
  sit(d, k, now) { const o = d.own, z = d.z, to = SPOTS[k]; if (!this.vacant(k, d)) return false; this.letAll(d); const from = o.spot >= 0 ? { c: V().copy(o.lc), y: o.ly } : { c: z.afloat ? V().copy(z.L.c) : this.ship.back(z.c, V()), y: to.yaw }; o.spot = k; o.scope = 0; o.job = o.weld = null; z.task = null; z.held = true; z.at.L = z.at.R = null; if (now) { o.glide = null; o.lc = V().copy(to.c); o.ly = to.yaw; z.off = {}; } else { o.glide = { from, t: 0 }; this.emit('cloth', z.c, .6, { m: BOAT }); } this.look0(d, to.yaw); this.pin(d, now ? 0 : DT); z.born++; return true; },
  look0(d, y) { d.z.yaw = y; d.z.pitch = 0; },
  // Out of it, once the ship is fast to something
  rise(d) { const o = d.own, k = SPOTS[o.spot], z = d.z, S = this.ship; if (k.role === 'pilot' && !S.held) return false; const fly = !S.held, f = fly ? V(-Math.sin(z.yaw), 0, -Math.cos(z.yaw)) : S.dir(a1.set(-Math.sin(z.yaw), 0, -Math.cos(z.yaw)), V()); z.base = null; z.sat = false; o.spot = -1; o.glide = null; o.scope = 0; z.v.set(0, 0, 0); z.held = true; z.room = BOAT; z.inn = true; z.up0 = null; if (fly) { this.float(d); this.dive(() => { this.out(d, k, f); }, true); return true; } this.out(d, k, f); return true; },
  out(d, k, f) { const o = d.own, z = d.z, S = this.ship, c = S.at(k.exit, V()), r = this.st.boat; c.x = clamp(c.x, r.x0 + .62, r.x1 - .62); c.y = clamp(c.y, r.y0 + .7, r.y1 - .75); c.z = clamp(c.z, r.z0 + .62, r.z1 - .62); o.step = { from: V().copy(z.c), to: c, t: 0 }; this.gaze(z, Math.atan2(-f.x, -f.z), 0); z.born++; },
  // On foot in a ship that is under way. Whoever is, lives in the ship's own coordinates: z.L keeps them, exactly, from one step to the next, and where they are in the world is worked out from that
  // Where a limb was, turned into the frame its body is now reckoned in; what it remembers of its own pace starts again
  reframe(o, q) { if (o.p) o.p.applyQuaternion(q); if (o.v) o.v.set(0, 0, 0); o.wn = o.bn = -1; },
  float(d) { const z = d.z, S = this.ship, q = q1.copy(S.Q).conjugate().clone(); z.afloat = true; z.base = S.Q; z.L = { c: S.back(z.c, V()), v: V(), q: Q().copy(q).multiply(z.q), look: V(0, 0, -1), flat: V(0, 0, -1), side: V(1, 0, 0), n: V(0, 1, 0), way: V(), lag: V(), pts: d.all.map(p => { const a = S.back(p, V()); return [a.x, a.y, a.z]; }) }; for (const k in z.off) this.reframe(z.off[k], q); },
  // Runs f with everybody afloat in the ship's coordinates, its rooms in the station's stead and the ship itself at rest at the middle of them, so that nothing else has to know it is moving. keep: take what came of it; otherwise all is put back as it was, to the last figure
  dive(f, keep) {
    const S = this.ship, st = this.st, L = this.dolls.filter(d => d.z.afloat && !d.gone), P = S.P.clone(), qw = S.Q.clone(), K = ['c', 'v', 'q', 'look', 'flat', 'side', 'n', 'way', 'lag'], was = keep ? null : L.map(d => [K.map(k => d.z[k].clone()), d.all.map(p => [p.x, p.y, p.z])]), n = this.events.length; for (const d of L) { const z = d.z; for (const k of K) z[k].copy(z.L[k]); d.all.forEach((p, i) => { [p.x, p.y, p.z] = z.L.pts[i]; }); d.frame(); } this.st = S.inside; S.P.set(0, 0, 0); S.Q.identity(); const out = f(); this.st = st; S.P.copy(P); S.Q.copy(qw);
    if (!keep) { L.forEach((d, j) => { K.forEach((k, i) => d.z[k].copy(was[j][0][i])); d.all.forEach((p, i) => { [p.x, p.y, p.z] = was[j][1][i]; }); d.frame(); }); return out; }
    for (const d of this.dolls) { if (!d.z.afloat || d.gone) continue; const z = d.z; if (!L.includes(d)) continue; for (const k of K) z.L[k].copy(z[k]); d.all.forEach((p, i) => { const a = z.L.pts[i]; a[0] = p.x; a[1] = p.y; a[2] = p.z; }); this.surface(d); } for (const d of L) if (!d.z.afloat && d.own && d.own.spot >= 0) { this.pin(d, 0); this.limbs(d); } /* sat down again */ for (let i = n; i < this.events.length; i++) { const e = this.events[i]; S.at(a1.set(e.x, e.y, e.z), a2); e.x = a2.x; e.y = a2.y; e.z = a2.z; } return out;
  },
  // From where they are in the ship to where that is in the world
  surface(d) { const z = d.z, S = this.ship, L = z.L; S.at(L.c, z.c); z.v.copy(L.v).applyQuaternion(S.Q).add(S.v); z.q.copy(S.Q).multiply(L.q); for (const k of ['look', 'flat', 'side', 'n', 'way']) z[k].copy(L[k]).applyQuaternion(S.Q); z.room = BOAT; d.all.forEach((p, i) => { const a = L.pts[i]; S.at(a1.set(a[0], a[1], a[2]), a2); p.x = a2.x; p.y = a2.y; p.z = a2.z; }); d.frame(); },
  // Joined on: what was the ship's is the station's from here
  ashore() { const S = this.ship, f = S.dir(a1.set(0, 0, -1), a1), a = Math.atan2(-f.x, -f.z); for (const d of this.dolls) { const z = d.z; if (!z.afloat) continue; this.surface(d); z.v.copy(z.L.v).applyQuaternion(S.Q); z.afloat = false; z.base = null; z.L = null; z.yaw += a; for (const k in z.off) this.reframe(z.off[k], S.Q); if (d.own && d.own.step) d.own.step = null; z.at.L = z.at.R = null; z.sw = null; z.born++; } },
  // Where somebody in a seat is: carried by the ship, wherever it goes
  pin(d, dt) {
    const o = d.own, z = d.z, S = this.ship, k = SPOTS[o.spot], g = o.glide; if (g) { g.t = Math.min(1, g.t + DT / SWAP); const u = g.t * g.t * (3 - 2 * g.t), m = Math.sin(u * Math.PI); o.lc.lerpVectors(g.from.c, k.c, u); o.lc.y += m * .12; o.lc.multiplyScalar(1 - m * .0); o.lc.x *= 1 - m * .45; o.ly = g.from.y + wrap(k.yaw - g.from.y) * u; if (g.t >= 1) o.glide = null; } else { o.lc.copy(k.c); o.ly = k.yaw; }
    const p = S.at(o.lc, a1); if (dt) z.v.copy(p).sub(z.c).divideScalar(DT); else z.v.set(0, 0, 0); z.c.copy(p); z.q.copy(S.Q).multiply(q1.setFromAxisAngle(UP, o.ly)).normalize(); z.room = BOAT; z.inn = true; z.held = true; z.gap = 1; z.w = 0; z.afloat = false; z.base = S.Q; z.sat = k.sat && !o.glide; z.grip = k.sat ? k : null;
  },
  // The hands of somebody in a seat
  seated(d, i) {
    const o = d.own, z = d.z, S = this.ship, k = SPOTS[o.spot]; if (i.yaw !== undefined && !o.glide) { z.yaw = i.yaw; z.pitch = clamp(i.pitch || 0, -1.2, 1.2); } this.gazeIn(z, S.Q); if (i.seat && !o.glide && this.t > (o.seatT || 0)) { const n = i.k !== undefined && this.vacant(i.k, d) ? i.k : this.nextSpot(d); if (n >= 0) { o.seatT = this.t + SWAP + .1; this.sit(d, n); return; } }
    if (i.use && !o.spent && !o.glide && k.role === 'camera' || S.held && i.use && !o.spent && !o.glide) { o.spent = true; if (this.rise(d)) return; } if (!i.use) o.spent = false; if (k.role === 'pilot' && i.act && S.held && !o.glide && S.undock) S.undock(); else if (k.role === 'pilot' && i.act && !S.held && !o.glide) o.scope = o.scope ? 0 : 1; if (k.cam !== undefined && !o.glide) { const c = S.cams[k.cam], q = SHIP.cams[k.cam]; if (i.act) o.scope = o.scope ? 0 : 1; c.on = o.scope; if (o.scope && i.cam) { const a = q.fov, M = a[0] / a[1]; c.z = clamp(i.cam.z || 1, 1, M); c.y = clamp(i.cam.y, ...q.yaw); c.p = clamp(i.cam.p, ...q.pitch); c.ir = i.cam.ir ? 1 : 0; } } this.pin(d, DT);
  },
  // Which way they look when their up is the ship's
  gazeIn(z, q) { const c = Math.cos(z.pitch); z.look.set(-Math.sin(z.yaw) * c, Math.sin(z.pitch), -Math.cos(z.yaw) * c).applyQuaternion(q); z.flat.set(-Math.sin(z.yaw), 0, -Math.cos(z.yaw)).applyQuaternion(q); z.side.set(Math.cos(z.yaw), 0, -Math.sin(z.yaw)).applyQuaternion(q); },
  // The ship first, then everybody in it
  sail() {
    const S = this.ship, by = r => this.crew.find(d => d.own.mode === 'on' && d.own.spot === (r === 'pilot' ? PILOT : TUNNEL) && !d.own.glide), hand = d => { const i = d && d.i || {}; return { x: i.x || 0, y: i.y || 0, lift: i.lift || 0, up: i.up || 0, u: i.u || 0, v: i.v || 0, use: i.use, help: i.help }; }, p = by('pilot'), t = by('tunnel'); S.cams.forEach((c, k) => { if (!this.crew.some(d => d.own.scope && SPOTS[d.own.spot] && SPOTS[d.own.spot].cam === k)) c.on = 0; });
    if (p) { const o = p.own; if (S.mode === 'free' && S.far < 15 && !o.close && S.ahead() > .82) { o.close = true; o.scope = 1; } else if (S.far > 20) o.close = false; if (S.held) o.scope = 0; } /* the last of the way in is flown by the picture from the ring, which comes up by itself once */
    if (t) S.shaft(hand(t)); S.step(p ? hand(p) : null); this.find();
  },

  // ---------- What is wrong, and what has been found of it ----------
  // Each has a place, how big it is to look at, and whether it takes heat to see it. Nobody is told of anything until it has been held in a camera for a moment, or somebody has been close to it
  fault(kind, place, p, r, o) { const f = { kind, place, p, r, n: null, heat: false, k: 0, found: false, done: false, ...o }; (this.faults || (this.faults = [])).push(f); return f; },
  // Which way a camera looks, and how much it takes in
  eyeOf(k, o, d) { const S = this.ship, q = SHIP.cams[k], c = S.cams[k]; S.at(q.p, o); d.copy(q.n).applyQuaternion(q1.setFromAxisAngle(a5.crossVectors(q.n, q.up), c.p)).applyQuaternion(q1.setFromAxisAngle(q.up, c.y)); return S.dir(d, d); },
  sees(a, b, r) { const n = 14, S = this.st; for (let i = 1; i < n; i++) { const u = i / n; if (near(a, b) * (1 - u) < r + .35) return true; if (S.clear(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u) < -.12) return false; } return true; },
  // Can a place be seen by a plain camera? By day, yes. At night only in the light of a lamp: the one each camera carries, which shines where it looks, or those in the nose
  lit(p) { if (this.height > 0) return true; const S = this.ship, on = (n, r) => { const d = a5.copy(p).sub(a4), l = d.length(); return l < r && d.dot(b1) > l * n; }; for (let k = 0; k < S.cams.length; k++) if (S.cams[k].on) { this.eyeOf(k, a4, b1); if (on(.973, 85)) return true; } S.at(a4.set(0, -2.05, -7.8), a4); S.dir(b1.set(0, -.07, -1).normalize(), b1); return on(.95, 60); },
  // Whoever is alive in there hears the ship join on, and knocks and calls: that much is known from the start
  heard(f) { return this.dockT !== undefined && this.t > this.dockT + 1.5 && (f.kind === 'people' || f.kind === 'adrift'); },
  // What somebody can tell without going to it: a look through the window of a shut hatch, the plan on a wall for what the station itself keeps an eye on, the board of switches for its lines, and out on the hull whatever stands in plain sight
  glimpse(d, f) {
    const z = d.z, S = this.st, c = z.c, at = (p, far) => { const l = near(c, p); return l < far && ((p.x - c.x) * z.look.x + (p.y - c.y) * z.look.y + (p.z - c.z) * z.look.z) > l * .55; }, m = f.hole ? f.hole.m : f.room ?? (f.job && f.job.m); if (z.room === OUT) { if (f.kind === 'life' || f.kind === 'fire' || f.kind === 'people') return false; const p = f.p(); return at(p, 16) && this.sees(c, p, f.r); } if (z.room === BOAT) return false;
    if (m !== undefined && m >= 0) for (const h of S.hatches) if ((h.a === z.room && h.b === m || h.b === z.room && h.a === m) && at(h.c, 2.6)) return true;
    if (['cable', 'wing', 'pod', 'life'].includes(f.kind)) { for (const q of Space.PLAN.maps) if (q.m === z.room && at(q.p, 2.4)) return true; const b = this.panel && this.panel.l[1]; if (b && f.kind !== 'pod' && f.kind !== 'life' && z.room === b.room && at(b.p, 2.6)) return true; } return false;
  },
  find() {
    const L = this.faults; if (!L) return; for (const f of L) { if (!f.done && f.over && f.over()) { f.done = true; if (f.found) this.emit('ticked', f.p(), 1); } if (f.found || f.done) continue; const p = f.p(); let on = false, e = 0, lit; for (let k = 0; k < this.ship.cams.length; k++) { const c = this.ship.cams[k]; if (!c.on || f.heat && !c.ir || !c.ir && !(lit ??= this.lit(p))) continue; this.eyeOf(k, a1, a2); const d = a3.copy(p).sub(a1), l = d.length(), half = Math.atan(Math.tan(SHIP.cams[k].fov[0] * Math.PI / 360) / c.z), off = Math.acos(clamp(d.dot(a2) / l, -1, 1)); if (off > half * .4 || l > 95 || f.r / (l * Math.tan(half)) < .05) continue; if (this.sees(a1, p, f.heat ? 2.6 : f.r)) { on = true; f.cam = k; } } e = on ? DT / LOG : -DT;
      if (this.heard(f)) e = DT / 1.5; for (const d of this.crew) if (d.own.spot < 0 && d.own.mode === 'on') { const z = d.z, l = near(z.c, p); if (this.glimpse(d, f)) e = DT / .6; else if (f.close) { if (f.close(d)) e = DT / .5; } else if ((f.room === undefined ? l < 5 && (z.room === OUT) === (f.out !== false) : z.room === f.room) && (l < 2 || a3.copy(p).sub(z.c).dot(z.look) > l * .5)) e = DT / .5; } f.k = clamp(f.k + e, 0, 1); if (f.k >= 1) { f.found = true; f.t = this.t; this.emit('found', p, 1); } }
  }
};
Object.assign(Space, { Ship, Aboard, SPOTS, TUNNEL, PILOT, SKIN, CATCH, MID });
})();
