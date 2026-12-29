// The burning building: five storeys of rooms, walls, doors, windows and stairs, and the fire that moves through them.
// No drawing in here. The street side is +Z, the ground is y = 0, and nothing moves, so local and world metres are the same.
//
// How the fire works. The floor is a grid of one metre cells that burn, get wet and run out of fuel. Each room is a box of hot gas
// with a temperature, a smoke layer that comes down from the ceiling, and oxygen. Openings let gas, smoke and air through.
// Fire also eats what holds the place up. A floor over a fire loses strength until it drops into the room below, plaster walls burn through,
// and water stops both. Floors stay up along the walls, where they are held, so there is a ledge left to walk on.
// That is enough for the things firefighters plan around: a closed door holds a fire back, a starved room flashes when you open it,
// a hot smoke layer lights the whole room, water on the ceiling cools it, broken windows feed the fire, and a wet room can burn again.
(function () {
const { clamp, _ } = Rescue, { V, Q, UP } = _;
const F = 3.7, FLOORS = 5, X0 = -12, X1 = 12, Z0 = -6.5, Z1 = 6.5, NX = 24, NZ = 13, PER = NX * NZ, TOP = FLOORS * F, WT = .1;
const DOOR = 2.45, SILL = .9, HEAD = 2.6, AIR = { T: 0, S: 0, M: 0, o: 1, V: 1e9, out: true };
const UNIT = 25 * F, EDGE = [-8, -3, 2, 7, 12];
// Every storey is laid out differently. hall is where the corridor ends; rooms are [kind, flat, x0, x1, z0, z1];
// ways are [x, z, kind, width] on the wall between two rooms: d a front door off the corridor, i a door inside a flat, a an open archway.
// The lift stands in the middle, across the corridor from the street door, with the store cupboard beside it. The stairs open on the corridor and on nothing else.
// The same four flats on every floor, one above the other, as a block is built: north-west, north-east, south-west, south-east off one corridor.
// The ground floor gives up a kitchen to the lobby, the top floor joins the two eastern flats into one. Party walls keep clear of the window grid.
const N = -6.5, S = 6.5, WINX = [-9, -6, -3, 0, 3, 6, 9], WINZ = [-5, 0, 5], PLANS = (() => {
  const nw = f => [['kitchen', f, -8, -5, N, -3.5], ['living', f, -5, -1, N, -1.5], ['bed', f, -1, 2, N, -3.5], ['bath', f, -8, -5, -3.5, -1.5]], ne = f => [['kitchen', f, 2, 4, N, -1.5], ['living', f, 4, 8, N, -1.5], ['bed', f, 8, 12, N, -3.5], ['bath', f, 8, 12, -3.5, -1.5]];
  const sw = (f, lobby) => [['bed', f, -12, -8, 1.5, S], ['dining', f, -8, -5, 3.5, S], ['bath', f, -8, -5, 1.5, 3.5], ...(lobby ? [['living', f, -5, -2, 1.5, S]] : [['living', f, -5, -1, 1.5, S], ['kitchen', f, -1, 2, 1.5, S]])], se = (f, top) => [['bed', f, 2, 5, 3.5, S], ['bath', f, 2, 5, 1.5, 3.5], ['living', f, 5, 10, 1.5, S], [top ? 'laundry' : 'kitchen', f, 10, 12, 1.5, S]];
  // open: how the kitchens join the living rooms on this floor: an arch of that width, or 0 for a door
  const ways = (open, lobby, top) => [[-3, -1.5, 'd'], open ? [-5, -5, 'a', 2.3] : [-5, -5, 'i'], [-1, -5, 'i'], [-5, -2.5, 'i'], ...(top ? [[6, -1.5, 'a', 3]] : [[6, -1.5, 'd']]), open ? [4, -4, 'a', open] : [4, -4, 'i'], [8, -5, 'i'], [8, -2.5, 'i'],
    ...(lobby ? [[-.5, 1.5, 'a', 2.6], [-3.5, 1.5, 'd']] : [[-3, 1.5, 'd'], open ? [-1, 4, 'a', open] : [-1, 4, 'i']]), [-5, 5, 'a', 2.2], [-8, 5, 'i'], [-5, 2.5, 'i'], ...(top ? [[7.5, 1.5, 'a', 3], [2, 0, 'd']] : [[7.5, 1.5, 'd']]), [5, 5, 'i'], [5, 2.5, 'i'], open && !top ? [10, 4, 'a', Math.min(open, 2.6)] : [10, 4, 'i']];
  const floor = (open, lobby, top) => ({ hall: top ? 2 : 12, rooms: [...(lobby ? [['lobby', 0, -2, 2, 1.5, S]] : []), ...nw(1), ...ne(top ? 4 : 2), ...sw(3, lobby), ...se(4, top), ...(top ? [['dining', 4, 2, 12, -1.5, 1.5]] : [])], ways: ways(open, lobby, top) });
  return [floor(2.6, true), floor(2.6), floor(0), floor(3.2), floor(2.6, false, true)];
})();
// What stands in the rooms: how hard it burns, whether fire only blackens it (hard), and whether it is small enough to be thrown about (light)
const FURN = { bed: { fuel: 1.7 }, sofa: { fuel: 1.7 }, armchair: { fuel: 1.6 }, wardrobe: { fuel: 1.5 }, shelf: { fuel: 1.6 }, table: { fuel: 1.2 }, desk: { fuel: 1.3 }, cabinet: { fuel: 1.4 }, tv: { fuel: 1.2 }, counter: { fuel: 1.2 },
  chair: { fuel: 1.1, light: 1 }, stand: { fuel: 1.2, light: 1 }, lamp: { fuel: .9, light: 1 }, plant: { fuel: 1, light: 1 }, fridge: { fuel: .7, hard: 1 }, tub: { fuel: .5, hard: 1 }, toilet: { fuel: .5, hard: 1 }, basin: { fuel: .6, hard: 1 }, washer: { fuel: .7, hard: 1 } };
const FLOORING = { bath: .3, kitchen: .6, lobby: .35, laundry: .5 }, DIR = [[0, 1], [-1, 0], [0, -1], [1, 0]];
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });
const FLIGHT = { z0: -1.5, z1: -5, rise: F / 2 }; // each storey is two flights with a landing between them
const LIFT = { x: 0, x0: -1, x1: 1, z0: -3.5, z1: -1.5, w: 1.1, h: 2.2, half: .82, back: -3.3, front: -1.66, tall: 2.25 }; // the shaft, its landing doors, and the car that runs in it

