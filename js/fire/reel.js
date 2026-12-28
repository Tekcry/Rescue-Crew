// Hose reels and things that fall. A reel is a heavy spool you carry in both hands. Couple it to an outlet and it stays there: you walk off with
// the nozzle and the hose runs out behind you, lies where it lands, drags round corners and stops you when it is all out. Walk back along it and
// the slack winds in. Take the coupling off and the whole hose winds back to the spool, where it stands, and then the spool can be carried on.
(function () {
const { DT, clamp, _ } = Rescue, { V, G } = _, { F } = Fire, FLIGHT = Fire.FLIGHT || { z0: -1.5, z1: -5, rise: F / 2 }, STEP = FLIGHT.rise / 11; /* eleven steps to a flight, as they are drawn */
const SEG = .3, LEAD = 1.25, TURN = .85, RAD = .05, LONG = { hose: 18, supply: 13 }; // a length of the chain, the free span from the floor up to the holder's side, the most it turns from one length to the next (it bends, it does not fold), half its thickness, and how much is on each spool

class Reel {
  constructor(sim, id, kind, at) { Object.assign(this, { sim, id, reel: kind, max: LONG[kind], src: null, on: false, fog: false, by: null, fixed: false, loose: false, hung: false, seat: null, len: 0, taut: false, tug: 0, over: 0, ox: 0, oz: 0, spin: 0, turn: 0, yaw: id * .7, face: 0, drop: 0, r: kind === 'supply' ? .36 : .29, n: [], still: 0, wind: 0, wait: 0, tr: new Float32Array(48), tn: 0, cx: 0, cz: 0, seen: false, caught: false, lost: false, pay: false, held: false, psi: 0, whip: 0, jerk: 0, ran: false, mate: null, hurtBy: null, rad: kind === 'supply' ? .075 : RAD }); this.arm = V(); this.mark = V(); this.p = V(at.x, at.y + this.r, at.z); this.tip = this.p.clone(); this.home = this.p.clone(); this.arm.copy(this.p); } // arm: where it passes the holder, at the waist under the right arm. From there it goes forward to the nozzle and down to the floor behind
  get half() { return (this.reel === 'supply' ? .3 : .2) / 2 + .1; } // from the middle out to a grip
  // What it is good for right now: dry until it is coupled to something
  get kind() { return this.reel === 'supply' ? 'supply' : !this.src ? 'dry' : this.src.startsWith('pipe') ? 'pipe' : 'truck'; }
  get wet() { return this.kind === 'pipe' || this.kind === 'truck'; }
  get full() { return !this.n.length; } // all wound on, so it can be carried
  get grab() { return this.src ? this.tip : this.p; } // where to take hold of it: the nozzle once it is coupled, the spool until then
  get ready() { return !this.by && !this.fixed && (!!this.src || this.full); }
  get left() { return Math.max(0, this.max - this.len); } // how much is still on the spool
  couple(src, seat, face = 0) { this.src = src; this.seat = V(seat.x, seat.y, seat.z); this.face = face; this.hung = true; this.n = [this.node(this.by ? this.seat : this.p)]; this.n[0].fix = true; this.tip.copy(this.p); this.still = 0; if (!this.by) this.slack(); }
  uncouple() { if (this.by) { this.by.own.hose = null; this.by = null; } this.src = null; this.on = false; this.psi = this.whip = 0; this.fixed = false; this.still = 0; this.wind = .3; this.taut = false; this.tug = this.over = 0; if (!this.loose) this.slack(); } // the spring takes it all back
  // The loose end: in someone's hands, or lying where it was dropped
  slack() { if (this.loose) return; this.loose = true; this.n.push(this.node(this.tip)); }
  take(d) { this.whip = this.psi = 0; if (this.loose && this.src) { this.loose = false; if (this.n.length > 1) this.n.pop(); } this.by = d; this.on = false; this.still = 0; this.tn = 0; this.seen = this.caught = false; }
  release() { this.by = this.mate = null; this.on = false; if (!this.whip) this.psi = 0; this.drop = 0; this.still = 0; this.taut = false; this.tug = this.over = 0; if (this.src) { const n = this.n; if (this.held && n.length && !this.sight(this.sim.tower, n[n.length - 1], this.tip)) this.tip.copy(this.arm); this.slack(); } this.held = false; }
  node(q) { return { x: q.x, y: q.y, z: q.z, px: q.x, py: q.y, pz: q.z, sx: q.sx ?? q.x, sz: q.sz ?? q.z, hit: false }; }
  // Does it run through this doorway? Then the door cannot shut on it
  through(p) { const n = this.n, X = p.wall.along === 'x', at = p.wall.at, y = p.k * F, N = n.length + (this.loose || !n.length ? 0 : 1); for (let i = 1; i < N; i++) { const a = n[i - 1], b = i < n.length ? n[i] : this.tip, u = (X ? a.z : a.x) - at, v = (X ? b.z : b.x) - at; if (u * v > 0 && Math.abs(u) > .14 && Math.abs(v) > .14) continue; const k = Math.abs(u - v) < 1e-6 ? .5 : clamp(u / (u - v), 0, 1), w = (X ? a.x + (b.x - a.x) * k : a.z + (b.z - a.z) * k) - p.c, h = a.y + (b.y - a.y) * k - y; if (Math.abs(w) < p.w / 2 && h > -.2 && h < p.y1 + .1) return true; } return false; }
  step() {
    const T = this.sim.tower, n = this.n, p = this.p, t = this.tip, g = this.arm, d = this.by, S = this.sim, x0 = t.x, y0 = t.y, z0 = t.z; let moved = false;
    if (this.src) { p.lerp(this.seat, .2); this.yaw += Math.atan2(Math.sin(this.face - this.yaw), Math.cos(this.face - this.yaw)) * .2; }
    else if (d) { // both arms round it, against the stomach
      const f = d.f, k = d.own.mode === 'on' ? .45 : 1, g = d.face2 || f.fwd; this.hung = false; p.x += (f.c.x + g.x * .47 - p.x) * k; p.y += (f.c.y + .07 - p.y) * k; p.z += (f.c.z + g.z * .47 - p.z) * k; this.yaw = Math.atan2(-g.x, -g.z); this.drop = 0;
    } else if (!this.hung) { const y = T.floor(p.x, p.y, p.z) + this.r; if (p.y > y + .002) { this.drop -= G * DT; p.y = Math.max(y, p.y + this.drop * DT); if (p.y === y) { if (this.drop < -2.5) S.emit('down', p, .6); this.drop = 0; } } else p.y = y; }
    if (!n.length) { t.copy(p); g.copy(p); this.held = false; this.len = 0; this.taut = false; this.tug = this.over = 0; this.turn *= .9; this.spin += this.turn * DT; return; }
    if (n[0].fix) { n[0].x = p.x; n[0].y = p.y - this.r * .8; n[0].z = p.z; }
    this.held = false; if (d && this.src) { const o = d.own, f = d.f; if (o.mode === 'on') { t.copy(o.nozzle).addScaledVector(this.psi > .02 ? o.jet : f.fwd, -.16); g.copy(f.hip).addScaledVector(f.right, .25).addScaledVector(f.fwd, -.1); g.y += .06; this.held = true; } else { t.copy(f.c); g.copy(t); } } else { if (this.loose) { const e = n[n.length - 1]; t.set(e.x, e.y, e.z); } g.copy(t); }
    moved = Math.hypot(t.x - x0, t.y - y0, t.z - z0) > .004; this.wait = Math.max(0, this.wait - DT); const was = this.tug > 0; this.tug = Math.max(0, this.tug - DT); this.over = 0;
    if (moved || this.ver !== T.version || !this.src || this.on !== this.was || this.whip > 0) this.still = 0; this.ver = T.version; this.was = this.on; if (this.jerk > 0) this.stiffen(T); if (this.whip > 0) this.thrash(); let feed = 0;
    if (this.still < 45) {
      const room = (n.length - 1) * SEG + LEAD < this.max;
      if (!this.src) { if ((this.wind -= DT) <= 0) { this.wind = .03; n.pop(); feed = -1; if (n.length < 2) { n.length = 0; this.loose = false; this.len = 0; t.copy(p); S.emit('couple', p, .6); return; } } }
      else if (d && !this.fixed) {
        // The hose is laid where you walked, not in a line from where it was to where you are: your last few steps are remembered, and each new
        // length goes down on them. So it goes through the doorway you went through and round the corner you went round
        const H = d.f.hip, rx = H.x, rz = H.z, ry = this.ground(T, rx, H.y - .3, rz) + RAD, tr = this.tr; let l = n[n.length - 1]; const q = n[n.length - 2];
        // come back over the last of it and that length winds in: some of the hose just behind the end is as near to you as the end is
        if (q && this.wind <= 0 && Math.abs(l.y - ry) < 1.2) { const N = n.length, dl = Math.hypot(l.x - rx, l.z - rz); if (dl < 1.3) for (let j = N - 2; j >= 0 && j >= N - 6; j--) { const a = n[j], da = Math.hypot(a.x - rx, a.z - rz); if (da < .55 && da < dl + .05 && Math.abs(a.y - ry) < 1.2) { n.pop(); this.wind = .04; feed = -1; this.tn = 0; l = n[n.length - 1]; break; } } } this.wind -= DT;
        { if (Math.hypot(rx - l.x, rz - l.z) < .1) this.tn = 0; else for (let i = 0; i < this.tn - 1; i++) if (Math.hypot(rx - tr[i * 3], rz - tr[i * 3 + 2]) < .1) { this.tn = i + 1; break; } /* back where you have just been: that was no step taken, only shifting about */
          const k = this.tn * 3, ax = k ? tr[k - 3] : l.x, az = k ? tr[k - 1] : l.z; if (Math.hypot(rx - ax, rz - az) > .08) { if (this.tn === 16) { tr.copyWithin(0, 3, 48); this.tn = 15; } const j = this.tn * 3; tr[j] = rx; tr[j + 1] = ry; tr[j + 2] = rz; this.tn++; } }
        this.seen = this.sight(T, l, g); if (this.seen) { this.cx = rx; this.cz = rz; this.caught = false; }
        // swept somewhere that none of your steps lead to, such as in at a doorway you passed: it is drawn back out along its own line
        if (this.caught && this.lost && feed >= 0 && n.length > 3 && this.wind <= 0) { n.pop(); this.wind = .04; feed = -1; }
        // gone on from it, and a new length is laid on the floor behind you. Not for shifting about where you stand: only once you are a good step
        // away from the end of it, or it is drawn up short, or a corner has come between. Then it is laid until it has caught you up
        { const sd = Math.hypot(rx - l.x, rz - l.z); if (sd > .75 || !this.seen || Math.hypot(l.x - g.x, l.y - g.y, l.z - g.z) > LEAD - .12) this.pay = true; else if (sd < SEG + .16) this.pay = false; }
        if (room && feed >= 0 && this.tn && this.pay) { let far = 0, at = -1, ax = l.x, az = l.z; for (let i = 0; i < this.tn; i++) { const x = tr[i * 3], z = tr[i * 3 + 2]; far += Math.hypot(x - ax, z - az); ax = x; az = z; if (at < 0 && far >= SEG - .03) at = i; }
          if (at >= 0) { const b = this.node(l), x = tr[at * 3], y = tr[at * 3 + 1], z = tr[at * 3 + 2], w = Math.hypot(x - l.x, z - l.z) || 1, m = Math.min(SEG, w); let vx = (x - l.x) / w, vz = (z - l.z) / w, bent = false;
            if (q) { let ux = l.x - q.x, uz = l.z - q.z; const ul = Math.hypot(ux, uz); if (ul > .05) { ux /= ul; uz /= ul; const c = ux * vx + uz * vz, sn = ux * vz - uz * vx; if (c < Math.cos(TURN)) { const e = sn < 0 ? -TURN : TURN, co = Math.cos(e), si = Math.sin(e); vx = ux * co - uz * si; vz = uz * co + ux * si; bent = true; } } } // no sharper than a hose will bend: it comes round to you over a few lengths
            b.x = l.x + vx * m; b.z = l.z + vz * m; b.y = clamp(y, l.y - SEG, l.y + SEG); if (bent && !this.sight(T, l, b)) { b.x = l.x + (x - l.x) / w * m; b.z = l.z + (z - l.z) / w * m; } b.px = b.x; b.py = b.y; b.pz = b.z; if (bent) { b.sx = l.sx; b.sz = l.sz; } else { b.sx = x; b.sz = z; } n.push(b); feed = 1; tr.copyWithin(0, (at + 1) * 3, this.tn * 3); this.tn -= at + 1; } }
      }
      // Doubled back on itself, or crossed by whoever holds it: a loop with nothing solid inside it is only slack, and the spool draws it in, from
      // the far bend. With a wall or a post in the loop it stays, and the way out is back the way you came
      if (feed >= 0 && this.src && !this.fixed) {
        const E = n.length - (this.loose ? 2 : 1); let cut = 0, many = 1; for (let m = 8; m > 1 && !cut; m--) for (let j = E - m; j >= 0; j--) { const a = n[j], b = n[j + m], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; if (x * x + y * y + z * z < SEG * SEG * (m === 2 ? 2.4 : 1.1) && this.sight(T, a, b)) { cut = j + 1; many = m - 1; break; } } // a small coil comes out all at once: drawn in slowly it would only pull into a kink. Only where its two sides already meet, or the length that joins them would have to stretch
        if (!cut && d && E > 8 && (this.look = (this.look || 0) + 1) % 3 === 0) { const H = d.f.hip, y = H.y - d.tall; for (let j = 0; j < E - 8; j++) { const a = n[j]; if (Math.hypot(a.x - H.x, a.z - H.z) < 1.5 && Math.abs(a.y - y) < .6 && this.empty(T, j, E)) { cut = j + E >> 1; break; } } }
        if (cut) { n.splice(cut, many); feed = -1; }
      }
      this.solve(T, was); let far = 0; for (let i = 0; i < n.length; i++) { const q = n[i]; far = Math.max(far, Math.abs(q.x - q.px) + Math.abs(q.y - q.py) + Math.abs(q.z - q.pz)); } this.still = far < .0012 && !moved ? this.still + 1 : 0;
      // All of it out and pulled straight: it will not come further. Whoever has the nozzle is stopped dead, and can only go where it lets them.
      // The same when the last of it would have to go through a wall to reach their hands: it has caught on the corner, and holds them at it
      if (d && this.src && !this.fixed && (n.length - 1) * SEG + LEAD >= this.max) {
        const e = n[n.length - 1], x = g.x - e.x, y = g.y - e.y, z = g.z - e.z, s = Math.hypot(x, y, z), l = Math.hypot(x, z); let ox = 0, oz = 0, over = 0;
        if (s > LEAD + .015 && l > .2) { ox = x / l; oz = z / l; over = s - LEAD; }
        else if (!this.seen && !this.sight(T, e, g)) { const H = d.f.hip, bx = H.x - this.cx, bz = H.z - this.cz, m = Math.hypot(bx, bz); this.caught = true; if (m > .03) { ox = bx / m; oz = bz / m; over = Math.min(.3, m); } }
        if (over) { const back = Math.min(.8, over * 5), all = d.all; this.tug = .3; this.over = over; this.ox = ox; this.oz = oz; for (let i = 0; i < all.length; i++) { const q = all[i], v = q.vx * ox + q.vz * oz + back; if (v > 0) { q.vx -= ox * v; q.vz -= oz * v; } const a = q.ax * ox + q.az * oz; if (a > 0) { q.ax -= ox * a; q.az -= oz * a; } } if (!was && this.wait <= 0) { S.emit('taut', t, Math.min(1, .4 + d.f.v.length() * .25)); } }
      }
    }
    this.taut = this.tug > 0; { const e = n[n.length - 1]; this.len = Math.min(this.max, Math.max(0, n.length - (this.loose ? 2 : 1)) * SEG + Math.min(LEAD, Math.hypot(e.x - g.x, e.y - g.y, e.z - g.z))); } this.turn += (feed * 16 - this.turn) * .16; this.spin += this.turn * DT;
  }
  // The water gets to the nozzle: the line jumps and goes stiff, most of all the last few metres of it
  stiffen(T) { this.jerk -= DT; this.still = 0; const n = this.n, N = n.length - (this.loose ? 1 : 0), k = this.jerk > 0 ? this.jerk * .03 : 0; for (let i = Math.max(1, N - 12); i < N - 1; i++) { const q = n[i], a = n[i - 1], b = n[i + 1], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1, s = Math.sin(this.jerk * 40 + i * 1.9) * k; if (q.fix) continue; q.px += z / l * s; q.pz -= x / l * s; q.py -= Math.abs(s) * .5; } void T; }
  // Out of everyone's hands with the water on: the end is driven backwards by its own jet and flails about until it is shut off
  thrash() { const n = this.n, N = n.length, e = n[N - 1], q = n[N - 2]; if (!this.loose || !q) return; const w = this.wild(V()), s = Math.sin(this.whip * 23) + Math.sin(this.whip * 37 + 1) * .7, k = .016 * this.psi, low = e.y < this.ground(this.sim.tower, e.x, e.y + .1, e.z) + .5; e.px += (w.x + w.z * s * 1.6) * k; e.pz += (w.z - w.x * s * 1.6) * k; e.py -= low ? (.35 + Math.abs(s) * .5) * k * 1.7 : 0; }
  // Which way the end points when nobody holds it: on from the last of the hose, and a little up
  wild(o) { const n = this.n, e = n[n.length - 1], q = n[n.length - 2] || this.p; o.set(e.x - q.x, 0, e.z - q.z); if (o.lengthSq() < 1e-4) o.set(0, 0, 1); o.normalize(); o.y = .22 + .2 * Math.sin(this.whip * 17); return o.normalize(); }
  // What it lies on. People walk the stairs as a slope, but the steps stand up out of that slope, and a hose lies across their edges
  ground(T, x, y, z) { const f = T.floor(x, y, z); if (x < -8 && z < FLIGHT.z0 && z > FLIGHT.z1 && f > -50 && T.inside(x, y, z)) return Math.min(f + STEP, (Math.floor(f / FLIGHT.rise + 1e-4) + 1) * FLIGHT.rise); return f; }
  // Is there nothing solid between the two sides of the loop from joint i to joint j?
  empty(T, i, j) { const n = this.n, see = (a, b) => Math.abs(n[a].y - n[b].y) < .6 && this.sight(T, n[a], n[b]); if (!see(i, j)) return false; while (j - i > 2) { if (see(i + 1, j - 1)) { i++; j--; } else if (see(i + 1, j)) i++; else if (see(i, j - 1)) j--; else return false; } return true; }
  // Can the last of it reach the hands without going through a wall, a shut door or the middle of the stairs?
  sight(T, a, b) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, c = Math.max(1, Math.ceil(Math.hypot(x, y, z) / .12)); for (let i = 1; i < c; i++) { const u = i / c, o = T.blocked(a.x + x * u, a.y + y * u + .03, a.z + z * u); if (o && (o.wall || o.core) && !(o.port && (o.port.chock || o.port.kind !== 'door' && o.port.kind !== 'window' && o.port.kind !== 'lift'))) return false; } return true; }
  // The hose itself: a chain of short lengths that will not stretch. Whatever pulls on the far end drags each length after the next, and the
  // spool holds the near end, so slack is taken up from the hands back and round whatever is in the way. It has weight, rubs on the floor,
  // will not fold tighter than a hose can, and nothing solid lets it through: not at a joint and not between two
  solve(T, was) {
    const n = this.n, p = this.arm, N = n.length, tail = this.loose && this.src ? N - 1 : -1, pull = !this.loose && !n[N - 1].fix, wide = SEG * 2 * Math.cos(TURN / 2) * .97, rounds = was || !this.src ? 4 : 2;
    for (let i = 0; i < N; i++) { const q = n[i]; if (q.fix) { q.px = q.x; q.py = q.y; q.pz = q.z; continue; } const g = q.hit ? this.src ? .7 : .9 : .98, vx = (q.x - q.px) * g, vy = (q.y - q.py) * .98, vz = (q.z - q.pz) * g; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += clamp(vx, -.1, .1); q.y += clamp(vy - G * DT * DT, -.16, .1); q.z += clamp(vz, -.1, .1); q.hit = false; }
    // Caught round a corner from whoever is pulling: it comes back the way they went, towards the furthest of their steps it has a clear run to
    if (pull && this.caught) { const e = n[N - 1], g = this.mark, tr = this.tr; this.lost = this.tn > 0; for (let i = this.tn - 1; i >= 0; i--) { g.set(tr[i * 3], e.y, tr[i * 3 + 2]); if (!this.sight(T, e, g)) continue; this.lost = false; const x = g.x - e.x, z = g.z - e.z, l = Math.hypot(x, z); if (l > .02) { const k = Math.min(.09, l) / l; e.x += x * k; e.z += z * k; } break; } }
    for (let c = 0; c < rounds; c++) {
      if (pull) { const e = n[N - 1], x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, l = Math.hypot(x, y, z); if (l > LEAD) { const k = (l - LEAD) / l; e.x += x * k; e.y += y * k; e.z += z * k; } }
      for (let i = N - 1; i > 0; i--) { const a = n[i - 1], b = n[i]; if (a.fix) continue; const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z), m = i === tail ? LEAD : SEG; if (l <= m) continue; const k = (l - m) / l; a.x += x * k; a.y += y * k; a.z += z * k; } // dragged from the far end
      for (let i = 1; i < N - 1; i++) { const q = n[i], m = (n[i - 1].y + n[i + 1].y) / 2; if (!q.fix && q.y > m + .02) q.y -= (q.y - m) * .5; } // too heavy to stand up in an arch: a hump sags to the line between its neighbours, or to what is under it
      if (was) for (let i = 1; i < N - 1; i++) { const a = n[i - 1], q = n[i], b = n[i + 1]; if (q.fix) continue; q.x += ((a.x + b.x) / 2 - q.x) * .16; q.z += ((a.z + b.z) / 2 - q.z) * .16; } // pulled on, every bend in it is drawn in towards straight, until something is in the way
      for (let i = 1; i < N; i++) { if (i === tail) continue; const a = n[i - 1], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z); if (l >= SEG * .97 || l < 1e-4) continue; const k = (SEG * .97 - l) / l * (a.fix ? .9 : .45); if (!a.fix) { a.x -= x * k; a.z -= z * k; } b.x += x * k; b.z += z * k; } // nor does it squash up
      for (let i = 2; i < N; i++) { if (i === tail) continue; const a = n[i - 2], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z); if (l >= wide || l < 1e-5) continue; const k = (wide - l) / l * (a.fix ? .8 : .4); if (!a.fix) { a.x -= x * k; a.z -= z * k; } b.x += x * k; b.z += z * k; if (i < 5 && y < 0) b.y += y * k; } // it bends, but it does not kink
      this.hits(T);
      for (let i = 1; i < N; i++) { const a = n[i - 1], b = n[i]; if (b.fix) continue; const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z), m = i === tail ? LEAD : SEG; if (l <= m) continue; const k = (l - m) / l; b.x -= x * k; b.y -= y * k; b.z -= z * k; } // held at the spool
      this.hits(T, true);
    }
  }
  // Floors, walls, shut doors and furniture: first along every length between two joints (its middle, then a quarter in from each end), then every joint. Each remembers where it last
  // was clear of everything, and what it runs into puts it back out on that side, so it can be pulled against a corner but never through one
  hits(T, fine) {
    const n = this.n, N = n.length;
    for (let i = 1; i < N; i++) { const a = n[i - 1], q = n[i], A = a.fix ? null : a, Q = q.fix ? null : q; this.p1 = a; this.p2 = q; if (fine) { this.push(T, a.x * .72 + q.x * .28, a.y * .72 + q.y * .28 + .02, a.z * .72 + q.z * .28, a.sx * .72 + q.sx * .28, a.sz * .72 + q.sz * .28, A, Q); this.push(T, a.x * .28 + q.x * .72, a.y * .28 + q.y * .72 + .02, a.z * .28 + q.z * .72, a.sx * .28 + q.sx * .72, a.sz * .28 + q.sz * .72, A, Q); } else this.push(T, (a.x + q.x) / 2, (a.y + q.y) / 2 + .02, (a.z + q.z) / 2, (a.sx + q.sx) / 2, (a.sz + q.sz) / 2, A, Q); } this.p1 = this.p2 = null;
    for (let i = 0; i < N; i++) { const q = n[i]; if (q.fix) { q.sx = q.x; q.sz = q.z; continue; } const f = this.ground(T, q.x, q.y + .12, q.z) + this.rad; if (q.y < f) { q.y = f; q.hit = true; } const x = q.x - q.sx, z = q.z - q.sz, far = Math.hypot(x, z); if (far > .1) { const c = Math.ceil(far / .08); for (let k = 1; k < c; k++) { const o = T.blocked(q.sx + x * k / c, q.y + .02, q.sz + z * k / c); if (o && (o.wall || o.core) && !(o.port && (o.port.chock || o.port.kind !== 'door' && o.port.kind !== 'window' && o.port.kind !== 'lift'))) { q.x = q.sx; q.z = q.sz; q.hit = true; break; } } } /* pulled clean through something thin: back to the side it was on */
      if (!this.push(T, q.x, q.y, q.z, q.sx, q.sz, q, null)) { q.sx = q.x; q.sz = q.z; } }
  }
  // One point of it against whatever is solid nearby. True if it is still inside something afterwards
  push(T, x, y, z, fx, fz, a, b) {
    const l = T.near(x, y, z), w = this.rad; let hit = 0; for (let c = 0; c < 2; c++) {
      hit = 0; for (let j = 0; j < l.length; j++) {
        const o = l[j]; if (o.port && (o.port.chock || o.port.kind !== 'door' && o.port.kind !== 'window' && o.port.kind !== 'lift')) continue; const x0 = o.x0 - w, x1 = o.x1 + w, z0 = o.z0 - w, z1 = o.z1 + w; if (x <= x0 || x >= x1 || y <= o.y0 - w || y >= o.y1 || z <= z0 || z >= z1) continue;
        let dx = 0, dz = 0, m = 9; if (fx <= x0 + .004) { m = x - x0; dx = -m; } if (fx >= x1 - .004 && x1 - x < m) { m = x1 - x; dx = m; } if (fz <= z0 + .004 && z - z0 < m) { m = z - z0; dx = 0; dz = -m; } if (fz >= z1 - .004 && z1 - z < m) { m = z1 - z; dx = 0; dz = m; }
        const p = this.p1, q = this.p2, over = p && q && o.wall; if (over && (p.x <= o.x0 && q.x >= o.x1 || q.x <= o.x0 && p.x >= o.x1)) { const C = z - z0, D = z1 - z; m = 0; dx = 0; dz = C < D ? -C : D; } else if (over && (p.z <= o.z0 && q.z >= o.z1 || q.z <= o.z0 && p.z >= o.z1)) { const A = x - x0, B = x1 - x; m = 0; dz = 0; dx = A < B ? -A : B; } // one end each side of a wall: along it and off its end, for there is no way out through it
        if (m === 9) { const A = x - x0, B = x1 - x, C = z - z0, D = z1 - z; m = Math.min(A, B, C, D); if (m === A) dx = -A; else if (m === B) dx = B; else if (m === C) dz = -C; else dz = D; } // it started inside: the nearest way out
        if (a) { a.x += dx; a.z += dz; a.hit = true; } if (b) { b.x += dx; b.z += dz; b.hit = true; } x += dx; z += dz; hit++;
      } if (hit < 2) return false; // one thing, and it is out of it. Two things meeting in a corner want another look
    } return hit > 0;
  }
}

