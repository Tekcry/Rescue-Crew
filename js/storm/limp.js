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
// 5. (Into a wall in the air - winded, the grip gone - is winded() in ships.js, v0.5.75. What the fall after it looks like is here.)
// 6. DEAD ON THE HOOK they stay on it and hang limp, until they are laid on something with the wire slack.
// 7. DEAD IN THE WATER they float low, face down, and go with the waves.
// 8. DROWNING is seen and heard and has no gauge; whoever is held under drowns, always.
// Lockstep: fixed step, no random numbers, nothing read from the clock or the picture.
(function () {
const _ = Rescue._, { Doll, solve, stick, G, H } = _, { Sim, DT, clamp } = Rescue, V = () => new THREE.Vector3();
const up = V(), rt = V(), fw = V(), n = V(), t1 = V(), t2 = V(), t3 = V(), u1 = V(), c1 = V(), c2 = V();
const SOFT = .85, put = (q, x, y, z) => { if (!q.w) return; q.x += x; q.y += y; q.z += z; q.px += x * SOFT; q.py += y * SOFT; q.pz += z * SOFT; };
let MOST = .012; // the furthest one pass moves a part out of another: firm, and never a throw
const limp = d => d.down > 0 || d.mode === 'dead' || d.sinks === 'out' || !!d.corpse || d.warm === 0 && !d.own || !!d.out; // nobody is holding this body up from inside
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
const WIDE = .03, THICK = .15; // the vest and the jacket, as they are drawn
function slab(d, q, r, S) {
  const p = d.p, ox = (p.hL.x + p.hR.x) / 2, oy = (p.hL.y + p.hR.y) / 2, oz = (p.hL.z + p.hR.z) / 2, x = q.x - ox, y = q.y - oy, z = q.z - oz, h = x * up.x + y * up.y + z * up.z, tall = d.D.sh[1] * S; if (h < -.06 * S || h > tall + .04 * S) return;
  const f = clamp(h / tall, 0, 1), half = (d.D.hp[0] + (d.D.sh[0] - d.D.hp[0]) * f) * S + .02 * S, side = x * rt.x + y * rt.y + z * rt.z, by = half + WIDE * S + r - Math.abs(side); if (by <= 0) return; const out = x * fw.x + y * fw.y + z * fw.z, T = THICK * S + r, e = T - Math.abs(out); if (e <= 0) return;
  if (by < e) { const sg = side < 0 ? -1 : 1, near = sg < 0 ? [p.sL, p.hL] : [p.sR, p.hR], wq = q.w, wt = near[0].w * f + near[1].w * (1 - f), W = wq + wt; if (!W) return; const k = sg * Math.min(MOST, by) / W; put(q, rt.x * k * wq, rt.y * k * wq, rt.z * k * wq); for (const [c, b] of [[near[0], f], [near[1], 1 - f]]) if (b > 0 && c.w) put(c, -rt.x * k * wt * b, -rt.y * k * wt * b, -rt.z * k * wt * b); return; } /* nearer the side than the front or the back: an arm hangs beside the trunk, not in it */
  const sg = out < 0 ? -1 : 1, m = Math.min(MOST, e), a = (clamp(side / half, -1, 1) + 1) / 2, wq = q.w, wt = (p.sL.w * (1 - a) + p.sR.w * a) * f + (p.hL.w * (1 - a) + p.hR.w * a) * (1 - f), W = wq + wt; if (!W) return; const k = sg * m / W;
  put(q, fw.x * k * wq, fw.y * k * wq, fw.z * k * wq); const g = -k * wt; for (const [c, b] of [[p.sL, (1 - a) * f], [p.sR, a * f], [p.hL, (1 - a) * (1 - f)], [p.hR, a * (1 - f)]]) if (b > 0 && c.w) put(c, fw.x * g * b, fw.y * g * b, fw.z * g * b);
}
function ball(a, b, R) { const x = a.x - b.x, y = a.y - b.y, z = a.z - b.z, l2 = x * x + y * y + z * z; if (l2 >= R * R || l2 < 1e-8) return; const l = Math.sqrt(l2), W = a.w + b.w; if (!W) return; const k = Math.min(MOST, R - l) / l / W; put(a, x * k * a.w, y * k * a.w, z * k * a.w); put(b, -x * k * b.w, -y * k * b.w, -z * k * b.w); }
const MID = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, w: 0 };
function self(d) {
  const p = d.p, S = d.S; up.set(p.sL.x + p.sR.x - p.hL.x - p.hR.x, p.sL.y + p.sR.y - p.hL.y - p.hR.y, p.sL.z + p.sR.z - p.hL.z - p.hR.z).normalize(); rt.set(p.sR.x - p.sL.x, p.sR.y - p.sL.y, p.sR.z - p.sL.z); rt.addScaledVector(up, -rt.dot(up)).normalize(); fw.crossVectors(up, rt);
  for (const k of ['L', 'R']) { const e = p['e' + k], a = p['a' + k], kn = p['k' + k], f = p['f' + k];
    slab(d, e, .05 * S, S); slab(d, a, .055 * S, S); slab(d, kn, .07 * S, S); slab(d, f, .07 * S, S);
    for (const [A, B, r] of [[e, a, .05], [kn, f, .065]]) { MID.x = (A.x + B.x) / 2; MID.y = (A.y + B.y) / 2; MID.z = (A.z + B.z) / 2; MID.px = MID.py = MID.pz = 0; MID.w = (A.w + B.w) / 2; const x = MID.x, y = MID.y, z = MID.z; slab(d, MID, r * S, S); const dx = MID.x - x, dy = MID.y - y, dz = MID.z - z; if (dx || dy || dz) { put(A, dx, dy, dz); put(B, dx, dy, dz); } }
    ball(a, p.hd, .32 * S); ball(e, p.hd, .29 * S); ball(f, p.hd, .25 * S); ball(kn, p.hd, .25 * S); }
  for (const [[a, b], [c, e], r1, r2] of PAIRS) rods(p[a], p[b], p[c], p[e], (r1 + r2) * S);
}
// An elbow only folds forwards. Which way is forwards for an arm is the front of the body, carried round with the upper arm from where it hangs (the joint tool's own rule, handover/tools/joints.js)
function elbows(d) {
  const p = d.p; for (const k of ['L', 'R']) { const s = p['s' + k], e = p['e' + k], a = p['a' + k]; t1.set(e.x - s.x, e.y - s.y, e.z - s.z).normalize(); t2.set(a.x - e.x, a.y - e.y, a.z - e.z); const l = t2.length(); if (l < 1e-4) continue; t2.divideScalar(l);
    const lift = -t1.dot(up); if (lift < -.5) continue; /* over the head an arm can turn either way round */ n.copy(up).negate().cross(t1); const sn = n.length(), front = t3.copy(fw); if (sn > 1e-4) front.applyAxisAngle(n.divideScalar(sn), Math.atan2(sn, lift)); front.addScaledVector(t1, -front.dot(t1)).normalize();
    const back = -t2.dot(front); if (back <= .03) continue; const m = Math.min(MOST, back * l * .5), W = a.w + e.w; if (!W) continue; put(a, front.x * m * a.w / W * 2, front.y * m * a.w / W * 2, front.z * m * a.w / W * 2); put(e, -front.x * m * e.w / W, -front.y * m * e.w / W, -front.z * m * e.w / W); }
}
// Lying still: the small movements between the parts of a body that has been down for a moment die away. Against the body's own movement, so a slide or a roll with the deck goes on
function calm(d, c) {
  let m = 0, x = 0, y = 0, z = 0; for (const q of d.all) { m += q.m; x += (q.x - q.px) * q.m; y += (q.y - q.py) * q.m; z += (q.z - q.pz) * q.m; } x /= m; y /= m; z /= m;
  for (const q of d.all) { if (!q.w) continue; q.px += (q.x - q.px - x) * c; q.py += (q.y - q.py - y) * c; q.pz += (q.z - q.pz - z) * c; }
}
const joints0 = Rescue.joints;
// A knee only folds back. Which way is back is the back of the body, carried round with the thigh from where it hangs
function knees(d) {
  const p = d.p; for (const k of ['L', 'R']) { const h = p['h' + k], kn = p['k' + k], f = p['f' + k]; t1.set(kn.x - h.x, kn.y - h.y, kn.z - h.z).normalize(); t2.set(f.x - kn.x, f.y - kn.y, f.z - kn.z); const l = t2.length(); if (l < 1e-4) continue; t2.divideScalar(l);
    const lift = -t1.dot(up); if (lift < -.5) continue; n.copy(up).negate().cross(t1); const sn = n.length(), front = t3.copy(fw); if (sn > 1e-4) front.applyAxisAngle(n.divideScalar(sn), Math.atan2(sn, lift)); front.addScaledVector(t1, -front.dot(t1)).normalize();
    const e = t2.dot(front); if (e <= .03) continue; const m = Math.min(MOST, e * l * .5), W = f.w + kn.w; if (!W) continue; put(f, -front.x * m * f.w / W * 2, -front.y * m * f.w / W * 2, -front.z * m * f.w / W * 2); put(kn, front.x * m * kn.w / W, front.y * m * kn.w / W, front.z * m * kn.w / W); }
  // and a thigh goes back only a little past straight: pushed forwards, and the hips take the other half
  for (const k of ['L', 'R']) { const h = p['h' + k], kn = p['k' + k], x = kn.x - h.x, y = kn.y - h.y, z = kn.z - h.z, l = Math.hypot(x, y, z) || 1, e = -(x * fw.x + y * fw.y + z * fw.z) / l - .3; if (e > 0) { const m = Math.min(MOST, e * l * .4); put(kn, fw.x * m, fw.y * m, fw.z * m); put(h, -fw.x * m * .3, -fw.y * m * .3, -fw.z * m * .3); } }
}
// A leg folded right up is under its own weight and the suit's: past 60 degrees at the hip and 75 at the knee it opens again, gently. So a body does not stay kneeling, it goes down flat
const OPEN = .4, move = (q, x, y, z) => { if (!q.w) return; q.x += x; q.y += y; q.z += z; q.px += x * EVEN; q.py += y * EVEN; q.pz += z * EVEN; }, EVEN = .99; // moved, and given next to no speed by it: they do not spring up
function ease(d, h, k, f) {
  t1.set(k.x - h.x, k.y - h.y, k.z - h.z); const l = t1.length() || 1; t1.divideScalar(l); const c = -t1.dot(up); if (c < .5 && t1.dot(fw) > 0) { t2.copy(up).negate().addScaledVector(t1, -c); const s = t2.length(); if (s > .05) { const m = Math.min(MOST, (.5 - c) * l * OPEN) / s, a = k.m / (k.m + h.m); move(k, t2.x * m * (1 - a), t2.y * m * (1 - a), t2.z * m * (1 - a)); move(h, -t2.x * m * a, -t2.y * m * a, -t2.z * m * a); } }
  t2.set(f.x - k.x, f.y - k.y, f.z - k.z); const n = t2.length() || 1; t2.divideScalar(n); const b = t1.dot(t2); if (b < .25) { t3.copy(t1).addScaledVector(t2, -b); const s = t3.length(); if (s > .05) { const m = Math.min(MOST, (.25 - b) * n * OPEN) / s, a = f.m / (f.m + k.m); move(f, t3.x * m * (1 - a), t3.y * m * (1 - a), t3.z * m * (1 - a)); move(k, -t3.x * m * a, -t3.y * m * a, -t3.z * m * a); } }
}
// The neck bends 60 degrees any way, and a thigh goes out to the side 50 and hardly across. Each push has its opposite in the trunk
function spread(d) {
  const p = d.p, N = p.nk, h = p.hd; { const x = h.x - N.x, y = h.y - N.y, z = h.z - N.z, l = Math.hypot(x, y, z) || 1, c = (x * up.x + y * up.y + z * up.z) / l; if (c < .5) { t1.set(x / l, y / l, z / l); t2.copy(up).addScaledVector(t1, -c); const s = t2.length(); if (s > 1e-3) { t2.divideScalar(s); const m = Math.min(MOST, (.5 - c) * l * .5), a = h.m / (h.m + p.sL.m + p.sR.m); put(h, t2.x * m * (1 - a), t2.y * m * (1 - a), t2.z * m * (1 - a)); for (const q of [p.sL, p.sR]) put(q, -t2.x * m * a, -t2.y * m * a, -t2.z * m * a); } } }
  for (const k of ['L', 'R']) { const g = k === 'L' ? -1 : 1, H0 = p['h' + k], K = p['k' + k]; ease(d, H0, K, p['f' + k]); const x = K.x - H0.x, y = K.y - H0.y, z = K.z - H0.z, l = Math.hypot(x, y, z) || 1, o = g * (x * rt.x + y * rt.y + z * rt.z) / l, e = o > .77 ? o - .77 : o < -.25 ? o + .25 : 0; if (!e) continue; const m = Math.max(-MOST, Math.min(MOST, e * l * .5)) * g, a = K.m / (K.m + H0.m); put(K, -rt.x * m * (1 - a), -rt.y * m * (1 - a), -rt.z * m * (1 - a)); put(H0, rt.x * m * a, rt.y * m * a, rt.z * m * a); }
}
function axes(d) { const p = d.p; up.set(p.sL.x + p.sR.x - p.hL.x - p.hR.x, p.sL.y + p.sR.y - p.hL.y - p.hR.y, p.sL.z + p.sR.z - p.hL.z - p.hR.z).normalize(); rt.set(p.sR.x - p.sL.x, p.sR.y - p.sL.y, p.sR.z - p.sL.z); rt.addScaledVector(up, -rt.dot(up)).normalize(); fw.crossVectors(up, rt); }
Rescue.joints = function (d, fold = 1.15, hang) {
  if (d.sleep) return; const sea = d.atSea && !d.dog, still = sea && (d.hookTie || limp(d)); // nobody inside: no tone at all, only the ways a joint will not go. (joints() above holds a limp body in a pose by moving one end of a limb without the other, and against a deck that gave it speed from nowhere: 23 m/s at worst)
  if (!still) joints0(d, fold, hang); if (!sea || fold >= 2) return; axes(d); MOST = d.lieT > 2 ? .003 : .012; elbows(d); if (still) { knees(d); spread(d); } self(d); if (d.hookTie) calm(d, .012); else if (d.lieT > .8) calm(d, .06 * Math.min(1, (d.lieT - .8) / 1.5));
};

// ---- the body against what is solid ----
// after the sim has put a part back outside something: the way it was moved is the way out. Speed into the solid is lost at once; a limp body then rubs on it as cloth does
const RUB = { deck: [.5, .4], roof: [.3, .25] }; // [holds until, then slides at]: a wet steel deck, and wet iron (ships.js WETROOF.rub)
const coming = (d, u, x, y, z) => { const w = d.flew; return !!w && (w[0] - u.x) * x + (w[1] - u.y) * y + (w[2] - u.z) * z < -4; }; // the body as a whole was falling into it, 8 steps ago: not a step, a hop or a vault
function touch(s, q, d, x, y, z, vel, limpNow, roof) {
  const dx = q.x - x, dy = q.y - y, dz = q.z - z, m2 = dx * dx + dy * dy + dz * dz; if (m2 < 1e-14) return; const m = Math.sqrt(m2), nx = dx / m, ny = dy / m, nz = dz / m, u = vel(u1.set(q.x, q.y, q.z), c1);
  const rx = q.x - q.px - u.x * H, ry = q.y - q.py - u.y * H, rz = q.z - q.pz - u.z * H, vn = rx * nx + ry * ny + rz * nz, fast = -vn / H;
  if (fast > (limpNow ? .15 : 1.5) && s.t > .3 && (limpNow || coming(d, u, nx, ny, nz) && !(d.own && (d.own.vault || d.own.jump && d.flew[1] > -6)) /* a vault and a jump place their own boots (ships.js) */) /* somebody put down inside a shed is being worked out of it, not landing on it: they are given no kick */) { q.px += nx * vn; q.py += ny * vn; q.pz += nz * vn; if (ny > .5 && fast > 7 && !d.g && HARD.has(q.k)) { const b = -((d.f.v.x - u.x) * nx + (d.f.v.y - u.y) * ny + (d.f.v.z - u.z) * nz); if (b > (d.landV || 0)) d.landV = b; } }
  if (!limpNow) return; const tx = rx - nx * vn, ty = ry - ny * vn, tz = rz - nz * vn, tl = Math.sqrt(tx * tx + ty * ty + tz * tz); if (tl < 1e-9) return; if (d.lieT > 1.5 && !d.hauled && !roof && ny > .93 && tl < .35 * H) { q.x -= tx; q.y -= ty; q.z -= tz; return; } /* down for a while on something near enough level: cloth holds. Without this the small corrections to the joints walk a body slowly along the deck */ const mu = roof ? RUB.roof : RUB.deck, push = Math.min(m, .004), h = d.hauled ? HAUL : 1, k = tl <= mu[0] * h * push ? 1 : mu[1] * h * push / tl; q.x -= tx * k; q.y -= ty * k; q.z -= tz * k;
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
Doll.prototype.pose = function (name, t, arg) { if (!this.own && !this.dog && (this.sinks || this.uw > 6)) return; /* drowning: drown() moves the arms and legs, nobody waves */ if (FALLS.has(name) && falling(this)) { this.riding = false; this.palm = false; this.sole = null; return fallPose(this, t); } return pose0.call(this, name, t, arg); };

// ---- settled ----
// A body that has come to lie still is held as it lies, in the frame of what it lies on, and goes with it. Small corrections to the joints no longer walk it about the deck. It wakes, limp again, when anything really moves it: a sea, somebody
// taking hold, a container, the deck heeling further than wet cloth holds, or getting up
function steep(v, l) { const e = .25, y = l.y + .3, f = v.floor(l.x, y, l.z); if (f < -50) return true; for (const [x, z] of [[e, 0], [0, e]]) { const a = v.floor(l.x + x, y, l.z + z), b = v.floor(l.x - x, y, l.z - z); if (a < -50 || b < -50) continue; const p = a - f, q = f - b; if (p * q > 0 && Math.min(Math.abs(p), Math.abs(q)) > .3 * e) return true; } return false; } // a slope goes the same way on both sides; a pipe or a sill beside them is not one
function settled(s, d) {
  const v = d.g; if (d.sleep) { const Z = d.sleep; if (!(d.lieT > 0) || d.hauled || v !== Z.v || v.gone || d.wet > .08 || v.tilt > .36) { d.sleep = null; d.lieT = 0; return; }
    for (let i = 0; i < d.all.length; i++) { const q = d.all[i], w = v.world(Z.at[i].x, Z.at[i].y, Z.at[i].z, t1), u = v.velAt(w, t2), x = w.x - q.x, y = w.y - q.y, z = w.z - q.z; if (x * x + y * y + z * z > .0064) { d.sleep = null; d.lieT = .5; return; } q.ax += x * 900 + (u.x - q.vx) * 46; q.ay += y * 900 + (u.y - q.vy) * 46 + G; q.az += z * 900 + (u.z - q.vz) * 46; } return; }
  if (!(d.lieT > 1.5) || d.hauled || !v || !v.world || !v.floor || v.raft || v.tilt > .3 || d.wet > .05) { d.was = null; return; } const c = v.local(d.f.c, c2); if (!d.was || d.was.v !== v) { d.was = { v, t: s.t, x: c.x, z: c.z }; return; }
  if (s.t - d.was.t < .5) return; const went = Math.hypot(c.x - d.was.x, c.z - d.was.z) / (s.t - d.was.t); d.was.t = s.t; d.was.x = c.x; d.was.z = c.z; if (went < (d.lieT > 2.5 ? .35 : .12) && Math.abs(d.f.up.y) < .5 && !steep(v, c)) d.sleep = { v, at: d.all.map(q => v.local(u1.set(q.x, q.y, q.z), V())) };
}
// ---- drowning ----
// What is seen and heard, and no gauge (owner, 2 Jan). Research: handover/cloud/falls/RESEARCH.md section 6. Somebody drowning does not wave or call: upright, arms out to the sides pressing the water down, head back, mouth in and out of it. Then under, reaching, air going out of them; then limp; then the body comes up, face down.
// Two ways into it: worn out at the surface (fading() for a rescuer, no warmth left for anybody else), or the head held under for any reason, and then it is always the same clock: 14 s and they are out cold, 30 s and they are dead
const CLEAR = { up: 4, out: 7 }, HELD = { hard: 6, out: 14, dead: 30 }, FADE = { under: 8, out: 3 }, TREADS = new Set(['free', 'off', 'held']), AFLOAT = new Set(['water', 'held', 'carried', 'hung', 'deck', 'hull']);
function press(d, t) { const ph = (t + d.seed) * 4.6; d.dangle = true; d.fist = false; for (const s of [-1, 1]) { d.hands(s, s * .52, .4 + .17 * Math.cos(ph), .1, 1); d.feet(s, s * .1, -.72, -.06, .35); } return ph; } // at the surface: both arms press down together
function grope(d, t, k) { const ph = (t + d.seed) * 7; d.dangle = true; d.fist = false; for (const s of [-1, 1]) { const o = s > 0 ? Math.PI : 0; d.hands(s, s * (.46 + .08 * Math.sin(ph * .7)), .84 + .16 * Math.sin(ph + o), .26 + .12 * Math.cos(ph + o), k); { const h = d.p.hd, q = s < 0 ? d.p.aL : d.p.aR, e = s < 0 ? d.p.eL : d.p.eR, R = .4 * d.S; for (const g of [q, e]) { const x = g.x - h.x, y = g.y - h.y, z = g.z - h.z, l = Math.hypot(x, y, z); if (l < R && l > .01) { const f = (R - l) / l * 260; g.ax += x * f; g.ay += y * f; g.az += z * f; } } } /* past the big head on each side, not through the face */ d.feet(s, s * .15, -.6 + .12 * Math.sin(ph + o), .12 * Math.cos(ph + o), .8 * k); } } // under: hands go for the surface
const weigh = (d, k) => { for (const q of d.all) q.ay -= q.sub * q.b * G * k; };
function drown(s, d) {
  if (d.dog || d.mode === 'dead' || d.corpse || d.p.hL.w === 0 || (d.own ? !TREADS.has(d.mode) : !AFLOAT.has(d.state)) || d.inside || d.snag && (d.snag.hid || d.snag.kind === 'hull')) { d.uw = 0; d.sinks = null; return; }
  const o = d.own, h = d.p.hd, w = s.sea.at(h.x, h.z, s.t, WV).h - h.y, below = w > .1 * d.S && d.wet > .5, say = (k, every, g) => { if (s.t - (d.saidT || -9) > every) { d.saidT = s.t; s.emit(k, h, g); } };
  // the head under water, whatever holds it there
  if (below) { d.uw = (d.uw || 0) + DT; d.up0 = 0; } else if (d.uw) { d.up0 = (d.up0 || 0) + DT; if (d.up0 > (d.uw >= HELD.out ? .8 : .15)) { if (d.uw > HELD.hard && !(o && o.fade !== null)) { s.emit('choke', h, 1); if (o) o.grip = Math.max(0, o.grip - .03 * Math.min(d.uw, 14)); } d.uw = 0; } }
  // awake and under something that floats (a container washed off the deck): they swim out from under it by the near side, and up
  if (!o && below && d.state === 'water' && !limp(d) && d.warm > 0) { for (const q of d.all) q.ay += CLEAR.up * Math.min(1, w); const b = d.lid0; if (b && s.t - b.t < 1.5) { t1.set(0, 0, 1).applyQuaternion(b.b.q).setY(0); if (t1.lengthSq() > .1) t1.set(t1.z, 0, -t1.x); /* across its length, however it has rolled */ else t1.set(d.f.c.x - b.b.pos.x, 0, d.f.c.z - b.b.pos.z); if (t1.lengthSq() > 1e-4) { t1.normalize(); const e = (d.f.c.x - b.b.pos.x) * t1.x + (d.f.c.z - b.b.pos.z) * t1.z < 0 ? -1 : 1; for (const q of d.all) { q.ax += t1.x * e * CLEAR.out; q.az += t1.z * e * CLEAR.out; } } } }
  const u = d.uw || 0; if (u >= HELD.dead) { d.uw = 0; o ? s.die(d) : s.slay(d); return; }
  if (u >= HELD.out) { if (u - DT < HELD.out) { s.emit('gulp', h, 1); if (o) s.as(d, () => s.letGo()); else if (d.state === 'water') d.warm = 0; } d.down = Math.max(d.down || 0, .3); d.sinks = 'out'; return; } // out cold: nobody is holding the body up from inside
  // worn out: a rescuer on fading()'s clock, anybody else by the warmth they have left
  let at = null; if (o) { if (o.fade !== null && !(d.g && d.wet < .3)) at = o.fade > FADE.under ? 'top' : o.fade > FADE.out ? 'under' : 'out'; } else if (d.state === 'water' && d.wet > .2) { const left = d.warm * s.wx.cold; if (d.warm === 0) { d.sunk = (d.sunk || 0) + DT; at = d.sunk < 5 ? 'under' : 'out'; } else if (d.warm < .16) { if (left < 9) at = 'top'; d.orient(t1.set(-d.f.fwd.x * .25, 1, -d.f.fwd.z * .25).normalize(), null, 22, 6); } /* alive, they hang upright with the head back: the sim let them lie face down */ }
  if (at !== d.sinks) { if (at === 'out') s.emit('gulp', h, 1); d.sinks = at; } if (d.ring && at) at = 'top';
  if (at === 'top') { const ph = press(d, s.t); if (!d.ring) weigh(d, o ? .2 + .14 * Math.cos(ph * .5) : .34 + .14 * Math.cos(ph * .5)); if (!below) say('gasp', 2.1, .7); return; }
  if (at === 'under') { grope(d, s.t, 1 - .6 * (o ? 1 - (o.fade - FADE.out) / (FADE.under - FADE.out) : Math.min(1, d.sunk / 5))); weigh(d, o ? w > .9 ? .08 : .6 : w > .9 ? -.55 : 0); say('gulp', 1.3, .6); return; }
  if (at === 'out') { if (o) weigh(d, w > .9 ? .1 : .55); return; }
  if (u > HELD.hard) { grope(d, s.t, 1); say('gulp', 1.5, .5); } // held under, awake, and the breath is going
}
// ---- once a step, for every body (after the sim has found what is under it) ----
function each(s, d) { keyed(d); d.atSea = true; d.hookTie = (d.mode === 'dead' || !!d.corpse) && (s.hung === d || s.hung2 === d || s.carry === d && s.latched); /* dead on the hook: ships.js keeps them on it, here they only hang */ d.hauled = !d.own && s.swimmers.some(m => m.own.arm.L === d || m.own.arm.R === d); /* somebody has hold of them: part of their weight is off the deck */ { const l = d.flown || (d.flown = []); l.push([d.f.v.x, d.f.v.y, d.f.v.z]); if (l.length > 9) l.shift(); d.flew = l[0]; } /* how the body was going 8 steps ago: hands and feet meet a wall first and have slowed it by the time the trunk does */
  // how long until they meet what is below, for the last reach of a fall
  if (!d.g && d.fallT > .3) { const w = s.sea.at(d.f.c.x, d.f.c.z, s.t, WV), high = d.p.fL.y - w.h, vy = -d.f.v.y; d.fallNear = vy > 1 && (high / vy < .3 || d.gapNear > 0 && d.gapNear / vy < .3); } else d.fallNear = false;
  // down on to something solid that is not a floor the sim knows (the top of a container, a chimney, a pipe): the same price as on a deck
  if (d.landV) { const v = d.landV; d.landV = 0; if (!d.g && !(d.wet > .15) && s.t - (d.landT2 || -9) > .6 && s.comeDown) { d.landT2 = s.t; s.comeDown(d, v, 1); } }
  // lying on something: how long for (see calm())
  d.lieT = d.g && limp(d) && !d.haul && d.state !== 'held' ? (d.lieT || 0) + DT : 0;
  // a foot caught behind something while the rest of the body goes on past it is pulled, never fired off: no part of a limp body goes faster than WHIP against the whole of it
  if (limp(d) && !d.dog) { const v = d.f.v; for (const q of d.all) { if (!q.w) continue; const x = q.vx - v.x, y = q.vy - v.y, z = q.vz - v.z, l = x * x + y * y + z * z; if (l > WHIP * WHIP) { const k = WHIP / Math.sqrt(l); q.vx = v.x + x * k; q.vy = v.y + y * k; q.vz = v.z + z * k; q.px = q.x - q.vx * H; q.py = q.y - q.vy * H; q.pz = q.z - q.vz * H; } } }
  // hanging on the hook the trunk leans, and an arm that was swung behind it lay across the back for good: it slides off to its own side
  if (d.hookTie && !d.g && d.wet < .05) for (const [s1, a, e] of [[d.p.sL, d.p.aL, d.p.eL], [d.p.sR, d.p.aR, d.p.eR]]) { const o = s1 === d.p.sL ? d.p.sR : d.p.sL; if (a.y < s1.y - .3 * d.S) continue; t1.set(s1.x - o.x, 0, s1.z - o.z); if (t1.lengthSq() < .01) continue; t1.normalize(); for (const q of [a, e]) { q.ax += t1.x * 7; q.az += t1.z * 7; } }
  // the drawn head is bigger than the ball the sim keeps out of things (a helmet most of all): lying down it rests on its own size
  { const q = d.p.hd, r0 = d.hdR || (d.hdR = q.r), to = d.lieT > 0 && !(d.wet > .05) && !d.dog ? (d.own ? .31 : .255) * d.S : r0; if (q.r !== to) q.r += clamp(to - q.r, -.01, .004); }
  // nobody kneels who is out cold: hips still up over folded legs go over to the side they already lean to
  if (d.lieT > .25 && !d.sleep && d.g.local && d.g.floor) { const p = d.p, l = d.g.local(t1.set((p.hL.x + p.hR.x) / 2, (p.hL.y + p.hR.y) / 2, (p.hL.z + p.hR.z) / 2), c2), f = d.g.floor(l.x, l.y, l.z); if (f > -50 && l.y - f > .3 * d.S) { const g = (d.f.right.y > 0 ? -1 : 1) * TIP; for (const q of [p.hL, p.hR, p.sL, p.sR]) { q.ax += d.f.right.x * g; q.az += d.f.right.z * g; } } }
  settled(s, d);
  // gone under for good from cold or tiredness: the body comes up again (the sim used to take it away at 3.5 m down)
  if (d.state === 'lost' && !d.own && !d.corpse && !d.dog && d.warm === 0 && d.wet > .5 && d.sinks) { d.corpse = true; d.sinks = null; }
  drown(s, d);
  // dead or out cold in the water: low, face down, going with the waves. (The sim sinks its dead at .62 of their float; that is given back here, less what keeps them awash)
  if ((d.mode === 'dead' || d.corpse) && !d.dog) { if (d.wet > .05) { const up = clamp(s.sea.at(d.f.c.x, d.f.c.z, s.t, WV).h - d.f.c.y - .3, 0, 1) * RISE; /* deep, the jacket brings them up within a few seconds; near the surface they lie as low as before */ for (const q of d.all) if (q.sub) q.ay += q.sub * q.b * G * .62 + q.sub * G * up - q.sub * G * (q.b - AWASH[q === d.p.hd ? 0 : q === d.p.sL || q === d.p.sR || q === d.p.nk ? 1 : q === d.p.hL || q === d.p.hR ? 2 : 3]); if (d.wet > .3 && !d.g) { d.frame(); t1.copy(d.f.up).setY(0); if (t1.lengthSq() < .01) t1.set(d.f.fwd.x, 0, d.f.fwd.z); d.orient(t1.normalize(), t2.set(0, -1, 0), d.f.fwd.y > -.3 ? 14 : 5, d.f.fwd.y > -.3 ? 5 : 3); } } }
}
const TIP = 8, WHIP = 7, RISE = .4, HAUL = .1, HARD = new Set(['fL', 'fR', 'kL', 'kR', 'hL', 'hR', 'sL', 'sR', 'hd']), WV = {}, AWASH = [.97, 1.3, 1.16, .95]; // what each part floats at, dead: the head hangs under, the back is awash, arms and legs hang down

let done = false;
function install() {
  const P = Sim.prototype, wrap = (name, f) => { const old = P[name]; if (typeof old === 'function') P[name] = f(old); };
  // hitShip(v, q, rub, near): every deck, roof, hill, raft and wreck
  wrap('hitShip', old => function (v, q, rub, near) { const d = q.doll; if (!d) return old.call(this, v, q, rub, near); const x = q.x, y = q.y, z = q.z, L = limp(d); old.call(this, v, q, L ? 0 : rub, near); if (L && d.atSea || d.flew && d.flew[1] < -6) for (let i = 0, a = q.x, b = q.y, c = q.z, m = Math.abs(a - x) + Math.abs(b - y) + Math.abs(c - z); i < 1 && m > .0245; i++) { old.call(this, v, q, 0, near); m = Math.abs(q.x - a) + Math.abs(q.y - b) + Math.abs(q.z - c); a = q.x; b = q.y; c = q.z; } /* the sim moves a part out 2.5 cm a pass at most: the weight of a body coming down its legs drove the boots 14 cm in. Twice, with no speed given; more than that and a foot caught behind a fitting was thrown out at 20 m/s */ if (L && v.pitch && v.level && (q.x !== x || q.z !== z || q.y !== y)) slope(v, q, x, y, z); if (q.x !== x || q.y !== y || q.z !== z) touch(this, q, d, x, y, z, (p, o) => v.velAt(p, o), L, !!v.footing); });
  // hitHull(q, b): the upturned trawler. hitCrate(q, b): what is adrift
  for (const name of ['hitHull', 'hitCrate']) wrap(name, old => function (q, b) { const d = q.doll; if (!d) return old.call(this, q, b); const x = q.x, y = q.y, z = q.z; old.call(this, q, b); if (name === 'hitCrate' && q.y < y - 1e-4 && d.wet > .5) d.lid0 = { b, t: this.t }; if (q.x !== x || q.y !== y || q.z !== z) touch(this, q, d, x, y, z, (p, o) => b.velAt(p, o), false, false); });
  // footing(d): how far above what is under them, for the last reach of a fall
  wrap('footing', old => function (d) { const g = old.call(this, d); d.gapNear = 0; if (!g && d.fallT > .3) { const h = d.f.hip; let best = 0; for (const v of this.decks) { if (v.gone || !v.floor || Math.abs(h.x - v.pos.x) + Math.abs(h.z - v.pos.z) > (v.span ? v.span * 1.1 : v.half * 1.5) + 2) continue; const l = v.local(h, c2), f = v.floor(l.x, l.y, l.z); if (f < -50) continue; const gap = l.y - f - d.tall; if (gap > 0 && gap < 6 && (!best || gap < best)) best = gap; } d.gapNear = best; } return g; });
}
// sim.js's own: fell(d) runs once a step for every body; step() is where the first step of a game sets the rest up (ships.js is not loaded yet when this file is read)
const fell0 = Sim.prototype.fell; Sim.prototype.fell = function (d) { fell0.call(this, d); each(this, d); };
const step0 = Sim.prototype.step; Sim.prototype.step = function (inp) { if (!done) { done = true; install(); } return step0.call(this, inp); };
Object.assign(Rescue, { limpBody: limp, fallingAwake: falling });
})();
