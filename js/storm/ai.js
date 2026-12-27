// AI crew. Each half only does its own job, so it has to work with whoever holds the other one.
{
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), { LMIN, HOIST, FLY } = Rescue, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z); const WET = { water: 1, hull: 1, raft: 1 }; /* who a rescuer out of the basket swims to */
// Where the rope should come down for someone on a ship: beside them in the open, or the nearest clear stretch of deck
function meet(v, p) { const l = v.local(p, V()); if (!v.open) return p; const o = v.open(l, V()), free = !v.covered(l) && !v.close(l, 1.2).some(b => b.crate); return free && Math.abs(l.z - o.z) < 1.5 ? v.world(l.x, l.y, l.z, V()) : v.world(o.x, o.y + 1, o.z, V()); }
class Mate {
  constructor(quick = 8) { this.n = 0; this.wait = 0; this.late = 0; this.quick = quick; }
  // The pilot has the stick, the pedals, the power and the winch. fly() decides the tilt it wants and where the nose should point; this turns that into the controls.
  pilot(s) { return s.as(s.focus, () => this.drive(s)); }
  drive(s) {
    this.nose = null; const o = this.fly(s), h = s.heli, T = s.tip || { x: 0, y: 0 }, soft = v => v * (.45 + .55 * Math.abs(v)), K = this.quick, still = s.hold && Math.abs(o.x) + Math.abs(o.y) < .02;
    const stick = (want, now, most) => clamp(FLY.stick((now + (want - now) * Math.max(1, K / FLY.ease)) / most), -1, 1); const c = Math.cos(s.yaw), n = Math.sin(s.yaw), gk = 9.81 * (1 + FLY.push), wr = -(s.air.x * c - s.air.z * n) / gk, wp = (s.air.x * n + s.air.z * c) / gk; if (!still) { o.x = stick(soft(o.x) * .34 + wr, T.x, FLY.roll); o.y = stick(soft(o.y) * .36 + wp, T.y, FLY.pitch); } // and leans into whatever the wind is doing
    const sp = Math.hypot(h.v.x, h.v.z), out = s.swimmer.mode === 'off' || s.hung; let to = null; if (this.nose && this.nose.d > 13) to = Math.atan2(-this.nose.x, -this.nose.z); else if (this.keep === undefined) this.keep = s.yaw; if (to !== null) this.keep = to; // nose towards where it is going, and held there once it arrives
    const e = wrap(this.keep - s.yaw); o.yaw = clamp(-e * 1.5 - (s.yawR || 0) * .35, -1, 1) * (out ? .45 : sp > 6 ? 1 : .8); if (Math.abs(e) < .05) o.yaw = clamp(-(s.yawR || 0) * .5, -.3, .3); o.winch = this.reel(s); o.line = this.guide(s); return o;
  }
  ashore(s) { return !!s.base && s.loose && s.swimmer.g === s.base && !s.tow; } // a new swimmer waiting on the pad
  // The guide line goes down when the hook will not stay near a swimmer on a deck
  guide(s) { if (this.led) { const w = !!this.wantLine; this.wantLine = false; return w; } if (s.rig) return false; const v = s.swimmer.g; if (s.line || !s.lines || !s.loose || !v || !v.T || s.hung || s.lead) { this.far = 0; return false; } const gap = s.hookGap(), y = s.hook.y - s.swimmer.f.c.y; this.far = gap > 3.2 && gap < 14 && y > -2 ? (this.far || 0) + 1 : 0; if (this.far < 420) return false; this.far = 0; return true; }
  // Is it time to come up? Out of strength for another go, or nobody left to get
  spentUp(s) {
    const g = this.aimAt(s), need = d => ((d + 3) / 4.2 + 1.5) * 2 / s.wx.tire + .06; // grip it takes to bring someone up from here
    if (s.swimmer.mode === 'sill') this.tired = false; if (s.grip < need(s.L) && !(g && g.dist < 3 && s.grip > need(s.L) * .8)) this.tired = true; if (s.grip > .9) this.tired = false;
    return s.wantUp || s.carry || !g || !s.room || this.tired;
  }
  // Someone has just been taken hold of on the wire: the winch waits while the strop goes round them, unless the swimmer is tiring
  fitting(s) { const c = s.carry; if (!c || c.own || s.latched || c.strop >= 1 || s.grip < .3) { this.fitD = c; return false; } if (this.fitD !== c || this.fitT === undefined) { this.fitD = c; this.fitT = s.t; } return s.t - this.fitT < 4.5; }
  // How hard to lean on the stick to arrive at arm's length from someone without running into them, and when to take hold: only once the two are all but still. In a sea that never settles it has to do sooner or later
  ease(s, d, stop, top) { const f = d.f.c, c = s.swimmer.f.c, far = Math.hypot(f.x - c.x, f.z - c.z); return clamp((far - stop) * 1.5 / top, 0, 1); }
  gentle(s, d, reach) { const a = s.swimmer.f, n = a.c.distanceTo(d.f.c); if (n > reach) { this.closeT = s.t; return false; } const v = Math.hypot(a.v.x - d.f.v.x, a.v.z - d.f.v.z); return v < .4 + Math.max(0, s.t - (this.closeT ?? s.t) - 1.5) * .5; }
  // With no other person in the helicopter, the rescuers work the winch from where they are. What is left for the AI is what nobody could want otherwise: bringing in an empty hook, or someone in a strop once the crew are all aboard
  handsOff(s) {
    const man = d => this.man(d), up = s.swimmers.filter(d => man(d) && d.mode !== 'dead'), l = s.lead && (s.lead.mode === 'off' || s.lead.mode === 'skid') ? s.lead : null; if (l ? !man(l) : !up.length) return null; /* an AI rescuer on the hook, or no people left out there: as usual */
    if (this.reelTo) { const w = this.reelTo; if (w < 0 ? s.L < LMIN + .4 || !l && !s.hung && s.L < s.C.home + 1 : s.L > 50) this.reelTo = 0; if (s.t - (s.handT ?? -9) < 5) this.reelTo = 0; return w; } if (s.t - (s.handT ?? -9) < 5) { this.rise = false; return 0; }
    if (l) { if (s.wantUp) this.rise = true; if (this.rise && s.L < LMIN + .4) this.rise = false; return this.rise ? -1 : 0; } this.rise = false; const out = up.filter(d => !s.seated(d)); if (!out.length) return s.L > s.C.home + 1 ? -1 : 0;
    return !s.hung && s.L > 6 && (this.order && this.order.kind === 'base' || Math.min(...out.map(d => flat(d.f.c, s.hoistNow))) > 20) ? -1 : 0;
  }
  // The winch: down to whoever is next, up with whoever is on it, and otherwise the hook waits at hand height
  aimAt(s) { return s.target(); }
  // Someone standing on the skid: the winch gives them a moment to get their balance before it pays out, and does not send them straight down again when they have just come up
  skidWait(s, sw) { return sw.mode === 'skid' && (!!sw.own.skidUp || s.t - sw.own.skidT < .9); }
  reel(s) {
    if (this.man) { const w = this.handsOff(s); if (w !== null) return w; }
    if (this.led) { if (!s.lead && !s.hung && s.L > s.C.home + 1 && (this.ashore(s) || s.swimmers.every(d => d.mode === 'dead' || s.seated(d)))) return -1; return this.reelLed(s); }
    if (!s.lead && !s.hung && s.L > s.C.home + 1 && (this.ashore(s) || s.swimmers.every(d => d.mode === 'dead' || s.seated(d)))) return -1; // nobody on it: wind it in, ready for the next to go out
    if (s.rig) return this.rigReel(s);
    const sw = s.swimmer, h = s.heli, hp = s.hoistNow, g = this.aimAt(s); if (sw.mode === 'sill' || sw.mode === 'in' || sw.mode === 'out' || this.skidWait(s, sw)) return 0;
    if (s.loose) {
      const v = sw.g, at = v && v.open ? meet(v, sw.f.c) : sw.f.c; if (s.hung) return -1; if (flat(hp, at) > 14) return s.L > 6 ? -1 : 0;
      const slack = s.L - Math.hypot(hp.x - at.x, hp.y - at.y, hp.z - at.z); return slack > 2.5 ? -1 : slack < .6 ? 1 : 0;
    }
    if (this.fitting(s)) return 0; if (this.spentUp(s)) return -1; const v = g.d.state === 'deck' && g.d.ves, spot = v ? meet(v, g.d.f.hip) : g.d.f.c; if (flat(spot, h.pos) > 18 && g.dist > 9) return -1;
    const wh = s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h, floor = g.d.state === 'raft' ? g.d.f.hip.y - .6 : v ? spot.y - 1.6 : wh; if (!sw.g && v && floor > sw.f.hip.y + .3) return -1; // came down beside the ship: back up and over the rail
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
    const height = w => { o.up = Math.abs(w - h.pos.y) < 1.2 ? 0 : clamp((w - h.pos.y) * .24 - h.v.y * .1, -1, 1); };
    let want = base; const ship = s.tanker; if (ship && !ship.gone && flat(h.pos, ship.pos) < ship.half + 18) want = Math.max(want, ship.top(h.pos) + 11); if (s.town) want = Math.max(want, s.town.top(h.pos) + 10); /* over the roofs, the wires and the church spire */
    if (s.warn) want = Math.max(want, h.pos.y + 6);
    const home = s.base && (sw.mode === 'dead' || this.ashore(s)); if (home) { const b = s.base, p = b.world(0, 0, b.pad, V()), far = go(p.x, p.z, 0, 0, 0, .3), gap = h.pos.y - p.y; if (far < 4 || gap < 11 && far < 7) o.up = clamp((4.4 - gap) * .22 - h.v.y * .05, -.5, 1); else height(Math.max(want, p.y + (far < 45 ? 14 : 8))); return o; } if (sw.mode === 'dead') { height(want); return o; }
    if (this.led) return this.flyLed(s, o, { go: (x, z, off = 0, k) => go(x, z, 0, 0, off, k), height, want, base, travel: (p, y, off = 0) => { height(Math.max(y, want)); return go(p.x, p.z, 0, 0, off, .3); } });
    // Time to drop people off?
    const aboard = s.aboard, coming = s.people.some(d => d.state === 'boarding' || d.state === 'leaving'), out = s.outside, hanging = s.carry || s.hung || (sw.mode !== 'sill' && !loose);
    if (s.base) {
      const need = aboard > 0 && !coming && (aboard >= s.cap || !out && !loose); this.late = need && hanging && !s.hung ? this.late + 1 : 0;
      const cold = s.wx.swim > 1.3 && loose && !(s.hung && aboard >= s.cap) && (sw.wet > .2 || sw.g && sw.g.T && sw.g.k > .62); // nobody lasts long in this water: the swimmer comes first
      if (s.fuel < flat(h.pos, s.base.pos) / 9 + 50) this.thirst = true; else if (s.fuel > s.fuelMax * .9) this.thirst = false; const dry = this.thirst && (!hanging || s.hung || s.fuel < flat(h.pos, s.base.pos) / 9 + 25); // enough left to get back to the pad, and no more
      if (need && !cold && (!hanging || s.hung || this.late > 900) || dry) this.ferry = true; if (!dry && (!aboard && !coming || cold && !s.onPad && flat(h.pos, s.base.pos) > 30)) this.ferry = false;
      if (this.ferry) {
        const b = s.base, p = b.world(0, 0, b.pad, V()), far = go(p.x, p.z, 0, 0, 0, .3), gap = h.pos.y - p.y; if (far < 4 || (gap < 11 && far < 7)) o.up = clamp((4.4 - gap) * .22 - h.v.y * .05, -.5, 1); else height(Math.max(want, p.y + (far < 45 ? 14 : 8))); return o;
      }
      if (h.pos.y - s.base.pos.y < 9 && flat(h.pos, s.base.pos) < 26) { o.up = 1; return o; } // straight up off the pad first
    }
    height(want);
    if (loose && !s.hung) { // keep the hook, not just the door, where the swimmer can reach it: the wind carries the rope sideways
      const at = sw.g && sw.g.open ? meet(sw.g, sw.f.c) : sw.f.c, k = s.hook, d = this.drift || (this.drift = V()), low = Math.abs(k.y - at.y) < 6; d.x += ((low ? k.x - s.hoistNow.x : 0) - d.x) * .03; d.z += ((low ? k.z - s.hoistNow.z : 0) - d.z) * .03; const l = Math.hypot(d.x, d.z), m = l > 8 ? 8 / l : 1, x = at.x - d.x * m, z = at.z - d.z * m;
      const was = { ...o }, far = go(x, z, 0, 0, HOIST.x, .3); if (far < 1.2 && s.hold) { o.x = was.x; o.y = was.y; } return o;
    }
    const busy = s.carry || s.hung || (sw.mode !== 'sill' && (s.grip < .2 || !g || s.L < LMIN + 1.5 && s.grip < .9));
    if (g && !busy) { const v = g.d.state === 'deck' && g.d.ves, p = v ? meet(v, g.d.f.hip) : g.d.f.c, was = { ...o }, far = go(p.x, p.z); if (far <= (v ? .9 : 2.5) && s.hold) { o.x = was.x; o.y = was.y; } }
    else if (!s.hold) { o.x = clamp(-(h.v.x * c - h.v.z * n) * .5, -1, 1); o.y = clamp((h.v.x * n + h.v.z * c) * .5, -1, 1); }
    return o;
  }
  // Waits on the sill for a decent hover and goes down. In the water it stays on the rope. On a deck it unhooks, runs, and sends people up one at a time.
  swimmer(s) {
    if (this.ashore(s)) { // on the pad with a fresh suit on: out to the doorway when the helicopter comes down
      const sw = s.swimmer, o = { x: 0, y: 0, grab: false, clip: false, hold: false }, act = (++this.n % 24) === 0, gap = s.doorGap(sw), p = s.heli.point(V(2.6, -1, .3), V()), x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), k = Math.min(1, l * .7);
      if (s.downT !== null || l > 16 || s.heli.pos.y - sw.f.c.y > 8) return o; if (gap < 2.9) { o.grab = act; if (gap < 1.6) return o; } o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return o;
    }
    if (this.led) { const o = this.swimLed(s); if (o) return o; } else if (s.swimmer.own.led) s.swimmer.own.led = null;
    if (s.rig) return this.rigSwim(s);
    const sw = s.swimmer, h = s.heli, g = this.aimAt(s), o = { x: 0, y: 0, grab: false, clip: false, hold: !!(s.carry || s.tow) }, speed = Math.hypot(h.v.x, h.v.z), act = (++this.n % 24) === 0;
    const inside = p => { const v = sw.g; if (!v || !v.open) return p; const l = v.local(p, V()), w = Math.max(0, v.width(l.z) - 1.3); l.x = clamp(l.x, -w, w); l.z = clamp(l.z, 8 - v.half, v.half - 2); return v.world(l.x, l.y, l.z, V()); }; // never runs off the edge
    const toward = (p, k = 1) => { p = inside(p); const dx = p.x - sw.f.c.x, dz = p.z - sw.f.c.z, far = Math.hypot(dx, dz); let q = p; if (sw.g && sw.g.route && sw.g.T && far > 1.3) { if (!this.way || (this.wayT = (this.wayT || 0) - 1) < 0) { this.wayT = 15; this.way = sw.g.route(sw.g.local(sw.f.c, V()), sw.g.local(p, V()), V()); } q = sw.g.world(this.way.x, sw.g.level(this.way.x, this.way.z) + 1, this.way.z, V()); }
      const x = q.x - sw.f.c.x, z = q.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); k = Math.min(k, far * .7); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return far; };
    const sound = v => v && v.open && v !== s.base && v.tilt < .33 && v.k < (s.wx.swim > 1.3 ? .72 : .85); // still worth running about on
    if (sw.mode === 'sill') {
      if (!g || !s.room) return o; if (s.basket && g.d.state !== 'deck' && !s.steady(sw)) { if (this.led && this.order && this.order.kind !== 'back') this.done(s, 'Basket swinging', { kind: 'back' }); return o; } /* nobody can be got into it out there alone: no use going down */
      const v = g.d.state === 'deck' && g.d.ves, near = flat(v ? meet(v, g.d.f.hip) : g.d.f.c, h.point(V(HOIST.x, 0, 0), V())) < (v ? s.town ? 4.8 : 3 : 6);
      if (near && s.grip > .98 && speed < 3.5 && s.above < 52) { this.wait += 1; if (this.wait > 25) { o.grab = true; this.wait = 0; } } else this.wait = 0; return o;
    }
    if (sw.mode === 'skid') { if (act && (sw.own.skidUp || !g || !s.room || this.spentUp(s))) { o.grab = true; this.deep = 0; } return o; } /* on the skid: in through the door when they have come up, and otherwise they wait there for the winch */
    if (s.loose) return this.afoot(s, o, toward, sound, act);
    if (sw.mode !== 'off') return o;
    this.deep = Math.max(this.deep || 0, s.L); const up = () => { if (s.canClimb && act && !s.carry) { o.grab = true; this.deep = 0; } return o; };
    if (s.carry) { if (!s.latched) { o.clipHold = true; if (act) o.clip = true; } return up(); } // clipped to the hook, so tired arms cannot lose them
    if (s.basket) { // sat in the basket: out of it wherever it can be loaded, and otherwise it is the way home
      const L = sw.own.led, mine = d => !(L && (L.idle || L.only && L.only !== d)), v = sw.g; o.hold = false; if (!v && sw.wet <= .1 && !(s.sat > .6)) return this.deep > 4 || this.spentUp(s) ? up() : o; /* on the way down, or up: in at the door when it gets there */
      const work = !this.spentUp(s) && (v ? v !== s.base && !v.raft && s.people.some(d => d.state === 'deck' && d.ves === v && mine(d)) : s.steady(sw) && s.people.some(d => WET[d.state] && !d.snag && mine(d) && d.f.c.distanceTo(sw.f.c) < 8));
      if (work) { if (act) o.clip = true; return o; } return up();
    }
    if (this.spentUp(s) || (this.deep > 4 && s.canClimb)) return up();
    if (sw.g && !s.town && sound(sw.g) && s.people.some(d => d.state === 'deck')) { if (act) o.clip = true; return o; } // on a ship there is a deck to run about on; on a roof the rope is the way off again
    if (sw.wet > .1 || sw.g || g.dist < 4) { const n = Math.hypot(g.right, g.ahead) || 1, k = Math.max(n < 1 ? 0 : 1 / n, 0) * (n < 1 ? 1 : this.ease(s, g.d, 1.15, 3.4)); o.x = g.right * k; o.y = g.ahead * k; }
    if (this.gentle(s, g.d, Math.min(g.reach, 2.1) - .1)) o.hold = !s.spent; return o;
  }
  // ---- On foot ----
  afoot(s, o, toward, sound, act) {
    const sw = s.swimmer, hook = s.hook, hp = s.hoistNow, v = sw.g, at = v && v.open ? meet(v, sw.f.c) : sw.f.c, away = flat(hp, at) > 14, gap = s.hookGap(), low = v && v.open && hook.y - at.y < 3 && !away ? hook : at, own = sw.own;
    if (away && act && s.t - own.flareT > 15 && flat(hp, sw.f.c) > 24) o.flare = true; // brings the helicopter back
    if (sw.wet > .3 && act && (own.float ? s.grip > .85 && gap < 7 || gap < 2.4 && !s.hung : own.ring && s.grip < .5 && gap > 5)) o.float = true; if (own.fade !== null) { o.clip = act; return o; } if (sw.wet > .3 && act && own.ring && !own.float && s.grip > .6 && s.wx.swim < 1.3 && s.floating()) o.float = true; // rests on the ring while there is time
    if (v && v.T && v.covered) { const l = v.local(sw.f.c, V()); if (l.y > 11.5 && v.covered(l)) { const x = (l.x < 0 ? -1 : 1) * (Rescue.ROOM.x + 3); this.way = V(x, 0, l.z); this.wayT = 15; toward(v.world(x * 1.5, l.y, l.z, V())); return o; } } // came down on the control room roof: off the side of it
    const L = own.led, list = s.people.filter(d => d.state === 'deck' && d.g && d.ves === v && !(L && (L.idle || L.only && L.only !== d))).sort((a, b) => a.f.c.distanceTo(sw.f.c) - b.f.c.distanceTo(sw.f.c)), next = list[0], take = (d, r) => { toward(d.f.c, this.ease(s, d, 1.15, sw.g ? 5.8 : 3.4)); if (this.gentle(s, d, r)) o.hold = !s.spent; }; /* slows down, stops an arm's length off, then takes hold */
    if (s.basket && !v) { // in the water with the basket down: whoever is nearest goes in it, then the next
      const full = s.hung2 || s.aboard + (s.hung ? 1 : 0) >= s.cap; if (s.tow) { if (full) { o.hold = false; return o; } toward(hook); if (gap < 2.4) { o.clipHold = true; if (act) o.clip = true; } return o; }
      if (!full && gap < 12 && !away) { let b = null, bn = 26; for (const d of s.people) if (WET[d.state] && !d.snag && !(L && (L.idle || L.only && L.only !== d))) { const n = d.f.c.distanceTo(sw.f.c); if (n < bn) { bn = n; b = d; } } if (b) { take(b, 1.9); return o; } }
      if (!away && gap < 30) { if (gap > 1.4) toward(hook); if (act && gap < 2.5 && !s.hung) o.clip = true; return o; } /* nobody else in reach: back to the basket and into it */
    }
    const fits = s.basket ? !s.hung2 && s.aboard + (s.hung ? 1 : 0) < s.cap : !s.hung; // room on the hook for whoever is in hand
    if (this.led && s.basket && s.tow && fits && gap < 2.8 && !s.steady(sw) && !(this.note && this.note.text === 'Basket swinging' && s.t - this.note.t < 12)) this.note = { t: s.t, text: 'Basket swinging' }; // stood beside it with someone in hand: the pilot has to set it down
    if (v === s.base && s.base || !sound(v) || (!s.tow && !next)) { // nothing left to do here: back on the rope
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
    else if (next && !(s.hung && s.L < 3 && !s.room)) take(away || s.hung ? list.find(d => !there(d.f.c)) || next : next, 1.7);
    return o;
  }
}
// Someone in a net or shut in a car: once alongside, the knife comes out, whatever else the swimmer was about to do
{ const swim = Mate.prototype.swimmer; Mate.prototype.swimmer = function (s) { const o = swim.call(this, s); if (o && !s.carry && !s.tow && s.snagNear()) { o.clipHold = true; o.clip = false; o.grab = false; } return o; }; }
Mate.meet = meet; globalThis.Mate = Mate;
}
