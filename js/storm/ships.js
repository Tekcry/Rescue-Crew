// Rescues, and everything you can stand on: the sinking tanker with her containers, the lighthouse rock and the life rafts.
// Adds to the physics in sim.js. No drawing in here.
(function () {
const { Sim, WEATHER, CAST, DT, LMIN, clamp, _ } = Rescue, { V, Q, G, UP, Rigid, stick, dist, ease_, HULL } = _;
const l1 = V(), l2 = V(), l3 = V(), l4 = V(), l5 = V(), l6 = V(), W = {}, LINES = [.5], LINEL = [.5, .2, .8, .35, .65], LINESILL = [2.0, -1.04, -.55] /* where the guide line goes out over the door sill, between the middle and the forward seat */, LINENEAR = 5 /* m from the sill to the hook: nearer than this the line is dropped from the door */, LINESKID = [2.32, -2.44, -.55] /* and where it bears on the outside of the skid step below */, X = V(1, 0, 0), Z = V(0, 0, 1), qa = Q(), qb = Q(), ease = (k, a, b) => { k = clamp((k - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };

const STILL = 1.9; // with the hook this close above a deck, in metres, the basket under it is sitting on the deck

// Where people are, in metres from their own boat: [across, along]
const P = (name, look, o = {}) => ({ name, look, warm: 1, jacket: look === 'dog' ? 'dog' : 'E', ...o }); /* jacket: the lifejacket each casualty wears, E (full), A (light), none or dog. From the cast list only, so both players agree. The picture draws from it; in the water none rides lower and gets cold faster (js/storm/sim.js) */
const FLEET = [P('Skipper', 'skipper', { hull: 0, flare: 1 }), P('Cook', 'cook', { hull: 1, flare: 1, pocket: .5 }), P('Engineer', 'engineer', { hull: 2, flare: 1 }), P('Biscuit', 'dog', { at: [9, -6], by: 0 }), P('Deckhand', 'deckhand', { at: [-10, 8], by: 1 }), P('Bosun', 'bosun', { at: [10, 9], by: 2 }), P('Cadet', 'cadet', { at: [-12, 7], by: 0 }), P('Stoker', 'stoker', { at: [9, 10], by: 1 }), P('Mate', 'mate', { at: [-9, -10], by: 2 })];
const MISSIONS = {
  // One capsized boat in a squall. In a storm there are two, and in a monster storm three, sinking one after another, with a raft each and a lighthouse to ferry people to.
  trawler: { name: 'Trawler', wrecks: [{ x: 0, z: 0, yaw: .7 }], cap: 5, by: {
    storm: { wrecks: [{ x: 0, z: 0, yaw: .7, life: .7 }, { x: -56, z: -30, yaw: 2.1, life: 1 }], rafts: [[13, 12], [-44, -16]], base: { x: 0, z: 105 }, people: { storm: 6 }, cast: FLEET.filter(c => (c.hull ?? c.by) < 2) },
    monster: { wrecks: [{ x: 0, z: 0, yaw: .7, life: .6 }, { x: -56, z: -30, yaw: 2.1, life: .85 }, { x: 54, z: -42, yaw: -.4, life: 1.1 }], rafts: [[13, 12], [-44, -16], [41, -30]], base: { x: 0, z: 105 }, people: { monster: 9 }, cast: FLEET } } },
  tanker: { name: 'Tanker', swell: 120, blow: 5.2, tanker: { x: 0, z: 0, yaw: 1.25 }, base: { x: 0, z: 135 }, cap: 6, time: { squall: 215, storm: 200, monster: 190 }, people: { squall: 10, storm: 12, monster: 14 },
    cast: [P('Captain', 'skipper', { deck: [1.5, 73] }), P('Cook', 'cook', { deck: [4, 18], flare: 1 }), P('Deckhand', 'deckhand', { deck: [-5, -45] }), P('Biscuit', 'dog', { deck: [3, 24] }), P('Engineer', 'engineer', { deck: [-12.8, 35] }), P('Bosun', 'bosun', { deck: [12.8, -30] }), P('Cadet', 'cadet', { deck: [4, -49] }), P('Stoker', 'stoker', { deck: [-4, 51] }), P('Mate', 'mate', { deck: [5, -14] }), P('Medic', 'medic', { deck: [-6, 21] }), P('Purser', 'purser', { deck: [7, 90.5] }), P('Oiler', 'oiler', { deck: [-6, 90] }), P('Painter', 'painter', { deck: [-4, -76] }), P('Welder', 'welder', { deck: [-5, -12] })] }
};
const OUT = { water: 1, hull: 1, deck: 1, raft: 1 }, BOTH = { [-1]: 1, 1: 1 }, STAND = { x: 0, z: 0 };
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });

// The tanker, 190 m long. Deck level is local y = 0, the bow is -Z. The control room sits on top of the deckhouse and has a door each side.
const HOUSE = { x: 13, z0: 62, z1: 86, h: 8, top: 16 }, ROOM = { x: 6.5, z0: 68, z1: 78, y: 8, top: 11.6, door: [69.6, 72.4] }, RAMP = { x0: 10, x1: 13, z0: 47, z1: 62 }, RAIL = { z: -76, n: 17, gap: 10 };
const WALLS = (h => [box(-13, 13, -1, h, 62, 86, { house: 1 }), box(-6.5, 6.5, h, h + 3.6, 68, 68.3), box(-6.5, 6.5, h, h + 3.6, 77.7, 78), box(-6.5, 6.5, h + 3.4, h + 3.6, 68, 78, { roof: 1 }),
  ...[-6.5, 6.2].flatMap(x => [box(x, x + .3, h, h + 3.6, 68, 69.6), box(x, x + .3, h, h + 3.6, 72.4, 78)]), box(-3.6, 3.6, h, h + 1.1, 68.5, 69.4), box(-5.6, -3, h, h + 1, 75, 77), box(3.6, 5.8, h, h + 1.8, 75.8, 77.2), box(1.2, 4.6, h, h + 6.5, 79.4, 82.6)])(8);
const BOX = { x: 1.45, y: 3, z: 3.6 }; // half width, height and half length of a container
const OPEN = [[-78, 0], [-46, 0], [-14, 0], [20, 0], [51, 0], [65, 8], [90.4, 0]]; // clear places to lower a rope to, along the ship, and how high they are

class Ship {
  constructor(o) {
    Object.assign(this, { half: 95, hw: 15, deep: 19, free: 10, taper: 34, house: HOUSE, ramp: RAMP, solid: WALLS, pipes: [1.1, -70, 38, .3], rails: true, T: 0, yaw: 0, cargo: [], jx: 0, jv: 0, quake: 0 }, o);
    this.pos = V(o.x, 0, o.z); this.home = V(o.x, 0, o.z); this.q = Q(); this.v = V(); this.w = V(); this.n = V(0, 1, 0); this.pp = V(); this.pq = Q(); this.sp = V(); this.sq = Q(); this.sqi = Q(); this.qi = Q(); this.k = 0; this.tilt = 0; this.h = null; this.a = this.b = 0; this.side = o.side || (Dice.roll() < .5 ? -1 : 1); this.broken = {};
    if (o.kind === 'tanker') { let i = 0; for (const [bay, z] of [-66, -58.2, -34, -26.2, -2, 5.8, 35].entries()) for (const x of [-9.3, -6.2, -3.1, 3.1, 6.2, 9.3]) for (let y = 0, n = bay === 6 || (i * 7 + bay) % 3 === 0 ? 1 : 2; y < n; y++) this.cargo.push(this.crate(i++, x, y * BOX.y, z, y)); }
  }
  // Each container is lashed down until the ship lies over far enough, then it slides. The top ones go first.
  crate(i, x, y, z, up) { const c = { i, x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, brk: .2 + (((i - up) * 37) % 100) / 100 * .72 - up * (.09 + (i * 13) % 7 * .012), loose: false, crate: 1, tx: 0, tz: 0 }; /* the one on top is held by less, so it always goes before the one it stands on */ this.bound(c); return c; }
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
    if (this.T && (this.steps = (this.steps || 0) + 1) % 24 === 1) this.chart(); this.pp.copy(this.pos); this.pq.copy(this.q); let hm = 0, sz = 0, sx = 0, zz = 0, xx = 0; const c = Math.cos(this.yaw), n = Math.sin(this.yaw), L = this.half * .75, B = this.hw * .6;
    for (let i = -2; i <= 2; i++) for (const j of [-1, 1]) { const z = i / 2 * L, x = j * B, h = sea.at(this.home.x + x * c + z * n, this.home.z - x * n + z * c, t, W, this).h; hm += h / 10; sz += z * h; zz += z * z; sx += x * h; xx += x * x; }
    const first = this.h === null; if (this.T && !still && s && s.sea) this.shudder(s, t); const e = first ? 1 : .05, k = this.k = this.T ? still ? .3 : t / this.T : 0; if (first) this.h = 0; this.h += (hm * (this.calm || .8) - this.h) * e; this.a += (sz / zz * .7 - this.a) * e; this.b += (sx / xx * .3 - this.b) * e;
    // Down by the bow and leaning to one side: slowly at first, then the stern lifts and she goes
    const u = clamp((k - .6) / .4, 0, 1), past = Math.max(0, k - 1) * this.T, dip = .012 + clamp(k / .6, 0, 1) * .085 + u * u * .3 + Math.min(.25, past * .012), drop = clamp(k / .6, 0, 1) * 2.4 + u * u * 20 + past * 1.1 + past * past * .06, list = this.side * (.03 + ease(k, .1, .75) * .16 + ease(k, .75, 1.1) * .12);
    this.pos.set(this.home.x + this.jx * c, this.h + this.free - drop, this.home.z - this.jx * n); this.gone = drop > this.half * 1.42; if (this.gone) this.pos.y = -120;
    this.q.setFromAxisAngle(UP, this.yaw).multiply(qa.setFromAxisAngle(X, -Math.atan(this.a) - dip)).multiply(qb.setFromAxisAngle(Z, Math.atan(this.b) - list + this.jx * .035));
    if (first) { this.pp.copy(this.pos); this.pq.copy(this.q); }
    this.v.copy(this.pos).sub(this.pp).divideScalar(DT); qa.copy(this.pq).conjugate().premultiply(this.q); if (qa.w < 0) qa.set(-qa.x, -qa.y, -qa.z, -qa.w); this.w.set(qa.x, qa.y, qa.z).multiplyScalar(2 / DT);
    this.done(); if (s && s.sea && !still) { if (this.kind === 'tanker') this.boarding(s, t); this.slide(s); }
  }
  // Something solid close by on the weather side breaks the force of it
  lee(x, y, z) { const s = this.weather; for (const l of [this.cargo, this.solid]) for (const b of l) if (!b.roof && b.y1 > y + 1 && b.y0 < y + 1 && z > b.z0 - .1 && z < b.z1 + .1) { const g = s < 0 ? x - b.x1 : b.x0 - x; if (g > -.4 && g < 4.5) return true; } return false; }
  // Bulkheads give way as she floods: the whole hull jolts sideways and rings for a moment, harder and more often the deeper she is
  shudder(s, t) { const k = this.k; if (this.jt === undefined) this.jt = 14 + Dice.roll() * 8; if (t > this.jt && k > .08 && k < 1.05) { const g = .35 + .65 * clamp(k * 1.15, 0, 1); this.jt = t + (15 - 9 * clamp(k, 0, 1)) * (.6 + Dice.roll() * .8); this.jv += (Dice.roll() < .5 ? -1 : 1) * g * .75; this.quake = Math.max(this.quake, g); s.emit('lurch', this.world(0, 0, (Dice.roll() - .5) * 60, l3), g); }
    this.jv += (-this.jx * 52 - this.jv * 2) * DT; this.jx += this.jv * DT; this.quake *= 1 - DT * .8; }
  done() { this.qi.copy(this.q).conjugate(); this.n.copy(UP).applyQuaternion(this.q); this.tilt = Math.acos(clamp(this.n.y, -1, 1)); }
  // Containers: boxes sliding on a tilted deck with friction, pushing and stacking on each other, and going over the side
  slide(s) {
    const g = l1.set(0, -G, 0).applyQuaternion(this.qi), l = this.cargo, gx = g.x, gy = g.y, gz = g.z;
    for (const c of l) {
      const px = c.px || 0, pz = c.pz || 0; if (!c.loose) { if (this.k > .12) c.brk -= (Math.abs(px) + Math.abs(pz)) * .006 * DT; if (this.k > c.brk || c.y > .1 && !l.some(b => b !== c && !b.loose && Math.abs(b.y1 - c.y) < .2 && Math.abs(b.x - c.x) < BOX.x && Math.abs(b.z - c.z) < BOX.z)) this.snap(s, c); else continue; } /* nothing stays lashed to a box that has gone from under it */ c.age += DT; c.vy += gy * DT; c.vx += px * DT; c.vz += pz * DT;
      if (c.rest) { const r = c.rest === true ? 0 : c.rest, ux = c.vx - (r ? r.vx : 0), uz = c.vz - (r ? r.vz : 0), sp = Math.hypot(ux, uz), mu = .075 * -gy * DT * Math.max(.25, 1 - c.age) * (1 - (c.lift || 0)), k = sp > mu ? 1 - mu / sp : 0; c.vx += gx * DT - ux * (1 - k) - ux * .55 * DT; c.vz += gz * DT - uz * (1 - k) - uz * .55 * DT; if (sp < .02 && Math.hypot(gx, gz) < .075 * -gy) { c.vx = r ? r.vx : 0; c.vz = r ? r.vz : 0; } }
      c.x += c.vx * DT; c.y += c.vy * DT; c.z += c.vz * DT; c.rest = null; c.yaw += (clamp((c.vx * Math.sin(c.i * 2.1)) * .05, -.16, .16) - c.yaw) * .02; c.tx += ((c.tip ? c.tip[0] : 0) - c.tx) * (c.tip ? .1 : .2); c.tz += ((c.tip ? c.tip[1] : 0) - c.tz) * (c.tip ? .1 : .2); c.tip = null; if (c.y < 0) { c.y = 0; c.vy = Math.max(0, c.vy); c.rest = true; } this.bound(c);
    }
    for (const a of l) if (a.loose) {
      for (const b of [...this.solid, ...l]) {
        if (b === a || b.roof || a.x0 >= b.x1 || a.x1 <= b.x0 || a.z0 >= b.z1 || a.z1 <= b.z0 || a.y0 >= b.y1 || a.y1 <= b.y0) continue;
        const ax = (a.x0 + a.x1) / 2, bx = (b.x0 + b.x1) / 2, az = (a.z0 + a.z1) / 2, bz = (b.z0 + b.z1) / 2, px = ax < bx ? a.x1 - b.x0 : b.x1 - a.x0, pz = az < bz ? a.z1 - b.z0 : b.z1 - a.z0, py = a.y0 > b.y0 ? b.y1 - a.y0 : a.y1 - b.y0;
        if (py < px && py < pz && a.y0 > b.y0) {
          // A box stands on another only while its middle is over it. Past that it leans out over the edge, the far end drops, and it slides off and falls
          const ex = b.crate ? BOX.x : (b.x1 - b.x0) / 2, ez = b.crate ? BOX.z : (b.z1 - b.z0) / 2, hx = Math.abs(ax - bx) - ex, hz = Math.abs(az - bz) - ez, over = Math.max(hx / BOX.x, hz / BOX.z);
          if (over <= 0) { a.y += py; if (a.vy < 0) a.vy = 0; a.rest = b.crate && b.loose ? b : a.rest || true; if (over > -.45) { const lean = (over + .45) * .2; a.tip = hx / BOX.x > hz / BOX.z ? [0, (ax < bx ? 1 : -1) * lean] : [(az < bz ? -1 : 1) * lean, 0]; } }
          else { const ox = hx / BOX.x > hz / BOX.z, dir = ox ? ax < bx ? -1 : 1 : az < bz ? -1 : 1, key = ox ? 'x' : 'z', k = clamp(1 - over * 1.6, 0, 1); a.y += py * k; if (a.vy < 0) a.vy *= 1 - k; a['v' + key] += dir * (2 + 5 * over) * DT; a.tip = ox ? [0, -dir * (.1 + over * .7)] : [dir * (.1 + over * .7), 0]; if (k > .5) a.rest = b.crate && b.loose ? b : a.rest || true; }
        } else if (py < .3 && a.y0 < b.y0) continue; // the one on top deals with itself
        else { const ox = px < pz, free = b.crate && b.loose, m = free ? .5 : 1, dir = ox ? ax < bx ? -1 : 1 : az < bz ? -1 : 1, p = Math.min(ox ? px : pz, .08), key = ox ? 'x' : 'z', vk = 'v' + key, rel = (a[vk] - (b.crate ? b[vk] : 0)) * dir; a[key] += dir * p * m; if (free) b[key] -= dir * p * .5; if (rel < 0) { if (rel < -.5) this.bang(s, a, -rel); if (b.crate && !b.loose && (b.push = (b.push || 0) - rel * DT) > 1.1 && this.k > .3) this.snap(s, b); a[vk] -= rel * dir * (free ? .6 : 1); if (free) b[vk] += rel * dir * .6; } if (free) this.bound(b); }
        this.bound(a);
      }
      const w = this.width(a.z); if (Math.abs(a.x) + BOX.x > w - .2) { const i = Math.floor((a.z - RAIL.z) / 8), k = (a.x < 0 ? -1 : 1) * (i + 1); if (this.rails && !this.broken[k] && i >= 0) { this.broken[k] = 1; this.bang(s, a, 2); } }
      const p = this.world(a.x, a.y + BOX.y * .5, a.z, l2), wet = s.sea.at(p.x, p.z, s.t, W, this).h - p.y; if (Math.abs(a.x) > w - .1 || a.z < -this.half + 3 || wet > 1.2) this.overboard(s, a);
    }
    if (l.some(c => c.off)) this.cargo = l.filter(c => !c.off); for (const c of this.cargo) if (!c.loose) { const p = this.world(c.x, c.y + 1.5, c.z, l2); if (s.sea.at(p.x, p.z, s.t, W).h - p.y > 2.5) { c.loose = true; c.age = 1; } }
  }
  snap(s, c) { c.loose = true; c.age = 0; const p = this.world(c.x, c.y + 1.5, c.z, l3); s.emit('snap', p, 1); }
  bang(s, c, v) { if (s.t - (this.bangT ?? -9) < .25) return; this.bangT = s.t; for (const d of s.dolls) if (d.g === this && d.sw) { const p = this.local(d.f.c, l4), n = Math.hypot(p.x - c.x, p.z - c.z), g = v * clamp(1 - n / 16, 0, 1) * .3; d.sw.vx += (d.f.c.x - this.pos.x > 0 ? 1 : -1) * g; d.sw.vz += Math.sin(s.t * 9) * g; } s.emit('bang', this.world(c.x, c.y + 1.5, c.z, l3), v); }
  overboard(s, c) {
    c.off = true; const p = this.world(c.x, c.y + BOX.y / 2, c.z, V()), b = new Rigid(5200, V(5200 * 4.9, 5200 * 5, 5200 * 1.45), p); b.q.copy(this.q).multiply(qa.setFromAxisAngle(UP, c.yaw)); if (c.tx || c.tz) b.q.multiply(qa.set(Math.sin(c.tx / 2), 0, Math.sin(c.tz / 2), 1).normalize()); this.velAt(p, b.v).add(l3.set(c.vx, c.vy, c.vz).applyQuaternion(this.q)); b.w.set(0, 0, -Math.sign(c.x) * .8).applyQuaternion(this.q); b.i = c.i; b.t0 = s.t; b.qi = Q(); s.adrift.push(b);
  }
  velAt(p, o) { const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z, w = this.w; return o.set(this.v.x + w.y * z - w.z * y, this.v.y + w.z * x - w.x * z, this.v.z + w.x * y - w.y * x); }
  local(p, o) { return o.set(p.x - this.pos.x, p.y - this.pos.y, p.z - this.pos.z).applyQuaternion(this.qi); }
  world(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.q).add(this.pos); }
  // Highest thing a helicopter near this point has to stay above
  top(p) { const l = p ? this.local(p, l5).z : 0; let t = -99; for (let i = -3; i <= 3; i++) { const z = clamp(l + i * 7, -this.half, this.half), h = z > this.house.z0 - 2 && z < this.house.z1 + 2 ? this.house.top || 13 : this.cargo.length ? 6 : 0; t = Math.max(t, this.world(0, h, z, l5).y); } return t; }
  sub(u) { this.sp.lerpVectors(this.pp, this.pos, u); this.sq.copy(this.pq).slerp(this.q, u); this.sqi.copy(this.sq).conjugate(); }
  // Solid things within reach of a local point
  close(p, r = 3) { const o = []; for (const l of [this.solid, this.cargo]) for (const b of l) if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r && p.y > b.y0 - r && p.y < b.y1 + r) o.push(b); return o; }
  railed(x, z) { const i = Math.floor((z - RAIL.z) / 8); return this.rails && i >= 0 && i < RAIL.n && i !== RAIL.gap && !this.broken[(x < 0 ? -1 : 1) * (i + 1)]; }
  // Which way out, and how far, for a ball inside the ship. this.hitBy is the container that did it, if any.
  out(p, r, n, body, near) {
    this.hitBy = null; const ax = Math.abs(p.x), sx = p.x < 0 ? -1 : 1; if (Math.abs(p.z) > this.half + r || p.y < -this.deep) return 0;
    for (const b of near) { if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const up = b.y1 + r - p.y, dn = b.y0 > 0 ? p.y - b.y0 + r : 99, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, m = Math.min(up, dn, a, c, d, e);
      if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); if (b.crate) this.hitBy = b; return m; }
    const O = this.house; if (body && this.ramp && p.y > O.h + .1 && p.y < O.h + 1.05 && p.z > O.z0 + .05 && p.z < O.z1) { if (ax < this.ramp.x0 - .1 && p.z < O.z0 + .3 + r) { n.set(0, 0, 1); return O.z0 + .3 + r - p.z; } if (ax < O.x - .1 && ax > O.x - .3 - r) { n.set(-sx, 0, 0); return ax - O.x + .3 + r; } } // rails round the top of the deckhouse
    const w = this.width(p.z); if (ax > w + r) return 0; if (body && p.y > .1 && p.y < 1.05 && ax < w - .1 && ax > w - .3 - r && this.railed(p.x, p.z)) { n.set(-sx, 0, 0); return ax - w + .3 + r; }
    const s = this.slope(p.x, p.z); if (s) { const R = this.ramp, a = ax - R.x0 + r, b = R.x1 + r - ax; if (p.y < s - .9 || s + r - p.y > Math.min(a, b)) { n.set(a < b ? -sx : sx, 0, 0); return Math.min(a, b); } } /* out by the shorter way, as for any box: a hand or a chest coming in over the ramp's edge goes back out sideways. It used to be lifted on to the ramp, a step at a time, and that threw people 14 m up */
    const f = this.pipes || s ? this.floor(p.x, p.y, p.z) : 0, up = (f < -50 ? 0 : f) + r - p.y; if (up <= 0) return 0;
    if (p.y > -1.1) { n.set(0, 1, 0); return up; } const sd = w + r - ax, end = this.half + r - Math.abs(p.z); if (end < sd) { n.set(0, 0, p.z < 0 ? -1 : 1); return end; } n.set(sx, 0, 0); return sd;
  }
  // Nearest clear spot for the rope to a local point, as another local point
  open(l, o) { let b = OPEN[0], bd = 1e9; for (const s of OPEN) { const d = Math.abs(l.z - s[0]) + (Math.abs((l.z > HOUSE.z0 - 2 && l.z < HOUSE.z1 ? HOUSE.h : 0) - s[1]) > 2 ? 9 : 0); if (d < bd) { bd = d; b = s; } } const half = b[1] ? 2 : 5; return o.set(clamp(l.x, -7, 7), b[1], clamp(l.z, b[0] - (b[0] > 88 ? 1 : half), b[0] + (b[0] > 88 ? 1 : half))); }
  covered(l) { return Math.abs(l.x) < ROOM.x + .8 && l.z > ROOM.z0 - .8 && l.z < ROOM.z1 + 4; }
  // Where the containers are in the way. Redrawn on the ship's own clock and never because somebody asked: only the host runs the AI, and its questions must not change what anyone else sees
  chart() {
    const S = 1.1, cx = Math.ceil(this.hw / S), nx = cx * 2 + 1, nz = Math.ceil(this.half * 2 / S), ix = x => clamp(Math.round(x / S) + cx, 0, nx - 1), iz = z => clamp(Math.round((z + this.half) / S), 0, nz - 1), X_ = i => (i - cx) * S, Z_ = j => j * S - this.half, M = this.map || (this.map = { lv: null, bl: new Uint8Array(nx * nz) });
    if (!M.lv) { M.lv = new Float32Array(nx * nz); M.st = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = X_(i), z = Z_(j), h = M.lv[j * nx + i] = this.level(x, z); M.st[j * nx + i] = Math.abs(x) > this.width(z) - .75 || this.solid.some(b => !b.roof && b.y1 > h + .5 && b.y0 < h + 1.5 && x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4) ? 1 : 0; } }
    M.bl.set(M.st); for (const c of this.cargo) if (c.y < 2) for (let j = iz(c.z0 - .5); j <= iz(c.z1 + .5); j++) for (let i = ix(c.x0 - .5); i <= ix(c.x1 + .5); i++) if (M.lv[j * nx + i] < 2) M.bl[j * nx + i] = 1; return M;
  }
  // Way round the containers: a flood fill over a grid of the deck. Gives the next local point to head for.
  route(a, b, o) {
    const S = 1.1, cx = Math.ceil(this.hw / S), nx = cx * 2 + 1, nz = Math.ceil(this.half * 2 / S), ix = x => clamp(Math.round(x / S) + cx, 0, nx - 1), iz = z => clamp(Math.round((z + this.half) / S), 0, nz - 1), X_ = i => (i - cx) * S, Z_ = j => j * S - this.half, M = this.map || this.chart();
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
// The upturned hull of a trawler, as something to stand on: a round back of wet steel, near level along the top and steeper to each side. Feet hold on it as they do on a deck, up to the slope where nobody's would
const KC = Math.cos(HULL.roll), KS = Math.sin(HULL.roll);
class Keel {
  constructor(b) { this.b = b; this.keel = true; this.kind = 'keel'; this.half = HULL.half; this.hw = HULL.beam; this.home = b.home; this.nn = V(); this.nq = Q(); }
  get gone() { return this.b.pos.y < -20; } get pos() { return this.b.pos; } get q() { return this.b.q; } get w() { return this.b.w; } get v() { return this.b.v; } get k() { return this.b.k; }
  get tilt() { const q = this.b.q; return Math.acos(clamp(1 - 2 * (q.x * q.x + q.z * q.z), -1, 1)); }
  local(p, o) { return o.set(p.x - this.b.pos.x, p.y - this.b.pos.y, p.z - this.b.pos.z).applyQuaternion(this.nq.copy(this.b.q).conjugate()); }
  world(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.b.q).add(this.b.pos); }
  velAt(p, o) { return this.b.velAt(p, o); }
  // Height of the steel over (x, z) in the hull's own frame, and which way it faces there
  skin(x, z) { const u = Math.abs(z) / HULL.half; if (u >= .97) return -99; const f = Math.sqrt(1 - u * u * u), a = 1 / (HULL.beam * HULL.beam * f * f), d = 1 / (HULL.deep * HULL.deep * f * f), m = KS * x + HULL.cy, A = KS * KS * a + KC * KC * d, B = 2 * (KC * x * KS * a - KC * m * d), C = KC * KC * x * x * a + m * m * d - 1, D = B * B - 4 * A * C; if (D <= 0) return -99;
    const y = (Math.sqrt(D) - B) / (2 * A), X = KC * x + KS * y, Y = KC * y - m, gx = X * KC * a - Y * KS * d, gy = X * KS * a + Y * KC * d, l = Math.hypot(gx, gy) || 1; this.nn.set(gx / l, gy / l, 0); return y; }
  norm(p, o) { const l = this.local(p, l5), x = l.x, z = l.z, y0 = this.skin(x, z); if (y0 < -50) return o.set(0, 1, 0).applyQuaternion(this.b.q); const sx = -this.nn.x / Math.max(.05, this.nn.y), ya = this.skin(x, z + .15), yb = this.skin(x, z - .15), sz = ya > -50 && yb > -50 ? (ya - yb) / .3 : 0; return o.set(-sx, 1, -sz).normalize().applyQuaternion(this.b.q); } /* which way the steel faces under a place, in the world, with the way the hull narrows toward its ends */
  off(l, o) { const u = Math.abs(l.z) / HULL.half; if (u >= .97) return 9; const f2 = 1 - u * u * u, X = KC * l.x + KS * l.y, Y = KC * l.y - KS * l.x - HULL.cy, qa = X / (HULL.beam * HULL.beam), qd = Y / (HULL.deep * HULL.deep), Q = X * qa + Y * qd, gx = 2 * (qa * KC - qd * KS) / f2, gy = 2 * (qa * KS + qd * KC) / f2, gz = Q * 3 * u * u * Math.sign(l.z) / (HULL.half * f2 * f2), g = Math.hypot(gx, gy, gz) || 1; if (o) o.set(gx / g, gy / g, gz / g); return (Q / f2 - 1) / g; } /* how far a place in the hull's own frame is off the steel (negative: inside it), and which way the steel faces there, whichever side of the hull it is on and however near the ends */
  finOver(p, c, a) { const l = this.local(p, l5); if (l.x < 2.3 || l.x > 3.7 || l.z < -4.75 || l.z > 5.8) return; if (l6.copy(c).applyQuaternion(this.nq.copy(this.b.q).conjugate()).x < .2) return; c.set(.91, .41, 0).applyQuaternion(this.b.q); a.set(-.41, .91, 0).applyQuaternion(this.b.q); } /* a boot stood just above the bilge keel with its toes pointing down the steel: the fin lies out over the plate, not down into it */
  floor(x, y, z) { const h = this.skin(x, z); return h < -50 || this.nn.y < .62 ? -99 : h; }
  level(x, z) { return this.skin(x, z); }
  facet(p) { const l = this.local(p, l5); return this.skin(l.x, l.z) < -50 ? this.nn.copy(UP) : this.nn.applyQuaternion(this.b.q); }
  // The keel bar itself, to kneel over and hang on to
  bar(z) { const u = Math.min(.97, Math.abs(z) / HULL.half), y = HULL.cy - HULL.deep * Math.sqrt(1 - u * u * u) - .08; return V(-KS * y, KC * y, z); }
}
class Raft extends Rigid {
  constructor(x, z) { super(420, V(420, 700, 420), V(x, 0, z)); this.raft = true; this.half = 3; this.home = V(x, 0, z); this.n = V(0, 1, 0); this.qi = Q(); this.pp = V(); this.pq = Q(); this.sp = V(); this.sq = Q(); this.sqi = Q(); this.tilt = 0; this.k = 0; }
  floor(x, y, z) { return this.puff < 1 ? -99 : Math.hypot(x, z) < RAFT ? .12 : -99; }
  close() { return []; }
  move(t, sea, still, s) {
    this.pp.copy(this.pos); this.pq.copy(this.q); const n = s.people.filter(d => d.raft === this).length, m = this.m;
    for (const l of RPTS) { const p = this.point(l, l1), w = sea.at(p.x, p.z, t, W), b = clamp((w.h - p.y) / .5 + .5, 0, 1); if (!b) continue; const v = this.velAt(p, l2), c = m * .9 * b; this.push((w.vx - v.x) * c * .5, b * m * G * .36 + (w.vy - v.y) * c, (w.vz - v.z) * c * .5, p); }
    this.f.y -= (m + n * 20) * G; this.f.x -= (this.pos.x - this.home.x) * 45; this.f.z -= (this.pos.z - this.home.z) * 45; this.tq.addScaledVector(this.w, -260); this.step(DT); this.done();
  }
  out(p, r, n) { if (this.puff < 1) return 0; const d = Math.hypot(p.x, p.z); if (d > RAFT + r || p.y > .3 + r || p.y < -.6) return 0; const tube = d > RAFT - .45, up = (tube ? .3 : .12) + r - p.y; if (up <= 0) return 0; if (p.y > -.12 || !tube) { n.set(0, 1, 0); return up; } n.set(p.x / d, 0, p.z / d); return RAFT + r - d; }
}
for (const k of ['done', 'local', 'world', 'sub']) Raft.prototype[k] = Ship.prototype[k];
const CPTS = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CPTS.push(V(x * BOX.x, y * BOX.y / 2, z * BOX.z));

