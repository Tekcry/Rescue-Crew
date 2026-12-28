// "Dead Air", the rescue itself: eight people in a dark station, slow and muddled from what they have been breathing, five spare seats in the ship, and hatches that ice, rust or air holds shut.
// Everything about bodies, hands, ropes and the ship is the space rescue's own (js/space). No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { SpaceSim, SHIP, BOAT, OUT, Line, near, sgn } = Space, { LIST, ID, Hulk, draw, mix } = Space.Dead, a1 = V(), a2 = V(), REST = {}, SEATS = 5, BERTHS = 3, PEOPLE = 8, FULL = 'full';
// people: how many are in there. foul1: how fast one person fouls a room, creep: how much worse it gets everywhere by itself each second. chop, force: seconds to get a hatch out of the ice, or its crank going, with bare hands. lost: how likely the ones who are awake are to wander
const LEVELS = {
  squall: { name: 'Cold station', people: 8, foul1: .5, creep: .0002, chop: 9, force: 9, lost: .25, wide: .3, hot: 1.7, wave: 0, drift: 0, tank: 1e9, bat: 1e9 },
  storm: { name: 'Bad air', people: 8, foul1: .75, creep: .0004, chop: 11, force: 11, lost: .5, wide: .25, hot: 1.55, wave: 0, drift: 0, tank: 1e9, bat: 1e9 },
  monster: { name: 'Last breath', people: 8, foul1: 1.05, creep: .0006, chop: 13, force: 13, lost: .75, wide: .2, hot: 1.4, wave: 0, drift: 0, tank: 1e9, bat: 1e9 }
};
const NAMES = [['Mara', 'astro1'], ['Idris', 'astro2'], ['Lena', 'astro5'], ['Tomas', 'astro7'], ['Yuki', 'astro6'], ['Anton', 'astro3'], ['Rosa', 'astro1'], ['Bao', 'astro4'], ['Elin', 'astro5'], ['Omar', 'astro2']];
const BAR = 'crowbar', FAN = 'fan', FLASK = 'air flask';

class DeadSim extends SpaceSim {
  constructor(level, o = {}) { super(level, o.demo || o.front ? o : { ...o, atHatch: true }); } // it begins aboard, already joined on to the dark station, with its hatch still shut
  get levels() { return LEVELS; } get stride() { return 1.35; } /* it is a long way from one end to the other */ get scene() { return 'dead'; } get Brain() { return Space.Dead.Mate; }
  chosen(level, n, r, o) { return draw(level, n, r, o.plan); }
  built(L, r, P) { return new Hulk(L, r, P); }
  // ---------- Who is where ----------
  settle(o) {
    const S = this.st, L = this.level, r = this.rnd, P = S.plan, names = mix(NAMES, r), I = ID; this.plates = []; this.tools = []; this.jobs = []; this.wave = null; S.pace = L.solo ? .5 : (o.n || 2) > 2 ? 1.1 : 1; /* one person alone has longer */ this.panel = null; this.faults = []; this.groups = [];
    // Three pockets of people, in the rooms that were drawn, and one or two who have wandered off
    const spots = m => { const M = LIST[m], X = M.ax === 'x', l = []; for (let i = 0; i < 6; i++) { const s = M.a + 1.6 + (M.b - M.a - 3.2) * (i + .5) / 6, t = (i % 2 ? .5 : -.5) * M.h, y = [.2, -.5, .6, -.2, .45, -.6][i]; l.push(X ? V(s, y, M.t + t) : V(M.t + t, y, s)); } return mix(l, r); }, add = (m, plight, p) => { const n = this.people.length, [name, look] = names[n % names.length], d = this.body({ name, look, i: n + 5, vest: 0, scale: 1.1 + r() * .1 }); d.plight = plight; d.state = 'in'; d.out = plight === 'faint'; d.wait = 1; d.low = d.out ? 1 : .2; d.vac = 0; d.suit = false; d.calls = 3 + r() * 6; this.put(d, p, V(r() - .5, 0, r() - .5).normalize()); d.home = d.z.room; d.z.held = !d.out; d.slow = .6 + r() * .16; if (d.out) d.z.spin.set(r() - .5, r() - .5, r() - .5).multiplyScalar(.1); this.people.push(d); return d; };
    const pocket = [...P.more.slice(0, 2), P.life, ...P.more.slice(2)].map(id => I[id]), sizes = pocket.length > 3 ? [3, 2, 1, 1] : [3, 2, 2], some = [];
    pocket.slice(0, sizes.length).forEach((m, k) => { const l = spots(m), g = { m, who: [] }; for (let i = 0; i < sizes[k]; i++) g.who.push(add(m, i === 0 ? 'faint' : i === 1 && r() < .5 ? 'hide' : 'still', l[i])); this.groups.push(g); }); while (this.people.length < PEOPLE) { const m = r() < .5 || (o.n || 2) === 1 ? I.crawl : I.west, l = m === I.crawl ? [V(-12.5 + r() * 40, 0, -14.75)] : [V(-20 - r() * 12, .3, .6)], d = add(m, 'stray', l[0]); some.push(d); this.groups.push({ m, who: [d] }); }
    // What lies ready: crowbars, fans and flasks of air in the hall, and in one or two of the rooms
    const hang = (kind, m, s, t, y = -.1) => { const M = LIST[m], X = M.ax === 'x', w = M.h - .14, p = X ? V(s, y, M.t + t * w) : V(M.t + t * w, y, s), n = X ? V(0, 0, -t) : V(-t, 0, 0); this.tools.push({ i: this.tools.length, kind, m, p, n, at: 'rack', home: p.clone() }); }; [BAR, BAR, FAN, FAN, FLASK, FLASK].forEach((k, i) => hang(k, I.hall, 60.2 + i * .82, 1)); hang(BAR, I.mid, -1.5, 1); hang(FLASK, I.mid, 1.5, 1); hang(FAN, I.power, -5.2, 1); if (P.more.length) hang(FLASK, I[P.more[0]], LIST[I[P.more[0]]].s < 0 ? -11.8 : 11.8, 1);
    S.p[I.hall] = .8; if (this.ship.held) this.rackUp(); /* thinner in there than in the ship: it has to be let through by hand first */ this.list(); if (o.safe) for (const d of this.people) if (o.safe.includes(d.name)) this.free(d, true);
  }
  list() {
    const S = this.st; for (const g of this.groups) { const c = V(), l = g.who, M = LIST[g.m]; this.fault('people', M.name, () => { c.set(0, 0, 0); let n = 0; for (const d of l) if (d.state === 'in') { c.add(d.z.c); n++; } return n ? c.divideScalar(n) : c.copy(l[0].z.c); }, 1.6, { heat: true, room: g.m, who: l, near: g.m === ID.hall || M.t > 30 || g.m === ID[S.plan.more[0]], count: () => l.filter(d => d.state === 'in').length, over: () => !l.some(d => d.state === 'in') }); }
  }
  heard(f) { if (this.dockT === undefined || this.t < this.dockT + 4) return false; return f.near || this.t > this.dockT + 240 || !this.faults.some(q => q.found && !q.done); } // those close by hear the ship come and knock on the wall; the others are heard once it is quieter, or later on

