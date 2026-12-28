// The space station rescue: suited crew outside on their lines, the engineer inside, the people to bring to the Hub, and the air running out. Uses the same jointed bodies as the other rescues, with no gravity.
// No drawing in here. The station is in station.js, how a body gets about with no weight is in move.js.
(function () {
const { DT, clamp, _ } = Rescue, { V, Q, H, Doll, part, stick, solve, settle, dist, ease_ } = _, { Station, Move, MODS, RING, HUB, LOCK, LAB, HAB, OUT, HALF, SIDES, joint, chest, spot, where, speed, tie, balance, still, fresh } = Space;
const SUB = Math.round(DT / H), a1 = V(), a2 = V(), a3 = V(), a4 = V(), nn = V(), UP = V(0, 1, 0);
const LINE = 26, NODES = 27, RESPAWN = 30;
// leak: how fast the hole empties the Lab. soon: when the second shower comes, and how much that varies, early enough that the crew is still at work. fix: seconds to fasten a plate. second: the size of the hole the shower makes in the Habitat
const LEVELS = {
  squall: { name: 'Slow leak', people: 5, leak: 1.2, tank: 210, fill: 2.2, drift: .1, wave: .35, soon: [120, 50], fix: 7 },
  storm: { name: 'Breach', people: 6, leak: 1.9, tank: 160, fill: 2, drift: .12, wave: .5, soon: [70, 35], fix: 9, second: .13 },
  monster: { name: 'Debris storm', people: 7, leak: 2.5, tank: 140, fill: 2, drift: .13, wave: .7, soon: [50, 30], fix: 11, second: .17, dark: 55 }
};

// A heavy thing adrift. Four weights at the corners of a tetrahedron inside it, which turn and stop exactly as the box would.
const SG = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], R3 = Math.sqrt(3);
class Crate {
  constructor(p, h, m, kind) { this.h = h; this.m = m; this.kind = kind; this.p = V(); this.v = V(); this.X = V(1, 0, 0); this.Y = V(0, 1, 0); this.Z = V(0, 0, 1); this.all = SG.map(s => { const q = part(m / 4, .05, 1); q.x = p.x + s[0] * h.x / R3; q.y = p.y + s[1] * h.y / R3; q.z = p.z + s[2] * h.z / R3; return q; }); this.links = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) this.links.push(stick(this.all[i], this.all[j], dist(this.all[i], this.all[j]))); this.R = h.length(); this.corners = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) this.corners.push(this.point(V(x * h.x, y * h.y, z * h.z))); this.rooms = []; this.hulls = []; this.frame(); }
  frame() { const [a, b, c, d] = this.all; this.p.set((a.x + b.x + c.x + d.x) / 4, (a.y + b.y + c.y + d.y) / 4, (a.z + b.z + c.z + d.z) / 4); this.v.set((a.vx + b.vx + c.vx + d.vx) / 4, (a.vy + b.vy + c.vy + d.vy) / 4, (a.vz + b.vz + c.vz + d.vz) / 4); this.X.set(a.x + b.x - c.x - d.x, a.y + b.y - c.y - d.y, a.z + b.z - c.z - d.z).normalize(); this.Y.set(a.x - b.x + c.x - d.x, a.y - b.y + c.y - d.y, a.z - b.z + c.z - d.z); this.Y.addScaledVector(this.X, -this.Y.dot(this.X)).normalize(); this.Z.crossVectors(this.X, this.Y); }
  point(l) { return { q: this.all, b: SG.map(s => (1 + R3 * (l.x * s[0] / this.h.x + l.y * s[1] / this.h.y + l.z * s[2] / this.h.z)) / 4) }; }
  local(p, o) { const x = p.x - this.p.x, y = p.y - this.p.y, z = p.z - this.p.z; return o.set(x * this.X.x + y * this.X.y + z * this.X.z, x * this.Y.x + y * this.Y.y + z * this.Y.z, x * this.Z.x + y * this.Z.y + z * this.Z.z); }
  world(l, o) { return o.copy(this.p).addScaledVector(this.X, l.x).addScaledVector(this.Y, l.y).addScaledVector(this.Z, l.z); }
}
// The safety line. A chain of light knots that the reel by the airlock lets out and takes in; it lies round whatever is in its way. It pulls on its wearer, and its own weight is too little to feel.
class Line {
  constructor(sim, d, tail) { this.sim = sim; this.d = d; this.tail = !!tail; this.on = true; this.n = []; this.C = 0; this.pull = V(); this.hulls = []; const c = d.f.c, N = tail ? 10 : NODES; for (let i = 0; i < N; i++) { const u = i / (N - 1), k = tail ? 1 - u : 0, s = tail ? tail : RING; this.n.push({ x: tail ? c.x + s.x * k : s.x + (c.x - s.x) * u, y: tail ? c.y + s.y * k : s.y + (c.y - s.y) * u, z: tail ? c.z + s.z * k : s.z + (c.z - s.z) * u, px: 0, py: 0, pz: 0, vx: tail ? d.f.v.x : 0, vy: tail ? d.f.v.y : 0, vz: tail ? d.f.v.z : 0 }); } this.L = this.length(); this.max = tail ? this.L : LINE; this.seg = this.L / (N - 1); }
  length() { let s = 0; const n = this.n; for (let i = 1; i < n.length; i++) s += Math.hypot(n[i].x - n[i - 1].x, n[i].y - n[i - 1].y, n[i].z - n[i - 1].z); return this.C = s; }
  step() {
    const S = this.sim.st, n = this.n, N = n.length - 1, c = this.d.f.c, h = DT / 3, e = n[N], damp = this.tail ? .9995 : .996;
    if (!this.tail) { this.L = Math.min(this.max, this.C); this.seg = Math.max(.02, (this.L - Math.min(.012, this.C * .01)) / N); } // the reel keeps it all but straight
    const ox = e.x, oy = e.y, oz = e.z; for (let k = 1; k <= 3; k++) {
      for (let i = this.tail ? 0 : 1; i < N; i++) { const q = n[i]; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; } e.x = ox + (c.x - ox) * k / 3; e.y = oy + (c.y - oy) * k / 3; e.z = oz + (c.z - oz) * k / 3;
      for (let it = 0; it < 3; it++) for (let j = 1; j <= N; j++) { const i = it & 1 ? N + 1 - j : j, a = n[i - 1], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.sqrt(x * x + y * y + z * z), f = l - this.seg; if (f <= 0) continue; const wa = i === 1 && !this.tail ? 0 : 1, wb = i === N ? 0 : 1; if (!wa && !wb) continue; const s = f / l / (wa + wb); a.x += x * s * wa; a.y += y * s * wa; a.z += z * s * wa; b.x -= x * s * wb; b.y -= y * s * wb; b.z -= z * s * wb; }
      if (this.seg > .02) for (let i = 1; i < N; i++) { const a = n[i - 1], b = n[i + 1], q = n[i]; q.x += ((a.x + b.x) / 2 - q.x) * .06; q.y += ((a.y + b.y) / 2 - q.y) * .06; q.z += ((a.z + b.z) / 2 - q.z) * .06; } // stiff enough not to lie in kinks
      for (let i = this.tail ? 0 : 1; i < N; i++) { const q = n[i]; if (q.x > -9 && q.x < 29 && Math.abs(q.y) < 2.4 && q.z > -2.4 && q.z < 7.7 || Math.abs(q.z) < .6 && q.y > 2 && q.y < 15.1 && Math.abs(q.x - Space.LX) < 11.6) { const u = S.hull(q.x, q.y, q.z, .05, Space.SOLID, nn); if (u > 0) { q.x += nn.x * u; q.y += nn.y * u; q.z += nn.z * u; const v = u > .02 ? u - .02 : 0; q.px += nn.x * v; q.py += nn.y * v; q.pz += nn.z * v; } } q.vx = (q.x - q.px) / h * damp; q.vy = (q.y - q.py) / h * damp; q.vz = (q.z - q.pz) / h * damp; }
    } this.length();
  }
  // What it does to its wearer: the reel drags a little as it pays out, brakes over the last few metres, stops them at the end, and then winds them gently back
  draw(i) {
    const d = this.d, n = this.n, N = n.length - 1, c = d.f.c, z = d.z; if (this.tail) return; const m = n[Math.max(0, N - 1)], w = n[Math.max(0, N - 2)], u = a1.set((m.x + w.x) / 2 - c.x, (m.y + w.y) / 2 - c.y, (m.z + w.z) / 2 - c.z), l = u.length(); if (l < .3) return; u.divideScalar(l); const v = -(d.f.v.x * u.x + d.f.v.y * u.y + d.f.v.z * u.z), fixed = this.sim.fixed(d); let a = 0; // v: how fast it is being pulled out
    if (v > .02) a += .03; const near = this.C - (this.max - 6); if (near > 0 && v > 0) a += v * near * near * .034; if (this.C > this.max) { a += clamp((this.C - this.max) * 14, 0, 9) * (v > -.3 ? 1 : 0) + Math.max(0, v) * 5; }
    if (!fixed) { if (i.reel && !this.sim.hauls(d)) a += clamp((1.25 + v) * 2.4, 0, 1.7); else if (this.C > this.max - 3 && z.free > .5) a += clamp((.28 + v) * .5, 0, .06); } if (a) for (const q of d.all) { q.ax += u.x * a; q.ay += u.y * a; q.az += u.z * a; } this.a = a;
  }
}

