// One hand for everybody: bare, or in the glove of the job. Standalone: nothing in the game loads this file yet (see handover/tools/hand/FITTING.md).
// The wrist is at the origin, the fingers run along +y and the palm faces -z, as the game's space glove has it. A right hand has its thumb on -x; a left hand is its mirror.
// Sizes are metres on a figure of scale 1.2 (the group is scaled by S / 1.2 and by the glove's own bulk), the shape is the approved sheet's (rc-grip 48f1b95, hands-new.png):
// fingers apart, each one skin from palm to tip, a wrist 70 in 100 of the palm's width and wider than deep, the hand a sixth shorter than the first try.
// New here: every finger has its three joints and the thumb its base, and the fingers shut on what is held until they touch it (Hand.solve), never through it.
(function (root) {
'use strict';
const T = root.THREE, PI = Math.PI, DEG = PI / 180, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = .84;
const YELLOW = 0xffd21f, STEEL = 0x9aa6af;
// pad: how thick the glove is over the skin. sc: how much bigger the whole gloved hand is drawn. col: the glove's colour (bare: the wearer's skin)
const GLOVES = {
  bare:    { pad: 0,     sc: 1,    name: 'Bare hand' },
  rescue:  { pad: .0016, sc: 1.02, col: 0x1d2026, name: 'Rescue glove' },
  flight:  { pad: .0012, sc: 1.02, col: 0x6e7652, name: 'Flight glove' },
  fire:    { pad: .0034, sc: 1.13, col: 0x2c2e33, name: 'Fire glove' },
  medical: { pad: .0005, sc: 1,    col: 0x4f8fe0, name: 'Medical glove' },
  space:   { pad: .003,  sc: 1.06, col: 0xc9d2d8, name: 'Space suit glove' },
};
const SKINS = [0xf0b48a, 0x8d5a3a, 0xf6c6a2, 0xb97a50, 0xe0a37c, 0x7a4a2e, 0xc98a5e, 0xf2b08c]; // every skin the game's ordinary people have
// from the forefinger: across the palm, where the knuckle is, the finger's length (both before the shortening), how thick
const FING = [[-.0375, .128, .099, .0112], [-.0125, .134, .11, .0116], [.0125, .13, .103, .0108], [.0375, .12, .083, .0096]], PHAL = [.44, .29, .27], BACK = .022;
const PALM = [[-.012, .07, .046], [.014, .076, .045], [.05, .09, .04], [.095, .1, .031], [.124, .098, .028], [.138, .086, .019]]; // along the hand, how wide, how deep
const THUMB = { at: [-.036, .02, -.008], L: [.024, .026, .024], r0: .0128, r1: .0102, back: .012 };
// Joint limits in degrees, inside what a hand does. Finger: spread at the knuckle, then the three bends. Thumb: out to the side in the palm's plane, forward out of the palm, turned to face the fingers, then its two bends
const LIMITS = { finger: { spread: [-20, 20], mcp: [-20, 90], pip: [0, 110], dip: [0, 80] }, thumb: { side: [0, 60], fwd: [0, 70], turn: [-30, 90], mcp: [0, 60], ip: [-10, 80] },
  wrist: { bend: [-70, 80], side: [-20, 30] } }; // the wrist: bent towards the palm (back of the hand: negative), and tipped towards the little finger (thumb: negative). Turning the hand over is the forearm's: 85 each way
const WK = ['bend', 'side'];
// a point of the hand turned about the wrist by part w of the bend and the tip
function turn(x, y, z, b, sd, out, o) { const cs = Math.cos(sd), ss = Math.sin(sd), x1 = x * cs + y * ss, y1 = -x * ss + y * cs, cb = Math.cos(b), sb = Math.sin(b); out[o] = x1; out[o + 1] = y1 * cb + z * sb; out[o + 2] = -y1 * sb + z * cb; }
function unturn(x, y, z, b, sd, out, o) { const cb = Math.cos(b), sb = Math.sin(b), y1 = y * cb - z * sb, z1 = y * sb + z * cb, cs = Math.cos(sd), ss = Math.sin(sd); out[o] = x * cs - y1 * ss; out[o + 1] = x * ss + y1 * cs; out[o + 2] = z1; }
const FK = ['spread', 'mcp', 'pip', 'dip'], TK = ['side', 'fwd', 'turn', 'mcp', 'ip'];
// near: before the wearer's own eyes. mid: a crew mate. far: beyond about 10 m, no outline
const LODS = { near: { n: 7, m: 2, tips: [.55, 1.05], palm: 12, ball: [10, 6], line: true }, mid: { n: 5, m: 1, tips: [.8], palm: 8, ball: [8, 5], line: true }, far: { n: 4, m: 1, tips: [], palm: 6, ball: null, line: false } };

// ---------- the shape, for a right hand of scale 1 ----------
const lays = {};
function layout(kind) {
  if (lays[kind]) return lays[kind]; const G = GLOVES[kind], pad = G.pad, d = [0, 1, 2].map(i => Math.max(.025, FING[i][3] + FING[i + 1][3] + 2 * pad + .0008)), w = d[0] + d[1] + d[2], wf = w / .075;
  const x = [-w / 2, -w / 2 + d[0], -w / 2 + d[0] + d[1], w / 2]; /* padded fingers stand further apart, so that side by side they do not run into each other */
  const wide = y => 1 + (wf - 1) * Math.min(1, Math.max(0, (y - .014 * Q) / (.081 * Q)));
  const rings = [[-.02, 0, 0], ...PALM, [.144, 0, 0]].map(([y, pw, t]) => ({ y: y * Q, a: pw ? pw / 2 * wide(y * Q) + pad : 1e-4, b: t ? t / 2 + pad : 1e-4 }));
  const fingers = FING.map(([, ky, L, r], f) => ({ K: V(x[f], ky * Q, .001), L: PHAL.map(p => p * L * Q), r0: r + pad, r1: r * .8 + pad, back: BACK, f }));
  const thumb = { K: V(...THUMB.at), L: THUMB.L, r0: THUMB.r0 + pad, r1: THUMB.r1 + pad, back: THUMB.back };
  const ball = { c: V(-.028, .046 * Q, -.011), r: [.02 + pad, (.02 + pad) * 1.55 * Q, (.02 + pad) * .85] }, zp = -(.0195 + pad), zb = .018 + pad, B = [], O = [];
  // trims: boxes [w, h, d, x, y, z, colour] and ovals [y0, y1, w0, w1, t0, t1, colour, outlined]
  if (kind === 'bare') O.push([-.06, -.004, .07, .07, .048, .046, null, true]);
  if (kind === 'medical') { O.push([-.07, -.004, .072, .072, .05, .048, null, true]); O.push([-.072, -.062, .08, .08, .057, .057, 0x6aa5ee, false]); }
  if (kind === 'rescue') { O.push([-.075, -.004, .078, .074 + 2 * pad, .054, .05, null, true]); O.push([-.042, -.024, .083, .082, .059, .058, YELLOW, false]); B.push([.072 * wf, .07 * Q, .004, 0, .07 * Q, zp, 0x3d434d]); }
  if (kind === 'flight') { O.push([-.105, -.004, .09, .075, .066, .051, null, true]); B.push([.076 * wf, .08 * Q, .004, 0, .07 * Q, zp, 0xb9b3a4]); B.push([.03, .008, .003, 0, -.02, .027, 0x3d434d]); }
  if (kind === 'fire') { O.push([-.1, -.006, .112, .088, .09, .062, 0xb48b4c, true]); B.push([.088 * wf, .036, .012, 0, .11 * Q, zb - .003, 0xb48b4c]); B.push([.08 * wf, .06 * Q, .004, 0, .07 * Q, zp, 0x44403a]); }
  if (kind === 'space') { B.push([.07 * wf, .055 * Q, .008, 0, .068 * Q, zb - .002, STEEL]); B.push([.082 * wf, .02, .005, 0, .104 * Q, zp + .003, 0x7f8a94]); }
  const L = lays[kind] = { kind, pad, sc: G.sc, x, wf, rings, fingers, thumb, ball, boxes: B, ovals: O, ring: kind === 'space' ? { r0: .066, r1: .072, d: .031, y0: -.033, y1: .017 } : null } /* the suit's wrist ring: as wide as the approved one, no deeper than the ball of the thumb, so a flat hand lies flat */;
  // how far the palm side is from a point: the palm's skin, the ball of the thumb and whatever the glove has on its palm
  const el = (x, y, z, a, b) => { const k = Math.hypot(x / a, z / b); if (k < 1e-6) return -Math.min(a, b); return (k - 1) / Math.hypot(x / (a * a), z / (b * b)) * k; };
  L.palm = (x, y, z) => { const R = rings, n = R.length; let d;
    if (y <= R[0].y) d = Math.hypot(x, y - R[0].y, z); else if (y >= R[n - 1].y) d = Math.hypot(x, y - R[n - 1].y, z);
    else { let i = 0; while (y > R[i + 1].y) i++; const t = (y - R[i].y) / (R[i + 1].y - R[i].y); d = el(x, y, z, R[i].a + (R[i + 1].a - R[i].a) * t, R[i].b + (R[i + 1].b - R[i].b) * t); d = Math.max(d, R[0].y - y, y - R[n - 1].y); }
    const c = ball.c, r = ball.r, px = (x - c.x) / r[0], py = (y - c.y) / r[1], pz = (z - c.z) / r[2], k = Math.hypot(px, py, pz); d = Math.min(d, k < 1e-6 ? -r[2] : (k - 1) / Math.hypot(px / r[0], py / r[1], pz / r[2]) * k);
    for (const [w, h, dd, bx, by, bz] of B) { if (bz > 0) continue; const qx = Math.abs(x - bx) - w / 2, qy = Math.abs(y - by) - h / 2, qz = Math.abs(z - bz) - dd / 2; d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0)); }
    return d; };
  // points all over the palm side, to lay a held thing against
  const pts = L.pts = []; for (let y = rings[0].y + .002; y < rings[rings.length - 1].y; y += .003) { let i = 0; while (y > rings[i + 1].y) i++; const t = (y - rings[i].y) / (rings[i + 1].y - rings[i].y), a = rings[i].a + (rings[i + 1].a - rings[i].a) * t, b = rings[i].b + (rings[i + 1].b - rings[i].b) * t; for (let j = 0; j <= 24; j++) { const u = PI * j / 24; pts.push([a * Math.cos(u), y, -b * Math.sin(u)]); } }
  for (let i = 1; i < 10; i++) for (let j = 0; j < 16; j++) { const p = PI * i / 10, u = 2 * PI * j / 16; pts.push([ball.c.x + ball.r[0] * Math.sin(p) * Math.cos(u), ball.c.y + ball.r[1] * Math.cos(p), ball.c.z + ball.r[2] * Math.sin(p) * Math.sin(u)]); }
  for (const [w, h, dd, bx, by, bz] of B) if (bz < 0) for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) pts.push([bx + (i / 8 - .5) * w, by + (j / 8 - .5) * h, bz - dd / 2]);
  return L;
}
// A digit as rings from its root to its tip: one skin, round at each joint. K: the first joint; u: the way it points when straight; w: the way it bends; L: the lengths past each joint; th: the bends
function spine(K, u, w, r0, r1, L, th, m, back, tips) {
  const s = V().crossVectors(w, u).normalize(), R = [], n = L.length; let tot = back; for (const l of L) tot += l;
  const H = a => u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)), M = a => u.clone().multiplyScalar(-Math.sin(a)).addScaledVector(w, Math.cos(a));
  const ring = (p, a, f, q, seg) => { const r = (r0 + (r1 - r0) * f) * q; R.push({ c: p, a: s.clone().multiplyScalar(r), b: M(a).multiplyScalar(r * .9), r, seg }); };
  let a = 0, P = K.clone(), along = back; const J = []; ring(K.clone().addScaledVector(u, -back), 0, 0, 1, -1);
  // each joint turns about the crease on its inner side, so the skin there closes to a line and never folds through itself, and the outside of the joint is round
  for (let i = 0; i < n; i++) { const t = th[i], f = along / tot, r = (r0 + (r1 - r0) * f) * .9, at = Math.abs(t), tl = Math.min(r * Math.tan(at / 2), .45 * (i ? L[i - 1] : back), .45 * L[i]), rho = at > 1e-4 ? tl / Math.tan(at / 2) : 0, sg = t < 0 ? -1 : 1;
    J.push([P.clone(), r / .9]); const C = P.clone().addScaledVector(H(a), -tl).addScaledVector(M(a), rho * sg); for (let j = 0; j <= m; j++) { const b = a + t * j / m; ring(C.clone().addScaledVector(M(b), -rho * sg), b, f, 1, j ? i : i - 1); }
    a += t; P.addScaledVector(H(a), L[i]); along += L[i]; }
  const h = H(a), E = P.clone().addScaledVector(h, -r1); ring(E, a, 1, 1, n - 1); for (const al of tips) ring(E.clone().addScaledVector(h, r1 * Math.sin(al)), a, 1, Math.cos(al), n - 1);
  J.push([P.clone(), r1]); return { R, tip: P, s, J };
}
const fan = f => (f - 1.5) * .085; // how the open fingers stand apart, in radians at each knuckle
function fingerSpine(L, f, q, lod) { const F = L.fingers[f], b = q[0]; return spine(F.K, V(Math.sin(b), Math.cos(b), 0), V(0, 0, -1), F.r0, F.r1, F.L, [q[1], q[2], q[3]], lod.m, F.back, lod.tips); }
function thumbFrame(q) { const d = V(-Math.sin(q[0]) * Math.cos(q[1]), Math.cos(q[0]) * Math.cos(q[1]), -Math.sin(q[1])), w0 = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), e = V().crossVectors(w0, d); return [d, w0.multiplyScalar(Math.cos(q[2])).addScaledVector(e, Math.sin(q[2]))]; }
function thumbSpine(L, q, lod) { const B = L.thumb, [d, w] = thumbFrame(q); return spine(B.K, d, w, B.r0, B.r1, B.L, [0, q[3], q[4]], lod.m, B.back, lod.tips); }
// balls along a digit, every 3 mm, that fill its skin: [x, y, z, r, which part of the digit]
function balls(sp) { const R = sp.R, out = []; for (let i = 0; i < R.length - 1; i++) { const A = R[i], B = R[i + 1], n = Math.max(1, Math.ceil(A.c.distanceTo(B.c) / .003)); for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; out.push([A.c.x + (B.c.x - A.c.x) * t, A.c.y + (B.c.y - A.c.y) * t, A.c.z + (B.c.z - A.c.z) * t, A.r + (B.r - A.r) * t, t > 0 ? B.seg : A.seg]); } } return out; }

