// AI crew. Each half only does its own job, so it has to work with whoever holds the other one.
{
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), { LMIN, HOIST, FLY } = Rescue, BID = 20, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); const WET = { water: 1, hull: 1, raft: 1 }; /* who a rescuer out of the basket swims to */
// Where the rope should come down for someone on a ship: beside them in the open, or the nearest clear stretch of deck
function meet(v, p) { const l = v.local(p, V()); if (!v.open) return p; const o = v.open(l, V()), free = !v.covered(l) && !v.close(l, 1.2).some(b => b.crate); return free && Math.abs(l.z - o.z) < 1.5 ? v.world(l.x, l.y, l.z, V()) : v.world(o.x, o.y + 1, o.z, V()); }
class Mate {
  constructor(quick = 8) { this.n = 0; this.wait = 0; this.late = 0; this.quick = quick; }
  // The pilot has the stick, the pedals, the power and the winch. fly() decides the tilt it wants and where the nose should point; this turns that into the controls.
  pilot(s) { const p = s.parked; if (!p) this.stood = false; else { if (!this.stood) { this.stood = true; this.go = false; } if (this.manned && !this.go && !this.shaky(s, p.v)) return { x: 0, y: 0, yaw: 0, up: 0, winch: 0, line: false }; } if (this.bid) { this.bid = false; this.bidT = s.t; } /* an order has just come */ const own = this.led && !this.bidden(s); if (!own) return s.as(s.focus, () => this.drive(s)); const man = this.man; this.led = false; this.man = null; this.beside = man; this.order = null; this.reelTo = 0; let o; try { o = s.as(s.focus, () => this.drive(s)); } finally { this.led = true; this.man = man; this.beside = null; }
    o.line = s.as(s.focus, () => this.guide(s)); /* the guide line still comes down unasked to a person the hook cannot reach */ if (this.ferry && !this.ferried && s.aboard > 0) this.note = { t: s.t, text: s.aboard >= s.cap ? 'Cabin full' : 'Taking them in' }; /* and it says why it is leaving, as it does under orders */ this.ferried = !!this.ferry; return o; }
  // Beside a person the pilot flies its own plan, just as it does for an AI rescuer, and does as it is told when it is told. An order with an end (to the pad, to that place, the raft, the fire) stands until it is done; any other, for BID seconds after the last word
  bidden(s) { const O = this.order; if (!O) return false; if (s.t - (this.bidT ?? -99) < BID) return true; return !!O.end || !!O.idle; /* left where somebody who was flying it let go: it stays until it is told */ }
  // Somebody parked it here and got out (manned: a person has flown it in this rescue). It is theirs, and stays where they left it until they come back, unless it is ordered away or what it stands on is going
  shaky(s, v) { if (v.gone || v.tilt > .36 || v.bay && (s.rig ? s.rig.going(v.bay, .6) : v.bay.fell || v.bay.lean > .6) || s.heli.pos.y - 2.6 < s.sea.at(s.heli.pos.x, s.heli.pos.z, s.t, {}).h) this.go = true; return !!this.go; }
  drive(s) {
    this.nose = null; const o = this.fly(s), h = s.heli, T = s.tip || { x: 0, y: 0 }, soft = v => v * (.45 + .55 * Math.abs(v)), K = this.quick, still = s.hold && Math.abs(o.x) + Math.abs(o.y) < .02;
    const stick = (want, now, most) => clamp(FLY.stick((now + (want - now) * Math.max(1, K / FLY.ease)) / most), -1, 1); const c = Math.cos(s.yaw), n = Math.sin(s.yaw), gk = 9.81 * (1 + FLY.push), wr = -(s.air.x * c - s.air.z * n) / gk, wp = (s.air.x * n + s.air.z * c) / gk; if (!still) { o.x = stick(soft(o.x) * .34 + wr, T.x, FLY.roll); o.y = stick(soft(o.y) * .36 + wp, T.y, FLY.pitch); } // and leans into whatever the wind is doing
    const sp = Math.hypot(h.v.x, h.v.z), out = s.swimmer.mode === 'off' || s.hung; let to = null; if (this.nose && this.nose.d > 13) to = Math.atan2(-this.nose.x, -this.nose.z); else if (this.keep === undefined) this.keep = s.yaw; if (to !== null) this.keep = to; // nose towards where it is going, and held there once it arrives
    const e = wrap(this.keep - s.yaw); o.yaw = clamp(-e * 1.5 - (s.yawR || 0) * .35, -1, 1) * (out ? .45 : sp > 6 ? 1 : .8); if (Math.abs(e) < .05) o.yaw = clamp(-(s.yawR || 0) * .5, -.3, .3); if (s.parked && s.parked.v === s.base && o.up > 0 && s.padBusy()) o.up = 0; /* landed at the drop-off: it stays down until whoever got out is clear of it */ o.winch = this.reel(s); if (o.winch > 0 && this.overhead(s)) o.winch = 0; { const b = this.basketJob(s); if (b !== null) o.winch = b; } o.line = this.guide(s); return o;
  }
  ashore(s) { return !!s.base && s.loose && s.swimmer.g === s.base && !s.tow; } // a new swimmer waiting on the pad
  // The guide line goes down when the hook will not stay near a swimmer on a deck
  guide(s) { if (this.beside) return false; /* flying its own plan beside a person: pilot() asks again, as itself */ const me = this.led && !!this.man && this.man(s.swimmer); /* a person out there with nobody to ask in the pilot's seat: the line comes down to them unasked when the hook has hung out of their reach for a while */ if (this.led) { const w = !!this.wantLine; this.wantLine = false; if (w || !me) return w; } if (s.rig) return false; const v = s.swimmer.g; if (s.line || !s.lines || !s.loose || !(me ? s.swimmer.mode === 'free' : v && v.T) || s.hung || s.lead) { this.far = 0; return false; } const gap = s.hookGap(), y = s.hook.y - s.swimmer.f.c.y; this.far = gap > 3.2 && gap < (me ? 30 : 14) && y > (me ? -8 : -2) ? (this.far || 0) + 1 : me ? Math.max(0, (this.far || 0) - 1) : 0; /* for somebody in a sea the hook is under a wave one moment and well off the next: it is the time out of reach that counts */ if (this.far < (me ? 300 : 420)) return false; this.far = 0; return true; }
  // Somebody has hold of a casualty who is not made safe yet (no strop clipped on, not on the hook, not aboard), or is within arm's reach of one and still out there: the helicopter stays where it is, full or not.
  // Within reach counts for 20 s, so that somebody who only stands beside a casualty cannot keep a full cabin waiting for ever; a hold counts for as long as it lasts. Only a helicopter still close by waits: one that has gone is not called back by it
  handsFull(s) { const O = Rescue.OUT, h = s.heli.pos; let hold = false, reach = false; for (const d of s.swimmers) { if (d.mode === 'dead' || s.seated(d) || flat(d.f.c, h) > 45) continue; s.as(d, () => { if (s.tow || s.carry && !s.latched && (d.mode === 'off' || d.mode === 'free')) hold = true; else if ((d.mode === 'free' || d.mode === 'off') && s.people.some(q => O[q.state] && !q.snag && q.f.c.distanceTo(d.f.c) < 3.2)) reach = true; }); } this.reachT = reach ? this.reachT ?? s.t : null; return hold || reach && s.t - this.reachT < 20; }
  // A full cabin stops a crew that is left to itself. Under a person's orders it stops nobody: whether to overload it is theirs to risk
  noRoom(s) { return !this.led && !s.room; }
  // Is it time to come up? Out of strength for another go, or nobody left to get
  spentUp(s) {
    const g = this.aimAt(s), need = d => ((d + 3) / 4.2 + 1.5) * 2 / s.wx.tire + .06; // grip it takes to bring someone up from here
    if (s.swimmer.mode === 'sill') this.tired = false; if (s.grip < need(s.L) && !(g && g.dist < 3 && s.grip > need(s.L) * .8)) this.tired = true; if (s.grip > .9) this.tired = false;
    return s.wantUp || s.carry || !g || this.noRoom(s) || this.tired;
  }
  // Someone has just been taken hold of on the wire: the winch waits while the strop goes round them, unless the swimmer is tiring
  fitting(s) { const c = s.carry; if (!c || c.own || s.latched || c.strop >= 1 || s.grip < .3 || !(c.strop > 0) && s.stropFor(c, s.lead || s.swimmer) === null /* none left to put on */) { this.fitD = c; return false; } if (this.fitD !== c || this.fitT === undefined) { this.fitD = c; this.fitT = s.t; } return s.t - this.fitT < 4.5 || !!(this.beside && this.beside(s.swimmer) && c.strop > 0); /* a person putting a strop on somebody is never lifted half way through it */ }
  // How hard to lean on the stick to arrive at arm's length from someone without running into them, and when to take hold: only once the two are all but still. In a sea that never settles it has to do sooner or later
  ease(s, d, stop, top) { const f = d.f.c, c = s.swimmer.f.c, far = Math.hypot(f.x - c.x, f.z - c.z); return clamp((far - stop) * 1.5 / top, 0, 1); }
  gentle(s, d, reach) { const a = s.swimmer.f, n = a.c.distanceTo(d.f.c); if (n > reach) { this.closeT = s.t; return false; } const v = Math.hypot(a.v.x - d.f.v.x, a.v.z - d.f.v.z); return v < .4 + Math.max(0, s.t - (this.closeT ?? s.t) - 1.5) * .5; }
  // With no other person in the helicopter, the rescuers work the winch from where they are. What is left for the AI is what nobody could want otherwise: bringing in an empty hook, and lifting whoever has been strapped and hooked on
  handsOff(s) {
    const man = d => this.man(d), up = s.swimmers.filter(d => man(d) && d.mode !== 'dead'), l = s.lead && (s.lead.mode === 'off' || s.lead.mode === 'skid') ? s.lead : null; if (l ? !man(l) : !up.length) return null; /* an AI rescuer on the hook, or no people left out there: as usual */
    if (this.reelTo) { const w = this.reelTo; if (w < 0 ? s.L < LMIN + .4 || !l && !s.hung && s.L < s.C.home + 1 : s.L > 50) this.reelTo = 0; if (s.t - (s.handT ?? -9) < 5) this.reelTo = 0; return w; } if (s.t - (s.handT ?? -9) < 5) { this.rise = false; return 0; }
    const load = l ? !!s.carry && !!s.latched && !this.fitting(s) : !!s.hung; if (!load) this.loadT = null; else if (this.loadT == null) this.loadT = s.t; const lift = load && s.t - this.loadT > 1; /* somebody strapped and hooked on, with the rescuer or by themselves: up they go without being told, a moment after the hook takes them. The rescuer's own winch buttons still come first, for 5 s after each touch */
    if (l) { if (s.wantUp) this.rise = true; if (this.rise && s.L < LMIN + .4) this.rise = false; return this.rise || lift ? -1 : 0; } this.rise = false; if (lift) return -1; const out = up.filter(d => !s.seated(d)); if (!out.length) return s.L > s.C.home + 1 ? -1 : 0;
    if (!s.hung && s.L > 6 && (this.order && this.order.kind === 'base' || Math.min(...out.map(d => flat(d.f.c, s.hoistNow))) > 20)) return -1;
    return this.led && s.loose && man(s.swimmer) ? this.reelLed(s) : 0; /* off the hook and at work: the hook is kept at hand for them, as it is when a person flies with the AI at the winch. Their own winch buttons still come first */
  }
  // An empty hook coming down on somebody stood on a deck under it: it knocked the rescuer it was meant for flat on their face (2 Jan). The AI stops it over their head, in reach of their hands, and brings it the rest of the way once they are not under it. A person at the winch has to look for themselves
  overhead(s) { if (s.hung || s.carry || s.basket || s.lead && s.lead.mode === 'off') return false; const k = s.hook, v = Math.max(0, s.reel || 0), stop = .8 + v * v / 16 /* at full speed the winch runs on for over two metres */; for (const d of [...s.swimmers, ...s.people]) { if (!d.g || d.wet > .3 || d.mode === 'dead' || d.state === 'aboard' || d.state === 'lost') continue; const q = d.p.hd, y = k.y - q.y; if (y > -.3 && y < stop && Math.hypot(k.x - q.x, k.z - q.z) < 1) return true; } return false; }
  // The winch: down to whoever is next, up with whoever is on it, and otherwise the hook waits at hand height
  aimAt(s) { return s.target(); }
  // In their seat, or on the hook at the door: either way they are home, and the helicopter may go where it likes
  indoors(s, sw) { return sw.mode === 'sill' || !!s.atDoor && s.atDoor(sw); }
  // How high over the pad: s.padGap (js/storm/ships.js), which takes a rescuer on the hook for wire still out. One at the door is home (indoors), so the helicopter lands with them there: it hung over the pad for good, nobody getting out, while a person stayed on the hook at the door
  padGap(s) { const l = s.lead; return l && l.mode === 'off' && s.atDoor && s.atDoor(l) && !s.hung && !s.hung2 ? s.padClear() ? 2 : 3.1 /* LAND.down and LAND.low there */ : s.padGap(); }
  // At the door, going down again: as from the seat, once the helicopter hangs still over whoever is next and nobody is being brought in
  doorReel(s, sw) { const g = this.aimAt(s), h = s.heli; if (!g || this.noRoom(s) || this.spentUp(s) || s.inbound) { this.doorN = 0; return 0; } const v = g.d.state === 'deck' && g.d.ves, near = flat(v ? meet(v, g.d.f.hip) : g.d.f.c, h.point(V(HOIST.x, 0, 0), V())) < (v ? s.town ? 4.8 : 3 : 6); this.doorN = near && s.grip > .9 && Math.hypot(h.v.x, h.v.z) < 3.5 && s.above < 52 ? (this.doorN || 0) + 1 : 0; return this.doorN > 20 ? 1 : 0; }
  // Someone standing on the skid: the winch gives them a moment to get their balance before it pays out, and does not send them straight down again when they have just come up
  skidWait(s, sw) { return sw.mode === 'skid' && (!!sw.own.skidUp || s.t - sw.own.skidT < .9); }
  // A person who has dived in on the end of the wire, with the AI flying its own plan: they chose the water, so the winch does not pull them back out of it because the helicopter is still far from whoever is next.
  // It holds from the dive until the helicopter has come to them once, they are back at the door, or they touch the winch themselves: after that it is as before. Their own winch buttons and the "Winch up" order still lift them
  dived(s, sw, far) { if (!this.beside || !this.beside(sw)) return false; if (sw.own.dive) this.diveT = s.t; else if (!far || sw.mode !== 'off' || (s.handT ?? -9) > this.diveT) this.diveT = null; return this.diveT != null && !s.carry; }
  // Beside a person the winch never lifts a casualty who is only held: it waits for the strop. Paying out is not held back, and the person's own winch buttons are theirs
  // The basket, when a rescuer calls for it (s.askBasket): wind in, hang it on the hook, and the winch goes on as it would with the strop. When nobody lying hurt is left for it and it is empty, wind in and take it off again:
  // in a big sea nobody in the water can be got into it by one rescuer. null: nothing to do with the basket, the winch is as it was
  basketJob(s) { const free = !s.hung && !s.hung2 && !s.carry && (!s.lead || s.lead.mode === 'sill'), f = s.basketFor, want = !!f && !s.basket, off = s.basket && !f && !s.tow && !!this.basMine; if (!s.basket && !want) this.basMine = false; if (!want && !off || !free || s.over) return null; if (s.L > 2.55) return -1; if (s.t - (this.basT ?? -9) > 1.5) { this.basT = s.t; s.wantBasket = true; this.basMine = want; /* only a basket it hung itself on a call is its own to take off: one a person fitted or ordered stays (test/basket.js) */ } return 0; }
  // Somebody only in the rescuer's arms, the strop not on: seven seconds is all the arms have once they hang clear. Not lifted out of the water or off a roof unless they will be at the door in that time, with half a second to spare
  armsLast(s) { const c = s.carry, l = s.lead; if (!c || s.latched || c.own || c.strop >= 1 || !l) return true; const far = Math.max(0, Math.min(s.L, s.hoistNow.distanceTo(s.hook)) /* slack in the wire is wound in with nothing on it */ - 3.6) / 4.2, arms = 6.6 * s.grip; return s.hangs(c) > .5 ? far + 1.2 < arms : far + 3.5 < arms; } /* once they hang it goes on with it, unless it is hopeless: a wave dropped away from under them, and they are let down again */
  // No strop left for whoever is in the rescuer's arms, or about to be: how high the helicopter may hang for the arms to last to the door, over the water or the roof they are on. It comes down to that before it lifts, and stays there until they are in; never lower than clear of the roofs and wires under it, or of the waves. null: fly as usual
  skim(T, p) { return Math.max(T.top(p, 5) + 4, T.top(p, 11) + 1); } /* as low as it may hang: four metres over whatever is under the hull and its skids, and everything the rotor and the tail reach over a metre below it (they are 2 and 3.5 m up) */
  openWater(s, d, y) { if (this.openT !== undefined && s.t - this.openT < .5 && s.t >= this.openT) return this.openAt; this.openT = s.t; const o = s.heli.point(V(HOIST.x, 0, 0), V()).sub(s.heli.pos), T = s.town, c = d.f.c, q = V(), a = V(); this.openAt = null; for (const r of [3, 6, 9, 12, 16, 20]) for (let i = 0; i < 12; i++) { const X = Math.cos(i * Math.PI / 6), Z = Math.sin(i * Math.PI / 6); q.set(c.x + X * r - o.x, 0, c.z + Z * r - o.z); if (this.skim(T, q) > y + .5) continue; let ok = true; for (let n = 2; n <= r + 1 && ok; n += 2) ok = T.top(a.set(c.x + X * n, 0, c.z + Z * n), 1.5) < c.y - .5; if (ok) return this.openAt = V(c.x + X * r, 0, c.z + Z * r); } return null; }
  handLow(s) { const l = s.lead, h = s.heli, k = s.hoistNow; if (!l || l.mode !== 'off' || s.basket || s.warn || s.rig || s.downT !== null || !k) return this.slide = null, this.lowY = null; const c = s.carry, g = c || s.town && s.noHookStrop && !l.own.strops && l.wet > .1 && this.aimAt(s), d = c || g && g.d; if (!d || d.own || d.dog || d.strop > 0 || c && s.latched || !c && (flat(d.f.c, l.f.c) > 12 || d.snag) || s.stropFor(d, l) !== null) return this.lowY = null; if (c && s.hangs(c) > .5 && this.lowY != null) return this.lowY; /* lifted clear: it stays where it is */
    const L = clamp(3.6 + 4.2 * (6.6 * s.as(l, () => s.grip) - 5), 5.5, 9), y = d.f.c.y + .6 + L + h.pos.y - k.y; let clear = s.town ? this.skim(s.town, h.pos) : -99; this.slide = null; if (clear > y + .5 && s.hangs(d) < .5) this.slide = this.openWater(s, d, y); /* a roof, a tree or a wire in the way: along to the nearest open water, with them on the wire */ const T = s.tanker; if (T && !T.gone && flat(h.pos, T.pos) < T.half + 18) clear = Math.max(clear, T.top(h.pos) + 11); return this.lowY = Math.max(y, clear); }
  reel(s) { const w = this.reel0(s), p = this.man || this.beside; return w < 0 && (s.carry && !s.latched && p && p(s.swimmer) || !this.armsLast(s)) ? s.carry && s.hangs(s.carry) > .5 ? 1 : this.lowY == null ? 0 : (q => q > 4 ? -1 : q < 1.5 ? .6 : 0)(s.L - s.hoistNow.distanceTo(s.hook)) /* coming down to them: some slack is left in the wire, so a wave dropping away does not hang them on it */ : w > 0 ? w * this.easy(s) : w; }
  // The last two or three metres down to somebody in the water go slowly: at full speed the hook at the rescuer's chest came down on the casualty's head as the water stopped the rescuer
  easy(s) { const l = s.lead; if (!l || l.mode !== 'off') return 1; const c = l.f.c, k = s.hook; let e = 1; for (const d of s.people) { if (d.state !== 'water' || d === s.carry || d === s.hung) continue; const q = d.f.c; if (Math.hypot(q.x - c.x, q.z - c.z) > 3) continue; const up = Math.min(c.y - l.tall, k.y - .9) - q.y; if (up < 3 && k.y > q.y - 1) e = Math.min(e, clamp(up / 3, .35, 1)); } return e; }
  reel0(s) { if (!s.lead && s.hung && (s.hung.dead || s.hung.own) && !s.lineCatch) return -1; /* a body on the hook: in with it */
    if (this.man) { const w = this.handsOff(s); if (w !== null) return w; }
    if (this.led) { if (!s.lead && !s.hung && s.L > s.C.home + 1 && (this.ashore(s) || s.swimmers.every(d => d.mode === 'dead' || s.seated(d) || d.own.crewed))) return -1; return this.reelLed(s); }
    if (!s.lead && !s.hung && s.L > s.C.home + 1 && (this.ashore(s) || s.swimmers.every(d => d.mode === 'dead' || s.seated(d) || d.own.crewed))) return -1; // nobody on it: wind it in, ready for the next to go out
    { const q = s.swimmer, L = q.own.led; if (L && (L.told === 'down' || L.told === 'stay') && q.mode === 'off') return this.reelLed(s); } /* an AI rescuer told to go down, or to wait there, with nobody to fetch: a pilot back on its own plan saw nobody next and never paid out, so they hung at the door for good */
    if (s.rig) return this.rigReel(s);
    const sw = s.swimmer, h = s.heli, hp = s.hoistNow, g = this.aimAt(s); if (sw.mode === 'sill' || sw.mode === 'in' || sw.mode === 'out' || this.skidWait(s, sw)) return 0; if (this.indoors(s, sw)) return this.doorReel(s, sw);
    if (s.loose) {
      const v = sw.g, at = v && v.open ? meet(v, sw.f.c) : sw.f.c; if (s.hung) return -1; if (flat(hp, at) > 14) return s.L > 6 ? -1 : 0;
      const slack = s.L - Math.hypot(hp.x - at.x, hp.y - at.y, hp.z - at.z); return slack > 2.5 ? -1 : slack < .6 ? 1 : 0;
    }
    if (this.fitting(s)) return 0; if (this.spentUp(s)) return -1; const v = g.d.state === 'deck' && g.d.ves, spot = v ? meet(v, g.d.f.hip) : g.d.f.c; { const far = flat(spot, h.pos) > 18 && g.dist > 9; if (!this.dived(s, sw, far) && far) return -1; }
    const wh = s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h, floor = g.d.state === 'raft' ? g.d.f.hip.y - .6 : v ? spot.y - 1.6 : wh; if (!sw.g && v && floor > sw.f.hip.y + .3) return -1; // came down beside the ship: back up and over the rail
    if (this.fetchUp(s)) return sw.g && flat(hp, sw.f.c) > 2.5 ? 0 : -1;
    if (sw.g && !sw.g.raft && s.L > h.pos.y - sw.f.hip.y + 5) return 0; return (sw.g ? s.L < h.pos.y - floor + 1 : sw.wet < .35 || s.L < h.pos.y - wh + 1.5) ? s.L > h.pos.y - Math.min(floor, wh) + 7 ? 0 : 1 : 0;
  }
  // Flies to whoever is next, hangs still while the swimmer works, climbs over big waves, and ferries people to the lighthouse when the cabin is full
  fly(s) {
    this.flies = true; if (s.downT !== null) return { x: 0, y: 0, yaw: 0, up: 0 }; if (s.rig) return this.rigFly(s);
    const h = s.heli, sw = s.swimmer, o = { x: 0, y: 0, yaw: 0, up: 0 }, g = this.aimAt(s), c = Math.cos(s.yaw), n = Math.sin(s.yaw), base = s.wx.base ? 25 : 18, loose = s.loose;
    // Fly so that a point beside the door sits over (x, z), matching the speed of whatever is down there
    const go = (x, z, vx = 0, vz = 0, off = HOIST.x, stiff = .22) => {
      const dx = x - h.pos.x - off * c, dz = z - h.pos.z + off * n, ax = clamp(dx * stiff, -9, 9) - (h.v.x - vx) * 1.15, az = clamp(dz * stiff, -9, 9) - (h.v.z - vz) * 1.15; o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); this.nose = { x: x - h.pos.x, z: z - h.pos.z, d: Math.hypot(x - h.pos.x, z - h.pos.z) }; return Math.hypot(dx, dz);
    };
    const low = this.handLow(s); const height = w => { if (low !== null) w = Math.min(w, low); o.up = Math.abs(w - h.pos.y) < 1.2 ? 0 : clamp((w - h.pos.y) * .24 - h.v.y * .1, -1, 1); };
    let want = base; const ship = s.tanker; if (ship && !ship.gone && flat(h.pos, ship.pos) < ship.half + 18) want = Math.max(want, ship.top(h.pos) + 11); if (s.town) want = Math.max(want, s.town.top(h.pos) + 10); /* over the roofs, the wires and the church spire */
    if (s.warn) want = Math.max(want, h.pos.y + 6);
    const home = s.base && (sw.mode === 'dead' || this.ashore(s)); if (home) { const b = s.base, p = b.world(0, 0, b.pad, V()), far = go(p.x, p.z, 0, 0, 0, .3), gap = h.pos.y - p.y; if (far < 4 || gap < 11 && far < 7) o.up = clamp((4.4 - gap) * .22 - h.v.y * .05, -.5, 1); else height(Math.max(want, p.y + (far < 45 ? 14 : 8))); return o; } if (sw.mode === 'dead') { height(want); return o; }
    if (this.led) return this.flyLed(s, o, { go: (x, z, off = 0, k) => go(x, z, 0, 0, off, k), height, want, base, travel: (p, y, off = 0) => { height(Math.max(y, want)); return go(p.x, p.z, 0, 0, off, .3); } });
    // Time to drop people off?
    const aboard = s.aboard, coming = s.people.some(d => d.state === 'boarding' || d.state === 'leaving'), out = s.outside, hanging = s.carry || s.hung || (!this.indoors(s, sw) && !loose);
    if (s.base) {
      const held = this.handsFull(s), need = aboard > 0 && !coming && !held && (aboard >= s.cap || !out && !loose); /* never with somebody held who is not made safe: it would pull them out of the rescuer's arms */ this.late = need && hanging && !s.hung ? this.late + 1 : 0;
      const cold = s.wx.swim > 1.3 && loose && !(s.hung && aboard >= s.cap) && (sw.wet > .2 || sw.g && sw.g.T && sw.g.k > .62); // nobody lasts long in this water: the swimmer comes first
      if (s.fuel < flat(h.pos, s.base.pos) / 9 + 50) this.thirst = true; else if (s.fuel > s.fuelMax * .9) this.thirst = false; const dry = this.thirst && (!hanging && !held || s.hung || s.fuel < flat(h.pos, s.base.pos) / 9 + 25); // enough left to get back to the pad, and no more
      if (need && !cold && (!hanging || s.hung || this.late > 900) || dry) this.ferry = true; if (!dry && (!aboard && !coming || held || cold && !s.onPad && flat(h.pos, s.base.pos) > 30)) this.ferry = false;
      if (this.ferry) {
        const b = s.base, p = b.world(0, 0, b.pad, V()), far = go(p.x, p.z, 0, 0, 0, .3), gap = h.pos.y - p.y; if (far < 4 || (gap < 11 && far < 7)) o.up = clamp((this.padGap(s) - gap) * .22 - h.v.y * .05, -.5, 1); /* down on to the pad (s.padGap, js/storm/ships.js) */ else height(Math.max(want, p.y + (far < 45 ? 14 : 8))); return o;
      }
      if (h.pos.y - s.base.pos.y < 9 && flat(h.pos, s.base.pos) < 26) { o.up = 1; return o; } // straight up off the pad first
    }
    height(want);
    if (loose && !s.hung) { // keep the hook, not just the door, where the swimmer can reach it: the wind carries the rope sideways
      const at = sw.g && sw.g.open ? meet(sw.g, sw.f.c) : sw.f.c, k = s.hook, d = this.drift || (this.drift = V()), low = Math.abs(k.y - at.y) < 6; d.x += ((low ? k.x - s.hoistNow.x : 0) - d.x) * .03; d.z += ((low ? k.z - s.hoistNow.z : 0) - d.z) * .03; const l = Math.hypot(d.x, d.z), m = l > 8 ? 8 / l : 1, x = at.x - d.x * m, z = at.z - d.z * m;
      const was = { ...o }, far = go(x, z, 0, 0, HOIST.x, .3); if (far < 1.2 && s.hold) { o.x = was.x; o.y = was.y; } return o;
    }
    const busy = s.carry || s.hung || (!this.indoors(s, sw) && (s.grip < .2 || !g || s.L < LMIN + 1.5 && s.grip < .9));
    if (low !== null && s.carry && s.hangs(s.carry) < .5) { const a = s.carry.f.c, p = this.slide || a, /* over them as well as down to them: the water carries them along */ x = p.x - a.x, z = p.z - a.z, n = Math.hypot(x, z) || 1, m = Math.min(n, 3); go(a.x + x / n * m, a.z + z / n * m); }
    else if (!s.loose && this.fetchUp(s)) go(sw.f.c.x, sw.f.c.z);
    else if (g && !busy) { const v = g.d.state === 'deck' && g.d.ves, p = v ? meet(v, g.d.f.hip) : g.d.f.c, was = { ...o }, far = go(p.x, p.z); if (far <= (v ? .9 : 2.5) && s.hold) { o.x = was.x; o.y = was.y; } }
    else if (!s.hold) { o.x = clamp(-(h.v.x * c - h.v.z * n) * .5, -1, 1); o.y = clamp((h.v.x * n + h.v.z * c) * .5, -1, 1); }
    return o;
  }
  // Waits on the sill for a decent hover and goes down. In the water it stays on the rope. On a deck it unhooks, runs, and sends people up one at a time.
  swimmer(s) {
    { const h = s.swimmer.haul; if (h && h.pipe && (h.ph === 'pipe' || h.ph === 'eave')) return { x: 0, y: 0, grab: false, clip: false, hold: false }; } /* on a drainpipe a second press lets go of it */
    { const m = s.swimmer.mode; if (m === 'gun' || m === 'fly') return { x: 0, y: 0, grab: false, clip: false, hold: false, seat: ++this.n % 24 ? false : 'sill' }; } /* whoever had this seat has gone: back to the door, where a rescuer belongs */
    if (this.ashore(s) || s.wireOff && s.loose && s.swimmer.wet > .2) { // on the pad with a fresh suit on: out to the doorway when the helicopter comes down. The same in the water once the wire has gone: the door is the only way back, so they rest on the ring, show where they are and swim for it when it comes down to them
      const sw = s.swimmer, o = { x: 0, y: 0, grab: false, clip: false, hold: false }, act = (++this.n % 24) === 0, gap = s.doorGap(sw), p = s.heli.point(V(2.6, -1, .3), V()), x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), k = Math.min(1, l * .7);
      o.hold = !!s.tow; if (s.wireOff && sw.wet > .3 && act) { if (sw.own.ring && !sw.own.float && l > 5) o.float = true; else if (s.t - sw.own.flareT > 15 && l > 16) o.flare = true; } if (s.downT !== null || l > 16 || s.heli.pos.y - sw.f.c.y > 8) return o; if (gap < 2.9) { o.grab = act; if (gap < 1.6) return o; } o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return o;
    }
    if (s.swimmer.own.rope) { const o = { x: 0, y: 0, grab: false, clip: false, hold: false }, g = this.aimAt(s); if (g) { this.steer(s, o, g.d.f.c); o.face = Math.atan2(o.x, o.y); o.x = o.y = 0; } return o; } /* down the slide rope: turned to whoever they go to next */
    if (this.led) { const o = this.swimLed(s); if (o) return o; } else if (s.swimmer.own.led) s.swimmer.own.led = null;
    if (s.rig) return this.rigSwim(s);
    const sw = s.swimmer, h = s.heli, g = this.aimAt(s), o = { x: 0, y: 0, grab: false, clip: false, hold: !!(s.carry || s.tow) }, speed = Math.hypot(h.v.x, h.v.z), act = (++this.n % 24) === 0;
    const inside = p => { const v = sw.g; if (!v || !v.open) return p; const l = v.local(p, V()), small = !v.T && v.kind === 'roof', w = Math.max(0, v.width(small ? 0 : l.z) - 1.3), e = Math.max(.2, v.half - 1.1), q = small && v.ledgeAt && v.ledgeAt(l.x, l.z); if (q) return v.world(clamp(l.x, q.x0 + .5, q.x1 - .5), l.y, clamp(l.z, q.z0 + .5, q.z1 - .5), V()); l.x = clamp(l.x, -w, w); l.z = small ? clamp(l.z, -e, e) : clamp(l.z, 8 - v.half, v.half - 2); return v.world(l.x, l.y, l.z, V()); }; // never runs off the edge
    const toward = (p, k = 1) => { p = inside(p); const dx = p.x - sw.f.c.x, dz = p.z - sw.f.c.z, far = Math.hypot(dx, dz); let q = p; if (sw.g && sw.g.route && sw.g.T && far > 1.3) { if (!this.way || (this.wayT = (this.wayT || 0) - 1) < 0) { this.wayT = 15; this.way = sw.g.route(sw.g.local(sw.f.c, V()), sw.g.local(p, V()), V()); } q = sw.g.world(this.way.x, sw.g.level(this.way.x, this.way.z) + 1, this.way.z, V()); }
      if (k === 1 && sw.mode === 'free' && s.toRail) q = s.toRail(sw, q, p) || q; /* along the rail, when there is one beside the way */ const x = q.x - sw.f.c.x, z = q.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); k = Math.min(k, far * .7); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return far; };
    const sound = v => this.sound(s, v); // still worth running about on
    if (sw.mode === 'sill') {
      if (!g || this.noRoom(s)) return o; if (s.basket && g.d.state !== 'deck' && !s.steady(sw)) { if (this.led && this.order && this.order.kind !== 'back') this.done(s, 'Basket swinging', { kind: 'back' }); return o; } /* nobody can be got into it out there alone: no use going down */
      const v = g.d.state === 'deck' && g.d.ves, near = flat(v ? meet(v, g.d.f.hip) : g.d.f.c, h.point(V(HOIST.x, 0, 0), V())) < (v ? s.town ? 4.8 : 3 : 6);
      if (near && s.grip > .98 && speed < 3.5 && s.above < 52) { this.wait += 1; if (this.wait > 25) { o.grab = true; this.wait = 0; } } else this.wait = 0; return o;
    }
    if (sw.mode === 'skid') { if (act && (sw.own.skidUp || !g || this.noRoom(s) || this.spentUp(s))) { o.grab = true; this.deep = 0; } return o; } /* on the skid: in through the door when they have come up, and otherwise they wait there for the winch */
    if (s.loose) return this.afoot(s, o, toward, sound, act);
    if (sw.mode !== 'off') return o;
    if (!s.carry && this.indoors(s, sw)) { this.deep = 0; if (act && s.canClimb && (!g || !s.room || this.spentUp(s) || s.basketFor)) o.grab = true; return o; } /* at the door: sits when the cabin is full or nobody is left, or to rest; otherwise waits there to go down again */
    this.deep = Math.max(this.deep || 0, s.L); const up = () => { if (s.canClimb && act && !s.carry) { o.grab = true; this.deep = 0; } return o; };
    if (s.carry) { if (!s.latched) { o.clipHold = true; if (act) o.clip = true; } return up(); } // clipped to the hook, so tired arms cannot lose them
    if (s.basket) { // sat in the basket: out of it wherever it can be loaded, and otherwise it is the way home
      const L = sw.own.led, mine = d => !(L && (L.idle || L.only && L.only !== d)), v = sw.g; o.hold = false; if (!v && sw.wet <= .1 && !(s.sat > .6)) return this.deep > 4 || this.spentUp(s) ? up() : o; /* on the way down, or up: in at the door when it gets there */
      if (v || !(sw.wet > .1)) this.soak = null; else if (this.soak == null) this.soak = s.t; const far = this.soak != null && s.t - this.soak > 10 ? 26 : 8; /* sat in the sea with nobody close: the pilot waits for them and they for the pilot, so after ten seconds they get out and swim */
      const work = !this.spentUp(s) && (v ? this.worth(s, v, 8) : s.aboard < s.cap && s.steady(sw) && s.people.some(d => WET[d.state] && !d.snag && mine(d) && d.f.c.distanceTo(sw.f.c) < far));
      if (work) { if (act) o.clip = true; return o; } return up();
    }
    if (this.spentUp(s) || (this.deep > 4 && s.canClimb)) return up();
    if (sw.g && (!s.town || s.needsBasket(g.d) && g.dist < 6) && sound(sw.g) && this.worth(s, sw.g, 8)) { if (act) o.clip = true; return o; } /* on a roof too when whoever is there lies hurt: the basket cannot be hung on a hook with a rescuer on it */ // on a ship there is a deck to run about on; on a roof the rope is the way off again
    if (sw.wet > .1 || sw.g || g.dist < 4) { const n = Math.hypot(g.right, g.ahead) || 1, k = Math.max(n < 1 ? 0 : 1 / n, 0) * (n < 1 ? 1 : this.ease(s, g.d, 1.15, 3.4)); o.x = g.right * k; o.y = g.ahead * k; }
    if (this.gentle(s, g.d, Math.min(g.reach, 2.1) - .1)) o.hold = !s.spent; return o;
  }
  // Still worth running about on
  sound(s, v) { return !!v && v.open && v !== s.base && v.tilt < .33 && v.k < (s.wx.swim > 1.3 ? .72 : .85); }
  // Is there work for a rescuer on foot here? Both the one on the hook who may get off it and the one on foot who may go back to it ask this, so they never disagree: on a sinking tanker they took the hook and let it go again once a second until it went down.
  // A deck that is going is left, but with the basket, which nobody can be loaded into with a rescuer sat in it, whoever is within reach metres of them is still fetched until the deck is all but under
  worth(s, v, reach, list) {
    const sw = s.swimmer, L = sw.own.led; if (!v || v.raft || v === s.base) return false; list = (list || s.people.filter(d => !(L && (L.idle || L.only && L.only !== d)))).filter(d => d.state === 'deck' && d.g && d.ves === v);
    return list.length > 0 && (this.sound(s, v) || !!s.basket && v.open && v.k < .95 && list.some(d => d.f.c.distanceTo(sw.f.c) < reach));
  }
  // Sat in the basket on a deck with nobody left near them, while the next is further along it: the helicopter comes back over them, takes them straight up to the door and goes down again beside that one. It used to hang over the next with them on the end of a slanting wire, each waiting for the other
  fetchUp(s) { const sw = s.swimmer; if (!s.basket || sw.mode !== 'off' || s.carry || this.indoors(s, sw)) return this.up1 = false; if (sw.g && !sw.g.raft && sw.g !== s.base) this.up1 = !this.worth(s, sw.g, 8); return !!this.up1; }
  // ---- On foot ----
  afoot(s, o, toward, sound, act) {
    const sw = s.swimmer, hook = s.hook, hp = s.hoistNow, v = sw.g, at = v && v.open ? meet(v, sw.f.c) : sw.f.c, away = flat(hp, at) > 14, gap = s.hookGap(), low = v && v.open && hook.y - at.y < 3 && !away ? hook : at, own = sw.own;
    if (away && act && s.t - own.flareT > 15 && flat(hp, sw.f.c) > 24) o.flare = true; // brings the helicopter back
    if (sw.wet > .3 && act && (own.float ? s.grip > .85 && gap < 7 || gap < 2.4 && !s.hung : own.ring && s.grip < .5 && gap > 5)) o.float = true; if (own.fade !== null) { o.clip = act; return o; } if (sw.wet > .3 && act && own.ring && !own.float && s.grip > .6 && s.wx.swim < 1.3 && s.floating()) o.float = true; // rests on the ring while there is time
    if (v && v.T && v.covered) { const l = v.local(sw.f.c, V()); if (l.y > 11.5 && v.covered(l)) { const x = (l.x < 0 ? -1 : 1) * (Rescue.ROOM.x + 3); this.way = V(x, 0, l.z); this.wayT = 15; toward(v.world(x * 1.5, l.y, l.z, V())); return o; } } // came down on the control room roof: off the side of it
    const L = own.led, list = s.people.filter(d => d.state === 'deck' && d.g && d.ves === v && !(L && (L.idle || L.only && L.only !== d))).sort((a, b) => a.f.c.distanceTo(sw.f.c) - b.f.c.distanceTo(sw.f.c)), next = list[0], take = (d, r) => { toward(d.f.c, this.ease(s, d, 1.15, sw.g ? 3 : 3.4)); if (this.gentle(s, d, r)) o.hold = !s.spent; }; /* slows down, stops an arm's length off, then takes hold */
    if (s.basket && !v) { // in the water with the basket down: whoever is nearest goes in it, then the next
      const full = s.hung2 || s.aboard + (s.hung ? 1 : 0) >= s.cap; if (s.tow) { if (full) { o.hold = false; return o; } toward(hook); if (gap < 2.4) { o.clipHold = true; if (act) o.clip = true; } return o; }
      if (!full && gap < 12 && !away) { let b = null, bn = 26; for (const d of s.people) if (WET[d.state] && !d.snag && !(L && (L.idle || L.only && L.only !== d))) { const n = d.f.c.distanceTo(sw.f.c); if (n < bn) { bn = n; b = d; } } if (b) { take(b, 1.9); return o; } }
      if (!away && gap < 30) { if (gap > 1.4) toward(hook); if (act && gap < 2.5 && !s.hung) o.clip = true; return o; } /* nobody else in reach: back to the basket and into it */
    }
    const fits = s.basket ? !s.hung2 && s.aboard + (s.hung ? 1 : 0) < s.cap : !s.hung; // room on the hook for whoever is in hand
    if (this.led && s.basket && s.tow && fits && gap < 2.8 && !s.steady(sw) && !(this.note && this.note.text === 'Basket swinging' && s.t - this.note.t < 12)) this.note = { t: s.t, text: 'Basket swinging' }; // stood beside it with someone in hand: the pilot has to set it down
    if (v === s.base && s.base || !sound(v) && (s.tow || !this.worth(s, v, 12)) || (!s.tow && !next)) { // nothing left to do here: back on the rope
      const full = s.aboard >= s.cap; // nobody goes on the hook if there is no seat for them: it would be blocked when the swimmer needs it
      if (s.tow && (full && !away && gap < 6 || sw.wet > .3 && s.grip < .3)) { o.hold = false; return o; }
      if (s.tow && !away && gap < 2.4 && fits) { toward(hook); o.clipHold = true; if (act) o.clip = true; } else if (s.tow) toward(low); else { if (sw.wet > .2 || gap > 1.6) toward(low); if (act && gap < 2.5 && !s.hung) o.clip = true; } return o;
    }
    const lp = v.water && v.local(sw.f.hip, V()); if (lp && !v.lee(lp.x, lp.y > 7 ? 8 : 0, lp.z) && v.water.coming(lp) && s.graspable('L')) { o.x = o.y = 0; if (!s.tow) o.handL = o.handR = true; else o[s.arm.L ? 'handR' : 'handL'] = o[s.arm.L ? 'handL' : 'handR'] = true; o.hold = false; return o; } // hangs on while a sea goes by
    if (s.line && (s.hauling || s.lineNear() >= 0) && !s.arm.R && !s.hung && !s.lead && gap > 2.2 && s.grip > .3 && (s.tow || !next)) { o.handR = true; if (s.tow) { o.handL = true; o.hold = false; } }
    const there = p => v.open && flat(p, meet(v, p)) < 3; // people already waiting where the rope will come down
    if (s.tow && away && there(sw.f.c) && list.some(d => !there(d.f.c))) { o.hold = false; return o; }
    if (s.tow && !s.tow.own && !s.basket && sw.g && !(s.tow.strop >= 1) && (s.tow.strop > 0 || s.stropFor(s.tow, sw) !== null)) { o.clipHold = true; return o; } /* stands with them while the strop goes on, then they walk to the hook together */
    if (s.tow) { if (gap < 2.4 && (s.basket ? fits : !s.hung && (s.aboard < s.cap || v.k < .4))) { toward(hook); o.clipHold = true; if (act) o.clip = true; } else toward(low); }
    else if (next && !(s.hung && s.L < 3 && this.noRoom(s))) take(away || s.hung ? list.find(d => !there(d.f.c)) || next : next, 1.7);
    return o;
  }
}
// Someone in a net or shut in a car: once alongside, the knife comes out, whatever else the swimmer was about to do
{ const swim = Mate.prototype.swimmer; Mate.prototype.swimmer = function (s) { const o = swim.call(this, s); if (o && !s.carry && !s.tow && s.snagNear()) { o.clipHold = true; o.clip = false; o.grab = false; } return o; }; }
Mate.meet = meet; globalThis.Mate = Mate;
}
// ---- Getting about a flooded town ----
// On a roof with nobody left on it, or in the water, the AI rescuer works out how to reach the next person for itself: walk to the edge and jump, swim round the buildings
// in between, and climb out at a low eave or up a drainpipe. It goes in for somebody who is on their own rather than wait for a wire that is busy or a long way off, turns
// back to a roof when its arms are going, and if it stops getting anywhere it tries the other way round.
{
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), LOW = 1.35, HIGH = 5.3;
const level = (s, p) => s.sea.at(p.x, p.z, s.t, {}).h, solid = d => !d.gone && (!d.bare && d.type !== 'canopy' && d.type !== 'bridge');
// Does the straight line from a to b go through this building, in its own metres and with some room to spare?
const out = (r, face) => { const l = r.plan && r.plan.ledges.find(q => q.face === face); return l ? l.deep : 0; };
// How far a building reaches to each side: its walls, and a verandah floor with a rail (nobody swims through that). In its own metres
const reach = d => { const o = { x0: -d.hw, x1: d.hw, z0: -d.half, z1: d.half }; if (d.plan && d.plan.ledges) for (const l of d.plan.ledges) if (l.rail) { o.x0 = Math.min(o.x0, l.x0); o.x1 = Math.max(o.x1, l.x1); o.z0 = Math.min(o.z0, l.z0); o.z1 = Math.max(o.z1, l.z1); } return o; };
const through = (d, a, b, r) => { const p = d.local(a, V()), q = d.local(b, V()), B = reach(d); let t0 = 0, t1 = 1; for (const [o, v, n, m] of [[p.x, q.x - p.x, B.x0 - r, B.x1 + r], [p.z, q.z - p.z, B.z0 - r, B.z1 + r]]) { if (Math.abs(v) < 1e-6) { if (o > m || o < n) return false; continue; } let u = (n - o) / v, w = (m - o) / v; if (u > w) [u, w] = [w, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, w); } return t1 - t0 > .01; };
// Shops in a row stand wall to wall, and a shed close behind one leaves no room to swim: those are one block, gone round as a whole. { all: its buildings, x0, x1, z0, z1 } in the world, or null for a building on its own
const block = (s, d) => { const T = s.town; if (!T.blocks) { T.blocks = new Map(); const R = T.decks.filter(k => k.type === 'flat' && solid(k) && Math.abs(Math.sin(k.yaw)) < .01).map(k => { const B = reach(k); return { all: [k], x0: k.pos.x + B.x0, x1: k.pos.x + B.x1, z0: k.pos.z + B.z0, z1: k.pos.z + B.z1 }; }); let B = R.map(r => ({ ...r, of: [r] })), again = true;
  while (again) { again = false; for (let i = 0; i < B.length && !again; i++) for (let j = i + 1; j < B.length && !again; j++) if (B[i].of.some(a => B[j].of.some(b => a.x0 < b.x1 + 1.1 && b.x0 < a.x1 + 1.1 && a.z0 < b.z1 + 1.1 && b.z0 < a.z1 + 1.1))) { const a = B[i], b = B[j]; B[i] = { all: [...a.all, ...b.all], of: [...a.of, ...b.of], x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), z0: Math.min(a.z0, b.z0), z1: Math.max(a.z1, b.z1) }; B.splice(j, 1); again = true; } } for (const b of B) if (b.all.length > 1) for (const k of b.all) T.blocks.set(k, b); } return T.blocks.get(d) || null; };