class SpaceSim {
  constructor(level = 'storm', o = {}) {
    const L = this.level = LEVELS[level], rnd = this.rnd = o.rnd || Dice.roll; Object.assign(this, { staged: true, space: true, weather: level, t: 0, ot: 0, over: null, overT: 0, events: [], crates: [], lines: [], people: [], crew: [], dolls: [] });
    this.st = new Station(L, rnd); (o.crew || ['engineer', 'spacewalker']).forEach(r => this.recruit(r)); if (!o.empty) this.settle(o); this.remember();
  }
  body(o) { const d = new Doll(o); d.dry = 1; d.life = d.warm = 1; d.z = fresh(); this.dolls.push(d); return d; }
  put(d, p, fwd, up = UP) { d.place(p, fwd, up); const z = d.z; z.eye.set(d.p.hd.x, d.p.hd.y, d.p.hd.z); z.spine.copy(up); const g = Math.abs(up.y) > .3 || fwd.x * fwd.x + fwd.z * fwd.z > .1 ? Math.atan2(-fwd.x, -fwd.z) : 0; z.F.setFromAxisAngle(UP, g); this.gaze(z, 0, 0); z.yaw0 = 0; z.face.set(0, 0, 1); z.room = this.st.at(d.f.c); z.g.L = z.g.R = z.sw = z.kick = z.clip = null; z.wind = 0; z.born = (z.born || 0) + 1; this.sense(d); }
  recruit(r) { const i = this.crew.length, d = this.body({ name: 'Crew ' + (i + 1), look: r === 'engineer' ? 'station' : 'walker' + ((i + 2) % 3 + 1), i, vest: 0 }); d.role = r; d.state = 'crew'; d.suit = r !== 'engineer'; d.own = { mode: 'on', air: 1, mask: 1, jets: d.suit ? 6 : 0, back: 0, down: 0, wound: 0, plate: null }; this.crew.push(d); this.home(d, true); this.pts = this.keep = null; return d; }
  // Spacewalkers begin beside the open outer door with a rail at hand, and everyone else in the Hub
  home(d, first) { const suits = this.crew.filter(c => c.suit), k = suits.indexOf(d); if (d.suit && first) this.put(d, V(Space.LX + [.62, -.62, .62, -.62][k], [-.5, -.5, .6, .6][k], 5.3 - (k > 1 ? .7 : 0)), V(0, -.85, .5).normalize(), V(0, .5, .85).normalize()); else this.put(d, V(2.6 - Math.max(0, this.crew.indexOf(d)) * .9, -.35, -.5 + .5 * (k + 1)), V(1, 0, 0)); }
  emit(type, p, s = 1, o) { if (this.events.length < 80) this.events.push({ type, x: p.x, y: p.y, z: p.z, s, ...o }); }
  limp(d) { return d.state === 'lost' || d.state === 'out' || !!(d.own && d.own.mode !== 'on'); }
  sense(d) { const z = d.z, S = this.st, c = d.f.c, m = S.at(c); z.room = m; S.near(c, 1.7, z.rooms); S.about(c, 1.7, z.hulls); }
  hauls(d) { const g = d.z.g; return g.L && g.L.k === 'line' ? g.L : g.R && g.R.k === 'line' ? g.R : null; }

