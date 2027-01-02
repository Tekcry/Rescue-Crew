// The burning oil rig: platforms joined by bridges and stairs, the fire that eats them, how they come down, the water cannon, and the people aboard.
// Every deck, bridge and flight of stairs is its own Mod, a floor you can stand on. Mods are grouped into bays that lean and fall as one piece. No drawing in here.
(function () {
const { Sim, DT, LMIN, clamp, Ship, MISSIONS, OUT, _ } = Rescue, { V, Q, G, UP } = _;
const m1 = V(), m2 = V(), m3 = V(), m4 = V(), m5 = V(), qa = Q(), W = {}, S = 1.5, FC = 3, SLAB = 1.1, RISE = 8;
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o }), leg = (x, z, h = RISE - SLAB) => box(x - .55, x + .55, 0, h, z - .55, z + .55, { leg: 1 }), rnd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
// Somebody at the rail, about to jump outward. What is below? A rail, a lean and the wind take much of a jump away, so it is not followed as a clean arc: the air is sounded straight down at 2, 3.5, 5 and 7 m
// out from where they stand, from below their own floor to the sea, and if there is steel or wreckage in any of them, the lowest of it is where they must reckon to land. They are people and not lemmings: they go if they would
// live through it (less than about 3 m on to steel, less than about 30 m into the sea), or if they are on fire (sure). On a section that is going they do not jump to a certain death: they ride it down,
// which may be survived. Answers true to go, false to wait, null where a deck is in the way and another rail may be better. In the worst weather one in eight loses their head and goes anyway
const LEAP = new THREE.Vector3(), LEAPW = {};
function leapWay(s, d, o, sure) {
  const c = d.f.c, y0 = c.y - 1; let drop = 0, deck = false, sea = 0;
  for (const r of [2, 3.5, 5, 7]) { const x = c.x + o.x * r, z = c.z + o.z * r, h = s.sea.at(x, z, s.t, LEAPW).h; sea = y0 - h; if (s.solidNear) for (let y = y0 - (r > 6 ? 3.5 : 1.8); y > h; y -= .7) { const on = s.solidNear(LEAP.set(x, y, z), .5, null, s.decks, s.rig.fall.blocks, false); if (on && on.v !== d.g) { deck = true; drop = Math.max(drop, y0 - y); break; } /* the edge of their own floor is not a landing */ } } if (!deck) drop = sea;
  if (deck ? drop < 3 : drop < 30) return true; if (!sure) return s.weather === 'monster' && rnd(d.seed + 11.3) < .125 ? true : deck ? null : false;
  if (deck && (d.leapTry = (d.leapTry || 0) + 1) < 4) return null; /* death here either way, but not on to steel if another side is clear */ return true;
}

