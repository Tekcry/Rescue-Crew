// Storm winch - physics. No drawing in here: main.js reads this state and draws it.
// Units: metres, kilograms, seconds. Helicopter faces -Z, right is +X, up is +Y.
(function () {
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const RESPAWN = 30, RELIEF = { squall: [45, 1e9], storm: [90, 1], monster: [0, 0] }; /* how long relief from the base takes to come and how many times it will: not at all in the worst of it */
const G = 9.81, DT = 1 / 60, SUB = 10, H = DT / SUB;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const UP = V(0, 1, 0);

const WEATHER = {
  squall:  { name: 'Squall',        sea: 0.55, wind: 7,  gust: 3, run: .8, thick: .45, fuel: 480, people: 3, sink: 380, cold: 460, tire: 60, swim: 1, waves: 'Up to 4 m waves' },
  storm:   { name: 'Storm',         sea: 0.95, wind: 13, gust: 6, run: 2.6, thick: .7, fuel: 480, people: 4, sink: 330, cold: 400, tire: 45, swim: 1.15, waves: 'Up to 7 m waves' },
  monster: { name: 'Monster storm', sea: 1, wind: 20, gust: 9, run: 5.2, thick: 1, fuel: 540, people: 5, sink: 300, cold: 240, tire: 38, swim: 1.7, waves: 'Waves up to 20 m high',
    // [height above still water, length, heading]: a long ocean swell with rough water on top
    base: [[6.0, 150, 0], [2.9, 92, 24], [1.2, 44, -22], [0.45, 19, 50], [0.18, 9, -70]] }
};
const CAST = [
  { name: 'Skipper',  look: 'skipper',  warm: 1.0, on: 'hull', wait: 'stand' },
  { name: 'Biscuit',  look: 'dog',      warm: 1.0, at: [7.5, -4.5] },
  { name: 'Deckhand', look: 'deckhand', warm: 0.9, on: 'hull', seat: [0, 3.08, 1.8], wait: 'sit' },
  { name: 'Cook',     look: 'cook',     warm: 0.95, at: [11, 9] },
  { name: 'Engineer', look: 'engineer', warm: 1.0, at: [-14, -9] }
];

// Something huge has gone in: a hump that sinks into a hollow, and a few round waves running out from it, lower the further they get. The picture of the sea does these same sums
function ripple(r, x, z, t, o) {
  const g = t - r.t; if (g < 0 || g > 28) return; const R = 5 + g * 9.5, dx = x - r.x, dz = z - r.z, d = Math.sqrt(dx * dx + dz * dz) || 1e-3, e = d - R; if (e > 20 || e < -20) return;
  const u = e / 20, v = 1 - u * u, A = r.a * Math.min(1, g * 1.6) * Math.sqrt(16 / (11 + R)) * (1 - g / 28), c = Math.cos(e * .33), s = Math.sin(e * .33), h = A * v * v * c, k = A * (v * -.2 * u * c - v * v * .33 * s);
  o.h += h; o.sx += k * dx / d; o.sz += k * dz / d; o.vy -= k * 9.5; o.vx += h * 1.9 * dx / d; o.vz += h * 1.9 * dz / d;
}
// ---------- Sea: a sum of Gerstner waves, evaluated identically here and in the water shader ----------
class Sea {
  constructor(scale, own, turn = 0, sets = true) {
    let base = own || [[1.0, 46, 0], [0.55, 29, 28], [0.32, 17, -35], [0.18, 10, 62], [0.09, 6.3, -80]];
    // Real seas come in sets: each of the two big swells has a longer companion a few degrees off it, so the big ones arrive together, then there is a lull, and no crest is the same height along its length
    if (sets) base = [...base.map(([a, l, d], i) => [a * (i < 2 ? .84 : 1), l, d]), ...base.slice(0, 2).map(([a, l, d], i) => [a * .16, l * (i ? 1.22 : 1.3), d + (i ? 11 : -13)])];
    this.Q = 0.72;
    this.waves = base.map(([a, l, d], i) => {
      const k = 2 * Math.PI / l, r = (d + 200 + turn) * Math.PI / 180;
      // No real wave train is the same height all along its crests, or from one crest to the next: each of the three big ones swells and dies away in groups that travel at half its own speed, slantwise across it
      const g = sets && i < 3 ? [.5, .5, .4][i] : 0, gk = k / 4.6, ga = r + (i % 2 ? 1.15 : -1.15), gx = Math.cos(ga) * gk, gz = Math.sin(ga) * gk;
      return { a: a * scale, k, w: Math.sqrt(G * k), dx: Math.cos(r), dz: Math.sin(r), ph: i * 1.7, lam: l, g, gx, gz, go: .5 * Math.sqrt(G * k) / k * (gx * Math.cos(r) + gz * Math.sin(r)), gp: i * 2.4 + .7, gn: 1 / Math.sqrt(1 + g * g / 2) };
    });
    this.amp = this.waves.reduce((s, w) => s + w.a, 0); this.blocks = []; this.rings = []; this.m = new Float64Array(this.waves.length);
  }
  // Whatever stands in the sea changes it. A hull throws part of each wave back, so the water stands higher against the side it hits,
  // and behind it lies a lee the waves only fill in again further off; short waves are stopped by a small hull, a long swell only by a big one.
  // Fills m with how much of each wave train is left at a place, and says whether anything is in the way at all. The picture of the sea does these same sums.
  lee(x, z, skip) {
    const m = this.m, ws = this.waves; let any = false;
    for (const B of this.blocks) { if (B.of === skip || B.k <= 0) continue; const rx = x - B.x, rz = z - B.z, r2 = rx * rx + rz * rz; if (r2 >= B.far) continue;
      if (!any) { any = true; for (let i = 0; i < ws.length; i++) m[i] = 1; } const fd = B.k * Math.min(1, (B.far - r2) / (B.far * .35));
      for (let i = 0; i < ws.length; i++) { const w = ws[i], s = rx * w.dx + rz * w.dz, e = rz * w.dx - rx * w.dz, cu = Math.abs(B.ux * w.dx + B.uz * w.dz), su = Math.abs(B.uz * w.dx - B.ux * w.dz), D = B.a * cu + B.b * su, Wd = B.a * su + B.b * cu;
        const blk = fd * Math.min(1, 2.4 * Wd / w.lam), back = s - D, ew = w.lam * .2 + 1 + Math.max(0, back) * .3, g = clamp((Wd - Math.abs(e)) / ew * .5 + .5, 0, 1), edge = g * g * (3 - 2 * g) * blk; if (edge <= 0) continue;
        if (back > 0) { const q = back / clamp(.5 * Wd * Wd / w.lam, Wd * .8, Wd * 2.5); m[i] *= 1 - .8 * edge / (1 + q * q); }
        else if (-s - D > 0) { const q = (-s - D) / (w.lam * .3); m[i] *= 1 + .3 * edge / (1 + q * q); }
        else m[i] *= 1 + edge * (.3 - 1.1 * (s + D) / (2 * D)); } }
    return any;
  }
  // how much of a wave train's height there is at a place in its groups: about a half to one and a half
  env(w, x, z, t) { return w.g ? w.gn * (1 + w.g * Math.sin(w.gx * x + w.gz * z - w.go * t + w.gp)) : 1; }
  // Water surface at a world x,z: height, water velocity and surface slope
  at(x, z, t, o, skip) {
    let px = x, pz = z; const ws = this.waves, m = this.m, near = this.blocks.length > 0; let lee = near && this.lee(x, z, skip);
    for (let n = 0; n < 3; n++) {
      let dx = 0, dz = 0;
      for (let i = 0; i < ws.length; i++) { const w = ws[i], c = Math.cos(w.k * (w.dx * px + w.dz * pz) - w.w * t + w.ph) * w.a * this.Q * (lee ? m[i] : 1) * this.env(w, px, pz, t); dx += w.dx * c; dz += w.dz * c; }
      px = x - dx; pz = z - dz; if (near) lee = this.lee(px, pz, skip);
    }
    o.h = 0; o.vx = 0; o.vy = 0; o.vz = 0; o.sx = 0; o.sz = 0;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i], a = (lee ? w.a * m[i] : w.a) * this.env(w, px, pz, t), th = w.k * (w.dx * px + w.dz * pz) - w.w * t + w.ph, s = Math.sin(th), c = Math.cos(th);
      o.h += a * s; o.vy -= a * w.w * c;
      o.vx += this.Q * a * w.w * w.dx * s; o.vz += this.Q * a * w.w * w.dz * s;
      o.sx += a * w.k * w.dx * c; o.sz += a * w.k * w.dz * c;
    }
    if (this.set) { o.vx += this.set.x; o.vz += this.set.z; } // wind and waves carry the surface along, and whatever floats in it
    for (const r of this.rings) ripple(r, x, z, t, o);
    if (this.more) this.more(x, z, t, o); // a flood adds its own level and current
    return o;
  }
}

// ---------- Rigid body: helicopter, wreck, floating debris ----------
class Rigid {
  constructor(m, I, pos) { this.m = m; this.I = I; this.pos = pos; this.q = Q(); this.v = V(); this.w = V(); this.f = V(); this.tq = V(); }
  point(l, o) { return o.copy(l).applyQuaternion(this.q).add(this.pos); }
  velAt(p, o) { const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z, w = this.w; return o.set(this.v.x + w.y * z - w.z * y, this.v.y + w.z * x - w.x * z, this.v.z + w.x * y - w.y * x); }
  push(fx, fy, fz, p) {
    this.f.x += fx; this.f.y += fy; this.f.z += fz;
    const x = p.x - this.pos.x, y = p.y - this.pos.y, z = p.z - this.pos.z;
    this.tq.x += y * fz - z * fy; this.tq.y += z * fx - x * fz; this.tq.z += x * fy - y * fx;
  }
  step(dt) {
    this.v.addScaledVector(this.f, dt / this.m); this.pos.addScaledVector(this.v, dt);
    const qi = r1.copy(this.q).conjugate(), w = a1.copy(this.w).applyQuaternion(qi), t = a2.copy(this.tq).applyQuaternion(qi), I = this.I;
    w.x += (t.x - (I.z - I.y) * w.y * w.z) / I.x * dt; w.y += (t.y - (I.x - I.z) * w.z * w.x) / I.y * dt; w.z += (t.z - (I.y - I.x) * w.x * w.y) / I.z * dt;
    this.w.copy(w.applyQuaternion(this.q)); this.w.clampLength(0, 8);
    const q = this.q, s = dt / 2, wx = this.w.x * s, wy = this.w.y * s, wz = this.w.z * s, { x, y, z, w: qw } = q;
    q.set(x + wx * qw + wy * z - wz * y, y + wy * qw + wz * x - wx * z, z + wz * qw + wx * y - wy * x, qw - wx * x - wy * y - wz * z).normalize();
    this.f.set(0, 0, 0); this.tq.set(0, 0, 0);
  }
}
const r1 = Q(), r2 = Q(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), W = {}, span = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, m: .7, w: 1 / .7, r: .05 }, ROPES = [.5], ROPEL = [.25, .5, .75]; /* span: a point part of the way along a stretch of cable, to try against what is solid */

