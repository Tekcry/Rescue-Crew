// The space station rescue: a crew in suits, the people to bring to the Hub, the lines outside and the loose rack inside. Uses the same jointed figures as the other rescues.
// No drawing in here. The station is in station.js, how a body gets about with no weight is in move.js, and the rescue itself in rescue.js.
(function () {
const { DT, clamp, _ } = Rescue, { V, Q, Doll } = _, { Station, Move, Ship, SPOTS, PILOT, TUNNEL, SHIP, PLAN, OUT, BOAT, LX, SIDES, fresh, near } = Space, a1 = V(), a2 = V(), b1 = V(), nn = V(), q1 = Q(), LINE = 26, NODES = 27, TAU = Math.PI * 2, DAWN = 5.8;
// wide: how far off the middle the shaft may meet the port and still catch (m). air: seconds until the Habitat is down to thin air. last: how long the air holds once the second shower has made its hole. soon: how long after the Habitat is opened it comes, and late: the latest. holes: how many it makes. rack: seconds to work the rack loose. hot: how much heat the seam of a plate takes before it burns through (1 is right). drift: how fast the one outside is leaving. tank: what the station has left to fill its rooms with (cubic metres), use: what goes by itself each second, bat: how long its battery lasts without the sun, foul: how long before air nobody moves is too foul to breathe, thin: how long the rooms hold once the tanks are empty (s). pod: how long a leaking propellant module takes to blow up, once the ship has come (s). wave: how likely it is to hurt somebody in the open
const LEVELS = {
  squall: { name: 'Slow leak', people: 5, pod: 470, tank: 760, use: .3, bat: 420, foul: 300, thin: 240, wide: .3, air: 360, last: 90, soon: 13, rack: 4, holes: 1, late: 300, hot: 1.7, drift: .035, wave: .15 },
  storm: { name: 'Breach', people: 6, pod: 390, tank: 620, use: .35, bat: 330, foul: 230, thin: 200, wide: .25, air: 300, last: 75, soon: 8, rack: 6, holes: 1, late: 250, hot: 1.55, drift: .055, wave: .35 },
  monster: { name: 'Debris storm', people: 7, pod: 320, tank: 500, use: .4, bat: 260, foul: 180, thin: 160, wide: .2, air: 240, last: 60, soon: 3, rack: 9, holes: 2, late: 205, hot: 1.4, drift: .1, wave: .55, dark: 40 }
};
// One person on their own has one fewer to bring home, and more air, power and time to do it in; three or four have a little less of each
const sized = (L, o) => { const n = o.n || (o.crew || [1, 2]).length, k = n === 1 ? 1.35 : n > 2 ? .92 : 1; if (k === 1 || o.empty || !(Space.FULL || o.faults)) return L; const q = { ...L, solo: n === 1, people: L.people - (n === 1 ? 1 : 0), holes: L.holes - (n === 1 ? 1 : 0) }; for (const w of ['tank', 'bat', 'foul', 'air', 'last', 'thin', 'late', 'pod']) q[w] = L[w] * k; return q; };
// A rack torn off its wall, turning slowly on the end of a cable
class Crate {
  constructor(p, h, kind) { this.h = h; this.kind = kind; this.p = V().copy(p); this.v = V(); this.q = Q(); this.spin = V(.05, .09, .03); this.R = h.length(); this.X = V(); this.Y = V(); this.Z = V(); this.moor = null; this.frame(); }
  frame() { this.X.set(1, 0, 0).applyQuaternion(this.q); this.Y.set(0, 1, 0).applyQuaternion(this.q); this.Z.set(0, 0, 1).applyQuaternion(this.q); }
  step(S) { const w = this.spin.length(); if (w > 1e-4) this.q.premultiply(q1.setFromAxisAngle(a1.copy(this.spin).divideScalar(w), w * DT)).normalize(); this.p.addScaledVector(this.v, DT); for (let k = 0; k < 8; k++) { const p = a1.copy(this.p).addScaledVector(this.X, k & 1 ? this.h.x : -this.h.x).addScaledVector(this.Y, k & 2 ? this.h.y : -this.h.y).addScaledVector(this.Z, k & 4 ? this.h.z : -this.h.z), e = S.room(p.x, p.y, p.z, .02, S.open, nn); if (e < 0) { this.p.addScaledVector(nn, Math.min(-e, .02)); const u = this.v.dot(nn); if (u < 0) this.v.addScaledVector(nn, -u * 1.2); this.spin.multiplyScalar(.96); } } /* every corner of it against the walls */ const g = S.room(this.p.x, this.p.y, this.p.z, .5, S.open, nn); if (g < 0) { const u = this.v.dot(nn); if (u < 0) this.v.addScaledVector(nn, -u * 1.3); this.p.addScaledVector(nn, Math.min(-g, .02)); } if (this.moor) this.v.addScaledVector(a1.copy(this.moor).sub(this.p), .25 * DT).multiplyScalar(1 - .3 * DT); this.frame(); }
}
// The safety line. Its reel is on their hip, and its hook goes from ring to ring as they pass them, so that it always leads back to the last one. A chain of light knots, let out and taken in; it lies round whatever is in its way. Its own weight is too little to feel.
class Line {
  constructor(sim, d, tail) { this.sim = sim; this.d = d; this.tail = !!tail; this.on = true; this.n = []; this.C = 0; const c = d.z.c, A = tail ? null : (this.ring = sim.st.hook(c)).p, N = tail ? 10 : NODES; for (let i = 0; i < N; i++) { const u = i / (N - 1), k = tail ? 1 - u : 0, s = tail || A, v = tail ? d.z.v : null; this.n.push({ x: tail ? c.x + s.x * k : s.x + (c.x - s.x) * u, y: tail ? c.y + s.y * k : s.y + (c.y - s.y) * u, z: tail ? c.z + s.z * k : s.z + (c.z - s.z) * u, px: 0, py: 0, pz: 0, vx: v ? v.x : 0, vy: v ? v.y : 0, vz: v ? v.z : 0 }); } this.L = this.length(); this.max = tail ? this.L : LINE; this.seg = this.L / (N - 1); }
  length() { let s = 0; const n = this.n; for (let i = 1; i < n.length; i++) s += Math.hypot(n[i].x - n[i - 1].x, n[i].y - n[i - 1].y, n[i].z - n[i - 1].z); return this.C = s; }
  step() {
    const S = this.sim.st, n = this.n, N = n.length - 1, c = this.d.z.c, h = DT / 3, e = n[N], damp = this.tail ? .9995 : .99; if (!this.tail) { this.L = Math.min(this.max, this.C); this.seg = Math.max(.02, (this.L - Math.min(.008, this.C * .006)) / N); } // the reel keeps it all but straight
    const ox = e.x, oy = e.y, oz = e.z, from = this.tail ? 0 : 1; for (let k = 1; k <= 3; k++) {
      for (let i = from; i < N; i++) { const q = n[i]; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; } e.x = ox + (c.x - ox) * k / 3; e.y = oy + (c.y - oy) * k / 3; e.z = oz + (c.z - oz) * k / 3;
      for (let it = 0; it < 3; it++) for (let j = 1; j <= N; j++) { const i = it & 1 ? N + 1 - j : j, a = n[i - 1], b = n[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.sqrt(x * x + y * y + z * z), f = l - this.seg; if (f <= 0) continue; const wa = i === 1 && !this.tail ? 0 : 1, wb = i === N ? 0 : 1; if (!wa && !wb) continue; const s = f / l / (wa + wb); a.x += x * s * wa; a.y += y * s * wa; a.z += z * s * wa; b.x -= x * s * wb; b.y -= y * s * wb; b.z -= z * s * wb; }
      if (this.seg > .02) for (let i = 1; i < N; i++) { const a = n[i - 1], b = n[i + 1], q = n[i]; q.x += ((a.x + b.x) / 2 - q.x) * .06; q.y += ((a.y + b.y) / 2 - q.y) * .06; q.z += ((a.z + b.z) / 2 - q.z) * .06; } // stiff enough not to lie in kinks
      for (let i = from; i < N; i++) { const q = n[i]; if (q.x > -9 && q.x < 29 && Math.abs(q.y) < 2.4 && q.z > -2.4 && q.z < 7.7 || Math.abs(q.z) < .6 && q.y > 2 && q.y < 15.1 && Math.abs(q.x - LX) < 11.6) { const u = .06 - S.off(q, nn); if (u > 0) { q.x += nn.x * u; q.y += nn.y * u; q.z += nn.z * u; const v = u > .02 ? u - .02 : 0; q.px += nn.x * v; q.py += nn.y * v; q.pz += nn.z * v; } } q.vx = (q.x - q.px) / h * damp; q.vy = (q.y - q.py) / h * damp; q.vz = (q.z - q.pz) / h * damp; }
    } this.length();
  }
  // What it does to its wearer. Held on they do not feel it. Adrift, the reel drags a little as it pays out, brakes over the last few metres and winds them gently back; or quicker, when they ask it to
  draw(i) {
    const z = this.d.z; if (this.tail) return; const n = this.n, N = n.length - 1, k = Math.min(N, Math.max(1, Math.ceil(.7 / this.seg))), m = n[N - k], w = n[Math.max(0, N - k - 1)], /* a little way along it, however short it is */ u = a1.set((m.x + w.x) / 2 - z.c.x, (m.y + w.y) / 2 - z.c.y, (m.z + w.z) / 2 - z.c.z), l = u.length(); if (l < .3) return; u.divideScalar(l); const v = -(z.v.x * u.x + z.v.y * u.y + z.v.z * u.z); let a = 0; if (z.held || z.task || z.by) { if (this.C > this.max - .5 && v > 0) z.v.addScaledVector(u, v * .3); return; }
    if (v > .02) a += .015; const end = this.C - (this.max - 5); if (end > 0 && v > 0) a += v * end * end * .06; if (this.C > this.max) a += Math.max(0, v) * 3; if (i.reel && !this.sim.hauls(this.d)) { a += clamp((.95 + v) * 1.2, 0, .8); b1.copy(z.v).addScaledVector(u, v); z.v.addScaledVector(b1, -.35 * DT); } else if (this.C > this.max - 3) a += clamp((.3 + v) * .3, 0, .06); z.v.addScaledVector(u, Math.min(a, 1.4) * DT);
  }
}

class SpaceSim {
  constructor(level = 'storm', o = {}) {
    const L = this.level = sized(LEVELS[level], o), rnd = this.rnd = o.rnd || Dice.roll; Object.assign(this, { staged: true, space: true, sun: 3.6, weather: level, t: 0, ot: 0, over: null, overT: 0, events: [], crates: [], lines: [], jobs: [], people: [], crew: [], dolls: [], seats: 4 });
    // o.n: how many people play. o.faults: what is to be wrong, whatever the dice say
    const n0 = o.n || (o.crew || [1, 2]).length, P = o.empty && !o.faults ? undefined : Space.draw(level, n0, rnd, o.faults); this.st = new Station(L, rnd, P); this.n = n0; this.ship = new Ship(this, o); if (o.moored || o.atHatch) this.moor(o.atHatch); const n = (o.crew || [1, 2]).length, fly = o.pilot ?? 0; for (let i = 0; i < n; i++) this.recruit(n, i === fly); if (!o.empty) this.settle(o); this.remember();
  }
  // The sun, as an angle round the orbit. It has just set when the rescue begins, and that first night lasts until the first of them has been out on the hull for a few seconds, or two minutes and a half: then it comes up, slowly, over the Earth's edge. After that it goes round once in a quarter of an hour, so a rescue sees one sunrise and perhaps one sunset
  orbit() { const W = TAU / 160, a = this.sun; if (a < DAWN) { if (this.outT === undefined && this.dockT !== undefined && this.crew.some(d => d.z.room === OUT)) this.outT = this.t; const end = this.outT !== undefined ? clamp(this.outT + 9, 90, 150) : this.dockT !== undefined ? clamp(this.dockT + 55, 90, 150) : 150; this.sun = Math.min(DAWN, a + clamp((DAWN + .02 - a) / Math.max(4, end - this.t), W * .2, W * 2.5) * DT); } else this.sun = a + (a < DAWN + .4 ? .009 : TAU / 900) * DT; }
  // How high it stands over the edge of the Earth: under nothing it is night
  get height() { return Math.sin(this.sun) * .93 + .342; }
  body(o) { const d = new Doll(o); d.dry = 1; d.life = d.warm = 1; d.z = fresh(); this.dolls.push(d); return d; }
  // Everybody begins together in the ship, each in a seat of their own. Whoever steps in later takes a free one, or, once the ship is joined on, comes in through its cabin
  recruit(n = 0, fly = false) { const i = this.crew.length, d = this.body({ name: 'Crew ' + (i + 1), look: 'walker' + (i % 4 + 1), i, vest: 0 }); d.state = 'crew'; d.suit = true; d.own = { mode: 'on', spot: -1, lc: V(), ly: 0, glide: null, step: null, scope: 0, air: 1, jets: 6, back: 0, down: 0, wound: 0, plate: null, tool: null, cable: null, job: null, weld: null }; this.crew.push(d); this.home(d, fly); this.pts = this.keep = null; return d; }
  home(d, fly) { const S = this.ship, i = this.crew.indexOf(d); if (this.begun && this.t === 0) { d.nohat = true; return this.put(d, S.at(SHIP.start[i % 4], V()), S.dir(V(0, 0, 1))); } if (this.shut && this.t === 0) return this.put(d, S.at(V(i % 2 ? .6 : -.6, i > 1 ? -.45 : .3, i > 1 ? 7.35 : 7.0), V()), S.dir(V(0, 0, 1)));
    if (S.arrived && !S.held && this.t === 0 && this.n > 1 && !fly) { const k = this.crew.filter((c, j) => j < i && c.own.spot !== PILOT).length; if (!k) return this.sit(d, TUNNEL, true); if (this.crew.length <= this.n && k < 3) { this.put(d, S.at(k > 1 ? V(.8, .2, 7.2) : V(-.35, .15, 6.8), V()), S.dir(k > 1 ? V(.12, 0, 1) : V(-1, 0, .1))); d.z.room = BOAT; d.z.inn = true; this.float(d); d.z.yaw = k > 1 ? Math.PI : Math.PI / 2; this.gazeIn(d.z, S.Q); return; } } // the second at the shaft, the others at the hatch
    if (S.held) { const c = this.berth(4 + this.crew.indexOf(d) % 4), f = S.dir(V(0, 0, -1)); return this.put(d, c, f); } const k = fly ? PILOT : SPOTS.findIndex((q, k) => k !== PILOT && this.vacant(k, d)); this.sit(d, k, true); }
  // Where somebody may float in the cabin, out of the way of the seats
  berth(k) { return this.ship.at(SHIP.places[k % SHIP.places.length], V()); }
  // Joined on from the start, hatch open, for tests and for whatever begins later in the story
  // shut: they have been here before, and begin at the hatch with it still to be opened
  moor(shut) { const S = this.ship, p = this.st.port; S.away.copy(S.away); S.tun.reach = SHIP.tunnel.reach[0] + .4; S.face(V(1, 0, 0)); S.aim = S.square().q; S.fast(); this.st.hatch.tube = 1; S.dogs = S.bleed = 1; if (shut === 'first') { this.begun = true; this.st.hatch.tube = S.dogs = S.bleed = 0; } this.st.hatch.k = this.st.hatch.to = shut ? 0 : 1; this.st.sort(); if (!shut) S.wreck.length = 0; this.shut = !!shut; void p; }
  emit(type, p, s = 1, o) { if (this.events.length < 80) this.events.push({ type, x: p.x, y: p.y, z: p.z, s, ...o }); }
  limp(d) { return d.state === 'lost' || !!d.out || !!(d.own && d.own.mode !== 'on'); }
  hauls(d) { const g = d.z.g; return g.L && g.L.k === 'line' ? g.L : g.R && g.R.k === 'line' ? g.R : null; }

  // ---------- One step ----------
  step(inp) {
    this.ot = this.t; this.t += DT; this.orbit(); if (this.over) this.overT += DT; const ins = inp.crew || [], S = this.st; for (const h of S.hatches) if (h.to === 0 && h.k > .02 && this.doorway(h)) h.stuck = .3; { const h = S.heads || (S.heads = [0, 0, 0, 0, 0]); h.fill(0); for (const d of this.people) if (!d.gone && !d.suit && d.state === 'in' && d.z.room >= 0) h[d.z.room]++; } S.step(this.bare()); for (const e of S.events) this.events.push(e); S.events.length = 0; for (const b of this.crates) b.step(S); for (const j of this.jobs) j.step();
    this.crew.forEach((d, i) => { d.i = this.over ? {} : ins[i] || {}; }); this.sail(); for (const d of this.crew) if (!d.z.afloat) this.act(d, d.i); if (this.dolls.some(d => d.z.afloat)) this.dive(() => { const l = this.crew.filter(d => d.z.afloat); for (const d of l) this.act(d, d.i); for (const d of l) if (d.z.afloat && !d.gone) this.limbs(d); }, true); for (const d of this.people) if (!d.gone) this.folk(d);
    for (const d of this.dolls) if (!d.gone) { const z = d.z; if (z.afloat) continue; if (z.room !== OUT && !z.task && !z.base) { S.wind(z.c, z.room, a2); z.v.addScaledVector(a2, (z.held ? .25 : 1) * DT); } if (z.jet) { z.v.addScaledVector(z.jet.v, DT); if ((z.jet.t -= DT) <= 0) z.jet = null; } if (d.line && d.line.on) d.line.draw(d.i || {}); this.pullIn(d); }
    for (const d of this.dolls) if (d.z.tied && (d.gone || !d.z.by || d.z.by.gone || d.z.by.own && d.z.by.own.mode === 'dead' || d.state === 'safe' || d.state === 'lost')) { if (d.z.by) this.loose(d.z.by, d); d.z.tied = false; }
    for (const d of this.dolls) if (!d.gone && !d.z.afloat) this.limbs(d); this.rope(); if (!this.over) this.rules();
  }
  // Somebody with a teammate's line in hand brings them in along it
  pullIn(d) { const h = this.hauls(d); if (!h) return; const o = h.line.d, z = d.z, k = o.z, u = a1.copy(z.c).sub(k.c), l = u.length(); if (l < .01) return; u.divideScalar(l); const v = (k.v.x - z.v.x) * u.x + (k.v.y - z.v.y) * u.y + (k.v.z - z.v.z) * u.z, out = h.line.tail && l > (h.line.n.length - h.i) * h.line.seg + .6; let a = d.i && d.i.reel && l > 1.3 ? clamp((.9 - v) * 1.2, 0, .8) : out ? clamp(.2 - v, 0, .5) : l < 1.6 ? -clamp(v, 0, .6) * 2 : 0; if (k.held && !this.limp(o)) a = 0; if (!a) return; k.v.addScaledVector(u, a * DT); if (!z.held) z.v.addScaledVector(u, -a * DT); if (l > 2) { b1.copy(k.v).sub(z.v).addScaledVector(u, -v); k.v.addScaledVector(b1, -.3 * DT); } if (d.i && d.i.reel) k.held = false; }
  // The safety line hooks on by itself at the outer door, and comes off when they are back in. The plate somebody has with them goes where they go
  rope() {
    for (const d of this.crew) { const z = d.z, L = d.line; if (!L && z.room === OUT && d.own.mode === 'on' && !d.tail) { d.line = new Line(this, d); this.lines.push(d.line); this.pts = null; this.emit('clip', z.c, .6, { m: OUT }); } else if (L && z.room !== OUT) this.unline(d); else if (L && z.held && !z.by) { const a = this.st.hook(z.c, 1.3); if (a && a !== L.ring && near(a.p, z.c) < near(L.ring.p, z.c) - .5) { this.unline(d); d.line = new Line(this, d); this.lines.push(d.line); this.pts = null; this.emit('clip', a.p, .7, { m: OUT, solid: 1 }); } } this.lanyard(d); if (d.tail && z.room !== OUT) this.untail(d); } for (const L of this.lines) L.step(); if (this.plates) for (const q of this.plates) if (q.at === 'belt') { const d = this.crew.find(c => c.own.plate === q); if (d) q.p.copy(d.z.c); }
  }
  // The short one at their waist: it goes on whatever their hand has hold of out there, from rail to rail, and holds them there if they are knocked off. Pushing off lets it go
  lanyard(d) {
    const z = d.z; if (z.room !== OUT || z.by || d.own.mode === 'dead') { z.clip = null; return; } const h = z.lead && !z.bare[z.lead] && z.at[z.lead]; if (h && z.sw !== z.lead) { z.clip = h; return; } if (!z.clip && (z.task || !z.held && z.gap < 1.4 && this.t - z.pushT > 2.5 && z.v.lengthSq() < .05)) { let b = null, bn = 1.5; for (const r of this.st.outer || []) { const q = this.st.on(r, z.c, a1), l = near(q, z.c); if (l < bn) { bn = l; b = b || V(); b.copy(q); } } z.clip = b; } /* at work, or let go of close by, it is hooked to whatever is nearest */ const c = z.clip; if (!c) return; if (near(c, z.c) > 1.6) { z.clip = null; return; } if (z.held) return; a1.copy(c).sub(z.c); const l = a1.length(); if (l < .95) return; a1.divideScalar(l); const v = -(z.v.x * a1.x + z.v.y * a1.y + z.v.z * a1.z); if (v > -.25) z.v.addScaledVector(a1, Math.min(v + .25, 1.6 * DT));
  }
  unline(d) { const L = d.line; if (!L) return; L.on = false; d.line = null; this.lines = this.lines.filter(l => l !== L); this.pts = null; }
  untail(d) { const L = d.tail; if (!L) return; L.on = false; d.tail = null; this.lines = this.lines.filter(l => l !== L); this.pts = null; }
  doorway(h) { for (const d of this.dolls) { if (d.gone) continue; if (d.z.base) continue; if (Math.abs(this.st.along(h, d.z.c) + h.mid - (h.at ?? h.mid)) < .62 && this.st.aside(h, d.z.c) < h.half + .4) return d; } return null; }
  get saved() { return this.people.filter(d => d.state === 'safe').length; }
  get left() { return this.people.filter(d => d.state !== 'safe' && d.state !== 'lost'); }
  get outside() { return this.left.length; } get swimmer() { return this.cue || (this.cue = { mode: 'sill' }); } get swimmers() { return this.crew; } get carry() { return this.crew.some(d => SIDES.some(s => d.z.g[s] && d.z.g[s].k === 'doll')); } // what the music listens to
  end(why) { this.over = why; this.overT = 0; }

  // ---------- Pictures between steps ----------
  remember() { const l = this.pts || (this.pts = [...this.dolls.flatMap(d => d.all), ...this.lines.flatMap(l => l.n), ...this.dolls.map(d => d.z.c), ...this.crates.map(b => b.p), this.ship.P]); for (const q of l) { q.ox = q.x; q.oy = q.y; q.oz = q.z; } this.ot = this.t; }
  blend(k) {
    if (k >= 1 || !this.pts) return () => {}; const l = this.pts, S = this.keep && this.keep.length >= l.length * 3 ? this.keep : (this.keep = new Float64Array(l.length * 3)), t = this.t; let i = 0; for (const q of l) { S[i++] = q.x; S[i++] = q.y; S[i++] = q.z; if (q.ox === undefined) continue; q.x = q.ox + (q.x - q.ox) * k; q.y = q.oy + (q.y - q.oy) * k; q.z = q.oz + (q.z - q.oz) * k; }
    for (const d of this.dolls) d.frame(); this.t = this.ot + (t - this.ot) * k; return () => { i = 0; for (const q of l) { q.x = S[i++]; q.y = S[i++]; q.z = S[i++]; } for (const d of this.dolls) d.frame(); this.t = t; };
  }
}
Object.assign(SpaceSim.prototype, Move, Space.Aboard);
Object.assign(Space, { SpaceSim, LEVELS, Crate, Line, LINE });
})();