// ---------- The plan, in metres from the middle of the rig. North is -Z. ----------
// A tall main tower (M) with the drilling derrick on top and a big crane beside it, and three smaller sections standing on their own legs at other heights:
// quarters with the helipad (Q, H), the wells (W) and the flare (F). Catwalks one person wide join them. Pick-up points are mostly small ledges hung off the sides.
// Bays, and how many seconds each one has in a storm if half of it is alight. Water buys time, but the whole rig goes in the end.
const BAYS = {
  pad: { life: 92, fixed: 1, foot: 40, out: [-.2, -1], on: 'qu' }, // the helipad hangs over the sea, and is the first thing to go
  qu: { life: 640, out: [-1, -.2] }, mn: { life: 900, out: [.15, 1] }, we: { life: 600, out: [1, .3] }, fl: { life: 520, out: [-.3, -1] },
  cr: { life: 330, foot: 38, out: [1, -.1], on: 'mn' }, dk: { life: 470, foot: 44, out: [-1, -.1], on: 'mn' }, // the crane, then the drill floor and derrick, go over long before the rest
  c1: { life: 330, link: ['qu', 'mn'] }, c2: { life: 520, link: ['qu', 'mn'] }, c3: { life: 210, link: ['qu', 'mn'] }, c4: { life: 560, link: ['mn', 'we'] }, c5: { life: 380, link: ['mn', 'we'] }, c6: { life: 250, link: ['mn', 'we'] }, c7: { life: 540, link: ['mn', 'fl'] },
  // The pick-up ledges on the middle block tear off one by one, whatever the fire does. Water cannot buy these any time. on: what it stands on, and goes down with
  pS: { life: 260, fixed: 1, foot: 26, out: [0, 1], link: ['mn'], on: 'mn' }, pE: { life: 400, fixed: 1, foot: 34, out: [1, 0], link: ['mn'], on: 'mn' }, pN: { life: 9999, fixed: 1, foot: 42, out: [0, -1], link: ['mn'], on: 'mn' }
};
// No two rescues come apart in the same order. The blocks swap times with each other, and so do the catwalks between the same two blocks, so a way across is always
// left while there is somewhere to cross to, but never the one you used last time. The helipad still goes first and the middle, where everything joins, still goes last
function lives() {
  const n = {}, mix = (...l) => { const v = l.map(k => BAYS[k].life); for (let i = v.length - 1; i > 0; i--) { const j = Math.floor(Dice.roll() * (i + 1)), a = v[i]; v[i] = v[j]; v[j] = a; } l.forEach((k, i) => n[k] = v[i] * (.85 + Dice.roll() * .3)); };
  for (const k in BAYS) n[k] = BAYS[k].life * (.88 + Dice.roll() * .3); mix('qu', 'we', 'fl'); mix('cr', 'dk'); mix('c1', 'c2', 'c3'); mix('c4', 'c5', 'c6'); mix('pS', 'pE', 'pN'); /* one of the three ledges lasts as long as the block does */ return n;
}
const deck = (id, bay, x, y, z, hw, half, solid = [], o = {}) => ({ id, bay, x, y, z, hw, half, solid, ...o }), WALK = 1.1, E = Math.PI / 2;
// A catwalk or a flight of stairs, from its low end to its high end
const run = (id, bay, x0, y0, z0, x1, y1, z1, o) => { const x = x1 - x0, z = z1 - z0, l = Math.hypot(x, z); return deck(id, bay, (x0 + x1) / 2, y0, (z0 + z1) / 2, WALK, l / 2, [], { rise: y1 - y0, yaw: Math.atan2(x, z), land: 1.5, ...o }); };
const walk = (id, bay, x0, y0, z0, x1, y1, z1) => run(id, bay, x0, y0, z0, x1, y1, z1, { bridge: 1, land: 1 }), RUN = 7.5;
const stairX = (id, bay, x, y, z, d) => run(id, bay, x - d * RUN, y, z, x + d * RUN, y + RISE, z, { stair: 1 }), stairZ = (id, bay, x, y, z, d) => run(id, bay, x, y, z - d * RUN, x, y + RISE, z + d * RUN, { stair: 1 }); // d: which way is up
const boom = Array.from({ length: 6 }, (_, i) => box(-1.3, 1.3, 17.5 + 4.4 * i, 23.5 + 4.4 * i, -12 - 8 * i, -4 - 8 * i, { boom: i + 1, open: 1 }));
const PLAN = [
  // Quarters: a narrow tower. The accommodation block fills two levels, with a balcony round it
  deck('QA', 'qu', -58, 20, 0, 13, 11, [leg(-12, -10), leg(12, -10), leg(-12, 10), leg(12, 10), box(-9, -1, 0, 3.4, -7, -1, { tint: 3 }), box(3, 9, 0, 3, -7, -2, { tint: 2 }), box(-9, -3, 0, 3, 2, 7, { tint: 1 }), box(1, 9, 0, 3.2, 2.5, 7, { tint: 0 })]),
  deck('QB', 'qu', -58, 28, 0, 13, 11, [box(-10.2, 10.2, 0, RISE - SLAB, -8.2, 8.2, { block: 1 })]),
  deck('QC', 'qu', -58, 36, 0, 13, 11, [box(-10.2, 10.2, 0, RISE - SLAB, -8.2, 8.2, { block: 1 })]),
  deck('QR', 'qu', -58, 44, 0, 13, 11, [box(-9, -3, 0, 2.6, 3, 8, { tint: 4 }), box(3, 10, 0, 3, 4, 8, { tank: 1 }), box(-2.5, 2.5, 0, 2.6, -6, -2, { tint: 3 }), box(9.6, 10.6, 0, 15, -9, -8, { mast: 1 })]),
  deck('QP', 'qu', -58, 20, 17, 5, 6, [], { hang: [0, -1] }), deck('H', 'pad', -58, 44, -21, 10, 10, [], { pad: 1 }),
  stairZ('SQ1', 'qu', -43.9, 20, 0, 1), stairZ('SQ2', 'qu', -72.1, 28, 0, -1), stairZ('SQ3', 'qu', -43.9, 36, 0, 1),
  // The main tower: five levels, each smaller or split differently from the one below
  deck('M1', 'mn', 0, 16, 0, 20, 17, [leg(-19, -16), leg(19, -16), leg(-19, 16), leg(19, 16), leg(-7, -6), leg(7, -6), leg(-7, 6), leg(7, 6), box(-1.5, 1.5, 0, 4.4, -1.5, 1.5, { tree: 1 }), box(-17, -9, 0, 4, -12, -8, { tank: 1 }), box(-17, -12, 0, 3, -3, 3, { tint: 2 }), box(10, 16, 0, 5, -4, 2, { tank: 1, up: 1 }), box(-4, 5, 0, 3.6, -13, -9, { tank: 1 }), box(11, 17, 0, 3, -12.4, -8, { tint: 4 }), box(-16, -9, 0, 3.2, 7.4, 12, { tint: 1 }), box(-4, 4, 0, 3, 8, 12, { tint: 2 }), box(10, 16, 0, 3.4, 6, 10.4, { tank: 1 })]),
  deck('M2w', 'mn', -10, 24, 0, 8, 15, [leg(-7, -14), leg(-3, 14), leg(3, -6), leg(3, 6), box(-5.4, .1, 0, 5, -12.4, -7.4, { tank: 1, up: 1 }), box(-5.4, .2, 0, 3, 4, 7.4, { tint: 2 }), box(-5.4, .2, 0, 3.2, 8.4, 12.2, { tint: 0 })]),
  deck('M2e', 'mn', 10, 24, 0, 8, 15, [leg(3, -14), leg(7, 14), leg(-3, -6), leg(-3, 6), box(-.2, 5.3, 0, 5, 7.2, 12.2, { tank: 1, up: 1 }), box(-.2, 5.3, 0, 3.2, -12.2, -8.4, { tint: 1 }), box(-.2, 5.3, 0, 3, -7.4, -4.6, { tint: 4 })]),
  deck('M3n', 'mn', 0, 32, -9, 17, 6, [leg(-7, 3), leg(7, 3), box(-12, -5, 0, 3, -3.2, .6, { tint: 0 }), box(4, 12, 0, 4, -3, 1, { tank: 1 })]),
  deck('M3s', 'mn', 0, 32, 9, 17, 6, [leg(-7, -3), leg(7, -3), box(-12, -4, 0, 4, -1.6, 2.2, { tank: 1 }), box(5, 11, 0, 3, -1.6, 2.4, { tint: 2 })]),
  deck('M4', 'mn', -2, 40, 0, 14, 12, [leg(-10.4, -9), leg(6.4, -9), leg(-10.4, 7), leg(6.4, 7), box(-8, -2, 0, 4, -5.6, -1.8, { tank: 1 }), box(-8, -2, 0, 3, 1, 5.2, { tint: 2 }), box(1, 5, 0, 3.2, -5.6, -1, { tint: 3 }), box(1, 5, 0, 3, 2, 5.4, { tint: 1 })]),
  deck('M5', 'dk', -4, 48, -1, 9, 9, [box(-5.4, -4.4, 0, 10, -5.4, -4.4, { leg: 1 }), box(4.4, 5.4, 0, 10, -5.4, -4.4, { leg: 1 }), box(-5.4, -4.4, 0, 10, 4.4, 5.4, { leg: 1 }), box(4.4, 5.4, 0, 10, 4.4, 5.4, { leg: 1 }), box(-4.4, 4.4, 10, 40, -4.4, 4.4, { derrick: 1, open: 1 }), box(-1, 1, 0, 3.4, -1, 1, { tree: 1 })]),
  deck('CR', 'cr', 16, 40, -4, 4, 4, [box(-1.6, 1.6, 0, 16, -1.6, 1.6, { post: 1 })], { hang: [-1, 0] }), deck('JB', 'cr', 16, 62.4, -4, 1.6, 1.6, [box(-3.4, 3.4, -6.4, -.4, -4, 4.4, { cab: 1 }), ...boom.map(b => ({ ...b, y0: b.y0 - 22.4, y1: b.y1 - 22.4 }))], { hang: [0, 1] }),
  deck('PS', 'pS', 10, 24, 21, 5, 6, [], { hang: [0, -1] }), deck('PE', 'pE', 23, 32, 9, 6, 5, [], { hang: [-1, 0] }), deck('PN', 'pN', -2, 40, -18, 5, 6, [], { hang: [0, 1] }),
  walk('X2n', 'mn', -2, 24, -9, 2, 24, -9), walk('X2s', 'mn', -2, 24, 9, 2, 24, 9), walk('X3', 'mn', 0, 32, -3, 0, 32, 3),
  stairX('S1a', 'mn', -10, 16, 16.1, -1), stairX('S1b', 'mn', 10, 16, -16.1, 1), stairX('S2a', 'mn', -10, 24, -1.9, 1), stairX('S2b', 'mn', 10, 24, 1.9, -1), stairX('S3a', 'mn', -6, 32, 13.1, -1), stairX('S3b', 'mn', 4, 32, -13.1, 1), stairZ('S4a', 'dk', -14.1, 40, 0, 1), stairZ('S4b', 'dk', 6.1, 40, 0, -1),
  // The wells, low over the water
  deck('W1', 'we', 64, 14, 6, 12, 12, [leg(-11, -11), leg(11, -11), leg(-11, 11), leg(11, 11), box(-7, -4, 0, 4, -4.4, -1.4, { tree: 1 }), box(4, 7, 0, 4, -4.4, -1.4, { tree: 1 }), box(-7, -4, 0, 4, 2, 5, { tree: 1 }), box(4, 7, 0, 4, 2, 5, { tree: 1 }), box(-2.4, 2.4, 0, 3, -8.8, -5.4, { tint: 4 })]),
  deck('W2', 'we', 64, 22, 6, 12, 12, [leg(9.4, -9.4), leg(9.4, 5.4), leg(-4.6, -9.4), leg(-4.6, 5.4), box(0, 7, 0, 4.2, -6.6, -2.8, { tank: 1 }), box(0, 6, 0, 3, .4, 4.8, { tint: 2 }), box(2, 9, 0, 1.4, 7.6, 9.4, { pipes: 1 })]),
  deck('W3', 'we', 66, 30, 4, 8, 8, [box(-6.2, -3.6, 0, 24, -6.2, -3.6, { stack: 1 }), box(1.8, 5.4, 0, 4.4, -2, 1.6, { tank: 1, up: 1 })]), deck('WP', 'we', 56.6, 22, 24, 4.2, 6, [], { hang: [0, -1] }),
  stairX('SW1', 'we', 64, 14, -7.1, 1), stairX('SW1b', 'we', 68.4, 14, 19.1, 1), stairZ('SW2', 'we', 56.9, 22, 4, 1),
  // The flare, out on its own at the end of the longest catwalk
  deck('F1', 'fl', -13, 30, -66, 10, 8, [leg(-6, -7), leg(9, -7), leg(-6, -.4), leg(9, -.4), box(-3.4, 4, 0, 3.6, -5.6, -2, { tank: 1 }), box(-3, 3, 0, 3, 4, 5.2, { tint: 3 })]), deck('F2', 'fl', -14, 38, -70, 5, 4, [box(-1.5, 1.5, 0, 22, -3.2, -.2, { flare: 1 })]), deck('FP', 'fl', -28, 30, -66, 5, 5, [], { hang: [1, 0] }), stairX('SF', 'fl', -11.4, 30, -64.9, -1),
  // Catwalks between the sections
  walk('C1', 'c1', -20, 16, 9.5, -45, 20, 9.5), walk('C2', 'c2', -17, 32, -9.5, -45, 36, -9.5), walk('C3', 'c3', -16, 40, 9.7, -45, 44, 9.7), walk('C4', 'c4', 52, 14, 12, 20, 16, 12), walk('C5', 'c5', 52, 22, -3, 18, 24, -3), walk('C6', 'c6', 58, 30, 9, 29, 32, 9), walk('C7', 'c7', -14, 30, -58, -14, 32, -15)
];
// Leaks that light again once the water has dried off, and where the fire starts
const LEAKS = [['M1', 8, -6], ['M1', -5, 14], ['M2w', 4, 2], ['M2e', -5, 9], ['M3n', 0, 3], ['M3s', 0, -4], ['M4', 10, 9], ['W1', 0, 0], ['W2', -9, -6], ['F1', 6, 3], ['QA', 0, 0], ['QB', 11.8, 4], ['QC', -11.8, -3], ['C2', 0, 3], ['C4', 0, -4], ['C5', 0, 5], ['C7', 0, 6], ['S3a', 0, 0], ['S2b', 0, -1], ['SQ2', 0, 0]];
const START = [['H', -7, 7], ['H', 7, -7], ['QA', 0, 1], ['M1', 0, 4], ['M1', -7, 13], ['M2w', 5, 9], ['M3n', 14, 4], ['M4', 10, 2], ['W1', -9, -9], ['W2', -10, 0], ['M5', 7, 6], ['F1', -4, 2]];
// Who is out there: [deck, across, along]. Some are hurt and only move with a hand to hold.
const P = (name, look, rig, o = {}) => ({ name, look, warm: 1, jacket: look === 'dog' ? 'dog' : 'E', rig, ...o });
MISSIONS.rig = { name: 'Oil rig', swell: 120, blow: 5.2, rig: 1, base: { x: 26, z: 104, yaw: Math.PI, tender: 1 }, cap: 8, people: { squall: 12, storm: 12, monster: 12 }, draw: o => crew(o), cast: [
  P('Cook', 'cook', ['H', 2, 3], { flare: 1 }), P('Medic', 'medic', ['H', -3, 5]), P('Steward', 'purser', ['H', 5, -1]), P('Radio', 'cadet', ['QR', -6, -8]), P('Manager', 'skipper', ['QC', 11.8, 4], { hurt: 1 }), P('Storeman', 'mate', ['QB', -3, -9.7]), P('Biscuit', 'dog', ['QA', 0, 9]),
  P('Crane driver', 'bosun', ['CR', 3, 3], { flare: 1, cab: .6 }), P('Driller', 'driller', ['M5', -7, 6], { flare: 1 }), P('Derrickhand', 'derrick', ['M5', 7, -6], { hurt: 1 }), P('Welder', 'welder', ['M4', -4, -9]), P('Rigger', 'deckhand', ['M3n', 15, -3], { hurt: 1 }), P('Fitter', 'stoker', ['M3s', -15, -3], { dangle: .5 }), P('Electrician', 'sparky', ['M2e', -5.5, -10], { hurt: 1 }), P('Operator', 'engineer', ['M1', 0, -5]), P('Painter', 'painter', ['M1', 18, 5], { dangle: .7 }),
  P('Roughneck', 'roughneck', ['W1', 0, 8]), P('Mechanic', 'oiler', ['W3', 6, 6]), P('Diver', 'diver', ['W2', 9, 11], { hurt: 1 }), P('Well tester', 'tester', ['F1', 8, -4.5])] };

// Twelve of the twenty are on shift, different ones each time: some from the quarters, some from the middle, some from the wells and the flare. A test can have them all, or name them
const AREA = c => /^[HQ]/.test(c.rig[0]) ? 0 : /^[WF]/.test(c.rig[0]) ? 2 : 1, SHIFT = [4, 5, 3];
function crew(o) { const all = MISSIONS.rig.cast; if (o.demo || o.everyone) return all; const got = new Set(); SHIFT.forEach((n, k) => { const l = all.filter(c => AREA(c) === k); while (n-- > 0 && l.length) got.add(l.splice(Dice.roll() * l.length | 0, 1)[0]); }); for (const c of all) if (got.size < 12) got.add(c); return all.filter(c => got.has(c)); }

