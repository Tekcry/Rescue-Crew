// The space station: what is solid and what is open, the rails, the hatches between the modules, and the air in them.
// No drawing in here, and nothing but plain sums, so that every computer in an online rescue has the same station.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _;
// Inside, every module is a square room with its corners cut off. Outside, the hull is a cylinder. The main row lies along x: Hub, Lab, Habitat. The Airlock stands out from the Hub along z.
const HALF = 1.6, CUT = 2.5, HULL = 2.25, DOOR = .75, DCUT = 1.28, LX = -1.5, R2 = Math.SQRT1_2, OFF = .12, BEVEL = .2;
const HUB = 0, LOCK = 1, LAB = 2, HAB = 3, OUT = -1;
const MODS = [
  { id: 'hub', n: 1, name: 'Hub', ax: 'x', a: -4.5, b: 4.5, t: 0, vol: 80 },
  { id: 'lock', n: 2, name: 'Airlock', ax: 'z', a: 2.5, b: 7, t: LX, vol: 45 },
  { id: 'lab', n: 3, name: 'Lab', ax: 'x', a: 5.3, b: 17.3, t: 0, vol: 108 },
  { id: 'hab', n: 4, name: 'Habitat', ax: 'x', a: 18.1, b: 28.1, t: 0, vol: 90 }
];
const RING = V(LX + 1.25, 1.25, 7.75), TOP = 15, WING = { y0: 10.6, y1: 14.4, x0: 1.2, x1: 11.5 };
// Outside: cylinders and boxes. The three modules in the row count as one long one.
const cyl = (ax, a, b, t, r) => ({ ax, a, b, t, r }), box = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1 });
const SOLID = [cyl('x', -5, 28.6, 0, HULL), cyl('z', 0, 7.6, LX, HULL), cyl('x', -8.8, -5, 0, 1.75), box(LX - .45, LX + .45, 2, TOP, -.45, .45), box(LX + WING.x0, LX + WING.x1, WING.y0, WING.y1, -.07, .07), box(LX - WING.x1, LX - WING.x0, WING.y0, WING.y1, -.07, .07)];
const n1 = V(), n2 = V(), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);

class Station {
  constructor(L, rnd) {
    this.L = L; this.p = [1, 0, 1, 1]; this.vol = MODS.map(m => m.vol); this.tank = L.tank; this.tank0 = L.tank; this.sealed = [true, true, true, true]; this.events = []; this.dark = 0;
    // k: how far open. valve: letting air through until both sides match. lever: a crank on each side of it
    const H = (id, a, b, ax, s0, s1, t, k, lev) => ({ id, a, b, ax, s0, s1, mid: (s0 + s1) / 2, t, k, to: k, valve: 0, flow: 0, stuck: 0, lev, sides: [a, b], c: ax === 'x' ? V((s0 + s1) / 2, 0, t) : V(t, 0, (s0 + s1) / 2) });
    this.hatches = [
      H('inner', HUB, LOCK, 'z', 1.6, 2.5, LX, 0, [V(LX + 1.2, -.1, 1.5), V(LX + 1.2, -.1, 2.6)]),
      H('outer', LOCK, OUT, 'z', 7, 7.6, LX, 1, [V(LX + 1.2, -.1, 6.9), V(LX + 1.3, -.1, 7.74)]),
      H('lab', HUB, LAB, 'x', 4.5, 5.3, 0, 1, [V(4.4, -.1, -1.2), V(5.4, -.1, -1.2)]),
      H('hab', LAB, HAB, 'x', 17.3, 18.1, 0, 1, [V(17.2, -.1, -1.2), V(18.2, -.1, -1.2)])
    ];
    // Where the debris came through: a spot on the flat of the wall, facing the airlock's side of the station
    this.holes = [this.hole(LAB, 8.4 + 1.8 * Math.floor(rnd() * 4), 1)]; this.rails = []; this.loops = []; this.rig(); this.sort();
  }
  hole(m, x, s, r = .2) { const y = .5, zo = Math.sqrt(HULL * HULL - y * y); return { m, x, y, s, r, open: true, patch: 0, on: null, in: V(x, y, HALF * s), out: V(x, y, zo * s), n: V(0, y / HULL, zo / HULL * s) }; }

