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
const F = 3.7, FLOORS = 5, X0 = -12, X1 = 12, Z0 = -6.5, Z1 = 6.5, NX = 24, NZ = 13, PER = NX * NZ, TOP = FLOORS * F, WT = .1, ZN = 11;
const DOOR = 2.45, SILL = .9, HEAD = 2.6, AIR = { T: 0, S: 0, o: 1, V: 1e9, out: true };
const UNIT = 25 * F, NAMES = ['stair', 'store', 'corridor', 'N0', 'N1', 'N2', 'N3', 'S0', 'S1', 'S2', 'S3'], EDGE = [-8, -3, 2, 7, 12];
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });
const FLIGHT = { z0: -1.5, z1: -5, rise: F / 2 }; // each storey is two flights with a landing between them

class Tower {
  constructor(level, rnd = Dice.roll) {
    this.level = level; this.rnd = rnd; this.pace = level.pace; this.t = 0; this.events = [];
    // what walking and collisions expect of anything you can stand on
    Object.assign(this, { pos: V(), q: Q(), qi: Q(), sp: V(), sq: Q(), sqi: Q(), n: V(0, 1, 0), v: V(), w: V(), half: 90, tilt: 0, quake: 0, k: 0, still: true });
    this.zones = []; for (let k = 0; k < FLOORS; k++) for (let n = 0; n < ZN; n++) { const r = n === 0 ? [-12, -8, -6.5, 1.5] : n === 1 ? [-12, -8, 1.5, 6.5] : n === 2 ? [-8, 12, -1.5, 1.5] : n < 7 ? [EDGE[n - 3], EDGE[n - 2], -6.5, -1.5] : [EDGE[n - 7], EDGE[n - 6], 1.5, 6.5]; this.zones.push({ id: k * ZN + n, k, n, name: NAMES[n], x0: r[0], x1: r[1], z0: r[2], z1: r[3], x: (r[0] + r[1]) / 2, z: (r[2] + r[3]) / 2, V: (r[1] - r[0]) * (r[3] - r[2]) * F, T: 0, S: 0, o: 1, U: 0, burning: 0, ports: [], crack: 0, flash: 0, room: n === 1 || n > 2 && !(k === 0 && n === 8) }); }
    const N = PER * FLOORS; this.b = new Float32Array(N); this.f = new Float32Array(N); this.h = new Float32Array(N); this.wet = new Float32Array(N); this.f0 = new Float32Array(N); this.zi = new Int16Array(N); this.acc = 0;
    for (let c = 0; c < N; c++) { const [x, , z, k] = this.centre(c), n = this.zoneAt(x, k * F + 1, z); this.zi[c] = n.id; this.f[c] = n.n === 0 ? 0 : n.n === 2 ? .35 : .75 + rnd() * .25; }
    this.f0.set(this.f); this.ports = []; this.walls = []; this.solid = []; this.items = []; this.build(); this.furnish(); this.remap(); this.char = new Float32Array(N); // how badly each patch is burnt: it only ever grows
    this.load = new Float32Array(N); for (let c = 0; c < N; c++) { const [x, y, z] = this.centre(c), it = this.items.find(b => b.zone.id === this.zi[c] && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35); this.load[c] = it ? it.kind === 'table' ? 1.2 : 1.6 : this.zones[this.zi[c]].n === 2 ? .9 : .78; } this.brace(); // beds, sofas and shelves burn far harder than bare boards
  }
  // ---------- Coming apart ----------
  // Strength of the floor under each cell, 1 down to 0. The ground stays put; the stairs are concrete and take far longer.
  brace() {
    const N = PER * FLOORS; this.slab = new Float32Array(N).fill(1); this.holes = new Uint8Array(N); this.ledge = new Uint8Array(N); this.pits = {}; this.caves = 0;
    for (let c = 0; c < N; c++) { const r = c % PER, i = r % NX, j = r / NX | 0, z = this.zi[c]; this.ledge[c] = +(!i || !j || i === NX - 1 || j === NZ - 1 || this.zi[c - 1] !== z || this.zi[c + 1] !== z || this.zi[c - NX] !== z || this.zi[c + NX] !== z); }
    for (const w of this.walls) if (w.soft) w.scorch = new Float32Array(Math.round(w.a1 - w.a0));
  }
  timber(c) { return c >= PER && this.zones[this.zi[c]].n !== 0 && !this.holes[c]; }
  weaken(dt) {
    this.crumble(dt); if ((this.sagT = (this.sagT || 0) + dt) >= .5) { this.sag(this.sagT); this.sagT = 0; this.topple(); }
    const { slab, b, wet, zi, zones: Z } = this, rate = dt / (this.level.stand || 170);
    for (let c = PER; c < slab.length; c++) {
      if (!this.timber(c)) continue; const d = c - PER, v = b[d] * clamp((Z[zi[d]].T - 160) / 340, 0, 1) + b[c] * .45; if (v < .05) continue; const was = slab[c], dry = 1 - Math.min(1, (wet[c] + wet[d]) * 1.6); this.wear(c, rate * v * dry);
      const now = slab[c], [x, y, z] = this.centre(c); if (was >= .6 && now < .6 || was >= .4 && now < .4 && this.ledge[c]) this.emit('plaster', x, y - .2, z, 1, { cell: c }); if (was >= .3 && now < .3 && !this.ledge[c]) this.emit('groan', x, y, z, 1);
    }
    for (const w of this.walls) if (w.soft && w.scorch) for (let i = 0; i < w.scorch.length; i++) { const a = w.a0 + i + .5, x = w.along === 'x', y = w.k * F + .5, c = this.cell(x ? a : w.at - .5, y, x ? w.at - .5 : a), d = this.cell(x ? a : w.at + .5, y, x ? w.at + .5 : a), v = Math.max(b[c] * this.char[c] * (1 - wet[c]), b[d] * this.char[d] * (1 - wet[d])); if (v < .3) continue; if ((w.scorch[i] += rate * v * .8) >= 1) { w.scorch[i] = -1e9; this.breach(w, clamp(a, w.a0 + .75, w.a1 - .75), .7); } }
  }
  wear(c, n) { if (!n || !this.timber(c)) return; this.slab[c] = Math.max(this.ledge[c] ? .15 : 0, this.slab[c] - n); if (this.slab[c] <= 0) this.cave(c); }
  // A person standing on a floor that is nearly through finishes it off
  tread(x, y, z, dt, weight = 1) { const c = this.cell(x, y + .1, z); if (c < 0 || !this.timber(c) || this.ledge[c] || this.slab[c] > .3) return false; this.wear(c, dt * .11 * weight); return true; }
  cave(c) {
    if (!this.timber(c)) return; const d = c - PER, k = c / PER | 0, [x, y, z] = this.centre(c), hot = this.b[c] > .1 || this.b[d] > .1 || this.char[c] > .5; this.holes[c] = 1; this.slab[c] = 0; this.b[c] = this.h[c] = this.f[c] = 0; this.caves++;
    if (hot && this.wet[d] < .3) { this.f[d] = Math.max(this.f[d], .5); this.b[d] = Math.max(this.b[d], .35); } const drop = this.items.filter(b => b.zone.k === k && x + .5 > b.x0 && x - .5 < b.x1 && z + .5 > b.z0 && z - .5 < b.z1); if (drop.length) this.items = this.items.filter(b => !drop.includes(b));
    const id = this.zi[c], p = this.pits[id] || (this.pits[id] = (() => { const a = this.zones[this.zi[d]], b = this.zones[id], p = { kind: 'shaft', pit: true, za: a, zb: b, open: 1, area: 0, up: true, id: this.ports.length, k: k - 1 }; this.ports.push(p); a.ports.push(p); b.ports.push(p); return p; })()); p.area += .8;
    this.remap(k); this.remap(k - 1); this.wm = null; this.emit('cave', x, y, z, 1, { cell: c, items: drop.length });
    const r = c % PER, i = r % NX, j = r / NX | 0; for (const [n, ok] of [[c - 1, i > 0], [c + 1, i < NX - 1], [c - NX, j > 0], [c + NX, j < NZ - 1]]) if (ok && this.zi[n] === id && this.slab[n] < .8) this.slab[n] = Math.max(.02, this.slab[n] - .12); // it pulls at whatever is next to it
  }
  breach(w, c, s = 1) { if (w.ports.some(q => Math.abs(q.c - c) < (q.w + 1.4) / 2 + .1)) return null; const q = this.port(w, 'breach', c, 1.4, 0, 2.2, { open: 1 }); w.dent = null; this.pairs = null; this.remap(w.k); this.emit('burst', q.x, w.k * F + 1, q.z, s); return q; }
  // ---------- Geometry ----------
  cell(x, y, z) { const i = Math.floor(x - X0), j = Math.floor(z - Z0), k = clamp(Math.floor((y + .25) / F), 0, FLOORS - 1); return i < 0 || j < 0 || i >= NX || j >= NZ || y < -1 || y > TOP + .3 ? -1 : k * PER + j * NX + i; }
  centre(c) { const k = c / PER | 0, r = c % PER; return [X0 + r % NX + .5, k * F, Z0 + (r / NX | 0) + .5, k]; }
  inside(x, y, z) { return x > X0 && x < X1 && z > Z0 && z < Z1 && y > -1 && y < TOP; }
  storey(y) { return clamp(Math.floor((y + .3) / F), 0, FLOORS - 1); }
  zoneAt(x, y, z) { if (!this.inside(x, y, z)) return null; const k = this.storey(y); let n; if (x < -8) n = z < 1.5 ? 0 : 1; else if (Math.abs(z) < 1.5) n = 2; else { const c = clamp(Math.floor((x + 8) / 5), 0, 3); n = (z < 0 ? 3 : 7) + c; } return this.zones[k * ZN + n]; }
  build() {
    const wall = (k, along, at, a0, a1, o = {}) => { const w = { k, along, at, a0, a1, ports: [], ...o }; this.walls.push(w); return w; };
    const port = (w, kind, c, width, y0, y1, o = {}) => { const m = w.along === 'x' ? [[c, w.at - .5], [c, w.at + .5]] : [[w.at - .5, c], [w.at + .5, c]], y = w.k * F + 1, p = { kind, wall: w, k: w.k, c, w: width, y0, y1, open: 0, hp: 1, locked: false, burnt: false, id: this.ports.length, za: this.zoneAt(m[0][0], y, m[0][1]), zb: this.zoneAt(m[1][0], y, m[1][1]), x: w.along === 'x' ? c : w.at, z: w.along === 'x' ? w.at : c, ajar: 0, ...o }; w.ports.push(p); this.ports.push(p); for (const n of [p.za, p.zb]) n?.ports.push(p); return p; }; this.port = port;
    for (let k = 0; k < FLOORS; k++) {
      const win = (w, c) => port(w, 'window', c, 1.6, SILL, HEAD), door = (w, c, o) => port(w, 'door', c, 1.5, 0, DOOR, o), r = this.rnd;
      const south = wall(k, 'x', Z1, X0, X1, { ext: 1 }), north = wall(k, 'x', Z0, X0, X1, { ext: 1 }), east = wall(k, 'z', X1, Z0, Z1, { ext: 1 }); wall(k, 'z', X0, Z0, Z1, { ext: 1 }); win(east, 0);
      win(south, -10); for (let i = 0; i < 4; i++) { const c = EDGE[i] + 2.5; win(north, c); if (k || i !== 1) win(south, c); } if (!k) port(south, 'door', -.5, 2.6, 0, 2.8, { front: 1, open: 1 });
      const cn = wall(k, 'x', -1.5, -8, X1, { soft: 1 }), cs = wall(k, 'x', 1.5, -8, X1, { soft: 1 }), sh = wall(k, 'x', 1.5, X0, -8); door(sh, -10.5);
      for (let i = 0; i < 4; i++) { const c = EDGE[i] + 2.5, o = () => ({ locked: r() < .22, open: r() < .28 ? 1 : 0 }); door(cn, c, o()); if (k || i !== 1) door(cs, c, o()); else port(cs, 'arch', c, 3.4, 0, 3, { open: 1 }); }
      const core = wall(k, 'z', -8, Z0, 1.5); port(core, 'door', 0, 1.8, 0, DOOR, { stair: 1, s: -1 }); wall(k, 'z', -8, 1.5, Z1, { soft: 1 }); for (const x of [-3, 2, 7]) { wall(k, 'z', x, Z0, -1.5, { soft: 1 }); wall(k, 'z', x, 1.5, Z1, { soft: 1 }); }
    }
    for (const p of this.ports) if (p.locked) p.open = 0;
    for (let k = 0; k < FLOORS - 1; k++) { const a = this.zones[k * ZN], b = this.zones[(k + 1) * ZN], p = { kind: 'shaft', za: a, zb: b, open: 1, area: 5, up: true, id: this.ports.length, k }; this.ports.push(p); a.ports.push(p); b.ports.push(p); }
    this.fixed = [box(-10.08, -9.92, 0, 4 * F + 1.1, -5, -1.5, { core: 1 }), box(X0, -10, 4 * F, 4 * F + 1.1, -1.6, -1.45, { rail: 1 }), box(-10, -8, 0, 1.1, -1.62, -1.5, { rail: 1 })]; // the wall between the flights, and rails where there is no way on
  }
  furnish() {
    const r = this.rnd, put = (z, x0, x1, z0, z1, h, kind, c) => this.items.push(box(x0, x1, z.k * F, z.k * F + h, z0, z1, { kind, zone: z, hue: c, furn: 1 }));
    for (const z of this.zones) { if (!z.room) continue; const s = z.z < 0 ? -1 : 1, far = (a, b) => s > 0 ? [z.z1 - b, z.z1 - a] : [z.z0 + a, z.z0 + b], hue = r() * 4 | 0; if (z.n === 1) { put(z, z.x0 + .15, z.x0 + .7, ...far(.3, 3), 1.9, 'shelf', hue); continue; }
      const bed = r() < .55, flip = r() < .5, L = z.x0 + .15, R = z.x1 - .15; if (bed) put(z, ...(flip ? [L, L + 1.35] : [R - 1.35, R]), ...far(.2, 2.3), .62, 'bed', hue); else put(z, ...(flip ? [L, L + .95] : [R - .95, R]), ...far(.3, 2.4), .72, 'sofa', hue);
      put(z, ...(flip ? [R - .6, R] : [L, L + .6]), ...far(.25, 1.6), 1.9, bed ? 'wardrobe' : 'shelf', hue); if (r() < .6) put(z, ...(flip ? [R - .85, R] : [L, L + .85]), ...far(2.2, 3.2), .72, 'table', hue); }
  }
  // Solid pieces of one wall: whatever is left around its openings
  pieces(w) {
    const o = [], y = w.k * F, mk = (a0, a1, y0, y1, e) => { if (a1 - a0 > .02 && y1 - y0 > .02) o.push(w.along === 'x' ? box(a0, a1, y + y0, y + y1, w.at - WT, w.at + WT, e) : box(w.at - WT, w.at + WT, y + y0, y + y1, a0, a1, e)); }; let a = w.a0; const l = [...w.ports].sort((p, q) => p.c - q.c);
    for (const p of l) { const soft = p.kind === 'breach' && !p.full, s = Math.max(a, p.c - p.w / 2 - (soft ? .3 : 0)), e = Math.min(w.a1, p.c + p.w / 2 + (soft ? .3 : 0)); mk(a, s, 0, F, { wall: w }); mk(s, e, 0, p.y0, { wall: w }); mk(s, e, p.y1 + (soft ? .4 : 0), F, { wall: w }); if (this.shut(p)) mk(s, e, p.y0, p.y1, { wall: w, port: p }); a = e; } mk(a, w.a1, 0, F, { wall: w }); return o;
  }
  // The leaf of a door: where it hangs, which way it lies when shut, and which way it is swinging
  leaf(p) { const x = p.wall.along === 'x'; if (p.s === undefined) p.s = x ? (p.wall.at < 0 ? 1 : -1) * (p.wall.a1 < 0 ? -1 : 1) : 1; return x ? { x: p.c - p.w / 2, z: p.wall.at, a: 0, s: p.s } : { x: p.wall.at, z: p.c + p.w / 2, a: Math.PI / 2, s: p.s }; }
  shut(p) { return p.kind === 'door' ? p.open < .5 && !p.burnt : p.kind === 'window' ? !p.open : false; }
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
    if (y < -3) return -99; const lim = y + .35; let f = 0; if (this.inside(x, y, z)) { if (x < -8 && z < -1.5) f = this.stairs(x, lim, z); else { let k = clamp(Math.floor(lim / F), 0, FLOORS - 1); if (k && this.holes) { const r = Math.floor(z - Z0) * NX + Math.floor(x - X0); while (k > 0 && this.holes[k * PER + r]) k--; } f = k * F; } }
    for (const b of this.near(x, y, z)) if (b.y1 > f && b.y1 < 9 + f && y > b.y1 - .55 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && !b.wall) f = b.y1; return f;
  }
  stairs(x, lim, z) { const u = clamp((FLIGHT.z0 - z) / (FLIGHT.z0 - FLIGHT.z1), 0, 1), h = x < -10 ? u * FLIGHT.rise : u >= 1 ? FLIGHT.rise : F - u * FLIGHT.rise, k0 = x < -10 || u >= 1 ? 0 : -1; let k = clamp(Math.floor((lim - h) / F), k0, FLOORS - 2); if (this.holes) { const r = Math.max(0, Math.floor(z - Z0)) * NX + Math.max(0, Math.floor(x - X0)); while (k >= 0 && this.holes[k * PER + r]) k--; if (k < k0) return 0; } return Math.max(0, k * F + h); }
  // Way out for a ball inside something solid
  out(p, r, n, body, near) {
    for (const b of near || this.near(p.x, p.y, p.z)) { if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + (b.wall ? -.15 : r) || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.wall ? 99 : b.y1 + r - p.y, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, dn = b.y0 > .5 && b.wall && p.y < b.y0 + .1 ? p.y - b.y0 + r : 99, m = Math.min(up, a, c, d, e, dn);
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
    const p = b.port, w = b.wall; if (p) { if (p.kind === 'window') { this.smash(p); return 'glass'; } return this.hack(p, ...this.on(p, x, y, z), 1.35); }
    if (!w) { return null; } this.emit('chop', x, w.k * F + 1.2, z, 1); if (!w.soft) return true; const c = clamp(w.along === 'x' ? x : z, w.a0 + .75, w.a1 - .75); if (w.ports.some(q => Math.abs(q.c - c) < (q.w + 1.4) / 2 + .1)) return true;
    if (!w.dent || Math.abs(w.dent.c - c) > .8) w.dent = { c, n: 0 }; if (++w.dent.n < 5) return true; this.breach(w, w.dent.c); return 'wall';
  }
  area(p) { return p.kind === 'shaft' ? p.area : p.w * (p.y1 - p.y0) * (this.shut(p) ? p.kind === 'door' ? (p.open > 0 ? .1 : p.chock ? .07 : .025) + this.gapIn(p) : 0 : p.burnt ? 1 : Math.max(.03, p.open)); }

  // ---------- Fire ----------
  light(z, n = 2) { const l = this.cellsOf(z), c = l[this.rnd() * l.length | 0], [x, , w] = this.centre(c); for (const q of l) { const [a, , b] = this.centre(q); if (Math.hypot(a - x, b - w) < n * .6) this.b[q] = .6; } }
  cellsOf(z) { if (z.cells) return z.cells; z.cells = []; for (let c = z.k * PER; c < (z.k + 1) * PER; c++) if (this.zi[c] === z.id) z.cells.push(c); return z.cells; }
  // Cells that face each other through each opening
  links() { if (this.pairs) return this.pairs; const l = this.pairs = []; for (const p of this.ports) { if (p.kind === 'shaft' || p.kind === 'window') continue; for (let a = Math.floor(p.c - p.w / 2 + .3); a <= p.c + p.w / 2 - .3; a++) { const x = p.wall.along === 'x', y = p.k * F + .5, c = clamp(a + .5, p.c - p.w / 2 + .1, p.c + p.w / 2 - .1), i = this.cell(x ? c : p.wall.at - .5, y, x ? p.wall.at - .5 : c), j = this.cell(x ? c : p.wall.at + .5, y, x ? p.wall.at + .5 : c); if (i >= 0 && j >= 0) l.push([i, j, p]); } } return l; }
  step(dt) { this.t += dt; this.acc += dt; while (this.acc >= .1) { this.acc -= .1; this.burn(.1); this.weaken(.1); } for (const p of this.ports) if (p.kind === 'door') { const to = p.closing ? 0 : this.shut(p) ? p.open > 0 ? .13 : p.chock ? .07 : 0 : 1, lim = p.stop ?? 1, v = (to - p.ajar) * Math.min(1, dt * 7); p.ajar = p.closing ? Math.max(p.ajar + v, p.hold || 0) : v > 0 ? Math.max(p.ajar, Math.min(p.ajar + v, lim)) : p.ajar + v; if (p.rattle) p.rattle = Math.max(0, p.rattle - dt); } }
  burn(dt) {
    const { b, f, h, wet, zi, zones: Z, pace } = this, N = b.length; for (const z of Z) { z.q = 0; z.burning = 0; }
    for (let c = 0; c < N; c++) { // the cells
      const z = Z[zi[c]], air = clamp((z.o - .22) / .3, 0, 1); if (wet[c] > 0) wet[c] = Math.max(0, wet[c] - dt * (.004 + z.T / 600 * .022 + b[c] * .1));
      if (b[c] > 0) {
        let v = b[c]; v += dt * (v * (1 - v) * .16 * pace * air - (v > .14 ? (1 - air) * v * .07 : 0) - wet[c] * v * 1.6); f[c] -= dt * v / 420; if (f[c] < .06) v -= dt * .06; b[c] = v < .02 ? 0 : v > 1 ? 1 : v; z.q += v * (.35 + .65 * air) * this.load[c]; this.char[c] = Math.min(1, this.char[c] + dt * v * .03); if (v > .1) z.burning++;
        if (v > .25) { const r = c % PER, i = r % NX, j = r / NX | 0, g = dt * v * .055 * pace * (.3 + .7 * air); if (i > 0 && zi[c - 1] === z.id) h[c - 1] += g * this.load[c - 1]; if (i < NX - 1 && zi[c + 1] === z.id) h[c + 1] += g * this.load[c + 1]; if (j > 0 && zi[c - NX] === z.id) h[c - NX] += g * this.load[c - NX]; if (j < NZ - 1 && zi[c + NX] === z.id) h[c + NX] += g * this.load[c + NX]; }
      } else if (f[c] > .06) { h[c] += dt * (z.T > 330 ? (z.T - 330) / 260 * .1 * pace : -.02); if (wet[c] > 0) h[c] = Math.min(h[c], 1 - wet[c] * 2); if (h[c] < 0) h[c] = 0; else if (this.char[c] < h[c] * .32) this.char[c] += dt * .02; if (h[c] >= 1 && z.o > .4) { b[c] = .1; h[c] = 0; } }
    }
    for (const [i, j, p] of this.links()) { if (this.shut(p)) { if (p.kind === 'door') for (const c of [i, j]) if (b[c] > .3 || Z[zi[c]].T > 260) { p.hp -= dt * pace * (b[c] * .008 + Math.max(0, Z[zi[c]].T - 200) / 600 * .006); if (p.hp <= 0 && !p.burnt) { p.burnt = true; p.open = 1; p.locked = false; this.remap(p.k); this.emit('burst', p.x, p.k * F + 1, p.z, .6, { port: p, left: 1 - this.gapIn(p) }); } } const k = this.gapIn(p) * dt * .05 * pace; if (k) { if (b[i] > .25) h[j] += b[i] * k; if (b[j] > .25) h[i] += b[j] * k; } continue; } const g = dt * .05 * pace; if (b[i] > .25) h[j] += b[i] * g; if (b[j] > .25) h[i] += b[j] * g; }
    // Doors char on the side that faces the heat, from the top down, and in the end right through
    for (const p of this.ports) if (p.kind === 'door') { const q = p.char || (p.char = [0, 0]); [p.za, p.zb].forEach((z, i) => { if (z) q[i] = Math.min(1, q[i] + dt * Math.max(0, z.T - 140) / 500 * .02); }); if (this.shut(p)) { const m = Math.max(q[0], q[1]); for (const i of [0, 1]) if (q[i] < m - .55) q[i] = m - .55; } }
    for (const z of Z) { // the gas in each room
      const u = UNIT / z.V, air = clamp((z.o - .22) / .3, 0, 1); z.T += dt * (z.q * 13 * u - z.T * .032 - Math.pow(z.T / 1000, 3) * 345); if (z.T > 1000) z.T = 1000; z.S = clamp(z.S + dt * (z.q * .0145 * u * (1.35 - air * .5) - z.S * .0025), 0, 1); z.o = clamp(z.o - dt * z.q * .0075 * u + dt * (1 - z.o) * (z.n === 2 || !z.n ? .02 : .005), .05, 1); z.U = clamp(z.U + dt * (z.burning && air < .3 && z.T > 160 ? .045 : -.03) - (z.U && z.ports.some(p => p.kind === 'window' && p.open) ? dt * .12 : 0), 0, 1); if (z.sealed) { if (z.ports.some(p => p.kind !== 'shaft' && !this.tight(p)) || z.T < 170) z.sealed = false; else { z.T = clamp(z.T, 250, 330); z.S = Math.max(z.S, .93); z.o = Math.min(z.o, .13); z.U = 1; } }
      z.flash = z.T > 510 && z.o > .4 ? z.flash + dt : Math.max(0, z.flash - dt); if (z.flash > 1.2 && !z.lit) { z.lit = true; let n = 0; for (const c of this.cellsOf(z)) if (f[c] > .1 && wet[c] < .35 && b[c] < .5) { b[c] = .55; n++; } if (n > 4) this.emit('flashover', z.x, z.k * F + 1.5, z.z, 1, { zone: z }); } else if (z.lit) { z.cold = z.T < 260 ? (z.cold || 0) + dt : 0; if (z.cold > 20) { z.lit = false; z.cold = 0; } } // everything in the room lights at once, and it has to cool right down before it can do so again
      if (z.T > 640 && z.k < FLOORS - 1 && z.n) { const up = Z[z.id + ZN]; if (this.rnd() < dt * .5) { const l = this.cellsOf(up), c = l[this.rnd() * l.length | 0]; h[c] += .22 * pace; } } // through the ceiling, in time
    }
    for (const p of this.ports) { // what flows between rooms, and to the street
      const A = this.area(p); if (!A) { if (p.kind === 'window') this.pane(p, dt); continue; } const a = p.za || AIR, c = p.zb || AIR; let q = A * (.12 + 1.15 * Math.sqrt(Math.abs(a.T - c.T) / 300)); if (p.up) q *= c.T > a.T + 5 || c.S > a.S + .05 ? .35 : 1.5;
      const fa = Math.min(.3, q * dt / a.V), fc = Math.min(.3, q * dt / c.V), dT = c.T - a.T, dS = c.S - a.S, dO = c.o - a.o; if (!a.out) { a.T += dT * fa; a.S = clamp(a.S + dS * fa * 1.5, 0, 1); a.o += dO * fa * 1.6; } if (!c.out) { c.T -= dT * fc; c.S = clamp(c.S - dS * fc * 1.5, 0, 1); c.o -= dO * fc * 1.6; }
      if (p.kind === 'window') { const z = p.za || p.zb; if (z.T > 430 && p.k < FLOORS - 1) { const up = this.ports.find(o => o.kind === 'window' && o.k === p.k + 1 && o.wall.along === p.wall.along && o.wall.at === p.wall.at && o.c === p.c); if (up) { up.lick = (up.lick || 0) + dt * z.T / 600 * pace; if (up.lick > 22) { this.smash(up); const y = up.za || up.zb; for (const c of this.cellsOf(y)) { const [cx, , cz] = this.centre(c); if (Math.hypot(cx - p.x, cz - p.z) < 1.8 && !wet[c]) h[c] += dt * .06 * pace; } } } } } // flames out of one window reach the next
    }
  }
  pane(p, dt) { const z = p.za || p.zb; if (z && z.T > 400) { p.crack = (p.crack || 0) + dt * (z.T - 300) / 250; if (p.crack > 9 + p.id % 7) this.smash(p, true); } }
  // Opening the door of a room that has burned up its air: it takes a breath, then the gas goes off through the opening
  breath(p, wait = .9) { for (const [z, o] of [[p.za, p.zb], [p.zb, p.za]]) { if (!z || z.blast && z.blast.t < this.t + wait || z.U < .55 || z.T < 170 || (o && o.o < .5)) continue; z.was = z.U; z.o = Math.max(z.o, .55); z.blast = { p, t: this.t + wait }; this.emit('gasp', p.x, p.k * F + 1, p.z, 1, { zone: z }); } }
  blasts() { for (const z of this.zones) if (z.blast && this.t > z.blast.t) { const { p } = z.blast; z.blast = null; const l = this.cellsOf(z); if (p.kind === 'door' && this.tight(p) && !p.open || z.T < 170 || z.was < .4 || l.reduce((n, c) => n + this.wet[c], 0) / l.length > .35) continue; /* shut again, cooled or soaked in time: no blast */ z.sealed = false; z.T = Math.max(z.T, 820); for (const c of this.cellsOf(z)) if (this.f[c] > .1 && this.wet[c] < .4) this.b[c] = Math.max(this.b[c], .6); for (const w of z.ports) if (w.kind === 'window') this.smash(w, true); const o = p.za === z ? p.zb : p.za; if (o) { o.T += 260 * Math.min(1, UNIT / o.V); o.S = Math.min(1, o.S + .25); } z.U = 0; this.emit('backdraft', p.x, p.k * F + 1.2, p.z, 1, { zone: z, port: p }); this.blow(z, p); } }
  // What it does to the building: the door goes, windows and partitions blow out, floors above and below crack or drop, and doors nearby are thrown open
  blow(z, p) {
    const R = this.rnd, y = z.k * F; if (p.kind === 'door' && !p.burnt) { p.burnt = true; p.open = 1; p.locked = false; p.hp = 0; this.remap(p.k); this.emit('burst', p.x, y + 1, p.z, 1); }
    const side = [...new Set(this.walls.filter(w => w.k === z.k && w.soft && (w.along === 'x' ? (Math.abs(w.at - z.z0) < .1 || Math.abs(w.at - z.z1) < .1) && w.a0 < z.x1 && w.a1 > z.x0 : (Math.abs(w.at - z.x0) < .1 || Math.abs(w.at - z.x1) < .1) && w.a0 < z.z1 && w.a1 > z.z0)))]; let n = 0; for (const w of side.sort(() => R() - .5)) { if (n > 1) break; const lo = w.along === 'x' ? z.x0 : z.z0, hi = w.along === 'x' ? z.x1 : z.z1; for (let i = 0; i < 6; i++) if (this.breach(w, clamp(lo + .9 + R() * (hi - lo - 1.8), w.a0 + .75, w.a1 - .75), .8)) { n++; break; } }
    const hit = (c, k) => { const [x, , q] = this.centre(c), d = Math.hypot((x - z.x) / (z.x1 - z.x0), (q - z.z) / (z.z1 - z.z0)) * 2; if (this.timber(c)) { if (this.ledge[c]) this.slab[c] = Math.max(.15, this.slab[c] - k * .6); else this.wear(c, Math.max(0, k * (1.25 - d * .8) * (.55 + R() * .7))); } }; for (const c of this.cellsOf(z)) { if (z.k < FLOORS - 1) hit(c + PER, .85); if (z.k) hit(c, .5); this.char[c] = Math.max(this.char[c], .45 + R() * .4); }
    for (const o of this.ports) if (o.kind === 'door' && o !== p && o.k === p.k && !o.burnt && Math.hypot(o.x - p.x, o.z - p.z) < 5.5) { o.hp -= .35; if (!o.locked) this.set(o, 1); } if (z.n < 7 && z.n > 1 && Math.hypot(p.x + 8, p.z) < 7) for (let c = Math.max(0, z.k - 1) * PER; c < Math.min(FLOORS - 1, z.k + 1) * PER; c++) if (this.flight(c)) this.crack(c, R() * .35); this.blown = (this.blown || 0) + 1;
  }
  // Water through the gap of a door held just open: it cools the room beyond without letting the air in
  seep(p, from, L, kind) { const z = p.za === from ? p.zb : p.za; if (!z) return; const u = UNIT / z.V; z.T = Math.max(0, z.T - L * (kind === 'fog' ? 34 : 14) * u * clamp(z.T / 300, .2, 1.4)); z.S = Math.max(0, z.S - L * .003 * u); z.U = Math.max(0, z.U - L * .035); z.was = z.U; z.dose = (z.dose || 0) + L * (kind === 'fog' ? 1 : .5); if (z.dose > 11) { z.sealed = false; z.T = Math.min(z.T, 165); z.U = Math.min(z.U, .3); z.was = z.U; } }
  // Litres of water landing on or near a point. High up it cools the hot gas, low down it puts the fire out and soaks the floor.
  water(x, y, z, L, kind) {
    const c = this.cell(x, y, z); if (c < 0) return 0; const n = this.zones[this.zi[c]], u = UNIT / n.V, high = y - n.k * F > 2; let hit = 0;
    const cool = L * (kind === 'fog' ? 1.8 : 1) * (high ? 20 : 9) * u * clamp(n.T / 400, .1, 1.4); n.T = Math.max(0, n.T - cool); if (high) { n.S = Math.max(0, n.S - L * .0022 * u); n.U = Math.max(0, n.U - L * .02); n.was = n.U; L *= .3; }
    const wetIt = (q, l) => { if (kind === 'fog') l *= .7; hit += this.b[q]; this.b[q] = Math.max(0, this.b[q] - l * .42); if (this.b[q] < .03) this.b[q] = 0; this.wet[q] = Math.min(1, this.wet[q] + l * .16); this.h[q] = Math.max(0, this.h[q] - l * .5); };
    wetIt(c, L); const r = c % PER, i = r % NX, j = r / NX | 0; for (const [d, ok] of [[-1, i > 0], [1, i < NX - 1], [-NX, j > 0], [NX, j < NZ - 1]]) if (ok && this.zi[c + d] === n.id) wetIt(c + d, L * .4); return hit;
  }
  layer(z) { return Math.max(.3, F - .3 - (F - .5) * z.S); } // height of the bottom of the smoke
  smokeAt(p) { const z = this.zoneAt(p.x, p.y, p.z); if (!z) return 0; const y = p.y - z.k * F, l = this.layer(z); return z.S * clamp(.12 + (y - l + .35) / .7 * .88, .12 + z.S * .3, 1); }
  // What it feels like: the hot layer overhead, less of it lower down, and flames close by
  heatAt(p) {
    const z = this.zoneAt(p.x, p.y, p.z); if (!z) return 0; const y = p.y - z.k * F, l = this.layer(z); let T = z.T * clamp(.3 + (y - l + .5) / 1 * .7, .3, 1); const c = this.cell(p.x, z.k * F + .3, p.z); if (c < 0) return T; const r = c % PER, i0 = r % NX, j0 = r / NX | 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = i0 + i, d = j0 + j; if (a < 0 || d < 0 || a >= NX || d >= NZ) continue; const q = c + j * NX + i; if (this.b[q] > .1 && this.zi[q] === z.id) T += this.b[q] * (i || j ? 26 : 190); } return T;
  }
  fireNear(x, y, z, r = 1.6) { const c0 = this.cell(x, y, z); if (c0 < 0) return 0; let s = 0; const [cx, , cz] = this.centre(c0), R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const q = this.cell(cx + i, y, cz + j); if (q >= 0 && this.b[q] > .1 && Math.hypot(i, j) <= r && this.zi[q] === this.zi[c0]) s += this.b[q]; } return s; }

  // ---------- Finding a way ----------
  // Cheapest way between two points over the cells and stairs. danger(cell) and gate(port) put a price on fire and doors; gate can return Infinity.
  route(a, b, danger = () => 0, gate = () => 0) {
    const N = PER * FLOORS, from = this.cell(a.x, a.y, a.z), to = this.cell(b.x, b.y, b.z), OUT = N, W = this.waymap(), at = from < 0 ? OUT : this.freeCell(from), goal = to < 0 ? OUT : this.freeCell(to), D = this.D || (this.D = new Float32Array(N + 1)), P = this.P || (this.P = new Int32Array(N + 1)), done = this.dn || (this.dn = new Uint8Array(N + 1)); D.fill(1e9); done.fill(0); D[at] = 0; P[at] = -1;
    const heap = [[0, at]], push = (d, c) => { let i = heap.push([d, c]) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { const c = i * 2 + 1; if (c >= heap.length) break; const m = c + 1 < heap.length && heap[c + 1][0] < heap[c][0] ? c + 1 : c; if (heap[i][0] <= heap[m][0]) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    const go = (c, n, w) => { const d = D[c] + w; if (d < D[n] && d < 1e6) { D[n] = d; P[n] = c; push(d, n); } };
    while (heap.length) { const [, c] = pop(); if (done[c]) continue; done[c] = 1; if (c === goal) break; for (const [n, w, p] of W[c]) go(c, n, w + (n < N ? danger(n) : 0) + (p ? gate(p) : 0)); }
    if (D[goal] >= 1e6) return null; const l = []; for (let c = goal; c >= 0; c = P[c]) l.unshift(c); const o = []; let prev = -1;
    for (const c of l) { if (c === OUT) { o.push({ x: -.5, y: 0, z: 8, c }); prev = c; continue; } const [x, y, z, k] = this.centre(c); if (prev >= 0 && prev < N && (prev / PER | 0) !== k) { const lo = Math.min(k, prev / PER | 0) * F, kl = Math.min(k, prev / PER | 0), xa = this.way(kl, 0) ?? -11, xb = this.way(kl, 1) ?? -9, s = [[xa, lo, -1.4], [xa, lo + F / 2, -5.6], [xb, lo + F / 2, -5.6], [xb, lo + F, -1.4]]; for (const [sx, sy, sz] of k > (prev / PER | 0) ? s : s.reverse()) o.push({ x: sx, y: sy, z: sz, c, stair: true }); } const e = prev >= 0 && W[prev].find(e => e[0] === c); o.push({ x, y, z, c, port: e && e[2] || null }); prev = c; } o.cost = D[goal]; return o;
  }
  freeCell(c) { const ok = this.waycells(); if (ok[c]) return c; const [x, y, z, k] = this.centre(c); let b = c, bd = 99; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const q = this.cell(x + i, y + .3, z + j); if (q >= 0 && ok[q] && (q / PER | 0) === k && this.zi[q] === this.zi[c] && Math.hypot(i, j) < bd) { bd = Math.hypot(i, j); b = q; } } return b; }
  waycells() { if (this.wayOk) return this.wayOk; const o = this.wayOk = new Uint8Array(PER * FLOORS); for (let c = 0; c < o.length; c++) { const [x, y, z] = this.centre(c); o[c] = !(x < -8 && z < -1.5) && !this.holes[c] && !this.items.some(b => b.zone.k * F === y && x > b.x0 - .32 && x < b.x1 + .32 && z > b.z0 - .32 && z < b.z1 + .32); } this.wm = null; return o; }
  waymap() {
    const ok = this.waycells(); if (this.wm) return this.wm; const N = PER * FLOORS, W = this.wm = Array.from({ length: N + 1 }, () => []); // cells next to each other with no wall between
    for (let c = 0; c < N; c++) { if (!ok[c]) continue; const r = c % PER, i = r % NX, j = r / NX | 0; for (const [d, can] of [[1, i < NX - 1], [NX, j < NZ - 1]]) { const n = c + d; if (can && ok[n] && this.zi[n] === this.zi[c]) { W[c].push([n, 1]); W[n].push([c, 1]); } } for (const [d, can] of [[NX + 1, i < NX - 1 && j < NZ - 1], [NX - 1, i > 0 && j < NZ - 1]]) { const n = c + d; if (can && ok[n] && this.zi[n] === this.zi[c] && ok[c + NX] && ok[c + d - NX]) { W[c].push([n, 1.41]); W[n].push([c, 1.41]); } } }
    for (const [i, j, p] of this.links()) if (ok[i] && ok[j]) { W[i].push([j, 1, p]); W[j].push([i, 1, p]); }
    for (let k = 0; k < FLOORS - 1; k++) { if (this.way(k, 0) === null || this.way(k, 1) === null) continue; const a = this.cell(-10.5, k * F + .3, -1), b = this.cell(-9.5, (k + 1) * F + .3, -1); W[a].push([b, 11]); W[b].push([a, 11]); } const d = this.cell(-.5, .3, 6); W[d].push([N, 1.5]); W[N].push([d, 1.5]); return W;
  }
}
globalThis.Fire = { Tower, F, FLOORS, X0, X1, Z0, Z1, NX, NZ, PER, TOP, SILL, HEAD, DOOR, EDGE, FLIGHT, WT };
})();
