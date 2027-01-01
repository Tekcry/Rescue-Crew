// What can go badly wrong on the station by somebody's own hand: air let out of rooms with people in them, and what moving air does with whatever is loose.
// Nothing here warns anybody. A hatch with nothing behind it has frost round its seal and a dark window; air on its way out can be heard and felt. No drawing in here, and nothing but the rescue's own dice.
// Loaded after ai.js. Without this file the station is as careful as it was: every hook in the other files asks whether it is there.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { Station, SpaceSim, HUB, LOCK, LAB, HAB, OUT, BOAT } = Space, a1 = V(), a2 = V(), ROOMS = [HUB, LOCK, LAB, HAB, BOAT];
const HELP = .8, GAPE = { a: HUB }, GALE = 110, MOST = 5, LIFT = .5, DOOR = h => h.id === 'inner' || h.id === 'outer';

// ---------- Air let out ----------
// The airlock's doors look after each other only while the station has power. In the dark they are two plain doors: each opens when it is asked to, whatever the other is doing
const OURS = S => Object.getPrototypeOf(S) === Station.prototype; /* the station these were built for, and not another place made of its parts: Dead Air's hulk keeps its own doors and valves */
Object.defineProperty(Station.prototype, 'manual', { get() { return OURS(this) && this.dead; } });
Object.assign(Station.prototype, {
  // A hatch held shut by air on one side and next to none on the other. Its valve opens all the same, and everything joined to the full side goes through it
  bleeds(h) { return OURS(this) && !DOOR(h) && h.id !== 'port' && h.b >= 0 && !this.free(h) && !this.vents(h); },
  valve(h) { h.bleed = this.bleeds(h); h.vent = true; },
  // Is this room open to space: a hole too big to matter how big, or the outer door
  gaping(m) { if (m < 0 || m === HUB && this.agape) return true; for (const h of this.holes) if (h.open && h.m === m && h.r > .16 && !(h.seam && h.seam.pinned)) return true; return false; },
  // The way air takes out of a room that is losing it: the first hatch, open or with its valve open, on the way to somewhere open to space, or failing that to a room with much less in it
  drain(m) {
    const p = this.p, from = [m], via = [null]; for (let i = 0; i < from.length; i++) { const k = from[i]; if (i && (this.gaping(k) || k >= 0 && p[k] < p[m] - .3)) return via[i]; if (k < 0) continue;
      for (const h of this.hatches) { if (h.k < .1 && !h.vent) continue; const o = h.a === k ? h.b : h.b === k ? h.a : null; if (o === null || from.includes(o)) continue; from.push(o); via.push(i ? via[i] : h); } } return null;
  },
  // How hard the air in each room is on its way out, and where to
  draught() {
    const p = this.p, G = this.gale || (this.gale = ROOMS.map(() => ({ a: 0, r: 0, p: V(), h: null }))), W = this.wasP || (this.wasP = p.slice());
    for (const m of ROOMS) { const g = G[m], rate = Math.max(0, W[m] - p[m]) / DT; W[m] = p[m]; g.r += (rate - g.r) * Math.min(1, DT * 4); g.a = 0; g.h = null; if (g.r < .004) continue; if (m === HUB && this.agape && this.gapeP) { g.h = GAPE; g.a = Math.min(MOST * 4, GALE * 2 * g.r); g.p.copy(this.gapeP); continue; } /* the ship has gone and left its port open: everything goes that way */ if (this.gaping(m)) continue; /* a room with the hole in it has its own wind */
      const h = this.drain(m); if (!h) continue; const way = h.a === m ? 1 : -1; g.h = h; g.a = Math.min(MOST * 2, GALE * g.r); g.p.copy(h.c); g.p[h.ax] += way * (h.k > .5 ? 1.2 : -.35); /* through an open one, up against a shut one */ }
  }
});
{ const wind = Station.prototype.wind; // the pull of a hole, and now of air leaving by a hatch as well
  Station.prototype.wind = function (q, m, o) { wind.call(this, q, m, o); const g = this.gale && m >= 0 && this.gale[m]; if (!g || !g.a) return o; const x = g.p.x - q.x, y = g.p.y - q.y, z = g.p.z - q.z, l2 = x * x + y * y + z * z, l = Math.sqrt(l2) || .01, a = Math.min(MOST, g.a / (l2 + 1)) / l; o.x += x * a; o.y += y * a; o.z += z * a; return o; }; }

