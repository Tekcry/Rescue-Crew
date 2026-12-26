// Hose reels and things that fall. A reel is a spool you carry. Couple its end to an outlet and the hose runs out behind you as you walk,
// lies where it lands, drags round corners and stops you when it is all out. Walk back along it and it winds itself in.
(function () {
const { DT, clamp, _ } = Rescue, { V, G } = _, { F } = Fire;
const SEG = .42, LEAD = 1.3, LONG = { hose: 28, supply: 13 };

class Reel {
  constructor(sim, id, kind, at) { Object.assign(this, { sim, id, reel: kind, max: LONG[kind], src: null, on: false, fog: false, by: null, fixed: false, len: 0, taut: false, spin: 0, turn: 0, yaw: id * .7, drop: 0, r: kind === 'supply' ? .36 : .29, n: [], still: 0, wind: 0, wait: 0 }); this.p = V(at.x, at.y + this.r, at.z); this.tip = this.p; this.home = this.p.clone(); }
  // What it is good for right now: dry until it is coupled to something
  get kind() { return this.reel === 'supply' ? 'supply' : !this.src ? 'dry' : this.src.startsWith('pipe') ? 'pipe' : 'truck'; }
  get wet() { return this.kind === 'pipe' || this.kind === 'truck'; }
  get full() { return this.n.length < 2; }
  couple(src, at) { this.src = src; this.at = V(at.x, at.y, at.z); this.n = [this.node(at)]; this.n[0].fix = true; this.still = 0; }
  uncouple() { this.src = null; this.on = false; if (this.n[0]) this.n[0].fix = false; this.home0 = true; this.still = 0; } // the loose end now winds in
  node(q) { return { x: q.x, y: q.y, z: q.z, px: q.x, py: q.y, pz: q.z, hit: false }; }
  step() {
    const T = this.sim.tower, n = this.n, p = this.p, d = this.by, S = this.sim; let moved = false; const x0 = p.x, y0 = p.y, z0 = p.z;
    if (d) { // slung on the left hip, behind the arm, clear of the hands and the view
      const f = d.f, k = d.own.mode === 'on' ? .4 : 1; p.x += (f.hip.x - f.right.x * .4 - f.fwd.x * .2 - p.x) * k; p.y += (f.hip.y - .02 - p.y) * k; p.z += (f.hip.z - f.right.z * .4 - f.fwd.z * .2 - p.z) * k; this.yaw = Math.atan2(-f.fwd.x, -f.fwd.z); this.drop = 0;
    } else if (!this.fixed) { const y = T.floor(p.x, p.y, p.z) + this.r; if (p.y > y + .002) { this.drop -= G * DT; p.y = Math.max(y, p.y + this.drop * DT); if (p.y === y) { if (this.drop < -2.5) S.emit('down', p, .6); this.drop = 0; } } else p.y = y; }
    moved = Math.hypot(p.x - x0, p.y - y0, p.z - z0) > .004; this.wait = Math.max(0, this.wait - DT); this.taut = false; if (!n.length) { this.len = 0; this.turn *= .9; this.spin += this.turn * DT; return; }
    if (moved || this.ver !== T.version || !this.src || this.on !== this.was) this.still = 0; this.ver = T.version; this.was = this.on; let feed = 0;
    if (this.still < 45) {
      const last = () => n[n.length - 1], room = (n.length - 1) * SEG + LEAD < this.max;
      if (!this.src) { if ((this.wind -= DT) <= 0) { this.wind = .045; n.pop(); feed = -1; if (!n.length) { this.len = 0; return; } } } // let go at the far end: the spring takes it all back
      else if (this.loop !== undefined) { this.wind -= DT; const l = last(), far = Math.hypot(l.x - p.x, l.y - p.y, l.z - p.z); this.snag = far > LEAD + .35 ? (this.snag || 0) + DT : 0; if (n.length <= this.loop + 1 || this.snag > 1.2 || far > 5) { this.loop = undefined; this.wait = this.snag > 1 ? 3 : .3; this.snag = 0; } else if (this.wind <= 0 && far < LEAD + .25) { this.wind = .05; n.pop(); feed = -1; } } // pulled in only as fast as it will come
      else if (d && !this.fixed) {
        const l = last(), q = n[n.length - 2], h = Math.hypot(l.x - p.x, l.z - p.z); if (q && h < .4 && Math.abs(l.y - p.y) < 1.25 && this.wind <= 0) { n.pop(); this.wind = .05; feed = -1; } this.wind -= DT;
        const e = last(), h2 = Math.hypot(e.x - p.x, e.z - p.z), D = Math.hypot(h2, e.y - p.y); if ((h2 > SEG * 1.25 || D > LEAD - .05) && room) { const k = SEG / Math.max(D, SEG); n.push(this.node({ x: e.x + (p.x - e.x) * k, y: e.y + (p.y - e.y) * k, z: e.z + (p.z - e.z) * k })); feed = 1; }
        if (!this.wait && n.length > 12) for (let j = 1; j < n.length - 8; j++) { const a = n[j]; if (Math.hypot(a.x - p.x, a.z - p.z) < .75 && Math.abs(a.y - p.y) < 1.2 && T.sees({ x: p.x, y: p.y, z: p.z }, { x: a.x, y: p.y, z: a.z })) { this.loop = j; break; } } // crossed its own line: the spare loop winds in
      }
      this.solve(T); let far = 0; for (const q of n) far = Math.max(far, Math.abs(q.x - q.px) + Math.abs(q.y - q.py) + Math.abs(q.z - q.pz)); this.still = far < .0012 && !moved ? this.still + 1 : 0;
      const e = last(), s = Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z); if (d && this.src && !room && s > LEAD + .04) { // all out: it holds you back
        const x = e.x - p.x, z = e.z - p.z, l = Math.hypot(x, z) || 1, k = Math.min(34, (s - LEAD) * 110); for (const q of d.core) { q.ax += x / l * k; q.az += z / l * k; } this.taut = true; }
    }
    this.len = (n.length - 1) * SEG + Math.min(LEAD, Math.hypot(n[n.length - 1].x - p.x, n[n.length - 1].z - p.z)); this.turn += (feed * 22 - this.turn) * .16; this.spin += this.turn * DT;
  }
  // The hose itself: a chain of short lengths with weight, friction, some stiffness, and walls to catch on
  solve(T) {
    const n = this.n, p = this.p, N = n.length, full = this.on ? .9 : .72; for (const q of n) { if (q.fix) { q.px = q.x; q.py = q.y; q.pz = q.z; continue; } const g = q.hit ? this.loop !== undefined ? .96 : .82 : .985, vx = (q.x - q.px) * g, vy = (q.y - q.py) * .985, vz = (q.z - q.pz) * g; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += clamp(vx, -.16, .16); q.y += clamp(vy - G * DT * DT, -.18, .12); q.z += clamp(vz, -.16, .16); q.hit = false; }
    for (let c = 0; c < 10; c++) {
      for (let i = N - 1; i > 0; i--) { const a = n[i - 1], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1e-6; if (l <= SEG) continue; const k = (l - SEG) / l, wa = a.fix ? 0 : b.fix ? 1 : .5, wb = b.fix ? 0 : 1 - wa; a.x += x * k * wa; a.y += y * k * wa; a.z += z * k * wa; b.x -= x * k * wb; b.y -= y * k * wb; b.z -= z * k * wb; }
      const e = n[N - 1]; if (!e.fix) { const x = p.x - e.x, y = p.y - e.y, z = p.z - e.z, l = Math.hypot(x, y, z); if (l > LEAD) { const k = (l - LEAD) / l * .7; e.x += x * k; e.y += y * k; e.z += z * k; } }
      if (c % 4 === 1) for (let i = 2; i < N; i++) { const a = n[i - 2], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1e-6, w = SEG * 2 * full; if (l >= w) continue; const k = (l - w) / l * .12; if (!a.fix) { a.x += x * k; a.z += z * k; } if (!b.fix) { b.x -= x * k; b.z -= z * k; } }
      if (c === 4 || c === 9) for (const q of n) { if (q.fix) continue; const f = T.floor(q.x, q.y + .12, q.z) + .05; if (q.y < f) { q.y = f; if (!q.hit) { q.hit = true; const s = this.loop !== undefined ? .05 : .3; q.x += (q.px - q.x) * s; q.z += (q.pz - q.z) * s; } } for (const b of T.near(q.x, q.y, q.z)) { if (b.port) continue; const r = .055; if (q.x <= b.x0 - r || q.x >= b.x1 + r || q.y <= b.y0 - r || q.y >= b.y1 || q.z <= b.z0 - r || q.z >= b.z1 + r) continue; const A = q.x - b.x0 + r, B = b.x1 + r - q.x, C = q.z - b.z0 + r, D = b.z1 + r - q.z, m = Math.min(A, B, C, D); if (m === A) q.x -= A; else if (m === B) q.x += B; else if (m === C) q.z -= C; else q.z += D; } }
    }
  }
}

// Bits of the building coming down: ceiling board, joists, planks. They tumble, knock people over and stay where they land.
class Rubble {
  constructor(sim) { this.sim = sim; this.l = []; }
  add(x, y, z, s, hot, v = 1) { const R = this.sim.rnd, l = this.l; if (l.length >= 170) l.splice(l.findIndex(c => c.rest) < 0 ? 0 : l.findIndex(c => c.rest), 1); l.push({ x, y, z, vx: (R() - .5) * 1.2 * v, vy: -R() * .6, vz: (R() - .5) * 1.2 * v, a: [R() * 6, R() * 6, R() * 6], w: [(R() - .5) * 5 * v, (R() - .5) * 3, (R() - .5) * 5 * v], s, hot, c: R(), rest: false, hit: false, t: 0 }); }
  plaster(e) { const R = this.sim.rnd; for (let i = 0; i < 2; i++) this.add(e.x + (R() - .5) * .5, e.y, e.z + (R() - .5) * .5, [.35 + R() * .35, .04, .3 + R() * .3], .12); }
  cave(e) { const R = this.sim.rnd; for (let i = 0; i < 4; i++) this.add(e.x + (R() - .5) * .7, e.y - .1, e.z + (i - 1.5) * .24, [.7 + R() * .5, .05, .2], .5 + R() * .4); this.add(e.x, e.y - .2, e.z + (R() - .5) * .4, [1.05, .16, .09], .9); if (e.items) for (let i = 0; i < 5; i++) this.add(e.x + (R() - .5), e.y + .3 + R() * .5, e.z + (R() - .5), [.3 + R() * .4, .2 + R() * .2, .25 + R() * .3], .7); }
  step() {
    const S = this.sim, T = S.tower, dt = DT; for (const c of this.l) {
      c.t += dt; c.hot = Math.max(0, c.hot - dt * .02); if (c.rest) { if (T.version !== c.ver) { c.ver = T.version; if (T.floor(c.x, c.y, c.z) < c.y - .5) { c.rest = false; c.hit = true; } } continue; }
      c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; for (let i = 0; i < 3; i++) c.a[i] += c.w[i] * dt; const b = T.blocked(c.x, c.y, c.z); if (b) { c.x -= c.vx * dt * 2; c.z -= c.vz * dt * 2; c.vx *= -.3; c.vz *= -.3; }
      if (!c.hit && c.vy < -2.5) for (const d of S.dolls) { if (d.state === 'safe' || d.state === 'lost' || Math.hypot(d.f.c.x - c.x, d.f.c.z - c.z) > .5 || c.y > d.p.hd.y + .2 || c.y < d.f.c.y - .4) continue; c.hit = true; const big = c.s[0] > .68; if (d.own) { if (big) S.knock(d, { x: c.vx, y: -1, z: c.vz }, .8); d.own.heat = Math.min(1, d.own.heat + c.hot * .1); S.emit('thud', d.f.c, big ? 1 : .4); } else { d.life -= big ? .06 : .02; S.emit('thud', d.f.c, .5); } c.vx *= -.4; c.vz *= -.4; c.vy *= .3; break; }
      const f = T.floor(c.x, c.y + .1, c.z) + c.s[1] / 2 + .02; if (c.y < f) { c.y = f; if (c.vy < -2 && c.t > .1 && c.s[0] > .5) S.emit('crash', c, Math.min(1, -c.vy / 9)); if (c.vy > -1.2) { c.rest = true; c.ver = T.version; } c.vy *= -.22; c.vx *= .5; c.vz *= .5; c.w = c.w.map(w => w * .35); for (const i of [0, 2]) c.a[i] += (Math.round(c.a[i] / Math.PI) * Math.PI - c.a[i]) * .8; } // lies flat
    }
  }
}
Object.assign(Fire, { Reel, Rubble, SEG, LONG }); void F;
})();