  // ---------- One step ----------
  step(inp) {
    this.ot = this.t; this.t += DT; if (this.over) this.overT += DT; const ins = inp.crew || [], S = this.st; S.step(!this.over); for (const e of S.events) this.events.push(e); S.events.length = 0;
    for (const d of this.dolls) { for (const q of d.all) q.ax = q.ay = q.az = 0; d.frame(); this.sense(d); } for (const b of this.crates) { for (const q of b.all) q.ax = q.ay = q.az = 0; b.frame(); S.near(b.p, b.R + .3, b.rooms); S.about(b.p, b.R + .3, b.hulls); }
    let live = this.dolls.filter(d => !d.gone); this.crew.forEach((d, i) => { const n = this.over ? {} : ins[i] || {}; d.i = n; this.act(d, n); }); for (const d of this.people) if (!d.gone) this.folk(d); live = live.filter(d => !d.gone);
    // what people do to each other and to themselves cannot move the lot of them, unless one of them has hold of the station
    const done = new Set(); this.adrift = []; for (const d of live) { if (done.has(d)) continue; const l = this.group(d); let fix = false; for (const m of l) { done.add(m); if (m.z && this.fixed(m)) fix = true; } if (!fix) { const a = l.length > 1 ? l.flatMap(m => m.all) : d.all; if (l.length > 1 || !this.limp(d)) this.adrift.push(a); } }
    this.rope(); for (const q of this.parts(live)) { q.ux = q.ax; q.uy = q.ay; q.uz = q.az; q.ax = q.ay = q.az = 0; } for (const d of live) this.outer(d); this.solveAll(live); for (const d of this.dolls) d.frame(); for (const b of this.crates) b.frame(); if (!this.over) this.rules();
  }
  parts(live) { const l = []; for (const d of live) for (const q of d.all) l.push(q); for (const b of this.crates) for (const q of b.all) l.push(q); return l; }
  // Pushes that come from outside a body: legs against a wall, moving air, the line, a jet
  outer(d) {
    const z = d.z, k = z.kick, S = this.st; if (k) { const l = this.group(d), m = l.reduce((s, b) => s + b.all.reduce((n, q) => n + q.m, 0), 0); const w = still(l.flatMap(b => b.all), 14), n = Math.max(DT, k.T - k.t + DT), v = (a, b) => clamp((a - b) / n, -40, 40); k.a.set(v(k.v.x, w.v.x), v(k.v.y, w.v.y), v(k.v.z, w.v.z)); /* squared up by the arms and legs as they go */ for (const b of l) for (const q of b.all) { q.ax += k.a.x; q.ay += k.a.y; q.az += k.a.z; } if (k.off) { const n = m / k.off.all.reduce((s, q) => s + q.m, 0); for (const q of k.off.all) { q.ax -= k.a.x * n; q.ay -= k.a.y * n; q.az -= k.a.z * n; } } }
    if (z.room !== OUT) { S.wind(d.f.c, z.room, a1); if (a1.lengthSq() > 1e-5) for (const q of d.all) { q.ax += a1.x; q.ay += a1.y; q.az += a1.z; } }
    if (z.jet) for (const q of d.all) { q.ax += z.jet.v.x; q.ay += z.jet.v.y; q.az += z.jet.v.z; } if (z.recoil) { for (const q of d.all) { q.ax += z.recoil.x; q.ay += z.recoil.y; q.az += z.recoil.z; } z.recoil = null; }
    const h = this.hauls(d); if (h) { const o = h.line.d, u = a1.copy(d.f.c).sub(o.f.c), l = u.length(); if (d.i && d.i.reel && l > 1) { u.divideScalar(l); const v = (o.f.v.x - d.f.v.x) * u.x + (o.f.v.y - d.f.v.y) * u.y + (o.f.v.z - d.f.v.z) * u.z, F = clamp((1.15 - v) * 130, 0, 190); for (const q of o.all) { q.ax += u.x * F / o.mass; q.ay += u.y * F / o.mass; q.az += u.z * F / o.mass; } for (const q of d.all) { q.ax -= u.x * F / d.mass; q.ay -= u.y * F / d.mass; q.az -= u.z * F / d.mass; } } if (l < h.now) h.now = Math.max(1, l); }
    if (d.line && d.line.on) d.line.draw(d.i || {});
  }
  // The plate somebody has with them goes where they go
  stow() { if (this.plates) for (const q of this.plates) if (q.at === 'belt') { const d = this.crew.find(c => c.own.held === q); if (d) q.p.copy(d.f.hip); } }
  // The safety line clips on by itself at the outer door, and comes off when they are back in
  rope() {
    for (const d of this.crew) { const z = d.z, L = d.line; if (!L && d.suit && z.room === OUT && d.own.mode === 'on' && !d.own.cut && !d.tail) { d.line = new Line(this, d); this.lines.push(d.line); this.pts = null; this.emit('clip', d.f.c, .6, { m: OUT }); } else if (L && z.room !== OUT) this.unline(d); if (z.room !== OUT) d.own.cut = false; } this.stow();
    for (const L of this.lines) L.step();
  }
  unline(d) { const L = d.line; if (!L) return; L.on = false; d.line = null; this.lines = this.lines.filter(l => l !== L); this.pts = null; }

