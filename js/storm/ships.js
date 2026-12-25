// Missions, and everything you can stand on: the sinking tanker, the rescue ship and the life rafts.
// Adds to the physics in sim.js. No drawing in here.
(function () {
const { Sim, WEATHER, CAST, DT, LMIN, clamp, _ } = Rescue, { V, Q, G, UP, Rigid, stick, dist, ease_, HULL } = _;
const l1 = V(), l2 = V(), l3 = V(), l4 = V(), l5 = V(), W = {}, X = V(1, 0, 0), Z = V(0, 0, 1), qa = Q(), qb = Q();

// Where people are, in metres from their own boat: [across, along, on the roof]
const P = (name, look, o = {}) => ({ name, look, warm: 1, ...o });
const MISSIONS = {
  trawler: { name: 'Trawler', wrecks: [{ x: 0, z: 0, yaw: .7 }], cap: 5 },
  tanker: { name: 'Tanker', tanker: { x: 0, z: 0, yaw: 1.25 }, base: { x: 0, z: 92 }, cap: 4, time: { squall: 175, storm: 155, monster: 140 }, people: { squall: 6, storm: 7, monster: 8 },
    cast: [P('Captain', 'skipper', { deck: [0, 23.5, 1], flare: 1 }), P('Cook', 'cook', { deck: [3.4, 8] }), P('Deckhand', 'deckhand', { deck: [-3.6, -3] }), P('Biscuit', 'dog', { deck: [2.6, -11] }), P('Engineer', 'engineer', { deck: [-3, 14] }), P('Bosun', 'bosun', { deck: [3.8, 0] }), P('Cadet', 'cadet', { deck: [-2.8, -18] }), P('Stoker', 'stoker', { deck: [-4.2, 5] })] },
  fleet: { name: 'Fleet', wrecks: [{ x: 0, z: 0, yaw: .7, life: .6 }, { x: -42, z: -24, yaw: 2.1, life: .85 }, { x: 40, z: -34, yaw: -.4, life: 1.1 }], rafts: [[9, 8], [-34, -15], [31, -26]], base: { x: 0, z: 88 }, cap: 4, people: { squall: 7, storm: 8, monster: 9 },
    cast: [P('Skipper', 'skipper', { hull: 0, flare: 1 }), P('Cook', 'cook', { hull: 1, flare: 1 }), P('Engineer', 'engineer', { hull: 2, flare: 1 }), P('Biscuit', 'dog', { at: [6, -4], by: 0 }), P('Deckhand', 'deckhand', { at: [-7, 5], by: 1 }), P('Bosun', 'bosun', { at: [7, 6], by: 2 }), P('Cadet', 'cadet', { at: [-8, 5], by: 0 }), P('Stoker', 'stoker', { at: [6, 7], by: 1 }), P('Mate', 'mate', { at: [-6, -7], by: 2 })] },
  collision: { name: 'Collision', tanker: { x: 0, z: 0, yaw: 1.25 }, wrecks: [{ x: 26, z: 27, yaw: -.5, life: .55 }], rafts: [[17, 24]], base: { x: -14, z: 100 }, cap: 4, time: { squall: 200, storm: 180, monster: 165 }, people: { squall: 7, storm: 8, monster: 10 },
    cast: [P('Skipper', 'skipper', { hull: 0, flare: 1 }), P('Captain', 'mate', { deck: [0, 23.5, 1], flare: 1 }), P('Cook', 'cook', { deck: [3.4, 8] }), P('Biscuit', 'dog', { at: [6, 5], by: 0 }), P('Deckhand', 'deckhand', { deck: [-3.6, -3] }), P('Engineer', 'engineer', { deck: [-3, 14] }), P('Bosun', 'bosun', { at: [-7, 4], by: 0 }), P('Cadet', 'cadet', { deck: [2.8, -14] }), P('Stoker', 'stoker', { deck: [-4.2, 5] }), P('Medic', 'medic', { deck: [3.8, 1] })] }
};
const OUT = { water: 1, hull: 1, deck: 1, raft: 1 };

// A ship moved along by the waves and, for the tanker, by how much water is in her. Deck level is local y = 0, the bow is -Z.
class Ship {
  constructor(o) {
    Object.assign(this, { half: 32, hw: 6.5, deep: 9, free: 4.6, taper: 11, house: { x: 5, z0: 19, z1: 28, h: 5.5 }, pipes: [1.1, -22, 15, .3], T: 0, yaw: 0 }, o);
    this.pos = V(o.x, 0, o.z); this.home = V(o.x, 0, o.z); this.q = Q(); this.v = V(); this.w = V(); this.n = V(0, 1, 0); this.pp = V(); this.pq = Q(); this.sp = V(); this.sq = Q(); this.sqi = Q(); this.qi = Q(); this.k = 0; this.tilt = 0; this.h = null; this.a = this.b = 0;
  }
  width(z) { const a = z + this.half; return a <= 0 ? 0 : a < this.taper ? this.hw * Math.sqrt(a / this.taper) : this.hw; }
  // Height of whatever you would stand on at a local point, or -99 when there is nothing
  floor(x, y, z) {
    if (Math.abs(z) > this.half || Math.abs(x) > this.width(z)) return -99; const h = this.house, p = this.pipes;
    if (Math.abs(x) < h.x && z > h.z0 && z < h.z1 && y > h.h - 1.2) return h.h; return p && Math.abs(x) < p[0] && z > p[1] && z < p[2] ? p[3] : 0;
  }
  move(t, sea, still) {
    this.pp.copy(this.pos); this.pq.copy(this.q); let hm = 0, sz = 0, sx = 0, zz = 0, xx = 0; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), L = this.half * .75, B = this.hw * .6;
    for (let i = -2; i <= 2; i++) for (const j of [-1, 1]) { const z = i / 2 * L, x = j * B, h = sea.at(this.home.x + x * c + z * s, this.home.z - x * s + z * c, t, W).h; hm += h / 10; sz += z * h; zz += z * z; sx += x * h; xx += x * x; }
    const first = this.h === null, e = first ? 1 : .07, k = this.k = this.T ? still ? .34 : t / this.T : 0; if (first) this.h = 0; this.h += (hm - this.h) * e; this.a += (sz / zz * .75 - this.a) * e; this.b += (sx / xx * .45 - this.b) * e;
    // Down by the bow: slowly at first, then the stern lifts and she goes
    const u = clamp((k - .62) / .38, 0, 1), dip = this.T ? .05 + clamp(k / .62, 0, 1) * .2 + u * u * .42 : 0, drop = this.T ? clamp(k / .62, 0, 1) * 2 + u * u * 15 + Math.max(0, k - 1) * this.T * 2.6 : 0;
    this.pos.set(this.home.x, this.h + this.free - drop, this.home.z); this.gone = drop > 60; if (this.gone) this.pos.y = -60;
    this.q.setFromAxisAngle(UP, this.yaw).multiply(qa.setFromAxisAngle(X, -Math.atan(this.a) - dip)).multiply(qb.setFromAxisAngle(Z, Math.atan(this.b) + (this.T ? Math.min(k, 1) * .1 : 0)));
    if (first) { this.pp.copy(this.pos); this.pq.copy(this.q); }
    this.v.copy(this.pos).sub(this.pp).divideScalar(DT); qa.copy(this.pq).conjugate().premultiply(this.q); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); this.w.set(qa.x, qa.y, qa.z).multiplyScalar(2 / DT);
    this.done();
  }
  done() { this.qi.copy(this.q).conjugate(); this.n.copy(UP).applyQuaternion(this.q); this.tilt = Math.acos(clamp(this.n.y, -1, 1)); }
  velAt(p, o) { const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z, w = this.w; return o.set(this.v.x + w.y * z - w.z * y, this.v.y + w.z * x - w.x * z, this.v.z + w.x * y - w.y * x); }
  local(p, o) { return o.set(p.x - this.pos.x, p.y - this.pos.y, p.z - this.pos.z).applyQuaternion(this.qi); }
  world(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.q).add(this.pos); }
  get top() { const h = this.house; return Math.max(this.world(0, h.h, h.z1, l5).y, this.world(0, 0, -this.half, l5).y); }
  sub(u) { this.sp.lerpVectors(this.pp, this.pos, u); this.sq.copy(this.pq).slerp(this.q, u); this.sqi.copy(this.sq).conjugate(); }
  // Which way out, and how far, for a ball inside the ship
  out(p, r, n, body) {
    const h = this.house, ax = Math.abs(p.x), sx = p.x < 0 ? -1 : 1; if (Math.abs(p.z) > this.half + r || p.y > h.h + r || p.y < -this.deep) return 0;
    if (p.y > -.5 && ax < h.x + r && p.z > h.z0 - r && p.z < h.z1 + r) { const up = h.h + r - p.y, sd = h.x + r - ax, f = p.z - h.z0 + r, b = h.z1 + r - p.z, m = Math.min(up, sd, f, b); if (m === up) n.set(0, 1, 0); else if (m === sd) n.set(sx, 0, 0); else n.set(0, 0, m === f ? -1 : 1); return m; }
    const w = this.width(p.z); if (ax > w + r) return 0; if (body && this.pipes && p.y > .1 && p.y < 1.05 && ax < w - .1 && ax > w - .3 - r && p.z > -20 && p.z < 18.3 && (p.z < -.2 || p.z > 2.8)) { n.set(-sx, 0, 0); return ax - w + .3 + r; } // rails, open at the bow and amidships
    const f = this.floor(p.x, p.y, p.z), up = (f < -50 ? 0 : f) + r - p.y; if (up <= 0) return 0;
    if (p.y > -1.1) { n.set(0, 1, 0); return up; } const sd = w + r - ax, end = this.half + r - Math.abs(p.z); if (end < sd) { n.set(0, 0, p.z < 0 ? -1 : 1); return end; } n.set(sx, 0, 0); return sd;
  }
}
// An inflatable raft: floats freely, and people inside it stay warm
const RAFT = 1.95, RPTS = [0, 1, 2, 3, 4, 5].map(i => V(Math.cos(i * 1.047) * 1.6, -.1, Math.sin(i * 1.047) * 1.6));
class Raft extends Rigid {
  constructor(x, z) { super(420, V(420, 700, 420), V(x, 0, z)); this.raft = true; this.half = 3; this.home = V(x, 0, z); this.n = V(0, 1, 0); this.qi = Q(); this.pp = V(); this.pq = Q(); this.sp = V(); this.sq = Q(); this.sqi = Q(); this.tilt = 0; this.k = 0; }
  floor(x, y, z) { return Math.hypot(x, z) < RAFT ? .12 : -99; }
  move(t, sea, still, s) {
    this.pp.copy(this.pos); this.pq.copy(this.q); const n = s.people.filter(d => d.raft === this).length, m = this.m;
    for (const l of RPTS) { const p = this.point(l, l1), w = sea.at(p.x, p.z, t, W), b = clamp((w.h - p.y) / .5 + .5, 0, 1); if (!b) continue; const v = this.velAt(p, l2), c = m * .9 * b; this.push((w.vx - v.x) * c * .5, b * m * G * .36 + (w.vy - v.y) * c, (w.vz - v.z) * c * .5, p); }
    this.f.y -= (m + n * 20) * G; this.f.x -= (this.pos.x - this.home.x) * 45; this.f.z -= (this.pos.z - this.home.z) * 45; this.tq.addScaledVector(this.w, -260); this.step(DT); this.done();
  }
  out(p, r, n) { const d = Math.hypot(p.x, p.z); if (d > RAFT + r || p.y > .3 + r || p.y < -.6) return 0; const tube = d > RAFT - .45, up = (tube ? .3 : .12) + r - p.y; if (up <= 0) return 0; if (p.y > -.12 || !tube) { n.set(0, 1, 0); return up; } n.set(p.x / d, 0, p.z / d); return RAFT + r - d; }
}
for (const k of ['done', 'local', 'world', 'sub']) Raft.prototype[k] = Ship.prototype[k];

