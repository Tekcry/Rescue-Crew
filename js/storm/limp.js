// What a body does when nobody is holding it up. The joints only bend the way joints bend, they drag a little, and the rest is weight:
// knees go, the hips stop folding at about a right angle, the body rolls off its own legs and lies flat, with the head lolling.
(function () {
const { clamp } = Rescue, V = () => new THREE.Vector3(), up = V(), rt = V(), fw = V(), u = V(), t = V(), s = V(), g = V(), to = V(), ax = V(), fc = V(), fp = V(), low = V();
const SOFT = .85, put = (q, x, y, z) => { q.x += x; q.y += y; q.z += z; q.px += x * SOFT; q.py += y * SOFT; q.pz += z * SOFT; }; // put right without being thrown
// Turns the far bone about a joint and the near bone the other way, by equal and opposite turning forces, so nothing is pushed out of nowhere
function bend(j, p, c, ang) {
  const cx = c.x - j.x, cy = c.y - j.y, cz = c.z - j.z, ux = p.x - j.x, uy = p.y - j.y, uz = p.z - j.z; fc.set(ax.y * cz - ax.z * cy, ax.z * cx - ax.x * cz, ax.x * cy - ax.y * cx); fp.set(ax.y * uz - ax.z * uy, ax.z * ux - ax.x * uz, ax.x * uy - ax.y * ux);
  const a = fc.lengthSq(), b = fp.lengthSq(); if (a < 1e-5 || b < 1e-5) return; fc.divideScalar(a); fp.divideScalar(-b); const w = c.w / a + p.w / b + j.w * (1 / a + 1 / b + 2 / Math.sqrt(a * b)) * .5; if (!w) return; const J = ang / w;
  put(c, fc.x * c.w * J, fc.y * c.w * J, fc.z * c.w * J); put(p, fp.x * p.w * J, fp.y * p.w * J, fp.z * p.w * J); put(j, -(fc.x + fp.x) * j.w * J, -(fc.y + fp.y) * j.w * J, -(fc.z + fp.z) * j.w * J);
}
function turn(j, p, c, from, k) { ax.crossVectors(from, to); const n = ax.length(); if (n < 1e-4) return; ax.divideScalar(n); bend(j, p, c, Math.min(.05, Math.atan2(n, from.dot(to)) * k)); }
const line = (o, a, b) => o.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
// fold: how far the hips may bend. Over a shoulder they bend right round; on the floor a body lies out. hang: held up by somebody, so there is next to no tone left in the legs and they swing.
function joints(d, fold = 1.15, hang) {
  const p = d.p, n0 = d.gone0 = (d.gone0 || 0) + 1, go = n0 < 300 && fold < 2, tone = hang ? .0002 : go ? .12 : .02, w1 = (d.seed * 1.7) % 1, w2 = (d.seed * 2.9) % 1; // the legs give way first, one before the other
  up.set(p.sL.x + p.sR.x - p.hL.x - p.hR.x, p.sL.y + p.sR.y - p.hL.y - p.hR.y, p.sL.z + p.sR.z - p.hL.z - p.hR.z).normalize(); rt.set(p.sR.x - p.sL.x, p.sR.y - p.sL.y, p.sR.z - p.sL.z); rt.addScaledVector(up, -rt.dot(up)).normalize(); fw.crossVectors(up, rt); if (d.dog) return;
  for (const [q, k] of [[-1, 'L'], [1, 'R']]) {
    const S = p['s' + k], Hp = p['h' + k], K = p['k' + k], Ft = p['f' + k], E = p['e' + k];
    line(t, Hp, K); { const x = q * t.dot(rt), a = Math.atan2(t.dot(fw), -t.dot(up)), b = Math.asin(clamp(x, -1, 1)), a1 = clamp(a, -.22, fold), b1 = clamp(b, -.12, .55), out = a1 !== a || b1 !== b, a2 = out ? a1 : go ? .75 : .06 + .4 * (q > 0 ? w1 : w2), b2 = out ? b1 : .1, c = Math.cos(b2); to.copy(fw).multiplyScalar(Math.sin(a2) * c).addScaledVector(up, -Math.cos(a2) * c).addScaledVector(rt, q * Math.sin(b2)); turn(Hp, S, K, t, out ? .3 : tone); }
    line(t, Hp, K); line(s, K, Ft); g.crossVectors(rt, t).normalize(); { const f = Math.atan2(-s.dot(g), s.dot(t)), f1 = f < -1.9 ? 2.3 : clamp(f, .03, 2.3), side = s.dot(low.crossVectors(t, g)), out = f1 !== f || Math.abs(side) > .12, f2 = out ? f1 : go ? 1.3 + .5 * (q > 0 ? w1 : w2) : .12 + .75 * (q > 0 ? w1 : w2); to.copy(t).multiplyScalar(Math.cos(f2)).addScaledVector(g, -Math.sin(f2)); turn(K, Hp, Ft, s, out ? .3 : tone); }
    line(t, S, E); { const y = q * t.dot(rt), z = t.dot(fw), y1 = clamp(y, -.3, 1), z1 = clamp(z, -.55, 1); if (y1 !== y || z1 !== z) { to.copy(t).addScaledVector(rt, q * (y1 - y)).addScaledVector(fw, z1 - z).normalize(); turn(S, Hp, E, t, .3); } }
    { const A = p['a' + k], B = p['s' + k], cx = (p.hL.x + p.hR.x + p.sL.x + p.sR.x) / 4, cy = (p.hL.y + p.hR.y + p.sL.y + p.sR.y) / 4, cz = (p.hL.z + p.hR.z + p.sL.z + p.sR.z) / 4; void B; const x = A.x - cx, y = A.y - cy, z = A.z - cz, h = clamp(x * up.x + y * up.y + z * up.z, -.25 * d.S, .25 * d.S), dx = x - up.x * h, dy = y - up.y * h, dz = z - up.z * h, n = Math.sqrt(dx * dx + dy * dy + dz * dz), r = .19 * d.S; if (n < r && n > .01) { const m = Math.min(.01, r - n) / n; put(A, dx * m, dy * m, dz * m); } } // hands rest against the body, not in it
  }
  line(t, p.nk, p.hd); const c = t.dot(up); if (c < .82) { to.copy(t).addScaledVector(up, -c).normalize().multiplyScalar(.57).addScaledVector(up, .82).normalize(); u.copy(t); const l = Math.hypot(p.hd.x - p.nk.x, p.hd.y - p.nk.y, p.hd.z - p.nk.z), e = .35 * l; put(p.hd, (to.x - u.x) * e, (to.y - u.y) * e, (to.z - u.z) * e); }
}
// A loose neck: the head is not braced to the shoulders any more
const loose = d => d.links.filter((l, i) => i < 11 || i > 12);
Object.assign(Rescue, { joints, loose });
})();