// ---------- The nozzle, and the people on it ----------
// Water leaving a nozzle pushes back as hard as it is thrown: eight litres a second at thirty metres a second is a steady 250 newtons, about what one person can just hold.
// Alone you brace, creep, and keep correcting a stream that climbs and wanders. With somebody behind you on the line it is steady, and the two of you can walk it forward.
// JET: how fast the water leaves, in metres a second. OPEN and SHUT: how long the pressure takes to build and to fall away. KICK: how hard the body is pushed back
const JET = { straight: 31, fog: 17, cannon: 40 }, OPEN = .55, SHUT = .35, KICK = { straight: 5.6, fog: 2.4 }, PACE = { alone: 1.75, two: 3.3, dry: 3.7 }, NEAR = 2.2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), n1 = V(), n2 = V(), n3 = V();
const surge = p => p * p * (3 - 2 * p); // how much is really coming out, 0 to 1, with the valve part way
const Nozzle = {
  // Somebody has hold of the line close behind whoever has the nozzle, and takes the weight of it
  backed(d) { const h = d.own.hose, m = h && h.mate; return !!m && m.own.rear === h && m.own.mode === 'on' && !(m.down > 0) && !!m.g && flat(m.f.hip, d.f.hip) < NEAR && Math.abs(m.f.hip.y - d.f.hip.y) < .9; },
  // Where the nozzle points. It goes where the eyes go, but it has weight, and with the water on it does not want to
  swing(d) {
    const o = d.own, h = o.hose, k = surge(h.psi), two = this.backed(d), N = o.noz || (o.noz = { yaw: o.yaw, pitch: o.pitch, up: 0, climb: 0 }), low = o.low, calm = k * (two ? .1 : 1 - .6 * low) * (h.fog ? .45 : 1) * (1 + .35 * Math.min(1, (d.pace || 0) / 1.2)), t = this.t + d.seed * 9;
    N.up += (Math.max(h.on ? 1 : 0, k) - N.up) * .15; N.climb += (calm * .1 - N.climb) * DT * (k > .1 ? 1.1 : 5); const y = o.yaw + calm * (.055 * Math.sin(t * 1.55) + .035 * Math.sin(t * 2.7 + 1) + .008 * Math.sin(t * 19)), p = o.pitch + N.climb + calm * (.024 * Math.sin(t * 1.9 + 2) + .016 * Math.sin(t * 3.3) + .008 * Math.sin(t * 23));
    const v = (k < .05 ? 11 : two ? 3.6 : 1.5 + .5 * low + (1 - k) * 4) * DT, go = e => clamp(e * .3, -v, v); N.yaw += go(wrap(y - N.yaw)); N.pitch += go(p - N.pitch); const lag = wrap(N.yaw - o.yaw); if (Math.abs(lag) > .55) N.yaw = o.yaw + Math.sign(lag) * .55; N.pitch = clamp(N.pitch, o.pitch - .45, o.pitch + .45);
    const c = Math.cos(N.pitch); o.jet.set(-Math.sin(N.yaw) * c, Math.sin(N.pitch), -Math.cos(N.yaw) * c); return N;
  },
  // The valve: opening it takes half a second to come up to full pressure, with a jump as it does, and it tails off when it is shut
  valve(d, want) {
    const o = d.own, h = o.hose, was = h.psi; h.on = want; h.psi = want ? Math.min(1, was + DT / OPEN) : Math.max(0, was - DT / SHUT);
    if (want && was <= 0) { h.jerk = .5; h.ran = (d.pace || 0) > 3 && !this.backed(d); this.emit('gush', o.nozzle, h.fog ? .6 : 1); } if (!want && was > 0 && h.psi === 0) this.emit('twist', o.nozzle);
    // Opened flat out at a run, or with nothing under your feet: it is stronger than you are
    if (h.psi > .55 && !h.fog && !this.backed(d) && (h.ran && (d.pace || 0) > 1.9 || !d.g && (d.airT || 0) > .3)) { h.ran = false; this.letGo(d, true); d.rise = Math.min(d.rise ?? 1, .55); return false; } if (h.psi > .8) h.ran = false; return h.psi > 0;
  },
  // What comes out: as many drops as ever, but slower and lighter until the pressure is up
  stream(h, from, dir, v, who) {
    const k = surge(h.psi), F0 = Fire.FLOW, q = h.fog ? F0.fog : h.kind === 'pipe' ? F0.pipe : F0.straight; if (k < .01) return; if (h.kind !== 'pipe') { this.tank = Math.max(0, this.tank - q * k / Fire.TANK * DT); if (this.tank <= 0) return; }
    h.fog ? this.spray(from, dir, JET.fog * (.45 + .55 * k), .2, q * k, 'fog', v, 50, who) : this.spray(from, dir, JET.straight * (.3 + .7 * k), .012 + .03 * (1 - k), q * k, 'straight', v, 32, who);
  },
  // Lines nobody holds with the water still on
  wild() {
    for (const h of this.hoses) { if (!(h.whip > 0)) continue; h.whip -= DT; if (h.by || !h.wet || !h.loose) { h.whip = h.psi = 0; continue; } h.psi = h.whip > .3 ? Math.min(1, h.psi + DT * 2) : Math.min(h.psi, Math.max(0, h.whip / .3)); const a = h.wild(n1); this.stream(h, n2.copy(h.tip).addScaledVector(a, .15).setY(h.tip.y + .08), a, n3.set(0, 0, 0), null);
      for (const d of this.dolls) { if (d.state === 'safe' || d.state === 'lost' || d.by || d.down > 0 || h.hurtBy.includes(d) || flat(d.f.hip, h.tip) > .55 || Math.abs(h.tip.y - d.f.hip.y + d.tall * .6) > 1) continue; h.hurtBy.push(d); this.knock(d, n2.set(d.f.c.x - h.tip.x, .3, d.f.c.z - h.tip.z).normalize().multiplyScalar(1.8), .9); this.hurt(d, .1); this.emit('thud', d.f.c, .8); }
      if (h.whip <= 0) { h.whip = h.psi = 0; this.emit('twist', h.tip); } }
  },
  // ---------- Backing somebody up ----------
  backAsk(d, add, foot) { const o = d.own; if (o.load || o.drag || o.hose || o.rear) return; for (const h of this.hoses) { const m = h.by; if (!m || m === d || !h.held || !h.wet || h.mate || m.own.mode !== 'on') continue; const f = m.face2 || m.f.fwd, q = { x: h.arm.x - f.x * .6, y: foot, z: h.arm.z - f.z * .6 }; if (Math.abs(m.f.hip.y - d.f.hip.y) < .9) add('backup', q, 1.6, () => this.backUp(d, h), .1, 'Back up', { x: h.arm.x - f.x * .1, y: m.f.c.y + .12, z: h.arm.z - f.z * .1 }); } },
  backUp(d, h) { d.own.rear = h; h.mate = d; d.own.off = 0; this.emit('take', d.f.c); },
  unback(d) { const h = d.own.rear; if (!h) return; d.own.rear = null; if (h.mate === d) h.mate = null; },
  // The line between the two of them: where whoever is behind has hold of it, and which way it runs from there to the one in front
  rearLine(d, h, a, l) { const f = d.f, m = h.by; a.copy(f.hip).addScaledVector(f.fwd, .2).addScaledVector(f.right, .17); a.y += .13; const g = m.f; l.set(g.hip.x + g.right.x * .25 - g.fwd.x * .1 - a.x, g.hip.y + .06 - a.y, g.hip.z + g.right.z * .25 - g.fwd.z * .1 - a.z); const n = l.length(); if (n > .01) l.divideScalar(n); else l.copy(f.fwd); return n; },
  // Behind them: leaning in, feeding hose, drawn along by the line when they go on. Gives back how to walk, or nothing once they have let go
  tending(d, mag) {
    const o = d.own, h = o.rear; if (!h) return null; const m = h.by; if (!m || h.mate !== d || m.own.mode !== 'on' || !h.wet || o.load || o.hose || o.drag || d.down > 0) { this.unback(d); return null; } const x = m.f.hip.x - d.f.hip.x, z = m.f.hip.z - d.f.hip.z, n = Math.hypot(x, z); o.off = n > 2.7 || Math.abs(m.f.hip.y - d.f.hip.y) > 1.3 ? o.off + DT : 0; if (o.off > .5) { this.unback(d); this.emit('take', d.f.c, .4); return null; }
    const f = m.face2 || m.f.fwd, tx = m.f.hip.x - f.x * 1.1 - f.z * .36 - d.f.hip.x, tz = m.f.hip.z - f.z * 1.1 + f.x * .36 - d.f.hip.z, tn = Math.hypot(tx, tz), v = mag > .2 ? n > 1.5 ? (n - 1.5) * 3 : 0 : tn > .25 ? Math.min(3, (tn - .15) * 3.4) : 0, w = mag > .2 ? n > 1.5 ? .6 : 0 : Math.min(1, m.pace || 0); return tn > .01 ? [tx / tn * v + m.f.v.x * w, tz / tn * v + m.f.v.z * w] : [0, 0];
  }
};

