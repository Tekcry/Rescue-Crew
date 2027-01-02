// A flooded town. The river is over its banks and runs down the streets, deeper by the minute. People wait on roofs, on a stuck bus,
// up a tree and on a car; the lowest go under first, and anyone swept off is carried down to the railway bridge.
// Everything you can stand on here is a deck like the ones in ships.js, so walking, the rope and the helicopter treat it the same way.
// Same sums on every computer: no Math.random, no ** and nothing here knows about drawing.
(function () {
const { Sim, DT, clamp, MISSIONS, Ship, Rock, _ } = Rescue, { V, UP, Rigid, G } = _; const sq = x => x * x;
const t1 = V(), t2 = V(), r2 = new THREE.Quaternion(), r3 = new THREE.Quaternion(), F = { x: 0, z: 0 };
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });
const BED = 2; // how deep the water is over the street when the rescue starts
// How high the water comes above that, how long it takes, how fast it runs down the main street, and how rough it is
const FLOOD = { squall: { rise: 2.3, T: 420, run: 1.2, chop: .8 }, storm: { rise: 3.2, T: 380, run: 1.9, chop: 1.2 }, monster: { rise: 4.3, T: 330, run: 2.7, chop: 1.7 } };
const CHOP = [[.1, 11, 10], [.07, 6.3, 50], [.045, 3.7, -40], [.03, 2.3, 75], [.018, 1.4, -70]];
const STREETS = [[0, 9, 1], [48, 6, .8], [-52, 6, .7]]; // [middle, half width, share of the full current]. They all run downstream, towards +Z.
const CROSS = [28.4, 44.6]; // Bridge Street: from z to z, from the school, over the other three, to the foot of the helipad hill. It lies across the stream, so there is no current along it, only less in the way
const BRIDGE = 126, CATCH = BRIDGE - 4.2, SPAN = 98, EDGE = 150, PIERS = [-91, -70, -56, -42, -28, -14, 0, 14, 28, 42, 56, 70, 91] /* the middle of each pier; the channel goes under the wide span at the east end */; // SPAN: half the length of the railway bridge, from bank to bank
// The river itself: its channel runs behind the east houses, close under their back fences where it bends round the foot of the helipad hill, and out under the last span of the railway bridge. [half width, share of the full current].
// Why 1.6: by Manning's formula speed goes with depth to the power of two thirds, and the channel is some 5 m deeper than the street, which makes about twice the open street; the bends and the snags take some of that off.
// In the lee of the hill, where the boat is moored, the water is slack. The gums in TREES stand on its two banks; art.js FLOW does the same sums for the picture
const RIVER = [7, 1.6], riverX = z => { const u = (z + 12) / 34; return 82 - 5.5 / (1 + u * u); }, LEE = [87, -10, 7, 13, .8]; // the slack: x, z, half width, half length, how much of the current it takes off
// The water runs fastest down the middle of a street and slowly through the yards between
function flow(x, z, t, U, o) {
  let k = .28 + .32 * clamp((z - 104) / 12, 0, 1) /* slow through the yards; but below the last houses there are no yards, only open ground, and the whole flood goes on under the bridge */; for (const [c, w, s] of STREETS) { const u = (x - c) / w, g = s / (1 + u * u * u * u); if (g > k) k = g; } { const u = (x - riverX(z)) / RIVER[0]; let g = RIVER[1] / (1 + u * u * u * u); const a = (x - LEE[0]) / LEE[2], b = (z - LEE[1]) / LEE[3]; g *= 1 - LEE[4] / (1 + a * a * a * a + b * b * b * b); if (g > k) k = g; } if (z > CROSS[0] && z < CROSS[1] && k < .45) k = .45;
  const slow = clamp(.45 + Math.abs(z - CATCH - 1) / 14, .45, 1); // it backs up at the bridge and runs free again beyond it
  o.z = U * k * slow * (1 + .12 * Math.sin(t * .31 + x * .05)); o.x = U * k * slow * .16 * Math.sin(z * .045 + t * .17);
  // The stream parts in front of a pier and runs off to either side of it: what it brings is turned round the pier, not held flat against its face for good
  if (z > BRIDGE - 7 && z < BRIDGE + 2.4) for (const p of PIERS) { const d = x - p; if (d > 2.2 || d < -2.2) continue; const w = clamp((z - BRIDGE + 7) / 3, 0, 1) * clamp((2.2 - Math.abs(d)) / .6, 0, 1); o.x += (d < 0 ? -1 : 1) * Math.max(.5, U * k) * .8 * w; break; }
  return o;
}

// A building, a bus, a pole or a tree: something fixed that stands out of the water. y = 0 is the eaves, or the flat of the roof.
// pitch: how steeply the roof climbs to a ridge along its own Z. bare: nothing to stand on. solid: what stands on it, in its own metres.
class Roof extends Ship {
  constructor(o) {
    const deep = o.deep ?? o.h + BED + .6, up = o.solid || [], tall = Math.max(o.plan ? (o.plan.roof.ridge ? o.plan.roof.ridge.y : 0) : o.pitch ? o.hw * o.pitch : 0, 0, ...up.map(b => b.y1));
    super({ kind: 'roof', taper: 0, ramp: null, pipes: null, rails: false, side: 1, free: o.h, ...o, deep, tall, house: { x: 0, z0: 0, z1: 0, h: 0, top: tall }, solid: [box(-o.hw, o.hw, -deep, -.02, -o.half, o.half, { body: 1, slab: deep < 2 }), ...up] });
    if (o.type === 'house' || o.type === 'flat' && !o.shed || o.type === 'church') this.pipesAt = [-1, 1].flatMap(x => [-1, 1].map(z => ({ x: x * o.hw, z: z * (o.half - .45) }))); // a drainpipe near each corner, but not where a verandah joins the wall
    if (this.pipesAt && o.plan) this.pipesAt = this.pipesAt.filter(p => !o.plan.ledges.some(l => p.x >= l.x0 - .5 && p.x <= l.x1 + .5 && p.z >= l.z0 - .5 && p.z <= l.z1 + .5));
    this.span = o.hw + o.half; for (const b of this.solid) this.span = Math.max(this.span, Math.abs(b.x0) + Math.abs(b.z0), Math.abs(b.x1) + Math.abs(b.z1), Math.abs(b.x0) + Math.abs(b.z1), Math.abs(b.x1) + Math.abs(b.z0));
  }
  move() { if (this.h === null) { this.h = 0; this.pos.set(this.home.x, this.free, this.home.z); this.q.setFromAxisAngle(UP, this.yaw); this.done(); } this.pp.copy(this.pos); this.pq.copy(this.q); }
  width(z) { return Math.abs(z) <= this.half ? this.hw : 0; }
  slope() { return 0; }
  // The awning or verandah roof at this place, if it is outside the walls
  ledgeAt(x, z) { if (!this.plan || z === undefined || Math.abs(x) <= this.hw && Math.abs(z) <= this.half) return null; for (const l of this.plan.ledges) if (x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1) return l; return null; }
  level(x, z) { const l = this.ledgeAt(x, z); if (l) return ledgeY(l, x, z); return this.cavedIn ? -this.cavedIn : this.pitch ? this.plan ? roofY(this.plan.roof, x, z) : Math.max(0, this.hw - Math.abs(x)) * this.pitch : 0; } /* caved in under a weight it could not take (harm.js): a hollow where the ridge was */
  floor(x, y, z) {
    if (this.bare) return -99; let f = Math.abs(x) <= this.hw && Math.abs(z) <= this.half ? this.level(x, z) : -99;
    for (const b of this.solid) if (!b.body && !b.air && b.y1 > f && y > b.y1 - .9 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) f = b.y1; return f;
  }
  top() { return this.pos.y + this.tall; }
  railed() { return false; }
  lee() { return false; }
  open(l, o) { return o.copy(l); }
  covered() { return false; }
  route(a, b, o) { return o.copy(b); }
  // Near enough to an edge to jump off it
  edge(l) { if (this.bare) return null; const o = [[this.hw - l.x, 1, 0], [this.hw + l.x, -1, 0], [this.half - l.z, 0, 1], [this.half + l.z, 0, -1]].sort((a, b) => a[0] - b[0])[0]; if (o[0] > 1.7) return null; l.nx = o[1]; l.nz = o[2]; return l; }
  // Which way out, and how far, for a ball inside it. Wires and leaves stop a helicopter, not a person.
  out(p, r, n, body, near) {
    this.hitBy = null;
    for (const b of near) { if (b.air || p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.y1 + r - p.y, dn = b.y0 > 0 || b.slab ? p.y - b.y0 + r : 99, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, m = Math.min(up, dn, a, c, d, e);
      if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); return m; }
    if (this.bare || Math.abs(p.x) > this.hw || Math.abs(p.z) > this.half || p.y < -Math.min(1.1, this.deep * .5)) return 0; const up = this.level(p.x, p.z) + r - p.y; if (up <= 0) return 0; n.set(0, 1, 0); return up;
  }
  // How a person holds on here when it is wet: 'stand', 'sit' or 'ridge' (HOLD), how far they are from the ridge, and which way is down, in the roof's own metres
  footing(x, z, o) { const r = this.plan && this.plan.roof; o.hold = 'stand'; o.far = 0; o.dx = o.dz = 0; o.deg = 0; if (!r || !this.pitch || this.cavedIn || Math.abs(x) > this.hw || Math.abs(z) > this.half) return o; o.hold = holdOf(r.deg); o.deg = r.deg; if (r.shape === 'skillion') { o.dx = r.down; o.far = Math.abs(x - r.ridge.x0); return o; } const end = r.shape === 'hip' ? Math.abs(z) - r.ridge.z1 : -1; if (end > Math.abs(x)) { o.dz = Math.sign(z); o.far = end; } else { o.dx = Math.sign(x) || 1; o.far = Math.abs(x); } return o; }
}
// The high ground: a hall on a hill with a helipad in front of it. People are safe once they are through its door.
class Hill extends Rock {
  constructor(o) { super({ half: 27, hw: 15, deep: 30, taper: 0, house: { x: 9, z0: -23, z1: -9, h: 7, top: 10 }, solid: [box(-9, 9, -1, 7, -23, -9, { house: 1 })], pad: 10, ...o, kind: 'hill' }); }
}

// [name, kind, x, z, heading, half width, half length, height of the eaves above the water at the start, the rest]
const P90 = Math.PI / 2, chimney = (x, z, h) => box(x - .45, x + .45, 0, h, z - .45, z + .45, { chimney: 1 }), hut = (x, z) => box(x - 1.6, x + 1.6, 0, 2.4, z - 1.6, z + 1.6, { hut: 1 }), unit = (x, z) => box(x - .8, x + .8, 0, .9, z - .6, z + .6, { unit: 1 });
// A narrow roof along one side of a building, to stand on: an awning over the footpath, a verandah. face: the side it is on. deep: how far out it reaches. a0, a1: from where to where along that side. yIn, yOut: its height at the wall and at its outer edge.
// mend: 1 when the mitre is at its a1 end instead (mirrorZ). mitre: it turns the corner at its a0 end: that much of its length is past the wall's corner, and slopes away from the corner both ways, as a hipped roof does. post: half as thick as a post
// rail: how high a rail stands along its outer edge (the rail itself is in solid)
// posts: how far apart its posts stand at the outer edge, down to the street (none: it hangs from the wall). It slopes, and is solid as a few level strips, each step 7 cm or less
const ledge = (id, face, deep, a0, a1, yIn, yOut, o = {}) => ({ id, face, deep, a0, a1, yIn, yOut, ...o });
// Solid parts that had to wait until they were drawn (townart.js, ledges and pitched). All are on: the drawing reads the same entries
// verandahs: on x2, x5, w2 and m2 (with its floor below). depot: the low gable, 11 degrees, in place of a flat roof with units and a hut on it. awnings: the shops' at 2 m deep and 8 degrees; until then they are solid as they are drawn, 1.4 m deep and 17 degrees
// network: the power network of the whole town (Rescue.TOWN.grid) in place of the one line down the main street. Off until it is drawn
// pub: the corner hotel in place of the flats. porches: the front verandah and steps of the 23 houses on the valley sides (TOWN.valley, porch)
const READY = { verandahs: true, depot: true, awnings: true, pub: true, porches: true, network: true, ...globalThis.TOWNREADY }, awning = (face, a, deep = 2) => READY.awnings ? ledge('awning', face, deep, -a, a, -1.32, -1.32 - .14 * deep) : ledge('awning', face, 1.42, -a, a, -1.28, -1.72);
// The pub on the corner: two storeys under a hipped iron roof, 26 degrees, with a verandah upstairs along the street (2 m deep: 1.3 m clear of the nearest cable) and round the north end (2.5 m). Its own metres run from the middle of its walls, not of the verandah
// south: round its south end instead, for a corner on that side. The same building seen in a mirror: everything along it changes sign
const mirrorZ = o => ({ ...o, mirror: 1, ledges: o.ledges.map(l => l.face[1] === 'x' ? { ...l, a0: -l.a1, a1: -l.a0, mend: l.mitre ? 1 : 0 } : { ...l, face: (l.face[0] === '+' ? '-' : '+') + 'z' }), solid: o.solid.map(b => ({ ...b, z0: -b.z1, z1: -b.z0 })) });
const PUB = () => { const X = 6.25, Z = 8.25, OUT = X + 2, END = Z + 2.5, rail = (x0, x1, z0, z1) => box(x0, x1, -3.6, -2.6, z0, z1, { rail: 1 }), street = { mitre: 2.5, post: .07 }; return { roof: 'hip', pitch: .4877, col: 0xb0624c, floors: 2,
  ledges: [ledge('verandah', '+x', 2, -END, Z, -.65, -1, { ...street, posts: 2.5 }), ledge('verandah end', '-z', 2.5, -X, X, -.65, -1, { post: .07, posts: 2.5 }), ledge('floor', '+x', 2, -END, Z, -3.6, -3.6, { ...street, thick: .2, rail: 1 }), ledge('floor end', '-z', 2.5, -X, X, -3.6, -3.6, { thick: .2, rail: 1 })],
  solid: [-3.25, 3.25].map(x => chimney(x, 0, 4.1)).concat([rail(OUT - .08, OUT, -END, Z), rail(-X, OUT, -END, -END + .08), rail(X, OUT, Z - .08, Z), rail(-X, -X + .08, -END, -Z)]) }; };