// ---------- poses ----------
const deg = (...a) => a.map(v => v * DEG);
const POSES = {
  open:    { f: [0, 1, 2, 3].map(f => [fan(f), ...deg(2, 4, 2)]), t: deg(45, 14, -20, 4, 6), w: [0, 0] },
  relaxed: { f: [0, 1, 2, 3].map(f => [fan(f) * .5, ...deg(22 + f * 5, 34 + f * 5, 16 + f * 3)]), t: deg(32, 28, 10, 14, 20), w: [0, 0] },
};
const clone = p => ({ f: p.f.map(a => a.slice()), t: p.t.slice(), w: (p.w || [0, 0]).slice() });
function mix(a, b, t) { return { f: a.f.map((q, i) => q.map((v, j) => v + (b.f[i][j] - v) * t)), t: a.t.map((v, j) => v + (b.t[j] - v) * t), w: [0, 1].map(j => { const u = (a.w || [0, 0])[j]; return u + ((b.w || [0, 0])[j] - u) * t; }) }; }

// ---------- what is held, as a distance from its surface (inside it: negative), in the hand's own space at scale 1 ----------
// Every kind is laid on the palm by sliding it in from in front until it touches. D: how far in front of the palm's middle plane it ended up.
function thing(L, held, k) {
  const t = held.type, yk = Math.min(...L.fingers.map(F => F.K.y - F.r0));
  if (t === 'flat') return { sdf: D => (x, y, z) => z + D, anchor: D => ({ type: t, at: [0, .06, -D], normal: [0, 0, 1] }) };
  if (t === 'ledge') { const y0 = yk - .0006, th = held.t ? held.t / k : 0; /* a lip of that thickness, or solid below */
    return { sdf: D => (x, y, z) => { const a = y - y0, b = z + D, o = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); return th ? Math.max(o, (y0 - th) - y) : o; }, anchor: D => ({ type: t, at: [0, y0, -D], top: [0, 1, 0], face: [0, 0, 1], t: th }) }; }
  if (t === 'hook') { const r = (held.r || .018) / k, R = (held.R || .05) / k, y = .084 + .4 * r, x1 = L.x[3] + L.fingers[3].r0 + .012 + r; /* the shank lies across the palm; the hook bends away past the little finger, clear of the hand */
    return { sdf: D => (px, py, pz) => { const z = -D - r, dy = py - y, dz = pz - z, a = Math.hypot(Math.min(px - -.2, 0) + Math.max(px - x1, 0), dy, dz) - r; const qx = px - x1, qz = pz - (z - R); let u = Math.atan2(qx, qz); if (u < 0) u += 2 * PI; u = Math.min(u, 1.5 * PI); const cx = x1 + R * Math.sin(u), cz = z - R + R * Math.cos(u); return Math.min(a, Math.hypot(px - cx, dy, pz - cz) - r); },
      anchor: D => ({ type: t, at: [0, y, -D - r], axis: [1, 0, 0], r, R, bend: [x1, y, -D - r - R] }) }; }
  // a bar across the palm: rail, wire, rope, hose, tool handle, somebody's wrist or forearm. Round, or wider (along the hand) than deep
  let ry, rz; if (t === 'wrist') { ry = (held.w || .07) / 2 / k; rz = (held.d || .046) / 2 / k; } else ry = rz = (held.r || .02) / k;
  if (held.along) { const r = ry; /* a round thing lying the way the fingers point: a thigh under a resting hand */ return { sdf: D => (px, py, pz) => Math.hypot(px, pz + D + r) - r, anchor: D => ({ type: t, at: [0, .06, -D - r], axis: [0, 1, 0], ry: r, rz: r }) }; }
  const y = .084 + .4 * ry;
  return { sdf: D => (px, py, pz) => { const a = py - y, b = pz + D + rz, q = Math.hypot(a / ry, b / rz); return q < 1e-6 ? -Math.min(ry, rz) : (q - 1) / Math.hypot(a / (ry * ry), b / (rz * rz)) * q; }, anchor: D => ({ type: t, at: [0, y, -D - rz], axis: [1, 0, 0], ry, rz }) };
}
const EPS = .0003; // the skin stops this far short of what it holds
// Shuts one hand of this glove on what is held. Returns the joint angles (radians) and where the held thing lies in the hand's space at scale 1 (a right hand).
// held: { type: 'bar' | 'rope' | 'wire' | 'hose' | 'tool' (r: its radius in metres), 'wrist' (w, d: across and through), 'hook' (r, R), 'flat', 'ledge' (t: a lip's thickness, optional), 'fist', 'point' }
// k: the hand's scale, so a 2 cm rail is 2 cm in a small hand and in a big glove alike
const solved = new Map();
function solve(kind, held, k = GLOVES[kind].sc) {
  if (typeof held === 'string') held = { type: held }; const key = kind + JSON.stringify(held) + k.toFixed(3); if (solved.has(key)) return solved.get(key);
  const L = layout(kind), t = held.type, lod = LODS.near, none = t === 'fist' || t === 'point' || !t, Th = none ? null : thing(L, held, k);
  let D = 0, sdf = () => 1; if (Th) { let lo = -.05, hi = .4; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, f = Th.sdf(m); let ok = true; for (const p of L.pts) if (f(p[0], p[1], p[2]) < 0) { ok = false; break; } ok ? hi = m : lo = m; } D = hi; sdf = Th.sdf(D); }
  const placed = [], pose = { f: [], t: null };
  const blocked = (B, far = 1) => { for (const b of B) { if (b[4] < 0) continue; if (sdf(b[0], b[1], b[2]) - b[3] < EPS) return true; if (b[4] >= far && L.palm(b[0], b[1], b[2]) - b[3] < 0) return true; for (const P of placed) for (const o of P) { if (o[4] < 0) continue; const dx = b[0] - o[0], dy = b[1] - o[1], dz = b[2] - o[2], rr = b[3] + o[3]; if (dx * dx + dy * dy + dz * dz < rr * rr) return true; } } return false; };
  // one joint after another is shut until the digit touches something: the held thing, the palm, a digit already shut
  const shut = (q, stages, make, far) => { for (const [put, from, to] of stages) { const test = v => { put(q, v); return blocked(balls(make(q)), far); }; if (test(from)) { put(q, from); continue; } const n = Math.max(1, Math.ceil(Math.abs(to - from) / DEG)); let ok = from, hit = null;
    for (let j = 1; j <= n; j++) { const v = from + (to - from) * j / n; if (test(v)) { hit = v; break; } ok = v; } if (hit !== null) for (let j = 0; j < 10; j++) { const m = (ok + hit) / 2; test(m) ? hit = m : ok = m; } put(q, ok); } return q; };
  const FL = LIMITS.finger, TL = LIMITS.thumb, flatish = t === 'flat' || t === 'ledge';
  const one = i => (q, v) => { q[i] = v; };
  for (let f = 0; f < 4; f++) { const q = [t === 'flat' ? fan(f) * .6 : 0, 0, 0, 0], mk = q => fingerSpine(L, f, q, lod);
    if (!(t === 'point' && f === 0)) { shut(q, [[one(1), 0, FL.mcp[1] * DEG]], mk); const back = Math.min(q[1], 5 * DEG); q[1] -= back; /* eased off a little, so the next joint has room to bend where the finger already lies on the thing; brought back on at the end */ /* the two end joints bend together as they do on a hand, then each goes on alone until it touches */
      shut(q, [[(q, v) => { q[2] = v; q[3] = Math.min(FL.dip[1] * DEG, v * .67); }, 0, FL.pip[1] * DEG]], mk); shut(q, [[one(2), q[2], FL.pip[1] * DEG]], mk); shut(q, [[one(3), q[3], FL.dip[1] * DEG]], mk); if (back) shut(q, [[one(1), q[1], q[1] + back]], mk); }
    pose.f.push(q); placed.push(balls(mk(q))); }
  // the thumb last: from the first place where it is clear, brought round until it meets the held thing or the fingers, then bent on to it
  const tk = q => thumbSpine(L, q, lod), thin = none || t === 'wire' || t === 'rope' || (held.r && held.r / k < .012), free = q => !blocked(balls(tk(q)), 2);
  const tries = flatish ? [[35, 0, -20, 40], [50, 0, -20, 40]] : [...(thin ? [[22, 70, 35, 8, 20, 25]] : []), [14, 70, 80, 8, 25, 35], [30, 70, 60, 8, 25, 35], [45, 60, 40, 8, 20, 30], [45, 60, 40, 8], [60, 40, 20, 70], [60, 15, 0, 70], [60, 0, -20, 70]]; /* out to the side, forward, turned, where forward ends, and how far the two joints are bent before it comes round */
  let tq = null, goal = 0; for (const [a, b, c, g, m0 = 0, i0 = 0] of tries) { const q = deg(a, b, c, m0, i0); if (free(q)) { tq = q; goal = g * DEG; break; } } if (!tq) { tq = deg(60, 0, -20, 0, 0); goal = tq[1]; }
  pose.t = shut(tq, [[one(1), tq[1], goal]], tk, 2); shut(tq, [[one(3), tq[3], TL.mcp[1] * DEG]], tk, 2); shut(tq, [[one(4), tq[4], TL.ip[1] * DEG]], tk, 2);
  pose.w = [0, 0]; if (flatish || held.along) { /* a hand pressed flat bends back at the wrist until the cuff and the forearm behind it are off the surface */ const G = build(kind, 'near', 0xffffff), tmp = [0, 0, 0]; for (let e = 0; e <= 60; e += 2) { let pen = 0; for (let v = 0; v < G.still; v++) { const w = G.Wt[v]; if (w >= 1) continue; unturn(G.P[v * 3], G.P[v * 3 + 1], G.P[v * 3 + 2], -e * DEG * (1 - w), 0, tmp, 0); pen = Math.max(pen, -sdf(tmp[0], tmp[1], tmp[2])); } pose.w = [-e * DEG, 0]; if (pen < .0005) break; } }
  const out = { pose, anchor: Th ? Th.anchor(D) : null, sdf: Th ? sdf : null, kind, held, k }; solved.set(key, out); return out;
}
// the closed fist of every glove, worked out ahead by handover/tools/body/hand-fists.js (which also says when this table is out of date): the game never works one out while it is played
const FISTS = {"bare":{"f":[[0,1.4835298641951802,1.6658344538289436,1.116098002707579],[0,1.4835298641951802,1.6121626753748795,1.0801489925011694],[0,1.4835298641951802,1.5830681730979816,1.0606720630716255],[0,1.4835298641951802,1.6016122964004214,1.0730968495649993]],"t":[0.3839724354387525,0.7705696824478869,0.6108652381980153,0.3490999388608189,0.4363493572295589],"w":[0,0]},"rescue":{"f":[[0,1.4835298641951802,1.3717197089892936,0.9190688488285108],[0,1.4835298641951802,1.430181421238713,0.9582544580179009],[0,1.4835298641951802,1.3975757652139373,0.9363643713102845],[0,1.4835298641951802,1.2682100942689658,0.8497174429282258]],"t":[0.3839724354387525,0.9221951612148944,0.6108652381980153,0.3491169830917954,0.4363323129985824],"w":[0,0]},"flight":{"f":[[0,1.4835298641951802,1.3822359995017983,0.9260981196662049],[0,1.4835298641951802,1.442282825232033,0.9663462871987705],[0,1.4835298641951802,1.4104101133059648,0.9449917263591702],[0,1.4835298641951802,1.2805671617269332,0.8580139123819469]],"t":[0.3839724354387525,0.908099582197323,0.6108652381980153,0.3490999388608189,0.4363323129985824],"w":[0,0]},"fire":{"f":[[0,1.4835298641951802,1.3073432204508926,0.8759088249212332],[0,1.4835298641951802,1.3753501301872895,0.9215177051673346],[0,1.4835298641951802,1.3391140951312352,0.8972232492658727],[0,1.4835298641951802,1.1358957291983405,0.9243466224611484]],"t":[0.3839724354387525,0.9752538522447611,0.6108652381980153,0.3490999388608189,0.4363664014605354],"w":[0,0]},"medical":{"f":[[0,1.4835298641951802,1.6464215796376587,1.1031192989445038],[0,1.4835298641951802,1.5951351355852963,1.0687293577469095],[0,1.4835298641951802,1.5654097894328411,1.0488135147354805],[0,1.4835298641951802,1.579522973054868,1.0583299011766907]],"t":[0.3839724354387525,0.7875286922695116,0.6108652381980153,0.3490999388608189,0.4363664014605354],"w":[0,0]},"space":{"f":[[0,1.4835298641951802,1.386224349550301,0.9287872229475225],[0,1.4835298641951802,1.4392659963491912,0.9643250908033347],[0,1.4835298641951802,1.412864482566582,0.9466360919989322],[0,1.3017020081378021,0.7864549057179917,1.3962634015954636]],"t":[0.3839724354387525,0.9363418729253954,0.6108652381980153,0.3490999388608189,0.4363664014605354],"w":[0,0]}};
function named(kind, name) { return POSES[name] ? clone(POSES[name]) : name === 'fist' && FISTS[kind] ? clone(FISTS[kind]) : clone(solve(kind, name).pose); }

