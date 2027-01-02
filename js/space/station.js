// The space station: what is solid and what is open, the rails, the hatches between the modules, and the air in them.
// No drawing in here, and nothing but plain sums, so that every computer in an online rescue has the same station.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _;
// Inside, every module is a square room with its corners cut off. Outside, the hull is a cylinder. The main row lies along x: Hub, Lab, Habitat. The Airlock stands out from the Hub along z,
// and its outer door is in its side, facing along the row, so that whoever opens it is looking at the Lab.
const HALF = 1.6, CUT = 2.5, HULL = 2.25, DOOR = .9, DCUT = 1.5, LX = -1.5, DZ = 4.9, R2 = Math.SQRT1_2, OFF = .12, HOVER = .66, BODY = .6; // HOVER: how far off the hull a chest floats. BODY: how close it comes to a wall
const HUB = 0, LOCK = 1, LAB = 2, HAB = 3, BOAT = 4, OUT = -1; // BOAT: aboard the rescue ship, which is a room of the station's while it is joined on
const MODS = [
  { id: 'hub', n: 1, name: 'Hub', ax: 'x', a: -4.5, b: 4.5, t: 0, vol: 80 },
  { id: 'lock', n: 2, name: 'Airlock', ax: 'z', a: 2.5, b: 7, t: LX, vol: 45 },
  { id: 'lab', n: 3, name: 'Lab', ax: 'x', a: 5.3, b: 17.3, t: 0, vol: 108 },
  { id: 'hab', n: 4, name: 'Habitat', ax: 'x', a: 18.1, b: 28.1, t: 0, vol: 90 }
];
const SILL = LX + 2.4, RING = V(SILL + .1, 1.35, DZ), TOP = 15, WING = { y0: 10.6, y1: 14.4, x0: 1.2, x1: 11.5 };
const cyl = (ax, a, b, t, r) => ({ ax, a, b, t, r }), box = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1 });
const SOLID = [cyl('x', -5, 28.6, 0, HULL), cyl('z', 0, 7.6, LX, HULL), cyl('x', -8.8, -5, 0, 1.75), box(LX - .45, LX + .45, 2, TOP, -.45, .45), box(LX + WING.x0, LX + WING.x1, WING.y0, WING.y1, -.07, .07), box(LX - WING.x1, LX - WING.x0, WING.y0, WING.y1, -.07, .07)];
// Where a ship can join on: a collar on the hull with a way in behind it. A ship that joins by its roof goes under the Hub, one that joins by its nose or its tail to the end of it, in line with the station. n: straight out of it. The ship keeps the same up as the station, so which one it goes to depends on which way its shaft points
const PORTS = [{ id: 'keel', m: HUB, p: V(2.9, -3, 0), n: V(0, -1, 0) }, { id: 'end', m: HUB, p: V(-6.1, 0, 0), n: V(-1, 0, 0) }, { id: 'crown', m: HUB, p: V(2.9, 3, 0), n: V(0, 1, 0) }];
const portFor = SHIP => { const a = SHIP.tunnel.axis; return a.y > .7 ? PORTS[0] : a.y < -.7 ? PORTS[2] : PORTS[1]; }, VOL = [...MODS.map(m => m.vol), 45];
const n1 = V(), n2 = V(), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);

// What stands in the rooms and hangs on their walls, for a helmet to bump against instead of going into: boxes on a 10 cm grid, eight letters each, measured from what is drawn (from, and how many more, along the room; then from and to across it and up). Nothing else in the rescue uses them
const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,-./:;<=>', unpack = (m, t) => { const L = [], n = i => CODE.indexOf(t[i]), h = m.h ?? HALF, hy = m.hy ?? HALF, X = m.ax === 'x'; for (let i = 0; t && i < t.length; i += 8) { const u = n(i) * 80 + n(i + 1), v = u + n(i + 2) * 80 + n(i + 3) + 1, a = m.a + u * .1, b = m.a + v * .1, c = m.t - h + n(i + 4) * .1, e = m.t - h + (n(i + 5) + 1) * .1, y0 = n(i + 6) * .1 - hy, y1 = (n(i + 7) + 1) * .1 - hy; L.push(X ? box(a, b, y0, y1, c, e) : box(c, e, y0, y1, a, b)); } return L; };
const STUFF = { hub: 'AFAEcdPPAHAAbdNOAHAAbbPSAHABcdLLAHAAcdMMAHAAcdQUAIAAbdJKAIAAbdVWAIABcdIIAIAAcdUUAIABcdXXAIAAddOOAIAAddQQAJAAbbGHAJAAbcYYAJAAbbZZAJAAccHHAKABccPPAUAGCCJJAUAGCCWWAVACCCRRAWABCCPQAbABCCPRAdAGCCJJAdAGCCWWAgABCCPRAiAACCRRAyAAbbGHAyAAbcYYAyAAbbZZAyAAccHIAyABcdXXAyABddIIAzAAbdJKAzAAbdVWAzAAccIIAzABcdLLAzABcdUUA0AAbdNSA0AAcdMMA0AAcdTTA/AHddJJA/AHddWW', lock: 'ACACcdIJACABcdOOACABcdQQACAFcdVWACAHddKNACAJddPPACAIddRTACAFddXXADAAccHHAEAHddOOAEAHddQQAFAFddIJAGADccIJAGACccOOAGACccQQAIABccHHAIACddWWAKAAccJJAKAAddLNALAAddMNALAAddRSAOAHCCJJAOAHCCWWAaAHCCJJAaAHCCWW', lab: 'ANAHCCJJANAHCCWW', hab: 'AMAHCCJJAMAHCCWW' };
// The same things by where they are, four metres of the station's length at a time
const shelve = S => { const G = S.shelf = new Map(); S.things.forEach(o => { for (let i = Math.floor((o.x0 - .4) / 4); i <= Math.floor((o.x1 + .4) / 4); i++) { const l = G.get(i); if (l) l.push(o); else G.set(i, [o]); } }); };