  // ---------- Bodies ----------
  solveAll(live) {
    const S = this.st, slack = live.filter(d => this.limp(d) || ((d.gone0 = 0), false)), parts = this.parts(live), sticks = [], grips = [], clips = []; for (const d of live) { for (const s of slack.includes(d) ? Rescue.loose(d) : d.links) sticks.push(s); } for (const b of this.crates) { for (const s of b.links) sticks.push(s); if (b.moor) clips.push([b.moor.at, b.moor.p, b.moor.l]); }
    for (const d of live) { const z = d.z; for (const s of SIDES) { const g = z.g[s]; if (!g) continue; grips.push([joint(d.p['a' + s]), g.k === 'line' ? chest(g.line.d) : g.p, g]); } if (z.clip && z.clip.d && (z.clip.d.gone || z.clip.d.state === 'lost')) z.clip = null; if (z.clip) clips.push([chest(d), z.clip.d ? chest(z.clip.d) : z.clip.p, z.clip.l]); }
    const pairs = [], near = []; for (let i = 0; i < live.length; i++) { for (let j = i + 1; j < live.length; j++) if (live[i].f.c.distanceToSquared(live[j].f.c) < 2.6) pairs.push([live[i].core.concat(live[i].p.hd), live[j].core.concat(live[j].p.hd)]); for (const b of this.crates) if (live[i].f.c.distanceTo(b.p) < b.R + 1.4) near.push([live[i], b]); }
    for (let n = 0; n < SUB; n++) {
      for (const l of this.adrift) balance(l); // muscles are ux, uy, uz; pushes from outside are ax, ay, az
      for (const q of parts) { q.px = q.x; q.py = q.y; q.pz = q.z; q.vx += (q.ux + q.ax) * H; q.vy += (q.uy + q.ay) * H; q.vz += (q.uz + q.az) * H; q.x += q.vx * H; q.y += q.vy * H; q.z += q.vz * H; }
      for (const s of sticks) solve(s); for (const d of slack) Rescue.joints(d, 1.15); for (const [a, b, g] of grips) { if (g.now > g.l) g.now = Math.max(g.l, g.now - H * 3.4); tie(a, b, g.now, .8); } for (const [a, b, l] of clips) tie(a, b, l);
      for (const d of live) { const z = d.z, L = z.loop; if (L) for (const [q, k] of [[d.p.fL, -1], [d.p.fR, 1]]) { a1.crossVectors(L.fwd, L.up).multiplyScalar(k * .16).add(L.p); q.x += (a1.x - q.x) * .5; q.y += (a1.y - q.y) * .5; q.z += (a1.z - q.z) * .5; } if (z.hulls.length) { const rub = slack.includes(d) ? .02 : .006; for (const q of d.all) this.bump(q, z.rooms, z.hulls, rub, S); } }
      for (const [A, B] of pairs) for (const p of A) for (const q of B) { const x = p.x - q.x, y = p.y - q.y, z = p.z - q.z, l = Math.sqrt(x * x + y * y + z * z), r = p.r + q.r; if (l < r && l > .01) { const w = p.w + q.w, c = Math.min(r - l, .008) / l / w; p.x += x * c * p.w; p.y += y * c * p.w; p.z += z * c * p.w; q.x -= x * c * q.w; q.y -= y * c * q.w; q.z -= z * c * q.w; } }
      for (const [d, b] of near) { b.frame(); for (const q of d.all) this.shoulder(q, b); } for (const b of this.crates) for (const c of b.corners) { where(c, a2); const u = S.hit(a2.x, a2.y, a2.z, .03, b.rooms, b.hulls, nn); if (u > 0) { a3.copy(nn); const w = Space.give(c); for (let i = 0; i < 4; i++) { const q = b.all[i], m = Math.min(u, .05) * q.w * c.b[i] / w; q.x += a3.x * m; q.y += a3.y * m; q.z += a3.z * m; } } }
      for (const q of parts) { q.vx = (q.x - q.px) / H; q.vy = (q.y - q.py) / H; q.vz = (q.z - q.pz) / H; const v = q.vx * q.vx + q.vy * q.vy + q.vz * q.vz; if (v > 400) { const c = 20 / Math.sqrt(v); q.vx *= c; q.vy *= c; q.vz *= c; } } for (const d of live) settle(d.all, slack.includes(d) ? .03 : .02);
    }
  }
  // Soft contact with the station: stopped, not thrown back, and slides along it
  bump(q, rooms, hulls, rub, S) { const u = S.hit(q.x, q.y, q.z, q.r, rooms, hulls, nn); if (u <= 0) return; q.x += nn.x * u; q.y += nn.y * u; q.z += nn.z * u; ease_(q, nn, u); const vx = q.x - q.px, vy = q.y - q.py, vz = q.z - q.pz, n = vx * nn.x + vy * nn.y + vz * nn.z; q.px += (vx - nn.x * n) * rub; q.py += (vy - nn.y * n) * rub; q.pz += (vz - nn.z * n) * rub; }
  // A body against a crate: the ball is pushed out through the nearest face and the crate the other way
  shoulder(q, b) {
    const l = b.local(q, a2), h = b.h, x = h.x + q.r - Math.abs(l.x), y = h.y + q.r - Math.abs(l.y), z = h.z + q.r - Math.abs(l.z), m = Math.min(x, y, z); if (m <= 0) return; if (m === x) nn.copy(b.X).multiplyScalar(l.x < 0 ? -1 : 1); else if (m === y) nn.copy(b.Y).multiplyScalar(l.y < 0 ? -1 : 1); else nn.copy(b.Z).multiplyScalar(l.z < 0 ? -1 : 1);
    const at = b.hitAt || (b.hitAt = { q: b.all, b: [0, 0, 0, 0] }); for (let i = 0; i < 4; i++) { const s = SG[i]; at.b[i] = (1 + R3 * (clamp(l.x / h.x, -1, 1) * s[0] + clamp(l.y / h.y, -1, 1) * s[1] + clamp(l.z / h.z, -1, 1) * s[2])) / 4; } const w = q.w + Space.give(at), c = Math.min(m, .012) / w; q.x += nn.x * c * q.w; q.y += nn.y * c * q.w; q.z += nn.z * c * q.w; for (let i = 0; i < 4; i++) { const p = b.all[i], k = c * p.w * at.b[i]; p.x -= nn.x * k; p.y -= nn.y * k; p.z -= nn.z * k; }
  }
  get saved() { return this.people.filter(d => d.state === 'safe').length; }
  get left() { return this.people.filter(d => d.state !== 'safe' && d.state !== 'lost'); }
  get outside() { return this.left.length; } get swimmer() { return this.cue || (this.cue = { mode: 'sill' }); } get swimmers() { return this.crew; } get carry() { return this.crew.some(d => SIDES.some(s => d.z.g[s] && d.z.g[s].k === 'doll')); } // what the music listens to
  end(why) { this.over = why; this.overT = 0; }

