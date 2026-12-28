// The rescue itself: who is where, air, what each place lets you do, the patch, the one adrift outside, the second shower of debris, and how it ends.
(function () {
const { DT, clamp, _ } = Rescue, { V, UP } = _, { SpaceSim, Crate, Line, PLAN, HUB, LOCK, LAB, HAB, OUT, LX, DZ, SILL, near } = Space;
const a1 = V(), a2 = V(), a3 = V(), REST = {}, THIN = .3, GOOD = .45, RESPAWN = 30, AIR = 480, AWAKE = 12, GONE = 90, REACH = 1.75, TAKES = { open: 2.5, outer: 3, shut: 1.5, plate: .7, free: 4 };
const FOLK = [['Commander', 'astro3'], ['Scientist', 'astro1'], ['Flight surgeon', 'astro2'], ['Botanist', 'astro5'], ['Mechanic', 'astro4'], ['Pilot', 'astro6']];
// Places on the outside that lead to one another: from the door along the Airlock to the row, or over it to the truss
const YARD = hx => ({ at: [V(SILL + .75, 0, DZ), V(LX + 2.9, .1, 2.95), V(hx, .1, 2.95), V(LX + 2.1, 2.1, 2.6), V(LX, 3.1, 1.3), V(LX, 8, 1.2), V(LX, 13.6, 1.2)], to: [[1], [0, 2, 3], [1], [1, 4], [3, 5], [4, 6], [5]] });

Object.assign(SpaceSim.prototype, {
  settle(o) {
    const S = this.st, L = this.level, r = this.rnd, names = FOLK.slice(), add = (plight, p, fwd) => { const n = this.people.length, out = plight === 'drift', [name, look] = out ? ['Rigger', 'drifter'] : names.splice(r() * names.length | 0, 1)[0], d = this.body({ name, look, i: n + 5, vest: 0, scale: out ? 1.2 : 1.12 + r() * .1 }); d.plight = plight; d.state = out ? 'drift' : 'in'; d.out = plight === 'faint'; d.wait = 2 + r() * 5; d.low = 0; d.vac = 0; d.suit = out; this.put(d, p, fwd); d.z.held = !d.out && !out; this.people.push(d); return d; };
    add('walk', V(20.2, -.3, .7), V(-1, 0, 0)); add('walk', V(21.6, .2, -.8), V(-1, 0, .2)); const f = add('faint', V(23.4, .2, .3), V(-.2, 0, 1)); f.z.spin.set(.05, .06, .03); const p = add('pinned', V(27.2, -.2, -.7), V(-1, 0, .2)); if (L.people > 5) { const g = add('faint', V(25, -.4, .7), V(.6, 0, 1)); g.z.spin.set(-.04, .05, .05); } if (L.people > 6) add('walk', V(22.9, -.4, .9), V(-1, 0, 0));
    const b = new Crate(V(26.2, -.1, -.65), V(.42, .95, .5), 'rack'); b.moor = b.p.clone(); b.who = p; p.behind = b; this.crates.push(b); // a rack torn off its wall and jammed there by its cable, with somebody shut in behind it
    { const d = add('drift', V(LX + 2.2, 12.6, 2.2), V(0, 0, 1)), z = d.z; z.v.set(.28 + r() * .16, .1 + r() * .16, .9).normalize().multiplyScalar(L.drift); z.held = false; z.spin.set(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(.16); d.tail = new Line(this, d, V(-1.6, -6.2, -1.2)); this.lines.push(d.tail); }
    this.plates = PLAN.plates.map((q, i) => ({ i, m: q.m, p: q.p.clone(), home: q.p, n: q.n, q: new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), q.n), at: 'rack' })); this.wave = { t: L.late + r() * 25, sign: 0, set: false, dir: V(.5 - r(), .5 + r() * .6, .5 + r() * .5).normalize(), hits: [], a: r(), b: r() }; if (o.safe) for (const d of this.people) if (o.safe.includes(d.name)) this.free(d, true);
  },
  yard() { return this.yardOf || (this.yardOf = YARD(this.st.holes[0].x)); },

  // ---------- The crew ----------
  act(d, i) { const z = d.z, o = d.own; this.breathe(d); if (o.mode === 'dead') return; if (o.mode !== 'on') { this.letAll(d); return this.move(d, REST, true); } this.grips(d, i); this.work(d, i); this.jet(d, i); this.move(d, i); },
  // Everything somebody could do from here, nearest first: { label, p, n, take: seconds }. What the button does and what the label says both come from this
  can(d, far = REACH) {
    const S = this.st, z = d.z, o = d.own, c = z.c, l = [], add = (kind, ref, label, p, n, take, more) => { const x = near(p, c); if (x > far) return; const f = ((p.x - c.x) * z.look.x + (p.y - c.y) * z.look.y + (p.z - c.z) * z.look.z) / (x || 1); if (f < .2) return; /* only what is in front of them */ l.push({ kind, ref, label, p, n, take, n0: x - f * .35, x, ...more }); };
    for (const h of S.holes) if (h.open && (o.plate || h.patch > 0) && (z.room === OUT || z.room === h.m)) { const out = z.room === OUT; if (h.patch > 0 && h.side !== (out ? 'out' : 'in')) continue; add('fix', h, 'Fix', out ? h.out : h.in, out ? h.n : V(0, 0, -h.s), 0, { done: h.patch || undefined }); }
    if (!o.plate && this.plates) for (const q of this.plates) if (q.at === 'rack' && q.m === z.room) add('plate', q, 'Take plate', q.p, q.n, TAKES.plate);
    for (const h of S.hatches) for (const e of [0, 1]) if (h.sides[e] === z.room) { const n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1), door = h.id === 'inner' || h.id === 'outer', busy = h.k !== h.to || door && S.lock; if (busy) add('wait', h, door && S.lock && h.k === 0 ? S.lock === 'outer' ? 'Air going out' : 'Air coming in' : h.to ? 'Opening' : 'Shutting', h.lev[e], n, 0, { dead: true }); else if (h.k === 1) add('shut', h, 'Shut', h.lev[e], n, TAKES.shut); else if (!S.free(h)) add('stuck', h, 'Held shut', h.lev[e], n, 0, { dead: true }); else add('open', h, 'Open', h.lev[e], n, h.id === 'outer' ? TAKES.outer : TAKES.open); }
    for (const b of this.crates) if (b.moor && z.room === HAB) add('free', b, 'Free', b.p, a1.copy(c).sub(b.p).setY(0).normalize().clone(), TAKES.free, { done: b.work ? b.work / TAKES.free : undefined }); return l.sort((a, b) => a.n0 - b.n0);
  },
  // Holding Use does the nearest thing there is to do, for as long as it takes. Feet and hands see to themselves
  work(d, i) {
    const z = d.z, o = d.own; if (!i.use) { z.task = null; o.job = null; o.spent = false; return; } if (o.spent) { z.task = null; return; } let j = o.job; if (!j) { const q = this.can(d).filter(q => !q.dead)[0]; if (!q || z.by) return; j = o.job = { ...q, t: 0 }; z.push = null; z.wind = 0; const both = q.kind === 'fix' || q.kind === 'free'; if (both) this.letAll(d); z.task = { p: q.p.clone(), n: q.n.clone(), both }; /* a lever wants one hand, and the other can keep hold of somebody */ this.emit('grab', q.p, .5, { m: z.room, solid: 1 }); }
    const end = () => { o.spent = true; o.job = null; z.task = null; }, there = near(z.c, a1.copy(j.p).addScaledVector(j.n, .82)) < .5; if (!there) { j.late = (j.late || 0) + DT; if (j.late > 5) end(); return; } const was = j.t; j.t += DT; const tick = (n, type, s = .6) => { if (Math.floor(was * n) !== Math.floor(j.t * n)) this.emit(type, j.p, s, { m: z.room, solid: 1 }); };
    if (j.kind === 'plate') { if (j.ref.at !== 'rack') return end(); if (j.t >= j.take) { j.ref.at = 'belt'; o.plate = j.ref; this.emit('clip', j.p, 1, { m: z.room }); end(); } }
    else if (j.kind === 'open' || j.kind === 'shut') { const h = j.ref; if (h.k !== h.to) return end(); h.turn += (j.kind === 'open' ? 1 : -1) * DT * .6; tick(2.2, 'crank'); if (j.t >= j.take) { this.st.turn(h, j.kind === 'open'); this.emit('valve', j.p, 1, { m: z.room, solid: 1 }); end(); } }
    else if (j.kind === 'free') { const b = j.ref; if (!b.moor) return end(); b.work = (b.work || 0) + DT; tick(1.4, 'strain'); if (b.work >= j.take) { b.moor = null; b.v.copy(j.n).multiplyScalar(.12).setY(.16); b.v.z += .22; this.emit('snap', b.p, 1, { m: HAB, solid: 1 }); end(); } }
    else if (j.kind === 'fix') { const h = j.ref; if (!h.open) return end(); if (!h.patch) { if (!o.plate) return end(); h.side = z.room === OUT ? 'out' : 'in'; o.plate.at = 'hole'; o.plate = null; this.emit('plate', j.p, 1, { m: z.room, solid: 1 }); } h.patch = Math.min(1, h.patch + DT / (h.r > .16 ? this.level.fix : this.level.fix * .75)); tick(3, 'drive', .5); if (h.patch >= 1) { h.open = false; this.emit('patched', j.p, 1, { m: z.room, solid: 1 }); end(); } }
  },
  jet(d, i) { const o = d.own, z = d.z; if (i.mode && o.jets >= 1 && !z.held && !z.jet && !z.task) { o.jets--; z.jet = { t: .5, v: z.look.clone().multiplyScalar(.8) }; z.push = null; this.emit('jet', z.c, 1, { m: OUT, d }); } },
  // Air on the back, and what happens when there is none
  breathe(d) {
    const o = d.own, z = d.z, p = this.st.press(z.room), dt = DT; if (o.mode === 'dead') { if ((o.back = Math.max(0, o.back - dt)) <= 0) this.revive(d); return; }
    if (o.mode === 'down') { if (p > .5) { o.rest = (o.rest || 0) + dt; if (o.rest > 3.5) { Object.assign(o, { mode: 'on', rest: 0, wound: Math.min(o.wound, .4), air: Math.max(o.air, .3) }); d.short = 0; this.wake(d); this.emit('up', z.c, 1, { m: z.room }); } } else { o.rest = 0; if ((o.down -= dt) <= 0) { o.mode = 'dead'; o.back = RESPAWN; d.gone = true; this.letAll(d); if (z.by) this.loose(z.by, d); this.unline(d); this.untail(d); this.emit('gone', z.c, 1, { m: z.room }); } } return; }
    if (p > .6) { o.air = Math.min(1, o.air + dt / 12); o.jets = Math.min(6, o.jets + dt / 4); } else o.air = Math.max(0, o.air - dt * (1 + z.mag * .15 + o.wound * .3) / AIR); d.short = clamp((d.short || 0) + (p < THIN && o.air <= 0 ? dt / 12 : -dt / 5), 0, 1); o.wound = Math.max(0, o.wound - dt / 45); if (d.short >= 1) this.collapse(d);
  },
  collapse(d) { const o = d.own; if (o.mode !== 'on') return; o.mode = 'down'; o.down = 75; o.rest = 0; this.letAll(d); d.z.held = false; d.z.spin.set(.04, .07, .03); this.emit('collapse', d.z.c, 1, { m: d.z.room }); },
  hurt(d, n, v) { const z = d.z; if (v) { z.v.add(v); z.thrown = this.t + 1; z.held = false; z.pushT = this.t; z.task = null; } if (d.own.mode !== 'on') return; d.own.wound += n; this.letAll(d); this.emit('struck', z.c, n, { m: z.room, d }); if (d.own.wound >= 1) this.collapse(d); },
  wake(d) { d.out = false; d.low = 0; d.z.w = 0; },
  revive(d) { const o = d.own; Object.assign(o, { mode: 'on', air: 1, jets: 6, wound: 0, down: 0, rest: 0, job: null }); if (o.plate) { o.plate.at = 'rack'; o.plate.p.copy(o.plate.home); o.plate = null; } d.gone = false; d.short = 0; this.home(d); this.emit('up', d.z.c, 1, { m: d.z.room }); },

  // ---------- Finding the way ----------
  // Which way to look and steer to get from here to a place: through the hatches between, or along the outside. m is what they remember between steps: their own, never the rescue's
  steer(m, d, room, p, slow = 1) {
    const S = this.st, z = d.z, c = z.c, t = a3; let last = false; m.shut = null; if (z.room === room && room !== OUT) { t.copy(p); last = true; }
    else if (z.room === OUT) { const Y = this.yard(), close = q => { let k = 0, kn = 1e9; Y.at.forEach((a, i) => { const n = near(a, q); if (n < kn) { kn = n; k = i; } }); return k; }, to = room === OUT ? close(p) : 0; let b = m.node ?? close(c); if (near(Y.at[b], c) > 9) b = close(c); if (room === OUT && near(c, p) < 3) { t.copy(p); last = true; } else { if (near(Y.at[b], c) < 1.1 && b !== to) { const prev = { [b]: -1 }, q = [b]; for (let i = 0; i < q.length; i++) for (const n of Y.to[q[i]]) if (prev[n] === undefined) { prev[n] = q[i]; q.push(n); } let n = to; while (prev[n] !== b) n = prev[n]; b = n; } if (b === to && near(Y.at[b], c) < 1.2) { if (room === OUT) { t.copy(p); last = true; } else { t.set(SILL - 1.6, 0, DZ); if (S.hatches[1].k < .9) { m.shut = S.hatches[1]; t.copy(S.hatches[1].lev[1]); t.x += .8; last = true; } } } else t.copy(Y.at[b]); } m.node = b; }
    else { const next = S.route(z.room, room)[1] ?? OUT, g = S.between(z.room, next), X = g.ax === 'x', s = X ? c.x : c.z, side = next === g.b ? 1 : -1, l = Math.hypot(X ? c.z - g.t : c.x - g.t, c.y); m.node = undefined; if (g.k < .9) { m.shut = g; const e = z.room === g.a ? 0 : 1; t.copy(g.lev[e]); t[X ? 'x' : 'z'] -= side * .8; last = true; } else { t.copy(g.c); const u = side * ((s - g.mid) * side < -1.3 && l > .5 ? -1.15 : 1.7); if (X) t.x = g.mid + u; else t.z = g.mid + u; } }
    const n = near(t, c), w = a2.copy(t).sub(c), a = this.toward(z, w), e = Math.hypot(w.x, w.z) < .35 ? 0 : Math.atan2(Math.sin(a.yaw - z.yaw), Math.cos(a.yaw - z.yaw)), q = 1.1 * DT, o = { yaw: z.yaw + clamp(e, -q, q), pitch: z.pitch + clamp(a.pitch - z.pitch, -q * .7, q * .7), x: 0, y: 0 }; m.left = n; if (last && n < .3) return o; const k = slow * (last ? clamp(n / 1.3, .25, 1) : 1) / (n || 1); o.y = w.dot(z.look) * k; o.x = w.dot(z.side) * k; if (o.y < 0) o.y *= .5; return o;
  },

  // ---------- Everyone else ----------
  folk(d) {
    const z = d.z, S = this.st, dt = DT, p = S.press(z.room); if (d.state === 'lost') return this.move(d, REST, true); if (d.state === 'safe') return this.home2(d); if (z.room === PLAN.safe.room && p > .5) return this.free(d);
    // no air: a dozen seconds awake, a minute and a half alive
    if (!d.suit && p < THIN) { d.low = Math.min(1, d.low + dt / AWAKE); d.vac += dt; if (d.low >= 1 && !d.out) { d.out = true; z.spin.set(.03, .05, .04); this.emit('faint', z.c, 1, { m: z.room }); } } else { d.vac = Math.max(0, d.vac - dt * .4); d.low = Math.max(0, d.low - dt / 7); if (d.out && d.plight !== 'faint' && p > .5 && d.low <= 0) this.wake(d); } d.life = 1 - d.vac / GONE;
    if (d.plight === 'drift') { if (z.room === OUT) { d.air = (d.air ?? 540) - dt; if (d.air <= 0 || near(z.c, PLAN.ring) > 75) d.life = 0; } else { d.plight = 'walk'; d.wait = 1; } } else if (d.suit && z.room === OUT) d.plight = 'drift'; if (d.life <= 0) { d.life = 0; d.state = 'lost'; if (z.by) this.loose(z.by, d); this.emit('lost', z.c, 1, { m: z.room }); return; } d.warm = d.life;
    if (d.out) return this.move(d, REST, true); if ((d.call = (d.call || 2 + d.seed) - dt) < 0) { d.call = 8 + d.seed % 4; if (z.room !== OUT) this.emit('call', z.c, d.life, { m: z.room }); }
    if (z.by) return this.move(d, REST); if (d.plight === 'drift') { z.held = false; z.pushT = this.t; return this.move(d, REST); } if (d.plight === 'pinned') { if (d.behind.moor) return this.move(d, REST); d.plight = 'walk'; d.wait = 1; }
    // whoever can move goes by themselves once the way is open and there is air all along it
    const way = S.route(z.room, PLAN.safe.room); let ok = true; for (let i = 1; i < way.length; i++) if (S.between(way[i - 1], way[i]).k < .95 || S.press(way[i]) < GOOD) ok = false; if (!ok) { d.wait = Math.max(d.wait, .6 + d.seed % 1.5); return this.move(d, REST); } if ((d.wait -= dt) > 0) return this.move(d, REST); this.move(d, this.steer(d.nav || (d.nav = {}), d, PLAN.safe.room, PLAN.safe.p, .85));
  },
  holder(d) { return d.z.by; },
  free(d, now) { d.state = 'safe'; d.safeT = this.t; if (d.z.by) this.loose(d.z.by, d); this.untail(d); if (now) d.gone = true; else this.emit('safe', d.z.c, 1, { m: d.z.room }); },
  // Safe: they come round, and go through to the capsule at the end of the Hub
  home2(d) { const t = this.t - d.safeT; if (d.out) { if (t > 4) this.wake(d); return this.move(d, REST, true); } if (t > 2 && near(d.z.c, PLAN.safe.p) < .7 || t > 45) { d.gone = true; return; } this.move(d, t < 1.5 ? REST : this.steer(d.nav2 || (d.nav2 = {}), d, PLAN.safe.room, PLAN.safe.p, .8)); },

  // ---------- The second shower ----------
  // It comes while people are on their way through, or in the end whether they are or not
  storm() {
    const w = this.wave, r = this.rnd, S = this.st; if (!w || w.done) return; if (!w.set && S.hatches[3].k > .9 && this.t < w.t - 12) { w.set = true; w.t = this.t + 11 + w.a * 8; } const n = w.t - this.t; if (n < 9 && n > 0 && this.t > w.sign) { w.sign = this.t + .5 + r() * 1.3; const c = V(8 + (r() - .5) * 24, 0, 0); if (r() < .5) this.emit('flash', V(c.x + w.dir.x * 60 + (r() - .5) * 50, w.dir.y * 60 + (r() - .5) * 30, w.dir.z * 60), .5 + r() * .5); else { c.y = w.dir.y * 2; c.z = w.dir.z * 2; this.emit('ping', c, .3 + r() * .3, { solid: 1 }); } } if (n > 0) return;
    if (!w.on) { w.on = true; for (const d of this.crew) if (!d.gone) w.hits.push({ d, t: this.t + .4 + r() * 3.2, a: r(), b: r() }); w.hole = this.t + 1 + r(); this.emit('shower', V(8, 0, 0), 1, { dir: w.dir }); }
    for (const h of w.hits) { if (h.done || this.t < h.t) continue; h.done = true; const d = h.d; if (d.gone || d.z.room !== OUT || this.shelter(d.z.c, w.dir)) continue; if (h.a < this.level.wave) this.hurt(d, .3 + h.b * .4, a1.copy(w.dir).multiplyScalar(-.9).clone()); else if (h.b < .5 && this.level.wave > .2) this.cut(d); }
    if (w.hole && this.t > w.hole) { w.hole = 0; const lab = w.b < .55 && !S.leaking(LAB), h = lab ? S.hole(LAB, 13.4, -1, .11) : S.hole(HAB, 22.8, 1, .11); S.holes.push(h); S.dark = this.level.dark || 0; this.emit('burst', h.in, 1, { solid: 1 }); } if (n < -6) w.done = true;
  },
  shelter(p, dir) { for (let s = 1; s < 16; s += .5) { a2.copy(p).addScaledVector(dir, s); if (this.st.off(a2, a3) < .3) return true; } return false; }, // something solid between them and where it comes from
  cut(d) { const L = d.line; if (!L) return; this.unline(d); const T = new Line(this, d, V(0, .1, 0)), n = T.n.length; for (let i = 0; i < n; i++) { const q = L.n[L.n.length - 1 - Math.min(L.n.length - 1, Math.round((n - 1 - i) * 6 / n))]; T.n[i].x = q.x; T.n[i].y = q.y; T.n[i].z = q.z; } T.seg = Math.max(.1, T.length() / (n - 1)); T.L = T.max = T.seg * (n - 1); d.tail = T; this.lines.push(T); this.pts = null; this.emit('part', d.z.c, 1, { m: OUT, d }); },
  rules() { const S = this.st; if (!this.wave) return; this.storm(); if (S.dark > 0) S.dark -= DT; this.swimmer.mode = this.crew.some(d => d.z.room !== HUB && d.z.room !== LOCK) ? 'off' : 'sill'; if (!this.left.length) this.end(this.saved ? 'done' : 'lost'); else if (!this.crew.some(d => d.own.mode !== 'dead')) this.end('crew'); },

  // ---------- Buttons ----------
  // A label on everything something can be done with. The nearest has its button, and what is a little further off has only its name
  asks(d) {
    const l = [], dots = [], o = d.own, z = d.z; if (this.over || o.mode !== 'on') return { l, dots }; const at = (p, y = 0) => ({ x: p.x, y: p.y + y, z: p.z }); if (o.job) { const j = o.job, k = j.kind === 'fix' ? j.ref.patch : j.kind === 'free' ? (j.ref.work || 0) / j.take : j.t / (j.take || 1); return { l: [{ key: 'fix', label: j.label, at: at(j.p, .3), done: clamp(k, 0, 1) }], dots }; }
    const q = this.can(d, 5.5), first = q.find(e => !e.dead && e.x <= REACH); for (const e of q) { if (l.length > 4) break; if (e.kind === 'plate' && l.some(k => k.label === e.label && near(k.at, e.p) < 1.2) || e.kind === 'shut' && e !== first) continue; l.push({ key: e === first ? 'fix' : null, label: e.label, at: at(e.p, e.kind === 'plate' ? .1 : .3), done: e.done }); }
    const g = this.grasp(d), busy = this.load(d) || this.hauls(d); if (!busy) { if (g) l.push({ key: 'left', label: 'Hold', at: at(g.d ? g.d.z.c : g.line.n[g.i], .35) }); for (const m of this.dolls) if (m !== d && !m.gone && (m.out || m.plight === 'drift' || m.own && this.limp(m)) && m.state !== 'lost' && m.state !== 'safe' && !m.z.by && !(g && g.d === m) && near(m.z.c, z.c) < 14 && m.z.room === z.room) dots.push(at(m.z.c, .35)); } return { l, dots };
  },
  hands(d) { const z = d.z, l = []; if (d.own.mode !== 'on' || z.task) return l; if (this.hauls(d)) l.push(['haul', 'Reel in']); if (z.held) l.push(['act', 'Push off']); else { if (d.line && !this.hauls(d)) l.push(['haul', 'Reel in']); if (d.own.jets >= 1) l.push(['mode', 'Jet']); } return l; }
});
Object.assign(Space, { FOLK, THIN, GOOD, AIR, REACH }); void HUB;
})();