// ---------- The inside of a ship ----------
// SHIP.rooms: its rooms as boxes in its own coordinates { id, name, x0, x1, y0, y1, z0, z1 }, or, when there is only the one, SHIP.cabin. SHIP.doors: the ways between them, as boxes too, with ax, the way through. They always stand open
const shipRooms = S => S.rooms || [S.cabin], shipDoors = S => (S.doors || []).map(d => ({ ax: d.x1 - d.x0 > .01 && d.ax ? d.ax : 'z', ...d })), gapTo = (o, p) => Math.hypot(Math.max(o.x0 - p.x, 0, p.x - o.x1), Math.max(o.y0 - p.y, 0, p.y - o.y1), Math.max(o.z0 - p.z, 0, p.z - o.z1));
const space = o => { const ax = o.run || 'x', [t, y] = ax === 'x' ? ['z', 'y'] : ax === 'z' ? ['x', 'y'] : ['x', 'z']; return { ax, a: o[ax + 0], b: o[ax + 1], tc: (o[t + 0] + o[t + 1]) / 2, yc: (o[y + 0] + o[y + 1]) / 2, h: (o[t + 1] - o[t + 0]) / 2, hy: (o[y + 1] - o[y + 0]) / 2, c: o.run ? o.nip : 99, m: BOAT }; } /* run, nip: which way a room with its corners cut runs, and where they are cut */, arch = (o, d) => { const ax = Math.abs(d.x) > .5 ? 'x' : 'z', k = ax === 'x' ? 'z' : 'x', s0 = o[ax + 0], s1 = o[ax + 1], tc = (o[k + 0] + o[k + 1]) / 2, yc = (o.y0 + o.y1) / 2; return { id: 'arch', ax, s0, s1, mid: (s0 + s1) / 2, tc, yc, t: tc, half: Math.min(o[k + 1] - o[k + 0], o.y1 - o.y0) / 2, h: (o[k + 1] - o[k + 0]) / 2, hy: (o.y1 - o.y0) / 2, nip: o.cut, k: 1, to: 1, a: BOAT, b: BOAT, sides: [BOAT, BOAT], c: ax === 'x' ? V((s0 + s1) / 2, yc, tc) : V(tc, yc, (s0 + s1) / 2) }; }, way = h => ({ ax: h.ax, a: h.s0 - 1.7, b: h.s1 + 1.7, tc: h.tc, yc: h.yc, h: h.h, hy: h.hy, c: h.nip || 99, m: BOAT, gate: -1, f0: h.s0, f1: h.s1 });
// The same rooms while the ship is under way, in its own coordinates, answering to everything a body moving about asks of the station
class Inside {
  constructor(S) { this.boat = shipRooms(S).reduce((a, o) => box(Math.min(a.x0, o.x0), Math.max(a.x1, o.x1), Math.min(a.y0, o.y0), Math.max(a.y1, o.y1), Math.min(a.z0, o.z0), Math.max(a.z1, o.z1))); this.arches = this.ways = shipDoors(S).map(o => arch(o, o.ax === 'x' ? V(1, 0, 0) : V(0, 0, 1))); this.hatches = []; this.holes = []; this.p = [1, 1, 1, 1, 1]; this.open = [...shipRooms(S).map(o => space(o.c ? { ...o, run: o.ax, nip: o.c } : o)), ...this.arches.map(way)]; this.things = S.solids || []; this.rails = S.rails.filter(r => r.m >= 0).map(r => ({ ...r, m: BOAT })); }
  at() { return BOAT; } press() { return this.p[BOAT]; } off(p, n) { n.set(0, 1, 0); return 9; } between() { return null; } route() { return [BOAT]; } leaking() { return null; }
}
class Station {
  // plan: what Space.draw has decided is wrong
  constructor(L, rnd, plan = { fix: [], sites: [], hole: [LAB, 7.6 + 1.4 * Math.floor(rnd() * 2), 1] }) {
    this.mods = MODS; this.L = L; this.plan = plan; this.fixed = [...PLAN.maps, ...PLAN.plates, ...PLAN.tools.filter(q => q.m !== LOCK), ...plan.fix]; /* what hangs on the walls */ this.port = portFor(Space.SHIP); this.things = this.stuff = MODS.flatMap(m => unpack(m, STUFF[m.id])); shelve(this); this.boat = null; this.arches = []; this.p = [1, 1, plan.hole ? 0 : 1, 1, 1]; this.events = []; this.dark = 0; this.lock = null; this.last = 0; // lock: what the airlock is busy with. A room with a big hole in it has been open to space since the first shower
    // power: sw, the three switches in the Hub (the Lab's line, the Habitat's, the truss's), torn, which of them is broken, wing, whether the sun reaches the battery, and bat, what is left in it. life: the air goes round and is cleaned. stale: how foul it is in each room. tank: what is left to fill rooms with, in cubic metres
    this.sw = [true, true, true]; this.torn = [false, false, false]; this.wing = this.life = true; this.bat = 1; this.stale = [0, 0, 0, 0, 0]; this.tank = plan.full ? L.tank : 1e9; this.flick = 0
    // k: how far open. to: where it is going. lev: a lever on each side
    const H = (id, a, b, ax, s0, s1, t, lev) => ({ id, a, b, ax, s0, s1, mid: (s0 + s1) / 2, t, tc: t, yc: 0, half: DOOR, cut: DCUT, k: 0, to: 0, turn: 0, lev, sides: [a, b], c: ax === 'x' ? V((s0 + s1) / 2, 0, t) : V(t, 0, (s0 + s1) / 2), wait: 0 }), y = -.05;
    this.hatches = [
      H('inner', HUB, LOCK, 'z', 1.6, 2.5, LX, [V(LX - 1.28, y, 1.5), V(LX - 1.28, y, 2.6)]),
      H('outer', LOCK, OUT, 'x', LX + 1.6, SILL, DZ, [V(LX + 1.5, y, DZ + 1.28), V(SILL + .1, y, DZ + 1.12)]),
      H('lab', HUB, LAB, 'x', 4.5, 5.3, 0, [V(4.4, y, -1.28), V(5.4, y, -1.28)]),
      H('hab', LAB, HAB, 'x', 17.3, 18.1, 0, [V(17.2, y, -1.28), V(18.2, y, -1.28)])
    ];
    { const q = this.port, r = .95; this.wings = {}; this.solid = [...SOLID.map(o => { if (o.y0 !== WING.y0) return o; const w = { ...o }; this.wings[o.x0 > LX ? 1 : -1] = w; return w; }).filter(o => !(q.id === 'end' && o.b === -5)), /* the crew's own capsule stands there otherwise */ box(...['x', 'y', 'z'].flatMap(k => q.n[k] ? [Math.min(q.p[k], q.p[k] - q.n[k] * .9), Math.max(q.p[k], q.p[k] - q.n[k] * .9)] : [q.p[k] - r, q.p[k] + r]))]; if (plan.pod) this.solid.push(this.pod = { ax: 'z', a: -HULL - 4.1, b: -HULL - .25, t: plan.pod.x, r: .95 }); }
    this.holes = [...plan.hole ? [this.hole(...plan.hole)] : [], ...plan.small ? [Object.assign(this.hole(...plan.small, .11), { flow: 42 / L.last })] : []]; this.rails = []; this.rig(); this.sort(); this.chain();
  }
  hole(m, x, s, r = .2) { const y = .5, zo = Math.sqrt(HULL * HULL - y * y); return { m, x, y, s, r, open: true, patch: 0, side: null, in: V(x, y, HALF * s), q: V(0, 0, -s), out: V(x, y, zo * s), n: V(0, y / HULL, zo / HULL * s) }; } // q: into the room, n: out of the hull
  get big() { for (const h of this.holes) if (h.r > .16) return h; return null; }
  // ---------- Power ----------
  get dead() { return this.bat <= 0 || this.dark > 0; } // no light but the red lamps
  feed(m) { return !this.dead && (m === LAB ? this.sw[0] && !this.torn[0] : m === HAB ? this.sw[1] && !this.torn[1] : true); }
  fan(m) { return m === BOAT || this.life && this.feed(m); }
  get sunny() { return this.wing && this.sw[2] && !this.torn[2]; } // the battery is being filled
  reach(side, k) { const w = this.wings[side], x = LX + side * (WING.x0 + (WING.x1 - WING.x0) * k); side > 0 ? w.x1 = x : w.x0 = x; } // how far out a wing stands