// ---------- drawing ----------
let paint = null, ink = null;
function mats() { if (paint) return; const A = root.Art; let steps = A && A.steps; if (!steps) { steps = new T.DataTexture(new Uint8Array([95, 165, 225, 255]), 4, 1, T.RedFormat); steps.minFilter = steps.magFilter = T.NearestFilter; steps.needsUpdate = true; }
  paint = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
  ink = A && A.lineMat || new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying float d;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);d=-p.z;p.xyz+=n*clamp(d*.0026,.012,.09);gl_Position=projectionMatrix*p;}', fragmentShader: 'void main(){gl_FragColor=vec4(.005,.014,.027,1.);}' }); }
// for whatever is drawn beside a hand in the tools: the game's own paint and outline when the game is loaded, the same made here when it is not
const toons = {}; function toon(c) { mats(); const A = root.Art; return A && A.toon ? A.toon(c) : toons[c] || (toons[c] = new T.MeshToonMaterial({ color: c, gradientMap: paint.gradientMap })); }
function piece(geo, c, line = true) { const m = new T.Mesh(geo, toon(c)); if (line) m.add(new T.Mesh(geo, ink)); return m; }
// the whole hand as one list of corners: the still parts once, the digits rewritten whenever they bend
// one skin per glove, detail, colour and cuff, made once and shared by every hand that wears it. P is scratch: each hand writes its pose there and copies it out at once. posed: the finished points and normals of each named pose, by side
const built = new Map();
function build(kind, lodName, col, cuff) { const key = kind + '|' + lodName + '|' + col + '|' + cuff; let B = built.get(key); if (!B) { B = build0(kind, lodName, col, cuff); B.posed = {}; built.set(key, B); } return B; }
function build0(kind, lodName, col, cuff) {
  const L = layout(kind), lod = LODS[lodName], P = [], C = [], I = [], IL = [], c = new T.Color(), parts = [];
  const tube = (R, n, p0, p1, colr, line, name) => { const v0 = P.length / 3, i0 = I.length; c.set(colr); for (const r of R) for (let j = 0; j < n; j++) { const t = j / n * 2 * PI, x = Math.cos(t), y = Math.sin(t); P.push(r.c.x + r.a.x * x + r.b.x * y, r.c.y + r.a.y * x + r.b.y * y, r.c.z + r.a.z * x + r.b.z * y); C.push(c.r, c.g, c.b); }
    for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < n; j++) { const j1 = (j + 1) % n, p = v0 + i * n + j, q = v0 + i * n + j1; I.push(p, q, p + n, q, q + n, p + n); }
    if (p0) { const k = P.length / 3; P.push(p0.x, p0.y, p0.z); C.push(c.r, c.g, c.b); for (let j = 0; j < n; j++) I.push(k, v0 + (j + 1) % n, v0 + j); } if (p1) { const k = P.length / 3, o = v0 + (R.length - 1) * n; P.push(p1.x, p1.y, p1.z); C.push(c.r, c.g, c.b); for (let j = 0; j < n; j++) I.push(k, o + j, o + (j + 1) % n); }
    if (line && lod.line) for (let i = i0; i < I.length; i++) IL.push(I[i]); const part = { name, v0, v1: P.length / 3, n, rings: R.length }; parts.push(part); return part; };
  const oval = (y, w, t) => ({ c: V(0, y, 0), a: V(w / 2, 0, 0), b: V(0, 0, -t / 2) }), main = col;
  tube(L.rings.slice(1, -1).map(r => ({ c: V(0, r.y, 0), a: V(r.a, 0, 0), b: V(0, 0, -r.b) })), lod.palm, V(0, L.rings[0].y, 0), V(0, L.rings[L.rings.length - 1].y, 0), main, true, 'palm');
  if (lod.ball) { const [na, nb] = lod.ball, b = L.ball, R = []; for (let i = 1; i < nb; i++) { const p = PI * i / nb; R.push({ c: V(b.c.x, b.c.y - b.r[1] * Math.cos(p), b.c.z), a: V(b.r[0] * Math.sin(p), 0, 0), b: V(0, 0, -b.r[2] * Math.sin(p)) }); } tube(R, na, V(b.c.x, b.c.y - b.r[1], b.c.z), V(b.c.x, b.c.y + b.r[1], b.c.z), main, false, 'ball'); }
  for (const [y0, y1, w0, w1, t0, t1, oc, line] of L.ovals) { const colr = oc ?? main, plain = oc === null || oc === undefined; if (!plain && lodName === 'far' && !line) continue; tube([oval(y0, w0, t0), oval(y1, w1, t1)], lod.palm, line ? V(0, y0 - .006, 0) : null, null, colr, line, 'cuff'); }
  if (L.ring) { const g = L.ring; tube([{ c: V(0, g.y0, 0), a: V(g.r0, 0, 0), b: V(0, 0, -g.d) }, { c: V(0, g.y1, 0), a: V(g.r1, 0, 0), b: V(0, 0, -g.d) }], lod.palm, V(0, g.y0, 0), V(0, g.y1, 0), cuff ?? main, false, 'cuff'); }
  if (lodName !== 'far') for (const [w, h, d, x, y, z, colr] of L.boxes) { const v0 = P.length / 3; c.set(colr); for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const k = P.length / 3, u = (ax + 1) % 3, v = (ax + 2) % 3, hs = [w / 2, h / 2, d / 2], o = [x, y, z];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = o[ax] + s * hs[ax]; p[u] = o[u] + a * hs[u]; p[v] = o[v] + b * hs[v]; P.push(...p); C.push(c.r, c.g, c.b); } s > 0 ? I.push(k, k + 1, k + 2, k, k + 2, k + 3) : I.push(k, k + 2, k + 1, k, k + 3, k + 2); } parts.push({ name: 'trim', v0, v1: P.length / 3 }); }
  const still = P.length / 3, digits = [], pose0 = POSES.open, Wt = new Float32Array(still); /* how much of the wrist's bend each still corner takes: the cuff none, the palm all, the heel of the hand between */
  for (const pt of parts) for (let v = pt.v0; v < pt.v1; v++) Wt[v] = pt.name === 'cuff' ? 0 : Math.min(1, Math.max(0, (P[v * 3 + 1] + .01) / .022));
  for (let f = 0; f < 5; f++) { const sp = f < 4 ? fingerSpine(L, f, pose0.f[f], lod) : thumbSpine(L, pose0.t, lod), il0 = IL.length, part = tube(sp.R, lod.n, null, sp.tip, main, true, f < 4 ? 'finger' + f : 'thumb'); part.segs = sp.R.map(r => r.seg); digits.push(part); if (lod.line) { const skip = f === 4 ? 2 : 0, o = part.v0 + skip * lod.n; if (skip) IL.splice(il0, skip * lod.n * 6); /* the thumb's root is inside the palm: its outline there came through the palm's coarser skin as a stray line */ for (let j = 1; j < lod.n - 1; j++) IL.push(o, o + j + 1, o + j); /* and every outline's root end is shut */ } }
  return { L, lod, P: new Float32Array(P), C: new Float32Array(C), I, IL, parts, digits, still, Wt };
}
function write(G, pose) { const P = G.P, n = G.lod.n; for (let f = 0; f < 5; f++) { const sp = f < 4 ? fingerSpine(G.L, f, pose.f[f], G.lod) : thumbSpine(G.L, pose.t, G.lod); let o = G.digits[f].v0 * 3;
    for (const r of sp.R) for (let j = 0; j < n; j++) { const t = j / n * 2 * PI, x = Math.cos(t), y = Math.sin(t); P[o++] = r.c.x + r.a.x * x + r.b.x * y; P[o++] = r.c.y + r.a.y * x + r.b.y * y; P[o++] = r.c.z + r.a.z * x + r.b.z * y; } P[o++] = sp.tip.x; P[o++] = sp.tip.y; P[o++] = sp.tip.z; } }