// ---------- Particles and constraints (XPBD): cable and ragdolls ----------
const part = (m, r, b) => ({ x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, m, w: 1 / m, r, b, sub: 0, wh: -99 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
// t: 0 exact length, 1 no longer than, 2 no shorter than. c: compliance (0 is rigid)
const stick = (a, b, l, t = 0, c = 0) => ({ a, b, l, t, c });
function solve(s) {
  const a = s.a, b = s.b, dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, e = d - s.l;
  if ((s.t === 1 && e <= 0) || (s.t === 2 && e >= 0)) return;
  const ws = a.w + b.w; if (!ws) return;
  const k = e / (ws + s.c / (H * H)) / d;
  a.x -= dx * k * a.w; a.y -= dy * k * a.w; a.z -= dz * k * a.w;
  b.x += dx * k * b.w; b.y += dy * k * b.w; b.z += dz * k * b.w;
  if (s.t === 2) { a.px -= dx * k * a.w; a.py -= dy * k * a.w; a.pz -= dz * k * a.w; b.px += dx * k * b.w; b.py += dy * k * b.w; b.pz += dz * k * b.w; } // keeps bodies apart without throwing them
}
// Damping inside a body or a group of bodies: bleeds off shaking between the parts, leaves the overall swing and spin alone
const I3 = new THREE.Matrix3(), g1 = V(), g2 = V(), g3 = V();
function settle(l, k) {
  let m = 0, x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0; for (const q of l) { m += q.m; x += q.x * q.m; y += q.y * q.m; z += q.z * q.m; vx += q.vx * q.m; vy += q.vy * q.m; vz += q.vz * q.m; }
  x /= m; y /= m; z /= m; vx /= m; vy /= m; vz /= m; let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0; g1.set(0, 0, 0);
  for (const q of l) { const rx = q.x - x, ry = q.y - y, rz = q.z - z, ux = q.vx - vx, uy = q.vy - vy, uz = q.vz - vz; g1.x += q.m * (ry * uz - rz * uy); g1.y += q.m * (rz * ux - rx * uz); g1.z += q.m * (rx * uy - ry * ux); a += q.m * (ry * ry + rz * rz); b += q.m * (rx * rx + rz * rz); c += q.m * (rx * rx + ry * ry); d -= q.m * rx * ry; e -= q.m * rx * rz; f -= q.m * ry * rz; }
  g1.applyMatrix3(I3.set(a, d, e, d, b, f, e, f, c).invert());
  for (const q of l) { if (!q.w) continue; const rx = q.x - x, ry = q.y - y, rz = q.z - z; q.vx += (vx + g1.y * rz - g1.z * ry - q.vx) * k; q.vy += (vy + g1.z * rx - g1.x * rz - q.vy) * k; q.vz += (vz + g1.x * ry - g1.y * rx - q.vz) * k; }
}

// ---------- Active ragdoll: a jointed body whose muscles pull it towards poses ----------
// The approved body: shoulder joints lower and wider, hips a little wider, the head higher so a neck shows. back: the shoulder joints sit that far behind the middle of the chest, so the trunk is DRAWN leaning that much forward of the line from hips to shoulders (Figure, js/storm/art.js); the neck and head are placed to match
const HUMAN = { sh: [.225, .43, 0], hp: [.13, 0, 0], nk: [0, .559, .026], hd: [0, .883, .071], back: .02, arm: [.27, .27], leg: [.36, .36], mass: 1 };
const HUMAN0 = { sh: [.21, .48, 0], hp: [.12, 0, 0], nk: [0, .56, 0], hd: [0, .86, .03], arm: [.27, .27], leg: [.36, .36], mass: 1 }; // the body before it: space and Dead Air stay on it until their own gloves, holds and suit are fitted (js/space/limbs.js places the trunk by these numbers)
const DOG   = { sh: [.13, .56, 0], hp: [.12, 0, 0], nk: [0, .66, -.1], hd: [0, .86, -.24], arm: [.17, .17], leg: [.18, .18], mass: .38 };
// the right hand through one stroke, in body sizes from the hips: [part of the stroke, out, towards the head, down in the water]. The helmet is as wide as the shoulders, so the hand passes outside it
const CRAWL = [[0, .41, .9, .08], [.13, .4, .89, .17], [.25, .36, .64, .4], [.38, .31, .29, .39], [.5, .35, .03, .14], [.63, .46, .14, -.08], [.78, .56, .5, -.15], [.91, .48, .81, -.06]];
// and a hand of somebody who swims badly, the same way: ahead on the water, pressed down, back to the ribs, up and over in front of the chest
const PADDLE = [[0, .38, .87, .16], [.18, .29, .68, .43], [.38, .27, .38, .38], [.54, .31, .36, .22], [.7, .41, .62, .1], [.86, .44, .86, .02]];
function along(K, p) { p -= Math.floor(p); const n = K.length; let i = n - 1; while (i && K[i][0] > p) i--; const at = j => { const q = K[(j + n) % n]; return [q[0] + Math.floor(j / n), q[1], q[2], q[3]]; }, A = at(i - 1), B = at(i), C = at(i + 1), D = at(i + 2), h = C[0] - B[0], u = (p - B[0]) / h, u2 = u * u, u3 = u2 * u, out = [0, 0, 0];
  for (let j = 1; j < 4; j++) out[j - 1] = (2 * u3 - 3 * u2 + 1) * B[j] + (u3 - 2 * u2 + u) * h * (C[j] - A[j]) / (C[0] - A[0]) + (3 * u2 - 2 * u3) * C[j] + (u3 - u2) * h * (D[j] - B[j]) / (D[0] - B[0]); return out; }
// where somebody in tow lies: the middle of their trunk so far out to the side of the rescuer's and so far behind it. The head, as wide as the shoulders, is then beside the rescuer's arm and the neck a straight arm away
const TOW = { out: .76, back: .62 };
// how hard an arm pulls at a point of its stroke: nothing until the catch, most as the hand passes the chest
const pull = p => { p -= Math.floor(p); return p > .13 && p < .5 ? .5 - .5 * Math.cos((p - .13) / .37 * 2 * Math.PI) : 0; };
class Doll {
  constructor(o) {
    const D = this.D = o.look === 'dog' ? DOG : o.old ? HUMAN0 : HUMAN, S = this.S = o.scale || 1.2, M = D.mass, vest = o.vest ?? (o.look === 'dog' ? 2 : 1.85); /* a lifejacket lifts a person by a fifth of their weight, not twice it */
    Object.assign(this, { name: o.name, look: o.look, state: 'water', dog: D === DOG, warm: 1, seed: Dice.roll() * 9 + (o.i || 0), effort: 0, limp: 0 });
    const p = this.p = {
      hd: part(6 * M, .2 * S, 1.2), nk: part(5 * M, .1 * S, vest),
      sL: part(13 * M, .14 * S, vest), sR: part(13 * M, .14 * S, vest), hL: part(11 * M, .13 * S, .95), hR: part(11 * M, .13 * S, .95),
      eL: part(2.4 * M, .07 * S, 1), eR: part(2.4 * M, .07 * S, 1), aL: part(1.8 * M, .08 * S, 1), aR: part(1.8 * M, .08 * S, 1),
      kL: part(4 * M, .09 * S, .95), kR: part(4 * M, .09 * S, .95), fL: part(3 * M, .09 * S, .95), fR: part(3 * M, .09 * S, .95)
    };
    this.all = Object.values(p); this.all.forEach(q => q.doll = this); this.hullT = -9; this.core = [p.sL, p.sR, p.hL, p.hR]; this.mass = this.all.reduce((s, q) => s + q.m, 0);
    this.b0 = this.all.map(q => q.b); this.tall = (D === DOG ? .42 : .93) * S / 1.2; this.pace = 0;
    this.f = { hip: V(), c: V(), up: V(0, 1, 0), right: V(1, 0, 0), fwd: V(0, 0, -1), v: V(), w: V() };
    this.place(V(), V(0, 0, -1));
    const L = (a, b, t, c) => stick(p[a], p[b], dist(p[a], p[b]), t, c), up = D.arm[0] * S, lo = D.arm[1] * S, th = D.leg[0] * S, sn = D.leg[1] * S;
    this.links = [L('sL', 'sR'), L('hL', 'hR'), L('sL', 'hL'), L('sR', 'hR'), L('sL', 'hR'), L('sR', 'hL'), L('nk', 'sL'), L('nk', 'sR'), L('nk', 'hL'), L('nk', 'hR'), L('hd', 'nk'), L('hd', 'sL', 0, 1e-5), L('hd', 'sR', 0, 1e-5),
      stick(p.sL, p.eL, up), stick(p.eL, p.aL, lo), stick(p.sR, p.eR, up), stick(p.eR, p.aR, lo),
      stick(p.hL, p.kL, th), stick(p.kL, p.fL, sn), stick(p.hR, p.kR, th), stick(p.kR, p.fR, sn),
      stick(p.sL, p.aL, (up + lo) * .35, 2), stick(p.sR, p.aR, (up + lo) * .35, 2), stick(p.hL, p.fL, (th + sn) * .4, 2), stick(p.hR, p.fR, (th + sn) * .4, 2),
      stick(p.kL, p.kR, .13 * S, 2), stick(p.fL, p.fR, .13 * S, 2)];
  }
  place(pos, fwd, up = UP) { this.step = null;
    const D = this.D, S = this.S, p = this.p, f = this.f; f.up.copy(up); f.fwd.copy(fwd); f.right.crossVectors(fwd, up).normalize();
    const set = (q, x, y, z) => { q.x = pos.x + (f.right.x * x + f.up.x * y + f.fwd.x * z) * S; q.y = pos.y + (f.right.y * x + f.up.y * y + f.fwd.y * z) * S; q.z = pos.z + (f.right.z * x + f.up.z * y + f.fwd.z * z) * S; q.vx = q.vy = q.vz = 0; };
    set(p.hd, ...D.hd); set(p.nk, ...D.nk);
    for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
      set(p['s' + k], s * D.sh[0], D.sh[1], 0); set(p['h' + k], s * D.hp[0], 0, 0);
      if (this.dog) { set(p['e' + k], s * D.sh[0], D.sh[1] - .03, D.arm[0]); set(p['a' + k], s * D.sh[0], D.sh[1], .33); set(p['k' + k], s * .12, .03, .18); set(p['f' + k], s * .12, 0, .35); }
      else { set(p['e' + k], s * (D.sh[0] + .05), D.sh[1] - .265, -.03); set(p['a' + k], s * (D.sh[0] + .06), D.sh[1] - .53, .02); set(p['k' + k], s * .13, -.36, .02); set(p['f' + k], s * .13, -.72, 0); }
    }
    this.frame();
  }
  frame() {
    const p = this.p, f = this.f, { sL, sR, hL, hR } = p;
    f.hip.set((hL.x + hR.x) / 2, (hL.y + hR.y) / 2, (hL.z + hR.z) / 2);
    f.up.set((sL.x + sR.x) / 2, (sL.y + sR.y) / 2, (sL.z + sR.z) / 2); f.c.copy(f.hip).add(f.up).multiplyScalar(.5); f.up.sub(f.hip);
    const len = f.up.length() || 1; f.up.divideScalar(len);
    f.right.set(sR.x - sL.x, sR.y - sL.y, sR.z - sL.z); const wd = f.right.length() || 1; f.right.addScaledVector(f.up, -f.right.dot(f.up)).normalize(); f.fwd.crossVectors(f.up, f.right);
    f.v.set((sL.vx + sR.vx + hL.vx + hR.vx) / 4, (sL.vy + sR.vy + hL.vy + hR.vy) / 4, (sL.vz + sR.vz + hL.vz + hR.vz) / 4);
    a1.set((sL.vx + sR.vx - hL.vx - hR.vx) / 2 / len, (sL.vy + sR.vy - hL.vy - hR.vy) / 2 / len, (sL.vz + sR.vz - hL.vz - hR.vz) / 2 / len);
    a2.set((sR.vx - sL.vx) / wd, (sR.vy - sL.vy) / wd, (sR.vz - sL.vz) / wd);
    f.w.crossVectors(f.up, a1).addScaledVector(f.up, a3.crossVectors(f.right, a2).dot(f.up));
    return f;
  }
  // Turn the torso towards a facing, as a couple on the torso points
  orient(up, fwd, kp, kd, trim, pure) {
    const f = this.f, e = a1.set(0, 0, 0);
    if (up) { e.crossVectors(f.up, up); if (f.up.dot(up) < 0) { if (e.lengthSq() < .01) e.copy(f.right); e.normalize(); } }
    if (fwd) { a2.crossVectors(f.fwd, fwd); let s = a2.dot(f.up); if (f.fwd.dot(fwd) < 0) s = s < 0 ? -1 : 1; e.addScaledVector(f.up, s); }
    e.multiplyScalar(kp); if (up) e.addScaledVector(f.w, -kd); else e.addScaledVector(f.up, -kd * f.w.dot(f.up));
    let cx = f.c.x, cy = f.c.y, cz = f.c.z; if (pure) { let m = 0; cx = cy = cz = 0; for (const q of [...this.core, this.p.nk, this.p.hd]) { m += q.m; cx += q.x * q.m; cy += q.y * q.m; cz += q.z * q.m; } cx /= m; cy /= m; cz /= m; } /* pure: a turn about the middle of what is turned, which pushes them nowhere. Hung on a wire, a hard turn about the chest with the head above it is a steady shove: a metre off the plumb line at 12 m */
    for (const q of [...this.core, this.p.nk, this.p.hd]) { const x = q.x - cx, y = q.y - cy, z = q.z - cz; q.ax += e.y * z - e.z * y; q.ay += e.z * x - e.x * z; q.az += e.x * y - e.y * x; }
    if (trim) { /* the turn above is not a pure turn: it also pushes the whole body along (the points it works on do not balance about f.c). trim takes that share of the push out again. Only the dive of the approved body asks for it (diving): with its shoulders 5 cm lower the same turn carried it 0.7 to 1.0 m further out from the helicopter than the body before it */ const L = [...this.core, this.p.nk, this.p.hd]; let M = 0, fx = 0, fy = 0, fz = 0; for (const q of L) { const x = q.x - f.c.x, y = q.y - f.c.y, z = q.z - f.c.z, m = q.m; M += m; fx += m * (e.y * z - e.z * y); fy += m * (e.z * x - e.x * z); fz += m * (e.x * y - e.y * x); } fx *= trim / M; fy *= trim / M; fz *= trim / M; for (const q of L) { q.ax -= fx; q.ay -= fy; q.az -= fz; } }
  }
  drive(q, tx, ty, tz, kp) { // muscle: pull a joint to a target, push the torso back by the same force
    const kd = 1.25 * Math.sqrt(kp), v = this.f.v, fx = q.m * clamp(kp * (tx - q.x) - kd * (q.vx - v.x), -160, 160), fy = q.m * clamp(kp * (ty - q.y) - kd * (q.vy - v.y), -160, 160), fz = q.m * clamp(kp * (tz - q.z) - kd * (q.vz - v.z), -160, 160);
    q.ax += fx * q.w; q.ay += fy * q.w; q.az += fz * q.w;
    for (const c of this.core) if (c.w) { c.ax -= fx * c.w / 4; c.ay -= fy * c.w / 4; c.az -= fz * c.w / 4; }
  }
  // On foot the joints follow their places exactly and move with them, so arms and legs never trail behind the stride
  track(q, x, y, z, str = 1, pin) {
    const n = this.beat, m = q.trk || (q.trk = { n: -9, x, y, z }), v = this.f.v, lim = c => clamp(c, -16, 16); let ux = v.x, uy = v.y, uz = v.z; if (pin) { ux = pin.x; uy = pin.y; uz = pin.z; } else if (m.n === n - 1) { ux += lim((x - m.x) / DT - v.x); uy += lim((y - m.y) / DT - v.y); uz += lim((z - m.z) / DT - v.z); } m.n = n; m.x = x; m.y = y; m.z = z;
    let ax = (x - q.x) * 900 + (ux - q.vx) * 46, ay = (y - q.y) * 900 + (uy - q.vy) * 46, az = (z - q.z) * 900 + (uz - q.vz) * 46; const a = Math.hypot(ax, ay, az), k = (a > 420 ? 420 / a : 1) * str; q.ax += ax * k; q.ay += ay * k; q.az += az * k;
  }
  // Swings a free arm from the shoulder: angle of the upper arm (forward is positive), bend of the elbow, and how far out from the body
  arm(s, A, E, out, turn = 0) {
    const k = s < 0 ? 'L' : 'R', f = this.f, R = this.p['s' + k], [l1, l2] = this.D.arm, S = this.S, put = (q, o, l, a, side) => { const c = Math.cos(a) * Math.cos(side), n = Math.sin(a), w = Math.sin(side) * s; const x = o.x + (f.fwd.x * n - f.up.x * c + f.right.x * w) * l, y = o.y + (f.fwd.y * n - f.up.y * c + f.right.y * w) * l, z = o.z + (f.fwd.z * n - f.up.z * c + f.right.z * w) * l; this.track(q, x, y, z, .8); return { x, y, z }; };
    put(this.p['a' + k], put(this.p['e' + k], R, l1 * S, A, out), l2 * S, A + E, out * .4 - turn);
  }
  // Two-bone reach: hand or foot goes to a target and the elbow or knee bends the right way
  reach(kind, side, T, str, direct) {
    const p = this.p, f = this.f, k = side < 0 ? 'L' : 'R', arm = kind === 'arm', R = p[(arm ? 's' : 'h') + k], mid = p[(arm ? 'e' : 'k') + k], end = p[(arm ? 'a' : 'f') + k];
    const [l1, l2] = (arm ? this.D.arm : this.D.leg).map(v => v * this.S), key = kind + k, mem = this.aimAt || (this.aimAt = {}), tx = T.x - f.hip.x, ty = T.y - f.hip.y, tz = T.z - f.hip.z, L0 = [tx * f.right.x + ty * f.right.y + tz * f.right.z, tx * f.up.x + ty * f.up.y + tz * f.up.z, tx * f.fwd.x + ty * f.fwd.y + tz * f.fwd.z], M0 = mem[key] || (mem[key] = L0); // targets glide, so a change of pose never snaps
    for (let i = 0; i < 3; i++) M0[i] += (L0[i] - M0[i]) * (this.firm ? arm ? .45 : 1 : direct > 0 && direct < 1 ? direct : direct ? .75 : .22);
    const d = a1.copy(f.hip).addScaledVector(f.right, M0[0]).addScaledVector(f.up, M0[1]).addScaledVector(f.fwd, M0[2]); d.x -= R.x; d.y -= R.y; d.z -= R.z; let n = d.length() || .01; d.divideScalar(n); n = clamp(n, (l1 + l2) * .42, (l1 + l2) * (direct === true ? .995 : .985));
    const a = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const pole = a2; if (arm) pole.copy(f.right).multiplyScalar(side * (this.firm ? .4 : .7)).addScaledVector(f.fwd, -.5).addScaledVector(f.up, -.6); else if (this.kneeOut) pole.copy(f.right).multiplyScalar(side).addScaledVector(f.fwd, -.3); /* crawling up steel on the belly: knees go out to the side like a frog's, not down into what they are lying on */ else if (this.kneeUp) pole.copy(f.up).addScaledVector(f.right, side * .12); /* sat down: knees point up, never out to the side */ else pole.copy(f.fwd).addScaledVector(f.right, side * (this.elbowOut ? .4 : .35)); if (arm && this.elbowOut) pole.copy(f.right).multiplyScalar(side).addScaledVector(f.up, -.25); /* on hands and knees up a hull: elbows straight out to the side, clear of the chest and the head */
    if (arm && this.crawl && !this.ragged) pole.copy(f.right).multiplyScalar(side * .75).addScaledVector(f.fwd, -1).addScaledVector(f.up, .3); /* crawl: the elbow stays high, over the hand in the pull and over the water coming back */ if (arm && this.tuck) pole.copy(f.up).multiplyScalar(-1).addScaledVector(f.right, side * .3); /* sat in a seat with a neighbour on that side: the elbow hangs under the shoulder */ if (this.dog) pole.copy(f.up).multiplyScalar(arm ? -1 : 1);
    pole.addScaledVector(d, -pole.dot(d)).normalize();
    if (this.firm) { this.track(mid, R.x + d.x * a + pole.x * h, R.y + d.y * a + pole.y * h, R.z + d.z * a + pole.z * h, str); this.track(end, R.x + d.x * n, R.y + d.y * n, R.z + d.z * n, str, !arm && this.pin); return; }
    this.drive(mid, R.x + d.x * a + pole.x * h, R.y + d.y * a + pole.y * h, R.z + d.z * a + pole.z * h, 260 * str);
    this.drive(end, R.x + d.x * n, R.y + d.y * n, R.z + d.z * n, 260 * str);
  }
  local(x, y, z, o) { const f = this.f, S = this.S; return o.copy(f.hip).addScaledVector(f.right, x * S).addScaledVector(f.up, y * S).addScaledVector(f.fwd, z * S); }
  hands(s, x, y, z, str = 1) { this.reach('arm', s, this.local(x, y, z, a4), str); }
  feet(s, x, y, z, str = 1) { this.reach('leg', s, this.local(x, y, z, a4), str); }
  shift(dx, dy, dz) { for (const q of this.all) { q.x += dx; q.y += dy; q.z += dz; } }
  get wet() { return (this.p.sL.sub + this.p.sR.sub + this.p.hL.sub + this.p.hR.sub) / 4; }

  // ---- Poses. s is -1 left, +1 right; numbers are body-relative positions ----
  // One function per pose (below), so that a pose can be changed without touching the others. s is -1 left, +1 right; o is half a turn for the right side; ph the body's own clock.
  pose(name, t, arg) {
    const ph = t + this.seed; this.ragged = name === 'flounder'; this.crawl = name === 'swim' || name === 'flounder' || name === 'stop'; /* a stroke: elbows lead (reach), and for the picture palms push back and fins trail */ this.riding = name === 'ride'; /* for the picture: fins stand up inside the basket */ this.flatFeet = name === 'floor' || name === 'sit' && !!(arg && arg.seat); this.dangle = name === 'hang' || name === 'swing' || name === 'sill' || name === 'tread' || name === 'scull' || name === 'weary' || name === 'cycle' || name === 'float'; /* for the picture: feet with nothing under them hang loose at the ankle */ this.palm = !!this.D.back && this.flatFeet; this.fist = FIST.has(name); /* for the picture: the hands are on something in this pose. Until each hold is fitted to the hand, a hand that holds is a plain closed fist where the ball was */ /* palms down, on the thighs or the floor (the approved body only) */ this.sole = this.flatFeet && arg && arg.up ? arg : null; /* for the picture: boots flat on the floor they are sat over */
    for (const s of [-1, 1]) {
      const o = s > 0 ? Math.PI : 0;
      if (this.dog && name !== 'sit' && name !== 'limp' && name !== 'hug' && name !== 'trot') name = 'paddle';
      const fn = POSE.get(name); if (fn) fn.call(this, s, o, ph, arg, name);
    }
  }
  poseSill(s, o, ph, arg) { // on the door edge, feet over the side, both hands on the rope
    this.reach('arm', s, a4.set(arg.x, arg.y + .05 + s * .1, arg.z), 1); this.feet(s, s * .15, -.5 + .03 * Math.sin(ph * 2 + o), .4 + .1 * Math.sin(ph * 2.3 + o), .7);
  }
  poseSkid(s, o, ph, arg) { // standing on the step of the skid, facing the cabin: feet planted, one hand on the wire above the hook and the other on the door sill
    this.reach('arm', s, s < 0 ? a4.set(arg.k.x, arg.k.y + .14, arg.k.z) : a4.copy(arg.sill), 1); this.reach('leg', s, a4.copy(arg.feet[s < 0 ? 0 : 1]), 1.2, true);
  }
  poseReady(s, o, ph, arg) { this.hands(s, s * (.3 - .22 * arg), .3 + .75 * arg, .25 - .1 * arg, 1); this.feet(s, s * .1, -.42, .42 - .2 * arg, .8); // arms going up on the door edge
  }
  posePanic(s, o, ph, arg) { { const a = ph * 9 + o; this.hands(s, s * (.36 + .1 * Math.sin(a * .7)), .62 + .3 * Math.sin(a), .34 + .12 * Math.cos(a), 1.1); this.feet(s, s * (.18 + .1 * Math.cos(a * 1.2)), -.5, .16 + .16 * Math.sin(a * 1.1), .7); } // beating at the water, trying to climb out of it
  }
  poseBack(s, o, ph, arg) { this.hands(s, s * .13, .2 + .02 * Math.sin(ph * 1.3 + o), .24, .7); this.feet(s, s * (.13 + .03 * Math.sin(ph * 1.1 + o)), -.64, .03 + .06 * Math.sin(ph * 2.2 + o), .5); // towed on their back: hands on the chest, feet trailing
  }
  poseSwan(s, o, ph, arg) { if (s > 0) this.hands(s, .05, .6, .38, 1.2); else this.hands(s, .1, .22, .37, 1.2); this.feet(s, s * .18, -.64, .26, 1.1); } /* the free-fall jump, feet first: sat back as if in a chair, knees a little bent, legs side by side; the right hand flat over the mask, the left forearm folded across the chest */
  poseEntry(s, o, ph, arg) { if (s > 0) this.hands(s, .05, .6, .38, 1.3); else this.hands(s, .1, .22, .37, 1.3); this.feet(s, s * .18, -.7, .2, 1.2); } /* the last half second: the same tuck, legs let down a little so the heels meet the water first */
  poseFloat(s, o, ph, arg) { { const h = arg.hold && arg.hold[s]; if (h) this.reach('arm', s, a4.set(h.x, h.y, h.z), .8); else this.hands(s, s * .3, .3, .42, .9); this.feet(s, s * .16, -.6, -.1 + .16 * Math.sin(ph * 4 + o), .4); } }
  poseHang(s, o, ph, arg) { // hold the cable, legs loose. Tired arms shake and let go in turns
    if (arg < .3 && Math.sin(ph * 2.4) * s > .1) this.hands(s, s * .34, .1 + .04 * Math.sin(ph * 5), .12, .3); else this.hands(s, s * .06, .92 + s * .06, .3); this.feet(s, s * .13, -.64, .1 + .05 * Math.sin(ph * 1.7 + o), .25);
  }
  poseSwing(s, o, ph, arg) { // tuck and kick to pump the swing
    this.hands(s, s * .06, .92 + s * .06, .3); this.feet(s, s * .14 + arg.x * .3, -.5, .15 + arg.y * .4, .6);
  }
  // Front crawl in fins (feedback/design/rescue-swimming.md, stroke B). arg.p: where in the stroke the right arm is, 0 to 1, the left half a stroke behind; arg.arms 0: too tired, the arms trail at the sides and the fins go on.
  // The hand goes in beside the helmet, reaches, presses back past the hip at about the speed the body goes forward, so it stands still in the water, and comes out elbow first. The fins beat twice to a stroke, from the hip
  // A hand that has just taken hold swings round to it out of the stroke, over half a second, and does not snap
  grasp(s, held) { const n = this.fresh || (this.fresh = { [-1]: 0, 1: 0 }); n[s] = held ? Math.min(30, n[s] + 1) : 0; if (held) this.reach('arm', s, a4.copy(held), .15 + .0012 * n[s] * n[s], n[s] > 29 || .03 + .0004 * n[s] * n[s]); return !!held; }
  poseSwim(s, o, ph, arg) {
    const held = this.grasp(s, arg.hold && arg.hold[s]); const p = arg.p + (s > 0 ? 0 : .5), h = along(CRAWL, p), k = arg.arms, b = Math.sin(4 * Math.PI * arg.p + o); if (!held) this.reach('arm', s, this.local(s * (.33 + (h[0] - .33) * k + arg.wide), .02 + (h[1] - .02) * k, .03 + (h[2] - .03) * k, a4), 1.2, true);
    this.reach('leg', s, this.local(s * .16, -.68 - .025 * b, .02 + arg.kick * b, a4), 1, true);
  }
  // Somebody who can swim but not well, in clothes and a lifejacket: chest up, chin up, a short high dog paddle. A hand comes up out of the water in front of the chest, slaps down ahead of the chin and is pressed back under; always in front of them, elbow under the hand.
  // Ragged: the arms are not quite in turn, no two strokes are as long, and the knees pedal
  poseFlounder(s, o, ph, arg) { const p = ph * 1.05 + (s > 0 ? 0 : .5) + .05 * Math.sin(ph * 1.7 + s), h = along(PADDLE, p), w = .5 + .5 * Math.sin(ph * 2.3 + s * 1.9), k = .86 + .14 * w; this.reach('arm', s, this.local(s * (h[0] + .03 * w), .43 + (h[1] - .43) * k, h[2] * k, a4), 1.1, true);
    this.feet(s, s * (.17 + .03 * w), -.56, .12 + .17 * Math.sin(ph * 7 + o + .5 * w), .8); }
  // Out of the crawl and upright: both hands press the water ahead, hips drop, fins swing under. k 1 to 0
  poseStop(s, o, ph, arg) { this.hands(s, s * (.36 + .1 * arg), .34 + .2 * arg, .36 + .08 * arg, 1); this.feet(s, s * .2, -.58, .08 + .2 * Math.sin(Math.PI * arg), .8); }
  poseTread(s, o, ph, arg) { { const a = ph * 4 + o, held = this.grasp(s, arg && arg.hold && arg.hold[s]); if (!held) this.hands(s, s * (.42 + .12 * Math.sin(a)), .32, .24 + .1 * Math.cos(a), .7); this.feet(s, s * (.17 + .09 * Math.cos(a * 1.3)), -.55, .14 + .12 * Math.sin(a * 1.3), .5); } }
  // The rescuer upright in the water, waiting: both hands scull flat, out and in together just under the surface, and the fins kick slow and wide from the hip
  poseScull(s, o, ph, arg) { const a = ph * 4.6, b = Math.sin(ph * 4 + o); if (!this.grasp(s, arg && arg.hold && arg.hold[s])) this.hands(s, s * (.43 + .14 * Math.sin(a)), .22 + .025 * Math.sin(2 * a), .29 + .06 * Math.cos(a), .9); this.feet(s, s * .19, -.63 + .03 * b * b, .06 + .21 * b, .8); }
  // Without fins: the legs pedal all the time, knees up and out in turn, and press down and round like an eggbeater. k: how much is left in them
  pedal(s, o, ph, k) { const a = ph * (3.4 + 2 * k) + o; this.feet(s, s * (.19 + .07 * k * Math.cos(a)), -.6 + .07 * k - .07 * Math.sin(a) * k, .04 + .11 * k + .17 * k * Math.cos(a), .35 + .5 * k); }
  poseCycle(s, o, ph, arg) { const a = ph * 4.4; this.hands(s, s * (.42 + .13 * Math.sin(a)), .28 + .025 * Math.sin(2 * a), .3 + .05 * Math.cos(a), .8); this.pedal(s, o, ph, 1); }
  // Cold and tired: low in the water, arms out on the surface, hardly moving them, feet hanging
  poseWeary(s, o, ph, arg) { const a = ph * 1.9 + o * .4; this.hands(s, s * (.4 + .06 * Math.sin(a)), .31 + .03 * Math.cos(a), .36, .45); this.pedal(s, o, ph, .5); }
  poseWave(s, o, ph, arg) { { const hi = s > 0; if (hi) this.hands(s, (this.D.back ? .34 : .3) + .2 * Math.sin(ph * 7), 1.05, .1, .9); else this.hands(s, -.46, .3 + .1 * Math.sin(ph * 5), .22, .7); if (arg === 'wet') this.pedal(s, o, ph, 1); else this.feet(s, s * .16, -.55, .16 * Math.sin(ph * 5 + o), .5); } }
  poseFlare(s, o, ph, arg) { if (s > 0) this.hands(s, .28 + .12 * Math.sin(ph * 3), 1.06, .12, 1); else this.hands(s, -.34, .12, .28, .8); this.feet(s, s * .24, -.4, s > 0 ? .3 : -.22, .8); }
  posePaddle(s, o, ph, arg) { { const a = ph * 9 + o; this.reach('arm', s, this.local(s * .14, .6 + .13 * Math.cos(a), .2 + .1 * Math.sin(a), a4), .9); this.reach('leg', s, this.local(s * .12, .02 + .12 * Math.cos(a + 1.5), .22 + .1 * Math.sin(a + 1.5), a4), .9); } }
  poseClimb(s, o, ph, arg) { { const a = ph * 7 + o, k = .5 + .5 * Math.sin(a); this.reach('arm', s, a4.set(arg.x, this.f.hip.y + (.62 + .42 * k) * this.S * 1.05, arg.z), 1); this.reach('leg', s, this.local(s * .16, -.42 + .24 * (1 - k), .34, a5), .9); } // hand over hand up a pipe, feet walking the wall
  }
  poseHug(s, o, ph, arg) { { const q = arg.f; this.reach('arm', s, a4.copy(q.c).addScaledVector(q.up, .2 * s * this.S).addScaledVector(q.fwd, -.16).addScaledVector(q.right, s * -.16), .9);
    if (this.dog) this.feet(s, s * .12, -.1, .25, .4); else this.feet(s, s * .2, -.55, .22, .4); }
  }
  poseCarry(s, o, ph, arg) { { const q = arg.f; if (s < 0) this.hands(s, -.05, .94, .28, 1); else this.reach('arm', s, a4.copy(q.c).addScaledVector(q.fwd, -.15), 1); this.feet(s, s * .27, -.42, .36, .6); } // legs wrap the casualty
  }
  poseJam(s, o, ph, arg) { if (arg.wave && s > 0) this.hands(s, .26 + .24 * Math.sin(ph * 6), 1.12, .12, 1); else this.hands(s, s * .52, .5 + .03 * Math.sin(ph * 2.4 + o), .24, .9); this.feet(s, s * .13, -.55, .1 + .16 * Math.sin(ph * 4 + o), .5); // through a gap in a roof to the chest: one hand on the slates, the other waving, feet kicking at nothing
  }
  posePerch(s, o, ph, arg) { { const hi = arg.call && s > 0 && Math.sin(ph * .8) > -.5; /* sitting, kneeling or standing on something, with an arm up when help is near */
    if (hi) this.hands(1, .3 + .2 * Math.sin(ph * 7), 1.05, .1, .9); else if (arg.wait === 'sit') this.hands(s, s * .17, .1, .34, .6); else this.hands(s, s * .34, .2 + .04 * Math.sin(ph * 2 + o), .14, .6);
    if (arg.wait === 'dangle') { this.hands(s, s * .2, 1.12, .04, 1); this.feet(s, s * .11 + .05 * Math.sin(ph * 1.7 + s), -.86, .05 * Math.sin(ph * 2.3 + s * 2), .35); return; } /* at arm's length under their own hands, legs working at nothing */
    if (arg.wait === 'sit') this.feet(s, s * .15, -.28, .44, .8); else if (arg.wait === 'stand') this.feet(s, s * .15, -.74, .03, 1.1); else this.feet(s, s * .24, -.4, s > 0 ? .3 : -.22, .8); }
  }
  poseFloor(s, o, ph, arg) { const fm = this.firm; this.firm = this.kneeUp = true; /* firm: hands and boots rest where they are put, they do not sag under their own weight through the floor */ this.feet(s, s * .23, -.04, .47, .8); this.kneeUp = false; this.hands(s, s * .36, this.D.back ? -.09 : -.03, .06, .6); /* the hand point is the middle of a flat palm now, not of a ball: 6 cm lower puts the palm on the floor */ this.firm = fm; // on the cabin floor, knees up, boots flat, a hand on the floor either side of the hips
  }
  poseRide(s, o, ph, arg) { this.feet(s, s * .12, -.16, .32, .8); this.hands(s, s * .5, .26, .1, .7); // sat on the floor of the rescue basket: knees up, a hand on each rail
  }
  poseSit(s, o, ph, arg) { if (this.dog) { this.hands(s, s * .12, .3, .28, .5); this.feet(s, s * .13, .08, .26, .5); } else { const h = arg && arg.seat, [l1, l2] = this.D.leg; this.kneeUp = !!h;
    if (!h) { this.feet(s, s * .14, -.3, .42, .8); this.hands(s, s * .16, .12, .32, .6); }
    else { const y = -.008 - h / this.S, r = (l1 + l2) * .985, fm = this.firm; this.firm = true; /* firm: the boots rest on the floor and the hands on the thighs, they do not sag through them under their own weight */ // on a seat h above the floor: boots flat on the floor under the knees, thighs along the cushion; legs too short for it hang from the knee, since a knee below the cushion would put the thigh through it
      const put = (kind, x, yy, z, str) => { const f = this.f, S = this.S, U = arg.up || f.up, F = arg.fwd || f.fwd; this.reach(kind, s, a4.copy(f.hip).addScaledVector(f.right, x * S).addScaledVector(U, yy * S).addScaledVector(F, z * S), str); }, foot = (x, yy, z) => put('leg', x, yy, z, .8); /* measured along the seat's own up and forward when the seat gives them: a trunk that slumps must not take the boots through the floor with it */
      if (-y > l2 + .02) foot(s * .15, -l2 * .97, l1 * .96 + .03); else foot(s * .15, y, Math.max(.3, Math.min(l1 * .98, Math.sqrt(r * r - y * y) - .01))); { const tk = !!(arg.near && arg.near[s < 0 ? 0 : 1]); this.tuck = tk; const pd = this.D.back ? .06 : 0; /* a flat palm lies 6 cm lower than the middle of the ball did */ if (tk) put('arm', s * .21, .2 - pd, .47, .6); /* somebody sits on that side: the arm reaches down to the knee with the elbow in, not out into them */ else put('arm', s * .27, .18 - pd, .37, .6); this.tuck = false; } this.firm = fm; }
    this.kneeUp = false; } }
  posePilot(s, o, ph, arg) { if (s > 0) this.hands(s, .1 + arg.x * .11, .16, .4 + arg.y * .1, 1); else this.hands(s, -.26, .06 + arg.up * .1, .28, 1); this.feet(s, s * .13, -.26, .44 + s * (arg.yaw || 0) * .07, 1); }
  poseStand(s, o, ph, arg, name) { { // feet on a deck: a planted stance, or a run with high knees and pumping arms
    const k = name === 'run' ? .35 + arg.k * .65 : 0, a = (this.gait || 0) + o, h = arg.hold && arg.hold[s];
    this.feet(s, s * (.13 - .04 * k), -.72 + (this.D.back ? .012 : 0) * (1 - k) + .3 * k * Math.max(0, Math.cos(a)), .46 * k * Math.sin(a) + (k || !this.D.back ? 0 : s > 0 ? .03 : -.01), 1.3); /* stood still: knees a little soft and one foot 4 cm ahead of the other */
    if (h) this.reach('arm', s, a4.set(h.x, h.y, h.z), .8); else if (arg.arms && s > 0) this.hands(s, .3 + .2 * Math.sin(ph * 7), 1.05, .1, .9); else if (k) this.hands(s, s * .27, .2 + .12 * k * Math.sin(a + 3.1), .12 + .34 * k * Math.sin(a + 3.1), .9); else this.hands(s, s * (this.D.back ? .38 : .3), .02, .06, .5); } /* the approved body: the hanging hand 4 cm further out, clear of the thigh */
  }
  poseTrot(s, o, ph, arg) { { const k = .15 + arg.k * .85, a = (this.gait || 0) + o; this.reach('arm', s, this.local(s * .14, .56 + .2 * k * Math.sin(a), .34 - .12 * k * Math.max(0, Math.cos(a)), a4), 1); this.reach('leg', s, this.local(s * .12, .02 + .2 * k * Math.sin(a + 3.1), .34 - .12 * k * Math.max(0, Math.cos(a + 3.1)), a4), 1); } }
  poseCrew(s, o, ph, arg) { if (s > 0) this.hands(s, .1, .8 + .06 * Math.sin(ph * 2) + arg * .1, .46, 1); else this.hands(s, -.34, .5, .25, 1); this.feet(s, s * .16, -.42, s > 0 ? .3 : .46, .8); }
}
const FIST = new Set(['sill', 'skid', 'hang', 'swing', 'climb', 'jam', 'ride', 'flare', 'pilot', 'crew']);
const POSE = (P => new Map(Object.entries({ sill: P.poseSill, skid: P.poseSkid, ready: P.poseReady, panic: P.posePanic, back: P.poseBack, swan: P.poseSwan, entry: P.poseEntry, float: P.poseFloat, hang: P.poseHang, swing: P.poseSwing, swim: P.poseSwim, flounder: P.poseFlounder, stop: P.poseStop, tread: P.poseTread, scull: P.poseScull, weary: P.poseWeary, cycle: P.poseCycle, wave: P.poseWave, flare: P.poseFlare, paddle: P.posePaddle, climb: P.poseClimb, hug: P.poseHug, carry: P.poseCarry, jam: P.poseJam, perch: P.posePerch, floor: P.poseFloor, ride: P.poseRide, sit: P.poseSit, pilot: P.posePilot, stand: P.poseStand, run: P.poseStand, trot: P.poseTrot, crew: P.poseCrew })))(Doll.prototype); // pose name -> its function

// ---------- The wreck: an upturned trawler hull ----------
const BIG = 1.75, HULL = { half: 7.2 * BIG, beam: 2.1 * BIG, deep: 1.3 * BIG, cy: -.25 * BIG, big: BIG, roll: THREE.MathUtils.degToRad(163) };
const qRoll = Q().setFromAxisAngle(V(0, 0, 1), HULL.roll), qRollI = qRoll.clone().conjugate();

const MASS = 8000, INERTIA = V(32000, 47000, 21000); // a rescue helicopter about 15 m across the rotor, but quick on the controls
const WALK = { free: 3, bare: 3.5, lead: 2, hook: 2.2 }; /* bare: with the fins off (owner, 1 Jan: "The player should move quicker without the fins"; fins on stays at free) */ // metres a second on a deck or a roof: a jog with nothing in hand, a walk leading somebody by the hand, and clipped to the hook. Feet are drawn to keep up with these
const FLY = { pitch: .36, roll: .36, ease: 3.8, loose: 2.4, push: .8, curve: v => v * (.45 + .55 * Math.abs(v)), stick: a => Math.sign(a) * (Math.sqrt(.2025 + 2.2 * Math.abs(a)) - .45) / 1.1 }; // furthest lean in radians, how quickly it gets there, how much harder than life a lean pulls it along, and how the stick maps onto it
const FRONT = .55; // how far out in front of a rescuer the casualty hangs, chest to chest, m
const HOLD = V(2.06, -.52, -.12); // where a seated swimmer holds the hook: in the lap, so the wire runs up clear of the face
const SILL = V(1.66, -.88, .62) /* the doorway, for whoever flies to it, walks to it or is judged near it: not moved */, SILLS = [V(1.68, -.84, -.02), V(1.73, -.84, -1.04), V(1.68, -.84, 1.1), V(.95, -.86, .55), V(.3, -.86, .35)], OFF = V(2.92, -.5, .15); // where the swimmer sits, and where they hang after climbing off
const AIRFRAME = [[1.86, -2, 2.2, 3.9], [2.1, -2.45, -1.25, 2.7]], /* half as wide, from how low, to how high, half as long: the cabin, and the skids under it */ HOIST = V(2.92, 1.5, 0), LMIN = 1.0, LMAX = 58, ROPE = 16, STROP = 2, SLIDE = 22, BEND = 4 * G * H * H, BENDK = .04, BENDT = .05; /* BEND: how hard slack wire straightens itself, set so that under its own weight it bends over a radius of about a metre */
// Whoever goes out on the wire stands on the step of the near skid first, and comes back in over it: one place each along the step, and the wire paid out to where they hang level with it
const SKID = [V(2.2, -1.52, -.02), V(2.2, -1.52, -1.04), V(2.2, -1.52, 1.1), V(2.2, -1.52, -1.04), V(2.2, -1.52, 1.1)], STEP = V(1.95, -2.35, .15), OFFL = 2.15, DOORAT = V(2.5, -.44, .3);
// Six seats for the rescued: four across the back wall facing forward, filled from the far side, then two behind the pilots facing aft. The near side by the door is kept clear for the crew. Anyone beyond six sits on the floor between the rows, facing aft
const SEATS = [V(-1.36, -.48, 1.06), V(-.65, -.48, 1.06), V(.06, -.48, 1.06), V(.77, -.48, 1.06), V(-1.33, -.48, -1.25), V(-.57, -.48, -1.25), V(-.38, -.86, -.42), V(-1.2, -.86, -.3), V(.42, -.86, -.3), V(.2, -.86, -1.15)], FACE = [V(0, 0, -1), V(0, 0, -1), V(0, 0, -1), V(0, 0, -1), V(0, 0, 1), V(0, 0, 1), V(0, 0, 1), V(0, 0, 1), V(0, 0, 1), V(0, 0, 1)];

const GUNSEAT = V(-.55, -.72, -3.1), GUNEYE = V(-.4, .12, -3.35); // the empty seat beside the pilot, and where its eyes are
const HELI = { kind: 'heli', hoist: HOIST, hold: HOLD, sills: SILLS, off: OFF, skid: SKID, seats: SEATS, face: FACE, bench: [-.6, -1.008] /* top of the bench cushions, and the floor under them */, pilot: V(.5, -.72, -3.1), crew: V(.95, -.86, -.8), home: 1.3, reeled: LMIN, near: 8 };
const STRAPS = { grip: [.42, .64], lift: .6, strop: .73 /* 75 as drawn: the drawn pad end is 5 cm out from where it is tied here */, bowl: [.06, .066], ring: [0, .415, .175], pad: [.12, .5, .28], R: { hd: .31, nk: .15, sL: .19, sR: .19, hL: .17, hR: .17 }, res: [[-.1, .36, .08, .18], [.1, .36, .08, .18], [-.09, .12, .08, .17], [.09, .12, .08, .17]], cas: [[-.1, .37, .19, .19], [.1, .37, .19, .19], [-.1, .17, .19, .19], [.1, .17, .19, .19]] }; /* res, cas: what is solid on the front of a rescuer's trunk (the vest) and a casualty's (the foam jacket), as balls: right, up, forward and radius in body sizes, after the approved card's (handover/tools/two-hang-solve.js), set 5 to 6 cm further forward and 2 cm bigger: with the card's own the kit still found the drawn trunks 30 cm into each other */ /* THE HANG (owner, 1 Jan: option 3). lift: the rescuer's own strap, chest ring to hook, metres; strop: each strap of a casualty's strop, from the end of its pad to the hook. ring, pad: where those pull on the body (pad: the collar edge of the jacket, as on the approved card feedback/design/two-person-hang.md; the pad's end as drawn is 12 cm further out on the foam), in body sizes from the hips: right, up, forward (js/strop.js draws them from the same places). bowl: where a ring sits in the drawn hook, metres to the side of the wire's end and up the wire from it (js/strop.js BOWL): the stick from the wire's end is that much shorter than the strap, so that the strap as drawn is its own length. R: how big the head and trunk are, metres for a body of 1.2, for keeping two bodies out of each other */
const RECLINE = .4, HOOKUP = V(0, .4, .24), HOOK0 = V(0, .26, .385), RECLINE0 = .16; /* owner, 1 Jan: the chest ring hangs plumb under the wire - the hook eye is straight above the ring (which is .24 up, .2 forward), not out in front of the face */ /* hung alone on the wire: how far they sit back from it, and where the hook rides on them, from the middle of the chest: metres up and forward */
class Sim {
  constructor(weather = 'storm', o = {}) {
    const wx = this.wx = WEATHER[weather], M0 = Rescue.MISSIONS[o.mission] || Rescue.MISSIONS.trawler, M = this.M = M0.by && M0.by[weather] ? { ...M0, ...M0.by[weather] } : M0; this.allScan = !!o.scanner; this.weather = weather; this.C = HELI; this.hold = o.hold ?? true; this.demo = !!o.demo; this.plain = o.plights === false;
    this.t = 0; this.sea = M.waves ? new Sea(Rescue.FLOOD[weather].chop, M.waves, 0, false) : new Sea(wx.sea, wx.base, M.swell || 0); this.events = []; this.over = null; this.overT = 0;
    this.downT = null; this.fuel = this.fuelMax = wx.fuel; this.hull = 1; this.tension = 0; this.load = 0; this.sat = 0; this.boardT = 0; this.warn = false; this.slamT = -9; this.n = 0;
    this.swimmers = []; this.shells = []; this.signal = null; this.wind = V(); this.meanWind = V(Math.cos(M.blow ?? 2.4), 0, Math.sin(M.blow ?? 2.4)).multiplyScalar(wx.wind); this.air = V(); this.rough = 0; this.squall = { t: 5 + Dice.roll() * 5, a: 0, k: 0, x: 0, z: 0 }; this.gust = V(); this.wind0 = this.meanWind.clone(); this.veer = [Dice.roll() * 6.28, Dice.roll() * 6.28, Dice.roll() * 6.28]; this.set = V();
    this.setup(o);
    // helicopter
    const h = this.heli = new Rigid(MASS, INERTIA.clone(), this.base && !o.demo ? this.base.world(0, 10, this.base.pad, V()) : o.demo && this.rig ? V(-22, 47, 58) : V(o.demo ? -3 : 0, wx.base ? 27 : o.demo ? this.tanker ? 31 : 17 : 24, o.demo ? 7 : 112)); this.yaw = 0; this.camYaw = 0; this.cap = this.cap || 99; this.thrust = G; this.stick = V(); this.alt = h.pos.y; this.holdAt = h.pos.clone(); this.engine = 1; this.wetT = 0; this.rotor = 1;
    // wreck
    this.boats = (M.wrecks || []).map(w => { const b = new Rigid(40000, V(2.1e6, 2.1e6, 217000), V(w.x, 0, w.z)); b.q.setFromAxisAngle(UP, w.yaw); b.home = V(w.x, 0, w.z); b.life = w.life || 1; b.k = 0; return b; }); this.boat = this.boats[0] || null; this.site = V();
    this.boatPts = []; for (const z of [-6, -3, 0, 3, 6]) for (const x of [-1.5, 1.5]) this.boatPts.push(V(x, -.35, z).multiplyScalar(BIG));
    // floating debris
    this.junk = [['crate', 5, 4], ['crate', -6, -7], ['barrel', 9, 1], ['ring', -5, 9], ['barrel', -11, 0], ['crate', 13, -9], ['ring', 3, -11]].map(([kind, x, z]) => { x *= 1.5; z *= 1.5;
      const m = kind === 'ring' ? 12 : 55, b = new Rigid(m, V(1, 1, 1).multiplyScalar(m * .16), V(x, 0, z)); b.kind = kind; b.r = .52; b.home = this.boat ? V() : V(-12, 0, 40); b.roam = this.boat ? 28 : 9; if (!this.boat) b.pos.multiplyScalar(.6).add(b.home); return b; });
    this.buoys = [0, 1, 2, 3, 4, 5].map(() => { const b = new Rigid(12, V(2, 2, 2), V(0, -900, 0)); b.kind = 'ring'; b.r = .52; b.stowed = true; b.home = this.site; b.roam = 90; this.junk.push(b); return b; }); // the rings swimmers carry, once given away
    this.aim = null; /* where the camera is looking, and the searchlight with it, while somebody has the camera seat: see scout.js */ this.dark = !!o.night; this.easy = weather === 'squall';
    // cable and people
    this.L = LMIN; this.reel = 0; this.dolls = []; this.cable = []; this.links = []; this.links2 = [];
    for (let i = 1; i <= ROPE; i++) this.cable.push(part(i === ROPE ? 14 : .7, .05, i === ROPE ? .4 : .5));
    this.hook = this.cable[ROPE - 1]; this.line = null; this.lines = 3; this.lineP = Array.from({ length: 12 }, () => ({ x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 })); this.spool = false;
    const afloat = this.rib ? (o.rib || []).filter(i => i < (o.swimmers || 1)) : []; for (let i = 0; i < (o.swimmers || 1); i++) this.newSwimmer(i === o.pilot); if (this.swimmers.every(d => afloat.includes(d.n) || d.n === o.pilot)) this.newSwimmer(); /* everyone is on the boat or flying: the helicopter still carries a rescuer of its own */ this.lead = this.swimmers.find(d => !afloat.includes(d.n) && d.n !== o.pilot); // whoever is on the hook, or holding it in the doorway
    this.pilot = this.add({ name: 'Pilot', look: 'pilot', scale: 1.02 }); this.crew = this.add({ name: 'Winch', look: 'crew', scale: 1.02 });
    this.people = (M.draw ? M.draw(o) : M.cast || CAST).slice(0, M.draw ? 99 : M.people ? M.people[weather] : wx.people).map((c, i) => { const d = this.add({ ...c, i }); d.warm = c.warm; d.cast = c; d.jacket = c.jacket || (d.dog ? 'dog' : 'E'); d.low = d.jacket === 'none' ? .12 : d.jacket === 'A' ? .05 : 0; /* no lifejacket: less of them floats. First numbers, not balanced */ d.state = c.on || (c.hull !== undefined ? 'hull' : 'water'); d.sos = (i * 7 + 3) % 5 < 3; d.no = i; d.boat = this.boats[c.hull ?? c.by ?? 0] || null; d.home = d.boat ? d.boat.home : this.site; d.roam = c.deck ? 60 : 27; return d; });
    if (this.town) this.town.begin(this);
    this.reset(); if (o.pilot !== undefined) this.seatAt(this.swimmers[o.pilot], 'fly'); /* o.pilot: which of them starts at the controls. Without it the AI flies */ for (const i of afloat) this.crewBoat(this.swimmers[i]);
    if (o.saved) for (const n of o.saved) { const d = this.people.find(p => p.name === n); if (d) this.seat(d, 1); }
    if (o.safe && this.base) for (const n of o.safe) { const d = this.people.find(p => p.name === n); if (d) { this.arrive(d); this.stand(d, this.base, d.spot.x, d.spot.z); d.state = 'safe'; d.inside = true; } }
    if (this.base) this.fuel = this.fuelMax = wx.fuel * Math.max(1, this.people.length / 8) * (M.fuel || 1); // more people, more trips
    if (o.fuel) this.fuel = o.fuel;
  }
  add(o) { const d = new Doll(o); this.dolls.push(d); return d; }
  // Up to three swimmers share one winch. Each has their own hands, grip, float and flare, kept in d.own. Code about "the swimmer" runs once for each, through as().
  newSwimmer(flies, n = this.swimmers.length) { const d = this.add({ name: 'Swimmer', look: flies ? 'pilot' : ['swimmer', 'swimmer2', 'swimmer3', 'swimmer4', 'swimmer5'][n], vest: 1.65 }); d.n = n; d.bay = 0; d.mode = 'off'; d.own = { grip: 1, arm: { L: null, R: null }, armLinks: { L: [], R: [] }, used: { L: false, R: false }, want: { L: false, R: false }, rail: { L: null, R: null }, float: false, ring: 1, strops: 2, fade: null, flareT: -99, wind: 0, dive: null }; this.swimmers[n] = d; return d; }
  // Someone joins in the middle of a rescue
  joinSwimmer(kind) { const flies = kind === 'fly', d = this.newSwimmer(flies); if (flies && this.vacant('fly', d)) this.seatAt(d, 'fly'); else this.sit(d); this.pts = this.bods = this.keep = null; return d; }
  sit(d) { this.place(d); this.pin(d, this.C.sills[d.bay], V(1, 0, 0)); d.mode = 'sill'; }
  // A place in the doorway for each of them: their own if it is free, or the next along. Three fit in the door, and any more sit on the floor behind
  place(d) { const free = i => !this.swimmers.some(o => o !== d && o.bay === i && (o.own.to || 'sill') === 'sill' && ['sill', 'in', 'out', 'skid'].includes(o.mode)); if (d.n < 3 && free(d.n)) d.bay = d.n; else if (!free(d.bay)) d.bay = Math.max(0, [0, 1, 2, 3, 4].findIndex(free)); }
  get swimmer() { return this.me || this.swimmers[0]; }
  as(d, f) { const was = this.me; this.me = d; try { return f(); } finally { this.me = was; } }
  inputOf(inp, d) { const i = inp.crew ? inp.crew[d.n] || IDLE : d.n ? IDLE : inp; if (d.mode === 'dead') return IDLE; return d.own.fade === null ? i : { swim: { x: 0, y: 0 }, clip: i.clip, clipHold: i.clipHold }; } // worn out in the water: all that is left is to clip on to a rope that comes to them
  // Who the pilot is working with: whoever is on the hook, then whoever sent up a flare, then someone in need, then anyone out there
  get focus() { const l = this.lead, g = this.signal, all = this.swimmers.filter(d => d.mode === 'free'), low = all.find(d => d.own.fade !== null), f = all.filter(d => !d.own.crewed); if (l && l.mode !== 'sill') return l; if (low) return low; if (g && all.includes(g.by) && !(this.rib && this.afloat(g.by)) && this.t - g.t < 30) return g.by; return f.find(d => this.as(d, () => this.tow)) || f.sort((a, b) => a.own.grip - b.own.grip)[0] || l || this.swimmers.find(d => d.mode !== 'dead') || this.swimmers[0]; }
  wireClear(sw, ease, hookToo, strap) { if (strap) { const k = this.hook, hd = sw.p.hd; let ux = strap.x - k.x, uy = strap.y - k.y, uz = strap.z - k.z; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const tt = clamp((hd.x - k.x) * ux + (hd.y - k.y) * uy + (hd.z - k.z) * uz, 0, ul), ex = hd.x - k.x - ux * tt, ey = hd.y - k.y - uy * tt, ez = hd.z - k.z - uz * tt, el = Math.hypot(ex, ey, ez) || 1e-3, gap = .4 * sw.S / 1.2 - el; if (gap > 0) { const A = Math.min(80, gap * 1200); hd.ax += ex / el * A; hd.ay += ey / el * A; hd.az += ez / el * A; } } /* held face to face with the rescuer: their head, cap and all, stays back from the rescuer's lifting strap between them */ const k = this.hook, f = sw.f, z = (k.x - f.c.x) * f.fwd.x + (k.y - f.c.y) * f.fwd.y + (k.z - f.c.z) * f.fwd.z, vz = (k.vx - f.v.x) * f.fwd.x + (k.vy - f.v.y) * f.fwd.y + (k.vz - f.v.z) * f.fwd.z, F = clamp(((HOOK0.z + (HOOKUP.z - HOOK0.z) * (this.hangW || 0)) * sw.S / 1.2 - z) * 6000 - vz * 300, 0, 1200) * ease * ease * (hookToo ? 1 : 0); if (F) { k.ax += f.fwd.x * F / k.m; k.ay += f.fwd.y * F / k.m; k.az += f.fwd.z * F / k.m; for (const q of [sw.p.sL, sw.p.sR]) { q.ax -= f.fwd.x * F / 2 / q.m; q.ay -= f.fwd.y * F / 2 / q.m; q.az -= f.fwd.z * F / 2 / q.m; } }
        const j = this.cable[ROPE - 2], hd = sw.p.hd; let ux = j.x - k.x, uy = j.y - k.y, uz = j.z - k.z; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul; const tt = clamp((hd.x - k.x) * ux + (hd.y - k.y) * uy + (hd.z - k.z) * uz, 0, ul), ex = hd.x - k.x - ux * tt, ey = hd.y - k.y - uy * tt, ez = hd.z - k.z - uz * tt, el = Math.hypot(ex, ey, ez) || 1e-3, gap = .31 * sw.S / 1.2 - el; { const hz = (hd.x - f.c.x) * f.fwd.x + (hd.y - f.c.y) * f.fwd.y + (hd.z - f.c.z) * f.fwd.z, hv = (hd.vx - f.v.x) * f.fwd.x + (hd.vy - f.v.y) * f.fwd.y + (hd.vz - f.v.z) * f.fwd.z, up = clamp(((HOOK0.z + (HOOKUP.z - HOOK0.z) * (this.hangW || 0) - .39) * sw.S / 1.2 - hz) * 160 - hv * 14, -30, 30); hd.ax += f.fwd.x * up; hd.ay += f.fwd.y * up; hd.az += f.fwd.z * up; } /* lying back in the harness they hold their own head up */ if (gap > 0) { const A = Math.min(60, gap * 900); hd.ax += ex / el * A; hd.ay += ey / el * A; hd.az += ez / el * A; } /* and they keep their head back from the wire */ } /* whoever hangs from the hook: it stays in front of their chest and above their head, and their head stays back from the strap and the wire */
  hangLean(face, w) { const k = this.hook, j = this.hoistNow, e = this.cable[ROPE - 2], el = Math.hypot(e.x - k.x, e.y - k.y, e.z - k.z) || 1; w.set(j.x - k.x, j.y - k.y, j.z - k.z).normalize(); return RECLINE0 + (RECLINE - RECLINE0) * (this.hangW || 0) + clamp(w.x * face.x + w.z * face.z - ((e.x - k.x) * face.x + (e.z - k.z) * face.z) / el - .1, 0, .7); } /* how far back from the line of the wire somebody hung from the chest sits, facing 'face': a little, and further where the wind bows the wire and its last length comes down at them from behind */
  // THE HANG. Whoever is lifted hangs from the hook by a strap of ONE length, and by their own weight: the rescuer by the strap from the ring on their chest (STRAPS.lift), a casualty by the two straps of the strop from the ends of its pad (STRAPS.strop). Nothing else holds them: how far they lie back, how high the hook is over them and how two of them sit against each other is what gravity makes of it.
  // The ring is a small weight of its own, fixed to the trunk (sticks to both shoulders, both hips and the neck); the strap is one stick from it to the hook that can pull and not push, with no give in it. While they hang the head is fixed to the shoulders as well, so trunk, neck and head are one stiff piece.
  rings(d) { if (d.rings) return d.rings; const D = d.D, S = d.S, P = d.p, A = STRAPS.pad, tie = d.own ? [STRAPS.ring] : [[-A[0], A[1], A[2]], [A[0], A[1], A[2]]], sol = d.own ? STRAPS.res : STRAPS.cas, at = [...tie, ...sol], L = { sL: [-D.sh[0], D.sh[1], 0], sR: [D.sh[0], D.sh[1], 0], hL: [-D.hp[0], 0, 0], hR: [D.hp[0], 0, 0], nk: D.nk, hd: D.hd }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * S;
    const r = d.rings = { at, n: tie.length, rad: sol.map(q => q[3] * S), p: at.map(() => part(.4, .03, 1)), sticks: [], t: -9 }; /* the first n are where the straps pull; the rest are the balls of the trunk's front, fixed to it the same way */ r.p.forEach((q, i) => { for (const n of ['sL', 'sR', 'hL', 'hR', 'nk']) r.sticks.push(stick(q, P[n], far(at[i], L[n]))); }); for (const n of ['sL', 'sR']) r.sticks.push(stick(P.hd, P[n], far(L.hd, L[n]))); return r; }
  // Two on the hook: the casualty hangs out in front of the rescuer. Met from six of eight sides they ended in one place, or the casualty behind, one body through the other, and what keeps two bodies apart then kept them there, turning after each other all the way up (2 Jan). So while the strop goes on (2 s, the wire slack) the two are turned to face each other and the casualty is brought out in front, both bodies whole. Once their weight is on the wire it is too late: the straps hold them as they met. True while it goes on
  infront(a, b, e) { const o = a.own; let x = b.f.c.x - a.f.c.x, z = b.f.c.z - a.f.c.z; const h = Math.hypot(x, z), gap = x * e.x + z * e.z; if (gap < .1 || x * b.f.fwd.x + z * b.f.fwd.z > .2 * h /* or has their back to them */) o.round = true; else if (gap > FRONT && gap > h * .9) o.round = false; if (!o.round) return false;
    if (h > .12) { x /= h; z /= h; } else { x = e.x; z = e.z; } let off = 0; for (const [d, s] of [[a, 1], [b, -1]]) { const fx = d.f.fwd.x * s, fz = d.f.fwd.z * s, w = Math.atan2(fz * x - fx * z, fx * x + fz * z); off = Math.max(off, Math.abs(w)); const r = clamp(w, -4 * DT, 4 * DT), c = Math.cos(r), n = Math.sin(r), X = d.f.c.x, Z = d.f.c.z; for (const q of d.all) { const g = q.x - X, k = q.z - Z, u = q.px - X, v = q.pz - Z; q.x = X + g * c + k * n; q.z = Z - g * n + k * c; q.px = X + u * c + v * n; q.pz = Z - u * n + v * c; } d.frame(); } /* each on their own spot, to face the other */
    if (off < .5) { const m = Math.min(1.5 * DT, Math.max(0, FRONT + .05 - h)); for (const [d, k] of [[a, -.5], [b, .5]]) { for (const q of d.all) { q.x += x * m * k; q.z += z * m * k; q.px += x * m * k; q.pz += z * m * k; } d.frame(); } } e.set(x, 0, z); return true; }
  plumb(d, face, kp, kd) { const r = d.rings; if (!r || r.t < this.t - DT * 1.5) return false; const k = this.hook, j = this.hoistNow; let m = 0, cx = 0, cy = 0, cz = 0, rx = 0, ry = 0, rz = 0; for (const q of d.all) { m += q.m; cx += q.x * q.m; cy += q.y * q.m; cz += q.z * q.m; } const n = r.n; for (let i = 0; i < n; i++) { const q = r.p[i]; rx += q.x; ry += q.y; rz += q.z; } a6.set(rx / n - cx / m, ry / n - cy / m, rz / n - cz / m).normalize(); a5.set(j.x - k.x, j.y - k.y, j.z - k.z).normalize(); d.orient(a4.copy(d.f.up).add(a5).sub(a6).normalize(), face, kp, kd, 0, true); return true; } /* how far somebody lies back under the hook is their weight on the strap: where the strap is fixed to them comes straight over the middle of their weight, along the wire. This turn only makes sure of it, so that holding their own legs and arms out cannot tip them (muscles here push on the trunk a little off centre). Nothing sets the lean */
  hangers() { const o = []; if (this.basket) return o; const l = this.lead, c = this.carry, h = this.hung; const B = STRAPS.bowl, len = (l, side) => Math.sqrt(l * l - side * side) - B[1]; if (l && l.mode === 'off' && this.hook.w) o.push([l, len(STRAPS.lift, B[0])]); if (c && this.latched && !c.dog && !c.own) o.push([c, len(STRAPS.strop, STRAPS.pad[0] * c.S)]); for (const q of [h, h && this.hung2]) if (q && !q.dog) o.push([q, q.own ? len(STRAPS.lift, B[0]) /* a dead rescuer, by their own strap */ : len(STRAPS.strop, STRAPS.pad[0] * q.S)]); return o; } /* who hangs by a strap now, and how long it is. In the basket they sit on its floor; a dog and a rescuer carried by another are held as they were */
  tie(d) { const p = d.p, k = this.hook; this.harness = this.basket ? [stick(k, p.sL, .74, 1), stick(k, p.sR, .74, 1), stick(k, p.hL, 1.14, 1), stick(k, p.hR, 1.14, 1), stick(k, p.hL, 1, 2, 6e-6), stick(k, p.hR, 1, 2, 6e-6), stick(k, p.sL, .58, 2, 6e-6), stick(k, p.sR, .58, 2, 6e-6), stick(k, p.hd, .34, 2, 6e-6)] /* with the basket on the hook they ride sat on its floor under the bails, like anyone else in it */ : []; } /* out of the basket the strap is all there is: see rings() and hangers() */
  reset() {
    const h = this.heli, C = this.C, hp = h.point(C.hoist, V()), F = V(0, 0, -1);
    this.cable.forEach((c, i) => { c.x = hp.x; c.y = hp.y - LMIN * (i + 1) / ROPE; c.z = hp.z; });
    const sw = this.lead; sw.place(V(hp.x, hp.y - LMIN - 1.0, hp.z + .3), F); this.tie(sw);
    if (!this.demo) { for (const d of this.swimmers) this.sit(d); this.L = C.home; const c = h.point(C.hold, V()); Object.assign(this.hook, { x: c.x, y: c.y, z: c.z }); this.holdHook(C.hold.clone()); }
    this.pin(this.pilot, C.pilot, F); this.pin(this.crew, C.crew, V(1, 0, 0)); 
    for (const d of this.people) {
      if (d.cast.perch) { d.boat = this.town.perch(d.cast.perch); d.home = d.boat.home; d.anchor = V(); d.place(d.boat.point(d.anchor, V()).add(V(0, .25, 0)), F); }
      else if (d.state === 'hull') { d.anchor = d.cast.seat ? V(...d.cast.seat) : V(0, 3.08, -4.5); d.place(d.boat.point(d.anchor, V()), F); }
      else if (d.cast.roof) this.stand(d, this.town.by[d.cast.roof[0]], d.cast.roof[1], d.cast.roof[2]);
      else if (d.cast.raft !== undefined) this.startInRaft(d, this.rafts[d.cast.raft]);
      else if (d.cast.deck) this.stand(d, this.tanker, ...d.cast.deck);
      else if (d.cast.rig) this.stand(d, this.rig.by[d.cast.rig[0]], d.cast.rig[1], d.cast.rig[2]);
      else { const m = d.cast.by === undefined ? 1.4 : 1, x = d.cast.at[0] * m + d.home.x, z = d.cast.at[1] * m + d.home.z, y = this.sea.at(x, z, 0, W).h; if (d.dog) d.place(V(x, y, z), V(0, -1, 0), V(0, 0, -1)); else d.place(V(x, y - .5, z), F); }
    }
    if (!this.demo && !this.plain && !this.plit && this.plights) { this.plit = true; this.plights(); }
    this.hoistPrev = hp.clone(); this.hoistNow = hp.clone();
  }
  // Belt a doll's hips to a point in the helicopter
  pin(d, l, dir) { d.state = d.state === 'boarding' ? d.state : 'pinned'; d.seat = l.clone(); d.seatDir = dir.clone(); d.p.hL.w = d.p.hR.w = 0; const h = this.heli; d.place(h.point(l, V()), dir.clone().applyQuaternion(h.q), a6.copy(UP).applyQuaternion(h.q).clone()); }
  seat(d, instant) { if ((d.own || d.dead) && !d.dog && this.layIn) return this.layIn(d); /* the dead: dragged in and laid on the floor, seats.js */ d.strop0 = d.strop >= 1 ? 1 : 0; d.strop = 0; if (d.entry) this.wayOut(d);
    const n = Math.max(0, this.C.seats.findIndex((_, i) => !((i === 6 || i === 8) && this.bodies_) && !this.people.some(p => p !== d && p.sit === i && (p.state === 'aboard' || p.state === 'boarding')))); d.sit = n; d.raft = null; d.seat = this.C.seats[n].clone(); if (this.C.bench && n < 6 && !d.dog) d.seat.y = this.C.bench[0] + .09 * d.S; /* hips as high over the cushion as that body's thigh is thick */ d.seatDir = (this.C.face ? this.C.face[n] : V(1, 0, 0)).clone(); if (this.C.bench && n < 6 && !d.dog) d.seat.addScaledVector(d.seatDir, Math.max(0, .38 - (d.D.leg[0] - .074) * d.S)); /* and sat far enough forward that the shins hang clear of the cushion's front edge: short legs sit on the front of it */
    if (instant) { this.pin(d, d.seat, d.seatDir); d.state = 'aboard'; return; }
    d.state = 'boarding'; if (this.comeAboard && this.C.kind === 'heli' && this.C.bench && !d.dog && !this.basket && this.downT === null && !this.parked) return this.comeAboard(d); /* by the winch operator's hand: seats.js */ this.glide(d, d.seat, d.seatDir, .9, () => { d.state = 'aboard'; });
  }
  // Move a doll's hips along a path fixed to the helicopter, everything else stays loose
  glide(d, to, dir, dur, done, arc = .18) { d.bow = null; d.seat = to.clone(); d.seatDir = dir; d.bt = 0; d.dur = dur; d.done = done; d.arc = arc; d.from = d.f.hip.clone().sub(this.heli.pos).applyQuaternion(r1.copy(this.heli.q).conjugate()); const p = d.p; d.v0 = this.relV(d.f.v, d.f.hip); d.fromAx = V(p.hR.x - p.hL.x, p.hR.y - p.hL.y, p.hR.z - p.hL.z).multiplyScalar(.5).applyQuaternion(r1); d.p.hL.w = d.p.hR.w = 0; }
  relV(v, at) { return v.clone().sub(this.heli.velAt(at, a6)).clampLength(0, 5).applyQuaternion(r1.copy(this.heli.q).conjugate()); }
  // While the swimmer is on the helicopter the hook rides in their hands instead of dragging on the harness
  holdHook(to, dur) { const k = this.hook; k.w = 0; this.hookAt = { v0: dur ? this.relV(V(k.vx, k.vy, k.vz), k) : V(), from: V(k.x, k.y, k.z).sub(this.heli.pos).applyQuaternion(r1.copy(this.heli.q).conjugate()), to, t: dur ? 0 : 1, dur: dur || 1 }; }
  freeHook() { this.freeT = this.t; this.hookAt = null; this.hook.w = 1 / this.hook.m; if (this.lead) for (const s of this.harness) { const d = dist(s.a, s.b); s.goal = s.goal ?? s.l; s.l = s.t === 1 ? Math.max(s.goal, d) : Math.min(s.goal, d); } }
  // The swimmer can climb back on once they are reeled right up beside the door
  get canClimb() { const s = this.swimmer; if (s.mode === 'skid') return this.downT === null && this.t > (this.lockT || 0); return this.downT === null && s.mode === 'off' && !this.carry && !this.inbound && this.home(s) && (this.byDoor(s)); }
  // The hook can be taken from the doorway when it is wound in and nobody is on it
  claim(d) { if (this.downT !== null || this.wireOff) return false; const l = this.lead; if (l === d) return true; if ((l && l.mode !== 'sill') || this.hung || this.L > this.C.home + (2.2)) return false; this.lead = d; this.tie(d); return true; }
  // Somebody on the wire and swinging as they near the door: the winch slows, as a winch operator does, so the swing is not wound up into the helicopter. A wire that shortens under a swinging load swings wider, and the last metres give the hands at the door time to steady it
  // Somebody hooked on by themselves, in a strop or the basket, gets the same steadying hand on the wire near the door as a rescuer does
  steadyTop() { const m = this.hung; if (!m || this.L >= 7 || !m.core) return; const g = 1 - this.L / 7, h = this.heli, v = h.velAt(m.f.c, a3), x = this.hoistNow.x - m.f.c.x, z = this.hoistNow.z - m.f.c.z; for (const q of m.core) { q.ax += clamp(x * 16 - (q.vx - v.x) * 5, -14, 14) * g; q.az += clamp(z * 16 - (q.vz - v.z) * 5, -14, 14) * g; } }
  swayed() { if (!(this.lead && this.lead.mode === 'off') && !this.hung || this.L > 9) return 1; const k = this.hook, p = this.hoistNow, a = Math.hypot(k.x - p.x, k.z - p.z) / Math.max(this.L, 1.5); return 1 - clamp((9 - this.L) / 4, 0, 1) * clamp((a - .1) / .2, 0, .62); } /* never slower than the winch already goes for its last metre */
  letHook() { this.lead = null; this.freeHook(); } // leaves the hook hanging for whoever needs it
  // A deck close enough below the door to step down onto, so the whole crew can get out without waiting for the winch. Returns where their hips end up, seen from the helicopter
  ledge(d, at) { // at: some other door than the one they sit in
    const h = this.heli, c = this.C.sills[d.bay], p = h.point(at || V(2.75, c.y, c.z + (d.bay ? 0 : -.18) /* the middle slide rope hangs 18 cm toward the forward seat, clear of the stowed hook and its bumper: the ring in art.js ROPEAT is in the same place */), V()); for (const g of this.decks) { if (g.gone || g.raft || (g.bay && g.bay.fell)) continue; const l = g.local(p, V()), f = g.floor(l.x, l.y, l.z), n = l.y - f; if (f > -50 && n > .3 && n < 3.4) { const w = g.world(l.x, f + d.tall * .56, l.z, V()); return w.sub(h.pos).applyQuaternion(h.q.clone().conjugate()); } } return null;
  }
  onStep(s) { return s.mode === 'skid' || s.mode === 'sill'; }
  // The slide rope: a thick rope out of the door, for a deck or water too far below to step onto. Nobody needs the winch for it, so the hook is free for the next job.
  // It hangs from the helicopter, so whoever is on it goes where the helicopter goes until their feet are down
  ropeTo(d) {
    const h = this.heli, c = this.C.sills[d.bay], p = h.point(V(2.75, c.y, c.z + (d.bay ? 0 : -.18)), V()); let top = this.sea.at(p.x, p.z, this.t, W).h - d.tall * .08, wet = true, on = null;
    for (const g of this.decks) { if (g.gone || g.raft || (g.bay && g.bay.fell)) continue; const l = g.local(p, V()), f = g.floor(l.x, l.y, l.z); if (f > -50 && l.y - f > .3) { const y = g.world(l.x, f, l.z, V()).y + d.tall * .56; if (y > top) { top = y; wet = false; on = { ves: g, x: l.x, f, z: l.z }; } } }
    const n = p.y - top; if (n < 3.4) return null; if (n > SLIDE) return { to: V(p.x, p.y - SLIDE, p.z).sub(h.pos).applyQuaternion(h.q.clone().conjugate()), n: SLIDE, wet: false, short: true }; /* the rope is only so long: off the end of it, and the rest of the way down is a fall */ return { to: V(p.x, top, p.z).sub(h.pos).applyQuaternion(h.q.clone().conjugate()), n, wet, on };
  }
  slide(r) { const s = this.swimmer, h = this.heli, T = Math.max(1.2, r.n / 5.5 + .35); if (this.lead === s) this.letHook(); this.doorFree(s); s.mode = 'out'; s.own.rope = { n: r.n, t: this.t, T, on: r.on, short: !!r.short, k: 0, a: s.bay === 2 ? Math.PI : 0, va: 0 }; this.lockT = this.t + T + .2; this.emit('rope', s.f.c, 1); this.glide(s, r.to, V(0, 0, s.bay === 2 ? -1 : 1), T, () => { s.mode = 'free'; s.seat = null; s.down = 0; s.own.rope = null; { const f = a5.copy(s.seatDir).applyQuaternion(h.q).setY(0).normalize(); (s.own.dir2 || (s.own.dir2 = V())).copy(f); s.own.landT = this.t + 3; s.own.landV = 0; } /* they stand the way they came down: it was the way they had last walked, or north */ for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; if (r.short) return; this.emit(r.wet ? 'splash' : 'land', s.f.c, 1); this.tumble(s, r.wet); }); }
  stepOff(to) { const s = this.swimmer; if (this.lead === s) this.letHook(); s.mode = 'out'; this.lockT = this.t + 1; this.emit('climb', s.f.c, 1); this.glide(s, to, V(1, 0, 0), .8, () => { s.mode = 'free'; s.seat = null; s.down = 0; for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; this.tumble(s); }); }
  // Off a helicopter that is still moving: the ground is not. Over a fast walk it takes the feet from under you, and at speed it is a fall like any other
  tumble(s, wet) { const h = this.heli, g = s.g, u = g && g.velAt ? g.velAt(s.f.hip, V()) : V(), sp = Math.hypot(h.v.x - u.x, h.v.z - u.z); if (sp < 3.5) return; this.as(s, () => { if (!this.comeDown(s, sp * .8, wet ? 1.8 : 1)) this.knock(s, null, 1); }); }
  climbOff() { this.swimmer.own.rise = false; const s = this.swimmer, low = s.mode === 'sill' && this.ledge(s); if (low) return this.stepOff(low); if (s.mode !== 'sill') return; const C = this.C, step = C.skid && !this.basket; /* the step is for anybody: with the hook if it is to be had, holding on by hand if not */ if (!this.claim(s)) return; /* only whoever has the hook goes out on the step: anybody else waits in their seat */ if (step) return this.takeHook(s); s.mode = 'out'; this.lockT = this.t + 1.3; this.emit('climb', s.f.c, 1); /* the basket hangs where they would stand: they sit straight into it from the door */ this.holdHook(V(C.hoist.x, C.hoist.y - C.reeled - .12, C.hoist.z + .02), .9); this.glide(s, C.off, V(-1, 0, 0), .9, () => { s.mode = 'off'; this.freeHook(); s.seat = null; for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; }); }
  // Everything from the seat (owner, 1 Jan): the hook is taken sitting in the doorway, and the winch takes them out of it and down. Nobody stands on the skid any more: 'skid' is now somebody sat in the doorway with the hook up in their hand, clipped on and ready for the winch
  takeHook(s) { const o = s.own; o.wire = null; s.mode = 'skid'; o.step = null; o.skidUp = false; o.skidT = this.t - 2; o.fresh = o.turned = false; o.wind = 0; o.aT = 0; o.aQ = false; this.clipped = true; this.lockT = this.t + .12; o.hookTo = this.hookLocal(V()); this.emit('clip', s.f.c, .6); }
  putHook(s) { s.mode = 'sill'; s.own.wind = 0; s.own.aT = 0; s.own.aQ = false; this.lockT = this.t + .12; } // back into the lap: it is still theirs
  climbOn(got) { const s = this.swimmer; if (s.mode === 'skid') return this.putHook(s); s.own.crewed = false; this.place(s); const low = s.mode === 'skid', T = low ? 1.15 : .95; s.own.float = false; this.rail.L = this.rail.R = null; s.brace = 0; s.mode = 'in'; s.own.step = null; if (this.C.skid && !this.basket) { this.doorFree(s); s.own.door = { limbs: 'in' }; } this.lockT = this.t + T + .55; this.emit('climb', s.f.c, 1); if (this.lead === s || (!got && this.claim(s))) this.holdHook(this.C.hold.clone(), T); this.glide(s, this.C.sills[s.bay], V(1, 0, 0), T, () => { s.mode = 'sill'; this.doorFree(s); }, low ? .32 : .18); }
  // The skid. Out of the door they come down onto its step and stand there, clipped on, until the winch pays out; then they swing out under it and their weight comes onto the wire. Wound back up, they get their feet on it again before climbing in
  toSkid(s, dur, up, arc) { const to = this.C.skid[s.bay]; s.own.step = 'skid'; s.own.skidUp = up; this.lockT = this.t + dur + .3; s.own.hookTo = V(to.x + .18, to.y + .98, to.z); s.own.fresh = s.own.turned = false; s.own.wind = 0; this.clipped = true; /* a button still held from before does nothing out here */ if (this.lead === s) this.holdHook(s.own.hookTo.clone(), dur); this.glide(s, to, V(1, 0, 0), dur, () => { s.mode = 'skid'; s.own.step = null; s.own.skidT = this.t; }, arc); }
  skidOff() { const s = this.swimmer, C = this.C, y = C.hoist.y - OFFL * 1.02 + .02; s.mode = 'out'; s.own.step = 'off'; s.own.left = true; s.own.pay = 0; s.own.door = { limbs: 'out' }; /* the hand that is on the sill stays on it */ this.lockT = this.t + .85; this.emit('climb', s.f.c, .6); this.holdHook(V(C.hoist.x, y, C.hoist.z + .02), .8); this.glide(s, V(C.hoist.x, y - .94, C.hoist.z + .55), V(0, 0, -1), .8, /* hang rebuild: to where they hang on the 60 cm strap, hips 0.94 m under the hook and 0.53 m behind it */ /* the hook 26 cm in front of them: at 8 cm it was in their neck until they lay back, and in a storm it came out behind the head */ /* out with a quarter turn to face the nose, as they hang: let go facing out, the body turned to the nose by itself afterwards and the hook was left behind its back, the wire then pushed them a metre and a half off plumb by the time they reached a deck 10 m down and they landed falling over (test/strop.js, 2 Jan) */ /* out as they sat, facing out, to hang with the hook in front of the chest where it hangs once the weight is on it. (It was a metre over the hips, in the head, and they went out turning half round) */ () => { s.mode = 'off'; s.own.step = null; this.doorFree(s); this.freeHook(); this.reel = s.own.pay || 0; { const k = this.hook, v = this.heli.velAt(k, a3); k.vx = v.x; k.vy = v.y - (s.own.pay || 0); k.vz = v.z; for (const q of s.all) { q.vx = v.x; q.vy = k.vy; q.vz = v.z; } /* straight down with the wire, body and hook: given the turning body's own speed it was sent off sideways, and they went down swinging half a metre */ const hp = this.hoistNow; this.L = Math.max(this.L, Math.hypot(k.x - hp.x, k.y - hp.y, k.z - hp.z)); } /* the winch has been running all the way out of the door: it does not start again from nothing */ s.seat = null; for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; }, .1); }
  skidOn() { const s = this.swimmer; s.own.float = false; this.rail.L = this.rail.R = null; s.brace = 0; s.mode = 'in'; this.emit('climb', s.f.c, .6); this.toSkid(s, .8, true, .1); }
  restL(d) { const k = d.own.step; return d.mode === 'skid' || k === 'skid' ? this.C.hoist.distanceTo(d.own.hookTo) + .01 : k === 'off' ? Math.max(OFFL, this.hookAt ? this.hoistNow.distanceTo(this.hook) : 0) /* the hook comes up from their chest as they go off the step: the wire is taken in with it, not ahead of it */ : d.mode === 'out' ? this.C.reeled + .15 : d.mode === 'sill' && this.hookAt && this.C.skid && !this.basket ? Math.min(3, this.C.hoist.distanceTo(this.hookAt.to) + .01) /* in the lap the hook is further from the winch than the wire wound home: that much is let out, or the wire hauls on the helicopter with all it has */ : this.C.home; } /* how much wire is out while whoever has the hook is on the helicopter */
  skidPose(s) { const h = this.heli, P = this.skP || (this.skP = { k: this.hook, by: V(), sill: V(), feet: [V(), V()] }), to = this.C.skid[s.bay]; P.k = this.lead === s ? this.hook : h.point(P.by.set(1.92, -.5, to.z + .3), P.by); h.point(P.sill.set(1.9, -.97, to.z - .3), P.sill); h.point(P.feet[0].set(STEP.x, STEP.y, to.z + .15), P.feet[0]); h.point(P.feet[1].set(STEP.x, STEP.y, to.z - .15), P.feet[1]); return P; }
  // Sitting in the helicopter, wherever. The seat beside the pilot has the camera, and the water cannon where there is one: see seats.js
  seated(d) { return d.mode === 'sill' || d.mode === 'gun' || d.mode === 'fly'; }
  get gunner() { return this.swimmers.find(d => d.mode === 'gun') || null; }
  // Off the sill, close in under the door, arms wide, over in the air and in head first. The hook goes with whoever holds it, and the drum runs free behind them.
  dive() { this.swimmer.own.rise = false; this.swimmer.own.left = true;
    const s = this.swimmer, h = this.heli, o = V(1, 0, 0).applyQuaternion(h.q).setY(0).normalize(), out = 1.7, up = 2, seated = (s.mode === 'sill' || s.mode === 'skid') && !!this.C.skid && !this.basket; if (seated && this.lead === s) this.letHook(); /* from the seat they go without the hook, whether or not it is in their hand (owner, 2 Jan: a dive must never take the winch with it): it is let go and hangs where it was */ if (!seated && (this.lead === s || (!this.lead && this.claim(s)))) { s.mode = 'off'; this.freeHook(); this.spool = true; const k = this.hook, hp = this.hoistNow; this.L = Math.max(this.L, Math.hypot(k.x - hp.x, k.y - hp.y, k.z - hp.z) + .6); this.cable.forEach((q, i) => { const f = (i + 1) / ROPE; if (q !== k) { q.x = hp.x + (k.x - hp.x) * f; q.y = hp.y + (k.y - hp.y) * f; q.z = hp.z + (k.z - hp.z) * f; } q.vx = o.x * out * f; q.vy = h.v.y + up * f; q.vz = o.z * out * f; }); } else s.mode = 'free'; s.seat = null; s.done = null; s.own.wind = 0; s.own.dive = { t: 0, o, th: 0, plumb: true }; s.own.diveT = this.t; this.lockT = this.t + .6; this.clipped = true; s.down = 0; s.rise = 1;
    for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; for (const q of s.all) { q.vx = o.x * out; q.vy = h.v.y + up; q.vz = o.z * out; } /* a step clear of the skid and then straight down (owner, 1 Jan: "should always dive vertically"): they no longer carry the helicopter's drift out with them */ this.emit('climb', s.f.c, 1);
  }
  // A flare from the swimmer's pistol: up on a rocket, then down slowly under a parachute. One every ten seconds.
  shoot() { const s = this.swimmer, a = s.p.aR; if (this.t - s.own.flareT < 10) return false; s.own.flareT = this.t; s.own.aimT = this.t; this.shells.push({ p: V(a.x, a.y + .3, a.z), v: V(s.f.v.x * .5, 34, s.f.v.z * .5), t0: this.t, by: s }); this.signal = { by: s, t: this.t }; this.emit('shot', a, 1); return true; }
  shellStep() { for (const f of this.shells) { const age = this.t - f.t0, v = f.v; if (v.y > 0 && !f.open) { v.y -= (G + v.y * .22) * DT; v.x += (this.wind.x * .15 - v.x) * DT; v.z += (this.wind.z * .15 - v.z) * DT; } else { if (!f.open) { f.open = true; this.emit('pop', f.p, 1); } v.y += (-2.1 - v.y) * DT * 2; v.x += (this.wind.x * .3 - v.x) * DT * .5; v.z += (this.wind.z * .3 - v.z) * DT * .5; } f.p.addScaledVector(v, DT); f.lit = clamp(age < 9.5 ? age * 6 : (11 - age) / 1.5, 0, 1); } if (this.shells.length && this.t - this.shells[0].t0 > 11) this.shells.shift(); }
  emit(type, p, s) { if (this.events.length < 60) this.events.push({ type, x: p.x, y: p.y, z: p.z, s }); }
  get saved() { return this.people.filter(p => !p.dead && (p.state === 'aboard' || p.state === 'safe' || p.state === 'leaving')).length; }
  get lost() { return this.people.filter(p => p.dead || p.state === 'lost').length; } /* dead: a body brought in is not somebody saved */
  // Nearest person still out there, and where they are from the helicopter's point of view
  target() {
    const g = this.signal, by = g && this.t - g.t < 40 && g.by.own.crewed && !this.swimmer.own.crewed && this.swimmer.mode === 'sill' ? g.by : null, s = by ? by.f.c : this.swimmer.f.c, out = d => Rescue.OUT[d.state]; let best = null, bd = 1e9; // a flare from the boat: whoever is nearest to it comes first
    for (const d of this.people) if (out(d)) { const n = d.f.c.distanceTo(s) - (d.state === 'hull' && (d.hang < 100 || d.snag && d.snag.hid) ? 70 : 0) - (this.pings && this.pinged(d) ? 60 : 0); /* somebody has just been pointed out, or whoever is about to lose their hold, or is shut in and knocking, comes first */ if (n < bd) { bd = n; best = d; } }
    if (!best) return null;
    const c = Math.cos(this.camYaw), n = Math.sin(this.camYaw), dx = best.f.c.x - s.x, dz = best.f.c.z - s.z;
    return { d: best, dist: bd, reach: best.state === 'hull' ? 2.9 : 2.1, right: dx * c - dz * n, ahead: -(dx * n + dz * c) };
  }


  // Drawing between two physics steps: remember the last step, show a blend, then put the real state back
  remember() { const l = this.pts || (this.pts = [...this.cable, ...this.dolls.flatMap(d => d.all), ...this.lineP, ...(this.castP || [])]), b = this.bods || (this.bods = [this.heli, ...this.boats, ...this.decks, ...this.junk]); for (const r of this.adrift) if (!b.includes(r)) b.push(r); for (const q of l) { q.ox = q.x; q.oy = q.y; q.oz = q.z; } for (const r of b) { (r.op || (r.op = V())).copy(r.pos); (r.oq || (r.oq = Q())).copy(r.q); } for (const v of this.decks) if (v.cargo) for (const c of v.cargo) { c.ox = c.x; c.oy = c.y; c.oz = c.z; } this.ot = this.t; this.oy = this.camYaw; }
  blend(k) {
    if (!this.pts || k >= 1) return () => {}; const S = this.keep || (this.keep = new Float64Array(this.pts.length * 3)), t = this.t, y = this.camYaw, R = this.bods; let i = 0;
    for (const q of this.pts) { S[i++] = q.x; S[i++] = q.y; S[i++] = q.z; q.x = q.ox + (q.x - q.ox) * k; q.y = q.oy + (q.y - q.oy) * k; q.z = q.oz + (q.z - q.oz) * k; }
    for (const r of R) { (r.rp || (r.rp = V())).copy(r.pos); (r.rq || (r.rq = Q())).copy(r.q); if (r.pos.distanceToSquared(r.op) < 25) { r.pos.lerpVectors(r.op, r.pos, k); r.q.copy(r.oq).slerp(r.rq, k); } }
    this.t = this.ot + (t - this.ot) * k; this.camYaw = this.oy + (y - this.oy) * k; const again = () => { for (const d of this.dolls) d.frame(); this.heli.point(this.C.hoist, this.hoistNow); }; again();
    return () => { i = 0; for (const q of this.pts) { q.x = S[i++]; q.y = S[i++]; q.z = S[i++]; } for (const r of R) { r.pos.copy(r.rp); r.q.copy(r.rq); } this.t = t; this.camYaw = y; again(); };
  }

  step(inp) {
    const t = this.t += DT, h = this.heli, wx = this.wx, sea = this.sea, live = !this.over; this.solo = !!inp.solo; if (inp.join) while (this.swimmers.length < inp.join.n) this.joinSwimmer(inp.join.as); /* somebody new in the crew */
    if (inp.solo && inp.crew) { let v = 0; for (const d of this.swimmers) if (d.mode !== 'dead' && !d.own.crewed) v += +(inp.crew[d.n] && inp.crew[d.n].winch) || 0; if (v) this.handT = t; if (v || t - (this.handT ?? -9) < 5) inp = { ...inp, winch: clamp(v, -1, 1) }; } /* nobody human in the pilot's or the winch seat: the rescuers run the winch themselves, and while they do nobody else touches it */
    for (const m of this.swimmers) this.as(m, () => { const i = this.inputOf(inp, m), w = this.want, d = this.tow; w.L = !!i.handL; w.R = !!i.handR; if (i.hold && !w.L && !w.R) { const k = d ? this.arm.L ? 'L' : 'R' : (d => d && this.nearHand(d.d, 'L') < this.nearHand(d.d, 'R'))(this.target()) ? 'L' : 'R'; w[k] = true; } this.wantUp = !!i.up; });
    this.weatherStep(t);
    const up = this.downT === null; this.heliStep(live && up ? inp.pilot : { x: 0, y: 0, yaw: 0, up: up ? .5 : 0 }, t);
    this.boatStep(t); if (this.parked) this.ride(); if (this.rib) this.ribStep(inp); if (live) { this.blast(); this.unload(); this.catchStep(inp); } if (this.rig) this.rigStep(live ? inp : {}); if (this.town && live) this.town.step(this, t);
    // winch motor ramps up and down
    if (live && this.lead && this.lead.mode === 'sill' && inp.winch > .3 && this.swimmers.some(d => d.mode === 'free' && !d.own.crewed)) this.letHook(); if (live && up && this.lead && this.lead.mode === 'skid' && inp.winch > .3 && this.t > (this.lead.own.lockT || 0)) this.as(this.lead, () => this.skidOff()); /* the winch pays out: off the skid and onto the wire */ const lead = this.lead, seated = !!lead && lead.mode !== 'off'; if (lead && lead.own.left && this.L > OFFL + .75) lead.own.left = false;
    const want = live && up && !seated ? clamp(inp.winch || 0, -1, 1) * (!lead && !this.hung ? 6 : 4.2) * (inp.winch < 0 ? Math.min(clamp((this.L - (LMIN)) / 2.6, .3, 1), this.swayed()) : 1) : 0; this.reel += clamp((want > 0 && this.inbound ? 0 : want) - this.reel, -.14, .09); /* nothing is paid out while somebody is being brought in at the door (2 s): the winch operator has both hands on them */
    const L0 = this.L; this.L = clamp(this.L + this.reel * DT, LMIN, LMAX); if (this.L === L0) this.reel *= .7; if (this.spool) { const hk = this.hook, hp = this.hoistNow, d = Math.hypot(hk.x - hp.x, hk.y - hp.y, hk.z - hp.z), fly = lead && lead.own.dive; if (!lead || lead.mode !== 'off' || (!fly && Math.abs(inp.winch || 0) > .2)) this.spool = false; else { this.reel = 0; this.L = clamp(fly ? Math.max(this.L, d + 1 + lead.f.v.distanceTo(h.v) * DT * 3) : this.L + clamp(d + 1.6 - this.L, -2 * DT, 9 * DT), LMIN, LMAX); } } if (seated && lead.mode === 'out' && lead.own.step === 'off' && this.hookAt && lead.seat) { const o = lead.own, w = live && up ? clamp(inp.winch || 0, 0, 1) * 4.2 : 0; o.pay += clamp(w - o.pay, -.14, .09); const dv = o.pay * DT; lead.seat.y -= dv; this.hookAt.to.y -= dv; } /* going out of the door the winch is already the pilot's: the place they are going to, under the winch, goes down as the wire is paid out, so there is no moment when the button does nothing (owner, 1 Jan) */ if (seated) { this.reel = 0; this.L += (this.restL(lead) - this.L) * (lead.own.step === 'off' && lead.own.pay > 0 ? 1 : .06); }
    this.hoistPrev.copy(this.hoistNow); h.point(this.C.hoist, this.hoistNow);
    if (live) { for (const d of this.swimmers) this.as(d, () => { const i = this.inputOf(inp, d); this.grabStep(i); this.towStep(); this.kit(i); }); this.raftStep(inp); this.basketStep(inp); this.hungStep(); if (this.scoutStep) this.scoutStep(inp); this.guide(inp); } this.shellStep();
    this.bodies(t, live ? inp : { swim: { x: 0, y: 0 }, pilot: { x: 0, y: 0, up: 0 } });
    this.solveAll();
    this.rules(live); for (const d of this.dolls) d.frame(); h.point(this.C.hoist, this.hoistNow); // left as drawing would leave it, so a step never depends on whether it was drawn
  }
  weatherStep(t) {
    // The wind is never steady in a storm: it backs and veers by tens of degrees, drops to a lull and comes back harder, over a minute or so
    { const [swing, range] = { squall: [.4, .2], storm: [.75, .32], monster: [1, .4] }[this.weather], p = this.veer, a = swing * (Math.sin(t * .067 + p[0]) * .6 + Math.sin(t * .153 + p[1]) * .4), k = 1 + range * (Math.sin(t * .091 + p[2]) * .65 + Math.sin(t * .211 + p[0] * 2) * .35), c = Math.cos(a), sn = Math.sin(a), w = this.wind0;
      this.meanWind.set((w.x * c - w.z * sn) * k, 0, (w.x * sn + w.z * c) * k);
      // what floats is carried downwind and down the waves: a few hundredths of the wind speed, plus the slow push of the swell
      if (this.demo || this.town) this.set.set(0, 0, 0); else { const st = this.stokes || (this.stokes = this.sea.waves.reduce((v, q) => { const n = q.a * q.a * q.k * q.w * .3; v.x += q.dx * n; v.z += q.dz * n; return v; }, V())); const tide = { squall: .1, storm: .18, monster: .28 }[this.weather], ta = Math.atan2(this.wind0.z, this.wind0.x) + .9; this.set.set(this.meanWind.x * .022 + st.x + Math.cos(ta) * tide, 0, this.meanWind.z * .022 + st.z + Math.sin(ta) * tide); this.sea.set = this.set; /* and the tide runs across the wind */
        for (const b of this.boats) b.home.addScaledVector(this.set, DT * .5); for (const d of this.decks) if (d.raft) d.home.addScaledVector(this.set, DT * .5); } } /* a capsized hull sits deep and is left behind by people in the water */
    const g = this.wx.gust, n = (a, b) => Math.sin(t * a + b) * .5 + Math.sin(t * a * 1.93 + b * 2.3) * .3 + Math.sin(t * a * 3.7 + b * 5) * .2;
    const surge = Math.pow(Math.max(0, Math.sin(t * .31 + 1)), 6); this.surge = surge;
    this.gust.set(n(.41, 0) * g, n(.9, 3) * g * .25, n(.37, 7) * g).addScaledVector(this.meanWind, surge * g / this.wx.wind * .9);
    // and hard-edged gusts that arrive in half a second, never quite from the same quarter
    const q = this.squall; if (t > q.t) { const every = { squall: 20, storm: 13, monster: 9 }[this.weather], a = Math.atan2(this.meanWind.z, this.meanWind.x) + (Dice.roll() - .5) * 1.3; q.t = t + every * (.65 + Dice.roll() * .7); q.end = t + 1.6 + Dice.roll() * 2; q.a = g * (.6 + Dice.roll() * .5); q.x = Math.cos(a); q.z = Math.sin(a); }
    q.k += ((t < (q.end || 0) ? 1 : 0) - q.k) * (t < (q.end || 0) ? .07 : .025); this.gust.x += q.x * q.a * q.k; this.gust.z += q.z * q.a * q.k; this.surge = Math.max(surge, q.k * q.a / g * .8);
    this.wind.copy(this.meanWind).add(this.gust);
  }
  // The tail is a weather vane: left alone, the nose swings round into the wind, and gusts twitch it
  vane() { const w = this.wind, s = Math.hypot(w.x, w.z), e = Math.atan2(w.x, w.z) - this.yaw, t = this.t; return -Math.sin(e) * (this.hold ? .06 : .2) * Math.pow(s / 20, 2) + Math.sin(t * 1.7) * Math.sin(t * .83 + 1) * this.wx.gust / 9 * (this.hold ? .05 : .13); }
  // Broken, sinking air on the sheltered side of a ship, worst behind the deckhouse: 0 to 1
  shadow() { const v = this.tanker, h = this.heli.pos; this.rough = 0; if (this.rig) return this.rough = this.rig.stir(h); if (!v || v.gone) return 0; const l = v.local(h, a2), w = a3.copy(this.meanWind).applyQuaternion(v.qi), s = w.x < 0 ? -1 : 1, x = l.x * s - v.hw * .3, tall = Math.abs(l.z - 74) < 22 ? 1 : .45, top = tall === 1 ? 34 : 22; if (Math.abs(l.z) > v.half + 10 || x < 0 || x > 45 || l.y > top || l.y < -14) return 0; return this.rough = tall * Math.min(1, x / 5) * (1 - x / 45) * Math.min(1, (top - l.y) / 10); }
  heliStep(c, t) {
    if (this.parked && this.resting(c, t)) return; if (this.given !== undefined) c = this.soften(c);
    const h = this.heli, m = h.m = MASS + this.aboard * 90, st = this.stick;
    st.x += clamp((c.x || 0) - st.x, -.22, .22); st.y += clamp((c.y || 0) - st.y, -.22, .22); st.z = c.up || 0;
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), idle = Math.abs(c.x || 0) + Math.abs(c.y || 0) < .05, lat = h.v.x * cy - h.v.z * sy, ahead = -(h.v.x * sy + h.v.z * cy), fast = Math.hypot(h.v.x, h.v.z);
    // The stick sets how far it leans: a little for a little, never past a steady flying angle, and level again when let go. Without assistance it comes level more slowly.
    const T = this.tip || (this.tip = V()), lean = (now, v, most) => { const to = FLY.curve(v) * most; return now + (to - now) * (this.hold || Math.abs(to) > Math.abs(now) ? FLY.ease : FLY.loose) * DT; }; T.x = lean(T.x, st.x, FLY.roll); T.y = lean(T.y, st.y, FLY.pitch);
    // The pedals swing the tail. With speed the nose follows the flight path, so a bank pulls it round into the turn. The camera is the players' own.
    const bank = clamp((ahead - 4) / 9, 0, 1), turn = (c.yaw || 0) * 1.6 * (1 - .4 * bank) + bank * G * Math.tan(T.x) / Math.max(ahead, 13) + bank * clamp(lat / 12, -1, 1) * .7 + this.vane(); this.yawR = (this.yawR || 0) + (turn - (this.yawR || 0)) * .11; this.yaw -= this.yawR * DT;
    let ax = 0, az = 0; const kv = this.hold ? .9 : .06; // Hover hold also brakes and keeps its place once the stick is let go
    if (idle) { ax = -h.v.x * kv; az = -h.v.z * kv; if (this.hold) { ax -= clamp((h.pos.x - this.holdAt.x) * .28, -1.5, 1.5); az -= clamp((h.pos.z - this.holdAt.z) * .28, -1.5, 1.5); } }
    else this.holdAt.set(h.pos.x + h.v.x * 1.1, 0, h.pos.z + h.v.z * 1.1);
    const lim = this.hold ? .2 : .06, gk = G * (1 + FLY.push), fx = clamp((ax * cy - az * sy) / gk, -lim, lim), fz = clamp(-(ax * sy + az * cy) / gk, -lim, lim);
    const roll = -(T.x + fx), pitch = -(T.y + fz);
    r1.setFromAxisAngle(UP, this.yaw).multiply(r2.setFromEuler(new THREE.Euler(pitch, 0, roll, 'XZY')));
    r2.copy(h.q).conjugate(); r1.multiply(r2); if (r1.w < 0) r1.set(-r1.x, -r1.y, -r1.z, -r1.w);
    const e = this.engine, I = 2 * 17, k = 8;
    a1.set(r1.x * I - h.w.x * k, r1.y * I - h.w.y * k, r1.z * I - h.w.z * k).multiplyScalar(e);
    h.tq.set(a1.x * h.I.x, a1.y * h.I.y, a1.z * h.I.z);
    const lee = this.shadow(), tb = this.wx.gust * 330 * e * (1 + 1.8 * lee); h.tq.x += Math.sin(t * 2.3) * Math.sin(t * 3.7) * tb; h.tq.z += Math.sin(t * 1.9 + 2) * Math.sin(t * 4.1) * tb;
    // collective: climb rate, or hold height when released
    const up = a2.copy(UP).applyQuaternion(h.q), s = sea_(this, h.pos.x, h.pos.z), above = h.pos.y - s.h;
    this.above = above; if (Math.abs(st.z) > .05) this.alt = clamp(h.pos.y + h.v.y * .8, 4, this.rig ? 82 : 70);
    // Over its rated load it is another machine: less power in hand, a slower climb, a rotor slower to answer, and every gust and downdraught takes more height off it. Whoever is on the wire as well counts for half as much again
    const hv = this.heavy, ov = hv ? hv + .5 * Math.min(2, (this.lead && this.lead.mode === 'off' ? 1 : 0) + (this.carry ? 1 : 0) + (this.hung ? 1 : 0) + (this.hung2 ? 1 : 0)) : 0, rise = 1 / (1 + .45 * ov);
    const pow = Math.abs(st.z) > .05, vz = pow ? st.z * 8 * (st.z > 0 ? rise : 1) : clamp((this.alt - h.pos.y) * 1.2, -4, 4 * rise);
    // Hover hold trims for height. Without it the pilot's power setting stays where it was left and slowly trims itself to the weight carried, so it sits still in still air. A gust, a downdraught, a hard tilt or someone coming onto the wire moves it, and it does not come back by itself.
    { const err = clamp((pow ? vz : 0) - h.v.y, -1.5, 1.5); this.trim = clamp((this.trim === undefined ? .8 : this.trim) + (this.hold || this.downT !== null || up.y < .93 ? 0 : err * .15 * DT), -1, 2.5); }
    const wantT = clamp(this.hold ? (G + (vz - h.v.y) * 2.2) / Math.max(Math.min(.95, .62 + .09 * ov), up.y) : (G + this.trim + (pow ? (vz - h.v.y) * 1.8 : -h.v.y * .45)) / Math.max(Math.min(.99, .93 + .02 * ov), up.y), 0, G * (1.75 - .17 * ov)) * e;
    this.thrust += (wantT - this.thrust) * .13 / (1 + .3 * ov); // the rotor takes a moment to bite
    const cushion = 1 + .1 * clamp(1 - (above - 2) / 6, 0, 1), power = m * this.thrust * cushion;
    h.f.addScaledVector(up, power); h.f.y -= m * G; h.f.x += up.x * power * FLY.push; h.f.z += up.z * power * FLY.push; // so a gentle lean is enough to get about
    // The wind carries it along, harder on the flank than on the nose, so holding still means leaning into it. Assistance trims out part of the steady wind but none of the gusts.
    { const w = a3.copy(this.gust).addScaledVector(this.meanWind, this.hold ? .3 : 1).multiplyScalar(.72), x = h.v.x - w.x, z = h.v.z - w.z, y = h.v.y - w.y, sp = Math.hypot(x, y, z), k = -(.042 + .0062 * sp), side = (x * cy - z * sy) * k * 1.25, nose = -(x * sy + z * cy) * k * .85, own = -(.042 + .0062 * Math.hypot(h.v.x, h.v.z)), ax = side * cy - nose * sy, az = -side * sy - nose * cy;
      h.f.x += m * ax; h.f.y += m * (y * k - 1.7 * lee * this.wx.wind / 20 * (1 + .35 * ov) + (this.hold ? .12 : .4) * (1 + .9 * ov) * this.gust.y - .5 * ov); h.f.z += m * az; this.air.x += (ax - own * h.v.x - this.air.x) * .06; this.air.z += (az - own * h.v.z - this.air.z) * .06; }
    h.f.addScaledVector(up, -m * h.v.dot(up) * .34 * fast / (fast + 9)); // the spinning disc bites the air: pull the nose up at speed and it flares, trades speed for height and stops
    { const grip = -m * lat * .28 * fast / (fast + 14); h.f.x += grip * cy; h.f.z -= grip * sy; }
    // cable pulls on the hoist arm, so a swinging load tips the helicopter
    if (this.pull) h.push(this.pull.x, this.pull.y, this.pull.z, this.hoistNow);
    // skids, belly and tail in the water
    let dip = 0; for (const l of BELLY) { const p = h.point(l, a4), w = sea_(this, p.x, p.z), d = w.h - p.y; if (d > 0) { dip = Math.max(dip, d); const k2 = Math.min(d, 1.2), vv = h.velAt(p, a5); h.push((w.vx - vv.x) * 3900, k2 * m * 3.2 + (w.vy - vv.y) * 5100, (w.vz - vv.z) * 3900, p); if (Dice.roll() < .5) this.emit('splash', p, 3); } }
    if (dip > 0 && !this.over && this.downT === null) { this.damage(dip * .02 + Math.max(0, -h.v.y) * .01, 'water'); this.wetT += dip > .8 ? DT : 0; if (this.wetT > .8) this.hull = 0; if (t - this.slamT > 1.2) this.emit('slam', h.pos, dip); this.slamT = t; } else this.wetT = 0;
    // look a few seconds ahead for a crest that would reach the belly
    if (this.n++ % 12 === 0) { let top = -99; for (let k = .5; k < 3.6; k += .5) top = Math.max(top, this.sea.at(h.pos.x + h.v.x * k, h.pos.z + h.v.z * k, t + k, W).h); this.warn = top > Math.min(h.pos.y, h.pos.y + h.v.y) - 5.4; }
    // wreck strike
    const near = this.boats.some(b => { if (b.pos.y < -5) return false; const l = a1.copy(h.pos).sub(b.pos).applyQuaternion(r1.copy(b.q).conjugate()); return Math.abs(l.x) < HULL.beam + 1 && Math.abs(l.z) < HULL.half + 1 && Math.abs(l.y) < HULL.deep + 3.2; }); this.touchdown(); if (near && !this.over && this.downT === null) { h.v.y += .1; this.damage(.01, 'hit'); }
    if (this.downT !== null) this.engine *= .985; this.rotor = this.engine;
    h.step(DT); if (this.alight) this.alight(c);
  }
  // Is someone close enough to the machine to climb or be pulled in?
  // On the hook at the door (owner, 2 Jan): wound right up they are NOT sat down. They stay on the wire, boots on the sill, one hand on the grab strap, and the winch takes them straight down again. Sitting is their choice: one press (canClimb, climbOn). js/storm/seats.js poses it
  atDoor(d) { return !!d && this.C.kind === 'heli' && !!this.C.skid && !this.basket && this.lead === d && d.mode === 'off' && !!this.hook.w && !this.carry && !this.tow && this.L <= LMIN + .6 && !d.g && d.wet < .1 && !d.own.dive && this.downT === null && this.byDoor(d); }
  byDoor(d) { const h = this.heli; return d.f.hip.distanceTo(h.point(SILL, a6)) < 3; }
  damage(d, why) { this.hull = Math.max(0, this.hull - d); if (Dice.roll() < .2) this.emit('hit', this.heli.pos, d); }
  // What stands in the way of the sea just now: the ship, the rock, the supply boat and each wreck, less of it the lower it lies
  shelter() {
    const l = this.sea.blocks; let n = 0; if (this.town) return; const put = (of, a, b, k) => { const f = a1.set(0, 0, 1).applyQuaternion(of.q), fl = Math.sqrt(f.x * f.x + f.z * f.z) || 1, B = l[n] || (l[n] = {}), r = 3.5 * Math.max(a, b) + 40; n++; B.of = of; B.x = of.pos.x; B.z = of.pos.z; B.ux = f.x / fl; B.uz = f.z / fl; B.a = a; B.b = b; B.k = k; B.far = r * r; };
    for (const d of this.decks) if (!d.gone && (d.kind === 'tanker' || d.kind === 'rock' || d.kind === 'tender')) put(d, d.half + (d.T ? 0 : 3), d.hw + (d.T ? 0 : 4), clamp(d.pos.y / 5, 0, 1));
    for (const b of this.boats) put(b, 9.5, 3.6, .85 * clamp(1 + (b.pos.y + 3) / 3, 0, 1)); l.length = n;
  }
  boatStep(t) {
    this.shelter(); for (const d of this.decks) if (!d.gone) d.move(t, this.sea, this.demo, this); this.drift(t);
    for (const b of this.boats) { const k = b.k = this.demo ? .1 : clamp(t / this.wx.sink / b.life, 0, 1.25);
    for (const l of this.boatPts) {
      const p = b.point(l, a1), w = this.sea.at(p.x, p.z, this.t, W, b), sub = clamp((w.h - p.y) / 3.1 + .5, 0, 1); if (!sub) continue;
      const end = (l.z / BIG + 6) / 12, flood = 1 - clamp((k * 1.55 - .25) * (.35 + end), 0, 1) * .9, v = b.velAt(p, a2), c = 5000 * sub; // the stern floods first
      b.push((w.vx - v.x) * c * .55, sub * flood * b.m * G * .19 + (w.vy - v.y) * c, (w.vz - v.z) * c * .55, p);
    }
    b.f.y -= b.m * G; b.f.x -= (b.pos.x - b.home.x) * 1150; b.f.z -= (b.pos.z - b.home.z) * 1150; b.tq.addScaledVector(b.w, -196000); b.step(DT); if (b.pos.y < -30) { b.pos.y = -30; b.v.set(0, 0, 0); } }
    for (const j of this.junk) {
      if (j.stowed) continue; if (j.on) { const d = j.on; if (d.own ? d.own.fade !== null : d.state === 'water') { j.pos.lerp(a1.copy(d.f.c).setY(d.f.c.y + .12), .5); j.v.copy(d.f.v); j.q.slerp(r1.set(0, 0, 0, 1), .2); continue; } j.on = d.ring = null; }
      for (const l of JPTS) { const p = j.point(l, a1), w = sea_(this, p.x, p.z), sub = clamp((w.h - p.y) / .6 + .5, 0, 1); if (!sub) continue; const v = j.velAt(p, a2), c = j.m * .8 * sub; j.push((w.vx - v.x) * c, sub * j.m * G * .42 + (w.vy - v.y) * c, (w.vz - v.z) * c, p); }
      j.f.y -= j.m * G; this.wash(j.pos, a1); j.f.addScaledVector(a1, j.m); const rx = j.pos.x - j.home.x, rz = j.pos.z - j.home.z; if ((this.demo || this.town) && Math.hypot(rx, rz) > j.roam) { j.f.x -= rx * j.m * .02; j.f.z -= rz * j.m * .02; }
      j.w.multiplyScalar(.99); j.step(DT);
    }
  }
  // Rotor downwash shoves floating things away when the helicopter is low
  wash(p, o) { const h = this.heli.pos, x = p.x - h.x, z = p.z - h.z, r = Math.hypot(x, z) + .1, k = clamp(1 - (h.y - p.y) / 18, 0, 1) * clamp(1.5 - r / 12, 0, 1) * this.rotor * (this.parked ? 0 : 3.2); /* blades flat: standing on the ground it blows nobody about */ return o.set(x / r * k, 0, z / r * k); }

  grabStep(inp) {
    if (this.seatStep && this.seatStep(inp)) return;
    if (this.snagStep(inp)) inp = { ...inp, clip: false, clipHold: false }; /* the knife is out: that button is cutting, not clipping */
    if (inp.clip) this.clipBy = this.t + .4; if (this.clipBy > this.t && !this.clipped) inp = { ...inp, clip: true }; if (this.clipped) this.clipBy = 0;
    this.swimmer.calm = !!inp.calm; /* an AI rescuer has been trained: it always turns them round first */ if (this.swimmer.mode === 'held') { if (inp.grab && this.t > (this.lockT || 0)) this.drop('release'); for (const h of ['L', 'R']) if (!this.want[h]) { const d = this.open(h); if (d) this.freed(d); } return; } // holding on to someone who is on the hook // a quick tap still counts if the hands are busy for a moment
    const w = this.want, hold = w.L || w.R; for (const h of ['L', 'R']) if (!w[h]) this.used[h] = false; if (!inp.clip && !inp.clipHold) this.clipped = false; const sw = this.swimmer; if (this.loose) return this.freeStep(inp);
    // Out on the step: a hand on the rope and down it, or straight onto a deck that is near enough; or a dive, for which they first turn to face outwards. With the basket fitted there is no room to stand out there, and both are done from the door
    if (this.onStep(sw)) {
      const o = sw.own, free = this.t > (this.lockT || 0), stood = sw.mode === 'skid'; if (!hold) o.fresh = true; if (hold && free && (o.fresh || !stood)) { const low = this.ledge(sw), r = !low && this.ropeTo(sw); if (low && stood) return this.stepOff(low); if (r) return this.slide(r); }
      if (stood && this.lead !== sw && this.reel < .05 && this.claim(sw)) this.holdHook(o.hookTo.clone(), .4); // the hook has come free: they take it
      if (stood) { /* out on the step the dive is the same button held (owner, 1 Jan: "A held there too"): a tap of .3 s or less climbs in, as it did; held .6 s they dive; let go in between and nothing happens */ if (!inp.up) o.aQ = false; if (inp.grab && inp.up) o.aQ = true; /* a press in the half second after stepping out, while the button is locked, is kept for as long as it stays held: it was lost, and holding on did nothing */ if (o.aQ && free && !(o.aT > 0)) { o.aQ = false; o.aT = DT; } else if (o.aT > 0 && inp.up) o.aT += DT; else if (o.aT > 0) { const tap = o.aT <= .3; o.aT = 0; if (tap && free && this.canClimb) { this.climbOn(); this.spent = true; } } o.wind = o.aT > 0 ? Math.max(0, o.aT - .1) : Math.max(0, o.wind - DT * 3); if (o.wind > .02 !== !!o.turned) { o.turned = o.wind > .02; } if (o.aT > .6) { o.aT = 0; return this.dive(); } } else { /* sat in the doorway one button goes out (owner, 1 Jan): a tap takes the hook out on to the step, held for .6 s it is the dive. A press with nothing held behind it (an AI's) takes the hook at once, below */ const can = !!this.C.skid && !this.basket && !this.ledge(sw); if (!inp.up) o.aQ = false; if (can && inp.grab && inp.up) o.aQ = true; /* as on the step: a press while the button is locked is kept while it stays held */ if (o.aQ && free && !(o.aT > 0)) { o.aQ = false; o.aT = DT; } else if (o.aT > 0 && inp.up && can) o.aT += DT; else if (o.aT > 0) { const tap = o.aT <= .3; o.aT = 0; o.wind = 0; if (tap && can && free) { this.climbOff(); this.spent = true; } } o.wind = o.aT > 0 ? Math.max(0, o.aT - .25) : Math.max(0, o.wind - DT * 3); if (o.aT > .6) { o.aT = 0; return this.dive(); } }
    }
    if ((inp.clip || inp.clipHold) && !this.clipped && this.t > (this.lockT || 0)) { // on the rope: clip on or unclip whoever you hold, or yourself once there is something under you
      if (this.carry && hold) { if (this.latched || this.fit(this.carry, inp)) { this.latched = !this.latched; this.clipped = true; this.lockT = this.t + .3; this.emit('clip', this.carry.f.c, 1); return; } } else if (this.unclip()) { this.clipped = true; return; }
    }
    if (inp.grab && this.t > (this.lockT || 0)) { // a second press straight after must not undo the first
      if (sw.mode === 'sill') { if (!(sw.own.aT > 0)) { this.climbOff(); this.spent = true; } } else if ((sw.mode === 'skid' || sw.mode === 'off' && !this.carry) && this.canClimb && !(sw.mode === 'skid' && sw.own.aT > 0)) { this.climbOn(); this.spent = true; }
    }
    // reaching out: hold the button to catch someone and to keep hold of them
    if (hold && !(this.used.L && w.L || this.used.R && w.R) && !this.carry && !this.basket && sw.mode === 'off' && this.t > (this.lockT || 0)) { const g = this.reachable(); if (g && this.needsBasket(g)) this.askBasket(g); /* lying hurt: not by hand off the hook either. The hold calls the basket, and the hook has to be let go of for it */ else if (g) { if (this.grip < .08) { this.spent = true; this.emit('weak', sw.f.c, 1); } else this.hookUp(g); } }
    if (this.lead !== sw || sw.mode !== 'off') return; if (this.carry && !hold && !this.latched && this.L > LMIN + .7) this.drop('release');
    if (this.basketFor && /* the hook is wanted for the basket: only then do they sit without being asked */ this.C.skid && !this.basket && !this.carry && !this.tow && !this.inbound /* whoever is being brought in goes first */ && this.L <= OFFL + .05 && (this.reel < -.05 || !sw.own.left || this.L < LMIN + .7) && !sw.g && sw.wet < .05 && !sw.own.dive && this.downT === null && this.t > (this.lockT || 0) && this.byDoor(sw)) return this.climbOn(); /* wound up level with the skid, or whoever they brought has just gone in at the door: feet onto it */
    if (this.carry) {
      const c = this.carry, slow = !this.latched && !(c.strop >= 1) && sw.g ? -.004 : -.014; for (const s of this.links) if (s.goal) s.l += clamp((s.goal - s.l) * .08, slow, .012); // drawn in steadily, never yanked
      if (this.home(c) && (c.own || this.space)) { this.boardT += DT; if (this.boardT > .35) { this.links = []; this.straps = null; this.carry = null; this.latched = false; if (c.own && c.mode !== 'dead') this.as(c, () => { for (const d of this.tows) { this.loosen(d); if (this.space && !d.own) this.seat(d); else this.freed(d); } this.climbOn(true); }); else { this.seat(c); if (!c.dead && !c.own) this.emit('aboard', c.f.c, 1); } } } else this.boardT = 0;
      if (this.carry && c.f.c.distanceTo(sw.f.c) > 4) this.drop('slip');
    }
  }
  // Nobody goes on the hook without the strop round them: under one arm, behind the back, under the other. It takes two seconds of holding clip, quicker with a second pair of hands, and works loose again if left half done. Swimmers wear a harness.
  // Where the next one comes from: the strop hanging under the hook when that is in reach, else one of the two a swimmer has on their harness. More are in the cabin
  stropFor(d, m = this.swimmer) { const k = this.hook; if (!this.noHookStrop && !this.hung && Math.hypot(k.x - d.f.c.x, k.y - d.f.c.y, k.z - d.f.c.z) < 3.2) return -1; return m && m.own && m.own.strops > 0 ? m.n : null; }
  fit(d, inp) {
    if (d.own || d.strop >= 1) return true; if (!inp.clipHold) return false; if (this.needsBasket(d)) { this.askBasket(d); return false; } /* lying hurt on a deck or a roof: no strop. The same hold calls the basket (js/storm/ships.js) */
    if (!d.strop) { const from = this.stropFor(d); if (from === null) return false; if (from < 0) this.noHookStrop = true; else this.swimmers[from].own.strops--; d.stropFrom = from; d.wetFit = !!d.hurt; this.emit('strop', d.f.c, 1); }
    d.strop = Math.min(1, (d.strop || 0) + DT / (d.hurt ? STROP * 3 : STROP)); d.fitT = this.t; return d.strop >= 1;
  }
  // The two of them face each other while the strop goes on, and for a moment after; walk off with them and that is over
  fitting(d, sw) { if (d && !d.own && !d.dog && !d.hurt && d.g && sw.g && d.wet < .3 && !(d.down > 0) && !(sw.down > 0) && d.state === 'held' && (sw.effort || 0) < .2 && !(sw.pace > .3) && (d.strop > 0 || this.as(sw, () => this.stropFor(d, sw)) !== null)) return true; /* standing still on a deck or a roof with somebody by the hand: face to face, half a pace off, before the strop goes on, while it does and until they walk or are lifted (strop-fitting-technique.md, row A). They used to fall back to the rescuer's side half a second after it was on */
    return !!d && !d.own && !d.dog && !d.hurt && d.strop > 0 && this.t - (d.fitT ?? -9) < (d.strop < 1 ? 3 : .5) && (this.t - d.fitT < .1 || (sw.effort || 0) < .2); }
  // and while the rescuer puts the ring of their strop on the hook
  joining(sw) { const d = this.hung; return !!d && !d.own && !d.dog && !this.basket && this.t - (d.joinT ?? -9) < .8 && (sw.effort || 0) < .2 && d.f.c.distanceTo(sw.f.c) < 1.7; }
  hookUp(d) {
    const k = this.hook, p = d.p, s = this.swimmer.p, apart = (a, b, g) => ({ ...stick(a, b, Math.min(g, dist(a, b)), 2, 6e-6), goal: g }), near = (a, b, g) => ({ ...stick(a, b, Math.max(g, dist(a, b)), 1), goal: g }), soft = (a, b, g) => ({ ...near(a, b, g), c: 4e-6 });
    this.carry = d; this.latched = false; d.raft = null; if (d.own) { d.mode = 'held'; d.own.float = false; d.own.rail = { L: null, R: null }; d.brace = 0; } else d.state = d.dead ? 'lost' : 'carried'; this.boardT = 0; this.lockT = this.t + .5;
    if (!d.dog && !d.own) { const R = STRAPS.R, ks = this.swimmer.S / 1.2, kd = d.S / 1.2, T = ['hd', 'nk', 'sL', 'sR', 'hL', 'hR']; this.straps = [near(k, p.sL, .95), near(k, p.sR, .95), soft(s.hL, p.hL, .5), soft(s.hR, p.hR, .5)].map(q => ({ ...q, pre: true })); /* in their arms until the strop is on: no further from the hook than its straps will be, hips no further apart than half a metre. Once the strop has them these four are let go (solveAll): their weight is on the strop, not on the rescuer */ this.links = [...this.straps, ...T.flatMap(a => T.map(b => ({ ...apart(s[a], p[b], R[a] * ks + R[b] * kd), c: 1e-6 }))), { ...apart(k, p.hd, .36 * kd), c: 1e-6 }, { ...apart(k, s.hd, .36 * ks), c: 1e-6 }, apart(s.kL, p.kR, .27), apart(s.kR, p.kL, .27), apart(s.fL, p.fR, .25), apart(s.fR, p.fL, .25), apart(s.kL, p.hR, .3), apart(s.kR, p.hL, .3)]; /* two solid bodies: every part of one trunk and head stays out of every part of the other's, and both heads out of the hook. Nothing places them: the straps and their weight do */ this.emit('grab', d.f.c, 1); return; }
    this.straps = [near(k, p.sL, d.dog ? .6 : .66), near(k, p.sR, d.dog ? .6 : .66), near(k, p.nk, .62), soft(s.hL, p.hL, .5), soft(s.hR, p.hR, .5)];
    this.links = [...this.straps, apart(s.nk, p.nk, .42), apart(s.hL, p.hR, .34), apart(s.hR, p.hL, .34), apart(s.hd, p.hd, .46), apart(k, p.hd, .26), ...(d.dog ? [] : [apart(s.kL, p.kR, .27), apart(s.kR, p.kL, .27), apart(s.fL, p.fR, .25), apart(s.fR, p.fL, .25), apart(s.kL, p.hR, .3), apart(s.kR, p.hL, .3)])]; /* and knees and feet: face to face, neither stands or hangs in the other's legs */
    this.emit('grab', d.f.c, 1);
  }
  home(d) { return this.L <= LMIN + (d === this.lead ? .6 : .15); } // reeled right up, so whoever is on the hook can be pulled in
  // Who can the swimmer on the rope catch? A casualty, or another swimmer
  // Whoever is really nearest and within arm's reach. Not target(): that names the most urgent person on the whole map, who may be trapped streets away
  reachable() { const s = this.swimmer; let b = null, bd = 1e9; for (const d of this.people) if (Rescue.OUT[d.state] && !d.snag) { const n = d.f.c.distanceTo(s.f.c); if (n < bd && n < (d.state === 'hull' ? 2.9 : 2.1)) { bd = n; b = d; } } if (!b) bd = 2.1; for (const d of this.swimmers) if (d !== s && d.mode === 'free') { const n = d.f.c.distanceTo(s.f.c); if (n < bd) { bd = n; b = d; } } return b; }
  drop(why) { const d = this.carry; if (!d) return; if (this.lead) this.lead.own.used.L = this.lead.own.used.R = true; if (d.own) { this.carry = null; this.latched = false; this.links = []; this.straps = null; if (d.mode !== 'dead') d.mode = 'free'; d.own.lockT = this.t + .5; this.emit(why, d.f.c, 1); return; } this.carry = null; this.latched = false; this.links = []; this.straps = null; if (d.dead) { d.state = 'lost'; return; } const raft = why === 'release' && this.rafts && this.rafts.find(r => !(r.puff < 1) && d.f.c.distanceTo(r.pos) < 3.4); if (raft) { this.intoRaft(d, raft); if (d.state === 'raft') return; } /* let go beside a raft, they are pulled in */ if (this.astride(d)) return; d.state = 'water'; d.warm = Math.max(.12, d.warm - .05); this.emit(why === 'release' ? 'release' : why, d.f.c, 1); }

  // Water, wind and muscles for every body
  bodies(t, inp) {
    for (const d of this.people) if (d.strop > 0 && d.strop < 1 && this.t - d.fitT > 2.5) { d.strop = Math.max(0, d.strop - DT / 4); if (!d.strop) { const m = this.swimmers[d.stropFrom]; if (m) m.own.strops = Math.min(2, m.own.strops + 1); else this.noHookStrop = false; } } /* worked loose: it goes back where it came from */
    if (this.L < this.C.home + .35 && !this.hung) this.noHookStrop = false; /* wound right in, the winch gets a fresh one */
    if (this.carry && !this.lead) this.drop('slip'); for (const m of this.swimmers) if (m.mode === 'held' && this.carry !== m) m.mode = 'free'; // whoever held them has gone
    const h = this.heli, cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw), F = V(-sy, 0, -cy);
    const air = (q, k) => { q.ax += (this.wind.x - q.vx) * k; q.ay += -q.vy * k; q.az += (this.wind.z - q.vz) * k; };
    const float = q => {
      const w = sea_(this, q.x, q.z), sub = clamp((w.h - q.y) / (2 * q.r + .12) + .5, 0, 1), was = q.sub; q.sub = sub; q.wh = w.h;
      if (sub > 0) { const f = 1 - Math.exp(-(q.r < .06 ? 6 : 2.6) * sub * DT), fy = q.doll ? 1 - Math.exp(-8 * sub * DT) : f; /* a body goes up and down with the water it is in: it does not bounce on it */ if (was === 0 && w.vy - q.vy > 3 && q.m > 9) this.emit('splash', { x: q.x, y: w.h, z: q.z }, (w.vy - q.vy) * .25); q.ay += q.b * G * sub; q.vx += (w.vx - q.vx) * f; q.vy += (w.vy - q.vy) * fy; q.vz += (w.vz - q.vz) * f; }
    };
    for (const c of this.cable) { c.ax = c.az = 0; c.ay = -G; float(c); air(c, (c === this.hook ? this.basket ? .3 : .05 : .08) * (1 - c.sub)); } /* steel wire and a heavy hook: the wind leans them, it does not float them */
    { // A wire under load does not ripple: each joint is carried along with its neighbours, which kills the waves in it and leaves the swing of the whole. An empty hook loses its swing to the winch it hangs from
      const cb = this.cable, n = cb.length, tx = (this.hoistNow.x - this.hoistPrev.x) / DT, ty = (this.hoistNow.y - this.hoistPrev.y) / DT, tz = (this.hoistNow.z - this.hoistPrev.z) / DT;
      for (let i = 0; i < n - 1; i++) { const q = cb[i], b = cb[i + 1], ux = i ? cb[i - 1].vx : tx, uy = i ? cb[i - 1].vy : ty, uz = i ? cb[i - 1].vz : tz; q.ax += ((ux + b.vx) / 2 - q.vx) * 9; q.ay += ((uy + b.vy) / 2 - q.vy) * 9; q.az += ((uz + b.vz) / 2 - q.vz) * 9; }
      const k = this.hook; if (k.w && !this.lead && !this.carry && !this.hung && !this.basket && !k.sub) { const c = .22 + 1.5 * clamp(1 - this.L / 9, 0, 1); k.ax += (tx - k.vx) * c; k.az += (tz - k.vz) * c; }
    } /* a basket catches the wind */
    for (const d of this.dolls) {
      const inHeli = d.p.hL.w === 0;
      for (const q of d.all) { q.ax = q.az = 0; q.ay = -G; if (!inHeli) { float(q); if (!q.sub) air(q, d.own || d === this.carry ? .045 : .03); } }
      d.frame(); if (!inHeli) { this.wash(d.f.c, a1); if (this.tanker) this.deluge(d); const wx = a1.x, wz = a1.z, k = d.wet > .1 ? 1 : .25; for (const q of d.all) { q.ax += wx * k; q.az += wz * k; } }
    }
    this.crush(); this.guidePull(); this.steadyTop(); for (const m of this.swimmers) this.as(m, () => this.railPull()); if (this.town) this.town.pull(this, this.t); else if (this.hullPull && this.boats.length) this.hullPull(); if (this.rib) this.ribPull();
    // nobody stays trapped under the hull: anyone below it is squeezed out sideways and up
    for (const b of this.boats) { const bp = b.pos, ba = a5.set(0, 0, -1).applyQuaternion(b.q), al = Math.hypot(ba.x, ba.z) || 1, bx = ba.x / al, bz = ba.z / al;
    for (const d of this.dolls) if (d.p.hL.w && d.state !== 'hull') { const x = d.f.c.x - bp.x, z = d.f.c.z - bp.z, along = x * bx + z * bz, across = -x * bz + z * bx; if (Math.abs(along) < 13 && Math.abs(across) < 4.6 && d.f.c.y < bp.y - .1 && bp.y > -9) { const k = (across < 0 ? -1 : 1) * 13; for (const q of d.core) { q.ax -= bz * k; q.az += bx * k; } } } }
    for (const d of this.dolls) { d.g = null; const deep = this.tanker ? sea_(this, d.f.c.x, d.f.c.z).h - d.f.c.y : 0; d.under = deep > (d.under ? .25 : 1.1); if (d.p.hL.w && (d.state !== 'lost' || d.corpse) && !d.inside && !d.under) this.footing(d); this.fell(d); if (d.corpse) { for (const q of d.all) q.ay -= q.sub * q.b * G * .62; if (d.f.c.y < sea_(this, d.f.c.x, d.f.c.z).h - 5) d.corpse = false; } /* somebody killed out here lies where they fell, or goes down slowly in the water, like a dead rescuer */ } // a flooded ship lets go of you: nobody is dragged down with the deck or a cabin
    for (const m of this.swimmers) { if ((m.own.pins || m.own.up) && !this.inDoor(m) && !(m.own.door && m.own.door.limbs)) this.doorFree(m); this.as(m, () => this.swimBody(t, this.inputOf(inp, m))); }
    // crew
    const seatUp = a1.copy(UP).applyQuaternion(h.q).clone();
    for (const d of this.dolls) if (d.seat && d.state !== 'lost') { if (d.laid) this.layStep(d); if (d.seat) d.orient(d.own && d.own.up || (d.entry || d.laid) && d.lean || seatUp, null, 90, 14); }
    this.pilot.pose('pilot', t, { x: this.stick.x, y: this.stick.y, up: this.stick.z, yaw: inp.pilot.yaw || 0 }); this.crew.pose('crew', t, this.reel / 4.2);
    // casualties
    for (const d of this.people) {
      const sw = this.nearest(d.f.c), wet = sw.wet, near = d.f.c.distanceTo(sw.f.c), to = V(sw.f.c.x - d.f.c.x, 0, sw.f.c.z - d.f.c.z).normalize();
      if (d.state === 'water') {
        const tired = d.warm < .16, weak = d.dog ? 0 : clamp((.5 - d.warm) / .3, 0, 1); d.tipped = weak; /* for the picture: how far the head has gone back */ this.ashore(d); if (d.g && d.wet < .1) { d.orient(UP, to, 14, 6); d.pose(d.dog ? 'paddle' : 'wave', t); continue; }
        if (d.dog) d.orient(a5.copy(near < 9 ? to : F).setY(.22).normalize(), V(0, -1, 0), tired ? 8 : 55, 10); else { const wild = !tired && !d.calmed && near < 9 && wet > .3 && this.panics && this.panics(d); if (wild) { const e = d.eye || (d.eye = to.clone()); e.lerp(to, .007); if (e.lengthSq() < .02) e.copy(to); e.normalize(); d.wild = this.t; } else d.eye = null; this.comes(d, near, wet) ? d.orient(a5.copy(to).setY(1.25).normalize(), a6.copy(to).multiplyScalar(1.25).setY(-1).normalize(), 24, 7) : d.orient(weak && !wild ? a5.copy(to).multiplyScalar(-.3 * weak).setY(1).normalize() : UP, wild ? d.eye : to, tired ? 9 : 24, 7); if (d.wet > .3) { d.p.hd.ax -= d.f.fwd.x * 5 * weak; d.p.hd.az -= d.f.fwd.z * 5 * weak; } /* the head goes back */ } /* somebody in a panic is slow to turn: there is time to get round behind them */
        const low = Math.max(d.low || 0, .05 * weak); /* the cold takes the fight out of them: lower in the water, and the waving stops */ if (low && d.wet > .3 && !d.ring) for (const q of d.all) q.ay -= q.sub * q.b * G * low; /* no lifejacket: rides lower, mouth near the surface, until a ring is given */
        if (d.warm > 0) { tired && (d.dog || d.wet < .3) ? d.pose('limp', t) : d.pose(d.dog ? 'paddle' : d.wild === this.t ? 'panic' : this.comes(d, near, wet) ? 'flounder' : weak > .5 && d.wet > .3 ? 'weary' : near < 4 && wet > .3 ? d.wet > .3 ? 'cycle' : 'tread' : 'wave', t, d.wet > .3 ? 'wet' : undefined); if (d.swam) for (const q of [...d.core, d.p.hd]) q.ay += 7 * q.sub; else if (!d.dog && d.wet > .3) for (const q of d.core) q.ay += 2.2 * (1 - .7 * weak) * Math.sin((t + d.seed) * (6 - 2.5 * (weak > .5))) * q.sub; /* the lifejacket holds the chest up */ if (d.swam) for (const q of [d.p.aL, d.p.aR]) { if (q.out && q.sub > 0) this.emit('splash', { x: q.x, y: q.wh, z: q.z }, .25); q.out = !q.sub; }
          if (near < 7 && wet > .3 && (!tired || !d.dog)) { const k = near < 1.2 + .4 * weak && !d.dog ? -3 : near > 1.5 + .4 * weak && !tired ? 1.6 * (1 - .6 * weak) : 0; for (const q of d.core) { q.ax += to.x * k; q.az += to.z * k; } } // paddles to the swimmer, and stops an arm's length off
          const rx = d.f.c.x - d.home.x, rz = d.f.c.z - d.home.z, r = Math.hypot(rx, rz); if (r > d.roam && d.roam < 20) { const k = d.snag ? Math.min(14, .9 + (r - d.roam) * 6) : .9; /* a net is a rope, not a wish to stay */ for (const q of d.core) { q.ax -= rx / r * k; q.az -= rz / r * k; } } /* only someone with a hold nearby stays put */
          else if (!this.town) { const k = (((d.no * 7) % 9) / 20 - .2) * 2.6; for (const q of d.core) { q.ax += this.set.x * k * q.sub; q.az += this.set.z * k * q.sub; } if (Math.hypot(d.f.c.x - this.site.x, d.f.c.z - this.site.z) > 280 + (this.tanker ? this.tanker.half : this.rig ? this.rig.half : 0)) { d.state = 'lost'; /* measured from the edge of a big wreck, not its middle */ this.emit('lost', d.f.c, 1); } } } /* nobody drifts quite alike, and far enough off they are gone */
        else for (const q of d.all) q.ay -= q.sub * q.b * G * .55; // exhausted: slips under
      } else if (d.state === 'hull') {
        const a = d.boat.point(d.anchor, a5), v = d.boat.velAt(a, a3), w = d.wait || d.cast.wait, h = this.heli.pos, call = Math.hypot(h.x - a.x, h.z - a.z) < 90; if (w === 'stand') a.y += .8 * d.S; if (d.snag && d.snag.kind === 'roof' && !(d.snag.left > 0)) { const o = d.snag.ves, k = Math.min(1, (this.t - d.freedT) / 1.2); a.y += k * k * (3 - 2 * k) * (d.tall + (d.dog ? .12 : .02)); if (k === 1) { d.snag = d.boat = d.wait = null; this.stand(d, o, d.gapAt[0], d.gapAt[1]); d.spot = V(d.cast.roof[1], 0, d.cast.roof[2]); continue; } } /* pushing up out of the gap on their arms */ d.orient(UP, to, 60, 12);
        if (w === 'hug') d.pose('hug', t, { f: { c: a6.copy(a).setY(a.y + .2), up: UP, fwd: d.f.fwd, right: d.f.right } }); else if (w === 'jam' && !d.dog) d.pose('jam', t, { wave: d.snag.left > 0 }); else d.pose('perch', t, { wait: w === 'jam' ? 'kneel' : w, call });
        if (w === 'dangle') { let i = -1; for (const q of [d.p.aL, d.p.aR]) { q.x = a.x + d.boat.along.x * .17 * i; q.y = a.y; q.z = a.z + d.boat.along.z * .17 * i; q.vx = v.x; q.vy = v.y; q.vz = v.z; i = 1; } } /* a grip on a bar does not stretch */
        else for (const q of [d.p.hL, d.p.hR]) { q.ax += clamp((a.x - q.x) * 170 - (q.vx - v.x) * 18, -90, 90); q.ay += clamp((a.y - q.y) * 170 - (q.vy - v.y) * 18, -60, 90) + G; q.az += clamp((a.z - q.z) * 170 - (q.vz - v.z) * 18, -90, 90); }
        if (d.hang !== undefined) { // hanging on by the hands, in the current or off the edge of a deck: nobody can do that for ever
          if (d.boat.afloat) a.y = sea_(this, a.x, a.z).h + .15; d.hang -= DT; const m = d.boat.mod;
          if (d.hang <= 0 || m && (m.gone || m.bay && m.bay.life <= 0)) { d.state = 'water'; d.hang = undefined; d.wait = null; d.home = V(d.f.c.x, 0, d.f.c.z); this.emit('slip', d.f.c, 1); } }
        if (d.snag && d.snag.hid && (d.tapT = (d.tapT || 1.5 + d.seed % 2) - DT) < 0) { d.tapT = 3.2 + d.seed % 2; this.emit(d.snag.kind === 'hull' ? 'tapHull' : 'tapRoof', d.snag.at || a, 1); } /* nobody can see them. They can be heard */
        if (d.boat.cage && (d.boat.mod.gone || d.boat.mod.bay && d.boat.mod.bay.life <= 0)) { d.snag = null; d.state = 'water'; d.wait = null; d.home = V(d.f.c.x, 0, d.f.c.z); this.emit('slip', d.f.c, 1); } /* the crane has gone over, and they have gone with it */
        else if (d.snag && d.snag.kind === 'hull') { if (this.t - (d.snag.held || -9) > .3) d.snag.left = d.snag.all; /* one breath, or start again */ if ((d.snag.air -= DT) <= 0) { d.snag = null; d.state = 'lost'; this.emit('lost', d.f.c, 1); } }
        else if (d.snag && (d.snag.kind === 'glass' || d.snag.kind === 'roof')) { if (d.snag.kind === 'glass') this.windowLoose(d); if (d.snag.left > 0 && a.y < sea_(this, a.x, a.z).h - (d.snag.kind === 'roof' ? .6 : .45) && (d.snag.air -= DT) <= 0) { d.snag = null; d.state = 'lost'; this.emit('lost', d.f.c, 1); } } /* shut in, with the water over their head */
        else if (a.y < sea_(this, a.x, a.z).h - .5 && d.boat.k > .3) d.state = 'water';
      } else if (d.state === 'deck' || d.state === 'safe' || d.state === 'raft' || d.state === 'rib' || d.state === 'held' || d.state === 'hung') this.folk(d, t, to);
      else if (d.state === 'carried' && this.lead.g && this.lead.own.facing && d.g && !d.hurt && !d.dog && d.wet < .3) { // with something under them both they are on their feet for the strop, facing the rescuer and half a pace off, arms up out of its way. Sat down, they were drawn in through the rescuer's legs
        const l = this.lead, f = l.own.facing, v = d.g.velAt(d.f.hip, V()), x = (l.f.c.x + f.x * .62 - d.f.c.x) * 5 + l.f.v.x - v.x, z = (l.f.c.z + f.z * .62 - d.f.c.z) * 5 + l.f.v.z - v.z, n = Math.hypot(x, z), m = n > 4 ? 4 / n : n < .4 ? 0 : 1; this.walk(d, x * m, z * m, V(-f.x, 0, -f.z)); this.legs(d, t, d.strop > 0 && d.strop < 1 ? { [-1]: 1, 1: 1 } : 0, { [-1]: l.p.sR, 1: l.p.sL }); }
      else if (d.state === 'carried') { const l = this.lead, f = l.own.facing, calm = !!l.g; { const fc = f ? to.copy(f).negate() : to; if (this.latched && !calm && !d.g && !d.dog && l.wet < .3) { if (!this.plumb(d, fc, 600, 50)) d.orient(null, fc, 22, 7); } else d.orient(calm ? UP : null, fc, calm ? 40 : 22, calm ? 10 : 7); } if (!(this.latched && !calm && !d.g && !d.dog && l.wet < .3 && this.pairBody)) d.pose('hug', t, l); /* hung in the strop their limbs are set with the rescuer's (seats.js pairBody) */ } /* on a deck or a hull they sit up for the strop */
      else if (d.laid) { /* lying on the cabin floor: layStep */ } else if (d.entry) this.wayStep(d, t); else if (d.state === 'aboard' || d.state === 'boarding' || d.state === 'leaving') { const on = d.sit < 6 && this.C.bench && d.state === 'aboard' && !d.dog ? { seat: this.C.bench[0] - this.C.bench[1], up: V(0, 1, 0).applyQuaternion(this.heli.q), fwd: d.seatDir.clone().applyQuaternion(this.heli.q) } : undefined; if (on) { const rx = -d.seatDir.z, rz = d.seatDir.x; on.near = [0, 0]; for (const p of this.people) if (p !== d && p.sit < 6 && !p.dog && p.seat && (p.state === 'aboard' || p.state === 'boarding')) { const dx = p.seat.x - d.seat.x, dz = p.seat.z - d.seat.z, sd = dx * rx + dz * rz; if (Math.abs(dx * d.seatDir.x + dz * d.seatDir.z) < .4 && Math.abs(sd) < .95) on.near[sd < 0 ? 0 : 1] = 1; } } /* who sits beside them on the bench, left and right: that arm is kept in */ if (on) d.orient(on.up, on.fwd, 40, 10); /* sat back in the seat: their own weight is on the cushion and against its back, not slumped over their knees */ if (d.dead) d.orient(a5.set(0, 1, 0).applyQuaternion(this.heli.q), a6.copy(d.seatDir).applyQuaternion(this.heli.q), 25, 8); /* strapped in, and nothing holds the head or the arms up */ else d.pose(d.sit >= 6 && !d.dog && d.state !== 'leaving' ? 'floor' : 'sit', t, on); }
    }
  }

  // One swimmer's muscles: swimming, running, hanging, sitting
  // FINS ON OR OFF is the sim's, because it sets the walking speed and both computers must agree (d.finsOff; the drawing of it is js/storm/finsoff.js).
  // OFF after 3 s in all on their own feet on something solid and dry (a deck, a roof, the rig: not an upturned hull, not the helicopter). They then STAY off - on the hook, the wire, a climb, in the door, through spray or a wave
  // over the deck - until the body is IN the water: on no deck at all and the hips 10 cm or more under the surface for 0.3 s. (Owner, 1 Jan: "they should stay off until going into water again"; "submerged ... so being knocked
  // over by splashes or waves on the tanker doesn't trigger it".)
  finState(d) { if (d.dog || d.mode === 'dead') return; if (d.g && !d.g.keel && d.mode === 'free' && !(d.wet > .25) && !d.riding) d.landT = (d.landT || 0) + DT; if (!d.finsOff && d.landT > 3) d.finsOff = true;
    const under = !d.g && d.f.hip.y < sea_(this, d.f.hip.x, d.f.hip.z).h - .1; d.subT = under ? (d.subT || 0) + DT : 0; if (d.subT > .3) { d.finsOff = false; d.landT = 0; } }
  swimBody(t, inp) { this.finState(this.swimmer);
    { const d = this.swimmer; if (d.mode === 'dead') { for (const q of d.all) q.ay -= q.sub * q.b * G * .62; if (d.f.c.y < sea_(this, d.f.c.x, d.f.c.z).h - 5) d.state = 'lost'; return; } if (d.own.fade !== null && d.mode === 'free') { d.orient(a5.set(Math.sin(t) * .3, 1, .5).normalize(), null, 5, 4); return; } } // gone, or limp in the water
    if (this.swimmer.own.helm) return this.helming(this.swimmer, t);
    const h = this.heli, cy = Math.cos(this.camYaw), sy = Math.sin(this.camYaw), sw = this.swimmer, own = sw.own, carry = this.lead === sw && sw.mode === 'off' ? this.carry : null, sx = inp.swim.x, sz = inp.swim.y, mag = Math.min(1, Math.hypot(sx, sz)), dir = this.dir || (this.dir = V()); dir.set(sx * cy - sz * sy, 0, -sx * sy - sz * cy); if (mag) dir.normalize();
    sw.effort += (mag - sw.effort) * .1; const F = a6.set(-sy, 0, -cy).clone(), raw = sw.wet; this.swimming = this.swimming ? raw > .1 : raw > .35; if ((sw.hitV || sw.blow) && this.winded) this.winded(sw); if (own.vault || own.jump) own.vaultHeld = !!inp.up && own.vaultHeld !== false; else own.vaultHeld = undefined; sw.noCatch = !!(own.dive || own.vault || inp.up && (own.jump || sw.noCatch && !sw.g && sw.wet < .2)); /* the ledge catch keeps its hands to itself while the button is held for the dive */ if (own.dive && this.diving(sw, t)) return; if (own.vault && this.vaulting(sw, t, mag) || own.jump && this.jumping(sw, t, inp)) return; if (sw.mode === 'held') { const l = this.lead, f = l.own.facing; sw.orient(null, f ? a6.copy(f).negate() : F, 22, 7); sw.pose('hug', t, l); return; }
    const wet = this.swimming ? Math.max(raw, .31) : Math.min(raw, .3);
    if (carry) { const e = this.facing || (this.facing = F.clone()); if (!this.latched && !sw.g && !carry.g && !carry.own && !carry.dog && !this.basket && this.infront(sw, carry, a5.copy(sw.f.fwd).setY(0).normalize())) e.copy(a5); a6.copy(carry.f.c).sub(sw.f.c).setY(0); if (a6.lengthSq() > .05) e.lerp(a6.normalize(), .07).normalize(); if (sw.mode === 'off' && !sw.g && sw.wet < .05) { if (this.L < 7) e.lerp(a6.set(-1, 0, 0).applyQuaternion(this.heli.q).setY(0).normalize(), .05).normalize(); /* from 7 m, so the turn is over before the last metres, where a turn about the wire would be a swing at the door: the rescuer comes to the door facing in and the casualty, face to face with them, goes in backwards */ else { const u = this.t - (this.freeT || 0); e.applyAxisAngle(UP, clamp((this.L - 7) / 4, 0, 1) * (.34 * Math.cos(.31 * u) + .1 * Math.cos(.173 * u + 1.3)) * DT).normalize(); } /* and out on the wire the two turn slowly together, as one on their own does (kept from two-person-lift-rc1) */ } F.copy(e); } else this.facing = null; // hold the casualty face to face, turning steadily
    if (sw.haul && (sw.haul.d.keel || sw.haul.edge)) return; /* climbing a hull: hullPull has every limb */
    if (sw.haul && sw.haul.pipe && this.town) { const r = sw.haul.d, p = sw.haul.pipe, n = a6.set(-Math.sign(p.x), 0, 0).applyQuaternion(r.q); sw.orient(UP, n, 50, 10); sw.pose('climb', t, r.world(p.x, 0, p.z, this.pipeP || (this.pipeP = V()))); return; }
    if (own.rope) own.rope.want = isFinite(inp.face) ? this.camYaw - inp.face : undefined; if (mag > .2 || carry || t > own.landT) own.landT = 0; if (this.fallen(sw)) { if (mag) for (const q of sw.all) { q.ax += dir.x * 3.8 * mag; q.az += dir.z * 3.8 * mag; } /* flat on the deck and sliding, but still fighting for a direction */ } else if (own.rope && sw.seat && this.ropeBody) this.ropeBody(sw, t); else if (own.door && own.door.limbs) this.doorLimbs(sw, t); else if (this.inDoor(sw)) this.doorBody(sw, t); else if (sw.mode === 'sill' || sw.mode === 'skid' && !own.step) { if (own.wind > .04) sw.pose('ready', t, own.wind / .35); else if (this.lead === sw) sw.pose('sill', t, this.hook); else sw.pose('sit', t); } else if (sw.mode === 'skid' && own.turned) sw.pose('swan', t, Math.min(1, own.wind * 2)); else if (sw.mode === 'skid' || own.step === 'skid') sw.pose('skid', t, this.skidPose(sw)); else if (sw.mode === 'fly') sw.pose('pilot', t, { x: this.stick.x, y: this.stick.y, up: this.stick.z, yaw: this.yawR || 0 }); else if (sw.mode === 'gun' || own.to) sw.pose('sit', t); else if (sw.mode !== 'off' && !this.loose) sw.pose('hang', t, 1);
    else {
    const tow = this.tow, hold = {}, two = this.tows.length > 1, D2 = this.dir2 || (this.dir2 = V(0, 0, -1)); const haul = tow && wet > .3 && !sw.g && !(tow.fight > 0) && !this.fitting(tow, sw) && !(tow.g && tow.wet < .3); /* towing: a fist in the collar behind the neck (feedback/design/rescue-swimming.md, tow 2) */ for (const [h, k] of [['L', -1], ['R', 1]]) { const d = this.arm[h], b = this.rail[h]; if (d && haul) { if (this.arm.L !== this.arm.R || d.side === k) hold[k] = this.collar(d, sw); } else if (d && this.chest && this.chest(d) && !(this.arm.L === this.arm.R && d.side !== k)) hold[k] = k < 0 ? d.p.sL : d.p.sR; /* across the chest */ else if (d) hold[k] = d.dog || (this.arm.L === this.arm.R && d.side !== k) ? d.p.nk : k < 0 ? d.p.aR : d.p.aL; else if (b && b.w) hold[k] = b.w; else if (h === 'R' && this.line && this.line.by === sw && own.pull) hold[k] = this.lineP[8]; } if (mag > .2) { if (D2.dot(dir) < -.97) D2.set(D2.x - dir.z * .3, 0, D2.z + dir.x * .3); /* the stick thrown straight back (every key press is): the halfway point between two opposite ways is the old way, so they never turned and ran backwards for good. They turn over one shoulder */ D2.lerp(dir, .16); if (D2.lengthSq() < .02) D2.copy(dir); D2.normalize(); } else if (own.landT && !tow) { /* down the slide rope and stood still: what is left of the turn to where they look is done on their feet, no faster than on the rope */ if (isFinite(inp.face)) { const y = this.camYaw - inp.face, a = Math.atan2(D2.x, D2.z), e = Math.atan2(Math.sin(y + Math.PI - a), Math.cos(y + Math.PI - a)); own.landV += clamp(clamp(e * 3, -1.57, 1.57) - own.landV, -6 * DT, 6 * DT); D2.set(Math.sin(a + own.landV * DT), 0, Math.cos(a + own.landV * DT)); } if (!sw.g) F.copy(D2); } else if (!carry && !tow && (sw.g || wet > .3)) { let b = null, bd = 2.3; for (const d of this.people) if (Rescue.OUT[d.state]) { const n = d.f.c.distanceTo(sw.f.c); if (n < bd) { bd = n; b = d; } } if (b) { a5.copy(b.f.c).sub(sw.f.c).setY(0); if (a5.lengthSq() > .04) { D2.lerp(a5.normalize(), .1); if (D2.lengthSq() < .02) D2.copy(a5); D2.normalize(); if (!sw.g) F.copy(D2); } } } /* stood still beside someone: turns to face them */
    if (mag && !sw.g && t - sw.hullT < .25) for (const q of sw.core) { q.ay += 13; q.ax += dir.x * 5; q.az += dir.z * 5; } // scrambles up the steel
    const fell = !(t - own.afloatT < .1); if (wet > .3) own.afloatT = t; /* just come into the water */
    if (own.float && wet > .3) { // chest up on the ring, resting
      const w = sea_(this, sw.f.c.x, sw.f.c.z), v = 3.4 * .5 * mag; for (const q of [...sw.core, sw.p.hd]) { q.ay += 9 * q.sub; q.ax += clamp((dir.x * v + w.vx - sw.f.v.x) * 3, -6, 6); q.az += clamp((dir.z * v + w.vz - sw.f.v.z) * 3, -6, 6); } sw.orient(a5.copy(D2).multiplyScalar(.45).setY(1).normalize(), D2, 34, 8); sw.pose('float', t, { hold });
    } else if (wet > .3) {
      const touch = own.touch = mag ? Math.min(.2, (own.touch || 0) + mag * DT) : Math.max(0, (own.touch || 0) - .2 * DT), go = !!tow || own.strokeT !== undefined && t - own.strokeT < DT * 1.5 || touch > .1 || own.stopT > 0; /* a stick only touched does not lie them down: they move off at once, as hard as in the stroke, but upright. Held, however lightly, or pushed again soon, it is a swim */
      if (mag && !carry && (!tow || haul) && go) this.stroke(sw, t, dir, mag, haul && tow, hold);
      else if (mag && (carry || tow)) { const v = 3.4 * (own.float ? .55 : 1) * (own.grip > .12 ? 1 : .45) * (carry ? .6 : tow ? two ? .45 : .65 : 1), w = sea_(this, sw.f.c.x, sw.f.c.z), body = carry ? [...sw.core, ...carry.core] : sw.core;
        const ax = clamp((dir.x * v + w.vx - sw.f.v.x) * 4, -10, 10), az = clamp((dir.z * v + w.vz - sw.f.v.z) * 4, -10, 10); for (const q of body) { q.ax += ax * 1.5; q.az += az * 1.5; }
        if (tow) { sw.orient(a5.copy(dir).setY(1.2).normalize(), dir, 40, 9); sw.pose('stand', t, { hold }); for (const q of [...sw.core, sw.p.hd]) q.ay += 5 * q.sub; } else { sw.orient(null, F, 20, 6); sw.pose('carry', t, carry); }
        if (Dice.roll() < .12) { const q = sw.p[Dice.roll() < .5 ? 'aL' : 'aR']; if (q.sub > 0 && q.sub < 1) this.emit('splash', { x: q.x, y: q.wh, z: q.z }, .3); } }
      else if (!carry && !tow && !hold[1] && !hold[-1] && own.stopT > 0) { const k = own.stopT; own.lie = k; own.chin += (1 - own.chin) * .14; own.stopT = Math.max(0, k - DT / .8); { const ly = k * k * (3 - 2 * k), st = 1 - ly; sw.orient(a5.copy(own.way).multiplyScalar(ly).setY(.35 * ly + st).normalize(), V(own.way.x * st, -ly, own.way.z * st).normalize(), 26, 9); } sw.pose('stop', t, k); for (const q of [...sw.core, sw.p.hd]) q.ay += 5 * k * q.sub; }
      else if (haul) { own.lie = Math.max(0, (own.lie || 0) - DT / .8); this.bear(sw, tow, null, 2.2); sw.orient(UP, own.way, 26, 8); sw.pose('scull', t, { hold }); }
      else if (!carry && !tow && !hold[1] && !hold[-1] && !sw.haul /* pulling themselves out, they face what they climb */) { const way = own.way || (own.way = V()); if (fell || way.lengthSq() < .5) way.copy(sw.f.fwd).setY(0).normalize(); /* they stay facing the way they swam */ own.lie = 0; if (mag) { const w = sea_(this, sw.f.c.x, sw.f.c.z), v = 3.4 * (.35 + .65 * mag); for (const q of sw.core) { q.ax += clamp((dir.x * v + w.vx - sw.f.v.x) * 4, -10, 10) * 1.5; q.az += clamp((dir.z * v + w.vz - sw.f.v.z) * 4, -10, 10) * 1.5; } } if (!this.loose) way.copy(F); /* on the wire they turn to where the work is, as before */ sw.orient(UP, way, 26, 8); sw.pose('scull', t); for (const q of sw.core) q.ay += 2 * Math.sin((t + sw.seed) * 8) * q.sub; /* each kick lifts them a little and they settle again */ }
      else { sw.orient(UP, this.fitting(tow, sw) ? a5.copy(tow.f.c).sub(sw.f.c).setY(0).normalize() : F, 26, 8); carry ? sw.pose('carry', t, carry) : tow || hold[1] ? sw.pose('stand', t, { hold }) : sw.pose('tread', t); }
    } else if (sw.g && carry) { D2.copy(F); this.walk(sw, dir.x * mag, dir.z * mag, F); this.legs(sw, t, 0, this.latched ? { [-1]: carry.p.aR, 1: carry.p.aL } : { [-1]: carry.p.sR, 1: carry.p.sL }); // on their feet, both hands round the other to get the strop on. With the strop on and the two of them on the hook they are still on their feet, a hand on each of the other's arms, until the wire takes their weight: a slack wire holds nobody up
    } else if (sw.g && !carry) { const v = (this.loose ? tow ? tow.hurt ? this.helped(tow) ? 2.8 : 1.2 /* dragging a dead weight: as it was before the jog was slowed (v0.5.41). Scaled down with the jog it fell under what test/basket.js asks of one rescuer */ : two ? 1.6 : tow.dog ? 2.4 : WALK.lead : sw.finsOff ? WALK.bare : WALK.free : WALK.hook) * mag * (sw.brace ? .5 : 1), wk = a4.set(dir.x * v, 0, dir.z * v); if (sw.g.rib) { this.inboard(sw, wk); this.settle(sw, mag < .1 && !sw.leap, hold); } this.walk(sw, wk.x, wk.z, this.fitting(tow, sw) ? a5.copy(tow.f.c).sub(sw.f.c).setY(0).normalize() : this.joining(sw) ? a5.copy(this.hung.f.c).sub(sw.f.c).setY(0).normalize() : D2); this.legs(sw, t, { [-1]: this.want.L && !this.used.L, 1: this.want.R && !this.used.R }, hold);
    } else if (this.loose) { sw.orient(UP, D2, 14, 6); sw.pose('tread', t);
    } else {
      if (this.L < 7) { const g = 1 - this.L / 7, v = h.velAt(sw.f.c, a3), held = this.doorHold ? this.doorHold(sw) : 0, D = held ? h.point(DOORAT.setZ(this.doorZ(sw)), a4) : null, x = (this.hoistNow.x - sw.f.c.x) * (1 - held) + (D ? (D.x - sw.f.hip.x) * 1.6 * held : 0), z = (this.hoistNow.z - sw.f.c.z) * (1 - held) + (D ? (D.z - sw.f.hip.z) * 1.6 * held : 0); /* at the door they have drawn themselves in to it by the hand on the grab strap */ for (const q of [...sw.core, ...(carry ? carry.core : [])]) { q.ax += clamp(x * 16 - (q.vx - v.x) * 5, -14, 14) * g; q.az += clamp(z * 16 - (q.vz - v.z) * 5, -14, 14) * g; } } // the crew steadies the cable by hand near the door
      if (mag) for (const q of sw.core) { q.ax += dir.x * 3.1; q.az += dir.z * 3.1; } // swinging the body weight
      const face = this.L < 3 && !carry ? a5.set(-1, 0, 0).applyQuaternion(h.q).setY(0).normalize().clone() : F; const alone = !carry && !this.basket && this.lead === sw && this.hook.w && !sw.g && !!this.hangBody; /* ONE person hung on the wire: piece 2's hang. With somebody in their arms nothing here changes */ if (this.basket && !carry) sw.orient(UP, face, 20, 7); else if (alone) { const o = sw.own, fy = Math.atan2(face.x, face.z); if (o.yawT !== undefined && Math.abs(this.t - DT - o.yawT) < DT / 2) { let dy = fy - o.yaw; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI; o.yaw += clamp(dy, -4 * DT, 4 * DT); } else o.yaw = Math.atan2(sw.f.fwd.x, sw.f.fwd.z); o.yawT = this.t; const turned = V(Math.sin(o.yaw), 0, Math.cos(o.yaw)); /* they turn on the wire as a person does, not in a snap: from their back to the door to the way they are looking */ { const face = turned, w = a3, r = this.hangLean(face, w), g = Math.abs(this.t - DT - (o.hangT ?? -9)) < DT / 2 ? Math.max(.04, o.hangE * o.hangE) : .04; /* taken up over the same half second as the limbs: lifted out of the water lying half over, they are not stood upright in one step with their legs left behind */ if (!this.plumb(sw, face, 1200 * g, 70 * Math.sqrt(g))) sw.orient(null, face, 9, 4); /* how far they lie back is their weight on the strap: the ring on their chest comes straight over the middle of their weight, along the wire. (It was a set lean, 23 degrees.) The turn only makes sure of it: holding their own legs and arms out is not allowed to tip them */ } } /* sat back from the wire, whichever way the wire leans: swinging, they swing with it and it stays in front of their face. In a wind the wire bows, and where its last length comes down at them from behind they lie back further under it, so it still goes up in front of the face and not through the helmet */ /* the harness holds them sat back a little under the hook, not laid out flat: the strap is at the chest but the seat of the harness carries them */ else if (carry && this.latched && !sw.g && sw.wet < .3 && !carry.dog && !carry.own && !carry.g) { if (!this.plumb(sw, face, 600, 50)) sw.orient(null, face, 22, 7); this.pairUp = this.t; /* rc2: no upright hold. Each lies back under the hook by their own weight, gently, and it is the legs round the casualty and the two fronts against each other that settle the rest (hangNow) */ } /* two on the hook, face to face (E): each holds themself upright along the wire against the other, the rescuer by the legs round them. Left to their weight alone the one on the longer strap swings in under the other. Where they are is the straps; how far each leans back is their heads and chests against each other */ else sw.orient(null, face, carry ? 22 : 9, carry ? 7 : 4);
      if (carry && this.latched && !sw.g && !carry.dog && !carry.own && !carry.g && sw.wet < .3 && this.pairBody) { sw.own.glide = false; this.pairBody(sw, t, carry); } else if (carry) sw.pose('carry', t, carry); else if (this.basket) sw.pose('ride', t); else if (alone) this.hangBody(sw, t, mag ? { x: sx, y: sz } : null, null); else mag ? sw.pose('swing', t, { x: sx, y: sz }) : sw.pose('hang', t, this.grip);
    }
    }
  }
  // The rescuer's own stroke: crawl with the face in the water, a look ahead every third stroke, and the head up all the way for the last 8 m to somebody. The stick sets the rate of the stroke, and the stroke the speed: the fins push all the time and each pull adds to it.
  // They go the way the body points, and that comes round in an arc. Sources for the technique: feedback/design/rescue-swimming.md
  stroke(sw, t, dir, mag, tow, hold) {
    const own = sw.own, w = sea_(this, sw.f.c.x, sw.f.c.z), vx = w.vx, vz = w.vz, rise = w.vy, spent = own.grip <= .12, on = own.strokeT !== undefined && t - own.strokeT < DT * 1.5; own.strokeT = t; const again = !on && own.stopT > 0 && own.beat > 0, lie = own.lie = Math.min(1, (on || own.stopT > 0 ? own.lie || 0 : tow ? own.lie || 0 : 0) + DT / .8); own.stopT = lie; /* how far they have lain down: into the crawl and out of it by the same road, from wherever they are */
    const way = own.way || (own.way = V()); if (!on) { way.copy(sw.f.up.y < .6 ? sw.f.up : sw.f.fwd).setY(0); if (way.lengthSq() < .01) way.copy(dir); way.normalize(); if (!again) { own.beat = .3; own.seen = 0; own.chin = 1; } /* pushed again before they are upright: the stroke goes on from where it was */ own.armK = 0; }
    const two = tow && this.tows.length > 1, off = Math.atan2(way.z * dir.x - way.x * dir.z, way.x * dir.x + way.z * dir.z); if (tow) this.bear(sw, tow, dir, 1.9); else way.applyAxisAngle(UP, clamp(off, -3.6 * DT, 3.6 * DT)).setY(0).normalize(); /* with somebody in tow they come round slower */
    const push = .35 + .65 * mag, was = own.beat; own.beat += DT * (.25 + .47 * push) * (spent ? .8 : 1); const p = own.beat, half = Math.floor(p * 2) !== Math.floor(was * 2); // a stroke of both arms in 1.4 s, flat out
    let near = 1e9; for (const d of this.people) if (Rescue.OUT[d.state]) near = Math.min(near, d.f.c.distanceTo(sw.f.c)); const due = p - own.seen; if (due > 3 && (Math.abs(rise) < .25 || due > 4)) own.seen = p; const up = tow || near < 8 || p - own.seen < .35 && own.seen > 0; own.chin += ((up ? 1 : 0) - own.chin) * .14; // in a sea they look from the top of a wave, where there is something to see
    const arms = [hold && hold[1] ? 0 : pull(p), hold && hold[-1] ? 0 : pull(p + .5)], go = 3.4 * push * (tow ? two ? .52 : .78 : 1 + .6 * (1 - lie) /* the first kicks, half upright, push harder: no slower away for lying down gently */) * (spent ? .45 : tow ? .78 + 1.2 * (arms[0] + arms[1]) : .72 + .78 * (arms[0] + arms[1])) * (.3 + .7 * Math.max(0, Math.cos(off))); for (const q of sw.core) { q.ax += clamp((way.x * go + vx - sw.f.v.x) * 4, -10, 10) * 1.5; q.az += clamp((way.z * go + vz - sw.f.v.z) * 4, -10, 10) * 1.5; }
    const r = spent || two ? 0 : (tow ? .3 : .6) * (1 - .4 * own.chin) * Math.sin(2 * Math.PI * (p + .13)); // rolls on to the side of the arm that reaches
    const ly = lie * lie * (3 - 2 * lie), st = 1 - ly; sw.orient(a5.copy(way).multiplyScalar(ly).setY((.17 + (tow ? .32 : .2) * own.chin) * ly + st).normalize(), V(way.z * Math.sin(r) * ly + way.x * st, -Math.cos(r) * ly, -way.x * Math.sin(r) * ly + way.z * st).normalize(), 28 + 32 * ly, 8 + 3 * ly); sw.pose('swim', t, own.crawl = { p, hold: tow ? hold : null, arms: own.armK = clamp((on ? own.armK : 0) + (spent ? -.03 : .03), 0, 1), kick: .09 + .055 * push, wide: .26 * Math.min(1, 2.5 * Math.abs(off)) }); /* wide: in a hard turn the arms go round further out, clear of the helmet */
    for (const q of sw.core) q.ay += 7 * q.sub; sw.p.hd.ay += (7 + 5 * own.chin) * sw.p.hd.sub;
    if (half && !spent && !(hold && hold[Math.floor(p * 2) % 2 ? -1 : 1])) { const q = sw.p[Math.floor(p * 2) % 2 ? 'aL' : 'aR']; this.emit('splash', { x: q.x, y: q.wh, z: q.z }, .3); } // where the hand goes in
  }
  // The collar behind the neck of somebody on their back
  collar(d, sw) { const f = d.f, n = d.p.nk, S = d.S, o = V(n.x, n.y, n.z); if (d.dog) return o; const c = sw.f.c, near = (c.x - n.x) * f.right.x + (c.y - n.y) * f.right.y + (c.z - n.z) * f.right.z > 0 ? 1 : -1; return o.addScaledVector(f.fwd, -.19 * S).addScaledVector(f.up, .03 * S).addScaledVector(f.right, near * .1 * S); } // on the rescuer's side of it
  // Which way a rescuer with somebody in tow points: the way they want to go, or, staying where they are, the way that has the casualty at their side as they lie. It is the rescuer who turns, so nobody is drawn across in front of them or through them
  bear(sw, tow, dir, rate) { const own = sw.own, w = own.way || (own.way = V().copy(sw.f.fwd).setY(0).normalize()); let g = dir; if (!g) { if (this.tows.length > 1) return; g = a6.copy(tow.f.c).sub(sw.f.c).setY(0); if (g.lengthSq() < .04) return; g.normalize().applyAxisAngle(UP, Math.PI - tow.side * Math.atan2(TOW.out, TOW.back)); }
    const off = Math.atan2(w.z * g.x - w.x * g.z, w.x * g.x + w.z * g.z); w.applyAxisAngle(UP, clamp(off, -rate * DT, rate * DT)).setY(0).normalize(); this.dir2.copy(w); own.stopT = 0; }
  // somebody in the water who is awake, unhurt and not in a panic swims the last metres to the rescuer, badly, and sits up when they are beside each other
  comes(d, near, wet) { const on = !d.dog && !d.hurt && !d.ring && d.warm >= .16 && d.wild !== this.t && near < 7 && near > (d.swam ? 1.9 : 2.5) && wet > .3; d.swam = on; return on; }
  nearest(p) { let b = this.swimmers[0], bd = 1e9; for (const d of this.swimmers) { if (d.mode === 'dead') continue; const n = d.f.c.distanceToSquared(p); if (n < bd) { bd = n; b = d; } } return b; }
  // How fast a body was coming down when the sea took it. A fall on to something solid is seen where the feet find it, in footing()
  fell(d) { if (d.g || d.wet > .15) { const v = d.fallV || 0, T = d.fallT || 0; d.fallV = d.fallT = 0; if (!d.g && T > .6 && !(d.own && d.own.dive)) this.comeDown(d, v, 1.8); return; } d.fallT = (d.fallT || 0) + DT; d.fallV = Math.max(0, -d.f.v.y); }
  // In the air: the body tips over to follow its own path down, arms out wide, then over the head just before the water
  diving(d, t) {
    const D = d.own.dive, v = d.f.v, w = sea_(this, d.f.c.x, d.f.c.z), high = d.f.c.y - w.h, eta = v.y < -1 ? high / -v.y : 9; D.t += DT;
    if (d.wet > .2 || (d.g && D.t > .4) || D.t > 7) { const along = -d.f.up.dot(a5.copy(v).normalize()) /* feet leading is the clean entry: 1 is feet first down the line of the fall */, sp = Math.max(D.sp || 0, v.length()); d.own.dive = null; if (d.g) return false; this.emit('plunge', { x: d.f.c.x, y: w.h, z: d.f.c.z }, sp); d.fallV = d.fallT = 0; if (this.comeDown(d, sp, along < .55 ? 1.8 : 2.3) < 2 && along < .55 && sp > 9) { this.grip = Math.max(0, this.grip - .35); this.knock(d, null, 1); } /* a flat entry from a height is a fall like any other; a clean one buys another third */ return false; }
    D.sp = v.length(); const want = Math.atan2(v.x * D.o.x + v.z * D.o.z, v.y); D.th += clamp(0 - D.th, -3.6 * DT, 3.6 * DT); /* held plumb through the fall: never turned head down, never leant */ if (D.plumb && D.t > .3) { const k = Math.exp(-30 * DT); for (const q of d.all) { q.vx *= k; q.vz *= k; } } /* clear of the skid after .3 s, what is left of the step out dies away and the wind does not carry them: the fall is vertical whatever the helicopter is doing */ const c = Math.cos(D.th), s = Math.sin(D.th);
    d.orient(a5.copy(D.o).multiplyScalar(s).setY(c), a6.copy(D.o).multiplyScalar(c).setY(-s), D.plumb ? 300 : 75, D.plumb ? 30 : 14, d.D.back ? .2 : 0); d.pose(eta < .5 ? 'entry' : 'swan', t, clamp(D.t * 3, 0, 1)); return true;
  }

  solveAll() {
    const h = this.heli, n = ROPE, k = this.hook, sticks = [], parts = [...this.cable], solid = [];
    for (const d of this.dolls) if ((d.state !== 'lost' || d.corpse) && !d.inside) { sticks.push(...d.links); parts.push(...d.all); if (d.p.hL.w) solid.push(d); }
    const tied = this.hook.w && this.lead && this.lead.mode === 'off'; if (tied) { const ld = this.lead, alone = !this.carry && !this.basket && !ld.own.dive && !ld.g && ld.wet < (this.hangAlone ? .35 : .1) /* in the water on the hook nothing changes: the chest strap takes over as they are lifted clear */; this.hangAlone = alone; for (const s of this.harness) if (!!s.alone !== alone) { const d = dist(s.a, s.b); s.goal = s.goal ?? s.l; s.l = s.t === 1 ? Math.max(s.goal, d) : Math.min(s.goal, d); } /* the set not in use follows the body, so it comes taut gently when its turn comes */ else if (s.goal || s.l1 !== undefined) { const g = s.l1 !== undefined ? s.l0 + (s.l1 - s.l0) * (this.hangW || 0) : s.goal; s.l += s.alone ? clamp((g - s.l) * .05, -.006, .006) : clamp((g - s.l) * .1, -.03, .02); } this.hangT = alone ? (this.hangT || 0) + DT : 0; { const u = clamp((this.hangT - .5) / 1.5, 0, 1); this.hangW = u * u * (3 - 2 * u); } this.harnessNow = this.harness.filter(s => !!s.alone === alone); sticks.push(...this.harnessNow); } /* alone on the wire and off the ground the chest strap carries them; with somebody in their arms, in the basket, diving or stood on something it is the harness as it always was */ else this.hangAlone = false; { const hn = this.hangNow = []; for (const [d, len] of this.hangers()) { const r = this.rings(d), f = d.f, S = d.S, flip = r.p.some((q, i) => (q.x - f.hip.x) * f.fwd.x + (q.y - f.hip.y) * f.fwd.y + (q.z - f.hip.z) * f.fwd.z < r.at[i][2] * S - .12); /* held by lengths alone to a chest that is all but flat, it can go through to their back in a hard turn, and they hung by the back, one through the other (2 Jan): then it is put back in front */ if (flip || r.t < this.t - DT * 1.5) r.p.forEach((q, i) => { const a = r.at[i]; q.x = f.hip.x + (f.right.x * a[0] + f.up.x * a[1] + f.fwd.x * a[2]) * S; q.y = f.hip.y + (f.right.y * a[0] + f.up.y * a[1] + f.fwd.y * a[2]) * S; q.z = f.hip.z + (f.right.z * a[0] + f.up.z * a[1] + f.fwd.z * a[2]) * S; q.vx = f.v.x; q.vy = f.v.y; q.vz = f.v.z; if (i < r.n) r.len = Math.max(i ? r.len : len, dist(k, q)); }); /* put on where it is on them, and as long as it has to be to reach the hook where that is now */ r.t = this.t; r.len = Math.max(len, r.len - (this.L - dist(this.hoistNow, k) > .1 ? .1 : .03)); /* then taken up to its own length: the hook comes to them at 6 m a second while the wire has slack in it (under half a second from arm's reach: the clip-on); with the wire tight it is they who are drawn to it, at 1.8 m a second */ r.p.forEach((q, i) => { q.ax = 0; q.ay = -9.81; q.az = 0; parts.push(q); if (i < r.n) hn.push(stick(k, q, r.len, 1)); }); hn.push(...r.sticks); } { const l = this.lead, c = this.carry; if (l && c && l.rings && c.rings && l.rings.t === this.t && c.rings.t === this.t) { for (const q of this.links) if (q.pre) q.l = q.goal = 9; const R = STRAPS.R, A = l.rings, B = c.rings, ap = (a, b, g) => hn.push(stick(a, b, g, 2, 1e-6)), sa = [...A.p.slice(A.n).map((q, i) => [q, A.rad[i]]), [l.p.hd, R.hd * l.S / 1.2]], sb = [...B.p.slice(B.n).map((q, i) => [q, B.rad[i]]), [c.p.hd, R.hd * c.S / 1.2]]; for (const [a, ra] of sa) for (const [b, rb] of sb) ap(a, b, ra + rb); hn.push(stick(k, l.p.hd, .48 * l.S / 1.2, 2), stick(k, c.p.hd, .44 * c.S / 1.2, 2)); { const cb = this.cable, w = cb[cb.length - 2]; if (w && w !== k && dist(w, k) < .9) hn.push(stick(w, l.p.hd, .42 * l.S / 1.2, 2), stick(w, c.p.hd, .4 * c.S / 1.2, 2)); } /* nor the wire just above it, with the bumper on it: thrown sideways, the wire leant over into a head */ /* and the hook cannot go into a head: swinging, the rescuer's came 12 to 37 cm into it */ { const P = l.p, Q = c.p; if (this.t - (this.pairUp ?? -9) < DT * 1.5) { const G = STRAPS.grip, ar = Math.hypot(P.hL.x - P.hR.x, P.hL.y - P.hR.y, P.hL.z - P.hR.z) / 2, ac = Math.hypot(Q.hL.x - Q.hR.x, Q.hL.y - Q.hR.y, Q.hL.z - Q.hR.z) / 2, near = Math.hypot(ar - ac, G[0], G[1]), far = Math.hypot(ar + ac, G[0], G[1]), want = [[P.hL, Q.hR, near], [P.hR, Q.hL, near], [P.hL, Q.hL, far], [P.hR, Q.hR, far]], pg = this.pairGrip && this.pairGrip.t > this.t - DT * 1.5 ? this.pairGrip : { l: want.map(([a, b]) => dist(a, b)) }; pg.t = this.t; this.pairGrip = pg; want.forEach(([a, b, g], i) => { const d = g - pg.l[i]; pg.l[i] += clamp(d, -.6 * DT, .6 * DT); hn.push(stick(a, b, pg.l[i], 0, 1e-6)); }); for (const [g, n, o, sh, el, ha] of [[P.fL, Q.hR, Q.hL, Q.sR, Q.eR, Q.aR], [P.fR, Q.hL, Q.hR, Q.sL, Q.eL, Q.aL]]) { ap(g, n, .37); ap(g, o, .6); ap(g, sh, .5); ap(g, el, .4); ap(g, ha, .37); /* and clear of the arm that hangs there */ hn.push(stick(g, n, .62, 1, 1e-5)); } ap(P.kL, Q.hR, .36); ap(P.kR, Q.hL, .36); /* the boots stay at the casualty's sides, outside their hips: thrown about, they swung in through the trunk */ } /* the leg grip (rc2): the rescuer's legs round the casualty hold the two pairs of hips a set way apart - the casualty's STRAPS.grip[0] lower and grip[1] in front, facing them - brought there at 0.6 m a second from wherever they were clipped on. Hips only: each trunk is still free to lie back from the hips, and that, and how the two of them hang as one, is the straps and their weight. It is a hold between the two, so it pushes neither of them anywhere */ const hv = this.heli.velAt(this.hoistNow, a4), drag = .55 * DT; for (const q of [...l.all, ...c.all]) { q.vx -= (q.vx - hv.x) * drag; q.vz -= (q.vz - hv.z) * drag; } /* the swing of two on the hook dies away slowly (a third of it in about a second and a half... of the speed, that is): on main it was the upright holds that took it out, as a side effect; here it is said */ } } } /* two on the hook: the front of the casualty's jacket and of the rescuer's vest, and both heads, are solid to each other (hookUp() has the trunks' own points against each other) */ sticks.push(...hn); } sticks.push(...this.links, ...this.links2); for (const m of this.swimmers) sticks.push(...m.own.armLinks.L, ...m.own.armLinks.R);
    let group = this.carry && this.lead ? [...this.lead.all, ...this.carry.all, this.hook] : this.hung ? [...this.hung.all, this.hook] : null; { const hg = this.hangers(); if (hg.length) group = [...new Set([...(group || []), ...hg.flatMap(([d]) => [...d.all, ...this.rings(d).p]), this.hook])]; } /* whoever hangs by a strap, with the hook: the shaking between them dies away, the swing of all of it is left alone */ let hk = null; if (this.hookAt) { const c = this.hookAt; c.t = Math.min(1, c.t + DT / c.dur); const e = c.t * c.t * (3 - 2 * c.t); h.point(a5.copy(c.from).lerp(c.to, e).addScaledVector(c.v0, c.dur * c.t * Math.pow(1 - c.t, 3)), a4); hk = [this.hook.x, this.hook.y, this.hook.z, a4.x, a4.y, a4.z]; }
    const pinned = this.dolls.filter(d => d.p.hL.w === 0 && d.state !== 'lost'), top = { x: 0, y: 0, z: 0, w: 0 };
    let Jx = 0, Jy = 0, Jz = 0; const ended = []; this.wireGive = clamp((this.wireGive ?? .02) + (tied && this.hangAlone ? -DT : DT) * .04, .0015, .02); const seg = Math.max(this.L, tied && this.hangAlone ? dist(this.hoistNow, this.hook) : 0) * (1 + this.wireGive) / n; /* the wire is a fiftieth longer than the straight line, so it curves and the wind bows it. With one person hung on it their weight pulls it straight: it goes up from their chest to the winch */
    for (const d of pinned) { // hips follow the seat
      const gliding = !!d.done; let e = 1; if (gliding) { d.bt = Math.min(1, d.bt + DT / d.dur); e = d.bt * d.bt * (3 - 2 * d.bt); a5.copy(d.from).lerp(d.seat, e).addScaledVector(d.v0, d.dur * d.bt * Math.pow(1 - d.bt, 3)); a5.y += Math.sin(e * Math.PI) * d.arc; if (d.own && d.own.rope && this.ropeWay) e = this.ropeWay(d, a5); if (d.bow) a5.addScaledVector(d.bow, Math.sin(e * Math.PI)); /* round the seats, not through them */ if (d.bt >= 1) { ended.push(d.done); d.done = null; } } else a5.copy(d.seat);
      h.point(a5, a4); a3.copy(d.seatDir).applyQuaternion(h.q); a2.copy(UP).applyQuaternion(h.q); a1.crossVectors(a3, a2); if (d.own && d.own.roll) a1.multiplyScalar(Math.cos(d.own.roll)).addScaledVector(a2, Math.sin(d.own.roll)); /* leaning over on one hand: that hip is the lower */ if (gliding) { a6.crossVectors(d.seatDir, UP); const A = d.fromAx, from = Math.atan2(A.z, A.x), turn = Math.atan2(a6.z, a6.x) - from, w = from + Math.atan2(Math.sin(turn), Math.cos(turn)) * e, tilt = A.y / (A.length() || 1) * (1 - e); a1.set(Math.cos(w), tilt, Math.sin(w)).normalize().applyQuaternion(h.q); } a1.multiplyScalar(d.D.hp[0] * d.S);
      d.to = [a4.x - a1.x, a4.y - a1.y, a4.z - a1.z, a4.x + a1.x, a4.y + a1.y, a4.z + a1.z]; d.fr = [d.p.hL.x, d.p.hL.y, d.p.hL.z, d.p.hR.x, d.p.hR.y, d.p.hR.z];
      if (d.own || d.pins) this.doorPins(d);
      d.hv = d.own && d.own.step ? [(d.to[0] + d.to[3] - d.fr[0] - d.fr[3]) / 2 / DT, (d.to[1] + d.to[4] - d.fr[1] - d.fr[4]) / 2 / DT, (d.to[2] + d.to[5] - d.fr[2] - d.fr[5]) / 2 / DT] : null; /* stepping on or off the skid, the body goes with its own hips and not with the cabin */
    }
    const ships = this.decks.filter(v => !v.gone && !((v.wreck || v.rig && v.bay.fell) && v.pos.y < -7)).map(v => v.rig || v.wreck ? [v, solid.filter(d => v.holds(d.f.c)).map(d => [d, v.close(v.local(d.f.c, a1))]), this.cable.map(q => v.holds(q) ? v.close(v.local(q, a1), 1.5) : null)] : [v, solid.filter(d => d.raft !== v && !(d.under && v.railed) && d.f.c.distanceTo(v.pos) < v.half + 12).map(d => [d, v.close(v.local(d.f.c, a1))]), this.cable.map(q => v.close(v.local(q, a1), 1.5))]).filter(([v, l, n]) => !(v.rig || v.wreck) || l.length || n.some(Boolean)); this.shove = null;
    // The cable is solid all along its length, not only at its joints: each stretch is tried part of the way along as well, so it lies over a rail or the corner of a container and bends there
    const wide = seg > .9, fr = seg > 2 ? ROPEL : ROPES; if (wide) for (const e of ships) { const v = e[0]; e[3] = this.cable.map((q, i) => { const a = i ? this.cable[i - 1] : this.hoistNow; a2.set((a.x + q.x) / 2, (a.y + q.y) / 2, (a.z + q.z) / 2); return (v.rig || v.wreck) && !v.holds(a2) ? null : v.close(v.local(a2, a1), seg * .5 + .6); }); }
    const ropeBoats = this.boats.map(b => [b, this.cable.filter(q => q.w && Math.abs(q.x - b.pos.x) + Math.abs(q.z - b.pos.z) < 16 && q.y - b.pos.y < 8)]).filter(c => c[1].length), ropeCrates = this.adrift.filter(b => !b.gone).map(b => [b, this.cable.filter(q => q.w && Math.abs(q.x - b.pos.x) + Math.abs(q.y - b.pos.y) + Math.abs(q.z - b.pos.z) < 9)]).filter(c => c[1].length), ropeHeli = this.cable.filter(q => q.w && q !== k && h.pos.y - q.y < 4 + seg && Math.abs(q.x - h.pos.x) + Math.abs(q.z - h.pos.z) < 9 + seg);
    const boatNear = this.boats.map(b => [b, solid.filter(d => (d.state !== 'hull' || this.t > 1.2) && d.f.c.distanceTo(b.pos) < 17)]), heliNear = solid.filter(d => d.f.c.distanceTo(h.pos) < this.C.near), crates = this.adrift.filter(b => !b.gone).map(b => [b, solid.filter(d => d.f.c.distanceTo(b.pos) < 6)]).filter(c => c[1].length), hq = r2.copy(h.q).conjugate();
    const slack = solid.filter(d => { const l = !d.laid && (d.down > 0 || d.mode === 'dead' || d.corpse || d.warm === 0 && !d.own) && (d.dead || d.mode === 'dead' /* limp on the hook as well */ || d !== this.carry && d !== this.hung && d !== this.hung2); if (!l) d.gone0 = 0; return l; });
    const guide = V(0, -1, 0).applyQuaternion(h.q);
    const lax = this.lax = Math.min(clamp((this.L - dist(this.hoistNow, k) - .15) / (.5 + .03 * this.L), 0, 1) * (this.lead && this.lead.mode === 'off' || this.hung || k.sub > 0 ? 1 : clamp(1.7 - Math.hypot(k.vx - h.v.x, k.vy - h.v.y, k.vz - h.v.z) / 1.5, 0, 1)), (this.lax || 0) + DT * 2.5); /* how slack the wire is, and has been for a moment: none of this touches a wire that is carrying its load, or one whose hook is being thrown about on the end of it */
    this.rolled = k.w ? Math.min(1, (this.rolled ?? 1) + DT * 1.6) : 0; const loose_ = (1 - this.rolled) * 2.2; /* while somebody has the hook in their hand the wire runs straight to them. Let go of, it settles under the winch, it does not jump there */
    for (let s = 1; s <= SUB; s++) {
      const u = s / SUB; top.x = this.hoistPrev.x + (this.hoistNow.x - this.hoistPrev.x) * u; top.y = this.hoistPrev.y + (this.hoistNow.y - this.hoistPrev.y) * u; top.z = this.hoistPrev.z + (this.hoistNow.z - this.hoistPrev.z) * u;
      for (const q of parts) { q.px = q.x; q.py = q.y; q.pz = q.z; if (!q.w) continue; q.vx += q.ax * H; q.vy += q.ay * H; q.vz += q.az * H; q.x += q.vx * H; q.y += q.vy * H; q.z += q.vz * H; }
      for (const d of pinned) { const a = d.fr, b = d.to, l = d.p.hL, r = d.p.hR; l.x = a[0] + (b[0] - a[0]) * u; l.y = a[1] + (b[1] - a[1]) * u; l.z = a[2] + (b[2] - a[2]) * u; r.x = a[3] + (b[3] - a[3]) * u; r.y = a[4] + (b[4] - a[4]) * u; r.z = a[5] + (b[5] - a[5]) * u; if (d.pm) for (const m of d.pm) { const q = m[0]; q.x = m[1] + (m[4] - m[1]) * u; q.y = m[2] + (m[5] - m[2]) * u; q.z = m[3] + (m[6] - m[3]) * u; } }
      if (hk) { k.x = hk[0] + (hk[3] - hk[0]) * u; k.y = hk[1] + (hk[4] - hk[1]) * u; k.z = hk[2] + (hk[5] - hk[2]) * u; }
      // cable: each node is tied to the next, and none can be further from the hoist than the cable paid out
      for (let i = 0; i < n; i++) {
        const q = this.cable[i], a = i ? this.cable[i - 1] : top; const x0 = q.x, y0 = q.y, z0 = q.z;
        solve(stick(a, q, seg, 1)); if (!i) { Jx += (q.x - x0) * q.m; Jy += (q.y - y0) * q.m; Jz += (q.z - z0) * q.m; }
      }
      for (let i = n - 2; i > 0; i--) solve(stick(this.cable[i - 1], this.cable[i], seg, 1)); for (let i = 1; i < n - 1; i++) solve(stick(this.cable[i - 1], this.cable[i], seg, 1)); /* twice more over the wire between the two ends, so it hangs taut under its load instead of trailing after it. The load itself is carried as before */
      /* Steel wire is springy: it will not fold at a point. Each joint is moved a little towards the middle of its two neighbours, enough that slack wire under its own weight bends over about a metre, and far too little to matter to a wire with a load on it. So slack wire hangs and lies in a curve, and is straight only when it is pulled straight */
      if (lax) for (let i = 1; i < n - 1; i++) { const a = this.cable[i - 1], b = this.cable[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, e = seg * .92 - d; if (e <= 0) continue; const c = e / d * BENDT * lax / (a.w + b.w); a.x -= dx * c * a.w; a.y -= dy * c * a.w; a.z -= dz * c * a.w; b.x += dx * c * b.w; b.y += dy * c * b.w; b.z += dz * c * b.w; } /* nor does it push together: what is paid out is all there, lying about or hanging in a bight. The last stretch is left out, so the wire never pushes the hook */
      if (lax) for (let i = 0; i < n - 1; i++) { const q = this.cable[i], a = i ? this.cable[i - 1] : top, b = this.cable[i + 1], ux = a.x - q.x, uy = a.y - q.y, uz = a.z - q.z, wx = b.x - q.x, wy = b.y - q.y, wz = b.z - q.z, c = lax * Math.min(BENDK, BEND / (ux * ux + uy * uy + uz * uz + wx * wx + wy * wy + wz * wz + 1e-4)), fx = (ux + wx) * c, fy = (uy + wy) * c, fz = (uz + wz) * c; q.x += fx; q.y += fy; q.z += fz; if (i) { a.x -= fx * .5; a.y -= fy * .5; a.z -= fz * .5; } if (b !== k) { b.x -= fx * .5; b.y -= fy * .5; b.z -= fz * .5; } }
      for (const st of sticks) solve(st); for (const d of slack) Rescue.joints(d);
      if (this.rolled > 0) { // The wire leaves the winch between rollers, under the arm: it can lean away from there, but never swing up and round it. As it is wound in there is less and less of it to swing, and right up the hook is drawn snug against the housing and stays there
        const c = clamp((this.L - LMIN - .06) / 2.4, 0, 1), lim = .04 + 1.9 * c * c * (3 - 2 * c) + loose_, D = guide; for (let i = 0; i < n && (i + 1) * seg < 3.5; i++) {
          const q = this.cable[i]; if (!q.w) continue; const x = q.x - top.x, y = q.y - top.y, z = q.z - top.z, down = Math.max(.02, x * D.x + y * D.y + z * D.z), X = x - D.x * down, Y = y - D.y * down, Z = z - D.z * down, side = Math.sqrt(X * X + Y * Y + Z * Z), most = down * lim + .01; if (side <= most) continue; const f = most / side; q.x = top.x + D.x * down + X * f; q.y = top.y + D.y * down + Y * f; q.z = top.z + D.z * down + Z * f;
        }
      }
      { // the hook carries the load, with a little spring in the winch
        const dx = k.x - top.x, dy = k.y - top.y, dz = k.z - top.z, d = Math.hypot(dx, dy, dz) || 1e-6, e = d - this.L;
        if (e > 0 && k.w) { const c = e / d * Math.min(1, .06 + Math.max(0, e - .15) * .5); k.x -= dx * c; k.y -= dy * c; k.z -= dz * c; Jx -= dx * c * k.m; Jy -= dy * c * k.m; Jz -= dz * c * k.m; }
        if (this.wireBit) this.gnaw(top);
        if (tied) for (const st of this.harnessNow) solve(st); for (const st of this.hangNow) solve(st); for (const st of this.links) solve(st); for (const st of this.links2) solve(st);
      }
      for (const [b, l] of boatNear) for (const d of l) for (const q of d.all) this.hitHull(q, b);
      for (const [v, l, near] of ships) { v.sub(u); for (const [d, b] of l) { const rub = d.down > 0 ? .06 : d.g ? 0 : .02; for (const q of d.all) this.hitShip(v, q, rub, b); } for (let i = 0; i < n; i++) if (this.cable[i].w && near[i]) this.hitShip(v, this.cable[i], .14, near[i]); }
      if (wide) for (const e of ships) { const v = e[0], mid = e[3]; for (let i = 0; i < n; i++) { const q = this.cable[i], a = i ? this.cable[i - 1] : top, bx = mid[i]; if (!bx || !q.w && !a.w) continue; for (const f of fr) { const x = a.x + (q.x - a.x) * f, y = a.y + (q.y - a.y) * f, z = a.z + (q.z - a.z) * f; span.x = span.px = x; span.y = span.py = y; span.z = span.pz = z; this.hitShip(v, span, 0, bx); const dx = span.x - x, dy = span.y - y, dz = span.z - z; if (!dx && !dy && !dz) continue; const wa = a.w ? 1 - f : 0, wq = q.w ? f : 0, c = 1 / (wa * (1 - f) + wq * f); if (a.w) { a.x += dx * wa * c; a.y += dy * wa * c; a.z += dz * wa * c; a.px += dx * wa * c; a.py += dy * wa * c; a.pz += dz * wa * c; } if (q.w) { q.x += dx * wq * c; q.y += dy * wq * c; q.z += dz * wq * c; q.px += dx * wq * c; q.py += dy * wq * c; q.pz += dz * wq * c; } } } }
      for (const [b, l] of ropeBoats) for (const q of l) this.hitHull(q, b); for (const [b, l] of ropeCrates) for (const q of l) this.hitCrate(q, b); if (wide) { for (const [b, l] of ropeBoats) this.along(l, top, fr, q => this.hitHull(q, b)); for (const [b, l] of ropeCrates) this.along(l, top, fr, q => this.hitCrate(q, b)); } if (ropeHeli.length && k.w) { /* and the helicopter's own body and skids: at the joints and along each stretch between them. What that costs the wire is the helicopter's to bear, with the pull at the winch */ const rub = q => { const x = q.x, y = q.y, z = q.z; this.wireHeli(q, hq); Jx += (q.x - x) * q.m; Jy += (q.y - y) * q.m; Jz += (q.z - z) * q.m; }; for (const q of ropeHeli) rub(q); this.along(ropeHeli, top, seg > 1.2 ? ROPEL : ROPES, rub); }
      this.wireSolid(top); if (this.lineCatch) this.linePin(top); if (this.cableNear) this.lineBodies(); if (this.town) this.hillWire(top); /* the power lines of the town: js/storm/town.js */
      for (const [b, l] of crates) for (const d of l) for (const q of d.all) this.hitCrate(q, b);
      for (const d of heliNear) for (const q of d.all) this.hitHeli(q, hq, d.own && d.own.dive);
      for (const d of solid) for (const q of d.core) for (const j of this.junk) { if (j.on || j.stowed) continue; const dx = q.x - j.pos.x, dy = q.y - j.pos.y, dz = q.z - j.pos.z, l = Math.hypot(dx, dy, dz), r = j.r + q.r; if (l < r && l > .01) { const c = Math.min(r - l, .012) / l, sh = j.m / (j.m + q.m); q.x += dx * c * sh; q.y += dy * c * sh; q.z += dz * c * sh; const g = c * (1 - sh); j.pos.x -= dx * g; j.pos.y -= dy * g; j.pos.z -= dz * g; } }
      for (const q of parts) { q.vx = (q.x - q.px) / H; q.vy = (q.y - q.py) / H; q.vz = (q.z - q.pz) / H; const v2 = q.vx * q.vx + q.vy * q.vy + q.vz * q.vz; if (v2 > 1600) { const c = 40 / Math.sqrt(v2); q.vx *= c; q.vy *= c; q.vz *= c; } }
      for (const d of solid) for (const q of d.all) { q.vx *= .9994; q.vy *= .9994; q.vz *= .9994; }
      if (group) settle(group, .05); for (const d of solid) settle(d.all, d.planted ? .004 : .02);
      for (const d of pinned) for (const q of d.all) if (q.w) { if (d.hv) g2.set(d.hv[0], d.hv[1], d.hv[2]); else h.velAt(q, g2); q.vx += (g2.x - q.vx) * .035; q.vy += (g2.y - q.vy) * .035; q.vz += (g2.z - q.vz) * .035; } // people in the cabin settle with the cabin
    }
    for (const f of ended) f(); if (this.shove) { const [d, x, z] = this.shove; this.knock(d, { x: x * .6, y: 1.2, z: z * .6 }); }
    // reaction on the helicopter, averaged over the step. The load is estimated from what actually hangs on the hook.
    const inv = 1 / (H * H * SUB), hung = Math.max(30, (this.lead ? this.lead.mass : 0) + (this.carry ? this.carry.mass : 0) + (this.hung ? this.hung.mass : 0));
    this.pullRaw = Math.hypot(Jx, Jy, Jz) * inv; const cap = 9000, sc = Math.min(1, cap / (this.pullRaw || 1));
    if (!this.pull) this.pull = V(); a1.set(-Jx * inv * sc, -Jy * inv * sc, -Jz * inv * sc); if (this.wireBit) a1.copy(this.wireBit.F); else if (this.lead && this.lead.mode === 'sill' && this.hookAt && this.C.skid && !this.basket) a1.set(-3597, -7820, 2630).applyQuaternion(h.q); /* the helicopter has always flown with this pull on the winch while a rescuer sits with the hook (the wire wound 0.75 m shorter than the reach to their hand), and its lift and overload are tuned with it: kept as it was now the wire to the lap is let out */ this.pull.lerp(a1, .25);
    { const k = this.hook, v = this.hookV || (this.hookV = [0, 0, 0]); v[2] = v[1]; v[1] = v[0]; v[0] = Math.hypot(k.vx, k.vy, k.vz); } /* the hook's speed over the last three steps: a twitch of the wire for one step is not a blow */
    { const laden = this.lead && this.lead.mode === 'off' || this.carry || this.hung, key = (this.lead && this.lead.mode === 'off' ? 1 : 0) + (this.carry ? 2 : 0) + (this.hung ? 4 : 0) + (this.hung2 ? 8 : 0); if (key !== this.ladenK) { this.ladenK = key; this.ladenT = this.t; } /* the snatch as somebody is taken on to the hook is not a load */ this.strainT = laden && !this.wireOff && this.t - this.ladenT > 2 && this.pullRaw > 15000 ? (this.strainT || 0) + DT : Math.max(0, (this.strainT || 0) - DT * 2); if (this.strainT > .4) this.strainT = 0; /* the wire no longer parts under load, or from anything else: partWire(), the fallen wire, a new one on the pad and what the AI does without one are all still here and never reached */ } /* a ton and a half held for longer than a jolt lasts, with somebody on it: the wire parts. In ordinary work it sees that for a tenth of a second at most */
    this.tension = this.pull.length(); this.load = this.tension / (hung * G); this.sat = this.basket && this.lead && this.lead.mode === 'off' && this.load < .3 && this.L > 4 ? this.sat + DT : 0; /* how long the basket has sat on something with its rider in it: an upturned hull, a rock */
  }
  hitHull(q, b) { if (q.doll && q.doll.snag && q.doll.snag.hid) return; /* somebody inside it */
    if (q.doll && q.w) { a1.set(q.x, q.y, q.z).sub(b.pos).applyQuaternion(r1.copy(b.q).conjugate()); if (a1.z > -4.75 && a1.z < 5.8 && a1.x > 2.5 && a1.x < 3.9 && a1.y > .7 && a1.y < 1.8) { const ax = 2.871, ay = 1.102, ux = .574, uy = .258, k = clamp(((a1.x - ax) * ux + (a1.y - ay) * uy) / (ux * ux + uy * uy), 0, 1), ex = a1.x - ax - ux * k, ey = a1.y - ay - uy * k, el = Math.hypot(ex, ey), pen = q.r + .07 - el; if (pen > 0 && el > .005) { const e = Math.min(.03, pen); a2.set(ex / el, ey / el, 0).applyQuaternion(b.q); q.x += a2.x * e; q.y += a2.y * e; q.z += a2.z * e; ease_(q, a2, e); } } } /* the bilge keel plate on the low side: a steel shelf nobody passes through */
    a1.set(q.x, q.y, q.z).sub(b.pos).applyQuaternion(r1.copy(b.q).conjugate()).applyQuaternion(qRollI);
    const z = Math.abs(a1.z) / HULL.half; if (z >= 1) return; const f = Math.sqrt(1 - z * z * z), a = HULL.beam * f + (q.rr || q.r), d = HULL.deep * f + (q.rr || q.r), x = a1.x, y = a1.y - HULL.cy, s = Math.sqrt(x * x / (a * a) + y * y / (d * d)); if (s >= 1) return;
    let nx = x / (a * a), ny = y / (d * d); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const depth = Math.min(q.rr ? .08 : q.doll ? .02 : .08, (1 - s) * Math.min(a, d)); /* rr: the size it is drawn, while climbing the hull, where a helmet thrown at the steel by a sea must stop at it */
    a2.set(nx, ny, 0).applyQuaternion(qRoll).applyQuaternion(b.q); q.x += a2.x * depth; q.y += a2.y * depth; q.z += a2.z * depth; ease_(q, a2, depth);
    if (q.doll) q.doll.hullT = this.t;
    const v = b.velAt(a3.set(q.x, q.y, q.z), a4), tx = q.x - q.px - v.x * H, ty = q.y - q.py - v.y * H, tz = q.z - q.pz - v.z * H, m = q.doll && q.doll.g && q.doll.g.keel && q.doll.planted ? 0 : .12, nn = tx * a2.x + ty * a2.y + tz * a2.z; // wet-steel friction
    q.x -= (tx - a2.x * nn) * m; q.y -= (ty - a2.y * nn) * m; q.z -= (tz - a2.z * nn) * m;
    const im = q.m * Math.min(.02, depth) / (H * SUB) * .5; b.v.addScaledVector(a2, -im / b.m);
  }
  // Try the wire part of the way along each stretch as well as at its joints, and share out what comes of it between the two ends
  along(l, top, fr, hit) {
    for (const q of l) { const i = this.cable.indexOf(q), a = i ? this.cable[i - 1] : top; for (const f of fr) { const x = a.x + (q.x - a.x) * f, y = a.y + (q.y - a.y) * f, z = a.z + (q.z - a.z) * f; span.x = span.px = x; span.y = span.py = y; span.z = span.pz = z; hit(span); const dx = span.x - x, dy = span.y - y, dz = span.z - z; if (!dx && !dy && !dz) continue; const wa = a.w ? 1 - f : 0, wq = q.w ? f : 0, c = 1 / (wa * (1 - f) + wq * f); for (const [p, k] of [[a, wa * c], [q, wq * c]]) if (k) { p.x += dx * k; p.y += dy * k; p.z += dz * k; p.px += dx * k; p.py += dy * k; p.pz += dz * k; } } }
  }
  // The wire against the airframe: the cabin, and the skids with the struts that carry them, as two boxes in the helicopter's own frame. The way out is the nearer of the side it is on and underneath: never up through the
  // rotor, and never along through the nose or the tail. So a wire led across to the far side goes down the door side, bends under the skid and runs on from there
  wireHeli(q, qi) {
    const h = this.heli, r = q.r || .05; a1.set(q.x, q.y, q.z).sub(h.pos).applyQuaternion(qi); let d = 1e9, nx = 0, ny = 0; const door = a1.x > 0 && a1.y > -.9 && a1.z > -.9 && a1.z < 1.7; /* the open doorway: the wire comes in through it with whoever it is bringing aboard */ for (const [X, y0, y1, Z] of AIRFRAME) { const ax = Math.abs(a1.x); if (door && y1 > 0) continue; if (ax >= X + r || a1.y <= y0 - r || a1.y >= y1 || Math.abs(a1.z) >= Z) continue; const dx = X + r - ax, dy = a1.y - (y0 - r); if (dx < d) { d = dx; nx = a1.x < 0 ? -1 : 1; ny = 0; } if (dy < d) { d = dy; nx = 0; ny = -1; } }
    if (d > 1e8) return; d = Math.min(d, .15); a2.set(nx, ny, 0).applyQuaternion(h.q); q.x += a2.x * d; q.y += a2.y * d; q.z += a2.z * d; ease_(q, a2, d);
  }
  hitHeli(q, qi, slide) {
    const h = this.heli; a1.set(q.x, q.y, q.z).sub(h.pos).applyQuaternion(qi); if (a1.y > 2.2 || a1.y < -2 || Math.abs(a1.z) > 3.9 || Math.abs(a1.x) > 1.86 + q.r) return;
    const d = Math.min(.008, 1.86 + q.r - a1.x); if (a1.x < 0) return; a2.set(1, 0, 0).applyQuaternion(h.q); q.x += a2.x * d; q.y += a2.y * d; q.z += a2.z * d; if (slide) { q.px += a2.x * d; q.py += a2.y * d; q.pz += a2.z * d; } else ease_(q, a2, d); // a diver slides off the sill, and is not thrown from it
  }

  rules(live) {
    const wx = this.wx, sw = this.swimmer;
    if (this.demo) return;
    if (live) this.fuel = Math.max(0, this.fuel - DT);
    for (const m of this.swimmers) this.as(m, () => this.gripStep(live));
    if (live) for (const d of this.people) {
      if (d.state === 'water' || d.state === 'hull') { d.lit = !!this.aim && Math.hypot(d.f.c.x - this.aim.x, d.f.c.z - this.aim.z) < 4.5;
        d.warm = Math.max(0, d.warm - DT / wx.cold * (d.state === 'hull' ? .55 : 1) * (d.wet > .3 ? (d.jacket === 'none' ? 1.5 : d.jacket === 'A' ? 1.15 : 1) : 1) /* in the water without a lifejacket: cold half as fast again; on a roof or a tree nothing changes */ * (d.lit ? .5 : 1) * (d.ring ? .4 : 1)); if (d.warm === 0 && d.f.c.y < sea_(this, d.f.c.x, d.f.c.z).h - 3.5) { d.state = 'lost'; this.emit('lost', d.f.c, 1); } }
      else if (!d.dead && (d.state === 'aboard' || d.state === 'rib')) d.warm = Math.min(1, d.warm + DT * .05);
    }
    if (this.over) { this.overT += DT; return; }
    if (this.downT === null) { if (this.hull <= 0 || this.fuel <= 0) this.ditch(); } else if ((this.downT -= DT) <= 0) this.fresh();
    for (const d of this.swimmers) { if (d.mode === 'dead') d.own.back = d.own.withHeli ? this.downT : this.reliefT != null ? Math.max(0, this.reliefT - this.t) : -1; else if (d.mode === 'free' && d.wet > .3 && !d.g && !this.town && !(this.rib && this.afloat(d)) && Math.hypot(d.f.c.x - this.site.x, d.f.c.z - this.site.z) > 280 + (this.tanker ? this.tanker.half : this.rig ? this.rig.half : 0) && Math.hypot(d.f.c.x - this.heli.pos.x, d.f.c.z - this.heli.pos.z) > 60 /* not while the helicopter is over them (owner, 2 Jan: 'dies immediately if diving directly from the seat' - a dive on the way to the scene was a death the moment they were wet). Left behind out here, they are still lost */) { this.die(d); d.state = 'lost'; this.emit('lost', d.f.c, 1); } } /* a rescuer who swims or is carried too far off is gone like anybody else */
    if (this.reliefT != null && this.t >= this.reliefT) { this.reliefT = null; for (const d of [...this.swimmers]) if (d.mode === 'dead' && !d.own.withHeli) this.relieve(d); }
    if (this.swimmers.every(d => this.seated(d) || d.mode === 'dead' || this.parked && d.g === this.base && d.mode === 'free' || !!this.rib && this.afloat(d)) && this.people.every(d => d.state === (this.base ? 'safe' : 'aboard') || d.state === 'lost')) this.end('done');
    else if (this.downT !== null && this.swimmers.every(d => d.mode === 'dead')) this.end('crew'); // nobody left to carry on
  }
  // What tires a swimmer is load: holding someone who is not clipped on in the water or on the wire, swimming free, hauling the guide line, and being hit. Hanging on the hook in the harness costs nothing, in the air or in the water,
  // and nor does walking hand in hand with somebody who is on their own feet on a deck or a roof.
  // Strength comes back sitting down, slowly on the float, and slower still standing on a deck.
  gripStep(live) {
    const sw = this.swimmer, g0 = this.grip, T = this.wx.tire, n = this.tows.length, walks = d => !!d.g && d.wet < .3 && !d.hurt && !(d.down > 0); if (sw.mode === 'dead') return; if (this.seated(sw)) { this.grip = Math.min(1, this.grip + DT / 2.4); sw.own.fade = null; sw.own.ring = 1; sw.own.strops = 2; /* a fresh ring and two strops from the rack by the door */ return; } if (sw.mode === 'skid' || this.atDoor(sw)) { if (sw.mode === 'off') { sw.own.ring = 1; sw.own.strops = 2; sw.own.rise = false; sw.own.fade = null; } /* at the door the winch operator hands them what they need, as in their seat */ this.grip = Math.min(1, this.grip + DT / 4.8); return; } /* standing on the skid rests the arms too, at half the pace */ if (!live) return; if (sw.own.fade !== null) return this.fading(sw);
    if (this.loose) {
      if (sw.wet > .3 || (this.swimming && !sw.g)) { if (sw.own.float) this.grip = Math.min(1, this.grip + DT / (n ? 14 : 6) / this.wx.swim); else this.grip = Math.max(0, this.grip - DT / T * (this.wx.swim * (n ? n > 1 ? 1.6 : this.arm.L === this.arm.R ? .6 : 1 : .12 + .6 * Math.min(1, sw.effort)) + this.tossed(sw))); }
      else if (n) { if (!this.tows.every(walks)) this.grip = Math.max(0, this.grip - DT / T * (n > 1 ? 1.5 : this.arm.L === this.arm.R ? .5 : .9)); /* led by the hand they cost nothing; hauled out of the water, off an edge or unable to walk, they do */ } else if (!(sw.down > 0) && !sw.own.pull && !(sw.haul && sw.haul.edge)) /* hanging on a roof edge or coming up over it rests nobody's arms: ships.js edgePull */ this.grip = Math.min(1, this.grip + DT / (sw.brace ? 16 : 9) * (sw.pace > .8 ? .4 : 1)); if (this.hauling) this.grip = Math.max(0, this.grip - DT / T * (.35 + this.line.F / 260));
      if (!this.grip && n) { this.emit('slip', this.tow.f.c, 1); this.letGo(); }
      if (!this.grip && sw.wet > .3 && !sw.g && !sw.own.float) { sw.own.fade = 15; sw.own.airT = 0; this.emit('fade', sw.f.c, 1); }
    } else if (sw.mode === 'held') { if (!walks(sw)) this.grip = Math.max(0, this.grip - DT / T * .5); }
    else if (sw.mode === 'off' && (this.carry || !sw.g)) {
      const c = this.carry, both = c && c.own && (c.own.want.L || c.own.want.R), wet = sw.wet > .3 && !sw.own.dive; this.grip -= DT / T * (c && !this.latched && !(sw.g && walks(c)) ? both ? 1.1 : (this.want.L && this.want.R ? 1.5 : 2) * (!c.g && c.wet < .1 ? 1.5 : 1) : 0); // two swimmers holding each other share the load. The harness carries the swimmer's own weight: in the water on the wire costs nothing by itself
      if (wet && sw.own.float) this.grip = Math.min(1, this.grip + DT / 6 / this.wx.swim);
      if (c && !this.latched && this.boardT === 0 && this.load > 2.3) this.grip -= Math.min(.02, (this.load - 2.3) * .006); // a snatched cable jolts it loose
      if (this.grip <= 0) { this.grip = 0; if (c && !this.latched) this.drop('slip'); else if (g0 > 0) this.emit('weak', sw.f.c, 1); if (!sw.g && sw.wet < .3 && !sw.own.dive && sw.mode === 'off') this.unclip(); /* nothing left to hang on with: off the hook they come, whatever is under them */ }
    }
  }
  // The winch wire, its bumper and the hook are solid to people: they lie against a body, never through it. Every stretch of wire between two joints is kept outside each part of a body near it, and so are the hook and the bumper above it.
  // The wire gives way, the body is not moved by it: a wire pulled tight across somebody can still cut into them. Left alone: people in the cabin, at the door or on the skid, whose hands are on the wire on purpose; and whoever hangs on the hook with the wire tight, because how they hang from it
  // is posed in hookUp and js/main.js. Clipped on with the wire slack (stood on a deck, or in the water) only their head counts: the hook is at their chest and their hands are on the wire.
  wireSolid(top) {
    const cb = this.cable, n = cb.length, k = this.hook; if (this.wireOff || this.L < 2.5 || this.basket) return;
    if (this.wsT !== this.t) { this.wsT = this.t; const l = this.wsL = []; let x0 = top.x, x1 = top.x, y0 = top.y, y1 = top.y, z0 = top.z, z1 = top.z; for (const q of cb) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
      for (const d of this.dolls) { const c = d.f.c; if (c.x < x0 - 1.2 || c.x > x1 + 1.2 || c.y < y0 - 1.4 || c.y > y1 + 1.4 || c.z < z0 - 1.2 || c.z > z1 + 1.2) continue; if (d.own ? d.mode !== 'free' && d.mode !== 'off' && d.mode !== 'held' && d.mode !== 'dead' : d.state === 'aboard' || d.state === 'boarding' || d.state === 'leaving' || d.state === 'safe' || d.state === 'lost') continue; if (d.inside || d.haul) continue;
        if (this.line && this.line.by === d) continue; /* hauling the hook in on the guide line: it is coming to their hands, and kept off them it pulled them along the deck by the line (test/line.js) */ const on = d === this.lead && d.mode === 'off' || d === this.carry || d === this.hung || d === this.hung2; if (on && !d.g && d.wet < .3) continue; l.push([on ? [d.p.hd] : d.all, on]); } }
    for (const [parts, on] of this.wsL) for (const p of parts) { if (!p.w) continue;
      for (let i = 0; i < n; i++) { const b = cb[i], a = i ? cb[i - 1] : top, ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, l2 = ux * ux + uy * uy + uz * uz || 1e-9, t = clamp(((p.x - a.x) * ux + (p.y - a.y) * uy + (p.z - a.z) * uz) / l2, 0, 1), last = i === n - 1;
        const cx = a.x + ux * t, cy = a.y + uy * t, cz = a.z + uz * t, dx = cx - p.x, dy = cy - p.y, dz = cz - p.z, d2 = dx * dx + dy * dy + dz * dz, far = last ? Math.sqrt(l2) * (1 - t) : 9, r = p.r + (far < .34 && !on ? .1 : .02); /* the last third of a metre is the hook and its bumper, 10 cm thick; the wire is 2 */ if (d2 >= r * r || d2 < 1e-10) continue;
        const d = Math.sqrt(d2), wa = i && a.w ? a.w * (1 - t) : 0, wb = last && on ? 0 : b.w * t, ws = wa + wb; if (!ws) continue; const e = (r - d) / d / ws; if (wa) { const c = e * wa; a.x += dx * c; a.y += dy * c; a.z += dz * c; a.px += dx * c; a.py += dy * c; a.pz += dz * c; } if (wb) { const c = e * wb; b.x += dx * c; b.y += dy * c; b.z += dz * c; b.px += dx * c; b.py += dy * c; b.pz += dz * c; } } } /* moved with no speed given: pushed as a bounce, slack wire lying at somebody's feet threw the hook off at 10 m/s */ /* only the wire is moved: pushing the person with it dragged somebody stood on a deck metres along it when the helicopter was blown off (test/line.js) */
  }
  tossed(d) { const w = sea_(this, d.f.c.x, d.f.c.z); return .45 * clamp((Math.abs(w.vy) - 2) / 4, 0, 1); } // steep seas throw a swimmer about
  // Out of strength in the water: fifteen seconds for someone to get them out, twice that with a ring round them
  fading(d) {
    const o = d.own; o.airT = d.wet < .1 && (d.g || d.mode === 'held') ? (o.airT || 0) + DT : 0; if (d.mode === 'off' || d.mode === 'in' || o.airT > .4) { o.fade = null; this.grip = Math.max(this.grip, .2); if (d.ring) { d.ring.on = null; d.ring = null; } return; }
    o.fade -= DT * (d.ring ? .5 : 1); if (o.fade > 0) return; o.fade = null; if (d.ring) { d.ring.on = null; d.ring = null; }
    this.die(d);
  }
  // Losing a swimmer or the helicopter does not end the rescue. Half a minute later there is another: swimmers back at the base, the helicopter over its pad. Only losing everyone at once ends it.
  die(d) {
    if (d.mode === 'dead') return; const o = d.own; this.as(d, () => { if (this.tow) this.letGo(); }); if (this.lead === d) { /* clipped on, they stay on and hang limp (owner, 2 Jan), and so does whoever is clipped on with them: ships.js hookOn. Somebody only in their arms falls */ const on = d.mode === 'off' && !!this.hook.w && this.downT === null, c = this.carry, both = on && !!c && this.latched && !c.own; if (c && !both) this.drop('slip'); this.carry = null; this.links = []; this.straps = null; this.latched = false; this.lead = null; this.freeHook(); if (both) this.hookOn(c); if (on) this.hookOn(d); } else if (this.carry === d && !this.latched) this.drop('slip');
    for (const m of this.swimmers) if (m !== d) this.as(m, () => { if (this.arm.L === d || this.arm.R === d) this.loosen(d); }); if (d.ring) { d.ring.on = null; d.ring = null; }
    Object.assign(o, { fade: null, float: false, dive: null, flew: d.mode === 'fly', to: null, wind: 0, back: -1, step: null, left: false }); { const R = RELIEF[this.weather] || RELIEF.storm; if (this.reliefT == null && !o.withHeli && (this.reliefs || 0) < R[1]) { this.reliefs = (this.reliefs || 0) + 1; this.reliefT = this.t + R[0]; this.emit('relief', d.f.c, R[0]); } } d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.mode = 'dead'; this.emit('drown', d.f.c, 1);
  }
  // Relief from the base. Whoever died stays dead, where they lie: it is somebody else who comes, in their place in the crew
  relieve(d) { if (!this.base && this.downT !== null) { this.reliefT = this.t + 1; return; } const nd = this.newSwimmer(d.look === 'pilot', d.n); /* a pilot's relief is dressed as a pilot */ nd.bay = d.bay; nd.own.flew = d.own.flew; d.relieved = true; this.pts = this.bods = this.keep = null; this.revive(nd); }
  revive(d) {
    const o = d.own, b = this.base; if (!b && this.downT !== null) return; Object.assign(o, { grip: 1, fade: null, ring: 1, float: false, dive: null, wind: 0, cook: 0, airT: 0, rise: false }); this.as(d, () => { this.rail.L = this.rail.R = null; }); Object.assign(d, { down: 0, shockT: 0, rise: 1, brace: 0, step: null, g: null, g0: null, airT: 0, seat: null, done: null }); /* back in the same body after a crash: none of the marks of the one before */
    if (b && !o.withHeli) { this.stand(d, b, [4.5, -4.5, 6.3, -6.3, 2.2][d.n], b.pad - 5); d.mode = 'free'; } else { o.crewed = false; if (o.flew && this.vacant('fly', d)) this.seatAt(d, 'fly'); else this.sit(d); } d.state = 'pinned'; o.withHeli = false; d.frame(); this.emit('back', d.f.c, 1);
  }
  ditch() {
    const h = this.heli; this.hull = 0; this.downT = RESPAWN; this.parked = null; this.emit('crash', h.pos, 1); this.line = null; this.spool = false; const l = this.lead;
    if (this.hung) { const d = this.hung; this.hung = null; this.links = []; this.freed(d); } if (this.hung2) { const d = this.hung2; this.hung2 = null; this.links2 = []; this.freed(d); } if (this.carry) this.drop('release'); if (l && !this.seated(l) && l.mode === 'off') { l.mode = 'free'; this.lead = null; this.freeHook(); }
    let n = 0; for (const d of this.people) if (d.state === 'leaving') { this.arrive(d); d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; } else if (d.state === 'aboard' || d.state === 'boarding') { // thrown clear, and back in the sea
      const a = n++ * 1.05 + 1.57, x = h.pos.x + Math.cos(a) * 6, z = h.pos.z + Math.sin(a) * 6, y = Math.max(sea_(this, x, z).h - .3, h.pos.y); d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(V(x, y, z), V(-Math.cos(a), 0, -Math.sin(a))); d.state = 'water'; d.home = V(x, 0, z); d.homeT = 0; d.ves = null; d.warm = Math.min(d.warm, .75); }
    for (const d of this.swimmers) if (this.seated(d) || d.mode === 'in' || d.mode === 'out' || d.mode === 'skid') { d.own.withHeli = true; this.die(d); } if (this.lead) { this.lead = null; this.freeHook(); }
  }
  fresh() {
    const h = this.heli, b = this.base; h.pos.copy(b ? b.world(0, 10, b.pad, V()) : V(0, this.wx.base ? 27 : 24, 112)); h.q.identity(); for (const v of [h.v, h.w, h.f, h.tq, this.air]) v.set(0, 0, 0); this.yaw = this.yawR = 0; this.tip?.set(0, 0, 0); this.stick.set(0, 0, 0); this.alt = h.pos.y; this.holdAt.copy(h.pos); this.thrust = G; this.engine = this.rotor = this.hull = 1; this.wetT = 0; this.fuel = this.fuelMax; this.lines = 3; if (this.rig) this.tank = 1;
    this.wireBit = this.wireOff = this.wireFall = null; this.downT = null; h.point(this.C.hoist, this.hoistNow); this.hoistPrev.copy(this.hoistNow); const p = this.hoistNow; this.L = this.C.home; this.reel = 0; this.pull = null; this.cable.forEach((c, i) => { c.x = c.px = p.x; c.y = c.py = p.y - this.L * (i + 1) / ROPE; c.z = c.pz = p.z; c.vx = c.vy = c.vz = 0; }); if (!this.lead) this.freeHook();
    this.pin(this.pilot, this.C.pilot, V(0, 0, -1)); this.pin(this.crew, this.C.crew, V(1, 0, 0)); for (const d of this.swimmers) if (d.mode === 'dead' && d.own.withHeli) this.revive(d); this.emit('back', h.pos, 1);
  }
  // Someone within arm's reach in the water who could do with the ring
  floating() { const s = this.swimmer; let b = null, bd = 2.3; for (const d of [...this.swimmers, ...this.people]) { if (d === s || d.ring || (d.own ? d.own.fade === null : d.state !== 'water' && !(d.state === 'held' && d.wet > .3))) continue; const n = d.f.c.distanceTo(s.f.c) - (d.own ? 5 : 0); if (n < bd && d.f.c.distanceTo(s.f.c) < 2.3) { bd = n; b = d; } } return b; }
  giveRing(d) { const b = this.buoys.find(b => b.stowed) || this.buoys.find(b => !b.on); if (!b) return; b.stowed = false; b.on = d; d.ring = b; b.pos.copy(d.f.c); b.v.set(0, 0, 0); b.w.set(0, 0, 0); this.swimmer.own.ring = 0; this.emit('caught', d.f.c, 1); }
  // Float and flare. There is one ring, for themselves or for someone else, until they have been back to the helicopter. The float only works in the water and packs itself away when they leave it.
  kit(inp) { const s = this.swimmer, o = s.own; if (inp.float && this.rib && this.toss()) inp = { ...inp, float: false }; /* on the boat the same button throws the ring on its line */ if (inp.float && s.mode === 'sill') this.wantRaft = true; /* sitting in the door, the same button pushes the raft out */ const swims = s.mode === 'free' || (s.mode === 'off' && !this.carry); if (o.float && (!swims || s.wet < .05 && (s.g || s.mode !== 'free'))) { o.dry = (o.dry || 0) + DT; /* dry with something underfoot, or hauled clear on the hook. Not in the air over a trough: a big sea drops out from under a swimmer for a second at a time */ if (!swims || o.dry > .6) o.float = false; } else o.dry = 0; if (inp.float && !(s.down > 0) && (s.mode === 'free' || s.mode === 'off')) { const d = o.ring && !o.float && this.grip > .3 && this.floating(); /* too tired to give it away */ if (o.float) o.float = false; else if (d) this.giveRing(d); else if (o.ring && swims && s.wet > .3) { o.float = true; o.ring = 0; this.emit('caught2', s.f.c, 1); } } if (inp.flare && !this.seated(s) && s.mode !== 'in' && s.mode !== 'out') this.shoot(); }
  end(why) { this.over = why; this.overT = 0; }
}

