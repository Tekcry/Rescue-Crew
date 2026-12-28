// The space station: what is solid and what is open, the rails, the hatches between the modules, and the air in them.
// No drawing in here, and nothing but plain sums, so that every computer in an online rescue has the same station.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _;
// Inside, every module is a square room with its corners cut off. Outside, the hull is a cylinder. The main row lies along x: Hub, Lab, Habitat. The Airlock stands out from the Hub along z,
// and its outer door is in its side, facing along the row, so that whoever opens it is looking at the Lab.
const HALF = 1.6, CUT = 2.5, HULL = 2.25, DOOR = .9, DCUT = 1.5, LX = -1.5, DZ = 4.9, R2 = Math.SQRT1_2, OFF = .12, HOVER = .66, BODY = .6; // HOVER: how far off the hull a chest floats. BODY: how close it comes to a wall
const HUB = 0, LOCK = 1, LAB = 2, HAB = 3, OUT = -1;
const MODS = [
  { id: 'hub', n: 1, name: 'Hub', ax: 'x', a: -4.5, b: 4.5, t: 0, vol: 80 },
  { id: 'lock', n: 2, name: 'Airlock', ax: 'z', a: 2.5, b: 7, t: LX, vol: 45 },
  { id: 'lab', n: 3, name: 'Lab', ax: 'x', a: 5.3, b: 17.3, t: 0, vol: 108 },
  { id: 'hab', n: 4, name: 'Habitat', ax: 'x', a: 18.1, b: 28.1, t: 0, vol: 90 }
];
const SILL = LX + 2.4, RING = V(SILL + .1, 1.35, DZ), TOP = 15, WING = { y0: 10.6, y1: 14.4, x0: 1.2, x1: 11.5 };
const cyl = (ax, a, b, t, r) => ({ ax, a, b, t, r }), box = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1 });
const SOLID = [cyl('x', -5, 28.6, 0, HULL), cyl('z', 0, 7.6, LX, HULL), cyl('x', -8.8, -5, 0, 1.75), box(LX - .45, LX + .45, 2, TOP, -.45, .45), box(LX + WING.x0, LX + WING.x1, WING.y0, WING.y1, -.07, .07), box(LX - WING.x1, LX - WING.x0, WING.y0, WING.y1, -.07, .07)];
const n1 = V(), sub = (a, b) => V(a.x - b.x, a.y - b.y, a.z - b.z);

class Station {
  constructor(L, rnd) {
    this.L = L; this.p = [1, 1, 0, 1]; this.events = []; this.dark = 0; this.lock = null; this.last = 0; // lock: what the airlock is busy with. The Lab has been open to space since the first shower
    // k: how far open. to: where it is going. lev: a lever on each side
    const H = (id, a, b, ax, s0, s1, t, lev) => ({ id, a, b, ax, s0, s1, mid: (s0 + s1) / 2, t, k: 0, to: 0, turn: 0, lev, sides: [a, b], c: ax === 'x' ? V((s0 + s1) / 2, 0, t) : V(t, 0, (s0 + s1) / 2), wait: 0 }), y = -.05;
    this.hatches = [
      H('inner', HUB, LOCK, 'z', 1.6, 2.5, LX, [V(LX - 1.28, y, 1.5), V(LX - 1.28, y, 2.6)]),
      H('outer', LOCK, OUT, 'x', LX + 1.6, SILL, DZ, [V(LX + 1.5, y, DZ + 1.28), V(SILL + .1, y, DZ + 1.12)]),
      H('lab', HUB, LAB, 'x', 4.5, 5.3, 0, [V(4.4, y, -1.28), V(5.4, y, -1.28)]),
      H('hab', LAB, HAB, 'x', 17.3, 18.1, 0, [V(17.2, y, -1.28), V(18.2, y, -1.28)])
    ];
    this.holes = [this.hole(LAB, 7.6 + 1.4 * Math.floor(rnd() * 2), 1)]; this.rails = []; this.rig(); this.sort();
  }
  hole(m, x, s, r = .2) { const y = .5, zo = Math.sqrt(HULL * HULL - y * y); return { m, x, y, s, r, open: true, patch: 0, side: null, in: V(x, y, HALF * s), out: V(x, y, zo * s), n: V(0, y / HULL, zo / HULL * s) }; }