const near = (a, b, g, c = 0) => ({ ...stick(a, b, Math.max(g, dist(a, b)), 1, c), goal: g }), apart = (a, b, g) => ({ ...stick(a, b, Math.min(g, dist(a, b)), 2, 6e-6), goal: g });
const extra = {
  setup(o) {
    const M = this.M, w = this.weather; this.decks = []; this.tow = null; this.hung = null; this.towLinks = []; this.padT = 0; this.onPad = false; this.cap = M.cap;
    if (M.tanker) this.decks.push(this.tanker = new Ship({ kind: 'tanker', ...M.tanker, T: M.time[w] }));
    if (M.base) this.decks.push(this.base = new Ship({ kind: 'base', ...M.base, yaw: Math.PI, half: 21, hw: 5.4, deep: 7, free: 4.2, taper: 9, pipes: null, house: { x: 3.6, z0: -10, z1: 1, h: 5 }, pad: 12.5 }));
    this.rafts = (M.rafts || []).map(([x, z]) => new Raft(x, z)); this.decks.push(...this.rafts);
    for (const d of this.decks) { d.pos.y = d.raft ? this.sea.at(d.pos.x, d.pos.z, 0, W).h + .2 : 0; d.move(0, this.sea, o.demo, { people: [] }); }
  },
  // Stand someone on a deck, at a spot given in the ship's own metres
  stand(d, ves, x, z, roof) { const y = (roof ? ves.house.h : 0) + d.tall; d.place(ves.world(x, y, z, V()), d.dog ? V(0, -1, 0) : V(0, 0, 1), d.dog ? V(0, 0, 1) : UP); d.state = 'deck'; d.spot = V(x, 0, z); d.ves = ves; },
  get room() { return this.people.filter(d => d.state === 'aboard' || d.state === 'boarding').length < this.cap; },
  get aboard() { return this.people.filter(d => d.state === 'aboard').length; },
  get outside() { return this.people.filter(d => OUT[d.state] || d.state === 'carried' || d.state === 'held' || d.state === 'hung').length; },

  // ---- Feet: what is under a body, and the legs that hold it up ----
  footing(d) {
    const h = d.f.hip; d.g = null; for (const v of this.decks) { if (v.gone || Math.abs(h.x - v.pos.x) + Math.abs(h.z - v.pos.z) > v.half * 1.5 + 2) continue; const l = v.local(h, l1), f = v.floor(l.x, l.y, l.z); if (f < -50) continue; const gap = l.y - f; if (gap > -.4 && gap < d.tall + .4) { d.g = v; d.gap = gap; d.airT = 0; } }
    if (!d.g) d.airT = (d.airT || 0) + DT; return d.g;
  },
  // Walk or run over a moving deck. vx, vz is the wanted speed over the deck. Too steep and the feet slide.
  walk(d, vx, vz, fwd, grip) {
    const v = d.g, n = v.n, f = d.f, dv = v.velAt(f.hip, l2), sp = Math.hypot(vx, vz), e = d.tall - d.gap, rn = (f.v.x - dv.x) * n.x + (f.v.y - dv.y) * n.y + (f.v.z - dv.z) * n.z;
    const lift = e < -.22 ? 0 : clamp(e * 130 - rn * 17, -8, 40) + G * n.y; if (!lift) return; const max = grip ?? (sp > .3 ? 11 : 5.2);
    const t = l3.set((vx + dv.x - f.v.x) * 9, 0, (vz + dv.z - f.v.z) * 9); t.addScaledVector(n, -t.dot(n)); t.clampLength(0, max);
    for (const q of d.all) { q.ax += n.x * lift + t.x; q.ay += n.y * lift + t.y; q.az += n.z * lift + t.z; }
    d.pace = Math.hypot(f.v.x - dv.x, f.v.z - dv.z); d.gait = (d.gait || 0) + Math.min(d.pace, 7) * DT * (d.dog ? 6 : 3.5);
    if (d.dog) d.orient(l4.copy(fwd).setY(.1).normalize(), V(0, -1, 0), 60, 11); else d.orient(l4.copy(UP).addScaledVector(fwd, Math.min(.3, d.pace * .05)).normalize(), fwd, 55, 11);
  },
  legs(d, t, arms, hold) { d.pose(d.dog ? 'trot' : d.pace > .7 ? 'run' : 'stand', t, { k: clamp(d.pace / 4.5, 0, 1), arms, hold }); },

  // ---- Off the hook ----
  hookGap() { return this.swimmer.f.c.distanceTo(l5.set(this.hook.x, this.hook.y, this.hook.z)); },
  get loose() { return this.swimmer.mode === 'free'; },
  unclip() { const s = this.swimmer; if (s.mode !== 'off' || this.carry || !(s.g || s.wet > .1)) return false; s.mode = 'free'; this.lockT = this.t + .5; this.emit('clip', s.f.c, 1); return true; },
  clip() { const s = this.swimmer; if (!this.loose || this.tow || this.hung || this.hookGap() > 2.7) return false; s.mode = 'off'; this.freeHook(); this.lockT = this.t + .5; this.emit('clip', s.f.c, 1); return true; },
  doorGap(d) { return d.f.hip.distanceTo(this.heli.point(_.SILL, l5)); },
  take(d) {
    const s = this.swimmer, p = d.p, q = s.p, r = (d.f.c.x - s.f.c.x) * s.f.right.x + (d.f.c.z - s.f.c.z) * s.f.right.z, k = d.side = r < 0 ? -1 : 1; this.tow = d; d.state = 'held'; d.raft = null; this.lockT = this.t + .35; const a = k < 0 ? q.aL : q.aR, b = d.dog ? p.nk : k < 0 ? p.aR : p.aL;
    this.towLinks = [near(a, b, .1, 2e-6), near(q.nk, p.nk, d.dog ? 1.15 : 1.05, 2e-6), apart(q.nk, p.nk, .6), apart(k < 0 ? q.hL : q.hR, k < 0 ? p.hR : p.hL, .4)]; this.emit('grab', d.f.c, 1);
  },
  letGo() { const d = this.tow; if (!d) return; this.tow = null; this.towLinks = []; this.lockT = this.t + .35; if (d.g && d.wet < .3) { d.state = 'deck'; d.ves = d.g; d.spot = d.g.local(d.f.hip, V()); } else d.state = 'water'; this.emit('clip', d.f.c, 1); },
  // Clip someone to the cable on their own, for the winch to lift
  hookOn(d) {
    const k = this.hook, p = d.p; this.tow = null; this.towLinks = []; this.hung = d; d.state = 'hung'; this.boardT = 0; this.lockT = this.t + .4;
    this.links = [near(k, p.sL, d.dog ? .5 : .56), near(k, p.sR, d.dog ? .5 : .56), near(k, p.nk, .5), apart(k, p.hd, .26)]; this.emit('grab', d.f.c, 1);
  },
  intoRaft(d, r) { this.tow = null; this.towLinks = []; const n = [0, 1, 2, 3, 4, 5].find(i => !this.people.some(o => o.raft === r && o.place6 === i)); if (n === undefined) return; d.state = 'raft'; d.raft = r; d.place6 = n; d.raftT = 0; this.lockT = this.t + .4; this.emit('climb', d.f.c, 1); },
  freeStep(inp) {
    const s = this.swimmer, ready = this.t > (this.lockT || 0); if (!ready || !(inp.grab || inp.clip)) return; const hk = this.hookGap(), door = this.doorGap(s) < 2.5 && this.L < 5;
    if (this.tow) {
      const d = this.tow, r = this.rafts.find(r => d.f.c.distanceTo(r.pos) < 3.4);
      if (door && this.room) { this.tow = null; this.towLinks = []; this.seat(d); this.emit('aboard', d.f.c, 1); } else if (hk < 2.7 && !this.hung) this.hookOn(d); else if (r) this.intoRaft(d, r); else this.letGo(); return;
    }
    if (door) return void this.climbOn();
    let b = null, bd = s.g ? 2.1 : 2.3; for (const d of this.people) if (OUT[d.state]) { const n = d.f.c.distanceTo(s.f.c); if (n < bd) { bd = n; b = d; } }
    if (!inp.clip && b && !(hk < 1.3 && hk < bd)) { if (s.wet > .3 && this.grip < .08) this.emit('weak', s.f.c, 1); else this.take(b); } else if (!this.clip() && b && !inp.clip) this.take(b);
  },
  hungStep() {
    for (const s of this.towLinks) s.l += clamp((s.goal - s.l) * .08, -.03, .02);
    if (this.tow && this.tow.f.c.distanceTo(this.swimmer.f.c) > 3) this.letGo();
    const d = this.hung; if (!d) return; for (const s of this.links) if (s.goal) s.l += clamp((s.goal - s.l) * .08, -.03, .012);
    if (this.L <= LMIN + .15 && this.room) { this.boardT += DT; if (this.boardT > .35) { this.links = []; this.hung = null; this.seat(d); this.emit('aboard', d.f.c, 1); } } else this.boardT = 0;
  },

  // ---- The rescue ship: hover low over the pad and people get out one at a time ----
  unload(inp) {
    const b = this.base; if (!b) return; const h = this.heli, l = b.local(h.pos, l1), v = b.velAt(h.pos, l2); this.onPad = Math.abs(l.x) < 4 && Math.abs(l.z - b.pad) < 6 && l.y < (this.wx.base ? 7.5 : 5.8) && Math.hypot(h.v.x - v.x, h.v.z - v.z) < 4;
    if (this.onPad) { this.fuel = Math.min(this.fuelMax, this.fuel + 14 * DT); this.padT += DT; const d = this.people.find(d => d.state === 'aboard'); if (d && (this.padT > 1 || (inp.help && this.padT > .25))) { this.padT = 0; this.getOut(d); } } else this.padT = .6;
    for (const d of [this.carry, this.hung]) if (d && d.g === b && d.wet < .1) { if (d === this.carry) { this.carry = null; this.straps = null; } else this.hung = null; this.links = []; this.arrive(d); } // or lower them straight onto the deck
  },
  getOut(d) { d.state = 'leaving'; this.emit('climb', d.f.c, 1); this.glide(d, V(2.1, -1.1, .3), V(1, 0, 0), .65, () => { d.seat = null; d.p.hL.w = 1 / d.p.hL.m; d.p.hR.w = 1 / d.p.hR.m; this.arrive(d); }); },
  arrive(d) { d.state = 'safe'; d.ves = this.base; d.spot = V(0, 0, this.base.house.z1 + .4); d.safeT = 0; this.emit('safe', d.f.c, 1); },

  // ---- How people behave on a deck, in a raft, in hand or on the hook ----
  folk(d, t, to) {
    const sw = this.swimmer, f = d.f, wet = d.wet;
    if (d.state === 'raft') {
      const r = d.raft, a = d.place6 * 1.047, p = r.world(Math.cos(a) * 1.15, .3, Math.sin(a) * 1.15, l3).clone(), v = r.velAt(p, l4).clone(), k = d.raftT = Math.min(1, (d.raftT || 0) + DT); if (d.dog) d.orient(l5.copy(to).setY(.5).normalize(), V(0, -1, 0), 50, 10); else d.orient(UP, to, 60, 12); d.pose('sit', t);
      for (const q of [d.p.hL, d.p.hR]) { const m = 90 * k; q.ax += clamp((p.x - q.x) * 150 - (q.vx - v.x) * 17, -m, m); q.ay += clamp((p.y - q.y) * 150 - (q.vy - v.y) * 17, -60, m) + G * 2; q.az += clamp((p.z - q.z) * 150 - (q.vz - v.z) * 17, -m, m); } return;
    }
    if (d.state === 'hung') { d.orient(null, to, 12, 5); d.pose(d.dog ? 'sit' : 'hang', t, .9); return; }
    if (d.state === 'held') {
      const hold = { s: -d.side, p: d.side < 0 ? sw.p.aL : sw.p.aR }, r = sw.f.right, gx = sw.f.c.x + r.x * d.side * .85 - f.c.x, gz = sw.f.c.z + r.z * d.side * .85 - f.c.z;
      if (d.g && wet < .3) { const v = d.g.velAt(f.hip, l4), k = 5; let x = gx * k + sw.f.v.x - v.x, z = gz * k + sw.f.v.z - v.z; const n = Math.hypot(x, z), m = n > 6 ? 6 / n : n < .5 ? 0 : 1; const fw = n > 1 ? V(x / n, 0, z / n) : this.dir2.clone(); this.walk(d, x * m, z * m, fw); this.legs(d, t, 0, hold); }
      else { d.orient(d.dog ? l5.copy(to).setY(.22).normalize() : UP, d.dog ? V(0, -1, 0) : to, 24, 7); d.pose(d.dog ? 'paddle' : 'tread', t); const k = wet > .1 ? 1 : .3; for (const q of d.core) { q.ax += clamp((gx * 2 + sw.f.v.x - f.v.x) * 3, -8, 8) * k; q.az += clamp((gz * 2 + sw.f.v.z - f.v.z) * 3, -8, 8) * k; } } return;
    }
    // 'deck' or 'safe'
    if (d.state === 'safe') { d.safeT += DT; if (d.inside || (d.g === this.base && this.base.local(f.hip, l1).z < d.spot.z + 1) || d.safeT > 9) { d.inside = true; return; } } // through the door and out of the weather
    else if (wet > .35) { d.state = 'water'; return; } const g = d.g; if (!g) { if (d.airT > .15) d.pose(d.dog ? 'paddle' : 'tread', t); return; }
    if (g !== d.ves || !d.spot) { d.ves = g; d.spot = g.local(f.hip, V()); } const l = g.local(f.hip, l1).clone(); let x = d.spot.x - l.x, z = d.spot.z - l.z;
    if (g.T && f.hip.y - d.tall - this.sea.at(f.hip.x, f.hip.z, t, W).h < 1.3 && l.z < g.house.z0 - 1.6) { x = 0; z = 9; d.spot.set(l.x, 0, l.z + .3); } // backs away up the deck as the water comes
    const n = Math.hypot(x, z), top = d.state === 'safe' ? 2.6 : 2.2, v = n < .25 ? 0 : Math.min(top, n * 2), w = l3.set(n ? x / n * v : 0, 0, n ? z / n * v : 0).applyQuaternion(g.q).clone(); this.walk(d, w.x, w.z, v > .4 ? w.clone().setY(0).normalize() : to); this.legs(d, t, d.state === 'deck' && v < .4 ? 1 : 0);
  },
  ashore(d) { if (d.g && !d.g.raft && d.wet < .05 && d.g.tilt < .42) { d.dryT = (d.dryT || 0) + DT; if (d.dryT > .4) { d.dryT = 0; if (d.g === this.base) this.arrive(d); else { d.state = 'deck'; d.spot = null; } } } else d.dryT = 0; },

  // ---- Solid ships ----
  hitShip(v, q, rub) {
    l1.set(q.x, q.y, q.z).sub(v.sp).applyQuaternion(v.sqi); const deep = v.out(l1, q.r, l2, q.doll); if (deep <= 0) return; const d = Math.min(.025, deep); l2.applyQuaternion(v.sq); q.x += l2.x * d; q.y += l2.y * d; q.z += l2.z * d; ease_(q, l2, d); if (v.raft && q.doll) q.doll.hullT = this.t;
    if (!rub) return; const H = _.H, u = v.velAt(l3.set(q.x, q.y, q.z), l4), x = q.x - q.px - u.x * H, y = q.y - q.py - u.y * H, z = q.z - q.pz - u.z * H, n = x * l2.x + y * l2.y + z * l2.z; q.x -= (x - l2.x * n) * rub; q.y -= (y - l2.y * n) * rub; q.z -= (z - l2.z * n) * rub;
  },
  // The helicopter can land on a deck, or fly into the bridge
  touchdown() {
    const h = this.heli, m = h.m; this.landed = false;
    for (const v of this.decks) {
      if (v.raft || v.gone || Math.abs(h.pos.x - v.pos.x) + Math.abs(h.pos.z - v.pos.z) > v.half * 1.5 + 8) continue;
      for (let i = 0; i < 4; i++) { const p = h.point(_.BELLY[i], l1), l = v.local(p, l2), f = v.floor(l.x, l.y, l.z), d = f - l.y; if (f < -50 || d <= 0 || d > 1.8) continue; const r = h.velAt(p, l3).sub(v.velAt(p, l4)), n = v.n, rn = r.dot(n), F = Math.max(0, m / 4 * (d * 90 - rn * 13)); this.landed = true; if (rn < -3.4 && !this.over) this.damage((-rn - 3.4) * .012, 'hit'); r.addScaledVector(n, -rn).multiplyScalar(-m / 4 * 3); h.push(n.x * F + r.x, n.y * F + r.y, n.z * F + r.z, p); }
      for (const [x, y, z, R] of [[0, 0, -1.2, 1.7], [0, .4, 1, 1.6], [0, .6, 6, .7], [0, 2.4, 0, 3.2]]) { const p = h.point(l1.set(x, y, z), l1), l = v.local(p, l2), b = v.house; if (l.y > b.h + (y > 2 ? .2 : R) || l.y < 0) continue; const ix = b.x + R - Math.abs(l.x), iz = Math.min(l.z - b.z0 + R, b.z1 + R - l.z); if (ix <= 0 || iz <= 0) continue; const n = ix < iz ? l3.set(Math.sign(l.x) || 1, 0, 0) : l3.set(0, 0, l.z < (b.z0 + b.z1) / 2 ? -1 : 1); n.applyQuaternion(v.q); const s = h.v.dot(n), d = Math.min(ix, iz); h.v.addScaledVector(n, Math.max(0, .6 + d - s) * .5); if (!this.over && this.t - (this.bumpT ?? -9) > .5) { this.damage(clamp(-s * .028 - .01, .015, .3), 'hit'); this.bumpT = this.t; } }
    }
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { MISSIONS, OUT, Ship, Raft });
})();
