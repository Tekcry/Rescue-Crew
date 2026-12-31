// Waking the station up: its switches, the battery, the box outside, turning it to the sun, what each circuit does, the water that comes out of the thaw, and what put the lights out in the first place.
// Everything to be done is a place with something to look at. No drawing in here, and nothing but the rescue's own dice.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { near, Job, OUT, BOAT } = Space, { LIST, ID } = Space.Dead, a1 = V(), nn = V(), CIRCUITS = ['air', 'heat', 'boat', 'radio'], NAMES = { air: 'Air', heat: 'Heating', boat: 'Lifeboat', radio: 'Radio' }, MOST = 2, CELL = 'battery', EXT = 'extinguisher';
// seconds: how long the thaw takes, waking the lifeboat, until what broke it before breaks it again, and what they have once the last trouble has begun
const THAW = 70, WAKE = 45, AGAIN = 75, LAST = { debris: 80, tank: 95, orbit: 165, air: 100 } /* the seat is the furthest thing there is from the power room */;

// A place in a room: f, which wall, u, how far from the end by the corridor, y, how high
const spotAt = (m, f, u, y, off = .14) => { const M = LIST[m]; return M.s ? { p: V(M.t + f * (M.h - off), y, M.s < 0 ? M.b - u : M.a + u), n: V(-f, 0, 0) } : { p: V(M.a + u, y, M.t + f * (M.h - off)), n: V(0, 0, -f) }; };

