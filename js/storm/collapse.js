// How the oil rig comes down: which leg buckles first and what it all turns about, what tears off, what a falling piece does to whatever it lands on,
// the crane, the splash and the ring wave it sends out, and what floats afterwards. The blocks themselves and how they push on each other are in wreck.js. No drawing in here.
(function () {
const { Sim, DT, clamp, Part, Block, wreckage: K, _ } = Rescue, { V, Q, G, UP } = _;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), q1 = Q(), q2 = Q(), W = {}, abs = Math.abs, H = K.H, S = K.S, NONE = Q(), DEEP = -9, GONE = -24, DOWN = -15, MOST = 64, ROOM = 60, HEAVY = 2000, FAST = 5; /* what kills whoever it lands on: two tonnes, closing at five metres a second */
// The yellow legs down to the waves: [section, height of its lowest floor, where they stand]
const LEGS = [['qu', 'QA', 19, [[-69, -9], [-47, -9], [-47, 9], [-69, 9]]], ['mn', 'M1', 15, [[-18, -15], [18, -15], [18, 15], [-18, 15]]], ['we', 'W1', 13, [[54, -4], [74, -4], [74, 16], [54, 16]]], ['fl', 'F1', 29, [[-21, -72], [-5, -72], [-5, -60], [-21, -60]]]], STUMP = 3.8;
const BOOM = { a: V(16, 58.4, -7.6), e: V(16, 85, -56) }; // foot and tip of the crane's boom
// Which stair can go without cutting a floor off, because the other one goes to the same place
const TWIN = { S1a: 'S1b', S1b: 'S1a', S2a: 'S2b', S2b: 'S2a', S3a: 'S3b', S3b: 'S3a', S4a: 'S4b', S4b: 'S4a' };
const luck = (a, b) => a + (b - a) * Dice.roll();

class Fall {
  constructor(R) {
    this.R = R; this.s = R.s; this.parts = []; this.blocks = []; this.joints = []; this.busy = 0; this.noise = 0; this.over = 0; this.full = 1; this.log = null;
    for (const m of R.mods) this.make(m);
    const stumps = []; for (const [id, low, y, l] of LEGS) { const m = R.by[low], top = y - 1.85, bay = R.bays[id]; bay.piles = []; bay.braces = []; l.forEach(([x, z], i) => { stumps.push({ p: V(x, STUMP - 22, z), q: NONE, h: V(1.7, 22, 1.7) }); bay.piles.push(this.add(m, 'pile', [{ p: V(x, (STUMP + top) / 2 + .05, z), q: NONE, h: V(1.6, (top - STUMP) / 2, 1.6) }], 1500 * (top - STUMP), { foot: V(x, STUMP, z) })); const [u, v] = l[(i + 1) % 4], ex = abs(u - x) / 2 - 1.9, ez = abs(v - z) / 2 - 1.9; bay.braces.push(this.add(m, 'brace', [{ p: V((x + u) / 2, (5 + top) / 2, (z + v) / 2), q: NONE, h: V(Math.max(.3, ex), (top - 5) / 2, Math.max(.3, ez)) }], 7000)); }); }
    this.ground = new Block([new Part(-1, R.mods[0], 'solid', stumps, 1e6)], true); this.ground.tag = 'ground'; this.ground.put(V(), NONE); for (const m of R.mods) this.stand(m);
    const b = this.s.base; if (b && b.solid) { const l = [{ p: V(0, -4.5, 6), q: NONE, h: V(b.hw, 4.5, b.half - 6) }, { p: V(0, -4.5, -b.half + 14), q: NONE, h: V(b.hw * .55, 4.5, 14) }, ...b.solid.map(c => ({ p: V((c.x0 + c.x1) / 2, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2), q: NONE, h: V((c.x1 - c.x0) / 2, (c.y1 - c.y0) / 2, (c.z1 - c.z0) / 2) }))]; this.boat = new Block([new Part(-2, R.mods[0], 'solid', l, 4e6)], true); this.boat.tag = 'boat'; }
    this.crane = { k: 0, dir: 0, t: 0 };
  }
  add(m, kind, boxes, kg, o) { const p = new Part(this.parts.length, m, kind, boxes, kg, o); this.parts.push(p); m.parts.push(p); return p; }
  // What one floor is made of: its deck in one piece or two, and everything that stands on it
  make(m) {
    m.parts = []; const at = (x, y, z) => m.world(x, y, z, V()), W2 = m.hw, L = m.half, bx = (x0, x1, y0, y1, z0, z1, q = m.hq) => ({ p: at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, h: V((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2) });
    m.cut = null; if (m.bridge || m.stair) { const l = m.land, run = 2 * L - (m.stair ? 2 * l : 0), a = Math.atan2(m.rise, run), ln = Math.hypot(run, m.rise) / 2, q = m.hq.clone().multiply(q1.setFromAxisAngle(V(1, 0, 0), -a)), th = m.stair ? .3 : .42, piece = (u0, u1) => { const c = (u0 + u1) / 2; return { p: at(0, m.rise / 2, 0).add(a1.set(0, m.stair ? -.32 : -.44, c).applyQuaternion(q)), q, h: V(W2, th, (u1 - u0) / 2 - .06) }; };
      if (m.stair) this.add(m, 'stair', [piece(-ln, ln)], 5200, { half_: 0 }); else if (L < 6) this.add(m, 'bridge', [piece(-ln, ln)], 900 * L); else { const c = Math.round(m.nz * luck(.38, .62)); m.cut = { z: true, at: c / m.nz * 2 * L - L, c }; const u = m.cut.at / L * ln; this.add(m, 'bridge', [piece(-ln, u)], 420 * (L + m.cut.at)); this.add(m, 'bridge', [piece(u, ln)], 420 * (L - m.cut.at)); } return; }
    const small = m.id === 'JB', y0 = small ? -.4 : -1.7, kg = 330; if (W2 * L < 55) this.add(m, 'slab', [bx(-W2, W2, y0, 0, -L, L)], kg * 4 * W2 * L); else { const z = L >= W2, n = z ? m.nz : m.nx, c = Math.round(n * luck(.4, .6)), h = z ? L : W2, cut = c / n * 2 * h - h; m.cut = { z, at: cut, c }; this.add(m, 'slab', [z ? bx(-W2, W2, y0, 0, -L, cut) : bx(-W2, cut, y0, 0, -L, L)], kg * 2 * (z ? W2 : L) * (cut + h)); this.add(m, 'slab', [z ? bx(-W2, W2, y0, 0, cut, L) : bx(cut, W2, y0, 0, -L, L)], kg * 2 * (z ? W2 : L) * (h - cut)); }
    const legs = m.solid.filter(b => b.leg); m.columns = [];
    for (const b of m.solid) { const w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0, one = (kind, kg) => this.add(m, kind, [bx(b.x0, b.x1, b.y0 + .02, b.y1 - (h > 6.5 && kind === 'block' ? .65 : .02), b.z0, b.z1)], kg, { b });
      if (b.leg) { if (m.id === 'M4') m.columns.push(this.add(m, 'column', [bx(b.x0, b.x1, .02, b.y1 - .65, b.z0, b.z1)], 1500, { b })); else if (m.id !== 'M5') { const p = m.parts[m.cut && (m.cut.z ? b.z0 + .5 : b.x0 + .5) > m.cut.at ? 1 : 0], c = bx(b.x0, b.x1, .02, b.y1 - .65, b.z0, b.z1); c.part = p; c.kg = 1000; p.boxes.push(c); p.kg += 1000; } }
      else if (b.derrick) { this.add(m, 'tower', [...legs.map(c => bx(c.x0, c.x1, .02, 10, c.z0, c.z1)), bx(-3.5, 3.5, 10, 26.9, -3.5, 3.5)], 42000, { b, cols: legs }); this.add(m, 'tower', [bx(-2.1, 2.1, 27.1, 41, -2.1, 2.1)], 15000); }
      else if (b.boom) { if (b.boom > 1) continue; const d = BOOM.e.clone().sub(BOOM.a), l = d.length(), q = Q().setFromUnitVectors(V(0, 0, 1), d.divideScalar(l)); this.boom = [0, 1, 2].map(k => this.add(m, 'boom', [{ p: BOOM.a.clone().addScaledVector(d, l * (k + .5) / 3), q, h: V(1.34, 1.3, l / 6 - .1) }], 9000, { boom: true })); this.boom.dir = d; this.boom.len = l; this.hook = this.add(m, 'hook', [{ p: V(16, 73.9, -56.4), q: NONE, h: V(.6, 1.5, .4) }], 3500, { hook: true }); }
      else if (b.cab) one('cab', 46000); else if (b.post) one('tower', 40000); else if (b.flare) this.add(m, 'tower', [bx(b.x0, b.x1, .02, 26, b.z0, b.z1)], 14000, { b }); else if (b.stack) one('tower', 22000); else if (b.mast) this.add(m, 'tower', [bx(b.x0, b.x1, .02, 15, b.z0, b.z1)], 1800, { b }); else if (b.block) one('block', 55 * w * h * d); else if (b.tank) one('tank', 125 * w * h * d); else if (b.tree || b.pipes) one('solid', b.pipes ? 9000 : 6000); else one('box', 95 * w * h * d); }
  }
  // The part of a floor that a spot on it belongs to, in the floor's own metres
  bit(m, x, z) { return m.parts[m.cut && (m.cut.z ? z : x) > m.cut.at ? 1 : 0]; }
  attached(m) { return m.parts.filter(p => !p.off); }
  stand(m) { const l = this.attached(m); m.hull = new Block(l, m); m.hull.tag = m.bay.id; this.place(m); }
  place(m) { const h = m.hull; q2.copy(m.hq).conjugate().premultiply(m.q); h.put(a1.copy(m.at).applyQuaternion(q2).negate().add(m.pos), q2); m.velAt(h.pos, a2); const s = h.s; s[0] = a2.x; s[1] = a2.y; s[2] = a2.z; s[3] = m.w.x; s[4] = m.w.y; s[5] = m.w.z; h.laid = true; }
  holder(p) { return p.off ? p.body : p.mod.body || p.mod.hull; }

  // ---- Coming loose ----
  // Parts that move together from now on, starting where from has carried them
  free(parts, from, tag, still = false) { const b = new Block(parts); b.tag = tag; b.put(from.origin(a1), from.q, from); b.t0 = this.R.t; this.blocks.push(b); return b; }
  single(p, from) { // on its own
    const m = p.mod, b = this.free([p], from, p.bay0.id); p.off = true; p.body = b; p.gone = false; if (p.b) { const i = m.solid.indexOf(p.b); if (i >= 0) m.solid.splice(i, 1); } if (p.cols) m.solid = m.solid.filter(c => !p.cols.includes(c)); if (p.boom) m.solid = m.solid.filter(c => !c.boom); p.move(); p.pp.copy(p.pos); return b;
  }
  // One part off whatever it belongs to, which goes on without it
  loosen(p, kick = 0) {
    if (p.off) return p.body; const m = p.mod, was = this.holder(p), b = this.single(p, was); was.parts = was.parts.filter(q => q !== p); if (was.parts.length) { const s = was.s, o = was.origin(V()), q = was.q.clone(), c = was.pos.clone(); was.weigh(); if (was.stands) this.place(m); else { const v = was.velAt(c.x, c.y, c.z, V()); was.q.copy(q); was.pos.copy(was.c0).applyQuaternion(q).add(o); const x = was.pos.x - c.x, y = was.pos.y - c.y, z = was.pos.z - c.z; s[0] = v.x + s[4] * z - s[5] * y; s[1] = v.y + s[5] * x - s[3] * z; s[2] = v.z + s[3] * y - s[4] * x; was.lay(); } } if (kick) this.jog(b, kick); return b;
  }
  jog(b, k) { const s = b.s; s[0] += luck(-1, 1) * k; s[1] += luck(0, .6) * k; s[2] += luck(-1, 1) * k; const w = k / Math.max(2, b.reach); s[3] += luck(-1, 1) * w; s[4] += luck(-1, 1) * w; s[5] += luck(-1, 1) * w; }
  drop(b) { const i = this.blocks.indexOf(b); if (i >= 0) this.blocks.splice(i, 1); b.dead = true; }
  // A whole section breaks up into its floors
  sever(b, k = .5) {
    if (b.dead || !b.mods) return; this.drop(b); for (const m of b.mods) { m.body = null; const l = this.attached(m); if (!l.length) { m.gone = true; continue; } if (l.length === 1) { this.jog(this.single(l[0], b), k); m.gone = true; continue; } const c = this.free(l, b, b.tag); c.mod = m; m.body = c; this.jog(c, k); c.over = 0; if (b.way) { const g = luck(.3, 1) * 5 * clamp((m.at.y - b.low) / 26 + .1, 0, 1); a1.copy(b.way).applyQuaternion(b.q); c.s[0] += a1.x * g; c.s[1] += a1.y * g; c.s[2] += a1.z * g; } /* the upper floors shear off the way it is leaning */ } this.litter(b.at, 5, 6);
  }
  // A floor breaks: its deck in two, and everything off it
  crack(b, k = 1) { const m = b.mod; if (b.dead || !m) return; this.drop(b); m.body = null; for (const p of this.attached(m)) this.jog(this.single(p, b), p.wreck === 'slab' ? k * .5 : k); m.gone = true; this.litter(b.pos, 4, 4); }
  pin(a, r, b, life, o) { this.joints.push({ a, b, r: r.clone(), r2: r.clone(), end: this.R.t + life, max: 0, ...o }); }
  litter(p, n, r) { const l = this.s.scrap; for (let i = 0; i < n && l.length < 40; i++) l.push({ p: V(p.x + luck(-r, r), p.y + luck(-1, 1.5), p.z + luck(-r, r)), v: V(luck(-5, 5), luck(1, 7), luck(-5, 5)), a: Dice.roll() * 6, w: V(luck(-.5, .5), luck(0, .3), luck(-.5, .5)), s: 1.1, t: 0, k: 1 + (Dice.roll() * 2 | 0), hits: 0, light: true }); } // small stuff thrown off a break. It clatters about but hurts nobody: the blocks themselves do that

  // ---- What gives way, and what it turns about ----
  topple(bay) {
    const R = this.R, id = bay.id, mods = bay.mods.slice(), o = bay.o, piles = bay.piles; this.busy = R.t;
    if (bay.link && bay.link.length === 2 || mods.length === 1 && mods[0].bridge) { this.bury(mods); return mods.forEach(m => this.snapWalk(m)); }
    for (const k in R.bays) { const c = R.bays[k]; if (c.on === id && !c.fell) { c.fell = true; mods.push(...c.mods); this.s.emit('collapse', c.mods[0].world(0, 0, 0, a3), .6); } } this.bury(mods);
    const loose = []; if (id === 'dk' || id === 'cr' && !this.crane.down) loose.push(...mods.filter(m => m.stair)); if (id === 'cr' && !this.crane.down) this.dropBoom();
    for (const m of loose) { const f = m.hull; m.hull = null; this.jog(this.single(this.attached(m)[0], f), .3); m.gone = true; } const body = mods.filter(m => !loose.includes(m) && !m.gone);
    // the legs on the side it is going to buckle out from under it, and the bracing with them
    let pins = [], to = null; if (piles) { const c = V(); piles.forEach(p => c.addScaledVector(p.foot, .25)); const far = piles.map((p, i) => ({ p, i, d: (p.foot.x - c.x) * o.x + (p.foot.z - c.z) * o.z })).sort((a, b) => a.d - b.d || a.i - b.i); for (const { p } of far.slice(2)) { const b = this.loosen(p); b.ghost = R.t + 2.2; b.s[0] += o.x * 1.6; b.s[2] += o.z * 1.6; b.s[1] -= 2; b.s[3] -= bay.axis.x * .3; b.s[5] -= bay.axis.z * .3; } for (const p of bay.braces) { const b = this.loosen(p, .4); b.ghost = R.t + 1.4; b.s[1] -= 1.5; } pins = far.slice(0, 2).map(({ p }) => V(p.foot.x + o.x * 1.6, STUMP + .05, p.foot.z + o.z * 1.6)); to = 'ground'; }
    else if (id === 'dk') { const up = R.by.M4; if (up && !up.gone && !up.bay.fell) { const l = up.columns.map((p, i) => ({ p, i, d: p.boxes[0].p.x * o.x + p.boxes[0].p.z * o.z })).sort((a, b) => a.d - b.d || a.i - b.i); for (const { p } of l.slice(2)) if (!p.off) { const b = this.loosen(p, .5); b.ghost = R.t + .5; b.s[0] += o.x * 2; b.s[2] += o.z * 2; } pins = l.slice(0, 2).map(({ p }) => V(p.boxes[0].p.x + o.x * .5, 46.3, p.boxes[0].p.z + o.z * .5)); to = l[0].p; } }
    else { const m = mods[0], h = m.hang; if (h) { for (const u of [-.8, .8]) pins.push(m.world(h[0] ? h[0] * m.hw : u * m.hw, -1.66, h[1] ? h[1] * m.half : u * m.half, V())); const n = this.beside(m, pins); to = n && this.bit(n, 0, 0); } }
    for (const m of body) { const f = m.hull; m.hull = null; m.f0_ = f; } const all = body.flatMap(m => this.attached(m)), src = body[0].f0_, b = this.free(all, src, id); for (const m of body) { m.body = b; m.f0_ = null; } if (body.length > 1) b.mods = body; else b.mod = body[0]; b.lim = luck(.3, .46); if (piles) { b.way = o.clone(); b.low = body[0].at.y; } b.hinged = pins.length; b.wob = R.t;
    if (to) { const v = .05, x = bay.axis; b.s[3] += x.x * v; b.s[5] += x.z * v; } let c = b; if (all.length === 1) { b.mod = null; this.drop(b); c = this.single(all[0], b); body[0].body = null; body[0].gone = true; }
    if (to) { const l = piles ? 9 : luck(2.4, 4.5); for (const p of pins) this.pin(all[0], p, to === 'ground' ? null : to, l, { of: c }); } this.litter(body[0].pos, 4, 5);
  }
  beside(m, l) { const R = this.R; let n = null, bd = 3; for (const o of R.mods) { if (o === m || o.gone || o.bay.fell || o.rise || o.bridge) continue; let d = 0; for (const p of l) { const q = o.local(p, a2); d += Math.max(0, abs(q.x) - o.hw) + Math.max(0, abs(q.z) - o.half) + Math.max(0, abs(q.y + 1.1) - .8); } if (d < bd) { bd = d; n = o; } } return n; }
  // A catwalk goes in the middle, and each half swings down from its own end
  snapWalk(m) {
    const f = m.hull; m.hull = null; const l = this.attached(m), L = m.half; l.forEach((p, i) => { const b = this.single(p, f); if (l.length > 1 || i) { const e = i ? L : -L, ps = [-.8, .8].map(x => m.world(x, m.slope(0, e) - .84, e, V())), n = this.beside(m, ps); /* it turns about the bottom edge of its end, so nothing of it is driven into the deck it hangs from */ if (n) for (const q of ps) this.pin(p, q, this.bit(n, ...(({ x, z }) => [x, z])(n.local(q, a3))), luck(1.6, 5), {}); } b.s[1] -= .5; }); m.gone = true; m.body = null; this.litter(m.pos, 3, 2);
  }
  // One floor out of a section that still stands: it gets a section of its own, that has already gone
  tear(m) { const R = this.R, was = m.bay; was.mods = was.mods.filter(o => o !== m); const b = m.bay = R.lone(was, m); b.fell = true; this.s.emit('collapse', m.world(0, 0, 0, a3), .35); this.topple(b); return b; }
  mayTear(m) { const R = this.R; if (m.bay.fell) return false; if (m.bridge) { const k = m.bay.link; return !!k && k.length === 2 && Object.values(R.bays).some(b => b !== m.bay && !b.fell && b.hp > .3 && b.link && b.link.length === 2 && b.link[0] === k[0] && b.link[1] === k[1]); } const t = TWIN[m.id] && R.by[TWIN[m.id]]; return !!t && !t.gone && !t.bay.fell; }

  // ---- The crane: the brake on the turntable goes and the boom swings round on the wind, then the stays part and it comes down across whatever is under it. It lies there until the tower goes over and drags it off ----
  craneStep(t) {
    const R = this.R, c = this.crane, b = R.bays.cr, J = R.by.JB; if (!J || J.gone || b.fell || c.down) return; if (b.lean > .1 && !c.t) { c.t = t; const up = !R.bays.dk.fell; c.to = up ? luck(.86, .98) : luck(1.2, 1.75); /* short of the derrick while that stands, else right across the top deck */ this.s.emit('swing', J.pos, 1); }
    if (!c.t) return; const e = clamp((t - c.t) / 11, 0, 1); c.k = c.to * (e * e * (3 - 2 * e) + .05 * Math.sin(e * 9.42) * (1 - e)); J.slew = c.k; b.still = false; if (e >= 1) { c.k = c.to + .012 * Math.sin((t - c.t) * 1.7); J.slew = c.k; if (b.lean > .5) this.dropBoom(); }
  }
  dropBoom() {
    const R = this.R, J = R.by.JB, c = this.crane; if (c.down) return; c.down = R.t || .01; const f = this.holder(this.boom[0]), b = this.free(this.boom.slice(), f, 'boom'), h = this.single(this.hook, f); for (const p of this.boom) { p.off = true; p.body = b; p.gone = false; p.move(); p.pp.copy(p.pos); } const rest = f.parts.filter(p => !this.boom.includes(p) && p !== this.hook); J.solid = J.solid.filter(q => !q.boom); f.parts = rest; f.weigh(); if (f.stands) this.place(J); b.boom = true; b.mate = J; h.mate = J; b.s[4] += luck(.02, .08); const cab = J.parts.find(p => p.wreck === 'cab');
    for (const x of [-1.1, 1.1]) this.pin(this.boom[0], V(16 + x, 58.4, -7.6), cab, 60, { foot: true }); this.pin(this.boom[2], V(16, 84.6, -56.3), this.hook, 200, { r2: V(16, 75.4, -56.4), rope: 9.2 }); R.bays.cr.hurry = luck(9, 13); this.s.emit('part', b.spot(BOOM.e, a3), 1); this.s.emit('collapse', J.pos, .7);
  }
  // The boom folds where it was hit, and hangs together by its chords for a while
  buckle(b) { const f = this.boom, d = f.dir; if (!b.boom || b.dead) return; this.drop(b); const l = f.filter(p => p.body === b); b.boom = false; for (const p of l) { const c = this.free([p], b, 'boom'); p.body = c; p.up = -1; c.mate = b.mate; p.move(); p.pp.copy(p.pos); this.jog(c, .25); } for (let k = 1; k < 3; k++) { const at = BOOM.a.clone().addScaledVector(d, f.len * k / 3), u = V(0, -d.z, d.y).multiplyScalar(-1.1); for (const x of [-1, 1]) this.pin(f[k - 1], at.clone().add(u).setX(16 + x), f[k], luck(7, 16), { soft: true }); } }

  // ---- What a falling piece does to whatever is still standing ----
  strike(m) {
    const R = this.R, s = this.s, b = m.bay, k = clamp(m.jolt / 520000, 0, 1.6), at = m.hurtAt; if (k < .04 || R.t < (m.hurtT || 0)) return; m.hurtT = R.t + .3; if (this.log) this.log.push({ t: R.t, m: m.id, k, by: m.by && m.by.tag }); s.emit('crunch', at, clamp(.35 + k, .3, 1.5)); this.litter(at, 1 + Math.round(k * 5), 1.5 + k * 2); this.fling(at, 3 + 5 * k, 1.5 + 3 * k);
    if (b.fell) return; if (k > .12 && R.t > (b.jarT || 0)) { b.jarT = R.t + 2.5; b.shake(s, .2 + .55 * Math.min(1, k)); } if ((m.bridge || m.stair) && k > .1 && this.mayTear(m)) { if (m.bridge) { b.severed = true; b.hp = 0; } else this.tear(m); return; }
    { const big = b.piles, low = big ? .24 : .16, d = Math.min(.02 + .1 * k, big ? Math.max(0, .24 - (b.bashed || 0)) : 1); b.bashed = (b.bashed || 0) + d; b.hp = Math.max(Math.min(b.hp, low), b.hp - d); } /* it may bring the next one down, but never without the groaning first, and a whole tower stands a good deal */ if (m.rise || m.bridge) return; const l = m.local(at, V());
    for (let i = 0, n = Math.ceil(k * 3); i < n; i++) { const x = clamp(l.x + luck(-4, 4), -m.hw + .1, m.hw - .1), z = clamp(l.z + luck(-4, 4), -m.half + .1, m.half - .1), c = m.cell(x, z); if (!m.hole[c] && R.mayDrop(m, c)) R.dropPanel(m, c); }
    if (k > .15) for (let i = 0; i < 2 + k * 4; i++) { const c = m.cell(clamp(l.x + luck(-5, 5), -m.hw, m.hw), clamp(l.z + luck(-5, 5), -m.half, m.half)); if (m.wet_[c] < .2 && Dice.roll() < .6) m.f[c] = Math.max(m.f[c], luck(.25, .7)); } // sparks into spilt oil
    if (k > .2 && this.blocks.length < MOST) for (const p of this.attached(m)) if (p.b && !p.b.leg && !p.b.cab && !p.b.post && !p.b.derrick && !p.b.block && !p.boom && !p.hook) { const c = p.boxes[0], q = a4.copy(c.p); m.hull.spot(q, q); if (Math.hypot(q.x - at.x, q.z - at.z) < 3 + 3 * k + Math.max(c.h.x, c.h.z)) { const n = this.loosen(p), x = q.x - at.x, z = q.z - at.z, g = 3.5 * Math.min(1, k) / (Math.hypot(x, z) || 1); n.s[0] += x * g; n.s[2] += z * g; n.s[1] += 1.5 * k; s.emit('snap', q, 1); break; } }
  }
  // Which squares of the floors still standing have wreckage lying on them, for whoever has to find a way round it
  lying() { const R = this.R; if (R.block) R.block.fill(0); for (const b of this.blocks) { if (b.ab[1] < 12 || b.s[1] * b.s[1] > 9) continue; for (const o of R.mods) { if (!o.hull || o.hull.ab[0] > b.ab[3] || o.hull.ab[3] < b.ab[0] || o.hull.ab[2] > b.ab[5] || o.hull.ab[5] < b.ab[2] || o.hull.ab[1] > b.ab[4] || o.hull.ab[4] < b.ab[1]) continue; for (let k = o.g0; k < o.g0 + o.gx * o.gz; k++) { const c = R.cells[k]; o.world(c.x, c.y + .9, c.z, a1); if (this.gap(b, a1, a2) < .8) R.block[k] = 1; } } } }
  // People near a blow are thrown off their feet, away from it
  fling(at, r, v) { const s = this.s; for (const d of s.dolls) { if (d.p.hL.w === 0 || d.state === 'lost' || d.state === 'safe' || d.wet > .5) continue; const c = d.f.c, x = c.x - at.x, z = c.z - at.z, n = Math.hypot(x, z); if (n > r || abs(c.y - at.y) > 4) continue; const g = v * (1 - .6 * n / r) / (n + .1); s.knock(d, { x: x * g, y: 1.6, z: z * g }, .9); } }

  // ---- Crushed ----
  // Whoever is standing on a floor, hanging from it or close under it at the moment it breaks free is killed there and then: nobody rides it down. The groaning and the lean were the warning.
  // Somebody on the wire with their feet off the deck is not on it.
  bury(mods) { const s = this.s; if (s.demo || s.over) return; const l = s.dolls.filter(d => !this.spared(d) && mods.some(m => this.caught(d, m))); if (s.carry && !l.includes(s.carry) && s.lead && l.includes(s.lead)) l.push(s.carry); for (const d of l) this.kill(d, mods[0].bay.id); }
  spared(d) { return d.state === 'lost' || d.state === 'safe' || d.state === 'aboard' || d.state === 'hung' || d.p.hL.w === 0 || !!d.own && d.mode === 'dead'; }
  caught(d, m) { const g = d.g; if (g === m || g && g.mod === m && !g.off) return true; if (!d.own && d.state === 'hull' && d.boat && d.boat.perch && d.boat.mod === m) return true; if (d.state === 'carried') return false; const l = m.local(d.f.c, a1); if (abs(l.x) > m.hw + .3 || abs(l.z) > m.half + .3) return false; const y = l.y - m.slope(l.x, l.z); return y > -4 && y < -.3 || y >= -.3 && y < 3.2 && !(g && g !== m && !g.wreck) /* not somebody on the next floor along */ && (d.own ? d.mode === 'free' : d.state === 'deck' || d.state === 'held'); }
  kill(d, by) { const s = this.s; s.squashed = (s.squashed || 0) + 1; if (this.log) this.log.push({ t: this.R.t, dead: d.name || 'rescuer', by, on: d.g && (d.g.id || d.g.wreck), was: d.own ? d.mode : d.state }); if (d.own) return s.die(d); if (s.carry === d) s.drop('slip'); for (const m of s.swimmers) s.as(m, () => { if (s.tows.includes(d)) { s.loosen(d); s.freed(d); } }); d.snag = null; d.tail = null; d.state = 'lost'; s.emit('lost', d.f.c, 1); }

  // ---- The sea ----
  splash(b, v, size) {
    const s = this.s, x = b.pos.x, z = b.pos.z, h = s.sea.at(x, z, s.t, W).h; s.emit('sploosh', { x, y: h, z }, size); if (this.log) this.log.push({ t: this.R.t, splash: size, tag: b.tag }); const l = s.sea.rings; if (size > .8 && !l.some(r => s.t - r.t < 1.5 && Math.hypot(r.x - x, r.z - z) < 22)) { l.push({ x, z, t: s.t, a: Math.min(2.6, size * .62) }); if (l.length > 4) l.shift(); }
  }
  float(b) {
    const s = this.s; if (b.asleep || b.ab[1] > 9 + s.sea.amp) return; if (b.ab[4] < -14) { b.s[0] *= .985; b.s[2] *= .985; b.s[1] += (-4.6 - b.s[1]) * .03; b.s[3] *= .985; b.s[4] *= .985; b.s[5] *= .985; b.s[1] += G * DT; return; } // far down: only sinking
    const w = s.sea.at(b.pos.x, b.pos.z, s.t, W), px = b.pos.x, pz = b.pos.z; let fx = 0, fy = 0, fz = 0, tx = 0, ty = 0, tz = 0, sum = 0; for (const p of b.parts) p.soak = 0; const v = b.s;
    for (const e of b.big) { const i = b.boxes.indexOf(e) * S, B = b.bx, h = [B[i + 12], B[i + 13], B[i + 14]], k = h[0] <= h[1] && h[0] <= h[2] ? 0 : h[1] <= h[2] ? 1 : 2, u = (k + 1) % 3, t = (k + 2) % 3, sh = e.kg / b.kgBig / 4, ex = Math.max(.35, abs(B[i + 4 + k * 3]) * h[k] + .42 * (abs(B[i + 4 + u * 3]) * h[u] + abs(B[i + 4 + t * 3]) * h[t])), li = e.part.lift; e.part.kgs = (e.part.kgs || 0);
      for (let c = 0; c < 4; c++) { const g = (c & 1 ? .58 : -.58) * h[u], f = (c & 2 ? .58 : -.58) * h[t], x = B[i] + B[i + 3 + u * 3] * g + B[i + 3 + t * 3] * f, y = B[i + 1] + B[i + 4 + u * 3] * g + B[i + 4 + t * 3] * f, z = B[i + 2] + B[i + 5 + u * 3] * g + B[i + 5 + t * 3] * f, lv = w.h + clamp((x - px) * w.sx + (z - pz) * w.sz, -3, 3), sub = clamp((lv - y) / (2 * ex) + .5, 0, 1); if (!sub) continue; sum += sh * sub; e.part.soak += sub / 4 / e.part.boxes.length;
        const rx = x - px, ry = y - b.pos.y, rz = z - pz, vx = w.vx - (v[0] + v[4] * rz - v[5] * ry), vy = w.vy - (v[1] + v[5] * rx - v[3] * rz), vz = w.vz - (v[2] + v[3] * ry - v[4] * rx), sp = Math.hypot(vx, vy, vz), d = b.m * sh * sub * Math.min(14, .45 + .13 * sp + (sub < 1 ? .35 : 0)), X = vx * d, Y = vy * d * 1.25 + b.m * sh * sub * G * li, Z = vz * d; fx += X; fy += Y; fz += Z; tx += ry * Z - rz * Y; ty += rz * X - rx * Z; tz += rx * Y - ry * X; } }
    for (const p of b.parts) if (p.soak) p.wetT += DT * Math.min(1, .3 + p.soak) * this.full; if (sum > .015) { const down = -b.s[1] + w.vy; if (b.dry !== 0 && down > 3.5) this.enter(b, down); b.dry = 0; } else if (b.dry !== undefined) { b.dry += DT; if (b.dry > 2) b.dry = undefined; } b.wet = sum; if (!sum) return;
    const I = b.I; v[0] += fx * b.im * DT; v[1] += fy * b.im * DT; v[2] += fz * b.im * DT; v[3] += (I[0] * tx + I[1] * ty + I[2] * tz) * DT; v[4] += (I[3] * tx + I[4] * ty + I[5] * tz) * DT; v[5] += (I[6] * tx + I[7] * ty + I[8] * tz) * DT; const k = 1 - .9 * sum * DT; v[3] *= k; v[4] *= k; v[5] *= k;
  }
  enter(b, v) { let size = clamp(Math.sqrt(b.m / 1000) * v / 62, .12, 4); { const l = this.wets || (this.wets = []), t = this.R.t; this.wets = l.filter(q => t - q.t < .7); if (this.wets.some(q => Math.hypot(q.x - b.pos.x, q.z - b.pos.z) < 11)) size *= .5; /* into the hole the last one made */ else this.wets.push({ t, x: b.pos.x, z: b.pos.z }); } if (size > .25 || !b.said) this.splash(b, v, size); b.said = true; if (v > 5) b.broke = Math.max(b.broke || 0, v); }

  // ---- One step of everything that is loose ----
  step(t) {
    const R = this.R, s = this.s, L = this.blocks; this.craneStep(t); for (const m of R.mods) if (m.hull && (!m.hull.laid || !m.bay.still || m.bay.moved)) this.place(m); for (const k in R.bays) { const b = R.bays[k]; b.moved = !b.still; } if (!L.length) return;
    if (this.boat && L.some(b => abs(b.pos.x - s.base.pos.x) + abs(b.pos.z - s.base.pos.z) < 90)) { const b = s.base; this.boat.put(b.pos, b.q); b.velAt(this.boat.pos, a1); const v = this.boat.s; v[0] = a1.x; v[1] = a1.y; v[2] = a1.z; v[3] = b.w.x; v[4] = b.w.y; v[5] = b.w.z; this.boatOn = true; } else this.boatOn = false;
    for (const b of L) { if (b.ghost && b.ghost <= t && b.ghost !== -1) b.ghost = this.inside(b) ? t + .12 : -1; b.jolt = b.jv = b.over = 0; b.top_ = 0; this.float(b); } this.full = 1 + Math.max(0, L.length - ROOM) * .25; /* a sea crowded with wreckage: what is afloat fills and goes down sooner */ const hurt = [];
    const stand = this.up_ || (this.up_ = []), sb = this.sb_ || (this.sb_ = new Float64Array(6)); stand.length = 0; sb[0] = sb[1] = sb[2] = 1e9; sb[3] = sb[4] = sb[5] = -1e9; for (const m of R.mods) if (m.hull) { stand.push(m); const A = m.hull.ab; for (let d = 0; d < 3; d++) { if (A[d] < sb[d]) sb[d] = A[d]; if (A[3 + d] > sb[3 + d]) sb[3 + d] = A[3 + d]; } } /* what still stands, and the box round all of it */
    for (let u = 0; u < 2; u++) {
      K.begin(); for (const b of L) if (!b.asleep) { b.s[1] -= G * H; if (u) b.lay(); }
      for (let i = 0; i < L.length; i++) { const a = L[i], low = a.ab[4] < DEEP; if (!a.asleep && !low) { const A = a.ab; if (!(A[0] > sb[3] + .6 || A[3] < sb[0] - .6 || A[1] > sb[4] + .6 || A[4] < sb[1] - .6 || A[2] > sb[5] + .6 || A[5] < sb[2] - .6)) for (const m of stand) if (a.mate !== m && !(a.ghost > t && m.bay.id === a.tag)) K.meet(a, m.hull, t); } if (!a.asleep && !(a.ghost > t) && a.ab[1] < STUMP + .5 && K.meet(a, this.ground, t)) a.onG = true; if (this.boatOn && !low) K.meet(a, this.boat, t);
        if (!low) for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (a.asleep && b.asleep || b.ab[4] < DEEP || (a.ghost > t || b.ghost > t) && a.tag === b.tag || a.mate && a.mate.body === b || b.mate && b.mate.body === a) continue; if (K.meet(a, b, t)) { if (a.asleep && b.s[0] * b.s[0] + b.s[1] * b.s[1] + b.s[2] * b.s[2] > .2) this.wake(a); if (b.asleep && a.s[0] * a.s[0] + a.s[1] * a.s[1] + a.s[2] * a.s[2] > .2) this.wake(b); } } }
      const n = K.count(); this.jointRows(t); K.solveRows(9);
      for (let i = 0; i < n; i++) { const r = K.pool[i]; if (r.kind || !r.acc) continue; const a = r.a, b = r.b; if (b.stands) a.on = b; if (r.v0 > -1.2) continue; a.jolt += r.acc; if (-r.v0 * r.acc > a.top_) { a.top_ = -r.v0 * r.acc; a.at.set(r.x, r.y, r.z); a.jv = -r.v0; } const m = b.stands; if (!m) { b.jolt += r.acc; if (-r.v0 * r.acc > b.top_) { b.top_ = -r.v0 * r.acc; b.at.set(r.x, r.y, r.z); b.jv = -r.v0; } } else if (m === true) { if (b === this.boat) { s.base.jolt_ = (s.base.jolt_ || 0) + r.acc * r.d[0]; } } else { if (!m.jolt) { m.jolt = 0; m.jtop = 0; hurt.push(m); } m.jolt += r.acc; if (r.acc > m.jtop) { m.jtop = r.acc; (m.hurtAt || (m.hurtAt = V())).set(r.x, r.y, r.z); m.by = a; } } }
      for (const b of L) { if (b.asleep) continue; const v = b.s, x = (v[3] + v[9]) * H / 2, y = (v[4] + v[10]) * H / 2, z = (v[5] + v[11]) * H / 2, q = b.q, { x: X, y: Y, z: Z, w: w0 } = q; b.pos.x += (v[0] + v[6]) * H; b.pos.y += (v[1] + v[7]) * H; b.pos.z += (v[2] + v[8]) * H; q.set(X + x * w0 + y * Z - z * Y, Y + y * w0 + z * X - x * Z, Z + z * w0 + x * Y - y * X, w0 - x * X - y * Y - z * Z).normalize(); v[6] = v[7] = v[8] = v[9] = v[10] = v[11] = 0; const g = Math.hypot(v[3], v[4], v[5]); if (g > 5) { v[3] *= 5 / g; v[4] *= 5 / g; v[5] *= 5 / g; } }
    }
    for (const b of L) if (!b.asleep) b.lay(); for (const m of hurt) { this.strike(m); m.jolt = 0; } if (s.base && s.base.jolt_) { const b = s.base; b.jv = clamp((b.jv || 0) + b.jolt_ / 3e6, -1.2, 1.2); if (abs(b.jolt_) > 6e4) b.quake = .6; b.jolt_ = 0; }
    this.after(t);
  }
  // Is it still part way through something of its own section, that it came loose under?
  inside(a) { const near = b => { if (b === a || a.ab[0] > b.ab[3] || a.ab[3] < b.ab[0] || a.ab[1] > b.ab[4] || a.ab[4] < b.ab[1] || a.ab[2] > b.ab[5] || a.ab[5] < b.ab[2]) return false; for (let i = 0; i < a.n; i++) for (let j = 0; j < b.n; j++) if (K.touch(a.bx, i * S, b.bx, j * S, -.12)) return true; return false; }; return near(this.ground) || this.blocks.some(b => b.tag === a.tag && near(b)) || this.R.mods.some(m => m.hull && m.bay.id === a.tag && near(m.hull)); }
  wake(b) { b.asleep = false; b.idle = 0; }
  jointRows(t) {
    const J = this.joints; for (let i = J.length - 1; i >= 0; i--) { const j = J[i], a = this.holder(j.a), b = j.b ? this.holder(j.b) : this.ground; if (!a || !b || a === b || a.dead || b.dead || t > j.end || j.a.sunk || j.b && j.b.sunk || j.of && j.of.dead || !a.im && !b.im) { J.splice(i, 1); if (a && b && a !== b && !j.rope && !(j.a.sunk)) this.s.emit('ping2', a.spot(j.r, a3), .6); continue; } if (a.asleep) this.wake(a);
      a.spot(j.r, a1); b.spot(j.r2, a2); if (j.rope) { a3.copy(a1).sub(a2); const d = a3.length(); if (d < j.rope) continue; a3.divideScalar(-d); const r = K.row(a, b, a1.x, a1.y, a1.z, a3.x, a3.y, a3.z); r.want = Math.min(4, (d - j.rope) * .15 / H); /* no longer than the wire */ continue; }
      a3.copy(a2).sub(a1); const l = a3.length(); if (l > 1.4) { J.splice(i, 1); continue; } a3.clampLength(0, .25); for (let c = 0; c < 3; c++) { const r = K.row(a, b, (a1.x + a2.x) / 2, (a1.y + a2.y) / 2, (a1.z + a2.z) / 2, c === 0 ? 1 : 0, c === 1 ? 1 : 0, c === 2 ? 1 : 0); r.kind = 2; r.want = (c === 0 ? a3.x : c === 1 ? a3.y : a3.z) * .2 / H; } if (j.soft) { const k = 1 - 1.2 * H, x = a.s, y = b.s; for (let c = 3; c < 6; c++) { const m = (x[c] + y[c]) / 2; if (a.im) x[c] = m + (x[c] - m) * k; if (b.im) y[c] = m + (y[c] - m) * k; } } }
  }
  after(t) {
    const R = this.R, s = this.s, L = this.blocks.slice(), live = !s.demo; this.over = 0;
    for (const b of L) {
      if (b.dead) continue; const dv = b.jolt * b.im, tilt = b.R[4], v = b.s; if (b.over > this.over) this.over = b.over;
      // Nothing stays up on the stumps of the legs: what has caught there and stands out of the sea works loose, a little harder each time, and a floor caught there breaks up
      if (b.onG && b.ab[4] > 8 + s.sea.amp) { b.perch = (b.perch || 0) + DT; if (b.perch > 2.5) { b.slick = true; if (t > (b.shoveT || 0)) { b.shoveT = t + 1.2; const k = Math.min(6, 1 + b.perch * .35), a = luck(0, 6.283); v[0] += Math.cos(a) * k; v[2] += Math.sin(a) * k; v[3] += luck(-1, 1) * k / Math.max(2, b.reach); v[5] += luck(-1, 1) * k / Math.max(2, b.reach); } if (b.perch > 5 && b.mods) { this.sever(b, 1); continue; } if (b.perch > 5 && b.mod) { this.crack(b, 1); continue; } } } else if (b.perch) b.perch = Math.max(0, b.perch - DT * .5); b.onG = false;
      // A piece that has come down hard on a deck and stays part way into it is eased back up on top
      if (b.over > .12 && !b.wet) { b.deepT = (b.deepT || 0) + DT; if (b.deepT > 1) { b.pos.y += .015; if (v[1] < 0) v[1] = 0; } /* eased up out of it */ } else if (b.deepT) b.deepT = Math.max(0, b.deepT - DT);
      if (dv > .5 && t > (b.noiseT || 0)) { b.noiseT = t + .22; s.emit('crunch', b.at, clamp(Math.sqrt(b.jolt) / 900, .15, 1.4)); if (dv > 2) this.litter(b.at, 2, 1.5); if (this.log) this.log.push({ t, dv, tag: b.tag, n: b.parts.length }); }
      if (b.mods) { // a section still in one piece: loose things go over the side first, then it breaks up
        if (tilt < .97 && this.blocks.length < MOST && Dice.roll() < .2) { const p = b.parts.find(p => (p.wreck === 'box' || p.wreck === 'tank') && tilt < (p.hold ??= luck(.8, .955))); if (p) this.loosen(p, .3); } if (dv > .9 && b.jv > 2 || b.broke || tilt < Math.cos(b.lim)) this.sever(b, clamp(.9 + dv * .25, .9, 1.8)); continue; }
      if (b.mod) { if (dv > 1.7 || b.broke > 6 || !b.hinged && tilt < .45 || b.hinged && tilt < -.1) this.crack(b, clamp(.5 + dv * .2, .5, 1.8)); continue; }
      if (b.boom && (dv > 1.6 || b.broke)) { this.buckle(b); continue; }
      const p = b.parts[0]; if (b.ab[4] < (p.fill ? GONE : DOWN)) { for (const q of b.parts) { q.sunk = q.gone = true; q.body = null; q.pos.y = -900; q.pp.copy(q.pos); } this.drop(b); continue; }
      // lying still on something that is not moving: leave it be until it is disturbed
      const e = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + 4 * (v[3] * v[3] + v[4] * v[4] + v[5] * v[5]), m = b.on && b.on.stands; if (b.asleep) { if (!m || m === true || m.gone || m.hull !== b.on || !m.bay.still) this.wake(b); } else if (e < .02 && m && m !== true && m.bay.still && !b.wet) { b.idle += DT; if (b.idle > 1.2) { b.asleep = true; v.fill(0); } } else b.idle = 0; if (!b.asleep) b.on = null;
    }
    if (live) this.harm(t);
  }
  // Steel on the move and the soft things in its way: people are knocked aside, and the helicopter is shoved and holed
  harm(t) {
    const s = this.s, h = s.heli; for (const b of this.blocks) { const v = b.s, sp = Math.hypot(v[0], v[1], v[2]) + .3 * b.reach * Math.hypot(v[3], v[4], v[5]); if (b.asleep || sp < 1.5) continue; const A = b.ab;
      for (const d of s.dolls) { if (d.p.hL.w === 0 || d.state === 'lost' || d.state === 'safe' || d.own && d.mode === 'dead') continue; const c = d.f.c; if (c.x < A[0] - 1 || c.x > A[3] + 1 || c.y < A[1] - 1.2 || c.y > A[4] + 1.2 || c.z < A[2] - 1 || c.z > A[5] + 1) continue; const e = this.gap(b, c, a1), g = b.velAt(c.x, c.y, c.z, a2).sub(d.f.v), gl = g.length(); if (e > .75) continue; if (b.m >= HEAVY && gl >= (b.wet > .3 ? FAST + 2 : FAST) && !(b.wet && d.g && d.g.body === b)) { this.kill(d, 'struck by ' + b.parts[0].wreck); continue; } /* something heavy, coming fast: that is the end of them */ if (d.down > .3 || gl < (b.wet ? 5 : 2.6) || d.g && (d.g.body === b) && gl < 4) continue; const x = a1.x, z = a1.z, n = Math.hypot(x, z) || 1; s.knock(d, { x: clamp(g.x * .5, -4, 4) + x / n * 2.5, y: clamp(g.y * .3, -2, 2.5), z: clamp(g.z * .5, -4, 4) + z / n * 2.5 }, 1.3); if (d.own) d.own.grip = Math.max(0, d.own.grip - .3); }
      if (s.downT !== null || s.over) continue; const c = h.pos; if (c.x < A[0] - 9 || c.x > A[3] + 9 || c.y < A[1] - 6 || c.y > A[4] + 5 || c.z < A[2] - 9 || c.z > A[5] + 9) continue;
      for (const [x, y, z, r] of BIRD) { h.point(a3.set(x, y, z), a4); const e = this.gap(b, a4, a1); if (e > r) continue; const g = b.velAt(a4.x, a4.y, a4.z, a2).sub(h.v), n = a1.length(); if (n > .01) a1.divideScalar(n); else a1.copy(a4).sub(b.pos).normalize(); const a = g.dot(a1); h.v.addScaledVector(a1, Math.max(0, a) * .7 + .5); if (t - (s.bumpT ?? -9) > .4 && t - (b.stung ?? -9) > 3) { s.bumpT = b.stung = t; const k = y > 3 ? .16 : .08; s.damage(clamp(k * .4 + Math.max(0, a) * .01, .03, .24), 'wreck'); s.emit('clang', a4, 1); s.emit('hit', h.pos, .2); } break; } }
  }
  // How high anything loose reaches over this spot, or r to the side of it. from: only what is above that height counts
  over_(x, z, r, from = -99) {
    let t = 0; for (const b of this.blocks) { const A = b.ab; if (A[4] < 4 || A[4] < from || x < A[0] - r || x > A[3] + r || z < A[2] - r || z > A[5] + r) continue; const B = b.bx; for (let k = 0; k < b.n; k++) { const i = k * S; let lo = -1e9, hi = 1e9; for (let a = 0; a < 3 && lo < hi; a++) { const j = i + 3 + a * 3, h = B[i + 12 + a] + r, d = B[j + 1], o = (x - B[i]) * B[j] - B[i + 1] * d + (z - B[i + 2]) * B[j + 2]; if (abs(d) < 1e-6) { if (abs(o) > h) hi = -1e9; continue; } const u = (-h - o) / d, v = (h - o) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); } if (lo < hi && hi > from) t = Math.max(t, hi - r * .5); } } return t;
  }
  // What a pilot should get away from: something heavy on the move, or a section about to go. Which way, and how near
  danger(p, o) { let n = 1; o.set(0, 0, 0); const add = (x, z, d, k) => { if (d >= n) return; n = d; const l = Math.hypot(x, z) || 1; o.set(x / l, k, z / l); };
    { const c = this.crane, J = this.R.by.JB; if (c.t && !c.down && J && J.hull && !J.gone) { /* the boom is swinging round and will come down: out from under where it is now, and not up into it */ const a = J.hull.spot(BOOM.a, a4), e = J.hull.spot(BOOM.e, a5), ux = e.x - a.x, uz = e.z - a.z, k = clamp(((p.x - a.x) * ux + (p.z - a.z) * uz) / (ux * ux + uz * uz), 0, 1.15), x = p.x - a.x - ux * k, z = p.z - a.z - uz * k; if (p.y > a.y - 22) add(x || -uz, z || ux, Math.hypot(x, z) / 17, -1); } } for (const b of this.blocks) { const v = b.s, A = b.ab; if (b.asleep || b.wet > .3 || v[0] * v[0] + v[1] * v[1] + v[2] * v[2] < 9 || A[4] < p.y - 14) continue; const X = clamp(p.x, A[0], A[3]), Z = clamp(p.z, A[2], A[5]), e = Math.hypot(p.x - X, p.z - Z); add(p.x - b.pos.x, p.z - b.pos.z, e / 15, 0); } return n < 1 ? n : -1; }
  // How far a point is from a block, and which way out of it
  gap(b, p, o) { let best = 1e9; const B = b.bx, X = p.x, Y = p.y, Z = p.z; for (let k = 0; k < b.n; k++) { const i = k * S, x = X - B[i], y = Y - B[i + 1], z = Z - B[i + 2], r = best + B[i + 15]; if (best < 1e8 && x * x + y * y + z * z > r * r) continue; let ox = x, oy = y, oz = z; for (let a = 0; a < 3; a++) { const j = i + 3 + a * 3, c = clamp(x * B[j] + y * B[j + 1] + z * B[j + 2], -B[i + 12 + a], B[i + 12 + a]); ox -= B[j] * c; oy -= B[j + 1] * c; oz -= B[j + 2] * c; } const d = Math.hypot(ox, oy, oz); if (d < best) { best = d; if (d > .001) o.set(ox, oy, oz); else o.set(x, 0, z); } } return best; }
}
const BIRD = [[0, 0, -1.8, 2.1], [0, .6, 1.5, 2], [0, .9, 9, 1], [4.5, 3.5, 0, 1.6], [-4.5, 3.5, 0, 1.6], [0, 3.5, -4.5, 1.6], [0, 3.5, 4.5, 1.6]];
Object.assign(Rescue, { Fall, LEGS, BOOM, STUMP });
})();
