// By hand: how a person playing gets about. Left and right hand are theirs, one button each. Squeezed, a hand reaches for the best hold ahead, closes on it and draws them past it; let go of, they glide on as they were going. So they go left, right, left, right, as crews do.
// Both hands closed stop them and keep them still. With neither, nothing slows them but what they run into. The computer's own people climb by the older way in move.js.
// Here too: what is solid. Nobody goes through anybody else, through a loose rack or into a wall; and whoever is tied to somebody's waist follows on the end of a short line.
(function () {
const { DT, clamp, _ } = Rescue, { V, Q, UP } = _, { Move, SIDES, near, sgn, OUT, LEAP, CHARGE } = Space;
const c1 = V(), c2 = V(), c3 = V(), c4 = V(), c5 = V(), c6 = V(), nn = V(), up1 = V(), up2 = V(), up3 = V(), qa = Q(), other = s => s === 'L' ? 'R' : 'L', dot = (v, n) => v.x * n.x + v.y * n.y + v.z * n.z;
// How fast one arm can draw a body along (m/s) and how hard (m/s2), the same with somebody in tow, off a bare wall, how hard two hands stop it, how far an arm reaches, and how long the line at the waist is
const PULL = 1.25, HAUL = 2.5, LADEN = .78, BARE = .7, STOP = 2.6, ARM = 1.22, SPAN = .735, TETHER = 1.15; // ARM: how far off a hold may be for a hand to set out to it, the body coming after. SPAN: how far an arm really is, from the shoulder to what it holds
// The parts of a body that knock against things: how far up the spine from the chest, and how big
// SHO: how far above the chest a hold is kept as it goes by (shoulder height, where whoever looks out of the helmet can see their hand on it). END: how far past it a pull goes. OFF: how far to the side it is kept. FAIR: the share of full pace at which they are under way. SEE: how far off the middle of the picture a hand can be seen, up and down and to the side, as slopes
const SHO = .3, END = [.3, .52], OFF = .36, FAIR = .75, SEE = [.78, .84];
const HEAD = .2; // a head, in body lengths: as it is drawn
const PARTS = [[.6, .19], [.14, .27], [-.3, .23], [-.66, .16]];

const auto = Move.move;
Object.assign(Move, {
  move(d, i, limp) { const z = d.z; if (!i || !i.hand || limp || z.by || z.task) { if (z.fist) z.fist.L = z.fist.R = 0; return auto.call(this, d, i, limp); } return this.climb(d, i); },
  climb(d, i) {
    const z = d.z, S = this.st, c = z.c, n = z.n, t = this.t, F = z.fist || (z.fist = { L: 0, R: 0 }), T = z.spent || (z.spent = { L: false, R: false }); this.gaze(z, i.yaw ?? z.yaw, i.pitch ?? z.pitch); z.room = S.at(c); this.zone(z); const wall = z.inn ? S.room(c.x, c.y, c.z, 0, S.open, n) : S.off(c, n); z.gap = wall;
    const x = i.x || 0, y = i.y || 0, steer = Math.hypot(x, y) > .25, dir = c1.copy(z.look); if (steer) dir.multiplyScalar(y).addScaledVector(z.side, x).normalize(); z.mag = steer ? 1 : 0; z.way.copy(dir);
    // the legs: wound up while the button is held, and then they straighten
    if (i.push && (z.held || z.wind || wall < .95)) z.wind = Math.min(1, z.wind + DT / CHARGE); else if (z.wind) { const to = c2.copy(z.look), u = dot(to, n); if (u < .15 && wall < 1.6) to.addScaledVector(n, .15 - u).normalize(); z.push = { v: V().copy(to).multiplyScalar(LEAP[0] + (LEAP[1] - LEAP[0]) * z.wind) }; z.pushT = t; for (const s of SIDES) { z.at[s] = null; F[s] = 0; } this.emit('kick', c, z.wind, { m: z.room }); z.wind = 0; }
    for (const s of SIDES) {
      if (!i[s]) T[s] = false; if (z.g[s] || !i[s] || T[s] || z.push && t - z.pushT < .35) { if (z.at[s] && !z.g[s]) z.pushT = t; z.at[s] = null; F[s] = 0; continue; }
      if (!z.at[s]) { if ((this.t * 60 + .5 | 0) % 3) continue; /* a hand that finds nothing goes on feeling for it */ const N = this.pick(d, s, dir, wall); if (!N) continue; z.at[s] = N.p || N; z.rl[s] = N.p ? null : z.offR; z.bare[s] = !!N.p; z.from = N.p ? null : z.offN; F[s] = 0; z.swT = 0; }
      if (!F[s]) { const o = z.off['a' + s], h = z.at[s], l = o && z.swT > 0 ? o.miss : 9, far = near(h, this.shoulder(z, s, d.S, c3)); z.swT += DT; if (l < .07 || z.swT > .3 && far < .74) { F[s] = 1; z.lead = s; z.gripT = t; z.pull = null; this.emit('rung', h, clamp(.25 + z.v.length() * .3, .2, .6), { m: z.room, d }); } else if (far > 1.45 || z.swT > 1.6) z.at[s] = null; else if (far > .68 && (wall < .95 || z.v.lengthSq() > .02 || z.at[other(s)] && F[other(s)])) { const g = c4.copy(h).sub(c).addScaledVector(up1.set(0, 1, 0).applyQuaternion(z.q), -SHO * d.S).normalize(), u = dot(z.v, g); if (u < .9) z.v.addScaledVector(g, Math.min(.9 - u, 3.2 * DT)); } /* the shoulder goes after the hand */ }
    }
    const L = F.L && z.at.L, R = F.R && z.at.R; z.sw = z.at.L && !F.L ? 'L' : z.at.R && !F.R ? 'R' : null; if (!z.lead || !F[z.lead]) z.lead = L ? 'L' : R ? 'R' : null; z.held = !!(L || R); if (z.push) { this.ease(z, z.push.v, 1.6, 5); if (t - z.pushT > .8) z.push = null; }
    else if (i.L && i.R && (L || R)) { c2.copy(dir).multiplyScalar(steer ? .3 : 0); this.ease(z, c2, STOP, 6); }
    else if (z.held) this.stroke(d, z.lead, dir, steer, i.L && i.R); else this.floats(d, n);
    this.lineUp(z); for (const s of SIDES) if (F[s] && z.at[s]) this.armed(d, s); this.go(d, wall); this.turn(d);
  },
  // What a hand squeezed now would go to: the best hold the way they look, or whatever is handiest, or failing that the bare wall
  pick(d, s, dir, wall) { const z = d.z, c = z.c, back = q => { const p = q.p || q; return z.v.lengthSq() > .06 && (p.x - c.x) * dir.x + (p.y - c.y) * dir.y + (p.z - c.z) * dir.z < .02; }; /* on their way, a hand does not go back for what they have passed */ let N = this.hold(d, s, dir, z.at[other(s)], ARM, .12); if (!N) { N = this.hold(d, s, null, z.at[other(s)], ARM, .12); if (N && back(N)) N = null; } if (!N) { N = this.wallHold(d, s, wall); if (N && back(N)) N = null; } return N; },
  // The same for the picture, leaving no trace. out: { L, R }
  wouldTake(d, out) { const z = d.z, keep = [z.offN, z.offR], F = z.fist; for (const s of SIDES) { out[s] = null; if (z.at[s] || z.g[s] || F && F[s]) continue; const N = this.pick(d, s, c6.copy(z.look), z.gap); if (N && !N.p && near(N, this.shoulder(z, s, d.S, c3)) < ARM) out[s] = N; } z.offN = keep[0]; z.offR = keep[1]; if (out.L && out.R && near(out.L, out.R) < .1) out.R = null; return out; },
  // An arm is only so long: what it holds keeps the shoulder within reach
  armed(d, s) { const z = d.z, H = z.at[s], e = c5.copy(this.shoulder(z, s, d.S, c3)).sub(H), l = e.length(); if (l < SPAN - .12) return; e.divideScalar(l); const v = dot(z.v, e), most = l < SPAN ? Math.sqrt(2 * 2.4 * (SPAN - l)) : 0; if (v > most) z.v.addScaledVector(e, -Math.min(v - most, 6 * DT)); if (l > SPAN) z.c.addScaledVector(e, -Math.min(l - SPAN, .012)); },
  // How badly the way the body lies suits what the hands have hold of: reach beyond an arm's length, or behind the back
  ill(d) { const z = d.z; let n = 0; for (const s of SIDES) { const h = z.at[s]; if (!h || z.sw === s || z.g[s]) continue; const e = c5.copy(h).sub(this.shoulder(z, s, d.S, c3)), l = e.length() || .01; const w = c4.copy(e).applyQuaternion(qa.copy(z.q).conjugate()), x = w.x * sgn(s), f = -w.z; n += Math.max(0, l - SPAN) * 2 + Math.max(0, -(.18 + .5 * Math.max(0, -w.y / l)) * l - f - .06) + (x < 0 ? Math.max(0, -.55 * x - f - .06) : 0); } return n; },
  // How far inside what somebody sees a place is, as a slope: below 0 it is out of their picture. The eyes are those of js/space/stage.js
  inSight(d, p) { const z = d.z, S = d.S, up1 = up3.set(0, 1, 0).applyQuaternion(z.q), x = p.x - z.c.x - up1.x * .62 * S + z.flat.x * .3, y = p.y - z.c.y - up1.y * .62 * S - .02, w = p.z - z.c.z - up1.z * .62 * S + z.flat.z * .3, f = x * z.look.x + y * z.look.y + w * z.look.z, r = x * z.side.x + w * z.side.z, u = x * (z.side.y * z.look.z - z.side.z * z.look.y) + y * (z.side.z * z.look.x - z.side.x * z.look.z) + w * (z.side.x * z.look.y - z.side.y * z.look.x); return Math.min(f * SEE[0] - Math.abs(u), f * SEE[1] - Math.abs(r)); },
  // A flat hand on a bare wall, when there is nothing to take hold of
  wallHold(d, s, wall) { const z = d.z; if (wall > 1.05) return null; if (wall > .95) return null; const p = V().copy(this.shoulder(z, s, d.S, c3)), w = z.inn ? this.st.room(p.x, p.y, p.z, 0, this.st.open, nn) : this.st.off(p, nn); p.addScaledVector(nn, -Math.max(0, w - .04)); return near(p, this.shoulder(z, s, d.S, c3)) < SPAN ? { p } : null; },
  // One pull of one arm: along the way they look, or the way the stick says. At the end of the arm it is done; held on to after that, it stops them
  stroke(d, s, dir, steer, both) {
    const z = d.z, H = z.at[s], P = z.pull || (z.pull = { d: V().copy(dir), done: false }); if (steer) { if (P.d.dot(dir) < .8) P.done = false; P.d.copy(dir); } const top = (z.bare[s] ? BARE : PULL) * (this.load(d) ? LADEN : 1), e = c2.copy(H).sub(z.c).addScaledVector(up1.set(0, 1, 0).applyQuaternion(z.q), -SHO * d.S), p = -dot(e, P.d), arm = near(H, this.shoulder(z, s, d.S, c3)); if (P.end === undefined) P.end = clamp(p + .45, END[0], END[1]); /* what is already beside them or behind they push off from */ if (p > P.end || p > 0 && arm > SPAN - .03) P.done = true; if (d.byHand && !both && z.inn && z.room !== OUT && dot(z.v, P.d) > top * FAIR && this.inSight(d, H) < 0) { z.at[s] = null; z.fist[s] = 0; z.spent[s] = true; z.pushT = this.t; z.pull = null; return; } /* indoors and under way, a pull is over when the hand would go out of sight: it lets go and comes back to where they can see it, and waits to be squeezed again. Outside no hand ever lets go by itself */
    if (!P.done) { e.addScaledVector(P.d, p); const l = e.length(), g = c4.copy(P.d).multiplyScalar(Math.max(top, Math.min(1.38, dot(z.v, P.d)))); if (l > .01) g.addScaledVector(e, clamp((l - OFF) * 1.5, -.35, .45) / l); this.mind(z, g); this.ease(z, g, HAUL, 6); return; }
    e.copy(z.c).sub(H).normalize(); const out = dot(z.v, e); if (arm > .66 && out > 0) z.v.addScaledVector(e, -Math.min(out, 3.2 * DT)); z.v.multiplyScalar(1 - (arm > .64 ? 1.6 : .4) * DT);
  },
  // Nothing in hand: as they were going. The fans stir the air, so nobody hangs in the middle of a room for ever. Out there nothing does
  floats(d, n) {
    const z = d.z, S = this.st, gone = this.t - z.pushT; void n; if (gone < 1.5 || z.v.lengthSq() > .05) return; if (z.inn) { let b = 9; c2.set(0, 0, 0); for (const r of S.rails) { if (r.m !== z.room) continue; const q = S.on(r, z.c, c3), l = near(q, z.c); if (l < b) { b = l; c2.copy(q).sub(z.c).divideScalar(l || 1); } } if (b > .75) z.v.addScaledVector(c2, .2 * DT); }
  },
  // Going through an opening they line up with it by themselves: a shoulder or a knee off its edge does that
  lineUp(z) { for (const h of this.st.ways) { if (h.k < .6) continue; const a = this.st.along(h, z.c), L = (h.s1 - h.s0) / 2, r = this.st.aside(h, z.c), into = z.v[h.ax] * (a > 0 ? -1 : 1); if (Math.abs(a) > L + 1.2 || r > h.half + .7 || Math.abs(a) > L && into < .12) continue; const room = clamp(h.half - .62, 0, .34); for (const k of ['x', 'y', 'z']) if (k !== h.ax) { const e = z.c[k] - h.c[k], m = Math.sign(e) * Math.max(0, Math.abs(e) - room); if (m) z.v[k] += (clamp(-m * 2.4, -.6, .6) - z.v[k]) * Math.min(1, DT * 5); } } },

  // How much of a squeeze the opening they are in or just before is: 1 for one that nobody goes through but head first
  tight(z) { let k = 0; if (z.room !== OUT || z.inn) for (const h of this.st.ways) { if (h.k < .6 || h.half > .95) continue; const a = Math.abs(this.st.along(h, z.c)) - (h.s1 - h.s0) / 2, r = this.st.aside(h, z.c); if (a < 1.1 && r < h.half + .6) { z.within = this.t; z.wax = h.ax; z.wway = h; } if (h.ax === 'y' || h.half > .8) continue; /* up or down a shaft they are the right way round already */ if (a < 1.1 && r < h.half + .6) k = Math.max(k, clamp((1.1 - a) * 2, 0, 1)); } return k; },

  // ---------- Solid ----------
  part(z, S, k, o) { return o.copy(z.c).addScaledVector(up1, PARTS[k][0] * S); },
  solid(d) {
    const z = d.z, c = z.c, S = d.S, fixed = m => m.strapped || !!m.z.base && !m.z.afloat, mine = fixed(d) ? 0 : z.held || z.task ? .4 : 1; if (!mine) return; up1.set(0, 1, 0).applyQuaternion(z.q);
    for (const m of this.dolls) {
      if (m === d || m.gone || m.state === 'lost' && m.z.room !== z.room || !!m.z.afloat !== !!z.afloat) continue; const k = m.z; if (near(k.c, c) > 1.95) continue; const his = fixed(m) ? 0 : k.held || k.task ? .4 : 1, share = mine / (mine + his), give = (k.by === d || z.by === m) && !k.tied && !z.tied ? .78 : 1; up2.set(0, 1, 0).applyQuaternion(k.q);
      let o = 0, X = 0, Y = 0, W = 0; for (const [a, r] of PARTS) for (const [b, q] of PARTS) { const x = c.x + up1.x * a * S - k.c.x - up2.x * b * m.S, y = c.y + up1.y * a * S - k.c.y - up2.y * b * m.S, w = c.z + up1.z * a * S - k.c.z - up2.z * b * m.S, l = Math.sqrt(x * x + y * y + w * w), e = (r * S + q * m.S) * give - l; if (e > o) { o = e; const g = l > .01 ? 1 / l : 0; X = g ? x * g : 1; Y = y * g; W = w * g; } }
      if (o <= 0) continue; const s = Math.min(o, .03) * share, u = (z.v.x - k.v.x) * X + (z.v.y - k.v.y) * Y + (z.v.z - k.v.z) * W; c.x += X * s; c.y += Y * s; c.z += W * s; if (u < 0) { if (u < -.5 && this.t > (this.bumpT || 0)) { this.bumpT = this.t + .4; this.emit('thud', c, Math.min(.6, -u * .5), { m: z.room }); } const f = Math.max(u * .3, -1.2 * DT); /* each of a pair is seen to in turn, so between them a knock is stopped at twice this */ z.v.x -= X * f * share; z.v.y -= Y * f * share; z.v.z -= W * f * share; k.v.x += X * f * (1 - share); k.v.y += Y * f * (1 - share); k.v.z += W * f * (1 - share); /* elbows and knees give */ } }
    if (!z.afloat) for (const b of this.crates) { if (near(b.p, c) > b.R + 1.1) continue; for (const [a, r0] of PARTS) { const r = r0 * S, p = c5.copy(c).addScaledVector(up1, a * S), v = c6.copy(p).sub(b.p), l = [dot(v, b.X), dot(v, b.Y), dot(v, b.Z)], H = [b.h.x, b.h.y, b.h.z], q = l.map((e, j) => clamp(e, -H[j], H[j])), g = Math.hypot(l[0] - q[0], l[1] - q[1], l[2] - q[2]); if (g >= r) continue; const N = c2.set(0, 0, 0), ax = [b.X, b.Y, b.Z]; let e; if (g > .001) { for (let j = 0; j < 3; j++) N.addScaledVector(ax[j], (l[j] - q[j]) / g); e = r - g; } else { let j = 0; for (let k = 1; k < 3; k++) if (H[k] - Math.abs(l[k]) < H[j] - Math.abs(l[j])) j = k; N.copy(ax[j]).multiplyScalar(l[j] < 0 ? -1 : 1); e = r + H[j] - Math.abs(l[j]); }
      const m = b.moor ? 1 : .7, u = dot(z.v, N) - dot(b.v, N); c.addScaledVector(N, Math.min(e, .03) * m); if (!b.moor) b.p.addScaledVector(N, -Math.min(e, .03) * .3); if (u < 0) { const f = Math.min(-u, 2.4 * DT); z.v.addScaledVector(N, f * m); if (!b.moor) b.v.addScaledVector(N, -f * .4); } } }
    // head and knees against the walls, as well as the chest
    const by = z.within > this.t - DT * 2.5 /* set a step ago, in turn() */ ? z.wax : null; for (const k of [0, 3]) { const p = this.part(z, S, k, c5), r = PARTS[k][1] * S * .9, g = z.inn ? this.st.room(p.x, p.y, p.z, r, this.st.open, nn) : this.st.off(p, nn) - r; if (by && Math.abs(by === 'x' ? nn.x : by === 'y' ? nn.y : nn.z) > .6) continue; /* by a doorway the wall it is in does not count, or nobody would get through who was not in line with it: floor, ceiling and the sides still do */ if (g < 0 && g > -.5) { c.addScaledVector(nn, Math.min(-g, .012)); const u = dot(z.v, nn); if (u < 0) z.v.addScaledVector(nn, Math.min(-u * .5, 1.4 * DT)); } }
  },

  // ---------- Tied to a waist ----------
  tiedTo(d) { return this.dolls.filter(m => m.z.by === d && m.z.tied && !m.gone); },
  tieOn(d, m) { for (const c of this.crew) for (const s of SIDES) if (c.z.g[s] && c.z.g[s].d === m) c.z.g[s] = null; m.z.by = d; m.z.tied = true; m.z.push = null; this.emit('clip', m.z.c, 1, { m: d.z.room }); },
  // On the end of it they are drawn along only when it is tight, and swing gently to a stop when it is not. What one gains the other gives up
  trailing(d) {
    const z = d.z, m = z.by, k = m.z, l0 = TETHER + .55 * this.tiedTo(m).indexOf(d), u = c2.copy(k.c).sub(z.c), l = u.length() || .01; u.divideScalar(l); const g = c3.copy(z.v), e = l - l0; if (e > 0) { g.copy(k.v).addScaledVector(u, Math.min(1.1, e * 2.6)); this.mind(z, g); const w = c4.copy(z.v); this.ease(z, g, 2.4, 5); if (!k.held && !k.task) { const r = (d.suit ? 200 : 85) / 200; k.v.x -= (z.v.x - w.x) * r; k.v.y -= (z.v.y - w.y) * r; k.v.z -= (z.v.z - w.z) * r; } } else z.v.multiplyScalar(1 - .5 * DT); if (l > 5) this.loose(m, d);
  }
});
Object.assign(Space, { PARTS, TETHER }); void OUT; void UP; void qa; void sgn;
})();