  // ---------- Rails ----------
  // n: away from the surface. up: which way is up for whoever holds it. m: the module it is in, or OUT. st: how far off it a head floats
  rail(a, b, n, up, m, st, kind = 'rail') { const d = sub(b, a), l = d.length(); this.rails.push({ a, b, d: d.divideScalar(l), l, n, up, m, st, kind, c: V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2) }); }
  rig() {
    const Y = V(0, 1, 0), out = HULL + OFF, gaps = (x0, x1, cuts, f) => { let a = x0; for (const [u, v] of cuts.filter(c => c[1] > x0 && c[0] < x1).sort((p, q) => p[0] - q[0])) { if (u - a > .5) f(a, u); a = v; } if (x1 - a > .5) f(a, x1); };
    for (const [ny, nz] of [[1, 0], [R2, R2], [0, 1], [-R2, R2], [-1, 0], [-R2, -R2], [0, -1], [R2, -R2]]) { // eight lines along the outside of the row, broken where something stands in the way
      const n = V(0, ny, nz), cuts = ny > .9 ? [[LX - .75, LX + .75]] : nz > .1 ? [[LX - (ny ? 2 : 2.4), LX + (ny ? 2 : 2.4)]] : []; for (const h of this.holes) if (nz * h.s > .1 && ny >= 0) cuts.push([h.x - .75, h.x + .75]);
      for (const [a, b] of [[-4.8, 4.6], [5.1, 17.5], [18, 28.4]]) gaps(a, b, cuts, (u, v) => this.rail(V(u, ny * out, nz * out), V(v, ny * out, nz * out), n, n, OUT, .36));
    }
    const hoop = (x, a0 = 0, a1 = 12) => { for (let i = a0; i < a1; i++) { const p = k => { const g = k * Math.PI / 6; return V(x, Math.sin(g) * out * 1.02, Math.cos(g) * out * 1.02); }, a = p(i), b = p(i + 1), n = V(0, a.y + b.y, a.z + b.z).normalize(); this.rail(a, b, n, n, OUT, .36, 'hoop'); } };
    for (const x of [-4.4, 1.35, 4.95, 17.75, 23, 28.2]) hoop(x); const hx = this.holes[0].x; for (const x of [hx - .8, hx + .8]) hoop(x); if (hx < 12.5) hoop(15.2); if (hx > 10.5) hoop(7.6);
    for (const [nx, ny] of [[0, 1], [R2, R2], [1, 0], [R2, -R2], [0, -1], [-R2, -R2], [-1, 0], [-R2, R2]]) { const n = V(nx, ny, 0); this.rail(V(LX + nx * out, ny * out, ny > .9 ? .75 : ny ? 1.9 : 2.6), V(LX + nx * out, ny * out, 7.35), n, n, OUT, .36); this.rail(V(LX + nx * 1.1, ny * 1.1, 7.72), V(LX + nx * 2.3, ny * 2.3, 7.72), V(0, 0, 1), V(nx, ny, 1).normalize(), OUT, .4); } // along the airlock, and out from its door to each of those
    for (const z of [2.42, 4.4, 6.3]) for (let i = 0; i < 12; i++) { const p = k => { const g = k * Math.PI / 6; return V(LX + Math.cos(g) * out * 1.02, Math.sin(g) * out * 1.02, z); }, a = p(i), b = p(i + 1), n = V(a.x + b.x - 2 * LX, a.y + b.y, 0).normalize(); this.rail(a, b, n, n, OUT, .36, 'hoop'); }
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const n = V(nx, 0, nz); this.rail(V(LX + nx * .57, 2.5, nz * .57), V(LX + nx * .57, TOP - .3, nz * .57), n, n, OUT, .36); } // up the truss
    for (const s of [-1, 1]) this.rail(V(LX + s * 1.1, WING.y0 - .15, 0), V(LX + s * (WING.x1 - .2), WING.y0 - .15, 0), V(0, -1, 0), V(0, 0, 1), OUT, .4); // along the foot of each wing
    MODS.forEach((m, i) => { for (const y of [-1, 1]) for (const t of [-1, 1]) { const o = 1.12, n = m.ax === 'x' ? V(0, -y * R2, -t * R2) : V(-t * R2, -y * R2, 0), p = s => m.ax === 'x' ? V(s, y * o, t * o) : V(m.t + t * o, y * o, s); this.rail(p(m.a + .3), p(m.b - .3), n, Y, i, .5); }
      for (const y of [-1, 1]) { const p = s => m.ax === 'x' ? V(s, y * 1.47, 0) : V(m.t, y * 1.47, s); this.rail(p(m.a + .12), p(m.b - .12), V(0, -y, 0), Y, i, .55); } // and one down the middle of the floor and the ceiling
      const L = m.b - m.a, k = Math.round(L / 3.4), g = this.hatches[0].c; for (let j = 0; j < k; j++) { const s = m.a + (j + .5) * L / k + (i === HUB ? .4 : 0), at = (t, y) => m.ax === 'x' ? V(s, y, t) : V(m.t + t, y, s), o = 1.47; for (const [t0, y0, t1, y1, nt, ny] of [[-1, o, 1, o, 0, -1], [-1, -o, 1, -o, 0, 1], [o, -1, o, 1, -1, 0], [-o, -1, -o, 1, 1, 0]]) { if (i === HUB && t0 > 1 && Math.abs(s - g.x) < 1) continue; const h = this.holes[0]; if (i === h.m && t0 * h.s > 1 && Math.abs(s - h.x) < .5) continue; this.rail(at(t0, y0), at(t1, y1), m.ax === 'x' ? V(0, ny, nt) : V(nt, ny, 0), Y, i, .5, 'bar'); } } }); // bars across the walls, from one long rail to the next
    for (const h of this.hatches) for (const e of [0, 1]) { const s = e ? h.s1 + .1 : h.s0 - .1, q = .94, m = h.sides[e], P = (t, y) => h.ax === 'x' ? V(s, y, h.t + t) : V(h.t + t, y, s), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); // round the edge of every hatch
      for (const [t0, y0, t1, y1] of [[-.6, q, .6, q], [-.6, -q, .6, -q], [q, -.6, q, .6], [-q, -.6, -q, .6]]) this.rail(P(t0, y0), P(t1, y1), n, Y, m, .4, 'rim'); }
    const h = this.holes[0]; this.loops.push({ m: LAB, p: V(h.x, -1.5, .92 * h.s), up: V(0, 1, 0), fwd: V(0, 0, h.s), hole: h }, { m: OUT, p: V(h.x, h.y - 1.95, h.out.z + .68 * h.s), up: V(0, 1, 0), fwd: V(0, 0, -h.s), hole: h }); // foot loops at the hole, one pair each side
  }
  // Which way is out from a rail at a spot on it. A hoop bends round the hull, so it is different all the way along
  out(r, p, o) { return r.kind !== 'hoop' ? o.copy(r.n) : Math.abs(r.d.x) + Math.abs(r.d.y) > .01 && Math.abs(r.a.z - r.b.z) < .001 ? o.set(p.x - LX, p.y, 0).normalize() : o.set(0, p.y, p.z).normalize(); }
  // The nearest point on a rail to (x, y, z)
  on(r, p, o) { const t = clamp((p.x - r.a.x) * r.d.x + (p.y - r.a.y) * r.d.y + (p.z - r.a.z) * r.d.z, 0, r.l); return o.set(r.a.x + r.d.x * t, r.a.y + r.d.y * t, r.a.z + r.d.z * t); }

  // ---------- What is solid ----------
  // The open space inside is rooms and doorways. A shut hatch leaves two shallow doorways with a plate between them, a half-open one adds a gap at one side. Each doorway reaches well into the rooms on either side, so that something wide is never between the two
  sort() {
    const L = []; MODS.forEach((m, i) => L.push({ ax: m.ax, a: m.a, b: m.b, t0: m.t - HALF, t1: m.t + HALF, tc: m.t, h: HALF, c: CUT, m: i }));
    this.hatches.forEach((h, i) => { const e = .7, g = o => ({ ax: h.ax, t0: h.t - DOOR, t1: h.t + DOOR, tc: h.t, h: DOOR, c: DCUT, m: h.a, gate: i, f0: h.s0, f1: h.s1, ...o }); if (h.k > .02) L.push(g({ a: h.s0 - e, b: h.s1 + e, t0: h.t - DOOR + (1 - h.k) * DOOR * 2 })); if (h.k < 1) L.push(g({ a: h.s0 - e, b: h.mid - .07 }), g({ a: h.mid + .07, b: h.s1 + e, m: h.b })); });
    this.open = L;
  }
  near(c, r, l = []) { l.length = 0; for (const o of this.open) { const s = o.ax === 'x' ? c.x : c.z, t = o.ax === 'x' ? c.z : c.x; if (s > o.a - r && s < o.b + r && t > o.t0 - r && t < o.t1 + r && Math.abs(c.y) < o.h + r) l.push(o); } return l; }
  about(c, r, l = []) { l.length = 0; for (const o of SOLID) { if (o.r) { const s = o.ax === 'x' ? c.x : c.z, t = (o.ax === 'x' ? c.z : c.x) - o.t; if (s > o.a - r && s < o.b + r && c.y * c.y + t * t < (o.r + r) * (o.r + r)) l.push(o); } else if (c.x > o.x0 - r && c.x < o.x1 + r && c.y > o.y0 - r && c.y < o.y1 + r && c.z > o.z0 - r && c.z < o.z1 + r) l.push(o); } return l; }
  // How far a ball is clear of the inside walls: negative when it is in one, and n points back into the room
  room(x, y, z, r, l, n) {
    let best = -1e9; for (const o of l) {
      const X = o.ax === 'x', s = X ? x : z, t = X ? z : x, at = t - o.tc; let d = s - o.a, k = 0, v = o.b - s, w0 = 0, e = 0; if (v < d) { d = v; k = 1; } if (o.gate !== undefined) { const p = s - o.f0, q = o.f1 - s, u = BEVEL - Math.min(p, q); if (u > 0) { e = Math.min(BEVEL, u); if (u < BEVEL) w0 = p < q ? -1 : 1; } } /* the edges of a doorway are cut away, so that a shoulder slides in */ v = t - o.t0 + e; if (v < d) { d = v; k = 2; } v = o.t1 + e - t; if (v < d) { d = v; k = 3; } v = o.h + e - y; if (v < d) { d = v; k = 4; } v = y + o.h + e; if (v < d) { d = v; k = 5; } v = (o.c + e * 1.41 - Math.abs(at) - Math.abs(y)) * R2; if (v < d) { d = v; k = 6; }
      if (w0 && k > 1) d *= .8; if (d <= best) continue; best = d; const g = w0 && k > 1 ? .8 : 1, q = g * (k === 6 ? -R2 * (at < 0 ? -1 : 1) : k === 2 ? 1 : k === 3 ? -1 : 0), w = k === 0 ? 1 : k === 1 ? -1 : w0 * .6, u = g * (k === 4 ? -1 : k === 5 ? 1 : k === 6 ? -R2 * (y < 0 ? -1 : 1) : 0); n.set(X ? w : q, u, X ? q : w); if (best >= r) return best - r;
    } return best - r;
  }
  // How deep a ball is in the hull from outside
  hull(x, y, z, r, l, n) {
    let best = 0; for (const o of l) { let d; if (o.r) { const X = o.ax === 'x', s = X ? x : z, t = (X ? z : x) - o.t, h = Math.sqrt(y * y + t * t) || .001; d = o.r + r - h; const e0 = s - o.a + r, e1 = o.b + r - s, m = Math.min(d, e0, e1); if (m <= best) continue; best = m; if (m === d) n.set(X ? 0 : t / h, y / h, X ? t / h : 0); else { const w = m === e0 ? -1 : 1; n.set(X ? w : 0, 0, X ? 0 : w); } }
      else { const a = x - o.x0 + r, b = o.x1 + r - x, c = y - o.y0 + r, e = o.y1 + r - y, f = z - o.z0 + r, g = o.z1 + r - z; d = Math.min(a, b, c, e, f, g); if (d <= best) continue; best = d; n.set(d === a ? -1 : d === b ? 1 : 0, d === c ? -1 : d === e ? 1 : 0, d === f ? -1 : d === g ? 1 : 0); } } return best;
  }
  // Is this ball in something solid? How deep, and which way is out. The way out is whichever side is nearer, so nothing can be pushed through a wall
  hit(x, y, z, r, rooms, hulls, n) { const o = hulls.length ? this.hull(x, y, z, r, hulls, n2) : 0; if (o <= 0) return 0; const i = rooms.length ? this.room(x, y, z, r, rooms, n1) : -1e9; if (i >= 0) return 0; if (-i < o) { n.copy(n1); return -i; } n.copy(n2); return o; }
  // Which module a point is in, or OUT
  at(p) {
    for (let i = 0; i < 4; i++) { const m = MODS[i], s = m.ax === 'x' ? p.x : p.z, t = (m.ax === 'x' ? p.z : p.x) - m.t; if (s >= m.a && s <= m.b && Math.abs(t) < HALF + .3 && Math.abs(p.y) < HALF + .3 && Math.abs(t) + Math.abs(p.y) < CUT + .4) return i; }
    for (const h of this.hatches) { const s = h.ax === 'x' ? p.x : p.z, t = (h.ax === 'x' ? p.z : p.x) - h.t; if (s > h.s0 - .01 && s < h.s1 && Math.abs(t) < DOOR + .2 && Math.abs(p.y) < DOOR + .2) return s < h.mid ? h.a : h.b; } return OUT;
  }
  between(a, b) { for (const h of this.hatches) if (h.a === a && h.b === b || h.a === b && h.b === a) return h; return null; }
  // Modules on the way from one to another, through hatches whether open or shut
  route(a, b) { const up = { [HUB]: null, [LOCK]: HUB, [LAB]: HUB, [HAB]: LAB, [OUT]: LOCK }, line = m => { const l = [m]; while (up[m] !== null) l.push(m = up[m]); return l; }, A = line(a), B = line(b); while (A.length > 1 && B.length > 1 && A[A.length - 2] === B[B.length - 2]) { A.pop(); B.pop(); } B.pop(); return [...A, ...B.reverse()]; }

  // ---------- Air ----------
  press(m) { return m < 0 ? 0 : this.p[m]; }
  leaking(m) { for (const h of this.holes) if (h.open && h.m === m) return h; return null; }
  joined(m) { const l = [m]; for (let i = 0; i < l.length; i++) for (const h of this.hatches) { if (h.k < .05 && !h.valve) continue; const o = h.a === l[i] ? h.b : h.b === l[i] ? h.a : null; if (o !== null && !l.includes(o)) l.push(o); } return l; }
  step(live) {
    const p = this.p, V0 = this.vol, dt = DT; for (const h of this.holes) if (h.open) { const lost = Math.min(p[h.m] * V0[h.m], this.L.leak * (h.r / .2) * (h.r / .2) * (1 - h.patch * .6) * p[h.m] * dt); p[h.m] -= lost / V0[h.m]; h.draw = lost / dt; } else h.draw = 0;
    for (const h of this.hatches) { const a = p[h.a], b = this.press(h.b), k = h.k > .02 ? .4 + h.k * 5 : h.valve ? .36 : h.seep || 0; h.flow += (0 - h.flow) * .1; if (!k) continue; const e = 1 - Math.exp(-k * dt), va = V0[h.a], vb = h.b < 0 ? 1e9 : V0[h.b], mix = (a * va + b * vb) / (va + vb); p[h.a] += (mix - a) * e; if (h.b >= 0) p[h.b] += (mix - b) * e; h.flow += ((a - p[h.a]) * va / dt - h.flow) * .1; if (h.valve && Math.abs(p[h.a] - this.press(h.b)) < .035) { h.valve = 0; this.events.push({ type: 'match', x: h.c.x, y: h.c.y, z: h.c.z, s: 1 }); } }
    for (let m = 0; m < 4; m++) { const j = this.joined(m); this.sealed[m] = !j.includes(OUT) && !j.some(k => this.leaking(k)); }
    if (live) for (let m = 0; m < 4; m++) if (this.sealed[m] && p[m] < 1 && this.tank > 0) { const q = Math.min(this.tank, (1 - p[m]) * V0[m], this.L.fill * dt); p[m] += q / V0[m]; this.tank -= q; } // what is shut tight fills up again, for as long as there is any left
    for (const h of this.hatches) { if (h.stuck > 0) h.stuck -= dt; }
  }
  // How moving air pulls at something here, as an acceleration
  wind(q, m, o) {
    o.set(0, 0, 0); if (m < 0 || this.p[m] < .02) return o; for (const h of this.holes) if (h.open && h.m === m && h.patch < .95) { const x = h.in.x - q.x, y = h.in.y - q.y, z = h.in.z - q.z, l2 = x * x + y * y + z * z, l = Math.sqrt(l2) || .01, a = Math.min(7, 1.15 * this.p[m] * (h.r / .2) * (1 - h.patch) / (l2 + .1)) / l; o.x += x * a; o.y += y * a; o.z += z * a; }
    for (const h of this.hatches) if (Math.abs(h.flow) > .4 && (h.a === m || h.b === m)) { const x = q.x - h.c.x, y = q.y, z = q.z - h.c.z, l2 = x * x + y * y + z * z; if (l2 > 16) continue; const s = h.flow * (.16 / (1 + l2 * 1.2)); if (h.ax === 'x') o.x += clamp(s, -3, 3); else o.z += clamp(s, -3, 3); } return o;
  }
}
globalThis.Space = { Station, MODS, SOLID, HALF, CUT, HULL, DOOR, DCUT, LX, RING, TOP, WING, HUB, LOCK, LAB, HAB, OUT };
})();