// ===== Falls and the limp body (falls-rc1). Everything below is new; nothing above is changed. It hooks the sim from here, so sim.js and ships.js are untouched (the list of what is wrapped is at install() and in handover/cloud/falls/REPORT.md) =====
// 1. WHAT HITS, STOPS. A part of a body that meets something solid loses the speed it had into it there and then (the sim used to ease it back out over several steps, so boots and heads went 15 to 25 cm into a deck).
// 2. A LIMP BODY (dead, knocked down, out cold) has the friction of cloth on what it lies on, not a drag: it stays on a level deck, slides on a deck that heels far enough, and runs away down a wet pitched roof and off its edge.
// 3. ITS PARTS ARE SOLID TO EACH OTHER: arms and legs stay out of the trunk and the head, and out of each other; an elbow does not fold backwards.
// 4. FALLING AWAKE, arms and legs work at it. Falling limp, nothing does.
// 5. INTO A WALL in the air: winded, grip gone, limp for a moment. The fall that follows does the damage (comeDown, as before).
// 6. DEAD ON THE HOOK they stay on it and hang limp, until they are laid on something with the wire slack.
// 7. DEAD IN THE WATER they float low, face down, and go with the waves.
// Lockstep: fixed step, no random numbers, nothing read from the clock or the picture.
(function () {
const _ = Rescue._, { Doll, solve, stick, G, H } = _, { Sim, DT, clamp } = Rescue, V = () => new THREE.Vector3();
const up = V(), rt = V(), fw = V(), n = V(), t1 = V(), t2 = V(), t3 = V(), u1 = V(), c1 = V(), c2 = V();
const SOFT = .85, put = (q, x, y, z) => { if (!q.w) return; q.x += x; q.y += y; q.z += z; q.px += x * SOFT; q.py += y * SOFT; q.pz += z * SOFT; };
const MOST = .012; // the furthest one pass moves a part out of another: firm, and never a throw
const limp = d => d.down > 0 || d.mode === 'dead' || !!d.corpse || d.warm === 0 && !d.own || !!d.out; // nobody is holding this body up from inside
// ---- the body against itself ----
const ARM = [['sL', 'eL'], ['eL', 'aL'], ['sR', 'eR'], ['eR', 'aR']], LEG = [['hL', 'kL'], ['kL', 'fL'], ['hR', 'kR'], ['kR', 'fR']], PAIRS = [];
for (const a of ARM) for (const b of LEG) PAIRS.push([a, b, .05, .07]); PAIRS.push([ARM[1], ARM[3], .05, .05], [ARM[1], ARM[2], .05, .05], [ARM[3], ARM[0], .05, .05], [LEG[1], LEG[3], .065, .065], [LEG[1], LEG[2], .065, .075], [LEG[3], LEG[0], .065, .075]);
// two limbs as rods with a thickness: the nearest points of the two are pushed apart, each end by its share
function rods(a, b, c, d, R) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = d.x - c.x, vy = d.y - c.y, vz = d.z - c.z, wx = a.x - c.x, wy = a.y - c.y, wz = a.z - c.z, A = ux * ux + uy * uy + uz * uz, B = ux * vx + uy * vy + uz * vz, C = vx * vx + vy * vy + vz * vz, D = ux * wx + uy * wy + uz * wz, E = vx * wx + vy * wy + vz * wz, den = A * C - B * B;
  let s = den > 1e-9 ? clamp((B * E - C * D) / den, 0, 1) : .5, t = C > 1e-9 ? clamp((B * s + E) / C, 0, 1) : .5; s = A > 1e-9 ? clamp((B * t - D) / A, 0, 1) : .5;
  const x = wx + ux * s - vx * t, y = wy + uy * s - vy * t, z = wz + uz * s - vz * t, l2 = x * x + y * y + z * z; if (l2 >= R * R || l2 < 1e-8) return; const l = Math.sqrt(l2), w = a.w * (1 - s) * (1 - s) + b.w * s * s + c.w * (1 - t) * (1 - t) + d.w * t * t; if (!w) return; const k = Math.min(MOST, R - l) / l / w;
  put(a, x * k * a.w * (1 - s), y * k * a.w * (1 - s), z * k * a.w * (1 - s)); put(b, x * k * b.w * s, y * k * b.w * s, z * k * b.w * s); put(c, -x * k * c.w * (1 - t), -y * k * c.w * (1 - t), -z * k * c.w * (1 - t)); put(d, -x * k * d.w * t, -y * k * d.w * t, -z * k * d.w * t);
}
// a point of a limb against the trunk, which is a slab between the shoulders and the hips: it is put out of it by the front or the back, whichever it is nearer
function slab(d, q, r, S) {
  const p = d.p, ox = (p.hL.x + p.hR.x) / 2, oy = (p.hL.y + p.hR.y) / 2, oz = (p.hL.z + p.hR.z) / 2, x = q.x - ox, y = q.y - oy, z = q.z - oz, h = x * up.x + y * up.y + z * up.z, tall = d.D.sh[1] * S; if (h < -.06 * S || h > tall + .04 * S) return;
  const f = clamp(h / tall, 0, 1), half = (d.D.hp[0] + (d.D.sh[0] - d.D.hp[0]) * f) * S + .02 * S, side = x * rt.x + y * rt.y + z * rt.z; if (Math.abs(side) > half) return; const out = x * fw.x + y * fw.y + z * fw.z, T = .12 * S + r, e = T - Math.abs(out); if (e <= 0) return;
  const sg = out < 0 ? -1 : 1, m = Math.min(MOST, e), a = (side / half + 1) / 2, wq = q.w, wt = (p.sL.w * (1 - a) + p.sR.w * a) * f + (p.hL.w * (1 - a) + p.hR.w * a) * (1 - f), W = wq + wt; if (!W) return; const k = sg * m / W;
  put(q, fw.x * k * wq, fw.y * k * wq, fw.z * k * wq); const g = -k * wt; for (const [c, b] of [[p.sL, (1 - a) * f], [p.sR, a * f], [p.hL, (1 - a) * (1 - f)], [p.hR, a * (1 - f)]]) if (b > 0 && c.w) put(c, fw.x * g * b, fw.y * g * b, fw.z * g * b);
}
function ball(a, b, R) { const x = a.x - b.x, y = a.y - b.y, z = a.z - b.z, l2 = x * x + y * y + z * z; if (l2 >= R * R || l2 < 1e-8) return; const l = Math.sqrt(l2), W = a.w + b.w; if (!W) return; const k = Math.min(MOST, R - l) / l / W; put(a, x * k * a.w, y * k * a.w, z * k * a.w); put(b, -x * k * b.w, -y * k * b.w, -z * k * b.w); }
const MID = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, w: 0 };
function self(d) {
  const p = d.p, S = d.S; up.set(p.sL.x + p.sR.x - p.hL.x - p.hR.x, p.sL.y + p.sR.y - p.hL.y - p.hR.y, p.sL.z + p.sR.z - p.hL.z - p.hR.z).normalize(); rt.set(p.sR.x - p.sL.x, p.sR.y - p.sL.y, p.sR.z - p.sL.z); rt.addScaledVector(up, -rt.dot(up)).normalize(); fw.crossVectors(up, rt);
  for (const k of ['L', 'R']) { const e = p['e' + k], a = p['a' + k], kn = p['k' + k], f = p['f' + k];
    slab(d, e, .05 * S, S); slab(d, a, .055 * S, S); slab(d, kn, .07 * S, S); slab(d, f, .07 * S, S);
    for (const [A, B, r] of [[e, a, .05], [kn, f, .065]]) { MID.x = (A.x + B.x) / 2; MID.y = (A.y + B.y) / 2; MID.z = (A.z + B.z) / 2; MID.px = MID.py = MID.pz = 0; MID.w = (A.w + B.w) / 2; const x = MID.x, y = MID.y, z = MID.z; slab(d, MID, r * S, S); const dx = MID.x - x, dy = MID.y - y, dz = MID.z - z; if (dx || dy || dz) { put(A, dx, dy, dz); put(B, dx, dy, dz); } }
    ball(a, p.hd, .24 * S); ball(e, p.hd, .22 * S); ball(f, p.hd, .25 * S); ball(kn, p.hd, .25 * S); }
  for (const [[a, b], [c, e], r1, r2] of PAIRS) rods(p[a], p[b], p[c], p[e], (r1 + r2) * S);
}
// An elbow only folds forwards. Which way is forwards for an arm is the front of the body, carried round with the upper arm from where it hangs (the joint tool's own rule, handover/tools/joints.js)
function elbows(d) {
  const p = d.p; for (const k of ['L', 'R']) { const s = p['s' + k], e = p['e' + k], a = p['a' + k]; t1.set(e.x - s.x, e.y - s.y, e.z - s.z).normalize(); t2.set(a.x - e.x, a.y - e.y, a.z - e.z); const l = t2.length(); if (l < 1e-4) continue; t2.divideScalar(l);
    const lift = -t1.dot(up); if (lift < -.5) continue; /* over the head an arm can turn either way round */ n.copy(up).negate().cross(t1); const sn = n.length(), front = t3.copy(fw); if (sn > 1e-4) front.applyAxisAngle(n.divideScalar(sn), Math.atan2(sn, lift)); front.addScaledVector(t1, -front.dot(t1)).normalize();
    const back = -t2.dot(front); if (back <= .03) continue; const m = Math.min(MOST, back * l * .5), W = a.w + e.w; if (!W) continue; put(a, front.x * m * a.w / W * 2, front.y * m * a.w / W * 2, front.z * m * a.w / W * 2); put(e, -front.x * m * e.w / W, -front.y * m * e.w / W, -front.z * m * e.w / W); }
}
const joints0 = Rescue.joints;
Rescue.joints = function (d, fold = 1.15, hang) { joints0(d, fold, hang); if (d.dog || !d.atSea) return; /* the helicopter missions only: the fire borrows joints() for its own limp bodies, carried and dragged, and keeps them as they were */ if (fold < 2) { elbows(d); self(d); } if (d.hookTie) for (const s of d.hookTie) solve(s); };