// Bits of the building coming down: ceiling board, joists, planks. They tumble, knock people over and stay where they land.
class Rubble {
  constructor(sim) { this.sim = sim; this.l = []; }
  add(x, y, z, s, hot, v = 1) { const R = this.sim.rnd, l = this.l; if (l.length >= 170) { const i = l.findIndex(c => c.rest && !c.trap); l.splice(i < 0 ? l.findIndex(c => !c.trap) : i, 1); } l.push({ x, y, z, vx: (R() - .5) * 1.2 * v, vy: -R() * .6, vz: (R() - .5) * 1.2 * v, a: [R() * 6, R() * 6, R() * 6], w: [(R() - .5) * 5 * v, (R() - .5) * 3, (R() - .5) * 5 * v], s, hot, c: R(), rest: false, hit: false, t: 0 }); }
  plaster(e) { const R = this.sim.rnd; for (let i = 0; i < 2; i++) this.add(e.x + (R() - .5) * .5, e.y, e.z + (R() - .5) * .5, [.35 + R() * .35, .04, .3 + R() * .3], .12); }
  cave(e) { const R = this.sim.rnd; for (let i = 0; i < 4; i++) this.add(e.x + (R() - .5) * .7, e.y - .1, e.z + (i - 1.5) * .24, [.7 + R() * .5, .05, .2], .5 + R() * .4); this.add(e.x, e.y - .2, e.z + (R() - .5) * .4, [1.05, .16, .09], .9); if (e.items) for (let i = 0; i < 5; i++) this.add(e.x + (R() - .5), e.y + .3 + R() * .5, e.z + (R() - .5), [.3 + R() * .4, .2 + R() * .2, .25 + R() * .3], .7); }
  // What is left of a sofa or a table once it has burnt through, and things coming off the wall
  wreck(e) { const R = this.sim.rnd, b = e.item, n = b.light ? 2 : 5; for (let i = 0; i < n; i++) { this.add(b.x0 + R() * (b.x1 - b.x0), b.y0 + .15 + R() * (b.y1 - b.y0) * .6, b.z0 + R() * (b.z1 - b.z0), [.25 + R() * .45, .05 + R() * .1, .2 + R() * .3], .5 + R() * .4, e.s); this.l[this.l.length - 1].tint = 0x241a14; } }
  drop(e) { this.add(e.x, e.y, e.z, e.size || [.6, .04, .45], e.hot || .15, .4); this.l[this.l.length - 1].tint = e.tint || 0x4a3a2a; }
  // Splinters off a door, boards that have come away from it, and what is left when it goes
  timber(e) {
    const R = this.sim.rnd, p = e.port, X = p.wall.along === 'x', out = Math.sign(R() - .5), put = (dx, y, s, v) => { this.add(X ? e.x + dx : e.x, y, X ? e.z : e.z + dx, s, 0, v); const c = this.l[this.l.length - 1]; c.tint = e.tint || 0x6a4a30; c[X ? 'vz' : 'vx'] += out * (.8 + R() * 1.6) * v; c.a = X ? [Math.PI / 2, 0, 0] : [Math.PI / 2, 0, Math.PI / 2]; return c; };
    if (e.type === 'knob') { for (const s of [-1, 1]) { this.add(e.x, e.y, e.z, [.1, .055, .055], 0, .6); const c = this.l[this.l.length - 1]; c.tint = 0xffd98a; c[X ? 'vz' : 'vx'] = s * (.7 + R() * .6); } return; }
    if (e.type === 'board') { put(0, e.y, [e.size[0], .05, e.size[1]], .5); return; } const n = e.type === 'chop' ? 1 + (e.chips || 0) : 7; for (let i = 0; i < n; i++) put((R() - .5) * (n > 6 ? p.w : .3), e.y + (R() - .5) * (n > 6 ? 1.6 : .3), n > 6 ? [.14 + R() * .3, .05, .4 + R() * .8] : [.04 + R() * .09, .035, .12 + R() * .2], n > 6 ? .8 : 1);
  }
  // Blown out of a room: the door in pieces, plaster, framing, whatever was standing there
  blast(e) { const R = this.sim.rnd, z = e.zone, p = e.port, l = this.l, far = (x, z0) => { const c = l[l.length - 1]; c.vx = x * (3 + R() * 6) + (R() - .5) * 3; c.vz = z0 * (3 + R() * 6) + (R() - .5) * 3; c.vy = 1 + R() * 3.5; }; const dx = p.x - z.x, dz = p.z - z.z, n = Math.hypot(dx, dz) || 1; for (let i = 0; i < 7; i++) { this.add(p.x + (R() - .5), e.y - .4 + R() * 1.4, p.z + (R() - .5), [.16 + R() * .3, .06, .5 + R() * .9], .8, 3); far(dx / n, dz / n); } for (let i = 0; i < 12; i++) { const a = R() * 6.283; this.add(z.x + Math.cos(a), e.y + R(), z.z + Math.sin(a), R() < .5 ? [.2 + R() * .4, .04, .2 + R() * .4] : [.08 + R() * .1, .07, .4 + R() * .8], .5 + R() * .5, 3); far(Math.cos(a), Math.sin(a)); } }
  step() {
    const S = this.sim, T = S.tower, dt = DT; for (const c of this.l) {
      c.t += dt; c.hot = Math.max(0, c.hot - dt * .02); if (c.trap) continue; if (c.rest) { if (T.version !== c.ver) { c.ver = T.version; if (T.floor(c.x, c.y, c.z) < c.y - .5) { c.rest = false; c.hit = true; } } continue; }
      c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; for (let i = 0; i < 3; i++) c.a[i] += c.w[i] * dt; const b = T.blocked(c.x, c.y, c.z); if (b) { c.x -= c.vx * dt * 2; c.z -= c.vz * dt * 2; c.vx *= -.3; c.vz *= -.3; }
      if (!c.hit && c.vy < -2.5) for (const d of S.dolls) { if (d.state === 'safe' || d.state === 'lost' || Math.hypot(d.f.c.x - c.x, d.f.c.z - c.z) > .5 || c.y > d.p.hd.y + .2 || c.y < d.f.c.y - .4) continue; c.hit = true; const big = c.s[0] > .68; if (d.own) { if (big) { S.knock(d, { x: c.vx, y: -1, z: c.vz }, .8); S.hurt(d, .22); } d.own.heat = Math.min(1, d.own.heat + c.hot * .1); S.emit('thud', d.f.c, big ? 1 : .4); } else { d.life -= big ? .06 : .02; S.emit('thud', d.f.c, .5); } c.vx *= -.4; c.vz *= -.4; c.vy *= .3; break; }
      const f = T.floor(c.x, c.y + .1, c.z) + c.s[1] / 2 + .02; if (c.y < f) { c.y = f; if (c.vy < -2 && c.t > .1 && c.s[0] > .5) S.emit('crash', c, Math.min(1, -c.vy / 9)); if (c.vy > -1.2) { c.rest = true; c.ver = T.version; } c.vy *= -.22; c.vx *= .5; c.vz *= .5; c.w = c.w.map(w => w * .35); for (const i of [0, 2]) c.a[i] += (Math.round(c.a[i] / Math.PI) * Math.PI - c.a[i]) * .8; } // lies flat
    }
  }
}
Object.assign(Fire, { Nozzle, JET, PACE, KICK, surge, Reel, Rubble, SEG, TURN, LONG }); void F;
})();
