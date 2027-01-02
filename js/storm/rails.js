// Hands on rails. Whoever walks within reach of a handrail puts the near hand on it by themselves: always on stairs, on a level floor only when it rolls or the wind is strong.
// The hand slides along over the rail, opens to pass a post, and shuts on it when they stop or their balance goes. It lets go at once for anything else that wants it.
// One call, from legs() in ships.js. Sim state only: no drawing, no dice, so every computer has the same hand in the same place.
// For slipping and balance: this.railGrip(d) is 0 with no hand on a rail, else how good the hold is: about 1 shut on it and stood still, .7 sliding at a walk, .3 at a run or over a post. d.railHold has the rest: s (-1 left, 1 right), at (the hand's place, in the world), dir (along the rail), v (the floor the rail is on)
(() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), DT = 1 / 60, a = V(), b = V(), c = V(), e = V(), Q0 = new THREE.Quaternion(), made = new WeakMap(), NONE = [];
  const LEAD = .2, LIFT = .065 /* the middle of the palm over the middle of the rail */, OPEN = .15 /* how near a post the hand opens */, WIND = [10, 8.5], ROLL = [.05, .035];
  // A length of rail from A to B, in the floor's own metres, along the middle of the top bar. posts: how far along they stand. ok: is that part still there
  const bar = (A, B, posts, ok) => { const d = B.clone().sub(A), n = d.length(); return { A, d: d.divideScalar(n), n, posts, ok }; }, every = (n, step, from = 0) => { const o = []; for (let u = from; u <= n + .01; u += step) o.push(u); return o; }, spread = (n, k) => Array.from({ length: k + 1 }, (_, i) => n * i / k);
  const lines = v => { let o = made.get(v); if (o) return o; o = []; const { RAMP: R, RAIL: L } = Rescue, H = v.house;
    if (v.rails && v.width) for (const s of [-1, 1]) for (let i = 0; i < L.n; i++) { if (i === L.gap) continue; const z = L.z + i * 8, X = v.hw - .18, w0 = Math.min(X, v.width(z + .2) - .18), w1 = Math.min(X, v.width(z + 8) - .18); o.push(bar(V(s * w0, 1.1, z), V(s * w1, 1.1, z + 8), [.1, 2.1, 4.1, 6.1], () => v.railed(s * w0, z + 4))); } // a ship's side (fleet.js draws the same)
    if (v.ramp && v.house) { const h = H.h; for (const s of [-1, 1]) { for (const x of [R.x0, R.x1]) { const A = V(s * x, 1.05, R.z0), B = V(s * x, h + 1.05, R.z1); o.push(bar(A, B, spread(A.distanceTo(B), 3))); } const A = V(s * (H.x - .15), h + 1.1, H.z0 + .25), B = V(s * (H.x - .15), h + 1.1, H.z1 - .25); o.push(bar(A, B, every(A.distanceTo(B), 2.2, .05))); } o.push(bar(V(.2 - R.x0, h + 1.1, H.z0 + .15), V(R.x0 - .2, h + 1.1, H.z0 + .15), every(R.x0 * 2 - .4, 1.76, .1))); } // her stairs, and round the top of her house
    if (v.fence && v.slope) for (let k = 0; k < 4; k++) { const q = k < 2 ? v.half : v.hw, cut = v.rise && k < 2 && v.land ? [-q, v.land - q, q - v.land, q] : [-q, q], pt = t => { const x = k < 2 ? (k ? -1 : 1) * (v.hw - .06) : t, z = k < 2 ? t : (k === 3 ? -1 : 1) * (v.half - .06); return V(x, v.slope(x, clamp(z, -v.half, v.half)) + 1.05, z); }; for (let i = 1; i < cut.length; i++) { const t0 = cut[i - 1], t1 = cut[i], A = pt(t0), B = pt(t1), n = A.distanceTo(B); if (n > .4) o.push(bar(A, B, every(n, v.rise && k < 2 ? n / Math.max(1, Math.round(t1 - t0)) : 2), u => !!v.fence(k, t0 + q + clamp(u / n, 0, .999) * (t1 - t0)))); } } // the rig: every edge with nothing beyond it
    if (v.plan) for (const q of v.solid) if (q.rail) { const x = q.x1 - q.x0 > q.z1 - q.z0, y = q.y1 - .04, m = (q.x0 + q.x1) / 2, n = (q.z0 + q.z1) / 2; o.push(bar(x ? V(q.x0, y, n) : V(m, y, q.z0), x ? V(q.x1, y, n) : V(m, y, q.z1), NONE)); } // a verandah in the town
    for (const P of v.porches || NONE) for (const q of P.rails || NONE) { const x = q.x1 - q.x0 > q.z1 - q.z0, m = (q.x0 + q.x1) / 2, n = (q.z0 + q.z1) / 2, at = (X, Z) => V(P.x - v.pos.x + X * P.c + Z * P.s, P.y + q.y1 - .04, P.z - v.pos.z - X * P.s + Z * P.c); o.push(bar(x ? at(q.x0, n) : at(m, q.z0), x ? at(q.x1, n) : at(m, q.z1), NONE)); } // and of a house on the hill
    made.set(v, o); return o; };
  const world = (v, l, o) => v.world(l.x, l.y, l.z, o), turned = (v, l, o) => o.copy(l).applyQuaternion(v.q);
  Object.assign(Rescue.Sim.prototype, {
    railGrip(d) { const q = d.railHold; return q && this.t - q.t < .1 ? q.grip : 0; },
    // Is a hand on the rail wanted here at all? Once it is, for a second and a half more, so that it does not come and go with each gust
    railWanted(d, v) {
      if (d.fl || Rescue.flightOf(v, v.local(d.f.hip, a).x, a.y, a.z, .3)) { d.railT = Math.max(d.railT || 0, this.t + .4); return true; } const on = d.railT > this.t ? 1 : 0, w = this.wind, W = w ? Math.hypot(w.x, w.z) : 0, out = !(v.covered && v.covered(a)); // stairs, always
      if (!v.base && !v.still && (v.tilt > ROLL[on] || v.w && Math.hypot(v.w.x, v.w.z) > ROLL[on] * .8) || out && W > WIND[on] || (d.sw && d.sw.u > (on ? .3 : .45))) d.railT = this.t + 1.5; return d.railT > this.t; },
    // hold and arms: what each hand is already doing (legs). Gives hold back, with the near hand on the rail in it
    handrail(d, t, arms, hold) {
      const q = d.railHold, f = d.f, v = d.g, S = d.S, off = () => { d.railHold = null; return hold; }, busy = s => !!(hold && hold[s]) || arms && arms[s] || arms === 1 && s > 0 && !d.fl;
      if (d.fl && d.fl.rail && d.fl.ease && !q && !d.dog) d.fl.ease = clamp(d.fl.ease * 3, -.45, .45); /* out in the middle of a flight: over to the rail in a step or two, not by the top */
      if (d.fl && d.own && this.swimmer === d && this.tow && !this.tow.dog && !d.fl.ease) { const F = d.fl.F, s = -this.tow.side, l = v.local(f.hip, a), r = c.copy(f.right).applyQuaternion(Q0.copy(v.q).conjugate()), g = (r.x * F.az - r.z * F.ax) * s < 0 ? -1 : 1, at = ((l.x - F.ox) * F.az - (l.z - F.oz) * F.ax) * g, n = F.rail - at; if (F.rail && n > .55 && n < 1.6 && F.rails(g, clamp((l.x - F.ox) * F.ax + (l.z - F.oz) * F.az, 0, F.run))) d.fl.ease = g * Math.min(.3, (n - .52) * 1.5); } /* leading somebody: along the rail on their free side, which leaves the rest of the flight for the other */
      if (!q && d.railLook > this.t) return hold; /* nothing in reach a moment ago: look again in a tenth of a second */ d.railLook = this.t + .1;
      if (d.dog || !v || !v.local || d.haul || d.down > 0 || d.fl && d.fl.n > 1 /* running up two treads at a time, both arms drive */ || (d.rise ?? 1) < .6 || d.sink > .05 || d.hurt && !d.own && d.state !== 'held' || !this.railWanted(d, v)) return off();
      if (d.own && d.mode !== 'free' && this.L < 4) return off(); /* on the hook, with slack enough to walk */
      const all = lines(v); if (!all.length) return off(); const len = S * (d.D.arm[0] + d.D.arm[1]), pace = d.pace || 0; const q0 = Q0.copy(v.q).conjugate(); let best = null, bd = 9, bu = 0, bs = 0;
      for (const s of [-1, 1]) { if (busy(s)) continue; const sh = v.local(d.p[s < 0 ? 'sL' : 'sR'], a), fw = b.copy(f.fwd).applyQuaternion(q0);
        for (const r of all) { const x = sh.x - r.A.x, y = sh.y - r.A.y, z = sh.z - r.A.z, u0 = x * r.d.x + y * r.d.y + z * r.d.z; if (u0 < -len || u0 > r.n + len) continue; const mine = q && q.r === r && q.s === s, R = len * (mine ? 1.04 : .92) /* once held it is not dropped for the bob of a step */, px = x - u0 * r.d.x, py = y - u0 * r.d.y, pz = z - u0 * r.d.z, h2 = px * px + py * py + pz * pz; if (h2 > R * R || py < .05) continue;
          const room = Math.sqrt(R * R - h2), u = clamp(u0 + clamp((fw.x * r.d.x + fw.z * r.d.z) * 1.4, -1, 1) * Math.min(Math.max(LEAD * S, Math.sqrt(Math.max(0, len * len * .62 - h2))) /* close beside the rail the hand goes further ahead on it, so the elbow is never folded up */, room), .02, r.n - .02); if (Math.abs(u - u0) > room + .01 || r.ok && !r.ok(u)) continue;
          world(v, c.copy(r.A).addScaledVector(r.d, u), c); const side = ((c.x - f.hip.x) * f.right.x + (c.z - f.hip.z) * f.right.z) * s, ahead = (c.x - f.hip.x) * f.fwd.x + (c.z - f.hip.z) * f.fwd.z; if (side < (mine ? .1 : .18) * S || ahead < -.35) continue;
          const n = Math.sqrt(h2) + (u - u0) * (u - u0) * .2 - (q && q.s === s ? .12 : 0) - (mine ? .05 : 0); if (n < bd) { bd = n; best = r; bu = u; bs = s; } } }
      if (!best) { if (q && !busy(q.s) && this.t - q.t < .12) return { ...hold, [q.s]: q.at }; return off(); } /* from one rail to the next */
      // The hand goes there as fast as an arm moves, from wherever it was, and down on to the rail from above
      let k = q; if (!k || k.s !== bs || k.v !== v) { k = d.railHold = { s: bs, v, l: v.local(d.p[bs < 0 ? 'aL' : 'aR'], V()), at: V(), dir: V(), grip: 0, el: 0, on: false, u: bu, t }; } if (k.r !== best) { k.r = best; k.u = bu; }
      k.el += clamp((d.fl ? d.fl.up ? -1 : 1 : 0) - k.el, -.06, .06); /* down a stair the elbow comes up over the rail, up one it hangs low */
      const shaky = d.sw ? Math.hypot(d.sw.x, d.sw.z) > .12 : false, far = Math.abs(bu - k.u); k.shut = (pace < .3 || shaky) && k.on && far < (k.shut ? .3 : .12) * S; if (!k.shut) k.u = bu; /* shut on it, the hand stays where it is while the body moves past */
      let post = 0; if (!k.shut) for (const p of best.posts) post = Math.max(post, 1 - Math.abs(k.u - p) / OPEN); post = post > 0 ? post * post * (3 - 2 * post) : 0;
      const T = c.copy(best.A).addScaledVector(best.d, k.u); T.y += LIFT + .035 * post; e.copy(T).sub(k.l); const gap = e.length(), side = Math.hypot(e.x, e.z); if (!k.on && side > .07) e.y += Math.min(.2, side * .8); const m = (1.8 + pace) * DT, n = e.length(); k.l.addScaledVector(e, n > m ? m / n : 1); if (gap < .05) k.on = true; else if (gap > .3) k.on = false;
      world(v, k.l, k.at); turned(v, best.d, k.dir); k.open = post; k.t = t; const to = k.on && k.at.distanceTo(d.p[bs < 0 ? 'aL' : 'aR']) < .14 ? (k.shut ? 1 : clamp(.85 - .17 * pace, .3, .8)) * (1 - .6 * post) : 0; k.grip += clamp(to - k.grip, -.2, .08);
      return { ...hold, [bs]: k.at };
    }
  });
  Rescue.railLines = lines;
})();
