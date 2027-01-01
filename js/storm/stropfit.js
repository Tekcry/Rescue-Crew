// Putting the strop on somebody, clipping them on, and the first moments of the lift. DRAWING ONLY, but for what sim.js fitting() does (the two of them turn to face each other):
// the sim's joint points are moved for one draw and put back. The strop and the hands are worked out from ONE path, so a hand is on the strop whenever the strop moves.
// TECHNIQUE (feedback/design/strop-fitting-technique.md, over the head; clip-on-and-lanyard.md, way 2), by the sim's own fit 0 to 1 (2 s, hurt 6 s). Run backwards it comes off again:
//   0 - .2    the right hand takes the strop off the hook or off the belt, the left steadies the hook and then takes the other side
//   .2 - .45  both hands lift it over; the casualty bows and dips to it, hands up through it
//   .45 - .7  down past the shoulders and in under the arms, the casualty's arms come down over it
//   .7 - 1    left hand holds the straps, right hand draws the keeper down to the chest
// then, once the sim has them on the hook: CLIP s for the left hand to hold the hook and the right to bring the ring up to it (the click), OWN s on the rescuer's own strap, and in the water the legs go round the outside of the casualty until the live pair hang takes over
(function () {
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, UPW = V(0, 1, 0), JS = ['aL', 'aR', 'fL', 'fR'];
const CLIP = .5, CLICK = .4, OWN = .4, SEP = 1.17 /* hips apart while the loop goes over, m */, REST = .97 /* and once it is on */, NEAR = .74 /* in the rescuer's legs */, OPEN = .34, END = .4 /* s for a limb to go back to the sim's pose */;
// where the front edge of the loop is, in the casualty's own trunk in body sizes: [fit, forward, up, tilt (1.57 hangs down, 0 level), how far opened 0-1]. The last is on them
const PATH = [[.2, .58, .56, 1.35, .45], [.3, .6, 1.02, .85, .35], [.37, .48, 1.2, .08, .6], [.43, .36, 1.2, -.1, 1], [.52, .36, .9, 0, 1], [.62, .33, .46, 0, .8], [.72, 0, 0, 0, 0]];
// the casualty's hands, in their own frame: [fit, out, up, forward]
const ARMS = [[0, .2, .2, .3], [.12, .18, .6, .4], [.24, .12, .96, .4], [.45, .12, 1, .36], [.56, .36, .82, .28], [.66, .4, .4, .24], [.8, .3, .02, .1], [1, .28, -.04, .04]];
const keys = (K, k, o) => { const n = K.length; if (k <= K[0][0]) { for (let c = 1; c < K[0].length; c++) o[c - 1] = K[0][c]; return o; } if (k >= K[n - 1][0]) { for (let c = 1; c < K[0].length; c++) o[c - 1] = K[n - 1][c]; return o; } let i = 0; while (k > K[i + 1][0]) i++;
  const A = K[Math.max(0, i - 1)], B = K[i], C = K[i + 1], D = K[Math.min(n - 1, i + 2)], h = C[0] - B[0], u = (k - B[0]) / h, u2 = u * u, u3 = u2 * u; for (let c = 1; c < B.length; c++) { const m0 = (C[c] - A[c]) / (C[0] - A[0]) * h, m1 = (D[c] - B[c]) / (D[0] - B[0]) * h; o[c - 1] = (2 * u3 - 3 * u2 + 1) * B[c] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * C[c] + (u3 - u2) * m1; } return o; };
const saved = [], framed = new Set(), flags = [], seen = new Set(), ST = new Map(), RS = new Map(), a = V(), b = V(), c = V(), e = V(), tg = V(), pole = V(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), M = new T.Matrix4(), K = [0, 0, 0, 0];
const keep = d => { if (seen.has(d)) return; seen.add(d); framed.add(d); for (const q of d.all) saved.push(q, q.x, q.y, q.z); flags.push(d, d.fist, d.palm); };
const loc = (d, x, y, z, o) => o.copy(d.f.hip).addScaledVector(d.f.right, x * d.S).addScaledVector(d.f.up, y * d.S).addScaledVector(d.f.fwd, z * d.S);
const move = (d, v, w) => { for (const q of d.all) { q.x += v.x * w; q.y += v.y * w; q.z += v.z * w; } d.frame(); };
// turn some of a body about a point
const turn = (d, list, at, quat) => { for (const q of list) { a.set(q.x - at.x, q.y - at.y, q.z - at.z).applyQuaternion(quat); q.x = at.x + a.x; q.y = at.y + a.y; q.z = at.z + a.z; } d.frame(); };
const upper = d => ['hd', 'nk', 'sL', 'sR', 'eL', 'eR', 'aL', 'aR'].map(j => d.p[j]);
// the whole body brought round its own chest to face a way, upright but for a lean
function face(d, fwd, lean, w) { if (w < .01) return; const f = d.f; a.copy(fwd).setY(0).normalize(); const up = V().copy(UPW).multiplyScalar(Math.cos(lean)).addScaledVector(a, Math.sin(lean)), fw = V().copy(a).multiplyScalar(Math.cos(lean)).addScaledVector(UPW, -Math.sin(lean));
  q0.setFromRotationMatrix(M.makeBasis(V().crossVectors(f.up, f.fwd), f.up, f.fwd)); q1.setFromRotationMatrix(M.makeBasis(V().crossVectors(up, fw), up, fw)); q1.multiply(q0.invert()); q0.identity().slerp(q1, w); turn(d, d.all, V().copy(f.c), q0); }
function limb(d, j, Tg, pl, w) { if (w < .005) return 0; const p = d.p, arm = j[0] === 'a', s = j[1], R = p[(arm ? 's' : 'h') + s], M2 = p[(arm ? 'e' : 'k') + s], E = p[j], l = arm ? d.D.arm : d.D.leg, l1 = l[0] * d.S, l2 = l[1] * d.S; a.set(Tg.x - R.x, Tg.y - R.y, Tg.z - R.z); let n = a.length() || .01; const want = n; a.divideScalar(n); n = clamp(n, (l1 + l2) * .32, (l1 + l2) * .985);
  const m = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)); pole.copy(pl).addScaledVector(a, -pl.dot(a)); if (pole.lengthSq() < 1e-4) pole.copy(d.f.fwd).addScaledVector(a, -d.f.fwd.dot(a)); pole.normalize();
  M2.x += (R.x + a.x * m + pole.x * h - M2.x) * w; M2.y += (R.y + a.y * m + pole.y * h - M2.y) * w; M2.z += (R.z + a.z * m + pole.z * h - M2.z) * w; E.x += (R.x + a.x * n - E.x) * w; E.y += (R.y + a.y * n - E.y) * w; E.z += (R.z + a.z * n - E.z) * w; return Math.max(0, want - n); }
