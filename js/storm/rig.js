// The burning oil rig: platforms joined by bridges and stairs, the fire that eats them, how they come down, the water cannon, and the people aboard.
// Every deck, bridge and flight of stairs is its own Mod, a floor you can stand on. Mods are grouped into bays that lean and fall as one piece. No drawing in here.
(function () {
const { Sim, DT, LMIN, clamp, Ship, MISSIONS, OUT, _ } = Rescue, { V, Q, G, UP } = _;
const m1 = V(), m2 = V(), m3 = V(), m4 = V(), m5 = V(), qa = Q(), W = {}, S = 1.5, FC = 3, SLAB = 1.1, LOW = 20, MAIN = 29, TOP = 38, RISE = 9;
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o }), leg = (x, z, h = RISE - SLAB) => box(x - .55, x + .55, 0, h, z - .55, z + .55, { leg: 1 }), rnd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

// ---------- The plan, in metres from the middle of the rig. North is -Z. ----------
// Bays, and how many seconds each one has in a storm if half of it is alight. Water buys time, but the whole rig goes in the end.
const BAYS = {
  pad: { life: 92, fixed: 1, out: [-.3, -1] }, // the helipad hangs over the sea, and is the first thing to go
  quA: { life: 640, out: [-1, -.3], on: [] }, quB: { life: 430, out: [-1, .4] },
  prA: { life: 660, out: [.1, -1] }, prB: { life: 820, out: [0, 1] },
  dr: { life: 560, out: [1, .1] }, fl: { life: 450, out: [.2, -1] },
  b1: { life: 190, link: ['quB', 'prA'] }, b2: { life: 620, link: ['quB', 'prB'] }, b3: { life: 290, link: ['prB', 'dr'] }, b4: { life: 620, link: ['prB', 'dr'] }, b5: { life: 470, link: ['prA', 'fl'] }
};
const deck = (id, bay, x, y, z, hw, half, solid = [], o = {}) => ({ id, bay, x, y, z, hw, half, solid, ...o }), bridge = (id, bay, x, y, z, half, yaw) => deck(id, bay, x, y, z, 2.1, half, [], { bridge: 1, yaw }), stair = (id, bay, x, y, z, yaw) => deck(id, bay, x, y, z, 1.7, 10.5, [], { rise: RISE, yaw });
const E = Math.PI / 2, PLAN = [
  // Quarters: two bays, the accommodation block, its roof and the helipad
  deck('Q1a', 'quA', -60, LOW, -11, 18, 11, [leg(-17, -10), leg(17, -10), leg(-17, 6), leg(17, 6), box(-8, 6, 0, 3.6, -7, -1, { tint: 1 }), box(9, 14, 0, 2.6, -8, -2, { tint: 2 })]),
  deck('Q1b', 'quB', -60, LOW, 11, 18, 11, [leg(-17, 10), leg(17, 10), leg(-17, -6), leg(17, -9), box(-11, -3, 0, 3.2, 2, 7, { tint: 3 }), box(4, 10, 0, 2.6, 0, 3, { tint: 2 })]),
  deck('Q2a', 'quA', -60, MAIN, -11, 18, 11, [box(-12, 12, 0, RISE - .3, -9, 9, { block: 1 })]),
  deck('Q2b', 'quB', -60, MAIN, 11, 18, 11, [box(-15, -9, 0, 2.6, 4, 6.5, { tint: 0 }), box(8, 14, 0, 2.6, 6, 8.5, { tint: 2 })]),
  deck('Q3', 'quA', -60, TOP, -11, 12, 9, [box(-9, -5, 0, 2, 1, 6, { tint: 4 })]),
  deck('H', 'pad', -60, TOP, -33, 13, 13, [], { pad: 1 }),
  // Process: the big one, two bays over three levels
  deck('P1a', 'prA', 5, LOW, -18, 27, 16, [leg(-26, -15), leg(26, -13), leg(-26, 12), leg(26, 13), leg(-8, -2), leg(9, -2), box(-19, -10, 0, 3.4, -9, -4, { tint: 1 }), box(13, 22, 0, 4, -10, -3, { tank: 1 }), box(-4, 5, 0, 3, -13, -9, { tint: 3 }), box(-20, -13, 0, 3, 4, 9, { tint: 2 })]),
  deck('P1b', 'prB', 5, LOW, 21, 27, 23, [leg(-26, -21), leg(26, -21), leg(-26, 8), leg(26, 8), leg(-9, -4), leg(9, -4), box(-19, -11, 0, 4, -14, -8, { tank: 1 }), box(12, 21, 0, 3.4, -15, -9, { tint: 1 }), box(-4, 4, 0, 3, -18, -14, { tint: 3 }), box(13, 19, 0, 2.6, 15, 17.5, { tint: 0 }), box(-12, -9.5, 0, 2.6, 14, 20, { tint: 2 })]),
  deck('P2a', 'prA', 5, MAIN, -18, 27, 16, [leg(-7, -11), leg(21, -11), leg(-7, 13), leg(21, 13), box(0, 9, 0, 3.6, -7, -2, { tint: 1 }), box(13, 18, 0, 4.4, -4, 7, { tank: 1 }), box(-24, -17, 0, 5, -12, -6, { tank: 1, up: 1 })]),
  deck('P2b', 'prB', 5, MAIN, 14, 27, 16, [box(5, 20, 0, 4.4, -8, -3, { tank: 1 }), box(5, 20, 0, 4.4, 3, 8, { tank: 1 }), box(-19, -12, 0, 6, -7, 0, { tank: 1, up: 1 })]),
  deck('P3', 'prA', 12, TOP, -16, 15, 14, [box(8, 11, 0, 8, -10, -7, { crane: 1 }), box(-10, -1, 0, 2.8, -10, -5, { tint: 4 })]),
  // Drilling: the derrick stands on the upper deck
  deck('D1', 'dr', 77, LOW, 0, 19, 20, [leg(-17, -18), leg(17, -18), leg(-17, 18), leg(17, 18), box(-3, 3, 0, 4, -3, 3, { tree: 1 }), box(-14, -8, 0, 3, -13, -7, { tint: 1 }), box(8, 14, 0, 3.2, 6, 12, { tint: 3 })]),
  deck('D2', 'dr', 77, MAIN, 0, 19, 20, [box(-5.4, -4.4, 0, 10, -5.4, -4.4, { leg: 1 }), box(4.4, 5.4, 0, 10, -5.4, -4.4, { leg: 1 }), box(-5.4, -4.4, 0, 10, 4.4, 5.4, { leg: 1 }), box(4.4, 5.4, 0, 10, 4.4, 5.4, { leg: 1 }), box(-4.4, 4.4, 10, 34, -4.4, 4.4, { derrick: 1 }), box(-16, -10, 0, 3, -8, -2, { tint: 2 }), box(-9, 9, 0, 1.4, 13, 16.5, { pipes: 1 }), box(9, 14, 0, 3, -17, -11, { tint: 1 })]),
  // Wells, out at the end of the long bridge, with the flare
  deck('F', 'fl', -8, MAIN, -88, 14, 14, [box(-2, 2, 0, 9, -12, -8, { flare: 1 }), box(-9, -6, 0, 3, -3, 0, { tree: 1 }), box(5, 8, 0, 3, -3, 0, { tree: 1 })]),
  bridge('QP1', 'b1', -32, LOW, 4, 10.3, E), bridge('QP2', 'b2', -32, MAIN, 8, 10.3, E), bridge('PD1', 'b3', 45, LOW, 4, 13.3, E), bridge('PD2', 'b4', 45, MAIN, 10, 13.3, E), bridge('PF', 'b5', -8, MAIN, -54, 20.3, 0),
  stair('SQ1', 'quB', -79.7, LOW, 11, 0), stair('SQ2', 'quA', -46.3, MAIN, -6, Math.PI), stair('SP1', 'prB', -23.7, LOW, 31, Math.PI), stair('SP2', 'prA', 33.7, LOW, -21, 0), stair('SP3', 'prA', -4.7, MAIN, -13, Math.PI), stair('SD', 'dr', 97.7, LOW, 0, 0)
];
// Leaks that light again once the water has dried off, and where the fire starts
const LEAKS = [['P1a', 8, 6], ['P1a', -22, -2], ['P1b', -2, -4], ['P2a', -13, 4], ['P2b', -4, 0], ['D1', 8, -4], ['D2', -9, 6], ['F', 0, 6], ['Q1b', 12, -5], ['QP2', 0, 6], ['PD2', 0, -8], ['PF', 0, 12], ['SP2', 0, 0], ['Q2b', 14, -4]];
const START = [['H', -9, 9], ['H', 9, -9], ['Q1a', 0, 5], ['P1a', 0, 2], ['P1a', -12, 0], ['P2a', 20, 0], ['P1b', 6, 0], ['D1', -5, 8], ['P2a', -20, 10], ['Q2b', 0, 9], ['D2', 12, 6]];
// Who is out there: [deck, across, along]. Some are hurt and only move with a hand to hold.
const P = (name, look, rig, o = {}) => ({ name, look, warm: 1, rig, ...o });
MISSIONS.rig = { name: 'Oil rig', swell: 120, blow: 5.2, rig: 1, base: { x: 20, z: 128, yaw: Math.PI, tender: 1 }, cap: 8, people: { squall: 20, storm: 20, monster: 20 }, cast: [
  P('Cook', 'cook', ['H', 2, 3], { flare: 1 }), P('Medic', 'medic', ['H', -3, 6]), P('Steward', 'purser', ['H', 6, 7]), P('Radio', 'cadet', ['Q3', 4, -3]), P('Manager', 'skipper', ['Q1a', -12, -8], { hurt: 1 }), P('Biscuit', 'dog', ['Q1b', -14, -1]), P('Storeman', 'mate', ['Q2b', -4, 0]),
  P('Operator', 'engineer', ['P1a', 20, 6]), P('Fitter', 'stoker', ['P1a', 2, -5], { hurt: 1 }), P('Welder', 'welder', ['P2a', 5, 5]), P('Crane driver', 'bosun', ['P3', 3, 6], { flare: 1 }), P('Rigger', 'deckhand', ['P2a', -20, -14], { hurt: 1 }),
  P('Painter', 'painter', ['P1b', 18, -3]), P('Electrician', 'sparky', ['P1b', -16, 2], { hurt: 1 }), P('Mechanic', 'oiler', ['P2b', -23, 6]), P('Driller', 'driller', ['D2', 0, 0], { flare: 1 }), P('Roughneck', 'roughneck', ['D1', -4, -15]), P('Derrickhand', 'derrick', ['D1', 14, -8], { hurt: 1 }), P('Well tester', 'tester', ['F', -10, 9]), P('Diver', 'diver', ['F', 9, -9], { hurt: 1 })] };

