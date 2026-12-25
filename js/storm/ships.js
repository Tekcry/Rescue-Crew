// Rescues, and everything you can stand on: the sinking tanker with her containers, the lighthouse rock and the life rafts.
// Adds to the physics in sim.js. No drawing in here.
(function () {
const { Sim, WEATHER, CAST, DT, LMIN, clamp, _ } = Rescue, { V, Q, G, UP, Rigid, stick, dist, ease_, HULL } = _;
const l1 = V(), l2 = V(), l3 = V(), l4 = V(), l5 = V(), l6 = V(), W = {}, X = V(1, 0, 0), Z = V(0, 0, 1), qa = Q(), qb = Q(), ease = (k, a, b) => { k = clamp((k - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

// Where people are, in metres from their own boat: [across, along]
const P = (name, look, o = {}) => ({ name, look, warm: 1, ...o });
const MISSIONS = {
  trawler: { name: 'Trawler', wrecks: [{ x: 0, z: 0, yaw: .7 }], cap: 5 },
  tanker: { name: 'Tanker', tanker: { x: 0, z: 0, yaw: 1.25 }, base: { x: 0, z: 125 }, cap: 4, time: { squall: 215, storm: 200, monster: 190 }, people: { squall: 6, storm: 7, monster: 8 },
    cast: [P('Captain', 'skipper', { deck: [1.5, 51] }), P('Cook', 'cook', { deck: [4, 5], flare: 1 }), P('Deckhand', 'deckhand', { deck: [-5, -25] }), P('Biscuit', 'dog', { deck: [3, 11] }), P('Engineer', 'engineer', { deck: [-9.2, 20] }), P('Bosun', 'bosun', { deck: [9.2, -9] }), P('Cadet', 'cadet', { deck: [4, -29] }), P('Stoker', 'stoker', { deck: [-4, 28] })] },
  fleet: { name: 'Fleet', wrecks: [{ x: 0, z: 0, yaw: .7, life: .6 }, { x: -56, z: -30, yaw: 2.1, life: .85 }, { x: 54, z: -42, yaw: -.4, life: 1.1 }], rafts: [[13, 12], [-44, -16], [41, -30]], base: { x: 0, z: 105 }, cap: 4, people: { squall: 7, storm: 8, monster: 9 },
    cast: [P('Skipper', 'skipper', { hull: 0, flare: 1 }), P('Cook', 'cook', { hull: 1, flare: 1 }), P('Engineer', 'engineer', { hull: 2, flare: 1 }), P('Biscuit', 'dog', { at: [9, -6], by: 0 }), P('Deckhand', 'deckhand', { at: [-10, 8], by: 1 }), P('Bosun', 'bosun', { at: [10, 9], by: 2 }), P('Cadet', 'cadet', { at: [-12, 7], by: 0 }), P('Stoker', 'stoker', { at: [9, 10], by: 1 }), P('Mate', 'mate', { at: [-9, -10], by: 2 })] },
  collision: { name: 'Collision', tanker: { x: 0, z: 0, yaw: 1.25 }, wrecks: [{ x: 34, z: 36, yaw: -.5, life: .55 }], rafts: [[20, 38]], base: { x: -14, z: 130 }, cap: 4, time: { squall: 235, storm: 220, monster: 205 }, people: { squall: 7, storm: 8, monster: 10 },
    cast: [P('Skipper', 'skipper', { hull: 0, flare: 1 }), P('Captain', 'mate', { deck: [-1.5, 51] }), P('Cook', 'cook', { deck: [4, 5], flare: 1 }), P('Biscuit', 'dog', { at: [9, 8], by: 0 }), P('Deckhand', 'deckhand', { deck: [-5, -25] }), P('Engineer', 'engineer', { deck: [-9.2, 20] }), P('Bosun', 'bosun', { at: [-10, 6], by: 0 }), P('Cadet', 'cadet', { deck: [4, -29] }), P('Stoker', 'stoker', { deck: [-4, 28] }), P('Medic', 'medic', { deck: [3, 11] })] }
};
const OUT = { water: 1, hull: 1, deck: 1, raft: 1 };
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });

// The tanker, 132 m long. Deck level is local y = 0, the bow is -Z. The control room sits on top of the deckhouse and has a door each side.
const HOUSE = { x: 10, z0: 40, z1: 60, h: 5.5 }, ROOM = { x: 6.5, z0: 46, z1: 56, top: 9.1, door: [47.6, 50.4] }, RAMP = { x0: 7.3, x1: 10, z0: 30, z1: 40 };
const WALLS = [box(-10, 10, -1, 5.5, 40, 60, { house: 1 }), box(-6.5, 6.5, 5.5, 9.1, 46, 46.3), box(-6.5, 6.5, 5.5, 9.1, 55.7, 56), box(-6.5, 6.5, 8.9, 9.1, 46, 56, { roof: 1 }),
  ...[-6.5, 6.2].flatMap(x => [box(x, x + .3, 5.5, 9.1, 46, 47.6), box(x, x + .3, 5.5, 9.1, 50.4, 56)]), box(-3.6, 3.6, 5.5, 6.6, 46.5, 47.4), box(-5.6, -3, 5.5, 6.5, 53, 55), box(3.6, 5.8, 5.5, 7.3, 53.8, 55.2), box(1.2, 4.6, 5.5, 11.5, 56.4, 59.6)];
const BOX = { x: 1.45, y: 3, z: 3.6 }; // half width, height and half length of a container
const OPEN = [[-26, 0], [8, 0], [29, 0], [43, 5.5]]; // clear places to lower a rope to, along the ship, and how high they are

class Ship {
  constructor(o) {
    Object.assign(this, { half: 66, hw: 11, deep: 15, free: 8, taper: 24, house: HOUSE, ramp: RAMP, solid: WALLS, pipes: [1.1, -48, 26, .3], rails: true, T: 0, yaw: 0, cargo: [] }, o);
    this.pos = V(o.x, 0, o.z); this.home = V(o.x, 0, o.z); this.q = Q(); this.v = V(); this.w = V(); this.n = V(0, 1, 0); this.pp = V(); this.pq = Q(); this.sp = V(); this.sq = Q(); this.sqi = Q(); this.qi = Q(); this.k = 0; this.tilt = 0; this.h = null; this.a = this.b = 0; this.side = o.side || (Math.random() < .5 ? -1 : 1); this.broken = {};
    if (o.kind === 'tanker') { let i = 0; for (const [bay, z] of [-46, -38.2, -14, -6.2, 20.5].entries()) for (const x of [-6.2, -3.1, 3.1, 6.2]) for (let y = 0; y < (bay === 4 || (i * 7 + bay) % 3 === 0 ? 1 : 2); y++) this.cargo.push(this.crate(i++, x, y * BOX.y, z, y)); }
  }
  // Each container is lashed down until the ship lies over far enough, then it slides. The top ones go first.
  crate(i, x, y, z, up) { const c = { i, x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, brk: .2 + ((i * 37) % 100) / 100 * .72 - up * .06, loose: false, crate: 1 }; this.bound(c); return c; }
  bound(c) { c.x0 = c.x - BOX.x; c.x1 = c.x + BOX.x; c.y0 = c.y; c.y1 = c.y + BOX.y; c.z0 = c.z - BOX.z; c.z1 = c.z + BOX.z; }
  width(z) { const a = z + this.half; return a <= 0 ? 0 : a < this.taper ? this.hw * Math.sqrt(a / this.taper) : this.hw; }
  slope(x, z) { const r = this.ramp, a = Math.abs(x); return r && a > r.x0 && a < r.x1 && z > r.z0 && z <= r.z1 + .1 ? (z - r.z0) / (r.z1 - r.z0) * this.house.h : 0; }
  // Height you would walk at: the deck, the stairs or the top of the deckhouse
  level(x, z) { const h = this.house; return Math.abs(x) < h.x && z > h.z0 && z < h.z1 ? h.h : this.slope(x, z); }
  // Height of whatever you would stand on at a local point, or -99 when there is nothing
  floor(x, y, z) {
    if (Math.abs(z) > this.half || Math.abs(x) > this.width(z)) return -99; const p = this.pipes, s = this.slope(x, z); let f = s && y > s - .9 ? s : p && Math.abs(x) < p[0] && z > p[1] && z < p[2] ? p[3] : 0;
    for (const l of [this.solid, this.cargo]) for (const b of l) if (b.y1 > f && y > b.y1 - .9 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) f = b.y1; return f;
  }
  move(t, sea, still, s) {
    this.pp.copy(this.pos); this.pq.copy(this.q); let hm = 0, sz = 0, sx = 0, zz = 0, xx = 0; const c = Math.cos(this.yaw), n = Math.sin(this.yaw), L = this.half * .75, B = this.hw * .6;
    for (let i = -2; i <= 2; i++) for (const j of [-1, 1]) { const z = i / 2 * L, x = j * B, h = sea.at(this.home.x + x * c + z * n, this.home.z - x * n + z * c, t, W).h; hm += h / 10; sz += z * h; zz += z * z; sx += x * h; xx += x * x; }
    const first = this.h === null, e = first ? 1 : .05, k = this.k = this.T ? still ? .3 : t / this.T : 0; if (first) this.h = 0; this.h += (hm * .8 - this.h) * e; this.a += (sz / zz * .7 - this.a) * e; this.b += (sx / xx * .3 - this.b) * e;
    // Down by the bow and leaning to one side: slowly at first, then the stern lifts and she goes
    const u = clamp((k - .6) / .4, 0, 1), past = Math.max(0, k - 1) * this.T, dip = .012 + clamp(k / .6, 0, 1) * .085 + u * u * .3 + Math.min(.25, past * .012), drop = clamp(k / .6, 0, 1) * 1.6 + u * u * 15 + past * 1.1 + past * past * .06, list = this.side * (.03 + ease(k, .1, .75) * .16 + ease(k, .75, 1.1) * .12);
    this.pos.set(this.home.x, this.h + this.free - drop, this.home.z); this.gone = drop > 95; if (this.gone) this.pos.y = -120;
    this.q.setFromAxisAngle(UP, this.yaw).multiply(qa.setFromAxisAngle(X, -Math.atan(this.a) - dip)).multiply(qb.setFromAxisAngle(Z, Math.atan(this.b) - list));
    if (first) { this.pp.copy(this.pos); this.pq.copy(this.q); }
    this.v.copy(this.pos).sub(this.pp).divideScalar(DT); qa.copy(this.pq).conjugate().premultiply(this.q); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); this.w.set(qa.x, qa.y, qa.z).multiplyScalar(2 / DT);
    this.done(); if (s && s.sea && !still) this.slide(s);
  }
  done() { this.qi.copy(this.q).conjugate(); this.n.copy(UP).applyQuaternion(this.q); this.tilt = Math.acos(clamp(this.n.y, -1, 1)); }
  // Containers: boxes sliding on a tilted deck with friction, pushing and stacking on each other, and going over the side
  slide(s) {
    const g = l1.set(0, -G, 0).applyQuaternion(this.qi), l = this.cargo, gx = g.x, gy = g.y, gz = g.z;
    for (const c of l) {
      if (!c.loose) { if (this.k > c.brk) this.snap(s, c); else continue; } c.age += DT; c.vy += gy * DT;
      if (c.rest) { const r = c.rest === true ? 0 : c.rest, ux = c.vx - (r ? r.vx : 0), uz = c.vz - (r ? r.vz : 0), sp = Math.hypot(ux, uz), mu = .075 * -gy * DT * Math.max(.25, 1 - c.age), k = sp > mu ? 1 - mu / sp : 0; c.vx += gx * DT - ux * (1 - k) - ux * .55 * DT; c.vz += gz * DT - uz * (1 - k) - uz * .55 * DT; if (sp < .02 && Math.hypot(gx, gz) < .075 * -gy) { c.vx = r ? r.vx : 0; c.vz = r ? r.vz : 0; } }
      c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT; c.rest = null; c.yaw += (clamp((c.vx * Math.sin(c.i * 2.1)) * .05, -.16, .16) - c.yaw) * .02; if (c.y < 0) { c.y = 0; c.vy = Math.max(0, c.vy); c.rest = true; } this.bound(c);
    }
    for (const a of l) if (a.loose) {
      for (const b of [...this.solid, ...l]) {
        if (b === a || b.roof || a.x0 >= b.x1 || a.x1 <= b.x0 || a.z0 >= b.z1 || a.z1 <= b.z0 || a.y0 >= b.y1 || a.y1 <= b.y0) continue;
        const ax = (a.x0 + a.x1) / 2, bx = (b.x0 + b.x1) / 2, az = (a.z0 + a.z1) / 2, bz = (b.z0 + b.z1) / 2, px = ax < bx ? a.x1 - b.x0 : b.x1 - a.x0, pz = az < bz ? a.z1 - b.z0 : b.z1 - a.z0, py = a.y0 > b.y0 ? b.y1 - a.y0 : a.y1 - b.y0;
        if (py < px && py < pz && a.y0 > b.y0) { a.y += py; if (a.vy < 0) a.vy = 0; a.rest = b.crate && b.loose ? b : a.rest || true; } else if (py < .3 && a.y0 < b.y0) continue; // the one on top deals with itself
        else { const ox = px < pz, free = b.crate && b.loose, m = free ? .5 : 1, dir = ox ? ax < bx ? -1 : 1 : az < bz ? -1 : 1, p = Math.min(ox ? px : pz, .08), key = ox ? 'x' : 'z', vk = 'v' + key, rel = (a[vk] - (b.crate ? b[vk] : 0)) * dir; a[key] += dir * p * m; if (free) b[key] -= dir * p * .5; if (rel < 0) { if (rel < -.5) this.bang(s, a, -rel); if (b.crate && !b.loose && (b.push = (b.push || 0) - rel * DT) > 1.1 && this.k > .3) this.snap(s, b); a[vk] -= rel * dir * (free ? .6 : 1); if (free) b[vk] += rel * dir * .6; } if (free) this.bound(b); }
        this.bound(a);
      }
      const w = this.width(a.z); if (Math.abs(a.x) + BOX.x > w - .2) { const i = Math.floor((a.z + 52) / 8), k = (a.x < 0 ? -1 : 1) * (i + 1); if (this.rails && !this.broken[k] && i >= 0) { this.broken[k] = 1; this.bang(s, a, 2); } }
      const p = this.world(a.x, a.y + BOX.y * .5, a.z, l2), wet = s.sea.at(p.x, p.z, s.t, W).h - p.y; if (Math.abs(a.x) > w - .1 || a.z < -this.half + 3 || wet > 1.2) this.overboard(s, a);
    }
    if (l.some(c => c.off)) this.cargo = l.filter(c => !c.off); for (const c of this.cargo) if (!c.loose) { const p = this.world(c.x, c.y + 1.5, c.z, l2); if (s.sea.at(p.x, p.z, s.t, W).h - p.y > 2.5) { c.loose = true; c.age = 1; } }
  }
  snap(s, c) { c.loose = true; c.age = 0; const p = this.world(c.x, c.y + 1.5, c.z, l3); s.emit('snap', p, 1); }
  bang(s, c, v) { if (s.t - (this.bangT ?? -9) < .25) return; this.bangT = s.t; s.emit('bang', this.world(c.x, c.y + 1.5, c.z, l3), v); }
  overboard(s, c) {
    c.off = true; const p = this.world(c.x, c.y + BOX.y / 2, c.z, V()), b = new Rigid(5200, V(5200 * 4.9, 5200 * 5, 5200 * 1.45), p); b.q.copy(this.q).multiply(qa.setFromAxisAngle(UP, c.yaw)); this.velAt(p, b.v).add(l3.set(c.vx, c.vy, c.vz).applyQuaternion(this.q)); b.w.set(0, 0, -Math.sign(c.x) * .8).applyQuaternion(this.q); b.i = c.i; b.t0 = s.t; b.qi = Q(); s.adrift.push(b);
  }
  velAt(p, o) { const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z, w = this.w; return o.set(this.v.x + w.y * z - w.z * y, this.v.y + w.z * x - w.x * z, this.v.z + w.x * y - w.y * x); }
  local(p, o) { return o.set(p.x - this.pos.x, p.y - this.pos.y, p.z - this.pos.z).applyQuaternion(this.qi); }
  world(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.q).add(this.pos); }
  // Highest thing a helicopter near this point has to stay above
  top(p) { const l = p ? this.local(p, l5).z : 0; let t = -99; for (let i = -3; i <= 3; i++) { const z = clamp(l + i * 7, -this.half, this.half), h = z > this.house.z0 - 2 && z < this.house.z1 + 2 ? this.house.top || 13 : this.cargo.length ? 6 : 0; t = Math.max(t, this.world(0, h, z, l5).y); } return t; }
  sub(u) { this.sp.lerpVectors(this.pp, this.pos, u); this.sq.copy(this.pq).slerp(this.q, u); this.sqi.copy(this.sq).conjugate(); }
  // Solid things within reach of a local point
  close(p, r = 3) { const o = []; for (const l of [this.solid, this.cargo]) for (const b of l) if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r && p.y > b.y0 - r && p.y < b.y1 + r) o.push(b); return o; }
  railed(x, z) { const i = Math.floor((z + 52) / 8); return this.rails && i >= 0 && i < 10 && i !== 7 && !this.broken[(x < 0 ? -1 : 1) * (i + 1)]; }
  // Which way out, and how far, for a ball inside the ship. this.hitBy is the container that did it, if any.
  out(p, r, n, body, near) {
    this.hitBy = null; const ax = Math.abs(p.x), sx = p.x < 0 ? -1 : 1; if (Math.abs(p.z) > this.half + r || p.y < -this.deep) return 0;
    for (const b of near) { if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.y1 + r - p.y, dn = b.y0 > 0 ? p.y - b.y0 + r : 99, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, m = Math.min(up, dn, a, c, d, e);
      if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); if (b.crate) this.hitBy = b; return m; }
    if (body && this.ramp && p.y > 5.6 && p.y < 6.55 && p.z > 40.05 && p.z < 60) { if (ax < 7.2 && p.z < 40.3 + r) { n.set(0, 0, 1); return 40.3 + r - p.z; } if (ax < 9.9 && ax > 9.7 - r) { n.set(-sx, 0, 0); return ax - 9.7 + r; } } // rails round the top of the deckhouse
    const w = this.width(p.z); if (ax > w + r) return 0; if (body && p.y > .1 && p.y < 1.05 && ax < w - .1 && ax > w - .3 - r && this.railed(p.x, p.z)) { n.set(-sx, 0, 0); return ax - w + .3 + r; }
    const s = this.slope(p.x, p.z); if (s && p.y < s - .9) { const R = this.ramp, a = ax - R.x0 + r, b = R.x1 + r - ax; n.set(a < b ? -sx : sx, 0, 0); return Math.min(a, b); }
    const f = this.pipes || s ? this.floor(p.x, p.y, p.z) : 0, up = (f < -50 ? 0 : f) + r - p.y; if (up <= 0) return 0;
    if (p.y > -1.1) { n.set(0, 1, 0); return up; } const sd = w + r - ax, end = this.half + r - Math.abs(p.z); if (end < sd) { n.set(0, 0, p.z < 0 ? -1 : 1); return end; } n.set(sx, 0, 0); return sd;
  }
  // Nearest clear spot for the rope to a local point, as another local point
  open(l, o) { let b = OPEN[0], bd = 1e9; for (const s of OPEN) { const d = Math.abs(l.z - s[0]) + (Math.abs((l.z > 38 ? 5.5 : 0) - s[1]) > 2 ? 6 : 0); if (d < bd) { bd = d; b = s; } } const half = b[1] ? 2 : 5; return o.set(clamp(l.x, -5, 5), b[1], clamp(l.z, b[0] - half, b[0] + half)); }
  covered(l) { return Math.abs(l.x) < ROOM.x + .8 && l.z > ROOM.z0 - .8 && l.z < ROOM.z1 + 4; }
  // Way round the containers: a flood fill over a grid of the deck. Gives the next local point to head for.
  route(a, b, o) {
    const S = 1.1, nx = 21, nz = 119, ix = x => clamp(Math.round(x / S) + 10, 0, nx - 1), iz = z => clamp(Math.round((z + 66) / S), 0, nz - 1), X_ = i => (i - 10) * S, Z_ = j => j * S - 66, M = this.map || (this.map = { t: -9, lv: null, bl: new Uint8Array(nx * nz) });
    if (!M.lv) { M.lv = new Float32Array(nx * nz); M.st = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X_(i), z = Z_(j), h = M.lv[j * nx + i] = this.level(x, z); M.st[j * nx + i] = Math.abs(x) > this.width(z) - .75 || this.solid.some(b => !b.roof && b.y1 > h + .5 && b.y0 < h + 1.5 && x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4) ? 1 : 0; } }
    if (this.k * this.T - M.t > .4 || this.k * this.T < M.t) { M.t = this.k * this.T; M.bl.set(M.st); for (const c of this.cargo) if (c.y < 2) for (let j = iz(c.z0 - .5); j <= iz(c.z1 + .5); j++) for (let i = ix(c.x0 - .5); i <= ix(c.x1 + .5); i++) if (M.lv[j * nx + i] < 2) M.bl[j * nx + i] = 1; }
    const free = (i, j) => { if (!M.bl[j * nx + i]) return [i, j]; let best = null, bd = 99; for (let q = -4; q <= 4; q++) for (let p = -4; p <= 4; p++) { const x = i + p, z = j + q, d = p * p + q * q; if (x >= 0 && x < nx && z >= 0 && z < nz && d < bd && !M.bl[z * nx + x]) { bd = d; best = [x, z]; } } return best; };
    const from = free(ix(a.x), iz(a.z)), to = free(ix(b.x), iz(b.z)); if (!from || !to) return o.copy(b); const goal = from[1] * nx + from[0], start = to[1] * nx + to[0]; if (goal === start) return o.copy(b);
    const prev = M.prev || (M.prev = new Int32Array(nx * nz)), q = M.q || (M.q = new Int32Array(nx * nz)); prev.fill(-1); let head = 0, tail = 0; q[tail++] = start; prev[start] = start;
    while (head < tail && prev[goal] < 0) { const c = q[head++], ci = c % nx, cj = c / nx | 0; for (let d = 0; d < 8; d++) { const di = [1, -1, 0, 0, 1, 1, -1, -1][d], dj = [0, 0, 1, -1, 1, -1, 1, -1][d], i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nx || j >= nz) continue; const m = j * nx + i; if (prev[m] >= 0 || M.bl[m] || Math.abs(M.lv[m] - M.lv[c]) > .95 || (d > 3 && (M.bl[cj * nx + i] || M.bl[j * nx + ci]))) continue; prev[m] = c; q[tail++] = m; } }
    if (prev[goal] < 0) return o.copy(b); let c = goal, best = goal; // walk along the way for as long as the straight line stays clear
    for (let n = 0; n < 9 && c !== start; n++) { c = prev[c]; const ci = c % nx, cj = c / nx | 0, st = Math.max(Math.abs(ci - from[0]), Math.abs(cj - from[1])) * 2; let ok = Math.abs(M.lv[c] - M.lv[goal]) < 1.2 || n < 2; for (let i = 1; ok && i < st; i++) if (M.bl[Math.round(from[1] + (cj - from[1]) * i / st) * nx + Math.round(from[0] + (ci - from[0]) * i / st)]) ok = false; if (ok) best = c; else break; }
    return best === start ? o.copy(b) : o.set(X_(best % nx), 0, Z_(best / nx | 0));
  }
}
// A rock with a lighthouse and a helipad. It never moves, so it is the one steady place out there.
class Rock extends Ship {
  constructor(o) { super({ kind: 'rock', half: 24, hw: 11, deep: 30, taper: 12, house: { x: 4, z0: -12, z1: -1, h: 5, top: 19 }, ramp: null, solid: [box(-4, 4, -1, 5, -12, -1, { house: 1 }), box(-2.4, 2.4, 0, 18, -18.5, -13.7)], pipes: null, rails: false, pad: 12, ...o }); }
  move() { if (this.h === null) { this.h = 0; this.pos.set(this.home.x, this.free, this.home.z); this.q.setFromAxisAngle(UP, this.yaw); this.done(); } this.pp.copy(this.pos); this.pq.copy(this.q); }
}
// An inflatable raft: floats freely, and people inside it stay warm
const RAFT = 1.95, RPTS = [0, 1, 2, 3, 4, 5].map(i => V(Math.cos(i * 1.047) * 1.6, -.1, Math.sin(i * 1.047) * 1.6));
class Raft extends Rigid {
  constructor(x, z) { super(420, V(420, 700, 420), V(x, 0, z)); this.raft = true; this.half = 3; this.home = V(x, 0, z); this.n = V(0, 1, 0); this.qi = Q(); this.pp = V(); this.pq = Q(); this.sp = V(); this.sq = Q(); this.sqi = Q(); this.tilt = 0; this.k = 0; }
  floor(x, y, z) { return Math.hypot(x, z) < RAFT ? .12 : -99; }
  close() { return []; }
  move(t, sea, still, s) {
    this.pp.copy(this.pos); this.pq.copy(this.q); const n = s.people.filter(d => d.raft === this).length, m = this.m;
    for (const l of RPTS) { const p = this.point(l, l1), w = sea.at(p.x, p.z, t, W), b = clamp((w.h - p.y) / .5 + .5, 0, 1); if (!b) continue; const v = this.velAt(p, l2), c = m * .9 * b; this.push((w.vx - v.x) * c * .5, b * m * G * .36 + (w.vy - v.y) * c, (w.vz - v.z) * c * .5, p); }
    this.f.y -= (m + n * 20) * G; this.f.x -= (this.pos.x - this.home.x) * 45; this.f.z -= (this.pos.z - this.home.z) * 45; this.tq.addScaledVector(this.w, -260); this.step(DT); this.done();
  }
  out(p, r, n) { const d = Math.hypot(p.x, p.z); if (d > RAFT + r || p.y > .3 + r || p.y < -.6) return 0; const tube = d > RAFT - .45, up = (tube ? .3 : .12) + r - p.y; if (up <= 0) return 0; if (p.y > -.12 || !tube) { n.set(0, 1, 0); return up; } n.set(p.x / d, 0, p.z / d); return RAFT + r - d; }
}
for (const k of ['done', 'local', 'world', 'sub']) Raft.prototype[k] = Ship.prototype[k];
const CPTS = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CPTS.push(V(x * BOX.x, y * BOX.y / 2, z * BOX.z));