// ---------- One floor ----------
class Mod extends Ship {
  constructor(p, bay) {
    super({ kind: 'mod', x: p.x, z: p.z, half: p.half, hw: p.hw, free: p.y, deep: SLAB, taper: 0, house: null, ramp: null, solid: p.solid.slice(), pipes: null, rails: false, side: 1 });
    this.id = p.id; this.bay = bay; this.rig = true; this.rise = p.rise || 0; this.bridge = p.bridge; this.helipad = p.pad; this.hang = p.hang; this.yaw = p.yaw || 0; this.at = V(p.x, p.y, p.z); this.land = p.land || 0; this.stair = p.stair; this.ex = Math.max(p.hw, ...p.solid.flatMap(b => [-b.x0, b.x1])); this.ez = Math.max(p.half, ...p.solid.flatMap(b => [-b.z0, b.z1])); this.span = this.ex + this.ez; this.hq = Q().setFromAxisAngle(UP, this.yaw); this.slab = box(-p.hw, p.hw, -SLAB, 0, -p.half, p.half, { slab: 1 }); if (p.rise || p.bridge) this.slab = null; this.thick = p.rise || p.bridge ? .5 : SLAB;
    this.tall = Math.max(this.rise + 2.5, ...p.solid.map(b => b.y1 + 1), 3); this.nx = Math.max(1, Math.round(p.hw * 2 / FC)); this.nz = Math.max(1, Math.round(p.half * 2 / FC)); const n = this.nx * this.nz; this.f = new Float32Array(n); this.wet_ = new Float32Array(n); this.char = new Float32Array(n); this.hole = new Uint8Array(n); this.fuel = new Float32Array(n); this.holes = 0;
    bay.mods.push(this); this.pos.copy(this.at); this.q.copy(this.hq); this.pp.copy(this.pos); this.pq.copy(this.q); this.done();
  }
  width(z) { return Math.abs(z) <= this.half ? this.hw : 0; }
  stairs(x, z, over) { if (!this.stair || !this.rise) return null; const F = this.fl_ || (this.fl_ = { ax: 0, az: 1, ox: 0, oy: 0, N: 42, rh: 1.1, rails: (s, e) => this.railed(s, e - this.half + this.land) }); F.oz = this.land - this.half; F.run = (this.half - this.land) * 2; F.rise = this.rise; F.hw = this.hw; F.rail = this.hw - .08; return Rescue.flightOf.on(F, x, z, over) ? F : null; }
  slope(x, z) { return this.rise ? clamp((z + this.half - this.land) / (this.half * 2 - this.land * 2), 0, 1) * this.rise : 0; }
  level(x, z) { return this.slope(x, z); }
  cell(x, z) { return clamp(Math.floor((z + this.half) / (this.half * 2) * this.nz), 0, this.nz - 1) * this.nx + clamp(Math.floor((x + this.hw) / (this.hw * 2) * this.nx), 0, this.nx - 1); }
  mid(c, o) { const x = (c % this.nx + .5) / this.nx * this.hw * 2 - this.hw, z = ((c / this.nx | 0) + .5) / this.nz * this.half * 2 - this.half; return o.set(x, this.slope(x, z), z); }
  heat(x, z) { return Math.abs(x) > this.hw || Math.abs(z) > this.half ? 0 : this.f[this.cell(x, z)]; }
  floor(x, y, z) {
    if (Math.abs(z) > this.half || Math.abs(x) > this.hw || this.n.y < .35) return -99; const h = this.slope(x, z); let f = y > h - .9 && !(this.holes && this.hole[this.cell(x, z)]) ? h : -99; for (const b of this.solid) if (b.y1 > f && y > b.y1 - .9 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) f = b.y1; return f;
  }
  move(t, sea, still, s) { // carried by its bay
    this.pp.copy(this.pos); this.pq.copy(this.q); const b = this.bay, B = this.body; if (b.still && this.settled && !B && !this.gone) return; /* once it has gone it is part of a block, or in pieces: see collapse.js */ if (this.gone) this.pos.y = -300; else if (B) { this.q.copy(B.q).multiply(this.hq); this.pos.copy(this.at).sub(B.c0).applyQuaternion(B.q).add(B.pos); } else { b.pose(this.at, this.pos); this.q.copy(b.q); if (this.slew) this.q.multiply(qa.setFromAxisAngle(UP, this.slew)); this.q.multiply(this.hq); }
    this.v.copy(this.pos).sub(this.pp).divideScalar(DT); qa.copy(this.pq).conjugate().premultiply(this.q); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); this.w.set(qa.x, qa.y, qa.z).multiplyScalar(2 / DT); if (this.gone) { this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.pp.copy(this.pos); } this.k = b.lean; this.quake = b.quake; this.settled = b.still && !B; this.done(); if (this.settled || this.gone) { this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.pp.copy(this.pos); this.pq.copy(this.q); }
  }
  holds(p) { const l = this.local(p, m5); return Math.abs(l.x) < this.ex + 2.6 && Math.abs(l.z) < this.ez + 2.6 && l.y > -4 && l.y < this.tall + 2; } // near enough to touch
  close(p, r = 3) { const o = super.close(p, r); if (r > 8 && this.slab) o.push(this.slab); return o; }
  // Which edges have a rail, in one metre lengths: +x, -x, +z, -z
  fenced(p) { const l = this.local(p, m5), o = [[l.x - this.hw, 0], [-l.x - this.hw, 1], [l.z - this.half, 2], [-l.z - this.half, 3]].sort((a, b) => b[0] - a[0])[0]; if (o[0] <= 0) return false; const a = o[1] < 2 ? l.z + this.half : l.x + this.hw; return this.fence(o[1], a - .45) || this.fence(o[1], a + .45); } // is there a rail between here and a point outside?
  fence(k, a) { const r = this.edge_ && this.edge_[k]; return !!r && !!r[clamp(Math.floor(a), 0, r.length - 1)]; }
  railed(x, z) { return this.fence(x > 0 ? 0 : 1, z + this.half); }
  edge(l) { if (this.rise && l.y - this.slope(l.x, l.z) > 1.6) return null; const o = [[this.hw - l.x, 0, z => l.z + this.half, 1, 0], [this.hw + l.x, 1, 0, -1, 0], [this.half - l.z, 2, 0, 0, 1], [this.half + l.z, 3, 0, 0, -1]].sort((a, b) => a[0] - b[0])[0]; if (o[0] > 1.6 || !this.fence(o[1], (o[1] < 2 ? l.z + this.half : l.x + this.hw))) return null; l.nx = o[3]; l.nz = o[4]; return l; }
  out(p, r, n, body, near) {
    this.hitBy = null; const ax = Math.abs(p.x), az = Math.abs(p.z);
    for (const b of near) { if (b.slab || p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.y1 + r - p.y, dn = b.y0 > 0 ? p.y - b.y0 + r : 99, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, m = Math.min(up, dn, a, c, d, e);
      if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); return m; }
    if (ax > this.hw || az > this.half) return 0; const h = this.slope(p.x, p.z), y = p.y - h; if (y > 1.1 || y < -this.thick - r) return 0;
    if (body && y > .1 && y < 1.05) { const g = .3 + r; for (const [d, k, a, x, z] of [[this.hw - p.x, 0, p.z + this.half, -1, 0], [this.hw + p.x, 1, p.z + this.half, 1, 0], [this.half - p.z, 2, p.x + this.hw, 0, -1], [this.half + p.z, 3, p.x + this.hw, 0, 1]]) if (d < g && d > .1 && this.fence(k, a)) { n.set(x, 0, z); return g - d; } }
    if (y >= r || (this.holes && this.hole[this.cell(p.x, p.z)])) return 0; if (body === undefined && y < 0) { const ex = this.hw - ax, ez = this.half - az, e = Math.min(ex, ez); if (e < Math.min(-y, y + this.thick)) { ex < ez ? n.set(p.x < 0 ? -1 : 1, 0, 0) : n.set(0, 0, p.z < 0 ? -1 : 1); return e + r; } } /* a wire over the edge of a floor goes round the edge */ if (y > -this.thick * .55) { n.set(0, 1, 0); return r - y; } n.set(0, -1, 0); return y + this.thick + r;
  }
  // Where a rope can come down for someone here: the nearest pick-up point on foot, in this floor's own metres
  open(l, o) { const w = this.world(l.x, l.y, l.z, m1), s = this.set.spot(w, this); return s ? this.local(s, o) : o.copy(l); }
  covered(l) { return this.set.roofed(this.world(l.x, l.y, l.z, m1), this); }
  route(a, b, o) { const w = this.set.way(this.world(a.x, a.y, a.z, V()), this.world(b.x, b.y, b.z, V()), {}); return w ? this.local(w.next, o) : o.copy(b); }
  lee() { return false; }
  boarding() {} slide() {} shudder() {}
}
// ---------- A bay: everything that stands or falls together ----------
const WARN = 30;
class Bay {
  constructor(id, d) { Object.assign(this, { id, mods: [], hp: 1, lean: 0, jx: 0, jv: 0, quake: 0, still: false, fell: false, gone: false, drop: 0, turn: 0, next: 0, burn: 0, ...d }); this.q = Q(); this.piv = V(); this.axis = V(1, 0, 0); this.o = V(); }
  settle() { const n = this.mods.length; for (const m of this.mods) this.piv.add(m3.set(m.at.x / n, 0, m.at.z / n)); this.piv.y = this.foot || 4; const o = this.out || [rnd(this.life) - .5, rnd(this.life + 1) - .5], l = Math.hypot(...o); this.o.set(o[0] / l, 0, o[1] / l); this.axis.set(this.o.z, 0, -this.o.x); }
  pose(p, o) { return o.copy(p).sub(this.piv).applyQuaternion(this.q).add(this.piv).addScaledVector(this.o, this.jx).setY(o.y - this.drop); }
  shake(s, g) { this.jv += (Dice.roll() < .5 ? -1 : 1) * g * .8; this.quake = Math.max(this.quake, g); const m = this.mods[0]; s.emit('lurch', m.world(0, 0, 0, m3), g); }
  step(s, t, rig) {
    if (this.gone) return; const before = this.lean + this.turn + this.drop;
    if (!this.fell) {
      const end = Math.max(0, t - rig.T) / 70, held = this.link && this.link.some(k => rig.bays[k].fell || rig.bays[k].lean > .75), rate = this.fixed ? 1 : .3 + 1.25 * Math.min(1, this.burn * 2.1) + end; this.hp -= DT / (this.life * rig.last) * rate; if (held) this.hp = Math.min(this.hp, .2) - DT / 14; if (this.hurry) this.hp -= DT * .1 / this.hurry; if (this.hp < .22 && this.leanT === undefined) this.leanT = t; const slow = held || this.severed || this.leanT === undefined ? 1 : clamp((t - this.leanT) / WARN, 0, 1); /* however fast it is going, it groans and leans for half a minute first. Only a catwalk whose tower has gone, or one cut through by falling steel, goes sooner */
      this.lean = Math.min(clamp((.22 - this.hp) / .22, 0, 1), slow); const u = clamp(this.lean + Math.sin(this.lean * 18.85) * .045, 0, 1), e = u * u; /* it gives, stops as if it might hold, and gives again */ this.turn = e * (this.link ? .03 : .075); this.drop = e * .45;
      if (this.lean > 0 && t > this.next) { this.next = t + (9 - 6 * this.lean) * (.6 + Dice.roll() * .7); this.shake(s, .35 + this.lean * .6); } if (this.lean > .05 && t > (this.popT || 0)) { this.popT = t + (2.6 - 2.2 * this.lean) * (.3 + Dice.roll()); const m = this.mods[Dice.roll() * this.mods.length | 0], a = Dice.roll() < .5 ? -1 : 1, c = Dice.roll() < .5 ? -1 : 1; s.emit('rivet', m.world(a * m.hw, m.slope(0, c * m.half) - .8, c * m.half, m3), this.lean); } /* rivets */ if (this.hp <= 0 && slow >= 1) { this.fell = true; s.emit('collapse', this.mods[0].world(0, 0, 0, m3), this.link ? .5 : 1); rig.fall.topple(this); }
    } else { this.quake = 1; this.still = false; if (this.mods.every(m => m.parts.every(p => p.sunk))) this.gone = true; return; }
    this.jv += (-this.jx * 52 - this.jv * 2) * DT; this.jx += this.jv * DT; this.quake *= 1 - DT * .8; if (Math.abs(this.jx) < .0004 && Math.abs(this.jv) < .002) this.jx = this.jv = 0;
    this.still = this.lean + this.turn + this.drop === before && !this.jx && !this.jv; if (!this.still) this.q.setFromAxisAngle(this.axis, this.turn);
  }
}
// ---------- The whole rig ----------
class Rig {
  constructor(s) {
    this.s = s; this.pos = V(0, 0, -30); this.half = 90; this.gone = false; const w = s.weather; this.last = { squall: 1, storm: .8, monster: .7 }[w]; this.T = 640 * this.last; this.rate = { squall: .0062, storm: .009, monster: .012 }[w]; this.t = 0; this.blast = 24; this.leaks = [];
    this.bays = {}; { const n = lives(); for (const k in BAYS) this.bays[k] = new Bay(k, { ...BAYS[k], life: n[k] }); } this.by = {}; this.mods = PLAN.map(p => { const m = new Mod(p, this.bays[p.bay]); m.set = this; return this.by[p.id] = m; }); for (const k in this.bays) this.bays[k].settle();
    this.fall = new Rescue.Fall(this); this.fences(); this.grid(); this.lay(); if (Rescue.Pour) this.pour = new Rescue.Pour(this);
    for (const [id, x, z] of START) this.light(this.by[id], x, z, .75); for (const [id, x, z] of LEAKS) { const m = this.by[id], c = m.cell(x, z); this.leaks.push([m, c]); m.fuel[c] = 1; m.f[c] = .8; m.leak = m.leak || new Set(); m.leak.add(c); }
    for (let i = 0; i < 240; i++) this.burn(.1); this.heatmap(); // it has been burning for a while when the call comes
  }
  // A floor torn out of its section gets a section of its own
  lone(was, m) { const b = new Bay('x' + m.id, { life: was.life, out: [was.o.x, was.o.z], link: ['mn'] }); b.mods.push(m); b.settle(); b.hp = 0; b.q.copy(was.q); return this.bays[b.id] = b; }
  // Where a square of deck is now, though the floor it was part of has broken up. Nothing if it lies on the sea bed
  cellAt(a, o) { if (!a.m.gone) return a.m.world(...a.m.mid(a.c, m4).toArray(), o); const p = a.p; return p.off && !p.sunk ? p.where(a.w, o) : null; }
  light(m, x, z, k) { const c = m.cell(x, z); m.f[c] = Math.max(m.f[c], k); }
  // Rails go wherever there is no other floor to step onto
  fences() {
    for (const m of this.mods) m.edge_ = [[1, 0, m.half * 2], [-1, 0, m.half * 2], [0, 1, m.hw * 2], [0, -1, m.hw * 2]].map(([x, z, n]) => Array.from({ length: Math.ceil(n) }, (_, i) => {
      const a = Math.min(i + .5, n - .3), lx = x ? x * (m.hw + .5) : a - m.hw, lz = z ? z * (m.half + .5) : a - m.half, h = m.slope(lx, clamp(lz, -m.half, m.half)), p = m.world(lx, h, lz, m2); return this.mods.some(o => { if (o === m) return false; const l = o.local(p, m3), f = o.floor(l.x, l.y + .85, l.z); return f > -50 && Math.abs(f - l.y) < .42; }) ? 0 : 1; }));
  }
  // ---- Getting about: a grid over every floor, joined up wherever two floors meet ----
  grid() {
    const C = this.cells = []; for (const m of this.mods) { m.gx = Math.max(1, Math.round(m.hw * 2 / S)); m.gz = Math.max(2, Math.round(m.half * 2 / S)); m.g0 = C.length; for (let j = 0; j < m.gz; j++) for (let i = 0; i < m.gx; i++) { const x = (i + .5) / m.gx * m.hw * 2 - m.hw, z = (j + .5) / m.gz * m.half * 2 - m.half; C.push({ m, x, z, y: m.slope(x, z), i, j, nb: [], far: null, c: m.cell(x, z) }); } }
    const N = C.length; this.shut = new Uint8Array(N); this.block = new Uint8Array(N); /* squares with wreckage lying on them */ this.hot = new Uint8Array(N); this.prev = new Int32Array(N); this.q = new Int32Array(N); this.w = C.map(c => c.m.world(c.x, c.y, c.z, V()));
    C.forEach((c, k) => { const m = c.m, p = this.w[k]; if (m.solid.some(b => b.y0 < 2 && c.x > b.x0 - .55 && c.x < b.x1 + .55 && c.z > b.z0 - .55 && c.z < b.z1 + .55)) this.shut[k] = 1; else for (const o of this.mods) if (o !== m && o.rise) { const l = o.local(p, m2), h = o.slope(l.x, l.z); if (Math.abs(l.x) < o.hw + .3 && Math.abs(l.z) < o.half && h - l.y > .55 && h - l.y < 2.3) this.shut[k] = 1; } }); // not into the underside of a stair
    C.forEach((c, k) => { if (this.shut[k]) return; const m = c.m, at = (i, j) => i < 0 || j < 0 || i >= m.gx || j >= m.gz ? -1 : m.g0 + j * m.gx + i; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = at(c.i + a, c.j + b); if (o >= 0 && !this.shut[o]) c.nb.push(o); } for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = at(c.i + a, c.j + b), u = at(c.i + a, c.j), v = at(c.i, c.j + b); if (o >= 0 && !this.shut[o] && !this.shut[u] && !this.shut[v]) c.nb.push(o); } });
    const edge = C.map((c, k) => k).filter(k => { const c = C[k]; return !this.shut[k] && (c.i < 1 || c.j < 1 || c.i >= c.m.gx - 1 || c.j >= c.m.gz - 1 || c.m.rise); });
    for (const a of edge) for (let b = 0; b < C.length; b++) if (C[b].m !== C[a].m && !this.shut[b]) { const p = this.w[a], q = this.w[b]; if (Math.abs(p.y - q.y) < .6 && Math.hypot(p.x - q.x, p.z - q.z) < 2.25 && !C[a].m.fenced(q) && !C[b].m.fenced(p)) { if (!C[a].nb.includes(b)) C[a].nb.push(b); if (!C[b].nb.includes(a)) C[b].nb.push(a); } }
    this.links = []; C.forEach((c, k) => { for (const b of c.nb) if (C[b].m.bay !== c.m.bay && k < b) this.links.push([k, b, true]); }); this.cut = new Set();
    // Pick-up points: nothing overhead, and room to swing
    this.spots = []; for (const m of this.mods) { if (m.rise || m.bridge) continue; const l = []; for (let k = m.g0; k < m.g0 + m.gx * m.gz; k++) { const c = C[k]; if (this.shut[k] || Math.abs(c.x) > m.hw - 2.6 || Math.abs(c.z) > m.half - 2.6 || this.roofed(this.w[k], m, 5.5) || m.solid.some(b => c.x > b.x0 - 2.7 && c.x < b.x1 + 2.7 && c.z > b.z0 - 2.7 && c.z < b.z1 + 2.7) || m.solid.some(b => b.y1 > 6 && c.x > b.x0 - 8.5 && c.x < b.x1 + 8.5 && c.z > b.z0 - 8.5 && c.z < b.z1 + 8.5) || this.mods.some(o => o.rise && Math.hypot(...((p) => [Math.max(0, Math.abs(p.x) - o.hw), Math.max(0, Math.abs(p.z) - o.half)])(o.local(this.w[k], m2))) < 2)) continue; if (!l.some(q => Math.hypot(C[q].x - c.x, C[q].z - c.z) < 11)) l.push(k); } this.spots.push(...l); } this.isSpot = new Uint8Array(N); for (const k of this.spots) this.isSpot[k] = 1;
  }
  // Is there something above this point, within r of it?
  // Steel overhead of any kind, for whoever picks a place to hover or to be lifted from: a floor, the boom, the derrick, the flare, wreckage
  // Has this section started to go? What stands on a section that has, and a catwalk made fast to one, goes with it
  going(b, k = .2) { if (b.fell || b.lean > k) return true; const B = this.bays; if (b.on && B[b.on] && (B[b.on].fell || B[b.on].lean > k)) return true; return !!b.link && b.link.some(i => B[i] && (B[i].fell || B[i].lean > k)); }
  // Is the floor of a section that is going over this spot, within a few floors? Whoever is under it when it comes down is under it for good
  beneath(p, k = .2, up = 22) { for (const m of this.mods) { if (m.gone || m.bay.fell || m.pos.y < p.y + .5 || m.pos.y > p.y + up || !this.going(m.bay, k)) continue; const l = m.local(p, m1); if (Math.abs(l.x) < m.hw + .5 && Math.abs(l.z) < m.half + .5) return true; } return false; }
  // Somebody in the water beside a tower that has started to go: where to swim to, well out and not on the side it is falling to
  swimOff(p) { let ux = 0, uz = 0, any = false, run = false; for (const k in this.bays) { const b = this.bays[k]; if (!b.piles || b.fell) continue; const lean = b.lean > .2, c = lean ? b.piv : b.mods[0].pos, x = p.x - c.x, z = p.z - c.z, n = Math.hypot(x, z), far = lean ? 62 : 46; if (n > far) continue; any = true; if (lean) run = true; const e = (far - n) / far, w = e * e * (lean ? 3 : .2) + .02; /* the nearest one by far: between two that are going, away from the one overhead */ ux += (x / (n || 1) - (lean ? b.o.x * .8 : 0)) * w; uz += (z / (n || 1) - (lean ? b.o.z * .8 : 0)) * w; } if (!any) return null; const l = Math.hypot(ux, uz) || 1, o = V(p.x + ux / l * 30, 0, p.z + uz / l * 30); o.run = run; return o; } /* somebody in the water gets away from the towers while they stand, and from the side one is going over to once it leans: what comes down lands within its own height */
  under(p, r = 9) { return this.roofed(p, null, r) || this.top(p, r, true) > Math.max(p.y, 0) + 10; }
  roofed(p, m, r = 1.2) { for (const o of this.mods) { if (o === m || o.gone) continue; const l = o.local(p, m4); if (l.y < -2.5 && Math.abs(l.x) < o.hw + r && Math.abs(l.z) < o.half + r) return true; } if (this.fall && this.fall.over_(p.x, p.z, r, p.y + 2.5)) return true; const l = m && m.local(p, m4); return !!l && m.solid.some(b => b.y0 > 2 && l.x > b.x0 - r && l.x < b.x1 + r && l.z > b.z0 - r && l.z < b.z1 + r); }
  live(k) { const m = this.cells[k].m; return !m.bay.fell && !this.shut[k] && !this.block[k] && !(m.holes && m.hole[this.cells[k].c]); }
  near(p, m) { // the open cell someone at p is standing in, or next to
    if (!m || !m.rig) { let b = null, bd = 1e9; for (const o of this.mods) { if (o.bay.fell) continue; const l = o.local(p, m4), y = Math.abs(l.y - o.slope(l.x, l.z)), d = Math.max(0, Math.abs(l.x) - o.hw) + Math.max(0, Math.abs(l.z) - o.half) + y; if (d < bd) { bd = d; b = o; } } m = b; if (!m || bd > 6) return -1; }
    const l = m.local(p, m4), i = clamp(Math.floor((l.x + m.hw) / (m.hw * 2) * m.gx), 0, m.gx - 1), j = clamp(Math.floor((l.z + m.half) / (m.half * 2) * m.gz), 0, m.gz - 1); let b = -1, bd = 99; for (let q = -3; q <= 3; q++) for (let r = -3; r <= 3; r++) { const x = i + r, z = j + q; if (x < 0 || z < 0 || x >= m.gx || z >= m.gz) continue; const k = m.g0 + z * m.gx + x, d = r * r + q * q; if (d < bd && this.live(k)) { bd = d; b = k; } } return b;
  }
  passes(a, b) { return !this.cut.size || !this.cut.has(a < b ? a * 1e5 + b : b * 1e5 + a); }
  // Spreads out from cell a until test(k) says stop. Returns that cell, or -1. Then trail() reads the way there.
  flood(a, test, fire, sound = null) {
    const { cells: C, prev, q, hot } = this; prev.fill(-1); prev[a] = a; q[0] = a; let h = 0, t = 1; while (h < t) { const k = q[h++]; if (test(k)) return k; for (const n of C[k].nb) { if (prev[n] >= 0 || !(sound ? sound[n] : this.live(n)) || (fire && hot[n] && !hot[k]) || !this.passes(k, n)) continue; prev[n] = k; q[t++] = n; } } this.seen = t; return -1;
  }
  trail(k) { const l = [k]; while (this.prev[k] !== k) l.push(k = this.prev[k]); return l.reverse(); }
  // The way from one place to another: the next point to walk to, how far it is, and the first fire in the way. Goes round fire if it can.
  way(p, q, { from = null, to = null, fire = true } = {}) {
    const a = this.near(p, from), b = this.near(q, to); if (a < 0 || b < 0) return null; let e = fire ? this.flood(a, k => k === b, true) : -1, clear = e >= 0; if (e < 0) e = this.flood(a, k => k === b, false); if (e < 0) return null; const l = this.trail(e); return this.lead(l, clear, q);
  }
  lead(l, clear, q) {
    let at = -1; for (let i = 0; i < l.length; i++) if (this.hot[l[i]]) { at = i; break; } const C = this.cells; let n = Math.min(1, l.length - 1); // cut corners while the straight line stays clear
    for (let i = 2; i < Math.min(l.length, 9); i++) { if (at >= 0 && i >= at) break; const a = C[l[0]], b = C[l[i]]; if (a.m !== b.m) { if (C[l[1]].m === b.m && i < 3 && !b.m.rise) n = i; /* onto a stair by its first step, never straight at the second from beside it */ break; } let ok = true; const st = Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j)) * 2; for (let s = 1; ok && s < st; s++) { const k = a.m.g0 + Math.round(a.j + (b.j - a.j) * s / st) * a.m.gx + Math.round(a.i + (b.i - a.i) * s / st); if (!this.live(k) || (clear && this.hot[k])) ok = false; } if (!ok) break; n = i; }
    const c = C[l[n]], next = c.m.world(c.x, c.y, c.z, V()); if (l.length < 3 && q) next.copy(q); return { next, far: l.length * S, block: at >= 0 ? l[at] : -1, at: at * S, clear, l };
  }
  // Several people ask about the same place, so the answer is kept until the heat map is next drawn. It is worked out from what was so when that was drawn, and not from the moment of asking:
  // only the host runs the AI, and its questions must not change the answer anyone else gets
  spot(p, m) {
    const a = this.near(p, m); if (a < 0) return null; const M = this.memo || (this.memo = new Map()), h = M.get(a), at = e => { const c = e >= 0 && this.cells[e]; return c ? c.m.world(c.x, c.y, c.z, V()) : null; }; if (h !== undefined) return at(h); const ok = k => this.fit[k]; let e = this.flood(a, ok, true, this.sound); if (e < 0) e = this.flood(a, ok, false, this.sound); M.set(a, e); return at(e);
  }
  // ---- Fire: a grid of three metre squares on every floor. It climbs, spreads with the wind, dies when wet and comes back where something is leaking ----
  lay() {
    let n = 0; const all = this.fire = []; for (const m of this.mods) { m.f0 = all.length; for (let c = 0; c < m.f.length; c++) { const p = m.mid(c, V()), w = m.world(p.x, p.y, p.z, V()); m.fuel[c] = (m.bridge ? .5 : m.rise ? .42 : m.helipad ? .55 : .62) + rnd(n++) * .3; all.push({ m, c, w, nb: [], up: [], p: this.fall.bit(m, p.x, p.z) }); } }
    for (const c of MISSIONS.rig.cast) for (const a of all) if (a.m.id === c.rig[0]) { const p = a.m.mid(a.c, m3); if (Math.hypot(p.x - c.rig[1], p.z - c.rig[2]) < 5) a.m.fuel[a.c] *= .4; } // they have found the barest bit of deck
    for (const a of all) for (const b of all) { if (a === b) continue; const x = b.w.x - a.w.x, z = b.w.z - a.w.z, y = b.w.y - a.w.y, d = Math.hypot(x, z); if (d < (a.m === b.m ? 3.3 : 3.6) && Math.abs(y) < 3) a.nb.push([b, x / (d || 1), z / (d || 1)]); else if (y > 4 && y < 11 && d < 2.2) a.up.push(b); }
  }
  burn(dt) {
    const wx = this.s.meanWind, wl = Math.hypot(wx.x, wx.z) || 1; let lit = 0; for (const a of this.fire) if (a.m.f[a.c] > .1) lit++; const R = this.rate * clamp(1.3 - lit / this.fire.length * 2.6, .06, 1); for (const a of this.fire) {
      const { m, c } = a; if (m.hole[c]) { m.f[c] = 0; continue; } if (m.bay.fell) { this.quench(a, dt); continue; } if (m.wet_[c] > 0) m.wet_[c] = Math.max(0, m.wet_[c] - dt / 30); let f = m.f[c]; const wet = m.wet_[c], leak = m.leak && m.leak.has(c);
      if (f <= .02) { if (leak && wet < .12) f = .16; else if (f) f = 0; if (!f) continue; } const top = m.fuel[c] * (1 - .75 * Math.max(0, m.char[c] - .85) * (leak ? 0 : 1)); f += wet > .25 ? -dt * .35 : (top - f) * dt * .22; if (top < .12 && !leak) f -= dt * .05; m.f[c] = f = clamp(f, 0, 1); m.char[c] = Math.min(1.6, m.char[c] + f * dt / 150);
      if (f > .32) { for (const [b, x, z] of a.nb) if (b.m.f[b.c] < .05 && b.m.wet_[b.c] < .1 && b.m.char[b.c] < 1.1 && !b.m.bay.fell && Dice.roll() < dt * R * f * b.m.fuel[b.c] * 1.6 * (1 + .7 * (x * wx.x + z * wx.z) / wl)) b.m.f[b.c] = .09; for (const b of a.up) if (b.m.f[b.c] < .05 && b.m.wet_[b.c] < .1 && !b.m.bay.fell && Dice.roll() < dt * R * f * .3) b.m.f[b.c] = .09; }
      if (m.char[c] > 1.05 && !m.rise && !m.bridge && !m.hole[c] && Dice.roll() < dt * .02 && this.mayDrop(m, c)) this.dropPanel(m, c);
    }
  }
  // Falling, and afloat, it goes on burning until the sea gets to it
  quench(a, dt) { const { m, c } = a, f = m.f[c]; if (!f) return; const p = this.cellAt(a, m1); if (!p) { m.f[c] = 0; return; } const h = p.y < 9 + this.s.sea.amp ? this.s.sea.at(p.x, p.z, this.s.t, W).h : -99; if (p.y < h + .15) { if (f > .25 && this.s.events.length < 80) this.s.emit('steam', p.setY(h), f); m.f[c] = 0; } else { m.f[c] = Math.max(0, f - dt * .008); m.char[c] = Math.min(1.6, m.char[c] + f * dt / 150); } }
  mayDrop(m, c) { const x = c % m.nx, z = c / m.nx | 0; if (x < 1 || z < 1 || x > m.nx - 2 || z > m.nz - 2 || m.holes > m.f.length * .1) return false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (m.hole[(z + j) * m.nx + x + i]) return false; const p = m.mid(c, m3); return !m.solid.some(b => p.x > b.x0 - 2.4 && p.x < b.x1 + 2.4 && p.z > b.z0 - 2.4 && p.z < b.z1 + 2.4) && !this.mods.some(o => { if (!o.rise) return false; const w = m.world(p.x, 0, p.z, m4), l = o.local(w, m4); return Math.abs(l.x) < o.hw + 3 && Math.abs(l.z) < o.half + 3; }); }
  dropPanel(m, c) { m.hole[c] = 1; m.holes++; m.f[c] = 0; const p = m.mid(c, m3); m.fresh = true; this.s.emit('panel', m.world(p.x, p.y, p.z, m3), 1); this.s.scrap.push({ p: m3.clone(), v: V(0, -1, 0), a: 0, w: V(rnd(c) - .5, 0, rnd(c + 1) - .5), s: 1.4, t: 0 }); }
  heatmap() { const C = this.cells, N = C.length; if (!this.fit) { this.fit = new Uint8Array(N); this.sound = new Uint8Array(N); } this.memo?.clear(); this.fall.lying(); for (let k = 0; k < N; k++) { this.hot[k] = C[k].m.f[C[k].c] > .2 ? 1 : 0; this.sound[k] = this.live(k) ? 1 : 0; this.fit[k] = this.isSpot[k] && !this.hot[k] && C[k].m.bay.lean < .8 ? 1 : 0; } for (const k in this.bays) { const b = this.bays[k]; let n = 0, f = 0; for (const m of b.mods) { n += m.f.length; for (const v of m.f) f += v; } b.burn = f / n; }
    this.cut.clear(); for (const [a, b] of this.links) { const A = C[a], B = C[b]; if (A.m.bay.fell || B.m.bay.fell || A.m.world(A.x, A.y, A.z, m1).distanceTo(B.m.world(B.x, B.y, B.z, m2)) > 2.9) this.cut.add(a * 1e5 + b); } }
  wetAt(p, r, k) { let n = 0; for (const m of this.mods) { if (m.gone || !m.holds(p)) continue; const l = m.local(p, V()); if (Math.abs(l.y - m.slope(l.x, l.z)) > 3.4) continue; const X = m.hw * 2 / m.nx, Z = m.half * 2 / m.nz, i0 = Math.floor((l.x - r + m.hw) / X), i1 = Math.floor((l.x + r + m.hw) / X), j0 = Math.floor((l.z - r + m.half) / Z), j1 = Math.floor((l.z + r + m.half) / Z); for (let j = Math.max(0, j0); j <= Math.min(m.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(m.nx - 1, i1); i++) { const c = j * m.nx + i, q = m.mid(c, m3), d = Math.hypot(q.x - l.x, q.z - l.z), g = clamp(1.25 - d / r, 0, 1) * k; if (!g) continue; if (m.f[c] > .1) n += g; m.f[c] = Math.max(0, m.f[c] - g * .06); m.wet_[c] = Math.min(1, m.wet_[c] + g * .075); } } return n; }
  // Is this point inside steel? Used by the water and the pilot's aim
  solidAt(p) { for (const m of this.mods) { if (m.gone || Math.abs(p.x - m.pos.x) > m.span || Math.abs(p.z - m.pos.z) > m.span || p.y < m.pos.y - 8 || p.y > m.pos.y + m.tall + 6) continue; const l = m.local(p, m5); if (Math.abs(l.x) > m.ex || Math.abs(l.z) > m.ez) continue; const y = l.y - m.slope(l.x, l.z); if (Math.abs(l.x) < m.hw && Math.abs(l.z) < m.half && y < .15 && y > -m.thick && !(m.holes && m.hole[m.cell(l.x, l.z)])) return m; for (const b of m.solid) if (!b.open && l.x > b.x0 && l.x < b.x1 && l.y > b.y0 && l.y < b.y1 && l.z > b.z0 && l.z < b.z1) return m; } return null; }
  // Room for a helicopter to hover here
  space(c) { if (c.y < 12) return false; for (const m of this.mods) { if (m.gone || Math.abs(c.x - m.pos.x) > m.span + 9 || Math.abs(c.z - m.pos.z) > m.span + 9) continue; const l = m.local(c, m5), hit = (x0, x1, z0, z1, y0, y1) => l.y > y0 - 6 && l.y < y1 + 4.6 && Math.hypot(l.x - clamp(l.x, x0, x1), l.z - clamp(l.z, z0, z1)) < 7.5; if (hit(-m.hw, m.hw, -m.half, m.half, -1, m.rise)) return false; for (const b of m.solid) if (hit(b.x0, b.x1, b.z0, b.z1, b.y0, b.y1)) return false; } return this.fall.over_(c.x, c.z, 7.5) < c.y - 4; }
  sees(a, b) { const n = Math.ceil(a.distanceTo(b) / 1.2); for (let i = 1; i < n; i++) { const p = m1.copy(a).lerp(b, i / n); if (p.distanceTo(b) < 3) break; if (this.solidAt(p)) return false; } return true; }
  // The nearest open water: the current carries people out from under the decks
  open(p) { const q = m2.set(p.x, 0, p.z).clone(); for (let r = 0; r < 60; r += 5) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; q.set(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r); if (!this.under(q, 9)) return q; } return q.set(p.x, 0, p.z); }
  // Rough, rising air over a fire: 0 to 1
  stir(h) { if (this.n % 10 && this.air_ !== undefined) return this.air_; let k = 0; for (const a of this.fire) { const f = a.m.f[a.c]; if (f < .1 || a.m.gone) continue; const y = h.y - a.w.y, d = Math.hypot(h.x - a.w.x, h.z - a.w.z); if (y > 0 && y < 24 && d < 9) k += f * (1 - d / 9) * (1 - y / 24); } return this.air_ = Math.min(.8, k / 5); }
  // The highest thing within reach of a helicopter here
  top(p, r = 10, standing = false) { let t = 0; for (const m of this.mods) { if (m.gone || standing && m.bay.fell || Math.abs(p.x - m.pos.x) > m.span + r || Math.abs(p.z - m.pos.z) > m.span + r) continue; const l = m.local(p, m5), far = (x0, x1, z0, z1) => Math.hypot(l.x - clamp(l.x, x0, x1), l.z - clamp(l.z, z0, z1)); if (far(-m.hw, m.hw, -m.half, m.half) < r) t = Math.max(t, m.pos.y + m.rise); for (const b of m.solid) if (far(b.x0, b.x1, b.z0, b.z1) < r) t = Math.max(t, m.pos.y + b.y1 + (b.flare ? 5 : 0)); } return standing ? t : Math.max(t, this.fall.over_(p.x, p.z, r)); } // standing: only what has not come down, and none of the wreckage, which a wave can lift well over a swimmer's head
  step(t) {
    const s = this.s; this.t = t; for (const k in this.bays) this.bays[k].step(s, t, this); this.fall.step(t); this.n = (this.n || 0) + 1; if (this.n % 6 === 0) this.burn(.1); if (this.n % 30 === 3) this.heatmap();
    if (t > this.blast) { this.blast = t + (17 + Dice.roll() * 20) * this.last; const l = this.fire.filter(a => a.m.f[a.c] > .55 && !a.m.rise && !a.m.bridge); if (l.length) { const a = l[Dice.roll() * l.length | 0]; this.boom(a.m, a.c, .6 + Dice.roll() * .5); } }
  }
  boom(m, c, k) {
    const s = this.s, p = m.mid(c, V()), w = m.world(p.x, p.y + 1, p.z, V()); s.emit('blast', w, k); m.bay.hp -= .02 * k; m.bay.shake(s, .5 * k); for (const a of this.fire) if (a.m === m && a.m.wet_[a.c] < .3 && a.w.distanceTo(w) < 5.5) a.m.f[a.c] = Math.max(a.m.f[a.c], .5);
    for (const d of s.dolls) { if (d.p.hL.w === 0 || d.state === 'lost') continue; const n = d.f.c.distanceTo(w); if (n < 8 * k && Math.abs(d.f.c.y - w.y) < 4) { const g = (1 - n / (8 * k)) * 5 + 1.5; s.knock(d, { x: (d.f.c.x - w.x) / (n + .1) * g, y: 1.6, z: (d.f.c.z - w.z) / (n + .1) * g }, 1); } } const h = s.heli, n = h.pos.distanceTo(w); if (n < 13) { h.v.addScaledVector(m3.copy(h.pos).sub(w).normalize(), 5 * (1 - n / 13)); s.damage(.05 * k, 'hit'); }
  }
}
// ---------- The supply ship: rides the swell, takes people off and fills the tank ----------
class Tender extends Ship {
  constructor(o) { super({ kind: 'tender', half: 36, hw: 9, deep: 9, taper: 20, house: { x: 7, z0: -20, z1: -7, h: 8, top: 18 }, ramp: null, calm: .45, solid: [box(-7, 7, -1, 8, -20, -7, { house: 1 }), box(-5, 5, 8, 11.5, -18, -10), box(-1.4, 1.4, 11.5, 18, -14, -11)], pipes: null, rails: false, pad: 13, ...o }); }
  move(t, sea, still) { this.jv = (this.jv || 0) + (-this.jx * 30 - (this.jv || 0) * 2) * DT; this.jx += this.jv * DT; this.quake *= 1 - DT; super.move(t, sea, still, null); }
}