// A shop on its own: the same building as the double ones, half as long. deep: how far its awning reaches, to just short of the poles at the kerb. par: it has a parapet over the street
const shop = (id, x, z, hw, half, edge, col, sign, face, deep, par) => { const k = face === '+x' ? 1 : -1, a = half - .4; return [id, 'flat', x, z, 0, hw, half, edge, { col, shop: 1, sign, ledges: [awning(face, half, deep)] /* right to its end walls, so that no slot is left between one awning and the next to get a leg in */, solid: [...(par ? [box(Math.min(k * hw, k * (hw - .3)), Math.max(k * hw, k * (hw - .3)), 0, 1.2, -a, a, { parapet: 1 })] : []), unit(-k * hw * .4, -half * .45)] }]; };
const PLAN = [
  ['bus', 'bus', 1.5, 22, .22, 1.3, 5.7, 1.15, { deep: 2.5, col: 0xe0b23b }],
  ['garage', 'flat', -16, -52, 0, 3.2, 3.8, .75, { col: 0xb9b2a2, door: 1 }],
  ['w2', 'house', -35.2, -52.2, Math.PI, 4.6, 6.5, 1.1, { ledges: READY.verandahs ? [ledge('verandah', '+x', 3, -6.5, 6.5, -.08, -.5, { posts: 3 })] : [], pitch: .42, col: 0xe8d9b5, tile: 0x9a4a3a, solid: [chimney(1.6, -3, 2.9)] }],
  ['w1', 'house', -21, -72.5, 0, 5, 7, 4.1, { pitch: .42, col: 0xb9cfd6, tile: 0x4a5560, floors: 2, solid: [chimney(-1.8, 3.5, 3.1)] }],
  ['shop', 'flat', -16.5, -10, 0, 7, 10, 2.5, { col: 0xc9a27a, shop: 1, sign: 'BAKERY', sign2: 'POST OFFICE', ledges: [awning('+x', 9)], solid: [box(6.7, 7, 0, 1.2, -9, 9, { parapet: 1 }), unit(-3, -6), unit(3.5, 4)] }],
  READY.pub ? ['pub', 'flat', -19.25, 16.75, 0, 6.25, 8.25, 5.2, mirrorZ(PUB())] : ['flats', 'flat', -18, 15.5, 0, 7.5, 9.5, 8.2, { col: 0xb0624c, floors: 3, solid: [hut(-3.5, 4.5), unit(3, -5), unit(3, -2.6)] }],
  ['w6', 'house', -35.2, -18.6, 0, 4.6, 7, 1.1, { pitch: .42, col: 0xd6c9e0, tile: 0x6a4a5a, solid: [chimney(1.5, 3.2, 2.9)] }],
  ['church', 'church', -24, 61.5, 0, 6, 12, 5.2, { pitch: .6, col: 0xd9d3c4, tile: 0x56606a, solid: [box(-2.4, 2.4, -8, 9.5, -16.8, -12, { tower: 1 }), box(-.7, .7, 9.5, 16.5, -15.1, -13.7, { spire: 1, air: 1 })] }],
  ['w8', 'house', -38, 82, P90, 4.6, 6.5, 1.1, { pitch: .42, col: 0xcfe0c4, tile: 0x8a5a3c, solid: [chimney(-1.6, 2.5, 2.9)] }],
  ['canopy', 'canopy', 22, -64, 0, 8, 5.5, 3, { deep: .45, col: 0xf4f6f4, solid: [-5.5, 5.5].flatMap(x => [-3, 3].map(z => box(x - .3, x + .3, -5.6, -.45, z - .3, z + .3, { post: 1 }))) }],
  ['m2', 'house', 32, -51.5, -P90, 5, 7, 4.1, { ledges: READY.verandahs ? [ledge('verandah', '-z', 3, -5, 5, -.08, -.5, { posts: 3 }), ledge('floor', '-z', 3, -5, 5, -3.6, -3.6, { thick: .2 })] : [], pitch: .42, col: 0xe6c9a8, tile: 0x7a3f36, floors: 2, solid: [chimney(1.8, -3.5, 3.1)] }],
  ['row', 'flat', 17.5, -3, 0, 7.5, 13, 2.5, { col: 0x9fb4c4, shop: 1, sign: 'HARDWARE', sign2: 'RIVER INN', ledges: [awning('-x', 12)], solid: [box(-7.5, -7.2, 0, 1.2, -12, 12, { parapet: 1 }), unit(-3.5, -8), unit(-3.5, 2), hut(3.2, 8)] }],
  ['m4', 'house', 32.6, -19.5, 0, 5, 7, 4.1, { pitch: .42, col: 0xd9b6a2, tile: 0x4a5560, floors: 2, solid: [chimney(-1.8, -3.5, 3.1)] }],
  ['ware', 'flat', 26, 62, 0, 11, 14, 4.4, { col: 0x8f989e, door: 1, ...(READY.depot ? { pitch: .194 } : { solid: [unit(-6, -8), unit(-6, -5.4), unit(6, 9), hut(6.5, -9.5)] }) }],
  ['m7', 'house', 17, 90, P90, 4.6, 6.5, 1.1, { pitch: .42, col: 0xe8d9b5, tile: 0x9a4a3a, solid: [chimney(1.6, 3, 2.9)] }],
  ['e1', 'house', 64, -19.2, 0, 4.6, 6.5, 1.1, { pitch: .42, col: 0xc4d6c9, tile: 0x7a3f36, solid: [chimney(-1.7, -3.2, 2.9)] }],
  ['e2', 'house', 65, 14, P90, 4.6, 6.5, 1.1, { pitch: .42, col: 0xe0c9c9, tile: 0x56606a, solid: [chimney(1.5, -3, 2.9)] }],
  ['tank', 'tower', 68, 66, 0, 3.4, 3.4, 12, { bare: true, deep: .3, solid: [box(-3.4, 3.4, 0, 5.4, -3.4, 3.4, { tank: 1 }), ...[-2.6, 2.6].flatMap(x => [-2.6, 2.6].map(z => box(x - .25, x + .25, -14, -.3, z - .25, z + .25, { post: 1 })))] }],
  // The rest of the shops: one storey, wall to wall with their neighbours, an awning out to the kerb. Between the depot's garage and the pub there is no gap in the west side of the main street
  shop('agent', -17.5, -39.6, 4.5, 5.6, 2.5, 0xd6c9a8, 'STOCK AGENT', '+x', 3.6), shop('news', -18, -27, 5.5, 7, 3, 0xc98f6a, 'NEWSAGENT', '+x', 3.3, 1), shop('bottle', -16.35, 4.2, 5.15, 4.2, 3, 0xbccdb4, 'BOTTLE SHOP', '+x', 2),
  shop('feed', 17.75, -47, 4.75, 8.5, 2.9, 0xb9b2a2, 'STOCK FEED', '-x', 3.6, 1), shop('cafe', 17.25, -27.5, 4.25, 8.5, 2.5, 0xe6c9a8, 'CAFE', '-x', 2.5),
  ['leanto', 'flat', -16.5, -46.7, 0, 3.5, 1.5, 1.6, { col: 0x9aa5aa, shed: 1 }],
  // what else a town this size has: a school with its sports ground, and a fire station
  ['school', 'flat', -98, 10, 0, 8, 13, 5.2, { col: 0xc9b28a, floors: 2, civic: 'school', sign: 'RIVERTON SCHOOL', solid: [unit(-4, -8), unit(-4, -5.4), hut(4, 8.5)] }],
  ['fire', 'flat', 105, 52.6, -P90, 6.5, 9, 4.6, { col: 0xd9c7b0, floors: 2, civic: 'fire', sign: 'FIRE STATION', solid: [box(2.6, 5.4, 0, 6.5, -7.6, -4.8, { hose: 1 }), unit(-3, 4)] }],
  // the railway bridge, across the bottom of the town. The water goes under it; what the water carries stops against its piers.
  ['bridge', 'bridge', 0, BRIDGE, P90, 3, SPAN, 4.9, { deep: 1.3, solid: PIERS.map(z => box(-2.4, 2.4, -7.5, -1.3, z - 1, z + 1, { pier: 1 })) }]
];
// The rest of the town: nobody is waiting on these, but they are just as solid. Houses stand in rows, each with its front to its own street. [name, x, z, heading, two floors, front verandah: the side it is on]
const WALL = [0xe8d9b5, 0xb9cfd6, 0xd6c9e0, 0xcfe0c4, 0xe6c9a8, 0xd9b6a2, 0xc4d6c9, 0xe0c9c9], TILE = [0x9a4a3a, 0x4a5560, 0x6a4a5a, 0x8a5a3c, 0x7a3f36, 0x56606a];
[['x0', -35.2, 14.5, P90], ['x1', 32.6, 15, P90], ['x2', -35.2, -35.2, Math.PI, 0, '+x'], ['x3', 34, -36, 0], ['x4', -22.6, 86, P90], ['x5', 31.2, 92, 0, 0, '+x'], ['x6', -20, -100, 0], ['x7', 22, -98, P90], ['x8', 64, -58, 0], ['x9', 66, 97.7, 0], ['x10', -70, -84.4, 0], ['x11', -70, -56, 0], ['x12', -70, -27.6, 0], ['x13', -70, 8.7, P90], ['x14', -70, 36, 0, 1], ['x15', -70, 66, 0], ['x16', -70, 94.4, 0],
  ['nh1', -33.1, -3.9, P90], ['nh2', -35.2, -67, P90, 0, '-z'], ['nh3', 33, -1.5, P90, 0, '+z'], ['wn1', -70, -70.2, P90, 0, '+z'], ['wn2', -70, -41.8, P90], ['wn3', -70, -13.4, P90, 0, '+z'], ['wn4', -70, 21, P90], ['wn5', -70, 51.8, P90], ['wn6', -70, 80.2, P90, 0, '+z'], ['en1', 65, -40, P90], ['en2', 65, -5, P90, 0, '-z'], ['en3', 65, 83.5, P90]]
  .forEach(([id, x, z, turn, two, porch], i) => PLAN.push([id, 'house', x, z, turn, two ? 5 : 4.6, two ? 7 : 6.5, two ? 4.1 : 1.1, { ...(READY.verandahs && porch ? { ledges: [ledge('verandah', porch, 3, ...(porch[1] === 'x' ? [-6.5, 6.5] : [-4.6, 4.6]), -.08, -.5, { posts: 3 })] } : {}), pitch: .42, col: WALL[(i * 3 + 1) % 8], tile: TILE[(i * 5 + 2) % 6], floors: two ? 2 : 1, solid: [chimney(i % 2 ? 1.7 : -1.7, i % 3 ? 3.2 : -3.2, two ? 3.1 : 2.9)] }]));
// Sheds in the back yards, low iron roofs: [x, z, width, length, height of the eaves]
[[-24.9, -51.5, 3.6, 6, .75], [-26.1, -29.5, 3.2, 6, 1.1], [-26.25, -15, 4, 7, 1.1], [-26, 4.6, 4, 6, 1.1], [24.9, -41.9, 3.4, 6, 1.1], [25, -32.3, 3.2, 6, 1.1], [-80, -41.5, 4, 6, .5], [-80, 21, 4, 6, .5]].forEach(([x, z, w, l, e], i) => PLAN.push(['shed' + (i + 1), 'flat', x, z, 0, w / 2, l / 2, e, { pitch: .15, col: [0x9aa5aa, 0xa4684a, 0x788a7c][i % 3], shed: 1 }]));
// ---- THE BUILDING TABLE: Rescue.TOWN.list (and .by[id]) ----
// Every building, once. The sim builds its decks and their solid boxes from it (Town, below) and the drawing (townart.js) reads the same entry, as deck.plan. The rows above are where a building is written down; everything else here is worked out from them.
//   id, kind, x, z, turn       which, what ('house', 'flat', 'church', ...), where its middle is, and its heading in radians
//   hw, half, edge             half its width, half its length, and the height of its roof edge above the water at the start. All the rest is in the building's own metres: x across, z along, y = 0 at the roof edge
//   box                        its walls: { x0, x1, y0, y1, z0, z1 }
//   roof                       { shape: 'flat' | 'gable' | 'hip' | 'skillion' | 'none', pitch (rise over run), deg, x0, x1, z0, z1, ridge: { y, x0, x1, z0, z1 } or null }
//   solid                      what else of it is solid: chimneys, huts, towers, posts. Boxes with a flag each
//   ledges                     awnings and verandahs: see ledge() above, with where each lies (x0, x1, z0, z1). They are in solid and surfaces too
//   surfaces                   everything a person can be on: [{ id, x0, x1, z0, z1, y0, y1 (lowest and highest), deg, dx, dz (which way is down), hold }]. hold, when it is wet: 'stand' (up to 12 degrees: stands and walks), 'sit' (up to 26: sits, or straddles the ridge), 'ridge' (steeper: the ridge only)
//   stumps                     null, or { gap }: the height of the open space under the floor, for a house on stumps. None has one yet
//   wire                       where the power service can be tied on: [{ face: '+x' | '-x' | '+z' | '-z', x, y, z }], under the roof edge at the corners
//   look                       what only the drawing uses: col, tile, floors, sign, shop, door, civic
// Rescue.TOWN.valley is the same for the houses and farm buildings on the valley sides, which stand on the ground: { id, kind: 'home' | 'barn' | 'silo' | 'shed' | 'tank', farm (its number, or -1), x, z, turn, hw, half, high (wall height) }
// A 'home' has more: ground, the height its drawing stands at, lift, how much of that is to clear the hill, and porch (null while READY.porches is off): { floor, roof, steps: { x0, x1, z0, z1, y0 (height at z0), y1 (at z1), th (how thick), deg, hold }, posts: [{ x, z, r, top }], rails: [{ x0, x1, z0, z1, y0, y1 }] (0.95 high, round the floor's edge, open at the steps) }, in the house's own metres, heights above its ground. Floor and roof are thin, the steps solid to the ground: people walk under the floor, up the steps, along it, and can be on its roof
// Rescue.TOWN.spots(b) gives the places on a building where a person can be put down or wait: [{ on (surface id), x, z (own metres), y, hold, open (nothing over it the winch would meet) }]
const HOLD = { stand: 12, sit: 26 }, holdOf = deg => deg <= HOLD.stand ? 'stand' : deg <= HOLD.sit ? 'sit' : 'ridge', DEG = 180 / Math.PI, LOOK = ['col', 'tile', 'floors', 'sign', 'sign2', 'shop', 'door', 'civic', 'shed'];
// How high a roof is over its edge at x across (and z along; a caller that leaves z out gets the line along the middle)
const roofY = (r, x, z = (r.z0 + r.z1) / 2) => { const p = r.pitch; if (!p) return 0; if (r.shape === 'skillion') return Math.max(0, r.down > 0 ? r.x1 - x : x - r.x0) * p; const mx = (r.x0 + r.x1) / 2, hw = (r.x1 - r.x0) / 2, a = Math.max(0, hw - Math.abs(x - mx)); return (r.shape === 'hip' ? Math.min(a, Math.max(0, (r.z1 - r.z0) / 2 - Math.abs(z - (r.z0 + r.z1) / 2))) : a) * p; };
// How high a ledge is at x, z, or null when that is not on it
const ledgeY = (l, x, z) => x < l.x0 || x > l.x1 || z < l.z0 || z > l.z1 ? null : l.yIn - (l.yIn - l.yOut) * Math.max((l.ax ? l.k > 0 ? x - l.x0 : l.x1 - x : l.k > 0 ? z - l.z0 : l.z1 - z) / l.deep, l.mitre ? (l.mend ? (l.ax ? z : x) - l.a1 + l.mitre : l.a0 + l.mitre - (l.ax ? z : x)) / l.mitre : 0);
function building([id, kind, x, z, turn, hw, half, edge, o]) {
  const deep = o.deep ?? edge + BED + .6, pitch = o.pitch || 0, shape = o.bare ? 'none' : o.roof || (pitch ? 'gable' : 'flat'), deg = Math.atan(pitch) * DEG, rect = { x0: -hw, x1: hw, z0: -half, z1: half }, high = pitch * (shape === 'skillion' ? 2 * hw : shape === 'hip' ? Math.min(hw, half) : hw), run = shape === 'hip' ? Math.max(0, half - hw) : half, hold = holdOf(deg), on = (sid, r, y0, y1, dx, dz) => ({ id: sid, ...r, y0, y1, deg, dx, dz, hold });
  const roof = { shape, pitch, deg, ...rect, down: o.down || 1, ridge: shape === 'gable' || shape === 'hip' ? { y: high, x0: 0, x1: 0, z0: -run, z1: run } : shape === 'skillion' ? { y: high, x0: -hw * (o.down || 1), x1: -hw * (o.down || 1), z0: -half, z1: half } : null }, surfaces = [];
  if (shape === 'flat') surfaces.push(on('roof', rect, 0, 0, 0, 0)); else if (shape === 'skillion') surfaces.push(on('roof', rect, 0, high, o.down || 1, 0)); else if (shape !== 'none') { surfaces.push(on('roof-', { ...rect, x1: 0 }, 0, high, -1, 0), on('roof+', { ...rect, x0: 0 }, 0, high, 1, 0)); if (shape === 'hip') surfaces.push(on('roof-z', { ...rect, z1: -run }, 0, high, 0, -1), on('roof+z', { ...rect, z0: run }, 0, high, 0, 1)); }
  const solid = [...(o.solid || [])], ledges = (o.ledges || []).map(l => { const ax = l.face[1] === 'x', k = l.face[0] === '+' ? 1 : -1, wall = ax ? hw : half, r = ax ? { x0: k > 0 ? wall : -wall - l.deep, x1: k > 0 ? wall + l.deep : -wall, z0: l.a0, z1: l.a1 } : { x0: l.a0, x1: l.a1, z0: k > 0 ? wall : -wall - l.deep, z1: k > 0 ? wall + l.deep : -wall }, drop = l.yIn - l.yOut, n = Math.max(1, Math.ceil(drop / .071)), th = l.thick || .12, a = Math.atan(drop / l.deep) * DEG;
    for (let i = 0; i < n; i++) { const d0 = wall + l.deep * i / n, d1 = wall + l.deep * (i + 1) / n, y = l.yIn - drop * (i + .5) / n, lo = Math.min(k * d0, k * d1) - .002, hi = Math.max(k * d0, k * d1) + .002; /* a hair over each other, so that no line between two strips is open */ const m = l.mitre || 0, c = l.a0 + m, put = (d0, d1, a0, a1) => { if (l.mend) [a0, a1] = [l.a0 + l.a1 - a1, l.a0 + l.a1 - a0]; solid.push(ax ? box(d0, d1, y - th, y, a0, a1, { slab: 1, ledge: l.id }) : box(a0, a1, y - th, y, d0, d1, { slab: 1, ledge: l.id })); }; put(lo, hi, c - m * (i + 1) / n, l.a1); if (m && n > 1) put(Math.min(k * wall, k * d1), Math.max(k * wall, k * d1), c - m * (i + 1) / n - .002, c - m * i / n + .002); /* and the same strip round the corner */ }
    if (l.posts) { const m = Math.max(1, Math.round((l.a1 - l.a0) / l.posts)), e = k * (wall + l.deep - .1), w = l.post || .06; for (let i = 0; i <= m; i++) { const p = l.a0 + .1 + (l.a1 - l.a0 - .2) * i / m, x = ax ? e : p, z = ax ? p : e; solid.push(box(x - w, x + w, -edge - BED, l.yOut - th, z - w, z + w, { post: 1 })); } }
    surfaces.push({ id: l.id, ...r, y0: l.yOut, y1: l.yIn, deg: a, dx: ax ? k : 0, dz: ax ? 0 : k, hold: holdOf(a), ledge: 1 }); return { ...l, ...r, ax, k }; }); for (const b of solid) if (b.hut || b.unit || b.house) surfaces.push({ id: b.hut ? 'hut' : 'unit', x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y0: b.y1, y1: b.y1, deg: 0, dx: 0, dz: 0, hold: 'stand' });
  const wire = kind === 'house' || kind === 'flat' || kind === 'church' || kind === 'canopy' ? [-1, 1].flatMap(i => [-1, 1].flatMap(k => [{ face: i > 0 ? '+x' : '-x', x: i * hw, y: -.1, z: k * (half - .3) }, { face: k > 0 ? '+z' : '-z', x: i * (hw - .3), y: -.1, z: k * half }])) : [];
  return { id, kind, x, z, turn, hw, half, edge, deep, bare: !!o.bare, box: { ...rect, y0: -deep, y1: -.02 }, roof, ledges, solid, surfaces, stumps: o.stumps || null, wire, look: Object.fromEntries(LOOK.filter(k => o[k] !== undefined).map(k => [k, o[k]])), row: o };
}
const TOWN = { list: PLAN.map(building), by: {}, valley: [], HOLD, holdOf, roofY, ledgeY, spots: b => spots(b) }; for (const b of TOWN.list) TOWN.by[b.id] = b;
// Poles down the main street with the wires still up, and trees. [x, z, height above the water at the start]
const POLES = [-84, -54, -24, 6, 47, 66].map(z => [-8.7, z, 6.4]), TREES = [[9.7, -24, 5.6], [-12.5, 79, 6.2], [57, 24, 5.2], [8.6, 46, 6], [-43.5, 24.5, 5.6], [56, 49, 6.2], [-13.5, -61.5, 5.4], [39.5, -71, 6], [-43.5, -80, 5.8], [9, 74, 5.8],
  /* the gums along the river: the town's bank, then the far one. They are all that shows of the banks */ [72.5, -76, 6.3], [72.8, -50, 5.7], [73, 23.5, 6], [73.2, 74, 6.4], [73, 112, 5.8], [92, -84, 6], [91, -58, 6.4], [92.5, 24, 5.7], [91.5, 70, 6.2], [92, 98, 5.9]];