// o.kind: bare, rescue, flight, fire, medical, space. o.side: 'R' or 'L'. o.color: the skin of a bare hand, or another colour for the glove. o.cuff: the space suit's wrist ring.
// o.S: the figure's scale (1.2 if left out). o.lod: near, mid or far. The group is this.g; put it at the wrist.
class Hand {
  constructor(o = {}) { mats(); const kind = this.kind = o.kind || 'bare', G = GLOVES[kind]; this.side = o.side === 'L' ? 'L' : 'R'; this.sx = this.side === 'L' ? -1 : 1; this.k = (o.S ?? 1.2) / 1.2 * G.sc; this.lodName = o.lod || 'mid';
    const col = o.color ?? G.col ?? SKINS[0], B = this.geo = build(kind, this.lodName, col, o.cuff), g = this.g = new T.Group(), q = this.q = new T.BufferGeometry(), flip = I => { if (this.sx > 0) return I; const out = I.slice(); for (let i = 0; i < out.length; i += 3) { const t = out[i + 1]; out[i + 1] = out[i + 2]; out[i + 2] = t; } return out; };
    this.pos = new T.BufferAttribute(new Float32Array(B.P.length), 3); q.setAttribute('position', this.pos); q.setAttribute('color', new T.BufferAttribute(B.C, 3)); q.setIndex(flip(B.I)); const m = this.mesh = new T.Mesh(q, paint); m.castShadow = m.receiveShadow = true; g.add(m); this.tris = B.I.length / 3;
    if (B.IL.length) { const ql = this.ql = new T.BufferGeometry(); ql.setAttribute('position', this.pos); ql.setIndex(flip(B.IL)); const l = this.line = new T.Mesh(ql, ink); g.add(l); this.tris += B.IL.length / 3; }
    g.scale.setScalar(this.k); m.frustumCulled = false; if (this.line) this.line.frustumCulled = false; this.held = null; this.named('open'); }
  // puts the joints where the pose says
  set(pose) { this.pose = pose; const B = this.geo, a = this.pos.array; write(B, pose); const w = pose.w || [0, 0], bent = w[0] || w[1]; for (let i = 0, v = 0; i < a.length; i += 3, v++) { const k = v < B.still ? B.Wt[v] : 1; if (bent && k) turn(B.P[i], B.P[i + 1], B.P[i + 2], w[0] * k, w[1] * k, a, i); else { a[i] = B.P[i]; a[i + 1] = B.P[i + 1]; a[i + 2] = B.P[i + 2]; } a[i] *= this.sx; } this.pos.needsUpdate = true; this.q.computeVertexNormals(); if (this.ql) this.ql.setAttribute('normal', this.q.attributes.normal); return this; }
  // 'open', 'relaxed', 'fist', 'point'
  named(name) { this.held = null; const B = this.geo, key = this.side + name, c = B.posed[key]; if (!c) { this.set(named(this.kind, name)); B.posed[key] = { pose: this.pose, pos: this.pos.array.slice(), nrm: this.q.attributes.normal.array.slice() }; return this; } /* a pose some hand like this one has taken before: its points and normals copied, nothing worked out */
    this.pose = clone(c.pose); this.pos.array.set(c.pos); this.pos.needsUpdate = true; let n = this.q.attributes.normal; if (n) { n.array.set(c.nrm); n.needsUpdate = true; } else { n = new T.BufferAttribute(c.nrm.slice(), 3); this.q.setAttribute('normal', n); } if (this.ql) this.ql.setAttribute('normal', n); return this; }
  // shuts on what is held (see solve) and says where that thing lies against this hand, in the group's parent's units before the group is turned: { at, axis, ... }
  grip(held) { const s = solve(this.kind, held, this.k); this.held = s; this.set(s.pose); return this.anchor(s); }
  anchor(s = this.held) { if (!s || !s.anchor) return null; const a = { ...s.anchor }, k = this.k, sx = this.sx, w = s.pose.w || [0, 0], q = [0, 0, 0], tw = p => { turn(p[0], p[1], p[2], w[0], w[1], q, 0); return q; }, v = p => { tw(p); return [q[0] * k * sx, q[1] * k, q[2] * k]; }, d = p => { tw(p); return [q[0] * sx, q[1], q[2]]; }; a.at = v(a.at); for (const n of ['axis', 'normal', 'top', 'face']) if (a[n]) a[n] = d(a[n]); if (a.bend) a.bend = v(a.bend); for (const n of ['r', 'R', 'ry', 'rz', 't']) if (a[n]) a[n] *= k; return a; }
  // moves a part of the way from the pose it has to another: for opening and shutting over a few frames
  ease(to, t) { return this.set(mix(this.pose, to, Math.min(1, t))); }
  dispose() { this.q.dispose(); if (this.ql) this.ql.dispose(); }
}

