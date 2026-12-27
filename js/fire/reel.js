// Hose reels and things that fall. A reel is a heavy spool you carry in both hands. Couple it to an outlet and it stays there: you walk off with
// the nozzle and the hose runs out behind you, lies where it lands, drags round corners and stops you when it is all out. Walk back along it and
// the slack winds in. Take the coupling off and the whole hose winds back to the spool, where it stands, and then the spool can be carried on.
(function () {
const { DT, clamp, _ } = Rescue, { V, G } = _, { F } = Fire;
const SEG = .42, LEAD = 1.3, LONG = { hose: 28, supply: 13 };

class Reel {
  constructor(sim, id, kind, at) { Object.assign(this, { sim, id, reel: kind, max: LONG[kind], src: null, on: false, fog: false, by: null, fixed: false, loose: false, hung: false, seat: null, len: 0, taut: false, spin: 0, turn: 0, yaw: id * .7, face: 0, drop: 0, r: kind === 'supply' ? .36 : .29, n: [], still: 0, wind: 0, wait: 0 }); this.p = V(at.x, at.y + this.r, at.z); this.tip = this.p.clone(); this.home = this.p.clone(); }
  get half() { return (this.reel === 'supply' ? .3 : .2) / 2 + .1; } // from the middle out to a grip
  // What it is good for right now: dry until it is coupled to something
  get kind() { return this.reel === 'supply' ? 'supply' : !this.src ? 'dry' : this.src.startsWith('pipe') ? 'pipe' : 'truck'; }
  get wet() { return this.kind === 'pipe' || this.kind === 'truck'; }
  get full() { return !this.n.length; } // all wound on, so it can be carried
  get grab() { return this.src ? this.tip : this.p; } // where to take hold of it: the nozzle once it is coupled, the spool until then
  get ready() { return !this.by && !this.fixed && (!!this.src || this.full); }
  couple(src, seat, face = 0) { this.src = src; this.seat = V(seat.x, seat.y, seat.z); this.face = face; this.hung = true; this.n = [this.node(this.by ? this.seat : this.p)]; this.n[0].fix = true; this.tip.copy(this.p); this.still = 0; if (!this.by) this.slack(); }
  uncouple() { if (this.by) { this.by.own.hose = null; this.by = null; } this.src = null; this.on = false; this.loop = undefined; this.fixed = false; this.still = 0; this.wind = .3; if (!this.loose) this.slack(); } // the spring takes it all back
  // The loose end: in someone's hands, or lying where it was dropped
  slack() { if (this.loose) return; this.loose = true; this.n.push(this.node(this.tip)); }
  take(d) { if (this.loose && this.src) { this.loose = false; if (this.n.length > 1) this.n.pop(); } this.by = d; this.on = false; this.still = 0; }
  release() { this.by = null; this.on = false; this.drop = 0; this.still = 0; this.loop = undefined; if (this.src) this.slack(); }
  node(q) { return { x: q.x, y: q.y, z: q.z, px: q.x, py: q.y, pz: q.z, hit: false }; }
  step() {
    const T = this.sim.tower, n = this.n, p = this.p, t = this.tip, d = this.by, S = this.sim, x0 = t.x, y0 = t.y, z0 = t.z; let moved = false;
    if (this.src) { p.lerp(this.seat, .2); this.yaw += Math.atan2(Math.sin(this.face - this.yaw), Math.cos(this.face - this.yaw)) * .2; }
    else if (d) { // both arms round it, against the stomach
      const f = d.f, k = d.own.mode === 'on' ? .45 : 1, g = d.face2 || f.fwd; this.hung = false; p.x += (f.c.x + g.x * .47 - p.x) * k; p.y += (f.c.y + .07 - p.y) * k; p.z += (f.c.z + g.z * .47 - p.z) * k; this.yaw = Math.atan2(-g.x, -g.z); this.drop = 0;
    } else if (!this.hung) { const y = T.floor(p.x, p.y, p.z) + this.r; if (p.y > y + .002) { this.drop -= G * DT; p.y = Math.max(y, p.y + this.drop * DT); if (p.y === y) { if (this.drop < -2.5) S.emit('down', p, .6); this.drop = 0; } } else p.y = y; }
    if (!n.length) { t.copy(p); this.len = 0; this.taut = false; this.turn *= .9; this.spin += this.turn * DT; return; }
    if (n[0].fix) { n[0].x = p.x; n[0].y = p.y - this.r * .8; n[0].z = p.z; }
    if (d && this.src) { const o = d.own; if (o.mode === 'on') t.copy(o.nozzle).addScaledVector(this.on ? o.aim : d.f.fwd, -.16); else t.copy(d.f.c); } else if (this.loose) { const e = n[n.length - 1]; t.set(e.x, e.y, e.z); }
    moved = Math.hypot(t.x - x0, t.y - y0, t.z - z0) > .004; this.wait = Math.max(0, this.wait - DT); this.taut = false;
    if (moved || this.ver !== T.version || !this.src || this.on !== this.was) this.still = 0; this.ver = T.version; this.was = this.on; let feed = 0;
    if (this.still < 45) {
      const last = () => n[n.length - 1], room = (n.length - 1) * SEG + LEAD < this.max;
      if (!this.src) { if ((this.wind -= DT) <= 0) { this.wind = .04; n.pop(); feed = -1; if (n.length < 2) { n.length = 0; this.loose = false; this.len = 0; t.copy(p); S.emit('couple', p, .6); return; } } }
      else if (this.loop !== undefined) { this.wind -= DT; const l = last(), far = Math.hypot(l.x - t.x, l.y - t.y, l.z - t.z); this.snag = far > LEAD + .35 ? (this.snag || 0) + DT : 0; if (n.length <= this.loop + 1 || this.snag > 1.2 || far > 5) { this.loop = undefined; this.wait = this.snag > 1 ? 3 : .3; this.snag = 0; } else if (this.wind <= 0 && far < LEAD + .25) { this.wind = .05; n.pop(); feed = -1; } } // pulled in only as fast as it will come
      else if (d && !this.fixed) {
        const l = last(), q = n[n.length - 2], h = Math.hypot(l.x - t.x, l.z - t.z); if (q && h < .4 && Math.abs(l.y - t.y) < 1.25 && this.wind <= 0) { n.pop(); this.wind = .05; feed = -1; } this.wind -= DT;
        const e = last(), h2 = Math.hypot(e.x - t.x, e.z - t.z), D = Math.hypot(h2, e.y - t.y); if ((h2 > SEG * 1.25 || D > LEAD - .05) && room) { const k = SEG / Math.max(D, SEG); n.push(this.node({ x: e.x + (t.x - e.x) * k, y: e.y + (t.y - e.y) * k, z: e.z + (t.z - e.z) * k })); feed = 1; }
        if (!this.wait && n.length > 7) for (let j = 1; j < n.length - 5; j++) { const a = n[j]; if (Math.hypot(a.x - t.x, a.z - t.z) < .75 && Math.abs(a.y - t.y) < 1.2 && T.sees({ x: t.x, y: t.y, z: t.z }, { x: a.x, y: t.y, z: a.z })) { this.loop = j; break; } } // crossed its own line: the spare loop winds in
      }
      this.solve(T); let far = 0; for (const q of n) far = Math.max(far, Math.abs(q.x - q.px) + Math.abs(q.y - q.py) + Math.abs(q.z - q.pz)); this.still = far < .0012 && !moved ? this.still + 1 : 0;
      const e = last(), s = Math.hypot(e.x - t.x, e.y - t.y, e.z - t.z); if (d && this.src && !room && s > LEAD + .04) { // all out: it holds you back
        const x = e.x - t.x, z = e.z - t.z, l = Math.hypot(x, z) || 1, k = Math.min(34, (s - LEAD) * 110); for (const q of d.core) { q.ax += x / l * k; q.az += z / l * k; } this.taut = true; }
    }
    this.len = Math.max(0, n.length - (this.loose ? 2 : 1)) * SEG + Math.min(LEAD, Math.hypot(n[n.length - 1].x - t.x, n[n.length - 1].z - t.z)); this.turn += (feed * 22 - this.turn) * .16; this.spin += this.turn * DT;
  }
  // The hose itself: a chain of short lengths with weight, friction, some stiffness, and walls to catch on
  solve(T) {
    const n = this.n, p = this.tip, N = n.length, tail = this.loose && this.src ? N - 1 : -1, full = this.on ? .9 : .72; for (const q of n) { if (q.fix) { q.px = q.x; q.py = q.y; q.pz = q.z; continue; } const g = q.hit ? this.loop !== undefined ? .96 : .82 : .985, vx = (q.x - q.px) * g, vy = (q.y - q.py) * .985, vz = (q.z - q.pz) * g; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += clamp(vx, -.16, .16); q.y += clamp(vy - G * DT * DT, -.18, .12); q.z += clamp(vz, -.16, .16); q.hit = false; }
    for (let c = 0; c < 10; c++) {
      for (let i = N - 1; i > 0; i--) { const a = n[i - 1], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1e-6; const m = i === tail ? LEAD : SEG; if (l <= m) continue; const k = (l - m) / l, wa = a.fix ? 0 : b.fix ? 1 : .5, wb = b.fix ? 0 : 1 - wa; a.x += x * k * wa; a.y += y * k * wa; a.z += z * k * wa; b.x -= x * k * wb; b.y -= y * k * wb; b.z -= z * k * wb; }
      const e = n[N - 1]; if (!e.fix && !this.loose) { const x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, l = Math.hypot(x, y, z); if (l > LEAD) { const k = (l - LEAD) / l * .7; e.x += x * k; e.y += y * k; e.z += z * k; } }
      if (c % 4 === 1) for (let i = 2; i < N; i++) { const a = n[i - 2], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1e-6, w = SEG * 2 * full; if (l >= w || i === tail) continue; const k = (l - w) / l * .12; if (!a.fix) { a.x += x * k; a.z += z * k; } if (!b.fix) { b.x -= x * k; b.z -= z * k; } }
      if (c === 4 || c === 9) for (const q of n) { if (q.fix) continue; const f = T.floor(q.x, q.y + .12, q.z) + .05; if (q.y < f) { q.y = f; if (!q.hit) { q.hit = true; const s = this.loop !== undefined ? .05 : .3; q.x += (q.px - q.x) * s; q.z += (q.pz - q.z) * s; } } for (const b of T.near(q.x, q.y, q.z)) { if (b.port) continue; const r = .055; if (q.x <= b.x0 - r || q.x >= b.x1 + r || q.y <= b.y0 - r || q.y >= b.y1 || q.z <= b.z0 - r || q.z >= b.z1 + r) continue; const A = q.x - b.x0 + r, B = b.x1 + r - q.x, C = q.z - b.z0 + r, D = b.z1 + r - q.z, m = Math.min(A, B, C, D); if (m === A) q.x -= A; else if (m === B) q.x += B; else if (m === C) q.z -= C; else q.z += D; } }
    }
  }
}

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
Object.assign(Fire, { Reel, Rubble, SEG, LONG }); void F;
})();