Object.assign(SpaceSim.prototype, {
  // Once a step, after the station's own air
  hazard() { { const S = this.st, [inn, out] = S.hatches, shut = S.manual && inn.k > 0 && out.k === 0 && !out.to; for (const d of this.crew) d.doorW = shut && d.own.mode === 'on' && d.z.room === OUT && Math.hypot(d.z.c.x - out.c.x, d.z.c.y - out.c.y, d.z.c.z - out.c.z) < 2.5 ? (d.doorW || 0) + DT : 0; } /* how long each of the crew has been at the outer door of a dark airlock that will not be opened for them */ for (const b of this.crates) if (!b.moor) b.v.multiplyScalar(.9); /* a rack cut free is heavy: a shove hardly shifts it. Light, the one freed in the Habitat was pushed ahead of whoever towed a body out, as far as the doorway, and stopped it up for good */
    const S = this.st; this.gases(); this.plume(); this.parting(); this.lives(); S.draught(); // a loose rack is left where it is: one carried to the hatch stops in the doorway, and nobody gets past it again
    for (const d of this.people) if (!d.gone && !d.suit && d.state === 'in' && d.z.room >= 0 && !d.z.by && !d.strapped && !d.buckle && !d.z.afloat) { S.wind(d.z.c, d.z.room, a1); if (a1.lengthSq() > LIFT * LIFT) d.blown = this.t + 1.2; } // nobody without a suit on keeps hold of anything in that
    let g = null; for (const q of S.gale) if (q.a > 1 && (!g || q.a > g.a)) g = q; if (g && this.t > (this.rushT || 0)) { this.rushT = this.t + .45; this.emit('rush', g.p, Math.min(1, g.a / 6), { m: g.h.a, solid: 1 }); }
  },
  hazardSum(add) { const S = this.st; for (const q of S.gale || []) add(q.r); for (const k of ['rich', 'tox', 'blaze']) for (const v of S[k] || []) add(v); for (const d of this.crew) add(d.own.foul || 0); add(this.swaps || 0); }
});