// ---------- measuring ----------
// How far any part of the hand is inside what it holds, or inside itself, in metres on the hand as drawn (scale k), and every joint against its limit.
// The corners of the drawn skin are measured, with the middle of every edge and face, and so are balls every 3 mm down the middle of each digit (a wire thinner than a face would slip between corners).
// Not counted as the hand inside itself: each digit's root where it grows out of the palm, a finger's first bone against the palm's far edge that it hinges on,
// and the thumb's first two bones against the ball of the thumb that they grow out of.
function measure(kind, held, lodName = 'near', k = GLOVES[kind].sc) {
  const none = typeof held === 'string' && POSES[held], s = none ? { pose: clone(POSES[held]), sdf: null } : solve(kind, held, k), pose = s.pose, G = build0(kind, lodName, 0xffffff), L = G.L, lod = G.lod; write(G, pose); const P = G.P, sdf = s.sdf, pw = pose.w || [0, 0]; if (pw[0] || pw[1]) for (let v = 0; v < G.still; v++) { const w = G.Wt[v]; if (w < 1) unturn(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], pw[0] * (1 - w), pw[1] * (1 - w), P, v * 3); } /* measured in the hand's own space: with the wrist bent it is the cuff that has moved */
  const out = { kind, lod: lodName, k, inHeld: { palm: 0, fingers: 0, thumb: 0 }, inSelf: 0, gap: { palm: null, digits: [] }, joints: [], over: [] };
  const each = (part, fn) => { const seen = fn; for (let v = part.v0; v < part.v1; v++) seen(P[v * 3], P[v * 3 + 1], P[v * 3 + 2], v); };
  // corners, edge middles and face middles of every triangle, by part
  const partOf = new Int16Array(P.length / 3); G.parts.forEach((p, i) => { for (let v = p.v0; v < p.v1; v++) partOf[v] = i; });
  if (sdf) { for (let i = 0; i < G.I.length; i += 3) { const a = G.I[i] * 3, b = G.I[i + 1] * 3, c = G.I[i + 2] * 3, nm = G.parts[partOf[G.I[i + 1]]].name, key = nm === 'thumb' ? 'thumb' : nm.startsWith('finger') ? 'fingers' : 'palm';
      for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3, 1 / 3, 1 / 3]]) { const d = -sdf(P[a] * u + P[b] * v + P[c] * w, P[a + 1] * u + P[b + 1] * v + P[c + 1] * w, P[a + 2] * u + P[b + 2] * v + P[c + 2] * w); if (d > out.inHeld[key]) out.inHeld[key] = d; } }
    let g = Infinity; for (const p of L.pts) g = Math.min(g, sdf(p[0], p[1], p[2])); out.gap.palm = g; }
  const B = [0, 1, 2, 3].map(f => balls(fingerSpine(L, f, pose.f[f], lod))); B.push(balls(thumbSpine(L, pose.t, lod)));
  B.forEach((bs, f) => { let g = Infinity; for (const b of bs) { if (b[4] < 0) continue; if (sdf) { const d = sdf(b[0], b[1], b[2]) - b[3]; g = Math.min(g, d); const key = f === 4 ? 'thumb' : 'fingers'; if (-d > out.inHeld[key]) out.inHeld[key] = -d; } } out.gap.digits.push(sdf ? g : null); });
  // the hand inside itself: a digit's skin inside the palm or inside another digit
  G.digits.forEach((part, f) => { const n = part.n; for (let v = part.v0; v < part.v1; v++) { const ring = Math.min(part.segs.length - 1, Math.floor((v - part.v0) / n)), seg = part.segs[ring]; if (seg < 0) continue; const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      if (seg >= (f === 4 ? 2 : 1)) out.inSelf = Math.max(out.inSelf, -L.palm(x, y, z)); for (let o = 0; o < 5; o++) { if (o === f) continue; for (const b of B[o]) { if (b[4] < 0) continue; const d = b[3] - Math.hypot(x - b[0], y - b[1], z - b[2]); if (d > out.inSelf) out.inSelf = d; } } } });
  const lim = (name, q, keys, Lm) => keys.forEach((kk, i) => { const v = q[i] / DEG, [lo, hi] = Lm[kk]; out.joints.push({ digit: name, joint: kk, deg: v, lo, hi }); if (v < lo - .01 || v > hi + .01) out.over.push(name + ' ' + kk + ' ' + v.toFixed(1)); });
  pose.f.forEach((q, f) => lim(['index', 'middle', 'ring', 'little'][f], q, FK, LIMITS.finger)); lim('thumb', pose.t, TK, LIMITS.thumb); lim('wrist', pw, WK, LIMITS.wrist);
  for (const kk of ['palm', 'fingers', 'thumb']) out.inHeld[kk] *= k; out.inSelf *= k; if (sdf) { out.gap.palm *= k; out.gap.digits = out.gap.digits.map(v => v * k); } out.pose = pose; out.anchor = s.anchor || null;
  return out;
}
// triangles in one hand of this glove at this level of detail, outline included
function count(kind, lodName) { const G = build(kind, lodName, 0xffffff); return { skin: G.I.length / 3, outline: G.IL.length / 3, all: (G.I.length + G.IL.length) / 3 }; }
// the hand's length from wrist to the tip of the middle finger, and its width, at scale k
function size(kind, k = GLOVES[kind].sc) { const L = layout(kind), F = L.fingers[1]; return { length: (F.K.y + F.L[0] + F.L[1] + F.L[2]) * k, width: L.rings[4].a * 2 * k, wrist: L.rings[1].a * 2 * k, wristDeep: L.rings[1].b * 2 * k }; }

