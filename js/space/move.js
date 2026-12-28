// Moving about with no weight. A body floats on exactly as it was going until a hand gets hold of something, and nobody can turn or push themselves along with nothing to push on.
// Whatever muscles do to a person who touches nothing adds up to nothing (see balance). Holding on, the push and the turn go into what is held.
(function () {
const { DT, clamp, _ } = Rescue, { V, Q, H } = _, { OUT, DOOR } = Space;
const a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), q1 = Q(), UP = V(0, 1, 0), SIDES = ['L', 'R'], sgn = s => s === 'L' ? -1 : 1, other = s => s === 'L' ? 'R' : 'L';
const REACH = 1.2, STRIDE = .34, SPEED = 1.15, PULL = 13, LEAP = [.55, 2.4], CHARGE = .75; // how far a hand gets, one swing of the arm (s), hand over hand (m/s), the arms' strongest pull (m/s2), pushing off (m/s), and how long the strongest push takes to wind up

// ---------- Points that ropes and hands pull on: a joint, the middle of a body, a spot on a crate, or a place on the station ----------
const joint = q => ({ q: [q], b: [1] }), chest = d => d.mid || (d.mid = { q: d.core, b: [.25, .25, .25, .25] }), spot = (x, y, z) => ({ q: null, x, y, z });
function where(p, o) { if (!p.q) return o.set(p.x, p.y, p.z); let x = 0, y = 0, z = 0; for (let i = 0; i < p.q.length; i++) { const q = p.q[i], b = p.b[i]; x += q.x * b; y += q.y * b; z += q.z * b; } return o.set(x, y, z); }
function speed(p, o) { let x = 0, y = 0, z = 0; if (p.q) for (let i = 0; i < p.q.length; i++) { const q = p.q[i], b = p.b[i]; x += q.vx * b; y += q.vy * b; z += q.vz * b; } return o.set(x, y, z); }
const give = p => { let w = 0; if (p.q) for (let i = 0; i < p.q.length; i++) w += p.q[i].w * p.b[i] * p.b[i]; return w; };
// Brings two points to within l of each other, equally and oppositely
function tie(A, B, l, k = 1) {
  where(A, a1); where(B, a2); const x = a1.x - a2.x, y = a1.y - a2.y, z = a1.z - a2.z, d = Math.sqrt(x * x + y * y + z * z), e = d - l; if (e <= 0 || d < 1e-6) return; const w = give(A) + give(B); if (!w) return; const s = e / w / d * k;
  if (A.q) for (let i = 0; i < A.q.length; i++) { const q = A.q[i], m = s * q.w * A.b[i]; q.x -= x * m; q.y -= y * m; q.z -= z * m; } if (B.q) for (let i = 0; i < B.q.length; i++) { const q = B.q[i], m = s * q.w * B.b[i]; q.x += x * m; q.y += y * m; q.z += z * m; }
}
// Muscles only move one part of a body against another. Take whatever they add to the whole of it back out, both the push and the turn.
const I3 = new THREE.Matrix3();
function balance(l) {
  let m = 0, x = 0, y = 0, z = 0, fx = 0, fy = 0, fz = 0; for (const q of l) { m += q.m; x += q.x * q.m; y += q.y * q.m; z += q.z * q.m; fx += q.ux * q.m; fy += q.uy * q.m; fz += q.uz * q.m; } x /= m; y /= m; z /= m; fx /= m; fy /= m; fz /= m;
  let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0; a1.set(0, 0, 0); for (const q of l) { const rx = q.x - x, ry = q.y - y, rz = q.z - z, vx = q.ux - fx, vy = q.uy - fy, vz = q.uz - fz; a1.x += q.m * (ry * vz - rz * vy); a1.y += q.m * (rz * vx - rx * vz); a1.z += q.m * (rx * vy - ry * vx); a += q.m * (ry * ry + rz * rz); b += q.m * (rx * rx + rz * rz); c += q.m * (rx * rx + ry * ry); d -= q.m * rx * ry; e -= q.m * rx * rz; f -= q.m * ry * rz; }
  a1.applyMatrix3(I3.set(a, d, e, d, b, f, e, f, c).invert()); for (const q of l) { const rx = q.x - x, ry = q.y - y, rz = q.z - z; q.ux -= fx + a1.y * rz - a1.z * ry; q.uy -= fy + a1.z * rx - a1.x * rz; q.uz -= fz + a1.x * ry - a1.y * rx; }
}
// How the whole of it is turning. still() takes that turn out at a given rate: only for somebody with something to push against
function turning(l, o) {
  let m = 0, x = 0, y = 0, z = 0, X = 0, Y = 0, Z = 0; for (const q of l) { m += q.m; x += q.x * q.m; y += q.y * q.m; z += q.z * q.m; X += q.vx * q.m; Y += q.vy * q.m; Z += q.vz * q.m; } x /= m; y /= m; z /= m; X /= m; Y /= m; Z /= m; let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0; o.set(0, 0, 0);
  for (const q of l) { const rx = q.x - x, ry = q.y - y, rz = q.z - z, vx = q.vx - X, vy = q.vy - Y, vz = q.vz - Z; o.x += q.m * (ry * vz - rz * vy); o.y += q.m * (rz * vx - rx * vz); o.z += q.m * (rx * vy - ry * vx); a += q.m * (ry * ry + rz * rz); b += q.m * (rx * rx + rz * rz); c += q.m * (rx * rx + ry * ry); d -= q.m * rx * ry; e -= q.m * rx * rz; f -= q.m * ry * rz; } o.applyMatrix3(I3.set(a, d, e, d, b, f, e, f, c).invert()); o.c = o.c || V(); o.c.set(x, y, z); o.v = o.v || V(); o.v.set(X, Y, Z); return o;
}
const spun = V(); function still(l, k) { const w = turning(l, spun), c = w.c; for (const q of l) { const x = q.x - c.x, y = q.y - c.y, z = q.z - c.z; q.ax -= (w.y * z - w.z * y) * k; q.ay -= (w.z * x - w.x * z) * k; q.az -= (w.x * y - w.y * x) * k; } return w; }
const fresh = () => ({ F: Q(), up: V(0, 1, 0), look: V(0, 0, -1), flat: V(0, 0, -1), side: V(1, 0, 0), yaw: 0, pitch: 0, yaw0: 0, face: V(0, 0, 1), eye: V(), v: V(), ev: V(), spine: V(0, 1, 0), way: V(), g: { L: null, R: null }, sw: null, was: { L: false, R: false }, wind: 0, kick: null, free: 9, loop: null, mag: 0, none: 0, jam: 0, glide: -9, room: 0, rooms: [], hulls: [], idle: 0, near: null, clip: null, lockT: 0, n: V(0, 1, 0) });

const Move = {
  // The way the head looks, out of where it is turned to on its own shoulders
  gaze(z, yaw, pitch) { z.yaw = yaw; z.pitch = clamp(pitch, -1.35, 1.35); const c = Math.cos(z.pitch); z.look.set(-Math.sin(yaw) * c, Math.sin(z.pitch), -Math.cos(yaw) * c).applyQuaternion(z.F); z.flat.set(-Math.sin(yaw), 0, -Math.cos(yaw)).applyQuaternion(z.F); z.up.set(0, 1, 0).applyQuaternion(z.F); z.side.crossVectors(z.flat, z.up); },
  // yaw and pitch that would look along v
  toward(z, v) { a1.copy(v).applyQuaternion(q1.copy(z.F).conjugate()).normalize(); return { yaw: Math.atan2(-a1.x, -a1.z), pitch: Math.asin(clamp(a1.y, -1, 1)) }; },
  tilt(z, to, rate) { a1.crossVectors(z.up, to); const s = a1.length(), g = Math.atan2(s, z.up.dot(to)); if (g < .002) return; if (s < .02) a1.copy(z.side); else a1.divideScalar(s); z.F.premultiply(q1.setFromAxisAngle(a1, Math.min(g, rate * DT * Math.min(1, .25 + g * 1.6)))).normalize(); },
  fixed(d) { const z = d.z; if (z.loop) return true; for (const s of SIDES) if (z.g[s] && z.g[s].k === 'rail') return true; return false; }, // held on to the station, not just to something else that floats
  held(d) { const g = d.z.g; return !!(g.L || g.R || d.z.loop); },
  can(d, r) { const S = this.st, z = d.z; if (r.m === z.room) return true; const h = S.between(r.m, z.room); return !!h && h.k > .9 && Math.abs((h.ax === 'x' ? d.f.c.x : d.f.c.z) - h.mid) < 1.5 && Math.abs((h.ax === 'x' ? d.f.c.z : d.f.c.x) - h.t) < 1.1; }, // the rails of the next module can be reached through an open hatch
  // How far a hold is from where it is wanted. On the move, being too far back or ahead counts for more than being off to one side
  miss(q, P, m) { const x = q.x - P.x, y = q.y - P.y, w = q.z - P.z, l = x * x + y * y + w * w; if (!m) return Math.sqrt(l); const a = x * m.x + y * m.y + w * m.z; return Math.abs(a) + .4 * Math.sqrt(Math.max(0, l - a * a)); },
  // The best place on any rail for a hand: near P and within reach
  hold(d, P, reach, o, m) {
    const S = this.st, z = d.z, c = d.f.c, sx = c.x + d.f.up.x * .2, sy = c.y + d.f.up.y * .2, sz = c.z + d.f.up.z * .2; let b = null, bn = 1e9; for (const r of S.rails) {
      const x = r.c.x - sx, y = r.c.y - sy, w = r.c.z - sz, far = r.l / 2 + reach; if (x * x + y * y + w * w > far * far || !this.can(d, r)) continue; const e = r.d, ts = (sx - r.a.x) * e.x + (sy - r.a.y) * e.y + (sz - r.a.z) * e.z, h2 = reach * reach - ((sx - r.a.x - e.x * ts) * (sx - r.a.x - e.x * ts) + (sy - r.a.y - e.y * ts) * (sy - r.a.y - e.y * ts) + (sz - r.a.z - e.z * ts) * (sz - r.a.z - e.z * ts)); if (h2 <= 0) continue;
      const half = Math.sqrt(h2), t = clamp((P.x - r.a.x) * e.x + (P.y - r.a.y) * e.y + (P.z - r.a.z) * e.z, Math.max(0, ts - half), Math.min(r.l, ts + half)); if (t < 0 || t > r.l || Math.abs(t - ts) > half + .001) continue; a5.set(r.a.x + e.x * t, r.a.y + e.y * t, r.a.z + e.z * t); // as far along it towards P as the arm goes
      const n = this.miss(a5, P, m) + (r === z.last ? -.1 : 0); if (n < bn) { bn = n; b = r; o.copy(a5); } } return b;
  },
  // What a hand would close on: people, crates, lines and rails in front of the eyes, or anything right beside them
  grasp(d, s, seek) {
    const z = d.z, hd = d.p.hd, o = V(), eye = a6.set(hd.x, hd.y, hd.z), c = d.f.c; let best = null, bn = 1e9; const offer = (x, y, w, bias, make, r = REACH) => { const dx = x - eye.x, dy = y - eye.y, dw = w - eye.z, n = Math.hypot(dx, dy, dw) || .01, u = Math.min(n, Math.hypot(x - c.x, y - c.y, w - c.z)); if (u > r) return; const cs = (dx * z.look.x + dy * z.look.y + dw * z.look.z) / n; if (cs < .2 && u > 1) return; const v = u + (1 - cs) * .8 + bias; if (v < bn) { bn = v; best = make; } };
    for (const m of this.dolls) { if (m === d || m.state === 'lost' || m.gone) continue; if (m.f.c.distanceToSquared(c) > 6) continue; if (z.g[other(s)] && z.g[other(s)].d === m && seek) continue; for (const k of this.limp(m) ? ['aL', 'aR', 'sL', 'sR', 'hL', 'hR'] : ['sL', 'sR', 'hL', 'hR', 'aL', 'aR']) { const q = m.p[k]; offer(q.x, q.y, q.z, seek ? -.25 : -.1, () => ({ k: 'doll', d: m, p: joint(q), l: .1 })); } }
    for (const b of this.crates) { const l = a3; if (b.p.distanceToSquared(c) > 9) continue; b.local(eye, l); l.set(clamp(l.x, -b.h.x, b.h.x), clamp(l.y, -b.h.y, b.h.y), clamp(l.z, -b.h.z, b.h.z)); const w = b.world(l, V()), at = l.clone(); offer(w.x, w.y, w.z, 0, () => ({ k: 'crate', o: b, p: b.point(at), l: .06 })); }
    for (const L of this.lines) if (L.on && L.d !== d) for (let i = 1; i < L.n.length; i++) { const q = L.n[i]; offer(q.x, q.y, q.z, .05, () => ({ k: 'line', line: L, i, l: (L.n.length - i) * L.seg + .3 }), 1.2); }
    if (seek !== 2) { const P = a2.copy(eye).addScaledVector(z.look, .55).addScaledVector(z.side, sgn(s) * .2).clone(), r = this.hold(d, P, REACH + .1, o) || this.hold(d, eye, REACH + .1, o); if (r) this.apart(d, s, r, o); if (r) offer(o.x, o.y, o.z, 0, () => ({ k: 'rail', r, p: spot(o.x, o.y, o.z), l: .02 }), REACH + .15); }
    return best && best();
  },
  // Two hands never close on the same spot: the second goes a little way along
  apart(d, s, r, o) { const g = d.z.g[other(s)]; if (!g || g.r !== r) return; const e = r.d, t = (o.x - r.a.x) * e.x + (o.y - r.a.y) * e.y + (o.z - r.a.z) * e.z, u = (g.p.x - r.a.x) * e.x + (g.p.y - r.a.y) * e.y + (g.p.z - r.a.z) * e.z; if (Math.abs(t - u) > .34) return; let k = d.z.side.x * e.x + d.z.side.y * e.y + d.z.side.z * e.z; k = (Math.abs(k) > .25 ? k : d.z.look.x * e.x + d.z.look.y * e.y + d.z.look.z * e.z) < 0 ? -1 : 1; let v = u + k * (Math.abs(k) && s === 'R' ? 1 : -1) * .36; if (v < 0 || v > r.l) v = 2 * u - v; v = clamp(v, 0, r.l); o.set(r.a.x + e.x * v, r.a.y + e.y * v, r.a.z + e.z * v); },
  railOnly(d, s) { const z = d.z, h = d.p.hd, o = V(), P = a2.set(h.x, h.y, h.z).addScaledVector(z.look, .5).addScaledVector(z.side, sgn(s) * .2).clone(), r = this.hold(d, P, REACH + .1, o); if (r) this.apart(d, s, r, o); return r && { k: 'rail', r, p: spot(o.x, o.y, o.z), l: .02 }; }, // for somebody who means to get along, and to leave whoever is beside them alone
  take(d, s, g) { const z = d.z, q = d.p['a' + s]; where(g.k === 'line' ? joint(g.line.n[g.i]) : g.p, a1); g.d0 = Math.hypot(q.x - a1.x, q.y - a1.y, q.z - a1.z); if (g.k !== 'line') g.now = Math.max(g.l, g.d0); else { g.now = Math.max(1, a1.distanceTo(g.line.d.f.c)); g.l = 1.1; } g.t = 0; if (!this.held(d)) { z.eye.set(d.p.hd.x, d.p.hd.y, d.p.hd.z); z.v.copy(d.f.v); z.ev.copy(d.f.v); } z.g[s] = g; if (g.r) z.last = g.r; if (!g.auto) this.emit(g.k === 'doll' ? 'take' : g.k === 'line' ? 'line' : 'hold', q, clamp(d.f.v.length() / 2, .15, 1), { m: z.room }); },
  drop(d, s) { d.z.g[s] = null; },
  unhold(d) { const z = d.z; for (const s of SIDES) if (z.g[s] && z.g[s].k === 'rail') z.g[s] = null; z.sw = null; if (z.loop) { z.loop.by = null; z.loop = null; } }, // lets go of the station, and of nothing else
  letAll(d) { const z = d.z; z.g.L = z.g.R = z.sw = null; if (z.loop) { z.loop.by = null; z.loop = null; } },

  // One step of somebody who is awake: what the hands and the stick do, then the muscles
  move(d, i) {
    const z = d.z, f = d.f, hd = d.p.hd; let yaw = i.yaw === undefined ? z.yaw : i.yaw, pitch = i.pitch === undefined ? z.pitch : i.pitch; const fast = this.held(d);
    // Floating, only the head turns: it goes as far as a neck and shoulders let it, either way from the body
    a1.copy(f.right).multiplyScalar(z.face.x).addScaledVector(f.up, z.face.y).addScaledVector(f.fwd, z.face.z); a2.copy(a1).applyQuaternion(q1.copy(z.F).conjugate()); if (!fast) { if (Math.hypot(a2.x, a2.z) > .4) { let e = Math.atan2(-a2.x, -a2.z) - z.yaw0; e = Math.atan2(Math.sin(e), Math.cos(e)); z.yaw0 += clamp(e, -1.6 * DT, 1.6 * DT); } let e = yaw - z.yaw0; e = Math.atan2(Math.sin(e), Math.cos(e)); if (Math.abs(e) > 1.75) yaw = z.yaw0 + clamp(e, -1.75, 1.75); }
    this.gaze(z, yaw, pitch); if (fast) { z.yaw0 = yaw; z.face.set(z.look.dot(f.right), z.look.dot(f.up), z.look.dot(f.fwd)); }
    this.grips(d, i); this.gait(d, i); this.shove(d, i); const on = this.fixed(d), any = this.held(d); z.free = any ? 0 : z.free + DT;
    if (on) this.cling(d, i); else if (any) { d.orient(a1.copy(z.flat).multiplyScalar(.6).addScaledVector(z.up, .8).normalize().clone(), null, 14, 7); } else this.twist(d);
    this.limbs(d, i);
  },
  grips(d, i) {
    const z = d.z, want = !!(i.L || i.R || z.lever), lock = this.t < z.lockT; for (const s of SIDES) { const g = z.g[s], w = !!i[s], hit = w && !z.was[s]; z.was[s] = w;
      if (g) { g.t += DT; if (g.lev) continue; if (g.k === 'rail') { if (!want || lock) this.drop(d, s); else if (w) { if (hit && g.auto && !z.sw) { const n = this.grasp(d, s, 2); if (n) { this.drop(d, s); this.take(d, s, n); } else g.auto = false; } } else if (z.mag < .1 && z.idle > .5 && !z.sw && z.g[other(s)] && z.g[other(s)].k === 'rail') this.drop(d, s); } else if (!w || g.k === 'doll' && (g.d.state === 'lost' || g.d.gone) || g.k === 'line' && !g.line.on) this.drop(d, s); }
      else if (w && !lock && !i.use && !(z.sw && z.sw.s === s)) { const n = i.rail ? this.railOnly(d, s) : this.grasp(d, s, hit ? 1 : 0); if (n) this.take(d, s, n); } }
    if (z.sw && (!want || lock)) z.sw = null;
  },
  // Hand over hand. One hand holds while the other swings on to the next place, by turns. With one hand full, the other lets go for a moment and catches hold further on.
  gait(d, i) {
    const z = d.z, G = z.g, x = i.x || 0, y = i.y || 0, mag = Math.min(1, Math.hypot(x, y)); z.mag = mag; z.idle = mag > .1 ? 0 : z.idle + DT; const m = z.way; if (mag > .1) { m.copy(z.look).multiplyScalar(y).addScaledVector(z.side, x).normalize(); // heading into a wall slides along it, so that a doorway can be entered from any side
      for (let n = 0; n < 2; n++) { const E = z.eye; if (this.st.hit(E.x + m.x * .4, E.y + m.y * .4, E.z + m.z * .4, .28, z.rooms, z.hulls, a3) <= 0) break; const k = m.dot(a3); if (k >= 0) break; a3.multiplyScalar(-k).add(m); if (a3.lengthSq() < .008) break; m.copy(a3).normalize(); } } if (z.loop) return;
    const w = z.sw; if (w) { w.t += DT / w.T; if (w.t >= 1) { z.sw = null; this.take(d, w.s, { k: 'rail', r: w.r, p: spot(w.to.x, w.to.y, w.to.z), l: .02, auto: !i[w.s] }); this.emit('rung', w.to, .25 + .3 * mag, { m: w.r.m }); } return; }
    if (mag < .15) return; const own = SIDES.filter(s => !G[s] || G[s].k === 'rail'), rails = own.filter(s => G[s]); if (!rails.length) return;
    // where each hand would like to be: ahead of the head on its own side. The one furthest from its place moves, if there is a better place for it
    let s = null, bn = own.length > 1 ? .3 : .36, to = V(), rail = null, near = 9; for (const k of own) { if (own.length > 1 && rails.length < 2 && G[k]) continue; const P = a4.copy(z.eye).addScaledVector(m, own.length > 1 ? .5 : .4).addScaledVector(z.side, sgn(k) * .13).addScaledVector(z.n, -.2), off = G[k] ? this.miss(G[k].p, P, m) : 9; near = Math.min(near, off); if (off < bn) continue; const at = V(), r = this.hold(d, P, 1.22, at, m); if (!r || this.miss(at, P, m) > off - .13 || G[k] && at.distanceTo(G[k].p) < .12) continue; bn = off; s = k; to = at; rail = r; }
    if (!s) { // inside, with nothing further on within reach, the last pull sends them gliding: every wall in there is something to catch
      z.none = near > .55 && mag > .6 && z.room >= 0 ? z.none + DT : 0; const clear = (c, u) => this.st.hit(c.x + m.x * u, c.y + m.y * u, c.z + m.z * u, .3, z.rooms, z.hulls, a3) <= 0, h = d.p.hd; if (z.none > .2 && clear(h, .15) && clear(h, .5) && clear(h, .9) && clear(d.f.c, .4) && clear(d.f.c, .8)) { z.none = 0; z.kick = { t: 0, T: .17, v: V().copy(m).multiplyScalar(1.25), a: V(), off: null }; z.glide = this.t; } return;
    } z.none = 0;
    const q = d.p['a' + s]; G[s] = null; z.sw = { s, r: rail, to, from: V(q.x, q.y, q.z), t: 0, T: STRIDE / (.55 + .45 * mag) }; z.last = rail;
  },
  // Pushing off: the longer it is wound up the harder, along the look. Only off something: what is held, or a wall or a rail within reach of the feet
  shove(d, i) {
    const z = d.z, k = z.kick; if (k) { if (k.t >= k.T) { z.kick = null; z.lockT = this.t + .3; this.unhold(d); return; } k.t += DT; if (k.t > k.T * .55) this.unhold(d); return; } /* the hands let go first, and the legs finish it */
    if (i.push) { const s = this.footing(d); if (s || z.wind) z.wind = Math.min(1, z.wind + DT / CHARGE); } else if (z.wind) { const s = this.footing(d), w = z.wind; z.wind = 0; if (!s) return; const v = LEAP[0] + (LEAP[1] - LEAP[0]) * w, o = a2.copy(z.look), n = s.n; if (n) { const e = o.dot(n); if (e < .12) o.addScaledVector(n, .12 - e).normalize(); } const to = V().copy(o).multiplyScalar(v); if (s.pass) { to.add(d.f.v); if (to.length() > LEAP[1] + .2) to.setLength(LEAP[1] + .2); } z.kick = { t: 0, T: .17, v: to, a: V(), off: s.o || null, pass: s.pass }; if (s.o) for (const k of SIDES) if (z.g[k] && (z.g[k].o || z.g[k].d) === s.o) this.drop(d, k); z.face.set(z.look.dot(d.f.right), z.look.dot(d.f.up), z.look.dot(d.f.fwd)); this.emit('kick', d.p.fL, w, { m: z.room }); }
  },
  // What there is to push against
  footing(d) {
    const z = d.z, S = this.st, g = z.g; if (z.loop) return { n: null }; for (const s of SIDES) if (g[s] && g[s].k === 'rail') return { n: g[s].r.n }; for (const s of SIDES) if (g[s] && (g[s].k === 'crate' || g[s].k === 'doll')) return { n: null, o: g[s].o || g[s].d };
    for (const p of [d.p.fL, d.p.fR, d.p.hL, d.p.aL, d.p.aR]) for (const r of [.3, .55]) if (S.hit(p.x, p.y, p.z, r, z.rooms, z.hulls, a3) > 0) return { n: a3.clone(), pass: true }; const c = d.f.c, o = V(), r = this.hold(d, c, .9, o); if (r) return { n: r.n, pass: true }; for (const b of this.crates) if (b.p.distanceTo(c) < 1.4) return { n: null, o: b, pass: true }; return null;
  },
  // Held on: the body is carried along with the hands, near the rail and lying along it, and swings and settles there
  cling(d, i) {
    const z = d.z, f = d.f, S = this.st, G = z.g, E = z.eye, ex = E.x, ey = E.y, ez = E.z; let cnt = 0; const at = a3.set(0, 0, 0), n = a4.set(0, 0, 0), up = V(); let st = 0, one = null; const two = G.L && G.R && G.L.k === 'rail' && G.R.k === 'rail' && G.L.r.n.dot(G.R.r.n) < -.3; // a hand on either side of a doorway: the one that took hold last leads
    for (const s of SIDES) { const g = G[s]; if (!g || g.k !== 'rail' || two && g.r !== z.last) continue; S.on(g.r, E, a1); const lx = a1.x - g.p.x, ly = a1.y - g.p.y, lz = a1.z - g.p.z, l = Math.hypot(lx, ly, lz), k = l > .42 ? .42 / l : 1; at.x += g.p.x + lx * k; at.y += g.p.y + ly * k; at.z += g.p.z + lz * k; S.out(g.r, g.p, a1); n.add(a1); up.add(g.r.kind === 'hoop' ? a1 : g.r.up); st += g.r.st; cnt++; one = g; }
    if (z.loop) { const o = z.loop, lean = a1.copy(z.side).multiplyScalar((i.x || 0) * .3).addScaledVector(z.flat, (i.y || 0) * .3), tall = d.S * .72; if (i.use || z.mag < .1) lean.multiplyScalar(0); at.copy(o.p).addScaledVector(o.up, tall + .3 * d.S).add(lean); const sp = a2.copy(o.up).addScaledVector(lean, .5).normalize().clone(), look = V().copy(z.flat).addScaledVector(o.up, -z.flat.dot(o.up)); if (look.lengthSq() < .1 || look.dot(o.fwd) < -.2) look.copy(o.fwd); this.pull(d, at, null, 40, 11); d.orient(sp, look.normalize(), 40, 10); this.tilt(z, o.up, 1.2); E.set(d.p.hd.x, d.p.hd.y, d.p.hd.z); z.n.copy(o.up); return; }
    n.normalize(); st /= cnt; if (n.lengthSq() < .5) S.out(one.r, one.p, n); z.n.lerp(n, .12).normalize(); up.normalize(); if (up.lengthSq() < .5) up.copy(one.r.up); this.tilt(z, up, 1.4);
    const both = SIDES.every(s => !G[s] || G[s].k === 'rail'), go = a5.copy(z.way).multiplyScalar(z.mag > .1 ? SPEED * (both ? 1 : .55) * z.mag : 0), inn = z.room >= 0; let thru = null; for (const h of S.hatches) if (z.mag > .1 && h.k > .9 && Math.abs(((h.ax === 'x' ? E.x : E.z) - h.mid) * Math.sign(h.ax === 'x' ? z.way.x : z.way.z) + .55) < 1.3 && Math.abs((h.ax === 'x' ? E.z : E.x) - h.t) < 1.5 && Math.abs(h.ax === 'x' ? z.way.x : z.way.z) > .5) thru = h;
    if (thru) { const X = thru.ax === 'x', t = (X ? E.z : E.x) - thru.t, e = Math.abs(t) > .12 ? clamp(t - .12 * Math.sign(t), -.3, .3) * .1 : 0; if (X) E.z -= e; else E.x -= e; if (Math.abs(E.y) > .2) E.y -= clamp(E.y - .2 * Math.sign(E.y), -.3, .3) * .1; } /* lines up with a hatchway on the way through it */
    const m = V().copy(go); if (m.lengthSq() > .001) m.normalize(); z.v.lerp(go, .12); E.addScaledVector(z.v, DT); // where the head means to be: it goes with the stick, as far from a rail as an arm allows, and settles beside it
    if (!thru) { const e = st - a1.copy(E).sub(at.divideScalar(cnt)).dot(z.n); E.addScaledVector(z.n, e * (inn && z.mag > .1 ? .012 : .06)); } else at.divideScalar(cnt);
    { let c = null, bn = 9; const o = a2; for (const r of S.rails) { const x = r.c.x - E.x, y = r.c.y - E.y, w = r.c.z - E.z, f = r.l / 2 + 1.2; if (x * x + y * y + w * w > f * f || !this.can(d, r)) continue; S.on(r, E, a1); const l = a1.distanceTo(E); if (l < bn) { bn = l; o.copy(a1); c = r; } } const max = thru ? 1.05 : z.mag > .15 ? .72 : .6; if (c && bn > max) E.lerp(o, (bn - max) / bn * .3); }
    { const u = S.hit(E.x, E.y, E.z, .3, z.rooms, z.hulls, a2); if (u > 0) E.addScaledVector(a2, Math.min(u, .06)); }
    { const x = E.x - d.p.hd.x, y = E.y - d.p.hd.y, w = E.z - d.p.hd.z, l = Math.hypot(x, y, w); const max = thru ? .75 : .42; if (l > max) { const k = (l - max) / l * .5; E.x -= x * k; E.y -= y * k; E.z -= w * k; } } // and never gets away from the head it belongs to
    { const x = (E.x - ex) / DT, y = (E.y - ey) / DT, w = (E.z - ez) / DT, l = Math.hypot(x, y, w), k = l > 1.9 ? 1.9 / l : 1, e = z.ev; e.x += (x * k - e.x) * .2; e.y += (y * k - e.y) * .2; e.z += (w * k - e.z) * .2; } // how fast it is really getting on
    // the body lies along the wall it holds, head first the way it is going; at rest inside, with room for it, it comes upright
    const h = V().copy(z.mag > .2 ? m.lengthSq() > .5 && m.dot(z.flat) > -.25 ? m : z.flat : z.flat); if (thru) { const X = thru.ax === 'x', g = X ? f.up.x : f.up.z, k = Math.sign(X ? z.way.x : z.way.z) * (g * (X ? z.way.x : z.way.z) < -.35 && Math.abs((X ? f.c.x : f.c.z) - thru.mid) < 1 ? -1 : 1); h.set(X ? k : 0, 0, X ? 0 : k); } else h.addScaledVector(z.n, -h.dot(z.n)); /* head first through a hatch, or feet first for somebody already in it that way round */ if (h.lengthSq() > .12) z.spine.lerp(h.normalize(), thru ? .11 : .07).normalize(); const room = inn ? clamp((E.y + .75) / .7, 0, 1) * clamp(z.idle * 1.5 - .6, 0, 1) : 0, sp = V().copy(z.spine).multiplyScalar(1 - .45 * room).addScaledVector(inn ? z.up : z.n, inn ? .16 + .7 * room : .1).normalize();
    const fw = inn ? V().copy(z.n).multiplyScalar(-.35).addScaledVector(z.up, -1 + room).addScaledVector(z.flat, room * 1.4) : V().copy(z.n).multiplyScalar(-1); if (z.kick || z.wind) { sp.lerp(z.look, .5 * (z.wind || 1)).normalize(); } fw.addScaledVector(sp, -fw.dot(sp)); d.orient(sp, fw.lengthSq() > .05 ? fw.normalize() : null, 52, 12);
    const tuck = z.wind * .22; at.copy(E).addScaledVector(sp, -.62 * d.S).addScaledVector(z.look, -tuck); for (const s of SIDES) { const g = G[s]; if (!g || g.k !== 'rail') continue; const x = at.x + sp.x * .24 - g.p.x, y = at.y + sp.y * .24 - g.p.y, w = at.z + sp.z * .24 - g.p.z, l = Math.hypot(x, y, w); if (l > .7) { const k = (l - .7) / l; at.x -= x * k; at.y -= y * k; at.z -= w * k; } } // no further than the arms go
    if (z.mag > .3 && E.distanceTo(a1.set(d.p.hd.x, d.p.hd.y, d.p.hd.z)) > .33) z.jam += DT; else z.jam = Math.max(0, z.jam - DT * 2); if (z.jam > .8) { at.copy(f.c).addScaledVector(z.n, .55).addScaledVector(z.way, -.12); if (z.jam > 1.35) z.jam = 0; } // caught on an edge: ease off it, and try again
    if (!z.kick) this.pull(d, at, z.ev, 34, 8.4);
  },
  // The arms' pull on the whole body towards a place, as strong as arms are
  pull(d, to, v, kp, kd) { const f = d.f, x = kp * (to.x - f.c.x) + kd * ((v ? v.x : 0) - f.v.x), y = kp * (to.y - f.c.y) + kd * ((v ? v.y : 0) - f.v.y), w = kp * (to.z - f.c.z) + kd * ((v ? v.z : 0) - f.v.z), l = Math.hypot(x, y, w), k = l > PULL ? PULL / l : 1; for (const q of d.all) { q.ax += x * k; q.ay += y * k; q.az += w * k; } },
  // Nothing to hold: a slow twist from the hips brings the body round after the head, as a falling cat does it, without any speed or spin to show for it
  twist(d) {
    const z = d.z, f = d.f; a1.copy(f.right).multiplyScalar(z.face.x).addScaledVector(f.up, z.face.y).addScaledVector(f.fwd, z.face.z); a2.crossVectors(a1, z.look); const s = a2.length(), g = Math.atan2(s, a1.dot(z.look)); if (g < .8 || s < .05) return; a2.divideScalar(s); const w = .28 * DT, c = Math.cos(w), n = Math.sin(w); let m = 0, x = 0, y = 0, k = 0, vx = 0, vy = 0, vz = 0; for (const q of d.all) { m += q.m; x += q.x * q.m; y += q.y * q.m; k += q.z * q.m; vx += q.vx * q.m; vy += q.vy * q.m; vz += q.vz * q.m; } x /= m; y /= m; k /= m; vx /= m; vy /= m; vz /= m;
    const turn = (X, Y, Z, o) => { const e = (a2.x * X + a2.y * Y + a2.z * Z) * (1 - c); return o.set(X * c + (a2.y * Z - a2.z * Y) * n + a2.x * e, Y * c + (a2.z * X - a2.x * Z) * n + a2.y * e, Z * c + (a2.x * Y - a2.y * X) * n + a2.z * e); }; for (const q of d.all) { turn(q.x - x, q.y - y, q.z - k, a3); q.x = x + a3.x; q.y = y + a3.y; q.z = k + a3.z; turn(q.vx - vx, q.vy - vy, q.vz - vz, a3); q.vx = vx + a3.x; q.vy = vy + a3.y; q.vz = vz + a3.z; }
  },
  // Arms and legs. These only ever move against the body, so balance() can take out what they add to it
  limbs(d, i) {
    const z = d.z, hd = d.p.hd, w = z.sw; for (const s of SIDES) { const g = z.g[s], k = sgn(s);
      if (w && w.s === s) { const u = w.t, e = u * u * (3 - 2 * u); a1.copy(w.from).lerp(w.to, e).addScaledVector(w.r.n, Math.sin(Math.PI * u) * .13); d.reach('arm', k, a6.copy(a1), 1.6, true); }
      else if (g) { where(g.k === 'line' ? joint(g.line.n[g.i]) : g.p, a6); d.reach('arm', k, a6, g.now > g.l + .1 ? 1.2 : .25, true); } // once it has hold, the arm only bends as it should: the pull is in cling()
      else if (i.use && z.busy) d.reach('arm', k, a6.copy(z.busy).addScaledVector(z.side, k * .16), 1.2, true);
      else { const out = i[s] ? .66 : .5; a6.set(hd.x, hd.y, hd.z).addScaledVector(z.look, out).addScaledVector(z.side, k * (i[s] ? .16 : .27)).addScaledVector(z.up, i[s] ? -.16 : -.34 + .03 * Math.sin(this.t * 1.7 + k)); d.reach('arm', k, a6, .6); } }
    const c = z.wind, t = this.t + d.seed; if (z.loop) return; for (const k of [-1, 1]) d.feet(k, k * .13, -.7 + .38 * c + (z.kick ? -.05 : 0), z.kick ? -.02 : .04 + .3 * c + .05 * Math.sin(t * 1.3 + k * 1.4) + (z.mag > .2 ? .06 * Math.sin(t * 5 + k * 1.57) : 0), z.kick ? 2 : .5);
  },
  // Everyone and everything held together hand to hand
  group(d) {
    const l = [d]; for (let i = 0; i < l.length; i++) { const m = l[i], z = m.z; if (z) for (const s of SIDES) { const g = z.g[s]; if (g && g.k === 'doll' && !l.includes(g.d)) l.push(g.d); if (g && g.k === 'crate' && !l.includes(g.o)) l.push(g.o); } for (const o of this.dolls) if (o.z && !l.includes(o) && (o.z.g.L && (o.z.g.L.d === m || o.z.g.L.o === m) || o.z.g.R && (o.z.g.R.d === m || o.z.g.R.o === m))) l.push(o); } return l;
  }
};
globalThis.Space = Object.assign(Space, { Move, joint, chest, spot, where, speed, give, tie, balance, turning, still, fresh, SIDES, REACH, SPEED, LEAP, CHARGE });
void H; void UP; void OUT; void DOOR; void speed;
})();