  // ---------- Rails: what hands go to ----------
  // n: away from the surface. m: the module it is in, or OUT
  rail(a, b, n, m, kind = 'rail', h) { const d = sub(b, a), l = d.length(); this.rails.push({ a, b, d: d.divideScalar(l), l, n, m, kind, h, c: V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2) }); }
  // Handrails are short, and stand where hands need them: an arm's length from one to the next along the walls, a few overhead and underfoot, and long ones only along the ways people take outside
  rig() {
    const out = HULL + OFF, gaps = (x0, x1, cuts, f) => { let a = x0; for (const [u, v] of cuts.filter(c => c[1] > x0 && c[0] < x1).sort((p, q) => p[0] - q[0])) { if (u - a > .35) f(a, u); a = Math.max(a, v); } if (x1 - a > .35) f(a, x1); }, short = (f, every = 1.4, len = .78) => (u, v) => { const k = Math.max(1, Math.ceil((v - u - .3) / every)), w = (v - u) / k, l = Math.min(len, w - .1); for (let i = 0; i < k; i++) { const c = u + (i + .5) * w; f(c - l / 2, c + l / 2); } };
    const ring = Array.from({ length: 12 }, (_, k) => [Math.round(Math.cos(k * Math.PI / 6) * 1e4) / 1e4, Math.round(Math.sin(k * Math.PI / 6) * 1e4) / 1e4]), wide = y => Math.sqrt(Math.max(0, HULL * HULL - y * y));
    for (const [ny, nz] of ring) { // twelve lines along the outside of the row, broken where something stands in the way: whole ones down the front, the back and the top, the rest in pieces
      const q = this.port, n = V(0, ny, nz), y = ny * out, main = Math.abs(ny) < .1 || ny > .9, cuts = q.m === HUB && ny * q.n.y > .8 ? [[q.p.x - 1.25, q.p.x + 1.25], [LX - .75, LX + .75]] : ny > .9 ? [[LX - .75, LX + .75]] : nz > .1 ? [[LX - wide(y) - .15, LX + wide(y) + .15]] : []; for (const h of this.holes) if (nz * h.s > .1 && Math.abs(y - h.y) < .9) cuts.push([h.x - .72, h.x + .72]); if (this.pod && nz < -.1 && Math.abs(y) < 1.4) cuts.push([this.pod.t - 1.35, this.pod.t + 1.35]);
      const f = (u, v) => this.rail(V(u, y, nz * out), V(v, y, nz * out), n, OUT); for (const [a, b] of [[-4.8, 4.6], [5.1, 17.5], [18, 28.4]]) gaps(a, b, cuts, main ? f : short(f, 1.7));
    }
    const hoop = x => { for (let i = 0; i < 12; i++) { const p = k => { const g = k * Math.PI / 6; return V(x, Math.sin(g) * out * 1.02, Math.cos(g) * out * 1.02); }, a = p(i), b = p(i + 1), n = V(0, a.y + b.y, a.z + b.z).normalize(); if (x < .9 && x > -3.9 && a.z > 1) continue; this.rail(a, b, n, OUT, 'hoop'); } }, big = this.big, hx = big ? big.x : 10.4;
    for (const x of [-4.4, 1.35, 4.95, ...big ? [hx - .74, hx + .74] : [hx], 17.75, 23, 28.2]) hoop(x);
    for (const [ny, nx] of ring) { const n = V(nx, ny, 0), a = Math.max(.75, wide(ny * out) + .3), g = (u, v) => this.rail(V(LX + nx * out, ny * out, u), V(LX + nx * out, ny * out, v), n, OUT), f = nx > .8 || ny > .9 ? g : short(g, 1.7); nx > .1 && Math.abs(ny) < .6 ? (f(a, DZ - 1.25), f(DZ + 1.25, 7.35)) : f(a, 7.35); } // along the airlock: whole ones on the door's side and on top
    for (const z of [2.42, 7.2]) for (let i = 0; i < 12; i++) { const p = k => { const g = k * Math.PI / 6; return V(LX + Math.cos(g) * out * 1.02, Math.sin(g) * out * 1.02, z); }, a = p(i), b = p(i + 1), n = V(a.x + b.x - 2 * LX, a.y + b.y, 0).normalize(); this.rail(a, b, n, OUT, 'hoop'); }
    for (const s of [1, -1]) this.rail(V(LX, 2.5, s * .57), V(LX, TOP - .3, s * .57), V(0, 0, s), OUT); // up the truss, before and behind
    for (const s of [1, -1]) this.rail(V(LX + s * .57, 2.45, 0), V(LX + s * .57, 3.35, 0), V(s, 0, 0), OUT); // and at its foot, up from the row on either side
    for (const y of [3.4, 9.3]) for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) this.rail(V(LX + nx * .57 - nz * .45, y, nz * .57 - nx * .45), V(LX + nx * .57 + nz * .45, y, nz * .57 + nx * .45), V(nx, 0, nz), OUT, 'hoop'); // and round it, low and high
    for (const s of [-1, 1]) this.rail(V(LX + s * 1.1, WING.y0 - .15, 0), V(LX + s * (WING.x1 - .2), WING.y0 - .15, 0), V(0, -1, 0), OUT); // along the foot of each wing
    MODS.forEach((m, i) => { const P = (s, t, y) => m.ax === 'x' ? V(s, y, t) : V(m.t + t, y, s), N = (t, y) => m.ax === 'x' ? V(0, y, t) : V(t, y, 0);
      for (const y of [-1, 1]) gaps(m.a + .5, m.b - .5, i === HUB && this.port.n.y * y > 0 ? [[this.port.p.x - .85, this.port.p.x + .85]] : [], short((u, v) => this.rail(P(u, 0, y * 1.47), P(v, 0, y * 1.47), N(0, -y), i), 2.8)); // overhead and underfoot
      for (const t of [-1, 1]) { const g = this.hatches.filter(h => h.ax !== m.ax && (h.a === i || h.b === i) && (m.ax === 'x' ? h.c.z : h.c.x - m.t) * t > 0).map(h => [h.t - 1.1, h.t + 1.1]).concat(this.fixed.filter(q => q.m === i && (m.ax === 'x' ? q.n.z : q.n.x) === -t).flatMap(q => { const c = m.ax === 'x' ? q.p.x : q.p.z, w = (q.w || .72) / 2 + .1; return [[c - w, c + w], ...q.lo ? [[c - w - q.lo, c - w + .2]] : [], ...q.hi ? [[c + w - .2, c + w + q.hi]] : []]; /* lo, hi: what stands beside it on that side, which a rail keeps a hand's breadth clear of as well */ }), this.holes.filter(h => h.m === i && h.s === t).map(h => [h.x - .45, h.x + .45])); gaps(m.a + .2, m.b - .2, g, short((u, v) => this.rail(P(u, t * 1.47, .1), P(v, t * 1.47, .1), N(-t, 0), i)));
        for (const [u, v] of g) if (v - u > .7 && !this.holes.some(h => h.m === i && h.s === t && Math.abs(h.x - (u + v) / 2) < .1) && !this.hatches.some(h => h.ax !== m.ax && (h.a === i || h.b === i) && (m.ax === 'x' ? h.c.z : h.c.x - m.t) * t > 0 && Math.abs(h.t - (u + v) / 2) < .2)) for (const y of [-.62, .68]) { const c = (u + v) / 2, w = v - u > 1.7 ? (v - u) / 4 : 0; for (const k of w ? [-1, 1] : [0]) this.rail(P(c + k * w - .35, t * 1.42, y), P(c + k * w + .35, t * 1.42, y), N(-t, 0), i); } } // one along each side where the hands are seen at work, and over and under whatever hangs there
      for (const [s, e] of [[m.a + .13, 1], [m.b - .13, -1]]) if (!this.hatches.some(h => h.ax === m.ax && h.t === m.t && Math.abs(h.mid - s) < 1) && !(this.port.m === i && this.port.n[m.ax] === -e)) this.rail(P(s, -.45, -.25), P(s, .45, -.25), m.ax === 'x' ? V(e, 0, 0) : V(0, 0, e), i); }); // and across an end with no way through it
    for (const h of this.hatches) for (const e of [0, 1]) { const s = e ? h.s1 + .1 : h.s0 - .1, q = DOOR + .1, m = h.sides[e], P = (t, y) => h.ax === 'x' ? V(s, y, h.t + t) : V(h.t + t, y, s), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); for (const [t0, y0, t1, y1] of [[-.6, q, .6, q], [-.6, -q, .6, -q], [q, -.6, q, .6], [-q, -.6, -q, .6]]) this.rail(P(t0, y0), P(t1, y1), n, m, 'rim', h); } // round the edge of every hatch
    for (const g of this.plan.grabs || []) this.rail(g.a, g.b, g.n, OUT); this.count = this.rails.length; this.hooks();
  }
  // Rings to hook a safety line on, wherever two parts of the station meet and up the truss. The first is the one by the outer door
  hooks() { const L = this.anchors = [{ p: RING, n: V(1, 0, 0) }], R = HULL + .2; for (const x of [-4.4, 1.35, 4.95, 11.2, 17.75, 23, 28.2]) for (const [y, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) L.push({ p: V(x + .16, y * R, z * R), n: V(0, y, z) }); for (const [x, y] of [[0, 1], [-1, 0], [0, -1]]) L.push({ p: V(LX + x * R, y * R, 7.05), n: V(x, y, 0) }); for (const y of [3.6, 6.6, 9.5, 12.6]) for (const z of [1, -1]) L.push({ p: V(LX + .3, y, z * .5), n: V(0, 0, z) }); }
  hook(p, far = 99) { let b = null; for (const a of this.anchors) { const l = near(a.p, p); if (l < far) { far = l; b = a; } } return b; }
  // The nearest point on a rail
  on(r, p, o) { const t = clamp((p.x - r.a.x) * r.d.x + (p.y - r.a.y) * r.d.y + (p.z - r.a.z) * r.d.z, 0, r.l); return o.set(r.a.x + r.d.x * t, r.a.y + r.d.y * t, r.a.z + r.d.z * t); }

  // ---------- The ship joined on ----------
  // pose: { P, q } of the ship once it is held fast, square to the station. Its cabin becomes a room, its shaft a doorway with a hatch in it, and its hull something to climb about on
  dock(SHIP, pose) {
    const W = v => V().copy(v).applyQuaternion(pose.q).add(pose.P), D = v => V().copy(v).applyQuaternion(pose.q), B = o => { const a = W(V(o.x0, o.y0, o.z0)), b = W(V(o.x1, o.y1, o.z1)); return box(Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.y, b.y), Math.max(a.y, b.y), Math.min(a.z, b.z), Math.max(a.z, b.z)); }, q = this.port, ax = q.n.x ? 'x' : q.n.y ? 'y' : 'z', T = SHIP.tunnel, g = q.n[ax], M = this.mods[q.m], half1 = M.h ?? HALF, R = this.berths = shipRooms(SHIP).map(o => { const b = B(o); if (o.c) { const r = D(o.ax === 'x' ? V(1, 0, 0) : o.ax === 'y' ? V(0, 1, 0) : V(0, 0, 1)); b.run = Math.abs(r.x) > .7 ? 'x' : Math.abs(r.y) > .7 ? 'y' : 'z'; b.nip = o.c; } return b; }), at0 = T.lid.c, near0 = shipRooms(SHIP).reduce((b, o, i, l) => gapTo(o, at0) < gapTo(l[b], at0) ? i : b, 0), c = R[near0]; /* the room the shaft opens into */ this.boat = R.reduce((a, o) => box(Math.min(a.x0, o.x0), Math.max(a.x1, o.x1), Math.min(a.y0, o.y0), Math.max(a.y1, o.y1), Math.min(a.z0, o.z0), Math.max(a.z1, o.z1)));
    this.pose = pose; const lip = W(T.lid.c), wall = ax !== M.ax ? half1 * g : g < 0 ? M.a : M.b, inner = ax === 'x' ? g > 0 ? c.x0 : c.x1 : ax === 'y' ? g > 0 ? c.y0 : c.y1 : g > 0 ? c.z0 : c.z1, s0 = Math.min(wall, inner), s1 = Math.max(wall, inner), [tk, yk] = ax === 'x' ? ['z', 'y'] : ax === 'z' ? ['x', 'y'] : ['x', 'z'], half = T.clear / 2, up = SHIP.tunnel.fwd, f = D(up);
    // the lever stands beside the mouth on each side, off to where the shaft's own front is
    const side = V().crossVectors(f, q.n).normalize(), mouth = s => { const v = V().copy(q.p); v[ax] = s; return v; }, L = [mouth(s0), mouth(s1)].map((m, e) => m.addScaledVector(side, half + .45)[ax === 'x' ? 'setX' : ax === 'y' ? 'setY' : 'setZ']((e ? s1 : s0) + (e ? .1 : -.1))), a = g < 0 ? BOAT : q.m, b = g < 0 ? q.m : BOAT;
    const h = { id: 'port', a, b, ax, s0, s1, mid: (s0 + s1) / 2, at: wall + g * .35, t: q.p[tk], tc: q.p[tk], yc: q.p[yk], half, cut: half * 1.55, k: 0, to: 0, turn: 0, lev: L, sides: [a, b], c: mouth((s0 + s1) / 2), wait: 0, tube: 0 }; this.hatches.push(h); this.hatch = h; void lip;
    this.things = [...this.stuff, ...(SHIP.solids || []).map(o => B(o))]; shelve(this); this.arches = shipDoors(SHIP).map(o => arch({ ...B(o), cut: o.cut }, D(o.ax === 'x' ? V(1, 0, 0) : V(0, 0, 1)))); for (const o of SHIP.boxes) this.solid.push(B(o)); for (const r of SHIP.rails) this.rails.push({ a: W(r.a), b: W(r.b), d: D(r.d), l: r.l, n: D(r.n), m: r.m < 0 ? OUT : BOAT, kind: 'ship', c: W(r.c) });
    const u = V(), w = V(); u[tk] = 1; w[yk] = 1; for (const e of [0, 1]) { const o = mouth(e ? s1 + .1 : s0 - .1), n = V(); n[ax] = e ? 1 : -1; for (const [x, y] of [[u, w], [w, u]]) for (const i of [-1, 1]) this.rail(V().copy(o).addScaledVector(x, i * (half + .14)).addScaledVector(y, -.4), V().copy(o).addScaledVector(x, i * (half + .14)).addScaledVector(y, .4), n, h.sides[e], 'rim', h); }
    this.p[BOAT] = 1; for (const e of [-1, 1]) this.rail(V().copy(mouth(s0 + .1)).addScaledVector(side, e * (half - .07)), V().copy(mouth(s1 - .1)).addScaledVector(side, e * (half - .07)), V().copy(side).multiplyScalar(-e), BOAT, 'shaft'); this.sort(); this.chain(); return h;
  }
  undock(SHIP) { this.things = this.stuff; shelve(this); this.boat = this.pose = this.hatch = null; this.arches = []; this.hatches = this.hatches.filter(h => h.id !== 'port'); this.solid.length -= SHIP.boxes.length; for (let i = this.count; i < this.rails.length; i++) this.rails[i].gone = true; this.rails.length = this.count; this.sort(); this.chain(); }

  // ---------- What is solid ----------
  // The open space inside is rooms and doorways. A shut hatch leaves two shallow doorways with a plate between them. In front of the outer door there is a porch, so that going out and coming in is one straight way
  // ax: the way it runs, from a to b. tc, yc: its middle across that way (z and y, or x and y, or for one that runs up and down x and z), h and hy half its width there, c where its corners are cut
  sort() {
    const L = []; MODS.forEach((m, i) => L.push({ ax: m.ax, a: m.a, b: m.b, tc: m.t, yc: 0, h: HALF, hy: HALF, c: CUT, m: i })); if (this.boat) for (const o of this.berths) L.push(space(o)); this.ways = [...this.hatches, ...this.arches]; for (const h of this.arches) L.push(way(h));
    this.hatches.forEach((h, i) => { const e = 1.7, g = o => ({ ax: h.ax, tc: h.tc, yc: h.yc, h: h.half, hy: h.half, c: h.cut, m: h.a, gate: i, f0: h.s0, f1: h.s1, ...o }); if (h.k > .6) L.push(g({ a: h.s0 - e, b: h.s1 + e })); else L.push(g({ a: h.s0 - e, b: (h.at ?? h.mid) - .07, wall1: true }), g({ a: (h.at ?? h.mid) + .07, b: h.s1 + e, m: h.b, wall0: true })); if (h.b < 0) L.push({ ax: h.ax, a: h.s1, b: h.s1 + 4, tc: h.t, yc: 0, h: 2.2, hy: 2.2, c: 4, m: OUT, porch: true }); });
    this.open = L;
  }
  // How far a ball is clear of the inside walls: negative when it is in one, and n points back into the room. In front of a doorway what counts is how far off its edge is
  room(x, y, z, r, l, n) {
    let best = -1e9; for (const o of l) {
      const X = o.ax === 'x', Y = o.ax === 'y', s = X ? x : Y ? y : z, t = (X ? z : x) - o.tc, v = (Y ? z : y) - o.yc, a = s - o.a, b = o.b - s, at = Math.abs(t), ay = Math.abs(v); let d = o.h - at, k = 1, e = o.hy - ay; if (e < d) { d = e; k = 2; } e = (o.c - at - ay) * R2; if (e < d) { d = e; k = 3; } let q = k === 2 ? 0 : t < 0 ? 1 : -1, u = k === 1 ? 0 : v < 0 ? 1 : -1, w = 0; if (k === 3) { q *= R2; u *= R2; }
      if (o.gate !== undefined) { if (a < 0 && !o.wall0 || b < 0 && !o.wall1) continue; const f = s < o.f0 ? o.f0 - s : s > o.f1 ? s - o.f1 : 0; if (f > 0) { if (d <= 0) continue; const g = Math.sqrt(d * d + f * f); q *= d / g; u *= d / g; w = (s < o.f0 ? -1 : 1) * f / g; d = g; } }
      if ((o.gate === undefined || o.wall0) && a < d) { d = a; q = u = 0; w = 1; } if ((o.gate === undefined || o.wall1) && b < d) { d = b; q = u = 0; w = -1; }
      if (d > best) { best = d; X ? n.set(w, u, q) : Y ? n.set(q, w, u) : n.set(q, u, w); }
    } return best - r;
  }
  // How far somebody is along a doorway from the middle of it, and off to one side
  along(h, p) { return (h.ax === 'x' ? p.x : h.ax === 'y' ? p.y : p.z) - h.mid; }
  aside(h, p) { const t = (h.ax === 'x' ? p.z : p.x) - h.tc, v = (h.ax === 'y' ? p.z : p.y) - h.yc; return Math.sqrt(t * t + v * v); }
  // How far the hull is from here, outside, and which way is straight off it. Where two parts meet the two blend, so that going round a corner is one smooth bend
  off(p, n) {
    let W = 0, best = 1e9; n.set(0, 0, 0); const L = this.solid, N = L.length; for (let i = 0; i < N; i++) { const o = L[i], e = O[i] || (O[i] = { x: 0, y: 0, z: 0, d: 0 }); let d; if (o.r) { const X = o.ax === 'x', s = (X ? p.x : p.z) - (o.a + o.b) / 2, t = (X ? p.z : p.x) - o.t, h = Math.sqrt(p.y * p.y + t * t) || .001, u = h - o.r, w = Math.abs(s) - (o.b - o.a) / 2, g = s < 0 ? -1 : 1; let gr, gs; if (u > 0 && w > 0) { d = Math.sqrt(u * u + w * w); gr = u / d; gs = w / d * g; } else if (u > w) { d = u; gr = 1; gs = 0; } else { d = w; gr = 0; gs = g; } if (X) { e.x = gs; e.z = gr * t / h; } else { e.z = gs; e.x = gr * t / h; } e.y = gr * p.y / h; }
      else { const x = p.x - (o.x0 + o.x1) / 2, y = p.y - (o.y0 + o.y1) / 2, z = p.z - (o.z0 + o.z1) / 2, a = Math.abs(x) - (o.x1 - o.x0) / 2, b = Math.abs(y) - (o.y1 - o.y0) / 2, c = Math.abs(z) - (o.z1 - o.z0) / 2; if (a > 0 || b > 0 || c > 0) { const A = Math.max(0, a), B = Math.max(0, b), C = Math.max(0, c); d = Math.sqrt(A * A + B * B + C * C); e.x = A / d * (x < 0 ? -1 : 1); e.y = B / d * (y < 0 ? -1 : 1); e.z = C / d * (z < 0 ? -1 : 1); } else { d = Math.max(a, b, c); e.x = d === a ? x < 0 ? -1 : 1 : 0; e.y = d !== a && d === b ? y < 0 ? -1 : 1 : 0; e.z = d !== a && d !== b ? z < 0 ? -1 : 1 : 0; } }
      e.d = d; if (d < best) best = d; }
    for (let i = 0; i < N; i++) { const e = O[i]; if (e.d > best + 1.6) continue; const w = Math.exp((best - e.d) / .3); W += w; n.x += e.x * w; n.y += e.y * w; n.z += e.z * w; } const l = n.length(); if (l > .001) n.divideScalar(l); else n.set(0, 1, 0); return best - .3 * Math.log(W);
  }
  // The same with no more than the distance to the nearest of the station's own parts, for the many points of a ship
  clear(x0, y0, z0) { let best = 1e9; for (const o of this.solid) { let d; if (o.r) { const X = o.ax === 'x', s = Math.abs((X ? x0 : z0) - (o.a + o.b) / 2) - (o.b - o.a) / 2, t = (X ? z0 : x0) - o.t, u = Math.sqrt(y0 * y0 + t * t) - o.r; d = u > 0 && s > 0 ? Math.sqrt(u * u + s * s) : Math.max(u, s); } else { const a = Math.max(o.x0 - x0, x0 - o.x1), b = Math.max(o.y0 - y0, y0 - o.y1), c = Math.max(o.z0 - z0, z0 - o.z1); if (a <= 0 && b <= 0 && c <= 0) d = Math.max(a, b, c); else { const A = Math.max(0, a), B = Math.max(0, b), C = Math.max(0, c); d = Math.sqrt(A * A + B * B + C * C); } } if (d < best) best = d; } return best; }
  // Which module a point is in, or OUT
  at(p) {
    const o = this.boat; if (o && p.x >= o.x0 && p.x <= o.x1 && p.y >= o.y0 && p.y <= o.y1 && p.z >= o.z0 && p.z <= o.z1) return BOAT; for (let i = 0; i < 4; i++) { const m = MODS[i], s = m.ax === 'x' ? p.x : p.z, t = (m.ax === 'x' ? p.z : p.x) - m.t; if (s >= m.a && s <= m.b && Math.abs(t) < HALF + .02 && Math.abs(p.y) < HALF + (o ? .02 : .3)) return i; }
    for (const h of this.hatches) { const s = this.along(h, p) + h.mid; if (s > h.s0 - .03 && s < h.s1 + .03 * (h.id === 'port') && this.aside(h, p) < h.half * 1.42 + .3) return s < h.mid ? h.a : h.b; } return OUT;
  }
  between(a, b) { for (const h of this.hatches) if (h.a === a && h.b === b || h.a === b && h.b === a) return h; return null; }
  // Modules on the way from one to another, through hatches whether open or shut
  route(a, b) { const up = { [HUB]: null, [LOCK]: HUB, [LAB]: HUB, [HAB]: LAB, [OUT]: LOCK, [BOAT]: this.port.m }, line = m => { const l = [m]; while (up[m] !== null) l.push(m = up[m]); return l; }, A = line(a), B = line(b); while (A.length > 1 && B.length > 1 && A[A.length - 2] === B[B.length - 2]) { A.pop(); B.pop(); } B.pop(); return [...A, ...B.reverse()]; }

  // ---------- Ways along the outside ----------
  // Places a body floats at, all round the row, the Airlock and the truss, and which of them can be climbed between: there has to be something for a hand all the way. Made once, and again when a ship joins on or leaves
  chain() {
    this.outer = this.rails.filter(r => r.m === OUT); { const l = this.outer.filter(r => r.kind === 'hoop'), meet = (p, q) => near(p, q) < .08; for (const r of l) r.runs = l.filter(q => q !== r && (meet(r.a, q.a) || meet(r.a, q.b) || meet(r.b, q.a) || meet(r.b, q.b))); } /* a hoop is one bent rail: a hook goes round it */ const N = [], add = (x, y, z) => { const p = V(x, y, z), d = this.off(p, n1); if (d > .42 && d < 1.7 && this.grip(x, y, z)) N.push({ p, to: [] }); }, R = HULL + .7, r8 = k => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)], hx = this.big ? this.big.x : 10.4;
    for (const x of [-4.3, -2.9, -1.5, 0, 1.4, 3, 4.95, 6.6, 8.2, 10.4, 12, 13.6, 15.4, 17.75, 19.4, 21, 23, 24.8, 26.5, 28.1, hx - .74, hx + .74, hx]) for (let k = 0; k < 8; k++) { const [a, b] = r8(k); add(x, b * R, a * R); } for (const z of [2.95, 3.9, DZ, 5.9, 7]) for (let k = 0; k < 8; k++) { const [a, b] = r8(k); add(LX + a * R, b * R, z); }
    for (const y of [3.4, 4.8, 6.3, 7.8, 9.3, 10.6, 12, 13.6]) for (const [a, b] of [[0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]) add(LX + a, y, b); for (const y of [3.3, 9.3, 9.8]) for (const a of [-1, 1]) for (const b of [-1, 1]) add(LX + a * .95, y, b * .95); for (const x of [1.6, 3.2, 5, 7, 9, 11]) for (const s of [-1, 1]) for (const z of [-.6, .6]) add(LX + s * x, 9.85, z); if (this.pod) for (const s of [-1, 1]) for (const [y, z] of [[0, 2.98], [1.15, 2.72], [-1.15, 2.72]]) add(this.pod.t + s * 1.85, y, -z); const door = { p: V(SILL + .72, 0, DZ - .75), to: [] }; N.push(door); add(SILL + .72, 0, DZ + .75); for (const y of [-.8, .8]) for (const z of [-.6, 0, .6]) add(SILL + .66, y, DZ + z); /* and over and under the door, by its frame */
    for (let i = 0; i < N.length; i++) for (let j = 0; j < i; j++) { const l = near(N[i].p, N[j].p); if (l < 2.7 && this.free3(N[i].p, N[j].p) && this.climb(N[i].p, N[j].p)) { N[i].to.push([N[j], l]); N[j].to.push([N[i], l]); } } this.net = N; this.door = door;
  }
  // Is there anything out there for a hand, from here? And all the way from a to b?
  grip(x, y, z) { n1.set(x, y, z); for (const r of this.outer) { const a = r.c.x - x, b = r.c.y - y, c = r.c.z - z, f = r.l / 2 + 1; if (a * a + b * b + c * c < f * f && near(this.on(r, n1, n2), n1) < .77) return true; } return false; }
  climb(a, b) { const n = Math.ceil(near(a, b) / .3); for (let i = 1; i < n; i++) { const u = i / n; if (!this.grip(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u)) return false; } return true; }
  free3(a, b) { const n = Math.max(1, Math.ceil(near(a, b) / .45)); for (let i = 1; i < n; i++) if (this.clear(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, a.z + (b.z - a.z) * i / n) < .4) return false; return true; }
  // The way from a to b as a row of places, the last of them b itself
  way(a, b) {
    if (near(a, b) < 2.4 && this.free3(a, b)) return [b]; const N = this.net, end = p => { let q = null, qn = 1e9; for (const n of N) { const l = near(n.p, p); if (l < qn && (l < 1 || this.free3(n.p, p))) { qn = l; q = n; } } return q || N[N.length - 1]; }, A = end(a), B = end(b), D = new Map([[A, 0]]), from = new Map(), done = new Set(); for (;;) { let k = null, kn = 1e9; for (const [n, l] of D) if (!done.has(n) && l < kn) { kn = l; k = n; } if (!k || k === B) break; done.add(k); for (const [n, l] of k.to) { const g = kn + l; if (g < (D.get(n) ?? 1e9)) { D.set(n, g); from.set(n, k); } } } const out = [b]; for (let n = B; n; n = from.get(n)) out.unshift(n.p); while (out.length > 1 && near(a, out[1]) < 4 && this.free3(a, out[1]) && this.climb(a, out[1])) out.shift(); return out;
  }

  // ---------- Hatches ----------
  // Pressure holds a hatch shut until both sides match. The two doors of the airlock look after each other, and see to the air between them
  free(h) { return h.id === 'port' ? h.tube > .97 && Math.abs(this.p[h.a] - this.p[h.b]) < .13 : h.id === 'inner' || h.id === 'outer' || Math.abs(this.p[h.a] - this.press(h.b)) < .13; }
  // Held shut by the air on one side: there is a valve in it that lets the two sides match, as long as there is air worth having on both
  vents(h) { return !this.free(h) && h.id !== 'port' && h.b >= 0 && this.p[h.a] > .25 && this.p[h.b] > .25; }
  turn(h, open) { h.vent = h.bleed = false; h.to = open ? 1 : 0; if (open && (h.id === 'inner' || h.id === 'outer') && !this.manual) this.lock = h.id; }
  // ---------- Air ----------
  press(m) { return m < 0 ? 0 : this.p[m]; }
  leaking(m) { for (const h of this.holes) if (h.open && h.m === m) return h; return null; }
  joined(m) { const l = [m]; for (let i = 0; i < l.length; i++) for (const h of this.hatches) { if (h.k < .1) continue; const o = h.a === l[i] ? h.b : h.b === l[i] ? h.a : null; if (o !== null && !l.includes(o)) l.push(o); } return l; }
  step(blocked) {
    const p = this.p, dt = DT, H = this.hatches, [inn, out] = H, L = this.L, go = (m, to, sec) => { p[m] += clamp(to - p[m], -dt / sec, dt / sec); };
    // the airlock: the other door shuts first, then the air goes out or comes in, and only then does the one that was asked for move
    if (this.manual) this.lock = null; /* no power: nothing sees to the doors (hazard.js) */
    if (this.lock === 'outer') { inn.to = 0; out.hold = !(inn.k === 0 && p[LOCK] < .02); if (inn.k === 0 && !blocked) go(LOCK, 0, 4); if (out.k >= 1) this.lock = null; } else if (this.lock === 'inner') { out.to = 0; inn.hold = !(out.k === 0 && (p[LOCK] > .97 || inn.k > .05)); /* an inner door already ajar has nothing left to wait for once the outer one is shut: with the Hub thin the airlock never filled past it, and the door stood ajar for minutes */ if (out.k === 0) go(LOCK, 1, 6); if (inn.k >= 1) this.lock = null; } else { inn.hold = out.hold = false; if (out.k > .05) go(LOCK, 0, 1); else if (inn.k > .05) p[LOCK] = p[HUB]; else if (out.to === 0) go(LOCK, 1, 10); }
    let moved = false; for (const h of H) { const was = h.k; h.jam = (h === out || h === inn) && h.to === 0 && h.k > 0 && h.stuck > 0 ? (h.jam || 0) + dt : 0; if (h.jam > 1.2) { h.to = 1; h.jam = 0; h.stuck = 0; this.lock = null; const o = h === out ? inn : out; if (o.k === 0) o.to = 0; } /* it closed on somebody and they have not moved: an airlock door opens again, never with the other one, or both sides would wait for ever. Any other hatch waits until the way is clear and then shuts */ if (h.k !== h.to && !h.hold && !(h.to === 0 && h.stuck > 0)) { h.k = clamp(h.k + (h.to ? 1 : -1) * dt / 2, 0, 1); if (was === 0 || was === 1) this.events.push({ type: h.to ? 'opening' : 'closing', x: h.c.x, y: h.c.y, z: h.c.z, s: 1, m: h.a, solid: 1 }); if (h.k === h.to) this.events.push({ type: h.to ? 'opened' : 'closed', x: h.c.x, y: h.c.y, z: h.c.z, s: 1, m: h.a, solid: 1 }); if (was > .6 !== h.k > .6) moved = true; } if (h.stuck > 0) h.stuck -= dt; } if (moved) this.sort();
    // open hatches share. A big hole takes it all in seconds, a small one in about a minute, the crack in the Habitat over several. What is sound fills up from the tanks, for as long as there is anything in them
    const done = [false, false, false, false, false]; for (const m of [HUB, LAB, HAB, BOAT]) { if (done[m]) continue; const l = this.joined(m).filter(k => k >= 0), solo = l.length === 1; let v = 0, a = 0, f = 0, big = false, thin = null, flow = 0; for (const k of l) { done[k] = true; v += VOL[k]; a += p[k] * VOL[k]; f += this.stale[k] * VOL[k]; for (const h of this.holes) if (h.open && h.m === k) if (h.r <= .16) flow += (h.flow || 108 / L.last) * (1 - h.patch) * (this.boat ? 1 : .12); else if (h.seam && h.seam.pinned) thin = h; else big = true; } a /= v; f /= v; for (const k of l) { p[k] += (a - p[k]) * Math.min(1, dt * 1.5); this.stale[k] += (f - this.stale[k]) * Math.min(1, dt * .12); }
      const air = solo && m === BOAT ? 1e9 : this.tank; let used = 0; for (const k of l) if (big) go(k, 0, 6 * v / 108); else if (thin && flow < .3) p[k] = clamp(p[k] + dt * 108 / v * ((air > 0 ? .04 : 0) - p[k] * .6 * (1 - thin.seam.done)), 0, 1); /* a plate that is tacked on lets out only what its seam does not hold */ else if (flow > .3 || flow && (air <= 0 || solo && k === BOAT)) go(k, 0, v / flow); else if (solo && k === HAB && this.plan.crack) go(k, 0, L.air / .7 * (this.boat ? 1 : 5)); /* the crack creeps open; on the way in it has hardly begun */ else if (air > 0) { const was = p[k]; go(k, 1, 25 * v / 108); used += (p[k] - was) * VOL[k]; } else go(k, 0, L.thin);
      if (thin && air > 0) used += dt * 1.2; if (flow && flow <= .3) used += dt * flow; if (air < 1e9) this.tank = Math.max(0, this.tank - used); }
    { const q = this.hatch; if (q && q.k < .1 && q.tube >= 1) { const e = p[q.a] - p[q.b], d = clamp(e * .5, -dt * .06, dt * .06), v = VOL[q.a] / VOL[q.b]; p[q.a] -= d * Math.min(1, 1 / v); p[q.b] += d * Math.min(1, v); } } // the shaft's own valve sees to it that ship and station match
    for (const h of H) if (h.vent) { const e = p[h.a] - p[h.b], A = VOL[h.a], B = VOL[h.b], q = clamp(e, -.16 * dt, .16 * dt) * 2 / (A + B); p[h.a] -= q * B; p[h.b] += q * A; if (Math.abs(e) < .11) { h.vent = false; h.to = 1; } else if (h.k > 0 || !h.bleed && (p[h.a] < .2 || p[h.b] < .2)) h.vent = false; }
    const h = H[3]; if (h.k < .1 && p[LAB] > p[HAB]) { const d = Math.min((p[LAB] - p[HAB]) * .5, dt * .1); p[HAB] += d; p[LAB] -= d * .5; } // a valve in the hatch lets air through to them once there is more of it on this side
    { const w = this.airWas || (this.airWas = [p[0], p[1], p[2], p[3], p[4]]); for (const m of [HUB, LAB, HAB]) { if (p[m] > w[m] && p[m] > .01) this.stale[m] *= w[m] / p[m]; w[m] = p[m]; } } // air that comes in is fresh: a room that lost its air and is filled again is no fouler than what was left in it
    if (this.boat) this.tank = Math.max(0, this.tank - dt * L.use); { const slow = this.boat ? 1 : .15, h = this.heads || NONE; this.bat = clamp(this.bat + (this.sunny ? dt / 30 : -dt * slow / L.bat), 0, 1); if (this.flick > 0) this.flick -= dt; for (const m of [HUB, LAB, HAB]) this.stale[m] = clamp(this.stale[m] + (this.fan(m) ? -dt / 25 : dt * slow * (.45 + .1 * h[m]) / L.foul), 0, 1); } // without a fan, and somebody to breathe it, air goes foul where it stands
  }
  // How moving air pulls at something here, as an acceleration
  wind(q, m, o) { o.set(0, 0, 0); if (m < 0 || this.p[m] < .05) return o; for (const h of this.holes) if (h.open && h.m === m) { const x = h.in.x - q.x, y = h.in.y - q.y, z = h.in.z - q.z, l2 = x * x + y * y + z * z, l = Math.sqrt(l2) || .01, a = Math.min(.5, .5 * this.p[m] * (h.r / .13) * (1 - h.patch) / (l2 + .4)) / l; o.x += x * a; o.y += y * a; o.z += z * a; } return o; }
}
// Where the crew begins and comes back to, where their lines are hooked, where the plates and the maps hang and where people are safe: all in one place, because the crew's own base may one day be a ship
const PLAN = {
  ring: RING, // where the lines run from
  safe: { room: BOAT }, // aboard the ship: where in it is the ship's business
  plates: [[LOCK, LX + 1.36, DZ - 1.65, -1, 0], [LOCK, LX + 1.36, DZ - 2.2, -1, 0]].map(([m, x, z, nx, nz]) => ({ m, p: V(x, -.05, z), n: V(nx, 0, nz) })),
  tools: [[LOCK, LX + 1.42, -.68, DZ - 1.65, -1], [LOCK, LX + 1.42, -.68, DZ - 2.2, -1], [LOCK, LX + 1.42, .62, DZ - 1.9, -1, 'cable tool']].map(([m, x, y, z, nx, kind = 'welder']) => ({ kind, m, p: V(x, y, z), n: V(nx, 0, 0) })).concat({ kind: 'extinguisher', m: HUB, p: V(-3.7, -.05, 1.44), n: V(0, 0, -1), w: .5 }), // the welders, under the plates, and what cables are joined with, over them
  maps: [[LOCK, LX - 1.5, .05, DZ, 1, 0, 2.3], [LOCK, LX - .1, .1, 6.9, 0, -1, 1.9], [HUB, 3.3, .1, 1.5, 0, -1, 1.3], [LAB, 7, .1, -1.5, 0, 1, 1.3], [HAB, 19.7, .1, -1.5, 0, 1, 1.3]].map(([m, x, y, z, nx, nz, w]) => ({ m, p: V(x, y, z), n: V(nx, 0, nz), w }))
};
const Kit = { space, way, arch, shipRooms, portFor, near, sub }, NONE = [0, 0, 0, 0, 0], O = []; for (const k of ['room', 'along', 'aside', 'on']) Inside.prototype[k] = Station.prototype[k];
Object.assign(Space, { Kit, unpack, shelve, Station, Inside, PLAN, PORTS, BOAT, MODS, SOLID, HALF, CUT, HULL, DOOR, DCUT, LX, DZ, SILL, HOVER, BODY, RING, TOP, WING, HUB, LOCK, LAB, HAB, OUT });
void n1;
})();