const near = (a, b, g, c = 0) => ({ ...stick(a, b, Math.max(g, dist(a, b)), 1, c), goal: g }), apart = (a, b, g) => ({ ...stick(a, b, Math.min(g, dist(a, b)), 2, 6e-6), goal: g });
const extra = {
  setup(o) {
    const M = this.M, w = this.weather; this.decks = []; this.adrift = []; this.tow = null; this.hung = null; this.towLinks = []; this.padT = 0; this.onPad = false; this.cap = M.cap;
    if (M.tanker) this.decks.push(this.tanker = new Ship({ kind: 'tanker', ...M.tanker, T: M.time[w] }));
    if (M.base) this.decks.push(this.base = new Rock({ ...M.base, yaw: Math.PI, free: this.wx.base ? 11 : 6.5 }));
    this.rafts = (M.rafts || []).map(([x, z]) => new Raft(x, z)); this.decks.push(...this.rafts);
    for (const d of this.decks) { d.pos.y = d.raft ? this.sea.at(d.pos.x, d.pos.z, 0, W).h + .2 : 0; d.move(0, this.sea, o.demo, { people: [] }); }
  },
  // Stand someone on a deck, at a spot given in the ship's own metres
  stand(d, ves, x, z) { const y = ves.level(x, z) + d.tall; d.place(ves.world(x, y, z, V()), d.dog ? V(0, -1, 0) : V(0, 0, 1), d.dog ? V(0, 0, 1) : UP); d.state = 'deck'; d.spot = V(x, 0, z); d.ves = ves; },
  get room() { return this.people.filter(d => d.state === 'aboard' || d.state === 'boarding').length < this.cap; },
  get aboard() { return this.people.filter(d => d.state === 'aboard').length; },
  get outside() { return this.people.filter(d => OUT[d.state] || d.state === 'carried' || d.state === 'held' || d.state === 'hung').length; },

  // ---- Feet: what is under a body, and the legs that hold it up ----
  footing(d) {
    const h = d.f.hip, was = d.g0; d.g = null; for (const v of this.decks) { if (v.gone || Math.abs(h.x - v.pos.x) + Math.abs(h.z - v.pos.z) > v.half * 1.5 + 2) continue; const l = v.local(h, l1), f = v.floor(l.x, l.y, l.z); if (f < -50) continue; const gap = l.y - f; if (gap > -.4 && gap < d.tall + .4) { d.g = v; d.gap = gap; d.airT = 0; } }
    if (!d.g) d.airT = (d.airT || 0) + DT; else if (!was) { const v = d.g.velAt(h, l2), hit = v.y - d.f.v.y; if (hit > 7.5 && d.state !== 'safe') this.knock(d, null, .7); if (d.wv) d.wv.set(d.f.v.x - v.x, 0, d.f.v.z - v.z).clampLength(0, 5); d.step = null; } d.g0 = d.g; return d.g;
  },
  // Knocked off their feet: the muscles let go, and it takes a moment to get up again
  knock(d, v, T = 1.1) { if ((d.down || 0) > 0 || (d.rise ?? 1) < .5 || d.p.hL.w === 0) return; d.down = T; d.rise = 0; d.step = null; if (v) for (const q of d.all) { q.vx += v.x; q.vy += v.y; q.vz += v.z; } if (this.tow === d || (this.tow && d === this.swimmer)) { this.letGo(); this.spent = true; } this.emit('knock', d.f.c, 1); },
  fallen(d) { if (!(d.down > 0)) return false; d.down -= d.g && d.g.tilt > .5 ? DT * .4 : DT; d.pace = 0; if (d.wv) d.wv.set(0, 0, 0); return true; },
  // Walk or run over a moving deck. vx, vz is the wanted speed over the deck. The body has weight: it takes time to get going,
  // leans into it, and leans back to stop. Too steep and the feet slide.
  walk(d, vx, vz, fwd, grip) {
    const v = d.g, n = v.n, f = d.f, dv = v.velAt(f.hip, l2), wv = d.wv || (d.wv = V()), ac = d.acc || (d.acc = V()), want = Math.hypot(vx, vz); d.rise = Math.min(1, (d.rise ?? 1) + DT / .75); const up = d.rise * d.rise * (3 - 2 * d.rise);
    { let x = vx * up - wv.x, z = vz * up - wv.z; const l = Math.hypot(x, z), m = (want > .2 ? 8.5 : 11) * DT, k = l > m ? m / l : 1; x *= k; z *= k; wv.x += x; wv.z += z; ac.x += (x / DT - ac.x) * .12; ac.z += (z / DT - ac.z) * .12; }
    d.pace = Math.hypot(f.v.x - dv.x, f.v.z - dv.z); const run = clamp((d.pace - 1.8) / 3, 0, 1), bob = d.dog ? 0 : Math.cos((d.ph || 0) * 12.566) * -.022 * Math.min(1, d.pace), tall = d.tall * (d.dog ? 1 : .965 - run * .075) * (.3 + .7 * up) + bob, e = tall - d.gap, rn = (f.v.x - dv.x) * n.x + (f.v.y - dv.y) * n.y + (f.v.z - dv.z) * n.z;
    const lift = e < -.22 ? 0 : clamp(e * 130 - rn * 17, -8, 34) + G * n.y; if (!lift) return; const max = grip ?? (want > .3 ? 11 : 5.6);
    const t = l3.set((wv.x + dv.x - f.v.x) * 9, 0, (wv.z + dv.z - f.v.z) * 9); t.addScaledVector(n, -t.dot(n)); t.clampLength(0, max * (.4 + .6 * up));
    for (const q of d.all) { q.ax += n.x * lift + t.x; q.ay += n.y * lift + t.y; q.az += n.z * lift + t.z; }
    d.gait = (d.gait || 0) + Math.min(d.pace, 7) * DT * 6;
    if (d.dog) d.orient(l4.copy(fwd).setY(.1).normalize(), V(0, -1, 0), 60 * up + 5, 11); else d.orient(l4.set(ac.x / G * .75 + fwd.x * d.pace * .03, 1, ac.z / G * .75 + fwd.z * d.pace * .03).normalize(), fwd, 58 * up + 6, 11);
  },
  // Legs that really step: each foot is planted on the deck and stays there while the body passes over it, then swings to where it will be needed
  legs(d, t, arms, hold) {
    if (d.dog) return d.pose('trot', t, { k: clamp(d.pace / 4.5, 0, 1) }); const v = d.g, f = d.f, S = d.S, vel = v.velAt(f.hip, l2), ux = f.v.x - vel.x, uz = f.v.z - vel.z, pace = d.pace, run = clamp((pace - 1.8) / 3, 0, 1), go = pace > .45 && (d.rise ?? 1) > .6, rate = pace < 2 ? .85 + .4 * pace : 1.33 + .16 * pace, duty = .62 - .27 * run;
    if (!d.step) { d.step = [-1, 1].map(s => { const q = d.p[s < 0 ? 'fL' : 'fR']; return { s, at: v.local(q, V()), from: V(), sw: 0, on: true }; }); d.ph = d.ph || 0; } if (go) d.ph = (d.ph + rate * DT) % 1; const ground = l => { const y = v.floor(l.x, l.y + .9, l.z); return y < -50 ? l.y : y; };
    for (const [i, k] of d.step.entries()) {
      const side = k.s * (.115 - .035 * run) * S, X0 = f.hip.x + f.right.x * side, Z0 = f.hip.z + f.right.z * side, o = d.step[1 - i], aim = (a) => { v.local(l6.set(X0 + ux * a, f.hip.y - d.gap, Z0 + uz * a), l5); l5.y = ground(l5); return l5; }; let lift = 0;
      if (go) { const p = (d.ph + (i ? .5 : 0)) % 1; if (p < duty) { if (!k.on) { k.on = true; k.at.copy(aim(duty / rate * .5)); } } else { if (k.on) { k.on = false; k.from.copy(k.at); } const u = (p - duty) / (1 - duty), e = u * u * (3 - 2 * u); k.at.copy(k.from).lerp(aim(((1 - u) * (1 - duty) + duty * .5) / rate), e); lift = Math.sin(Math.PI * Math.min(1, u * 1.08)) * (.1 + .27 * run); if (u < .5) lift += run * .1 * Math.sin(u * 6.28); } }
      else { const h = aim(.08), far = Math.hypot(h.x - k.at.x, h.z - k.at.z); if (k.sw > 0) { k.sw = Math.max(0, k.sw - DT / .26); const e = 1 - k.sw; k.at.copy(k.from).lerp(h, e * e * (3 - 2 * e)); lift = Math.sin(Math.PI * e) * .1; } else { k.on = true; if (far > .24 && !o.sw || far > .6) { k.sw = 1; k.from.copy(k.at); } } } // shuffles to keep its balance on a heaving deck
      v.world(k.at.x, k.at.y + .1 + lift, k.at.z, l4); d.reach('leg', k.s, l4, 2.3, true);
      const a = d.ph * 6.283 + (i ? Math.PI : 0), w = Math.min(1, pace / 1.6), sw = Math.sin(a + 2.6); // arms swing against the legs
      if (hold && hold.s === k.s) d.reach('arm', k.s, l4.set(hold.p.x, hold.p.y, hold.p.z), .8); else if (arms === 2) d.hands(k.s, k.s * .16, .42, .5, .8); else if (arms && k.s > 0) d.hands(1, .3 + .2 * Math.sin((t + d.seed) * 7), 1.05, .1, .9); else if (go) d.hands(k.s, k.s * (.29 - .06 * run), .0 + .24 * run + .1 * run * sw, .06 + .06 * run + (.16 + .2 * run) * w * sw, .75); else { const b = clamp(Math.hypot(d.acc?.x || 0, d.acc?.z || 0) * .05 + v.tilt * .5, 0, .3); d.hands(k.s, k.s * (.3 + b), .02 + b * .8, .07, .45); }
    }
  },

  // ---- Off the hook. Hold the grab button to keep hold of someone; let go of it and you let go of them ----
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
    const k = this.hook, p = d.p; this.tow = null; this.towLinks = []; this.hung = d; d.state = 'hung'; this.boardT = 0; this.lockT = this.t + .4; this.spent = true;
    this.links = [near(k, p.sL, d.dog ? .5 : .56), near(k, p.sR, d.dog ? .5 : .56), near(k, p.nk, .5), apart(k, p.hd, .26)]; this.emit('grab', d.f.c, 1);
  },
  intoRaft(d, r) { this.tow = null; this.towLinks = []; this.spent = true; const n = [0, 1, 2, 3, 4, 5].find(i => !this.people.some(o => o.raft === r && o.place6 === i)); if (n === undefined) { d.state = 'water'; return; } d.state = 'raft'; d.raft = r; d.place6 = n; d.raftT = 0; this.lockT = this.t + .4; this.emit('climb', d.f.c, 1); },
  freeStep(inp) {
    const s = this.swimmer, ready = this.t > (this.lockT || 0), hk = this.hookGap(), door = this.doorGap(s) < 3 && this.L < 5;
    if (this.tow) {
      const d = this.tow, r = this.rafts.find(r => d.f.c.distanceTo(r.pos) < 3.4);
      if (door && this.room) { this.tow = null; this.towLinks = []; this.spent = true; this.seat(d); this.emit('aboard', d.f.c, 1); } else if (inp.clip && ready && hk < 2.8 && !this.hung) this.hookOn(d); else if (!inp.hold) r ? this.intoRaft(d, r) : this.letGo(); return;
    }
    if (!ready || s.down > 0) return; if (inp.grab && door) { this.spent = true; return void this.climbOn(); } if (inp.clip) { if (this.clip()) this.spent = true; return; } if (!inp.hold || this.spent) return;
    let b = null, bd = s.g ? 1.75 : 2; for (const d of this.people) if (OUT[d.state]) { const n = d.f.c.distanceTo(s.f.c); if (n < bd) { bd = n; b = d; } }
    if (b) { if (this.grip < .08) { this.spent = true; this.emit('weak', s.f.c, 1); } else this.take(b); }
  },
  hungStep() {
    for (const s of this.towLinks) s.l += clamp((s.goal - s.l) * .08, -.03, .02);
    if (this.tow && this.tow.f.c.distanceTo(this.swimmer.f.c) > 3) { this.letGo(); this.spent = true; }
    const d = this.hung; if (!d) return; for (const s of this.links) if (s.goal) s.l += clamp((s.goal - s.l) * .08, -.03, .012);
    if (this.L <= LMIN + .15 && this.room) { this.boardT += DT; if (this.boardT > .35) { this.links = []; this.hung = null; this.seat(d); this.emit('aboard', d.f.c, 1); } } else this.boardT = 0;
  },

  // ---- The lighthouse rock: hover low over the pad and people get out one at a time ----
  unload(inp) {
    const b = this.base; if (!b) return; const h = this.heli, l = b.local(h.pos, l1); this.onPad = Math.abs(l.x) < 5.5 && Math.abs(l.z - b.pad) < 7 && l.y < (this.wx.base ? 7.6 : 6.6) && Math.hypot(h.v.x, h.v.z) < 4;
    if (this.onPad) { this.fuel = Math.min(this.fuelMax, this.fuel + 14 * DT); this.padT += DT; const d = this.people.find(d => d.state === 'aboard'); if (d && (this.padT > 1 || (inp.help && this.padT > .25))) { this.padT = 0; this.getOut(d); } } else this.padT = .6;
    for (const d of [this.carry, this.hung]) if (d && d.g === b && d.wet < .1) { if (d === this.carry) { this.carry = null; this.straps = null; } else this.hung = null; this.links = []; this.arrive(d); } // or lower them straight onto the deck
  },
  getOut(d) { d.state = 'leaving'; this.emit('climb', d.f.c, 1); this.glide(d, V(3.1, -1.5, .5), V(1, 0, 0), .65, () => { d.seat = null; d.p.hL.w = 1 / d.p.hL.m; d.p.hR.w = 1 / d.p.hR.m; this.arrive(d); }); },
  arrive(d) { d.state = 'safe'; d.ves = this.base; d.spot = V(0, 0, this.base.house.z1 + .5); d.safeT = 0; this.emit('safe', d.f.c, 1); },

  // ---- Containers in the sea: they float for a while, then go down ----
  drift(t) {
    for (const b of this.adrift) {
      if (b.gone) continue; const age = t - b.t0, full = clamp(1 - age / 55, 0, 1); for (const l of CPTS) { const p = b.point(l, l1), w = this.sea.at(p.x, p.z, t, W), sub = clamp((w.h - p.y) / 1.4 + .5, 0, 1); if (!sub) continue; const v = b.velAt(p, l2), c = b.m * .22 * sub; b.push((w.vx - v.x) * c, sub * b.m * G * (.1 + .16 * full) + (w.vy - v.y) * c, (w.vz - v.z) * c, p); if (w.vy - v.y > 4 && Math.random() < .3) this.emit('splash', { x: p.x, y: w.h, z: p.z }, 3.5); }
      b.f.y -= b.m * G; b.tq.addScaledVector(b.w, -b.m * .5); b.step(DT); b.qi.copy(b.q).conjugate(); if (b.pos.y < -30) b.gone = true;
      const h = this.heli; if (b.pos.distanceTo(h.pos) < 4.6) { h.v.y += .15; if (!this.over && t - (this.bumpT ?? -9) > .5) { this.damage(.04, 'hit'); this.bumpT = t; } }
    }
  },
  hitCrate(q, b) {
    const p = l1.set(q.x - b.pos.x, q.y - b.pos.y, q.z - b.pos.z).applyQuaternion(b.qi), r = q.r, x = BOX.x + r - Math.abs(p.x), y = BOX.y / 2 + r - Math.abs(p.y), z = BOX.z + r - Math.abs(p.z); if (x <= 0 || y <= 0 || z <= 0) return; const m = Math.min(x, y, z), n = l2.set(m === x ? Math.sign(p.x) : 0, m === y ? Math.sign(p.y) : 0, m === z ? Math.sign(p.z) : 0).applyQuaternion(b.q), d = Math.min(.03, m); q.x += n.x * d; q.y += n.y * d; q.z += n.z * d; ease_(q, n, d);
  },

  // ---- How people behave on a deck, in a raft, in hand or on the hook ----
  folk(d, t, to) {
    const sw = this.swimmer, f = d.f, wet = d.wet; if (this.fallen(d)) { if (d.state === 'deck' && wet > .35) d.state = 'water'; return; }
    if (d.state === 'raft') {
      const r = d.raft, a = d.place6 * 1.047, p = r.world(Math.cos(a) * 1.15, .3, Math.sin(a) * 1.15, l3).clone(), v = r.velAt(p, l4).clone(), k = d.raftT = Math.min(1, (d.raftT || 0) + DT); if (d.dog) d.orient(l5.copy(to).setY(.5).normalize(), V(0, -1, 0), 50, 10); else d.orient(UP, to, 60, 12); d.pose('sit', t);
      for (const q of [d.p.hL, d.p.hR]) { const m = 90 * k; q.ax += clamp((p.x - q.x) * 150 - (q.vx - v.x) * 17, -m, m); q.ay += clamp((p.y - q.y) * 150 - (q.vy - v.y) * 17, -60, m) + G * 2; q.az += clamp((p.z - q.z) * 150 - (q.vz - v.z) * 17, -m, m); } return;
    }
    if (d.state === 'hung') { d.orient(null, to, 12, 5); d.pose(d.dog ? 'sit' : 'hang', t, .9); return; }
    if (d.state === 'held') {
      const hold = { s: -d.side, p: d.side < 0 ? sw.p.aL : sw.p.aR }, r = sw.f.right, back = d.g && sw.pace > .8 ? .45 : 0, gx = sw.f.c.x + r.x * d.side * .85 - sw.f.fwd.x * back - f.c.x, gz = sw.f.c.z + r.z * d.side * .85 - sw.f.fwd.z * back - f.c.z;
      if (d.g && wet < .3) { const v = d.g.velAt(f.hip, l4), k = 5; let x = gx * k + sw.f.v.x - v.x, z = gz * k + sw.f.v.z - v.z; const n = Math.hypot(x, z), m = n > 6 ? 6 / n : n < .5 ? 0 : 1; const fw = n > 1 ? V(x / n, 0, z / n) : this.dir2.clone(); this.walk(d, x * m, z * m, fw); this.legs(d, t, 0, hold); }
      else { d.orient(d.dog ? l5.copy(to).setY(.22).normalize() : UP, d.dog ? V(0, -1, 0) : to, 24, 7); d.pose(d.dog ? 'paddle' : 'tread', t); const k = wet > .1 ? 1 : .3; for (const q of d.core) { q.ax += clamp((gx * 2 + sw.f.v.x - f.v.x) * 3, -8, 8) * k; q.az += clamp((gz * 2 + sw.f.v.z - f.v.z) * 3, -8, 8) * k; } } return;
    }
    // 'deck' or 'safe'
    if (d.state === 'safe') { d.safeT += DT; if (d.inside || (d.g === this.base && this.base.local(f.hip, l1).z < d.spot.z + 1) || d.safeT > 9) { d.inside = true; return; } } // through the door and out of the weather
    else if (wet > .35) { d.state = 'water'; return; } const g = d.g; if (!g) { if (d.airT > .15) d.pose(d.dog ? 'paddle' : 'tread', t); return; }
    if (g !== d.ves || !d.spot) { d.ves = g; d.spot = g.local(f.hip, V()); } const l = g.local(f.hip, l1).clone();
    if (g.T && l.z < g.house.z0 + 1 && f.hip.y - d.tall - this.sea.at(f.hip.x, f.hip.z, t, W).h < 1.6) d.flee = true; if (d.flee) d.spot.set((l.x < 0 ? -1 : 1) * 8.6, 0, g.house.z0 + 2.5); // makes for the stairs and the deckhouse as the water comes
    const goal = l5.copy(d.spot); if (g.T && Math.hypot(goal.x - l.x, goal.z - l.z) > 1.6) { if (!d.way || (d.wayT = (d.wayT || 0) - DT) < 0) { d.way = g.route(l, d.spot, d.way || V()); d.wayT = .35; } goal.copy(d.way); }
    const x = goal.x - l.x, z = goal.z - l.z, n = Math.hypot(x, z), top = d.state === 'safe' ? 2.6 : d.flee ? 3 : 2.2, v = n < .4 && goal.z === d.spot.z ? 0 : Math.min(top, n * 2), w = l3.set(n ? x / n * v : 0, 0, n ? z / n * v : 0).applyQuaternion(g.q).clone(); this.walk(d, w.x, w.z, v > .4 ? w.clone().setY(0).normalize() : to); this.legs(d, t, d.state === 'deck' && v < .4 ? 1 : 0);
  },
  ashore(d) { if (d.g && !d.g.raft && d.wet < .05 && d.g.tilt < .42) { d.dryT = (d.dryT || 0) + DT; if (d.dryT > .4) { d.dryT = 0; if (d.g === this.base) this.arrive(d); else { d.state = 'deck'; d.spot = null; } } } else d.dryT = 0; },

  // ---- Solid ships ----
  hitShip(v, q, rub, near) {
    l1.set(q.x, q.y, q.z).sub(v.sp).applyQuaternion(v.sqi); const deep = v.out(l1, q.r, l2, q.doll, near); if (deep <= 0) return; const c = v.hitBy, d = Math.min(.025, deep), nl = c && l2.x * c.vx + l2.y * c.vy + l2.z * c.vz; l2.applyQuaternion(v.sq); q.x += l2.x * d; q.y += l2.y * d; q.z += l2.z * d; ease_(q, l2, d); if (v.raft && q.doll) q.doll.hullT = this.t;
    if (nl > .9 && q.doll && q.m > 5) this.shove = [q.doll, l2.x * nl, l2.z * nl]; // hit by a sliding container
    if (!rub) return; const H = _.H, u = v.velAt(l3.set(q.x, q.y, q.z), l4), x = q.x - q.px - u.x * H, y = q.y - q.py - u.y * H, z = q.z - q.pz - u.z * H, n = x * l2.x + y * l2.y + z * l2.z; q.x -= (x - l2.x * n) * rub; q.y -= (y - l2.y * n) * rub; q.z -= (z - l2.z * n) * rub;
  },
  // The helicopter can land on a deck, or fly into what stands on it
  touchdown() {
    const h = this.heli, m = h.m; this.landed = false;
    for (const v of this.decks) {
      if (v.raft || v.gone || Math.abs(h.pos.x - v.pos.x) + Math.abs(h.pos.z - v.pos.z) > v.half * 1.5 + 14) continue;
      for (let i = 0; i < 4; i++) { const p = h.point(_.BELLY[i], l1), l = v.local(p, l2), f = v.floor(l.x, l.y + .9, l.z), d = f - l.y; if (f < -50 || d <= 0 || d > 1.8) continue; const r = h.velAt(p, l3).sub(v.velAt(p, l4)), n = v.n, rn = r.dot(n), F = Math.max(0, m / 4 * (d * 90 - rn * 13)); this.landed = true; if (rn < -3.4 && !this.over) this.damage((-rn - 3.4) * .012, 'hit'); r.addScaledVector(n, -rn).multiplyScalar(-m / 4 * 3); h.push(n.x * F + r.x, n.y * F + r.y, n.z * F + r.z, p); }
      const c = v.local(h.pos, l6), near = v.close(c, 12); for (const [x, y, z, R] of [[0, 0, -1.8, 2.3], [0, .6, 1.5, 2.2], [0, .9, 9, 1], [0, 3.6, 0, 4.6]]) { const l = v.local(h.point(l1.set(x, y, z), l1), l2); for (const b of near) { if (l.y - (y > 3 ? .4 : R * .8) > b.y1 || l.y < b.y0) continue; const dx = l.x - clamp(l.x, b.x0, b.x1), dz = l.z - clamp(l.z, b.z0, b.z1), e = Math.hypot(dx, dz); if (e >= R) continue; const n = (e > .01 ? l3.set(dx / e, 0, dz / e) : l3.set(0, 1, 0)).applyQuaternion(v.q), s = h.v.dot(n), d = Math.min(1, R - e); h.v.addScaledVector(n, Math.max(0, .6 + d - s) * .5); if (!this.over && this.t - (this.bumpT ?? -9) > .5) { this.damage(clamp(-s * .028 - .01, .015, .3), 'hit'); this.bumpT = this.t; } } }
    }
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { MISSIONS, OUT, Ship, Raft, ROOM, RAMP, BOX });
})();