  // ---------- Rails: what hands go to ----------
  // n: away from the surface. m: the module it is in, or OUT
  rail(a, b, n, m, kind = 'rail') { const d = sub(b, a), l = d.length(); this.rails.push({ a, b, d: d.divideScalar(l), l, n, m, kind, c: V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2) }); }
  rig() {
    const out = HULL + OFF, gaps = (x0, x1, cuts, f) => { let a = x0; for (const [u, v] of cuts.filter(c => c[1] > x0 && c[0] < x1).sort((p, q) => p[0] - q[0])) { if (u - a > .5) f(a, u); a = v; } if (x1 - a > .5) f(a, x1); };
    const ring = Array.from({ length: 12 }, (_, k) => [Math.round(Math.cos(k * Math.PI / 6) * 1e4) / 1e4, Math.round(Math.sin(k * Math.PI / 6) * 1e4) / 1e4]), wide = y => Math.sqrt(Math.max(0, HULL * HULL - y * y));
    for (const [ny, nz] of ring) { // twelve lines along the outside of the row, an arm's length apart, broken where something stands in the way
      const n = V(0, ny, nz), y = ny * out, cuts = ny > .9 ? [[LX - .75, LX + .75]] : nz > .1 ? [[LX - wide(y) - .15, LX + wide(y) + .15]] : []; for (const h of this.holes) if (nz * h.s > .1 && Math.abs(y - h.y) < .9) cuts.push([h.x - .75, h.x + .75]);
      for (const [a, b] of [[-4.8, 4.6], [5.1, 17.5], [18, 28.4]]) gaps(a, b, cuts, (u, v) => this.rail(V(u, y, nz * out), V(v, y, nz * out), n, OUT));
    }
    const hoop = x => { for (let i = 0; i < 12; i++) { const p = k => { const g = k * Math.PI / 6; return V(x, Math.sin(g) * out * 1.02, Math.cos(g) * out * 1.02); }, a = p(i), b = p(i + 1), n = V(0, a.y + b.y, a.z + b.z).normalize(); if (x < .9 && x > -3.9 && a.z > 1) continue; this.rail(a, b, n, OUT, 'hoop'); } }, hx = this.holes[0].x;
    for (const x of [-4.4, 1.35, 4.95, hx - .85, hx + .85, 12, 15, 17.75, 20.4, 23, 25.6, 28.2]) hoop(x);
    for (const [ny, nx] of ring) { const n = V(nx, ny, 0), a = Math.max(.75, wide(ny * out) + .3), f = (u, v) => this.rail(V(LX + nx * out, ny * out, u), V(LX + nx * out, ny * out, v), n, OUT); nx > .1 && Math.abs(ny) < .6 ? (f(a, DZ - 1.25), f(DZ + 1.25, 7.35)) : f(a, 7.35); } // along the airlock
    for (const z of [2.42, 7.2]) for (let i = 0; i < 12; i++) { const p = k => { const g = k * Math.PI / 6; return V(LX + Math.cos(g) * out * 1.02, Math.sin(g) * out * 1.02, z); }, a = p(i), b = p(i + 1), n = V(a.x + b.x - 2 * LX, a.y + b.y, 0).normalize(); this.rail(a, b, n, OUT, 'hoop'); }
    for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const n = V(nx, 0, nz); this.rail(V(LX + nx * .57, 2.5, nz * .57), V(LX + nx * .57, TOP - .3, nz * .57), n, OUT); } // up the truss
    for (const s of [-1, 1]) this.rail(V(LX + s * 1.1, WING.y0 - .15, 0), V(LX + s * (WING.x1 - .2), WING.y0 - .15, 0), V(0, -1, 0), OUT); // along the foot of each wing
    MODS.forEach((m, i) => { const P = (s, t, y) => m.ax === 'x' ? V(s, y, t) : V(m.t + t, y, s), N = (t, y) => m.ax === 'x' ? V(0, y, t) : V(t, y, 0);
      for (const y of [-1, 1]) { for (const t of [-1, 1]) this.rail(P(m.a + .3, t * 1.12, y * 1.12), P(m.b - .3, t * 1.12, y * 1.12), N(-t * R2, -y * R2), i); this.rail(P(m.a + .12, 0, y * 1.47), P(m.b - .12, 0, y * 1.47), N(0, -y), i); }
      for (const t of [-1, 1]) { const g = this.hatches.filter(h => h.ax !== m.ax && (h.a === i || h.b === i) && (m.ax === 'x' ? h.c.z : h.c.x - m.t) * t > 0).map(h => [h.t - 1.1, h.t + 1.1]).concat([...PLAN.maps, ...PLAN.plates].filter(q => q.m === i && (m.ax === 'x' ? q.n.z : q.n.x) === -t).map(q => { const c = m.ax === 'x' ? q.p.x : q.p.z, w = (q.w || .72) / 2 + .1; return [c - w, c + w]; })); gaps(m.a + .2, m.b - .2, g, (u, v) => this.rail(P(u, t * 1.47, -.25), P(v, t * 1.47, -.25), N(-t, 0), i)); } // and one along each side at the height of the elbow, broken where something hangs
      for (const [s, e] of [[m.a + .13, 1], [m.b - .13, -1]]) if (!this.hatches.some(h => h.ax === m.ax && h.t === m.t && Math.abs(h.mid - s) < 1)) for (const y of [-.25]) this.rail(P(s, -1.2, y), P(s, 1.2, y), m.ax === 'x' ? V(e, 0, 0) : V(0, 0, e), i); // and across an end with no way through it
      const L = m.b - m.a, k = Math.round(L / 3.4), g = this.hatches[0].c; for (let j = 0; j < k; j++) { const s = m.a + (j + .5) * L / k + (i === HUB ? .4 : 0), o = 1.47; for (const [t0, y0, t1, y1, nt, ny] of [[-1, o, 1, o, 0, -1], [-1, -o, 1, -o, 0, 1], [o, -1, o, 1, -1, 0], [-o, -1, -o, 1, 1, 0]]) { if (i === HUB && t0 > 1 && Math.abs(s - g.x) < 1.1 || i === LOCK && t0 > 1 && Math.abs(s - DZ) < 1.2 || i === LOCK && t0 < -1 && t1 < -1) continue; const h = this.holes[0]; if (i === h.m && t0 * h.s > 1 && Math.abs(s - h.x) < .5) continue; this.rail(P(s, t0, y0), P(s, t1, y1), N(nt, ny), i, 'bar'); } } }); // bars across the walls, from one long rail to the next
    for (const h of this.hatches) for (const e of [0, 1]) { const s = e ? h.s1 + .1 : h.s0 - .1, q = DOOR + .16, m = h.sides[e], P = (t, y) => h.ax === 'x' ? V(s, y, h.t + t) : V(h.t + t, y, s), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); for (const [t0, y0, t1, y1] of [[-.6, q, .6, q], [-.6, -q, .6, -q], [q, -.6, q, .6], [-q, -.6, -q, .6]]) this.rail(P(t0, y0), P(t1, y1), n, m, 'rim'); } // round the edge of every hatch
  }
  // The nearest point on a rail
  on(r, p, o) { const t = clamp((p.x - r.a.x) * r.d.x + (p.y - r.a.y) * r.d.y + (p.z - r.a.z) * r.d.z, 0, r.l); return o.set(r.a.x + r.d.x * t, r.a.y + r.d.y * t, r.a.z + r.d.z * t); }

  // ---------- What is solid ----------
  // The open space inside is rooms and doorways. A shut hatch leaves two shallow doorways with a plate between them. In front of the outer door there is a porch, so that going out and coming in is one straight way
  sort() {
    const L = []; MODS.forEach((m, i) => L.push({ ax: m.ax, a: m.a, b: m.b, t0: m.t - HALF, t1: m.t + HALF, tc: m.t, h: HALF, c: CUT, m: i }));
    this.hatches.forEach((h, i) => { const e = 1.7, g = o => ({ ax: h.ax, t0: h.t - DOOR, t1: h.t + DOOR, tc: h.t, h: DOOR, c: DCUT, m: h.a, gate: i, f0: h.s0, f1: h.s1, ...o }); if (h.k > .6) L.push(g({ a: h.s0 - e, b: h.s1 + e })); else L.push(g({ a: h.s0 - e, b: h.mid - .07, wall1: true }), g({ a: h.mid + .07, b: h.s1 + e, m: h.b, wall0: true })); if (h.b < 0) L.push({ ax: h.ax, a: h.s1, b: h.s1 + 4, t0: h.t - 2.2, t1: h.t + 2.2, tc: h.t, h: 2.2, c: 4, m: OUT, porch: true }); });
    this.open = L;
  }
  // How far a ball is clear of the inside walls: negative when it is in one, and n points back into the room. In front of a doorway what counts is how far off its edge is
  room(x, y, z, r, l, n) {
    let best = -1e9; for (const o of l) {
      const X = o.ax === 'x', s = X ? x : z, t = (X ? z : x) - o.tc, a = s - o.a, b = o.b - s, at = Math.abs(t), ay = Math.abs(y); let d = o.h - at, k = 1, e = o.h - ay; if (e < d) { d = e; k = 2; } e = (o.c - at - ay) * R2; if (e < d) { d = e; k = 3; } let q = k === 2 ? 0 : t < 0 ? 1 : -1, u = k === 1 ? 0 : y < 0 ? 1 : -1, w = 0; if (k === 3) { q *= R2; u *= R2; }
      if (o.gate !== undefined) { if (a < 0 && !o.wall0 || b < 0 && !o.wall1) continue; const f = s < o.f0 ? o.f0 - s : s > o.f1 ? s - o.f1 : 0; if (f > 0) { if (d <= 0) continue; const g = Math.sqrt(d * d + f * f); q *= d / g; u *= d / g; w = (s < o.f0 ? -1 : 1) * f / g; d = g; } }
      if ((o.gate === undefined || o.wall0) && a < d) { d = a; q = u = 0; w = 1; } if ((o.gate === undefined || o.wall1) && b < d) { d = b; q = u = 0; w = -1; }
      if (d > best) { best = d; n.set(X ? w : q, u, X ? q : w); }
    } return best - r;
  }
  // How far the hull is from here, outside, and which way is straight off it. Where two parts meet the two blend, so that going round a corner is one smooth bend
  off(p, n) {
    let W = 0, best = 1e9; n.set(0, 0, 0); for (let i = 0; i < SOLID.length; i++) { const o = SOLID[i], e = O[i]; let d; if (o.r) { const X = o.ax === 'x', s = (X ? p.x : p.z) - (o.a + o.b) / 2, t = (X ? p.z : p.x) - o.t, h = Math.sqrt(p.y * p.y + t * t) || .001, u = h - o.r, w = Math.abs(s) - (o.b - o.a) / 2, g = s < 0 ? -1 : 1; let gr, gs; if (u > 0 && w > 0) { d = Math.sqrt(u * u + w * w); gr = u / d; gs = w / d * g; } else if (u > w) { d = u; gr = 1; gs = 0; } else { d = w; gr = 0; gs = g; } if (X) { e.x = gs; e.z = gr * t / h; } else { e.z = gs; e.x = gr * t / h; } e.y = gr * p.y / h; }
      else { const x = p.x - (o.x0 + o.x1) / 2, y = p.y - (o.y0 + o.y1) / 2, z = p.z - (o.z0 + o.z1) / 2, a = Math.abs(x) - (o.x1 - o.x0) / 2, b = Math.abs(y) - (o.y1 - o.y0) / 2, c = Math.abs(z) - (o.z1 - o.z0) / 2; if (a > 0 || b > 0 || c > 0) { const A = Math.max(0, a), B = Math.max(0, b), C = Math.max(0, c); d = Math.sqrt(A * A + B * B + C * C); e.x = A / d * (x < 0 ? -1 : 1); e.y = B / d * (y < 0 ? -1 : 1); e.z = C / d * (z < 0 ? -1 : 1); } else { d = Math.max(a, b, c); e.x = d === a ? x < 0 ? -1 : 1 : 0; e.y = d !== a && d === b ? y < 0 ? -1 : 1 : 0; e.z = d !== a && d !== b ? z < 0 ? -1 : 1 : 0; } }
      e.d = d; if (d < best) best = d; }
    for (const e of O) { if (e.d > best + 1.6) continue; const w = Math.exp((best - e.d) / .3); W += w; n.x += e.x * w; n.y += e.y * w; n.z += e.z * w; } const l = n.length(); if (l > .001) n.divideScalar(l); else n.set(0, 1, 0); return best - .3 * Math.log(W);
  }
  // Which module a point is in, or OUT
  at(p) {
    for (let i = 0; i < 4; i++) { const m = MODS[i], s = m.ax === 'x' ? p.x : p.z, t = (m.ax === 'x' ? p.z : p.x) - m.t; if (s >= m.a && s <= m.b && Math.abs(t) < HALF + .02 && Math.abs(p.y) < HALF + .3) return i; }
    for (const h of this.hatches) { const s = h.ax === 'x' ? p.x : p.z, t = (h.ax === 'x' ? p.z : p.x) - h.t; if (s > h.s0 - .03 && s < h.s1 && Math.abs(t) < DOOR + .3 && Math.abs(p.y) < DOOR + .3) return s < h.mid ? h.a : h.b; } return OUT;
  }
  between(a, b) { for (const h of this.hatches) if (h.a === a && h.b === b || h.a === b && h.b === a) return h; return null; }
  // Modules on the way from one to another, through hatches whether open or shut
  route(a, b) { const up = { [HUB]: null, [LOCK]: HUB, [LAB]: HUB, [HAB]: LAB, [OUT]: LOCK }, line = m => { const l = [m]; while (up[m] !== null) l.push(m = up[m]); return l; }, A = line(a), B = line(b); while (A.length > 1 && B.length > 1 && A[A.length - 2] === B[B.length - 2]) { A.pop(); B.pop(); } B.pop(); return [...A, ...B.reverse()]; }

  // ---------- Hatches ----------
  // Pressure holds a hatch shut until both sides match. The two doors of the airlock look after each other, and see to the air between them
  free(h) { return h.id === 'inner' || h.id === 'outer' || Math.abs(this.p[h.a] - this.press(h.b)) < .13; }
  turn(h, open) { h.to = open ? 1 : 0; if (open && (h.id === 'inner' || h.id === 'outer')) this.lock = h.id; }
  // ---------- Air ----------
  press(m) { return m < 0 ? 0 : this.p[m]; }
  leaking(m) { for (const h of this.holes) if (h.open && h.m === m) return h; return null; }
  joined(m) { const l = [m]; for (let i = 0; i < l.length; i++) for (const h of this.hatches) { if (h.k < .1) continue; const o = h.a === l[i] ? h.b : h.b === l[i] ? h.a : null; if (o !== null && !l.includes(o)) l.push(o); } return l; }
  step(blocked) {
    const p = this.p, dt = DT, H = this.hatches, [inn, out] = H, L = this.L, go = (m, to, sec) => { p[m] += clamp(to - p[m], -dt / sec, dt / sec); };
    // the airlock: the other door shuts first, then the air goes out or comes in, and only then does the one that was asked for move
    if (this.lock === 'outer') { inn.to = 0; out.hold = !(inn.k === 0 && p[LOCK] < .02); if (inn.k === 0 && !blocked) go(LOCK, 0, 4); if (out.k >= 1) this.lock = null; } else if (this.lock === 'inner') { out.to = 0; inn.hold = !(out.k === 0 && p[LOCK] > .97); if (out.k === 0) go(LOCK, 1, 6); if (inn.k >= 1) this.lock = null; } else { inn.hold = out.hold = false; if (out.k > .05) go(LOCK, 0, 1); else if (inn.k > .05) p[LOCK] = p[HUB]; else if (out.to === 0) go(LOCK, 1, 10); }
    let moved = false; for (const h of H) { const was = h.k; h.jam = (h === out || h === inn) && h.to === 0 && h.k > 0 && h.stuck > 0 ? (h.jam || 0) + dt : 0; if (h.jam > 1.2) { h.to = 1; h.jam = 0; h.stuck = 0; this.lock = null; const o = h === out ? inn : out; if (o.k === 0) o.to = 0; } /* it closed on somebody and they have not moved: an airlock door opens again, never with the other one, or both sides would wait for ever. Any other hatch waits until the way is clear and then shuts */ if (h.k !== h.to && !h.hold && !(h.to === 0 && h.stuck > 0)) { h.k = clamp(h.k + (h.to ? 1 : -1) * dt / 2, 0, 1); if (was === 0 || was === 1) this.events.push({ type: h.to ? 'opening' : 'closing', x: h.c.x, y: h.c.y, z: h.c.z, s: 1, m: h.a, solid: 1 }); if (h.k === h.to) this.events.push({ type: h.to ? 'opened' : 'closed', x: h.c.x, y: h.c.y, z: h.c.z, s: 1, m: h.a, solid: 1 }); if (was > .6 !== h.k > .6) moved = true; } if (h.stuck > 0) h.stuck -= dt; } if (moved) this.sort();
    const done = [false, false, false, false]; for (const m of [HUB, LAB, HAB]) { if (done[m]) continue; const l = this.joined(m).filter(k => k >= 0); let v = 0, a = 0, big = null, small = null, thin = null; for (const k of l) { done[k] = true; v += MODS[k].vol; a += p[k] * MODS[k].vol; const h = this.leaking(k); if (h) h.r <= .16 ? small = h : h.seam && h.seam.pinned ? thin = h : big = h; } a /= v; for (const k of l) p[k] += (a - p[k]) * Math.min(1, dt * 1.5); // open hatches share
      for (const k of l) if (big) go(k, 0, 6 * v / 108); else if (small) go(k, 0, L.last); else if (thin) p[k] = clamp(p[k] + dt * 108 / v * (.04 - p[k] * .6 * (1 - thin.seam.done)), 0, 1); /* a plate that is tacked on lets out only what its seam does not hold */ else if (l.length === 1 && k === HAB) go(k, 0, L.air / .7); else go(k, 1, 25 * v / 108); } // a big hole takes it all in seconds, a small one in about a minute, the crack in the Habitat over several. What is sound fills up from the tanks
    const h = H[3]; if (h.k < .1 && p[LAB] > p[HAB]) { const d = Math.min((p[LAB] - p[HAB]) * .5, dt * .1); p[HAB] += d; p[LAB] -= d * .5; } // a valve in the hatch lets air through to them once there is more of it on this side
  }
  // How moving air pulls at something here, as an acceleration
  wind(q, m, o) { o.set(0, 0, 0); if (m < 0 || this.p[m] < .05) return o; for (const h of this.holes) if (h.open && h.m === m) { const x = h.in.x - q.x, y = h.in.y - q.y, z = h.in.z - q.z, l2 = x * x + y * y + z * z, l = Math.sqrt(l2) || .01, a = Math.min(.5, .5 * this.p[m] * (h.r / .13) * (1 - h.patch) / (l2 + .4)) / l; o.x += x * a; o.y += y * a; o.z += z * a; } return o; }
}
// Where the crew begins and comes back to, where their lines are hooked, where the plates and the maps hang and where people are safe: all in one place, because the crew's own base may one day be a ship
const PLAN = {
  room: LOCK, ring: RING,
  // [where, looking which way] from the middle of the airlock. The first sees the door to outside, the map on the end wall and whoever is opposite in one look; the others see them and the map on the side wall
  start(i, n) { const [x, z, u, w] = [[-1, -1.35, 1, 1.05], [.5, .95, -1, -.75], [.8, -.95, -1, .55], [-1.05, .85, 1, -.55]][i % 4]; return [V(LX + x, -.1, DZ + z), V(u, 0, w).normalize()]; },
  back: i => [V(-1 + i * .5, -.2, -.9 + .55 * i), V(1, 0, 0)],
  safe: { room: HUB, p: V(-3.7, 0, 0) },
  plates: [[LOCK, LX + 1.36, DZ - 1.65, -1, 0], [LOCK, LX + 1.36, DZ - 2.2, -1, 0]].map(([m, x, z, nx, nz]) => ({ m, p: V(x, -.05, z), n: V(nx, 0, nz) })),
  maps: [[LOCK, LX - 1.5, .05, DZ, 1, 0, 2.3], [LOCK, LX - .1, .1, 6.9, 0, -1, 1.9], [HUB, 3.3, .1, 1.5, 0, -1, 1.3], [LAB, 7, .1, -1.5, 0, 1, 1.3], [HAB, 19.7, .1, -1.5, 0, 1, 1.3]].map(([m, x, y, z, nx, nz, w]) => ({ m, p: V(x, y, z), n: V(nx, 0, nz), w }))
};
const O = SOLID.map(() => ({ x: 0, y: 0, z: 0, d: 0 }));
globalThis.Space = { Station, PLAN, MODS, SOLID, HALF, CUT, HULL, DOOR, DCUT, LX, DZ, SILL, HOVER, BODY, RING, TOP, WING, HUB, LOCK, LAB, HAB, OUT };
void n1;
})();
