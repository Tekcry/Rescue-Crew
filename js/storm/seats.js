// Seats: who sits where in the helicopter, changing over in flight, stepping out of it on the ground and getting back in, and the helicopter itself once it is down.
// There is a pilot's seat, a camera seat beside it and three places in the doorway. Every person in the crew has a body of their own and can take any seat that is free.
// Same sums on every computer: no Math.random, no ** and nothing here knows about drawing, about the AI or about who is playing.
(function () {
const { Sim, DT, clamp, HELI, GUNSEAT, _ } = Rescue, { V, Q, UP, G, BELLY } = _;
const F = V(0, 0, -1), s1 = V(), s2 = V(), s3 = V(), s4 = V(), q1 = Q(), q2 = Q(), W = {}, IN = { sill: 1, gun: 1, fly: 1 };
const ORDER = ['sill', 'gun', 'fly'], PLACE = { fly: HELI.pilot, gun: GUNSEAT }, DOOR = { fly: V(2.6, -.95, -2.95), gun: V(-2.6, -.95, -2.95) }, REACH = 1.9; // the two front doors, one each side
const AISLE = V(-.02, -.5, -1.9), SWAP = .8, SOFT = 2.5; // the way through between the front seats, how long a change takes, and how long the controls take to pass from one pair of hands to another
const FOOT = 2.62, STEEP = .3; // from the middle of the helicopter to the bottom of its skids, and the steepest it can be left standing on

// The doorway. The sill is a bar whose top is SILLTOP and whose outer edge is EDGE; the step of the skid is a plate below and outboard of it. All in the helicopter's own metres.
// GO: the one move from the seat to the step, in seconds: the hook is at the chest, the hand is on the sill, the feet are on the step, they are stood.
const SILLTOP = -1.05, EDGE = 1.98, ROUND = .24, HANDX = 1.9, ROLL = .3, STEPTOP = -2.46, FOOTX = 2.1, GO = [.45, .6, 1.5, 2], LAP = V(.4, .32, .1), CLIP = [.05, .55], STAND = .1, FEET = .17, STANCE = .25, /* each boot that far from the middle: the fins are 28 cm wide */ WIRE = .3, /* how far up the wire from the hook the free hand holds it */ LEAN = [1.2, .5], HANG = [.83, .23, -.43], /* off the step on to the wire: how long the lean out takes and how long the legs take to come down under them; and how they hang at the end of it, which is how the wire then holds them: the hook that far up and forward of the hips, lying back that much */ sm = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const d1 = V(), d2 = V(), d3 = V(), d4 = V(), d5 = V(), d6 = V(), d7 = V(), d9 = V();

const extra = {
  // ---------- The doorway: sitting in it, and out on to the step of the skid ----------
  // They sit on the edge of the floor facing out, thighs on the sill and shins hanging outside it, hands on their knees. Whoever has the hook holds it in their lap.
  // To go, one move: the hook up and clipped on, the other hand down on to the sill beside them, and on that hand they slide forward over the edge and let themselves down until their boots are on the step. Then they stand there on the wire, that hand still on the sill behind them.
  // The arm is a strut: the shoulder stays over the hand while the hips slide out from under it, so they lean forward to put the hand down and come back as they go over the edge, and they lean over on to that side, because nobody's arm reaches the sill from sitting upright on it.
  // Hands and boots that have taken a place stay on it: they are held to that spot of the helicopter until they let go, and the body moves past them.
  inDoor(d) { const o = d.own; if (o.to || o.dive || d.done || !d.seat || !this.C.skid || this.basket) return false; return d.mode === 'sill' ? !(o.wind > .04) : d.mode === 'skid' || d.mode === 'out' && !!o.door; },
  doorFree(d) { const o = d.own; o.give = null; o.lap = null; o.wire = null; o.both = false; if (o.pins) for (const j in o.pins) if (o.pins[j]) d.p[j].w = 1 / d.p[j].m; o.pins = o.up = o.door = null; o.roll = 0; d.pm = null; d.firm = false; },
  hookLocal(o) { const k = this.hook, h = this.heli; return o.set(k.x, k.y, k.z).sub(h.pos).applyQuaternion(q1.copy(h.q).conjugate()); },
  hookPut(x) { let c = this.hookAt; if (!c) { this.holdHook(x.clone()); c = this.hookAt; } c.from.copy(x); c.to.copy(x); c.t = 1; c.v0.set(0, 0, 0); },
  offSill(s) { const o = s.own; o.wire = null; s.mode = 'out'; o.step = 'skid'; o.skidUp = false; o.fresh = o.turned = false; o.wind = 0; this.clipped = true; this.lockT = this.t + GO[3] + .3; o.door = { t: 0, k0: this.hookLocal(V()) }; o.hookTo = o.door.k0.clone(); this.emit('climb', s.f.c, 1); },
  // Where the hips are on the way from the seat to standing on the step: along the sill to its edge, round the edge, and down
  sillPath(a, b, e, o) { const x1 = EDGE, y1 = SILLTOP + ROUND, x2 = EDGE + ROUND, y2 = SILLTOP, la = Math.hypot(x1 - a.x, y1 - a.y), lb = ROUND * Math.PI / 2, lc = Math.hypot(b.x - x2, b.y - y2); let s = e * (la + lb + lc); o.z = a.z + (b.z - a.z) * e;
    if (s < la) { const k = s / la; o.x = a.x + (x1 - a.x) * k; o.y = a.y + (y1 - a.y) * k; return (s / (la + lb + lc)) * 0; } s -= la; if (s < lb) { const w = s / ROUND; o.x = EDGE + Math.sin(w) * ROUND; o.y = SILLTOP + Math.cos(w) * ROUND; return s / lb; } s -= lb; const k = Math.min(1, s / lc); o.x = x2 + (b.x - x2) * k; o.y = y2 + (b.y - y2) * k; return 1; },
  // One arm or leg to a place: the hand or boot goes there and the elbow or knee bends towards 'pole'. All in the helicopter's metres. A hand or boot that is held where it is only has its elbow or knee moved
  limb(d, j, to, pole, held) {
    const h = this.heli, arm = j[0] === 'a', sd = j[1], R = d.p[(arm ? 's' : 'h') + sd], mid = d.p[(arm ? 'e' : 'k') + sd], end = d.p[j], [l1, l2] = (arm ? d.D.arm : d.D.leg).map(v => v * d.S), g = h.point(s3.copy(to), s3), dir = s4.set(g.x - R.x, g.y - R.y, g.z - R.z); let n = dir.length() || .01; dir.divideScalar(n); n = clamp(n, (l1 + l2) * .3, (l1 + l2) * .985); /* never quite locked straight: a locked knee or elbow snaps as it comes off the lock */
    const a = (l1 * l1 - l2 * l2 + n * n) / (2 * n), b = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = s2.copy(pole).applyQuaternion(h.q); p.addScaledVector(dir, -p.dot(dir)); if (p.lengthSq() < 1e-4) p.set(0, 1, 0).applyQuaternion(h.q).addScaledVector(dir, -dir.y); p.normalize();
    d.track(mid, R.x + dir.x * a + p.x * b, R.y + dir.y * a + p.y * b, R.z + dir.z * a + p.z * b, 1); if (!held) d.track(end, R.x + dir.x * n, R.y + dir.y * n, R.z + dir.z * n, 1); return Math.hypot(end.x - g.x, end.y - g.y, end.z - g.z);
  },
  // From the step on to the wire. The wire is let out and they go out and down under the winch on it: hips out from over the boots, leaning into the strap, the hand comes off the sill when it can reach no further and takes the strap, and the boots leave the step last, when the legs are at full stretch behind them. Then the legs come down under them and they hang.
  offSkid(s) { const o = s.own; s.mode = 'out'; o.step = 'off'; o.left = true; this.lockT = this.t + LEAN[0] + LEAN[1] + .1; this.emit('climb', s.f.c, .6); o.door = { off: true, t: 0, k0: this.hookLocal(V()), h0: s.seat.clone() }; },
  leanOff(d) {
    const o = d.own, m = o.door, h = this.heli, C = this.C, S = d.S, k = S / 1.2, P = o.pins || (o.pins = {}), sd = d.bay ? -1 : 1, hs = -sd, SUP = sd > 0 ? 'aR' : 'aL', HK = sd > 0 ? 'aL' : 'aR', lead = this.lead === d, T = LEAN[0]; d.beat = (d.beat || 0) + 1;
    const u = (m.t += DT), a = sm(u / T), ay = sm(u / (T * .75)), al = sm((u - .4 * T) / (.6 * T)), az = sm((u - .25) / (T - .25)), A = m.h0, lean = STAND * (1 - al) + HANG[2] * al, /* first down into the strap, knees bending, the hook coming up the front of the chest; then back into it as it takes their weight */ up = d2.set(Math.sin(lean), Math.cos(lean), 0), fwd = d3.set(Math.cos(lean), -Math.sin(lean), 0), right = d9.crossVectors(fwd, up);
    const hx = C.hoist.x + .12 * k, /* lying back, their weight is behind the hook: it hangs that far out from under the winch */ kAt = d5.set(m.k0.x + (hx - m.k0.x) * sm(u / (T * .6)), m.k0.y, m.k0.z + (C.hoist.z + .02 - m.k0.z) * az), ex = hx - (Math.sin(HANG[2]) * HANG[0] + Math.cos(HANG[2]) * HANG[1]) * k, ey = m.k0.y - (Math.cos(HANG[2]) * HANG[0] - Math.sin(HANG[2]) * HANG[1]) * k, hip = d1.set(A.x + (ex - A.x) * a, A.y + (ey - A.y) * ay, A.z + (C.hoist.z + .02 - A.z) * az);
    if (lead) this.hookPut(kAt); d.seat.copy(hip); (o.up || (o.up = V())).copy(up).applyQuaternion(h.q); o.roll = 0;
    for (const s of [-1, 1]) { const g = h.point(d7.copy(hip).addScaledVector(up, d.D.sh[1] * S).addScaledVector(right, s * d.D.sh[0] * S), d7); d.track(d.p[s < 0 ? 'sL' : 'sR'], g.x, g.y, g.z, 1); }
    const drop = j => { if (P[j]) { d.p[j].w = 1 / d.p[j].m; P[j] = null; } }, far = (j, R, l) => { const g = h.point(d7.copy(P[j]), d7); return Math.hypot(g.x - R.x, g.y - R.y, g.z - R.z) > l * S * .965; }, let_ = j => { m[j] = { t: u, a: P[j].clone() }; drop(j); }, at = (x, y, z) => d7.copy(hip).addScaledVector(right, x * k).addScaledVector(up, y * k).addScaledVector(fwd, z * k);
    // hands. Hanging, the right hand rests on the strap under the hook and the left arm hangs. The hand on the hook stays on it until the strap has their weight, the hand on the sill until it can reach no further
    if (P[HK] && a > .5) let_(HK); if (P[SUP] && (u > .06 || far(SUP, d.p['s' + SUP[1]], d.D.arm[0] + d.D.arm[1]))) let_(SUP); /* the hand on the sill is behind them: it pushes them off and comes round */
    for (const s of [-1, 1]) { const j = s < 0 ? 'aL' : 'aR'; if (P[j]) { if (j === HK) P[j].set(kAt.x - up.x * .04 * k, kAt.y - up.y * .04 * k, kAt.z + hs * .33 * k); this.limb(d, j, P[j], j === HK ? s1.set(0, -.5, hs * .8) : s1.set(0, .1, sd * .5), true); continue; }
      const r = m[j], e = r ? sm((u - r.t) / LEAN[1]) : 1, c = 1 - e, g = s < 0 ? at(-.34, .08, .27) : at(.04, .72, .28); if (r) { const gx = g.x, gy = g.y, gz = g.z, w = at(s * .62, j === SUP ? .62 : .5, j === SUP ? .15 : .4); /* round the outside of the shoulder, not through the chest or the head */ g.set(r.a.x * c * c + w.x * 2 * e * c + gx * e * e, r.a.y * c * c + w.y * 2 * e * c + gy * e * e, r.a.z * c * c + w.z * 2 * e * c + gz * e * e); } const p0 = j === SUP ? [0, .1, sd * .5] : [0, -.5, hs * .8], p1 = s < 0 ? [-.2, .2, -1] : [0, -.6, .8]; this.limb(d, j, g, s1.set(p0[0] * c + p1[0] * e, p0[1] * c + p1[1] * e, p0[2] * c + p1[2] * e)); }
    // the boots stay on the step until the legs can reach it no longer; then they come down and forward under the hips
    for (const s of [-1, 1]) { const j = s < 0 ? 'fL' : 'fR'; if (P[j]) { const R = d.p['h' + j[1]], g = h.point(d7.copy(P[j]), d7).sub(R), q = h.q, bx = d6.copy(fwd).applyQuaternion(q), back = -g.dot(bx), dn = -g.dot(d6.copy(up).applyQuaternion(q)); if (a >= 1 || Math.atan2(back, dn) > .3 || far(j, R, d.D.leg[0] + d.D.leg[1])) let_(j); } /* off the step when the legs trail as far behind them as legs go */ if (P[j]) { this.limb(d, j, P[j], s1.set(1, 0, s * .15), true); continue; }
      const r = m[j], e = r ? sm((u - r.t) / LEAN[1]) : 1, g = at(s * .11, -.81, .28); if (r) g.set(r.a.x + (g.x - r.a.x) * e, r.a.y + (g.y - r.a.y) * e + .14 * Math.sin(e * Math.PI), r.a.z + (g.z - r.a.z) * e); /* up off the step and over its edge */ this.limb(d, j, g, s1.set(1, .3, s * .15)); }
    { const g = d.local(0, .825, -.165, d7); d.track(d.p.hd, g.x, g.y, g.z, 1); }
    if (a >= 1 && ['fL', 'fR', 'aL', 'aR'].every(j => !P[j] && (!m[j] || u >= m[j].t + LEAN[1]))) { d.mode = 'off'; o.step = null; if (lead) this.freeHook(); d.seat = null; this.doorFree(d); for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; } /* hanging: from here the wire has them */
  },
  doorBody(d, t) {
    if (d.mode === 'out' && d.own.door && d.own.door.off) return this.leanOff(d);
    const o = d.own, h = this.heli, C = this.C, S = d.S, k = S / 1.2, sill = C.sills[d.bay], skid = C.skid[d.bay], lead = this.lead === d, m = d.mode === 'out' ? o.door : null, stood = d.mode === 'skid', P = o.pins || (o.pins = {}); d.beat = (d.beat || 0) + 1;
    // which hand carries them over the edge: in the middle seat the one away from the winch operator, in the end seats the one away from the middle. The other has the hook
    const sd = d.bay ? -1 : 1, hs = -sd, SUP = sd > 0 ? 'aR' : 'aL', HK = sd > 0 ? 'aL' : 'aR';
    const u = m ? (m.t += DT) : 0, e = stood ? 1 : m ? sm((u - GO[1]) / (GO[2] - GO[1])) : 0, hip = d1; this.sillPath(sill, skid, e, hip); const pathY = hip.y, fall = clamp((SILLTOP + ROUND - hip.y) / (SILLTOP + ROUND - skid.y), 0, 1), out = hip.x - sill.x;
    // how they lean: forward and over to put the hand down; the shoulder then stays over the hand while the hips go out from under it; and upright again as they go down past the sill
    const down = m ? sm(u / GO[0]) : 0, back = m ? sm((fall - .08) / .6) : 1, roll = m ? ROLL * down * (1 - back) : 0, prop = Math.asin(clamp((HANDX - hip.x) / (.576 * k * Math.cos(roll)), -.42, .42)), lean = stood ? STAND : m ? (.03 + (prop - .03) * down) * (1 - back) + STAND * back : .03;
    const up = d2.set(Math.sin(lean) * Math.cos(roll), Math.cos(lean) * Math.cos(roll), sd * Math.sin(roll)), fwd = d3.set(Math.cos(lean), -Math.sin(lean), 0), right = d9.crossVectors(fwd, up);
    (o.up || (o.up = V())).copy(up).applyQuaternion(h.q); o.roll = -sd * roll; if (m) { d.seat.copy(hip); d.seat.y += .12 * S * Math.sin(roll); hip.copy(d.seat); } else hip.copy(d.seat);
    for (const s of [-1, 1]) { const g = h.point(d7.copy(hip).addScaledVector(up, d.D.sh[1] * S).addScaledVector(right, s * d.D.sh[0] * S), d7); d.track(d.p[s < 0 ? 'sL' : 'sR'], g.x, g.y, g.z, 1); } /* the shoulders are put where the lean has them: left to follow, they come late and the arm is wrenched */
    const drop = j => { if (P[j]) { d.p[j].w = 1 / d.p[j].m; P[j] = null; } }, plant = (j, l) => { P[j] = l.clone(); d.p[j].w = 0; };
    // the hook: in the lap of whoever has it while they sit, up in front of them and clipped on as they go, and there while they stand on the step
    const lh = lean > 0 ? lean * .3 : lean, chest = d4.set(hip.x + Math.sin(lh) * (d.D.sh[1] * S / 2 + CLIP[0] * k) + Math.cos(lh) * CLIP[1] * k, hip.y + Math.cos(lh) * (d.D.sh[1] * S / 2 + CLIP[0] * k) - Math.sin(lh) * CLIP[1] * k, hip.z), kAt = d5; /* leaning forward to put the hand down does not push the hook down into the knees */
    if (lead && (m || stood)) { if (m) { const a = sm(u / GO[0]), far = m.far === undefined ? m.far = Math.min(1, Math.abs(m.k0.z - sill.z) / .5) : m.far, b = Math.sin(a * Math.PI); kAt.copy(m.k0).lerp(chest, a); kAt.x += (.06 + .3 * far) * k * b; kAt.y += .3 * far * k * Math.sin(Math.PI * Math.sqrt(a)); } /* up and round the front of the knees if it comes from somebody else's lap */ else kAt.copy(chest); this.hookPut(kAt); o.hookTo.copy(kAt); o.lap = null; }
    else if (lead && this.hookAt && this.hookAt.t >= 1) { kAt.set(sill.x + (d.bay ? LAP.x + .12 : LAP.x) * k, sill.y + LAP.y * k, sill.z + hs * LAP.z * k); /* in the end seats the wire runs across to the winch: the hook is held further out, over the knees, so it runs well in front of the face */ const at = o.lap || (o.lap = this.hookLocal(V())); if (at.distanceTo(kAt) > 1.5) at.copy(kAt); /* only ever passed from a lap beside them: from further off it is simply there */ /* where it is held, kept in the helicopter's own frame: measured afresh each step it would trail behind a helicopter that is moving */ if (at.distanceTo(kAt) > .004) at.addScaledVector(d6.copy(kAt).sub(at), .15); else at.copy(kAt); kAt.copy(at); this.hookPut(kAt); } else if (lead) this.hookLocal(kAt);
    // arms. One hand has the hook, by its own side of it, and goes where the hook goes. The other rests on the knee; for the move it goes down on to the sill beside them and stays there
    const going = m || stood, knee = s => d7.set(hip.x + .5 * k, hip.y + .285 * k, hip.z + s * .255 * k), /* 2 cm either way is too much: the forearm is against their own jacket, or the elbow against whoever sits beside them and the door post */ onSill = d6.set(HANDX, SILLTOP + .105 * S, sill.z + sd * .455 * k);
    if (stood && o.turned) { for (const j of ['aL', 'aR']) drop(j); const a = Math.min(1, o.wind * 2); d.firm = true; for (const s of [-1, 1]) d.hands(s, s * (.3 + .5 * a), .42 + .12 * a, -.12 * a, 1); d.firm = false; } /* about to dive: arms out */
    else {
      if (lead) { const wait = m && m.far > .3 && u < GO[0], K = wait ? chest : kAt, wide = m && m.far > .3 ? .1 * (1 - sm((u - GO[0]) / .25)) : 0, g = d7.set(K.x - up.x * .04 * k, K.y - up.y * .04 * k + wide * .6 * k, K.z + hs * (.33 + wide * .7) * k); if (wait) { const a = sm(u / .3), gx = g.x, gy = g.y, gz = g.z, A = knee(hs); /* the same vector as g */ g.set(A.x + (gx - A.x) * a, A.y + (gy - A.y) * a + .1 * k * Math.sin(a * Math.PI), A.z + (gz - A.z) * a); } const tuck = wide * 10, out = m ? sm(u / .15) : going ? 1 : 0, z0 = m && m.far > .3 ? .7 : .45, /* from the knee the elbow is already that far out */ /* the elbow swings out over a few steps, it does not flick */ near = this.limb(d, HK, g, s1.set(0, -.8 + .3 * out - .2 * tuck * out, hs * (z0 + (.8 - z0) * out - (d.bay === 2 ? .3 - .15 * sm((u - .2) / .2) : .3) * tuck * out) /* in the forward seat that elbow has the door post beside it as the hand goes out, and their own jacket as it waits */), !!P[HK]); /* sitting, that elbow is kept in: somebody may sit beside them */ if (P[HK]) P[HK].copy(g); else if (!wait && near < .05) plant(HK, g); } /* a hook that comes across from somebody else is waited for, the hand held out where it will be */
      else { if (P[HK]) o.give = { t: 0, a: P[HK].clone() }; drop(HK); const g = knee(hs); let pz = .65; if (o.give) { const a = sm((o.give.t += DT) / .4), A = o.give.a; pz = .45 + .2 * a; /* the elbow was kept in while it held the hook: it eases out, it does not jump */ g.set(A.x + (g.x - A.x) * a, A.y + (g.y - A.y) * a + .06 * k * Math.sin(a * Math.PI), A.z + (g.z - A.z) * a); if (a >= 1) o.give = null; } /* somebody else has taken the hook: the hand that had it goes back to the knee */ this.limb(d, HK, g, s1.set(0, -.65, hs * pz)); }
      if (!going) { drop(SUP); this.limb(d, SUP, knee(sd), s1.set(0, -.65, sd * .65)); }
      else if (stood && lead) { if (P[SUP] && !o.wire) o.wire = { t: 0, a: P[SUP].clone() }; const w = o.wire || (o.wire = { t: 9, a: onSill.clone() }), a = sm((w.t += DT) / .5), c = 1 - a, hp = C.hoist, n = Math.hypot(hp.x - kAt.x, hp.y - kAt.y, hp.z - kAt.z) || 1, g = d7.set(kAt.x + (hp.x - kAt.x) / n * WIRE * k, kAt.y + (hp.y - kAt.y) / n * WIRE * k, kAt.z + (hp.z - kAt.z) / n * WIRE * k), gx = g.x, gy = g.y, gz = g.z, A = w.a, mx = hip.x + .42 * k, my = hip.y + 1 * k, mz = hip.z + sd * .96 * k; g.set(A.x * c * c + mx * 2 * a * c + gx * a * a, A.y * c * c + my * 2 * a * c + gy * a * a, A.z * c * c + mz * 2 * a * c + gz * a * a); if (P[SUP]) P[SUP].copy(g); /* it stays a held hand the whole way: let go, it would trail a step behind a helicopter that is moving */ this.limb(d, SUP, g, s1.set(0, .35 - 1.35 * sm(a * 2.5), sd * (.5 + 1 * Math.sin(a * Math.PI) + .5 * a)), !!P[SUP]); } /* stood on the step, that hand comes off the sill, round the outside of the shoulder, and takes the wire above the hook */
      else if (P[SUP]) this.limb(d, SUP, P[SUP], s1.set(-.3 * (1 - back), .6 - .25 * back, sd * (.1 + .4 * sm((fall - .55) / .3))), true); /* the elbow up and back while the arm carries them, and out to the side once they are down below whoever sits beside them */
      else if (m) { const a = sm(u / (GO[0] - .02)), c = 1 - a, A = m.a0 || (m.a0 = knee(sd).clone()), g = d7.set(A.x * c * c + (A.x + .04) * 2 * a * c + onSill.x * a * a, A.y * c * c + (A.y + .31 * k) * 2 * a * c + onSill.y * a * a, A.z * c * c + (sill.z + sd * .5 * k) * 2 * a * c + onSill.z * a * a), b = Math.min(1, a * 3), near = this.limb(d, SUP, g, s1.set(-.6 * b, -.65 + .35 * b + .9 * a * a, sd * (.65 - .6 * b + .22 * sm((a - .7) / .3)))); /* the elbow comes in and back, not out towards whoever sits beside them */ if (a >= 1 && (near < .02 || u > GO[1] - .03)) plant(SUP, onSill); }
      else if (this.limb(d, SUP, onSill, s1.set(0, .1, sd)) < .06) plant(SUP, onSill);
    }
    // legs: knees level over the sill while they sit; they ride out with the hips, thighs level, until the hips are over the edge; then the boots go out and round and down for the step, the legs all but straight when they touch, and are planted there
    for (const s of [-1, 1]) { const j = s < 0 ? 'fL' : 'fR'; if (!going) drop(j); const a = m ? fall : stood ? 1 : 0, c = 1 - a, px = FOOTX, py = STEPTOP + .11 * S, pz = skid.z + s * STANCE * k, to = d7.set(sill.x + .5 * k + (m ? Math.min(out, .54) : 0), sill.y - .45 * k + (hip.y - pathY) * (1 - s * sd), sill.z + s * FEET * k);
      if (P[j]) { this.limb(d, j, P[j], s1.set(1, 0, s * .15), true); continue; } to.set(to.x * c * c + 2.62 * 2 * a * c + px * a * a, to.y * c * c - 1.7 * 2 * a * c + py * a * a, to.z + (pz - to.z) * a); const near = this.limb(d, j, to, s1.set(1, 0, s * .15)); if ((m ? e >= 1 : stood) && near < .02) plant(j, d7.set(px, py, pz)); }
    { const g = d.local(0, .865, .04, d7); d.track(d.p.hd, g.x, g.y, g.z, 1); } /* head up, looking out */
    if (m && u >= GO[3]) { d.mode = 'skid'; o.step = null; o.skidT = this.t; o.door = null; }
  },
  // Hands and boots that hold on to the helicopter go with it through the step, like the hips of somebody sitting in it
  doorPins(d) { const P = d.own.pins; d.pm = null; if (!P) return; const h = this.heli; for (const j in P) if (P[j]) { const q = d.p[j]; h.point(s1.copy(P[j]), s2); (d.pm || (d.pm = [])).push([q, q.x, q.y, q.z, s2.x, s2.y, s2.z]); } },
  // ---------- Who sits where ----------
  seatOf(d) { return d.own.to || (IN[d.mode] ? d.mode : null); },
  get flyer() { return this.swimmers.find(d => d.mode === 'fly') || null; }, // a body in the pilot's seat, hands on the controls. With nobody there the AI has them
  vacant(kind, d) { const l = this.swimmers.filter(o => o !== d && o.mode !== 'dead'); return kind === 'sill' ? l.filter(o => this.seatOf(o) === 'sill' || !o.own.to && ['in', 'out', 'skid'].includes(o.mode)).length < 3 : !l.some(o => this.seatOf(o) === kind); },
  // The next one round that is free, or null
  nextSeat(d) { const at = this.seatOf(d), i = ORDER.indexOf(at); if (i < 0) return null; for (let k = 1; k < 3; k++) { const s = ORDER[(i + k) % 3]; if (this.vacant(s, d)) return s; } return null; },
  // Straight into a seat, at the start or after a crash
  seatAt(d, kind) { if (kind === 'sill') return this.sit(d); d.done = d.bow = null; this.pin(d, PLACE[kind], F); d.mode = kind; d.own.to = null; if (this.lead === d) this.letHook(); if (kind === 'fly') this.given = this.t; },
  // Through the cabin into another seat. Out of the pilot's the controls are let go of at once; into it, they are taken on arrival
  takeSeat(kind) {
    const s = this.swimmer, was = this.seatOf(s); if (!IN[s.mode] || kind === was || !IN[kind] || this.downT !== null || this.t < (this.lockT || 0) || !this.vacant(kind, s)) return false;
    if (was === 'fly') this.given = this.t; if (this.lead === s) this.letHook(); s.mode = 'in'; s.own.to = kind; s.own.wind = 0; s.own.float = false; this.lockT = this.t + SWAP + .1; this.emit('climb', s.f.c, .5); if (kind === 'sill') { this.place(s); if (!this.lead && this.claim(s)) this.holdHook(this.C.hold.clone(), SWAP); }
    const to = kind === 'sill' ? this.C.sills[s.bay] : PLACE[kind], from = was === 'sill' ? this.C.sills[s.bay] : PLACE[was]; this.glide(s, to, kind === 'sill' ? V(1, 0, 0) : F.clone(), SWAP, () => this.settled(s, kind), .1); s.bow = V().copy(from).add(to).multiplyScalar(-.5).add(AISLE); if (was !== 'sill' && kind !== 'sill') s.bow.z -= .55; return true;
  },
  settled(s, kind) { s.mode = kind; s.own.to = null; if (kind === 'fly') { this.given = this.t; if (this.swimmers.length === 1) this.joinSwimmer(); } }, // whoever was here on their own and takes the controls gets a rescuer to fly for
  // The buttons of someone sitting in the helicopter. True when they have been used up
  seatStep(inp) {
    const s = this.swimmer; if (!IN[s.mode]) return false; if (inp.seat && this.takeSeat(inp.seat === true || inp.seat === 1 ? this.nextSeat(s) : inp.seat)) return true; if (s.mode === 'sill') return false;
    if (inp.grab && this.t > (this.lockT || 0)) { const to = this.doorstep(s); if (s.mode === 'fly') this.given = this.t; this.spent = true; if (to) this.stepOff(to); else this.bail(s); } return true;
  },
  // Out of one of the front doors: on to whatever is near enough below to step down on to
  doorstep(s) { return DOOR[s.mode] ? this.ledge(s, DOOR[s.mode]) : null; },
  // Out of a front door with nothing near enough below to step on to: out they go all the same, and down
  bail(s) { const h = this.heli, side = DOOR[s.mode].x > 0 ? 1 : -1, o = s1.set(side, 0, 0).applyQuaternion(h.q).setY(0).normalize(), p = h.point(s2.copy(DOOR[s.mode]).setX(DOOR[s.mode].x + side * .5), s3); s.mode = 'free'; s.seat = s.done = null; s.own.to = null; s.down = 0; for (const q of [s.p.hL, s.p.hR]) q.w = 1 / q.m; s.place(p.clone(), o.clone()); for (const q of s.all) { q.vx = h.v.x + o.x * 1.5; q.vy = h.v.y; q.vz = h.v.z + o.z * 1.5; q.px = q.x - q.vx * DT; q.py = q.y - q.vy * DT; q.pz = q.z - q.vz * DT; } this.lockT = this.t + .6; this.emit('climb', s.f.c, 1); },
  // Back in from the ground. The door they are nearest decides the seat, if it is free
  doorSeat(s) { if (!this.parked || this.downT !== null) return null; let b = null, bd = Math.min(REACH, this.doorGap(s)); for (const k of ['fly', 'gun']) { const n = this.heli.point(s1.copy(DOOR[k]).setY(-1.5), s1).distanceTo(s.f.hip); if (n < bd && this.vacant(k, s)) { bd = n; b = k; } } return b; },
  boardStep() { const s = this.swimmer, k = this.doorSeat(s); if (!k) return false; const o = s.own; this.rail.L = this.rail.R = null; Object.assign(o, { crewed: false, float: false, step: null, to: k, wind: 0 }); s.brace = 0; s.mode = 'in'; this.lockT = this.t + 1.2; this.emit('climb', s.f.c, 1); this.glide(s, PLACE[k], F.clone(), 1, () => this.settled(s, k), .35); return true; },

  // ---------- Hands on the controls ----------
  // They pass from one pilot to the next over a couple of seconds, so the helicopter never feels the difference
  soften(c) {
    const o = this.hand || (this.hand = { x: 0, y: 0, yaw: 0, up: 0 }), n = this.t - (this.given ?? -99), k = n >= SOFT ? 1 : .012 + .988 * (n / SOFT) * (n / SOFT) * (n / SOFT); for (const a of ['x', 'y', 'yaw', 'up']) o[a] += ((c[a] || 0) - o[a]) * k; return o;
  },

  // ---------- Down on the ground ----------
  // With its skids on something solid and nobody asking for power the helicopter is parked: rotor turning, it stands where it was put and goes wherever the deck under it goes. The wind has no say in it. Only power takes it off again
  // The way it would stand on this deck: level across the skids, or null where they would not all have something under them
  stance(v) {
    const h = this.heli, l = v.local(h.pos, s1).clone(), f = s2.copy(F).applyQuaternion(h.q).applyQuaternion(v.qi), a = Math.atan2(-f.x, -f.z), c = Math.cos(a), n = Math.sin(a), y = []; for (let i = 0; i < 4; i++) { const b = BELLY[i], x = l.x + b.x * c + b.z * n, z = l.z - b.x * n + b.z * c, g = v.floor(x, l.y - FOOT + .8, z); if (g < -50 || Math.abs(g - (l.y - FOOT)) > 1.1) return null; y.push(g); }
    const pitch = Math.atan2((y[0] + y[1] - y[2] - y[3]) / 2, BELLY[2].z - BELLY[0].z), roll = Math.atan2((y[0] + y[2] - y[1] - y[3]) / 2, BELLY[0].x - BELLY[1].x); if (Math.abs(pitch) > STEEP || Math.abs(roll) > STEEP) return null;
    return { l: l.setY((y[0] + y[1] + y[2] + y[3]) / 4 + (FOOT - .02) * Math.cos(pitch) * Math.cos(roll)), q: Q().setFromAxisAngle(UP, a).multiply(q1.setFromAxisAngle(s3.set(1, 0, 0), pitch)).multiply(q1.setFromAxisAngle(s3.set(0, 0, 1), roll)) };
  },
  // Looked at after every step in the air
  alight(c) {
    const v = this.skids || this.hillside; this.skids = this.hillside = null; /* a hillside is not a deck, and says so for itself: see town.js */ if (!v || this.downT !== null || this.over || (c.up || 0) > .05 || v.gone || v.raft || v.bay && v.bay.fell || v.tilt > .4) { this.downFor = 0; return; } const h = this.heli, u = v.velAt(h.pos, s4);
    if (Math.hypot(h.v.x - u.x, h.v.y - u.y, h.v.z - u.z) > 1.5 || s3.copy(UP).applyQuaternion(h.q).dot(v.n) < .93) { this.downFor = 0; return; } if ((this.downFor = (this.downFor || 0) + DT) < .12) return; const p = this.stance(v); if (!p) return;
    this.parked = { v, ...p, t: this.t, l0: v.local(h.pos, V()), q0: v.q.clone().conjugate().multiply(h.q) }; this.downFor = 0; this.emit('land', h.pos, .6);
  },
  // Still parked? Everything a flying helicopter keeps track of is held at rest, ready for when it goes
  resting(c, t) {
    const p = this.parked, v = p.v, h = this.heli; if ((c.up || 0) > .05 || this.downT !== null || v.gone || v.bay && v.bay.fell || v.tilt > .5) { this.parked = null; this.thrust = G * .85; this.alt = h.pos.y + .3; this.holdAt.copy(h.pos); this.hand = null; return false; }
    const st = this.stick; st.x += clamp((c.x || 0) - st.x, -.22, .22); st.y += clamp((c.y || 0) - st.y, -.22, .22); st.z = c.up || 0; this.tip?.set(0, 0, 0); this.yawR = this.trim = 0; this.thrust += (G * .3 - this.thrust) * .05; this.alt = h.pos.y; this.holdAt.copy(h.pos); this.warn = false; this.rough = 0; this.pull?.set(0, 0, 0); this.air.set(0, 0, 0);
    this.rotor = this.engine; h.f.set(0, 0, 0); h.tq.set(0, 0, 0); const w = this.sea.at(h.pos.x, h.pos.z, t, W).h; this.above = h.pos.y - w;
    const dip = w - (h.pos.y - 1.7); if (dip > 0 && !this.over) { this.damage(dip * .02, 'water'); this.wetT += dip > .8 ? DT : 0; if (this.wetT > .8) this.hull = 0; } else this.wetT = 0; return true; // the sea can still have it, deck and all
  },
  // Once the decks have moved it goes with the one it stands on, exactly
  ride() {
    const p = this.parked, h = this.heli, v = p.v, n = Math.min(1, (this.t - p.t) / .6), k = n * n * (3 - 2 * n); v.world(0, 0, 0, s1); s1.lerpVectors(p.l0, p.l, k); v.world(s1.x, s1.y, s1.z, h.pos); q2.copy(p.q0).slerp(p.q, k); h.q.copy(v.q).multiply(q2).normalize(); v.velAt(h.pos, h.v); h.w.copy(v.w); const f = s2.copy(F).applyQuaternion(h.q); this.yaw = Math.atan2(-f.x, -f.z);
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { SEATS: { PLACE, DOOR, SWAP } });
})();