// Being pushed out of something solid must not fire you away from it: beyond a small push, move the old position as well
const ease_ = (q, n, d) => { const k = d - .0012; if (k > 0) { q.px += n.x * k; q.py += n.y * k; q.pz += n.z * k; } };
const sea_ = (s, x, z) => s.sea.at(x, z, s.t, W);
const BELLY = [V(1.8, -2.62, -2.7), V(-1.8, -2.62, -2.7), V(1.8, -2.62, 2.7), V(-1.8, -2.62, 2.7), V(0, .45, 10.5), V(0, 1.8, 0)];
const IDLE = { swim: { x: 0, y: 0 } };
for (const k of ['arm', 'armLinks', 'used', 'want', 'rail', 'grip', 'lockT', 'clipped', 'clipBy', 'dir', 'dir2', 'facing', 'swimming', 'wantUp']) Object.defineProperty(Sim.prototype, k, { configurable: true, get() { return this.swimmer.own[k]; }, set(v) { this.swimmer.own[k] = v; } });
const JPTS = [V(.4, 0, .4), V(-.4, 0, .4), V(.4, 0, -.4), V(-.4, 0, -.4)];
globalThis.Rescue = { FLY, WALK, HELI, GUNEYE, GUNSEAT, _: { Doll, part, solve, settle, V, Q, G, UP, H, Rigid, stick, dist, ease_, HULL, SILL, BELLY }, Sim, WEATHER, CAST, HULL, HOIST, DT, LMIN, LMAX, clamp };
})();