  // ---------- Pictures between steps ----------
  remember() { const l = this.pts || (this.pts = [...this.dolls.flatMap(d => d.all), ...this.crates.flatMap(b => b.all), ...this.lines.flatMap(l => l.n)]); for (const q of l) { q.ox = q.x; q.oy = q.y; q.oz = q.z; } for (const d of this.dolls) (d.z.oF || (d.z.oF = Q())).copy(d.z.F); this.ot = this.t; }
  blend(k) {
    if (k >= 1 || !this.pts) return () => {}; const l = this.pts, S = this.keep && this.keep.length >= l.length * 3 ? this.keep : (this.keep = new Float64Array(l.length * 3)), t = this.t; let i = 0; for (const q of l) { S[i++] = q.x; S[i++] = q.y; S[i++] = q.z; if (q.ox === undefined) continue; q.x = q.ox + (q.x - q.ox) * k; q.y = q.oy + (q.y - q.oy) * k; q.z = q.oz + (q.z - q.oz) * k; }
    for (const d of this.dolls) { const z = d.z; (z.kF || (z.kF = Q())).copy(z.F); if (z.oF) z.F.copy(z.oF).slerp(z.kF, k); d.frame(); } for (const b of this.crates) b.frame(); this.t = this.ot + (t - this.ot) * k;
    return () => { i = 0; for (const q of l) { q.x = S[i++]; q.y = S[i++]; q.z = S[i++]; } for (const d of this.dolls) { d.z.F.copy(d.z.kF); d.frame(); } for (const b of this.crates) b.frame(); this.t = t; };
  }
}
Object.assign(SpaceSim.prototype, Move);
Object.assign(Space, { SpaceSim, LEVELS, Crate, Line, LINE });
void speed; void spot; void MODS; void HUB; void LOCK; void LAB; void HAB; void HALF; void a4; void RESPAWN;
})();
