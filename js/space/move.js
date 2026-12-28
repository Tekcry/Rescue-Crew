// Getting about with no weight, slowly and with care, as somebody of two hundred kilos in a suit does.
// A person near the station has hold of it without being asked. The stick takes them along it hand over hand, the way they look, round corners and through doorways. Letting go is a push, and from then on
// they drift exactly as they were going until something comes within reach again. The body is moved as one piece, with a limit on every speed and every pull, and the arms and legs are drawn after it.
(function () {
const { DT, clamp, _ } = Rescue, { V, Q } = _, { OUT, DOOR, HOVER, BODY, SILL } = Space;
const UP = V(0, 1, 0), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), b1 = V(), b2 = V(), b3 = V(), nn = V(), q1 = Q(), q2 = Q(), M = new THREE.Matrix4(), SIDES = ['L', 'R'], sgn = s => s === 'L' ? -1 : 1, other = s => s === 'L' ? 'R' : 'L';
// Along the hull and inside (m/s), how hard it starts and stops, the hardest a catch may pull (m/s2), a push (m/s) and how long the strongest takes to wind up, turning while held and while adrift (rad/s), and how near the hull has to be to take hold
const PACE = [.6, .9], EASE = .95, CATCH = 1.35, LEAP = [.5, 1.2], CHARGE = .9, TURN = [.55, .3], NEAR = 1.15, HANDS = 1.05, REACH = .64;
const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), away = (v, n) => v.x * n.x + v.y * n.y + v.z * n.z;
const fresh = () => ({ c: V(), v: V(), q: Q(), w: 0, spin: V(), yaw: 0, pitch: 0, look: V(0, 0, -1), flat: V(0, 0, -1), side: V(1, 0, 0), n: V(0, 1, 0), way: V(), mag: 0, held: true, inn: true, wind: 0, push: null, pushT: -9, freeT: 0, catchT: -9, room: 0, g: { L: null, R: null }, was: { L: false, R: false }, at: { L: null, R: null }, sw: null, task: null, by: null, jet: null, hands: 0, off: {}, lag: V(), gap: 0, born: 0, sway: 0 });
// Where each joint is from the middle of the chest, in body lengths: across, up the spine, forward. Weightless and at ease everything is a little bent
const SET = { nk: [0, .32, 0], hd: [0, .62, .04], sL: [-.21, .24, 0], sR: [.21, .24, 0], hL: [-.12, -.24, 0], hR: [.12, -.24, 0] }, REST = { eL: [-.31, -.02, .1], eR: [.31, -.02, .1], aL: [-.2, .02, .35], aR: [.2, .02, .35], kL: [-.13, -.53, .2], kR: [.13, -.53, .2], fL: [-.12, -.83, .0], fR: [.12, -.83, .0] }, LIMP = { eL: [-.38, .12, .12], eR: [.36, .06, .16], aL: [-.42, .14, .38], aR: [.34, .0, .42], kL: [-.15, -.54, .16], kR: [.14, -.56, .1], fL: [-.16, -.85, -.04], fR: [.13, -.88, -.08] };