// Things in the street that people have climbed on to, and what else is stuck there: [kind, x, z, heading, colour]
const STUCK = [['van', -4.6, -44, .35, 0xf2e6c8], ['suv', 5.2, -66, -.2, 0x23304f], ['hatch', -5.4, 52, 2.9, 0x4a8fc7], ['van', 44.5, -30, .1, 0x4a8fc7], ['pickup', 50, 20, 3.3, 0x2f6a4a], ['sedan', -50, -20, .2, 0xe0b23b], ['taxi', 5.6, 96, .5, 0xe0b23b]];
const LAMPS = []; // [x, z, has a traffic signal on it]: the old street lamps on posts of their own, and the traffic lights. None any more: the street lights are on the power poles (LIGHT)
// Who is where. roof: [which, across, along] in that roof's own metres. perch: [x, height above the water at the start, z], somewhere to sit and hold on.
const T = (name, look, o) => ({ name, look, warm: 1, town: 1, jacket: name === 'Mechanic' || name === 'Attendant' ? 'A' : 'none', ...o }); /* the flood: nobody has a lifejacket but the two who work by the water, and theirs are the light kind. The dog has none here */
const CAST = [
  T('Driver', 'civ9', { roof: ['bus', -.2, -2.6] }), T('Nan', 'civ10', { perch: [-4.6, .42, -44], on: 'hull', wait: 'sit' }), T('Mechanic', 'civ12', { roof: ['garage', .4, .6], flare: 1 }),
  T('Rider', 'civ2', { roof: ['bus', .25, 2.4], car: [.02, 12.6, .22, .55] }), T('Gran', 'civ7', { roof: ['w2', .2, 1.2], attic: .5 }), T('Biscuit', 'dog', { roof: ['w2', -.2, -.6], attic: 'Gran' }),
  T('Paperboy', 'civ3', { perch: [9.95, 1.5, -23.5], on: 'hull', slip: [9.7, -24.42, .6] }), T('Baker', 'civ5', { roof: ['shop', 1.5, -3] }),
  T('Attendant', 'civ4', { roof: ['canopy', -2, .5] }), T('Jogger', 'civ8', { roof: ['row', -5.5, 6], slip: [8.6, 45.08, .45] }),
  T('Vicar', 'civ6', { roof: ['church', .2, 4] }), T('Florist', 'civ11', { roof: ['shop', -2.5, 5] })
];
MISSIONS.flood = { name: 'Flood', town: true, base: { hill: true, x: 118, z: -12 }, cap: 6, people: { squall: 8, storm: 10, monster: 12 }, cast: CAST, waves: CHOP, fuel: 1.3 }; // a town is a lot of flying: the pad is a long way from the far streets

// The valley the town lies in, as townart.js draws it: a net of flat pieces 28 metres across, rising from the edge of the flood
const midline = z => { const e = Math.max(0, Math.abs(z) - 215); return 8 + 14 * Math.sin(z * .006 + .5) + Math.sign(z) * e * e * .0052; }, upSide = (x, z) => Math.abs(x - midline(z)) - 188 - 12 * Math.sin(z * .0045 + 2);
const slopeH = (x, z) => { const s = upSide(x, z); if (s <= 0) return -6; const k = Math.min(1, s / 110); return -3.2 + s * .14 + s * s * .0011 + k * (9 * Math.sin(x * .021 + z * .013) * Math.sin(z * .017 - x * .008) + 5 * Math.sin(x * .05 - z * .031 + 2)); };
// ONE SOURCE for the valley's ground, read by the sim here and by the drawing (townart.js valleySteps): Rescue.valleyNet. Its height(x, z) is what people stand on AND what is drawn, so a change to the shape is made here once.
// The net: lines every 28 m, with extra lines where the railway crosses (two lines 7 m either side of the track, levelled to carry it: a bank across the valley floor, a cutting into its sides) and where the track
// goes into the hill at each end (pE, pW).
const NET = (() => { const TRACK = 4.9 /* the bridge deck's height */, RZ = BRIDGE, xs = [], zs = [], halfW = z => 188 + 12 * Math.sin(z * .0045 + 2), shoreE = midline(RZ) + halfW(RZ), shoreW = midline(RZ) - halfW(RZ), portal = s => { let x = s > 0 ? shoreE : shoreW; while (slopeH(x, RZ) < TRACK + 7.8) x += s * 2; return Math.round(x); }, pE = portal(1), pW = portal(-1), onLine = z => z === RZ - 7 || z === RZ + 7;
  for (let v = -448; v <= 448; v += 28) { xs.push(v); zs.push(v); } xs.push(-SPAN, 1.6 - SPAN, SPAN - 1.6, SPAN, pE - .6, pE, pW, pW + .6); zs.push(RZ - 7, RZ + 7); xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
  const H = xs.map(x => zs.map(z => onLine(z) && (x >= SPAN && x < pE - .3 || x <= -SPAN && x > pW + .3) ? TRACK - .5 : slopeH(x, z))), cell = (a, v) => { let lo = 0, hi = a.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; };
  const height = (x, z) => { const i = cell(xs, x), j = cell(zs, z), u = clamp((x - xs[i]) / (xs[i + 1] - xs[i]), 0, 1), w = clamp((z - zs[j]) / (zs[j + 1] - zs[j]), 0, 1), a = H[i][j], b = H[i + 1][j], c = H[i][j + 1], d = H[i + 1][j + 1]; return u + w <= 1 ? a + u * (b - a) + w * (c - a) : d + (1 - u) * (c - d) + (1 - w) * (b - d); };
  return { TRACK, RZ, SPAN, xs, zs, H, pE, pW, onLine, cell, height, axis: midline, halfW, out: upSide, rawH: slopeH }; })();
// The buildings outside the town, where the drawing puts them (townart.js reads these two lists): houses [x, z, yaw] and farms [x, z, yaw]. SOLIDS is what a person meets of them: each house, and each farm's house, barn, silo and shed,
// as an upright box turned to its own yaw, from the ground to its eaves. Both come from TOWN.valley.
NET.HOMES = [[250, -42, .3], [268, -14, 3.2], [290, -38, .2], [322, -30, 3.5], [352, -62, .6], [258, 36, 1.4], [264, 84, 1.7], [-232, 36, .1], [-246, -4, 3], [-272, 40, .2], [-300, 16, 3.3], [-306, 44, .1], [-324, 12, 3.2], [-236, -70, -1.5], [-244, -140, -1.6], [304, 156, -1.5]];
NET.FARMS = [[276, -78, .4], [318, 64, -.5], [286, 196, .2], [-262, -62, 2.9], [-276, 118, -2.6], [-258, 236, 3.3], [330, -150, .9]];
// A farm's buildings in the farm's own metres: [kind, x, z, width, depth, wall height]. Written down here only
NET.YARD = [['home', -12, 4, 9.5, 7, 5.6], ['barn', 8, -6, 10, 17, 6], ['silo', 17, 5, 4.2, 4.2, 10.5], ['shed', -2, -14, 12, 6, 3.6]]; NET.HOME = [8, 6.5, 5.6]; // and a house that is not on a farm: width, depth, wall height
TOWN.valley = (() => { const l = [], add = (id, kind, farm, x, z, turn, w, d, high) => l.push({ id, kind, farm, x, z, turn, hw: w / 2, half: d / 2, high }); NET.HOMES.forEach(([x, z, yaw], i) => add('home' + i, 'home', -1, x, z, yaw, ...NET.HOME));
  NET.FARMS.forEach(([x, z, yaw], i) => { const cs = Math.cos(yaw), sn = Math.sin(yaw); for (const [kind, lx, lz, w, d, high] of NET.YARD) add('farm' + i + '-' + kind, kind, i, x + lx * cs + lz * sn, z - lx * sn + lz * cs, yaw, w, d, high); });
  for (const h of l.filter(b => b.kind === 'home')) { const lx = h.hw - 1.3, lz = -h.half - 1.5, cs = Math.cos(h.turn), sn = Math.sin(h.turn); add(h.id + '-tank', 'tank', h.farm, h.x + lx * cs + lz * sn, h.z - lx * sn + lz * cs, h.turn, 2.12, 2.12, 2.5); } // its front verandah, as townart.js home() draws it: the floor 2.3 up, an iron roof, four posts, and steps down to the ground
  for (const h of l) if (h.kind === 'home') { h.ground = Math.min(NET.height(h.x - 3, h.z - 3), NET.height(h.x + 3, h.z + 3), NET.height(h.x, h.z)) - .2; const a = h.half, b = a + 2.2, cs = Math.cos(h.turn), sn = Math.sin(h.turn), hill = (x, z) => NET.height(h.x + x * cs + z * sn, h.z - x * sn + z * cs);
    // Two rules. The house stands high enough for the hill to pass under its verandah floor, 0.1 clear of the boards' top; and its steps go down as far as the hill, at one slope, 6 m at most
    h.lift = 0; if (READY.porches) { let top = -99; for (let i = 0; i <= 16; i++) for (let j = 0; j <= 4; j++) top = Math.max(top, hill(h.hw * (i / 8 - 1), a + 2.2 * j / 4)); h.lift = Math.max(0, top + .1 - 2.3 - h.ground); h.ground += h.lift; }
    let run = .3; while (run < 5.99 && [-.6, 0, .6].some(x => hill(x, b + run) < h.ground + 2.3 - run * 2.6 / 2.4)) run += .05; const wide = h.hw - .1, bar = (x0, x1, z0, z1) => ({ x0, x1, z0, z1, y0: 2.3, y1: 3.25 });
    const part = (x, z0, z1, y0, y1, th, hold) => { const deg = Math.atan(Math.abs(y0 - y1) / (z1 - z0)) * DEG; return { x0: -x, x1: x, z0, z1, y0, y1, th, deg, hold: hold || holdOf(deg), low: !hold }; };
    h.porch = READY.porches ? { floor: part(h.hw, a, b, 2.3, 2.3, .2), roof: part(h.hw, a, b, 5.4, 4.75, .12), steps: part(.6, b, b + run, 2.3, 2.3 - run * 2.6 / 2.4, .12, 'stand'), rails: [bar(-wide, -h.hw * .36, b - .12, b - .04), bar(h.hw * .36, wide, b - .12, b - .04), bar(-wide - .04, -wide + .04, a, b - .04), bar(wide - .04, wide + .04, a, b - .04)], posts: [-.5, -.18, .18, .5].map(u => ({ x: u * (h.hw * 2 - .2), z: b - .08, r: .07, top: 4.65 })) } : null; }
  /* the rain tank behind every house: round, 1.2 m in radius, solid as a square of the same size */ return l; })();