const town = {
  steer(s, o, p, k = 1) { const f = s.swimmer.f.c, x = p.x - f.x, z = p.z - f.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); k = Math.min(k, l * .9); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return l; },
  // The next point to swim for on the way to p: p itself if nothing is in the way, or else round a corner of whatever is
  round(s, p, skip) {
    const from = s.swimmer.f.c; let hit = null, near = 1e9; for (const d of s.town.decks) { if (!solid(d) || Math.abs(d.pos.x - from.x) + Math.abs(d.pos.z - from.z) > 90 || !through(d, from, p, d === skip ? .1 : .5)) continue; const n = flat(d.pos, from); if (n < near) { near = n; hit = d; } } if (!hit) return this.clear(s, p);
    const row = block(s, hit), cut = (a, b) => row ? row.all.some(d => through(d, a, b, .35)) : through(hit, a, b, .35), B = row || reach(hit); let best = null, bc = 1e9; for (const x of [-1, 1]) for (const z of [-1, 1]) { const cx = x < 0 ? B.x0 - 1.7 : B.x1 + 1.7, cz = z < 0 ? B.z0 - 1.7 : B.z1 + 1.7, c = row ? V(cx, 0, cz) : hit.world(cx, 0, cz, V()); if (cut(from, c) || s.town.decks.some(d => d !== hit && solid(d) && flat(d.pos, c) < d.hw + d.half + 3 && through(d, c, c.clone().add(V(.01, 0, .01)), .3))) continue; let n = flat(from, c); if (n < 1.3) n += 40; n += flat(c, p) + (cut(c, p) ? 14 : 0) + (this.turn > 0 === ((c.x - from.x) * (p.z - from.z) - (c.z - from.z) * (p.x - from.x) > 0) ? 0 : this.turnT > s.t ? 60 : 0); if (n < bc) { bc = n; best = c; } }
    return best || p;
  },
  // Well round the live wire: a line that passes close to it is bent out to the side
  clear(s, p) {
    const L = s.town.live; if (!L) return p; const E = { x: L.d.home.x + 2.6, z: L.d.home.z + 3.4 }, a = s.swimmer.f.c, x = p.x - a.x, z = p.z - a.z, l = x * x + z * z || 1, u = clamp(((E.x - a.x) * x + (E.z - a.z) * z) / l, 0, 1), n = Math.hypot(a.x + x * u - E.x, a.z + z * u - E.z); if (n > 6.8 || u >= 1 && n > 5.4 || u <= 0) return p;
    const m = Math.sqrt(l); let best = p, bc = 1e9, bk = 0; for (const k of [-1, 1]) { const c = V(E.x - z / m * 8.6 * k, 0, E.z + x / m * 8.6 * k); let v = flat(a, c) + flat(c, p) - (this.passT > s.t && this.pass === k ? 14 : 0); for (const d of s.town.decks) if (solid(d) && Math.abs(d.pos.x - c.x) + Math.abs(d.pos.z - c.z) < 50) { if (through(d, a, c, .4)) v += 22; if (through(d, c, p, .4)) v += 9; } if (v < bc) { bc = v; best = c; bk = k; } }
    this.pass = bk; this.passT = s.t + 9; return best; // makes up its mind which side to go, and sticks to it
  },
  // (out: how far an awning or a verandah reaches from that side of it)
  // Where to climb out on to a roof. With somebody in hand only a low eave will do
  // Will their arms get them over an edge this high, once they have swum n metres to it? The body's own rule (ships.js getsUp) with a little in hand. Resting on the ring they wait for a bit more than just enough
  fit(s, rise, n, g = s.grip) { return s.getsUp(rise + .04, g - (s.swimmer.own.float ? .1 : .5 * s.wx.swim / s.wx.tire * n / 1.2)); },
  // Too tired for the edge in front of them: onto the ring until the arms come back, or without one keep still and wait for the wire (the flare goes up by itself)
  rest(s, o, act) { o.x = o.y = 0; o.grab = o.hold = false; o.float = !!(act && s.swimmer.own.ring && !s.swimmer.own.float); return o; },
  // Hands go to a low edge before a drainpipe (ships.js eaves). Is there the edge of some other roof in reach at p, so that the pipe there is not what they would take hold of?
  hides(s, r, p) { const lv = level(s, p); return s.town.roofs.some(d => { if (d === r || d.gone || Math.abs(p.x - d.pos.x) + Math.abs(p.z - d.pos.z) > d.hw + d.half + 3) return false; const l = d.local(p, V()), rise = d.pos.y + d.level(clamp(l.x, -d.hw, d.hw)) - lv; return rise < 1.6 && rise > -.3 && Math.max(Math.abs(l.x) - d.hw, Math.abs(l.z) - d.half) < 1.2; }); },
  landing(s, r, laden, g = s.grip) { const c = s.swimmer.f.c, l = r.local(c, V()), rise = r.pos.y - level(s, c); if (rise < -.2) return null; const kept = this.shore && this.shore.r === r && s.t - this.shore.t < 10 ? this.shore.k : null, keep = k => { if (kept !== k) this.shore = { r, k, t: s.t }; }; // makes up its mind which side to climb out on
    if (rise <= (laden && s.tow && s.boostable(s.tow) ? .95 : LOW) /* nobody is pushed up over more than a metre from deep water */) { let best = null, bn = 1e9, bk = 0; for (const [k, x, z] of [[1, -r.hw - .5 - out(r, '-x'), clamp(l.z, .8 - r.half, r.half - .8)], [2, r.hw + .5 + out(r, '+x'), clamp(l.z, .8 - r.half, r.half - .8)], ...(r.pitch && !out(r, '-z') ? [] : [[3, clamp(l.x, .8 - r.hw, r.hw - .8), -r.half - .5 - out(r, '-z')]]), ...(r.pitch && !out(r, '+z') ? [] : [[4, clamp(l.x, .8 - r.hw, r.hw - .8), r.half + .5 + out(r, '+z')]])]) { const p = r.world(x, 0, z, V()), n = flat(p, c) + (through(r, c, p, -.1) ? 9 : 0) - (k === kept ? 12 : 0); if (!laden && s.swimmer.mode === 'free' && !out(r, ['-x', '+x', '-z', '+z'][k - 1]) && !this.fit(s, rise + r.level(k === 1 ? -r.hw : k === 2 ? r.hw : 0), flat(p, c), g)) continue; if (n < bn) { bn = n; best = p; bk = k; } } if (best) keep(bk); return best; }
    if (laden || rise > HIGH || !r.pipesAt || !s.getsUp(rise + (r.pitch > .8 ? 5 : 0) /* and from there along the end of a roof this steep to its ridge */, g - .05, true)) return null; let best = null, bn = 1e9, bk = 0; r.pipesAt.forEach((q, i) => { const at = z => r.world(q.x + Math.sign(q.x) * .5, 0, q.z + z, V()), dz = [0, .8, -.8].find(z => !this.hides(s, r, at(z))), p = at(dz || 0), n = flat(p, c) + (through(r, c, p, -.1) ? 10 : 0) + (dz === undefined ? 20 : 0) - (kept === 10 + i ? 12 : 0); if (n < bn) { bn = n; best = p; bk = 10 + i; } }); keep(bk); return best; },
  // In the water and wanting to be on that roof
  board(s, o, r, act) { const p = this.landing(s, r, !!s.tow); if (!p) return false; const n = flat(p, s.swimmer.f.c); const near = n < 1.6 && s.eaves(); if (near && (near.d === r || near.pipe || near.on || near.crawl || !near.d || s.tow || s.swimmer.mode !== 'free' || this.fit(s, near.rise, 0))) { /* the edge of another roof they are too tired for is not what they came for: on to the spot itself */ this.steer(s, o, r.pos, 1); const e = act && near; if (e && (e.pipe && s.getsUp(e.rise, s.grip, true) || e.on || e.crawl || s.tow || s.swimmer.mode !== 'free' || this.fit(s, e.rise, 0))) o.grab = true; /* a swell drops them too far below the edge: they wait for the next one */ } else this.steer(s, o, n < 1.6 ? p : this.round(s, p, r)); return true; },
  // The nearest roof that can be got on to from here
  refuge(s, far = 34, g = s.grip) { const c = s.swimmer.f.c; let b = null, bn = far; for (const r of s.town.roofs) { if (r.gone || r.fate && r.fate.phase || r.type === 'canopy') continue; const p = this.landing(s, r, !!s.tow, g); if (!p) continue; const n = flat(p, c) + (r.pos.y - level(s, c) > LOW ? 8 : 0); if (n < bn) { bn = n; b = r; } } return b; },
  // Off this roof at the edge nearest to where they are going
  leap(s, o, p, act) { const r = s.swimmer.g, l = r.local(p, V()), a = Math.abs(l.x) / r.hw, b = Math.abs(l.z) / r.half, e = V(clamp(l.x, -r.hw, r.hw), 0, clamp(l.z, -r.half, r.half)); if (a > b) e.x = Math.sign(l.x || 1) * (r.hw - .5); else e.z = Math.sign(l.z || 1) * (r.half - .5); const w = r.world(e.x, r.level(e.x) + 1, e.z, V()), n = this.steer(s, o, w); if (n < 1.7 && s.atRail() && act) { this.steer(s, o, p); o.grab = true; } return true; },
  // Who to go for next: not somebody the wire can be put straight down to while it is free and close, and nobody further off than their arms will last
  pick(s, only) {
    if (this.quest && s.t - this.quest.t < 2.5 && this.quest.d.state !== 'aboard' && (WET[this.quest.d.state] || this.quest.d.state === 'deck') && !this.quest.d.snag) return this.quest.d; const sw = s.swimmer, c = sw.f.c, reach = 12 + 34 * clamp(s.grip - .35, 0, .65) / .65, ready = !s.hung && s.hookGap() < 5; let b = null, bn = 1e9;
    for (const d of s.people) { if (only && d !== only || d.snag || !(WET[d.state] && d.state !== 'raft' || d.state === 'deck' && d.ves && d.ves !== sw.g && s.town.roofs.includes(d.ves))) continue; const n = flat(d.f.c, c), wet = WET[d.state]; if (n > (only ? 90 : reach) || ready && n > 14 && !only) continue; if (!wet && !this.landing(s, d.ves, false) && !sw.g) continue; if (s.town.live && wet && flat(d.f.c, s.town.live.e) < 5.4) continue; /* not worth dying for: the stream will bring them clear */ const drift = wet ? Math.max(0, d.f.c.z - c.z) * .25 - 9 : 0, v = n + drift + (d.dog ? 3 : 0); if (v < bn) { bn = v; b = d; } }
    this.quest = b && { d: b, t: s.t }; return b;
  },
  flood(s, o) {
    const sw = s.swimmer, own = sw.own, roofs = s.town.roofs, wet = !sw.g && sw.wet > .25, act = this.n % 24 === 0; if (sw.haul) { o.x = o.y = 0; o.grab = false; return o; } if (own.fade !== null || sw.down > 0 || s.basket || s.carry || sw.g === s.base && s.base) return null;
    if (wet && s.town.live) { const c = sw.f.c, E = [s.town.live, ...(s.town.downed || [])].map(l => l.e).sort((a, b) => flat(c, a) - flat(c, b))[0] /* the nearest live end: the wrecked transformer's, or a cable that has come down since */, n = flat(c, E); if (n < 6.6) { const ux = (c.x - E.x) / (n || 1), uz = (c.z - E.z) / (n || 1), to = [[1, 0], [.64, .77], [.64, -.77], [0, 1], [0, -1]].map(([k, q]) => V(c.x + (ux * k - uz * q) * 6, 0, c.z + (uz * k + ux * q) * 6 + 1)), free = p => !s.town.decks.some(d => solid(d) && Math.abs(d.pos.x - c.x) + Math.abs(d.pos.z - c.z) < 50 && through(d, c, p, .2)); this.steer(s, o, to.find(free) || to[0]); /* straight away from it, or along the wall when there is one behind */ if (!s.tow) o.hold = false; o.grab = false; if (sw.mode === 'off') o.up = true; return o; } } // away from the live wire before anything else
    // not getting anywhere for four seconds: go the other way round
    { const m = this.spot || (this.spot = { t: s.t, p: sw.f.c.clone() }); if (flat(m.p, sw.f.c) > 1.6 || !(o.x || o.y) && !this.going) { m.t = s.t; m.p.copy(sw.f.c); } else if (s.t - m.t > 4) { this.turn = this.turn > 0 ? -1 : 1; this.turnT = s.t + 7; m.t = s.t; m.p.copy(sw.f.c); this.quest = null; } } this.going = false;
    if (sw.mode === 'off') { const g = s.target(); if (!wet || !g || g.d.state !== 'deck' || !g.d.ves || !roofs.includes(g.d.ves)) return null; if (!this.board(s, o, g.d.ves, act)) return null; o.hold = false; this.going = true; return o; } // on the wire, but in the water under the wall of the building they are on
    if (sw.mode !== 'free') return null; const L = own.led, idle = L && L.idle, gap = s.hookGap(), ready = !s.hung && gap < 6, roof = roofs.includes(sw.g) ? sw.g : null;
    if (s.tow) { if (!wet || ready || gap < 10 && !s.hung) return null; const r = this.refuge(s); if (!r) return null; const h = o.hold; this.board(s, o, r, act); o.hold = h || true; this.going = true; return o; } // someone in hand and no wire: out on to the nearest low roof with them
    if (roof && s.people.some(d => d.state === 'deck' && d.ves === roof && !(L && L.only && L.only !== d))) return null;
    const d = idle ? null : this.pick(s, L && L.only); if (d && !(s.grip < .3 && wet)) {
      this.going = true; if (roof) return s.grip > .55 ? (this.leap(s, o, d.f.c, act), o) : (o.x = o.y = 0, o); // gets their breath back first
      if (!wet) { if (sw.g) return null; this.steer(s, o, d.f.c); return o; } /* hung up on the end of an awning, neither stood on it nor off it: keeps pushing on */ if (d.state === 'deck') return this.board(s, o, d.ves, act) ? o : this.landing(s, d.ves, false, 1.3) && !ready && gap > 5 ? this.rest(s, o, act) : null; const p = this.round(s, d.f.c), n = this.steer(s, o, p); if (p === d.f.c && n < 2.4) o.hold = !s.spent; o.clip = false; return o;
    }
    if (wet && !ready && (gap > 9 || s.hung)) { const r = this.refuge(s); if (r) { this.board(s, o, r, act); this.going = true; return o; } if (this.refuge(s, 34, 1.3)) return this.rest(s, o, act); } // nobody to go for and no wire: out of the water to wait
    return null;
  }
};
const WET = { water: 1, hull: 1, raft: 1 }; Object.assign(Mate.prototype, town);
{ const swim = Mate.prototype.swimmer; Mate.prototype.swimmer = function (s) { const o = swim.call(this, s); return s.town && o && this.flood(s, o) || o; }; }
}
// ---- The guide line ----
// Dropped within a few steps, the AI goes and takes it, and then does not give it up: round the waist on a deck or a roof, where it holds by itself, and in the hand in the water.
// It lets go only when the arms are finished, or when both hands are needed for somebody in the water
{
const swim = Mate.prototype.swimmer; Mate.prototype.swimmer = function (s) {
  const o = swim.call(this, s), L = s.line, sw = s.swimmer; if (!o || !L || L.wind || !s.loose || sw.haul || sw.down > 0 || sw.own.fade !== null) return o;
  if (L.by === sw) { o.float = false; if (!(sw.g && sw.wet < .3)) { if (s.grip > .1) { o.handR = true; if (o.hold) { o.hold = false; o.handL = true; } } return o; }
    /* on their feet the line is round the waist, and the right hand hauls on it as a person's does when "Haul in" comes up: it brings the hook to them, they do not walk after it. Not with that hand full, with a strop to fit, or once the hook is in reach */
    const gap = s.hookGap(), busy = o.clip || o.clipHold || o.grab || s.arm.R || s.hung || s.lead || s.grip < .3 || s.people.some(d => Rescue.OUT[d.state] && d !== s.tow && d.f.c.distanceTo(sw.f.c) < 2.2); this.hauls = !busy && gap > (this.hauls ? 2.3 : 2.9);
    if (this.hauls) { o.handR = true; if (o.hold) { o.hold = false; if (s.tow) o.handL = true; } if (!s.tow || s.hook.y - sw.f.c.y < 2.5) o.x = o.y = 0; } return o; }
  if (L.by || s.tow || o.grab || s.grip < .25 || s.t < (this.lineT || 0)) return o; if (s.lineNear() >= 0) { o.x = o.y = 0; o.hold = o.handL = false; o.handR = this.n % 20 > 3; o.float = false; return o; } // the hand has to open before it can take hold
  const e = L.end, c = sw.f.c, n = Math.hypot(e.x - c.x, e.z - c.z), v = sw.g; if (n < 3 && e.y - c.y > 1.8 && e.vy > -1) this.lineT = s.t + 8; /* got there and it hangs out of reach: left alone for a while, or they walk to and fro between it and whoever they came for */ if (n > (v ? 18 : 12) || e.y - c.y > (n < 3 ? 1.8 : 5) || c.y - e.y > 2.6) return o; let to = e; if (v) { const l = v.local(new THREE.Vector3(e.x, e.y, e.z), new THREE.Vector3()); if (v.floor(l.x, Math.max(l.y, 0) + 1, l.z) < -50) return o; if (v.T && n > 2) { const q = v.route(v.local(c, new THREE.Vector3()), l, new THREE.Vector3()); to = v.world(q.x, v.level(q.x, q.z) + 1, q.z, new THREE.Vector3()); } } /* hanging out over the side */
  this.steer(s, o, to); o.hold = false; return o;
}; }

