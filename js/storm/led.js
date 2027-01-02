// A pilot or swimmer who follows orders. With a person in the crew, the AI goes where it is sent and otherwise stays with them.
(function () {
const { Sim, HOIST, NOZZLE, LMIN, OUT, clamp } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Someone in particular, seen the way target() sees the nearest
const aimed = (s, d) => { const p = s.swimmer.f.c, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), x = d.f.c.x - p.x, z = d.f.c.z - p.z; return { d, dist: d.f.c.distanceTo(p), reach: d.state === 'hull' ? 2.9 : 2.1, right: x * c - z * n, ahead: -(x * n + z * c) }; };
const goal = Sim.prototype.rigGoal; Sim.prototype.rigGoal = function () { const L = this.swimmer.own.led; if (!L) return goal.call(this); if (L.only) return OUT[L.only.state] ? aimed(this, L.only) : null; return L.idle ? null : goal.call(this); };
Object.assign(Mate.prototype, {
  // o: { kind, by: the swimmer who gave it, at, who, winch }
  tell(o) { if (o.kind === 'winch') { this.bid = true; if (!this.order) this.order = { kind: 'over' }; this.reelTo = o.way; this.rise = false; return; } if (o.kind === 'line') { this.wantLine = true; return; } if (o.kind === 'flare') { this.wantFlare = 1; return; } if (o.kind !== 'hold') this.go = true; /* off the ground, if it is parked */ this.order = o; this.bid = true; o.end = o.kind === 'base' || o.kind === 'there' || o.kind === 'raft' || o.kind === 'jet'; this.reelTo = 0; this.post = null; this.keepAt = null; this.dud = 0; this.wait = 0; this.nothing = 0; if (o.kind === 'base') this.ferry = true; else if (this.led) this.ferry = false; },
  done(s, note, o) { if (note) this.note = { t: s.t, text: note }; this.tell({ by: this.order.by, ...o }); if (!this.order.end) { this.bid = false; this.bidT = -99; } /* done as told: nothing stands now */ },
  who(s) { const O = this.order; return O && O.who !== undefined ? O.crew ? s.swimmers[O.who] : s.people[O.who] : null; },
  // Whoever is next, as far as this one is concerned
  aimAt(s) { const L = s.swimmer.own.led; if (this.led && this.flies) return null; if (!L) return s.target(); if (L.only) return OUT[L.only.state] ? aimed(s, L.only) : null; return L.idle ? null : s.target(); },
  // ---------- The pilot ----------
  // Stays over the swimmer, goes where it is sent, holds still, drops people off or puts water on a fire. go, height and travel are the flying itself.
  flyLed(s, o, f) {
    const h = s.heli, sw = s.swimmer, O = this.order || (this.order = { kind: 'over' }), R = s.rig, b = s.base, busy = s.carry || s.hung;
    // A full cabin is no use to anyone: it goes to drop them off without being told, taking along anyone already safe in a strop on the hook, and comes straight back
    if (s.aboard < s.cap) this.saidFull = false; const full = s.aboard >= s.cap && !this.saidFull; /* said once for each load, and it starts for home: an order after that to stay and take more is obeyed */ const held = this.handsFull(s); /* somebody held and not made safe: it says nothing and goes nowhere until they are */ if (b && O.kind !== 'base' && s.aboard > 0 && !s.carry && !held && !s.people.some(d => d.state === 'boarding') && (full || !s.outside && !s.loose)) { if (full) this.saidFull = true; this.done(s, full ? 'Cabin full' : 'Taking them in', { kind: 'base' }); return this.flyLed(s, o, f); } /* and once the last one is aboard and the crew are in, there is nothing left to wait for */
    if (O.kind === 'base') {
      if (!b) { this.ferry = false; this.done(s, 'Nowhere to land', { kind: 'over' }); return o; } const p = b.world(0, 0, b.pad, V()), far = flat(h.pos, p), gap = h.pos.y - p.y; if (s.carry || held || s.hung && s.aboard < s.cap) { this.hang(s, o, f); return o; } /* with room, whoever is on the hook comes in first; a swimmer on it is never dragged off */
      if (s.onPad && !s.aboard && !s.people.some(d => d.state === 'leaving') && s.fuel > s.fuelMax * .97 && !(R && s.tank < .97)) { this.done(s, 'Ready', s.loose ? { kind: 'over' } : { kind: 'hold', up: true }); return o; }
      if (far < 4 || gap < 11 && far < 7) { f.go(p.x, p.z, 0, .3); o.up = clamp((this.padGap(s) - gap) * .22 + ((b.v ? b.v.y : 0) - h.v.y) * .06, -.5, 1); } else f.travel(p, p.y + (far < 45 ? 13 : 18)); return o;
    }
    if (b && h.pos.y - b.pos.y < 11 && flat(h.pos, b.pos) < 30) { o.up = 1; this.keepAt = null; return o; } // straight up off the pad first
    if (O.kind === 'jet') return this.douse(s, o, f);
    if (O.kind === 'raft') { // over whoever asked for it, and out it goes
      if (s.noRaft) { this.done(s, 'No raft aboard', { kind: s.loose ? 'over' : 'hold' }); return this.hang(s, o, f); } const m = s.swimmers[O.by] || sw;
      if (busy) { if (s.canRaft()) { o.raft = true; this.done(s, 'Raft away', { kind: s.loose ? 'over' : 'hold' }); } return this.hang(s, o, f); } /* someone on the cable: it goes out here or not at all */
      let p = s.loose && m.mode !== 'dead' && m.wet > .2 ? m.f.c : null, pn = 1e9; if (!p) for (const d of s.people) if (d.state === 'water') { const n = flat(d.f.c, h.pos); if (n < pn) { pn = n; p = d.f.c; } } if (!p) { let v = null, vn = 1e9; for (const q of s.decks) if (!q.gone && !q.raft && q !== b && q.width && q.pos) { const n = flat(q.pos, h.pos); if (n < vn) { vn = n; v = q; } } if (v) { const l = v.local(h.pos, V()); p = v.world((l.x < 0 ? -1 : 1) * (v.width(0) + 12), 0, 0, V()); } } /* nobody swimming: off the beam of the nearest wreck, ready for them */ if (!p) { this.done(s, 'Nowhere to drop it', { kind: s.loose ? 'over' : 'hold' }); return this.hang(s, o, f); }
      const near = this.over(s, o, f, p, null, false, true); if (near < 9 && Math.hypot(h.v.x, h.v.z) < 3 && s.canRaft()) { o.raft = true; this.done(s, 'Raft away', { kind: s.loose ? 'over' : 'hold' }); } return o;
    }
    if (O.kind === 'there') {
      const d = this.who(s); if (d && !(d.own ? d.mode === 'free' || d.mode === 'off' : OUT[d.state])) { this.done(s, '', { kind: s.loose ? 'over' : 'hold' }); return this.hang(s, o, f); }
      if (!s.loose && !this.indoors(s, sw) && sw.mode !== 'gun' && busy) return this.hang(s, o, f); const p = d ? d.f.c : V(O.at.x, O.at.y, O.at.z), v = d ? d.g : s.decks.find(v => !v.gone && !v.raft && v.open && s.holds2(v, p)) || null;
      const near = this.over(s, o, f, p, v, s.seated(sw) && v && v.helipad, sw.mode === 'off' && !sw.g); if (near < 8 && O.end) { O.end = false; this.bid = true; } /* there: from here it is an order like any other, and lapses in its time */ if (s.loose && near < 8 && flat(sw.f.c, p) < 16) this.done(s, '', { kind: 'over' }); return o; // there, and so is the swimmer: stay with them
    }
    if (O.kind === 'over' && s.loose && !s.hung && sw.mode !== 'dead') { this.keepAt = null; this.over(s, o, f, sw.f.c, sw.g, false, true); return o; }
    return this.hang(s, o, f);
  },
  // Holds this very spot
  // With nothing to do and no order to stay, it goes and has a look where somebody is pointing
  hang(s, o, f) { const O = this.order; if (O && (O.idle || O.kind === 'over') && !s.loose && !s.carry && !s.hung) { const q = s.pings && s.pings.reduce((a, b) => b && b.on !== -1 && (!a || b.t > a.t) ? b : a, null); if (q) this.heed = q.p.clone(); if (s.laser) this.heed = s.laser.clone(); /* the pointer says where, better than any word */ } else this.heed = null; if (this.heed) { if (f.travel(this.heed, s.heli.pos.y, HOIST.x) > 9) { this.keepAt = null; return o; } this.heed = null; this.keepAt = null; }
    const h = s.heli, k = this.keepAt || (this.keepAt = h.pos.clone()); if (flat(k, h.pos) > 25) k.copy(h.pos); f.height(s.warn ? Math.max(k.y, h.pos.y + 5) : k.y); f.go(k.x, k.z, 0, .22); if (s.hold && flat(k, h.pos) < 1.2) o.x = o.y = 0; return o; },
  // Puts the hook over a point. v: what the point is on. Returns how far there is to go.
  over(s, o, f, p, v, land, steer) {
    this.keepAt = null; const h = s.heli, R = s.rig; let at = p, y;
    if (R) { if (land) { const q = v.world(-1.5, 0, 0, V()), n = flat(h.pos, q); if (n < 4) { f.go(q.x, q.z, 0, .3); o.up = clamp((3.5 - (h.pos.y - q.y)) * .3 - h.v.y * .06, -.45, 1); } else f.travel(q, q.y + 9); return n; } if (v && v.rig) at = R.spot(p, v) || p; else if (R.under(p, 7)) at = R.open(p); const t = R.top(at, 8); y = v && v.rig ? Math.max(t + 8, at.y + 9) : Math.max(f.base, t ? t + 7 : 0); }
    else { if (v && v.open) at = Mate.meet(v, p); y = f.want; const T = s.tanker; if (T && !T.gone && flat(at, T.pos) < T.half + 6) y = Math.max(y, T.top(at) + 11); }
    let x = at.x, z = at.z; if (steer) { const k = s.hook, d = this.drift || (this.drift = V()), low = s.L > 7 && Math.abs(k.y - at.y) < 9; d.x += ((low ? k.x - s.hoistNow.x : 0) - d.x) * .03; d.z += ((low ? k.z - s.hoistNow.z : 0) - d.z) * .03; const l = Math.hypot(d.x, d.z), m = l > 8 ? 8 / l : 1; x -= d.x * m; z -= d.z * m; }
    const n = f.travel(V(x, 0, z), y, HOIST.x); if (n < 1.1 && s.hold) o.x = o.y = 0; return n;
  },
  // Water on one fire until it is out, or the tank is
  douse(s, o, f) {
    const R = s.rig, h = s.heli, O = this.order; if (!R) { this.done(s, '', { kind: 'over' }); return o; } if (s.carry || s.hung) return this.hang(s, o, f); if (s.tank < .03) { this.done(s, 'Out of water', { kind: s.loose ? 'over' : 'hold' }); return o; }
    if (!this.hot || s.t - this.hot.t > .5) { const at = V(O.at.x, O.at.y, O.at.z); let b = null, bn = 9; for (const a of R.fire) { if (a.m.gone || a.m.f[a.c] < .14) continue; const n = a.w.distanceTo(at); if (n < bn && !(this.shy || []).includes(a)) { bn = n; b = a; } } this.hot = { t: s.t, a: b, w: b && b.m.world(...b.m.mid(b.c, V()).toArray(), V()) }; } const w = this.hot.w;
    if (!w) { if (++this.nothing > 60) { const none = this.dry && !this.wet; this.shy = null; this.dry = 0; this.wet = false; this.done(s, none ? "Can't reach it" : 'Fire out', { kind: s.loose ? 'over' : 'hold' }); } return this.hang(s, o, f); } this.nothing = 0;
    if (!this.post || this.post.w.distanceTo(w) > 6) this.post = { w: w.clone(), at: this.vantage(s, w) }; const at = this.post.at; if (!at) { (this.shy || (this.shy = [])).push(this.hot.a); this.hot = this.post = null; this.dry = (this.dry || 0) + 1; return this.hang(s, o, f); }
    this.keepAt = null; const d = f.travel(at, at.y), nz = h.point(NOZZLE, V()), tip = V(w.x, w.y + .6, w.z); if (d < 9 && nz.distanceTo(tip) < 54 && R.sees(nz, tip)) { o.jet = { on: true, at: tip }; this.dud = 0; this.wet = true; } else if (d < 4 && ++this.dud > 240) { (this.shy || (this.shy = [])).push(this.hot.a); this.hot = this.post = null; this.dud = 0; } if (d < 9) this.nose = { x: w.x - h.pos.x, z: w.z - h.pos.z, d: 14 }; return o;
  },
  // The winch follows the swimmer: down when they climb out, up when they have someone or ask to come up, and the hook waits near them when they are off it
  reelLed(s) {
    const sw = s.swimmer, h = s.heli, hp = s.hoistNow, R = s.rig; if (['sill', 'gun', 'in', 'out'].includes(sw.mode)) { this.rise = false; this.reelTo = 0; return 0; } const w = this.reelTo; if (w) { if (w < 0 ? s.L < LMIN + .4 || !s.lead && !s.hung && s.L < s.C.home + 1 : s.L > 50) this.reelTo = 0; return w; } if (this.skidWait(s, sw)) { this.rise = false; return 0; }
    if (this.indoors(s, sw)) { this.rise = false; const k = this.order && this.order.kind; if (k === 'back' || k === 'base') return 0; if (k === 'down' || sw.own.led && sw.own.led.told === 'down') return Math.hypot(h.v.x, h.v.z) < 3.5 && !s.inbound ? 1 : 0; return R ? this.rigReel(s) : this.doorReel(s, sw); }
    if (s.loose) { this.rise = false; if (s.hung) return -1; const at = R ? sw.g && sw.g.rig ? R.spot(sw.f.hip, sw.g) || sw.f.c : sw.f.c : sw.g && sw.g.open ? Mate.meet(sw.g, sw.f.c) : sw.f.c; if (flat(hp, at) > 12 || this.order && this.order.kind === 'base') return s.L > 6 ? -1 : 0; if (R && sw.g && sw.g.rig && s.hook.y < sw.f.hip.y - 1.1 && s.L > 4) return -1; const k = s.L - Math.hypot(hp.x - at.x, hp.y - at.y - (R ? .9 : 0), hp.z - at.z); return k > 2.4 ? -1 : k < .55 ? 1 : 0; }
    if (s.wantUp) this.rise = true; if (this.fitting(s)) return 0; if (s.carry || this.rise || sw.own.rise) return -1; const run = s.L - Math.hypot(hp.x - sw.f.hip.x, hp.y - sw.f.hip.y, hp.z - sw.f.hip.z), t = this.order && this.order.kind === 'there' ? this.who(s) : null, v = t && t.state === 'deck' && t.g; if (!R && !sw.g && v && v.open && Mate.meet(v, t.f.hip).y - 1.3 > sw.f.hip.y) return -1; /* came down beside the ship: back up and over the rail */ if (sw.g) return run > 9 ? -1 : run > 4 ? 0 : 1; if (sw.wet > .35) return run > 7 ? -1 : run > 3 ? 0 : 1; /* no great loops of slack */ const wh = s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h; return s.L < h.pos.y - wh + 3 ? 1 : 0;
  },
  // ---------- The winch button ----------
  // A person in the pilot's seat needs no order to send them down: paying out the winch does it. Out of the door, on to the step, and down as the cable goes. Whoever is near where they land is their work: they
  // unhook, put a strop on one, hook them on and have the next one ready while the pilot lifts the first, and come up themselves with the last
  calledOut(s, sw) {
    if (!this.call || sw.mode !== 'sill' || s.loose || s.parked || s.onPad || s.above < 4 || s.lead && s.lead !== sw) return false; if (!s.lead && s.swimmers.find(d => d.mode === 'sill') !== sw) return false;
    this.tell({ kind: 'work', by: s.flyer ? s.flyer.n : 0 }); this.last = this.mark = null; return true;
  },
  // Who there is to see to round here: on the same deck, or in the water within a short swim
  workNear(s, sw) { const v = sw.g, wet = sw.wet > .2 && !v, c = sw.f.c; return s.people.filter(d => OUT[d.state] && !d.snag && (v && !v.raft ? d.state === 'deck' && d.ves === v && Math.abs(d.f.c.y - c.y) < 3.4 && flat(d.f.c, c) < 26 : wet && (d.state === 'water' || d.state === 'hull') && flat(d.f.c, c) < 15)).sort((a, b) => a.f.c.distanceTo(c) - b.f.c.distanceTo(c)); },
  workLed(s, o, act) {
    const sw = s.swimmer, own = sw.own, g0 = own.led, O = this.order, say = text => { if (!(this.note && this.note.text === text && s.t - this.note.t < 4)) this.note = { t: s.t, text }; }, to = (p, stop = 0, top = 3.4) => { const x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), k = clamp((l - stop) * 1.5 / top, 0, 1); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return l; };
    if (s.hung !== this.sent) { this.sent = s.hung; if (s.hung && s.loose && !s.hung.own) say('Take them up'); }
    if (sw.mode === 'sill') { this.n++; if (O.went) { this.done(s, '', { kind: 'back' }); return o; } if (++this.wait > 8 && s.grip > .3) { o.grab = true; this.wait = 0; } return o; }
    if (sw.mode === 'skid') { this.n++; if (own.skidUp && act && s.canClimb) o.grab = true; return o; } // out there until the cable goes, and in again when they have come up
    if (sw.mode === 'in' || sw.mode === 'out') return o; O.went = true; const l = this.workNear(s, sw), v = sw.g, wet = sw.wet > .2 && !v, rough = s.wx.swim > 1.3;
    if (sw.mode === 'off') {
      if (s.carry) { if (s.latched && this.last !== 'said') { this.last = 'said'; say('Bring us up'); } g0.only = s.carry; g0.idle = false; return null; } // somebody in hand: clipped on, and up
      this.n++; const d = this.last && this.last !== 'said' && OUT[this.last.state] ? this.last : null; if (d) { to(d.f.c, 1.05, v ? 5 : 3.4); if (this.gentle(s, d, 1.95)) o.hold = !s.spent; if (d.f.c.distanceTo(sw.f.c) > 6) this.last = null; return o; } if (this.last !== 'said') this.last = null;
      if (!l.length) { if (s.L < LMIN + 2 && act && s.canClimb && (!this.indoors(s, sw) || this.noRoom(s) || !this.aimAt(s) || s.basketFor)) o.grab = true; return o; } // nobody here: on their feet and still on the hook, ready to be moved on
      if (v ? !v.keel && this.worth(s, v, 8, l) : wet && l.length > 1 && !rough && s.grip > .55) { if (act) o.clip = true; return o; } g0.only = l[0]; g0.idle = false; this.n--; return null; // one in the water, or a sea nobody lets go of a rope in: straight to them, still on the hook
    }
    if (!s.loose) return o; const gap = s.hookGap(), mine = s.tow && !s.tow.own ? s.tow : null, rest = l.filter(d => d !== mine), hk = s.hook; if (own.fade !== null) return null;
    if (this.last && this.last !== 'said') { this.n++; if (!OUT[this.last.state] || s.hung) this.last = null; else { if (gap > 1.3) to(hk, .5, v ? 5 : 3.4); if (act && gap < 2.5) o.clip = true; if (gap > 7) this.last = null; return o; } } // the last one stands ready: on to the hook, and then they take them by the harness
    if (!(this.mark && OUT[this.mark.state] && l.includes(this.mark))) this.mark = l[0] || null; const d = mine || this.mark; if (!d) { g0.idle = true; return null; } // all seen to: back to the hook
    if (mine && !rest.length && !s.hung && gap < 3.2 /* they fit the strop up to 2.7 m from the hook, and at 2.6 it was luck whether the last one went up alone */ && (mine.strop >= 1 || s.stropFor(mine, sw) === null) && s.aboard < s.cap) { this.last = mine; this.n++; return o; } // nobody after this one
    if (!wet) { g0.only = d; g0.idle = false; return null; }
    // Swimming, off the hook: to the nearest, strop on, over to the hook and on it, then the next
    this.n++; if (s.grip < .3) { o.hold = false; if (gap > 1.3) to(hk); if (act && gap < 2.5 && !s.hung) o.clip = true; return o; } if (!mine) { to(d.f.c, 1.15); if (this.gentle(s, d, 1.9)) o.hold = !s.spent; return o; }
    o.hold = true; if (mine.strop < 1 && (mine.strop > 0 || s.stropFor(mine, sw) !== null)) { o.clipHold = true; return o; } if (gap > 1.6) to(hk, .8); if (gap < 2.4 && !s.hung && s.aboard < s.cap) { o.clipHold = true; if (act) o.clip = true; } return o;
  },
  // ---------- The swimmer ----------
  // Works out what this order lets the swimmer do, then the ordinary swimmer does it
  swimLed(s) {
    const sw = s.swimmer, own = sw.own, O = this.order || (this.order = { kind: 'gather' }) /* told nothing, they collect everyone, whoever is nearest first */, o = { x: 0, y: 0, grab: false, clip: false, hold: false }, act = (this.n + 1) % 24 === 0, d = this.who(s), g0 = own.led || (own.led = {}); g0.only = null; g0.idle = true; g0.told = O.kind; /* whoever is at the winch hears it too */
    if (this.wantFlare) { if (++this.wantFlare > 200) this.wantFlare = 0; if (s.loose || sw.mode === 'off') { this.wantFlare = 0; o.flare = true; this.n++; return o; } }
    if (O.kind === 'work' || this.calledOut(s, sw)) return this.workLed(s, o, act);
    if (O.kind === 'get') { if (d && s.rig && d.state === 'hull' && d.wait === 'dangle') { this.done(s, 'Out of reach', { kind: s.loose ? 'gather' : 'back' }); return o; } /* hanging off the side of a deck: nobody on foot gets to them */ if (!d || !(OUT[d.state] || ['carried', 'held', 'hung', 'boarding'].includes(d.state) || s.tow === d)) { this.done(s, d && d.state === 'aboard' ? '' : d && d.state === 'lost' ? 'Lost them' : '', { kind: s.loose ? 'gather' : 'back' }); return o; } g0.only = d; g0.idle = false; return null; }
    if (O.kind === 'toraft') { // takes whoever is nearest to the raft and lets go of them beside it. In the water they swim them over; on the hook the pilot carries them both there
      const full = r => s.people.filter(p => p.state === 'raft' && p.raft === r).length >= 6, to = p => { const x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), k = Math.min(1, l * .7); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return l; };
      let r = null, rn = 1e9; for (const q of s.rafts) if (!(q.puff < 1) && !q.gone && !full(q)) { const n = q.pos.distanceTo(sw.f.c); if (n < rn) { rn = n; r = q; } } if (!r) { this.done(s, 'No room in a raft', { kind: s.loose ? 'gather' : 'back' }); return o; }
      const c = s.carry && !s.carry.own ? s.carry : s.tow && !s.tow.own ? s.tow : null, wet = s.loose && sw.wet > .3; g0.idle = false; this.n++;
      if (c) { if (c.f.c.distanceTo(r.pos) < 2.9) return o; /* alongside: open the hands */ o.hold = true; if (wet) to(r.pos); return o; }
      let b = null, bn = 1e9; for (const d of s.people) if (d.state === 'water') { const n = d.f.c.distanceTo(wet ? sw.f.c : r.pos); if (n < bn) { bn = n; b = d; } } /* from the helicopter, whoever is nearest the raft; swimming, whoever is nearest */ if (!b) { this.done(s, 'Nobody in the water', { kind: s.loose ? 'gather' : 'back' }); return o; }
      if (wet) { if (to(b.f.c) < 2.2) o.hold = true; return o; } this.n--; g0.only = b; return null;
    }
    if (O.kind === 'gather') { const l = s.people.filter(d => OUT[d.state]); g0.idle = !l.length; if (!l.length && !s.carry && !s.hung && !s.tow) this.done(s, 'Nobody left here', { kind: 'back' }); return null; }
    if (O.kind === 'down' || O.kind === 'stay') {
      const v = Math.hypot(s.heli.v.x, s.heli.v.z); if (sw.mode === 'sill') { if (O.kind === 'down' && v < 3.5 && s.above < (s.rig ? 58 : 40) && s.grip > .6) { if (++this.wait > 20) { o.grab = true; this.wait = 0; } } this.n++; return o; } if (sw.mode === 'off') { this.n++; if (s.carry) return null; if (sw.g && !sw.g.raft && !sw.g.keel && sw.g !== s.base) { if (act) o.clip = true; } else if (O.kind === 'down' && (sw.wet > .4 || sw.g)) this.done(s, '', { kind: 'stay' }); /* in the sea they stay on the hook, and so they do on an upturned hull or a raft: they are down */ return o; }
      if (s.loose) { if (s.tow || s.rig && own.hot > .12) return null; this.n++; const w = sw.g, l = w && w.water && w.local(sw.f.hip, V()); if (l && w.water.coming(l)) o.handL = o.handR = true; if (sw.wet > .3 && act && own.ring && !own.float) o.float = true; if (O.kind === 'down') this.done(s, '', { kind: 'stay' }); return o; }
      return o;
    }
    if (sw.mode === 'skid') { this.n++; if (act && s.canClimb) o.grab = true; return o; } /* on the skid: in through the door */
    if (sw.mode === 'off' && !s.carry && !s.tow) { this.n++; o.up = true; if (act && s.canClimb) o.grab = true; return o; } // on the hook: asks to come up
    return null; // back: with nobody to get, the ordinary swimmer goes to the hook, clips on and climbs in
  }
});
{ // the hook has caught: let out wire, stay over it, and it comes free. With the wire cut there is only one place to go
  const fly = Mate.prototype.pilot; Mate.prototype.pilot = function (s) { if (s.wireOff && !s.parked && (!this.order || this.order.kind !== 'base')) this.tell({ kind: 'base' }); const o = fly.call(this, s); if (s.wireBit && o) { const S = s.wireBit.at, h = s.heli, x = S.x - s.hoistNow.x - h.v.x * 1.6, z = S.z - s.hoistNow.z - h.v.z * 1.6, c = Math.cos(s.yaw), n = Math.sin(s.yaw); o.winch = 1; o.x = Rescue.clamp((x * c - z * n) * .12, -.5, .5); o.y = Rescue.clamp((x * n + z * c) * -.12, -.5, .5); } return o; }; }
{ const go = Mate.prototype.swimmer; Mate.prototype.swimmer = function (s) { const o = go.call(this, s); if (o) o.calm = true; return o; }; }
Sim.prototype.holds2 = function (v, p) { const l = v.local(p, V()); return Math.abs(l.x) < (v.hw || 8) + 1 && Math.abs(l.z) < (v.half || 10) + 1 && l.y > -4 && l.y < 30; };
})();
