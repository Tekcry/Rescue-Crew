// Looking for people from the air, and pointing things out: the camera under the nose, the scanner that watches its picture, who it has found, and everybody's pings.
// The camera seat's player sends where the camera points and how far it is zoomed in. What it can make out is worked out here, so that everyone in the crew is told the same thing.
// Same sums on every computer: no Math.random, no ** and nothing here knows about drawing or about who is playing.
(function () {
const { Sim, DT, clamp, OUT, HULL, _ } = Rescue, { V, Q, UP } = _;
const c1 = V(), c2 = V(), c3 = V(), c4 = V(), c5 = V(), c6 = V(), eye = V(), f = V(), r = V(), u = V(), qa = Q(), W = {}, ROLL = Q().setFromAxisAngle(V(0, 0, 1), -HULL.roll);
const TURRET = V(-.75, -2.12, -3.1), WIDE = .4663, PX = 540 / WIDE, ZOOM = 10; // where it hangs, half its height of view at 1x (50 degrees in all), points on the sensor for something a metre across a metre away, and the most it zooms
const SEEN = 7, HAZE = { squall: .0015, storm: .003, monster: .0048 }, ROUGH = { squall: 1, storm: 1.3, monster: 1.7 }; // points it takes to tell a person from a wave, what the air takes away with every metre, and what spray and rain add
const FIRM = 1, HELD = 25, PING = { in: .3, hold: 5, out: .6 }; PING.life = PING.in + PING.hold + PING.out; // seconds for a box to firm up, for someone found to stay marked, and a ping's life from first to last
const BACK = [1.2, 2.4, 4, 6.5, 10, 15, 22, 32, 45];

const extra = {
  // ---------- What stands between two places ----------
  // Ships, houses, wrecks, containers and the rig's steel. The last bit of the way does not count, so that nobody is hidden by the deck they stand on
  unseen(a, b) {
    if (this.rig && !this.rig.sees(a, b)) return true; const far = a.distanceTo(b), end = far > .8 ? 1 - .5 / far : .5;
    const cut = (p, q, o) => { let t0 = 0, t1 = end; for (const [s, e, lo, hi] of [[p.x, q.x, o.x0, o.x1], [p.y, q.y, o.y0, o.y1], [p.z, q.z, o.z0, o.z1]]) { const v = e - s; if (Math.abs(v) < 1e-6) { if (s < lo || s > hi) return false; continue; } const x = (lo - s) / v, y = (hi - s) / v; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); if (t0 >= t1) return false; } return true; };
    const near = (p, R) => { c4.copy(b).sub(a); const k = clamp(((p.x - a.x) * c4.x + (p.y - a.y) * c4.y + (p.z - a.z) * c4.z) / (far * far || 1), 0, 1); return c4.multiplyScalar(k).add(a).distanceToSquared(p) < R * R; };
    for (const d of this.decks) { if (d.gone || d.raft || d.rib || d.rig || d.kind === 'field' || !near(d.pos, (d.span || d.half + d.hw) + (d.deep || 0) + 12)) continue; const p = d.local(a, c1), q = d.local(b, c2); if (!d.bare && d.kind !== 'roof' && cut(p, q, { x0: -d.hw, x1: d.hw, y0: -d.deep, y1: -.15, z0: -d.half, z1: d.half })) return true; if (d.pitch && cut(p, q, { x0: -d.hw * .5, x1: d.hw * .5, y0: -.1, y1: d.hw * d.pitch * .5, z0: -d.half, z1: d.half })) return true; for (const l of [d.solid, d.cargo]) if (l) for (const o of l) if (!o.air && cut(p, q, o)) return true; }
    for (const o of this.boats) { if (o.pos.y < -20 || !near(o.pos, 16)) continue; qa.copy(o.q).conjugate(); const p = c1.copy(a).sub(o.pos).applyQuaternion(qa).applyQuaternion(ROLL), q = c2.copy(b).sub(o.pos).applyQuaternion(qa).applyQuaternion(ROLL).sub(p), k = -p.dot(q) / (far * far), h = 14 / far; if (cut(p, c6.copy(p).add(q), STERN)) return true; /* the shape hitHull has in sim.js, tried every metre of the way past it */ for (let i = 0; i <= 28; i++) { const t = k - h + i / 14 * h; if (t < 0 || t > end) continue; const z = Math.abs(p.z + q.z * t) / HULL.half; if (z >= 1) continue; const g = Math.sqrt(1 - z * z * z), x = (p.x + q.x * t) / (HULL.beam * g), y = (p.y + q.y * t - HULL.cy) / (HULL.deep * g); if (x * x + y * y < .92) return true; } }
    for (const o of this.adrift) if (!o.gone && near(o.pos, 5)) { qa.copy(o.q).conjugate(); if (cut(c1.copy(a).sub(o.pos).applyQuaternion(qa), c2.copy(b).sub(o.pos).applyQuaternion(qa), CRATE)) return true; } return false;
  },
  // Is a wave in the way? Only the last stretch matters: from the air the line is well over the crests until it gets close
  drowned(a, b) { const n = a.distanceTo(b), x = (a.x - b.x) / n, y = (a.y - b.y) / n, z = (a.z - b.z) / n; for (const k of BACK) { if (k > n) break; if (this.sea.at(b.x + x * k, b.z + z * k, this.t, W).h > b.y + y * k + .08) return true; } return false; },
  // Where a line of sight ends: on the sea, a deck, a roof, the ground or steel. far when it meets nothing
  ray(o, d, far, to) {
    const flat = Math.sqrt(d.x * d.x + d.z * d.z) || 1e-6, L = []; for (const g of this.decks) { if (g.gone || g.rig || g.rib || g.raft) continue; const x = g.pos.x - o.x, z = g.pos.z - o.z, k = clamp((x * d.x + z * d.z) / flat, 0, far * flat), a = x - d.x / flat * k, b = z - d.z / flat * k, R = (g.span || g.half + g.hw) + 4; if (a * a + b * b < R * R) L.push(g); } /* only what stands along the line */
    const lv = this.town ? this.town.level(this.t) : 0, top = lv + this.sea.amp + .5; let n = 3, hit = false; for (let i = 0; i < 260 && n < far; i++) { const p = to.copy(o).addScaledVector(d, n); if (p.y < top && p.y < this.sea.at(p.x, p.z, this.t, W).h || this.solidHere(p, L)) { hit = true; break; } n += clamp(n * .012, .7, 3); }
    if (hit) { let a = Math.max(0, n - clamp(n * .012, .7, 3)), b = n; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, p = to.copy(o).addScaledVector(d, m); if (p.y < top && p.y < this.sea.at(p.x, p.z, this.t, W).h || this.solidHere(p, L)) b = m; else a = m; } n = b; } to.copy(o).addScaledVector(d, Math.min(n, far)); return hit;
  },
  solidHere(p, near) {
    if (this.rig && this.rig.solidAt(p)) return true; for (const d of near) { if (Math.abs(p.x - d.pos.x) + Math.abs(p.z - d.pos.z) > ((d.span || d.half + d.hw) + 4) * 1.5) continue; const l = d.local(p, c5); if (Math.abs(l.z) < d.half + .5) { const g = d.floor(l.x, l.y + .3, l.z); if (g > -50 && l.y < g && l.y > -(d.deep || 1)) return true; } if (d.solid) for (const b of d.solid) if (!b.air && l.x > b.x0 && l.x < b.x1 && l.y > b.y0 && l.y < b.y1 && l.z > b.z0 && l.z < b.z1) return true; }
    return !!this.town && p.y < Rescue.valley(p.x, p.z);
  },

  // ---------- The camera and its scanner ----------
  camEye(o) { return this.heli.point(TURRET, o); },
  // The way it looks: y turned, p down from level
  camDir(y, p, o) { const c = Math.cos(p); return o.set(-Math.sin(y) * c, -Math.sin(p), -Math.cos(y) * c); },
  scoutStep(inp) {
    this.pingStep(inp); const g = this.downT === null ? this.gunner : null, S = this.scan || (this.scan = []); if (!g) { this.aim = this.laser = null; S.length = 0; return; }
    const i = inp.crew && inp.crew[g.n] && inp.crew[g.n].cam, w = g.own.cam || (g.own.cam = { y: this.yaw, p: .3, z: 1, a: 1.6, ir: 0, turn: 0, idle: 1 }); if (i) { const e = Math.abs(Math.atan2(Math.sin(i.y - w.y), Math.cos(i.y - w.y))) + Math.abs(i.p - w.p); w.turn += (e / DT - w.turn) * .1; w.y = i.y; w.p = clamp(i.p, -.6, 1.55); w.z = clamp(i.z, 1, ZOOM); w.a = clamp(i.a || 1.6, .4, 4); w.ir = i.ir ? 1 : 0; w.l = i.l ? 1 : 0; w.idle = 0; } else { w.turn = w.l = 0; w.idle = (w.idle === undefined ? 1 : w.idle) + DT; } if (w.idle > .3) { this.aim = this.laser = null; S.length = 0; return; } /* sitting there, not looking */
    this.camEye(eye); this.camDir(w.y, w.p, f); if (this.n % 4 === 1 || !this.aim || w.l && this.n % 2) { const a = this.aim || (this.aim = V()); this.aimed = this.ray(eye, f, w.l ? 420 : 170, a); }
    this.laser = w.l && this.aimed ? this.aim : null; // the green pointer: where the camera looks, for everyone to see
    if (!this.scanner) { S.length = 0; return; } // only the gentlest weather has the scanner that finds people by itself. Otherwise somebody has to see them, and say so or point
    if (this.n % 6) return; const dt = DT * 6; r.crossVectors(f, UP).normalize(); u.crossVectors(r, f); const steady = clamp(1.7 - w.turn * w.z * 1.1, 0, 1), look = (key, d, j) => { const see = this.makesOut(w, d, j); let e = S.find(e => e.key === key); if (!e) { if (!see) return; S.push(e = { key, i: d ? this.dolls.indexOf(d) : -1, j, k: 0 }); } e.on = see; if (see) e.k = Math.min(1, e.k + dt / FIRM * Math.min(1, see) * steady); else e.k -= dt / .7; };
    this.people.forEach((d, i) => look('p' + i, d)); this.swimmers.forEach((d, i) => { if (d !== g) look('s' + i, d); }); this.junk.forEach((j, i) => { if (this.lukewarm(j, i)) look('j' + i, null, i); });
    for (let i = S.length - 1; i >= 0; i--) { const e = S[i]; if (e.j !== undefined && (e.k > .8 || !this.lukewarm(this.junk[e.j], e.j))) { this.junk[e.j].no = this.t + 14; e.k = 0; } /* a second look says it is only wreckage */ if (e.k <= 0 && !e.on || e.k <= 0 && e.j !== undefined) { S.splice(i, 1); continue; } const d = e.i >= 0 && this.dolls[e.i]; if (e.k >= 1 && d && !d.own && OUT[d.state]) { if (!(d.tagT > this.t)) this.emit('spot', d.f.c, 1); d.tagT = this.t + HELD; } }
  },
  // Now and then something else afloat is warm enough to look like somebody
  lukewarm(j, i) { return !j.stowed && !j.on && j.kind !== 'ring' && (i * 7 + 3) % 5 === 0 && !(j.no > this.t) && Math.sin(this.t * .07 + i * 2.1) > .45; },
  // How well somebody shows in the picture: 0 not at all, 1 plainly
  makesOut(w, d, j) {
    if (d && (d.own ? d.mode !== 'free' && d.mode !== 'off' && d.mode !== 'held' : !OUT[d.state] && !['held', 'carried', 'hung'].includes(d.state)) || d && d.state === 'lost' || d && d.snag && d.snag.hid && d.snag.kind !== 'roof') return 0;
    const at = d ? c3.set(d.p.hd.x, d.p.hd.y + .05, d.p.hd.z) : c3.copy(this.junk[j].pos).setY(this.junk[j].pos.y + .3), x = at.x - eye.x, y = at.y - eye.y, z = at.z - eye.z, n = x * f.x + y * f.y + z * f.z; if (n < 2) return 0; const T = WIDE / w.z, X = (x * r.x + y * r.y + z * r.z) / n, Y = (x * u.x + y * u.y + z * u.z) / n; if (Math.abs(X) > T * w.a * .97 || Math.abs(Y) > T * .97) return 0;
    const far = Math.sqrt(x * x + y * y + z * z), size = !d ? .7 : (d.dog ? .4 : d.wet > .3 ? .55 : 1.1), px = size / far * PX * w.z * Math.exp(-far * HAZE[this.weather]); let need = SEEN * ROUGH[this.weather]; if (this.dark && !w.ir) { if (Math.hypot(X, Y) > .2 || far > 140) return 0; need *= 1.3; } else if (w.ir) need *= .9;
    if (px < need || this.drowned(eye, at) || this.unseen(eye, at)) return 0; return clamp(.45 + (px / need - 1) * .8, 0, 1);
  },
  get scanner() { return this.weather === 'squall' || this.allScan; },
  tagged(d) { return d.tagT > this.t && !!OUT[d.state]; },

  // ---------- Pings ----------
  // One each. It holds for five seconds, and there is no other until it has gone altogether
  pingStep(inp) {
    const P = this.pings || (this.pings = []); for (const m of this.swimmers) { const o = P[m.n]; if (o && this.t - o.t > PING.life) P[m.n] = null; if (o && P[m.n]) this.pingAt(o); const i = inp.crew && inp.crew[m.n] && inp.crew[m.n].ping; if (!i || P[m.n] || m.mode === 'dead' || !isFinite(i.x + i.y + i.z)) continue; const q = P[m.n] = { p: V(i.x, i.y, i.z), on: i.on === undefined || i.on === null || !(this.dolls[i.on] || i.on === -1) ? null : i.on, t: this.t, by: m.n }; this.pingAt(q); this.emit('ping', q.p, 1); }
  },
  pingAt(o) { if (o.on === -1) o.p.copy(this.heli.pos); else if (o.on !== null) { const d = this.dolls[o.on]; if (d.state !== 'lost') o.p.copy(d.f.c); } },
  pinged(d) { return !!this.pings && this.pings.some(o => o && o.on !== null && o.on >= 0 && this.dolls[o.on] === d); },
  // What somebody looking along d from o is pointing at: a person or the helicopter within a few degrees of the middle, or else the place where the line ends. Asked by whoever is playing, and changes nothing
  pointAt(o, d, me) {
    let b = null, bd = .075; const see = (p, on, grow) => { c4.copy(p).sub(o); const n = c4.length(); if (n < 1.2 || n > 600) return; const a = Math.acos(clamp(c4.dot(d) / n, -1, 1)) - Math.min(.05, grow / n); if (a < bd && !this.unseen(o, p)) { bd = a; b = { x: p.x, y: p.y, z: p.z, on }; } };
    this.dolls.forEach((q, i) => { if (q !== me && q.state !== 'lost' && (q.own ? !this.seated(q) && q.mode !== 'dead' : OUT[q.state] || q.state === 'held')) see(q.f.c, i, .8); }); if (!me || !this.seated(me)) see(this.heli.pos, -1, 5); if (b) return b; const p = V(); this.ray(o, d, 420, p); return { x: p.x, y: p.y, z: p.z };
  }
};
const STERN = { x0: -1.7, x1: 1.7, y0: -4, y1: .3, z0: 11.5, z1: 15.6 }, CRATE = { x0: -1.45, x1: 1.45, y0: -1.5, y1: 1.5, z0: -3.6, z1: 3.6 };
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { SCOUT: { TURRET, WIDE, ZOOM, HELD, PING } });
})();