class Grid extends Job {
  constructor(sim, P) {
    super(sim, 'power', LIST[ID.power].name); this.P = P; const m = ID.power, add = (id, label, name, room, q, take, o) => this.spot(id, label, room, q.p, q.n, take, { name, mark: name, ...o }); this.m = m; this.on = {}; for (const c of CIRCUITS) this.on[c] = true; this.main = false; this.live = 0; this.fed = false; this.boxed = false; this.sun = 0; this.fit = null; this.liveT = 0; this.trips = 0; this.fixed = false; this.warm = 0; this.boat = 0; this.radio = 0; this.fires = []; this.called = false; this.threat = null; this.beat = 0; this.lit = 0; this.stay = false;
    CIRCUITS.forEach((c, i) => add(c, '', NAMES[c], m, spotAt(m, -1, 1.7 + i * 1.3, .05, .2), .45, { c })); add('main', '', 'Main power', m, spotAt(m, -1, 7.9, .05, .2), .7, {}); add('slot', '', 'Battery', m, spotAt(m, 1, 3.2, -.35, .3), 2, {});
    this.cells = [0, 1, 2].map(i => { const q = spotAt(ID.suits, -1, 6.2 + i * 1.15, -.1, .2), c = { i, kind: CELL, m: ID.suits, p: q.p.clone(), home: q.p.clone(), n: q.n, at: 'rack', good: i === P.cell, charge: i === P.cell ? .82 : [.06, .11, .03][i] }; add('cell' + i, '', 'Battery', ID.suits, q, 1, { cell: c }); return c; });
    { const x = LIST[ID.suits].t; this.box = this.spot('box', 'Connect', OUT, V(x, 3.12, 10.9), V(0, 1, 0), 3.5, { name: 'Power cable', mark: 'Power cable', both: true, near: .8 }); }
    // The thing that broke it in the first place. It is there to be seen from the start, by whoever looks
    const C = P.cause, u = 5.6; if (C === 'cable') { const M = LIST[ID.power].t, side = ID.power; this.fault = add('fault', 'Join', 'Torn cable', ID.east, { p: V(clamp(M - 3.4, 7, 56), .1, -1.55), n: V(0, 0, 1) }, 3.5, {}); void side; } else this.fault = add('fault', { wet: 'Dry', plug: 'Swap', fuse: 'Change' }[C], { wet: 'Wet plug', plug: 'Crossed plugs', fuse: 'Burnt fuse' }[C], m, spotAt(m, 1, u, C === 'fuse' ? .5 : -.4), C === 'fuse' ? 3 : 2.5, {});
    // Where the water gathers once it is warm: over a socket each, in the power room, in life support, and in the corridor between them
    const E = LIST[ID.east], px = LIST[m].t; this.pools = [[m, spotAt(m, -1, 9.4, -.4)], [ID.lifeA, spotAt(ID.lifeA, 1, 4.8, -.4)], [ID.east, { p: V(clamp(px + 4.2, E.a + 2, E.b - 2), -.35, 1.61), n: V(0, 0, -1) }]].map(([r, q], i) => { const w = { i, m: r, p: q.p, n: q.n, k: 0, rate: .8 + sim.rnd() * .5 }; w.spot = this.spot('pool' + i, 'Mop up', r, q.p, q.n, 1.6, { name: 'Water', mark: 'Water', w }); return w; });
    // The last trouble, each with a place of its own
    const L = ID.lifeA; this.valve = add('valve', 'Open', 'Relief valve', L, spotAt(L, -1, 8.6, .1, .3), 2.2, {}); const h = P.more.find(id => id !== undefined) ? ID[P.more[0]] : ID.lifeA; this.hit = add('hole', 'Patch', 'Hole', h, spotAt(h, 1, 7.6, .55), 4, {}); this.hit.open = false; this.holeK = 0; this.push = 0;
  }
  // ---------- What can be done where ----------
  get down() { return CIRCUITS.filter(c => !this.on[c]).length; } get load() { return CIRCUITS.length - this.down; }
  carried(d) { return d.own.tool && d.own.tool.kind === CELL ? d.own.tool : (d.own.bag || []).find(q => q.kind === CELL) || null; } // in the hand, or on the belt
  // What the button says there, or why it says nothing. Null: there is nothing to be done with it now
  say(q, d) {
    switch (q.id) {
      case 'air': case 'heat': case 'boat': case 'radio': return { label: this.on[q.c] ? 'Switch off' : 'Switch on' };
      case 'main': return { label: this.main ? 'Switch off' : 'Switch on' };
      case 'slot': return this.fit || this.dud ? { label: 'Take out' } : this.carried(d) ? { label: 'Fit' } : null;
      case 'cell0': case 'cell1': case 'cell2': return q.cell.at !== 'rack' ? null : { label: 'Pick up' };
      case 'box': return this.boxed ? null : { label: 'Connect' };
      case 'fault': return this.fixed ? null : { label: q.label };
      case 'pool0': case 'pool1': case 'pool2': return q.w.k > .25 ? { label: 'Mop up' } : null;
      case 'valve': return this.threat && this.threat.kind === 'tank' && !this.threat.done ? { label: 'Open' } : null;
      case 'hole': return this.hit.open ? { label: 'Patch' } : null;
      case 'ball': return q.b.r <= 0 ? null : { label: 'Put out' };
    } return null;
  }
  open(q, d) { const s = this.say(q, d); return !!s && !s.dead && !s.why; }
  offers(d, add) { for (const q of this.l) { if (q.room !== d.z.room) continue; const s = this.say(q, d); if (!s) continue; add('job', q, s.why || s.label, q.p, q.n, s.dead || s.why ? 0 : q.take, { name: q.name, ...(s.dead || s.why ? { dead: true } : {}) }); } }
  hold(d, j) {
    const q = j.ref; if (!this.open(q, d)) return true; const s = this.s; if (q.b && !(d.own.tool && d.own.tool.kind === EXT)) { const f = q.b; j.p.copy(f.p); if (s.t > (d.burnT || 0)) { d.burnT = s.t + .8; s.hurt(d, .13, a1.copy(d.z.c).sub(f.p).setLength(.5).clone()); } return false; } /* with nothing in their hands: it burns them, and goes on burning */ if (q.b) { const f = q.b, z = d.z; j.p.copy(f.p); f.r = Math.max(0, f.r - .15 * DT); f.v.addScaledVector(z.look, .5 * DT); if (!z.held) z.v.addScaledVector(z.look, -.55 * DT); if (Math.floor(j.t * 10) !== Math.floor((j.t - DT) * 10)) s.emit('spray', a1.set(d.p.hd.x, d.p.hd.y - .3, d.p.hd.z).addScaledVector(z.look, .5), 1, { m: q.room, to: { x: f.p.x, y: f.p.y, z: f.p.z } }); return f.r < .05; } if (Math.floor(j.t * 2.2) !== Math.floor((j.t - DT) * 2.2)) s.emit(q.id === 'box' || q.id === 'slot' || q.id === 'fault' ? 'crank' : 'dull', q.p, .5, { m: q.room, solid: 1 }); if (j.t < q.take) return false;
    switch (q.id) {
      case 'main': this.main ? this.trip(false) : this.start(d); break;
      case 'slot': { const in0 = this.fit || this.dud; if (in0) { const was = !!this.live, old = this.carried(d); if (old) { s.shed(d, old); old.at = 'rack'; old.p.copy(old.home); } /* one battery at a time */ this.fit = this.dud = null; s.arm(d, in0); in0.at = 'hip'; if (was) { this.zap(d, q.p); this.trip(true); this.fed = false; } /* out of a live board: a bang, and the dark */ break; } const c = this.carried(d); s.shed(d, c); c.at = 'slot'; c.p.copy(q.p); if (c.good) this.fit = c; else this.dud = c; /* a flat one goes in as well as a good one */ s.emit('couple', q.p, 1, { m: q.room, solid: 1 }); s.emit('fitted', q.p, 1, { m: q.room }); break; }
      case 'cell0': case 'cell1': case 'cell2': { const old = this.carried(d); if (old) { s.shed(d, old); old.at = 'rack'; old.p.copy(old.home); } /* one battery at a time: the other goes back in its place */ s.arm(d, q.cell); q.cell.at = 'hip'; break; }
      case 'box': this.boxed = true; s.emit('couple', q.p, 1, { m: OUT, solid: 1 }); s.emit('wings', q.p, 1, { m: OUT, solid: 1 }); if (this.hot) this.zap(d, q.p); /* with light on the wings it is live: it goes in, and whoever put it in takes the shock */ break;
      case 'fault': this.fixed = true; this.fixT = s.t; s.emit('opened', q.p, 1, { m: q.room, solid: 1 }); s.emit('mended', q.p, 1, { m: q.room }); break;
      case 'valve': this.threat.done = true; s.emit('vent', q.p, 1, { m: q.room, solid: 1, n: q.n }); break;
      case 'hole': this.hit.open = false; s.emit('patched', q.p, 1, { m: q.room, solid: 1 }); if (this.threat && this.threat.kind === 'debris') this.threat.done = true; break;
      default: if (q.c) { this.on[q.c] = !this.on[q.c]; s.emit('breaker', q.p, 1, { m: q.room, solid: 1, on: this.on[q.c] }); if (this.live && this.load > MOST) { this.zap(d, q.p); this.trip(true); } } else if (q.w) { q.w.k = 0; q.w.rate = 0; s.emit('cloth', q.p, .7, { m: q.room }); }
    } return true;
  }
  zap(d, p) { this.s.emit('zap', p, 1, { m: d.z.room, d }); this.s.hurt(d, .34, a1.copy(d.z.c).sub(p).setLength(1.2).clone()); }
  // ---------- Current ----------
  get hot() { return this.sun > .25; } // the cable from the wings is live for as long as there is light on them
  start(d) { const s = this.s, q = this.l.find(q => q.id === 'main'); if (!this.fit || !this.boxed || !this.fed && this.sun < .8) { s.emit('breaker', q.p, 1, { m: q.room, solid: 1 }); if (this.dud) s.emit('arc', this.spotOf('slot').p, .8, { m: q.room }); return; } this.main = true; if (this.load > MOST) { if (d) this.zap(d, q.p); this.trip(true); return; } /* too much on it: it goes with a bang in the face of whoever threw it */ this.live = s.t; this.fed = true; if (!this.liveT) this.liveT = s.t; s.emit(this.trips ? 'relit' : 'awake', q.p, 1, { m: q.room, solid: 1 }); void d; }
  // Everything off again. loud: with a bang
  trip(loud) { const s = this.s, q = this.l.find(q => q.id === 'main'); this.main = false; this.live = 0; s.emit(loud ? 'tripped' : 'breaker', q.p, 1, { m: q.room, solid: 1 }); }
  runs(c) { return !!this.live && this.on[c]; }
  step() {
    const s = this.s, S = s.st, t = s.t, L = S.lit; if (t < .02) S.cold0 = S.cold.slice(); { const a = s.sun, c = Math.cos(s.ship.turned), n = Math.sin(s.ship.turned), x = Math.cos(a), y = Math.sin(a) * .93, z = Math.sin(a) * .368, X = c * x - n * z; this.x = X; const day = clamp((y + .342) / .13 + .5, 0, 1); this.sun = day * Math.sqrt(Math.max(0, 1 - X * X)); }
    const on = !!this.live; if (this.fixed && !this.second && s.level.twice && t - this.fixT > s.level.twice) { this.second = true; this.fixed = false; } /* in the worst of them the mend does not hold: it goes once more */ if (on && !this.fixed && t - this.live > (this.trips || this.second ? 5 : AGAIN)) { this.trips++; s.emit('zap', this.fault.p, 1, { m: this.fault.room }); this.trip(true); if (!this.threat) this.trouble(); }
    if (!this.fixed && (on || this.trips) && (this.beat -= DT) < 0) { this.beat = on ? 2.4 + s.rnd() * 3 : 3.5 + s.rnd() * 4; if (on) s.emit('arc', this.fault.p, .5, { m: this.fault.room }); } // it gives itself away
    if (!this.boxed && this.hot && (this.boxT = (this.boxT || 0) - DT) < 0) { this.boxT = 1.3; s.emit('arc', this.box.p, .8, { m: OUT }); }
    this.lit = clamp(this.lit + (on ? DT / 2.5 : -DT / .25), 0, 1); LIST.forEach((m, i) => { if (!m || !S.isOpen[i]) return; const to = !on ? 0 : i === this.m ? .8 : i === ID.lifeA ? this.runs('air') ? .85 : .5 : m.kind === 'boat' ? this.boat * .9 : m.kind === 'crawl' ? .22 : m.kind === 'spine' || m.kind === 'hall' ? .5 : .42; L[i] = clamp(L[i] + clamp(to - L[i], on ? -DT : -DT * 5, DT / (1.5 + Math.abs(m.t - LIST[this.m].t) * .05)), 0, 1); }); // the light goes out from here, room after room
    if (this.runs('air')) for (let i = 0; i < S.stale.length; i++) if (S.isOpen[i] && i !== BOAT) S.stale[i] = Math.max(.05, S.stale[i] - DT * .0055); this.warm = clamp(this.warm + (this.runs('heat') ? DT / THAW : -DT / 240), 0, 1); LIST.forEach((m, i) => { if (m && S.isOpen[i]) { S.cold[i] = (S.cold0 || S.cold)[i] * (1 - this.warm); S.wet[i] = clamp((this.warm - .2) * 1.4, 0, 1); } }); if (this.warm > .15) for (const h of S.hatches) if (h.block === 'ice' && (h.hold -= DT / 30) <= 0) { h.block = null; s.emit('cracked', h.c, .6, { m: h.a, solid: 1 }); }
    if (this.runs('boat') && this.boat < 1) { this.boat = Math.min(1, this.boat + DT / (S.pace < 1 ? WAKE : WAKE * 2)); /* with more than one aboard it is still charging when the dark comes back, so what broke her has to be found */ if (this.boat >= 1) s.emit('boatOn', S.hatches.find(h => h.id === S.plan.boat).c, 1, { m: ID.hall, solid: 1 }); } if (this.runs('radio') && this.radio < 1) { this.radio = Math.min(1, this.radio + DT / 8); if (this.radio >= 1 && !this.called) this.call(); }
    this.water(); this.burn(); this.last(); this.haven();
  }
  // Water creeps along the walls to whatever is live. Then there is a bang, and a flame that has no up to go to
  water() { const s = this.s; for (const w of this.pools) { if (this.warm > .3) w.k = Math.min(1, w.k + DT * w.rate / 48); if (w.k >= 1 && this.live) { w.k = 0; w.rate = 0; /* that was all of it */ s.emit('zap', w.p, .8, { m: w.m }); this.fire(w.m, w.p, w.n); } } }
  fire(m, p, n) { if (this.fires.length > 5) return; const f = { m, p: V().copy(p).addScaledVector(n, .5), v: V().copy(n).multiplyScalar(.12), r: .12, seed: this.s.rnd() * 9 }; f.spot = this.spot('fire' + this.fires.length + '_' + (this.s.t | 0), 'Put out', m, f.p, n.clone(), 9, { name: 'Fire', mark: 'Fire', b: f, still: true }); f.spot.id = 'ball'; this.fires.push(f); this.s.emit('flare', f.p, 1, { m }); }
  burn() {
    const s = this.s, S = s.st, t = s.t; for (const f of this.fires) { const fed = this.live && S.p[f.m] > .3; f.r = fed ? Math.min(.38, f.r + .0035 * DT) : f.r - .014 * DT; if (f.r < .05) { f.r = 0; s.emit('puffed', f.p, .8, { m: f.m }); this.l = this.l.filter(q => q !== f.spot); continue; } f.v.x += Math.sin(t * .23 + f.seed) * .04 * DT; f.v.y += Math.sin(t * .31 + f.seed * 2) * .03 * DT; f.v.z += Math.cos(t * .27 + f.seed * 3) * .04 * DT; f.v.multiplyScalar(1 - .3 * DT); f.p.addScaledVector(f.v, DT); const g = S.room(f.p.x, f.p.y, f.p.z, f.r + .25, S.open, nn); if (g < 0) { f.p.addScaledVector(nn, -g); const u = f.v.dot(nn); if (u < 0) f.v.addScaledVector(nn, -1.6 * u); }
      S.stale[f.m] = Math.min(1, S.stale[f.m] + f.r * .012 * DT); for (const d of s.crew) if (d.own.mode === 'on' && d.z.room === f.m && near(d.z.c, f.p) < f.r + .42 && t > (d.burnT || 0)) { d.burnT = t + 1.6; s.hurt(d, .13, a1.copy(d.z.c).sub(f.p).setLength(.5).clone()); } for (const p of s.people) if (p.state === 'in' && p.z.room === f.m && near(p.z.c, f.p) < f.r + .42 && t > (p.burnT || 0)) { p.burnT = t + 1.6; p.vac += 13; } } this.fires = this.fires.filter(f => f.r > 0);
  }
  // ---------- The last trouble ----------
  // One call from the ground, and only once there is a radio: the ship's own will do when the station's is dead
  call() { this.called = true; this.s.emit('radio', this.l.find(q => q.id === 'radio').p, 1, { text: this.threat ? this.threat.kind : 'hello' }); }
  trouble() { const k = this.P.threat; this.threat = { kind: k, t: LAST[k] * (this.s.level.solo ? 1.35 : 1), all: LAST[k], done: false, over: false }; this.s.emit('radio', a1.set(0, 0, 0), 1, { text: k }); this.called = true; if (k === 'air') this.stray = this.s.groups.filter(g => g.who.some(p => p.state === 'in')).sort((a, b) => Math.abs(LIST[b.m].t - 67) - Math.abs(LIST[a.m].t - 67))[0]; }
  last() {
    const T = this.threat, s = this.s, S = s.st; if (this.hit.open) { const m = this.hit.room; S.p[m] = Math.max(0, S.p[m] - DT / 45); this.holeK = 1; } else if (this.holeK && S.p[this.hit.room] < 1) S.p[this.hit.room] = Math.min(1, S.p[this.hit.room] + DT / 30); if (!T || T.over) return; if (T.done) { T.over = true; s.emit('ticked', a1.set(0, 0, 0), 1); return; } T.t -= DT; const k = 1 - clamp(T.t / T.all, 0, 1); if ((T.beat = (T.beat || 0) - DT) < 0) { T.beat = T.kind === 'debris' ? 9 - 6 * k : 11 - 7 * k; if (T.kind !== 'air') s.emit(T.kind === 'debris' ? 'ping' : 'groan', T.kind === 'tank' ? this.valve.p : LIST[ID.east] ? a1.set(20 + s.rnd() * 40, 2, (s.rnd() - .5) * 4) : a1, .3 + .7 * k, { m: T.kind === 'tank' ? this.valve.room : undefined, solid: 1 }); }
    if (T.kind === 'air') { const g = this.stray; if (!g || !g.who.some(p => p.state === 'in')) { T.done = true; return; } S.stale[g.m] = Math.min(1, S.stale[g.m] + DT * .0045); if (T.t <= 0) T.over = true; return; }
    if (T.kind === 'orbit') { if (this.push >= 1) { T.done = true; return; } if (T.t <= 0) { T.over = true; for (const p of s.people) if (p.state === 'in' || p.state === 'safe' && p.stay) { p.state = 'lost'; p.life = 0; } s.emit('boom', a1.set(20, 0, 0), 1, { solid: 1, far: true }); } return; }
    if (T.t > 0) return; if (T.kind === 'tank') { T.over = true; const q = this.valve; s.emit('boom', q.p, 1, { m: q.room, solid: 1 }); S.p[q.room] = .12; this.on.air = false; for (const d of [...s.people, ...s.crew]) if (!d.gone && d.z.room === q.room) { if (d.own) s.hurt(d, .6, a1.copy(d.z.c).sub(q.p).setLength(2).clone()); else { d.out = true; d.low = 1; d.vac = Math.max(d.vac, 45); } } return; }
    if (T.kind === 'debris' && !T.fell) { T.fell = true; this.hit.open = true; s.emit('shower', this.hit.p, 1, { solid: 1 }); s.emit('boom', this.hit.p, .5, { m: this.hit.room, solid: 1, far: true }); for (const d of s.crew) if (d.z.room === OUT && d.own.mode === 'on') s.hurt(d, .7, V(.4, -.5, .6)); }
  }
  // A half of the station that lives: with what broke it mended, air and warmth in life support, whoever gets there can stay
  haven() { const s = this.s, ok = this.fixed && this.runs('air') && this.runs('heat') && !this.fires.some(f => f.m === ID.lifeA) && s.st.p[ID.lifeA] > .5; this.stayT = ok ? (this.stayT || 0) + DT : 0; if (!this.stay && this.stayT > 6) { this.stay = true; s.emit('haven', this.valve.p, 1, { m: ID.lifeA }); } if (this.stay && !ok && !this.runs('air')) this.stay = false; }
  // ---------- Where the next thing is ----------
  spotOf(id) { return this.l.find(q => q.id === id); }
  next(d) {
    const T = this.threat, near1 = l => l.sort((a, b) => near(a.p, d.z.c) - near(b.p, d.z.c))[0]; if (this.fires.length && d.own.tool && d.own.tool.kind === EXT) return near1(this.fires.map(f => f.spot)); if (T && !T.over) { if (T.kind === 'tank') return this.valve; if (this.hit.open && this.s.people.some(p => p.state === 'in' && p.z.room === this.hit.room)) return this.hit; } if (this.live && this.load > MOST - 1 && this.pools.some(w => w.k > .6)) return near1(this.pools.filter(w => w.k > .6).map(w => w.spot)); if (this.trips && !this.fixed) return this.fault;
    if (!this.live) { if (this.load > MOST) return CIRCUITS.map(c => this.spotOf(c)).find(q => this.on[q.c]); if (!this.fit) { if (this.dud) return this.spotOf('slot'); if (this.carried(d) && this.carried(d).good) return this.spotOf('slot'); const c = this.cells.find(c => c.good && c.at === 'rack'); if (c) return this.l.find(q => q.cell === c); if (!this.s.crew.some(m => m !== d && this.carried(m))) return this.spotOf('slot'); } if (!this.boxed) return this.hot && d.own.wound >= .5 ? null : this.box; /* live or not it has to go in: once the sun is up there is no other way, and only somebody who would not live through the shock leaves it */ if (this.fit && (this.fed || this.sun > .8)) return this.spotOf('main'); return null; }
    const want = this.wants(); return want ? this.spotOf(want) : null;
  }
  // Which switch is worth throwing now: something off that is done with, or something on that is needed
  wants() { const w = this.need(); const off = CIRCUITS.find(c => this.on[c] && !w.includes(c)); if (off && this.load >= MOST) return off; return w.find(c => !this.on[c]) && this.load < MOST ? w.find(c => !this.on[c]) : null; }
  need() { const left = this.s.left.length; if (!left) return []; return [this.boat < 1 && this.s.seatsLeft < left ? 'boat' : null, 'air', this.fixed || this.warm < .6 ? 'heat' : null].filter(Boolean).slice(0, MOST); }
  // The line on the list: what is on, or what is still wanted
  words() { return this.live ? 'Power on' : this.trips && !this.fixed ? 'Power: ' + this.fault.name.toLowerCase() : 'Power: ' + ([!this.fit && 'battery', !this.boxed && 'cable', !this.fed && this.sun < .8 && 'sun'].filter(Boolean).join(', ') || 'switch it on'); }
  where() { return this.spotOf('main').p; } sum(add) { add(this.live); add(this.sun); add(this.warm); add(this.boat); for (const f of this.fires) { add(f.r); add(f.p.x); } for (const w of this.pools) add(w.k); }
}
Object.assign(Space.Dead, { Grid, CIRCUITS, CELL, MOST, spotAt });
})();