const near = (a, b, g, c = 0) => ({ ...stick(a, b, Math.max(g, dist(a, b)), 1, c), goal: g }), apart = (a, b, g) => ({ ...stick(a, b, Math.min(g, dist(a, b)), 2, 6e-6), goal: g });
const extra = {
  setup(o) {
    const M = this.M, w = this.weather; this.decks = []; this.adrift = []; this.latched = false; this.hung = null; this.hung2 = null; this.links2 = []; this.basket = false; this.padT = 0; this.onPad = false; this.cap = M.cap;
    if (M.tanker) this.decks.push(this.tanker = new Ship({ kind: 'tanker', ...M.tanker, T: M.time[w] }));
    if (M.town) { this.town = new Rescue.Town(this); this.decks.push(...this.town.decks); }
    if (M.base) this.decks.push(this.base = M.base.hill ? new Rescue.Hill({ ...M.base, yaw: Math.PI, free: 7.6 }) : M.base.tender ? new Rescue.Tender({ ...M.base, free: this.wx.base ? 8 : 5.5 }) : new Rock({ ...M.base, yaw: Math.PI, free: this.wx.base ? 11 : 6.5 }));
    if (M.rig) { this.tank = 1; this.jet = []; this.scrap = []; this.scorch = { squall: .8, storm: 1, monster: 1.2 }[w]; this.rig = new Rescue.Rig(this); this.decks.push(...this.rig.mods, ...this.rig.fall.parts); }
    if (M.wharf && this.ribSetup && o.boat) this.ribSetup(); /* o.boat: with the rescue boat, which is put away for now */
    this.rafts = (M.rafts || []).map(([x, z]) => new Raft(x, z)); this.decks.push(...this.rafts);
    for (const d of this.decks) { d.pos.y = d.raft ? this.sea.at(d.pos.x, d.pos.z, 0, W).h + .2 : 0; d.move(0, this.sea, o.demo, { people: [] }); }
  },
  // Someone caught in netting, or shut in a car: nobody can take hold of them until the rescuer's knife or its window punch has done its work
  snagNear() { const s = this.swimmer; let b = null, bd = 1e9; for (const d of this.people) if (d.snag && d.snag.left > 0 && OUT[d.state]) { const n = d.f.c.distanceTo(s.f.c); if (n < bd && n < (d.snag.reach || 2.4)) { bd = n; b = d; } } return b; },
  snagStep(inp) {
    const s = this.swimmer, o = s.own, on = inp.clipHold || inp.clip; if (o.snagHeld) { if (!on) o.snagHeld = false; return on; } /* the button stays the knife's until it is let go */
    if (!on || s.mode !== 'off' && s.mode !== 'free' || o.fade !== null || this.carry || this.tow) return false; const d = this.snagNear(); if (!d) return false;
    const g = d.snag, k = g.kind, net = k === 'net', n0 = g.left * 2.5 | 0;
    if (k === 'hull') { if (this.grip < .06 || s.f.c.y > d.f.c.y + 3.6) return false; /* from the water alongside, or off the hull itself */ /* down under the gunwale on one breath: the body is pulled in and under, and the breath does not last */ this.grip = Math.max(0, this.grip - DT * .085); g.held = this.t; for (const q of s.all) { const x = d.f.c.x - q.x, z = d.f.c.z - q.z, n = Math.hypot(x, z) || 1; q.ax += x / n * 9; q.az += z / n * 9; q.ay -= 7; } if (g.left >= g.all) this.emit('plunge', s.f.c, .6); }
    g.left -= DT; if ((g.left * 2.5 | 0) !== n0 || g.left + DT >= g.all) { if (k !== 'hull') this.emit({ net: 'saw', glass: 'knock', door: 'pry', roof: 'chop' }[k], d.f.c, 1); }
    if (g.left <= 0) { o.snagHeld = true; const at = s.f.c; for (const p of this.people) if (p.snag === g) { p.freedT = this.t; if (k === 'roof') continue; /* free to climb up through the gap and out onto the slates. Nobody can take hold of them until they have */ p.snag = null;
        if (net) { p.roam = 1e9; p.home = this.site; }
        if (k === 'hull') { p.state = 'water'; p.wait = null; p.roam = 1e9; p.home = this.site; p.place(V(at.x + s.f.right.x * .5, at.y - .2, at.z + s.f.right.z * .5), V(0, 1, 0), s.f.fwd); } } /* brought out from under, and up beside whoever went in for them */
      this.emit({ net: 'cutfree', glass: 'glass', door: 'forced', roof: 'through', hull: 'surface' }[k], d.f.c, 1); }
    return true;
  },
  // Not everyone is waiting where they can be picked straight up. Which of them are in worse trouble changes from one rescue to the next
  plights() {
    const hard = this.weather === 'squall' ? 0 : this.weather === 'storm' ? 1 : 2, F = V(0, 0, -1);
    let nets = [1, 2, 2][hard];
    if (this.town) for (const s of this.swimmers) s.axe = true; /* the aircraft's crash axe goes down with whoever is going onto a roof */
    for (const d of this.people) { const c = d.cast;
      if (c.pocket && d.state === 'hull' && d.boat && !this.rig && !this.town && Dice.roll() < c.pocket) { const t = [4, 4.5, 5][hard]; { const top = d.boat.point(V(.3, 0, -1.2), V()); d.anchor = V(.3, this.sea.at(top.x, top.z, 0, W).h - .3 - top.y, -1.2); } /* head and shoulders in the air that is left, at the level of the sea outside */ d.wait = 'sit'; d.snag = { kind: 'hull', left: t, all: t, air: [170, 135, 105][hard], hid: true, reach: 6.2 }; d.place(d.boat.point(d.anchor, V()), F); } // under the upturned hull, in the air that went over with it
      if (c.attic && this.town && d.state === 'deck' && d.ves && d.ves.kind === 'roof') { const lead = typeof c.attic === 'string' ? this.people.find(p => p.name === c.attic) : null; if (lead ? lead.snag && lead.snag.kind === 'roof' : Dice.roll() < c.attic) { // never got all the way out onto the roof
          // they got their heads and shoulders out through a gap in the slates and are jammed in it, waving, with the water coming up the stairs behind them
          const t = [4.5, 5.5, 6.5][hard], v = d.ves, [, x0, z0] = lead ? lead.cast.roof : c.roof, z = z0 + (lead ? -.62 : 0), y = v.level(x0), g = lead ? lead.snag : { kind: 'roof', left: t, all: t, air: 25, hid: true, reach: 3.2, ves: v, x: x0, z: z0, at: v.world(x0, y, z0, V()) }, at = v.world(x0, y - (d.dog ? .12 : .02), z, V()); d.boat = this.town.perch([at.x, at.y, at.z]); d.home = d.boat.home; d.anchor = V(); d.state = 'hull'; d.ves = null; d.spot = null; d.wait = 'jam'; d.snag = g; d.gapAt = [x0, z]; d.place(V(at.x, at.y + .1, at.z), F); } }
      if (c.cab && this.rig && d.state === 'deck' && !d.ves.gone && Dice.roll() < c.cab) { // up in the crane's cab when it started, and the gate of the access cage has jammed
        const m = d.ves, L = [4.95, 17, -2.2], at = m.world(L[0], L[1], L[2], V()), out = m.world(L[0] + 1, L[1], L[2], V()).sub(at).normalize(), t = [3, 3.5, 4][hard]; d.boat = { home: V(at.x, 0, at.z), pos: at, k: 0, perch: true, mod: m, cage: true, out, point: (a, o) => o.copy(m.world(L[0], L[1], L[2], at)), velAt: (p, o) => m.velAt ? m.velAt(p, o) : o.set(0, 0, 0) }; d.home = d.boat.home; d.anchor = V(); d.state = 'hull'; d.ves = null; d.spot = null; d.wait = 'stand'; d.snag = { kind: 'door', left: t, all: t, reach: 2.7 }; d.place(V(at.x, at.y + .85 * d.S, at.z), out); }
      if (this.M.name === 'Trawler' && c.at && !d.dog && d.state === 'water' && nets > 0 && Dice.roll() < .4) { nets--; d.snag = { kind: 'net', left: [3, 4, 5][hard], all: [3, 4, 5][hard] }; d.home = V(d.f.c.x, 0, d.f.c.z); d.roam = 1.6; } // the trawl is round them and still made fast to the wreck
      if (c.car && this.town && Dice.roll() < c.car[3]) { // still in the car, and the doors will not open against the water
        const T = [300, 260, 220][hard], cx = c.car[0], cz = c.car[1]; d.boat = { home: V(cx, 0, cz), pos: V(cx, .3, cz), k: 1, perch: true, point: (a, o) => o.set(cx, this.town.level(this.t) - .05 - .9 * Math.min(1.5, this.t / T), cz), velAt: (p, o) => o.set(0, 0, 0) }; /* afloat for now, wedged against a lamp post, and going down */ d.home = d.boat.home; d.anchor = V(); d.state = 'hull'; d.ves = null; d.spot = null; d.wait = 'sit'; d.car = c.car; const air = [34, 28, 24][hard]; d.snag = { kind: 'glass', left: 1.2, all: 1.2, air }; d.place(d.boat.point(d.anchor, V()).add(V(0, .25, 0)), V(Math.sin(c.car[2]), 0, Math.cos(c.car[2]))); }
      if (c.slip && this.town && Dice.roll() < c.slip[2]) { // slipped down out of the tree: both arms round the trunk at the water line, and the current pulling
        d.boat = this.town.perch([c.slip[0], .15, c.slip[1]]); d.boat.afloat = true; d.home = d.boat.home; d.anchor = V(); d.state = 'hull'; d.wait = 'hug'; d.hang = [260, 200, 150][hard]; d.place(d.boat.point(d.anchor, V()).add(V(0, -.7, -.35)), V(0, 0, 1)); }
      if (c.dangle && this.rig && d.state === 'deck' && Dice.roll() < c.dangle) { // over the side of the deck and hanging from its edge
        const m = d.ves, x = d.spot.x, z = d.spot.z, side = x < 0 ? -1 : 1, at = m.world(side * (m.hw + .42), m.level(side * m.hw, z) + .02, z, V()), along = m.world(side * (m.hw + .42), m.level(side * m.hw, z) + .02, z + 1, V()).sub(at).normalize(); let clear = at.y - this.sea.at(at.x, at.z, 0, W).h > 5;
        for (const v of this.decks) { if (v === m || !v.local || !v.floor) continue; const l = v.local(l1.copy(at).setY(at.y - 1), l2), f = v.floor(l.x, l.y, l.z); if (f > -50 && v.world(l.x, f, l.z, l3).y > at.y - 7) clear = false; } if (!clear) continue;
        d.boat = { home: V(at.x, 0, at.z), pos: at, k: 0, perch: true, mod: m, along, side, point: (a, o) => o.copy(m.world(side * (m.hw + .42), m.level(side * m.hw, z) + .02, z, at)), velAt: (p, o) => m.velAt ? m.velAt(p, o) : o.set(0, 0, 0) }; /* it goes where the deck goes */ d.home = d.boat.home; d.anchor = V(); d.state = 'hull'; d.ves = null; d.spot = null; d.wait = 'dangle'; d.hang = [240, 200, 160][hard]; d.place(V(at.x + side * .05, at.y - 1.05 * d.S, at.z), V(-side, 0, 0)); }
    }
    // Badly hurt and flat on the deck. They cannot walk, one rescuer alone can only drag them, and a strop has to go on slowly. The basket is the quick way up
    if (this.tanker || this.rig) { let n = [1, 2, 2][hard]; for (const d of this.people) if (n > 0 && !d.dog && d.state === 'deck' && !d.snag && !d.cast.flare && Dice.roll() < .22) { n--; d.hurt = true; d.down = .5; } }
  },
  // Stand someone on a deck, at a spot given in the ship's own metres
  stand(d, ves, x, z) { const y = ves.level(x, z) + d.tall; d.place(ves.world(x, y, z, V()), d.dog ? V(0, -1, 0) : V(0, 0, 1), d.dog ? V(0, 0, 1) : UP); d.state = 'deck'; d.spot = V(x, 0, z); d.ves = ves; },
  get room() { return this.people.filter(d => d.state === 'aboard' || d.state === 'boarding').length < this.cap; },
  get aboard() { return this.people.filter(d => d.state === 'aboard').length; },
  // The cabin is rated for so many. It will take two more, and flies the worse for each of them: heavy is how many over it is
  get space() { return this.people.filter(d => d.state === 'aboard' || d.state === 'boarding').length < (this.cap < 90 ? this.C.seats.length : 1e9); }, /* no rule stops anyone being brought in over the rated load: the only limit is the places there are in the cabin, and what the weight does to the flying */
  get heavy() { return this.cap < 90 && this.downT === null ? Math.max(0, this.people.filter(d => d.state === 'aboard' || d.state === 'boarding').length - this.cap) : 0; },
  get outside() { return this.people.filter(d => OUT[d.state] || d.state === 'carried' || d.state === 'held' || d.state === 'hung').length; },

  // ---- Feet: what is under a body, and the legs that hold it up ----
  footing(d) {
    const h = d.f.hip, was = d.g0, air = d.airT || 0; d.g = null; d.planted = false; if (d.haul && d.haul.slow) { d.g0 = null; d.airT = 0; return null; } /* pulling themselves up over an edge: the arms have them, and their feet find the roof when they are on it. Standing up half way over threw them back off */ for (const v of this.decks) { if (v.gone || Math.abs(h.x - v.pos.x) + Math.abs(h.z - v.pos.z) > (v.span ? v.span * 1.1 : v.half * 1.5) + 2 || v.rig && Math.abs(h.y - v.pos.y) > v.tall + 3) continue; const l = v.local(h, l1); let f = v.floor(l.x, l.y, l.z); if (v.ramp && f > 0 && l.y - f < d.tall * .28 && v.slope(l.x, l.z) === f) f = v.floor(l.x, f - 1, l.z); /* beside the ramp, not on it: nobody steps up a wall as high as their hip */ if (f < -50) continue; const gap = l.y - f; if (gap > -.4 && gap < d.tall + .4 && !(d.g && d.g.rig && gap > d.gap)) { d.g = v; d.gap = gap; d.airT = 0; } }
    if (!d.g && this.boats && this.boats.length && (d.own || d.state === 'held' || d.state === 'carried')) for (const b of this.boats) { if (Math.abs(h.x - b.pos.x) + Math.abs(h.z - b.pos.z) > 19) continue; const v = b.keel || (b.keel = new Keel(b)); if (v.gone) continue; const l = v.local(h, l1), f = v.floor(l.x, l.y, l.z), gap = l.y - f; if (f > -50 && gap > -.4 && gap < d.tall + .4) { d.g = v; d.gap = gap; d.airT = 0; } }
    if (!d.g) d.airT = (d.airT || 0) + DT; else if (!was) { const v = d.g.velAt(h, l2), hit = v.y - d.f.v.y; if (this.comeDown) this.comeDown(d, hit, air > .6 || d.wet > .15 ? 1 : 0); else if (hit > 7.5 && d.state !== 'safe') this.knock(d, null, .7); /* the fire station borrows these legs and has its own rules for a fall */ if (d.wv) d.wv.set(d.f.v.x - v.x, 0, d.f.v.z - v.z).clampLength(0, 5); d.step = null; } d.g0 = d.g; return d.g;
  },
  // Knocked off their feet: the muscles let go, and it takes a moment to get up again
  // A fall is paid for by how fast it ends and on what. On steel or a roof: from about 4 m it puts you on the floor, from 6 m it injures, from 10 m it kills. Water gives: about 20 m to be hurt and 45 m to be killed, and a clean dive is good for more again. The air slows a body, so these are speeds, not heights.
  // Crew and survivors alike, whoever let go of them and why. soft: 1 on a deck, 1.8 into water, 2.3 for a clean dive; 0 for a stumble that was never a fall
  comeDown(d, hit, soft) {
    if (hit < 7.5 || d.p.hL.w === 0 || (d.own ? d.mode !== 'free' && d.mode !== 'off' : !(d.state === 'water' || d.state === 'hull' || d.state === 'deck' || d.state === 'held' || d.state === 'carried' || d.state === 'hung'))) return 0; /* only somebody who is out there: not aboard, ashore, in a raft or already gone */ const k = soft ? hit / soft : Math.min(hit, 8);
    if (k < 7.5) return 0; if (k < 8.6) { this.knock(d, null, .7); return 1; } this.emit('thud', d.f.c, k / 10); if (k >= 10.6) { this.fellDead = (this.fellDead || 0) + 1; if (d.own) this.die(d); else this.slay(d); return 3; }
    this.knock(d, null, 3); if (d.down > 0) d.down = Math.max(d.down, 3); if (d.own) d.own.grip = Math.max(0, d.own.grip - .5); else { if (!d.dog) d.hurt = true; d.warm = Math.max(.05, d.warm - .25); } return 2;
  },
  // A survivor killed outright: whoever had hold of them has a body in their hands, and it is nobody's work any more
  slay(d) { if (d.own || d.state === 'lost' || d.state === 'safe') return; if (this.carry === d) this.drop('slip'); if (this.hung === d) { this.hung = null; this.links = []; } if (this.hung2 === d) { this.hung2 = null; this.links2 = []; } for (const m of this.swimmers) this.as(m, () => { if (this.tows.includes(d)) { this.loosen(d); this.freed(d); } }); d.snag = null; d.tail = null; d.state = 'lost'; d.corpse = true; this.emit('lost', d.f.c, 1); },
  knock(d, v, T = 1.1) { if ((d.down || 0) > 0 || (d.rise ?? 1) < .5 || d.p.hL.w === 0) return; d.down = T; d.rise = 0; d.step = null; if (v) for (const q of d.all) { q.vx += v.x; q.vy += v.y; q.vz += v.z; } if (d.own) this.as(d, () => { this.grip = Math.max(0, this.grip - .06); this.letGo(); }); for (const m of this.swimmers) this.as(m, () => { if (this.tows.includes(d)) { this.loosen(d); this.freed(d); } }); this.emit('knock', d.f.c, 1); },
  fallen(d) { if (d.hurt && d.g && d.wet < .3 && d.state !== 'hung' && !(d.down > .5)) d.down = .5; /* they are not getting up */ if (!(d.down > 0)) return false; d.down -= d.g && d.g.tilt > .5 ? DT * .4 : DT; d.pace = 0; if (d.wv) d.wv.set(0, 0, 0); return true; },
  // Walk or run over a moving deck. vx, vz is the wanted speed over the deck. The body has weight: it takes time to get going,
  // leans into it, and leans back to stop. The hips ride as high as the planted leg allows, so legs are straight under the body and only bend to step.
  // Balance: a lurching, tilting deck swings the upper body like a pole on a moving hand. The feet chase it, and past a point the runner stumbles or falls.
  walk(d, vx, vz, fwd, grip) {
    if (d.shx || d.shz) { vx += clamp(d.shx * 1.6, -4, 4); vz += clamp(d.shz * 1.6, -4, 4); const k = 1 - DT * 4; d.shx = Math.abs(d.shx) < .005 ? 0 : d.shx * k; d.shz = Math.abs(d.shz) < .005 ? 0 : d.shz * k; } // shoved by water
    const v = d.g, n = v.keel ? v.facet(d.f.hip) : v.n, f = d.f, S = d.S, dv = v.velAt(f.hip, l2), wv = d.wv || (d.wv = V()), ac = d.acc || (d.acc = V()), sw = d.sw || (d.sw = { x: 0, z: 0, vx: 0, vz: 0, ax: 0, az: 0, px: dv.x, pz: dv.z, py: dv.y, on: v, u: 0, side: 1 }), hold = d.brace ? .22 : 1; d.rise = Math.min(1, (d.rise ?? 1) + DT / .75); const up = d.rise * d.rise * (3 - 2 * d.rise);
    if (sw.on !== v) { sw.on = v; sw.px = dv.x; sw.py = dv.y; sw.pz = dv.z; }
    if (v.keel && !d.brace && d.rise >= 1 && d.p.kL.sub + d.p.kR.sub > 1.1) { const w = this.sea.at(f.hip.x, f.hip.z, this.t, W), x = w.vx - dv.x, z = w.vz - dv.z, l = Math.hypot(x, z); if (l > 2.4) return this.knock(d, l5.set(x * .35, 0, z * .35), .6); } /* a sea over the hull, knee deep: it takes the legs from anyone not holding on */
    const jx = clamp((dv.x - sw.px) / DT, -14, 14), jy = clamp((dv.y - sw.py) / DT, -9, 9), jz = clamp((dv.z - sw.pz) / DT, -14, 14); sw.px = dv.x; sw.py = dv.y; sw.pz = dv.z; sw.ax += (jx - sw.ax) * .3; sw.az += (jz - sw.az) * .3;
    const sx = G * n.x * n.y, sz = G * n.z * n.y, slope = Math.hypot(sx, sz), pace = Math.min(1, (d.pace || 0) / 3), rough = clamp(slope / 3.6 + Math.hypot(sw.ax, sw.az) / 5 + Math.abs(jy) / 26 + (v.quake || 0) * .7, 0, 1.6); sw.u += (rough - sw.u) * (rough > sw.u ? .12 : .02);
    const U = sw.u * hold, T = this.t + d.seed * 7, w = .55 + pace * .75, nx = Math.sin(T * 5.3) + Math.sin(T * 3.1 + 2) * .8, nz = Math.sin(T * 4.7 + 1) + Math.sin(T * 2.7 + 4) * .8;
    if (!d.dog) { sw.vx += ((sx * .12 - sw.ax * .8) * w * hold + nx * U * 1.45 * w - sw.x * 26 - sw.vx * 2.8) * DT; sw.vz += ((sz * .12 - sw.az * .8) * w * hold + nz * U * 1.45 * w - sw.z * 26 - sw.vz * 2.8) * DT; sw.x += sw.vx * DT; sw.z += sw.vz * DT; }
    const off = Math.hypot(sw.x, sw.z), lost = off / (d.own ? 1 : 1.35); if (lost > .34 && !d.brace && d.rise >= 1) { const k = .9 / off; sw.x *= .5; sw.z *= .5; sw.vx *= .3; sw.vz *= .3; if (d.pace > 1.35 || lost > .46) return this.knock(d, l5.set(sw.x * k * 2, 0, sw.z * k * 2), .5); d.rise = .62; wv.multiplyScalar(.5); } // on their hands and knees, or caught just in time
    const still = (!!v.keel || !!d.own && v.tilt < .12) && Math.hypot(vx, vz) < .1, creep = v.keel ? clamp((slope - 3.6) / 1.4, 0, 1) : 1; if (still) { const l = v.local(f.hip, l5); if (!d.stood || d.stoodOn !== v || Math.hypot(l.x - d.stood.x, l.z - d.stood.z) > .8) { d.stood = l.clone(); d.stoodOn = v; } l6.set(d.stood.x - l.x, 0, d.stood.z - l.z).applyQuaternion(v.q); vx = clamp(l6.x * 1.6, -.6, .6); vz = clamp(l6.z * 1.6, -.6, .6); } else d.stood = null; /* on a round hull, and for a rescuer standing on a level deck in the wind, feet that are pushed off their mark step back to it */
    { const chase = 2.4 + 3 * U; let x = (vx + sw.x * chase + sx * .1 * hold * creep) * up - wv.x, z = (vz + sw.z * chase + sz * .1 * hold * creep) * up - wv.z; const want = Math.hypot(vx, vz), l = Math.hypot(x, z), m = (want > .2 ? 17 : 24) * (1 - .45 * Math.min(1, U)) * DT, k = l > m ? m / l : 1; x *= k; z *= k; wv.x += x; wv.z += z; ac.x += (x / DT - ac.x) * .12; ac.z += (z / DT - ac.z) * .12; }
    const want = Math.hypot(wv.x, wv.z); d.pace = Math.hypot(f.v.x - dv.x, f.v.z - dv.z); const run = clamp((d.pace - 1.8) / 3, 0, 1);
    // The body rises over each planted foot at a walk, and drops into each landing at a run. Floors with steps are smoothed, so stairs do not jolt.
    const up0 = v.local(f.hip, l5).y - d.gap; if (d.gsOn !== v || Math.abs(up0 - (d.gs ?? up0)) > .6) { d.gsOn = v; d.gs = up0; } d.gs += (up0 - d.gs) * .22; let bob = 0, bv = 0, ba = 0;
    if (!d.dog && d.pace > .35 && d.stride) { const { cyc, duty } = d.stride, w = 4 * Math.PI * cyc, a = 4 * Math.PI * ((d.ph || 0) - duty / 2), A = d.S * (.016 * Math.min(1, d.pace) * (1 - run) - .032 * run); bob = A * Math.cos(a); bv = -A * w * Math.sin(a); ba = -A * w * w * Math.cos(a); }
    const tall = (d.dog ? d.tall : d.tall * (1.02 - .014 * Math.min(1, d.pace) - .055 * run) - Math.min(.09, U * .05)) * (.3 + .7 * up) + bob * up, e = tall - d.gap - (up0 - d.gs), rn = (f.v.x - dv.x) * n.x + (f.v.y - dv.y) * n.y + (f.v.z - dv.z) * n.z - bv * up;
    const lift = e < -.22 ? 0 : clamp(e * 210 - rn * 24 + ba * up, -9.5, 34) + G * n.y; if (!lift) return; const max = (grip ?? (slope < 4 ? 20 - 7 * Math.min(1, U) : want > .3 ? 11 : 5.6)) * (d.brace ? 1.7 : 1);
    const t = l3.set((wv.x + dv.x - f.v.x) * 14, 0, (wv.z + dv.z - f.v.z) * 14); if (v.keel) t.y += G; /* boots hold on steel until the slope beats them, they do not creep down it */ t.addScaledVector(n, -t.dot(n)); t.clampLength(0, max * (.4 + .6 * up));
    for (const q of d.all) { q.ax += n.x * lift + t.x; q.ay += n.y * lift + t.y; q.az += n.z * lift + t.z; }
    d.gait = (d.gait || 0) + Math.min(d.pace, 7) * DT * 6;
    if (d.dog) d.orient(l4.copy(fwd).setY(.1).normalize(), V(0, -1, 0), 60 * up + 5, 11); else d.orient(l4.set(clamp(ac.x / G * .32, -.24, .24) + fwd.x * ((d.D.back ? .023 : 0) + d.pace * .026) + sw.x, 1, clamp(ac.z / G * .32, -.24, .24) + fwd.z * ((d.D.back ? .023 : 0) + d.pace * .026) + sw.z).normalize(), fwd, 90 * up + 6, 15); /* .023: stood ready, a degree forward of upright (the drawn trunk leans the rest of the 4) */
  },
  // Legs that really step. Each foot is planted and stays put while the body passes over it, the heel comes up, and it swings to where it will be needed.
  // Arms swing from the shoulder against the legs: loose at a walk, bent and pumping at a run.
  legs(d, t, arms, hold) {
    if (d.dog) return d.pose('trot', t, { k: clamp(d.pace / 4.5, 0, 1) }); d.beat = (d.beat || 0) + 1; d.firm = true;
    const v = d.g, f = d.f, S = d.S, mix = (a, b, k) => a + (b - a) * k, vel = v.velAt(f.hip, l2), ux = f.v.x - vel.x, uz = f.v.z - vel.z, pace = d.pace, run = clamp((pace - 2.1) / 1.5, 0, 1), go = pace > .35 && (d.rise ?? 1) > .6, cyc = mix(.68 + .3 * pace, 1.24 + .07 * pace, run) / Math.sqrt(S), duty = Math.min(mix(.62, .36, run), .8 * S * cyc / Math.max(.4, pace)), T = duty / cyc; d.stride = { cyc, duty }; const reach = mix(.47, .38, run);
    if (!d.step) { d.step = [-1, 1].map(s => { const q = d.p[s < 0 ? 'fL' : 'fR']; return { s, at: v.local(q, V()), from: V(), sw: 0, on: true }; }); d.ph = d.ph || 0; } if (go) d.ph = (d.ph + cyc * DT) % 1; const ground = l => { const y = v.floor(l.x, l.y + .9, l.z); return y < -50 ? l.y : y; }, dx = ux / (pace || 1), dz = uz / (pace || 1);
    for (const [i, k] of d.step.entries()) {
      const p = (d.ph + (i ? .5 : 0)) % 1, unsure = Math.min(1, d.sw?.u || 0), side = k.s * (.115 - .045 * run + .05 * unsure + (d.wide || 0)) * S, X0 = f.hip.x + f.right.x * side, Z0 = f.hip.z + f.right.z * side, o = d.step[1 - i], aim = a => { v.local(l6.set(X0 + ux * a, f.hip.y - d.gap, Z0 + uz * a), l5); l5.y = ground(l5); return l5; }; let lift = 0, roll = 0;
      if (go) { k.sw = 0;
        if (p < duty) { if (!k.on) { k.on = true; k.at.copy(aim(T * reach)); } const w = clamp((p / duty - .5) / .5, 0, 1); roll = w * w * (.1 + .07 * run) * S; lift = roll; } // rolls up onto the toes before it leaves
        else { if (k.on) { k.on = false; k.from.copy(k.at); k.up = (.1 + .07 * run) * S; } const u = (p - duty) / (1 - duty), e = mix(u * u * (3 - 2 * u), 1 - Math.pow(1 - u, 1.9), .4 * run); k.at.copy(k.from).lerp(aim((1 - u) * (1 - duty) / cyc + T * reach), e); lift = (k.up || 0) * Math.pow(1 - u, 2) + Math.sin(Math.PI * Math.pow(u, .85)) * (.055 + .27 * run) * S; roll = (k.up || 0) * Math.pow(1 - u, 2); }
      } else { const h = aim(.08), far = Math.hypot(h.x - k.at.x, h.z - k.at.z); if (k.sw > 0) { k.sw = Math.max(0, k.sw - DT / .24); const e = 1 - k.sw; k.at.copy(k.from).lerp(h, e * e * (3 - 2 * e)); lift = Math.sin(Math.PI * e) * .09; } else if (!k.on || Math.abs(h.y - k.at.y) > .06 || far > .2 && !o.sw || far > .5) { k.sw = 1; k.on = true; k.from.copy(k.at); if (Math.abs(k.from.y - h.y) > .7) k.from.y = h.y; } } // shuffles to keep its balance on a heaving deck
      v.world(k.at.x, k.at.y + .1 + lift, k.at.z, l4); l4.x += dx * roll * .6; l4.z += dz * roll * .6; d.pin = k.on && !k.sw && roll < .01 ? v.velAt(l4, l3) : null; d.reach('leg', k.s, l4, 1, true);
      const w = Math.min(1, pace / 1.3), sw = go ? -Math.cos((p - .04) * 6.283) : 0, own = hold && hold[k.s], bal = d.sw ? clamp(Math.hypot(d.sw.x, d.sw.z) * 1.7 + d.sw.u * .12, 0, .42) : 0, flap = bal * .9 * Math.sin(t * 9 + d.seed + k.s), tip = d.sw ? (d.sw.x * f.right.x + d.sw.z * f.right.z) * k.s * -2 : 0;
      const lug = own === 'light' ? 1 : 0; // something in that hand: it swings less and hangs lower
      if (own && !lug) d.reach('arm', k.s, l4.set(own.x, own.y, own.z), .8); else if (arms && arms[k.s]) d.hands(k.s, k.s * .16, .42, .5, .8); else if (arms === 1 && k.s > 0) d.hands(1, .3 + .2 * Math.sin((t + d.seed) * 7), 1.05, .1, .9);
      else d.arm(k.s, mix(.03 + .4 * w * sw, -.22 + .72 * sw, run) * (1 - .45 * lug), mix(.2 + .14 * w * (1 + sw), 1.62 + .2 * sw, run) * (1 - .4 * lug * run), clamp(.13 + .05 * run + bal * 2.6 + flap + tip, -.1, 1.5), .42 * run * (.5 + .5 * sw));
    }
    { const h = d.local(0, .865, .05 - .02 * run, l4); d.track(d.p.hd, h.x, h.y, h.z, .5); } d.firm = false; d.planted = true;
  },

  // ---- Off the hook. Hold the grab button to keep hold of someone; let go of it and you let go of them ----
  hookGap() { return this.swimmer.f.c.distanceTo(l5.set(this.hook.x, this.hook.y, this.hook.z)); },
  get loose() { return this.swimmer.mode === 'free'; },
  // Two hands, L and R. Each holds one person while its trigger is down. With nobody in reach a hand takes hold of a rail or a corner and steadies the swimmer.
  get tow() { return this.arm.L || this.arm.R; },
  get tows() { const { L, R } = this.arm; return L && R && L !== R ? [L, R] : L || R ? [L || R] : []; },
  get towLinks() { return [...this.armLinks.L, ...this.armLinks.R]; },
  get spent() { return this.used.L && this.used.R; }, set spent(v) { this.used.L = this.used.R = v; },
  nearHand(d, k) { const s = this.swimmer.f, q = d.f.c; return q.distanceTo(s.c) - clamp(((q.x - s.c.x) * s.right.x + (q.z - s.c.z) * s.right.z) * (k === 'L' ? -1 : 1), -.6, .6) * .5; },
  // In the water: a roof edge, a pole, a tree or the rock close enough to get an arm round
  handhold() {
    const s = this.swimmer; if (s.g || s.wet < .25) return null; const c = s.f.c, lv = this.sea.at(c.x, c.z, this.t, {}).h; let best = null, bd = 1.3; if (this.rig) return this.flotsam(c, lv);
    for (const d of this.decks) { if (d.gone || (d.kind !== 'roof' && d.kind !== 'rock' && d.kind !== 'hill') || Math.abs(c.x - d.pos.x) + Math.abs(c.z - d.pos.z) > d.hw + d.half + 3) continue; const l = d.local(c, l6), ex = Math.abs(l.x) - d.hw, ez = Math.abs(l.z) - d.half, e = Math.max(ex, ez); if (e > bd || e < -.7) continue;
      const x = clamp(l.x, -d.hw, d.hw), z = clamp(l.z, -d.half, d.half), top = d.pos.y + d.level(x) + (d.tall || 0); if (top < lv - .2) continue; /* gone under */ bd = Math.max(e, 0); best = { v: d, p: V(ex > ez ? Math.sign(l.x) * d.hw : x, Math.min(lv + .35, top) - d.pos.y, ex > ez ? z : Math.sign(l.z) * d.half), wet: true }; }
    return best;
  },
  graspable(k, reach = .95) { // the nearest rail, wall or container edge to a hand, in the ship's own metres
    const s = this.swimmer, v = s.g; if (!v) return this.handhold(); if (v.keel) { const p = v.bar(v.local(s.f.c, l6).z), n = v.world(p.x, p.y, p.z, l6).distanceTo(s.f.c); return n < (this.swimmer.down > 0 ? 1.8 : 2.15) ? { v, p } : null; } /* down on one knee to it */ if (!v.railed) return null; const a = v.local(s.f.c.clone().addScaledVector(s.f.right, k === 'L' ? -.3 : .3), V()), x = a.x < 0 ? -1 : 1, w = v.width(a.z) - .18, o = []; if (v.railed(a.x, a.z) && a.y < 2.6) o.push(V(x * w, 1.1, a.z)); if (v.ramp && a.y > HOUSE.h + .1) { if (a.z < HOUSE.z0 + 1.4 && Math.abs(a.x) < RAMP.x0) o.push(V(a.x, HOUSE.h + 1.1, HOUSE.z0 + .15)); if (Math.abs(a.x) > HOUSE.x - 1.4) o.push(V(x * (HOUSE.x - .15), HOUSE.h + 1.1, a.z)); }
    for (const b of v.close(a, 1.2)) if (!b.loose && a.y > b.y0 - .4 && a.y < b.y1 + .8) { const p = V(clamp(a.x, b.x0, b.x1), clamp(a.y, b.y0, b.y1), clamp(a.z, b.z0, b.z1)); if (p.distanceTo(a) > .05) o.push(p); }
    let b = null, bd = reach; for (const p of o) { const n = p.distanceTo(a); if (n < bd) { bd = n; b = p; } } return b && { v, p: b };
  },
  braced() { // held by a rail: the arm keeps the body within reach of it
    const s = this.swimmer; let n = 0; for (const k of ['L', 'R']) { const b = this.rail[k]; if (!b) continue; if ((b.wet ? !!s.g || s.wet < .12 : b.v.keel ? !!s.g && s.g !== b.v : s.g !== b.v) || b.v.gone) { this.rail[k] = null; continue; } n++; const p = b.w = b.v.world(b.p.x, b.p.y, b.p.z, b.w || V()), x = p.x - s.f.c.x, z = p.z - s.f.c.z, l = Math.hypot(x, z), e = l - .72; if (e > (s.down > 0 || b.wet ? 1.3 : .5)) { this.rail[k] = null; continue; } if (e > 0) { const u = b.v.velAt(p, l5), r = ((s.f.v.x - u.x) * x + (s.f.v.z - u.z) * z) / l, a = clamp(e * 90 - r * 9, 0, 26); for (const q of s.all) { q.ax += x / l * a; q.az += z / l * a; } } } s.brace = n; if (n && s.g && s.g.keel) s.rise = Math.min(s.rise ?? 1, .55); /* down on the knees, astride the keel */
  },
  // What a held rail, pole or roof edge does to a body that is flat on the deck or in the water: the hand goes to it and the arm stops the rest being carried on
  cling(d, v, lp) { const p = v.world(lp.x, lp.y, lp.z, l6), u = v.velAt(p, l5); for (const j of ['aL', 'aR']) { const q = d.p[j]; q.ax += clamp((p.x - q.x) * 80 - (q.vx - u.x) * 10, -110, 110); q.ay += clamp((p.y - q.y) * 80 - (q.vy - u.y) * 10, -110, 110); q.az += clamp((p.z - q.z) * 80 - (q.vz - u.z) * 10, -110, 110); }
    const x = p.x - d.f.c.x, z = p.z - d.f.c.z, n = Math.hypot(x, z) || 1, e = n - .6; if (e > 0) { const r = ((d.f.v.x - u.x) * x + (d.f.v.z - u.z) * z) / n, a = clamp(e * 70 - r * 12, 0, 34); for (const k of d.all) { k.ax += x / n * a; k.az += z / n * a; } } },
  railPull() {
    const s = this.swimmer; if (s.mode !== 'free' || !(s.down > 0 || (!s.g && s.wet > .12))) return;
    for (const [h, j] of [['L', 'aL'], ['R', 'aR']]) { const b = this.rail[h]; if (!b || !b.w || b.v.gone) continue; const p = b.w, u = b.v.velAt(p, l5), q = s.p[j];
      q.ax += clamp((p.x - q.x) * 80 - (q.vx - u.x) * 10, -110, 110); q.ay += clamp((p.y - q.y) * 80 - (q.vy - u.y) * 10, -110, 110); q.az += clamp((p.z - q.z) * 80 - (q.vz - u.z) * 10, -110, 110);
      const x = p.x - s.f.c.x, z = p.z - s.f.c.z, l = Math.hypot(x, z) || 1, e = l - .6; if (e > 0) { const r = ((s.f.v.x - u.x) * x + (s.f.v.z - u.z) * z) / l, a = clamp(e * 70 - r * 12, 0, 34); for (const k of s.all) { k.ax += x / l * a; k.az += z / l * a; } } }
  },
  unclip() { const s = this.swimmer; if (s.mode !== 'off') return false; /* at any height: what is under them is their own look-out */ s.mode = 'free'; const d = this.carry; if (d) { this.carry = null; this.straps = null; this.latched = false; this.links = []; if (d.own) d.mode = 'free'; else this.hookOn(d); } this.lead = null; this.lockT = this.t + .5; this.emit('clip', s.f.c, 1); return true; },
  clip() { const s = this.swimmer, d = this.hung; if (this.downT !== null || !this.loose || this.lead || this.tow || this.hookGap() > 2.7 || (d && (this.basket || d.f.c.distanceTo(s.f.c) > 2.7))) return false; /* nobody climbs into a basket that has people in it */ s.mode = 'off'; s.own.float = false; s.own.dive = null; s.own.left = false; this.rail.L = this.rail.R = null; s.brace = 0; s.own.rise = true; this.lead = s; this.tie(s); this.freeHook(); if (d) { this.hung = null; this.hookUp(d); this.latched = true; } this.lockT = this.t + .5; this.emit('clip', s.f.c, 1); return true; },
  doorGap(d) { if (this.downT !== null) return 99; return d.f.hip.distanceTo(this.heli.point(_.SILL, l5)); },
  // How someone in the water is held, as rescue swimmers do it: from behind, an arm over the shoulder and across the chest to the ribs on the far side, face up on their back. It keeps their mouth clear, and there is nothing for them to climb on.
  // Come at a frightened one from the front, though, and they climb on to you: until it has been broken they push you under, and it takes your strength
  chest(d, k) { return !d.dog && d.wet > .3 && !d.g; },
  panics(d) { return !d.dog && !d.own && !d.hurt && !d.calmed && d.warm > .25 && !(d.life !== undefined && d.life < .4) && Math.sin(d.seed * 12.9) * .5 + .5 < { squall: .35, storm: .5, monster: .6 }[this.weather]; },
  take(d, h) {
    const s = this.swimmer, p = d.p, q = s.p, both = this.tow === d, k = h === 'L' ? -1 : 1, a = q['a' + h], far = this.chest(d), arm = d.dog ? p.nk : both ? p.nk : far ? k < 0 ? p.sL : p.sR : k < 0 ? p.aR : p.aL; if (!both && far && this.panics(d) && !s.calm) { const x = s.f.c.x - d.f.c.x, z = s.f.c.z - d.f.c.z, l = Math.hypot(x, z) || 1; if ((d.f.fwd.x * x + d.f.fwd.z * z) / l > .15) { d.fight = 2.8; this.emit('grab', d.f.c, 1); } d.calmed = true; } this.arm[h] = d; this.rail[h] = null; if (!both) d.side = k; if (d === this.hung) { this.hung = null; this.links = []; } d.by = s; if (!d.own) { d.state = 'held'; d.raft = null; } this.lockT = this.t + .2;
    this.armLinks[h] = both ? [near(a, arm, .34, 4e-6)] : [near(a, arm, far ? .24 : .1, 2e-6), near(q.nk, p.nk, d.dog ? 1.15 : far ? .86 : 1.05, 2e-6), apart(q.nk, p.nk, far ? .5 : .6), apart(k < 0 ? q.hL : q.hR, k < 0 ? p.hR : p.hL, .4)]; this.emit(both ? 'climb' : 'grab', d.f.c, 1);
  },
  // Open one hand, or both. Someone held by the other hand as well is still held.
  open(h) { const d = this.arm[h]; this.arm[h] = null; this.armLinks[h] = []; this.used[h] = false; return d && this.arm.L !== d && this.arm.R !== d ? d : (d && this.regrip(d), null); },
  regrip(d) { const h = this.arm.L === d ? 'L' : 'R'; this.arm[h] = null; this.armLinks[h] = []; this.take(d, h); },
  loosen(d) { for (const h of ['L', 'R']) if (!d || this.arm[h] === d) { this.arm[h] = null; this.armLinks[h] = []; this.used[h] = true; } },
  freed(d) { this.lockT = this.t + .25; if (d.own) return; for (const m of this.swimmers) if (m.own.arm.L === d || m.own.arm.R === d) { d.by = m; return; } // someone else still has them
    if (this.rib && (d.g === this.rib || this.byBoat(d)) && this.intoRib(d)) { this.lockT = this.t + .4; return; } const r = this.rafts.find(r => !(r.puff < 1) && d.f.c.distanceTo(r.pos) < 3.4); if (r) return this.intoRaft(d, r); if (this.astride(d)) return; if (d.g && d.wet < .3) { d.state = 'deck'; d.ves = d.g; d.spot = d.g.local(d.f.hip, V()); } else d.state = 'water'; this.emit('clip', d.f.c, 1); },
  // Let go of on an upturned hull, people sit down astride it and hold on where they are
  astride(d) { const k = d.g; if (!k || !k.keel || d.own || d.wet > .1) return false; const l = k.local(d.f.hip, V()), y = k.floor(l.x, l.y, l.z); if (y < -50 || k.facet(d.f.hip).y < .8) return false; d.state = 'hull'; d.boat = k.b; d.anchor = V(l.x, y + .34, l.z); d.wait = d.dog ? 'kneel' : 'sit'; d.hang = undefined; this.emit('clip', d.f.c, 1); return true; },
  letGo() { for (const d of this.tows) { this.loosen(d); this.freed(d); } },
  // Clip someone to the cable on their own, for the winch to lift
  hookOn(d) {
    const k = this.hook, p = d.p; this.loosen(d); const two = this.basket && this.hung && this.hung !== d; if (two) this.hung2 = d; else this.hung = d; d.state = 'hung'; this.boardT = 0; this.lockT = this.t + .4;
    const l = this.basket && !d.dog ? [near(k, p.sL, .74), near(k, p.sR, .74), near(k, p.hL, 1.14), near(k, p.hR, 1.14), apart(k, p.hL, 1), apart(k, p.hR, 1), apart(k, p.hd, .34)] /* sat on the basket's floor, under the bails */ : [near(k, p.sL, d.dog ? .5 : .56), near(k, p.sR, d.dog ? .5 : .56), near(k, p.nk, .5), apart(k, p.hd, .26)];
    if (two) { const o = this.hung.p; if (!d.dog && !this.hung.dog) for (const n of ['nk', 'hL', 'hR']) l.push({ ...apart(o[n], p[n], .56), c: 0 }); /* side by side, and firmly: two people do not share a seat */ this.links2 = l; } else this.links = l; this.emit('grab', d.f.c, 1);
  },
  // The crew push a packed raft out of the door. It falls, opens on the water and holds six, who stay warm in it. One is aboard at a time: landing on the pad puts on another
  hasRaft() { return !(this.noRaft || this.rig || this.onPad || this.over); },
  // Whether it would come down in open water from high enough to open: what a careful crew looks for. Nothing stops it going out anywhere else
  canRaft() { if (!this.hasRaft()) return false; const p = this.heli.point(l1.set(3, -1.3, .3), l2), w = this.sea.at(p.x, p.z, this.t, W); if (p.y - w.h < 3) return false; for (const v of this.decks) { if (v.gone || v.raft || !v.local || !v.floor) continue; const q = v.local(p, l3), f = v.floor(q.x, q.y, q.z); if (f > -50 && v.world(q.x, f, q.z, l4).y > w.h + .3) return false; } return true; },
  raftStep(inp) {
    if (this.onPad) this.noRaft = false; for (const r of this.rafts) if (r.puff < 1) { if (!r.puff && r.dropped && this.raftHit(r)) continue; const wh = this.sea.at(r.pos.x, r.pos.z, this.t, W).h; if (r.puff > 0 || r.pos.y < wh + .7) { if (!r.puff) { this.emit('inflate', r.pos, 1); r.v.multiplyScalar(.25); } r.puff = Math.min(1, r.puff + DT / 1.6); if (r.pos.y < wh - .25) { r.pos.y = wh - .25; if (r.v.y < 0) r.v.y = 0; } /* a canister full of air does not dive */ } }
    const want = inp.raft || this.wantRaft; this.wantRaft = false; if (!want) return; if (!this.hasRaft()) { this.emit('noring', this.heli.pos, 1); return; }
    const p = this.heli.point(l1.set(3, -1.3, .3), l2), r = new Raft(p.x, p.z); r.pos.copy(p); r.v.copy(this.heli.v); r.puff = 0; r.dropped = true; this.rafts.push(r); this.decks.push(r); this.noRaft = true; this.emit('raft', p, 1);
  },
  // The canister is forty kilos of raft in a hard case. On to steel or a roof it bursts and is wasted, and it does to whoever is under it what forty kilos does
  raftHit(r) { if (r.v.y > -1) return false; for (const v of this.decks) { if (v === r || v.gone || v.raft || !v.local || !v.floor) continue; const q = v.local(r.pos, l3), f = v.floor(q.x, q.y + 1, q.z); if (f < -50 || q.y - f > .5 || q.y - f < -1.5 || v.world(q.x, f, q.z, l4).y < this.sea.at(r.pos.x, r.pos.z, this.t, W).h + .3) continue;
      const sp = -r.v.y; for (const d of this.dolls) { const c = d.f.c; if (Math.hypot(c.x - r.pos.x, c.z - r.pos.z) < 1.3 && Math.abs(c.y - r.pos.y) < 2) this.hitBy(d, sp * 1.2); } this.emit('thud', r.pos, 1.5); r.gone = true; r.puff = 0; this.rafts = this.rafts.filter(o => o !== r); return true; } return false; },
  // Hit by something hard that was moving: the hook, the basket, a canister, somebody swinging on the wire. v is how fast it came, already weighed for what it was
  hitBy(d, v) { if (this.t < (d.struckT || 0)) return 0; const n = this.comeDown(d, v, 1); if (n) { d.struckT = this.t + .6; if (n > 1) this.hookHits = (this.hookHits || 0) + 1; } else if (v > 3.5) { d.struckT = this.t + .6; this.knock(d, null, .6); } return n; },
  intoRaft(d, r) { this.loosen(d); const n = [0, 1, 2, 3, 4, 5].find(i => !this.people.some(o => o.raft === r && o.place6 === i)); if (n === undefined) { d.state = 'water'; return; } d.state = 'raft'; d.raft = r; d.place6 = n; d.raftT = 0; this.lockT = this.t + .4; this.emit('climb', d.f.c, 1); },
  // The rescue basket. The pilot hangs it on the hook in place of the strop, with the cable wound in and nothing on it. It takes two at once and nobody in it needs a strop,
  // but it is a sail on a string: nobody can be got into it unless it is still. Sat on a deck it is, and in a squall's sea.
  // In a big one it takes a second rescuer with empty hands beside it to hold it
  basketStep(inp) {
    const want = inp.basket || this.wantBasket; this.wantBasket = false; if (want) { if (this.L > 2.6 || this.hung || this.hung2 || this.carry || (this.lead && this.lead.mode !== 'sill') || this.over) this.emit('noring', this.heli.pos, 1); else { this.basket = !this.basket; if (this.lead) this.tie(this.lead); /* whoever has the hook in the doorway rides whatever is on it now */ this.emit('basket', this.hook, this.basket ? 1 : 0); } }
    this.held = null; if (!this.basket) return; const k = this.hook; for (const m of this.swimmers) { if (m.mode !== 'free' || m.own.arm.L || m.own.arm.R || m.down > 0 || m.own.fade !== null) continue; const c = m.f.c; if (Math.hypot(k.x - c.x, k.y - c.y, k.z - c.z) > 1.9) continue; const v = m.f.v; k.vx += (v.x - k.vx) * .3; k.vy += (v.y - k.vy) * .3; k.vz += (v.z - k.vz) * .3; this.held = m; break; }
  },
  // Someone else beside them with empty hands: a second pair of hands for a dead weight
  helped(d, s = this.swimmer) { return this.swimmers.some(m => m !== s && m.mode === 'free' && !m.own.arm.L && !m.own.arm.R && !(m.down > 0) && m.own.fade === null && m.f.c.distanceTo(d.f.c) < 2.4); },
  steady(s) { if (this.weather === 'squall' || (this.held && this.held !== s)) return true; const k = this.hook; l3.set(k.x, k.y, k.z); for (const v of this.decks) { if (v.gone || !v.local || !v.floor) continue; const p = v.local(l3, l4), y = v.floor(p.x, p.y + .5, p.z), up = p.y - y; if (y > -50 && up > -.5 && up < STILL && v.world(p.x, y, p.z, l5).y > this.sea.at(k.x, k.z, this.t, W).h + .2) return true; } return false; },
  // The attach button, on foot or in the water: whoever you hold goes on the hook, or comes off it into your hand. With empty hands it is you.
  attach(inp) {
    const s = this.swimmer, w = this.want, hk = this.hookGap(), d = this.hung;
    if (this.tow) { const l = this.tows.sort((a, b) => a.f.c.distanceTo(l6.set(this.hook.x, this.hook.y, this.hook.z)) - b.f.c.distanceTo(l6)); if (this.basket && !l[0].own) { if (hk > 2.8 || this.hung2 || (this.lead && this.lead.mode === 'off')) return false; if (!this.steady(s)) { const k = this.hook, c = l[0].f.v, sp = Math.hypot(k.vx - c.x, k.vy - c.y, k.vz - c.z); if (this.hitBy(l[0], sp * 1.5) || sp > 2.2) { this.loosen(l[0]); this.freed(l[0]); this.lockT = this.t + .6; return false; } } /* a basket that is swinging can be tried: it is a steel cage on a string, and it hits whoever is pushed at it */ this.hookOn(l[0]); return true; } /* into the basket: no strop, room for two, and only while it is still */ if (hk > 2.8 || d || (this.lead && this.lead.mode === 'off')) { if (!l[0].own) this.fit(l[0], inp); return false; } /* the strop can go on before the hook gets there, so whoever has it only has to hook them on */ if (l[0].own) { const m = l[0]; this.loosen(m); return this.as(m, () => this.clip()); } if (!this.fit(l[0], inp)) return false; this.hookOn(l[0]); return true; }
    if (d && (w.L || w.R) && !this.rail.L && !this.rail.R) { if (d.f.c.distanceTo(s.f.c) > 2.2 || this.grip < .08) return false; const h = w.L && (!w.R || this.nearHand(d, 'L') < this.nearHand(d, 'R')) ? 'L' : 'R'; this.take(d, h); return true; }
    return this.clip();
  },
  freeStep(inp) {
    if (this.rib && this.ribHands(inp)) return; const s = this.swimmer, w = this.want, ready = this.t > (this.lockT || 0), door = this.doorGap(s) < 3 && this.L < 5;
    for (const h of ['L', 'R']) if (!w[h]) { const d = this.open(h); if (d) this.freed(d); this.rail[h] = null; }
    const o = s.own; if (!w.R || this.arm.R || !this.hauling) o.pull = false; if (inp.float && this.hauling && s.g) o.cast = true; /* B lets the line go */
    if (door && this.space) for (const d of this.tows) if (this.space && !d.own) { this.loosen(d); this.seat(d); this.emit('aboard', d.f.c, 1); }
    if (s.down > 0) { // knocked flat and sliding: a hand can still catch a rail going past, at a cost in grip
      for (const h of ['L', 'R']) if (w[h] && !this.rail[h] && !this.arm[h] && this.t > (s.caughtT || 0) && this.grip > .06) { const b = this.graspable(h, 1.6); if (b) { this.rail[h] = b; this.grip = Math.max(0, this.grip - .05); s.caughtT = this.t + .5; this.emit('hold', s.f.c, 1); } }
      this.braced(); return; }
    if (!ready) return this.braced(); if (inp.grab && !this.tow && this.boardStep && this.boardStep()) { this.spent = true; return; } if (inp.grab && door && !this.tow) { this.spent = true; return void this.climbOn(); }
    if (inp.grab && (this.overboard() || this.haulOut())) return;
    if ((inp.clip || inp.clipHold) && !this.clipped && this.attach(inp)) { this.clipped = true; return; }
    const auto = inp.hold && !inp.handL && !inp.handR, l = ['L', 'R'].filter(h => w[h] && !this.arm[h] && !this.used[h]); if (auto && this.tow) return;
    if (l.includes('R') && !this.rail.R && !(this.line && this.line.by) && !this.nearby(this.lineFar())) this.takeLine(); /* whichever is closer to hand, the line or somebody */
    const far = s.g ? s.g.rib ? 2.5 : 1.75 : 2; /* down on their knees at the side of the boat, they reach further */ let b = null, bh = 'R', bd = far; for (const h of l) if (!(h === 'R' && (o.pull || this.cast && this.cast.by === s))) for (const d of [...this.people, ...this.swimmers]) if (d.snag || d.own && s.g && s.g.rib && (d.g === s.g || d.own.helm)) continue; /* not each other, while they are both in the boat */ else if (d.own ? d !== s && (d.mode === 'free' || d === this.tow) && d.own.arm.L !== s && d.own.arm.R !== s : OUT[d.state] || d === this.tow || (d.state === 'held' && d.by !== s)) { const n = this.nearHand(d, h) + (d === this.tow ? .35 : 0); if (d.f.c.distanceTo(s.f.c) < far && n < bd) { bd = n; b = d; bh = h; } }
    if (b) { if (this.grip < .08) { this.used[bh] = true; this.emit('weak', s.f.c, 1); } else this.take(b, bh); }
    else if (!auto) for (const h of l) if (!this.rail[h] && !(h === 'R' && this.hauling) && (this.rail[h] = this.graspable(h))) this.emit('hold', s.f.c, 1); /* a rail on deck, or in the water a roof edge, a pole or a tree */
    if (this.hauling && w.R && !this.arm.R && !this.used.R) o.pull = true; // the right hand with nobody to take hold of pulls the line in
    this.braced();
  },
  // ---- The guide line: a light rope with a weighted bag, let down from the hook. Whoever has the end pulls the hook in to them ----
  // It pays out of the bag as the helicopter moves, runs through the glove when the pull gets too hard, and parts at a weak link rather than hold a helicopter down.
  get hauling() { return !!this.line && this.line.by === this.swimmer; },
  nearby(most = 9) { const s = this.swimmer, r = Math.min(most, s.g ? 1.75 : 2); return this.people.some(d => OUT[d.state] && d.f.c.distanceTo(s.f.c) < r) || this.swimmers.some(d => d !== s && d.mode === 'free' && d.f.c.distanceTo(s.f.c) < r); },
  lineNear() { const l = this.line, c = this.swimmer.f.c; if (!l || l.by || l.wind) return -1; let b = -1, bd = 1.8; this.lineP.forEach((q, i) => { const n = Math.hypot(q.x - c.x, (q.y - c.y) * .75, q.z - c.z); if (i > 1 && n < bd) { bd = n; b = i; } }); return b; },
  lineAt(i) { const P = this.lineP, c = this.swimmer.f.c, o = { x: P[i].x, y: P[i].y, z: P[i].z }; let bd = 1e9; for (const [a, b] of [[P[i - 1], P[i]], [P[i], P[Math.min(P.length - 1, i + 1)]]]) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, u = clamp(((c.x - a.x) * x + (c.y - a.y) * y + (c.z - a.z) * z) / (x * x + y * y + z * z + 1e-6), 0, 1), px = a.x + x * u, py = a.y + y * u, pz = a.z + z * u, n = Math.hypot(px - c.x, py - c.y, pz - c.z); if (n < bd) { bd = n; o.x = px; o.y = py; o.z = pz; } } return o; }, /* where on the line the hand would close: the nearest place along it, which moves smoothly as the swimmer or the line does, where the nearest joint jumps from one to the next */
  lineFar() { const i = this.lineNear(), c = this.swimmer.f.c; if (i < 0) return 9; const q = this.lineP[i]; return Math.max(.7, Math.hypot(q.x - c.x, (q.y - c.y) * .75, q.z - c.z)); },
  takeLine() {
    const i = this.lineNear(), l = this.line, P = this.lineP, N = P.length; if (i < 0 || this.grip < .08) return false; l.by = this.swimmer; l.clip = true; /* taken below: the winch operator makes the top fast to the hook */ this.swimmer.own.cast = false; l.len = Math.max(1.2, l.len * (i + 1) / N);
    const was = [l.top < 1 && l.A ? l.A : this.hook, ...P.slice(0, i + 1)].map(q => [q.x, q.y, q.z]); P.forEach((q, k) => { const u = (k + 1) / N * (was.length - 1), a = Math.min(was.length - 2, Math.floor(u)), f = u - a; q.x = q.px = was[a][0] + (was[a + 1][0] - was[a][0]) * f; q.y = q.py = was[a][1] + (was[a + 1][1] - was[a][1]) * f; q.z = q.pz = was[a][2] + (was[a + 1][2] - was[a][2]) * f; }); this.emit('hold', this.swimmer.f.c, 1); return true;
  },
  guide(inp) {
    if (this.onPad) this.lines = 3; let k = this.hook; const P = this.lineP; let l = this.line; const down = this.swimmers.some(d => d.mode === 'free');
    if (inp.line) { if (l) { if (!l.by) l.wind = true; } else if (this.hookAt || !down || !this.lines) this.emit('noring', this.heli.pos, 1);
      else if (Math.hypot(k.x - (l3.copy(this.heli.point(l1.set(...LINESILL), l1))).x, k.y - l3.y, k.z - l3.z) > LINENEAR) { l = this.line = { len: .4, by: null, wind: false, F: 0, e: 0, top: 1, cap: 34, end: { x: k.x, y: k.y - .3, z: k.z, vx: k.vx, vy: k.vy - 2, vz: k.vz } }; for (const q of P) { q.x = q.px = q.ox = k.x; q.y = q.py = q.oy = k.y - .2; q.z = q.pz = q.oz = k.z; } this.emit('line', k, 1); } /* the hook is already well down the wire: the bag is let go from it, as it always was, and lands where the hook is */
      else { const h = this.heli, D = h.point(l1.set(...LINESILL), l1), o = l2.set(1, 0, 0).applyQuaternion(h.q); /* the hook is still up by the door: the weighted end goes down first, from the door: the winch operator tosses the bag out over the sill, clear of the skid, and pays the line out by hand. It is made fast to the hook only when somebody below has taken it: lineTop() */ l = this.line = { len: .4, by: null, wind: false, F: 0, e: 0, top: 0, age: 0, clip: false, cap: 34, end: { x: D.x, y: D.y + .1, z: D.z, vx: h.v.x + o.x * 2.5, vy: h.v.y + .5, vz: h.v.z + o.z * 2.5 } }; for (const q of P) { q.x = q.px = q.ox = D.x; q.y = q.py = q.oy = D.y; q.z = q.pz = q.oz = D.z; } this.emit('line', D.clone(), 1); } }
    if (!l) return; k = this.lineTop(l); if (l.by) { const m = l.by, o = m.own, belay = !!m.g && m.wet < .3; /* feet planted: a turn of the line round the back holds it, and both hands are free for the casualty. Afloat it has to stay in the hand */
      if (m.mode !== 'free' || m.down > 0 || (belay ? o.cast : !o.want.R || o.arm.R) || o.grip <= 0 || o.fade !== null) { l.by = null; o.pull = o.cast = false; const v = m.f.v, a = m.p.aR; Object.assign(l.end, { x: a.x, y: a.y, z: a.z, vx: v.x, vy: v.y, vz: v.z }); } }
    if (!l.by && (this.hookAt || !down)) l.wind = true;
    const E = l.end; if (l.by) { const a = l.by.own.pull || !l.by.g ? l.by.p.aR : l.by.f.hip; Object.assign(E, { x: a.x, y: a.y, z: a.z, vx: l.by.f.v.x, vy: l.by.f.v.y, vz: l.by.f.v.z }); }
    let x = E.x - k.x, y = E.y - k.y, z = E.z - k.z, d = Math.hypot(x, y, z) || .01;
    if (l.wind) { l.len = Math.min(l.len, d + 1) - 15 * DT; if (l.len < .8) { this.line = null; return; } const f = Math.min(1, l.len / d); E.x = k.x + x * f; E.y = k.y + y * f; E.z = k.z + z * f; }
    else if (!l.by) this.bag(l, d);
    x = E.x - k.x; y = E.y - k.y; z = E.z - k.z; d = Math.hypot(x, y, z) || .01; l.e = d - l.len; if (l.top < 1 && l.e > .5) { l.len = Math.min(l.cap, d - .5); l.e = d - l.len; } /* still in the winch operator's hand, it runs out freely */ l.u = [x / d, y / d, z / d];
    if (l.by) { const rv = (E.vx - k.vx) * l.u[0] + (E.vy - k.vy) * l.u[1] + (E.vz - k.vz) * l.u[2]; l.F = l.e > 0 && l.top >= 1 ? clamp(l.e * 170 + rv * 24, 0, 430) : 0; /* it pulls the hook only once it is made fast to it */ if (l.e < 1.35) { if (l.by.own.pull || d < 3.6) l.len = Math.max(d < 3.6 ? .4 : 1.1, l.len - 2.6 * DT); } /* comes in hand over hand only while it is being pulled; once the hook is at arm's length the slack is kept out of it */ else if (l.e > 1.8) l.len = Math.min(l.cap, l.len + Math.min(6 * DT, l.e - 1.8)); } else l.F = 0;
    if (l.e > 3.6) { this.line = null; this.lines--; this.emit('snap', E, 1); return; }
    // the rope itself
    const N = P.length, seg = Math.max(l.len, d) / N, w = this.wind; P.forEach((q, i) => { if (i === N - 1) return; const vx = (q.x - q.px) * .992, vy = (q.y - q.py) * .992, vz = (q.z - q.pz) * .992; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += vx + (w.x * DT - vx) * .05 * DT; q.y += vy - G * DT * DT; q.z += vz + (w.z * DT - vz) * .05 * DT; }); /* a wet rope: it drops at its own weight, and the wind only leans it */
    const g = l.by ? l.by.g : l.on, e = P[N - 1]; Object.assign(e, { px: e.x, py: e.y, pz: e.z, x: E.x, y: E.y, z: E.z });
    for (let r = 0; r < 7; r++) { for (let i = 0; i < N; i++) { const a = i ? P[i - 1] : k, b = P[i], X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z, n = Math.hypot(X, Y, Z) || .001; if (n <= seg) continue; const c = (n - seg) / n, wa = i ? 1 : 0, wb = i < N - 1 ? 1 : 0, s = wa + wb; if (!s) continue; if (wa) { a.x += X * c / s; a.y += Y * c / s; a.z += Z * c / s; } if (wb) { b.x -= X * c / s; b.y -= Y * c / s; b.z -= Z * c / s; } } this.lineHit(P, k, seg, !r); } /* what is solid has the last word each time, so a line drawn tight across a corner stays outside it */
    for (let i = 0; i < N - 1; i++) { const q = P[i]; let f = this.sea.at(q.x, q.z, this.t, {}).h; if (g && !g.gone) { const p = g.local(l1.set(q.x, q.y, q.z), l1), y = g.floor(p.x, p.y + 1, p.z); if (y > -50) f = Math.max(f, g.world(p.x, y, p.z, l2).y); } if (q.y < f + .05) q.y = f + .05; }
  },
  // The line against everything solid near it: decks, deckhouses, containers, rails' worth of hull, the rig's steel, roofs, a wreck's hull and loose containers.
  // Each point and the middle of each stretch is pushed out of what it has gone into, stops moving into it and drags along it, so the line lies over an edge and bends round a corner
  lineHit(P, k, seg, first) {
    const N = P.length; let c = this.lh;
    if (first) { // once a step: what is near each point and the middle of each stretch
      const vs = this.decks.filter(v => !v.gone && !v.raft && (v.rig ? v.holds(k) || v.holds(l3.set(P[N - 1].x, P[N - 1].y, P[N - 1].z)) : Math.abs(k.x - v.pos.x) + Math.abs(k.z - v.pos.z) < (v.span || v.half || 20) * 2 + 40));
      c = this.lh = { vs, near: vs.map(v => { const o = []; for (let i = 0; i < N; i++) { const q = P[i], a = i ? P[i - 1] : k; o.push(v.close(v.local(l1.set(q.x, q.y, q.z), l1), 1.2), v.close(v.local(l1.set((a.x + q.x) / 2, (a.y + q.y) / 2, (a.z + q.z) / 2), l1), 2.4)); } return o; }), bs: this.boats.filter(b => Math.abs(k.x - b.pos.x) + Math.abs(k.z - b.pos.z) < 50), cs: this.adrift.filter(b => !b.gone && Math.abs(k.x - b.pos.x) + Math.abs(k.z - b.pos.z) < 50), mid: { x: 0, y: 0, z: 0 } }; P[N - 1].fix = true;
    }
    const { vs, near, bs, cs, mid } = c; if (!vs.length && !bs.length && !cs.length) return;
    const push = (q, a, b, j) => { // q: where it is tried. a, b: the points that move for it
      for (let e = 0; e < vs.length; e++) { const v = vs[e], p = v.local(l1.set(q.x, q.y, q.z), l1), deep = v.out(p, .05, l2, false, near[e][j]); if (deep <= 0) continue; const d = Math.min(deep, .5); l2.applyQuaternion(v.q); const u = v.velAt(l3.set(q.x, q.y, q.z), l4);
        for (const m of [a, b]) { if (!m || m.fix) continue; const x = m.x - m.px - u.x * DT, y = m.y - m.py - u.y * DT, z = m.z - m.pz - u.z * DT, n = x * l2.x + y * l2.y + z * l2.z, into = Math.min(0, n), f = .97; m.x += l2.x * d; m.y += l2.y * d; m.z += l2.z * d; m.px = m.x - u.x * DT - (x - l2.x * n) * f - l2.x * (n - into); m.py = m.y - u.y * DT - (y - l2.y * n) * f - l2.y * (n - into); m.pz = m.z - u.z * DT - (z - l2.z * n) * f - l2.z * (n - into); } q.x += l2.x * d; q.y += l2.y * d; q.z += l2.z * d; }
    };
    for (let i = 0; i < N; i++) { const q = P[i], a = i ? P[i - 1] : k; if (i < N - 1) push(q, q, null, i * 2); if (seg > .7) for (const f of seg > 1.5 ? LINEL : LINES) { mid.x = a.x + (q.x - a.x) * f; mid.y = a.y + (q.y - a.y) * f; mid.z = a.z + (q.z - a.z) * f; push(mid, i ? a : null, q, i * 2 + 1); } }
    if (first) for (let i = 0; i < N - 1; i++) { const q = P[i]; q.r = .05; q.m = .3; for (const b of bs) if (Math.abs(q.x - b.pos.x) + Math.abs(q.z - b.pos.z) < 16) this.hitHull(q, b); for (const b of cs) if (Math.abs(q.x - b.pos.x) + Math.abs(q.z - b.pos.z) < 8) this.hitCrate(q, b); }
  },
  // The bag on its own: falls, blows about, floats, lies on a deck and catches on whatever is lashed there
  bag(l, d) {
    const E = l.end, k = l.top < 1 && l.A ? l.A : this.hook, w = this.wind, CAP = l.cap || 34; E.vx += (w.x * .15 - E.vx) * DT * .5; E.vz += (w.z * .15 - E.vz) * DT * .5; E.vy += (-G - E.vy * .35) * DT; const o = [E.x, E.y, E.z]; E.x += E.vx * DT; E.y += E.vy * DT; E.z += E.vz * DT; l.on = null;
    if (d > l.len) { if (d < CAP && E.vy < -1) l.len = d + .2; else if (l.len < CAP) l.len = Math.min(CAP, Math.max(l.len, d)); else { const c = Math.min(.09, d - l.len) / d; E.x += (k.x - E.x) * c; E.y += (k.y - E.y) * c; E.z += (k.z - E.z) * c; E.vx *= .9; E.vz *= .9; if (d - l.len < .2) E.vy = Math.max(E.vy, -2); } }
    for (const v of this.decks) { if (v.gone || v.pos.distanceTo(l3.set(E.x, E.y, E.z)) > v.half + 14) continue; const p = v.local(l1.set(E.x, E.y, E.z), l1), was = v.local(l2.set(...o), l2), y = v.floor(p.x, Math.max(p.y, was.y) + .4, p.z); if (y < -50) continue;
      for (const b of v.close(p, .1)) if (p.y < b.y1 && was.y < b.y1 + .1) { p.x = was.x; p.z = was.z; l.on = v; E.vx = E.vz = 0; break; } // jammed against something: the weak link will have to give
      if (p.y < y + .12) { p.y = y + .12; l.on = v; const u = v.velAt(l3.set(E.x, E.y, E.z), l4); E.vx += (u.x - E.vx) * .4; E.vz += (u.z - E.vz) * .4; E.vy = u.y; } if (l.on === v) v.world(p.x, p.y, p.z, l5), E.x = l5.x, E.y = l5.y, E.z = l5.z; }
    const s = this.sea.at(E.x, E.z, this.t, {}); if (!l.on && E.y < s.h) { E.y += (s.h - E.y) * .3; E.vy += (s.vy - E.vy) * .3; E.vx += (s.vx - E.vx) * .1; E.vz += (s.vz - E.vz) * .1; }
    if (!l.lay && (l.on || E.y < s.h + .3)) { l.lay = true; l.len = Math.min(CAP, d + 3); }
  },
  // Where the top of the guide line is. Dropped, it is in the winch operator's hand at the door and bears on the skid step. Once somebody below has taken it the top is made fast to the hook: it goes to the hook in half a second when the hook is near the door, and runs down the wire to it at 12 m/s when the hook is already further down. From then it is the hook, as it always was.
  lineTop(l) {
    const hk = this.hook; if (l.top === undefined) l.top = 1; if (l.top >= 1) { l.cap = 34; l.D = null; return hk; }
    const h = this.heli, A = l.A || (l.A = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, n: 0 }); l.age += DT; const a = Math.min(1, l.age / .4), S = h.point(l1.set(LINESILL[0] + (LINESKID[0] - LINESILL[0]) * a, LINESILL[1] + (LINESKID[1] - LINESILL[1]) * a, LINESILL[2]), l1), dist = Math.hypot(hk.x - S.x, hk.y - S.y, hk.z - S.z);
    if (l.clip) { l.len = Math.min(34, l.len + dist); /* the winch operator lets out the stretch from the skid step up to the hook with it */ l.top = 1; } /* made fast to the hook in the same step it is taken below: its top is never in mid-air between the door and the hook */ const u = l.top, x = S.x + (hk.x - S.x) * u, y = S.y + (hk.y - S.y) * u, z = S.z + (hk.z - S.z) * u;
    if (A.n++) { A.vx = (x - A.x) / DT; A.vy = (y - A.y) / DT; A.vz = (z - A.z) / DT; } else { A.vx = h.v.x; A.vy = h.v.y; A.vz = h.v.z; } A.x = x; A.y = y; A.z = z; l.cap = 34 + (1 - u) * dist; /* from the door it has the hook's depth further to go */
    if (u > 0) l.D = null; else { const D = h.point(l2.set(...LINESILL), l2), o = l.D || (l.D = { x: 0, y: 0, z: 0 }); o.x = D.x; o.y = D.y; o.z = D.z; } /* for the eye: the stretch from the sill down to the skid step */ return u >= 1 ? hk : A;
  },
  guidePull() { const l = this.line; if (!l || !l.by || !l.F) return; const k = this.hook, u = l.u, m = l.by; if (k.w) { k.ax += u[0] * l.F / k.m; k.ay += u[1] * l.F / k.m; k.az += u[2] * l.F / k.m; } const f = l.F * .6 / m.mass; for (const q of m.all) { q.ax -= u[0] * f; q.ay -= u[1] * f * .5; q.az -= u[2] * f; } },
  // Climbing at a ship's rail goes over it: a dive with empty hands, or a jump together with whoever is held
  atRail() { const s = this.swimmer, g = s.g; if (!g || !g.railed) return null; const l = g.local(s.f.hip, V()); if (g.edge) return g.edge(l); return g.width(l.z) - Math.abs(l.x) > 2.2 || l.y > 3 || l.y < -.5 ? null : l; },
  // What each button does right here for one swimmer: { key, label, at }, and dots for things a little further off
  asks(d) {
    return this.as(d, () => {
      const l = [], dots = [], s = d, o = s.own, add = (key, label, p, up = 0, done, name) => l.push({ key, label, done, name, at: { x: p.x, y: p.y + up, z: p.z } }), here = (key, label) => l.push({ key, label, row: true }), l2 = label => l.push({ key: 'act', label, row: true, done: o.aT > .1 ? Math.min(1, o.aT / .6) : undefined }) /* to do with the helicopter: a button and a word in a list, nothing in the picture */, out = { l, dots }; if (!this.over && s.down > 0 && s.mode === 'free' && o.fade === null && !this.rail.L && !this.rail.R && this.grip > .06) { const b = this.graspable('R', 1.6) || this.graspable('L', 1.6); if (b) add('use', 'Hold on', b.v.world(b.p.x, b.p.y, b.p.z, V())); return out; } if (this.over || s.down > 0 || o.fade !== null || s.mode === 'dead' || s.mode === 'held' || o.dive || this.t < (this.lockT || 0)) return out; const k = this.hook;
      if (s.mode === 'fly' || s.mode === 'gun') { if (this.doorstep) here('act', 'Step out'); return out; }
      if (s.mode === 'sill') { const low = this.ledge(s); { const step = !low && this.C.skid && !this.basket, l = this.lead, free = l === s || !l || l.mode === 'sill'; /* one button, one line (owner, 1 Jan): a tap grabs the hook, held it is the dive, and the ring round the button fills with the hold. Somebody else has the hook in their hand: there is nothing to take, and the line says only the dive */ if (step) l2(free ? 'Grab hook / hold to dive' : 'Hold to dive'); else here('act', low ? 'Step out' : 'Climb out'); if (!low && this.ropeTo(s)) here('use', 'Slide down'); } if (this.hasRaft()) here('mode', 'Push raft out'); return out; }
      if (s.mode === 'skid') { /* sat in the doorway with the hook in their hand: the winch takes them out. The same button puts it back, or held is the dive on the wire */ l2('Put hook back / hold to dive'); if (this.ropeTo(s)) here('use', 'Slide down'); if (this.solo) here('zoom2', 'Winch'); return out; }
      { const g = s.mode === 'off' || s.mode === 'free' ? this.snagNear() : null; if (g) { add('lift', { net: 'Hold to cut free', glass: 'Hold to break window', door: 'Hold to force gate', roof: 'Hold to cut free', hull: 'Hold to dive under' }[g.snag.kind], g.snag.at || g.f.c, 0, 1 - g.snag.left / g.snag.all); return out; } }
      if (s.mode === 'off') { const c = this.carry; if (!c && this.canClimb) here('act', 'Climb in'); if (this.solo) here('zoom2', 'Winch'); /* on the hook nothing is shown on the hook or the wire: what the swimmer can do there is a button and a word along the bottom */ if (c) this.latched || c.own || c.strop >= 1 ? add('lift', this.latched ? 'Unclip' : 'Clip on', c.f.c) : add('lift', c.strop > 0 || this.stropFor(c, s) !== null ? 'Hold to fit strop' : 'No strop', c.f.c, 0, c.strop || 0); else { const g = !this.basket && this.reachable(); if (g) add('use', 'Grab', g.f.c, 0, undefined, g.name); else if (s.g || s.wet > .1 || this.sat > .6) here('lift', this.basket ? 'Step out' : 'Unhook'); } return out; }
      if (s.mode !== 'free') return out; if (this.solo && !this.wireOff) here('zoom2', 'Winch'); /* on foot too: with nobody human flying, the winch is theirs wherever they are */ const door = this.doorGap(s) < 3 && this.L < 5, tow = this.tow, gap = this.hookGap(); if (this.rib && this.ribAsks(s, add)) return out; const seat = !tow && this.doorSeat && this.doorSeat(s); if (seat) here('act', seat === 'fly' ? "Pilot's seat" : 'Camera seat'); else if (door && !tow) here('act', 'Climb in'); else if (this.atRail()) add('act', tow ? 'Jump in' : 'Dive in', s.f.c, 1); else { const e = this.eaves(); if (e) add('act', 'Climb up', e.at, .2); }
      if (tow && this.basket && !tow.own) { if (gap <= 2.8 && !this.hung2 && !(this.lead && this.lead.mode === 'off')) add('lift', this.steady(s) ? 'Into the basket' : 'Basket swinging', k); } else if (tow) { if (gap <= 2.8 && !this.hung && !(this.lead && this.lead.mode === 'off')) tow.own || tow.strop >= 1 ? add('lift', 'Hook on', k, 0, undefined, tow.name) : add('lift', tow.strop > 0 || this.stropFor(tow, s) !== null ? 'Hold to fit strop' : 'No strop', tow.f.c, 0, tow.strop || 0); else if (!tow.own && !(tow.strop >= 1)) add('lift', tow.strop > 0 || this.stropFor(tow, s) !== null ? 'Hold to fit strop' : 'No strop', tow.f.c, 0, tow.strop || 0); } else { let b = null, bd = s.g ? s.g.rib ? 2.5 : 1.75 : 2; for (const m of [...this.people, ...this.swimmers]) { if (m === s || m.snag || m.own && s.g && s.g.rib && (m.g === s.g || m.own.helm) || !(m.own ? m.mode === 'free' : ['water', 'hull', 'deck'].includes(m.state))) continue; const n = m.f.c.distanceTo(s.f.c); if (n < bd) { bd = n; b = m; } } if (b) add('use', 'Hold', b.f.c, 0, undefined, b.name); else { const i = this.lineNear(); if (i >= 0) add('use', 'Guide line', this.lineAt(i), .2); else if ((!s.g || s.g.keel) && !this.rail.L && !this.rail.R) { const hh = s.g ? this.graspable('R') : this.handhold(); if (hh) add('use', 'Hold on', hh.v.world(hh.p.x, hh.p.y, hh.p.z, V()), .1); } } if (!this.lead && gap <= 2.7 && !this.hung) add('lift', this.basket ? 'Get in' : 'Clip on', k); } /* the hook's label is on the hook itself, not up the wire */
      if (this.hauling) { const at = s.f.hip; if (gap > 2.8 && !o.pull && !this.arm.R) add('use', 'Haul in', at, .25); if (s.g) add('mode', 'Let go', at, .25); }
      if (this.line && !this.line.by && this.lineNear() < 0) { const e = this.line.end; if (Math.hypot(e.x - s.f.c.x, e.y - s.f.c.y, e.z - s.f.c.z) < 18) dots.push({ x: e.x, y: e.y, z: e.z }); }
      if (gap > 2.8 && gap < 16) dots.push({ x: k.x, y: k.y, z: k.z }); return out;
    });
  },
  // In a flood: is there a roof edge low enough to pull yourself out of the water on to?
  eaves() {
    if (this.rib) { const e = this.gunwale(); if (e) return e; } if (this.rig) return this.ledgeOf(); if (!this.town) return this.boats && this.boats.length ? this.bilge() : null; const s = this.swimmer; if (!this.town || s.g || s.haul || s.wet < .25 || s.mode === 'off' && this.carry) return null; const c = s.f.c, lv = this.sea.at(c.x, c.z, this.t, {}).h;
    for (const d of this.town.roofs) { if (d.gone || Math.abs(c.x - d.pos.x) + Math.abs(c.z - d.pos.z) > d.hw + d.half + 3) continue; const l = d.local(c, V()), ex = Math.abs(l.x) - d.hw, ez = Math.abs(l.z) - d.half, e = Math.max(ex, ez); if (e > 1.1 || e < -.6) continue;
      const rise = d.pos.y + d.level(clamp(l.x, -d.hw, d.hw)) - lv; if (rise > 1.5 || rise < -.3) continue; const n = ex > ez ? V(-Math.sign(l.x), 0, 0) : V(0, 0, -Math.sign(l.z)); return { d, rise, at: d.world(clamp(l.x, -d.hw, d.hw), 0, clamp(l.z, -d.half, d.half), V()), n: n.applyQuaternion(d.q) }; }
    // A wall too high to reach over has a drainpipe near each corner, up as far as arms will take anyone. It needs both hands, so not with somebody in tow
    if (!this.tow && this.grip > .2) for (const d of this.town.roofs) { if (d.gone || !d.pipesAt || Math.abs(c.x - d.pos.x) + Math.abs(c.z - d.pos.z) > d.hw + d.half + 3) continue; const l = d.local(c, V()), rise = d.pos.y - lv; if (rise <= 1.5 || rise > 5.6) continue;
      for (const p of d.pipesAt) if (Math.hypot(l.x - p.x, l.z - p.z) < 1.5) return { d, rise, pipe: p, at: d.world(p.x, Math.min(-.3, l.y + 1.2), p.z, V()), n: V(-Math.sign(p.x), 0, 0).applyQuaternion(d.q) }; }
    return null;
  },
  // At sea: the round side of an upturned hull, where the steel lies back far enough for a hand and is low enough to reach from the water. That is the low side nearly all along, and the high side only towards the ends
  bilge() {
    const s = this.swimmer; if (this.tow || s.g || s.haul || s.wet < .25 || s.mode === 'off' && this.carry) return null; const c = s.f.c, lv = this.sea.at(c.x, c.z, this.t, W).h;
    for (const b of this.boats) { if (Math.abs(c.x - b.pos.x) + Math.abs(c.z - b.pos.z) > 19) continue; const v = b.keel || (b.keel = new Keel(b)); if (v.gone) continue; const l = v.local(c, V()), sd = l.x < 0 ? -1 : 1; let z = clamp(l.z, -HULL.half * .9, HULL.half * .9); if (Math.abs(l.z) > HULL.half + .5) continue; for (const q of this.people) if (q.state === 'hull') { const pl = v.local(q.f.c, l2); if (Math.abs(pl.x) < 4 && Math.abs(pl.z - z) < 1.1) z = clamp(pl.z + (l.z >= pl.z ? 1.1 : -1.1), -HULL.half * .9, HULL.half * .9); } /* they come up a good arm's length to one side of anybody sat on the hull, never through them */ if (sd > 0) z = z > -5.8 && z <= -4.6 ? -5.8 : z > -4.6 && z < -3.6 ? -3.6 : z >= 5.7 && z < 6.85 ? 6.85 : z > 4.7 && z < 5.7 ? 4.7 : z; /* hands go on two thirds of a metre either side of them: both clear of the plate's ends, or both on it */ /* clear of the tapered ends of the bilge keel: wholly on it or wholly off */ /* the bilge keel runs from 4.7 m aft of the middle to 5.8 m forward of it: they go up over it, or clear of its ends, never through the end of it */ let x = sd * (HULL.beam + .6), hx = 0, hy = 0, up = false;
      for (; x * sd > 0; x -= sd * .1) { const y = v.skin(x, z); if (y < -50) continue; if (!hx && v.nn.y >= .5) { hx = x; hy = y; } if (v.nn.y >= (sd > 0 && z >= -3.6 && z <= 4.7 ? .8 : .885) && !(sd > 0 && z >= -3.6 && z <= 4.7 && x > 2.2)) { up = true; break; } } /* and far enough above the plate that a fin pointing down the steel does not reach it */ /* over the bilge keel they stand up lower down, well short of the keel bar; past its ends the steel is steeper and boots only hold higher up */ /* hx: where a hand holds. x: a little further up, where boots do */
      if (!hx || !up) continue; const e = Math.abs(l.x) - Math.abs(hx); if (e > 2 || e < -.6) continue; const at = v.world(hx, hy, z, V()), rise = at.y - lv; if (rise > 1.5 || rise < -.3) continue; return { d: v, rise, at, n: V(-sd, 0, 0).applyQuaternion(b.q), to: V(x, 0, z), crawl: { sd, z, hx, xe: x, fin: sd > 0 && z >= -3.6 && z <= 4.7 } } /* fin: the bilge keel stands off the steel here, to take hold of and to step on */; } return null;
  },
  // Out of the water on to the hull on hands and feet. Every hold is a place on the hull itself, in the hull's own metres, and a hand or a boot that has taken one stays on it until it lets go for the next:
  // both hands on the bilge keel, a heave, a boot up on to it, then hand, boot, hand, boot up the round of the steel, and up on to the feet where boots hold. The body moves while a limb pulls or pushes and waits while one reaches
  hullPull() {
    for (const d of this.swimmers) { const m = d.haul, P = d.pins || (d.pins = {}), drop = j => { if (P[j]) { d.p[j].w = 1 / d.p[j].m; P[j] = null; } }, quit = () => { d.haul = null; d.p.hd.rr = 0; for (const j in P) drop(j); }; if (m) d.p.hd.rr = .45;
      d.kneeOut = false; d.elbowOut = !!m && !!m.d.keel; /* knees stay under them, pointing the way they face: nobody's hips open sideways */ if (!m || !m.d.keel) { for (const j in P) drop(j); continue; } if (this.t > m.end || m.d.gone || d.mode !== 'free' || d.down > 0) { quit(); continue; }
      const v = m.d, sd = m.sd, z = m.z, t = this.t, T = t - m.pt, rz = d.f.right.dot(l1.set(0, 0, 1).applyQuaternion(v.q)) < 0 ? -1 : 1, FIN = m.fin, shelf = x => FIN && x > 3 && x < 3.46 ? 1.227 + .45 * (x - 3) : -99; /* the top of the drawn plate: it runs out and up at 24 degrees to its edge at x 3.42 to 3.45 */ /* the top of the bilge keel as it is drawn: a plate standing 60 cm out of the low side, from the steel at 3.0 m out to its edge at 3.44 */
      const skin = (x, dz, r) => { const ya = v.skin(x, z + dz + .1), yb = v.skin(x, z + dz - .1), y = v.skin(x, z + dz), nx = v.nn.x, ny = v.nn.y, nz = ya > -50 && yb > -50 ? -(ya - yb) / .2 * ny : 0, l = Math.hypot(nx, ny, nz) || 1; return V(x + nx / l * r, y + ny / l * r, z + dz + nz / l * r); } /* stood off the steel along the way it really faces, with the way the hull narrows toward its ends */, hold = (j, x, dz) => { const arm = j[0] === 'a', r = Math.max(d.p[j].r, .16); return FIN && x > 3.02 ? V(Math.min(x, 3.36), shelf(Math.min(x, 3.36)) + r, z + dz) : skin(x, dz, r); };
      const side = j => (j[1] === 'R' ? 1 : -1), plant = (j, lp) => { lp.from = v.local(d.p[j], V()); lp.t0 = t; P[j] = lp; d.p[j].w = 0; } /* the hand or boot closes on its hold over a tenth of a second from where it was, so taking a hold never jerks the body */, next = ph => { m.ph = ph; m.pt = t; };
      const to = (j, lp, str = 1.2) => { if (FIN && lp.x > 3) { const l = v.local(d.p[j], l1), arm = j[0] === 'a', ov = m.ov || (m.ov = {}); if (!ov[j] && l.y < shelf(3.44) + (arm ? .03 : .22) && l.x < 3.44 + (arm ? .3 : .5)) lp = V(3.44 + (arm ? .24 : .3), shelf(3.44) + (arm ? .09 : .45), lp.z); else ov[j] = 1; } /* once it has come over the edge it never goes back round it */ /* a hand or a boot going on to the bilge keel comes round its edge from outboard, never up through it */ const w = v.world(lp.x, lp.y, lp.z, V()), q = d.p[j], e = Math.hypot(q.x - w.x, q.y - w.y, q.z - w.z), up = clamp((e - .06) / .12, 0, 1) * .17; /* lifted clear on the way and set down on the hold from above: nothing drags along the steel or the plate */ if (up) { v.skin(lp.x, lp.z); const n = l4.set(v.nn.y > .2 ? v.nn.x : 0, v.nn.y > .2 ? v.nn.y : 1, 0).applyQuaternion(v.q); w.addScaledVector(n, up); } d.reach(j[0] === 'a' ? 'arm' : 'leg', side(j), w, str, true); return e; };
      const at = x => { const ys = v.skin(x, z), ny = v.nn.y, y = Math.max(ys, shelf(x)); return [x, y > -50 ? y + (ys >= shelf(x) ? clamp(.31 / Math.max(.3, ny), .54, .66) : .54) /* on steep steel the body is carried further off it, so the head stays clear */ : m.h0[1] + .56 - .8 * sd * (x - m.h0[0])]; }, BAR = sd > 0 && z > -6.4 && z < 8.15, ride = x => { const h = at(x + sd * .42); if (!BAR || x >= 1.9) return [h, [x, at(x)[1] + .14]]; const cx = Math.min(1.9, h[0]), dx = h[0] - cx; return [h, [cx, h[1] + Math.sqrt(Math.max(0, .1764 - dx * dx)) * .95]]; }; /* near the keel bar the chest goes no further: the hips come up under it and they kneel up, head clear of the bar */ let hip, chest, n = 0, fwd = l3.set(-sd, 0, 0), kick = false; /* ride(x): where the hips and the chest are carried with the chest over x */
      const H0 = m.h0 || (m.h0 = FIN ? [3.42, shelf(3.42)] : [m.hx, v.skin(m.hx, z)]), grip = dz => FIN ? V(H0[0] + .1, H0[1] + .11, z + dz) : skin(m.hx, dz, .16); /* on the bilge keel the hands hook over its outer top corner */
      if (m.ph === 'lunge') { // a kick, and both hands go up for the bilge keel
        hip = FIN ? [H0[0] + sd * .52, H0[1] - .68] : [H0[0] + sd * .54, H0[1] - .72]; chest = FIN ? [H0[0] + sd * .62, H0[1] - .16] : [H0[0] + sd * .52, H0[1] - .22]; /* under the bilge keel they hang leaning back, hips in and shoulders out, so the head comes up outboard of its edge */ kick = d.wet > .1 || T < 1;
        for (const j of ['aR', 'aL']) if (!P[j]) { const lp = grip(side(j) * rz * (FIN ? .66 : .72)), w = v.world(lp.x, lp.y, lp.z, l2); if (Math.hypot(d.p[j].x - w.x, d.p[j].y - w.y, d.p[j].z - w.z) > .85) d.hands(side(j), side(j) * .56, .74, .3, .9); /* still swimming in: arms up and wide of the head, not through it */ else if (to(j, lp, 1.5) < .2 && (!FIN || v.local(d.p[j], l1).y > lp.y - .04)) { plant(j, lp); this.emit('hold', d.f.c, .6); } } /* a hand closes on the bilge keel from above its top, never from beside its edge */ for (const s of [-1, 1]) d.feet(s, s * .3, -.62 + .16 * Math.sin(t * 13 + s), .1 * Math.cos(t * 13 + s), .9);
        if (P.aR && P.aL || T > (FIN ? 2.8 : 1.8) && (P.aR || P.aL)) next('heave'); else if (T > (FIN ? 3.2 : 2.2)) { quit(); this.emit('slip', d.f.c, 1); continue; }
      } else if (m.ph === 'heave') { // the arms pull the chest up over the hands
        const k = Math.min(1, T / .5), k2 = clamp((T - .5) / .4, 0, 1), e = ride(H0[0]); hip = [H0[0] + sd * (.52 + .06 * k), H0[1] - .68 + .56 * k]; chest = [H0[0] + sd * .66, H0[1] - .14 + .56 * k]; if (!FIN) { hip = [H0[0] + sd * (.54 - .1 * k), H0[1] - .72 + .6 * k]; chest = [H0[0] + sd * (.52 - .22 * k), H0[1] - .22 + .6 * k]; } else if (k2) { hip = [hip[0] + (e[0][0] - hip[0]) * k2, hip[1] + (e[0][1] - hip[1]) * k2]; chest = [chest[0] + (e[1][0] - chest[0]) * k2, chest[1] + (e[1][1] - chest[1]) * k2]; } /* straight up outboard of the edge until the shoulders are over the hands, and only then in over it */ for (const j of ['aR', 'aL']) if (!P[j]) { const lp = grip(side(j) * rz * (FIN ? .66 : .72)); if (to(j, lp, 1.5) < .2 && (!FIN || v.local(d.p[j], l1).y > lp.y - .04)) plant(j, lp); } for (const s of [-1, 1]) d.feet(s, s * .22, -.7, .12, .5);
        if (T > (FIN ? 1 : .6)) { next('reach'); m.cx = H0[0]; m.n = 0; }
      } else if (m.ph === 'reach' || m.ph === 'pull') { // one hand or boot at a time lets go and takes the next hold up; then the others pull and push the body after it. The chest stays just behind the hands, so no hold is ever out of reach
        const far = sd * m.xe - .5, spot = j => { const arm = j[0] === 'a', o = arm ? P[j === 'aL' ? 'aR' : 'aL'] : null; return hold(j, arm ? sd * Math.max(far, BAR ? 1.25 : -99, sd * (o ? o.x : m.h0[0]) - .3) : sd * Math.min(sd * m.h0[0], sd * (m.cx + sd * (BAR && m.cx < 1.95 ? .54 : .82))), side(j) * rz * (arm ? .66 : .26)); }; if (!m.j) { const hp = ride(m.cx)[0], need = o => { const q = P[o], lp = spot(o); return q && Math.abs(q.x - lp.x) < .06 ? -1 : !q ? 9 : Math.hypot(q.x - hp[0], q.y - hp[1]); }, fr = need('fR'), fl = need('fL'), f = fr >= fl ? 'fR' : 'fL', a = !P.aL || P.aR && sd * P.aL.x > sd * P.aR.x ? 'aL' : 'aR'; m.j = m.n && Math.max(fr, fl) > .75 && sd * m.cx + .82 <= sd * m.h0[0] + .06 || BAR && m.cx < 1.95 ? f : a; /* the legs trail behind until the hips are far enough up for a boot to go on behind them with the knee under the body: one knee up at a time, never both folded under */ if (BAR && m.cx < 1.95) { drop('aR'); drop('aL'); } } /* a leg left too far behind comes up before the next hand goes on */ const j = m.j, arm = j[0] === 'a', lp = spot(j), same = P[j] && Math.abs(P[j].x - lp.x) < .06;
        if (m.ph === 'reach') { [hip, chest] = ride(m.cx); if (same) { m.n++; m.j = null; m.pt = t; if (m.n > 60) { quit(); continue; } } else { if (P[j]) { drop(j); m.pt = t; } const e = to(j, lp), T1 = t - m.pt; if (e < .12 && T1 > .06 || e < .2 && T1 > .2 || e < .36 && T1 > .6) { plant(j, lp); m.c0 = m.cx; m.c1 = arm ? (P.aL && P.aR ? (P.aL.x + P.aR.x) / 2 : lp.x) : BAR && m.cx < 1.95 ? Math.max(m.xe - sd * .3, m.cx - sd * .28) : m.cx; next('pull'); } /* knelt up near the keel bar, with no hand on the steel, each boot that goes up takes the body with it */ else if (T1 > (arm ? 1.2 : 1.8)) { quit(); this.emit('slip', d.f.c, 1); continue; } } }
        else { const k = Math.min(1, T / .16); [hip, chest] = ride(m.c0 + (m.c1 - m.c0) * k); const w = v.world(hip[0], hip[1], z, l1); if (k >= 1 && (T > .32 || Math.hypot(w.x - d.f.hip.x, w.y - d.f.hip.y, w.z - d.f.hip.z) < .3)) { m.cx = m.c1; m.n++; m.j = null; next(sd * (m.cx + sd * .42 - m.xe) <= .135 ? 'feet' : 'reach'); } }
        for (const o of ['aR', 'aL', 'fR', 'fL']) if (!P[o] && o !== j) { if (o[0] === 'a') d.hands(side(o), side(o) * .46, .36, .34, .9); else d.feet(side(o), side(o) * .26, -.68, .06, .5); } fwd.set(-sd * .5, -.8, 0);
      } else { // both boots under them, hands off, and up
        const pre = T < .3, j = pre ? null : T < .55 ? 'fR' : T < .8 ? 'fL' : null, k0 = clamp(T / .3, 0, 1), k = clamp((T - .8) / .55, 0, 1), y = v.skin(m.xe, z); hip = [m.xe, y + .54 + .34 * k0 + (d.tall * .97 - .88) * k]; /* first the hips come up off the steel with the boots still behind them, then one boot at a time steps up under them, then they straighten: never folded with heels under the seat */ chest = [m.xe - sd * .42 * (1 - .45 * k0) * (1 - k), hip[1] + .06 + .28 * k0 + .17 * k]; /* the chest comes up with the hips, so a knee stepping up has room under it */ if (BAR && chest[0] < Math.min(1.9, m.xe)) { chest[0] = Math.min(1.9, m.xe); const dx = hip[0] - chest[0]; chest[1] = hip[1] + Math.max(.06 + .45 * k, Math.sqrt(Math.max(0, .1764 - dx * dx)) * .95); }
        for (const o of ['fR', 'fL']) { const lp = skin(m.xe + sd * (o === 'fR' ? .06 : -.06), side(o) * rz * .24, Math.max(d.p[o].r, .125)); if (pre) continue; if (o === j) { drop(o); to(o, lp); } else if (!P[o] || j === null && !m.stood) plant(o, lp); } if (j === null && !pre) m.stood = true;
        if (T > .3) for (const o of ['aR', 'aL']) { drop(o); d.hands(side(o), side(o) * .5, .42, .22, 1); } if (T > 1.9 && (T > 2.8 || d.f.hip.y - v.world(hip[0], hip[1], z, l1).y > -.07)) { quit(); continue; } /* not until they are really up on straight legs */ if (k < .5) fwd.set(-sd * .5, -.8, 0);
      }
      for (const j of ['aR', 'aL', 'fR', 'fL']) if (P[j]) d.reach(j[0] === 'a' ? 'arm' : 'leg', side(j), d.p[j], 1, true); /* a limb that is planted still holds its elbow or knee where it belongs: out to the side for an arm, under the body for a leg, not wherever it falls */
      for (const j in P) if (P[j]) { const q = d.p[j], o = P[j], e = o.from ? clamp((t - o.t0) / .1, 0, 1) : 1, w = e < 1 ? v.world(o.from.x + (o.x - o.from.x) * e, o.from.y + (o.y - o.from.y) * e, o.from.z + (o.z - o.from.z) * e, l1) : v.world(o.x, o.y, o.z, l1), u = v.velAt(w, l2); q.x = q.px = w.x; q.y = q.py = w.y; q.z = q.pz = w.z; q.vx = u.x; q.vy = u.y; q.vz = u.z; n++; }
      if (!n && !kick) continue; /* nothing in hand and nothing to kick against: they are just falling */ const p = d.p, u = v.velAt(d.f.hip, l2), up = l4.set(chest[0] - hip[0], chest[1] - hip[1], 0).normalize().applyQuaternion(v.q); d.orient(up, fwd.applyQuaternion(v.q).normalize(), 70, 12);
      for (const [L, R, c, k] of [[p.hL, p.hR, hip, 1], [p.sL, p.sR, chest, .8]]) { const w = v.world(c[0], c[1], z, l1), x = w.x - (L.x + R.x) / 2, y = w.y - (L.y + R.y) / 2, e = w.z - (L.z + R.z) / 2, lim = kick && !n ? (FIN ? 46 : 34) : 60; /* the bilge keel stands higher out of the water than the bare steel: it takes a harder kick to get both hands over its edge */ for (const q of [L, R]) { q.ax += clamp(x * 80 - (q.vx - u.x) * 13, -lim, lim) * k; q.ay += clamp(y * 80 - (q.vy - u.y) * 13, -lim, lim) * k + (n ? G * .85 : 0); q.az += clamp(e * 80 - (q.vz - u.z) * 13, -lim, lim) * k; } }
      for (let it = 0; it < 3; it++) for (const [a, b, r] of [[p.kL, p.kR, m.ph === 'feet' ? .48 : .42], [p.fL, p.fR, m.ph === 'reach' || m.ph === 'pull' ? .38 : .46], [p.kL, p.fR, m.ph === 'feet' ? .44 : .36], [p.kR, p.fL, m.ph === 'feet' ? .44 : .36], [p.hd, p.eL, .63], [p.hd, p.eR, .63], [p.hd, p.aL, .6], [p.hd, p.aR, .6]]) { const x = b.x - a.x, y = b.y - a.y, e = b.z - a.z, l = Math.hypot(x, y, e) || 1; if (l >= r || !(a.w + b.w)) continue; const g = (r - l) / l * .9, wa = a.w / (a.w + b.w), wb = 1 - wa; a.x -= x * g * wa; a.y -= y * g * wa; a.z -= e * g * wa; a.px -= x * g * wa; a.py -= y * g * wa; a.pz -= e * g * wa; b.x += x * g * wb; b.y += y * g * wb; b.z += e * g * wb; b.px += x * g * wb; b.py += y * g * wb; b.pz += e * g * wb; } /* one leg never goes through the other, and no arm goes through the head: knees, boots, elbows, hands and the helmet keep their own width apart */
      for (const sg of [-1, 1]) { const q = p[sg < 0 ? 'eL' : 'eR'], F = d.f, e = .36 - sg * ((q.x - (p.sL.x + p.sR.x) / 2) * F.right.x + (q.y - (p.sL.y + p.sR.y) / 2) * F.right.y + (q.z - (p.sL.z + p.sR.z) / 2) * F.right.z); if (e > 0 && q.w) { const g = sg * e * .5; q.x += F.right.x * g; q.y += F.right.y * g; q.z += F.right.z * g; q.px += F.right.x * g; q.py += F.right.y * g; q.pz += F.right.z * g; } } /* elbows stay outboard of the chest, never under it */
      for (const sg of [-1, 1]) { const q = p[sg < 0 ? 'kL' : 'kR'], h = p[sg < 0 ? 'hL' : 'hR'], F = d.f, x = q.x - h.x, y = q.y - h.y, z = q.z - h.z, lat = x * F.right.x + y * F.right.y + z * F.right.z, e = Math.abs(lat) - .52 * Math.hypot(x, y, z); if (e > 0 && q.w) { const g = -Math.sign(lat) * e; q.x += F.right.x * g; q.y += F.right.y * g; q.z += F.right.z * g; q.px += F.right.x * g; q.py += F.right.y * g; q.pz += F.right.z * g; } } /* no splits: a thigh never points more than about 40 degrees out to the side of straight ahead */
      if (n) for (const q of [p.hd, p.nk, p.eL, p.eR, p.kL, p.kR]) q.ay += G * .6; /* held up by the limbs that are planted, not by the air */
      // The steel, the bilge keel plate and the keel bar are solid to every part of them, at the size it is drawn: whatever is nearer than its own thickness is pushed off, joints and the middles of limbs alike
      { const out = (q, r) => { const l = v.local(q, l1); let pen = 0, nx = 0, ny = 1, nz = 0; { const dd = v.off(l, l6), e = r - dd; if (dd < .8 && e > pen) { pen = e; nx = l6.x; ny = l6.y; nz = l6.z; } }
          const seg = (ax, ay, bx, by, w) => { const ux = bx - ax, uy = by - ay, k = clamp(((l.x - ax) * ux + (l.y - ay) * uy) / (ux * ux + uy * uy), 0, 1), ex = l.x - ax - ux * k, ey = l.y - ay - uy * k, el = Math.hypot(ex, ey), e = r + w - el; if (e > pen) { pen = e; nz = 0; if (el > .01) { nx = ex / el; ny = ey / el; } else { nx = -uy; ny = ux; const h = Math.hypot(nx, ny); nx /= h; ny /= h; if (ny < 0) { nx = -nx; ny = -ny; } } } };
          if (l.z > -4.75 && l.z < 5.8) seg(2.871, 1.102, 3.445, 1.36, .068); if (l.z > -6.4 && l.z < 8.15) seg(.68, 2.22, .86, 2.8, .15); if (pen <= 0) return null; return [pen, l5.set(nx, ny, nz).applyQuaternion(v.q)]; };
        const R = { hd: .48, nk: .12, sL: .2, sR: .2, hL: .23, hR: .23, eL: .14, eR: .14, aL: .15, aR: .15, kL: .19, kR: .19, fL: .13, fR: .13 }, push = (qs, at, r) => { const o = out(at, r); if (!o) return; const [pen, nw] = o; for (const q of qs) { if (!q.w) continue; const vn = (q.vx - u.x) * nw.x + (q.vy - u.y) * nw.y + (q.vz - u.z) * nw.z, A = clamp(pen * 2600 - vn * 50, 0, 240); q.ax += nw.x * A; q.ay += nw.y * A; q.az += nw.z * A; const tol = q === p.hd ? .05 : q === p.aL || q === p.aR ? .01 : q === p.fL || q === p.fR ? .03 : q === p.eL || q === p.eR ? .02 : q === p.kL || q === p.kR ? .03 : 9; if (qs.length === 1 && pen > tol) { const e = Math.min(q === p.hd ? .08 : q === p.aL || q === p.aR ? .14 : .06, pen - tol); q.x += nw.x * e; q.y += nw.y * e; q.z += nw.z * e; q.px += nw.x * e; q.py += nw.y * e; q.pz += nw.z * e; if (vn < 0) { q.vx -= nw.x * vn; q.vy -= nw.y * vn; q.vz -= nw.z * vn; } } else if (qs.length === 2 && pen > .03) { const e = Math.min(.04, pen - .03) * .7; q.x += nw.x * e; q.y += nw.y * e; q.z += nw.z * e; q.px += nw.x * e; q.py += nw.y * e; q.pz += nw.z * e; } /* and the middle of a thigh or a shin no more than the joints at its ends */ /* a helmet, a glove or a boot does not go into steel however hard the sea throws them at it or the arm drives it */ } };
        for (const j in R) push([p[j]], p[j], R[j]); for (const [a, b, r] of [[p.sL, p.eL, .14], [p.eL, p.aL, .12], [p.sR, p.eR, .14], [p.eR, p.aR, .12], [p.hL, p.kL, .18], [p.kL, p.fL, .14], [p.hR, p.kR, .18], [p.kR, p.fR, .14], [p.sL, p.sR, .2], [p.hL, p.hR, .19], [p.sL, p.hL, .19], [p.sR, p.hR, .19]]) for (const k of [.15, .33, .5, .67, .85]) push([a, b], l3.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k), r);
        for (const j of ['fL', 'fR']) { const q = p[j], l = v.local(q, l1), on = P[j] || (m.ph === 'feet' || m.j === j ? l : null) /* a boot on its way to a hold already lies the way it will stand, so its blade never comes down point first */, y = v.skin(l.x, l.z); q.toe = q.toe || V(); q.sole = q.sole || V(); q.sole.set(0, 0, 0); if (on && FIN && on.x > 3.02 && l.z > -4.75 && l.z < 5.8) { l4.set(.2, .09, side(j) * rz).normalize().applyQuaternion(v.q); q.toe.lerp(l4, .25).normalize(); q.sole.set(-.41, .91, 0).applyQuaternion(v.q); continue; } /* on the bilge keel, or on the steel just above it: the fin lies out over the plate, not down through it */ else if (on && y > -50) { v.off(l, l6); const nw = l5.copy(l6).applyQuaternion(v.q), kf = m.ph === 'feet' ? clamp((T - .8) / .55, 0, 1) : 0, dn = l4.set(sd * .25 * (1 - kf) - sd * kf, 0, side(j) * rz * (1 - .6 * kf)).applyQuaternion(v.q); /* as they straighten up the toes swing round to point up the hull, a little out, the way they will stand */ dn.addScaledVector(nw, -dn.dot(nw)).normalize(); q.toe.lerp(dn, .25).normalize(); q.sole.copy(nw); continue; } /* crawling, the boots are turned out like a duck's and the blades lie flat on the steel beside them: it is the boot that pushes, not the tip of a blade */ /* sole: which way the sole of a planted boot faces away from what it stands on, so the boot and fin lie flat whichever way the shin leans */ else if (m.ph === 'lunge' || m.ph === 'heave') { const kn = p[j === 'fL' ? 'kL' : 'kR']; l4.set(sd * .6, .2, 0).applyQuaternion(v.q); l4.x += (q.x - kn.x) * 2.2; l4.y += (q.y - kn.y) * 2.2; l4.z += (q.z - kn.z) * 2.2; q.toe.lerp(l4.normalize(), .25).normalize(); } /* kicking under the hull: each blade follows its own shin, bent away from the steel, so the two never cross */ else { const kn = p[j === 'fL' ? 'kL' : 'kR']; l4.set(q.x - kn.x, q.y - kn.y, q.z - kn.z).normalize(); q.toe.lerp(l4, .25).normalize(); } } /* fins lie along what the boot stands on: out along the plate, down the steel behind them, and up the steel once they stand; a boot in the air carries its fin level, clear of both */ }
    }
  },
  haulOut() {
    const e = this.eaves(); if (!e) return false; if (e.pipe) { const s = this.swimmer, p = e.pipe; s.haul = { d: e.d, x: Math.sign(p.x) * (e.d.hw - 1), z: clamp(p.z, 1.2 - e.d.half, e.d.half - 1.2), end: this.t + 5 + e.rise * 1.5, from: this.t, pipe: p, y: s.f.hip.y }; this.rail.L = this.rail.R = null; s.brace = 0; s.own.float = false; this.lockT = this.t + .6; this.emit('climb', s.f.c, 1); return true; }
    if (e.crawl) { const s = this.swimmer; s.haul = { d: e.d, ...e.crawl, ph: 'lunge', pt: this.t, from: this.t, end: this.t + 20 }; this.rail.L = this.rail.R = null; s.brace = 0; s.own.float = false; this.lockT = this.t + .6; this.emit('climb', s.f.c, 1); return true; } /* an upturned hull: hand over hand, alone, in hullPull */
    const s = this.swimmer, l = e.d.local(e.at, V()).addScaledVector(e.d.local(e.at.clone().add(e.n), V()).sub(e.d.local(e.at, V())), .8);
    [s, ...this.tows].forEach((d, i) => d.haul = { d: e.d, x: l.x, z: l.z, end: this.t + 2 + i * .5, from: this.t + i * .45 }); this.rail.L = this.rail.R = null; s.brace = 0; this.lockT = this.t + .6; this.emit('climb', s.f.c, 1); return true; // arms over the edge, then the rest: town.js does the pulling
  },
  overboard() {
    const s = this.swimmer, g = s.g, l = this.atRail(); if (!l) return false; const side = l.x < 0 ? -1 : 1;
    const o = (g.edge ? V(l.nx, 0, l.nz) : V(side, 0, 0)).applyQuaternion(g.q).setY(0).normalize(), all = [s, ...this.tows]; for (const d of all) { d.leap = true; d.leapEnd = this.t + 1.5; for (const q of d.all) { q.vx = s.f.v.x * .3 + o.x * 4.6; q.vz = s.f.v.z * .3 + o.z * 4.6; q.vy = Math.max(0, s.f.v.y) + 4.4; } }
    this.rail.L = this.rail.R = null; s.brace = 0; this.lockT = this.t + .6; if (all.length === 1) { s.own.dive = { t: 0, o, th: 0 }; s.g = null; } this.emit('climb', s.f.c, 1); return true;
  },
  towStep() {
    for (const d of [this.swimmer, ...this.tows]) if (d.leap && (d.wet > .2 || this.t > d.leapEnd)) d.leap = false;
    for (const s of this.towLinks) s.l += clamp((s.goal - s.l) * .08, -.014, .02); /* drawn in by the hand at an easy pace */
    for (const d of this.tows) if (d.f.c.distanceTo(this.swimmer.f.c) > 3) { this.loosen(d); this.freed(d); }
  },
  hungStep() {
    if (this.hung2 && this.hung2.state !== 'hung') { this.hung2 = null; this.links2 = []; } if (!this.hung && this.hung2 && !this.carry) { this.hung = this.hung2; this.links = this.links2.slice(0, this.hung2.dog ? 4 : 7); this.hung2 = null; this.links2 = []; this.boardT = 0; } /* the second one in the basket is next out of it */
    const d = this.hung; if (!d) return; for (const s of this.links) if (s.goal) s.l += clamp((s.goal - s.l) * .08, -.03, .012); for (const s of this.links2) if (s.goal) s.l += clamp((s.goal - s.l) * .08, -.03, .012);
    if (this.home(d) && this.space) { this.boardT += DT; if (this.boardT > .35) { this.links = []; this.hung = null; this.seat(d); this.emit('aboard', d.f.c, 1); } } else this.boardT = 0;
  },

  // ---- The lighthouse rock: hover low over the pad and people get out one at a time ----
  unload() {
    const b = this.base; if (!b) return; const h = this.heli, l = b.local(h.pos, l1); this.onPad = Math.abs(l.x) < 5.5 && Math.abs(l.z - b.pad) < 7 && l.y < (this.wx.base ? 7.6 : 6.6) && Math.hypot(h.v.x, h.v.z) < 4;
    if (this.onPad) { this.fuel = Math.min(this.fuelMax, this.fuel + 14 * DT); this.padT += DT; const d = this.people.find(d => d.state === 'aboard'); if (d && this.padT > 1) { this.padT = 0; this.getOut(d); } } else this.padT = .6;
    for (const d of [this.carry, this.hung]) if (d && d.g === b && d.wet < .1) { if (d === this.carry) { this.carry = null; this.straps = null; } else this.hung = null; this.links = []; this.arrive(d); } // or lower them straight onto the deck
    if (this.hung2 && this.hung2.g === b && this.hung2.wet < .1) { const d = this.hung2; this.hung2 = null; this.links2 = []; this.arrive(d); }
  },
  getOut(d) { d.state = 'leaving'; this.emit('climb', d.f.c, 1); const b = this.base, l = b.local(this.heli.pos, l1); this.glide(d, V(3.1, -1.5, .5), V(1, 0, 0), .65, () => { d.seat = null; d.p.hL.w = 1 / d.p.hL.m; d.p.hR.w = 1 / d.p.hR.m; this.arrive(d); }); },
  arrive(d) { d.state = 'safe'; d.ves = this.base; d.spot = V(0, 0, this.base.house.z1 + .5); d.safeT = 0; this.emit('safe', d.f.c, 1); },

  // ---- Containers in the sea: they float for a while, then go down ----
  drift(t) {
    for (const b of this.adrift) {
      if (b.gone) continue; const age = t - b.t0, full = clamp(1 - age / 55, 0, 1); for (const l of CPTS) { const p = b.point(l, l1), w = this.sea.at(p.x, p.z, t, W), sub = clamp((w.h - p.y) / 1.4 + .5, 0, 1); if (!sub) continue; const v = b.velAt(p, l2), c = b.m * .22 * sub; b.push((w.vx - v.x) * c, sub * b.m * G * (.1 + .16 * full) + (w.vy - v.y) * c, (w.vz - v.z) * c, p); if (w.vy - v.y > 4 && Dice.roll() < .3) this.emit('splash', { x: p.x, y: w.h, z: p.z }, 3.5); }
      b.f.y -= b.m * G; b.tq.addScaledVector(b.w, -b.m * .5); b.step(DT);
      /* the ship is as solid to it as before it broke loose: on her deck it rests and slides until the water lifts it clear, and against her side it is kept out */
      const S = this.tanker; if (S && !S.gone) { const p = S.local(b.pos, l1), w = S.width(clamp(p.z, -S.half, S.half)) + BOX.x; if (Math.abs(p.z) < S.half + BOX.z && Math.abs(p.x) < w && p.y > -S.deep - 2 && p.y < BOX.y / 2) { const top = p.y > -1.4, d = top ? BOX.y / 2 - p.y : w - Math.abs(p.x); l2.set(top ? 0 : p.x < 0 ? -1 : 1, top ? 1 : 0, 0).applyQuaternion(S.q); b.pos.addScaledVector(l2, Math.min(d, .3)); const rv = S.velAt(b.pos, l3), vn = (b.v.x - rv.x) * l2.x + (b.v.y - rv.y) * l2.y + (b.v.z - rv.z) * l2.z; if (vn < 0) b.v.addScaledVector(l2, -vn); if (top) { b.v.x += (rv.x - b.v.x) * .03; b.v.z += (rv.z - b.v.z) * .03; b.w.multiplyScalar(.9); } } }
      b.qi.copy(b.q).conjugate(); if (b.pos.y < -30) b.gone = true;
      const h = this.heli; if (b.pos.distanceTo(h.pos) < 4.6) { h.v.y += .15; if (!this.over && t - (this.bumpT ?? -9) > .5) { this.damage(.04, 'hit'); this.bumpT = t; } }
    }
  },
  hitCrate(q, b) {
    const p = l1.set(q.x - b.pos.x, q.y - b.pos.y, q.z - b.pos.z).applyQuaternion(b.qi), r = q.r, x = BOX.x + r - Math.abs(p.x), y = BOX.y / 2 + r - Math.abs(p.y), z = BOX.z + r - Math.abs(p.z); if (x <= 0 || y <= 0 || z <= 0) return; const m = Math.min(x, y, z), n = l2.set(m === x ? Math.sign(p.x) : 0, m === y ? Math.sign(p.y) : 0, m === z ? Math.sign(p.z) : 0).applyQuaternion(b.q), d = Math.min(q.doll ? .03 : .1, m); q.x += n.x * d; q.y += n.y * d; q.z += n.z * d; ease_(q, n, d);
  },

  // ---- How people behave on a deck, in a raft, in hand or on the hook ----
  // One function per branch (below), so that one way of standing, sitting or being held can be changed without touching the others.
  folk(d, t, to) {
    if (d.state === 'rib') return this.riding(d, t); const sw = d.state === 'held' ? d.by : this.nearest(d.f.c), D2 = sw.own.dir2, wet = d.wet;
    if (this.fallen(d)) return this.folkDown(d, t, sw, wet);
    if (d.state === 'raft') return this.folkRaft(d, t, to);
    if (d.state === 'hung' && d.g && wet < .3 && !d.hurt && !this.basket && d.gap < d.tall + .1 && !(d.g.keel)) return this.folkHookedOnDeck(d, t, to);
    if (d.state === 'hung') return this.folkHung(d, t, to);
    if (d.state === 'held') return this.folkHeld(d, t, to, sw, D2, wet);
    return this.folkOnDeck(d, t, to, sw, wet);
  },
  // Off their feet: still on the rail, washed into the water, or dragged along the deck by a rescuer
  folkDown(d, t, sw, wet) { if (d.state === 'deck' && d.grips && d.hangs && d.g === d.ves && t - (d.swept ?? -9) < 3.5) this.cling(d, d.g, d.grips); /* off their feet, but they still have the rail */ else if (d.state === 'deck' && wet > .35) d.state = 'water'; if (d.hurt && d.state === 'held' && d.g) { const k = this.helped(d, sw) ? 30 : 2.4, v = sw.f.v; for (const q of d.all) { q.ax += clamp((v.x - q.vx) * k, -60, 60); q.az += clamp((v.z - q.vz) * k, -60, 60); } } /* dragged along the deck: a dead weight for one, and no trouble with someone on the other side */ },
  // Sat in the raft, hands to its side
  folkRaft(d, t, to) {
    const r = d.raft, a = d.place6 * 1.047, p = r.world(Math.cos(a) * 1.15, .3, Math.sin(a) * 1.15, l3).clone(), v = r.velAt(p, l4).clone(), k = d.raftT = Math.min(1, (d.raftT || 0) + DT); if (d.dog) d.orient(l5.copy(to).setY(.5).normalize(), V(0, -1, 0), 50, 10); else d.orient(UP, to, 60, 12); d.pose('sit', t);
    for (const q of [d.p.hL, d.p.hR]) { const m = 90 * k; q.ax += clamp((p.x - q.x) * 150 - (q.vx - v.x) * 17, -m, m); q.ay += clamp((p.y - q.y) * 150 - (q.vy - v.y) * 17, -60, m) + G * 2; q.az += clamp((p.z - q.z) * 150 - (q.vz - v.z) * 17, -m, m); }
  },
  // On the hook, with their feet still on the deck: they stand, hands on the strop, and step along if the cable draws them aside. It has to lift them, or be snatched, to take them off their feet
  folkHookedOnDeck(d, t, to) {
    const f = d.f; const k = this.hook, x = k.x - f.c.x, z = k.z - f.c.z, n = Math.hypot(x, z), v = n > .45 ? Math.min(2.2, (n - .3) * 1.6) : 0; this.walk(d, n ? x / n * v : 0, n ? z / n * v : 0, to); this.legs(d, t, 0, d.dog ? undefined : { [-1]: V(k.x, Math.min(k.y, f.c.y + .75) - .1, k.z).addScaledVector(f.right, -.07), [1]: V(k.x, Math.min(k.y, f.c.y + .75) - .16, k.z).addScaledVector(f.right, .07) });
  },
  // Lifted on the hook
  folkHung(d, t, to) { d.orient(null, to, 12, 5); d.pose(d.dog || this.basket ? 'sit' : 'hang', t, .9); },
  // In a rescuer's hand: led along a deck, fighting them in the water, towed on their back, or (the dog) paddling beside them
  folkHeld(d, t, to, sw, D2, wet) {
    const f = d.f, hold = { [-d.side]: d.side < 0 ? sw.p.aL : sw.p.aR }, r = sw.f.right, back = d.g && sw.pace > .8 ? .45 : 0, gx = sw.f.c.x + r.x * d.side * .85 - sw.f.fwd.x * back - f.c.x, gz = sw.f.c.z + r.z * d.side * .85 - sw.f.fwd.z * back - f.c.z;
    if (d.g && wet < .3) this.heldOnDeck(d, t, to, sw, D2, hold, gx, gz); else if (d.fight > 0) this.heldFighting(d, t, to, sw); else if (!d.dog) this.heldOnBack(d, t, to, sw, D2, r); else this.heldBeside(d, t, to, sw, gx, gz, wet);
  },
  heldOnDeck(d, t, to, sw, D2, hold, gx, gz) { const f = d.f; const v = d.g.velAt(f.hip, l4), k = 5; let x = gx * k + sw.f.v.x - v.x, z = gz * k + sw.f.v.z - v.z; const n = Math.hypot(x, z), m = n > 6 ? 6 / n : n < .5 ? 0 : 1; const fw = n > 1 ? V(x / n, 0, z / n) : (D2 || to).clone(); this.walk(d, x * m, z * m, fw); this.legs(d, t, d.strop > 0 && d.strop < 1 ? BOTH : 0, hold); }, // arms up out of the way while the strop goes round
  heldFighting(d, t, to, sw) { // face to face, and climbing
    const f = d.f; d.fight -= DT; d.orient(UP, to, 40, 9); d.pose('hug', t, { f: { c: l6.copy(sw.f.c).setY(sw.f.c.y + .22), up: UP, fwd: sw.f.fwd, right: sw.f.right } }); for (const q of [...sw.core, sw.p.hd]) q.ay -= 9 * q.sub; for (const q of d.core) { q.ay += 6 * q.sub; q.ax += clamp((sw.f.c.x - f.c.x) * 9, -7, 7); q.az += clamp((sw.f.c.z - f.c.z) * 9, -7, 7); } sw.own.grip = Math.max(0, sw.own.grip - DT * .1);
  },
  heldOnBack(d, t, to, sw, D2, r) { // on their back, head to the rescuer's shoulder, legs trailing
    const f = d.f; const D = l5.copy(D2 && D2.lengthSq() > .1 ? D2 : to).setY(0).normalize(), k = 1, X = sw.f.c.x + r.x * d.side * .52 - D.x * .2 - f.c.x, Z = sw.f.c.z + r.z * d.side * .52 - D.z * .2 - f.c.z; d.orient(l6.copy(D).setY(.24).normalize(), UP, 38, 9); d.pose('back', t); for (const q of [...d.core, d.p.hd]) q.ay += q === d.p.hd ? 15 * Math.min(1, q.sub * 1.6) : 5 * q.sub; for (const q of d.core) { q.ax += clamp((X * 3 + sw.f.v.x - f.v.x) * 4, -9, 9) * k; q.az += clamp((Z * 3 + sw.f.v.z - f.v.z) * 4, -9, 9) * k; }
  },
  heldBeside(d, t, to, sw, gx, gz, wet) { const f = d.f; d.orient(d.dog ? l5.copy(to).setY(.22).normalize() : UP, d.dog ? V(0, -1, 0) : to, 24, 7); d.pose(d.dog ? 'paddle' : 'tread', t); const k = wet > .1 ? 1 : .3; for (const q of d.core) { q.ax += clamp((gx * 2 + sw.f.v.x - f.v.x) * 3, -8, 8) * k; q.az += clamp((gz * 2 + sw.f.v.z - f.v.z) * 3, -8, 8) * k; } },
  // 'deck' or 'safe': people on a deck by themselves
  folkOnDeck(d, t, to, sw, wet) {
    const f = d.f; if (d.state === 'safe') { d.safeT += DT; if (d.inside || (d.g === this.base && d.ves === this.base && this.base.local(f.hip, l1).z < d.spot.z + 1) || d.safeT > 9) { d.inside = true; return; } } // through the door and out of the weather
    else if (wet > .35) { d.state = 'water'; d.leap = false; return; } const g = d.g; if (!g || d.leap) { if (d.airT > .15) d.pose(d.dog ? 'paddle' : 'tread', t); return; }
    if (g.rig) { d.ves = g; return this.crowd(d, t, to, g); }
    if (g !== d.ves || !d.spot) { d.ves = g; d.spot = g.local(f.hip, V()); d.refuge = null; } const l = g.local(f.hip, l1).clone();
    // Each time the sea reaches them they go a little further up the ship, each their own way. Some freeze and hang on where they are.
    if (g.T && l.y < g.house.h - .5 && f.hip.y - d.tall - this.sea.at(f.hip.x, f.hip.z, t, W).h < 1.6 && (!d.refuge || t - d.fledT > 6) && !(d.stuck ??= !d.dog && Math.sin(d.seed * 57.3) > { squall: 1, storm: .75, monster: .45 }[this.weather])) { d.flee = true; d.fledT = t; d.refuge = this.refuge(d, g, l); } if (d.refuge) d.spot.copy(d.refuge);
    const met = d.state === 'deck' && !d.dog && (sw.mode === 'free' || sw.mode === 'off') && sw.f.c.distanceTo(f.c) < 3.2 && !(this.rib && this.afloat(sw)) && !(g.water && g.water.coming(l)), by = met ? STAND : this.elbow(d, g, l); if (met) d.spot = V(l.x, 0, l.z); // leaves room for the next person. With a rescuer in front of them they turn to them and stand still
    const goal = l5.copy(d.spot); if (g.T && Math.hypot(goal.x - l.x, goal.z - l.z) > 1.6) { if (!d.way || (d.wayT = (d.wayT || 0) - DT) < 0) { d.way = g.route(l, d.spot, d.way || V()); d.wayT = .35; } goal.copy(d.way); }
    const x = goal.x - l.x, z = goal.z - l.z, n = Math.hypot(x, z), top = d.state === 'safe' ? 2.6 : d.flee ? 3 : 2.2, v = met || n < .4 && goal.z === d.spot.z ? 0 : Math.min(top, n * 2), w = l3.set((n ? x / n * v : 0) + by.x, 0, (n ? z / n * v : 0) + by.z).applyQuaternion(g.q).clone(), idle = d.state === 'deck' && v < .4, hold = met ? (d.grips = null) : idle ? this.waiting(d, t, g, l) : (d.grips = null);
    this.walk(d, w.x, w.z, v > .4 ? w.clone().setY(0).normalize() : hold && hold.face || to); this.legs(d, t, met ? BOTH : idle && !(hold && hold.both) ? 1 : 0, hold);
  },
  // What someone does while they wait on a deck. Some just wave. Some keep a hand on the rail. When a sea is coming, anyone who can reach a rail takes it in both hands and gets low.
  waiting(d, t, g, l) {
    if (d.dog || !g.railed || !g.T) return (d.grips = null); const kind = d.wait ?? (d.wait = Math.floor((Math.sin(d.seed * 91.7) * .5 + .5) * 2.999)), wet = !!g.water && (t - (d.swept ?? -9) < 2.5 || g.water.coming(l));
    if (kind && !d.refuge && !d.atRail) { d.atRail = true; const x = (l.x < 0 ? -1 : 1) * (g.width(l.z) - .62); if (Math.abs(x - l.x) < 2.6 && g.railed(x, l.z) && l.y < 2.6) d.spot.x = x; } // those who like something to hold stand where there is something
    if (!kind && !wet) return (d.grips = null);
    if ((d.gripT = (d.gripT || 0) - DT) < 0) { d.gripT = .4; const b = this.as(d, () => this.graspable('R', 1.3) || this.graspable('L', 1.3)); d.grips = b && b.v === g ? b.p : null; } if (!d.grips) return null;
    const p = g.world(d.grips.x, d.grips.y, d.grips.z, V()), f = d.f, both = wet || kind === 2, r = f.right, side = (p.x - f.c.x) * r.x + (p.z - f.c.z) * r.z < 0 ? -1 : 1, o = {};
    if (both) { o.both = true; o[-1] = p.clone().addScaledVector(r, -.17); o[1] = p.clone().addScaledVector(r, .17); const x = p.x - f.c.x, z = p.z - f.c.z, n = Math.hypot(x, z); if (n > .15) o.face = V(x / n, 0, z / n); if (wet) d.rise = Math.min(d.rise ?? 1, .72); } else o[side] = p;
    return o;
  },
  // A place of their own on top of the deckhouse, on the side they came up
  refuge(d, g, l) {
    const h = g.house, taken = this.people.filter(q => q !== d && q.state === 'deck' && q.ves === g && q.spot).map(q => q.refuge || q.spot), free = (x, z) => Math.min(9, ...taken.map(p => Math.hypot(p.x - x, p.z - z)));
    if (l.z > h.z0 + 2 && l.y > h.h - .5 && free(l.x, l.z) > 1.6) return V(l.x, 0, l.z); const side = l.x < 0 ? -1 : 1; let best = null, bs = 1e9;
    if (l.y < h.h - .5) { // along the open deck first: the top of the deckhouse only takes a few, and only once there is nowhere else
      const up = this.people.filter(q => q !== d && q.state === 'deck' && q.ves === g && q.spot && (q.refuge || q.spot).z > h.z0 && (q.refuge || q.spot).z < h.z1).length, z0 = Math.min(58, l.z + 14); let b = null, bs = -1e9; if (up >= { squall: 9, storm: 5, monster: 3 }[this.weather] || l.z < 34) {
        for (let i = 0; i < 40; i++) { const r = k => (Math.sin(d.seed * 91.7 + i * k + l.z) * 437.5) % 1, z = z0 + Math.abs(r(12.9)) * Math.min(26, 60 - z0), x = r(78.2) * (Math.min(g.width(z), z > 45 ? 9.6 : 14) - 1); if (g.close(V(x, 1, z), .9).length) continue; const e = free(x, z), v = Math.min(e, 7) * 2 + (g.lee(x, 0, z) ? 2 : 0) - Math.abs(z - l.z) * .06; if (v > bs) { bs = v; b = V(x, 0, z); } } if (b) return b; } }
    for (let i = 0; i < 9; i++) for (const c of [0, 1]) { const z = h.z0 + 3.4 + i * 2.2 + c * 1.1, r = Math.sin(d.seed * 91.7 + i * 12.9 + c * 78.2) * .5 + .5, x = side * ([8.5, 11.3][c] + (r - .5) * .5); if (!c && Math.abs(z - 71) < 2) continue; /* keep the control room door clear */ const n = free(x, z), s = i * .55 + r * 5 + (n < 1.7 ? 50 - n * 10 : 0); if (s < bs) { bs = s; best = V(x, 0, z); } } return best;
  },
  // People on their feet keep an arm's length apart
  elbow(d, g, l) {
    const o = { x: 0, z: 0 }; if (d.state !== 'deck') return o; for (const q of this.people) { if (q === d || q.state !== 'deck' || q.g !== g) continue; const p = g.local(q.f.hip, l6); if (Math.abs(p.y - l.y) > 1.5) continue; let x = l.x - p.x, z = l.z - p.z, n = Math.hypot(x, z); if (n > 1.15) continue; if (n < .05) { const a = d.seed * 7; x = Math.cos(a); z = Math.sin(a); n = 1; } const k = (1.15 - Math.min(n, 1.15) + .1) * (n < .85 ? 5 : 2.4) / n; o.x += x * k; o.z += z * k;
      if (d.spot && q.spot && !d.refuge && Math.hypot(d.spot.x - q.spot.x, d.spot.z - q.spot.z) < 1.2) { d.spot.x += x / n * DT; d.spot.z += z / n * DT; } } const m = Math.hypot(o.x, o.z); const top = m > 3 ? 2.8 : 1.6; if (m > top) { o.x *= top / m; o.z *= top / m; } return o;
  },
  ashore(d) { if (d.g && !d.g.raft && d.wet < .05 && d.g.tilt < .42) { d.dryT = (d.dryT || 0) + DT; if (d.dryT > .4) { d.dryT = 0; if (d.g === this.base) this.arrive(d); else { d.state = 'deck'; d.spot = null; } } } else d.dryT = 0; },

  // ---- Solid ships ----
  hitShip(v, q, rub, near) {
    if (q.doll && q.doll.snag && q.doll.snag.hid) return; // somebody inside it: under the upturned hull, or in the attic under the slates
    l1.set(q.x, q.y, q.z).sub(v.sp).applyQuaternion(v.sqi); const deep = v.out(l1, q.r, l2, q.doll && !q.doll.leap, near); if (deep <= 0) return; const c = v.hitBy, d = Math.min(q.doll ? .025 : .1, deep), /* a wire has no weight to speak of: it is put back outside at once */ nl = c && l2.x * c.vx + l2.y * c.vy + l2.z * c.vz; l2.applyQuaternion(v.sq); if (q === this.hook) { this.touchV = v; this.touchN = l2.y; } q.x += l2.x * d; q.y += l2.y * d; q.z += l2.z * d; ease_(q, l2, d); if (v.raft && q.doll) q.doll.hullT = this.t;
    if (nl > .9 && q.doll && q.m > 5) this.shove = [q.doll, l2.x * nl, l2.z * nl]; // hit by a sliding container
    if (!rub) return; const H = _.H, u = v.velAt(l3.set(q.x, q.y, q.z), l4), x = q.x - q.px - u.x * H, y = q.y - q.py - u.y * H, z = q.z - q.pz - u.z * H, n = x * l2.x + y * l2.y + z * l2.z; q.x -= (x - l2.x * n) * rub; q.y -= (y - l2.y * n) * rub; q.z -= (z - l2.z * n) * rub;
  },
  // The helicopter can land on a deck, or fly into what stands on it
  touchdown() {
    const h = this.heli, m = h.m; this.landed = false; let on = null, most = 1;
    for (const v of this.decks) {
      if (v.raft || v.gone || Math.abs(h.pos.x - v.pos.x) + Math.abs(h.pos.z - v.pos.z) > (v.span ? v.span * 1.1 : v.half * 1.5) + 14 || v.rig && (h.pos.y > v.pos.y + v.tall + 8 || h.pos.y < v.pos.y - 8)) continue;
      let n0 = 0; for (let i = 0; i < 4; i++) { const p = h.point(_.BELLY[i], l1), l = v.local(p, l2), f = v.floor(l.x, l.y + .9, l.z), d = f - l.y; if (f < -50 || d <= 0 || d > 1.8) continue; n0++; const r = h.velAt(p, l3).sub(v.velAt(p, l4)), n = v.n, rn = r.dot(n), F = Math.max(0, m / 4 * (d * 90 - rn * 13)); this.landed = true; if (rn < -3.4 && !this.over) this.damage((-rn - 3.4) * .012, 'hit'); r.addScaledVector(n, -rn).multiplyScalar(-m / 4 * 3); h.push(n.x * F + r.x, n.y * F + r.y, n.z * F + r.z, p); } if (n0 > most) { most = n0; on = v; }
      const c = v.local(h.pos, l6), near = v.close(c, 12); for (const [x, y, z, R] of [[0, 0, -1.8, 2.3], [0, .6, 1.5, 2.2], [0, .9, 9, 1], [0, 3.6, 0, 4.6]]) { const l = v.local(h.point(l1.set(x, y, z), l1), l2); for (const b of near) { if (l.y - (y > 3 ? .4 : R * .8) > b.y1 || l.y < b.y0) continue; const dx = l.x - clamp(l.x, b.x0, b.x1), dz = l.z - clamp(l.z, b.z0, b.z1), e = Math.hypot(dx, dz); if (e >= R) continue; const n = (e > .01 ? l3.set(dx / e, 0, dz / e) : l3.set(0, 1, 0)).applyQuaternion(v.q), s = h.v.dot(n), d = Math.min(1, R - e); h.v.addScaledVector(n, Math.max(0, .6 + d - s) * .5); if (!this.over && this.t - (this.bumpT ?? -9) > .5) { this.damage(clamp(-s * .028 - .01, .015, .3), 'hit'); this.bumpT = this.t; } } }
    } this.skids = on; /* what it has at least two of its skid ends on, if anything */
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { MISSIONS, OUT, Ship, Rock, Raft, ROOM, RAMP, RAIL, BOX });
})();