  // ---------- What can be done with what is in reach ----------
  blocked(h, p, n, add) { if (h.block === 'sealed') return add('need', h, 'Sealed off', p, n, 0, { dead: true }); add('unjam', h, h.block === 'ice' ? 'Break the ice' : 'Force the crank', p, n, 1e9, { done: h.hold < 1 ? 1 - h.hold : undefined }); }
  can(d, far) {
    const l = super.can(d, far), z = d.z, o = d.own, c = z.c, S = this.st, R = far || Space.REACH, add = (kind, ref, label, p, n, take, more) => { const x = near(p, c); if (x > R) return; const f = ((p.x - c.x) * z.look.x + (p.y - c.y) * z.look.y + (p.z - c.z) * z.look.z) / (x || 1); if (f < .3) return; l.push({ kind, ref, label, p, n, take, n0: x - f * .35, x, ...more }); }, out = p => a1.copy(c).sub(p).normalize().clone();
    if (z.afloat) return l; for (const p of this.people) if (p.state === 'in' && !p.out && !p.gone && !p.z.by && p.z.room === z.room && p.lead !== this.crew.indexOf(d) && !(this.has(d, 'hoods') && !p.hood)) add('lead', p, 'Come with me', p.z.c, out(p.z.c), .7);
    for (const h of S.hatches) if (h.k > .9 && h.sides.includes(z.room)) { const f = S.fans.find(q => q.h === h); if (f) add('unfan', f, 'Take fan', a2.copy(h.c).setY(-h.half + .25).clone(), out(h.c), .8); else if (this.has(d, FAN)) add('fan', h, 'Set the fan here', a2.copy(h.c).setY(-h.half + .25).clone(), out(h.c), 1); }
    if (this.has(d, FLASK) && S.stale[z.room] > .15) { const p = V().copy(c).addScaledVector(z.look, .7); if (R > 2 || !l.some(q => !q.dead && q.x < R)) l.push({ kind: 'flask', ref: d.own.tool, label: 'Open the flask', p, n: out(p), take: 1.5, n0: 1.2, x: .7 }); }
    void o; return l.sort((a, b) => a.n0 - b.n0);
  }
  works(d, i, j, end, tick) {
    const S = this.st, o = d.own; switch (j.kind) {
      case 'unjam': { const h = j.ref, L = this.level, ice = h.block === 'ice'; if (!h.block) { end(); return true; } const tool = this.has(d, BAR) ? 2.6 : ice && this.has(d, 'welder') ? 3 : 1; h.hold = Math.max(0, h.hold - DT * tool / (ice ? L.chop : L.force)); if (!ice) h.turn += DT * .05 * tool; if (Math.floor(j.t * 1.7) !== Math.floor((j.t - DT) * 1.7)) this.emit(ice ? 'chip' : 'strain', j.p, .7, { m: d.z.room, solid: 1, n: j.n }); if (h.hold <= 0) { h.block = null; this.emit(ice ? 'cracked' : 'snap', j.p, 1, { m: d.z.room, solid: 1, n: j.n }); end(); } return true; }
      case 'lead': { const p = j.ref; j.p.copy(p.z.c); if (p.out || p.z.by) { end(); return true; } if (j.t >= j.take) { p.lead = this.crew.indexOf(d); p.leadT = this.t; p.plight = 'still'; p.shut = false; this.emit('nod', p.z.c, 1, { m: d.z.room }); end(); } return true; }
      case 'fan': if (j.t >= j.take && o.tool && o.tool.kind === FAN) { S.fans.push({ h: j.ref, on: true, tool: o.tool, p: V().copy(j.p) }); o.tool.at = 'set'; o.tool = null; this.emit('fanOn', j.p, 1, { m: d.z.room, solid: 1 }); end(); } return true;
      case 'unfan': if (j.t >= j.take) { const f = j.ref; S.fans = S.fans.filter(q => q !== f); f.tool.at = 'rack'; f.tool.m = d.z.room; f.tool.p.copy(f.p); this.arm(d, f.tool); end(); } return true;
      case 'flask': if (j.t >= j.take && o.tool === j.ref) { const m = d.z.room; S.stale[m] = Math.max(.03, S.stale[m] - 60 / (m === BOAT ? 45 : Math.min(240, LIST[m].vol))); o.tool.at = 'gone'; o.tool = null; this.emit('vent', j.p, 1, { m, solid: 1 }); end(); } return true;
    } return false;
  }