// ---- the body against what is solid ----
// after the sim has put a part back outside something: the way it was moved is the way out. Speed into the solid is lost at once; a limp body then rubs on it as cloth does
const RUB = { deck: [.5, .4], roof: [.3, .25] }; // [holds until, then slides at]: a wet steel deck, and wet iron (ships.js WETROOF.rub)
const coming = (d, u, x, y, z) => { const w = d.flew; return !!w && (w[0] - u.x) * x + (w[1] - u.y) * y + (w[2] - u.z) * z < -1; }; // the body as a whole was on its way into it, 8 steps ago
function touch(s, q, d, x, y, z, vel, limpNow, roof) {
  const dx = q.x - x, dy = q.y - y, dz = q.z - z, m2 = dx * dx + dy * dy + dz * dz; if (m2 < 1e-14) return; const m = Math.sqrt(m2), nx = dx / m, ny = dy / m, nz = dz / m, u = vel(u1.set(q.x, q.y, q.z), c1);
  const rx = q.x - q.px - u.x * H, ry = q.y - q.py - u.y * H, rz = q.z - q.pz - u.z * H, vn = rx * nx + ry * ny + rz * nz, fast = -vn / H;
  if (fast > (limpNow ? .15 : 1.5) && s.t > .3 && (limpNow || coming(d, u, nx, ny, nz)) /* somebody put down inside a shed is being worked out of it, not landing on it: they are given no kick */) { q.px += nx * vn; q.py += ny * vn; q.pz += nz * vn; if (ny > .5 && fast > 7 && !d.g && HARD.has(q.k)) { const b = -((d.f.v.x - u.x) * nx + (d.f.v.y - u.y) * ny + (d.f.v.z - u.z) * nz); if (b > (d.landV || 0)) d.landV = b; } if (d.own && fast > 3.5 && Math.abs(ny) < .5 && !d.g && d.airT > .15 && d.mode === 'free' && !d.haul && d.wet < .1 && TRUNK.has(q.k)) { const w = d.flew, b = w ? -((w[0] - u.x) * nx + (w[1] - u.y) * ny + (w[2] - u.z) * nz) : 0; if (b > 3.5) d.wallHit = Math.max(d.wallHit || 0, b); } }
  if (!limpNow) return; const tx = rx - nx * vn, ty = ry - ny * vn, tz = rz - nz * vn, tl = Math.sqrt(tx * tx + ty * ty + tz * tz); if (tl < 1e-9) return; const mu = roof ? RUB.roof : RUB.deck, push = Math.min(m, .004), k = tl <= mu[0] * push ? 1 : mu[1] * push / tl; q.x -= tx * k; q.y -= ty * k; q.z -= tz * k;
}
// A pitched roof puts things back out of itself straight up (town.js Roof.out), which holds a body on the slope like a step. For a limp body the way out is square to the iron, so its weight has a part that runs down the roof
function slope(v, q, x, y, z) {
  const m = q.y - y; if (m <= 0 || q.x !== x || q.z !== z) return; const l = v.local(c2.set(x, y, z), c2), e = .05, gx = (v.level(l.x + e, l.z) - v.level(l.x - e, l.z)) / (2 * e), gz = (v.level(l.x, l.z + e) - v.level(l.x, l.z - e)) / (2 * e), g2 = gx * gx + gz * gz; if (g2 < 4e-4 || g2 > 9) return;
  const c = 1 / Math.sqrt(1 + g2), k = Math.max(0, m - .0012); n.set(-gx * c, c, -gz * c).applyQuaternion(v.q); q.x = x + n.x * m * c; q.y = y + n.y * m * c; q.z = z + n.z * m * c; q.px += n.x * k * c; q.py += n.y * k * c - k; q.pz += n.z * k * c;
}
// ---- falling awake ----
// Arms out and working, legs cycling, then feet under them and arms forward for what is coming. It is a reach, not a pose held: each limb goes where a falling person throws it
const FALLS = new Set(['tread', 'wave', 'panic', 'stand', 'float', 'swim', 'paddle', 'flare', 'perch']);
const falling = d => d.fallT > .45 && d.fallV > 5.5 && !d.g && !(d.wet > .1) && !limp(d) && !d.haul && !d.dog && d.p.hL.w !== 0 && !(d.own && (d.own.dive || d.mode !== 'free'));
function fallPose(d, t) {
  const ph = (t + d.seed) * 11, near = d.fallNear; d.dangle = true; d.fist = false; d.flatFeet = false;
  for (const s of [-1, 1]) { const o = s > 0 ? Math.PI : 0;
    if (near) { d.hands(s, s * .26, .2, .42, 1.1); d.feet(s, s * .16, -.62, .1, 1.2); } // the last moment: knees a little bent under them, hands out in front
    else { d.hands(s, s * (.5 + .08 * Math.cos(ph + o)), .58 + .24 * Math.sin(ph + o), .12 + .26 * Math.cos(ph + o), 1.1); d.feet(s, s * .17, -.52 + .16 * Math.cos(ph + o), .06 + .26 * Math.sin(ph + o), 1.1); } }
}
const keyed = d => { if (!d.p.hd.k) for (const k in d.p) d.p[k].k = k; };
const pose0 = Doll.prototype.pose;
Doll.prototype.pose = function (name, t, arg) { if (FALLS.has(name) && falling(this)) { this.riding = false; this.palm = false; this.sole = null; return fallPose(this, t); } return pose0.call(this, name, t, arg); };