// ---------- One floor ----------
class Mod extends Ship {
  constructor(p, bay) {
    super({ kind: 'mod', x: p.x, z: p.z, half: p.half, hw: p.hw, free: p.y, deep: SLAB, taper: 0, house: null, ramp: null, solid: p.solid, pipes: null, rails: false, side: 1 });
    this.id = p.id; this.bay = bay; this.rig = true; this.rise = p.rise || 0; this.bridge = p.bridge; this.helipad = p.pad; this.yaw = p.yaw || 0; this.at = V(p.x, p.y, p.z); this.span = p.half + p.hw; this.hq = Q().setFromAxisAngle(UP, this.yaw); this.slab = box(-p.hw, p.hw, -SLAB, 0, -p.half, p.half, { slab: 1 }); if (this.rise) this.slab = null; this.thick = this.rise ? .5 : SLAB;
    this.tall = Math.max(this.rise + 2.5, ...p.solid.map(b => b.y1 + 1), 3); this.nx = Math.max(1, Math.round(p.hw * 2 / FC)); this.nz = Math.max(1, Math.round(p.half * 2 / FC)); const n = this.nx * this.nz; this.f = new Float32Array(n); this.wet_ = new Float32Array(n); this.char = new Float32Array(n); this.hole = new Uint8Array(n); this.fuel = new Float32Array(n); this.holes = 0;
    bay.mods.push(this); this.pos.copy(this.at); this.q.copy(this.hq); this.pp.copy(this.pos); this.pq.copy(this.q); this.done();
  }
  width(z) { return Math.abs(z) <= this.half ? this.hw : 0; }
  slope(x, z) { return this.rise ? clamp((z + this.half - 3) / (this.half * 2 - 6), 0, 1) * this.rise : 0; }
  level(x, z) { return this.slope(x, z); }
  cell(x, z) { return clamp(Math.floor((z + this.half) / (this.half * 2) * this.nz), 0, this.nz - 1) * this.nx + clamp(Math.floor((x + this.hw) / (this.hw * 2) * this.nx), 0, this.nx - 1); }
  mid(c, o) { const x = (c % this.nx + .5) / this.nx * this.hw * 2 - this.hw, z = ((c / this.nx | 0) + .5) / this.nz * this.half * 2 - this.half; return o.set(x, this.slope(x, z), z); }
  heat(x, z) { return Math.abs(x) > this.hw || Math.abs(z) > this.half ? 0 : this.f[this.cell(x, z)]; }
  floor(x, y, z) {
    if (Math.abs(z) > this.half || Math.abs(x) > this.hw) return -99; const h = this.slope(x, z); let f = y > h - .9 && !(this.holes && this.hole[this.cell(x, z)]) ? h : -99; for (const b of this.solid) if (b.y1 > f && y > b.y1 - .9 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) f = b.y1; return f;
  }
  move(t, sea, still, s) { // carried by its bay
    this.pp.copy(this.pos); this.pq.copy(this.q); const b = this.bay; if (b.still && this.settled) { return; } b.pose(this.at, this.pos); this.q.copy(b.q).multiply(this.hq); if (b.fell && !this.sunk) { this.sunk = true; } this.gone = b.gone; if (this.gone) this.pos.y = -300;
    this.v.copy(this.pos).sub(this.pp).divideScalar(DT); qa.copy(this.pq).conjugate().premultiply(this.q); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); this.w.set(qa.x, qa.y, qa.z).multiplyScalar(2 / DT); if (this.gone) { this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.pp.copy(this.pos); } this.k = b.lean; this.quake = b.quake; this.settled = b.still; this.done(); if (this.settled) { this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.pp.copy(this.pos); this.pq.copy(this.q); }
  }
  holds(p) { const l = this.local(p, m5); return Math.abs(l.x) < this.hw + 2.6 && Math.abs(l.z) < this.half + 2.6 && l.y > -4 && l.y < this.tall + 2; }
  close(p, r = 3) { const o = super.close(p, r); if (r > 8 && this.slab) o.push(this.slab); return o; }
  // Which edges have a rail, in one metre lengths: +x, -x, +z, -z
  fenced(p) { const l = this.local(p, m5), o = [[l.x - this.hw, 0], [-l.x - this.hw, 1], [l.z - this.half, 2], [-l.z - this.half, 3]].sort((a, b) => b[0] - a[0])[0]; const a = o[1] < 2 ? l.z + this.half : l.x + this.hw; return this.fence(o[1], a - .45) || this.fence(o[1], a + .45); } // is there a rail between here and a point outside?
  fence(k, a) { const r = this.edge_ && this.edge_[k]; return !!r && !!r[clamp(Math.floor(a), 0, r.length - 1)]; }
  railed(x, z) { return this.fence(x > 0 ? 0 : 1, z + this.half); }
  edge(l) { if (this.rise && l.y - this.slope(l.x, l.z) > 1.6) return null; const o = [[this.hw - l.x, 0, z => l.z + this.half, 1, 0], [this.hw + l.x, 1, 0, -1, 0], [this.half - l.z, 2, 0, 0, 1], [this.half + l.z, 3, 0, 0, -1]].sort((a, b) => a[0] - b[0])[0]; if (o[0] > 1.6 || !this.fence(o[1], (o[1] < 2 ? l.z + this.half : l.x + this.hw))) return null; l.nx = o[3]; l.nz = o[4]; return l; }
  out(p, r, n, body, near) {
    this.hitBy = null; const ax = Math.abs(p.x), az = Math.abs(p.z);
    for (const b of near) { if (b.slab || p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.y1 + r - p.y, dn = b.y0 > 0 ? p.y - b.y0 + r : 99, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, m = Math.min(up, dn, a, c, d, e);
      if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); return m; }
    if (ax > this.hw || az > this.half) return 0; const h = this.slope(p.x, p.z), y = p.y - h; if (y > 1.1 || y < -this.thick - r) return 0;
    if (body && y > .1 && y < 1.05) { const g = .3 + r; for (const [d, k, a, x, z] of [[this.hw - p.x, 0, p.z + this.half, -1, 0], [this.hw + p.x, 1, p.z + this.half, 1, 0], [this.half - p.z, 2, p.x + this.hw, 0, -1], [this.half + p.z, 3, p.x + this.hw, 0, 1]]) if (d < g && d > .1 && this.fence(k, a)) { n.set(x, 0, z); return g - d; } }
    if (y >= r || (this.holes && this.hole[this.cell(p.x, p.z)])) return 0; if (y > -this.thick * .55) { n.set(0, 1, 0); return r - y; } n.set(0, -1, 0); return y + this.thick + r;
  }
  // Where a rope can come down for someone here: the nearest pick-up point on foot, in this floor's own metres
  open(l, o) { const w = this.world(l.x, l.y, l.z, m1), s = this.set.spot(w, this); return s ? this.local(s, o) : o.copy(l); }
  covered(l) { return this.set.roofed(this.world(l.x, l.y, l.z, m1), this); }
  route(a, b, o) { const w = this.set.way(this.world(a.x, a.y, a.z, V()), this.world(b.x, b.y, b.z, V()), {}); return w ? this.local(w.next, o) : o.copy(b); }
  lee() { return false; }
  boarding() {} slide() {} shudder() {}
}
// ---------- A bay: everything that stands or falls together ----------
class Bay {
  constructor(id, d) { Object.assign(this, { id, mods: [], hp: 1, lean: 0, jx: 0, jv: 0, quake: 0, still: false, fell: false, gone: false, drop: 0, fv: 0, turn: 0, tv: 0, next: 0, burn: 0, ...d }); this.q = Q(); this.piv = V(); this.axis = V(1, 0, 0); this.o = V(); }
  settle() { const n = this.mods.length; for (const m of this.mods) this.piv.add(m3.set(m.at.x / n, 0, m.at.z / n)); this.piv.y = 4; const o = this.out || [rnd(this.life) - .5, rnd(this.life + 1) - .5], l = Math.hypot(...o); this.o.set(o[0] / l, 0, o[1] / l); this.axis.set(this.o.z, 0, -this.o.x); }
  pose(p, o) { return o.copy(p).sub(this.piv).applyQuaternion(this.q).add(this.piv).addScaledVector(this.o, this.jx).setY(o.y - this.drop); }
  shake(s, g) { this.jv += (Math.random() < .5 ? -1 : 1) * g * .8; this.quake = Math.max(this.quake, g); const m = this.mods[0]; s.emit('lurch', m.world(0, 0, 0, m3), g); }
  step(s, t, rig) {
    if (this.gone) return; const before = this.lean + this.turn + this.drop;
    if (!this.fell) {
      const end = Math.max(0, t - rig.T) / 70, held = this.link && this.link.some(k => rig.bays[k].fell || rig.bays[k].lean > .75), rate = this.fixed ? 1 : .3 + 1.25 * Math.min(1, this.burn * 2.1) + end; this.hp -= DT / (this.life * rig.last) * rate; if (held) this.hp = Math.min(this.hp, .2) - DT / 14;
      this.lean = clamp((.22 - this.hp) / .22, 0, 1); const e = this.lean * this.lean; this.turn = e * (this.link ? .03 : .075); this.drop = e * .45;
      if (this.lean > 0 && t > this.next) { this.next = t + (9 - 6 * this.lean) * (.6 + Math.random() * .7); this.shake(s, .35 + this.lean * .6); } if (this.hp <= 0) { this.fell = true; this.tv = .02; s.emit('collapse', this.mods[0].world(0, 0, 0, m3), this.link ? .5 : 1); }
    } else { this.fv = Math.min(11, this.fv + 3.6 * DT); this.drop += this.fv * DT; this.tv += .07 * DT; this.turn = Math.min(1.2, this.turn + this.tv * DT); this.quake = 1; if (this.drop > 85) this.gone = true; if (!this.wash && this.mods.some(m => m.pos.y < 3)) { this.wash = true; const m = this.mods[0]; s.emit('plunder', m3.set(m.pos.x, 0, m.pos.z), this.link ? .4 : 1); } }
    this.jv += (-this.jx * 52 - this.jv * 2) * DT; this.jx += this.jv * DT; this.quake *= 1 - DT * .8; if (Math.abs(this.jx) < .0004 && Math.abs(this.jv) < .002) this.jx = this.jv = 0;
    this.still = this.lean + this.turn + this.drop === before && !this.jx && !this.jv; if (!this.still) this.q.setFromAxisAngle(this.axis, this.turn);
  }
}
// ---------- The whole rig ----------
class Rig {
  constructor(s) {
    this.s = s; this.pos = V(8, 0, -28); this.half = 105; this.gone = false; const w = s.weather; this.last = { squall: 1.3, storm: 1, monster: .86 }[w]; this.T = 640 * this.last; this.rate = { squall: .007, storm: .0105, monster: .014 }[w]; this.t = 0; this.blast = 24; this.leaks = [];
    this.bays = {}; for (const k in BAYS) this.bays[k] = new Bay(k, BAYS[k]); this.by = {}; this.mods = PLAN.map(p => { const m = new Mod(p, this.bays[p.bay]); m.set = this; return this.by[p.id] = m; }); for (const k in this.bays) this.bays[k].settle();
    this.fences(); this.grid(); this.lay();
    for (const [id, x, z] of START) this.light(this.by[id], x, z, .75); for (const [id, x, z] of LEAKS) { const m = this.by[id], c = m.cell(x, z); this.leaks.push([m, c]); m.fuel[c] = 1; m.f[c] = .8; m.leak = m.leak || new Set(); m.leak.add(c); }
    for (let i = 0; i < 240; i++) this.burn(.1); this.heatmap(); // it has been burning for a while when the call comes
  }
  light(m, x, z, k) { const c = m.cell(x, z); m.f[c] = Math.max(m.f[c], k); }
  // Rails go wherever there is no other floor to step onto
  fences() {
    for (const m of this.mods) m.edge_ = [[1, 0, m.half * 2], [-1, 0, m.half * 2], [0, 1, m.hw * 2], [0, -1, m.hw * 2]].map(([x, z, n]) => Array.from({ length: Math.ceil(n) }, (_, i) => {
      const a = Math.min(i + .5, n - .3), lx = x ? x * (m.hw + .5) : a - m.hw, lz = z ? z * (m.half + .5) : a - m.half, h = m.slope(lx, clamp(lz, -m.half, m.half)), p = m.world(lx, h, lz, m2); return this.mods.some(o => { if (o === m) return false; const l = o.local(p, m3), f = o.floor(l.x, l.y + .85, l.z); return f > -50 && Math.abs(f - l.y) < .42; }) ? 0 : 1; }));
  }
  // ---- Getting about: a grid over every floor, joined up wherever two floors meet ----
  grid() {
    const C = this.cells = []; for (const m of this.mods) { m.gx = Math.max(1, Math.round(m.hw * 2 / S)); m.gz = Math.max(2, Math.round(m.half * 2 / S)); m.g0 = C.length; for (let j = 0; j < m.gz; j++) for (let i = 0; i < m.gx; i++) { const x = (i + .5) / m.gx * m.hw * 2 - m.hw, z = (j + .5) / m.gz * m.half * 2 - m.half; C.push({ m, x, z, y: m.slope(x, z), i, j, nb: [], far: null, c: m.cell(x, z) }); } }
    const N = C.length; this.shut = new Uint8Array(N); this.hot = new Uint8Array(N); this.prev = new Int32Array(N); this.q = new Int32Array(N); this.w = C.map(c => c.m.world(c.x, c.y, c.z, V()));
    C.forEach((c, k) => { const m = c.m, p = this.w[k]; if (m.solid.some(b => b.y0 < 2 && c.x > b.x0 - .55 && c.x < b.x1 + .55 && c.z > b.z0 - .55 && c.z < b.z1 + .55)) this.shut[k] = 1; else for (const o of this.mods) if (o !== m && o.rise) { const l = o.local(p, m2), h = o.slope(l.x, l.z); if (Math.abs(l.x) < o.hw + .3 && Math.abs(l.z) < o.half && h - l.y > .55 && h - l.y < 2.3) this.shut[k] = 1; } }); // not into the underside of a stair
    C.forEach((c, k) => { if (this.shut[k]) return; const m = c.m, at = (i, j) => i < 0 || j < 0 || i >= m.gx || j >= m.gz ? -1 : m.g0 + j * m.gx + i; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = at(c.i + a, c.j + b); if (o >= 0 && !this.shut[o]) c.nb.push(o); } for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = at(c.i + a, c.j + b), u = at(c.i + a, c.j), v = at(c.i, c.j + b); if (o >= 0 && !this.shut[o] && !this.shut[u] && !this.shut[v]) c.nb.push(o); } });
    const edge = C.map((c, k) => k).filter(k => { const c = C[k]; return !this.shut[k] && (c.i < 1 || c.j < 1 || c.i >= c.m.gx - 1 || c.j >= c.m.gz - 1 || c.m.rise); });
    for (const a of edge) for (let b = 0; b < C.length; b++) if (C[b].m !== C[a].m && !this.shut[b]) { const p = this.w[a], q = this.w[b]; if (Math.abs(p.y - q.y) < .5 && Math.hypot(p.x - q.x, p.z - q.z) < 1.95 && !C[a].m.fenced(q) && !C[b].m.fenced(p)) { if (!C[a].nb.includes(b)) C[a].nb.push(b); if (!C[b].nb.includes(a)) C[b].nb.push(a); } }
    this.links = []; C.forEach((c, k) => { for (const b of c.nb) if (C[b].m.bay !== c.m.bay && k < b) this.links.push([k, b, true]); }); this.cut = new Set();
    // Pick-up points: nothing overhead, and room to swing
    this.spots = []; for (const m of this.mods) { if (m.rise || m.bridge) continue; const l = []; for (let k = m.g0; k < m.g0 + m.gx * m.gz; k++) { const c = C[k]; if (this.shut[k] || Math.abs(c.x) > m.hw - 2.6 || Math.abs(c.z) > m.half - 2.6 || this.roofed(this.w[k], m, 2.6) || m.solid.some(b => c.x > b.x0 - 2.7 && c.x < b.x1 + 2.7 && c.z > b.z0 - 2.7 && c.z < b.z1 + 2.7) || m.solid.some(b => b.y1 > 6 && c.x > b.x0 - 8.5 && c.x < b.x1 + 8.5 && c.z > b.z0 - 8.5 && c.z < b.z1 + 8.5) || this.mods.some(o => o.rise && Math.hypot(...((p) => [Math.max(0, Math.abs(p.x) - o.hw), Math.max(0, Math.abs(p.z) - o.half)])(o.local(this.w[k], m2))) < 2)) continue; if (!l.some(q => Math.hypot(C[q].x - c.x, C[q].z - c.z) < 11)) l.push(k); } this.spots.push(...l); } this.isSpot = new Uint8Array(N); for (const k of this.spots) this.isSpot[k] = 1;
  }
  // Is there something above this point, within r of it?
  roofed(p, m, r = 1.2) { for (const o of this.mods) { if (o === m || o.gone) continue; const l = o.local(p, m4); if (l.y < -2.5 && Math.abs(l.x) < o.hw + r && Math.abs(l.z) < o.half + r) return true; } const l = m && m.local(p, m4); return !!l && m.solid.some(b => b.y0 > 2 && l.x > b.x0 - r && l.x < b.x1 + r && l.z > b.z0 - r && l.z < b.z1 + r); }
  live(k) { const m = this.cells[k].m; return !m.bay.fell && !this.shut[k] && !(m.holes && m.hole[this.cells[k].c]); }
  near(p, m) { // the open cell someone at p is standing in, or next to
    if (!m || !m.rig) { let b = null, bd = 1e9; for (const o of this.mods) { if (o.bay.fell) continue; const l = o.local(p, m4), y = Math.abs(l.y - o.slope(l.x, l.z)), d = Math.max(0, Math.abs(l.x) - o.hw) + Math.max(0, Math.abs(l.z) - o.half) + y; if (d < bd) { bd = d; b = o; } } m = b; if (!m || bd > 6) return -1; }
    const l = m.local(p, m4), i = clamp(Math.floor((l.x + m.hw) / (m.hw * 2) * m.gx), 0, m.gx - 1), j = clamp(Math.floor((l.z + m.half) / (m.half * 2) * m.gz), 0, m.gz - 1); let b = -1, bd = 99; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const x = i + r, z = j + q; if (x < 0 || z < 0 || x >= m.gx || z >= m.gz) continue; const k = m.g0 + z * m.gx + x, d = r * r + q * q; if (d < bd && this.live(k)) { bd = d; b = k; } } return b;
  }
  passes(a, b) { return !this.cut.size || !this.cut.has(a < b ? a * 1e5 + b : b * 1e5 + a); }
  // Spreads out from cell a until test(k) says stop. Returns that cell, or -1. Then trail() reads the way there.
  flood(a, test, fire) {
    const { cells: C, prev, q, hot } = this; prev.fill(-1); prev[a] = a; q[0] = a; let h = 0, t = 1; while (h < t) { const k = q[h++]; if (test(k)) return k; for (const n of C[k].nb) { if (prev[n] >= 0 || !this.live(n) || (fire && hot[n] && !hot[k]) || !this.passes(k, n)) continue; prev[n] = k; q[t++] = n; } } this.seen = t; return -1;
  }
  trail(k) { const l = [k]; while (this.prev[k] !== k) l.push(k = this.prev[k]); return l.reverse(); }
  // The way from one place to another: the next point to walk to, how far it is, and the first fire in the way. Goes round fire if it can.
  way(p, q, { from = null, to = null, fire = true } = {}) {
    const a = this.near(p, from), b = this.near(q, to); if (a < 0 || b < 0) return null; let e = fire ? this.flood(a, k => k === b, true) : -1, clear = e >= 0; if (e < 0) e = this.flood(a, k => k === b, false); if (e < 0) return null; const l = this.trail(e); return this.lead(l, clear, q);
  }
  lead(l, clear, q) {
    let at = -1; for (let i = 0; i < l.length; i++) if (this.hot[l[i]]) { at = i; break; } const C = this.cells; let n = Math.min(1, l.length - 1); // cut corners while the straight line stays clear
    for (let i = 2; i < Math.min(l.length, 9); i++) { if (at >= 0 && i >= at) break; const a = C[l[0]], b = C[l[i]]; if (a.m !== b.m) { if (C[l[1]].m === b.m && i < 3) n = i; break; } let ok = true; const st = Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j)) * 2; for (let s = 1; ok && s < st; s++) { const k = a.m.g0 + Math.round(a.j + (b.j - a.j) * s / st) * a.m.gx + Math.round(a.i + (b.i - a.i) * s / st); if (!this.live(k) || (clear && this.hot[k])) ok = false; } if (!ok) break; n = i; }
    const c = C[l[n]], next = c.m.world(c.x, c.y, c.z, V()); if (l.length < 3 && q) next.copy(q); return { next, far: l.length * S, block: at >= 0 ? l[at] : -1, at: at * S, clear, l };
  }
  spot(p, m) { // cached for a moment: several people ask about the same place
    const a = this.near(p, m); if (a < 0) return null; const M = this.memo || (this.memo = new Map()), h = M.get(a); if (h && this.t - h.t < .7) return h.w; const ok = k => this.isSpot[k] && !this.hot[k] && this.cells[k].m.bay.lean < .8; let e = this.flood(a, ok, true); if (e < 0) e = this.flood(a, ok, false); const c = e >= 0 && this.cells[e], w = c ? c.m.world(c.x, c.y, c.z, V()) : null; M.set(a, { t: this.t, w }); if (M.size > 400) M.clear(); return w;
  }
  // ---- Fire: a grid of three metre squares on every floor. It climbs, spreads with the wind, dies when wet and comes back where something is leaking ----
  lay() {
    let n = 0; const all = this.fire = []; for (const m of this.mods) { m.f0 = all.length; for (let c = 0; c < m.f.length; c++) { const p = m.mid(c, V()), w = m.world(p.x, p.y, p.z, V()); m.fuel[c] = (m.bridge ? .5 : m.rise ? .42 : m.helipad ? .55 : .62) + rnd(n++) * .3; all.push({ m, c, w, nb: [], up: [] }); } }
    for (const c of MISSIONS.rig.cast) for (const a of all) if (a.m.id === c.rig[0]) { const p = a.m.mid(a.c, m3); if (Math.hypot(p.x - c.rig[1], p.z - c.rig[2]) < 5) a.m.fuel[a.c] *= .4; } // they have found the barest bit of deck
    for (const a of all) for (const b of all) { if (a === b) continue; const x = b.w.x - a.w.x, z = b.w.z - a.w.z, y = b.w.y - a.w.y, d = Math.hypot(x, z); if (d < (a.m === b.m ? 3.3 : 3.6) && Math.abs(y) < 3) a.nb.push([b, x / (d || 1), z / (d || 1)]); else if (y > 4 && y < 11 && d < 2.2) a.up.push(b); }
  }
  burn(dt) {
    const wx = this.s.meanWind, wl = Math.hypot(wx.x, wx.z) || 1, R = this.rate; for (const a of this.fire) {
      const { m, c } = a; if (m.bay.fell || m.hole[c]) { m.f[c] = 0; continue; } if (m.wet_[c] > 0) m.wet_[c] = Math.max(0, m.wet_[c] - dt / 30); let f = m.f[c]; const wet = m.wet_[c], leak = m.leak && m.leak.has(c);
      if (f <= .02) { if (leak && wet < .12) f = .16; else if (f) f = 0; if (!f) continue; } const top = m.fuel[c] * (1 - .75 * Math.max(0, m.char[c] - .85) * (leak ? 0 : 1)); f += wet > .25 ? -dt * .35 : (top - f) * dt * .22; if (top < .12 && !leak) f -= dt * .05; m.f[c] = f = clamp(f, 0, 1); m.char[c] = Math.min(1.6, m.char[c] + f * dt / 150);
      if (f > .32) { for (const [b, x, z] of a.nb) if (b.m.f[b.c] < .05 && b.m.wet_[b.c] < .1 && b.m.char[b.c] < 1.1 && !b.m.bay.fell && Math.random() < dt * R * f * b.m.fuel[b.c] * 1.6 * (1 + .7 * (x * wx.x + z * wx.z) / wl)) b.m.f[b.c] = .09; for (const b of a.up) if (b.m.f[b.c] < .05 && b.m.wet_[b.c] < .1 && !b.m.bay.fell && Math.random() < dt * R * f * .3) b.m.f[b.c] = .09; }
      if (m.char[c] > 1.05 && !m.rise && !m.bridge && !m.hole[c] && Math.random() < dt * .02 && this.mayDrop(m, c)) this.dropPanel(m, c);
    }
  }
  mayDrop(m, c) { const x = c % m.nx, z = c / m.nx | 0; if (x < 1 || z < 1 || x > m.nx - 2 || z > m.nz - 2 || m.holes > m.f.length * .1) return false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (m.hole[(z + j) * m.nx + x + i]) return false; const p = m.mid(c, m3); return !m.solid.some(b => p.x > b.x0 - 2.4 && p.x < b.x1 + 2.4 && p.z > b.z0 - 2.4 && p.z < b.z1 + 2.4) && !this.mods.some(o => { if (!o.rise) return false; const w = m.world(p.x, 0, p.z, m4), l = o.local(w, m4); return Math.abs(l.x) < o.hw + 3 && Math.abs(l.z) < o.half + 3; }); }
  dropPanel(m, c) { m.hole[c] = 1; m.holes++; m.f[c] = 0; const p = m.mid(c, m3); m.fresh = true; this.s.emit('panel', m.world(p.x, p.y, p.z, m3), 1); this.s.scrap.push({ p: m3.clone(), v: V(0, -1, 0), a: 0, w: V(rnd(c) - .5, 0, rnd(c + 1) - .5), s: 1.4, t: 0 }); }
  heatmap() { const C = this.cells; for (let k = 0; k < C.length; k++) this.hot[k] = C[k].m.f[C[k].c] > .2 ? 1 : 0; for (const k in this.bays) { const b = this.bays[k]; let n = 0, f = 0; for (const m of b.mods) { n += m.f.length; for (const v of m.f) f += v; } b.burn = f / n; }
    this.cut.clear(); for (const [a, b] of this.links) { const A = C[a], B = C[b]; if (A.m.bay.fell || B.m.bay.fell || A.m.world(A.x, A.y, A.z, m1).distanceTo(B.m.world(B.x, B.y, B.z, m2)) > 2.9) this.cut.add(a * 1e5 + b); } }
  wetAt(p, r, k) { let n = 0; for (const m of this.mods) { if (m.gone || !m.holds(p)) continue; const l = m.local(p, V()); if (Math.abs(l.y - m.slope(l.x, l.z)) > 3.4) continue; const X = m.hw * 2 / m.nx, Z = m.half * 2 / m.nz, i0 = Math.floor((l.x - r + m.hw) / X), i1 = Math.floor((l.x + r + m.hw) / X), j0 = Math.floor((l.z - r + m.half) / Z), j1 = Math.floor((l.z + r + m.half) / Z); for (let j = Math.max(0, j0); j <= Math.min(m.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(m.nx - 1, i1); i++) { const c = j * m.nx + i, q = m.mid(c, m3), d = Math.hypot(q.x - l.x, q.z - l.z), g = clamp(1.25 - d / r, 0, 1) * k; if (!g) continue; if (m.f[c] > .1) n += g; m.f[c] = Math.max(0, m.f[c] - g * .06); m.wet_[c] = Math.min(1, m.wet_[c] + g * .075); } } return n; }
  // Is this point inside steel? Used by the water and the pilot's aim
  solidAt(p) { for (const m of this.mods) { if (m.gone || Math.abs(p.x - m.pos.x) > m.span || Math.abs(p.z - m.pos.z) > m.span || p.y < m.pos.y - 8 || p.y > m.pos.y + m.tall + 6) continue; const l = m.local(p, m5); if (Math.abs(l.x) > m.hw || Math.abs(l.z) > m.half) continue; const y = l.y - m.slope(l.x, l.z); if (y < .15 && y > -m.thick && !(m.holes && m.hole[m.cell(l.x, l.z)])) return m; for (const b of m.solid) if (!b.derrick && l.x > b.x0 && l.x < b.x1 && l.y > b.y0 && l.y < b.y1 && l.z > b.z0 && l.z < b.z1) return m; } return null; }
  // Room for a helicopter to hover here
  space(c) { if (c.y < 12) return false; for (const m of this.mods) { if (m.gone || Math.abs(c.x - m.pos.x) > m.span + 9 || Math.abs(c.z - m.pos.z) > m.span + 9) continue; const l = m.local(c, m5), hit = (x0, x1, z0, z1, y0, y1) => l.y > y0 - 6 && l.y < y1 + 4.6 && Math.hypot(l.x - clamp(l.x, x0, x1), l.z - clamp(l.z, z0, z1)) < 7.5; if (hit(-m.hw, m.hw, -m.half, m.half, -1, m.rise)) return false; for (const b of m.solid) if (hit(b.x0, b.x1, b.z0, b.z1, b.y0, b.y1)) return false; } return true; }
  sees(a, b) { const n = Math.ceil(a.distanceTo(b) / 1.2); for (let i = 1; i < n; i++) { const p = m1.copy(a).lerp(b, i / n); if (p.distanceTo(b) < 3) break; if (this.solidAt(p)) return false; } return true; }
  // The nearest open water: the current carries people out from under the decks
  open(p) { const q = m2.set(p.x, 0, p.z).clone(); for (let r = 0; r < 60; r += 5) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; q.set(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); if (!this.roofed(q, null, 9)) return q; } return q.set(p.x, 0, p.z); }
  // Rough, rising air over a fire: 0 to 1
  stir(h) { if (this.n % 10 && this.air_ !== undefined) return this.air_; let k = 0; for (const a of this.fire) { const f = a.m.f[a.c]; if (f < .1 || a.m.gone) continue; const y = h.y - a.w.y, d = Math.hypot(h.x - a.w.x, h.z - a.w.z); if (y > 0 && y < 24 && d < 9) k += f * (1 - d / 9) * (1 - y / 24); } return this.air_ = Math.min(.8, k / 5); }
  // The highest thing within reach of a helicopter here
  top(p, r = 10) { let t = 0; for (const m of this.mods) { if (m.gone || Math.abs(p.x - m.pos.x) > m.span + r || Math.abs(p.z - m.pos.z) > m.span + r) continue; const l = m.local(p, m5), far = (x0, x1, z0, z1) => Math.hypot(l.x - clamp(l.x, x0, x1), l.z - clamp(l.z, z0, z1)); if (far(-m.hw, m.hw, -m.half, m.half) > r) continue; t = Math.max(t, m.pos.y + m.rise); for (const b of m.solid) if (far(b.x0, b.x1, b.z0, b.z1) < r) t = Math.max(t, m.pos.y + b.y1 + (b.crane ? 6 : b.flare ? 5 : 0)); } return t; }
  step(t) {
    const s = this.s; this.t = t; for (const k in this.bays) this.bays[k].step(s, t, this); this.n = (this.n || 0) + 1; if (this.n % 6 === 0) this.burn(.1); if (this.n % 30 === 0) this.heatmap();
    if (t > this.blast) { this.blast = t + (17 + Math.random() * 20) * this.last; const l = this.fire.filter(a => a.m.f[a.c] > .55 && !a.m.rise && !a.m.bridge); if (l.length) { const a = l[Math.random() * l.length | 0]; this.boom(a.m, a.c, .6 + Math.random() * .5); } }
  }
  boom(m, c, k) {
    const s = this.s, p = m.mid(c, V()), w = m.world(p.x, p.y + 1, p.z, V()); s.emit('blast', w, k); m.bay.hp -= .02 * k; m.bay.shake(s, .5 * k); for (const a of this.fire) if (a.m === m && a.m.wet_[a.c] < .3 && a.w.distanceTo(w) < 5.5) a.m.f[a.c] = Math.max(a.m.f[a.c], .5);
    for (const d of s.dolls) { if (d.p.hL.w === 0 || d.state === 'lost') continue; const n = d.f.c.distanceTo(w); if (n < 8 * k && Math.abs(d.f.c.y - w.y) < 4) { const g = (1 - n / (8 * k)) * 5 + 1.5; s.knock(d, { x: (d.f.c.x - w.x) / (n + .1) * g, y: 1.6, z: (d.f.c.z - w.z) / (n + .1) * g }, 1); } } const h = s.heli, n = h.pos.distanceTo(w); if (n < 13) { h.v.addScaledVector(m3.copy(h.pos).sub(w).normalize(), 5 * (1 - n / 13)); s.damage(.05 * k, 'hit'); }
  }
}
// ---------- The supply ship: rides the swell, takes people off and fills the tank ----------
class Tender extends Ship {
  constructor(o) { super({ kind: 'tender', half: 36, hw: 9, deep: 9, taper: 20, house: { x: 7, z0: -20, z1: -7, h: 8, top: 18 }, ramp: null, calm: .45, solid: [box(-7, 7, -1, 8, -20, -7, { house: 1 }), box(-5, 5, 8, 11.5, -18, -10), box(-1.4, 1.4, 11.5, 18, -14, -11)], pipes: null, rails: false, pad: 13, ...o }); }
  move(t, sea, still) { super.move(t, sea, still, null); }
}