class Tower {
  constructor(level, rnd = Dice.roll) {
    this.level = level; this.rnd = rnd; this.pace = level.pace; this.t = 0; this.events = [];
    // what walking and collisions expect of anything you can stand on
    Object.assign(this, { pos: V(), q: Q(), qi: Q(), sp: V(), sq: Q(), sqi: Q(), n: V(0, 1, 0), v: V(), w: V(), half: 90, tilt: 0, quake: 0, k: 0, still: true });
    this.zones = []; this.cores = []; this.halls = []; this.wells = []; for (let k = 0; k < FLOORS; k++) { let n = 0; const add = (kind, unit, x0, x1, z0, z1, N) => { const n0 = N ?? n, z = { id: this.zones.length, k, n: n0, kind, name: kind, unit: unit ? k * 10 + unit : 0, x0, x1, z0, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, V: (x1 - x0) * (z1 - z0) * F, T: 0, S: 0, M: 0, o: 1, U: 0, burning: 0, ports: [], crack: 0, flash: 0, room: n0 === 1 || n0 > 2 && kind !== 'lobby' }; if (N === undefined) n++; this.zones.push(z); return z; }; // n: 0 the stairs, 1 the store, 2 the corridor, above that rooms, and -1 the lift shaft
      this.cores[k] = add('stair', 0, -12, -8, -6.5, 1.5); add('store', 0, 1, 2, -3.5, -1.5); this.halls[k] = add('hall', 0, -8, PLANS[k].hall, -1.5, 1.5); for (const q of PLANS[k].rooms) add(...q); this.wells[k] = add('lift', 0, LIFT.x0, LIFT.x1, LIFT.z0, LIFT.z1, -1); }
    const N = PER * FLOORS; this.b = new Float32Array(N); this.f = new Float32Array(N); this.h = new Float32Array(N); this.wet = new Float32Array(N); this.e = new Float32Array(N); /* embers: what still glows and smokes where the flames are out */ this.f0 = new Float32Array(N); this.zi = new Int16Array(N); this.acc = 0;
    this.zi.fill(-1); for (const z of this.zones) for (let j = Math.round(z.z0 - Z0); j < Math.round(z.z1 - Z0); j++) for (let i = z.x0 - X0; i < z.x1 - X0; i++) this.zi[z.k * PER + j * NX + i] = z.id;
    for (let c = 0; c < N; c++) { const n = this.zones[this.zi[c]]; this.f[c] = n.n < 1 ? 0 : n.n === 2 ? .35 : (FLOORING[n.kind] || .75) + rnd() * .25; }
    this.f0.set(this.f); this.ports = []; this.walls = []; this.solid = []; this.items = []; this.park(); this.build(); this.furnish(); this.remap(); this.char = new Float32Array(N); // how badly each patch is burnt: it only ever grows
    this.load = new Float32Array(N); for (let c = 0; c < N; c++) { const [x, y, z] = this.centre(c), it = this.items.find(b => b.zone.id === this.zi[c] && b.y0 === y && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35); this.load[c] = it ? it.fuel : this.zones[this.zi[c]].n === 2 ? .9 : .78; } this.brace(); // beds, sofas and shelves burn far harder than bare boards
  }
  // ---------- Coming apart ----------
  // Strength of the floor under each cell, 1 down to 0. The ground stays put; the stairs are concrete and take far longer.
  brace() {
    const N = PER * FLOORS; this.slab = new Float32Array(N).fill(1); this.holes = new Uint8Array(N); this.ledge = new Uint8Array(N); this.pits = {}; this.caves = 0;
    for (let c = 0; c < N; c++) { const r = c % PER, i = r % NX, j = r / NX | 0, z = this.zi[c]; this.ledge[c] = +(!i || !j || i === NX - 1 || j === NZ - 1 || this.zi[c - 1] !== z || this.zi[c + 1] !== z || this.zi[c - NX] !== z || this.zi[c + NX] !== z); }
    for (const w of this.walls) if (w.soft) w.scorch = new Float32Array(Math.round(w.a1 - w.a0));
    for (let c = PER; c < N; c++) if (this.zones[this.zi[c]].n < 0) { this.holes[c] = 1; this.slab[c] = 0; } // there never was a floor in the lift shaft
  }
  timber(c) { return c >= PER && this.zones[this.zi[c]].n > 0 && !this.holes[c]; }
  // The lift stopped when the power went: level with a floor, or caught between two with its floor about a metre above or below the landing people can get out at.
  park() { const r = this.rnd, u = r(), v = .95 + r() * .35, k0 = r(), way = u < .22 ? 0 : u < .62 ? 1 : -1, k = way > 0 ? k0 * FLOORS | 0 : way < 0 ? 1 + (k0 * (FLOORS - 1) | 0) : k0 * FLOORS | 0; this.car = { k, way, y: k * F + way * v }; } // way: the car is above (1), below (-1) or level with (0) landing k
  inWell(x, z, g = 0) { return x > LIFT.x0 - g && x < LIFT.x1 + g && z > LIFT.z0 - g && z < LIFT.z1 + g; }
  inCar(p) { const c = this.car; return Math.abs(p.x) < LIFT.half && p.z > LIFT.back && p.z < LIFT.front + .1 && p.y > c.y - .1 && p.y < c.y + LIFT.tall - .3; }
  weaken(dt) {
    this.crumble(dt); if ((this.sagT = (this.sagT || 0) + dt) >= .5) { this.sag(this.sagT); this.sagT = 0; this.topple(); this.letDown(); }
    const { slab, b, wet, zi, zones: Z } = this, rate = dt / (this.level.stand || 170);
    for (let c = PER; c < slab.length; c++) {
      if (!this.timber(c)) continue; const d = c - PER, v = b[d] * clamp((Z[zi[d]].T - 160) / 340, 0, 1) + b[c] * .45; if (v < .05) continue; const was = slab[c], dry = 1 - Math.min(1, (wet[c] + wet[d]) * 1.6); this.wear(c, rate * v * dry);
      const now = slab[c], [x, y, z] = this.centre(c); if (was >= .6 && now < .6 || was >= .4 && now < .4 && this.ledge[c]) this.emit('plaster', x, y - .2, z, 1, { cell: c }); if (was >= .3 && now < .3 && !this.ledge[c]) this.emit('groan', x, y, z, 1);
    }
    for (const w of this.walls) if (w.soft && w.scorch) for (let i = 0; i < w.scorch.length; i++) { const a = w.a0 + i + .5, x = w.along === 'x', y = w.k * F + .5, c = this.cell(x ? a : w.at - .5, y, x ? w.at - .5 : a), d = this.cell(x ? a : w.at + .5, y, x ? w.at + .5 : a), v = Math.max(b[c] * this.char[c] * (1 - wet[c]), b[d] * this.char[d] * (1 - wet[d])); if (v < .3) continue; if ((w.scorch[i] += rate * v * .8) >= 1) { w.scorch[i] = -1e9; this.breach(w, clamp(a, w.a0 + .75, w.a1 - .75), .7); } }
  }
  wear(c, n) { if (!n || !this.timber(c)) return; this.slab[c] = Math.max(0, this.slab[c] - n * (this.ledge[c] ? .5 : 1)); if (this.slab[c] <= 0) this.cave(c); } // along the walls the boards sit on the wall plate and last twice as long. They go all the same
  // A person standing on a floor that is nearly through finishes it off
  // One that is burning now goes far sooner: brave: a firefighter, who walks on it all the same
  tread(x, y, z, dt, weight = 1, brave = false) { const c = this.cell(x, y + .1, z); if (c < 0 || !this.timber(c)) return false; const lit = brave && this.b[c] > .15; if (this.slab[c] > (lit ? .7 : .3)) return false; this.wear(c, dt * (lit ? .5 : .11) * weight); return true; }
  cave(c, bulk) { // bulk: one patch of a bigger piece, whose storeys are gone over once at the end
    if (!this.timber(c)) return; const d = c - PER, k = c / PER | 0; if (!bulk) this.shaky(k); const [x, y, z] = this.centre(c), hot = this.b[c] > .1 || this.b[d] > .1 || this.char[c] > .5; this.holes[c] = 1; this.slab[c] = 0; this.b[c] = this.h[c] = this.f[c] = 0; this.caves++;
    if (hot && this.wet[d] < .3) { this.f[d] = Math.max(this.f[d], .5); this.b[d] = Math.max(this.b[d], .35); } const drop = this.items.filter(b => b.zone.k === k && x + .5 > b.x0 && x - .5 < b.x1 && z + .5 > b.z0 && z - .5 < b.z1); if (drop.length) this.items = this.items.filter(b => !drop.includes(b));
    const id = this.zi[c], p = this.pits[id] || (this.pits[id] = (() => { const a = this.zones[this.zi[d]], b = this.zones[id], p = { kind: 'shaft', pit: true, za: a, zb: b, open: 1, area: 0, up: true, id: this.ports.length, k: k - 1 }; this.ports.push(p); a.ports.push(p); b.ports.push(p); return p; })()); p.area += .8;
    if (!bulk) { this.remap(k); this.remap(k - 1); } this.wm = null; this.emit('cave', x, y, z, 1, { cell: c, items: drop.length, things: drop, bulk }); this.strip(c, x, z);
    const r = c % PER, i = r % NX, j = r / NX | 0; for (const [n, ok] of [[c - 1, i > 0], [c + 1, i < NX - 1], [c - NX, j > 0], [c + NX, j < NZ - 1]]) if (ok && this.zi[n] === id && this.slab[n] < .8) this.slab[n] = Math.max(.02, this.slab[n] - .12); // it pulls at whatever is next to it
  }
  breach(w, c, s = 1) { if (w.ports.some(q => Math.abs(q.c - c) < (q.w + 1.4) / 2 + .1)) return null; const q = this.port(w, 'breach', c, 1.4, 0, 2.2, { open: 1 }); w.dent = null; this.pairs = null; this.remap(w.k); this.emit('burst', q.x, w.k * F + 1, q.z, s); return q; }
  // ---------- Geometry ----------
  cell(x, y, z) { const i = Math.floor(x - X0), j = Math.floor(z - Z0), k = clamp(Math.floor((y + .25) / F), 0, FLOORS - 1); return i < 0 || j < 0 || i >= NX || j >= NZ || y < -1 || y > TOP + .3 ? -1 : k * PER + j * NX + i; }
  centre(c) { const k = c / PER | 0, r = c % PER; return [X0 + r % NX + .5, k * F, Z0 + (r / NX | 0) + .5, k]; }
  inside(x, y, z) { return x > X0 && x < X1 && z > Z0 && z < Z1 && y > -1 && y < TOP; }
  storey(y) { return clamp(Math.floor((y + .3) / F), 0, FLOORS - 1); }
  zoneAt(x, y, z) { if (!this.inside(x, y, z)) return null; return this.zones[this.zi[this.storey(y) * PER + clamp(Math.floor(z - Z0), 0, NZ - 1) * NX + clamp(Math.floor(x - X0), 0, NX - 1)]]; }
  build() {
    const wall = (k, along, at, a0, a1, o = {}) => { const w = { k, along, at, a0, a1, ports: [], ...o }; this.walls.push(w); return w; }, r = this.rnd;
    const port = (w, kind, c, width, y0, y1, o = {}) => { const m = w.along === 'x' ? [[c, w.at - .5], [c, w.at + .5]] : [[w.at - .5, c], [w.at + .5, c]], y = w.k * F + 1, p = { kind, wall: w, k: w.k, c, w: width, y0, y1, open: 0, hp: 1, locked: false, burnt: false, id: this.ports.length, za: this.zoneAt(m[0][0], y, m[0][1]), zb: this.zoneAt(m[1][0], y, m[1][1]), x: w.along === 'x' ? c : w.at, z: w.along === 'x' ? w.at : c, ajar: 0, ...o }; w.ports.push(p); this.ports.push(p); for (const n of [p.za, p.zb]) n?.ports.push(p); return p; }; this.port = port;
    for (let k = 0; k < FLOORS; k++) {
      const Z = this.zones.filter(z => z.k === k), win = (w, c) => port(w, 'window', c, 1.6, SILL, HEAD);
      const south = wall(k, 'x', Z1, X0, X1, { ext: 1 }), north = wall(k, 'x', Z0, X0, X1, { ext: 1 }), east = wall(k, 'z', X1, Z0, Z1, { ext: 1 }); wall(k, 'z', X0, Z0, Z1, { ext: 1 });
      for (const x of WINX) { const a = this.zoneAt(x, k * F + 1, Z1 - .5), b = this.zoneAt(x, k * F + 1, Z0 + .5); if (a && a.n && a.kind !== 'lobby') win(south, x); if (b && b.n) win(north, x); } for (const z of WINZ) { const e = this.zoneAt(X1 - .5, k * F + 1, z); if (e && e.n) win(east, z); } /* one grid of windows on every floor, the same either side of the middle */ if (!k) port(south, 'door', -.5, 2.6, 0, 2.8, { front: 1, open: 1 });
      // a wall wherever two rooms meet: brick round the stairs, lath and plaster everywhere else
      for (let i = 0; i < Z.length; i++) for (let j = i + 1; j < Z.length; j++) { const a = Z[i], b = Z[j], o = a.n < 1 || b.n < 1 ? {} : { soft: 1 };
        if (a.x1 === b.x0 || b.x1 === a.x0) { const lo = Math.max(a.z0, b.z0), hi = Math.min(a.z1, b.z1); if (hi - lo > .01) wall(k, 'z', a.x1 === b.x0 ? a.x1 : a.x0, lo, hi, o); }
        if (a.z1 === b.z0 || b.z1 === a.z0) { const lo = Math.max(a.x0, b.x0), hi = Math.min(a.x1, b.x1); if (hi - lo > .01) wall(k, 'x', a.z1 === b.z0 ? a.z1 : a.z0, lo, hi, o); } }
      const find = (x, z) => this.walls.find(w => w.k === k && !w.ext && (w.along === 'x' ? Math.abs(w.at - z) < .01 && x > w.a0 && x < w.a1 : Math.abs(w.at - x) < .01 && z > w.a0 && z < w.a1));
      port(find(-8, 0), 'door', 0, 1.8, 0, DOOR, { stair: 1, s: -1 }); port(find(1.5, -1.5), 'door', 1.5, .8, 0, DOOR, { s: 1, inner: 1 }); port(find(0, -1.5), 'lift', LIFT.x, LIFT.w, 0, LIFT.h, { gap: 0, dial: k * F > this.car.y + .3 ? -1 : 1 });
      for (const [x, z, t, wd] of PLANS[k].ways) { const w = find(x, z), X = w.along === 'x', c = X ? x : z; if (t === 'a') { port(w, 'arch', c, wd, 0, 3, { open: 1 }); continue; }
        const locked = r() < (t === 'd' ? .22 : .1), open = r() < (t === 'd' ? .28 : .5) ? 1 : 0; port(w, 'door', c, t === 'd' ? 1.5 : 1.3, 0, DOOR, { s: X ? (z < 0 ? 1 : -1) : 1, locked, open, inner: t === 'i' ? 1 : 0 }); }
      for (const z of Z) z.front = z.n > 0 && z.kind !== 'lobby' && z.ports.some(p => p.kind === 'window' && p.wall === south);
    }
    for (const p of this.ports) if (p.locked) p.open = 0;
    for (let k = 0; k < FLOORS - 1; k++) { const a = this.cores[k], b = this.cores[k + 1], p = { kind: 'shaft', za: a, zb: b, open: 1, area: 5, up: true, id: this.ports.length, k }; this.ports.push(p); a.ports.push(p); b.ports.push(p); }
    for (let k = 0; k < FLOORS; k++) { const a = this.wells[k], b = this.wells[k + 1] || null, p = { kind: 'shaft', za: a, zb: b, open: 1, area: b ? 2.6 : .12, up: !!b, id: this.ports.length, k }; this.ports.push(p); a.ports.push(p); b && b.ports.push(p); } // the lift shaft is one tall chimney, with a small vent at the top
    const c = this.car.y, W = LIFT.half, car = (x0, x1, y0, y1, z0, z1) => box(x0, x1, c + y0, c + y1, z0, z1, { car: 1 });
    this.fixed = [car(-W, W, -.12, 0, LIFT.back, LIFT.front), car(-W, W, LIFT.tall, LIFT.tall + .1, LIFT.back, LIFT.front), car(-W, -W + .05, 0, LIFT.tall, LIFT.back, LIFT.front), car(W - .05, W, 0, LIFT.tall, LIFT.back, LIFT.front), car(-W, W, 0, LIFT.tall, LIFT.back, LIFT.back + .05), box(-10.08, -9.92, 0, 4 * F + 1.1, -5, -1.5, { core: 1 }), box(X0, -10, 4 * F, 4 * F + 1.1, -1.6, -1.45, { rail: 1 }), box(-10, -8, 0, 1.1, -1.62, -1.5, { rail: 1 })]; // the wall between the flights, and rails where there is no way on
  }
  // The doors and arches between a room and the corridor, nearest the room first
  wayOut(z) { const seen = new Map([[z, []]]), q = [z]; while (q.length) { const a = q.shift(); if (a.n === 2) return seen.get(a); for (const p of a.ports) { if (p.kind !== 'door' && p.kind !== 'arch') continue; const b = p.za === a ? p.zb : p.za; if (b && b.k === z.k && !seen.has(b) && b.n) { seen.set(b, [...seen.get(a), p]); q.push(b); } } } return []; }
  mix(l) { for (let i = l.length - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; } // the same shuffle on every machine
  // Each room gets what you would expect to find there, against the walls, clear of every door, archway and window
  furnish() {
    const r = this.rnd, hit = (a, b, g = 0) => a.x0 < b.x1 + g && a.x1 > b.x0 - g && a.z0 < b.z1 + g && a.z1 > b.z0 - g; this.decor = [];
    for (const z of this.zones) {
      if (z.n < 1) continue; const y = z.k * F, mine = [], keep = [], hue = z.hue = r() * 4 | 0, A = (z.x1 - z.x0) * (z.z1 - z.z0), flat = this.zones.filter(q => q.unit && q.unit === z.unit), has = k => flat.some(q => q.kind === k), wide = z.x1 - z.x0 >= z.z1 - z.z0;
      for (const p of z.ports) { if (!p.wall) continue; const X = p.wall.along === 'x', at = p.wall.at, into = (X ? at < z.z : at < z.x) ? 1 : -1, d = p.kind === 'window' ? .6 : p.kind === 'door' || p.kind === 'lift' ? 1.15 : .9, a0 = p.c - p.w / 2 - .12, a1 = p.c + p.w / 2 + .2, b0 = Math.min(at, at + into * d), b1 = Math.max(at, at + into * d); keep.push(X ? { x0: a0, x1: a1, z0: b0, z1: b1, low: p.kind === 'window' } : { x0: b0, x1: b1, z0: a0, z1: a1, low: p.kind === 'window' }); }
      const fits = (b, h, g, skip) => b.x0 > z.x0 + .13 && b.x1 < z.x1 - .13 && b.z0 > z.z0 + .13 && b.z1 < z.z1 - .13 && !keep.some(q => hit(b, q) && !(q.low && h < SILL + .05)) && !mine.some(q => q !== skip && hit(b, q, g));
      const add = (b, kind, h, o) => { const it = box(b.x0, b.x1, y, y + h, b.z0, b.z1, { kind, zone: z, hue, furn: 1, hp: 1, face: b.face, ...FURN[kind], ...o }); this.items.push(it); mine.push(it); return it; };
      // side 0 is the wall at z0, 1 the wall at x1, 2 the wall at z1, 3 the wall at x0: w runs along it and d comes out into the room
      const rect = (side, a, w, d) => side === 0 ? { x0: a - w / 2, x1: a + w / 2, z0: z.z0 + .14, z1: z.z0 + .14 + d, face: 0 } : side === 2 ? { x0: a - w / 2, x1: a + w / 2, z0: z.z1 - .14 - d, z1: z.z1 - .14, face: 2 } : side === 3 ? { x0: z.x0 + .14, x1: z.x0 + .14 + d, z0: a - w / 2, z1: a + w / 2, face: 3 } : { x0: z.x1 - .14 - d, x1: z.x1 - .14, z0: a - w / 2, z1: a + w / 2, face: 1 };
      const by = (kind, w, d, h, o = {}) => { for (const side of this.mix((o.sides || [0, 1, 2, 3]).slice())) { const X = side % 2 === 0, lo = (X ? z.x0 : z.z0) + .14 + w / 2, hi = (X ? z.x1 : z.z1) - .14 - w / 2; if (hi < lo) continue; const n = Math.max(1, Math.round((hi - lo) / .25)), l = []; for (let i = 0; i <= n; i++) l.push(i);
          if (o.corner) l.sort((a, b) => Math.min(a, n - a) - Math.min(b, n - b) || a - b); else { const s0 = r() * (n + 1) | 0; for (let i = 0; i <= n; i++) l[i] = (i + s0) % (n + 1); }
          for (const i of l) { const b = rect(side, lo + (hi - lo) * i / n, w, d); if (fits(b, h, o.gap === undefined ? .08 : o.gap)) return add(b, kind, h, o.o); } } return null; };
      const mid = (kind, wx, wz, h, cx, cz, o = {}) => { const b = { x0: cx - wx / 2, x1: cx + wx / 2, z0: cz - wz / 2, z1: cz + wz / 2, face: wx >= wz ? 0 : 3 }; return fits(b, h, o.gap === undefined ? .5 : o.gap) ? add(b, kind, h, o.o) : null; };
      const beside = (it, kind, w, d, h, o) => { const X = it.face % 2 === 0, c = X ? (it.x0 + it.x1) / 2 : (it.z0 + it.z1) / 2, half = (X ? it.x1 - it.x0 : it.z1 - it.z0) / 2; for (const s of this.mix([-1, 1])) { const b = rect(it.face, c + s * (half + w / 2 + .06), w, d); if (fits(b, h, .03)) return add(b, kind, h, o); } return null; };
      const lit = (it, kind) => this.decor.push({ kind, zone: z, x: (it.x0 + it.x1) / 2, y: it.y1, z: (it.z0 + it.z1) / 2, on: 1, light: 1, id: this.decor.length, by: it });
      // a table with chairs pushed in round it
      const dine = (cx, cz, n) => { const t = mid('table', wide ? 1.7 : .95, wide ? .95 : 1.7, .76, cx, cz, { gap: .6 }); if (!t) return null; const L = wide ? [t.x0, t.x1] : [t.z0, t.z1], m = n / 2; for (let i = 0; i < n; i++) { const a = L[0] + (L[1] - L[0]) * ((i % m) + .5) / m, sd = i < m ? -1 : 1, e = sd < 0 ? (wide ? t.z0 : t.x0) - .2 : (wide ? t.z1 : t.x1) + .2, b = wide ? { x0: a - .22, x1: a + .22, z0: e - .22, z1: e + .22, face: sd < 0 ? 0 : 2 } : { x0: e - .22, x1: e + .22, z0: a - .22, z1: a + .22, face: sd < 0 ? 3 : 1 }; if (fits(b, .9, .02, t)) add(b, 'chair', .9); } return t; };
      const bedroom = () => { const bed = by('bed', A >= 14 ? 1.6 : 1, 2.05, .62, { corner: A < 14 }); if (bed) { const n = beside(bed, 'stand', .45, .42, .52); if (n) lit(n, 'tablelamp'); if (A >= 14) { const m = beside(bed, 'stand', .45, .42, .52); if (m && r() < .5) lit(m, 'tablelamp'); } this.decor.push({ kind: 'rug', zone: z, x0: bed.x0 - .5, x1: bed.x1 + .5, z0: bed.z0 - .4, z1: bed.z1 + .4, y, hue, id: this.decor.length }); } by('wardrobe', 1.2, .6, 1.95) || by('wardrobe', .9, .55, 1.95); return bed; };
      const cook = L => { const c = by('counter', L, .62, .92, { corner: 1 }); if (c) this.decor.push({ kind: 'cupboard', zone: z, x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, y: y + 1.5, face: c.face, id: this.decor.length }); by('fridge', .72, .68, 1.85, { corner: 1 }); return c; };
      if (z.n === 1) by('shelf', .7, .4, 1.9, { sides: [0] });
      else if (z.kind === 'living') {
        const sofa = by('sofa', 2.1, .95, .82) || by('sofa', 1.6, .9, .82); if (sofa) { const [dx, dz] = DIR[sofa.face], X = sofa.face % 2 === 0, cx = (sofa.x0 + sofa.x1) / 2 + dx * 1.4, cz = (sofa.z0 + sofa.z1) / 2 + dz * 1.4, t = mid('table', X ? 1.1 : .6, X ? .6 : 1.1, .42, cx, cz, { gap: .3, o: { low: 1 } }); if (t) this.decor.push({ kind: 'rug', zone: z, x0: t.x0 - .7, x1: t.x1 + .7, z0: t.z0 - .7, z1: t.z1 + .7, y, hue, id: this.decor.length }); by('tv', 1.5, .42, 1.25, { sides: [(sofa.face + 2) % 4] }) || by('tv', 1.1, .4, 1.15, { sides: [(sofa.face + 2) % 4] }) || by('tv', 1.1, .4, 1.15); }
        if (!has('bed')) bedroom(); if (!has('kitchen')) cook(1.8); by('shelf', 1.2, .36, 1.9); by('armchair', .9, .9, .82, { corner: 1 }); const lamp = by('lamp', .34, .34, 1.62, { corner: 1 }); if (lamp) lit(lamp, 'floorlamp'); by('plant', .44, .44, 1.15, { corner: 1 });
        if (!has('dining') && !has('kitchen') && A >= 30) dine(z.x + (wide ? 1.2 : 0), z.z + (wide ? 0 : 1.2), 4);
      } else if (z.kind === 'kitchen') { cook(A >= 18 ? 2.6 : A >= 8 ? 2.2 : 1.3); if (A >= 18) dine(z.x, z.z, 4); else if (A >= 12) by('table', 1.1, .7, .76); if (A >= 12) by('cabinet', 1.2, .45, .9); }
      else if (z.kind === 'dining') { dine(z.x, z.z, 6); by('cabinet', 1.5, .45, .9); by('shelf', 1.1, .36, 1.9); by('plant', .44, .44, 1.15, { corner: 1 }); }
      else if (z.kind === 'bed') { bedroom(); if (A >= 12) { const d = by('desk', 1.2, .6, .76); if (d) { const [dx, dz] = DIR[d.face], b = { x0: (d.x0 + d.x1) / 2 + dx * .5 - .22, x1: (d.x0 + d.x1) / 2 + dx * .5 + .22, z0: (d.z0 + d.z1) / 2 + dz * .5 - .22, z1: (d.z0 + d.z1) / 2 + dz * .5 + .22, face: (d.face + 2) % 4 }; if (fits(b, .9, .02, d)) add(b, 'chair', .9); lit(d, 'tablelamp'); } } by('cabinet', 1, .45, .9); if (A >= 16) by('armchair', .85, .85, .82, { corner: 1 }); }
      else if (z.kind === 'bath') { const wc = by('toilet', .45, .68, .8, { corner: 1 }), b = by('basin', .6, .45, .88) || by('basin', .5, .38, .88); by('tub', 1.7, .75, .58, { corner: 1 }) || by('tub', 1.5, .72, .58) || by('tub', .9, .9, .58, { corner: 1 }); void wc; if (b) this.decor.push({ kind: 'mirror', zone: z, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2, y: y + 1.55, face: b.face, id: this.decor.length }); }
      else if (z.kind === 'entry') { by('cabinet', .9, .34, .85); }
      else if (z.kind === 'laundry') { for (let i = 0; i < 3; i++) by('washer', .62, .62, .88, { gap: .02 }); by('table', 1.4, .7, .76); by('shelf', 1.2, .4, 1.9); }
      else if (z.kind === 'lobby') { by('plant', .5, .5, 1.3, { corner: 1 }); by('plant', .5, .5, 1.3, { corner: 1 }); by('cabinet', 1.3, .36, .9, { sides: [1, 3] }); }
      // ceiling lights in the rooms, wall lights along the corridor, pictures, and curtains at the windows
      if (z.n === 2) { for (const s of [-1, 1]) for (let x = z.x0 + 1.6; x < z.x1 - .5; x += 3.6) { const w = z.ports.some(p => p.wall && p.wall.along === 'x' && Math.sign(p.wall.at) === s && Math.abs(p.c - x) < p.w / 2 + .5); if (!w) this.decor.push({ kind: 'sconce', zone: z, x, y: y + 2.1, z: s * 1.38, face: s < 0 ? 0 : 2, on: 1, light: 1, id: this.decor.length }); else if (!z.ports.some(p => p.wall && p.wall.along === 'x' && Math.sign(p.wall.at) === s && Math.abs(p.c - x - 1.8) < p.w / 2 + .8) && x + 1.8 < z.x1 - .6) this.decor.push({ kind: 'art', zone: z, x: x + 1.8, y: y + 1.6, z: s * 1.38, face: s < 0 ? 0 : 2, w: .7, h: .5, hue: r() * 6 | 0, id: this.decor.length }); } }
      else { const n = A >= 28 ? 2 : 1; for (let i = 0; i < n; i++) this.decor.push({ kind: 'ceil', zone: z, x: wide ? z.x0 + (z.x1 - z.x0) * (i + .5) / n : z.x, y: y + F - .2, z: wide ? z.z : z.z0 + (z.z1 - z.z0) * (i + .5) / n, on: 1, light: 1, id: this.decor.length }); }
      if (z.n > 2 && z.kind !== 'bath' && z.kind !== 'laundry') for (const side of this.mix([0, 1, 2, 3]).slice(0, A >= 20 ? 2 : 1)) { const X = side % 2 === 0, at = side === 0 ? z.z0 : side === 2 ? z.z1 : side === 3 ? z.x0 : z.x1, lo = (X ? z.x0 : z.z0) + .9, hi = (X ? z.x1 : z.z1) - .9; if (hi <= lo) continue; const a = lo + r() * (hi - lo), w = .6 + r() * .5, q = rect(side, a, w + .3, .5);
        if (z.ports.some(p => p.wall && Math.abs(p.wall.at - at) < .01 && (p.wall.along === 'x') === X && Math.abs(p.c - a) < p.w / 2 + w / 2 + .25) || mine.some(m => m.y1 - y > 1.15 && hit(q, m))) continue; this.decor.push({ kind: 'art', zone: z, x: X ? a : at + (side === 3 ? .12 : -.12), y: y + 1.62, z: X ? at + (side === 0 ? .12 : -.12) : a, face: side, w, h: .45 + r() * .3, hue: r() * 6 | 0, id: this.decor.length }); }
      if (z.kind === 'living' || z.kind === 'bed' || z.kind === 'dining') for (const p of z.ports) if (p.kind === 'window') this.decor.push({ kind: 'curtain', zone: z, port: p, hue, id: this.decor.length });
      this.clearWay(z, mine);
    }
  }
  // Nothing may stand between one way into a room and another: take things out until you can walk it
  clearWay(z, mine) {
    const y = z.k * F + .3, ins = z.ports.filter(p => p.wall && (p.kind === 'door' || p.kind === 'arch')).map(p => { const X = p.wall.along === 'x', at = p.wall.at, s = (X ? at < z.z : at < z.x) ? .5 : -.5; return this.cell(X ? p.c : at + s, y, X ? at + s : p.c); });
    for (let pass = 0; pass < 12; pass++) { const l = this.cellsOf(z), free = new Set(l.filter(c => { const [x, , q] = this.centre(c); return !mine.some(b => x > b.x0 - .32 && x < b.x1 + .32 && q > b.z0 - .32 && q < b.z1 + .32); })), seen = new Set(), go = [ins.find(c => free.has(c))]; if (go[0] === undefined) go.length = 0; else seen.add(go[0]);
      while (go.length) { const c = go.pop(); for (const d of [-1, 1, -NX, NX]) { const n = c + d; if (free.has(n) && !seen.has(n) && (Math.abs(d) > 1 || (c % NX) + d >= 0 && (c % NX) + d < NX)) { seen.add(n); go.push(n); } } }
      z.open = seen; if (ins.every(c => seen.has(c)) && seen.size >= l.length * .3 || !mine.length) return; const worst = mine.reduce((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) > (a.x1 - a.x0) * (a.z1 - a.z0) ? b : a); mine.splice(mine.indexOf(worst), 1); this.items.splice(this.items.indexOf(worst), 1); this.decor = this.decor.filter(d => d.by !== worst); }
  }
  // Solid pieces of one wall: whatever is left around its openings
  pieces(w) {
    const o = [], y = w.k * F, mk = (a0, a1, y0, y1, e) => { if (a1 - a0 > .02 && y1 - y0 > .02) o.push(w.along === 'x' ? box(a0, a1, y + y0, y + y1, w.at - WT, w.at + WT, e) : box(w.at - WT, w.at + WT, y + y0, y + y1, a0, a1, e)); }; let a = w.a0; const l = [...w.ports].sort((p, q) => p.c - q.c);
    for (const p of l) { const soft = p.kind === 'breach' && !p.full, s = Math.max(a, p.c - p.w / 2 - (soft ? .3 : 0)), e = Math.min(w.a1, p.c + p.w / 2 + (soft ? .3 : 0)); mk(a, s, 0, F, { wall: w }); mk(s, e, 0, p.y0, { wall: w }); mk(s, e, p.y1 + (soft ? .4 : 0), F, { wall: w }); if (this.shut(p)) mk(s, e, p.y0, p.y1, { wall: w, port: p }); a = e; } mk(a, w.a1, 0, F, { wall: w }); return o;
  }
  // The leaf of a door: where it hangs, which way it lies when shut, and which way it is swinging
  leaf(p) { const x = p.wall.along === 'x'; if (p.s === undefined) p.s = x ? (p.wall.at < 0 ? 1 : -1) * (p.wall.a1 < 0 ? -1 : 1) : 1; return x ? { x: p.c - p.w / 2, z: p.wall.at, a: 0, s: p.s } : { x: p.wall.at, z: p.c + p.w / 2, a: Math.PI / 2, s: p.s }; }
  shut(p) { return p.kind === 'lift' ? p.open < 1 : p.kind === 'door' ? p.open < .5 && !p.burnt : p.kind === 'window' ? !p.open : false; }
  // Boxes near each cell, so nothing has to look through the whole building. Rebuilt for a floor when a door or wall changes.
  remap(k) {
    if (k === undefined) { this.lists = Array.from({ length: PER * FLOORS }, () => null); this.out0 = null; } else { for (let c = k * PER; c < (k + 1) * PER; c++) this.lists[c] = null; this.out0 = null; }
    const floors = k === undefined ? [0, 1, 2, 3, 4] : [k]; this.byFloor = this.byFloor || []; for (const f of floors) this.byFloor[f] = [...this.walls.filter(w => w.k === f).flatMap(w => this.pieces(w)), ...this.items.filter(b => b.zone.k === f), ...this.fixed.filter(b => b.y0 < (f + 1) * F && b.y1 > f * F)]; this.version = (this.version || 0) + 1; if (this.wayOk) this.wayOk = null;
  }
  near(x, y, z) { // solid boxes within about a metre of a point
    const c = this.cell(x, y, z); if (c >= 0) { let l = this.lists[c]; if (!l) { const [cx, , cz, k] = this.centre(c); l = this.lists[c] = this.byFloor[k].filter(b => cx > b.x0 - 1.4 && cx < b.x1 + 1.4 && cz > b.z0 - 1.4 && cz < b.z1 + 1.4); } return l; }
    if (y > TOP + 2 || x < X0 - 2 || x > X1 + 2 || z < Z0 - 2 || z > Z1 + 2) return this.yard; const k = this.storey(y); return [...this.byFloor[k].filter(b => b.wall && b.wall.ext && x > b.x0 - 1.4 && x < b.x1 + 1.4 && z > b.z0 - 1.4 && z < b.z1 + 1.4), ...this.yard];
  }
  close(p) { return this.near(p.x, p.y, p.z); }
  local(p, o) { return o.set(p.x, p.y, p.z); }
  world(x, y, z, o) { return o.set(x, y, z); }
  velAt(p, o) { return o.set(0, 0, 0); }
  sub() {}
  railed() { return false; }
  // Height of the ground, a floor or the stairs under a point
  floor(x, y, z) {
    if (y < -3) return -99; const lim = y + .35; let f = 0; if (this.inside(x, y, z)) { if (x < -8 && z < -1.5) f = this.stairs(x, lim, z); else { let k = clamp(Math.floor(lim / F), 0, FLOORS - 1); if (k && this.holes) { const r = Math.floor(z - Z0) * NX + Math.floor(x - X0); while (k > 0 && this.holes[k * PER + r]) k--; } f = k * F; if (Math.abs(x) < LIFT.half && z > LIFT.back && z < LIFT.front) { const c = this.car.y, up = c + LIFT.tall + .1; if (up <= lim) f = Math.max(f, up); else if (c <= lim) f = Math.max(f, c); } } } /* in the lift, or on its roof */
    for (const b of this.near(x, y, z)) if (b.y1 > f && b.y1 < 9 + f && y > b.y1 - .55 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && !b.wall) f = b.y1; return f;
  }
  stairs(x, lim, z) { const u = clamp((FLIGHT.z0 - z) / (FLIGHT.z0 - FLIGHT.z1), 0, 1), h = x < -10 ? u * FLIGHT.rise : u >= 1 ? FLIGHT.rise : F - u * FLIGHT.rise, k0 = x < -10 || u >= 1 ? 0 : -1; let k = clamp(Math.floor((lim - h) / F), k0, FLOORS - 2); if (this.holes) { const r = Math.max(0, Math.floor(z - Z0)) * NX + Math.max(0, Math.floor(x - X0)); while (k >= 0 && this.holes[k * PER + r]) k--; if (k < k0) return 0; } return Math.max(0, k * F + h); }
  // Way out for a ball inside something solid
  out(p, r, n, body, near) {
    for (const b of near || this.near(p.x, p.y, p.z)) { if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + (b.wall ? -.15 : r) || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.wall ? 99 : b.y1 + r - p.y, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, dn = b.y0 > .5 && (b.wall || b.car) && p.y < b.y0 + .1 ? p.y - b.y0 + r : 99, m = Math.min(up, a, c, d, e, dn);
      if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); return m; }
    const f = this.floor(p.x, p.y, p.z); if (f < -50) return 0; const up = f + r - p.y; if (up <= 0) return 0; n.set(0, 1, 0); return Math.min(up, .5);
  }
  // Is there something solid here? Used by water, which also stops at ceilings
  blocked(x, y, z) { for (const b of this.near(x, y, z)) if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1 && !(b.port && b.port.wood && this.through(b.port, x, y, z))) return b; return null; }
  // Clear line between two points, for heat, aim and the camera
  sees(a, b, glass = true, step = .16) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / step)); for (let i = 1; i < n; i++) { const u = i / n, h = this.blocked(a.x + dx * u, a.y + dy * u, a.z + dz * u); if (h && !(glass && h.port && h.port.kind === 'window')) return false; } return this.storey(a.y) === this.storey(b.y) || !this.inside(a.x, a.y, a.z) || !this.inside(b.x, b.y, b.z); }
  emit(type, x, y, z, s, o) { this.events.push({ type, x, y, z, s, ...o }); }

  // ---------- Openings ----------
  set(p, open) { if (p.open === open) return; p.open = open; this.remap(p.k); }
  smash(p, out) { if (p.kind !== 'window' || p.open) return; this.set(p, 1); this.emit('glass', p.x, p.k * F + 1.6, p.z, 1, { out }); }
  // An axe blow on a door, a window or a plaster wall. Returns what gave way, or true for a hit.
  chop(b, x, z, y = b.wall ? b.wall.k * F + 1.3 : 1.3) {
    const p = b.port, w = b.wall; if (p) { if (p.kind === 'window') { this.smash(p); return 'glass'; } if (p.kind === 'lift') { this.emit('clang', x, y, z, 1); return true; } /* steel: an axe only rings on it */ return this.hack(p, ...this.on(p, x, y, z), 1.35); }
    if (!w) { return null; } this.emit('chop', x, w.k * F + 1.2, z, 1); if (!w.soft) return true; const c = clamp(w.along === 'x' ? x : z, w.a0 + .75, w.a1 - .75); if (w.ports.some(q => Math.abs(q.c - c) < (q.w + 1.4) / 2 + .1)) return true;
    if (!w.dent || Math.abs(w.dent.c - c) > .8) w.dent = { c, n: 0 }; if (++w.dent.n < 5) return true; this.breach(w, w.dent.c); return 'wall';
  }
  area(p) { return p.kind === 'shaft' ? p.area : p.kind === 'lift' ? p.w * p.y1 * (.02 + .98 * (p.open ? 1 : p.gap * .7)) : p.w * (p.y1 - p.y0) * (this.shut(p) ? p.kind === 'door' ? (p.open > 0 ? .1 : p.chock ? .07 : .025) + this.gapIn(p) : 0 : p.burnt ? 1 : Math.max(.03, p.open)); }

  // ---------- Fire ----------
  light(z, n = 2) { const l = this.cellsOf(z), c = l[this.rnd() * l.length | 0], [x, , w] = this.centre(c); for (const q of l) { const [a, , b] = this.centre(q); if (Math.hypot(a - x, b - w) < n * .6) this.b[q] = .6; } }
  cellsOf(z) { if (z.cells) return z.cells; z.cells = []; for (let c = z.k * PER; c < (z.k + 1) * PER; c++) if (this.zi[c] === z.id) z.cells.push(c); return z.cells; }
  // Cells that face each other through each opening
  links() { if (this.pairs) return this.pairs; const l = this.pairs = []; for (const p of this.ports) { if (p.kind === 'shaft' || p.kind === 'window' || p.kind === 'lift') continue; for (let a = Math.floor(p.c - p.w / 2 + .3); a <= p.c + p.w / 2 - .3; a++) { const x = p.wall.along === 'x', y = p.k * F + .5, c = clamp(a + .5, p.c - p.w / 2 + .1, p.c + p.w / 2 - .1), i = this.cell(x ? c : p.wall.at - .5, y, x ? p.wall.at - .5 : c), j = this.cell(x ? c : p.wall.at + .5, y, x ? p.wall.at + .5 : c); if (i >= 0 && j >= 0) l.push([i, j, p]); } } return l; }
  step(dt) { this.t += dt; this.acc += dt; while (this.acc >= .1) { this.acc -= .1; this.burn(.1); this.weaken(.1); this.things(.1); } for (const p of this.ports) if (p.kind === 'door') { const to = p.closing ? 0 : this.shut(p) ? p.open > 0 ? .13 : p.chock ? .07 : 0 : 1, lim = p.stop ?? 1, v = (to - p.ajar) * Math.min(1, dt * 7); p.ajar = p.closing ? Math.max(p.ajar + v, p.hold || 0) : v > 0 ? Math.max(p.ajar, Math.min(p.ajar + v, lim)) : p.ajar + v; if (p.rattle) p.rattle = Math.max(0, p.rattle - dt); } }
  burn(dt) {
    const { b, f, h, wet, e, zi, zones: Z, pace } = this, N = b.length; for (const z of Z) { z.q = 0; z.burning = 0; z.ash = 0; }
    for (let c = 0; c < N; c++) { // the cells
      const z = Z[zi[c]], air = clamp((z.o - .22) / .3, 0, 1); if (wet[c] > 0) wet[c] = Math.max(0, wet[c] - dt * (.004 + z.T / 600 * .022 + b[c] * .1));
      if (b[c] > 0) {
        let v = b[c]; v += dt * (v * (1 - v) * .16 * pace * air - (v > .14 ? (1 - air) * v * .07 : 0) - wet[c] * v * 1.6); f[c] -= dt * v / 420; if (f[c] < .06) v -= dt * .06; b[c] = v < .02 ? 0 : v > 1 ? 1 : v; if (v < .02 && this.char[c] > .15) e[c] = Math.max(e[c], .6); z.q += v * (.35 + .65 * air) * this.load[c]; this.char[c] = Math.min(1, this.char[c] + dt * v * .03); if (v > .1) z.burning++;
        if (v > .25) { const r = c % PER, i = r % NX, j = r / NX | 0, g = dt * v * .055 * pace * (.3 + .7 * air); if (i > 0 && zi[c - 1] === z.id) h[c - 1] += g * this.load[c - 1]; if (i < NX - 1 && zi[c + 1] === z.id) h[c + 1] += g * this.load[c + 1]; if (j > 0 && zi[c - NX] === z.id) h[c - NX] += g * this.load[c - NX]; if (j < NZ - 1 && zi[c + NX] === z.id) h[c + NX] += g * this.load[c + NX]; }
      } else if (f[c] > .06) { h[c] += dt * (z.T > 330 ? (z.T - 330) / 260 * .1 * pace : e[c] > .15 && wet[c] < .28 ? 0 : -.02); if (wet[c] > 0) h[c] = Math.min(h[c], 1 - wet[c] * 2); if (h[c] < 0) h[c] = 0; else if (this.char[c] < h[c] * .32) this.char[c] += dt * .02; if (e[c] > 0) { z.ash += e[c]; e[c] = Math.max(0, e[c] - dt * (.011 + wet[c] * .16)); if (wet[c] < .28 && z.o > .4) h[c] += dt * e[c] * .044 * pace; } /* embers left dry work their way back into flame */ if (h[c] >= 1 && z.o > .4) { b[c] = .1; h[c] = 0; } }
    }
    for (const [i, j, p] of this.links()) { if (this.shut(p)) { if (p.kind === 'door') for (const c of [i, j]) if (b[c] > .3 || Z[zi[c]].T > 260) { p.hp -= dt * pace * (b[c] * .008 + Math.max(0, Z[zi[c]].T - 200) / 600 * .006); if (p.hp <= 0 && !p.burnt) { p.burnt = true; p.open = 1; p.locked = false; this.remap(p.k); this.emit('burst', p.x, p.k * F + 1, p.z, .6, { port: p, left: 1 - this.gapIn(p) }); } } const k = this.gapIn(p) * dt * .05 * pace; if (k) { if (b[i] > .25) h[j] += b[i] * k; if (b[j] > .25) h[i] += b[j] * k; } continue; } const g = dt * .05 * pace; if (b[i] > .25) h[j] += b[i] * g; if (b[j] > .25) h[i] += b[j] * g; }
    // Doors char on the side that faces the heat, from the top down, and in the end right through
    for (const p of this.ports) if (p.kind === 'door') { const q = p.char || (p.char = [0, 0]); [p.za, p.zb].forEach((z, i) => { if (z) q[i] = Math.min(1, q[i] + dt * Math.max(0, z.T - 140) / 500 * .02); }); if (this.shut(p)) { const m = Math.max(q[0], q[1]); for (const i of [0, 1]) if (q[i] < m - .55) q[i] = m - .55; } }
    for (const z of Z) { // the gas in each room
      if (this.late && z.S < this.late) z.S = Math.min(this.late, z.S + dt * .02); // No room stays clear in a burning building: in the end the smoke is through every gap, under every door and down every shaft, whatever is shut or open. The rescue sets how far that has got
      const u = UNIT / z.V, air = clamp((z.o - .22) / .3, 0, 1); z.T += dt * (z.q * 13 * u - z.T * .032 - Math.pow(z.T / 1000, 3) * 345); if (z.T > 1000) z.T = 1000; z.S = clamp(z.S + dt * ((z.q * .0165 * (1.35 - air * .5) + z.ash * .003) * u * (1.12 - z.S) - z.S * .0022), 0, 1); z.M = Math.max(0, z.M - dt * (.03 + z.M * .1)); z.o = clamp(z.o - dt * z.q * .0075 * u + dt * (1 - z.o) * (z.n === 2 || !z.n ? .02 : .005), .05, 1); z.U = clamp(z.U + dt * (z.burning && air < .3 && z.T > 160 ? .045 : -.03) - (z.U && z.ports.some(p => p.kind === 'window' && p.open) ? dt * .12 : 0), 0, 1); if (z.sealed) { if (z.ports.some(p => p.kind !== 'shaft' && !this.tight(p)) || z.T < 170) z.sealed = false; else { z.T = clamp(z.T, 250, 330); z.S = Math.max(z.S, .93); z.o = Math.min(z.o, .13); z.U = 1; } }
      z.flash = z.T > 510 && z.o > .4 ? z.flash + dt : Math.max(0, z.flash - dt); if (z.flash > 1.2 && !z.lit) { z.lit = true; let n = 0; for (const c of this.cellsOf(z)) if (f[c] > .1 && wet[c] < .35 && b[c] < .5) { b[c] = .55; n++; } if (n > 4) this.emit('flashover', z.x, z.k * F + 1.5, z.z, 1, { zone: z }); } else if (z.lit) { z.cold = z.T < 260 ? (z.cold || 0) + dt : 0; if (z.cold > 20) { z.lit = false; z.cold = 0; } } // everything in the room lights at once, and it has to cool right down before it can do so again
      if (z.T > 640 && z.k < FLOORS - 1 && z.n) { if (this.rnd() < dt * .5) { const l = this.cellsOf(z), c = l[this.rnd() * l.length | 0] + PER; h[c] += .22 * pace; } } // through the ceiling, in time
    }
    for (const p of this.ports) { // what flows between rooms, and to the street
      const A = this.area(p); if (!A) { if (p.kind === 'window') this.pane(p, dt); continue; } const a = p.za || AIR, c = p.zb || AIR; let q = A * (.12 + 1.15 * Math.sqrt(Math.abs(a.T - c.T) / 300)); if (p.up) q *= c.T > a.T + 5 || c.S > a.S + .05 ? .35 : 1.5;
      this.drift(p, a, c, A, dt); const fa = Math.min(.3, q * dt / a.V), fc = Math.min(.3, q * dt / c.V), dT = c.T - a.T, dO = c.o - a.o; if (!a.out) { a.T += dT * fa; a.o += dO * fa * 1.6; } if (!c.out) { c.T -= dT * fc; c.o -= dO * fc * 1.6; }
      if (p.kind === 'window') { const z = p.za || p.zb; if (z.T > 430 && p.k < FLOORS - 1) { const up = this.ports.find(o => o.kind === 'window' && o.k === p.k + 1 && o.wall.along === p.wall.along && o.wall.at === p.wall.at && o.c === p.c); if (up) { up.lick = (up.lick || 0) + dt * z.T / 600 * pace; if (up.lick > 22) { this.smash(up); const y = up.za || up.zb; for (const c of this.cellsOf(y)) { const [cx, , cz] = this.centre(c); if (Math.hypot(cx - p.x, cz - p.z) < 1.8 && !wet[c]) h[c] += dt * .06 * pace; } } } } } // flames out of one window reach the next
    }
  }
  // Smoke goes its own way. Up a stairwell or the lift shaft it rises, and fills them from the top; through a door it only goes once the layer has come down to the head of it,
  // so a room banks down first, then the corridor, and then the stairs; and out of a window it pours into the street.
  drift(p, a, c, A, dt) {
    const hot = Math.sqrt(Math.abs(a.T - c.T) / 300); if (p.up) { const v = A * (1.3 + 1.4 * hot) * dt, up = Math.min(.25 * a.S, v / a.V * a.S * Math.max(0, 1.04 - c.S)); a.S -= up; c.S = Math.min(1, c.S + up * a.V / c.V); if (c.S > .82 && a.S < c.S) { const dn = Math.min(.1, v * .45 / c.V * (c.S - .82) / .18); c.S -= dn; a.S = Math.min(1, a.S + dn * c.V / a.V); } const m = Math.min(.2 * a.M, v / a.V * a.M); a.M -= m; c.M = Math.min(1, c.M + m * a.V / c.V); return; }
    const from = a.S > c.S ? a : c, to = from === a ? c : a, dS = from.S - to.S; if (dS < .004 || from.out) return; const head = p.wall && !(p.kind === 'door' && this.shut(p) || p.kind === 'lift' && !p.open) ? clamp((p.y1 - this.layer(from) + .35) / .9, 0, 1) : 1; if (!head) return;
    let mv = Math.min(.25 * dS, A * (.3 + hot) * head * dS * (to.out ? 2.1 : 1) * dt / from.V); if (!to.out) mv = Math.min(mv, dS * to.V / (from.V + to.V)); from.S -= mv; if (!to.out) to.S = Math.min(1, to.S + mv * from.V / to.V); const m = Math.min(.2, A * .8 * dt / from.V) * from.M; from.M -= m; if (!to.out) to.M = Math.min(1, to.M + m * from.V / to.V);
  }
  pane(p, dt) { const z = p.za || p.zb; if (z && z.T > 400) { p.crack = (p.crack || 0) + dt * (z.T - 300) / 250; if (p.crack > 9 + p.id % 7) this.smash(p, true); } }
  // Opening the door of a room that has burned up its air: it takes a breath, then the gas goes off through the opening
  breath(p, wait = .9) { for (const [z, o] of [[p.za, p.zb], [p.zb, p.za]]) { if (!z || z.blast && z.blast.t < this.t + wait || z.U < .55 || z.T < 170 || (o && o.o < .5)) continue; z.was = z.U; z.o = Math.max(z.o, .55); z.blast = { p, t: this.t + wait }; this.emit('gasp', p.x, p.k * F + 1, p.z, 1, { zone: z }); } }
  blasts() { for (const z of this.zones) if (z.blast && this.t > z.blast.t) { const { p } = z.blast; z.blast = null; const l = this.cellsOf(z); if (p.kind === 'door' && this.tight(p) && !p.open || z.T < 170 || z.was < .4 || l.reduce((n, c) => n + this.wet[c], 0) / l.length > .35) continue; /* shut again, cooled or soaked in time: no blast */ z.sealed = false; z.T = Math.max(z.T, 820); for (const c of this.cellsOf(z)) if (this.f[c] > .1 && this.wet[c] < .4) this.b[c] = Math.max(this.b[c], .6); for (const w of z.ports) if (w.kind === 'window') this.smash(w, true); const o = p.za === z ? p.zb : p.za; if (o) { o.T += 260 * Math.min(1, UNIT / o.V); o.S = Math.min(1, o.S + .25); } z.U = 0; this.emit('backdraft', p.x, p.k * F + 1.2, p.z, 1, { zone: z, port: p }); this.blow(z, p); } }
  // What it does to the building: the door goes, windows and partitions blow out, floors above and below crack or drop, and doors nearby are thrown open
  blow(z, p) {
    const R = this.rnd, y = z.k * F; if (p.kind === 'door' && !p.burnt) { p.burnt = true; p.open = 1; p.locked = false; p.hp = 0; this.remap(p.k); this.emit('burst', p.x, y + 1, p.z, 1); }
    const side = [...new Set(this.walls.filter(w => w.k === z.k && w.soft && (w.along === 'x' ? (Math.abs(w.at - z.z0) < .1 || Math.abs(w.at - z.z1) < .1) && w.a0 < z.x1 && w.a1 > z.x0 : (Math.abs(w.at - z.x0) < .1 || Math.abs(w.at - z.x1) < .1) && w.a0 < z.z1 && w.a1 > z.z0)))]; let n = 0; for (const w of this.mix(side)) { if (n > 1) break; const lo = w.along === 'x' ? z.x0 : z.z0, hi = w.along === 'x' ? z.x1 : z.z1; for (let i = 0; i < 6; i++) if (this.breach(w, clamp(lo + .9 + R() * (hi - lo - 1.8), w.a0 + .75, w.a1 - .75), .8)) { n++; break; } }
    const hit = (c, k) => { const [x, , q] = this.centre(c), d = Math.hypot((x - z.x) / (z.x1 - z.x0), (q - z.z) / (z.z1 - z.z0)) * 2; if (this.timber(c)) { if (this.ledge[c]) this.slab[c] = Math.max(.15, this.slab[c] - k * .6); else this.wear(c, Math.max(0, k * (1.25 - d * .8) * (.55 + R() * .7))); } }; for (const c of this.cellsOf(z)) { if (z.k < FLOORS - 1) hit(c + PER, .85); if (z.k) hit(c, .5); this.char[c] = Math.max(this.char[c], .45 + R() * .4); }
    for (const o of this.ports) if (o.kind === 'door' && o !== p && o.k === p.k && !o.burnt && Math.hypot(o.x - p.x, o.z - p.z) < 5.5) { o.hp -= .35; if (!o.locked) this.set(o, 1); } if (z.n > 1 && z.z < 1.5 && Math.hypot(p.x + 8, p.z) < 7) for (let c = Math.max(0, z.k - 1) * PER; c < Math.min(FLOORS - 1, z.k + 1) * PER; c++) if (this.flight(c)) this.crack(c, R() * .35); this.blown = (this.blown || 0) + 1; z.blown = 1; for (const it of this.items.filter(b => b.furn && b.zone === z)) { it.hp -= .3 + R() * .6; if (it.light || it.hp <= 0 && !it.hard) this.wreck(it, 3); }
  }
  // What the fire does to the things in a room: they burn down to a heap, lights fail in the heat, and whatever hangs on a wall comes down
  things(dt) {
    let gone = null; for (const it of this.items) { if (!it.furn) continue; if (!it.cells) { it.cells = []; for (const c of this.cellsOf(it.zone)) { const [x, , z] = this.centre(c); if (x > it.x0 - .35 && x < it.x1 + .35 && z > it.z0 - .35 && z < it.z1 + .35) it.cells.push(c); } }
      let v = 0; for (const c of it.cells) if (this.b[c] > v) v = this.b[c]; const T = it.zone.T; if (v < .12 && T < 420) continue; it.hp -= dt * (v * .026 + (T > 420 ? .005 : 0)) * (it.light ? 1.6 : 1); if (it.hard) it.hp = Math.max(it.hp, .3); else if (it.hp <= 0) (gone || (gone = [])).push(it); }
    if (gone) for (const it of gone) this.wreck(it);
    for (const d of this.decor) { if (d.gone) continue; const z = d.zone, T = z.T; if (d.by && !this.items.includes(d.by)) { d.gone = 1; d.on = 0; this.touch(z.k); continue; } if (d.light && d.on && (T > 190 || z.blown)) { d.on = 0; this.touch(z.k); this.emit('pop', d.x, d.y, d.z, .5); }
      if ((d.kind === 'art' || d.kind === 'curtain' || d.kind === 'mirror') && (T > 250 + d.id % 9 * 14 || z.blown)) { d.gone = 1; this.touch(z.k); const p = d.port; this.emit('drop', p ? p.x : d.x, p ? z.k * F + 1.8 : d.y, p ? p.z : d.z, 1, { size: d.kind === 'curtain' ? [.9, .03, .5] : [d.w || .5, .04, d.h || .5], tint: d.kind === 'curtain' ? 0x2a2019 : 0x3a2a1c, hot: d.kind === 'curtain' ? .6 : .2 }); } }
  }
  touch(k) { this.byFloor[k] = this.byFloor[k].slice(); } // tell whoever draws the storey that it has changed
  wreck(it, v = 1) { const i = this.items.indexOf(it); if (i < 0) return; this.items.splice(i, 1); this.remap(it.zone.k); this.emit('wreck', (it.x0 + it.x1) / 2, (it.y0 + it.y1) / 2, (it.z0 + it.z1) / 2, v, { item: it }); }
  // Water through the gap of a door held just open: it cools the room beyond without letting the air in
  seep(p, from, L, kind) { const z = p.za === from ? p.zb : p.za; if (!z) return; const u = UNIT / z.V; z.T = Math.max(0, z.T - L * (kind === 'fog' ? 34 : 14) * u * clamp(z.T / 300, .2, 1.4)); z.S = Math.max(0, z.S - L * .003 * u); z.U = Math.max(0, z.U - L * .035); z.was = z.U; z.dose = (z.dose || 0) + L * (kind === 'fog' ? 1 : .5); if (z.dose > 11) { z.sealed = false; z.T = Math.min(z.T, 165); z.U = Math.min(z.U, .3); z.was = z.U; } }
  // Litres of water landing on or near a point. High up it cools the hot gas, low down it puts the fire out and soaks the floor.
  water(x, y, z, L, kind) {
    const c = this.cell(x, y, z); if (c < 0) return 0; const n = this.zones[this.zi[c]], u = UNIT / n.V, high = y - n.k * F > 2; let hit = 0;
    const cool = L * (kind === 'fog' ? 1.8 : 1) * (high ? 20 : 9) * u * clamp(n.T / 400, .1, 1.4); n.T = Math.max(0, n.T - cool); n.M = Math.min(1, n.M + cool * .0016 + (this.b[c] > .1 ? L * .022 * u : 0)); /* water on something hot goes up as steam */ if (kind === 'fog') { const w = n.ports.some(p => p.kind === 'window' && p.open) ? 2.6 : 1; n.S = Math.max(0, n.S - L * .0016 * u * w); } /* fog knocks smoke down, and through an open window it drives it out */ if (high) { n.S = Math.max(0, n.S - L * .0022 * u); n.U = Math.max(0, n.U - L * .02); n.was = n.U; L *= .3; }
    const wetIt = (q, l) => { if (kind === 'fog') l *= .7; if (kind === 'can') l *= 1.8; /* close to, and every drop of it where it is wanted */ hit += this.b[q]; if (this.b[q] > .12) this.e[q] = 1; this.b[q] = Math.max(0, this.b[q] - l * .42); if (this.b[q] < .03) this.b[q] = 0; this.wet[q] = Math.min(1, this.wet[q] + l * .16); this.h[q] = Math.max(0, this.h[q] - l * .5); };
    wetIt(c, L); const r = c % PER, i = r % NX, j = r / NX | 0; for (const [d, ok] of [[-1, i > 0], [1, i < NX - 1], [-NX, j > 0], [NX, j < NZ - 1]]) if (ok && this.zi[c + d] === n.id) wetIt(c + d, L * .4); return hit;
  }
  layer(z) { return Math.max(.7, F - .3 - (F - .85) * z.S); } // height of the bottom of the smoke
  smokeAt(p) { const z = this.zoneAt(p.x, p.y, p.z); if (!z) return 0; const y = p.y - z.k * F, l = this.layer(z); return z.S * clamp(.12 + (y - l + .35) / .7 * .88, Math.min(1, .08 + z.S * .22 + (this.late || 0) * .7), 1); } // late in a fire it is down to the floor
  // How far you can see from here, in metres: a good way in clear air, and hardly to the end of your own arm in the thick of the layer
  sight(p) { const z = this.zoneAt(p.x, p.y, p.z), s = this.smokeAt(p) + (z ? z.M * .45 : 0); return s < .02 ? 60 : Math.min(60, 1.5 / (s * s * 2.6 + s * .12)); }
  // What it feels like: the hot layer overhead, less of it lower down, and flames close by
  heatAt(p) {
    const z = this.zoneAt(p.x, p.y, p.z); if (!z) return 0; const y = p.y - z.k * F, l = this.layer(z); let T = z.T * clamp(.3 + (y - l + .5) / 1 * .7, .3, 1); const c = this.cell(p.x, z.k * F + .3, p.z); if (c < 0) return T; const r = c % PER, i0 = r % NX, j0 = r / NX | 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = i0 + i, d = j0 + j; if (a < 0 || d < 0 || a >= NX || d >= NZ) continue; const q = c + j * NX + i; if (this.b[q] > .1 && this.zi[q] === z.id) T += this.b[q] * (i || j ? 26 : 190); } return T;
  }
  fireNear(x, y, z, r = 1.6) { const c0 = this.cell(x, y, z); if (c0 < 0) return 0; let s = 0; const [cx, , cz] = this.centre(c0), R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = this.cell(cx + i, y, cz + j); if (q >= 0 && this.b[q] > .1 && Math.hypot(i, j) <= r && this.zi[q] === this.zi[c0]) s += this.b[q]; } return s; }

  // ---------- Finding a way ----------
  // Cheapest way between two points over the cells and stairs. danger(cell) and gate(port) put a price on fire and doors; gate can return Infinity.
  route(a, b, danger = () => 0, gate = () => 0, plan) {
    const N = PER * FLOORS, from = this.cell(a.x, a.y, a.z), to = this.cell(b.x, b.y, b.z), OUT = N, W = plan ? plan.W : this.waymap(), at = from < 0 ? OUT : this.freeCell(from, plan && plan.ok), goal = to < 0 ? OUT : this.freeCell(to, plan && plan.ok), D = this.D || (this.D = new Float32Array(N + 1)), P = this.P || (this.P = new Int32Array(N + 1)), done = this.dn || (this.dn = new Uint8Array(N + 1)); D.fill(1e9); done.fill(0); D[at] = 0; P[at] = -1;
    const heap = [[0, at]], push = (d, c) => { let i = heap.push([d, c]) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const c = i * 2 + 1; if (c >= heap.length) break; const m = c + 1 < heap.length && heap[c + 1][0] < heap[c][0] ? c + 1 : c; if (heap[i][0] <= heap[m][0]) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    const go = (c, n, w) => { const d = D[c] + w; if (d < D[n] && d < 1e6) { D[n] = d; P[n] = c; push(d, n); } };
    while (heap.length) { const [, c] = pop(); if (done[c]) continue; done[c] = 1; if (c === goal) break; for (const [n, w, p] of W[c]) go(c, n, w + (n < N ? danger(n) : 0) + (p ? gate(p) : 0)); }
    if (D[goal] >= 1e6) return null; const l = []; for (let c = goal; c >= 0; c = P[c]) l.unshift(c); const o = []; let prev = -1;
    for (const c of l) { if (c === OUT) { o.push({ x: -.5, y: 0, z: 8, c }); prev = c; continue; } const [x, y, z, k] = this.centre(c); if (prev >= 0 && prev < N && (prev / PER | 0) !== k) { const lo = Math.min(k, prev / PER | 0) * F, kl = Math.min(k, prev / PER | 0), xa = this.way(kl, 0) ?? -11, xb = this.way(kl, 1) ?? -9, s = [[xa, lo, -1.4], [xa, lo + F / 2, -5.6], [xb, lo + F / 2, -5.6], [xb, lo + F, -1.4]]; for (const [sx, sy, sz] of k > (prev / PER | 0) ? s : s.reverse()) o.push({ x: sx, y: sy, z: sz, c, stair: true }); } const e = prev >= 0 && W[prev].find(e => e[0] === c); o.push({ x, y, z, c, port: e && e[2] || null }); prev = c; } o.cost = D[goal]; return o;
  }
  // The same from anywhere, the middle of a flight of stairs as well: up or down, whichever is quicker from here
  routeFrom(me, to, danger, gate) {
    if (!(me.x < -8 && me.z < -1.5)) return this.route(me, to, danger, gate); const low = me.x < -10 && me.z > -5, land = me.z <= -5, y = me.y - .1, k = clamp(Math.floor((y + (low ? .3 : -.5)) / F), 0, FLOORS - 2), h = k * F + F / 2, c0 = this.cell(-10.5, k * F + .3, -1), P = (x, y, z) => ({ x, y, z, c: c0, stair: true }), a = P(-11, k * F, -1.4), b = P(-11, h, -5.6), c = P(-9, h, -5.6), d = P(-9, (k + 1) * F, -1.4); let best = null;
    for (const [l, from] of [[low ? [a] : land ? [b, a] : [c, b, a], { x: -10.5, y: k * F + .3, z: -1 }], [low ? [b, c, d] : land ? [c, d] : [d], { x: -9.5, y: (k + 1) * F + .3, z: -1 }]]) { const w = this.route(from, to, danger, gate); if (!w) continue; const n = w.cost + l.length * 4; if (best && best.cost <= n) continue; best = [...l, ...w]; best.cost = n; } return best;
  }
  // The building as it stood before the fire got into its floors: how somebody who has not seen a hole yet thinks they can go. Hand it to route() as the plan
  asBuilt() {
    const n = this.items.length * 1000 + this.ports.length; if (this.plan0 && this.plan0.n === n) return this.plan0; const was = [this.holes, this.wayOk, this.wm]; this.holes = this.bare || (this.bare = Uint8Array.from(this.holes, (_, c) => +(c >= PER && this.zones[this.zi[c]].n < 0))); this.wayOk = this.wm = null;
    const W = this.waymap(), ok = this.wayOk; [this.holes, this.wayOk, this.wm] = was; return this.plan0 = { n, W, ok };
  }
  freeCell(c, ok = this.waycells()) { if (ok[c]) return c; const [x, y, z, k] = this.centre(c); let b = c, bd = 99; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const q = this.cell(x + i, y + .3, z + j); if (q >= 0 && ok[q] && (q / PER | 0) === k && this.zi[q] === this.zi[c] && Math.hypot(i, j) < bd) { bd = Math.hypot(i, j); b = q; } } return b; }
  waycells() { if (this.wayOk) return this.wayOk; const o = this.wayOk = new Uint8Array(PER * FLOORS); for (let c = 0; c < o.length; c++) { const [x, y, z] = this.centre(c); o[c] = !(x < -8 && z < -1.5) && !this.holes[c] && !this.items.some(b => b.zone.k * F === y && x > b.x0 - .32 && x < b.x1 + .32 && z > b.z0 - .32 && z < b.z1 + .32); }
    // a corner shut in behind furniture is floor, but no way leads from it: only cells joined to a way into their room count
    const seen = new Uint8Array(o.length), st = [], has = new Uint8Array(this.zones.length); for (const [i, j] of this.links()) for (const c of [i, j]) { has[this.zi[c]] = 1; if (o[c] && !seen[c]) { seen[c] = 1; st.push(c); } }
    while (st.length) { const c = st.pop(), r = c % PER, i = r % NX, j = r / NX | 0; for (const [n, can] of [[c + 1, i < NX - 1], [c - 1, i > 0], [c + NX, j < NZ - 1], [c - NX, j > 0]]) if (can && o[n] && !seen[n] && this.zi[n] === this.zi[c]) { seen[n] = 1; st.push(n); } }
    for (let c = 0; c < o.length; c++) if (o[c] && !seen[c] && has[this.zi[c]] && this.zones[this.zi[c]].n > 1) o[c] = 0; this.wm = null; return o; }
  waymap() {
    const ok = this.waycells(); if (this.wm) return this.wm; const N = PER * FLOORS, W = this.wm = Array.from({ length: N + 1 }, () => []); // cells next to each other with no wall between
    for (let c = 0; c < N; c++) { if (!ok[c]) continue; const r = c % PER, i = r % NX, j = r / NX | 0; for (const [d, can] of [[1, i < NX - 1], [NX, j < NZ - 1]]) { const n = c + d; if (can && ok[n] && this.zi[n] === this.zi[c]) { W[c].push([n, 1]); W[n].push([c, 1]); } } for (const [d, can] of [[NX + 1, i < NX - 1 && j < NZ - 1], [NX - 1, i > 0 && j < NZ - 1]]) { const n = c + d; if (can && ok[n] && this.zi[n] === this.zi[c] && ok[c + NX] && ok[c + d - NX]) { W[c].push([n, 1.41]); W[n].push([c, 1.41]); } } }
    for (const [i, j, p] of this.links()) if (ok[i] && ok[j]) { W[i].push([j, 1, p]); W[j].push([i, 1, p]); }
    for (let k = 0; k < FLOORS - 1; k++) { if (this.way(k, 0) === null || this.way(k, 1) === null) continue; const a = this.cell(-10.5, k * F + .3, -1), b = this.cell(-9.5, (k + 1) * F + .3, -1); W[a].push([b, 11]); W[b].push([a, 11]); } const d = this.cell(-.5, .3, 6); W[d].push([N, 1.5]); W[N].push([d, 1.5]); return W;
  }
}
globalThis.Fire = { Tower, LIFT, PLANS, WINX, WINZ, FURN, DIR, F, FLOORS, X0, X1, Z0, Z1, NX, NZ, PER, TOP, SILL, HEAD, DOOR, EDGE, FLIGHT, WT };
})();