// ---- once a step, for every body (after the sim has found what is under it) ----
function each(s, d) { keyed(d); d.atSea = true; { const l = d.flown || (d.flown = []); l.push([d.f.v.x, d.f.v.y, d.f.v.z]); if (l.length > 9) l.shift(); d.flew = l[0]; } /* how the body was going 8 steps ago: hands and feet meet a wall first and have slowed it by the time the trunk does */
  // how long until they meet what is below, for the last reach of a fall
  if (!d.g && d.fallT > .3) { const w = s.sea.at(d.f.c.x, d.f.c.z, s.t, WV), high = d.p.fL.y - w.h, vy = -d.f.v.y; d.fallNear = vy > 1 && (high / vy < .3 || d.gapNear > 0 && d.gapNear / vy < .3); } else d.fallNear = false;
  // down on to something solid that is not a floor the sim knows (the top of a container, a chimney, a pipe): the same price as on a deck
  if (d.landV) { const v = d.landV; d.landV = 0; if (!d.g && !(d.wet > .15) && s.t - (d.landT2 || -9) > .6 && s.comeDown) { d.landT2 = s.t; s.comeDown(d, v, 1); } }
  // into a wall in the air: winded, the grip gone, limp for a moment
  if (d.wallHit) { const v = d.wallHit; d.wallHit = 0; if (d.own && d.mode === 'free' && !d.haul && !(d.down > 0)) { d.rise = 1; s.knock(d, null, clamp(.7 + v * .12, 1.2, 2.2)); d.catchT = s.t + 1.2; d.own.grip = 0; d.winded = s.t; s.emit('thud', d.f.c, clamp(v / 10, .3, 1)); } }
  // dead or out cold in the water: low, face down, going with the waves. (The sim sinks its dead at .62 of their float; that is given back here, less what keeps them awash)
  if ((d.mode === 'dead' || d.corpse) && !d.dog) { if (d.wet > .05) { for (const q of d.all) if (q.sub) q.ay += q.sub * q.b * G * .62 - q.sub * G * (q.b - AWASH[q === d.p.hd ? 0 : q === d.p.sL || q === d.p.sR || q === d.p.nk ? 1 : q === d.p.hL || q === d.p.hR ? 2 : 3]); if (d.wet > .3 && !d.g) { d.frame(); t1.copy(d.f.up).setY(0); if (t1.lengthSq() < .01) t1.set(d.f.fwd.x, 0, d.f.fwd.z); d.orient(t1.normalize(), t2.set(0, -1, 0), 5, 3); } } }
  // laid down with the wire slack, a body comes off the hook
  if (d.hookTie) { const k = s.hook, held = d.g || d.wet > .5, slack = s.L - Math.hypot(s.hoistNow.x - k.x, s.hoistNow.y - k.y, s.hoistNow.z - k.z) > .25; d.tieT = held && slack ? (d.tieT || 0) + DT : 0; if (d.tieT > 1.2 || s.wireOff || s.basket || s.hung === d || d.state === 'safe' || d.mode && d.mode !== 'dead' || !d.own && !d.corpse) { d.hookTie = null; d.tieT = 0; if (s.deadOn === d) s.deadOn = null; } }
}
const HARD = new Set(['fL', 'fR', 'kL', 'kR', 'hL', 'hR', 'sL', 'sR', 'hd']), TRUNK = new Set(['sL', 'sR', 'hL', 'hR', 'hd']), WV = {}, AWASH = [.9, 1.12, 1.04, .93]; // what each part floats at, dead: the head hangs under, the back is awash, arms and legs hang down
// ---- the hook keeps its dead ----
function tieOn(s, d) { const k = s.hook, p = d.p, L = q => Math.max(.5 * d.S / 1.2, Math.min(.95, Math.hypot(k.x - q.x, k.y - q.y, k.z - q.z))); d.hookTie = [stick(k, p.sL, L(p.sL), 1), stick(k, p.sR, L(p.sR), 1), stick(k, p.hd, .36 * d.S / 1.2, 2)]; d.tieT = 0; s.deadOn = d; }