const Move = {
  gaze(z, yaw, pitch) { z.yaw = yaw; z.pitch = clamp(pitch, -1.35, 1.35); const c = Math.cos(z.pitch); z.look.set(-Math.sin(yaw) * c, Math.sin(z.pitch), -Math.cos(yaw) * c); z.flat.set(-Math.sin(yaw), 0, -Math.cos(yaw)); z.side.set(Math.cos(yaw), 0, -Math.sin(yaw)); },
  toward(z, v) { const l = v.length() || 1; return { yaw: Math.atan2(-v.x, -v.z), pitch: Math.asin(clamp(v.y / l, -1, 1)) }; },
  // Somebody with no thumb on the looking stick still sees where they are going: the view comes round by itself towards the way they steer. a: { yaw, pitch, still }
  follow(a, x, y, looking, dt) { a.still = looking ? 0 : (a.still || 0) + dt; if (a.still < .6) return; const k = Math.min(1, a.still - .6); if (Math.abs(x) > .2) a.yaw -= x * .8 * k * dt; if (Math.hypot(x, y) > .2) a.pitch -= clamp(a.pitch, -.35, .35) * k * dt; },
  // Stands somebody somewhere, facing along fwd, quite still
  put(d, c, fwd, up = UP) { const z = d.z; z.c.copy(c); z.v.set(0, 0, 0); a1.crossVectors(fwd, up).normalize(); a2.crossVectors(a1, fwd).normalize(); M.makeBasis(a1, a2, a3.copy(fwd).normalize().negate()); z.q.setFromRotationMatrix(M); z.w = 0; z.spin.set(0, 0, 0); this.gaze(z, Math.atan2(-fwd.x, -fwd.z), 0); z.room = this.st.at(z.c); z.inn = z.room !== OUT; z.held = true; z.push = z.task = z.jet = z.sw = z.by = null; z.g.L = z.g.R = z.at.L = z.at.R = null; z.wind = 0; z.off = {}; z.mag = 0; z.born++; z.lag.set(0, 0, 0); this.limbs(d, 0); for (const q of d.all) q.vx = q.vy = q.vz = 0; },

  // One step of anybody: what they mean to do, then where that takes them
  move(d, i, limp) {
    const z = d.z, S = this.st, c = z.c, n = z.n, dt = DT; if (!limp) this.gaze(z, i.yaw === undefined ? z.yaw : i.yaw, i.pitch === undefined ? z.pitch : i.pitch); z.room = S.at(c); this.zone(z);
    const D = z.inn ? 0 : S.off(c, n), wall = z.inn ? S.room(c.x, c.y, c.z, 0, S.open, n) : D; z.gap = wall; // how much room there is, and n points into it
    const x = limp ? 0 : i.x || 0, y = limp ? 0 : i.y || 0, mag = Math.min(1, Math.hypot(x, y)), want = a5.set(0, 0, 0); z.mag = mag; if (mag > .08) want.copy(z.look).multiplyScalar(y).addScaledVector(z.side, x).normalize(); z.way.copy(want);
    if (z.task && !limp) return this.brace(d); if (limp || z.by) { z.held = false; z.wind = 0; z.push = null; return this.adrift(d, limp); }
    // letting go: wound up while the button is held, and then the legs straighten
    if (i.push && (z.held || z.wind)) z.wind = Math.min(1, z.wind + dt / CHARGE); else if (z.wind) { const to = b1.copy(z.look), u = away(to, n); if (u < .15 && wall < 1.6) to.addScaledVector(n, .15 - u).normalize(); z.push = { v: V().copy(to).multiplyScalar(LEAP[0] + (LEAP[1] - LEAP[0]) * z.wind) }; z.pushT = this.t; z.held = false; this.emit('kick', c, z.wind, { m: z.room }); z.wind = 0; }
    if (z.push) { this.ease(z, z.push.v, 1.45, 5); if (this.t - z.pushT > 1.1) z.push = null; } else if (z.held) this.along(d, want, mag, D, wall); else { // drifting: the next thing within reach is caught
      const r = z.inn ? 1 : NEAR, gone = this.t - z.pushT; if (wall < r && gone > .5 && (gone > 2.5 || away(z.v, n) < .05 || wall < .62)) { z.held = true; z.catchT = this.t; this.emit('hold', c, clamp(z.v.length() / 1.2, .2, 1), { m: z.room }); } }
    this.go(d, wall); this.turn(d);
  },
  // Inside is whatever the rooms, the doorways and the porch hold. From outside, steering at the open outer door brings somebody in through the porch
  zone(z) {
    const h = this.st.hatches[1], x = z.c.x, y = z.c.y, w = z.c.z - h.t, r = Math.hypot(y, w); if (z.room !== OUT) { z.inn = true; return; } if (z.inn) { if (x > SILL + .62 || x < SILL - .4 && r > DOOR + .6) z.inn = false; return; } if (h.k > .6 && x < SILL + 1.9 && x > SILL && r < 1.7) { if (z.by) { z.inn = z.by.z.inn; return; } const a = h.k > .6 && z.mag > .1 ? (z.way.x * (SILL - .8 - x) - z.way.y * y - z.way.z * w) / Math.hypot(SILL - .8 - x, r) : 0; if (a > .6) z.inn = true; }
  },
  // Brings the speed towards v, no harder than a
  ease(z, v, a, k = 3) { const x = (v.x - z.v.x) * k, y = (v.y - z.v.y) * k, w = (v.z - z.v.z) * k, l = Math.sqrt(x * x + y * y + w * w), m = l > a ? a / l : 1; z.v.x += x * m * DT; z.v.y += y * m * DT; z.v.z += w * m * DT; },
  // Held on. Outside it is along the hull at arm's length from it; inside it is wherever the stick says
  along(d, want, mag, D, wall) {
    const z = d.z, n = z.n, S = this.st, load = this.load(d) ? .72 : 1, v = b1.set(0, 0, 0); const fresh = this.t - z.catchT; let over = false; if (z.inn) {
      v.copy(want).multiplyScalar(PACE[1] * mag * load); if (mag > .1) for (const h of S.hatches) if (h.k > .6) { const X = h.ax === 'x', a = ((X ? z.c.x : z.c.z) - h.mid), g = X ? want.x : want.z, t = (X ? z.c.z : z.c.x) - h.t; if (Math.abs(g) < .45 || a * g > .75 || Math.abs(a) > 2 || Math.abs(t) > 1.5 || Math.abs(z.c.y) > 1.5) continue; /* lines up with a doorway on the way through it */ const u = clamp(-t * 1.3, -.45, .45), w = clamp(-z.c.y * 1.3, -.45, .45); if (X) v.z = v.z * .3 + u; else v.x = v.x * .3 + u; v.y = v.y * .3 + w; if (Math.abs(a) < .9 && Math.hypot(t, z.c.y) > .55) { if (X) v.x *= .35; else v.z *= .35; } }
{ const u = away(v, n), least = (BODY - wall) * 1.1; if (u < least) v.addScaledVector(n, Math.min(least, .3) - u); } } // slows down towards a wall as an arm would
    else { const into = -away(want, n); if (mag > .08) { const m = b2.copy(want).addScaledVector(n, into), l = m.length(); if (l > .3) m.multiplyScalar(Math.max(l, .75) / l); else { m.copy(UP).addScaledVector(n, -n.y); const u = m.length(); if (into > .6 && u > .4) m.multiplyScalar((z.pitch < -.6 ? -.75 : .75) / u); else m.set(0, 0, 0); } /* straight at a wall means up it */ v.copy(m).multiplyScalar(PACE[0] * mag * load); if (into < -.6) { const q = b3.copy(z.c).addScaledVector(want, 1.6), e = S.off(q, nn); if (e < 1.7) { q.addScaledVector(nn, HOVER - e).sub(z.c).normalize(); v.copy(q).multiplyScalar(PACE[0] * mag * load); over = true; } } /* straight away from it is across to the next thing, if that is in reach */ } if (!over) v.addScaledVector(n, clamp((HOVER - D) * 1.1, -.3, .3)); }
    this.ease(z, v, fresh < 1.4 ? CATCH : EASE, fresh < 1.4 ? 2.6 : 3.2); void d;
  },
  // Nothing in hand, or nobody at home: as they were going, slowed by whoever has hold of them
  adrift(d, limp) { const z = d.z; if (z.by) this.towed(d); if (limp) { z.held = false; } this.go(d, z.gap); this.turn(d, limp); },
  // Whoever is held is brought along beside the one who holds them, on arms that give
  towed(d) {
    const z = d.z, m = z.by, k = m.z, s = k.g.L && k.g.L.d === d ? -1 : 1, thru = k.inn && this.st.hatches.some(h => h.k > .6 && near(h.c, k.c) < 1.9), to = b1.copy(k.c).addScaledVector(k.side, s * (thru ? .16 : .62)).addScaledVector(k.flat, thru ? -.95 : .2); to.y -= thru ? .05 : .22; const x = (to.x - z.c.x) * 2.2, y = (to.y - z.c.y) * 2.2, w = (to.z - z.c.z) * 2.2, l = Math.hypot(x, y, w), q = l > .8 ? .8 / l : 1; b2.set(k.v.x + x * q, k.v.y + y * q, k.v.z + w * q); b3.copy(z.v); this.ease(z, b2, 1.4, 3); const mass = d.suit ? 200 : 85; if (!k.held && !k.task) { const r = mass / 200; k.v.x -= (z.v.x - b3.x) * r; k.v.y -= (z.v.y - b3.y) * r; k.v.z -= (z.v.z - b3.z) * r; } // with nobody on the station, what one gains the other gives up
    if (near(z.c, k.c) > 2.6) this.loose(m, d);
  },
  load(d) { const g = d.z.g; return g.L && g.L.k === 'doll' || g.R && g.R.k === 'doll'; },
  loose(m, d) { for (const s of SIDES) if (m.z.g[s] && m.z.g[s].d === d) m.z.g[s] = null; if (d.z.by === m) d.z.by = null; },
  // At work: drawn up to it, feet hooked, both hands on it
  brace(d) { const z = d.z, k = z.task; z.held = true; const to = b1.copy(k.p).addScaledVector(k.n, .82).sub(z.c); to.y -= .1; const l = to.length(), v = Math.min(.55, l * 1.5); to.multiplyScalar(l > .001 ? v / l : 0); this.ease(z, to, EASE, 3.2); this.go(d, z.gap); this.turn(d); },
  // Moves the whole body, and keeps it out of what is solid and off everybody else
  go(d, wall) {
    const z = d.z, c = z.c, S = this.st, sp = z.v.length(), top = 1.38; if (sp > top && !(this.t < (z.thrown || 0))) z.v.multiplyScalar(Math.max(top / sp, 1 - 1.5 * DT / sp)); c.addScaledVector(z.v, DT);
    const out = !z.inn, g = out ? S.off(c, nn) - .46 : S.room(c.x, c.y, c.z, d.S < 1.1 ? .4 : .44, S.open, nn); if (g < 0 && g > -1.2) { const u = away(z.v, nn); if (u < 0) { if (u < -.35) this.emit('thud', c, Math.min(1, -u), { m: z.room }); z.v.addScaledVector(nn, -u * (z.held ? .25 : .35)); } c.addScaledVector(nn, Math.min(-g, .5 * DT + .012 * (g < -.2 ? 3 : 1))); } void wall;
    for (const m of this.dolls) { if (m === d || m.gone || m.z.by === d || z.by === m || !m.z) continue; const x = c.x - m.z.c.x, y = c.y - m.z.c.y, w = c.z - m.z.c.z, l = Math.sqrt(x * x + y * y + w * w); if (l > .74 || l < .001) continue; const k = (.74 - l) * 1.6 * DT / l; z.v.x += x * k * 1.2; z.v.y += y * k * 1.2; z.v.z += w * k * 1.2; c.x += x * k * .4; c.y += y * k * .4; c.z += w * k * .4; } // elbow room, given gently
  },
  // The body comes round after the look, leaning into the way it goes, with the legs kept clear of the hull
  turn(d, limp) {
    const z = d.z; if (limp && !z.by) { const w = z.spin.length(); if (w > 1e-4) z.q.premultiply(q1.setFromAxisAngle(a1.copy(z.spin).divideScalar(w), w * DT)).normalize(); if (z.gap < .8) z.spin.multiplyScalar(1 - DT * .5); return; }
    const face = z.by ? z.by.z : z, sp = Math.min(1, z.v.length() / .6), up = a1.copy(UP), f = a2.copy(face.flat); if (z.task) { f.set(z.task.p.x - z.c.x, 0, z.task.p.z - z.c.z); if (f.lengthSq() < .04) f.copy(face.flat); f.normalize(); } const lean = z.task ? .1 : z.held ? .18 + .5 * sp : .3; up.addScaledVector(f, Math.tan(lean)); if (!z.inn && z.held) up.addScaledVector(z.n, z.n.y > .2 ? 0 : .15); up.normalize();
    for (let k = 0; k < 3; k++) { const p = a3.copy(z.c).addScaledVector(up, -1.05), g = z.inn ? this.st.room(p.x, p.y, p.z, .3, this.st.open, nn) : this.st.off(p, nn) - .3; if (g >= 0) break; up.addScaledVector(nn, g * .9).normalize(); } // legs swung clear
    if (z.wind) up.addScaledVector(z.look, z.wind * .5).normalize(); a3.crossVectors(f, up); if (a3.lengthSq() < .01) a3.copy(face.side); a3.normalize(); a4.crossVectors(up, a3).normalize(); /* forward */ M.makeBasis(a3, up, b3.copy(a4).negate()); q1.setFromRotationMatrix(M); const dot = Math.abs(z.q.dot(q1)), g = 2 * Math.acos(clamp(dot, 0, 1)), rate = z.held ? TURN[0] : z.by ? .5 : TURN[1], goal = Math.min(rate, g * 1.3); z.w += clamp(goal - z.w, -1.6 * DT, .7 * DT); if (g > 1e-4 && z.w > 0) z.q.slerp(q1, Math.min(1, z.w * DT / g)).normalize();
  },
  // ---------- Hands on people and lines: one hand each, for as long as its button is held ----------
  grips(d, i) {
    const z = d.z; for (const s of SIDES) { const w = !!i[s], hit = w && !z.was[s], g = z.g[s]; z.was[s] = w; if (g) { if (!w || z.task && z.task.both || g.k === 'doll' && (g.d.gone || g.d.state === 'lost' || g.d.state === 'safe' || g.d.z.by !== d) || g.k === 'line' && !g.line.on) { if (g.k === 'doll' && g.d.z.by === d) g.d.z.by = null; z.g[s] = null; } } else if (w && !z.task) { const n = this.grasp(d); if (n && !(z.g[other(s)] && (z.g[other(s)].d && z.g[other(s)].d === n.d || z.g[other(s)].line && z.g[other(s)].line === n.line))) { z.g[s] = n; if (n.d) { n.d.z.by = d; n.d.z.push = null; } this.emit(n.d ? 'take' : 'line', n.d ? n.d.z.c : z.c, .7, { m: z.room }); } void hit; } }
  },
  // The one person or line a hand would take: in front, and close
  grasp(d) { const z = d.z; let b = null, bn = 1.75; for (const m of this.dolls) { if (m === d || m.gone || m.state === 'lost' || m.state === 'safe' || m.z.by || m.shut || m.own && !this.limp(m) && m.z.held) continue; const n = near(m.z.c, z.c), f = ((m.z.c.x - z.c.x) * z.flat.x + (m.z.c.z - z.c.z) * z.flat.z) / (n || 1), u = n + (f < -.2 ? .7 : 0); if (u < bn) { bn = u; b = { k: 'doll', d: m }; } } if (b) return b; bn = 1.5; for (const L of this.lines) if (L.on && L.d !== d) for (let i = 0; i < L.n.length - 1; i++) { const n = near(L.n[i], z.c); if (n < bn) { bn = n; b = { k: 'line', line: L, i }; } } return b; },
  letAll(d) { const z = d.z; for (const s of SIDES) { const g = z.g[s]; if (g && g.d && g.d.z.by === d) g.d.z.by = null; z.g[s] = null; } z.task = null; },

  // ---------- Arms and legs ----------
  // Every joint has its place from the chest and goes there at its own quiet pace. A hand that holds a rail stays on it while the body goes past, then swings on to the next
  limbs(d, dt = DT) {
    const z = d.z, S = d.S, c = z.c, p = d.p, limp = this.limp(d), off = z.off, set = limp ? LIMP : REST, R = b1.set(1, 0, 0).applyQuaternion(z.q), U = b2.set(0, 1, 0).applyQuaternion(z.q), F = b3.set(0, 0, -1).applyQuaternion(z.q), at = (l, o) => o.set((R.x * l[0] + U.x * l[1] + F.x * l[2]) * S, (R.y * l[0] + U.y * l[1] + F.y * l[2]) * S, (R.z * l[0] + U.z * l[1] + F.z * l[2]) * S), mark = (q, o) => { const x = c.x + o.x, y = c.y + o.y, w = c.z + o.z; if (dt) { q.vx = (x - q.x) / dt; q.vy = (y - q.y) / dt; q.vz = (w - q.z) / dt; } q.x = x; q.y = y; q.z = w; };
    for (const k in SET) mark(p[k], at(SET[k], a1)); if (!z.hold0) z.hold0 = true; const sp = z.v.length(), t = this.t + d.seed;
    if (dt) z.lag.lerp(z.v, 1 - Math.exp(-dt / .9)); /* the legs feel a start or a stop later than the chest does */ const lx = clamp((z.lag.x - z.v.x) * .35, -.2, .2), ly = clamp((z.lag.y - z.v.y) * .35, -.2, .2), lz = clamp((z.lag.z - z.v.z) * .35, -.2, .2);
    if (!limp) this.palms(d, R, U, F, sp, dt);
    for (const k of ['aL', 'aR', 'kL', 'kR', 'fL', 'fR']) {
      const arm = k[0] === 'a', s = k[1], o = off[k] || (off[k] = { p: at(set[k], V()), v: V() }), to = at(set[k], a1); if (arm) { const h = z.at[s], g = z.g[s]; if (limp || !dt) { to.y += Math.sin(t * .5 + (s === 'L' ? 0 : 2)) * .015; } else if (z.task && !g) to.set(z.task.p.x - c.x, z.task.p.y - c.y, z.task.p.z - c.z).addScaledVector(R, sgn(s) * .15).addScaledVector(z.task.n, .06); else if (g) { if (g.d) to.set(g.d.z.c.x - c.x, g.d.z.c.y + .1 - c.y, g.d.z.c.z - c.z).addScaledVector(z.side, -sgn(s) * .22); else { const q = g.line.n[g.i]; to.set(q.x - c.x, q.y - c.y, q.z - c.z); } } else if (h) to.set(h.x - c.x, h.y - c.y, h.z - c.z); else to.y += Math.sin(t * .6 + (s === 'L' ? 0 : 1.7)) * .02; }
      else { if (sp > .05 && z.held && !z.task) { const j = Math.min(1, sp / .5); to.addScaledVector(F, (k[0] === 'k' ? -.14 : -.12) * j * S).addScaledVector(U, (k[0] === 'k' ? -.05 : -.1) * j * S); } if (z.wind) to.addScaledVector(U, z.wind * (k[0] === 'k' ? .12 : .34) * S).addScaledVector(F, z.wind * .12 * S); to.x += lx * (k[0] === 'k' ? .6 : 1); to.y += ly * (k[0] === 'k' ? .6 : 1) + Math.sin(t * .45 + (s === 'L' ? 0 : .8)) * .012; to.z += lz * (k[0] === 'k' ? .6 : 1); a2.set(c.x + to.x, c.y + to.y, c.z + to.z); const g = z.inn ? this.st.room(a2.x, a2.y, a2.z, .13, this.st.open, nn) : this.st.off(a2, nn) - .13; if (g < 0 && g > -.8) to.addScaledVector(nn, -g); }
      if (arm) { const sh = at(SET['s' + s], a2), l = near(to, sh), max = REACH; if (l > max) { to.sub(sh).multiplyScalar(max / l).add(sh); } }
      if (!dt) { o.p.copy(to); o.v.set(0, 0, 0); } else this.trail(o, to, arm ? HANDS : .8, arm ? 9 : 4.5, dt); mark(p[k], o.p);
    }
    // elbows out and down, wherever hand and shoulder are
    for (const s of SIDES) { const sh = at(SET['s' + s], a1), h = off['a' + s].p, [l1, l2] = d.D.arm, A = l1 * S, B = l2 * S, x = a2.copy(h).sub(sh), l = clamp(x.length(), .12, A + B - .004); x.normalize(); const a = (A * A - B * B + l * l) / (2 * l), e = Math.sqrt(Math.max(0, A * A - a * a)), pole = a3.copy(U).multiplyScalar(-.75).addScaledVector(R, sgn(s) * .6).addScaledVector(F, -.25); pole.addScaledVector(x, -away(pole, x)); if (pole.lengthSq() < .01) pole.copy(R).multiplyScalar(sgn(s)); pole.normalize(); const to = a4.copy(sh).addScaledVector(x, a).addScaledVector(pole, e), o = off['e' + s] || (off['e' + s] = { p: V().copy(to), v: V() }); if (!dt) { o.p.copy(to); o.v.set(0, 0, 0); } else this.trail(o, to, HANDS, 12, dt); mark(p['e' + s], o.p); }
    d.frame();
  },
  // Goes after a place that may itself be moving, no faster than max and without a jerk
  trail(o, to, max, k, dt) { let x = (to.x - o.p.x) * k, y = (to.y - o.p.y) * k, w = (to.z - o.p.z) * k; const l = Math.sqrt(x * x + y * y + w * w); if (l > max) { const m = max / l; x *= m; y *= m; w *= m; } const q = Math.min(1, dt * 14); o.v.x += (x - o.v.x) * q; o.v.y += (y - o.v.y) * q; o.v.z += (w - o.v.z) * q; o.p.addScaledVector(o.v, dt); },
  // Which place on which rail each hand has, or is on its way to
  palms(d, R, U, F, sp, dt) {
    const z = d.z, c = z.c, S = d.S; if (!z.held || z.task || z.wind > .1) { if (!z.held || z.task) { z.at.L = z.at.R = null; z.sw = null; } return; } const go = sp > .1 ? a3.copy(z.v).divideScalar(sp) : a3.set(0, 0, 0), moving = sp > .1; for (const s of SIDES) { if (z.g[s]) { z.at[s] = null; continue; } }
    if (z.sw && dt) { const o = z.off['a' + z.sw]; z.swT = (z.swT || 0) + dt; const h = z.at[z.sw]; if (!h || !o || z.swT > 1.3 || Math.hypot(h.x - c.x - o.p.x, h.y - c.y - o.p.y, h.z - c.z - o.p.z) < .07) { if (h) this.emit('rung', h, .2 + sp * .4, { m: z.room }); z.sw = null; } else return; }
    let s = null, bn = -9; for (const k of SIDES) { if (z.g[k]) continue; const h = z.at[k], u = h ? moving ? -((h.x - c.x) * go.x + (h.y - c.y) * go.y + (h.z - c.z) * go.z) - .16 : Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) > .92 ? 1 : -1 : (z.handT || 0) < this.t ? .5 : -1; if (u > 0 && u > bn) { bn = u; s = k; } } if (!s) return;
    const sh = a1.copy(R).multiplyScalar(sgn(s) * .21 * S).addScaledVector(U, .24 * S).add(c), P = a2.copy(c).addScaledVector(go, moving ? .5 : 0).addScaledVector(z.side, sgn(s) * .24).addScaledVector(F, moving ? .12 : .32).addScaledVector(z.n, -.3); P.y -= .12; let b = null; bn = .85; const ot = z.at[other(s)]; for (const r of this.st.rails) { if (r.m !== z.room && !(z.inn && z.room === OUT)) continue; const x = r.c.x - c.x, y = r.c.y - c.y, w = r.c.z - c.z, f = r.l / 2 + 1; if (x * x + y * y + w * w > f * f) continue; this.st.on(r, P, a4); const u = Math.hypot(a4.x - sh.x - go.x * .2, a4.y - sh.y - go.y * .2, a4.z - sh.z - go.z * .2), n = near(a4, P) + Math.max(0, u - .55) * 1.5 + (ot && near(ot, a4) < .2 ? .35 : 0); if (n < bn && u < .86) { bn = n; b = b || V(); b.copy(a4); } }
    if (!b) { z.at[s] = null; z.handT = this.t + .4; return; } if (z.at[s] && near(b, z.at[s]) < .12) { if (moving) return; } z.at[s] = b; z.sw = s; z.swT = 0;
  }
};
globalThis.Space = Object.assign(Space, { Move, fresh, SIDES, PACE, LEAP, CHARGE, near, sgn });
void q2; void DOOR;
})();