const elbow = (d, s, o) => o.copy(d.f.up).multiplyScalar(-.8).addScaledVector(d.f.right, s * .7);
// a place on the loop as it is drawn: x across, y up, z back in the loop's own shape, in body sizes, through where the loop is now (L: front edge, tilt, scale)
const G = d => { const j = globalThis.Jacket.fit(d); return { w: j.w, d: j.d, b: j.b, y: .37 }; };
function onLoop(d, L, x, y, z, o) { const g = L.g, X = x * L.sx, Y = y - g.y, Z = (z + g.d) * L.sz, k = Math.cos(L.tilt), n = Math.sin(L.tilt); return globalThis.Strop.onTrunk(d, L.x + X, L.y + Y * k - Z * n, Y * n + Z * k - L.f, o); }
function inverse(d, w, o) { globalThis.Strop.onTrunk(d, 0, 0, 0, o); const O = o.clone(), ax = [V(), V(), V()]; globalThis.Strop.onTrunk(d, 1, 0, 0, ax[0]).sub(O); globalThis.Strop.onTrunk(d, 0, 1, 0, ax[1]).sub(O); globalThis.Strop.onTrunk(d, 0, 0, 1, ax[2]).sub(O); const v = w.clone().sub(O), s = d.S * d.S; return o.set(v.dot(ax[0]) / s, v.dot(ax[1]) / s, -v.dot(ax[2]) / s); }
const hookP = (sim, o) => o.set(sim.hook.x, sim.hook.y, sim.hook.z);
const inReach = (sim, R) => R && hookP(sim, e).distanceTo(R.f.c) < 1.35;
// who is doing it
function helper(sim, d) { if (d.state === 'carried') return sim.lead; if (d.state === 'held' && d.by) return d.by; let m = null, best = 1.5; for (const s of sim.swimmers) { const n = s.f.c.distanceTo(d.f.c); if (n < best && s.mode !== 'dead' && (s.mode === 'free' || s.mode === 'off')) { best = n; m = s; } } return m; }
const on = (sim, d) => sim.latched && sim.carry === d || sim.hung === d || sim.hung2 === d;
const S0 = { latched: null, lead: null, sim: null };
// the ring or the rescuer's own strap is still on its way to the hook: u 0 to 1
let shift = V(), shiftW = 0, snap = 0;
const api = globalThis.StropFit = { CLIP, CLICK, onClick: null, shift, get snap() { return snap; }, misses: {},
  peek: d => ST.get(d),
  // how the loop is to be drawn on this casualty now, or nothing: js/storm/art.js gives it to the strop (js/strop.js show)
  loop: d => { const s = ST.get(d); return s && s.L || null; },
  // where the strop's ring is on its way to the hook; at: where it goes. main.js
  ring(d, at) { const s = ST.get(d); if (s && s.from && s.ju < 1) at.lerp(s.from, 1 - s.ju); return at; },
  own(d, at) { const r = RS.get(d); if (r && r.ou < 1) { globalThis.Strop.chest(d, a); a.addScaledVector(d.f.up, -.3).addScaledVector(d.f.fwd, .1); at.lerp(a, 1 - r.ou); } return at; },
  // the sim has just joined somebody and hands are about to do it: the click is theirs
  soon(sim) { const C = sim.carry, k = sim.latched && C || sim.hung; if (k && !k.own && !k.dog && k !== S0.latched && !sim.basket && helper(sim, k)) return true; const l = sim.lead && sim.lead.mode === 'off' ? sim.lead : null; return !!l && l !== S0.lead; },
  pose(sim, dt) { saved.length = flags.length = 0; framed.clear(); seen.clear(); shiftW = 0; shift.set(0, 0, 0); if (S0.sim !== sim) { S0.sim = sim; S0.t = sim.t; S0.latched = sim.latched && sim.carry || sim.hung; S0.lead = sim.lead && sim.lead.mode === 'off' ? sim.lead : null; ST.clear(); RS.clear(); snap = 0; }
    dt = clamp(sim.t - S0.t, 0, .2); S0.t = sim.t; snap = Math.max(0, snap - dt / .16);
    { const l = sim.lead && sim.lead.mode === 'off' && !sim.basket ? sim.lead : null; if (l !== S0.lead) { if (l && (l.g || l.wet > .1)) RS.set(l, Object.assign(RS.get(l) || { w: 0 }, { own: sim.t, ou: 0, rang: false })); S0.lead = l; } }
    const now = sim.latched && sim.carry || sim.hung; for (const d of sim.people) if (!d.own && !d.dog) this.one(sim, d, dt, now); S0.latched = now;
    for (const [r, s] of RS) if (s.own !== undefined) this.self(sim, r, s, dt); },
  one(sim, d, dt, now) { let s = ST.get(d); const k = d.strop || 0, busy = k > 0 && k < 1, joined = now === d && S0.latched !== d && k >= 1 && !sim.basket; if (!s) { if (!busy && !joined) return; ST.set(d, s = { w: 0, L: null, R: null, j: null, legs: 0, k: k, rest: 0, ju: 1 }); }
    const R0 = helper(sim, d); if (joined) { s.j = R0 && R0.f.c.distanceTo(d.f.c) < 1.7 ? sim.t : null; s.rang = false; s.ju = 0; s.R = R0; if (!s.j && this.onClick) this.onClick(); }
    const uj = s.j === null ? 9 : sim.t - s.j; if (now !== d && s.j !== null) s.j = null; if (busy) { if (R0 && (!s.R || !(s.w > .1))) s.R = R0; }
    const R = s.R, near = R && R.mode !== 'dead' && R.f.c.distanceTo(d.f.c) < 1.55 && !R.brace, wetPair = now === d && sim.latched && sim.lead === R && !d.g && R && !R.g && sim.pairUp !== sim.t && sim.t - (sim.pairUp || -9) > .1 && R.wet > .1;
    const work = near && (busy || k >= 1 && sim.t - (d.fitT || -9) < .25 && now !== d || uj < CLIP + (sim.lead === R ? OWN : 0) || wetPair); s.w = clamp(s.w + (work ? dt / .22 : -dt / END), 0, 1); const w = sm(s.w);
    if (busy) s.k = k; else if (k >= 1) s.k = Math.min(1, s.k + dt * 3); else s.k = 0; s.rest = clamp(s.rest + (busy && !work ? dt / .4 : -dt / .25), 0, 1); /* left with nobody's hands on it, it drops on to their shoulders and lies there */
    if (k <= 0) { s.L = null; if (s.w <= 0) { ST.delete(d); return; } } if (s.w <= 0 && !busy && s.j === null) { s.L = null; if (!(k > 0)) ST.delete(d); return; }
    const wet = d.wet > .3 || R && R.wet > .3, clipT = uj, pair = s.j !== null && wetPair ? sm((uj - .25) / .55) : wetPair ? 1 : 0; s.pair = clamp((s.pair || 0) + clamp(pair - (s.pair || 0), -dt / .5, dt / .5), 0, 1); const P = s.pair;
    if (w > 0 && R) { keep(d); keep(R); const u = V().subVectors(d.f.c, R.f.c).setY(0); if (u.lengthSq() < 1e-3) u.copy(R.f.fwd).setY(0); u.normalize();
      const q = s.k, bow = s.j === null ? sm((q - .1) / .16) * (1 - sm((q - .52) / .2)) : 0;
      if (!wet) { face(d, V().copy(u).negate(), 0, w); face(R, u, 0, w); } else { face(d, V().copy(u).negate(), .04 + .16 * bow - .29 * P, w); face(R, u, -.04 - .26 * P, w); }
      { const gap = V().subVectors(d.f.c, R.f.c).setY(0).dot(u), want = s.j === null ? REST + (SEP - REST) * sm(q / .2) * (1 - sm((q - .55) / .2)) : REST + (NEAR - REST) * P, off = clamp(want - gap, wet ? -.45 : -.3, .9); move(d, u, off * w * (wet ? .5 : 1)); if (wet) move(R, u, -off * w * .5); }
      if (!wet && bow > .01 && d.g) { const drop = .33 * bow * w * d.S / 1.2, feet = [V().copy(d.p.fL), V().copy(d.p.fR)]; for (const o of d.all) if (o !== d.p.fL && o !== d.p.fR) { o.y -= drop; o.x += u.x * .1 * bow * w; o.z += u.z * .1 * bow * w; } d.frame(); q0.setFromAxisAngle(V().crossVectors(UPW, V().copy(u).negate()).normalize(), .22 * bow * w); turn(d, upper(d), V().copy(d.f.hip), q0); ['fL', 'fR'].forEach((j, i) => limb(d, j, feet[i], d.f.fwd, 1)); }
      if (bow > .01) { q0.setFromAxisAngle(V().crossVectors(UPW, V().copy(u).negate()).normalize(), .13 * bow * w); turn(R, upper(R), V().copy(R.f.hip), q0); } /* the rescuer's head goes back out of its way */
      // the casualty's arms: up through the loop, down over it, and down they stay
      for (const i of [-1, 1]) { keys(ARMS, s.j === null ? q : 1, K); loc(d, i * K[0], K[1], K[2], tg); if (P > 0) tg.lerp(loc(d, i * .25, .27, .4, e), P); limb(d, i < 0 ? 'aL' : 'aR', tg, V().copy(d.f.right).multiplyScalar(i).addScaledVector(d.f.up, -.5), w); }
      if (wet) for (const o of [d, R]) for (const i of [-1, 1]) { const ph = sim.t * 4.2 + (i > 0 ? Math.PI : 0) + (o === R ? 1 : 0); loc(o, i * (.15 + .03 * Math.sin(ph)), -.66 + .05 * Math.cos(ph), .06 + .12 * Math.sin(ph), tg);
        if (o === R && P > 0) { const kc = d.S / 1.2, end = V().copy(d.f.hip).addScaledVector(d.f.up, -.2 * kc).addScaledVector(d.f.fwd, .1 * kc).addScaledVector(d.f.right, -i * .54 * kc), mid = loc(R, i * .62, -.5, .25, V()), v = P; tg.multiplyScalar((1 - v) * (1 - v)).addScaledVector(mid, 2 * v * (1 - v)).addScaledVector(end, v * v); } /* out to the side first, then round the outside of them */
        limb(o, i < 0 ? 'fL' : 'fR', tg, V().copy(o.f.fwd).addScaledVector(o.f.right, i * (o === R ? .3 + 1.6 * P : .2)).addScaledVector(o.f.up, .35 * P), w); }
      R.fist = true; }
    if (w > 0 && R && !(shiftW > 0) && inReach(sim, R)) this.clearHook(sim, [R, d], R, w);
    // ---- where the strop is ----
    const g = G(d), hands = [null, null, V(), V()]; if (k > 0 && k < 1 || s.k < 1 && k >= 1) { const q = s.k, L = s.L || (s.L = { g, x: 0, sx: 1, sz: 1 }); L.g = g; keys(PATH, q, K); let fo = K[0], y = K[1], tilt = K[2], op = clamp(K[3], 0, 1); const fin = sm((q - .6) / .12), F1 = g.d, Y1 = g.y; if (q > .6) { keys(PATH, .6, K); fo = K[0] + (F1 - K[0]) * fin; y = K[1] + (Y1 - K[1]) * fin; tilt = K[2] * (1 - fin); op = K[3] * (1 - fin); }
      if (s.rest > 0) { const r = sm(s.rest), t = Math.max(0, .72 - q) > 0 ? 1 : 0; if (t) { fo += (F1 + .03 - fo) * r; y += (Y1 + .1 - y) * r; tilt *= 1 - r; op += (.35 - op) * r; } }
      L.f = fo; L.y = y; L.tilt = tilt; L.x = 0; L.sx = 1 + (Math.max(1, OPEN / g.w) - 1) * op; L.sz = 1 + (Math.max(1, OPEN * 1.02 / ((g.d + g.b) / 2)) - 1) * op;
      if (q < .26 && R && s.rest < 1) { const hook = d.stropFrom === -1, v = sm((q - .09) / .17); let P0; if (hook && inReach(sim, R)) { hookP(sim, b).add(shift); b.y -= .07; P0 = inverse(d, b, V()); } else { const r = R.f, t2 = sm(q / .1); b.copy(r.hip).addScaledVector(r.right, (.2 + .14 * Math.sin(t2 * Math.PI)) * R.S).addScaledVector(r.up, (.16 + .14 * t2) * R.S).addScaledVector(r.fwd, (-.16 + .5 * t2) * R.S); P0 = inverse(d, b, V()); } /* off the back of the belt, round the side of the hip to the front */
        L.x = P0.x * (1 - v); L.y = P0.y + (L.y - P0.y) * v; L.f = P0.z + (L.f - P0.z) * v; L.tilt = 1.57 + (L.tilt - 1.57) * v; const n = hook ? .42 : .3 + .12 * sm(q / .12); L.sx = n + (L.sx - n) * v; L.sz = (hook ? .9 : .5) + (L.sz - (hook ? .9 : .5)) * v; }
    } else s.L = null;
    if (R && w > 0) { const L = s.L || { g, x: 0, f: g.d, y: g.y, tilt: 0, sx: 1, sz: 1 }, q = s.k, hook = d.stropFrom === -1 && inReach(sim, R), G2 = (i, o) => onLoop(d, L, -i * .8 * g.w, g.y - .03, -.84 * g.d, o), front = (x, y, o) => onLoop(d, L, x, g.y + y, -g.d - .045, o); let gL = V(), gR = V();
      if (s.j === null || uj < 0) { G2(-1, gL); G2(1, gR); if (q < .2) { const v = sm((q - .09) / .1); if (hook) globalThis.Strop.chest(R, e), hookP(sim, b).add(shift).lerp(e, .3); else loc(R, -.16, .42, .34, b); gL.lerp(b, 1 - v); } if (q > .68) { const v = sm((q - .68) / .1); gL.lerp(front(.035, .25, b), v); gR.lerp(front(-.02, .17 - .15 * sm((q - .8) / .12) - .02 * Math.sin(clamp((q - .93) / .07, 0, 1) * Math.PI), b), v); } }
      else { // on to the hook: the left hand has the hook, the right brings the ring up to it
        const v = sm(uj / CLICK), start = globalThis.Strop.onTrunk(d, 0, g.y + .2, -g.d - .05, V()); loc(R, -.02, .46, .42, b); hookP(sim, c); const far = b.distanceTo(c), need = clamp(1 - .22 / (far || 1), 0, 1), hw = sm(uj / .2) * (1 - sm((uj - CLICK - .05) / .3)); if (far > .22 && uj < 1) { shift.copy(b).sub(c).multiplyScalar(need * hw); shiftW = 1; } const H = V().copy(c).add(shift);
        s.from = start; s.ju = v; gR.copy(start).lerp(b.copy(H).addScaledVector(UPW, -.09), v); gL.copy(H).addScaledVector(UPW, .1).addScaledVector(R.f.right, -.05); gL.lerp(globalThis.Strop.padEnd(d, 1, 0, b).lerp(H, .5), sm((uj - CLICK - .03) / .2)); gL.lerp(front(.035, .25, b), 1 - sm(uj / .16)); if (uj >= CLICK && !s.rang) { s.rang = true; snap = 1; if (this.onClick) this.onClick(); }
        if (sim.lead === R) { const o = sm((uj - CLICK) / .16) * (1 - sm((uj - CLIP - .25) / .15)), t = globalThis.Strop.chest(R, b).lerp(H, .45); gR.lerp(t, o); } /* then a pull on their own strap */
        if (P > 0) { const kc = d.S / 1.2, v2 = sm((uj - CLIP - .1) / .4) * P, h = d.p.hd; b.set(h.x, h.y, h.z).addScaledVector(d.f.right, -.41 * kc).addScaledVector(d.f.up, -.02 * kc); const sh = R.p.sR, m = Math.hypot(b.x - sh.x, b.y - sh.y, b.z - sh.z), L2 = (R.D.arm[0] + R.D.arm[1]) * R.S; b.lerp(loc(d, -.24, .46, .17, e), sm((m - L2 * .95) / (L2 * .3))); gR.lerp(b, v2); /* or, while that is out of reach, a hold of their shoulder */ const pe = globalThis.Strop.padEnd(d, 1, 0, b); pe.lerp(H, .5).addScaledVector(R.f.right, -.03); gL.lerp(pe, v2); } } /* and where the pair hang wants them: at the side of the casualty's head, and on the strop */
      // the back goes in after the hands if the arms are too short
      { const l = (R.D.arm[0] + R.D.arm[1]) * R.S * .95; let ex = 0; for (const [j, t] of [['sL', gL], ['sR', gR]]) { a.set(t.x - R.p[j].x, t.y - R.p[j].y, t.z - R.p[j].z); ex = Math.max(ex, a.length() - l); } s.ex = (s.ex || 0) + (clamp(ex, 0, s.j === null ? .24 : .07) * (1 - P) - (s.ex || 0)) * Math.min(1, dt * 14); if (s.ex > .003) { const u = V().subVectors(d.f.c, R.f.c).setY(0).normalize(); q0.setFromAxisAngle(V().crossVectors(UPW, u).normalize(), clamp(s.ex / .55, 0, .5) * w); turn(R, upper(R), V().copy(R.f.hip), q0); } }
      const mL = limb(R, 'aL', gL, elbow(R, -1, V()), w), mR = limb(R, 'aR', gR, elbow(R, 1, V()), w); this.misses = { k: q, uj, L: mL, R: mR, w, P, gap: R.f.c.distanceTo(d.f.c) }; } },
  // the drawn hook does not hang in anybody's head: it is put aside, to the rescuer's left and out in front
  clearHook(sim, l, R, w) { hookP(sim, b); const from = b.clone(); for (let n = 0; n < 6; n++) for (const o of l) { const h = o.p.hd; a.set(b.x - h.x, b.y + .05 - h.y, b.z - h.z); const m = a.length(), want = .48 * o.S / 1.2; if (m < want) { a.addScaledVector(R.f.right, -.4).addScaledVector(UPW, -.1).normalize(); b.addScaledVector(a, want - m + .01); } } shift.copy(b).sub(from).multiplyScalar(w); },
  // the rescuer's own strap, when they clip themselves on
  self(sim, r, s, dt) { const u = sim.t - s.own, on = r.mode === 'off' && sim.lead === r && !sim.basket; if (!on || u > CLIP + .3) { s.ou = 1; if (!s.rang && this.onClick) this.onClick(); RS.delete(r); return; } s.ou = sm(u / CLICK); if (u >= CLICK && !s.rang) { s.rang = true; snap = 1; if (this.onClick) this.onClick(); } const w = sm(u / .12) * (1 - sm((u - CLIP) / .3)); if (!(w > 0) || [...ST.values()].some(q => q.R === r && q.w > .05)) return; keep(r); const H = hookP(sim, V()); loc(r, 0, .5, .36, b); const far = b.distanceTo(H), need = clamp(1 - .22 / (far || 1), 0, 1); if (!shiftW) { shift.copy(b).sub(H).multiplyScalar(need * sm(u / .2) * (1 - sm((u - CLICK - .05) / .3))); shiftW = 1; } H.add(shift);
    r.fist = true; limb(r, 'aL', b.copy(H).addScaledVector(UPW, .2).addScaledVector(r.f.right, -.03), elbow(r, -1, V()), w); const t = this.own(r, V().copy(H)); limb(r, 'aR', t.addScaledVector(UPW, -.08), elbow(r, 1, V()), w); },
  restore() { for (let i = saved.length - 4; i >= 0; i -= 4) { const q = saved[i]; q.x = saved[i + 1]; q.y = saved[i + 2]; q.z = saved[i + 3]; } saved.length = 0; for (let i = 0; i < flags.length; i += 3) { flags[i].fist = flags[i + 1]; flags[i].palm = flags[i + 2]; } flags.length = 0; for (const d of framed) d.frame(); framed.clear(); } };
})();