let done = false;
function install() {
  const P = Sim.prototype, wrap = (name, f) => { const old = P[name]; if (typeof old === 'function') P[name] = f(old); };
  // hitShip(v, q, rub, near): every deck, roof, hill, raft and wreck
  wrap('hitShip', old => function (v, q, rub, near) { const d = q.doll; if (!d) return old.call(this, v, q, rub, near); const x = q.x, y = q.y, z = q.z, L = limp(d); old.call(this, v, q, L ? 0 : rub, near); if (L && d.atSea) for (let i = 0, a = q.x, b = q.y, c = q.z, m = Math.abs(a - x) + Math.abs(b - y) + Math.abs(c - z); i < 8 && m > .0245; i++) { old.call(this, v, q, 0, near); m = Math.abs(q.x - a) + Math.abs(q.y - b) + Math.abs(q.z - c); a = q.x; b = q.y; c = q.z; } /* the sim moves a part out 2.5 cm a pass at most: the weight of a body coming down its legs drove the boots 14 cm in. All the way out, with no speed given */ if (L && v.pitch && v.level && (q.x !== x || q.z !== z || q.y !== y)) slope(v, q, x, y, z); if (q.x !== x || q.y !== y || q.z !== z) touch(this, q, d, x, y, z, (p, o) => v.velAt(p, o), L, !!v.footing); });
  // hitHull(q, b): the upturned trawler. hitCrate(q, b): what is adrift
  for (const name of ['hitHull', 'hitCrate']) wrap(name, old => function (q, b) { const d = q.doll; if (!d) return old.call(this, q, b); const x = q.x, y = q.y, z = q.z; old.call(this, q, b); if (q.x !== x || q.y !== y || q.z !== z) touch(this, q, d, x, y, z, (p, o) => b.velAt(p, o), false, false); });
  // slay(d): a survivor killed on the hook stays on it
  wrap('slay', old => function (d) { const on = !d.own && d.state !== 'lost' && d.state !== 'safe' && !d.dog && !this.basket && (this.hung === d || this.hung2 === d || this.carry === d && this.latched); old.call(this, d); if (on && d.corpse) tieOn(this, d); });
  // footing(d): how far above what is under them, for the last reach of a fall
  wrap('footing', old => function (d) { const g = old.call(this, d); d.gapNear = 0; if (!g && d.fallT > .3) { const h = d.f.hip; let best = 0; for (const v of this.decks) { if (v.gone || !v.floor || Math.abs(h.x - v.pos.x) + Math.abs(h.z - v.pos.z) > (v.span ? v.span * 1.1 : v.half * 1.5) + 2) continue; const l = v.local(h, c2), f = v.floor(l.x, l.y, l.z); if (f < -50) continue; const gap = l.y - f - d.tall; if (gap > 0 && gap < 6 && (!best || gap < best)) best = gap; } d.gapNear = best; } return g; });
}
// sim.js's own: fell(d) runs once a step for every body; die(d) is where a rescuer dies; step() is where the first step of a game sets the rest up (ships.js is not loaded yet when this file is read)
const fell0 = Sim.prototype.fell; Sim.prototype.fell = function (d) { fell0.call(this, d); each(this, d); };
const die0 = Sim.prototype.die; Sim.prototype.die = function (d) { const on = d.mode === 'off' && this.lead === d && this.hook.w && !this.basket && !d.g && d.wet < .5; die0.call(this, d); if (on && d.mode === 'dead') tieOn(this, d); };
const step0 = Sim.prototype.step; Sim.prototype.step = function (inp) { if (!done) { done = true; install(); } return step0.call(this, inp); };
Object.assign(Rescue, { limpBody: limp, fallingAwake: falling });
})();