// ---------- Oxygen, coolant, fuel ----------
// How often a run has each of them. Nothing says so: an oxygen line hisses and the breaker of its room has tripped; a coolant line blows white vapour
const RISK = { squall: { o2: .12, nh3: .1 }, storm: { o2: .4, nh3: .35 }, monster: { o2: .75, nh3: .7 } }, VOLS = [80, 45, 108, 90, 45], LIT = .4, GONE = 90, THIN = Space.THIN || .3, FIVE = () => [0, 0, 0, 0, 0];
class Leak extends Space.Job {
  constructor(sim, kind, place, m, x, t, gas) { super(sim, kind, place); this.m = m; this.gas = gas; this.p = V(x, -.05, t * 1.42); this.n = V(0, 0, -t); this.leak = true; this.hissT = 0; this.valve = this.spot('valve', 'Shut off', m, V(x + .6, -.05, t * 1.42), this.n, 2.2); }
  get done() { return !this.leak; } set done(v) {} // shut off is done: the station is not mended, and the rescue does not end well, with a line still leaking
  open() { return this.leak; }
  offers(d, add) { const q = this.valve; if (this.leak && q.room === d.z.room) add('job', q, q.label, q.p, q.n, q.take, { name: this.place }); } // what to do, and what it is done to
  did(q) { this.leak = false; this.s.emit('valve', q.p, 1, { m: this.m, solid: 1 }); }
  where() { return this.p; }
  step() { const s = this.s, S = s.st; if (!this.leak || !S[this.gas]) return; if (S.p[this.m] > .3) S[this.gas][this.m] = Math.min(1, S[this.gas][this.m] + DT / (this.gas === 'rich' ? 45 : 40)); if (s.t > this.hissT) { this.hissT = s.t + .8; s.emit('hiss', this.p, .7, { m: this.m, solid: 1 }); } }
  sum(add) { add(this.leak ? 1 : 0); }
}
// The oxygen line, and beside it a cable with its cover gone, which sparks whenever the room has power
class Oxy extends Leak {
  constructor(sim, m) { super(sim, 'oxygen', 'Oxygen line', m, m === HAB ? 23.2 : 11.2, 1, 'rich'); this.fray = V(m === HAB ? 20.4 : 8.2, .35, -1.4); this.sp = 1; }
  step() { super.step(); const s = this.s, S = s.st; if (S.feed(this.m) && (this.sp -= DT) < 0) { this.sp = .5 + s.rnd() * 2.2; s.emit('spark', this.fray, 1, { m: this.m, solid: 1 }); if (S.rich && S.rich[this.m] > LIT) s.flash(this.m, this.fray); } }
}
// Only in the station these were built for. Another place made of the same parts (Dead Air's hulk has its own rooms, air and airlock) keeps its own rules until it takes these on itself: there this.hazard is nothing, and every hook that asks for it does what it did before. The lives rule is the one thing that holds everywhere: it is the owner's for every mission, and asks nothing of the place
{ const run = SpaceSim.prototype.hazard; Object.defineProperty(SpaceSim.prototype, 'hazard', { configurable: true, get() { return this.st && Object.getPrototypeOf(this.st) === Station.prototype ? run : undefined; } /* the hulk is a Station by descent, so it is asked for by name */ }); }
{ const trouble = SpaceSim.prototype.trouble; SpaceSim.prototype.trouble = function (P) { trouble.call(this, P); if ((P.full || Space.RISKS) && this.hazard) this.perils(P); }; }
Object.assign(SpaceSim.prototype, {
  perils(P) {
    const S = this.st, r = Space.RISKS || RISK[this.weather] || {}, o2 = this.rnd() < r.o2, nh3 = this.rnd() < r.nh3;
    if (o2 && !(P.fire && P.fire.m === HAB)) { this.jobs.push(this.oxy = new Oxy(this, HAB)); if (!S.torn[1]) S.sw[1] = false; /* its breaker has tripped */ }
    if (nh3) this.jobs.push(this.cool = new Leak(this, 'coolant', 'Coolant line', LAB, 12, -1, 'tox'));
  },
  mid(m) { if (m === BOAT) return this.ship.P; const M = Space.MODS[m]; return M.ax === 'x' ? V((M.a + M.b) / 2, 0, M.t) : V(M.t, 0, (M.a + M.b) / 2); },
  lose(d) { if (d.state === 'lost') return; d.life = 0; d.state = 'lost'; if (d.z.by) this.loose(d.z.by, d); this.emit('lost', d.z.c, 1, { m: d.z.room }); },
  // Oxygen in the air and a spark: the whole room at once, and it goes on burning until its air is let out or there is nothing left to burn
  flash(m, p) {
    const S = this.st, k = S.rich[m]; this.emit('ablaze', p, 1, { m, solid: 1 }); S.blaze[m] = Math.max(S.blaze[m], 10 + 30 * k); S.rich[m] = k * .4;
    for (const d of this.people) if (!d.gone && !d.suit && d.z.room === m) this.lose(d); for (const d of this.crew) if (d.own.mode === 'on' && d.z.room === m) this.hurt(d, d.nohat ? 1 : .45, a1.copy(d.z.c).sub(p).setLength(1.6).clone());
  },
  gases() {
    const S = this.st, p = S.p, R = S.rich || (S.rich = FIVE()), X = S.tox || (S.tox = FIVE()), B = S.blaze || (S.blaze = FIVE()), sec = Math.floor(this.t) !== Math.floor(this.t - DT);
    for (const h of S.hatches) { if (h.k < .3 || h.a < 0 || h.b < 0) continue; const a = h.a, b = h.b, f = Math.min(1, DT * .5 * h.k), va = VOLS[a], vb = VOLS[b]; for (const G of [R, X]) { const d = (G[a] - G[b]) * f; G[a] -= d * vb / (va + vb); G[b] += d * va / (va + vb); } } // what is in one room is soon in the next, through an open hatch
    for (const m of ROOMS) {
      if (p[m] < .2) { R[m] = X[m] = 0; if (B[m] > 0) { B[m] = 0; this.emit('puffed', this.mid(m), 1, { m }); } continue; } // no air: nothing to breathe, and nothing to burn in
      if (!(this.oxy && this.oxy.leak && this.oxy.m === m)) R[m] = Math.max(0, R[m] - DT / 60); if (!(this.cool && this.cool.leak && this.cool.m === m)) X[m] = Math.max(0, X[m] - DT / 110);
      if (R[m] > LIT && !(B[m] > 0) && (this.jobs.some(j => j.kind === 'fire' && j.m === m && !j.done && j.big > 0) || this.crew.some(d => d.z.room === m && d.own.weld && d.own.weld.on > 0))) this.flash(m, this.mid(m));
      if (B[m] > 0) { B[m] = Math.max(0, B[m] - DT); S.stale[m] = Math.min(1, S.stale[m] + DT * .02); if (sec) { this.emit('burning', this.mid(m), 1, { m }); for (const d of this.crew) if (d.own.mode === 'on' && d.z.room === m) this.hurt(d, .1); } for (const d of this.people) if (!d.gone && !d.suit && d.z.room === m) this.lose(d); }
    }
    // people with nothing between them and the air. Those strapped into the ship feel what is in the cabin too, and the lack of it
    for (const d of this.people) { if (d.gone || d.suit || d.state === 'lost' || d.state === 'drift') continue; const m = d.z.room; if (m < 0) continue; const x = X[m], bad = x > .25 && !(d.hood > .01), sat = !!(d.strapped || d.buckle || d.z.afloat || d.state === 'safe');
      if (bad) { d.vac += DT * (.2 + .8 * x); /* was .4 + 1.6: in a room filling from the first second that was death at eighty seconds, and with the port hatch open at forty nobody could be there in time. Now about a hundred and five */ d.low = Math.min(1, d.low + DT * (1 / 7 + 1 / 22)); if (sec && !d.out) this.emit('choke', d.z.c, .7, { m, d }); if (d.low >= 1 && !d.out) { d.out = true; this.emit('faint', d.z.c, 1, { m }); } }
      if (sat) { if (p[m] < THIN && this.ship.gape) { /* only what leaving with the hatch open does to the cabin: thin air in a station the ship is still joined to leaves them be, as it always did */ d.vac += DT; d.low = Math.min(1, d.low + DT / 12); } else if (!bad) { d.vac = Math.max(0, d.vac - DT * .4); d.low = Math.max(0, d.low - DT / 7); } else { d.vac -= DT * .4; d.low -= DT / 7; } if (d.low >= 1 && !d.out) { d.out = true; this.emit('faint', d.z.c, 1, { m }); } if (d.vac >= GONE) this.lose(d); } }
    // what a suit has on it: it comes off in a vacuum, and in a room it comes off into the air
    for (const d of this.crew) { const o = d.own, m = d.z.room; if (o.mode === 'dead') continue; o.foul = o.foul || 0; if (m < 0 || p[m] < .2) o.foul = Math.max(0, o.foul - DT / 25); else { if (X[m] > .2 && X[m] > o.foul) o.foul = Math.min(1, o.foul + DT * X[m] / 20); else if (o.foul > 0) { X[m] = Math.min(1, X[m] + o.foul * DT * 1.8 / VOLS[m]); o.foul = Math.max(0, o.foul - DT / 150); } if (d.nohat && X[m] > .25 && o.mode === 'on') { o.wound += DT * X[m] / 45; if (sec) this.emit('choke', d.z.c, .7, { m, d }); if (o.wound >= 1) this.collapse(d); } } }
  },
  // The ship's thrusters, and whoever is outside in the way of them: off the rail, and fuel all over the suit
  plume() {
    const B = this.ship; if (B.held || !B.acc) return; a1.copy(B.acc).applyQuaternion(B.Q); const a = a1.length(); if (a < .12) return; a1.multiplyScalar(-1 / a);
    for (const d of this.dolls) { const z = d.z; if (d.gone || !d.own || z.room !== OUT || z.base || z.afloat || this.t < (d.plumeT || 0)) continue; /* the crew, who are out there on the rails by choice: somebody adrift whom the ship is closing on to catch is left to the ring, or no approach could ever end */ let l = 99; for (const e of Space.SHIP.engines) { B.at(e.p, a2); const x = z.c.x - a2.x, y = z.c.y - a2.y, w = z.c.z - a2.z, r = Math.sqrt(x * x + y * y + w * w); if (r < l && r >= .1 && (x * a1.x + y * a1.y + w * a1.z) / r >= .7) l = r; } if (l > 9) continue; /* nine metres behind whichever engine is nearest, not behind the middle of a ship twenty metres long */
      d.plumeT = this.t + 1.2; const k = Math.min(1, a / .6) * (1 - l / 9), v = V().copy(a1).multiplyScalar(3 * k); if (d.own) { this.hurt(d, .06 * k, v); d.own.foul = Math.min(1, (d.own.foul || 0) + .45 * k); } else { z.v.add(v); z.held = false; } this.emit('scorch', z.c, k, { m: OUT }); }
  },
  // Letting go of the station: with its hatch open the cabin empties and so does the Hub; and anybody aboard with a line still made fast out there stays out there
  parting() {
    const S = this.st, B = this.ship; if (B.held) { if (S.hatch) { this.portK = S.hatch.k; (this.portAt || (this.portAt = V())).copy(S.hatch.c); (this.portN || (this.portN = V())).copy(S.port.n); } if (!this.wasHeld) B.gape = S.agape = false; this.wasHeld = true; return; }
    if (this.wasHeld) { this.wasHeld = false; if (this.portK > .05) { B.gape = S.agape = true; S.gapeP = V().copy(this.portAt).addScaledVector(this.portN, 1.2); this.emit('rush', this.portAt, 1, { m: HUB, solid: 1 }); }
      for (const d of this.crew) if (d.own.mode !== 'dead' && (d.z.room === BOAT || d.own.spot >= 0) && (d.line || this.hooked(d))) { this.letAll(d); d.own.job = d.own.via = d.own.weld = null; this.put(d, a1.copy(this.portAt).addScaledVector(this.portN, 1.6).clone(), V().copy(this.portN).negate()); d.z.held = false; d.own.wound = Math.min(.95, d.own.wound + .2); this.emit('snap', d.z.c, 1, { m: OUT, solid: 1, d }); } }
    if (B.gape) { B.air = Math.max(0, B.air - DT / 3); S.p[BOAT] = B.air; if (B.inside && B.inside.p) B.inside.p[BOAT] = B.air; } if (S.agape) S.p[HUB] = Math.max(0, S.p[HUB] - DT * .3);
  },
  // Death is real. A player who has died takes the place of one of the crew the computer was playing, if there is one alive; with nobody left who can act, that is the end of it
  lives() {
    const C = this.crew; for (let k = 0; k < C.length; k++) { const d = C[k]; if (d.own.mode !== 'dead' || !d.human) continue; const j = C.findIndex(c => !c.human && c.own.mode === 'on'); if (j < 0) continue; const m = C[j]; C[k] = m; C[j] = d; m.human = true; d.human = false; this.swaps = (this.swaps || 0) + 1; this.emit('takeover', m.z.c, 1, { m: m.z.room, k, j }); }
    if (!this.over && this.begun !== false && C.length && C.every(d => d.own.mode === 'dead')) this.end('crew');
  }
});

