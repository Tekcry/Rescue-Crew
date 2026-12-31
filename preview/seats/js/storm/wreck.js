// The oil rig as it comes down: every floor, stair, tank, container, leg and length of crane boom is a solid block that can tear loose, tumble, hit things, break, splash, float and sink.
// Blocks are boxes fixed together. They push on each other and on whatever still stands, so nothing passes through anything. Same sums on every computer: only Dice for luck. No drawing in here.
(function () {
const { Sim, DT, clamp, Ship, _ } = Rescue, { V, Q, G, UP } = _;
const H = DT / 2, SLOP = .02, SKIN = .04, S = 16, a1 = V(), a2 = V(), a3 = V(), a4 = V(), q1 = Q(), q2 = Q(), W = {}, abs = Math.abs, sqrt = Math.sqrt;
// Steel in kilograms, and how each kind of thing floats: how much more water it can push aside than it weighs, and for how many seconds, before it has filled and goes under
const FLOAT = { slab: [1.34, 22, 66], bridge: [1.16, 12, 26], box: [1.75, 28, 95], tank: [2.3, 45, 130], block: [1.42, 35, 75], cab: [1.2, 7, 14], stair: [1.05, 4, 9], pile: [.42, 0, 0], brace: [.6, 0, 0], tower: [.45, 0, 0], boom: [.5, 0, 0], hook: [.15, 0, 0], solid: [.35, 0, 0], column: [.5, 0, 0] };

// ---------- What two boxes make of each other: up to four places where they touch, which way, and how deep ----------
const RM = new Float64Array(9), AB = new Float64Array(9), PA = new Float64Array(96), PB = new Float64Array(96), hit = { n: 0, x: 0, y: 0, z: 0, px: new Float64Array(12), py: new Float64Array(12), pz: new Float64Array(12), d: new Float64Array(12) };
function clip(src, n, dst, nx, ny, nz, off) { // keeps the side of a polygon where p.n <= off
  let m = 0; for (let i = 0; i < n; i++) { const a = i * 3, b = (i + 1 === n ? 0 : i + 1) * 3, da = src[a] * nx + src[a + 1] * ny + src[a + 2] * nz - off, db = src[b] * nx + src[b + 1] * ny + src[b + 2] * nz - off;
    if (da <= 0) { dst[m] = src[a]; dst[m + 1] = src[a + 1]; dst[m + 2] = src[a + 2]; m += 3; } if (da < 0 && db > 0 || da > 0 && db < 0) { const k = da / (da - db); dst[m] = src[a] + (src[b] - src[a]) * k; dst[m + 1] = src[a + 1] + (src[b + 1] - src[a + 1]) * k; dst[m + 2] = src[a + 2] + (src[b + 2] - src[a + 2]) * k; m += 3; } }
  return m / 3;
}
// A at i, B at j, in lists of [middle 3, axes 9, half sizes 3, reach]. The answer points from B to A. depth is minus a gap when they are only near
function touch(A, i, B, j, m) {
  hit.n = 0; const dx = B[j] - A[i], dy = B[j + 1] - A[i + 1], dz = B[j + 2] - A[i + 2], r = A[i + 15] + B[j + 15] + m; if (dx * dx + dy * dy + dz * dz > r * r) return 0;
  const ha = i + 12, hb = j + 12; let best = -1e9, kind = -1, sg = 1;
  for (let k = 0; k < 3; k++) for (let l = 0; l < 3; l++) { const p = i + 3 + k * 3, q = j + 3 + l * 3, v = A[p] * B[q] + A[p + 1] * B[q + 1] + A[p + 2] * B[q + 2]; RM[k * 3 + l] = v; AB[k * 3 + l] = abs(v) + 1e-7; }
  const ta0 = dx * A[i + 3] + dy * A[i + 4] + dz * A[i + 5], ta1 = dx * A[i + 6] + dy * A[i + 7] + dz * A[i + 8], ta2 = dx * A[i + 9] + dy * A[i + 10] + dz * A[i + 11];
  for (let k = 0; k < 3; k++) { const t = k === 0 ? ta0 : k === 1 ? ta1 : ta2, s = abs(t) - A[ha + k] - B[hb] * AB[k * 3] - B[hb + 1] * AB[k * 3 + 1] - B[hb + 2] * AB[k * 3 + 2]; if (s > m) return 0; if (s > best) { best = s; kind = k; sg = t < 0 ? -1 : 1; } }
  for (let l = 0; l < 3; l++) { const q = j + 3 + l * 3, t = dx * B[q] + dy * B[q + 1] + dz * B[q + 2], s = abs(t) - B[hb + l] - A[ha] * AB[l] - A[ha + 1] * AB[3 + l] - A[ha + 2] * AB[6 + l]; if (s > m) return 0; if (s > best + .001) { best = s; kind = 3 + l; sg = t < 0 ? -1 : 1; } }
  let eb = -1e9, ek = 0, el = 0, es = 1; for (let k = 0; k < 3; k++) { const k1 = (k + 1) % 3, k2 = (k + 2) % 3, t1 = k1 === 0 ? ta0 : k1 === 1 ? ta1 : ta2, t2 = k2 === 0 ? ta0 : k2 === 1 ? ta1 : ta2; for (let l = 0; l < 3; l++) { const c = RM[k * 3 + l], n2 = 1 - c * c; if (n2 < .03) continue; const l1 = (l + 1) % 3, l2 = (l + 2) % 3, t = t2 * RM[k1 * 3 + l] - t1 * RM[k2 * 3 + l], s = (abs(t) - A[ha + k1] * AB[k2 * 3 + l] - A[ha + k2] * AB[k1 * 3 + l] - B[hb + l1] * AB[k * 3 + l2] - B[hb + l2] * AB[k * 3 + l1]) / sqrt(n2); if (s > m) return 0; if (s > eb) { eb = s; ek = k; el = l; es = t < 0 ? -1 : 1; } } }
  if (eb > best + .04) { // edge against edge
    const p = i + 3 + ek * 3, q = j + 3 + el * 3, ax = A[p], ay = A[p + 1], az = A[p + 2], bx = B[q], by = B[q + 1], bz = B[q + 2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = es / sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l; /* from A to B */ if (nx * dx + ny * dy + nz * dz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    let x = A[i], y = A[i + 1], z = A[i + 2], u = B[j], v = B[j + 1], w = B[j + 2]; for (let k = 0; k < 3; k++) { if (k !== ek) { const o = i + 3 + k * 3, h = nx * A[o] + ny * A[o + 1] + nz * A[o + 2] < 0 ? -A[ha + k] : A[ha + k]; x += A[o] * h; y += A[o + 1] * h; z += A[o + 2] * h; } if (k !== el) { const o = j + 3 + k * 3, h = nx * B[o] + ny * B[o + 1] + nz * B[o + 2] < 0 ? B[hb + k] : -B[hb + k]; u += B[o] * h; v += B[o + 1] * h; w += B[o + 2] * h; } }
    const ex = u - x, ey = v - y, ez = w - z, c = ax * bx + ay * by + az * bz, da = ex * ax + ey * ay + ez * az, db = ex * bx + ey * by + ez * bz, f = 1 / (1 - c * c), s = clamp((da - c * db) * f, -A[ha + ek], A[ha + ek]), t = clamp((c * da - db) * f, -B[hb + el], B[hb + el]);
    hit.n = 1; hit.x = -nx; hit.y = -ny; hit.z = -nz; hit.px[0] = (x + ax * s + u + bx * t) / 2; hit.py[0] = (y + ay * s + v + by * t) / 2; hit.pz[0] = (z + az * s + w + bz * t) / 2; hit.d[0] = -eb; return 1;
  }
  // face against whatever: the other box's nearest face, cut down to the size of this one
  const fa = kind < 3, X = fa ? A : B, xi = fa ? i : j, Y = fa ? B : A, yi = fa ? j : i, k = fa ? kind : kind - 3, o = xi + 3 + k * 3, s = fa ? sg : -sg, nx = X[o] * s, ny = X[o + 1] * s, nz = X[o + 2] * s; /* out of X, towards Y */ let f = 0, fd = 1e9, fs = 1; for (let l = 0; l < 3; l++) { const q = yi + 3 + l * 3, d = nx * Y[q] + ny * Y[q + 1] + nz * Y[q + 2]; if (-abs(d) < fd) { fd = -abs(d); f = l; fs = d > 0 ? -1 : 1; } }
  const f1 = (f + 1) % 3, f2 = (f + 2) % 3, yo = yi + 3, hy = yi + 12, g = Y[hy + f] * fs, u1 = Y[hy + f1], u2 = Y[hy + f2]; for (let c = 0; c < 4; c++) { const e1 = c === 1 || c === 2 ? u1 : -u1, e2 = c > 1 ? u2 : -u2; for (let d = 0; d < 3; d++) PA[c * 3 + d] = Y[yi + d] + Y[yo + f * 3 + d] * g + Y[yo + f1 * 3 + d] * e1 + Y[yo + f2 * 3 + d] * e2; }
  let n = 4, P = PA, R = PB; for (let c = 1; c < 3 && n; c++) { const l = (k + c) % 3, q = xi + 3 + l * 3, ux = X[q], uy = X[q + 1], uz = X[q + 2], m0 = X[xi] * ux + X[xi + 1] * uy + X[xi + 2] * uz, h = X[xi + 12 + l]; n = clip(P, n, R, ux, uy, uz, m0 + h); n = clip(R, n, P, -ux, -uy, -uz, h - m0); }
  const h0 = X[xi] * nx + X[xi + 1] * ny + X[xi + 2] * nz + X[xi + 12 + k]; let c = 0; for (let e = 0; e < n && c < 12; e++) { const x = P[e * 3], y = P[e * 3 + 1], z = P[e * 3 + 2], d = x * nx + y * ny + z * nz - h0; if (d > m) continue; hit.px[c] = x - nx * d / 2; hit.py[c] = y - ny * d / 2; hit.pz[c] = z - nz * d / 2; hit.d[c++] = -d; }
  if (c > 4) { // the deepest, and the three that hold it up best
    const take = (e, t) => { if (e === t) return; for (const l of [hit.px, hit.py, hit.pz, hit.d]) { const v = l[e]; l[e] = l[t]; l[t] = v; } }; let b = 0; for (let e = 1; e < c; e++) if (hit.d[e] > hit.d[b]) b = e; take(b, 0); let bd = -1; for (let e = 1; e < c; e++) { const x = hit.px[e] - hit.px[0], y = hit.py[e] - hit.py[0], z = hit.pz[e] - hit.pz[0], d = x * x + y * y + z * z; if (d > bd) { bd = d; b = e; } } take(b, 1);
    const ux = hit.px[1] - hit.px[0], uy = hit.py[1] - hit.py[0], uz = hit.pz[1] - hit.pz[0]; let hi = -1e9, lo = 1e9, bi = 2, li = 3; for (let e = 2; e < c; e++) { const x = hit.px[e] - hit.px[0], y = hit.py[e] - hit.py[0], z = hit.pz[e] - hit.pz[0], d = (uy * z - uz * y) * nx + (uz * x - ux * z) * ny + (ux * y - uy * x) * nz; if (d > hi) { hi = d; bi = e; } if (d < lo) { lo = d; li = e; } } take(bi, 2); take(li === 2 ? bi : li, 3); c = 4;
  }
  hit.n = c; const w = fa ? -1 : 1; hit.x = nx * w; hit.y = ny * w; hit.z = nz * w; return c;
}

// ---------- One thing that can come loose. While it is still part of a floor, or of something bigger that is falling, its deck is put away and it only says which boxes it is made of ----------
class Part extends Ship {
  constructor(n, mod, kind, boxes, m, o = {}) {
    super({ kind: 'wreck', x: 0, z: 0, half: 1, hw: 1, free: 0, deep: 0, taper: 0, house: null, ramp: null, solid: [], pipes: null, rails: false, side: 1 }); this.n_ = n; this.wreck = kind; this.mod = mod; this.bay0 = mod.bay; this.boxes = boxes; this.kg = m; this.gone = true; this.sunk = false; this.body = null; this.off = false; Object.assign(this, o);
    const [f, a, b] = FLOAT[kind]; this.f0 = f; this.fill = a + (b - a) * Dice.roll(); this.fix = Q(); this.up = -1; this.vol = 0; for (const b of boxes) { b.part = this; b.kg = 0; this.vol += b.h.x * b.h.y * b.h.z; } for (const b of boxes) b.kg = m * b.h.x * b.h.y * b.h.z / this.vol; this.wetT = 0; this.pos.set(0, -900, 0); this.done();
  }
  // How much of its own weight the water can hold up by now
  get lift() { const k = this.wetT / (this.fill || 1); return k < 1 ? this.f0 : Math.max(.55 * Math.min(1, this.f0), this.f0 - (this.wetT - this.fill) * .035); }
  // Where a place on the rig as it was built is now, as drawn
  where(r, o) { return o.copy(r).sub(this.body.c0).applyQuaternion(q1.copy(this.fix).conjugate().premultiply(this.q)).add(this.pos); }
  // Which way up it has come to rest: the side nearest the sky is the one to stand on
  face() {
    const b = this.boxes[0], B = this.body; let best = -9, k = 0; for (let i = 0; i < 6; i++) { a1.set(i % 3 === 0 ? 1 : 0, i % 3 === 1 ? 1 : 0, i % 3 === 2 ? 1 : 0).multiplyScalar(i < 3 ? 1 : -1).applyQuaternion(b.q).applyQuaternion(B.q); const v = a1.y + (i === this.up ? .25 : 0); if (v > best) { best = v; k = i; } } if (k === this.up) return; this.up = k;
    // a frame of its own with that side as its deck, and the boxes measured in it
    const ax = i => V(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0), y = ax(k % 3).multiplyScalar(k < 3 ? 1 : -1), h = [b.h.x, b.h.y, b.h.z], o = [(k + 1) % 3, (k + 2) % 3], z = ax(h[o[0]] > h[o[1]] ? o[0] : o[1]), x = V().crossVectors(y, z), M = new THREE.Matrix4().makeBasis(x, y, z); this.fix.copy(b.q).multiply(q1.setFromRotationMatrix(M)); const inv = Q().copy(this.fix).conjugate(); this.solid.length = 0; let ex = 0, ez = 0, ey = 0;
    for (const c of this.boxes) { const p = V().copy(c.p).sub(B.c0).applyQuaternion(inv), e = [V(c.h.x, 0, 0), V(0, c.h.y, 0), V(0, 0, c.h.z)].map(v => v.applyQuaternion(c.q).applyQuaternion(inv)), hx = abs(e[0].x) + abs(e[1].x) + abs(e[2].x), hy = abs(e[0].y) + abs(e[1].y) + abs(e[2].y), hz = abs(e[0].z) + abs(e[1].z) + abs(e[2].z); this.solid.push({ x0: p.x - hx, x1: p.x + hx, y0: p.y - hy, y1: p.y + hy, z0: p.z - hz, z1: p.z + hz }); ex = Math.max(ex, abs(p.x) + hx); ey = Math.max(ey, abs(p.y) + hy); ez = Math.max(ez, abs(p.z) + hz); }
    this.hw = ex; this.half = ez; this.tall = ey; this.deep = ey; this.span = sqrt(ex * ex + ey * ey + ez * ez); this.top_ = this.solid[0].y1; this.turned = true;
  }
  floor(x, y, z) { let f = -99; if (this.n.y > .35) for (const b of this.solid) if (b.y1 > f && y > b.y1 - .9 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) f = b.y1; return f; }
  level() { return this.top_; } slope() { return this.top_; } width() { return this.hw; } railed() { return false; } lee() { return false; } covered() { return false; } open(l, o) { return o.copy(l); } route(a, b, o) { return o.copy(b); }
  top() { return this.pos.y + this.tall; }
  holds(p) { const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z, r = this.span + 2.6; return x * x + y * y + z * z < r * r; }
  close(p, r = 3) { const o = []; for (const b of this.solid) if (p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r && p.y > b.y0 - r && p.y < b.y1 + r) o.push(b); return o; }
  out(p, r, n, body, near) {
    this.hitBy = null; for (const b of near) { const u = b.y1 + r - p.y, d = p.y - b.y0 + r, a = p.x - b.x0 + r, c = b.x1 + r - p.x, e = p.z - b.z0 + r, f = b.z1 + r - p.z, m = Math.min(u, d, a, c, e, f); if (m <= 0) continue;
      if (m === u) n.set(0, 1, 0); else if (m === d) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === e ? -1 : 1); return m; } return 0;
  }
  move() { // it goes where the block it is made of goes
    const B = this.body; if (this.gone || !B) return; this.pp.copy(this.pos); this.pq.copy(this.q); if (this.up < 0 || (this.look_ = (this.look_ | 0) + 1) % 6 === 0) this.face(); /* which side is up is looked at ten times a second */ this.pos.copy(B.pos); this.q.copy(B.q).multiply(this.fix); if (this.turned) { this.turned = false; this.pq.copy(this.q); if (this.oq) { this.oq.copy(this.q); this.op.copy(this.pos); } } this.v.set(B.s[0], B.s[1], B.s[2]); this.w.set(B.s[3], B.s[4], B.s[5]); this.quake = 0; this.done(); if (B.asleep) this.pp.copy(this.pos);
  }
}

// ---------- A block: some parts fixed together, with weight and spin. Built where they stood on the rig, so its own axes are the rig's. im is one over its mass, or 0 for something that stands ----------
class Block {
  constructor(parts, stands = null) { this.parts = parts; this.stands = stands; this.c0 = V(); this.pos = V(); this.q = Q(); this.s = new Float64Array(12); this.R = new Float64Array(9); this.ib = new Float64Array(9); this.I = new Float64Array(9); this.ab = new Float64Array(6); this.im = 0; this.jolt = 0; this.jv = 0; this.at = V(); this.age = 0; this.ghost = 0; this.wet = 0; this.deepest = 0; this.asleep = false; this.idle = 0; this.on = null; this.reach = 0; this.weigh(); }
  weigh() {
    const l = this.boxes = []; for (const p of this.parts) for (const b of p.boxes) l.push(b); this.n = l.length; if (!this.bx || this.bx.length < this.n * S) this.bx = new Float64Array(this.n * S); let m = 0; this.c0.set(0, 0, 0); for (const b of l) { m += b.kg; this.c0.addScaledVector(b.p, b.kg); } this.c0.divideScalar(m); this.m = m; if (!this.stands) this.im = 1 / m;
    let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0, vol = 0; this.reach = 0; for (const b of l) { const p = a1.copy(b.p).sub(this.c0), k = b.kg / 3; xx += b.kg * (p.y * p.y + p.z * p.z); yy += b.kg * (p.x * p.x + p.z * p.z); zz += b.kg * (p.x * p.x + p.y * p.y); xy -= b.kg * p.x * p.y; xz -= b.kg * p.x * p.z; yz -= b.kg * p.y * p.z; vol += b.h.x * b.h.y * b.h.z; this.reach = Math.max(this.reach, p.length() + b.h.length());
      for (let i = 0; i < 3; i++) { const h = i === 0 ? b.h.x : i === 1 ? b.h.y : b.h.z, e = a2.set(i === 0 ? h : 0, i === 1 ? h : 0, i === 2 ? h : 0).applyQuaternion(b.q); xx += k * (e.y * e.y + e.z * e.z); yy += k * (e.x * e.x + e.z * e.z); zz += k * (e.x * e.x + e.y * e.y); xy -= k * e.x * e.y; xz -= k * e.x * e.z; yz -= k * e.y * e.z; } }
    const c = this.ib, A = yy * zz - yz * yz, B = xz * yz - xy * zz, C = xy * yz - xz * yy, d = 1 / (xx * A + xy * B + xz * C); c[0] = A * d; c[1] = c[3] = B * d; c[2] = c[6] = C * d; c[4] = (xx * zz - xz * xz) * d; c[5] = c[7] = (xy * xz - xx * yz) * d; c[8] = (xx * yy - xy * xy) * d;
    this.vol = vol; for (const b of l) { if (b.r) continue; b.r = new Float64Array(9); for (let i = 0; i < 3; i++) { a2.set(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0).applyQuaternion(b.q); b.r[i * 3] = a2.x; b.r[i * 3 + 1] = a2.y; b.r[i * 3 + 2] = a2.z; } } this.big = l.length > 14 ? l.slice().sort((a, b) => b.kg - a.kg || a.p.x - b.p.x || a.p.z - b.p.z).slice(0, 14) : l; this.kgBig = this.big.reduce((v, b) => v + b.kg, 0);
  }
  // Put where another block, or a standing floor, has carried it, and moving as that does. p, q: where the rig's own origin and axes have gone to
  put(p, q, from) { this.q.copy(q); this.pos.copy(this.c0).applyQuaternion(q).add(p); if (from) { const s = this.s, f = from.s, x = this.pos.x - from.pos.x, y = this.pos.y - from.pos.y, z = this.pos.z - from.pos.z; s[0] = f[0] + f[4] * z - f[5] * y; s[1] = f[1] + f[5] * x - f[3] * z; s[2] = f[2] + f[3] * y - f[4] * x; s[3] = f[3]; s[4] = f[4]; s[5] = f[5]; } this.lay(); return this; }
  origin(o) { return o.copy(this.c0).applyQuaternion(this.q).negate().add(this.pos); }
  spot(r, o) { return o.copy(r).sub(this.c0).applyQuaternion(this.q).add(this.pos); } // where a place on the rig as it was built has gone
  velAt(x, y, z, o) { const s = this.s; x -= this.pos.x; y -= this.pos.y; z -= this.pos.z; return o.set(s[0] + s[4] * z - s[5] * y, s[1] + s[5] * x - s[3] * z, s[2] + s[3] * y - s[4] * x); }
  lay() { // its boxes, and how it answers a twist, as it lies now
    const { x, y, z, w } = this.q, R = this.R, b = this.bx, ab = this.ab, px = this.pos.x, py = this.pos.y, pz = this.pos.z, c = this.c0; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y);
    ab[0] = ab[1] = ab[2] = 1e9; ab[3] = ab[4] = ab[5] = -1e9; for (let k = 0; k < this.n; k++) { const e = this.boxes[k], i = k * S, u = e.p.x - c.x, v = e.p.y - c.y, t = e.p.z - c.z; b[i] = px + R[0] * u + R[1] * v + R[2] * t; b[i + 1] = py + R[3] * u + R[4] * v + R[5] * t; b[i + 2] = pz + R[6] * u + R[7] * v + R[8] * t; const h = e.h, r = e.r; for (let a = 0; a < 3; a++) { const j = i + 3 + a * 3, p = r[a * 3], q = r[a * 3 + 1], s = r[a * 3 + 2]; b[j] = R[0] * p + R[1] * q + R[2] * s; b[j + 1] = R[3] * p + R[4] * q + R[5] * s; b[j + 2] = R[6] * p + R[7] * q + R[8] * s; } b[i + 12] = h.x - SKIN; b[i + 13] = h.y - SKIN; b[i + 14] = h.z - SKIN; b[i + 15] = sqrt(h.x * h.x + h.y * h.y + h.z * h.z);
      for (let d = 0; d < 3; d++) { const g = abs(b[i + 3 + d]) * h.x + abs(b[i + 6 + d]) * h.y + abs(b[i + 9 + d]) * h.z; if (b[i + d] - g < ab[d]) ab[d] = b[i + d] - g; if (b[i + d] + g > ab[3 + d]) ab[3 + d] = b[i + d] + g; } }
    if (this.im) { const c = this.ib, I = this.I; for (let i = 0; i < 3; i++) { const p = R[i * 3], q = R[i * 3 + 1], s = R[i * 3 + 2], m0 = p * c[0] + q * c[3] + s * c[6], m1 = p * c[1] + q * c[4] + s * c[7], m2 = p * c[2] + q * c[5] + s * c[8]; for (let j = 0; j < 3; j++) I[i * 3 + j] = m0 * R[j * 3] + m1 * R[j * 3 + 1] + m2 * R[j * 3 + 2]; } }
  }
  shove(x, y, z, p) { const s = this.s, I = this.I, m = this.im; if (!m) return; this.asleep = false; this.idle = 0; s[0] += x * m; s[1] += y * m; s[2] += z * m; const u = p.x - this.pos.x, v = p.y - this.pos.y, w = p.z - this.pos.z, tx = v * z - w * y, ty = w * x - u * z, tz = u * y - v * x; s[3] += I[0] * tx + I[1] * ty + I[2] * tz; s[4] += I[3] * tx + I[4] * ty + I[5] * tz; s[5] += I[6] * tx + I[7] * ty + I[8] * tz; }
}

// ---------- The sums: one row for each push that keeps two blocks apart, rubs between them, or holds a joint together ----------
const pool = []; let rows = 0;
function row(a, b, x, y, z, nx, ny, nz) {
  let r = pool[rows]; if (!r) r = pool[rows] = { a: null, b: null, d: new Float64Array(15), k: 0, acc: 0, want: 0, push: 0, pacc: 0, of: null, mu: 0, lo: 0, i: 0, j: 0, v0: 0, x: 0, y: 0, z: 0, kind: 0 }; rows++; const d = r.d, ax = x - a.pos.x, ay = y - a.pos.y, az = z - a.pos.z, bx = x - b.pos.x, by = y - b.pos.y, bz = z - b.pos.z, I = a.I, J = b.I; r.a = a; r.b = b; r.acc = r.pacc = r.push = r.want = 0; r.of = null; r.kind = 0; r.lo = 0; r.x = x; r.y = y; r.z = z;
  const tx = ay * nz - az * ny, ty = az * nx - ax * nz, tz = ax * ny - ay * nx; d[0] = nx; d[1] = ny; d[2] = nz; d[3] = tx; d[4] = ty; d[5] = tz; let k = a.im + b.im; if (a.im) { d[6] = I[0] * tx + I[1] * ty + I[2] * tz; d[7] = I[3] * tx + I[4] * ty + I[5] * tz; d[8] = I[6] * tx + I[7] * ty + I[8] * tz; k += tx * d[6] + ty * d[7] + tz * d[8]; } else d[6] = d[7] = d[8] = 0;
  const ux = by * nz - bz * ny, uy = bz * nx - bx * nz, uz = bx * ny - by * nx; d[9] = ux; d[10] = uy; d[11] = uz; if (b.im) { d[12] = J[0] * ux + J[1] * uy + J[2] * uz; d[13] = J[3] * ux + J[4] * uy + J[5] * uz; d[14] = J[6] * ux + J[7] * uy + J[8] * uz; k += ux * d[12] + uy * d[13] + uz * d[14]; } else d[12] = d[13] = d[14] = 0; r.k = 1 / k; return r;
}
const speed = (r, o) => { const d = r.d, s = r.a.s, t = r.b.s; return d[0] * (s[o] - t[o]) + d[1] * (s[o + 1] - t[o + 1]) + d[2] * (s[o + 2] - t[o + 2]) + d[3] * s[o + 3] + d[4] * s[o + 4] + d[5] * s[o + 5] - d[9] * t[o + 3] - d[10] * t[o + 4] - d[11] * t[o + 5]; };
const give = (r, j, o) => { const d = r.d, s = r.a.s, t = r.b.s, m = r.a.im * j, n = r.b.im * j; if (m) { s[o] += d[0] * m; s[o + 1] += d[1] * m; s[o + 2] += d[2] * m; s[o + 3] += d[6] * j; s[o + 4] += d[7] * j; s[o + 5] += d[8] * j; } if (n) { t[o] -= d[0] * n; t[o + 1] -= d[1] * n; t[o + 2] -= d[2] * n; t[o + 3] -= d[12] * j; t[o + 4] -= d[13] * j; t[o + 5] -= d[14] * j; } };
function solveRows(n) {
  for (let e = 0; e < n; e++) for (let i = 0; i < rows; i++) { const r = pool[i]; let j = (r.want - speed(r, 0)) * r.k; const was = r.acc; if (r.kind === 0) r.acc = was + j < 0 ? 0 : was + j; else if (r.kind === 1) { const m = r.mu * r.of.acc; r.acc = clamp(was + j, -m, m); } else r.acc = was + j; j = r.acc - was; if (j) give(r, j, 0); }
  for (let e = 0; e < 5; e++) for (let i = 0; i < rows; i++) { const r = pool[i]; if (r.kind === 1 || r.kind === 0 && !r.push) continue; let j = (r.push - speed(r, 6)) * r.k; const was = r.pacc; r.pacc = r.kind === 0 && was + j < 0 ? 0 : was + j; j = r.pacc - was; if (j) give(r, j, 6); } // eases apart what is too deep, without that becoming speed
}
// Everything between two blocks
function meet(a, b, t) {
  const A = a.ab, B = b.ab, s = a.s, u = b.s, m = Math.min(.5, .06 + (abs(s[0] - u[0]) + abs(s[1] - u[1]) + abs(s[2] - u[2]) + (abs(s[3]) + abs(s[4]) + abs(s[5])) * a.reach) * H); if (A[0] > B[3] + m || A[3] < B[0] - m || A[1] > B[4] + m || A[4] < B[1] - m || A[2] > B[5] + m || A[5] < B[2] - m) return 0; let got = 0;
  for (let i = 0; i < a.n; i++) { const p = i * S, x = a.bx, r = x[p + 15] + m; if (x[p] - r > B[3] || x[p] + r < B[0] || x[p + 1] - r > B[4] || x[p + 1] + r < B[1] || x[p + 2] - r > B[5] || x[p + 2] + r < B[2]) continue;
    for (let j = 0; j < b.n; j++) { const c = touch(x, p, b.bx, j * S, m); if (!c) continue; got += c; const nx = hit.x, ny = hit.y, nz = hit.z, mu = b.slick || a.slick ? .12 : .34; let tx = abs(nx) > .7 ? ny : 0, ty = abs(nx) > .7 ? -nx : nz, tz = abs(nx) > .7 ? 0 : -ny; const l = 1 / sqrt(tx * tx + ty * ty + tz * tz); tx *= l; ty *= l; tz *= l; const wx = ny * tz - nz * ty, wy = nz * tx - nx * tz, wz = nx * ty - ny * tx;
      for (let k = 0; k < c; k++) { const x = hit.px[k], y = hit.py[k], z = hit.pz[k], d = hit.d[k], q = row(a, b, x, y, z, nx, ny, nz); q.i = i; q.j = j; const v = q.v0 = speed(q, 0); q.want = d < 0 ? d / H : v < -3 ? -v * .1 : 0; q.push = d > SLOP ? Math.min(3, (d - SLOP) * .25 / H) : 0; if (d > a.over) a.over = d; const f = row(a, b, x, y, z, tx, ty, tz); f.kind = 1; f.of = q; f.mu = mu; const g = row(a, b, x, y, z, wx, wy, wz); g.kind = 1; g.of = q; g.mu = mu; } } }
  return got;
}
Object.assign(Rescue, { Part, Block, wreckage: { touch, hit, row, solveRows, meet, pool, H, S, begin: () => { rows = 0; }, count: () => rows } });
})();
