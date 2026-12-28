// Stands in for an empty seat. With people playing it keeps to simple things: it goes where they go, brings back anyone of the crew who has passed out, and does as it is told.
// With nobody playing at all the two of them do the whole job. Everything it remembers is its own: it may only press buttons, never touch the rescue.
(function () {
const { HUB, LOCK, LAB, HAB, OUT, BOAT, LX, DZ, SIDES, PLAN, SHIP, SPOTS, PILOT, TUNNEL, SKIN } = Space, SPAN = Math.max(...SKIN.map(p => p.length())), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), REST = {};
class SpaceMate {
  constructor(i) { this.i = i; this.nav = {}; this.led = false; this.lead = 0; this.order = null; this.note = null; this.t = 0; }
  tell(o) { this.order = o; this.jump = undefined; }
  done(text) { this.order = null; if (text) this.note = { text }; }
  think(s) { const d = this.d = s.crew[this.i]; this.s = s; this.t = s.t; if (d.own.mode !== 'on' || s.over) return REST; if (d.own.spot >= 0) return this.aboard() || REST; return (this.order ? this.obey(this.order) : this.led ? this.beside() : this.alone()) || this.rest(); }

  // ---------- Things it can do. Each gives what to press this step ----------
  rest() { const m = this.towing(); return m ? { ...this.look(m.z.c), ...this.keep } : REST; }
  look(p) { const { s, d } = this, z = d.z, a = s.toward(z, V(p.x - z.c.x, p.y - z.c.y, p.z - z.c.z)), e = Math.atan2(Math.sin(a.yaw - z.yaw), Math.cos(a.yaw - z.yaw)), q = 1.2 / 60; return { yaw: z.yaw + Math.max(-q, Math.min(q, e)), pitch: z.pitch + Math.max(-q, Math.min(q, a.pitch - z.pitch)), off: Math.abs(e) }; }
  go(room, p, slow) { return { ...this.keep, ...this.s.steer(this.nav, this.d, room, p, slow) }; }
  // Goes up to a thing and holds Use on it until it is done
  use(ref, room, p, n) { const { s, d } = this, z = d.z, o = d.own, at = V(p.x + n.x * .85, p.y + n.y * .85, p.z + n.z * .85); if (o.job && o.job.ref === ref) return { ...this.keep, use: true, ...this.look(p) }; const w = this.to(room); if (w) return w; if (near(z.c, p) > 1.35) return this.go(room, at); const l = this.look(p); if (o.job || o.spent || l.off > .5) return { ...this.keep, ...l }; const q = s.can(d).find(e => !e.dead); return q && q.ref === ref ? { ...this.keep, use: true, ...l } : near(z.c, at) > .15 ? this.go(room, at) : { ...this.keep, ...l }; }
  // Works the lever on this side of a hatch. Nothing back means it is as it should be
  crank(h, want) { const { s, d } = this, z = d.z, S = s.st, e = z.room === h.sides[0] ? 0 : z.room === h.sides[1] ? 1 : this.side(h), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); if (h.k === want) return null; if (h.id === 'outer' && want && s.bare()) { const i = S.hatches[0]; return i.k > .9 || i.to || S.lock ? z.room === LOCK ? this.go(HUB, V(.6, 0, -.5)) : this.rest() : this.use(i, i.sides[z.room === LOCK ? 1 : 0], i.lev[z.room === LOCK ? 1 : 0], V(0, 0, z.room === LOCK ? 1 : -1)); } /* somebody has to come out first */ const door = h.id === 'inner' || h.id === 'outer', other = door && S.hatches.find(q => q !== h && (q.id === 'inner' || q.id === 'outer')); /* Whoever is in the airlock goes first, and whoever is outside it waits; but nobody waits for ever: after some seconds they work the door themselves */ const busy = h.to === want || door && S.lock || want && !S.free(h) || s.crew.some(c => c !== d && c.own.job && c.own.job.ref === h), first = z.room !== LOCK && other && other.k > 0 && s.crew.some(c => c !== d && c.own.mode === 'on' && c.z.room === LOCK && !c.z.by); if (!first || this.doorH !== h) { this.doorH = h; this.doorT = this.t; } if (busy || first && this.t - this.doorT < 9) { const p = h.lev[e]; return near(z.c, p) > 2 ? this.go(h.sides[e], V(p.x + n.x, p.y, p.z + n.z)) : this.rest(); } return this.use(h, h.sides[e], h.lev[e], n); }
  side(h) { const r = this.s.st.route(this.d.z.room, h.a), q = this.s.st.route(this.d.z.room, h.b); return r.length <= q.length ? 0 : 1; }
  // On to a room, opening whatever is shut on the way. Nothing back means it is there
  to(room) { const { s, d } = this, S = s.st, r = d.z.room; if (r === room) return null; const w = S.route(r, room), h = S.between(r, w[1]); if (h.k < .95) return this.crank(h, 1); return this.go(room, room === OUT ? V(3, .1, 2.95) : room === LOCK ? V(LX, 0, DZ) : room === BOAT ? this.s.berth(5) : V(room === HUB ? .4 : room === LAB ? 9 : 21, 0, 0)); }
  towing() { const { d } = this; for (const k of SIDES) if (d.z.g[k] && d.z.g[k].k === 'doll') return d.z.g[k].d; return null; }
  get keep() { return this.towing() || this.s.hauls(this.d) ? { L: true } : {}; }
  // Takes hold of somebody
  fetch(m) { const { s, d } = this, z = d.z; if (this.towing() === m) return null; const o = this.to(m.z.room); if (o) return o; if (near(m.z.c, z.c) > 1.4) return this.go(m.z.room, m.z.c); const l = this.look(m.z.c), g = s.grasp(d); return { ...l, L: l.off < .9 && !!g && g.d === m && !(this.t % 1 < .05) }; }
  // Brings whoever is in hand to the ship
  bring() { return this.to(BOAT) || this.go(BOAT, this.s.berth(0)); }
  waiting() { const { s, d } = this; let b = null, bn = 1e9; for (const p of s.people) { if (p.state !== 'in' || p.plight === 'pinned' || p.z.by && p.z.by !== d || !p.out && p.plight !== 'hurt' || s.crew.some((c, i) => c !== d && c.buddy && c.buddy.after1 === p && i < this.i)) continue; const n = near(p.z.c, d.z.c); if (n < bn) { bn = n; b = p; } } return this.after1 = b; }

  // ---------- In the ship ----------
  // What it does in its seat: as it is told, or, with nobody playing, whatever the way in still wants
  aboard() {
    const { s, d } = this, S = s.ship, o = d.own, k = o.spot, at = q => k === q ? null : s.vacant(q, d) ? this.seat(q) : REST; if (S.held) { this.order = this.order && ['circle', 'hold', 'port', 'look', 'shaft'].includes(this.order.kind) ? null : this.order; return { use: !o.spent && s.t % 1 > .3 }; } let job = this.order && this.order.kind; if (!job && this.led) return null;
    if (!job) { const fly = k === PILOT || s.vacant(PILOT, d) && !s.crew.some((c, i) => i < this.i && c.own.mode === 'on' && c.own.spot !== TUNNEL); job = fly ? s.faults && s.faults.some(f => !f.found && !f.done) && S.sim.t < 75 && S.mode === 'free' && !this.wentIn ? 'circle' : 'port' : S.portGap() < 7 || S.mode === 'soft' ? 'shaft' : 'look'; }
    if (job === 'follow' || job === 'wait') return null; if (job === 'look') return this.seekSeat() || this.scan(); if (job === 'shaft') return at(TUNNEL) || this.shaft(); if (!['circle', 'hold', 'port'].includes(job)) { this.order = null; return null; } const w = at(PILOT); if (w) return w; if (job === 'hold') return { help: true }; return job === 'circle' ? this.circle() : this.berthing();
  }
  seat(k) { const o = this.d.own; if (o.glide || this.t < (this.seatT || 0)) return REST; this.seatT = this.t + .25; return { seat: true, k }; }
  seekSeat() { const { s, d } = this; if (SPOTS[d.own.spot].cam !== undefined) return null; const k = SPOTS.findIndex((q, i) => q.cam !== undefined && s.vacant(i, d)); return k < 0 ? REST : this.seat(k); }
  // Steers the ship to a place, looking along f. p: where its middle is to go
  steerShip(p, f, top) {
    const S = this.s.ship, F = SHIP.fly, v = V(p.x - S.P.x, p.y - S.P.y, p.z - S.P.z), l = v.length(), m = Math.min(top || 9, Math.sqrt(Math.max(0, l - .02) * F.push.side * .9), S.pace || .3), q = S.Q.clone().conjugate(); v.multiplyScalar(l > .01 ? m / l : 0).applyQuaternion(q); const g = f.clone().applyQuaternion(q), side = Math.min(S.pace || .3, F.top * .55); this.left = l; const yaw = Math.atan2(-g.x, -g.z), pitch = Math.atan2(g.y, Math.hypot(g.x, g.z)); this.off = Math.abs(yaw);
    return { help: true, x: clamp(v.x / side, -1, 1), y: clamp(v.y / side, -1, 1), lift: clamp(-v.z / (S.pace || .3), -1, 1), up: 0, u: clamp(-yaw * 1.5, -1, 1), v: Math.abs(pitch) > .02 && S.gap > 16 ? clamp(pitch * 1.2, -1, 1) : 0 };
  }
  // A way for a ship round the outside, by a ring of places well clear of everything. Gives the next place to make for
  wayTo(p) {
    const S = this.s.ship, st = this.s.st, B = this.ringOf || (this.ringOf = [[-18, 0, 16], [-2, -4, 26], [14, 5, 25], [32, 0, 20], [42, 0, 0], [30, 3, -20], [12, -5, -24], [-6, 4, -24], [-22, 0, -8], [2.9, -17, 3], [20, -16, 0], [2.9, 27, 0]].map(q => V(...q))), clear = (a, b) => { const n = Math.ceil(near(a, b) / 2); for (let i = 0; i <= n; i++) { const u = i / n; if (st.clear(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.z + (b.z - a.z) * u) < SPAN + .8) return false; } return true; };
    if (this.goal && near(this.goal, p) < 1.5 && this.via && this.t < this.viaT) { if (this.via !== p && near(this.via, S.P) < 5) this.viaT = 0; else return this.via; } this.goal = p.clone(); this.viaT = this.t + 5; if (clear(S.P, p)) return this.via = p; const N = [S.P, ...B, p], D = N.map(() => 1e9), P = N.map(() => -1), done = N.map(() => false); D[0] = 0; for (;;) { let k = -1; N.forEach((_, i) => { if (!done[i] && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; }); if (k < 0 || k === N.length - 1) break; done[k] = true; N.forEach((q, i) => { if (done[i] || i === k) return; const l = D[k] + near(N[k], q); if (l < D[i] && clear(N[k], q)) { D[i] = l; P[i] = k; } }); } let k = N.length - 1; if (P[k] < 0) return this.via = B.reduce((a, b) => near(b, S.P) < near(a, S.P) ? b : a); while (P[k] > 0) k = P[k]; return this.via = N[k];
  }
  circle() { const S = this.s.ship, B = (this.wayTo(this.ringAt || S.P), this.ringOf); if (this.lap === undefined) { this.lap = 0; let b = 0; for (let i = 0; i < 9; i++) if (near(B[i], S.P) < near(B[b], S.P)) b = i; this.leg = b; } this.ringAt = B[this.leg]; if (near(S.P, this.ringAt) < 6) { this.leg = (this.leg + 1) % 9; this.lap++; } return this.steerShip(this.wayTo(this.ringAt), V(10 - S.P.x, (3 - S.P.y) * .6, -S.P.z), 2.6); }
  // In to the port: first to a place straight out from it, then turned square, then slowly along the line. Whoever works the shaft reaches for the last of it
  berthing() {
    const { s } = this, S = s.ship, p = s.st.port; this.wentIn = true; if (S.mode === 'soft') return { help: true }; const R = S.ring(V()), D = V(R.x - p.p.x, R.y - p.p.y, R.z - p.p.z), out = D.dot(p.n), side = D.addScaledVector(p.n, -out).length(), sq = S.square(), f = V(0, 0, -1).applyQuaternion(sq.q), hand = s.crew.some(c => c.own.spot === TUNNEL); const stand = 5 + SPAN * .6; if (out < 0 || side > 4 || out > stand + 4) return this.steerShip(this.wayTo(p.p.clone().addScaledVector(p.n, stand + SHIP.tunnel.at.dot(SHIP.tunnel.axis))), S.gap > 22 ? V(10 - S.P.x, 0, -S.P.z) : f);
    const ok = side < .12 + out * .06 && Math.abs(sq.off) < .12, to = ok ? hand ? Math.min(out, 1) : -.05 : Math.max(out, 2.2), g = p.p.clone().addScaledVector(p.n, to); return this.steerShip(V(S.P.x + g.x - R.x, S.P.y + g.y - R.y, S.P.z + g.z - R.z), f, ok && out < 1.5 ? .1 : .5);
  }
  // At the shaft: runs it out when the port is close, brings its ring over the middle, and winds the hooks
  shaft() {
    const { s } = this, S = s.ship, p = s.st.port, T = SHIP.tunnel, t = this.t * 5; if (S.mode === 'soft') return { x: Math.cos(t), y: Math.sin(t), help: true }; const R = S.ring(V()), q = S.Q.clone().conjugate(), D = V(p.p.x - R.x, p.p.y - R.y, p.p.z - R.z).applyQuaternion(q), right = V().crossVectors(T.fwd, T.axis), a = D.dot(right), b = D.dot(T.fwd), out = D.dot(T.axis); return { help: true, x: clamp(a * 6, -1, 1), y: clamp(b * 6, -1, 1), lift: out < 2.4 && Math.hypot(a, b) < .3 ? clamp(out * 2 + .1, .2, 1) : out > 4 ? -1 : 0 };
  }
  // At a camera: turns it towards whatever has not been found yet and can be seen from here
  scan() {
    const { s, d } = this, S = s.ship, k = SPOTS[d.own.spot].cam, c = S.cams[k], q = SHIP.cams[k], o = V(), n = V(); if (!d.own.scope) return { act: this.t % .5 < .02, cam: { y: 0, p: 0, z: 1 } }; s.eyeOf(k, o, n); let b = null, bn = 1e9; const inv = S.Q.clone().conjugate(), rt = V().crossVectors(q.n, q.up); for (const f of s.faults || []) { if (f.found || f.done) continue; const p = f.p(), l = near(p, o); if (l > 60 || l > bn) continue; const v = V(p.x - o.x, p.y - o.y, p.z - o.z).applyQuaternion(inv).normalize(), y = Math.atan2(-v.dot(rt), v.dot(q.n)), e = Math.asin(clamp(v.dot(q.up), -1, 1)); if (y < q.yaw[0] || y > q.yaw[1] || e < q.pitch[0] || e > q.pitch[1] || !s.sees(o, p, f.heat ? 2.6 : f.r)) continue; bn = l; b = { y, e, l, f }; }
    const w = this.cam || (this.cam = { y: c.y, p: c.p, z: 1, ir: 0 }), r = .5 / 60; if (b) { w.y += clamp(b.y - w.y, -r, r); w.p += clamp(b.e - w.p, -r, r); w.z += clamp(clamp(b.l * .12, 1, 5) - w.z, -.02, .02); w.ir = b.f.heat ? 1 : 0; } else { w.y += clamp(Math.sin(this.t * .25) * .9 - w.y, -r, r); w.p += clamp(-w.p, -r, r); w.z += clamp(1.5 - w.z, -.02, .02); } return { cam: { ...w } };
  }

  // ---------- With nobody playing ----------
  // Can somebody get there as things stand? Outside always; through a hatch only if it is open or will open
  open(room) { const { s, d } = this, S = s.st, w = S.route(d.z.room, room); for (let i = 1; i < w.length; i++) { const h = S.between(w[i - 1], w[i]); if (h.k < .9 && !S.free(h)) return false; } return true; }
  // Everything that wants doing, each with a name, so that the two of them do not go for the same one: [name, how much it matters, what to do about it]
  tasks() {
    const { s, d } = this, S = s.st, z = d.z, l = [], big = S.big, add = (k, rank, near1, f) => l.push([k, rank - Math.min(2.5, near1 * .06), f]), away = p => near(p, z.c); if (big && big.open) add('big', 11, 0, () => { if (!d.own.plate && !big.seam) { const q = s.plates.filter(q => q.at === 'rack').sort((a, b) => away(a.p) - away(b.p))[0]; return q ? this.use(q, q.m, q.p, q.n) : null; } return this.fix(big); });
    S.holes.forEach((h, i) => { if (h !== big && h.open) { const g = !h.ship && this.empty(h.m); if (g) { if (g.to !== 0) add('small' + i, 10.8, away(h.in), () => this.crank(g, 0)); return; } /* nobody and nothing left in there: shut the hatch on it */ add('small' + i, h.ship ? 12 : S.p[h.m] < .7 ? 10.5 : 8, away(h.in), () => this.fix(h)); } }); for (const p of s.people) { const i = s.people.indexOf(p); if (p.plight === 'drift' && p.state === 'drift') { if ((!p.z.by || p.z.by === d) && (near(p.z.c, PLAN.ring) < 23 || this.towing() === p)) add('p' + i, 10, 0, () => this.after(p)); /* no further than a line will go */ continue; } if (p.state !== 'in' || p.z.by && p.z.by !== d || !this.open(p.z.room)) continue; if (p.plight === 'pinned' && p.behind.moor) add('p' + i, 6.5, away(p.z.c), () => this.unpin(p)); else if (p.out || p.plight === 'hurt') add('p' + i, 9, away(p.z.c), () => this.fetch(p)); }
    for (const [h, m] of [[S.hatches[0], LOCK], [S.hatches[2], LAB], [S.hatches[3], HAB]]) if (h.k < .9 && s.people.some(p => p.state === 'in' && (p.z.room === m || m === LAB && p.z.room === HAB)) && this.open(m) && !(S.lock && m === LOCK)) add('open' + h.id, 9.5, away(h.c), () => this.crank(h, 1)); for (const j of s.jobs) { if (j.kind === 'panel' || j.done) continue; const q = j.next(d); if (q && this.open(q.room)) add('j' + s.jobs.indexOf(j), (j.kind === 'life' ? 8.5 : 7.5) + (d.own.cable === j ? 9 : 0), away(q.p), () => this.job(j)); }
    return l.sort((a, b) => b[1] - a[1]);
  }
  // The hatch to shut on a room that nobody needs any more, if there is one
  empty(m) { const { s } = this, S = s.st, in1 = r => r === m || m === LAB && r === HAB; if (m !== LAB && m !== HAB || s.people.some(p => p.state === 'in' && in1(p.z.room)) || s.crew.some(c => c.own.mode !== 'dead' && in1(c.z.room)) || s.jobs.some(j => !j.done && j.l.some(q => in1(q.room)))) return null; return S.hatches[m === LAB ? 2 : 3]; }
  job(j) { const q = j.next(this.d); return q ? this.use(q, q.room, q.p, q.n) : null; }
  alone() {
    const { s, d } = this, z = d.z, S = s.st, o = d.own, m = this.towing(); if (m && m.state !== 'safe' && m.state !== 'lost' && (!m.own || m.own.mode === 'down')) return z.held || z.room !== OUT ? this.bring() : this.home(); if (o.weld) return this.weld(); const hurt = s.crew.find(c => c !== d && c.own.mode === 'down'); if (hurt && !hurt.z.by) return hurt.z.room === OUT ? this.after(hurt) : this.fetch(hurt);
    if (this.jump !== undefined || !z.held && z.room === OUT && this.on) { const p = s.people.find(p => p.plight === 'drift' && p.state === 'drift'); if (p) return this.after(p); this.jump = undefined; } const L = this.tasks(), other = s.crew.filter(c => c !== d && c.buddy && c.own.mode === 'on').map(c => c.buddy.on), mine = L.find(t => t[0] === this.on), t = mine && !(L[0][1] > mine[1] + 3) ? mine : L.find(t => !other.includes(t[0])); this.on = t ? t[0] : null; if (!t || t[0][0] !== 'p') this.jump = this.spot = undefined; const r = t && t[2](); if (r) return r;
    if (z.room === OUT || z.room === LOCK) return this.to(HUB); if (s.left.length && S.p[LAB] < .85 && S.hatches[2].k < .1 && z.room === HUB) return this.go(HUB, V(3, 0, this.i ? .5 : -.6)); return this.rest();
  }
  fix(h) { const out = h.r > .16 || !h.ship && !this.open(h.m), { d } = this; if (out && d.z.room !== OUT) return this.to(OUT); return this.use(h, out ? OUT : h.m, out ? h.out : h.in, out ? h.n : h.q); }
  // Tacks the corners, then walks the tool round the edge: well enough, and in no hurry
  weld() { /* a steady hand, but no quick one */
    const w = this.d.own.weld, B = w.h.seam, l = this.look(w.q), N = B.seal.length; if (!B.pinned) return { ...l, pow: .9 }; if (w.u === null) return l; const i = Math.floor(w.u) % N; let best = null; for (let k = 0; k < N; k++) for (const g of [1, -1]) { if (!B.loop && (i + g * k < 0 || i + g * k >= N)) continue; const j = (i + g * k + N * 2) % N; if (!B.seal[j] && B.burnt[j] !== 1) { best = { k, g }; k = N; break; } } if (!best) return l; const need = !B.seal[i] && B.burnt[i] !== 1, g = best.k ? best.g : this.way || 1; if (best.k) this.way = best.g;
    const t = B.along(w.u + g * .6, V()).multiplyScalar(g), v = need ? B.loop ? .35 : .17 : best.k ? .8 : 0; return { ...l, x: t.dot(B.ex) * v, y: t.dot(B.ey) * v, pow: need ? .8 : 0 };
  }
  unpin(p) { const b = p.behind, { d } = this, o = this.to(HAB); if (o) return o; const n = V(d.z.c.x - b.p.x, 0, d.z.c.z - b.p.z).normalize(); if (near(d.z.c, b.p) > 1.5) return this.go(HAB, V(b.p.x - 1, 0, b.p.z + .5)); return this.use(b, HAB, b.p, n); }
  // Somebody drifting away: climb to wherever is nearest to where they will be, push off so as to meet them, take hold, and be wound in
  after(m) {
    const { s, d } = this, z = d.z, c = m.z.c; if (z.room !== OUT) return this.to(OUT); const n = near(c, z.c), v = 1.15, on = V(); if (z.held || z.wind) {
      const from = this.spot || (this.spot = V(LX + .2, Math.min(13.4, Math.max(5, c.y - .3)), 1.2)); if (n < 1.6) return this.fetch(m); if (this.jump !== undefined && this.t - this.jump > 6) { this.jump = this.spot = undefined; this.aim = 0; return null; } if (!z.wind && this.jump === undefined && near(from, z.c) > 1.3) { this.aim = 0; return this.go(OUT, from); }
      let t = n / v; for (let k = 0; k < 4; k++) { on.copy(c).addScaledVector(m.z.v, t + .7); t = near(on, z.c) / v; } const l = this.look(on); this.aim = (this.aim || 0) + 1; if (l.off > .03 || this.aim < 40) return l; if (z.wind < 1) return { ...l, push: true }; this.jump = this.t; return l; }
    const l = this.look(c); if (this.towing() === m) return this.home(); if (n < 1.7) return { ...l, L: true }; if (s.hauls(d)) return { ...l, L: true, reel: true }; if (this.t - (this.jump ?? this.t - 99) > 40) return { reel: true };
    const r = V(c.x - z.c.x, c.y - z.c.y, c.z - z.c.z).normalize(), w = z.v.clone().sub(m.z.v), go = w.dot(r), miss = w.addScaledVector(r, -go), need = r.clone().multiplyScalar(Math.max(0, .7 - go)).addScaledVector(miss, -1); if (d.own.jets >= 1 && !z.push && !z.jet && need.length() > .12 && (miss.length() * n / Math.max(.4, go) > .9 || go < .3)) { const b = this.look(V(z.c.x + need.x * 9, z.c.y + need.y * 9, z.c.z + need.z * 9)); return { ...b, mode: b.off < .15 && Math.abs(z.pitch - s.toward(z, need).pitch) < .15 && this.t % .5 < .02 }; } return l; // the jets put right a push that is going wide
  }
  home() { return { L: true, reel: true, yaw: this.d.z.yaw, pitch: this.d.z.pitch }; }

  // ---------- With people playing ----------
  // Goes where they go, a little behind, and out of the way of whatever they are working at. Anyone of the crew who has passed out it brings in
  beside() {
    const { s, d } = this, z = d.z, m = this.towing(), by = s.crew[this.lead]; if (m && m.own && m.own.mode === 'down') return z.held || z.room !== OUT ? this.bring() : this.home(); if (m) return this.follow(by); const hurt = s.crew.find(c => c !== d && c.own.mode === 'down' && !c.z.by); if (hurt) return hurt.z.room === OUT && near(hurt.z.c, z.c) > 3 && !hurt.z.held ? this.wind(hurt) : this.fetch(hurt); return this.follow(by);
  }
  follow(by) { const { s, d } = this, z = d.z; if (!by || by === d || by.own.mode !== 'on') return null; if (by.own.weld && near(by.z.c, z.c) < 1.5) return { ...this.look(by.z.c), L: true }; /* keeps them steady */ if (by.z.room === OUT && !by.z.held && z.room !== OUT) return this.rest(); if (by.z.room !== z.room) { const S = s.st, w = S.route(z.room, by.z.room), h = S.between(z.room, w[1]); if (h.k > .9) return near(by.z.c, z.c) > 2.1 ? this.go(by.z.room, by.z.c) : this.rest(); return this.crank(h, 1); } const n = near(by.z.c, z.c), far = by.own.weld ? 1.4 : by.own.job ? 1.7 : 2.3; return n > far ? this.go(by.z.room, by.z.c) : { ...this.look(by.z.c), ...this.keep }; }
  // Winds in somebody on a line, from beside the ring it runs out of
  wind(m) { const { s, d } = this, L = m.line || m.tail, z = d.z; if (z.room !== OUT) return this.to(OUT); if (!L || near(m.z.c, z.c) < 2) return this.fetch(m); const g = s.hauls(d); if (g && g.line === L) return { L: true, reel: true, ...this.look(m.z.c) }; const q = m.line ? L.n[2] : L.n[0]; if (near(q, z.c) > 1.2) return this.go(OUT, V(PLAN.ring.x + .7, PLAN.ring.y, PLAN.ring.z)); return { ...this.look(q), L: this.t % 1 > .1 }; }
  obey(o) {
    const { s, d } = this, z = d.z, S = s.st, by = s.crew[o.by]; switch (o.kind) {
      case 'wait': case 'stay': return this.rest();
      case 'follow': this.order = null; this.lead = o.by; return null;
      case 'reel': if (!by || by.z.room !== OUT) return this.done('Not on a line'); if (by.z.held) return this.done(); return this.wind(by);
      case 'shut': case 'open': { const h = S.hatches.find(h => h.id === o.hatch); if (!h) return this.done(); if (o.kind === 'open' && !S.free(h)) return this.done('It will not move'); const r = this.crank(h, o.kind === 'open' ? 1 : 0); return r || this.done(o.kind === 'open' ? 'It is open' : 'Shut'); }
      case 'get': { const m = s.people[o.who]; if (!m || m.state === 'safe' || m.state === 'lost') return this.done(); if (this.towing() === m) return z.held || z.room !== OUT ? this.bring() : this.home(); if (m.z.by && m.z.by !== d) return this.done(); if (m.plight === 'pinned' && m.behind.moor) return this.unpin(m); if (m.z.room === OUT) return this.after(m); return this.fetch(m); }
      case 'job': { const j = s.jobs[o.job]; if (d.own.weld) return this.weld(); if (!j || j.done) return this.done('Done'); return this.job(j) || this.rest(); }
      case 'patch': { const h = S.holes[o.hole]; if (d.own.weld) return this.weld(); if (!h || !h.open) return this.done('Shut'); if (h.r > .16 && !d.own.plate && !h.seam) { const q = s.plates.filter(q => q.at === 'rack').sort((a, b) => near(a.p, z.c) - near(b.p, z.c))[0]; return q ? this.use(q, q.m, q.p, q.n) : this.done('No plates left'); } return this.fix(h); }
    } return this.done();
  }
}
globalThis.SpaceMate = SpaceMate;
})();