NET.SOLIDS = TOWN.valley.map(b => ({ x: b.x, z: b.z, c: Math.cos(b.turn), s: Math.sin(b.turn), a: b.hw, b: b.half, top: Math.max(NET.height(b.x, b.z), NET.height(b.x - 3, b.z - 3), NET.height(b.x + 3, b.z + 3)) + b.high + (b.lift || 0) }));
NET.PORCHES = TOWN.valley.filter(b => b.porch).map(b => ({ b, x: b.x, z: b.z, y: b.ground, c: Math.cos(b.turn), s: Math.sin(b.turn), ...b.porch, parts: [b.porch.floor, b.porch.roof, b.porch.steps] }));
Rescue.valleyNet = NET;
// A place in the world in a porch's own metres, or null when it is nowhere near. r: how near counts
const porchAt = (P, x, z, r, o) => { const dx = x - P.x, dz = z - P.z; if (Math.abs(dx) + Math.abs(dz) > 24) return null; o.x = dx * P.c - dz * P.s; o.z = dx * P.s + dz * P.c; return o.z > P.floor.z0 - r && o.z < P.steps.z1 + r && Math.abs(o.x) < P.floor.x1 + r ? o : null; }, HEAD = 2.45, lo = { x: 0, z: 0 }, pl = { x: 0, z: 0 }, partY = (q, z) => q.y0 + (q.y1 - q.y0) * clamp((z - q.z0) / (q.z1 - q.z0), 0, 1);
const valley = (x, z) => upSide(x, z) < -45 ? -6 : NET.height(x, z);
// A patch of hillside to stand on, made where the helicopter first comes down on it: people can get out there and walk about
class Field extends Ship {
  constructor(x, z) { super({ kind: 'field', x, z, half: 60, hw: 60, deep: 30, taper: 0, free: 0, house: null, ramp: null, pipes: null, rails: false, solid: [], side: 1 }); this.pos.set(x, 0, z); this.span = 85; const by = b => Math.abs(b.x - x) < 75 && Math.abs(b.z - z) < 75; this.walls = NET.SOLIDS.filter(by); this.porches = NET.PORCHES.filter(by); this.done(); }
  move() { this.pp.copy(this.pos); this.pq.copy(this.q); }
  width() { return this.hw; } level(x, z) { return valley(this.pos.x + x, this.pos.z + (z || 0)); } slope() { return 0; }
  floor(x, y, z) { if (Math.abs(x) > this.hw || Math.abs(z) > this.half) return -99; const h = this.level(x, z); if (h < -5) return -99; let f = h; for (const P of this.porches) { const l = porchAt(P, this.pos.x + x, this.pos.z + z, 0, pl); if (l) for (const q of P.parts) { if (l.x < q.x0 || l.x > q.x1 || l.z < q.z0 || l.z > q.z1) continue; const t = P.y + partY(q, l.z); if (t > f && y > t - (q === P.steps ? .9 : .35)) f = t; /* from under it the floor is a ceiling: nobody is stood up through it */ } } return f; } /* the hill is solid all the way down: nothing is under it, so somebody found below the ground is stood back on it (owner, 2 Jan: "I fell through the surrounding hill ... it's hollow") */
  out(p, r, n) { this.hitBy = null; const f = this.floor(p.x, Math.max(p.y, -4), p.z), up = f < -50 ? 0 : f + r - p.y; if (up > 0) { n.set(0, 1, 0); return up; }
    for (const b of this.walls) { const dx = p.x + this.pos.x - b.x, dz = p.z + this.pos.z - b.z; if (Math.abs(dx) + Math.abs(dz) > 24 || p.y > b.top) continue; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ex = b.a + r - Math.abs(lx), ez = b.b + r - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; /* against a house, barn, silo or shed: out through the nearer wall */
      if (ex < ez) { const k = lx < 0 ? -1 : 1; n.set(k * b.c, 0, -k * b.s); return ex; } const k = lz < 0 ? -1 : 1; n.set(k * b.s, 0, k * b.c); return ez; } return this.porchOut(p, r, n); }
  // Where the hill comes up so far under a floor or a roof that nobody can stand there, the space is shut: how far it is out of that, along the ground's own fall. o: which way, in the house's own metres
  low(P, q, x, z, r, o) { const F = (x, z) => NET.height(P.x + x * P.c + z * P.s, P.z - x * P.s + z * P.c) - P.y - partY(q, z) + q.th + (q === P.roof ? HEAD - .2 : HEAD) /* its outer edge is no more than 2.3 over the floor */, f = F(x, z), gx = (F(x + .2, z) - F(x - .2, z)) / .4, gz = (F(x, z + .2) - F(x, z - .2)) / .4, g = Math.hypot(gx, gz); if (g < .02) { o.x = 0; o.z = 1; return f > 0 ? 9 : 0; } o.x = -gx / g; o.z = -gz / g; return f / g + r; }
  // Against a front verandah: on to its floor, its roof or its steps, down from under them, out past their sides, and round its posts
  porchOut(p, r, n) {
    for (const P of this.porches) { const l = porchAt(P, this.pos.x + p.x, this.pos.z + p.z, r, pl), y = p.y - P.y; if (!l) continue;
      for (const q of P.parts) { const a = l.x - q.x0 + r, b = q.x1 + r - l.x, c = l.z - q.z0 + r, d = q.z1 + r - l.z, shut = q.low && y < partY(q, l.z) - q.th ? this.low(P, q, l.x, l.z, r, lo) : 0; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) continue; const t = partY(q, l.z), up = t + r - y, steps = q === P.steps, dn = steps || shut > 0 ? 99 : y - t + q.th + r; if (up <= 0 || dn <= 0) continue; /* the steps are solid down to the ground */
        const joint = Math.abs(l.x) < P.steps.x1 && (q === P.floor && l.z > q.z1 - r || q === P.steps && l.z < q.z0 + r), side = Math.min(a, b), m = joint && y > P.floor.y0 - .5 ? Math.min(up, dn) : Math.min(up, dn, side, d, steps ? c : 99, shut > 0 ? shut : 99); /* where the steps meet the floor there is no edge, and behind the floor is the wall of the house */
        if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === shut) n.set(lo.x * P.c + lo.z * P.s, 0, lo.z * P.c - lo.x * P.s); else if (m === side) { const k = a < b ? -1 : 1; n.set(k * P.c, 0, -k * P.s); } else { const k = m === d ? 1 : -1; n.set(k * P.s, 0, k * P.c); } return m; }
      for (const q of P.rails) { const a = l.x - q.x0 + r, b = q.x1 + r - l.x, c = l.z - q.z0 + r, d = q.z1 + r - l.z, up = q.y1 + r - y; if (a <= 0 || b <= 0 || c <= 0 || d <= 0 || up <= 0 || y < q.y0) continue; const sx = Math.min(a, b), sz = Math.min(c, d), m = Math.min(sx, sz, up); if (m === up) n.set(0, 1, 0); else if (m === sx) { const k = a < b ? -1 : 1; n.set(k * P.c, 0, -k * P.s); } else { const k = c < d ? -1 : 1; n.set(k * P.s, 0, k * P.c); } return m; }
      if (y < P.posts[0].top) for (const q of P.posts) { const a = q.r + r - Math.abs(l.x - q.x), b = q.r + r - Math.abs(l.z - q.z); if (a <= 0 || b <= 0) continue; if (a < b) { const k = l.x < q.x ? -1 : 1; n.set(k * P.c, 0, -k * P.s); return a; } const k = l.z < q.z ? -1 : 1; n.set(k * P.s, 0, k * P.c); return b; } }
    return 0;
  }
  // How a wet verandah roof is held on to, as Roof.footing. y: how high the hips are
  footing(x, z, o, y) { o.hold = 'stand'; o.far = 0; o.dx = o.dz = 0; o.deg = 0; for (const P of this.porches) { const q = P.roof, l = porchAt(P, this.pos.x + x, this.pos.z + z, 0, pl); if (!l || l.z > q.z1 || y < P.y + partY(q, l.z) - .2) continue; o.hold = q.hold; o.deg = q.deg; o.far = l.z - q.z0; o.dx = P.s; o.dz = P.c; } return o; }
  railed() { return false; } lee() { return false; } covered() { return false; } top() { return -99; } close() { return []; } open(l, o) { return o.copy(l); } route(a, b, o) { return o.copy(b); } edge() { return null; }
}
const SKIDS = [V(-1.8, -2.7, -2.6), V(1.8, -2.7, -2.6), V(-1.8, -2.7, 2.6), V(1.8, -2.7, 2.6), V(0, .4, 9.6), V(0, -.9, -4.9)];
// ---- The power lines: the curve a cable hangs in. The same sum as sag() in js/storm/linesart.js, which draws them (test/powerlines.js holds the two to each other) ----
const sag = (a, b, slack, t, out = {}) => { out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t - 4 * slack * t * (1 - t); out.z = a.z + (b.z - a.z) * t; return out; }, TIES = [[-1, -.15], [0, .5], [1, -.15]], SLACK = .7;
// r: half as thick as a cable. boxes: how many short boxes stand for one against the helicopter. cut: how many straight pieces against the winch wire. touch: how near the wire counts as on it. strain: how much pulling (metres too short, times seconds) parts the cable
// The recloser that feeds the street. dead: seconds it stays open after a trip before it closes again. shots: the trip that locks it out, off for the rest of the mission. reset: seconds without a fault after which it counts from nought again
const RECLOSE = Rescue.RECLOSE = { dead: 2, shots: 3, reset: 60 };
// The fuse that feeds a low-voltage street. blow: seconds of two phases held together that melt it. A 200 A gG fuse melts in about 1 s at 1.35 kA and 0.1 s at 2.6 kA (ABB, DIN-type HRC fuse links, time-current curves, p. 15); two phases bridged some way down a street off a 100 kVA pole transformer is taken as 2 kA, which makes 0.25 s. cool: seconds for a fuse that was nearly gone to cool right down again (a guess)
const FUSE = Rescue.FUSE = { blow: .25, cool: 10 };
// What protects a cable goes by its voltage (owner, an electrician, 2 Jan)
const PROTECT = Rescue.PROTECT = { lv: 'fuse', abc: 'fuse', hv: 'recloser' };
const LINE = { r: .045, boxes: 6, cut: 12, touch: .09, strain: 1.5 }, l_a = {}, l_b = {}, l_w = {}, l_o = { d: 0, s: 0, t: 0 };
// What it takes to part each kind: insulated mains are far stronger than a bare wire, a service line to a house is the weakest and pulls off the house
const STRAIN = { lv: 1.5, abc: 3, service: .9 };
// The street light on every pole, in the pole deck's own metres [across, up]: the steel arm as three points of a curve (start, pull, end), how thick, and the lantern's middle and size. The same numbers as ARM in js/storm/townart.js, which draws it
const LIGHT = { arm: [[.12, -2.45], [2.6, -.7], [4.5, -.45]], r: .04, lamp: [4.78, -.43], size: [.78, .17, .32], cut: 8 }, armAt = t => { const [a, b, c] = LIGHT.arm, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
const SERVICES = [['garage', 'M1', 4, 0], ['w2', 'W1', 4, 1.4], ['w1', 'M0', 4, 1.8], ['shop', 'M2', 5, 0], ['pub', 'M3', 4, 0], ['w6', 'W2', 0, 1.4], ['church', 'M4', 4, 0], ['w8', 'W6', 5, 1.8], ['canopy', 'Y', 5, 0], ['m2', 'E1', 5, 2.1], ['row', 'M2', 1, 0.35], ['m4', 'E2', 4, 0], ['ware', 'M5', 0, 0], ['m7', 'M5', 4, 1.8], ['e1', 'E2', 0, 0], ['e2', 'E3', 4, 0], ['agent', 'M1', 4, 1.8], ['news', 'M2', 6, 1.8], ['bottle', 'M3', 6, 0], ['feed', 'M2', 2, 0], ['cafe', 'M1', 0, 1.4], ['school', 'W4', 6, 0], ['fire', 'E5', 3, 0], ['x0', 'W4', 1, 1.4], ['x1', 'E3', 7, 1.5], ['x2', 'W2', 6, 1.4], ['x3', 'E2', 4, 1.5], ['x4', 'M4', 6, 0], ['x5', 'E7', 6, 1.4], ['x6', 'M0', 7, 0], ['x7', 'Y', 2, 0], ['x8', 'E1', 0, 0], ['x9', 'E7', 2, 0], ['x10', 'W0', 4, 0], ['x11', 'W1', 4, 0], ['x12', 'W2', 4, 0], ['x13', 'W3', 7, 0], ['x14', 'W4', 4, 0], ['x15', 'W6', 6, 0], ['x16', 'W7', 6, 0], ['nh1', 'W3', 5, 1.4], ['nh2', 'X', 6, 0], ['nh3', 'E3', 7, 1.8], ['wn1', 'W1', 2, 0], ['wn2', 'W2', 2, 0], ['wn3', 'W2', 6, 0], ['wn4', 'W4', 3, 0], ['wn5', 'W5', 7, 0], ['wn6', 'W6', 7, 0], ['en1', 'E2', 0, 0], ['en2', 'E3', 1, 0], ['en3', 'E6', 5, 0]];
// ---- THE POWER NETWORK: Rescue.TOWN.grid ----
// Every pole, cable and service line of the town, once. The sim builds its solid cables and its circuits from it (Town, below) and the drawing is to read the same entries. In use only when READY.network is on; until it is drawn the town has its one line down the main street (POLES)
//   poles     [{ id, i, x, z, h (top, above the water at the start), feeder, lamp: 1 | -1 | 0 (a street light on it, its arm towards +x or -x), arm (has a cross-arm), up (the run that feeds it, -1 at the transformer) }]. Poles 0 to 5 are the main street's
//   runs      [{ i, a, b (poles, or b a building's id for a service), kind: 'lv' | 'abc', service, feeder, path (every run from the transformer to this one, itself last), yaw, len }]. a is always the end the power comes from
//   spans     [{ a, b (points), slack, kind, phase, run, wire, ... }]: one for each cable drawn. A run of bare wires has four, neutral to the houses: N A B C. An insulated run is one cable with all four twisted together, phase 'ABC'. Each hangs in the curve sag(a, b, slack, t)
//   services  [{ b (building), pole, tie (which of the building's `wire` points), riser (metres of steel bracket over that point, 0 for none), run }]
//   feeders   { hv, main, west, east }. hv: the 11 kV line in from the west bank, three bare wires on tall masts, behind a recloser (Rescue.RECLOSE); everything in the town hangs off it. main, west, east: the three low-voltage streets, each on a fuse of its own (Rescue.FUSE) at the transformer on pole M0
//   poles also have mast (the 11 kV arm stands on top of it, MAST high) and supply (the transformer and its fuses hang on it)
const MAST = { top: 3, arm: 2.72, w: 1, ties: [[-.9, 2.98, 'A'], [0, 3.28, 'B'], [.9, 2.98, 'C']] }; // the 11 kV part of a tall pole, over the top of the ordinary one. Its arm lies north and south, across the line it carries. ties: [along the arm, up, phase]
const GRID = (() => {
  const H = 6.4, TIE = { lv: [[-1, 'N'], [-.45, 'A'], [.45, 'B'], [1, 'C']], up: -.15, tee: -.75, service: -.95 }, poles = [], runs = [], spans = [], services = [], by = {};
  const pole = (id, x, z, feeder, lamp, arm, mast = false) => { by[id] = { id, i: poles.length, x, z, h: H, feeder, lamp, arm, mast, supply: id === 'M0', up: -1, path: [] }; poles.push(by[id]); };
  POLES.forEach(([x, z], i) => pole('M' + i, x, z, 'main', i ? 1 : 0, true, !i)); // the main street's, where they have always stood
  [[-59.5, -96], ...[-58, -28, 2, 26.5, 47, 77, 104].map(z => [-59.2, z])].forEach(([x, z], i) => pole('W' + i, x, z, 'west', i % 2, false, !i)); [-88, -58, -28, 2, 26.5, 44, 77, 104].forEach((z, i) => pole('E' + i, i === 5 ? 52.5 /* clear of the tree there */ : 55.2, z, 'east', i % 2 ? -1 : 0, false)); pole('X', -34, -87, 'west', 0, false, true); pole('Y', 23, -86, 'east', 0, false); [-104, -148, -192].forEach((x, i) => pole('H' + i, x, -97 - i, 'hv', 0, false, true));
  const put = (A, q, kind, feeder, service, ends, slack, path) => { const p = ends[0], r = { i: runs.length, a: A.id, b: q.id, kind, service, feeder, path: [...path, runs.length], yaw: Math.atan2(p[1].x - p[0].x, p[1].z - p[0].z), len: Math.hypot(p[1].x - p[0].x, p[1].z - p[0].z) }; runs.push(r); ends.forEach(([a, b, phase], wire) => spans.push({ a, b, slack, from: A.i, to: service ? -1 : q.i, wire, kind, phase, run: r.i, path: r.path, feeder, service })); return r; }, far = (a, b) => Math.hypot(by[a].x - by[b].x, by[a].z - by[b].z);
  let hv = []; for (const [a, b] of [['H2', 'H1'], ['H1', 'H0'], ['H0', 'W0'], ['W0', 'X'], ['X', 'M0']]) { const A = by[a], B = by[b]; hv = put(A, B, 'hv', 'hv', false, MAST.ties.map(([w, y, ph]) => [{ x: A.x, y: A.h + y, z: A.z + w }, { x: B.x, y: B.h + y, z: B.z + w }, ph]), .7 * (far(a, b) / 44) * (far(a, b) / 44), hv).path; } by.M0.path = hv;
  const run = (a, b, kind) => { const A = by[a], B = by[b], feeder = B.id === 'X' || B.id === 'W0' ? 'west' : B.feeder, r = put(A, B, kind, feeder, false, kind === 'lv' ? TIE.lv.map(([w, ph]) => [{ x: A.x + w, y: A.h + TIE.up, z: A.z }, { x: B.x + w, y: B.h + TIE.up, z: B.z }, ph]) : [[{ x: A.x, y: A.h + (A.arm ? TIE.tee : TIE.up), z: A.z }, { x: B.x, y: B.h + TIE.up, z: B.z }, 'ABC']], (kind === 'lv' ? .45 : .6) * (far(a, b) / 30) * (far(a, b) / 30), A.path); B.up = r.i; B.path = r.path; };
  const string = (l, kind) => l.split(' ').reduce((a, b) => (run(a, b, kind), b)); string('M0 M1 M2 M3 M4 M5', 'lv'); string('M0 X W0 W1 W2 W3 W4 W5 W6 W7', 'abc'); string('M0 Y E0 E1 E2 E3 E4 E5 E6 E7', 'abc'); // the west street's cable goes out under the 11 kV line, the east street's across the top of the town. Bridge Street has none over it
  // Where a service ends: the tie-on point of the building, in the world. And the line to it from a pole
  const tieAt = (b, tie, riser) => { const w = b.wire[tie], c = Math.cos(b.turn), n = Math.sin(b.turn); return { x: b.x + w.x * c + w.z * n, y: b.edge + w.y + riser, z: b.z - w.x * n + w.z * c }; }, line = (b, id, tie, riser) => { const A = by[id], a = { x: A.x, y: A.h + TIE.service, z: A.z }, e = tieAt(b, tie, riser), len = Math.hypot(e.x - a.x, e.z - a.z); return { a, b: e, slack: .013 * len, len }; };
  // [building, pole, tie-on point, riser]. Worked out once by feedback/reviews/power-net-rc2/plan.js: the shortest that clears every roof, verandah, tree, light and place where somebody waits
  for (const [b, p, tie, riser] of SERVICES) { const l = line(TOWN.by[b], p, tie, riser), A = by[p]; services.push({ b, pole: p, tie, riser, run: put(A, { id: b }, 'abc', A.feeder, true, [[l.a, l.b, 'ABC']], l.slack, A.path).i }); }
  // Is there a cable or a street light over this place, within 2 m of it on the plan and higher than y?
  const over = (x, z, y, r = 2) => spans.some(({ a, b }) => { const X = b.x - a.x, Z = b.z - a.z, t = clamp(((x - a.x) * X + (z - a.z) * Z) / (X * X + Z * Z), 0, 1); return Math.max(a.y, b.y) + .5 > y && Math.hypot(a.x + X * t - x, a.z + Z * t - z) < r; }) || poles.some(p => p.h + .5 > y && Math.abs(z - p.z) < r + .2 && (Math.abs(x - p.x) < r || p.lamp && (x - p.x) * p.lamp > 0 && (x - p.x) * p.lamp < 5.2 + r));
  return { poles, runs, spans, services, feeders: { hv: {}, main: {}, west: {}, east: {} }, source: 'H2', supply: 'M0', by, line, over };
})(); TOWN.grid = GRID;
// Places on a building to put somebody down or to wait: every 2.5 m over what can be stood on, along the ridge of what can only be sat on or held. Clear of the chimneys and huts, 0.8 m in from the edge. open: no cable, street light or tree within 2 m of it on the plan and over its height
function spots(b) {
  const l = [], c = Math.cos(b.turn), n = Math.sin(b.turn), put = (f, x, z) => { const y = f.id.startsWith('roof') ? roofY(b.roof, x, z) : f.ledge ? ledgeY(b.ledges.find(q => q.id === f.id), x, z) : f.y1; if (b.solid.some(q => !q.air && q.y1 > y + .05 && q.y0 < y + 1.8 && x > q.x0 - .5 && x < q.x1 + .5 && z > q.z0 - .5 && z < q.z1 + .5)) return; const wx = b.x + x * c + z * n, wz = b.z - x * n + z * c, top = b.edge + y; l.push({ on: f.id, x, z, y, hold: f.hold, open: !TREES.some(([tx, tz, h]) => h > top && Math.max(Math.abs(tx - wx), Math.abs(tz - wz)) < 4.3) && !(READY.network ? GRID.over(wx, wz, top) : POLES.some(([px, pz, h], i) => h + .5 > top && (wx > px - 3.1 && wx < px + 3.1 && wz > pz - 2 && wz < (POLES[i + 1] ? POLES[i + 1][1] : pz) + 2 || wx > px - 2 && wx < px + 7.2 && Math.abs(wz - pz) < 2.2))) }); };
  for (const f of b.surfaces) { if (f.hold !== 'stand') continue; const nx = Math.max(1, Math.floor((f.x1 - f.x0 - 1.6) / 2.5) + 1), nz = Math.max(1, Math.floor((f.z1 - f.z0 - 1.6) / 2.5) + 1); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) put(f, nx > 1 ? f.x0 + .8 + (f.x1 - f.x0 - 1.6) * i / (nx - 1) : (f.x0 + f.x1) / 2, nz > 1 ? f.z0 + .8 + (f.z1 - f.z0 - 1.6) * j / (nz - 1) : (f.z0 + f.z1) / 2); }
  const r = b.roof, e = r.ridge; if (e && r.deg > HOLD.stand) { const f = b.surfaces[0], n_ = Math.max(1, Math.floor((e.z1 - e.z0 - 1.6) / 2) + 1); for (let j = 0; j < n_; j++) put(f, e.x0, n_ > 1 ? e.z0 + .8 + (e.z1 - e.z0 - 1.6) * j / (n_ - 1) : (e.z0 + e.z1) / 2); } return l;
}
// The nearest points of two straight stretches, p1 to q1 and p2 to q2: o.d how far apart, o.s and o.t how far along each
function between(p1, q1, p2, q2, o) {
  const ax = q1.x - p1.x, ay = q1.y - p1.y, az = q1.z - p1.z, bx = q2.x - p2.x, by = q2.y - p2.y, bz = q2.z - p2.z, rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z, a = ax * ax + ay * ay + az * az, e = bx * bx + by * by + bz * bz, f = bx * rx + by * ry + bz * rz; let s = 0, t = 0;
  if (a > 1e-9 || e > 1e-9) { if (a <= 1e-9) t = clamp(f / e, 0, 1); else { const c = ax * rx + ay * ry + az * rz; if (e <= 1e-9) s = clamp(-c / a, 0, 1); else { const b = ax * bx + ay * by + az * bz, den = a * e - b * b; s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0; t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); } } } }
  o.s = s; o.t = t; o.d = Math.hypot(rx + ax * s - bx * t, ry + ay * s - by * t, rz + az * s - bz * t); return o;
}
class Town {
  constructor(s) {
    const f = this.f = FLOOD[s.weather]; this.decks = []; this.by = {};
    const net = this.net = READY.network ? GRID : null; for (const b of TOWN.list) { const { id } = b, sv = net && net.services.find(q => q.b === id && q.riser), w = sv && b.wire[sv.tie], d = new Roof({ id, type: b.kind, x: b.x, z: b.z, yaw: b.turn, hw: b.hw, half: b.half, h: b.edge, ...b.row, solid: sv ? [...b.solid, box(w.x - .04, w.x + .04, w.y - .3, w.y + sv.riser, w.z - .04, w.z + .04, { riser: 1, slab: 1 })] : b.solid, plan: b }); this.by[id] = d; this.decks.push(d); }
    // each pole carries the wires on to the next one. In the whole network (net) the cables have decks of their own instead, since most do not run along the street
    (net ? net.poles.map(p => [p.x, p.z, p.h, p]) : POLES).forEach(([x, z, h, P], i) => { const n = !net && POLES[i + 1], k = P ? P.lamp : 1, solid = P && !P.arm ? [] : [box(-1.1, 1.1, -.5, -.3, -.12, .12, { arm: 1, air: 1 })]; if (P && P.mast) solid.push(box(-.13, .13, -.02, MAST.top, -.13, .13, { mast: 1, slab: 1 }), box(-.12, .12, MAST.arm - .1, MAST.arm + .1, -MAST.w, MAST.w, { arm: 1, air: 1, hv: 1 })); if (P && P.supply) solid.push(box(-.95, -.15, -2.6, -1.3, -.4, .4, { tank: 1, slab: 1 })); if (n) TIES.forEach(([w, up], k) => { for (let j = 0; j < LINE.boxes; j++) { const t0 = j / LINE.boxes, t1 = (j + 1) / LINE.boxes, y0 = up - 4 * SLACK * t0 * (1 - t0), y1 = up - 4 * SLACK * t1 * (1 - t1); solid.push(box(w - .06, w + .06, Math.min(y0, y1) - .06, Math.max(y0, y1) + .06, t0 * (n[1] - z), t1 * (n[1] - z), { wire: 1, air: 1, n: k })); } }); /* each cable, in short boxes along the curve it hangs in: what the helicopter meets is what is drawn */ if (k) { for (let j = 0; j < LIGHT.cut; j++) { const p = armAt(j / LIGHT.cut), q = armAt((j + 1) / LIGHT.cut); solid.push(box(Math.min(k * p[0], k * q[0]), Math.max(k * p[0], k * q[0]), Math.min(p[1], q[1]) - LIGHT.r, Math.max(p[1], q[1]) + LIGHT.r, -LIGHT.r, LIGHT.r, { lamp: 1 })); } solid.push(box(k * LIGHT.lamp[0] - LIGHT.size[0] / 2, k * LIGHT.lamp[0] + LIGHT.size[0] / 2, LIGHT.lamp[1] - LIGHT.size[1] / 2, LIGHT.lamp[1] + LIGHT.size[1] / 2, -LIGHT.size[2] / 2, LIGHT.size[2] / 2, { lamp: 1 })); } /* the street light: solid to the rotor, the hull, the wire, the hook and a body */
      const o = new Roof({ id: 'pole' + i, type: 'pole', x, z, yaw: 0, hw: .16, half: .16, h, bare: true, solid }); o.cross = !P || P.arm; o.grid = P || null; if (k) { o.arm = Array.from({ length: LIGHT.cut + 1 }, (_, j) => { const p = armAt(j / LIGHT.cut); return { x: x + k * p[0], y: h + p[1], z }; }); o.arm.push({ x: x + k * (LIGHT.lamp[0] + LIGHT.size[0] / 2), y: h + LIGHT.lamp[1], z }); } this.decks.push(o); });
    TREES.forEach(([x, z, h], i) => this.decks.push(new Roof({ id: 'tree' + i, type: 'tree', x, z, yaw: i * 1.3, hw: .28, half: .28, h: h - 2.6, bare: true, solid: [box(-2.3, 2.3, -.6, 2.6, -2.3, 2.3, { leaves: 1, air: 1 })] })));
    this.poles = this.decks.filter(d => d.type === 'pole'); this.spans = []; this.downed = []; this.feeders = {}; for (const f of net ? Object.keys(net.feeders) : ['main']) this.feeders[f] = { id: f, faults: 0, faultT: -1e9, again: null, out: false }; if (net) this.string(net); else POLES.forEach(([x, z, h], i) => { const n = POLES[i + 1]; if (n) TIES.forEach(([w, up], wire) => this.spans.push({ a: { x: x + w, y: h + up, z }, b: { x: n[0] + w, y: n[2] + up, z: n[1] }, slack: SLACK, from: i, to: i + 1, wire, cut: false, kind: 'lv', live: true, phase: 'ABC'[wire], feeder: 'main', run: i, path: Array.from({ length: i + 1 }, (_, j) => j), deck: this.poles[i] })); /* kind: 'lv' bare low voltage (these), 'hv' bare high voltage, 'abc' insulated. live: is there power on it. phase: 'A', 'B', 'C' or 'N'. A bare live one can kill (Town.circuit); insulated, or dead, only catches the wire */ }); // every cable, pole to pole: the drawing (js/storm/linesart.js) is made from this list
    this.roofs = this.decks.filter(d => !d.bare && d.type !== 'bridge'); this.bridge = this.by.bridge; this.stuck = STUCK; this.lamps = LAMPS; this.bed = -BED;
    s.sea.more = (x, z, t, o) => { o.h += this.level(t); flow(x, z, t, f.run, F); o.vx += F.x; o.vz += F.z; };
  }
  // Hang the cables of the network: a deck for each run, laid along it, with the short boxes of its cables. Nothing else of it is solid, and nobody can be on it
  string(net) {
    for (const r of net.runs) { const L = net.spans.filter(x => x.run === r.i), A = net.by[r.a], c = Math.cos(r.yaw), n = Math.sin(r.yaw), solid = []; for (const x of L) { const at = (x.a.x - A.x) * c - (x.a.z - A.z) * n, y = t => x.a.y - A.h + (x.b.y - x.a.y) * t - 4 * x.slack * t * (1 - t); for (let j = 0; j < LINE.boxes; j++) { const t0 = j / LINE.boxes, t1 = (j + 1) / LINE.boxes; solid.push(box(at - .06, at + .06, Math.min(y(t0), y(t1)) - .06, Math.max(y(t0), y(t1)) + .06, t0 * r.len, t1 * r.len, { wire: 1, air: 1, n: x.wire })); } }
      const d = new Roof({ id: 'run' + r.i, type: 'line', x: A.x, z: A.z, yaw: r.yaw, hw: .01, half: .01, h: A.h, deep: .1, bare: true, solid }); d.solid = d.solid.filter(b => !b.body); d.run = r; this.decks.push(d);
      for (const x of L) this.spans.push({ ...x, cut: false, live: x.phase !== 'N', deck: d, tie: r.service ? this.by[r.b] : null, la: V(x.a.x - A.x, x.a.y - A.h, x.a.z - A.z), lb: r.service ? (q => { const w = this.by[r.b].plan.wire[q.tie]; return V(w.x, w.y + q.riser, w.z); })(net.services.find(q => q.run === r.i)) : V(x.b.x - net.by[r.b].x, x.b.y - net.by[r.b].h, x.b.z - net.by[r.b].z) /* where its ends are tied, in the metres of what they are tied to */ }); }
    this.inRun = net.runs.map(r => this.spans.filter(x => x.run === r.i));
  }
  // Has this cable power on it, its own break apart? Not while its recloser is open, nor past a place where what feeds it is down. The neutral never has
  fed(x) { if (x.off || x.phase === 'N' || PROTECT[x.kind] === 'fuse' && this.feeders[x.feeder].out) return false; if (!this.net) return true; for (const r of x.path) { if (r === x.run) continue; const L = this.inRun[r]; if (L[0].kind === 'abc' ? !this.lineUp(L[0]) : !L.some(y => y.phase !== 'N' && x.phase.includes(y.phase) && this.lineUp(y))) return false; } return true; }
  // After anything came down: what is past it is dead, and so are ends that hung live in the water there
  energise() { for (const x of this.spans) x.live = this.fed(x); this.downed = this.downed.filter(D => this.fed(D.sp)); for (const f in this.feeders) { const A = this.feeders[f].again; if (A) A.ends = A.ends.filter(D => { D.sp.off = false; const k = this.fed(D.sp); D.sp.off = true; return k; }); } }
  // Is the street light on pole i lit? It is fed from the run that comes to its pole, on one of the three phases
  lit(i) { const o = this.poles[i]; if (!o || o.gone || !o.arm) return false; if (!this.net) return this.spans.every(x => x.from >= i || !x.cut && x.live); return this.power(i); }
  // Is there power at pole i of the network?
  power(i) { const up = this.net.poles[i].up; if (up < 0) return !this.feeders.main.out && this.spans.some(x => x.to === i && x.kind === 'hv' && x.live && this.lineUp(x)); const L = this.inRun[up], x = L[0].kind === 'abc' ? L[0] : L.find(y => y.phase === 'ABC'[i % 3]); return this.lineUp(x) && x.live; }
  // A pole has gone over, or lost a cross-arm (bare: 'lv' or 'hv', what it carried): what was tied to it comes down, and parts beside it
  loose(s, o, bare = false) { for (const x of this.spans) { const a = this.poles[x.from] === o, b = !a && this.poles[x.to] === o; if (!a && !b || x.cut || bare && x.kind !== bare) continue; this.part(s, x, a ? .1 : .9); } }
  // ---- A pole that goes over ----
  // It snaps at the ground and turns about its foot, held there by splinters: a stick of wet timber that gathers speed as it falls (x, z: the way it goes; w: how fast it is struck over, radians a second). What was tied to it comes down with it.
  // Ten points along it: each has its weight, and under water its lift (timber floats) and the drag of the water. It comes to rest on a roof or a tree if it meets one, else on the water, and rides up with the flood
  topple(s, o, x, z, w = .5) {
    if (o.felled || o.gone) return; const n = Math.hypot(x, z), p = o.pos; if (n < .05) { x = 1; z = 0; } else { x /= n; z /= n; } o.felled = { t: s.t, x, z, a: .03, w, foot: { x: p.x, y: -BED, z: p.z }, L: p.y + BED, top: o.grid && o.grid.mast ? MAST.top : 0 }; o.arm = null; o.timber = null; o.span = p.y + BED + 8; s.emit('snap', p, 1); this.loose(s, o);
  }
  fall(s, o) {
    const F = o.felled, N = 10, full = F.L + F.top, sn = Math.sin(F.a), c = Math.cos(F.a), lv = this.level(s.t); let m = 0, I = 0; for (let i = 1; i <= N; i++) { const r = full * i / N, wet = F.foot.y + r * c < lv, v = r * F.w; I += r * r; m += r * (9.81 * sn * (wet ? -.67 /* timber at 0.6 of water */ : 1) - (wet ? 2.6 * v * Math.abs(v) : 0)); } const fast = Math.abs(F.w) * full; F.w += m / I * DT; F.w *= 1 - DT * .4; const a0 = F.a; F.a = clamp(F.a + F.w * DT, 0, 1.62);
    if (F.w > 0) { let on = null; const px = r => t1.set(F.foot.x + F.x * Math.sin(F.a) * r, F.foot.y + Math.cos(F.a) * r, F.foot.z + F.z * Math.sin(F.a) * r); for (const d of this.decks) { if (d === o || d.gone || d.type === 'line' || Math.abs(d.pos.x - F.foot.x) + Math.abs(d.pos.z - F.foot.z) > d.span + full * 1.5) continue; for (let r = 1; r <= full; r += .5) { const l = d.local(px(r), t2); if (d.bare ? d.type !== 'bridge' && Math.abs(l.x) < d.hw + .16 && Math.abs(l.z) < d.half + .16 && l.y < 0 && l.y > -d.deep : (Math.abs(l.x) < d.hw && Math.abs(l.z) < d.half || d.ledgeAt(l.x, l.z)) && l.y < d.level(l.x, l.z) + .14 && l.y > -d.deep) { on = { d, r, p: t1.clone() }; break; } } if (on) break; }
      if (on) { const v = F.w * on.r; F.a = a0; F.w = v > 1.2 ? -F.w * .12 : 0; if (v > 1.2) { on.d.quake = Math.max(on.d.quake || 0, Math.min(1, v * .15)); s.emit('smash', on.p, clamp(v / 6, .3, 1)); } } }
    o.q.setFromAxisAngle(t2.set(F.z, 0, -F.x), F.a); o.pos.set(0, F.L, 0).applyQuaternion(o.q); o.pos.x += F.foot.x; o.pos.y += F.foot.y; o.pos.z += F.foot.z; o.done();
    if (!F.wet && F.a > .6 && o.pos.y < lv + .2) { F.wet = true; if (fast > 2) s.emit('splash', t1.set(o.pos.x, lv, o.pos.z), 1); }
    if (fast > 1.5) for (const d of s.dolls) { if (d.own ? d.mode === 'dead' || d.mode !== 'off' && d.mode !== 'free' : d.state === 'lost' || d.state === 'safe' || d.state === 'aboard' || d.state === 'boarding') continue; const q = d.f.c, X = o.pos.x - F.foot.x, Y = o.pos.y - F.foot.y, Z = o.pos.z - F.foot.z, e = full / F.L, u = clamp(((q.x - F.foot.x) * X + (q.y - F.foot.y) * Y + (q.z - F.foot.z) * Z) / (F.L * F.L), 0, e); if (Math.hypot(F.foot.x + X * u - q.x, F.foot.y + Y * u - q.y, F.foot.z + Z * u - q.z) > .42) continue; const v = Math.abs(F.w) * u * F.L, by = V(F.x * v * Math.cos(F.a), -v * Math.sin(F.a), F.z * v * Math.cos(F.a)); if (v > 3.5) s.harmKill(d, 'pole', by, v); else if (v > 1) s.knock(d, by.multiplyScalar(.6), 1.2); } // under a falling pole
  }
  // How far the water has come up
  level(t) { return this.f.rise * clamp(t / this.f.T, 0, 1); }
  // Something to sit on and hold: it stays where it is, and the water comes up to it
  perch([x, y, z]) { const at = V(x, y, z); return { home: V(x, 0, z), pos: at, k: 1, perch: true, point: (a, o) => o.copy(at), velAt: (p, o) => o.set(0, 0, 0) }; }
  // ---- Houses that go ----
  // A timber house floats once the water is high enough up its walls. Which ones go, and when, is different every time. It creaks and shifts for a few seconds, tears off
  // its footings, swings out into the street and rides down it, grinding along whatever it meets, and it takes anyone on its roof with it. It comes to bits as it goes:
  // against another house, which may go too, or on the piers of the bridge.
  fates(s) {
    const l = this.decks.filter(d => d.type === 'house' && d.pos.z < 60 && Math.abs(d.pos.x) < 75), n = Math.min(l.length, { squall: 2, storm: 3, monster: 4 }[s.weather]); let t = 40 + Dice.roll() * 45; this.weak = [];
    for (let i = 0; i < n; i++) { const d = l.splice(Dice.roll() * l.length | 0, 1)[0]; d.fate = { at: t, phase: 0, dmg: 0 }; this.weak.push(d); t += 45 + Dice.roll() * 60; }
    // what they break up into, kept out of sight until then. Any house might be shaken loose by one that hits it, so there is a stock to draw on
    this.bits = []; for (let i = 0; i < 40; i++) { const slab = i % 3 === 0, b = new Rigid(slab ? 90 : 40, V(1, 1, 1).multiplyScalar(slab ? 60 : 24), V(0, -900, 0)); b.kind = slab ? 'slab' : 'plank'; b.r = slab ? .9 : .45; b.home = s.site; b.roam = 1e9; b.i = 60 + i; b.lap = 0; b.adrift = b.stowed = true; b.stock = true; s.junk.push(b); this.bits.push(b); }
  }
  // Throw some wreckage off a house
  spill(s, d, n) { for (const b of this.bits) { if (!n) return; if (!b.stowed) continue; n--; const x = (Dice.roll() - .5) * 2 * d.hw, z = (Dice.roll() - .5) * 2 * d.half; b.stowed = false; b.tint = d.id; b.pos.copy(d.world(x, -.4, z, t1)); b.v.set(d.fate.v.x + x * .5, 1.5 + Dice.roll() * 2, d.fate.v.z + z * .4); b.q.setFromAxisAngle(UP, Dice.roll() * 6); b.w.set(Dice.roll() - .5, Dice.roll() - .5, Dice.roll() - .5).multiplyScalar(3); } }
  // ---- The live wire ----
  // One of the poles in the main street has a wrecked transformer on it, a different pole each time, with a wire hanging off it into the water. It arcs every second or so,
  // and each time the water round the end of it is live: strongest at the wire, gone five metres off. A jolt locks the muscles and takes strength out of whoever is in the
  // water there. Two or three in a row, or arms with nothing left in them, or touching the wire itself, is the end. Standing in the water is no better than swimming in it. On a roof, a boat or the winch clear of the water nothing happens.
  shock(s, t) {
    const L = this.live, E = L.e, d = L.d; E.x = d.home.x + 2.6 + Math.sin(t * .7) * .7; E.z = d.home.z + 3.4 + Math.sin(t * .43) * 1; if (!this.net || d.felled || this.power(+d.id.slice(4))) this.zaps(s, t, L); else L.k = 0; /* dead with its street */ for (const D of this.downed) this.zaps(s, t, D); /* and the ends of any cable that has come down since */
  }
  zaps(s, t, L) {
    const E = L.e; E.y = s.sea.at(E.x, E.z, t, {}).h; L.k = Math.max(0, L.k - DT * 5);
    const wetIn = q => (q.wet > .15 || q.g && Math.max(q.p.fL.sub, q.p.fR.sub) > .1) && !q.raft && q.p.hL.w !== 0 /* swimming, or stood with their feet in it */, far = q => Math.hypot(q.f.c.x - E.x, q.f.c.z - E.z);
    for (const q of s.swimmers) if (q.mode !== 'dead' && wetIn(q) && far(q) < .75) { s.emit('zap', q.f.c, 1.4); s.die(q); }
    for (const q of s.people) if (!/^(lost|safe|aboard)$/.test(q.state) && wetIn(q) && far(q) < .75) { s.emit('zap', q.f.c, 1.4); q.shockT = t; s.slay(q); }
    if (t < L.next) return; L.next = t + .7 + Dice.roll() * 1.1; L.k = 1; s.emit('arc', E, 1);
    for (const q of s.dolls) { if (q.mode === 'dead' || q.state === 'lost' || q.state === 'safe' || !wetIn(q)) continue; const n = far(q); if (n > 5) continue; const k = 1 - n / 5; s.emit('zap', q.f.c, k);
      q.down = Math.max(q.down || 0, .35 + k * .9); q.rise = 0; q.shockT = t; for (const p of q.all) { p.vx += (Dice.roll() - .5) * 3 * k; p.vy += Dice.roll() * 1.4 * k; p.vz += (Dice.roll() - .5) * 3 * k; }
      if (q.own) s.as(q, () => { if (k > .3) s.letGo(); s.rail.L = s.rail.R = null; q.haul = null; s.grip = Math.max(0, s.grip - .1 - .34 * k); if (s.grip <= .01) s.die(q); }); else q.warm = Math.max(.02, q.warm - .05 - .16 * k); }
  }
  // ---- The power lines ----
  // Is this cable still up?
  lineUp(sp) { if (sp.cut) return false; const a = this.poles[sp.from], b = this.poles[sp.to]; return !(a && a.gone) && !(b && b.gone) && sp.deck.solid.some(x => x.wire && x.n === sp.wire); }
  // Once a step. The helicopter, its winch wire, the hook and whoever is on it are one piece of metal that is earthed nowhere. On ONE live bare cable nothing happens to them: the wire is caught there (lineStrike) and that is all.
  // They die when a circuit is made (circuit): the wire or their bodies on a live cable while any of it is earthed - in the water, on a roof, the ground, a vehicle, a street-light arm, or a pole or its cross-arm (wet timber stood in flood water). Nobody is warned.
  // Two cables of different phase at once is a short circuit: a big flash, whoever hangs free on the wire is spared (owner, an electrician, 2 Jan). On low voltage a clash is only that; held together they blow the fuse (fuse). High voltage trips, and closes again 2 s later (trip).
  // A touch of the wire counts, and so does having gone from one side of a cable to the other since the last step, so a wire moving fast cannot skip through
  lines(s, t) {
    const L = this.spans; if (!L.length) return; const C = s.cable, n = C.length, top = s.hoistNow, k = s.hook, wire = !s.wireOff && s.L > 2.6, on = [], hits = []; let near = null, x0 = top.x, x1 = top.x, z0 = top.z, z1 = top.z, y0 = top.y; for (const q of C) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); y0 = Math.min(y0, q.y); }
    for (const d of s.dolls) if (d.cableHit) { hits.push([d, d.cableHit]); d.cableHit = null; } // whoever touched one with their own body in the step before
    for (const sp of L) {
      if (!this.lineUp(sp)) { sp.side = null; sp.left = false; continue; } const a = sp.a, b = sp.b, ax = Math.min(a.x, b.x), bx = Math.max(a.x, b.x), az = Math.min(a.z, b.z), bz = Math.max(a.z, b.z), lo = Math.min(a.y, b.y) - sp.slack, hi = Math.max(a.y, b.y);
      for (const d of s.dolls) { const c = d.f.c; if (c.x < ax - 1.4 || c.x > bx + 1.4 || c.z < az - 1.4 || c.z > bz + 1.4 || c.y < lo - 1.4 || c.y > hi + 1.4 || d.inside || (d.own ? d.mode !== 'free' && d.mode !== 'off' && d.mode !== 'held' && d.mode !== 'dead' : d.state === 'aboard' || d.state === 'boarding' || d.state === 'leaving' || d.state === 'safe')) continue; (near || (near = [])).push([d, sp]); }
      if (!wire || x1 < ax - 1.6 || x0 > bx + 1.6 || z1 < az - 1.6 || z0 > bz + 1.6 || y0 > hi + 1.6 || top.y < lo - 1.6) { sp.side = null; sp.left = false; continue; }
      let best = 9, u = 0, wx = 0, wz = 0; for (let j = 0; j < LINE.cut; j++) { sag(a, b, sp.slack, j / LINE.cut, l_a); sag(a, b, sp.slack, (j + 1) / LINE.cut, l_b); for (let i = 0; i < n; i++) { const p = i ? C[i - 1] : top, q = C[i]; between(p, q, l_a, l_b, l_o); if (l_o.d < best) { best = l_o.d; u = (j + l_o.t) / LINE.cut; wx = p.x + (q.x - p.x) * l_o.s; wz = p.z + (q.z - p.z) * l_o.s; } } }
      const pc = sag(a, b, sp.slack, u, l_a), len = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len, side = (wx - pc.x) * nx + (wz - pc.z) * nz >= 0 ? 1 : -1, through = k.y < pc.y - .05 && top.y > pc.y + .05 && u > .004 && u < .996 && best < 2.5, was = sp.side; sp.side = through ? side : null; const over = was && sp.side && was !== sp.side; if (over || best > LINE.touch * 3) sp.left = false; /* left: it has just been lifted off this one and may still brush it, which does not catch it again */
      if (best < LINE.touch || over) { on.push({ sp, p: { x: pc.x, y: pc.y, z: pc.z } }); if (!s.lineCatch && !sp.left) { const lead = (top.x - k.x) * nx + (top.z - k.z) * nz, ts = Math.sign((top.x - pc.x) * nx + (top.z - pc.z) * nz), ks = Math.sign((k.x - pc.x) * nx + (k.z - pc.z) * nz); this.lineStrike(s, sp, u, !over && ts === ks && ts ? -ts /* all of the wire is on this side of it: that is the side it came from */ : Math.abs(lead) > .05 ? Math.sign(lead) : was ? -was : -side); } /* which way the wire was going: the winch leads and the hook trails */ }
    }
    s.cableNear = near; { const c = s.lineCatch; if (c && this.lineUp(c.sp) && !on.some(o => o.sp === c.sp)) on.push({ sp: c.sp, p: c.p }); } /* caught over one, it lies on it */ this.circuit(s, on, hits);
    const c = s.lineCatch; if (c) { // caught, it stays caught however the hook swings under the cable. It comes off one way: the helicopter goes back over the cable to the side the wire came from, half a metre and more, and the wire lifts off the way it went on
      const p = c.p, free = (top.x - p.x) * c.n.x + (top.z - p.z) * c.n.z > -.5; c.free = free ? 0 : c.free + DT;
      if (s.wireOff || !this.lineUp(c.sp) || c.free > .3) { if (c.pull > 0) s.letRun(); s.lineCatch = null; for (const sp of L) { sp.side = null; if (c.free > .3) sp.left = true; } }
      else { const e = Math.hypot(top.x - p.x, top.y - p.y, top.z - p.z) + Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z) - s.L; c.pull = e; c.strain = e > .25 ? c.strain + DT * Math.min(e, 3) : Math.max(0, c.strain - DT * .5); if (c.strain > (this.net ? STRAIN[c.sp.service ? 'service' : c.sp.kind] : LINE.strain)) { this.part(s, c.sp, c.sp.service ? .9 : c.u); s.lineCatch = null; s.letRun(); for (const sp of L) sp.side = null; } } // pulled on hard enough, for long enough, it is the power cable that parts. Nothing else ever damages one
    }
  }
  // The winch wire has met a cable at u along it: it is caught over it there. Bare and live, there is one small spark as the wire takes the cable's voltage; nothing is marked or damaged
  lineStrike(s, sp, u, push = 1) {
    const a = sp.a, b = sp.b, len = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / len, nz = (b.x - a.x) / len, p = sag(a, b, sp.slack, u, {}); s.lineHits = (s.lineHits || 0) + 1;
    if (this.bare(sp) && s.events.length < 60) s.events.push({ type: 'line', x: p.x, y: p.y, z: p.z, s: .3, to: [], dir: { x: nx * push, z: nz * push }, k: .3 });
    s.lineCatch = { p, sp, u, n: { x: nx * push, z: nz * push } /* the way the wire was going when it met the cable */, t: s.t, strain: 0, free: 0, pull: 0 };
  }
  // Does a touch of this cable put its voltage on what touches it? Not an insulated one, and not one with no power on it
  bare(sp) { return sp.live !== false && sp.kind !== 'abc'; }
  // Everybody who is one piece of metal with the winch wire: on the hook, clipped to it, carried, in the basket, with the hook in their hands out of the helicopter, or held by one of those
  onWire(s) {
    const k = s.hook, l = s.lead, W = []; for (const q of [l && l.mode === 'off' ? l : null, s.carry, s.hung, s.hung2, ...s.swimmers.filter(q => !k.w && q.mode === 'free' && Math.min(Math.hypot(q.p.hL.x - k.x, q.p.hL.y - k.y, q.p.hL.z - k.z), Math.hypot(q.p.hR.x - k.x, q.p.hR.y - k.y, q.p.hR.z - k.z)) < .3)]) if (q && !W.includes(q) && (q.own ? q.mode !== 'dead' : q.state !== 'lost')) W.push(q);
    for (const d of s.people) if (d.state === 'held' && d.by && W.includes(d.by) && !W.includes(d)) W.push(d); return W;
  }
  // Where the wire and those on it are earthed, or null: one of them in the water or stood on anything; the wire or the hook in the water; the hook lying on a roof or the ground; the wire on the steel arm of a street light, or on a wet pole or its cross-arm
  earthed(s, W) {
    for (const d of W) if (d.g || d.wet > .15 || this.onPole(d)) return d.f.c; const C = s.cable, k = s.hook, top = s.hoistNow; if (s.wireOff || s.L < 2.6) return null;
    for (const q of C) if (q.y < s.sea.at(q.x, q.z, s.t, l_w).h) return q;
    for (const v of s.decks) { if (v.gone || !v.floor || Math.abs(k.x - v.pos.x) + Math.abs(k.z - v.pos.z) > (v.span || v.half * 2) + 2) continue; const l = v.local(k, t1), f = v.floor(l.x, l.y + .6, l.z); if (f > -50 && l.y - f < .25 && l.y - f > -.6) return k; }
    for (const o of this.poles) { if (o.gone || Math.abs(top.x - o.pos.x) > 14 && Math.abs(k.x - o.pos.x) > 14 || Math.min(Math.abs(top.z - o.pos.z), Math.abs(k.z - o.pos.z)) > 14) continue; for (const [a, b, r] of this.timber(o)) for (let i = 0; i < C.length; i++) { between(i ? C[i - 1] : top, C[i], a, b, l_o); if (l_o.d < r + .03) return { x: a.x + (b.x - a.x) * l_o.t, y: a.y + (b.y - a.y) * l_o.t, z: a.z + (b.z - a.z) * l_o.t }; } }
    for (const o of this.poles) { if (o.gone || !o.arm || Math.abs(top.x - o.pos.x) > 14 && Math.abs(k.x - o.pos.x) > 14 || Math.min(Math.abs(top.z - o.pos.z), Math.abs(k.z - o.pos.z)) > 14) continue; for (let j = 0; j < o.arm.length - 1; j++) for (let i = 0; i < C.length; i++) { between(i ? C[i - 1] : top, C[i], o.arm[j], o.arm[j + 1], l_o); if (l_o.d < LINE.touch + .06) { const a = o.arm[j], b = o.arm[j + 1]; return { x: a.x + (b.x - a.x) * l_o.t, y: a.y + (b.y - a.y) * l_o.t, z: a.z + (b.z - a.z) * l_o.t }; } } }
    return null;
  }
  // The timber of a pole: [from, to, how thick], the pole itself and its cross-arm. Wet, and stood in flood water, it is earth
  timber(o) { const p = o.pos; if (o.felled) return [[o.felled.foot, p, .16]]; return o.timber || (o.timber = [[{ x: p.x, y: p.y - 12, z: p.z }, { x: p.x, y: p.y, z: p.z }, .16], [{ x: p.x - 1.1, y: p.y - .4, z: p.z }, { x: p.x + 1.1, y: p.y - .4, z: p.z }, .12]].slice(0, o.cross ? 2 : 1).concat(o.grid && o.grid.mast ? [[{ x: p.x, y: p.y, z: p.z }, { x: p.x, y: p.y + MAST.top, z: p.z }, .13], [{ x: p.x, y: p.y + MAST.arm, z: p.z - MAST.w }, { x: p.x, y: p.y + MAST.arm, z: p.z + MAST.w }, .12]] : [])); }
  // Is any of this body against a pole or its cross-arm?
  onPole(d) { const c = d.f.c; for (const o of this.poles) { if (o.gone || Math.abs(c.x - o.pos.x) > 2.6 || Math.abs(c.z - o.pos.z) > 1.6 || c.y > o.pos.y + 1.6) continue; for (const [a, b, r] of this.timber(o)) for (const q of d.all) { between(q, q, a, b, l_o); if (l_o.d < r + .14) return true; } } return false; }
  // HIGH VOLTAGE (no such cable in the town yet). Two phases bridged is a fault: a flash, and the recloser opens at once. No power from cable `from` on, all three: the street lights past it go out (linesart.js fed), a cable there only catches the wire, and an end of one in the water is dead.
  // RECLOSE.dead seconds later it closes: all of that is live again. Still bridged, that is the next fault, at once. The third fault (RECLOSE.shots) locks it out, and it stays off; RECLOSE.reset seconds without one and it counts from nought.
  // With the line dead a wire that swings on and off makes no more faults, so there is one at most to each time it closes
  // Each feeder opens on its own. L: the cables that were bridged
  trip(s, L) { for (const f of new Set(L.map(x => x.feeder))) this.open(s, this.feeders[f], new Set(L.filter(x => x.feeder === f).map(x => x.run))); }
  open(s, F, at) {
    const A = F.again || { off: new Set(), ends: [] }; for (const x of this.spans) if (x.live && (this.net || PROTECT[x.kind] === 'recloser') && x.path.some(r => at.has(r))) { x.live = false; x.off = true; A.off.add(x); } this.downed = this.downed.filter(D => { if (!A.off.has(D.sp)) return true; A.ends.push(D); return false; });
    F.faults = s.t - F.faultT > RECLOSE.reset ? 1 : F.faults + 1; F.faultT = s.t; s.lineTrips = (s.lineTrips || 0) + 1; A.t = s.t + RECLOSE.dead; if (F.faults < RECLOSE.shots) F.again = A; else { F.again = null; F.out = s.lineOut = true; } }
  // A low-voltage street hangs off one fuse at the transformer. Two phases that only clash flash, and it holds. Held together for FUSE.blow seconds in all they melt it, and there is no power on any of that street again: lights out, cables and fallen ends dead
  fuse(s, F, held) {
    const q = F.fuseT || 0; F.fuseT = held ? q + held : Math.max(0, q - DT * FUSE.blow / FUSE.cool); if (!held || F.fuseT < FUSE.blow) return;
    for (const x of this.spans) if (x.feeder === F.id && PROTECT[x.kind] === 'fuse') x.live = false; this.downed = this.downed.filter(D => D.sp.live !== false); F.fuseT = 0; F.out = true; s.lineTrips = (s.lineTrips || 0) + 1; s.lineOut = true; }
  // It closes again: the cables, and the ends of any that hang in the water. A high-voltage cable lying in the flood is still a fault: it opens again half a second later, until it is locked out
  reclose(s, F) { const A = F.again; F.again = null; for (const x of A.off) x.off = false; for (const x of A.off) x.live = this.fed(x); this.downed.push(...A.ends); if (F.short) F.shortAt = s.t + .5; }
  // on: the cables the wire lies on or touches now [{ sp, p }]. hits: bodies that touched a cable in the last step [[d, sp]]. Earthed on a live one: everybody on the wire is dead, at once. Two phases and no earth: a flash, and the fuse or the recloser (PROTECT)
  circuit(s, on, hits) {
    const W = this.onWire(s), chest = d => ({ x: d.f.c.x, y: d.f.c.y, z: d.f.c.z }), kill = d => { s.emit('zap', d.f.c, 1.4); d.shockT = d.byLine = s.t; s.shocked = (s.shocked || 0) + 1; if (d.own) s.die(d); else s.slay(d); }, flash = (p, to) => { if (s.events.length < 60) s.events.push({ type: 'line', x: p.x, y: p.y, z: p.z, s: 1, to, k: 1 }); s.emit('arc', p, 1); };
    for (const [d, sp] of hits) if (W.includes(d)) on.push({ sp, p: chest(d) }); // the body of somebody on the wire is the wire
    for (const f in this.feeders) { const F = this.feeders[f]; if (F.again && s.t >= F.again.t) { this.reclose(s, F); s.lineLive = false; } else if (F.short && !F.again && !F.out && s.t >= F.shortAt) this.open(s, F, F.short); }
    const live = on.filter(o => this.bare(o.sp)), other = live.length ? on.find(o => o.sp.phase !== live[0].sp.phase && (this.bare(o.sp) || o.sp.phase === 'N')) : null, /* the neutral is earthed and tied to the transformer: a phase to it is a short circuit like one to another phase */ earth = live.length ? this.earthed(s, W) : null, made = !!(other || earth), clash = !!other && s.t - (this.clashT ?? -9) > .3; if (other) this.clashT = s.t; /* one flash as they meet, not one for every step they stay together */
    if (clash || earth && (W.length || !s.lineLive)) { const to = [...(other ? [other.p] : []), ...(earth ? [{ x: earth.x, y: earth.y, z: earth.z }, ...W.map(chest)] : [])]; if (earth) for (const d of W) kill(d); flash(live[0].p, to); s.lineKind = earth ? 'earth' : 'phases'; } s.lineLive = made;
    // and somebody not on the wire who touches one while stood on something, in the water or against a pole
    for (const [d, sp] of hits) { if (W.includes(d) || !this.bare(sp) || !(d.own ? d.mode !== 'dead' : d.state !== 'lost') || !(d.g || d.wet > .15 || this.onPole(d))) continue; const c = chest(d), to = [{ x: d.f.hip.x, y: d.f.hip.y - .9, z: d.f.hip.z }, c]; kill(d); flash(c, to); }
    const both = other ? [live[0].sp, other.sp] : [], hv = both.filter(x => PROTECT[x.kind] === 'recloser'); if (hv.length) { this.trip(s, hv); this.clashT = -9; } for (const f in this.feeders) this.fuse(s, this.feeders[f], !hv.length && both.some(x => x.feeder === f) ? DT : 0);
  }
  // A cable parts at u along it: its boxes go from the pole, and where each half hangs into the water the water is live, as at the pole with the wrecked transformer
  // In the network only the half towards the transformer is fed. Insulated mains torn through have their bare cores together: they clash as they tear, half of what melts the street's fuse. An 11 kV wire down in the flood is a fault that stays: the recloser opens, tries twice more, and gives up
  part(s, sp, u = .5) {
    if (sp.cut) return; sp.cut = clamp(u, .1, .9); const o = sp.deck, net = this.net; if (o) { o.solid = o.solid.filter(x => !(x.wire && x.n === sp.wire)); o.harmN = (o.harmN || 0) + 1; } const a = sp.a, b = sp.b, len = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, p = sag(a, b, sp.slack, sp.cut, {}); s.emit('snap', p, .6); if (net && sp.kind === 'abc' && !sp.service && sp.live) { s.emit('arc', p, 1); this.fuse(s, this.feeders[sp.feeder], .12); } if (sp.kind === 'hv' && sp.live) { const F = this.feeders[sp.feeder]; s.emit('arc', p, 1); F.short = new Set([sp.run]); this.trip(s, [sp]); }
    for (const [e, g, l] of [[a, 1, len * sp.cut], ...(net ? [] : [[b, -1, len * (1 - sp.cut)]])]) { if (sp.phase === 'N') break; const drop = e.y - s.sea.at(e.x, e.z, s.t, {}).h; const A = this.feeders[sp.feeder].again; if (l > drop * 1.08 && (sp.live !== false || A && A.off.has(sp))) (sp.live !== false ? this.downed : A.ends /* live when it closes again */).push({ sp, e: V(e.x + g * ux * drop * .4, 0, e.z + g * uz * drop * .4), next: s.t + .6, k: 0 }); }
    if (net) this.energise();
  }
  // One house, for one step
  go(s, d, t) {
    const f = d.fate, lv = this.level(t); d.quake = Math.max(0, (d.quake || 0) - DT * .7); if (d.gone) return;
    if (f.phase === 0) { if (t < f.at) return; f.phase = 1; f.t = t; f.v = V(); f.spin = 0; f.x = f.z = 0; f.next = t; f.yaw = d.yaw; f.say = (Dice.roll() < .5 ? -1 : 1); }
    if (f.phase === 1) { // still on its footings, but not for long
      const k = (t - f.t) / 7; if (t >= f.next) { f.next = t + 1.5 - k; d.quake = Math.max(d.quake, .35 + k * .5); s.emit('creak', d.world(0, 0, 0, t1), .4 + k * .6); }
      const j = k * .012 * Math.sin(t * 23); d.pos.set(d.home.x + j * 6, d.free + j * 2, d.home.z); d.q.setFromAxisAngle(UP, d.yaw + j); d.done(); if (k < 1) return;
      f.phase = 2; f.t = t; d.quake = 1; f.y = d.free; f.vy = 0; f.deep = d.deep; d.deep = Math.min(d.deep, 2.1); for (const b of d.solid) if (b.body) b.y0 = -d.deep; s.emit('smash', d.world(0, 0, 0, t1), 1); this.spill(s, d, 4); if (this.net) for (const x of this.spans) if (x.tie === d) this.part(s, x, .9); /* its service line comes off it, and hangs from the pole */
      for (const p of s.people) if (p.snag && p.snag.ves === d && p.boat && p.boat.perch) { p.snag.l = d.local(p.boat.pos, V()); p.snag.l0 = d.local(p.snag.at, V()); } // whoever is shut in the attic goes with the house: nothing lets them out but a rescuer
    }
    // Afloat, with the eaves a little above the water and settling as it is knocked about. It takes a while to get up to the speed of the stream
    const w = Math.sin(t * .9 + d.home.x), W = Math.sin(t * .67 + d.home.z), low = d.floors > 1 ? 2 : .9, sunk = f.dmg > 1 ? (f.down = (f.down || 0) + DT * .32) : 0, want = lv + low * (1 - .5 * Math.min(1, f.dmg)) + w * .08 - sunk; f.vy += ((want - f.y) * 5 - f.vy * 2.4) * DT; f.y += f.vy * DT;
    const rx = riverX(d.pos.z), st = STREETS.reduce((a, b) => Math.abs(d.pos.x - b[0]) < Math.abs(d.pos.x - a[0]) ? b : a), mid = Math.abs(d.pos.x - rx) < Math.abs(d.pos.x - st[0]) ? [rx] : st /* the nearest street, or the river for a house whose back is on it */, run = this.f.run; flow(mid[0], d.pos.z, t, run, F); const near = clamp(1 - (Math.abs(d.pos.x - mid[0]) - 3) / 34, .5, 1), gz = F.z * near * 1.15, gx = clamp((mid[0] - d.pos.x) * .09, -1, 1) * run * .75 * (d.pos.z > CATCH - 24 ? .3 : 1), k = DT / (sunk ? 5 : 2.6); f.v.x += (gx - f.v.x) * k; f.v.z += (gz - f.v.z) * k; f.spin += (Math.sin(t * .13 + d.home.z) * .07 - f.spin) * DT * .3;
    d.pos.x += f.v.x * DT; d.pos.z += f.v.z * DT; f.yaw += f.spin * DT; d.pos.y = f.y; this.strike(s, d, t);
    if (d.pos.z + this.reach(d, 0, 1) > CATCH) { const over = d.pos.z + this.reach(d, 0, 1) - CATCH; d.pos.z -= over; if (f.v.z > .3) this.hit(s, d, f.v.z * 1.4, t1.set(d.pos.x, f.y, CATCH)); f.v.z = Math.min(0, f.v.z); f.spin *= .98; f.dmg += DT / 11; if (t > f.next) { f.next = t + 1.2 + Dice.roll() * 1.4; d.quake = Math.max(d.quake, .5); s.emit('creak', d.pos, .8); } } // held on the piers with the whole river behind it
    f.dmg += DT / 210; const list = Math.min(.42, .02 + f.dmg * .07 + sunk * .16); r2.setFromAxisAngle(t2.set(1, 0, 0), list * f.say + w * .02); r3.setFromAxisAngle(t2.set(0, 0, 1), W * .025 + list * .5 * f.say); d.q.setFromAxisAngle(UP, f.yaw).multiply(r2).multiply(r3); d.done();
    for (const p of s.people) if (p.snag && p.snag.ves === d && p.snag.l && p.boat && p.boat.perch) { d.world(p.snag.l.x, p.snag.l.y, p.snag.l.z, p.boat.pos); d.world(p.snag.l0.x, p.snag.l0.y, p.snag.l0.z, p.snag.at); }
    if (f.dmg > 1 && !f.burst) { f.burst = true; d.quake = 1; s.emit('smash', d.pos, 1); this.spill(s, d, 9); } if (sunk > d.tall + low + .6) { d.gone = true; this.spill(s, d, 3); for (const p of s.people) if (p.snag && p.snag.ves === d && p.state !== 'lost') { p.snag = null; p.state = 'lost'; s.emit('lost', p.f.c, 1); } /* and goes down with it */ }
  }
  // How far the walls stick out from the middle in a direction
  reach(d, x, z) { const a = d.fate && d.fate.yaw !== undefined ? d.fate.yaw : d.yaw, c = Math.cos(a), n = Math.sin(a); return Math.abs(x * c - z * n) * d.hw + Math.abs(x * n + z * c) * d.half; }
  hit(s, d, v, p) { const f = d.fate; if (v < .25) return; f.dmg += v * .16; d.quake = Math.max(d.quake, Math.min(1, v * .6)); if ((f.bump || 0) < s.t) { f.bump = s.t + .8; s.emit('smash', p, clamp(v / 2.4, .25, 1)); if (v > .8) this.spill(s, d, 1 + (v | 0)); } }
  // Against whatever it runs into: it slides along it and swings round, and the other one feels it
  strike(s, d) {
    const f = d.fate, x0 = d.pos.x, z0 = d.pos.z; for (const o of this.decks) { if (o === d || o.gone || o.type === 'bridge' || o.type === 'line' || o.felled || Math.abs(o.pos.x - d.pos.x) > o.span + d.span || Math.abs(o.pos.z - d.pos.z) > o.span + d.span) continue;
      const l = o.local(t1.set(d.pos.x, o.pos.y, d.pos.z), t2), thin = o.bare || o.type === 'canopy', hx = thin && o.type !== 'canopy' ? .5 : o.hw, hz = thin && o.type !== 'canopy' ? .5 : o.half, cx = clamp(l.x, -hx, hx), cz = clamp(l.z, -hz, hz); let nx = l.x - cx, nz = l.z - cz, n = Math.hypot(nx, nz); if (n < .01) { nx = l.x < 0 ? -1 : 1; nz = 0; n = 1; } nx /= n; nz /= n;
      const a = o.fate && o.fate.yaw !== undefined ? o.fate.yaw : o.yaw, c = Math.cos(a), q = Math.sin(a), wx = nx * c + nz * q, wz = nz * c - nx * q, gap = Math.hypot(l.x - cx, l.z - cz) - this.reach(d, wx, wz) * .92; if (gap >= 0) continue;
      const push = Math.min(-gap, .25); d.pos.x += wx * push; d.pos.z += wz * push; const vn = f.v.x * wx + f.v.z * wz; if (vn >= 0) continue; f.v.x -= wx * vn * 1.15; f.v.z -= wz * vn * 1.15; f.spin += clamp((wx * f.v.z - wz * f.v.x) * .05, -.02, .02); f.dmg += DT / 60; const p = o.world(cx, 0, cz, t1); this.hit(s, d, -vn, p); if (o.type === 'pole' && !o.trafo && -vn > .9) { this.topple(s, o, -wx, -wz, .25); continue; } /* some fifteen tonnes of house at a walking pace: the pole snaps at the ground */ if (-vn > .5) o.quake = Math.max(o.quake || 0, Math.min(1, -vn * .5));
      if (-vn > .7 && o.type === 'house') { if (!o.fate) { if (o.pos.z < 80 && this.weak.length < 6 && Dice.roll() < .45) { o.fate = { at: s.t + 3 + Dice.roll() * 6, phase: 0, dmg: .15 }; this.weak.push(o); } } else if (!o.fate.phase) o.fate.at = Math.min(o.fate.at, s.t + 2); } // one that is hit hard enough goes as well
    }
    const mx = d.pos.x - x0, mz = d.pos.z - z0, m = Math.hypot(mx, mz); if (m > .05) { d.pos.x = x0 + mx / m * .05; d.pos.z = z0 + mz / m * .05; } // wedged between two in a row it is eased out, never thrown from one to the other
  }
  // The tallest thing near a point, for anyone flying over
  top(p, r = 16) { let t = Math.max(-99, valley(p.x, p.z)); if (t < -5) t = -99; for (const d of this.decks) { if (d.gone || Math.abs(p.x - d.pos.x) > d.span + r || Math.abs(p.z - d.pos.z) > d.span + r) continue; const l = d.local(p, t1); for (const b of d.solid) if (l.x > b.x0 - r && l.x < b.x1 + r && l.z > b.z0 - r && l.z < b.z1 + r) t = Math.max(t, d.pos.y + b.y1); if (!d.bare && Math.abs(l.x) < d.hw + r && Math.abs(l.z) < d.half + r) t = Math.max(t, d.pos.y + d.tall); } return t; }
  // Cars, logs and wreckage that the water brings down the street, and the people it takes with it
  begin(s) {
    const lane = (i, n) => (i % 4 === 3 ? riverX(-138) /* and some of it down the river */ : STREETS[i % 3 === 2 ? 1 : 0][0]) + ((i * 37 + n * 17) % 11 - 5) * 1.15, add = (kind, m, r, i, z) => { const b = new Rigid(m, V(1, 1, 1).multiplyScalar(m * (kind === 'car' ? 1.6 : .5)), V(lane(i, 0), 0, z)); b.kind = kind; b.r = r; b.home = s.site; b.roam = 1e9; b.i = i; b.lap = 0; b.adrift = true; if (kind !== 'crate' && kind !== 'barrel') b.q.setFromAxisAngle(UP, i * 2.4); s.junk.push(b); return b; };
    s.junk.forEach((j, i) => { if (j.stowed) return; j.pos.set(lane(i, 3), 0, -96 + i * 27); j.home = s.site; j.roam = 1e9; j.i = i; j.lap = 0; j.adrift = true; });
    [-112, -30, 64].forEach((z, i) => add('car', 700, 1.05, 20 + i, z)); [-76, -8, 48, 100].forEach((z, i) => add('log', 160, .5, 30 + i, z)); this.lane = lane;
    { const l = this.decks.filter(d => d.type === 'pole').slice(this.net ? 1 : 0, 6) /* never the one that has the town's own transformer */, d = l[Dice.roll() * l.length | 0]; d.trafo = true; this.live = { d, e: V(d.home.x + 2.6, 0, d.home.z + 3.4), next: 2, k: 0 }; } // the pole that has been hit
    this.fates(s); for (const d of s.people) { d.roam = 1e9; d.dry = 1; }
  }
  ground(s, d) { const c = d.f.c; if (upSide(c.x, c.z) < -45) return; const h = valley(c.x, c.z); if (h < -5 || c.y - h > 3 && !(c.y - h < 14 && NET.PORCHES.some(P => porchAt(P, c.x, c.z, 1, pl)))) return; /* or over one of the houses' verandahs */ { let deep = 0; for (const q of d.all) { const e = valley(q.x, q.z) - q.y; if (e > deep) deep = e; } if (deep > .25) for (const q of d.all) { q.y += deep; q.py += deep; } } /* found IN the ground (fell through it before it was solid, or let down into it): the whole body is stood back on the surface at once, carrying no speed from it, rather than thrown out by the floor */ for (const b of NET.SOLIDS) { const dx = c.x - b.x, dz = c.z - b.z; if (Math.abs(dx) + Math.abs(dz) > 24 || c.y > b.top) continue; const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c, ex = b.a - Math.abs(lx), ez = b.b - Math.abs(lz); if (ex <= 0 || ez <= 0) continue; /* found INSIDE a building: stood outside its nearer wall at once, with no speed from it (the wall itself would throw them) */
      const k = (ex < ez ? lx : lz) < 0 ? -1 : 1, m = (ex < ez ? ex : ez) + .45, mx = ex < ez ? k * b.c * m : k * b.s * m, mz = ex < ez ? -k * b.s * m : k * b.c * m; for (const q of d.all) { q.x += mx; q.px += mx; q.z += mz; q.pz += mz; } break; }
    for (const f of s.decks) if (f.kind === 'field' && Math.abs(f.pos.x - c.x) < 50 && Math.abs(f.pos.z - c.z) < 50) return; s.decks.push(new Field(Math.round(c.x / 40) * 40, Math.round(c.z / 40) * 40)); }
  field(s) { const p = s.heli.pos; let f = s.decks.find(d => d.kind === 'field' && Math.abs(d.pos.x - p.x) + Math.abs(d.pos.z - p.z) < 40); if (!f) s.decks.push(f = new Field(Math.round(p.x), Math.round(p.z))); return f; }
  step(s, t) {
    // THE VALLEY SIDES ARE GROUND FOR PEOPLE TOO, everywhere, not only where the helicopter has landed: a patch of hillside is laid under anybody who comes within 3 m of the slope (walking up out of the flood, swimming at it, let down on it)
    for (const d of s.swimmers) this.ground(s, d); for (const d of s.people) if (d.state !== 'lost' && d.state !== 'safe' && d.state !== 'aboard') this.ground(s, d);
    { const h = s.heli; if (!s.parked && upSide(h.pos.x, h.pos.z) > -20) { // the valley sides are solid: skids and tail come down on them, and hard is expensive
      let deep = 0, hit = 0; for (const l of SKIDS) { const p = h.point(l, t1), d = valley(p.x, p.z) - p.y; if (d > deep) { deep = d; hit = Math.max(0, -h.velAt(p, t2).y); } }
      if (deep > 0) { const x = h.pos.x, z = h.pos.z, nx = -(valley(x + 2, z) - valley(x - 2, z)) / 4, nz = -(valley(x, z + 2) - valley(x, z - 2)) / 4, l = 1 / Math.sqrt(nx * nx + nz * nz + 1), into = -(h.v.x * nx + h.v.y + h.v.z * nz) * l; h.pos.y += Math.min(deep, .6); if (into > 0) { h.v.x += nx * l * into; h.v.y += l * into; h.v.z += nz * l * into; } h.v.x *= .94; h.v.z *= .94; h.w.multiplyScalar(.94); const v = Math.max(into, hit); if (v > 1.6 && s.downT === null && !s.over) { s.damage(v * .05, 'hit'); s.emit('strike', h.pos, v); } else s.hillside = this.field(s); } } }
    const lv = this.level(t); for (let i = 0; i < this.weak.length; i++) this.go(s, this.weak[i], t); for (const o of this.poles) if (o.felled) this.fall(s, o); this.shock(s, t); this.lines(s, t);
    for (const j of s.junk) { if (!j.adrift || j.stowed || j.on) continue;
      if (j.pos.z > CATCH - 1.5 && (j.kind === 'car' || j.kind === 'log')) { j.v.multiplyScalar(.9); if ((j.jam = (j.jam || 0) + DT) > 25) { j.jam = 0; j.lap++; j.pos.set(this.lane(j.i, j.lap), lv - .2, -138); j.v.set(0, 0, 0); } } // held against the bridge for a while, then another comes down
      else if (j.pos.z > EDGE || Math.abs(j.pos.x) > 140) { if (j.stock) { j.stowed = true; j.pos.y = -900; continue; } j.lap++; j.pos.set(this.lane(j.i, j.lap), lv - .2, -138); j.v.set(0, 0, 0); }
      for (const d of this.decks) { if (d.gone || d.felled || d.bare && d.type !== 'tree' && d.type !== 'pole' || Math.abs(j.pos.x - d.pos.x) + Math.abs(j.pos.z - d.pos.z) > d.hw + d.half + 3) continue; const l = d.local(j.pos, t1), hw = d.type === 'tree' ? .5 : d.hw, hf = d.type === 'tree' ? .5 : d.half; /* and the power poles, at their own size */ if (l.y > 0 || l.y < -d.deep) continue; const ex = hw + j.r - Math.abs(l.x), ez = hf + j.r - Math.abs(l.z); if (ex <= 0 || ez <= 0) continue;
        const n = ex < ez ? t2.set(Math.sign(l.x), 0, 0) : t2.set(0, 0, Math.sign(l.z)); n.applyQuaternion(d.q); const e = Math.min(ex, ez), vn = j.v.dot(n); j.pos.addScaledVector(n, Math.min(e, .2)); if (vn < 0) j.v.addScaledVector(n, -vn * 1.2); }
    }
  }
  // A floor with a rail along its edge: they go up over the rail, hips just clear of it since there may be a roof not far above, and only then down on to the floor. How much higher the hips have to be while they are still outside it. Until they are up there they stay outside: to is moved out past the rail
  overRail(r, m, c, d, to) { const q = m.on, l = r.local(c, t2), a = m.side; if (a.k * (a.edge - (a.ax ? l.x : l.z)) > .5) return 0; const h = q.rail + .85 - d.tall * .85; if (to.y + h - c.y > .12) { const k = a.edge + a.k * .3, y = to.y; r.world(a.ax ? k : m.x, 0, a.ax ? m.z : k, to); to.y = y; } return h; }
  // Muscles lift a body with about 1.2 times its weight at most and no faster than about 1 m/s. The push goes in at the trunk, which carries the head and limbs too: lift() is what holds the whole of them up
  lift(d) { if (!d.coreM) d.coreM = d.core.reduce((a, q) => a + q.m, 0); return G * d.mass / d.coreM; }
  // What muscles do, once the water has had its say: pulling yourself out on to a roof, and holding on at the bridge
  pull(s, t) {
    for (const d of s.dolls) { const m = d.haul; if (d.pins && !(m && m.edge)) s.edgeFree(d); if (!m) { if (d.own) s.ledgeCatch(d); continue; } if (m.edge) { s.edgePull(d, m); continue; } /* out of the water on hands and feet: ships.js */ if (t > m.end || m.d.gone || d.mode === 'dead' || d.down > 0 || d.own && d.mode !== 'free' && d.mode !== 'off') { d.haul = null; continue; } if (t < m.from) continue; // pulling themselves out on to a roof
      if (m.pipe) { // hand over hand up the pipe, face to the wall, and in over the gutter at the top. It takes it out of the arms, and they fall if those give out
        const r = m.d, top = r.pos.y + d.tall * .75, c = d.f.hip; m.y = Math.min(top + .2, Math.max(m.y, c.y - .15) + DT * .9); /* a steady 0.9 m/s, hand over hand */ s.as(d, () => { s.grip = Math.max(0, s.grip - DT * .1); if (!s.grip) d.haul = null; }); if (!d.haul) { s.emit('slip', d.f.c, 1); continue; }
        if (c.y < top) { const at = r.world(m.pipe.x + Math.sign(m.pipe.x) * .52, 0, m.pipe.z, t1), v = r.velAt(at, t2), x = at.x - c.x, y = m.y - c.y, z = at.z - c.z; const up = this.lift(d); for (const q of d.core) { q.ax += clamp(x * 46 - (q.vx - v.x) * 10, -6, 6); q.ay += clamp(clamp(y * 60, -12, 2) - (q.vy - .9) * 12 + up, -12, up * 1.2); q.az += clamp(z * 46 - (q.vz - v.z) * 10, -6, 6); } continue; }
        m.pipe = null; m.end = t + 5;
      }
      const r = m.d, to = r.world(m.x, ((m.on && ledgeY(m.on, m.x, m.z)) ?? r.level(m.x, m.z)) + d.tall * .85, m.z, t1) /* on: the ledge they took hold of, which may have another over it */, c = d.f.hip, rail = m.on && m.on.rail ? this.overRail(r, m, c, d, to) : 0, x = to.x - c.x, y = to.y - c.y + rail, z = to.z - c.z; if (!rail && Math.hypot(x, z) < .3 && y < .25) { d.haul = null; continue; }
      if (!m.slow) { m.slow = true; m.end += m.on && m.on.rail ? 8 : 4; } /* it takes as long as a person takes */ const over = y < (rail ? .12 : d.tall * .6), up = this.lift(d), n = Math.hypot(x, z) || 1, go = Math.min(1, n * 2.5) * (over ? 1 : .3) / n; for (const q of d.core) q.ay += clamp(up + (clamp(y * 2.5, -1, 1) - q.vy) * 10, -10, up * 1.2); for (const q of over ? d.all : d.core) { q.ax += clamp((x * go - q.vx) * 8, -12, 12); q.az += clamp((z * go - q.vz) * 8, -12, 12); } } // up first, then the whole of them in over the edge
    // Somebody floating past a verandah with a rail fends off it: they are not carried over the rail and in under its roof, where nobody could get them out again
    for (const r of this.railed || (this.railed = this.roofs.filter(r => r.plan && r.plan.ledges.some(l => l.rail)))) if (!r.gone) for (const d of s.people) { if (d.state !== 'water' || d.hold || d.snag || Math.abs(d.f.c.x - r.pos.x) + Math.abs(d.f.c.z - r.pos.z) > r.hw + r.half + 8) continue; const l = r.local(d.f.hip, t1);
      for (const q of r.plan.ledges) { if (!q.rail || l.x < q.x0 - .9 || l.x > q.x1 + .9 || l.z < q.z0 - .9 || l.z > q.z1 + .9) continue; const e = q.ax ? q.k > 0 ? q.x1 - l.x : l.x - q.x0 : q.k > 0 ? q.z1 - l.z : l.z - q.z0; r.world(l.x + (q.ax ? q.k : 0), l.y, l.z + (q.ax ? 0 : q.k), t2); const nx = t2.x - d.f.hip.x, nz = t2.z - d.f.hip.z, a = clamp((e + .9) * 5, 0, 7); for (const p of d.core) { const v = p.vx * nx + p.vz * nz, f = a - Math.min(0, v) * 4; p.ax += nx * f; p.az += nz * f; } } }
    for (const d of s.people) { if (d.state !== 'water') continue; const c = d.f.c;
      if (c.z > EDGE + 40 || Math.abs(c.x) > 150) { d.state = 'lost'; s.emit('lost', c, 1); } // the river takes them under the bridge and away
    }
    for (const d of s.swimmers) { const c = d.f.c; if (d.mode === 'free' && d.wet > .3 && !d.g && (c.z > EDGE + 40 || Math.abs(c.x) > 150) && Math.hypot(c.x - s.heli.pos.x, c.z - s.heli.pos.z) > 60 /* not while the helicopter is over them (owner, 2 Jan: a dive from the seat near the base pad was a death the moment they were wet) */) { s.die(d); d.state = 'lost'; s.emit('lost', c, 1); } // and a rescuer with them
    }
  }
}
// Inside the solver. Caught over a cable, the winch wire is held to the place: the stretch of it nearest is brought back on to it, so the wire runs over the cable as a rope runs over a rail. Wound in, the hook comes up to the cable and stops there; flown on, the wire comes tight and the helicopter has the pull of it
Object.assign(Rescue.Sim.prototype, {
  linePin(top) {
    const p = this.lineCatch.p, C = this.cable; let best = 1e9, bi = 0, bt = 0; for (let i = 0; i < C.length; i++) { const a = i ? C[i - 1] : top, b = C[i], x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, t = clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z || 1e-9), 0, 1), d = sq(a.x + x * t - p.x) + sq(a.y + y * t - p.y) + sq(a.z + z * t - p.z); if (d < best) { best = d; bi = i; bt = t; } }
    const a = bi ? C[bi - 1] : top, b = C[bi]; let x = p.x - (a.x + (b.x - a.x) * bt), y = p.y - (a.y + (b.y - a.y) * bt), z = p.z - (a.z + (b.z - a.z) * bt); const d = Math.hypot(x, y, z); if (d < 1e-4) return; const m = Math.min(1, .2 / d); x *= m; y *= m; z *= m;
    if (bi && a.w) { a.x += x * (1 - bt); a.y += y * (1 - bt); a.z += z * (1 - bt); } if (b.w) { const f = bi && a.w ? bt : 1; b.x += x * f; b.y += y * f; b.z += z * f; }
    const k = this.hook; if (k.w && Math.hypot(k.x - p.x, k.y - p.y, k.z - p.z) < .45) { k.x = k.px = p.x; k.z = k.pz = p.z; k.y = k.py = Math.min(k.y, p.y - .15); /* jammed there it has no speed */ } // the hook does not go over: wound right in, or dragged right up, it jams under the cable
  },
  // A cable is solid to a body: no part of anyone goes through one. Whoever it stopped is remembered (d.cableHit) for Town.lines
  // The valley's sides are solid to the winch wire and the hook too, whether or not anybody is stood there. hillNear: once a step, is the hill anywhere under them?
  hillNear(top) { const k = this.hook, n = C => valley(C.x, C.z) > C.y - this.L - 4 && valley(C.x, C.z) > -5; this.hillT = this.t; this.hillOn = !this.wireOff && this.L > 2.6 && (n(top) || n(k)); },
  hillWire(top) {
    if (this.hillT !== this.t) this.hillNear(top); if (!this.hillOn) return; for (const q of this.cable) { const last = q === this.hook; if (!q.w) continue; const h = valley(q.x, q.z) + (last ? .12 : .03); if (h < -5 || q.y >= h) continue; const up = Math.min(h - q.y, .3), vx = q.x - q.px, vz = q.z - q.pz; q.y += up; q.py = Math.max(q.py + up, q.y - .002); q.px += vx * .12; q.pz += vz * .12; if (last) this.hillHook = this.t; } },
  lineBodies() {
    for (const [d, sp] of this.cableNear) { const a = sp.a, b = sp.b, X = b.x - a.x, Z = b.z - a.z, l2 = X * X + Z * Z || 1; for (const q of d.all) { if (!q.w) continue; const u = clamp(((q.x - a.x) * X + (q.z - a.z) * Z) / l2, 0, 1), c = sag(a, b, sp.slack, u, l_b); let x = q.x - c.x, y = q.y - c.y, z = q.z - c.z, n = Math.hypot(x, y, z); const w = (q.r || .1) + LINE.r; if (n >= w) continue; if (n < 1e-4) { x = 0; y = -1; z = 0; n = 1; } const k = (w - n) / n; q.x += x * k; q.y += y * k; q.z += z * k; d.cableHit = sp; } }
  }
});
Object.assign(Rescue, { TOWN, Town, Roof, Hill, FLOOD, valley, LINE, LIGHT, sag });
})();