// ---------- What the simulation gains ----------
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), extra = {
  // ---- The water cannon under the nose. It carries about half a minute of water ----
  hose(inp) {
    const j = inp.jet, h = this.heli; this.jetOn = !!(j && j.on && this.tank > 0 && !this.over); if (j && j.at) this.jetAt = (this.jetAt || V()).copy(j.at); if (j && j.on && !this.tank && !this.dryT) { this.dryT = 1; this.emit('dry', h.pos, 1); } if (!j || !j.on) this.dryT = 0;
    if (this.jetOn && this.jetAt) { this.tank = Math.max(0, this.tank - DT / 30); const p = h.point(NOZZLE, V()), T = this.jetAt, d = p.distanceTo(T), v = 37, t = d / v, u = V((T.x - p.x) / t, (T.y - p.y) / t + G * t / 2, (T.z - p.z) / t).addScaledVector(h.v, 0), n = .02 * v; this.jet.push({ x: p.x, y: p.y, z: p.z, vx: u.x + (Math.random() - .5) * n, vy: u.y + (Math.random() - .5) * n, vz: u.z + (Math.random() - .5) * n, t: 0 }); h.v.addScaledVector(u, -.00045); }
    let n = 0; for (const q of this.jet) { q.t += DT; q.vy -= G * DT; const ox = q.x, oy = q.y, oz = q.z; q.x += q.vx * DT; q.y += q.vy * DT; q.z += q.vz * DT; if (q.t > 3.2) { q.off = true; continue; } if (q.t < .12) continue; const mid = m2.set((ox + q.x) / 2, (oy + q.y) / 2, (oz + q.z) / 2), m = this.rig.solidAt(mid) || this.rig.solidAt(m2.set(q.x, q.y, q.z)); if (m) { q.off = true; n += this.rig.wetAt(m2, 3.4, 1); if (Math.random() < .3) this.emit('spat', m2, n ? 1.5 : 1); } else if (q.y < 9 && q.y < this.sea.at(q.x, q.z, this.t, W).h) { q.off = true; if (Math.random() < .3) this.emit('splash', q, 1.2); } }
    if (this.jet.some(q => q.off)) this.jet = this.jet.filter(q => !q.off); this.hiss = (this.hiss || 0) * .9 + n * .1;
  },
  // What the middle of a picture is pointing at, from the camera at o looking along d. Water goes to the nearest flames if there are any close to that.
  sightFrom(o, d) {
    const h = this.heli, R = this.rig, p = V(), hit = V(); let got = false; for (let i = 8; i < 130; i += .9) { p.copy(o).addScaledVector(d, i); if (R.solidAt(p)) { got = true; break; } if (p.y < 1) break; } hit.copy(p); const nz = h.point(NOZZLE, V()), l = hit.distanceTo(nz); if (l > 58) hit.sub(nz).multiplyScalar(58 / l).add(nz);
    if (got) { let b = null, bd = 5.5; for (const a of R.fire) if (a.m.f[a.c] > .08 && !a.m.gone) { const q = a.m.mid(a.c, m3), w = a.m.world(q.x, q.y, q.z, m3), n = w.distanceTo(hit); if (n < bd) { bd = n; b = w.clone(); } } if (b) hit.lerp(b, .75); } return hit;
  },
  // ---- Heat, and people who follow a rescuer ----
  rigStep(inp) {
    this.rig.step(this.t); this.hose(inp); if (this.onPad) this.tank = Math.min(1, this.tank + DT / 6); for (const c of this.scrap) { c.t += DT; c.v.y -= G * DT; c.p.addScaledVector(c.v, DT); c.a += DT * 2; } if (this.scrap.length) this.scrap = this.scrap.filter(c => c.t < 5 && c.p.y > -4);
    if (this.over || this.demo) return; const h = this.heli;
    for (const d of this.swimmers) { const o = d.own, g = d.g; if (d.mode === 'dead' || d.p.hL.w === 0 || !g || !g.rig) { o.cook = 0; continue; } const l = g.local(d.f.hip, m1), f = g.heat(l.x, l.z); o.hot = f; if (f < .14) { o.cook = Math.max(0, (o.cook || 0) - DT); continue; }
      const c = g.mid(g.cell(l.x, l.z), m2), x = l.x - c.x, z = l.z - c.z, n = Math.hypot(x, z) || 1, a = m3.set(x / n, 0, z / n).applyQuaternion(g.q); for (const q of d.core) { q.ax += a.x * 7 * f; q.az += a.z * 7 * f; } o.grip = Math.max(0, o.grip - f * DT / 2); if (this.t > (o.ouch || 0)) { o.ouch = this.t + .45; this.emit('scorch', d.f.c, f); } if (!o.grip) { o.cook = (o.cook || 0) + DT; this.as(d, () => { if (this.tow) this.letGo(); }); if (o.cook > 3.2) { d.mode = 'dead'; d.state = 'lost'; this.emit('drown', d.f.c, 1); } } }
    // The helicopter is low over a floor: anyone who can walk there climbs in
    this.low = null; const c = h.point(_.SILL, m1); if (Math.hypot(h.v.x, h.v.z) < 3.5) for (const m of this.rig.mods) { if (m.gone || !m.holds(h.pos)) continue; const l = m.local(h.pos, m2), y = l.y - m.slope(l.x, l.z); if (y > 1.5 && y < 5.2) this.low = m; } this.inT = (this.inT || 0) + DT;
    for (const d of this.people) {
      const wet = d.state === 'water' && d.wet > .3; if (wet && !d.dunk) { d.dunk = true; d.warm = clamp(d.warm, .5, .75); } if (wet && this.t > (d.homeT || 0)) { d.homeT = this.t + 4; d.home = this.rig.open(d.f.c); d.roam = 4; } if (d.state !== 'deck' && d.state !== 'held') continue; const g = d.g; if (!g || !g.rig) continue; const l = g.local(d.f.hip, m2), f = g.heat(l.x, l.z); let by = 0; if (f < .15) for (let i = 0; i < 4; i++) by = Math.max(by, g.heat(l.x + [3, -3, 0, 0][i], l.z + [0, 0, 3, -3][i]));
      d.warm = Math.max(0, d.warm - DT * (f > .15 ? f / 15 : by / 170 + g.bay.burn / 500) * (d.state === 'held' ? .4 : 1) * this.scorch); if (d.warm <= .3 && f > .15 && d.state === 'deck' && !d.desperate) d.desperate = true; if (!d.warm) { d.state = 'lost'; this.emit('lost', d.f.c, 1); continue; }
      if (d.state === 'deck' && this.low && this.low === g && this.room && this.inT > .55 && d.f.hip.distanceTo(c) < 2.9) { this.inT = 0; d.tail = null; this.seat(d); this.emit('aboard', d.f.c, 1); }
    }
  },
  // People on the rig. They keep clear of the fire, get off anything that starts to lean, and fall in behind a rescuer who comes near.
  crowd(d, t, to, g) {
    const R = this.rig, f = d.f, near = this.nearest(f.c), here = f.hip, tall = d.tall; if (d.tail && (d.tail.mode !== 'free' || !d.tail.g || !d.tail.g.rig || d.tail.f.c.distanceTo(f.c) > 32)) d.tail = null;
    if (!d.hurt && !d.tail && near.mode === 'free' && near.g && near.g.rig && Math.abs(near.f.c.y - f.c.y) < 1.6 && near.f.c.distanceTo(f.c) < 3.4) { d.tail = near; this.emit('follow', f.c, 1); }
    if ((d.thinkT = (d.thinkT ?? rnd(d.seed) * .5) - DT) < 0) {
      d.thinkT = .4 + rnd(d.seed + t) * .15; d.go = null; const a = R.near(here, g), hot = a >= 0 && R.hot[a], shaky = g.bay.lean > .2; let e = -1, l = null, clear = true;
      if (a >= 0) {
        if (this.low && !d.hurt && this.room && !g.rise && (this.low === g || far(here, this.heli.pos) < 26)) { const c = this.heli.point(V(2.9, -2.4, .6), V()), b = R.near(c, this.low); if (b >= 0) { e = R.flood(a, k => k === b, true); if (e >= 0) { l = R.trail(e); d.end = c; } } }
        else if (d.desperate) { e = R.flood(a, k => { const c = R.cells[k], m = c.m; return !m.rise && (Math.abs(c.x) > m.hw - 1.4 && m.railed(c.x, c.z)); }, !hot); if (e >= 0) { l = R.trail(e); d.end = null; const n = R.cells[e]; if (l.length < 3 && n.m === g) { const o = m3.set(Math.sign(n.x), 0, 0).applyQuaternion(g.q); d.leap = true; d.leapEnd = this.t + 2; d.state = 'water'; for (const q of d.all) { q.vx = o.x * 4.8; q.vz = o.z * 4.8; q.vy = 4.6; } return; } } }
        else if (d.tail && !hot) { const s = d.tail, n = s.f.c.distanceTo(f.c); if (n > 2.7) { const b = R.near(s.f.hip, s.g); if (b >= 0) { e = R.flood(a, k => k === b, true); if (e >= 0) l = R.trail(e); } } }
        else if (hot || shaky || R.cells[a].nb.some(n => R.hot[n] || R.cells[n].nb.some(o => R.hot[o]))) { // move to somewhere with room round it
          const bays = g.bay; if (!(d.hurt && !hot && !shaky)) { const free = k => { const c = R.cells[k]; if (R.hot[k] || c.m.rise || c.m.bridge || (shaky && c.m.bay === bays) || c.m.bay.lean > .2) return false; if (c.nb.length < 8 && c.nb.length < 5) return false; const w = R.w[k]; for (const n of c.nb) if (R.hot[n] || R.cells[n].nb.some(o => R.hot[o])) return false; return !this.people.some(q => q !== d && q.state === 'deck' && q.aim && far(q.aim, w) < 1.9 && Math.abs(q.aim.y - w.y) < 2); }; e = R.flood(a, free, !hot); if (e >= 0) { l = R.trail(e); d.aim = R.w[e]; d.end = null; } } }
      }
      if (l && l.length > 1) d.go = R.lead(l, true, d.end && l.length < 3 ? d.end : null).next;
    }
    let x = 0, z = 0, v = 0; if (d.go) { x = d.go.x - here.x; z = d.go.z - here.z; const n = Math.hypot(x, z); v = n < .35 ? 0 : Math.min(d.hurt ? 1.3 : d.tail ? 4.6 : 3.4, n * 2.2); if (d.tail && d.tail.f.c.distanceTo(f.c) < 2.2) v = 0; x *= v / (n || 1); z *= v / (n || 1); }
    let ex = 0, ez = 0; for (const q of [...this.people, ...this.swimmers]) { if (q === d || !q.g || Math.abs(q.f.c.y - f.c.y) > 1.6 || (q.state !== 'deck' && q.state !== 'held' && !(q.own && q.mode === 'free'))) continue; let a = f.c.x - q.f.c.x, b = f.c.z - q.f.c.z, n = Math.hypot(a, b); if (n > 1.2) continue; if (n < .05) { a = Math.cos(d.seed * 7); b = Math.sin(d.seed * 7); n = 1; } const k = (1.3 - Math.min(n, 1.2)) * (n < .85 ? 5 : 2.2) / n; ex += a * k; ez += b * k; } const m = Math.hypot(ex, ez), cap = 2.4; if (m > cap) { ex *= cap / m; ez *= cap / m; }
    const w = m4.set(x + ex, 0, z + ez).clone(); this.walk(d, w.x, w.z, v > .4 ? m5.set(x, 0, z).normalize().clone() : to); this.legs(d, t, v < .4 && !d.tail ? 1 : 0);
  }
};
const NOZZLE = V(.4, -2.2, -4.6);
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { Rig, Tender, Mod, NOZZLE, PLAN });
})();