  // In a wide room a hatch can be passed close by along its own wall: then it is out from the wall first, in front of it, and through
  steer(m, d, room, p, slow = 1) { const S = this.st, z = d.z, c = z.c; if (z.room >= 0 && room !== z.room) { const next = S.route(z.room, room)[1], g = next === undefined ? null : S.between(z.room, next); if (g && g.k >= .9) { const side = next === g.b ? 1 : -1, L = (g.s1 - g.s0) / 2, a = S.along(g, c) * side; if (a < 0 && a > -(L + .85) && S.aside(g, c) > g.half * .8) { const q = V().copy(g.c); q[g.ax] = g.mid - side * (L + 1.1); return super.steer(m, d, z.room, q, slow); } } } return super.steer(m, d, room, p, slow); }

  // ---------- The people ----------
  // They have a headache, it is dark and they are cold. Some stay where they are, some hide, some wander the wrong way. Spoken to, they come along, slowly, and in bad air they forget again what they were doing
  folk(d) {
    const z = d.z, S = this.st, dt = DT; if (z.afloat) return; if (d.state === 'lost') return this.move(d, REST, true); if (d.state === 'safe') return this.home2(d); const m = z.room, foul = m >= 0 ? S.stale[m] : 1, p = S.press(m);
    if (m === BOAT && this.seatsLeft > 0) return this.free(d); if (LIST[m] && LIST[m].kind === 'boat' && this.boatFree > 0) { d.inBoat = m; return this.free(d); }
    if (d.hood > 0) { d.hood = Math.max(.001, d.hood - dt); if (d.out && d.hood < 186 && d.hood > .01) { this.wake(d); if (d.plight === 'faint') d.plight = 'still'; } } const clean = d.hood > .01;
    if (clean) { d.low = Math.max(0, d.low - dt / 7); d.vac = Math.max(0, d.vac - dt * .5); } else if (p < .3) { d.low = 1; d.vac += dt; } else { const bad = clamp((foul - .55) / .4, 0, 1.1); d.low = clamp(d.low + (bad ? bad * dt / 60 : -dt / 14), 0, 1); if (foul > .93) d.vac += dt * .55; else if (foul < .7) d.vac = Math.max(0, d.vac - dt * .4); if (d.out && d.plight !== 'faint' && foul < .5 && d.low < .3) this.wake(d); } if (d.low >= 1 && !d.out) { d.out = true; d.lead = null; z.spin.set(.03, .05, .04); this.emit('faint', z.c, 1, { m }); }
    d.life = d.warm = 1 - d.vac / 90; if (d.life <= 0) { d.life = 0; d.state = 'lost'; if (z.by) this.loose(z.by, d); this.emit('lost', z.c, 1, { m }); return; } if (d.out) return this.move(d, REST, true);
    if ((d.call = (d.call || d.calls) - dt) < 0) { d.call = 9 + d.seed % 5; const by = this.crew.some(c => c.z.room === m && near(c.z.c, z.c) < 6); if (d.plight !== 'hide' || by) this.emit('call', z.c, d.life, { m }); } if (z.by) return this.move(d, REST);
    const by = d.lead !== null && d.lead !== undefined ? this.crew[d.lead] : null; if (by && by.own.mode === 'on') { // along behind whoever spoke to them
      if (foul > .55 && !clean && (d.fog = (d.fog || 0) + dt * (foul - .4) * this.level.lost) > 6) { d.fog = 0; d.lead = null; d.plight = 'stray'; d.toRoom = null; this.emit('call', z.c, .3, { m }); return this.move(d, REST); }
      const full = by.z.room === BOAT && this.seatsLeft <= 0; if (full) return this.move(d, REST); const n = near(by.z.c, z.c); if (by.z.room === m && n < 1.9 || by.z.room === OUT) return this.move(d, REST); const way = S.route(m, by.z.room, true); if (!way) return this.move(d, REST); const g = LIST[m] && LIST[m].kind === 'boat' ? .6 : 1; return this.move(d, this.steer(d.nav || (d.nav = {}), d, by.z.room, V().copy(by.z.c), (d.slow + (n > 6 ? .2 : 0)) * g)); }
    if (d.plight === 'stray' && z.room !== OUT) { if (d.toRoom === undefined || d.toRoom === null || d.toRoom === m && (d.wait -= dt) < 0) { const l = S.hatches.filter(h => h.k > .9 && h.sides.includes(m)).map(h => h.a === m ? h.b : h.a).filter(q => q !== BOAT && q !== ID.hall); d.toRoom = l.length ? l[Math.floor(this.rnd() * l.length)] : m; d.wait = 12; const M = LIST[d.toRoom]; d.toP = M ? M.ax === 'x' ? V(M.a + (M.b - M.a) * (.2 + .6 * this.rnd()), .2, M.t) : V(M.t, .2, M.a + (M.b - M.a) * (.3 + .4 * this.rnd())) : z.c.clone(); } return this.move(d, this.steer(d.nav || (d.nav = {}), d, d.toRoom, d.toP, .3)); }
    if (d.plight === 'hide') { const c = this.crew.find(c => c.z.room === m && near(c.z.c, z.c) < 3.2); if (c) { d.seenT = (d.seenT || 0) + dt; if (d.seenT > 1.5) d.plight = 'still'; } }
    return this.move(d, REST);
  }
  get seatsLeft() { return SEATS - this.people.filter(p => p.state === 'safe' && !p.inBoat).length; } get boatFree() { return BERTHS - this.people.filter(p => p.state === 'safe' && p.inBoat).length; }
  home2(d) { if (!d.inBoat) return super.home2(d); if (d.out && this.t - d.safeT > 4) this.wake(d); const z = d.z, M = LIST[d.inBoat], k = this.people.filter(p => p.inBoat && p.state === 'safe').indexOf(d); if (d.stowed) { z.v.multiplyScalar(.95); return; } const to = a2.set(M.t + (k % 2 ? .5 : -.5), k > 1 ? .5 : -.3, (M.a + M.b) / 2 + (M.a < 0 ? -.8 : .8)); if (near(z.c, to) < .35 || this.t - d.safeT > 20) { d.stowed = true; z.held = true; return; } return this.move(d, this.steer(d.nav2 || (d.nav2 = {}), d, d.inBoat, V().copy(to), .6)); }
  rules() { const S = this.st; if (this.ship.held) this.rackUp(); this.swimmer.mode = this.crew.some(d => d.z.room !== ID.hall && d.z.room !== BOAT) ? 'off' : 'sill'; if (this.leaving && this.leaving()) return; void S; if (!this.left.length) this.end(this.saved ? 'done' : 'lost'); else if (!this.crew.some(d => d.own.mode !== 'dead')) this.end('crew'); }
  bare() { return false; } mended() { return false; }
}
Object.assign(Space.Dead, { DeadSim, LEVELS, SEATS, BERTHS, FAN, FLASK, BAR }); void Line; void SHIP; void sgn; void FULL;
})();