// ---------- What the simulation gains ----------
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), extra = {
  // ---- The water cannon under the nose. It carries about half a minute of water ----
  hose(inp) {
    const j = inp.jet, h = this.heli; this.jetOn = !!(j && j.on && this.tank > 0 && !this.over); if (j && j.at) this.jetAt = (this.jetAt || V()).copy(j.at); if (j && j.on && !this.tank && !this.dryT) { this.dryT = 1; this.emit('dry', h.pos, 1); } if (!j || !j.on) this.dryT = 0;
    if (this.jetOn && this.jetAt) { this.tank = Math.max(0, this.tank - DT / 30); const p = h.point(NOZZLE, V()), T = this.jetAt, d = p.distanceTo(T), v = 37, t = d / v, u = V((T.x - p.x) / t, (T.y - p.y) / t + G * t / 2, (T.z - p.z) / t).addScaledVector(h.v, 0), n = .02 * v; this.jet.push({ x: p.x, y: p.y, z: p.z, vx: u.x + (Dice.roll() - .5) * n, vy: u.y + (Dice.roll() - .5) * n, vz: u.z + (Dice.roll() - .5) * n, t: 0, L: 3.4 }); h.v.addScaledVector(u, -.00045); }
    let n = 0; for (const q of this.jet) { q.t += DT; q.vy -= G * DT; const ox = q.x, oy = q.y, oz = q.z; q.x += q.vx * DT; q.y += q.vy * DT; q.z += q.vz * DT; if (q.t > 3.2) { q.off = true; continue; } if (q.t < .12) continue; if (!q.run && this.struck && this.struck(q, ox, oy, oz)) { q.off = true; continue; } const mid = m2.set((ox + q.x) / 2, (oy + q.y) / 2, (oz + q.z) / 2), m = this.rig.solidAt(mid) || this.rig.solidAt(m2.set(q.x, q.y, q.z)); if (m) { q.off = true; if (this.rig.pour) this.rig.pour.land(m, m2, q.L || 3, q.vx, q.vz); const g = q.run ? this.rig.wetAt(m2, 1.4, .12) : this.rig.wetAt(m2, 3.4, 1); n += g; if (Dice.roll() < (q.run ? .1 : .3) && this.events.length < 60) this.events.push({ type: 'spat', x: m2.x, y: m2.y, z: m2.z, s: q.run ? .5 : g ? 1.5 : 1, vx: q.vx, vy: q.vy, vz: q.vz }); } /* which way it was going, for the way it bursts */ else if (q.y < 9 && q.y < this.sea.at(q.x, q.z, this.t, W).h) { q.off = true; if (Dice.roll() < (q.run ? .06 : .3)) this.emit('splash', q, q.run ? .4 : 1.2); } }
    if (this.jet.some(q => q.off)) this.jet = this.jet.filter(q => !q.off); this.hiss = (this.hiss || 0) * .9 + n * .1; if (this.rig.pour) { this.rig.pour.step(this); for (const d of this.dolls) this.paddle(d); }
  },
  // What the middle of a picture is pointing at, from the camera at o looking along d. Water goes to the nearest flames if there are any close to that.
  sightFrom(o, d) {
    const h = this.heli, R = this.rig, p = V(), hit = V(); let got = false; for (let i = 8; i < 130; i += .9) { p.copy(o).addScaledVector(d, i); if (R.solidAt(p)) { got = true; break; } if (p.y < 1) break; } hit.copy(p); const nz = h.point(NOZZLE, V()), l = hit.distanceTo(nz); if (l > 58) hit.sub(nz).multiplyScalar(58 / l).add(nz);
    if (got) { let b = null, bd = 5.5; for (const a of R.fire) if (a.m.f[a.c] > .08 && !a.m.gone) { const q = a.m.mid(a.c, m3), w = a.m.world(q.x, q.y, q.z, m3), n = w.distanceTo(hit); if (n < bd) { bd = n; b = w.clone(); } } if (b) hit.lerp(b, .75); } return hit;
  },
  // ---- Wreckage afloat: something to hold on to, or to climb out on ----
  // The nearest edge of anything floating that a hand could take hold of
  flotsam(c, lv, reach = 1.3) { let best = null, bd = reach; for (const d of this.rig.fall.parts) { if (d.gone || !d.holds(c)) continue; const l = d.local(c, m4); for (const b of d.solid) { const x = clamp(l.x, b.x0, b.x1), y = clamp(l.y, b.y0, b.y1), z = clamp(l.z, b.z0, b.z1), e = Math.hypot(x - l.x, y - l.y, z - l.z); if (e < bd && d.world(x, y, z, m5).y > lv - .35) { bd = e; best = { v: d, p: V(x, y, z), wet: true }; } } } return best; },
  // A piece lying flat and low enough to pull yourself out on to
  ledgeOf() {
    const s = this.swimmer; if (s.g || s.haul || s.wet < .25 || s.mode === 'off' && this.carry) return null; const c = s.f.c, lv = this.sea.at(c.x, c.z, this.t, W).h;
    for (const d of this.rig.fall.parts) { if (d.gone || d.n.y < .86 || d.hw < 1 || d.half < 1.3 || d.v.length() > 5 || !d.holds(c)) continue; const l = d.local(c, V()), b = d.solid[0], ex = Math.max(b.x0 - l.x, l.x - b.x1), ez = Math.max(b.z0 - l.z, l.z - b.z1), e = Math.max(ex, ez); if (e > 1.1 || e < -.6) continue;
      const x = clamp(l.x, b.x0, b.x1), z = clamp(l.z, b.z0, b.z1), at = d.world(x, b.y1, z, V()), rise = at.y - lv; if (rise > 1.6 || rise < -.4) continue; return { d, rise, at, n: (ex > ez ? V(l.x > 0 ? -1 : 1, 0, 0) : V(0, 0, l.z > 0 ? -1 : 1)).applyQuaternion(d.q) }; } return null;
  },
  // Arms over the edge, then the rest of them
  pullUp(d) {
    const m = d.haul; if (!m) return; if (this.t > m.end || m.d.gone || d.mode === 'dead' || d.down > 0 || d.own && d.mode !== 'free' && d.mode !== 'off') { d.haul = null; return; } if (this.t < m.from) return;
    const r = m.d, to = r.world(m.x, r.level(m.x) + d.tall * .85, m.z, m1), c = d.f.hip, x = to.x - c.x, y = to.y - c.y, z = to.z - c.z; if (Math.hypot(x, z) < .4 && y < .25) { d.haul = null; return; } const over = y < d.tall * .6; for (const q of d.core) q.ay += clamp(y * 34 - (q.vy - r.v.y) * 9, -10, 46); for (const q of over ? d.all : d.core) { const k = over ? 1 : .3; q.ax += clamp(x * 30 * k - (q.vx - r.v.x) * 8, -40, 40); q.az += clamp(z * 30 * k - (q.vz - r.v.z) * 8, -40, 40); }
  },
  // Whoever is in the water makes for the nearest thing afloat and hangs on to it
  clutch(d) {
    if (this.t > (d.hugT || 0)) { d.hugT = this.t + .6 + rnd(d.seed) * .3; const c = d.f.c, lv = this.sea.at(c.x, c.z, this.t, W).h, b = this.flotsam(c, lv, 1.9); d.hug = b && b.v.v.length() < 3.5 ? b : null; if (!d.hug) { let n = null, bd = 16; for (const p of this.rig.fall.parts) { if (p.gone || p.pos.y < lv - p.tall - .6 || p.pos.y > lv + 4 || p.v.length() > 3) continue; const e = far(p.pos, c) - Math.min(p.hw, p.half); if (e < bd) { bd = e; n = p; } } if (n) { d.home = n.pos.clone().setY(0); d.homeT = this.t + 3; d.roam = Math.min(n.hw, n.half) + .3; } } }
    const h = d.hug; if (!h) return; if (h.v.gone || h.v.world(h.p.x, h.p.y, h.p.z, m1).distanceTo(d.f.c) > 2.6) { d.hug = null; return; } this.cling(d, h.v, h.p);
  },
  // ---- Heat, and people who follow a rescuer ----
  rigStep(inp) {
    this.rig.step(this.t); this.hose(inp); if (this.onPad) this.tank = Math.min(1, this.tank + DT / 6); this.shed();
    if (this.over || this.demo) return; const h = this.heli; for (const d of this.dolls) if (d.haul) this.pullUp(d);
    for (const d of this.swimmers) { const o = d.own, g = d.g; if (d.mode === 'dead' || d.p.hL.w === 0 || !g || !g.rig) { o.cook = 0; continue; } const l = g.local(d.f.hip, m1), f = g.heat(l.x, l.z); o.hot = f; if (f < .14) { o.cook = Math.max(0, (o.cook || 0) - DT); continue; }
      /* nothing pushes them out of it: they walk out, or burn */ o.grip = Math.max(0, o.grip - f * DT / 2); if (this.t > (o.ouch || 0)) { o.ouch = this.t + .45; this.emit('scorch', d.f.c, f); } if (!o.grip) { o.cook = (o.cook || 0) + DT; this.as(d, () => { if (this.tow) this.letGo(); }); if (o.cook > 3.2) this.die(d); } }
    // The helicopter is low over a floor: anyone who can walk there climbs in
    this.low = null; const c = h.point(_.SILL, m1); if (Math.hypot(h.v.x, h.v.z) < 3.5) for (const m of this.rig.mods) { if (m.gone || m.rise || m.bridge) continue; const l = m.local(h.pos, m2); if (Math.abs(l.x) > m.hw + 2.6 || Math.abs(l.z) > m.half + 2.6) continue; const y = l.y - m.slope(l.x, l.z); if (y > 1.5 && y < 5.2) this.low = m; } this.inT = (this.inT || 0) + DT;
    for (const d of this.people) {
      const wet = d.state === 'water' && d.wet > .3; if (wet && !d.dunk) { d.dunk = true; d.warm = Math.min(d.warm, .75); /* the sea is cold, and heals nothing */ } if (wet && this.t > (d.homeT || 0)) { d.homeT = this.t + 4; d.home = this.rig.swimOff(d.f.c) || this.rig.open(d.f.c); d.roam = 4; d.flee = !!d.home.run; } if (wet && d.flee && !d.hurt) { const x = d.home.x - d.f.c.x, z = d.home.z - d.f.c.z, n = Math.hypot(x, z); if (n > 4) for (const q of d.core) if (q.sub) { q.vx += x / n * 3.4 * DT; q.vz += z / n * 3.4 * DT; } } /* with a section leaning over them they swim for their lives, not at a drift: near a metre a second */ if (wet) this.clutch(d); if (d.state !== 'deck' && d.state !== 'held') continue; const g = d.g; if (!g || !g.rig) continue; const l = g.local(d.f.hip, m2), f = g.heat(l.x, l.z); let by = 0; if (f < .15) for (let i = 0; i < 4; i++) by = Math.max(by, g.heat(l.x + [3, -3, 0, 0][i], l.z + [0, 0, 3, -3][i]));
      d.warm = Math.max(0, d.warm - DT * (f > .15 ? f / 15 : by / 170 + g.bay.burn / 500) * this.scorch); /* held by a rescuer or not */ if (d.warm <= .3 && f > .15 && d.state === 'deck' && !d.desperate) d.desperate = true; if (!d.warm) { d.state = 'lost'; this.emit('lost', d.f.c, 1); continue; }
      if (d.state === 'deck' && this.low && this.low === g && this.room && this.inT > .55 && d.f.hip.distanceTo(c) < 2.9) { this.inT = 0; d.tail = null; this.seat(d); this.emit('aboard', d.f.c, 1); }
    }
  },
  // ---- Things that come down ----
  // The rig sheds bits of itself all the time, more as it goes on: plating, pipes and beams off the edges of the upper floors. There is a crack and a trickle of rust
  // first, then a second later it falls. It comes down on whoever is under it, clatters off floors on its way, and will go through a rotor.
  shed() {
    const R = this.rig, t = this.t, live = !this.over && !this.demo;
    if (live && this.shedT === undefined) this.shedT = t + 25 + Dice.roll() * 20;
    if (live && t > this.shedT) {
      this.shedT = t + (7 + Dice.roll() * 13) * R.last * (1.25 - .7 * clamp(t / R.T, 0, 1)); const near = this.swimmers.filter(d => d.mode === 'free' && d.g && d.g.rig).map(d => d.f.c); if (this.downT === null && R.mods.some(m => !m.gone && Math.abs(m.pos.x - this.heli.pos.x) < m.hw + 14 && Math.abs(m.pos.z - this.heli.pos.z) < m.half + 14)) near.push(this.heli.pos);
      const at = near.length && Dice.roll() < .6 ? near[Dice.roll() * near.length | 0] : null, l = R.mods.filter(m => !m.gone && !m.bay.fell && !m.rise && !m.bridge && m.pos.y > 23 && (!at || m.pos.y > at.y + 3 && Math.abs(at.x - m.pos.x) < m.hw + 9 && Math.abs(at.z - m.pos.z) < m.half + 9));
      const m = l.length ? l[Dice.roll() * l.length | 0] : null; if (m) { const side = Dice.roll() * 4 | 0, q = at ? m.local(at, m1) : m1.set((Dice.roll() - .5) * 2 * m.hw, 0, (Dice.roll() - .5) * 2 * m.half); q.x = clamp(q.x + (Dice.roll() - .5) * 9, -m.hw, m.hw); q.z = clamp(q.z + (Dice.roll() - .5) * 9, -m.half, m.half); if (at ? m.hw - Math.abs(q.x) < m.half - Math.abs(q.z) : side < 2) q.x = (at ? q.x < 0 : side) ? -m.hw - .7 : m.hw + .7; else q.z = (at ? q.z < 0 : side === 2) ? -m.half - .7 : m.half + .7; const p = m.world(q.x, -.4, q.z, V()); this.loose_ = { p, t: t + 1.3, n: 1 + (Dice.roll() * 2.6 | 0) }; this.emit('crack', p, 1); }
    }
    if (this.loose_ && t > this.loose_.t) { const o = this.loose_; this.loose_ = null; for (let i = 0; i < o.n; i++) this.scrap.push({ p: V(o.p.x + (Dice.roll() - .5) * 2.4, o.p.y - i * .9, o.p.z + (Dice.roll() - .5) * 2.4), v: V((Dice.roll() - .5) * 2, -.5, (Dice.roll() - .5) * 2), a: Dice.roll() * 6, w: V(Dice.roll() - .5, Dice.roll() * .3, Dice.roll() - .5), s: 1.1, t: 0, k: 1 + (Dice.roll() * 2 | 0), hits: 0 }); }
    if (!this.scrap.length) return; const h = this.heli;
    for (const c of this.scrap) {
      c.t += DT; if (c.on) { if (c.on.gone || c.on.bay.fell) { c.on = null; c.hits = 0; } else { c.on.world(c.l.x, c.l.y, c.l.z, c.p); continue; } } // come to rest on a floor, and goes with it
      const y0 = c.p.y; if (y0 < 3 + this.sea.amp && !c.wet && y0 < this.sea.at(c.p.x, c.p.z, t, W).h) { c.wet = true; c.v.multiplyScalar(.25); this.emit('splash', c.p, 1.6); } if (c.wet) c.v.y += (-1.2 - c.v.y) * .05 + G * DT; c.v.y -= G * DT; c.v.multiplyScalar(1 - .12 * DT); c.p.addScaledVector(c.v, DT); c.a += DT * 2; if (!c.k) continue;
      for (const m of R.mods) { if (m.gone || m.rise || m.bay.fell || Math.abs(c.p.x - m.pos.x) > m.span || Math.abs(c.p.z - m.pos.z) > m.span) continue; const l = m.local(c.p, m1); if (Math.abs(l.x) > m.hw || Math.abs(l.z) > m.half || l.y > .12 || l.y < -1.2 || y0 < m.pos.y - .6 || c.v.y > 0 || m.hole[m.cell(l.x, l.z)]) continue; const v = -c.v.y; c.p.y += .14 - l.y; c.v.y = v * .24; c.v.x = (c.v.x + (Dice.roll() - .5) * v * .4) * .7; c.v.z = (c.v.z + (Dice.roll() - .5) * v * .4) * .7; c.hits++; if (v > 3) this.emit('clang', c.p, Math.min(1, v / 14)); if (v < 2.6 || c.hits > 3) { c.on = m; c.l = m.local(c.p, V()); c.v.set(0, 0, 0); } break; }
      const sp = c.v.length(); if (c.on || sp < 4 || !live || c.light) continue;
      for (const d of this.dolls) { if (d.p.hL.w === 0 || d.state === 'lost' || d.state === 'safe' || d.down > 0) continue; const f = d.f.c, x = f.x - c.p.x, z = f.z - c.p.z; if (x * x + z * z > 1 || Math.abs(f.y - c.p.y) > 1.1) continue; this.knock(d, { x: c.v.x * .2 + x * 2, y: -1, z: c.v.z * .2 + z * 2 }, 2); if (d.own) d.own.grip = Math.max(0, d.own.grip - .35); else if (!d.dog && !d.hurt && Dice.roll() < .35) d.hurt = true; /* that one will need carrying */ this.emit('clang', c.p, 1); c.v.multiplyScalar(.4); }
      if (this.downT === null) { const l = m1.copy(c.p).sub(h.pos).applyQuaternion(qa.copy(h.q).conjugate()), r = Math.hypot(l.x, l.z), disc = Math.abs(l.y - 3.4) < .5 && r < 8.4, hull = Math.abs(l.x) < 2 && l.z > -5 && l.z < 5.8 && l.y > -1.7 && l.y < 2.6; if (disc && this.blades && this.rotor > .3 && this.bladeStrike && !this.over) this.bladeStrike({ kind: 'plate', v: null, b: null, p: c.p.clone(), n: m2.set(0, 1, 0).clone(), s: c.v.length() }); /* steel through the turning blades is the end of the blades */ if ((disc || hull) && t > (c.hitT || 0)) { c.hitT = t + .6; this.damage((disc ? .16 : .08) * (c.k === 2 ? 1.3 : 1), 'wreck'); this.emit('clang', c.p, 1); this.emit('hit', h.pos, .2); h.v.y -= disc ? 1.2 : .7; h.v.x += (Dice.roll() - .5) * 2; c.v.x += (l.x || 1) * (disc ? 1.6 : .5); c.v.z += (l.z || 1) * (disc ? 1.6 : .5); c.v.y = disc ? 3 : 1; } }
    }
    this.scrap = this.scrap.filter(c => (c.k ? c.on ? true : c.t < 14 : c.t < 5) && c.p.y > -4); if (this.scrap.length > 40) this.scrap.splice(this.scrap.findIndex(c => c.on), 1);
  },
  // People on the rig. They keep clear of the fire, get off anything that starts to lean, and fall in behind a rescuer who comes near.
  crowd(d, t, to, g) {
    const R = this.rig, f = d.f, near = this.nearest(f.c), here = f.hip, tall = d.tall; const slim = g.rise || g.bridge; if (d.tail) { d.lostT = d.tail.mode !== 'free' || !d.tail.g || !d.tail.g.rig || d.tail.f.c.distanceTo(f.c) > 32 ? (d.lostT || 0) + DT : 0; if (d.lostT > 1.6) { d.tail = null; d.lostT = 0; } } // a stumble or a hop between floors does not lose them
    if (!d.hurt && !d.tail && near.mode === 'free' && near.g && near.g.rig && Math.abs(near.f.c.y - f.c.y) < 1.6 && near.f.c.distanceTo(f.c) < 3.4) { d.tail = near; this.emit('follow', f.c, 1); }
    if ((d.thinkT = (d.thinkT ?? rnd(d.seed) * .5) - DT) < 0) {
      d.thinkT = .4 + rnd(d.seed + t) * .15; d.go = null; const a = R.near(here, g), hot = a >= 0 && R.hot[a], going = R.going(g.bay), shaky = going || R.beneath(here); let e = -1, l = null, clear = true;
      if (a >= 0) {
        if (this.low && !d.hurt && this.room && !g.rise && (this.low === g || far(here, this.heli.pos) < 26)) { const c = this.heli.point(V(2.9, -2.4, .6), V()), b = R.near(c, this.low); if (b >= 0) { e = R.flood(a, k => k === b, true); if (e >= 0) { l = R.trail(e); d.end = c; } } }
        else if (d.desperate || d.jumpy && going) { const rail = k => { const c = R.cells[k], m = c.m; return !m.rise && (Math.abs(c.x) > m.hw - 1.4 && m.railed(c.x, c.z)) && !(d.noLeap && d.noLeap[k]); }, o = g.bay.o; const side = k => m3.set(Math.sign(R.cells[k].x), 0, 0).applyQuaternion(R.cells[k].m.q).dot(o); e = d.desperate ? -1 : R.flood(a, k => rail(k) && side(k) < -.4, !hot); if (e < 0 && !d.desperate) e = R.flood(a, k => rail(k) && side(k) < .3, !hot); /* the side away from where it is going over, or at least not that side */ if (e < 0) e = R.flood(a, rail, !hot); if (e >= 0) { l = R.trail(e); d.end = null; const n = R.cells[e]; if (l.length < 3 && n.m === g) { const o = m3.set(Math.sign(n.x), 0, 0).applyQuaternion(g.q), go = leapWay(this, d, o, !!d.desperate); if (go) { d.leap = true; d.leapEnd = this.t + 2; d.state = 'water'; for (const q of d.all) { q.vx = o.x * 4.8; q.vz = o.z * 4.8; q.vy = 4.6; } return; } if (go === null) (d.noLeap || (d.noLeap = {}))[e] = true; /* a deck below this rail: another side */ if (!d.desperate) d.jumpy = false; /* not yet: look again for a way down, and come back to the rail if there is none */ } } else if (d.noLeap) d.noLeap = null; }
        else if (d.tail && !hot && !shaky) { const s = d.tail, n = s.f.c.distanceTo(f.c); if (n > 2.7) { const b = R.near(s.f.hip, s.g); if (b >= 0) { e = R.flood(a, k => k === b, true); if (e >= 0) l = R.trail(e); } } }
        else if (hot || shaky || R.cells[a].nb.some(n => R.hot[n] || R.cells[n].nb.some(o => R.hot[o]))) { // move to somewhere with room round it
          const bays = g.bay; if (!(d.hurt && !hot && !shaky)) { const free = k => { const c = R.cells[k]; if (R.hot[k] || c.m.rise || c.m.bridge || (going && c.m.bay === bays) || R.going(c.m.bay) || shaky && R.beneath(R.w[k])) return false; if (c.nb.length < 8 && c.nb.length < 5) return false; const w = R.w[k]; for (const n of c.nb) if (R.hot[n] || R.cells[n].nb.some(o => R.hot[o])) return false; return !this.people.some(q => q !== d && q.state === 'deck' && q.aim && far(q.aim, w) < 1.9 && Math.abs(q.aim.y - w.y) < 2); }; e = R.flood(a, free, !hot); if (e >= 0) { l = R.trail(e); d.aim = R.w[e]; d.end = null; d.jumpy = false; } else if (going && R.going(g.bay, .3)) d.jumpy = true; /* no way off it, and it is going: into the sea, as from a fire, and in time to swim clear of where it comes down */ } }
      }
      if (l && l.length > 1 && g.rise && g.gx === 1 && R.cells[l[1]].m !== g) { const n0 = g.g0, n1 = g.g0 + g.gz - 1; if (a !== n0 && a !== n1) { d.go = R.w[R.cells[a].z < 0 ? n0 : n1].clone(); l = null; } } /* a stair is left by its end, not over its side a step or two up */
      if (!d.go && !(l && l.length > 1) && a >= 0 && !slim) { const c = R.cells[a], w = R.w[a]; let bx = 0, bz = 0, n = 0; for (const k of c.nb) if (R.live(k) && !R.cells[k].m.rise) { bx += R.w[k].x - w.x; bz += R.w[k].z - w.z; n++; } const bl = Math.hypot(bx, bz); if (n && n < 8 && bl > 1 && ((here.x - w.x) * bx + (here.z - w.z) * bz) / bl < -.2) d.go = V(w.x + bx / bl * 1.5, w.y, w.z + bz / bl * 1.5); } /* out at the very edge of the floor, as where the floor next to it has gone: a step back from the drop */
      if (l && l.length > 1) d.go = this.t < (d.tight || 0) ? R.w[l[1]].clone() : R.lead(l, true, d.end && l.length < 3 ? d.end : null).next; d.goEnd = l && l.length > 4 ? R.w[l[l.length - 1]] : null;
    }
    let x = 0, z = 0, v = 0; if (d.go) { x = d.go.x - here.x; z = d.go.z - here.z; let n = Math.hypot(x, z); v = n < .35 ? 0 : Math.min(d.hurt ? 1.3 : d.tail ? 4.6 : 3.4, n * 2.2); if (d.tail && d.tail.f.c.distanceTo(f.c) < 2.2) v = 0; const T = d.tail, r = T && v && this.toRail ? this.toRail(d, d.go, T.pace > 1 && T.g === g ? m3.set(T.f.c.x + (T.f.v.x - g.v.x) * 3, T.f.c.y, T.f.c.z + (T.f.v.z - g.v.z) * 3) /* where the one they follow is off to */ : d.goEnd || d.go) : null; if (r) { x = r.x - here.x; z = r.z - here.z; n = Math.hypot(x, z); } /* behind a rescuer they keep to the rail as well */ x *= v / (n || 1); z *= v / (n || 1); }
    d.jamT = v > .8 && Math.hypot(f.v.x - g.v.x, f.v.z - g.v.z) < .35 ? (d.jamT || 0) + DT : 0; if (d.jamT > 1) { d.tight = this.t + 2; d.jamT = 0; d.thinkT = 0; } // caught on a corner: go square by square for a bit
    let ex = 0, ez = 0; for (const q of [...this.people, ...this.swimmers]) { if (q === d || !q.g || Math.abs(q.f.c.y - f.c.y) > 1.6 || (q.state !== 'deck' && q.state !== 'held' && !(q.own && q.mode === 'free'))) continue; let a = f.c.x - q.f.c.x, b = f.c.z - q.f.c.z, n = Math.hypot(a, b); if (n > (slim ? .7 : 1.2)) continue; if (n < .05) { a = Math.cos(d.seed * 7); b = Math.sin(d.seed * 7); n = 1; } const k = slim ? (.75 - n) * 3 / n : (1.3 - Math.min(n, 1.2)) * (n < .85 ? 5 : 2.2) / n; ex += a * k; ez += b * k; } const m = Math.hypot(ex, ez), cap = 2.4; if (m > cap) { ex *= cap / m; ez *= cap / m; }
    const w = m4.set(x + ex, 0, z + ez).clone(); this.walk(d, w.x, w.z, v > .4 ? m5.set(x, 0, z).normalize().clone() : to); this.legs(d, t, v < .4 && !d.tail ? 1 : 0);
  }
};
const NOZZLE = V(.4, -2.2, -4.6);
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { Rig, Tender, Mod, NOZZLE, PLAN });
})();