// ---- The power lines of the town (js/storm/town.js) ----
// The winch wire on a live cable kills whoever is on it. So with wire out and the hook lower than a cable, the pilot does not go within LINES.keep metres (3.5) of that cable, measured flat: it stops short, winds in if nothing stands in the way of that, and crosses once the hook is up above the cables. Nothing else about its flying changes
{ const LINES = { keep: 3.5, wire: 3, over: 1, wait: 5 }, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), drive0 = Mate.prototype.drive, swimmer0 = Mate.prototype.swimmer; Object.assign(Mate.prototype, {
  // The same care in the rescuer: on the hook and in the water, they do not swim on under a cable with the wire above them. They wait there, and the pilot lifts them over (lineWise)
  swimmer(s) {
    const o = swimmer0.call(this, s), T = s.town, d = s.swimmer; if (!o || !T || !T.spans || s.wireOff || s.tow || s.lead !== d || d.mode !== 'off' || d.g || !(d.wet > .05) || Math.hypot(o.x || 0, o.y || 0) < .1) return o;
    const c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), m = Math.hypot(o.x, o.y), p = d.f.c, X = (o.x * c - o.y * n) / m * LINES.wait, Z = (-o.x * n - o.y * c) / m * LINES.wait, top = s.hoistNow;
    for (const sp of T.spans) { if (!T.lineUp(sp)) continue; const a = sp.a, x = sp.b.x - a.x, z = sp.b.z - a.z, e = X * z - Z * x; if (Math.abs(e) < 1e-6) continue; const t = ((a.x - p.x) * z - (a.z - p.z) * x) / e, u = ((a.x - p.x) * Z - (a.z - p.z) * X) / e; if (t < 0 || t > 1 || u < 0 || u > 1 || top.y < a.y + .5) continue; o.x = o.y = 0; break; }
    return o;
  },
  drive(s) { return this.lineWise(s, this.overWall(s, drive0.call(this, s))); },
  // Whoever is on the hook has come down on the wrong side of a shop's parapet, with the winch over the roof: wind in until their feet are over the wall, and they swing across
  overWall(s, o) {
    const T = s.town, l = s.lead; if (!o || !T || !l || l.mode !== 'off' || s.wireOff || s.lineCatch) return o; const c = l.f.hip, top = s.hoistNow;
    for (const r of T.roofs) { if (r.gone || Math.abs(c.x - r.pos.x) + Math.abs(c.z - r.pos.z) > r.hw + r.half + 4) continue; for (const b of r.solid) { if (!b.parapet) continue; const p = r.local(c, V()), t = r.local(V(top.x, top.y, top.z), V()), k = Math.sign(b.x0 + b.x1), wall = (b.x0 + b.x1) / 2, off = (p.x - wall) * k; if (off < -.1 || off > 2.6 || (t.x - wall) * k > -.4 || p.z < b.z0 - .3 || p.z > b.z1 + .3 || p.y - l.tall > b.y1 + .25) continue; o.winch = -1; o.up = Math.max(o.up || 0, 0); return o; } }
    return o;
  },
  lineWise(s, o) {
    const T = s.town; if (o && T && s.lineCatch && !s.wireOff) { const q = s.lineCatch, c = Math.cos(s.yaw), n = Math.sin(s.yaw), ax = -q.n.x * 2.5 - s.heli.v.x * 1.15, az = -q.n.z * 2.5 - s.heli.v.z * 1.15; o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); o.winch = 0; o.up = Math.max(o.up || 0, 0); this.lineHeld = s.t; return o; } /* the wire is on a cable: it is live. Nobody is lowered to the water or a roof and nobody is given the hook; it flies back the way it came until the wire lifts off */
    if (!o || !T || !T.spans || s.wireOff || s.L < LINES.wire || s.downT !== null || s.parked) return o; const h = s.heli, top = s.hoistNow, k = s.hook, l = s.lead, hangs = l && l.mode === 'off' || s.hung || s.carry, low = k.y - (hangs ? 1.3 : .3); let best = null;
    const wx = o.x * Math.cos(s.yaw) - o.y * Math.sin(s.yaw), wz = -o.x * Math.sin(s.yaw) - o.y * Math.cos(s.yaw); /* which way it means to go */
    for (const sp of T.spans) { if (!T.lineUp(sp)) continue; const X = sp.b.x - sp.a.x, Z = sp.b.z - sp.a.z, len = Math.hypot(X, Z) || 1, u = ((top.x - sp.a.x) * X + (top.z - sp.a.z) * Z) / (len * len); if (u < -.1 || u > 1.1) continue; const nx = -Z / len, nz = X / len, d = (top.x - sp.a.x) * nx + (top.z - sp.a.z) * nz, dk = (k.x - sp.a.x) * nx + (k.z - sp.a.z) * nz, vn = (h.v.x * nx + h.v.z * nz) * Math.sign(d || 1); if (low > Math.max(sp.a.y, sp.b.y) + LINES.over) { if (o.winch > 0 && Math.abs(d) < LINES.keep + 2 && ((wx * nx + wz * nz) * Math.sign(d || 1) < -.2 || d * dk < 0)) o.winch = 0; continue; } /* going over it with the hook above: no wire is paid out until the hook is across as well */ const near = Math.abs(d) - Math.max(0, -vn) * 2; /* where it will be in two seconds, going as it is */ if (d * dk < 0 || near > LINES.keep) continue; /* across it already (nothing to be done from here), or far enough off */ if (!best || near < best.near) best = { near, y: Math.max(sp.a.y, sp.b.y), nx: nx * Math.sign(d || 1), nz: nz * Math.sign(d || 1) }; }
    if (this.lineLift !== undefined && (!l || l.mode !== 'off' || l.g || s.tow || k.y > this.lineLift + 2.4)) this.lineLift = undefined; if (!best && this.lineLift === undefined) { this.lineT = 0; return o; } if (!best) best = { near: LINES.keep, nx: 0, nz: 0, y: this.lineLift }; const c = Math.cos(s.yaw), n = Math.sin(s.yaw), across = (o.x * c - o.y * n) * best.nx + (-o.x * n - o.y * c) * best.nz < -.2; this.lineT = across ? (this.lineT || 0) + 1 / 60 : 0; /* how long it has wanted to be on the other side */ if (this.lineT > 1 && l && l.mode === 'off' && !l.g && l.wet > .05 && !s.tow) this.lineLift = best.y; /* and once begun it is finished */ const back = this.lineLift !== undefined, bx = back ? k.x - top.x : 0, bz = back ? k.z - top.z : 0, far = Math.hypot(bx, bz) > 2.5; /* the rescuer is in the water on the hook and the work is on the other side: back over them first, so that they do not swing, then lifted out and carried over the cables. Never left to swim under one on the wire */ const ax = (far ? bx * .6 : best.nx * (LINES.keep - best.near) * 1.5) - h.v.x * 1.15, az = (far ? bz * .6 : best.nz * (LINES.keep - best.near) * 1.5) - h.v.z * 1.15; o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); this.lineHeld = s.t;
    if (back) o.winch = far ? 0 : -1;
    else if (!(l && l.mode === 'off' && (l.g || l.wet > .3)) && !(s.hung && s.hung.g) && !(s.tow)) o.winch = -1; /* wind in, unless somebody on the hook is stood on something or in the water with work to do */ return o;
  }
}); }