// The hand as plain shapes for other measuring tools, in the wrist's space at scale k (a right hand; mirror x for a left): the palm as a box, the ball of the thumb, and every bone of every digit as a rod with a radius at each end
function shape(kind, pose, k = GLOVES[kind].sc) { const L = layout(kind), w = pose.w || [0, 0], q = [0, 0, 0], pt = p => { turn(p.x, p.y, p.z, w[0], w[1], q, 0); return [q[0] * k, q[1] * k, q[2] * k]; }, R = L.rings, y0 = R[1].y, y1 = R[R.length - 2].y, a = Math.max(...R.map(r => r.a)), b = Math.max(...R.map(r => r.b)), bones = [];
  for (let f = 0; f < 5; f++) { const sp = f < 4 ? fingerSpine(L, f, pose.f[f], LODS.near) : thumbSpine(L, pose.t, LODS.near); for (let i = 0; i < sp.J.length - 1; i++) bones.push({ digit: ['index', 'middle', 'ring', 'little', 'thumb'][f], bone: i, a: pt(sp.J[i][0]), b: pt(sp.J[i + 1][0]), ra: sp.J[i][1] * k, rb: sp.J[i + 1][1] * k }); }
  const X = pt(V(1, 0, 0)).map(v => v / k), Y = pt(V(0, 1, 0)).map(v => v / k), Z = pt(V(0, 0, 1)).map(v => v / k);
  return { palm: { at: pt(V(0, (y0 + y1) / 2, 0)), half: [a * k, (y1 - y0) / 2 * k, b * k], x: X, y: Y, z: Z }, ball: { at: pt(L.ball.c), r: L.ball.r.map(v => v * k) }, bones }; }
root.Hand = { shape, turn, toon, piece, Hand, make: o => new Hand(o), solve, named, measure, count, size, mix, layout, GLOVES, SKINS, LIMITS, LODS, POSES, DEG };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Hand;
})(typeof globalThis !== 'undefined' ? globalThis : this);
