// A partner who follows orders. With a person in the crew, the AI firefighter does what it is told and nothing more.
// It still looks after itself: it backs out of heat it cannot stand, and goes out for a new air bottle when it has to.
(function () {
const { F, Z1, RACK, SEATAT, PIPE, HYDRANT } = Fire, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), OUT = { x: -.5, y: 0, z: 9.4 }, TRUCK = { ladder: 1, spray: 1, wait: 1 }, LIFT = { ladder: 1, spray: 1, wait: 1, down: 1, mains: 1, follow: 1 };
Object.assign(Buddy.prototype, {
  // o: { kind, by: who gave it, at, who, port, hose, zone, want, then, back }
  tell(o) { this.order = o; this.way = null; this.n0 = 0; this.need = undefined; this.sure = this.without = this.barred = this.tight = this.lostT = 0; this.shift = false; this.reach = this.pick = this.room = null; },
  // Finished, or cannot: back to whatever it was doing before, and then to following
  done(note) { const o = this.order, b = o.back; if (note) this.note = { t: this.s.t, text: note }; this.tell(b ? { ...b, by: o.by } : { kind: 'follow', by: o.by }); },
  boss() { const s = this.s, l = s.crew, b = l[this.order.by]; if (b && b.own.mode !== 'dead') return b; return l.find(m => m.human && m.own.mode !== 'dead') || null; },
  obey() {
    const s = this.s, d = this.d, o = d.own, T = s.tower, p = d.f.c, home = s.inHouse(d), O = this.order || (this.tell({ kind: 'follow', by: s.crew.findIndex(m => m.human) }), this.order); this.eyes = false; this.water = !!(o.hose && o.hose.wet); this.n0++;
    if (d.role === 'truck') return this.operate(O);
    if (!o.load && O.crew === undefined) { const m = s.crew.find(m => m !== d && (m.own.mode === 'down' || m.trap) && !m.by && s.inHouse(m)); if (m) { this.note = { t: s.t, text: 'Coming' }; this.tell({ kind: 'person', crew: s.crew.indexOf(m), by: O.by, back: O.kind === 'follow' ? undefined : O }); return; } } /* one of their own is down or trapped: nobody has to ask */
    if (o.mode === 'seat') { if (TRUCK[O.kind]) return this.driver(); if ((O.crew !== undefined || !s.crew.some(m => m.g === s.lift)) && this.act) this.o.act = true; return; }
    const still = O.kind === 'wait' || O.kind === 'follow' || O.kind === 'ride'; if (still || !this.was || o.use || o.busy || o.mode !== 'on' || this.water || this.was.distanceTo(p) > .8) { this.was = (this.was || p.clone()).copy(p); this.wait = 0; } else if (++this.wait > 420) { this.wait = 0; this.way = null; this.jig = 50; this.jams = (this.jams || 0) + 1; if (this.jams > 2) { this.jams = 0; return this.done(this.n - (this.hotWay || -1e9) < 900 ? 'Too hot in there' : "Can't get there"); /* stood before fire it would not walk into: say so */ } }
    if (this.jig > 0) { this.jig--; this.o.y = Math.sin(this.n * .11) > 0 ? 1 : -1; this.o.x = .5; return; } this.o.low = !o.load && (o.smoke > .35 || o.hot > 130);
    if (d.g === s.lift) return this.perch(O); if (o.busy) return;
    if (this.n % 6 === 0 || !home) this.seen = home ? this.threat(12) : null; const t = this.seen, bad = t && (t.fire && t.fire.l < 6 || t.hot && t.hot.T > 330);
    if (!o.load && home && this.trapped > this.n && this.exit()) return; // cut off, and the platform is there
    if (home && !o.load && (o.heat > .6 || !this.water && o.heat > .3 && o.hot > 330 || this.cool && o.heat > .2)) { if (!this.cool && s.t > (this.hotT || 0)) { this.hotT = s.t + 20; this.note = { t: s.t, text: 'Too hot in there' }; } this.cool = true; if (this.water && t) this.fight(t); const back = T.storey(p.y - .5), core = T.cores[back]; this.go(core.T > 90 && back ? { x: -9.6, y: (back - 1) * F, z: .2 } : { x: -9.6, y: back * F, z: .4 }); return; } this.cool = false;
    if (!o.load && (o.air < .3 || this.swap && o.air < .95)) { if (!this.swap) this.note = { t: s.t, text: 'Low on air' }; this.swap = true; if (o.hose) { if (this.act) this.o.swap = true; return; } if (home) this.out1(); else if (this.street(RACK) < .7) this.press('rack'); return; } this.swap = false;
    if (o.load && (o.air < .25 || !['follow', 'wait', 'person'].includes(O.kind))) return this.carryOut(); // hands full: they come first
    if (this.force) { const { q, till } = this.force; if (q.locked && T.shut(q) && this.n < till && !o.hose && home && flat(q, d.f.hip) < 3 && T.storey(p.y - .5) === q.k) { this.upTo(q); return; } this.force = null; } /* hose down, axe out: see the door through before picking it up again */
    return this['do' + O.kind[0].toUpperCase() + O.kind.slice(1)](O, t, bad, home);
  },
  // ---------- Staying close ----------
  // Whoever it follows has a live nozzle: get in behind and take the weight of the line
  second(b) {
    const s = this.s, d = this.d, o = d.own, h = b.own.hose; if (o.rear) { if (o.rear.by !== b) { if (this.act) this.o.swap = true; return true; } const j = b.own.jet; this.face({ x: d.f.c.x + (h.psi > .05 ? j.x : b.f.fwd.x) * 3, z: d.f.c.z + (h.psi > .05 ? j.z : b.f.fwd.z) * 3 }); this.o.low = b.own.low > .5; return true; }
    if (o.hose || o.load || !h || !h.wet || h.mate || b.own.mode !== 'on' || !(h.psi > 0 || s.inHouse(b)) || flat(b.f.hip, d.f.hip) > 6 || Math.abs(b.f.hip.y - d.f.hip.y) > 1) return false; const f = b.face2 || b.f.fwd, at = { x: b.f.hip.x - f.x * 1.1, z: b.f.hip.z - f.z * 1.1 }; if (flat(at, d.f.hip) > .7) { if (s.tower.inside(at.x, at.z > 0 ? b.f.hip.y : 1, at.z) && !s.tower.blocked(at.x, b.f.hip.y, at.z)) { this.face(b.f.c); this.walk(at); this.press('backup'); return true; } this.face(b.f.c); this.press('backup'); return false; } this.o.x = this.o.y = 0; this.face(b.f.c); this.press('backup'); return true;
  },
  doFollow(O, t, bad, home) {
    { const b = this.boss(); if (b && this.second(b)) return; } if (this.guard(t, bad)) return; const s = this.s, d = this.d, p = d.f.hip, b = this.boss(); if (!b) return; const T = s.tower, up = b.own.mode === 'seat' || b.g === s.lift; let q = b.f.hip, n = flat(q, p); const inn = !up && s.inHouse(b);
    if (up) { q = { x: s.lift.base.x - 2.4, y: 0, z: s.lift.base.z - 1.2 }; n = flat(q, p); } const near = Math.abs(q.y - p.y) < 1.3 || up && !home;
    if (near && n < (this.close ? 2.7 : 1.9)) { this.close = true; if (n < 1 && !up && (b.pace || 0) > .3) { const v = b.f.v, k = (p.x - q.x) * v.z - (p.z - q.z) * v.x > 0 ? 1 : -1; this.walk({ x: p.x + v.z * k, z: p.z - v.x * k }, .7); } else if (!this.eyes) this.face(up ? s.lift.base : q); return; } // steps out of the way if walked into
    this.close = false; const h = d.own.hose; if (h && h.taut) this.tight = (this.tight || 0) + 1; else this.tight = Math.max(0, (this.tight || 0) - 2); if (this.tight > 50) { this.tight = 0; this.o.swap = true; return; } /* at the end of the hose, and the boss is further on: put it down and come */ if (inn) this.go({ x: q.x, y: T.storey(q.y - d.std + .4) * F, z: q.z }, 1.2); else if (home) this.go(OUT); else this.street(q);
  },
  doWait(O, t, bad, home) { if (this.guard(t, bad)) return; const p = this.d.f.hip; if (flat(O.at, p) > 1 || Math.abs(O.at.y - p.y) > 1.6) { if (!home && !this.s.tower.inside(O.at.x, 1, O.at.z)) this.street(O.at); else this.go({ x: O.at.x, y: this.s.tower.storey(O.at.y - .5) * F, z: O.at.z }, .8); } },
  // With a live hose in hand it keeps the fire off whoever it is with
  guard(t, bad) { return bad && this.water && this.fight(t) === true; },
  // ---------- Water ----------
  // Fetches a reel and couples it up. True while there is still something to do about it.
  wet(k, at) {
    const s = this.s, d = this.d, o = d.own, p = d.f.c, T = s.tower; if (o.hose && o.hose.kind === 'supply') { if (this.act) this.o.swap = true; return true; }
    if (this.shift && o.hose && o.hose.wet && o.hose.kind === 'pipe' && +o.hose.src.slice(4) !== k && !this.taken('pipe' + k)) { const j = +o.hose.src.slice(4), q = PIPE(j); this.go({ x: q.x - .3, y: j * F, z: q.z - .3 }, .45); this.pick = [k, k, at.x | 0]; if (Math.hypot(q.x - p.x, q.z - p.z) < 1.2 && T.storey(p.y - .5) === j) { this.face(q); this.press('uncouple'); } return true; } this.shift = false;
    if (this.water) { if (o.hose.taut) this.tight = (this.tight || 0) + 1; else this.tight = 0; if (this.tight > 50) { this.tight = 0; if (+o.hose.src.slice(4) !== k && o.hose.kind === 'pipe' && !this.taken('pipe' + k)) this.shift = true; else if (this.order.kind === 'search') { this.shun = { h: o.hose, till: this.n + 2700 }; this.o.swap = true; this.need = false; this.without = this.n + 1800; return true; } /* put it down and search on */ else { if (this.order.kind !== 'fire' || !this.nextFire(this.order, 9)) this.done('Hose too short'); return true; } } return false; }
    if (!o.hose) { const h = this.spool(k, at); if (h) { this.fetch(h); return true; } if (this.line()) { this.done('Pipe in use'); return true; } return false; } if (!this.hookUp(k, at)) this.done('Pipe in use'); return true;
  },
  // Is there fire on the way? Then water first
  safely(k, at, t, bad) {
    const T = this.s.tower, d = this.d, p = d.f.c; if (this.water) { if (bad && this.fight(t) === true) return true; return this.wet(k, at); } if (this.n < (this.without || 0)) return false;
    if (this.need === undefined || this.n % 60 === 0) { this.need = this.n < (this.sure || 0) || this.burns(at); } if (bad && !this.need) { this.need = true; this.sure = this.n + 1200; }
    if (!this.need) return false; if (this.wet(k, at)) return true; this.need = false; this.without = this.n + 1800; return false;
  },
  reachable(far) { if (far === 99 && !this.way) { if (++this.lostT > 120) { this.done(this.n - (this.hotWay || -1e9) < 900 ? 'Too hot in there' : "Can't get there"); /* held back by fire in the last quarter of a minute: that is the reason to give */ return false; } } else this.lostT = 0; return true; },
  // ---------- Jobs ----------
  // Fire they know of on a floor, room by room: what they have seen, what came over the radio, and what glows under a shut door
  blazes(k) {
    const M = this.mind, T = this.s.tower, n = new Map(); for (const z of T.zones) { if (z.k !== k) continue; let v = M.zb[z.id] > 2 ? M.zb[z.id] : 0, l = 0; for (const c of T.cellsOf(z)) if (M.b[c] > .1) l++; v = Math.max(v, l); if (!v && z.room && !(M.zt[z.id] > this.s.t - 20)) for (const q of z.ports) { const e = q.kind === 'door' && M.doors.get(q); if (e && e.shut && e.hot > 1) v = 3; } /* a glow under a shut door: it burns in the room behind it, not in the corridor they see it from, and not in a room they have just looked into */ if (v) n.set(z.id, v); } return n;
  },
  // The next room of it, the nearest first. tries: how much this one counts as tried by now. False if there is no other
  nextFire(O, tries = 1) {
    const T = this.s.tower, p = this.d.f.hip, z = T.zones[O.zone], n = O.tried || (O.tried = {}); n[z.id] = (n[z.id] || 0) + tries; let b = null, bs = 1e9; for (const [i] of this.blazes(z.k)) { if (i === z.id || (n[i] || 0) > 2) continue; const q = T.zones[i], w = this.route({ x: p.x, y: p.y - this.d.tall + .1, z: p.z }, { x: q.x, y: q.k * F, z: q.z }), s = w ? w.cost + (n[i] || 0) * 40 : 1e9; if (s < bs) { bs = s; b = i; } } if (b === null) return false;
    O.zone = b; O.since = this.n0; O.least = 1e9; this.at = this.way = null; this.calm = this.lostT = this.tight = 0; this.need = undefined; return true;
  },
  // The room they were sent to first, then whatever else they know to be burning on that floor: a corridor is no sooner out than the rooms along it light it again
  doFire(O, t, bad) {
    const T = this.s.tower, p = this.d.f.c, M = this.mind; let z = T.zones[O.zone]; if (!O.told) { O.told = 1; O.since = this.n0; M.zone(z, z.T, z.S, Math.max(3, z.burning), this.s.t - 1); }
    if (O.peek !== undefined) { const q = T.zones[O.peek]; this.tight = this.water && this.d.own.hose.taut ? (this.tight || 0) + 1 : 0; if (T.zoneAt(p.x, p.y, p.z) === q || ++O.peekN > 900 || this.tight > 50 || this.blazes(z.k).size) O.peek = undefined; else { this.room = q; if (bad && this.water && this.fight(t) === true) return; if (this.go({ x: q.x, y: q.k * F, z: q.z }, 1) === 99 && !this.way) O.peek = undefined; return; } } // a look back into a room they have done
    if (this.n0 % 10 === 1) { this.left = this.blazes(z.k).get(z.id) || 0; if (this.left < (O.least ?? 1e9)) { O.least = this.left; O.since = this.n0; } } /* still getting smaller: stay with it */ if (this.left > 2) this.calm = 0; else if ((this.calm = (this.calm || 0) + 1) > 90) { if ((!this.left || [...this.blazes(z.k)].some(([i, v]) => i !== z.id && v > 2 && !((O.tried || {})[i] > 2))) && this.nextFire(O, 0)) return; /* a square or two left here: on to a room that burns harder if there is one, and otherwise these are put out first. Two rooms with a little left in each had them walking from one to the other and reaching neither */ if (!this.left) { const l = O.looked || (O.looked = []), i = Object.keys(O.tried || {}).map(Number).find(i => T.zones[i].n && i !== z.id && !l.includes(i) && M.zt[i] < this.s.t - 12); if (i !== undefined) { l.push(i); O.peek = i; O.peekN = 0; this.way = null; return; } /* embers take again behind their back: look in once more before calling it out */ this.calm = 0; return this.done(Object.values(O.tried || {}).some(v => v > 2) ? "Can't get to the rest" : 'Fire out'); } } else if (!this.left) { if (this.water && t) this.fight(t); return; } if (this.n0 - O.since > 2700 && this.nextFire(O)) return; z = T.zones[O.zone]; this.room = z;
    if (this.n0 % 20 === 1 || !this.at) { let b = null, bs = 1e9; for (const c of T.cellsOf(z)) if (M.b[c] > .1) { const [x, y, zz] = T.centre(c), n = Math.hypot(x - p.x, zz - p.z); if (n < bs) { bs = n; b = { x, y, z: zz }; } } if (b) this.at = b; } const at = this.at || { x: z.x, y: z.k * F, z: z.z };
    if (!this.water && !this.d.own.hose && !this.line()) return this.done('No hose'); if (this.wet(z.k, at) || !this.water) return; const f = t && t.fire, here = t && t.zone === z || f && T.zones[T.zi[f.c]] === z; if (t && (f || t.hot) && (here || !f || f.l < 3 || f.l < 6 && this.inWay(f)) && this.fight(t) === true) return; const far = this.go(at, 2.4); if (far === 99 && !this.way && this.lostT > 119) { if (this.nextFire(O, 9)) return; } this.reachable(far);
  },
  doPerson(O, t, bad) {
    const s = this.s, d = this.d, o = d.own, T = s.tower, g = O.crew !== undefined ? s.crew[O.crew] : s.people[O.who]; if (o.load) { if (O.then === 'follow') { const by = O.by; this.tell({ kind: 'follow', by }); return; } this.tell({ kind: 'out', by: O.by, back: O.back }); return this.carryOut(); }
    if (!g || g.by || !(g.state === 'in' || g.state === 'out' || g.own && (g.own.mode === 'down' || g.trap))) return this.done(); if (g.shut && g.shut.kind === 'lift' || g.car || g.hop) { const q = T.ports.find(q => q.kind === 'lift' && q.k === T.car.k); this.lever(q); return; } const k = T.storey(g.f.c.y - .4), at = { x: g.f.hip.x, y: k * F, z: g.f.hip.z }; if (this.safely(k, at, t, bad)) return; if (O.then !== 'follow' && this.tell1(g)) return; if (g.sent && !s.limp(g) && (g.sent.tries || 0) < 3) return this.done('On their way out');
    if (g.f.c.distanceTo(d.f.c) < 1.55 && T.zoneAt(d.f.c.x, d.f.c.y, d.f.c.z) === T.zoneAt(g.f.c.x, g.f.c.y, g.f.c.z)) { this.o.x = this.o.y = 0; if (this.act) this.o.lift = true; return; } this.reachable(T.inside(at.x, at.y + .3, at.z) ? this.go(at, 1) : s.inHouse(d) ? this.go(OUT) : this.street(at));
  },
  doOut() { if (!this.d.own.load) this.done(); },
  carryOut() { const s = this.s, d = this.d; if (this.exit()) return; this.go(OUT); if (!s.inHouse(d) && d.f.c.z > Z1 + 1.9 && this.act) this.o.lift = true; },
  doDoor(O) { const T = this.s.tower, q = T.ports[O.port]; if (!q || q.burnt || T.shut(q) !== (O.want === 'open')) return this.done(); if (O.want === 'open') { const p = this.d.f.hip; if (T.storey(p.y - .5) === q.k && flat(q, p) < 2.6) this.upTo(q); else this.reachable(this.go(this.beside(q), .6)); return; } if (flat(q, this.d.f.hip) < 1.5 && T.storey(this.d.f.hip.y - .5) === q.k) { this.face(q); this.press('door'); } else this.reachable(this.go(this.beside(q), .6)); },
  // Our own side of a door
  beside(q) { const p = this.d.f.hip, b = this.boss(), a = q.wall.along === 'x', by = b && this.s.inHouse(b) && this.s.tower.storey(b.f.hip.y - .5) === q.k ? b.f.hip : p, side = Math.sign(a ? by.z - q.wall.at : by.x - q.wall.at) || 1; return a ? { x: q.c, y: q.k * F, z: q.wall.at + side * 1.1 } : { x: q.wall.at + side * 1.1, y: q.k * F, z: q.c }; },
  doHose(O) { const s = this.s, o = this.d.own, h = O.hose === undefined ? this.line() : s.hoses[O.hose]; if (o.hose && (O.hose === undefined || o.hose === h)) return this.done(); if (!h || h.by) return this.done('No hose'); if (o.hose) { if (this.act) this.o.swap = true; return; } this.fetch(h); },
  doPipe(O) { const s = this.s, o = this.d.own, p = this.d.f.c, q = PIPE(O.k), T = s.tower; if (this.water && o.hose.src === 'pipe' + O.k) return this.done(); if (this.taken('pipe' + O.k)) return this.done('Pipe in use'); if (!o.hose || o.hose.kind === 'supply') { const h = this.line(); if (o.hose) { if (this.act) this.o.swap = true; } else if (h) this.fetch(h); else this.done('No hose'); return; } if (this.water) { if (this.act) this.o.swap = true; return; } this.go({ x: q.x - .3, y: O.k * F, z: q.z - .3 }, .45); if (Math.hypot(q.x - p.x, q.z - p.z) < 1.2 && T.storey(p.y - .5) === O.k) { this.face(q); this.press('couple'); } },
  doTool(O, t, bad, home) { void home; if (!this.bring(O.want)) this.done(); },
  doLift(O) { const q = this.s.tower.ports[O.port]; if (!q || !this.lever(q)) this.done(); },
  doMains(O, t, bad, home) { if (this.s.mains) return this.done(); if (home) this.go(OUT); else this.water1(); },
  // Goes through the rooms one at a time. Anyone it comes across is carried out, and then it carries on where it left off.
  doSearch(O, t, bad) {
    const s = this.s, d = this.d, T = s.tower, p = d.f.c, here = T.zoneAt(p.x, p.y, p.z), left = O.zones; if (here && left.includes(here.id) || here && O.one === here.id) { const g = s.people.find(m => m.state === 'in' && !m.by && this.mind.who.has(m) && this.mind.who.get(m).how === 'seen' && T.zoneAt(m.f.c.x, m.f.c.y, m.f.c.z) === here && !(m.sent && !s.limp(m) && (m.sent.tries || 0) < 3) /* told already, and going */ && !(O.skip || []).includes(m.i)); if (!g && !this.over1(here) && !this.shy(here) && this.n - (O.in === here.id ? O.inT : (O.in = here.id, O.inT = this.n)) < 1500) { if (bad && this.water && this.fight(t) === true) return; if (this.sweep(here) !== null) return; } /* round the room, as far as it can see */ if (g) { this.tell({ kind: 'person', who: s.people.indexOf(g), then: 'out', by: O.by, back: O }); return; } O.zones = left.filter(i => i !== here.id); this.next = null; }
    if (!O.zones.length) return this.done(O.one !== undefined ? 'Room clear' : 'Floor clear'); if (this.next === null || this.next === undefined || !O.zones.includes(this.next)) { let b = null, bs = 1e9; for (const i of O.zones) { const z = T.zones[i], w = this.route({ x: p.x, y: d.f.hip.y - d.tall + .1, z: p.z }, { x: z.x, y: z.k * F, z: z.z }), n = w ? w.cost : 1e6; if (n < bs) { bs = n; b = i; } } if (b === null) return this.done("Can't get there"); this.next = b; this.way = null; this.need = undefined; }
    const z = T.zones[this.next], at = { x: z.x, y: z.k * F, z: z.z }; if (this.safely(z.k, at, t, bad)) return; const far = this.go(at, .8); if (far === 99 && !this.way && ++this.lostT > 120) { this.lostT = 0; O.zones = O.zones.filter(i => i !== z.id); this.next = null; }
  },
  // ---------- The ladder ----------
  doRide(O, t, bad, home) { const s = this.s, L = s.lift; if (home) return this.go(OUT); if (L.pos.y > 1.3) { if (flat(L.base, this.d.f.hip) > 5) this.street({ x: L.base.x - 2.4, z: L.base.z - 1.5 }); return; } this.street(L.pos); if (flat(L.pos, this.d.f.hip) < 2.2) this.press('platform'); },
  perch(O) { const o = this.d.own, L = this.s.lift, T = this.s.tower, b = this.boss(); this.entry = null; { const q = O.port !== undefined && T.ports[O.port], z = q && (q.za || q.zb); if (q && O.kind === 'ladder' && !o.load) { if (this.s.at('steer') && !o.steer) return this.done('You have the controls'); if (this.steerTo(q)) this.done(); return; } if (q && O.kind === 'spray' && !o.load) { if (!z.burning) { if (++this.calm > 120) { this.calm = 0; this.done('Fire out'); } return; } this.calm = 0; if (this.s.at('mon') && !o.mon) return this.done('You have the cannon'); return this.gunAt(z); } if (o.mon || o.steer) { if (this.act) this.o.swap = true; return; } } if (!o.load && O.kind === 'ride') return; if (O.kind === 'search') this.entry = T.zones[this.next ?? O.zones[0]]; else if (b && this.s.inHouse(b)) this.entry = T.zoneAt(b.f.c.x, b.f.c.y, b.f.c.z); if (!o.load && !this.entry && O.kind !== 'person') { if (L.pos.y < 2.1) this.press('down'); return; } this.riding(); },
  doLadder(O, t, bad, home) { if (home) return this.go(OUT); const s = this.s, o = this.d.own; if (s.seat && s.seat !== this.d) return this.done('Truck taken'); if (o.hose) { if (this.act) this.o.swap = true; return; } if (this.street(SEATAT) < .9) this.press('seat'); },
  doSpray(O, t, bad, home) { if (!this.s.mains && this.s.tank < .3 && !home) return this.water1(); this.doLadder(O, t, bad, home); },
  // The operator of the ladder truck. It stays with the truck: the seat at the turntable, and the hydrant when the tank wants filling. It does what it is told with the
  // platform and the cannon, whatever is burning there, and when it is told nothing it uses its own head (job(), in ai.js). An order for somebody on foot it cannot do: it says so
  operate(O) {
    const s = this.s, d = this.d, o = d.own; this.op = true; if (!LIFT[O.kind]) { this.note = { t: s.t, text: "I'm staying with the truck" }; this.tell({ kind: 'follow', by: O.by }); return; }
    if (O.kind === 'mains') { if (s.mains) { this.note = { t: s.t, text: 'Hydrant is on' }; this.tell({ kind: 'follow', by: O.by }); } else if (o.mode === 'seat') { if (this.act) this.o.act = true; return; } }
    if (O !== this.heardO) { this.heardO = O; const q = O.port !== undefined && s.tower.ports[O.port], fl = q ? ', floor ' + (q.k + 1) : ''; const text = { ladder: 'Platform to that window' + fl, spray: 'Water on it' + fl, wait: 'Holding it there', down: 'Bringing it down', mains: 'Going for the hydrant' }[O.kind]; if (text) this.note = { t: s.t, text }; }
    if (o.mode !== 'seat' && o.mode === 'on' && s.inHouse(d) && d.g !== s.lift) return this.go(OUT); return this.driver();
  },
  // What the truck does while it is told what to do
  duty() {
    if (this.op) { const k = this.order.kind; if (k === 'follow' || k === 'mains') return this.job(); if (k === 'wait') return { hold: true }; if (k === 'down') return {}; }
    const O = this.order, s = this.s, T = s.tower, q = O.port !== undefined && T.ports[O.port]; if (O.kind === 'wait' || !q) return {}; if (O.kind === 'ladder') return { q }; const z = q.za || q.zb; if (!z || !z.burning) { if (++this.calm > 120) { this.calm = 0; this.note = { t: s.t, text: 'Fire out' }; this.order = { kind: 'ladder', port: O.port, by: O.by }; } return { q, up: .4 }; } this.calm = 0;
    if (s.tank < .05 && !s.mains) this.note = { t: s.t, text: 'Tank empty' }; return { q, up: .4, fire: z, high: z.T > 350 };
  }
});
})();