// ---------- The AI ----------
// It can see whether the airlock's lamps are lit. In the dark it shuts the other door before it opens one, and where it cannot get at the other door it waits for whoever can
if (globalThis.SpaceMate) { const crank = SpaceMate.prototype.crank; SpaceMate.prototype.crank = function (h, want) { const S = this.s.st; if (want && this.s.hazard && S.manual && DOOR(h)) { const o = S.hatches.find(q => q !== h && DOOR(q)), t = this.s.t; if (h.id === 'outer' && this.d.z.room === OUT && S.p[LOCK] > .3 && h.k === 0) { const s = this.s, lie = s.people.some(p => p.state === 'in' && p.z.room === LOCK && !p.z.by) || s.crew.some(c => c.own.mode === 'down' && c.z.room === LOCK && !c.z.by); if (lie) { if (!(this.lockT > t - 1)) this.lock0 = t; this.lockT = t; if (t - this.lock0 < 90 && s.crew.some(c => c !== this.d && c.own.mode === 'on' && c.z.room >= 0)) return this.rest(); } } /* through the window of the outer door it sees somebody lying in an airlock that is still full: opened by hand, the air would throw them out past it. It waits for whoever is inside to take them through, a minute and a half at most: its own air is running too */ if (h.id === 'inner' && this.keepT > t) { if (o.k > .5) this.keepT = 0; else return this.rest(); } /* it shut this for its partner outside, and gives them the time to come in */ if (o.k > 0 || o.to) { const m = this.d.z.room; if (m !== LOCK && !o.sides.includes(m)) { if (!(this.waitT > t - 1)) this.wait0 = t; this.waitT = t; } if (m === LOCK && h.id === 'outer') this.outT = this.s.t + 60; return (m === LOCK || o.sides.includes(m)) && crank.call(this, o, 0) || this.rest(); } } return crank.call(this, h, want); }; }
// On its way out through a dark airlock it has just shut the inner door, and leaves it shut: with somebody lying in the airlock it opened it again for their air the moment it was shut, shut it again to go out, and so on until its partner outside ran out of air
if (globalThis.SpaceMate) { const tasks = SpaceMate.prototype.tasks; SpaceMate.prototype.tasks = function () { const L = tasks.call(this), s = this.s; if (s.hazard) { for (const q of L) if (q[0][0] === 'p') { const p = s.people[+q[0].slice(1)]; if (p && p.state === 'in' && (p.out || p.plight === 'hurt')) q[1] += HELP; } L.sort((a, b) => b[1] - a[1]); } /* somebody lying helpless comes before the power: with the battery low the solar wing ranked above them, and on the hardest setting two people lay in good air for three minutes while both of the crew mended, until the air was gone */ return s.hazard && s.st.manual && this.outT > s.t ? L.filter(q => q[0] !== 'openinner') : L; }; }
// Working a door by hand with somebody in tow, it can be pulled off the lever: it lets go and takes hold again, where before it held on to nothing for ever
if (globalThis.SpaceMate) { const use = SpaceMate.prototype.use; SpaceMate.prototype.use = function (ref, room, p, n) { if (!this.s.hazard) return use.call(this, ref, room, p, n); const j = this.d.own.job, s = this.s, S = s.st; /* a breaker that has tripped did so for a reason: it looks in the room first, where the way there is open to it, and gives the air time to clear if it shut something off in there */ if (s.panel && ref && ref.f === s.panel && S.sw[ref.i] === false && ref.i < 2) { const m = ref.i ? HAB : LAB, K = this.known || (this.known = {}), here = this.d.z.room === m && !K[m] ? K[m] = 1 : 0, w = S.route(this.d.z.room, m), clear = w.every((r, i) => { if (!i) return true; const h = S.between(w[i - 1], r); return !!h && (h.k > .9 || S.free(h)); }); if ((!K[m] || K[m] > 1e5) && clear && S.p[m] > .5) return this.to(m) || this.rest(); if (K[m] > 1 && K[m] < 1e5 && s.t < K[m] + 45) return this.rest(); } if (ref && ref.lev && j && j.ref === ref && j.late > .4 && this.towing() && this.d.z.room === room) { /* only with somebody in tow: with free hands a moment out of place at the lever is nothing, and letting go for it kept one of the crew at the port hatch for five minutes while everybody behind it died */ this.offT = this.t + 1.5; this.offH = ref; } if (this.offT > this.t && this.offH === ref && this.d.z.room === room && !(j && j.ref === ref && !(j.late > .4))) return { ...this.go(room, V(p.x + n.x * .85, p.y + n.y * .85, p.z + n.z * .85)), L: false, R: false, use: false }; /* hands off the rail, or the arm holds it short of the lever */ return use.call(this, ref, room, p, n); }; }
// What it can see and hear for itself: a line hissing or blowing in the room it is in, which it shuts; and what is on its own suit, which it goes outside to be rid of before it goes anywhere near the ship
// Told to get one person and with another, just as helpless, already in its hand (the gas lays several out side by side, and it takes hold of whoever is in reach): it brings the one it has. Before, it held on to that one and reached for the other for ever
if (globalThis.SpaceMate) { const obey = SpaceMate.prototype.obey; SpaceMate.prototype.obey = function (o) { const s = this.s; if (s.hazard && o && o.kind === 'get') { const m = this.towing(), k = m ? s.people.indexOf(m) : -1; if (k >= 0 && k !== o.who && (m.out || m.plight === 'hurt')) this.order = o = { ...o, who: k }; } return obey.call(this, o); }; }
if (globalThis.SpaceMate) { const plan = SpaceMate.prototype.plan, crank0 = SpaceMate.prototype.crank; SpaceMate.prototype.plan = function (s) { const d = s.crew[this.i]; if (s.hazard && d && d.own.mode === 'on' && d.own.spot < 0 && !s.over && s.begun !== false) { this.d = d; this.s = s; this.t = s.t; { const K = this.known || (this.known = {}), m = d.z.room; if (m >= 0) { const j = [s.oxy, s.cool].find(j => j && j.m === m); if (!K[m]) K[m] = 1; if (j && j.leak) K[m] = s.t + 1e6; else if (K[m] > 1e5) K[m] = s.t; /* it has just been shut */ } } { const S = s.st, w = S.manual && d.z.room !== OUT && !this.towing() && s.crew.find(c => c !== d && c.own.mode === 'on' && (c.human ? c.doorW > 10 : c.buddy && c.buddy.waitT > s.t - 1 && c.buddy.wait0 < s.t - 20)); /* a player at the outer door for ten seconds is waiting too: they cannot say so, but there is nothing else to stand there for */ /* its partner has stood outside a dark airlock for a while, unable to shut the inner door from there: it shuts it for them. Before, the one outside waited minutes while the one inside went to and fro through the open door */ if (w && S.hatches[0].k > 0 && S.hatches[1].k === 0) { this.keepT = s.t + 45; const r = crank0.call(this, S.hatches[0], 0); if (r) return r; } } { const S = s.st, w = S.manual && d.z.room !== OUT && !this.towing() && s.crew.some(c => c !== d && c.buddy && c.buddy.lockT > s.t - 1), p = w && s.people.find(p => p.state === 'in' && p.z.room === LOCK && !p.z.by); if (p && this.fetch) { const r = this.fetch(p); if (r) return r; } } /* its partner is at the outer door and will not open it on somebody lying in the airlock: it takes them through */ if (!this.towing() && !d.own.weld) { for (const j of [s.oxy, s.cool]) if (j && j.leak && j.m === d.z.room) { const q = j.valve; return this.use(q, q.room, q.p, q.n); } if (d.own.foul > (this.airing ? .05 : .3) && (this.airing || (this.aired || 0) < 2 && !s.st.tox.some(x => x > .2) && ![s.oxy, s.cool].some(j => j && j.leak && this.known && this.known[j.m] > 1e5))) { /* once whatever it came from is shut off and gone from the rooms, and not over and over: every trip through the airlock costs the station air */ if (!this.airing) this.aired = (this.aired || 0) + 1; this.airing = true; const w = d.z.room === OUT ? null : this.to(OUT); return w || this.rest(); } this.airing = false; { const O = s.oxy, S = s.st, i = O && (O.m === LAB ? 0 : 1); /* the tripped breaker goes back on once it has seen the room and given it time: the station is not whole without it */ if (O && s.panel && !S.dead && S.sw[i] === false && !S.torn[i] && !O.leak && !s.crew.some((c, k) => k < this.i && c.own.mode === 'on' && !c.human)) { const k = (this.known || {})[O.m], q = s.panel.l.find(q => q.i === i); if (q && (k === 1 || k > 1 && k < 1e5 && s.t > k + 45)) return this.use(q, q.room, q.p, q.n); } } } } return plan.call(this, s); }; }
void clamp; void LAB; void HAB; void Station;
})();
