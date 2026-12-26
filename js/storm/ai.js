// AI crew. Each half only does its own job, so it has to work with whoever holds the other one.
{
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), { LMIN, HOIST, FLY } = Rescue, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Where the rope should come down for someone on a ship: beside them in the open, or the nearest clear stretch of deck
function meet(v, p) { const l = v.local(p, V()); if (!v.open) return p; const o = v.open(l, V()), free = !v.covered(l) && !v.close(l, 1.2).some(b => b.crate); return free && Math.abs(l.z - o.z) < 1.5 ? v.world(l.x, l.y, l.z, V()) : v.world(o.x, o.y + 1, o.z, V()); }
class Mate {
  constructor(quick = 8) { this.n = 0; this.wait = 0; this.late = 0; this.quick = quick; }
  // The pilot has the stick, the pedals, the power and the winch. fly() decides the tilt it wants and where the nose should point; this turns that into the controls.
  pilot(s) { return s.as(s.focus, () => this.drive(s)); }
  drive(s) {
    if (s.boatmode) return this.helm(s);
    this.nose = null; const o = this.fly(s), h = s.heli, T = s.tip || { x: 0, y: 0 }, soft = v => v * (.45 + .55 * Math.abs(v)), K = this.quick, still = s.hold && Math.abs(o.x) + Math.abs(o.y) < .02;
    const stick = (want, now, most) => clamp(FLY.stick((now + (want - now) * Math.max(1, K / FLY.ease)) / most), -1, 1); const c = Math.cos(s.yaw), n = Math.sin(s.yaw), gk = 9.81 * (1 + FLY.push), wr = -(s.air.x * c - s.air.z * n) / gk, wp = (s.air.x * n + s.air.z * c) / gk; if (!still) { o.x = stick(soft(o.x) * .34 + wr, T.x, FLY.roll); o.y = stick(soft(o.y) * .36 + wp, T.y, FLY.pitch); } // and leans into whatever the wind is doing
    const sp = Math.hypot(h.v.x, h.v.z), out = s.swimmer.mode === 'off' || s.hung; let to = null; if (this.nose && this.nose.d > 13) to = Math.atan2(-this.nose.x, -this.nose.z); else if (this.keep === undefined) this.keep = s.yaw; if (to !== null) this.keep = to; // nose towards where it is going, and held there once it arrives
    const e = wrap(this.keep - s.yaw); o.yaw = clamp(-e * 1.5 - (s.yawR || 0) * .35, -1, 1) * (out ? .45 : sp > 6 ? 1 : .8); if (Math.abs(e) < .05) o.yaw = clamp(-(s.yawR || 0) * .5, -.3, .3); o.winch = this.reel(s); o.line = this.guide(s); return o;
  }
  // The guide line goes down when the hook will not stay near a swimmer on a deck
  guide(s) { const v = s.swimmer.g; if (s.line || !s.lines || s.boatmode || !s.loose || !v || !v.T || s.hung || s.lead) { this.far = 0; return false; } const gap = s.hookGap(), y = s.hook.y - s.swimmer.f.c.y; this.far = gap > 3.2 && gap < 14 && y > -2 ? (this.far || 0) + 1 : 0; if (this.far < 420) return false; this.far = 0; return true; }
  // Is it time to come up? Out of strength for another go, or nobody left to get
  spentUp(s) {
    const g = s.target(), need = d => ((d + 3) / 4.2 + 1.5) * 2 / s.wx.tire + .06; // grip it takes to bring someone up from here
    if (s.swimmer.mode === 'sill') this.tired = false; if (s.grip < need(s.L) && !(g && g.dist < 3 && s.grip > need(s.L) * .8)) this.tired = true; if (s.grip > .9) this.tired = false;
    return s.wantUp || s.carry || !g || !s.room || this.tired;
  }
  // The winch: down to whoever is next, up with whoever is on it, and otherwise the hook waits at hand height
  reel(s) {
    const sw = s.swimmer, h = s.heli, hp = s.hoistNow, g = s.target(); if (sw.mode === 'sill' || sw.mode === 'in' || sw.mode === 'out') return 0;
    if (s.loose) {
      const v = sw.g, at = v && v.open ? meet(v, sw.f.c) : sw.f.c; if (s.hung) return -1; if (flat(hp, at) > 14) return s.L > 6 ? -1 : 0;
      const slack = s.L - Math.hypot(hp.x - at.x, hp.y - at.y, hp.z - at.z); return slack > 2.5 ? -1 : slack < .6 ? 1 : 0;
    }
    if (this.spentUp(s)) return -1; const v = g.d.state === 'deck' && g.d.ves, spot = v ? meet(v, g.d.f.hip) : g.d.f.c; if (flat(spot, h.pos) > 18 && g.dist > 9) return -1;
    const wh = s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h, floor = g.d.state === 'raft' ? g.d.f.hip.y - .6 : v ? spot.y - 1.6 : wh; if (!sw.g && v && floor > sw.f.hip.y + .3) return -1; // came down beside the ship: back up and over the rail
    if (sw.g && !sw.g.raft && s.L > h.pos.y - sw.f.hip.y + 5) return 0; return (sw.g ? s.L < h.pos.y - floor + 1 : sw.wet < .35 || s.L < h.pos.y - wh + 1.5) ? s.L > h.pos.y - Math.min(floor, wh) + 7 ? 0 : 1 : 0;
  }
  // Flies to whoever is next, hangs still while the swimmer works, climbs over big waves, and ferries people to the lighthouse when the cabin is full
  fly(s) {
    const h = s.heli, sw = s.swimmer, o = { x: 0, y: 0, yaw: 0, up: 0 }, g = s.target(), c = Math.cos(s.yaw), n = Math.sin(s.yaw), base = s.wx.base ? 25 : 18, loose = s.loose;
    // Fly so that a point beside the door sits over (x, z), matching the speed of whatever is down there
    const go = (x, z, vx = 0, vz = 0, off = HOIST.x, stiff = .22) => {
      const dx = x - h.pos.x - off * c, dz = z - h.pos.z + off * n, ax = clamp(dx * stiff, -9, 9) - (h.v.x - vx) * 1.15, az = clamp(dz * stiff, -9, 9) - (h.v.z - vz) * 1.15; o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); this.nose = { x: x - h.pos.x, z: z - h.pos.z, d: Math.hypot(x - h.pos.x, z - h.pos.z) }; return Math.hypot(dx, dz);
    };
    const height = w => { o.up = Math.abs(w - h.pos.y) < 1.2 ? 0 : clamp((w - h.pos.y) * .24 - h.v.y * .1, -1, 1); };
    let want = base; const ship = s.tanker; if (ship && !ship.gone && flat(h.pos, ship.pos) < ship.half + 18) want = Math.max(want, ship.top(h.pos) + 8);
    if (s.warn) want = Math.max(want, h.pos.y + 6);
    // Time to drop people off?
    const aboard = s.aboard, coming = s.people.some(d => d.state === 'boarding' || d.state === 'leaving'), out = s.outside, hanging = s.carry || s.hung || (sw.mode !== 'sill' && !loose);
    if (s.base) {
      const need = aboard > 0 && !coming && (aboard >= s.cap || !out && !loose); this.late = need && hanging && !s.hung ? this.late + 1 : 0;
      const cold = s.wx.swim > 1.3 && loose && !(s.hung && aboard >= s.cap) && (sw.wet > .2 || sw.g && sw.g.T && sw.g.k > .62); // nobody lasts long in this water: the swimmer comes first
      if (need && !cold && (!hanging || s.hung || this.late > 900)) this.ferry = true; if (!aboard && !coming || cold && !s.onPad && flat(h.pos, s.base.pos) > 30) this.ferry = false;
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
    if (s.boatmode) return this.mariner(s);
    const sw = s.swimmer, h = s.heli, g = s.target(), o = { x: 0, y: 0, grab: false, clip: false, hold: !!(s.carry || s.tow) }, speed = Math.hypot(h.v.x, h.v.z), act = (++this.n % 24) === 0;
    const inside = p => { const v = sw.g; if (!v || !v.open) return p; const l = v.local(p, V()), w = Math.max(0, v.width(l.z) - 1.3); l.x = clamp(l.x, -w, w); l.z = clamp(l.z, 8 - v.half, v.half - 2); return v.world(l.x, l.y, l.z, V()); }; // never runs off the edge
    const toward = (p, k = 1) => { p = inside(p); const dx = p.x - sw.f.c.x, dz = p.z - sw.f.c.z, far = Math.hypot(dx, dz); let q = p; if (sw.g && sw.g.route && sw.g.T && far > 1.3) { if (!this.way || (this.wayT = (this.wayT || 0) - 1) < 0) { this.wayT = 15; this.way = sw.g.route(sw.g.local(sw.f.c, V()), sw.g.local(p, V()), V()); } q = sw.g.world(this.way.x, sw.g.level(this.way.x, this.way.z) + 1, this.way.z, V()); }
      const x = q.x - sw.f.c.x, z = q.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); k = Math.min(k, far * .7); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return far; };
    const sound = v => v && v.open && v !== s.base && v.tilt < .33 && v.k < (s.wx.swim > 1.3 ? .72 : .85); // still worth running about on
    if (sw.mode === 'sill') {
      if (!g || !s.room) return o;
      const v = g.d.state === 'deck' && g.d.ves, near = flat(v ? meet(v, g.d.f.hip) : g.d.f.c, h.point(V(HOIST.x, 0, 0), V())) < (v ? 3 : 6);
      if (near && s.grip > .98 && speed < 3.5 && s.above < 52) { this.wait += 1; if (this.wait > 25) { o.grab = true; this.wait = 0; } } else this.wait = 0; return o;
    }
    if (s.loose) return this.afoot(s, o, toward, sound, act);
    if (sw.mode !== 'off') return o;
    this.deep = Math.max(this.deep || 0, s.L); const up = () => { if (s.canClimb && act && !s.carry) { o.grab = true; this.deep = 0; } return o; };
    if (s.carry) { if (!s.latched && act) o.clip = true; return up(); } // clipped to the hook, so tired arms cannot lose them
    if (this.spentUp(s) || (this.deep > 4 && s.canClimb)) return up();
    if (sw.g && sound(sw.g) && s.people.some(d => d.state === 'deck')) { if (act) o.clip = true; return o; }
    if (sw.wet > .1 || sw.g || g.dist < 4) { const k = Math.max(1, Math.hypot(g.right, g.ahead)); o.x = g.right / k; o.y = g.ahead / k; }
    if (g.dist < g.reach + .8) o.hold = !s.spent; return o;
  }
// ---- The lifeboat ----
  // Shortest way round ships, rocks and wrecks, as the next point to steer for
  course(s, to, p = s.heli.pos, own) {
    const O = [], pad = own ? 1.2 : 5; if (own) O.push({ x: s.heli.pos.x, z: s.heli.pos.z, a: s.yaw, w: 3.3, l: 9 }); else for (const v of s.decks) if (!v.raft && !v.gone && !(v.T && v.k > 1.05)) O.push({ x: v.pos.x, z: v.pos.z, a: v.yaw, w: v.hw + (v.T ? 4 : 6.5), l: v.half + (v.T ? 4 : 5) }); if (!own) for (const b of s.boats) if (b.pos.y > -7) O.push({ x: b.pos.x, z: b.pos.z, a: Math.atan2(2 * (b.q.x * b.q.z + b.q.w * b.q.y), 1 - 2 * (b.q.x ** 2 + b.q.y ** 2)), w: 6.5, l: 15 });
    const loc = (o, q) => { const c = Math.cos(o.a), n = Math.sin(o.a), x = q.x - o.x, z = q.z - o.z; return [x * c - z * n, x * n + z * c]; }, wld = (o, x, z) => { const c = Math.cos(o.a), n = Math.sin(o.a); return { x: o.x + x * c + z * n, z: o.z - x * n + z * c }; };
    const cuts = (a, b) => O.some(o => { const [x0, z0] = loc(o, a), [x1, z1] = loc(o, b); let t0 = 0, t1 = 1; for (const [s, e, h] of [[x0, x1, o.w], [z0, z1, o.l]]) { const d = e - s; if (Math.abs(d) < 1e-6) { if (Math.abs(s) > h) return false; continue; } const u = (-h - s) / d, v = (h - s) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t0 < t1 - 1e-4; });
    for (const o of O) { const [x, z] = loc(o, to); if (Math.abs(x) < o.w + 1 && Math.abs(z) < o.l + 1) { const gx = o.w + 1.5 - Math.abs(x), gz = o.l + 1.5 - Math.abs(z), [px] = loc(o, p); to = gx < gz ? wld(o, (Math.abs(x) > 3 ? Math.sign(x) : Math.sign(px) || 1) * (o.w + 1.5), z) : wld(o, x, Math.sign(z) * (o.l + 1.5)); } }
    const me = { x: p.x, z: p.z }; for (const o of O) { const [x, z] = loc(o, me); if (Math.abs(x) < o.w && Math.abs(z) < o.l) { const gx = o.w - Math.abs(x), gz = o.l - Math.abs(z); Object.assign(me, gx < gz ? wld(o, Math.sign(x) * (o.w + .3), z) : wld(o, x, Math.sign(z) * (o.l + .3))); } }
    if (!cuts(me, to)) return { ...to, end: true }; const N = [me, to, ...O.flatMap(o => [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([i, j]) => wld(o, i * (o.w + pad), j * (o.l + pad))))], D = N.map(() => 1e9), B = [], done = new Set(); D[0] = 0;
    for (;;) { let k = -1; N.forEach((_, i) => { if (!done.has(i) && D[i] < 1e9 && (k < 0 || D[i] < D[k])) k = i; }); if (k < 0 || k === 1) break; done.add(k); N.forEach((q, i) => { if (done.has(i)) return; const d = D[k] + flat(N[k], q); if (d < D[i] && !cuts(N[k], q)) { D[i] = d; B[i] = k; } }); }
    if (D[1] >= 1e9) return { ...to, end: true }; let k = 1; while (B[k]) k = B[k]; return { ...N[k], end: k === 1 };
  }
  // Goes to whoever is nearest, stops a few metres short, waits for the swimmers, and takes people to the rock
  helm(s) {
    const h = s.heli, o = { x: 0, y: 0, yaw: 0, up: 0, winch: 0 }, free = s.swimmers.filter(d => d.mode === 'free' || d.mode === 'held'), lead = s.lead, near = (l, p) => l.reduce((a, b) => !a || flat(b.f.c, p) < flat(a.f.c, p) ? b : a, null), wet = s.people.filter(d => d.state === 'water' || d.state === 'hull' || d.state === 'raft'), dry = s.people.filter(d => d.state === 'deck'), busy = s.people.some(d => d.state === 'boarding' || d.state === 'leaving');
    // winch: down for a swimmer on the hook, back up with a catch, and left at the waterline for anyone in the sea
    if (s.hung || (lead && lead.mode === 'off')) { const up = s.hung || s.carry || s.wantUp || s.grip < .3, L = up ? s.C.reeled : 14.5; o.winch = clamp(L - s.L, -1, 1); } else if (!lead) o.winch = clamp(12.5 - s.L, -1, 1);
    const aboard = s.aboard, full = aboard && s.base && !free.length && !(lead && lead.mode === 'off') && (aboard >= s.cap || !wet.length && !dry.length || this.ferry && s.onPad); this.ferry = !!full || (this.ferry && aboard > 0 && !free.length);
    let to, r = 0, soft = 6; if (this.ferry && s.base) { const b = s.base, l = b.local(h.pos, V()), sd = l.x < 0 ? -1 : 1; to = b.world(sd * (b.hw + 8.5), 0, 0, V()); r = 2.5; }
    else if (busy) return this.brake(s, o); else if (lead && lead.mode === 'off') return this.brake(s, o);
    else if (free.length) { const g = s.focus; to = g.f.c; r = 9; }
    else { const g = near(wet, h.pos) || near(dry, h.pos); if (!g) return this.brake(s, o); to = g.f.c; r = 9; if (g.state === 'deck') { const v = g.ves, l = v.local(g.f.hip, V()), m = v.local(h.pos, V()); to = v.world((m.x < 0 ? -1 : 1) * (v.hw + 10), 0, clamp(l.z, 8 - v.half, v.house.z0 - 14), V()); r = 4; } }
    if (!this.at || (this.atT = (this.atT || 0) - 1) < 0) { this.at = this.course(s, { x: to.x, z: to.z }); this.atT = 20; } const q = this.at, far = q.end ? flat(q, h.pos) - r : 40; if (q.end && flat(to, h.pos) < r + 1.5) return this.brake(s, o);
    const e = wrap(Math.atan2(-(q.x - h.pos.x), -(q.z - h.pos.z)) - s.yaw), u = s.speed || 0; o.yaw = clamp(-e * 1.6 - (s.yawR || 0) * .5, -1, 1); let want = clamp(far * .42, 1.2, 13) * Math.max(0, Math.cos(e)) ** 1.5; if (Math.abs(e) > 1.2) want = 0;
    const f = V(0, 0, -1).applyQuaternion(h.q); for (const d of [...s.people, ...s.swimmers]) if (d.p.hL.w && d.wet > .1) { const x = d.f.c.x - h.pos.x, z = d.f.c.z - h.pos.z, a = x * f.x + z * f.z, c = Math.abs(-x * f.z + z * f.x); if (a > 0 && a < 26 && c < 5.5) want = Math.min(want, Math.max(0, (a - 11) * .5)); } // slows right down for people in the water
    o.up = clamp((want - u) * .45, -1, 1); return o;
  }
  brake(s, o) { const u = s.speed || 0; o.up = Math.abs(u) > 1 || !s.hold ? clamp(-u * .5, -1, 1) : 0; if (Math.abs(o.up) < .05) o.up = 0; return o; }
  // Dives off the lifeboat for the nearest person, swims them back, and goes again
  mariner(s) {
    const sw = s.swimmer, h = s.heli, o = { x: 0, y: 0, grab: false, clip: false, hold: !!s.tow }, act = (++this.n % 24) === 0, taken = d => s.swimmers.some(m => m !== sw && m.own.goal === d && m.mode !== 'sill'), wet = s.people.filter(d => (d.state === 'water' || d.state === 'raft') && !taken(d)).sort((a, b) => flat(a.f.c, sw.f.c) - flat(b.f.c, sw.f.c)), g = wet[0], door = h.point(V(s.C.beam + .6, 0, 3), V()), left = h.point(V(-s.C.beam - .6, 0, 3), V()), side = flat(left, sw.f.c) < flat(door, sw.f.c) ? left : door, home = flat(sw.f.c, h.pos); sw.own.goal = g;
    const toward = p => { const x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1; o.x = x / l; o.y = -z / l; return l; }, own = sw.own;
    if (sw.mode === 'sill') { const ok = g && s.room && s.grip > .95 && flat(g.f.c, h.pos) < 21 / s.wx.swim ** .5 && Math.hypot(h.v.x, h.v.z) < 5 && !(s.tanker && !s.tanker.gone && s.tanker.k > .9 && flat(g.f.c, s.tanker.pos) < 20); this.wait = ok ? this.wait + 1 : 0; o.clipHold = this.wait > 20; return o; }
    if (sw.mode === 'off') { if (act && (s.canClimb || sw.wet > .2)) o[s.canClimb ? 'grab' : 'clip'] = true; return o; } if (sw.mode !== 'free' || own.dive) return o; if (own.fade !== null) { o.grab = o.clip = act; return o; }
    if (sw.g && sw.g.railed) { const v = sw.g, l = v.local(sw.f.hip, V()), w = v.width(l.z), to = V((l.x < 0 ? -1 : 1) * (w - 1.2), 0, clamp(l.z, 12 - v.half, v.house.z0 - 16)); o.hold = !!s.tow; if (w - Math.abs(l.x) < 2 && l.y < 3) { if (act) o.grab = true; } toward(v.world(...v.route(l, to, V()).toArray(), V())); return o; } // washed onto a ship: over the rail again
    if (home > 32 && act && s.t - own.flareT > 15) o.flare = true;
    const round = p => toward(this.course(s, { x: p.x, z: p.z }, sw.f.c, true)); // swims round their own boat, not into it
    if (s.tow) { toward(side); if (own.float) { if (s.grip > .8 && act) o.float = true; } else if (own.ring && s.grip < .22 * s.wx.swim ** .5 + .06 && home > 7 && act) o.float = true; return o; }
    const back = !g || !s.room || s.grip < Math.max(.3, home / 3.2 / s.wx.tire * s.wx.swim * .6 + .12) || flat(g.f.c, sw.f.c) > 34 || flat(g.f.c, h.pos) > 48; if (own.float) { if ((s.grip > .85 || home < 9) && act) o.float = true; } else if (own.ring && s.grip < .2 * s.wx.swim ** .5 + .06 && home > 8 && act) o.float = true;
    if (back) { toward(side); if (s.byDoor(sw) && act) o.grab = true; return o; }
    if (flat(g.f.c, sw.f.c) < 2.6) { toward(g.f.c); o.hold = !s.spent; } else round(g.f.c); return o;
  }
  // ---- On foot ----
  afoot(s, o, toward, sound, act) {
    const sw = s.swimmer, hook = s.hook, hp = s.hoistNow, v = sw.g, at = v && v.open ? meet(v, sw.f.c) : sw.f.c, away = flat(hp, at) > 14, gap = s.hookGap(), low = v && v.open && hook.y - at.y < 3 && !away ? hook : at, own = sw.own;
    if (away && act && s.t - own.flareT > 15 && flat(hp, sw.f.c) > 24) o.flare = true; // brings the helicopter back
    if (sw.wet > .3 && act && (own.float ? s.grip > .85 && gap < 7 || gap < 2.4 && !s.hung : own.ring && s.grip < .5 && gap > 5)) o.float = true; if (own.fade !== null) { o.clip = act; return o; } if (sw.wet > .3 && act && own.ring && !own.float && s.grip > .6 && s.wx.swim < 1.3 && s.floating()) o.float = true; // rests on the ring while there is time
    const list = s.people.filter(d => d.state === 'deck' && d.g && d.ves === v).sort((a, b) => a.f.c.distanceTo(sw.f.c) - b.f.c.distanceTo(sw.f.c)), next = list[0], take = (d, r) => { if (toward(d.f.c) < r + .8) o.hold = !s.spent; };
    if (v === s.base && s.base || !sound(v) || (!s.tow && !next)) { // nothing left to do here: back on the rope
      const full = s.aboard >= s.cap; // nobody goes on the hook if there is no seat for them: it would be blocked when the swimmer needs it
      if (s.tow && (full && !away && gap < 6 || sw.wet > .3 && s.grip < .3)) { o.hold = false; return o; }
      if (s.tow && !away && gap < 2.4 && !s.hung && act) o.clip = true; else if (s.tow) toward(low); else { if (sw.wet > .2 || gap > 1.6) toward(low); if (act && gap < 2.5 && !s.hung) o.clip = true; } return o;
    }
    if (v.fronts && v.fronts.some(f => { const l = v.local(sw.f.hip, V()), far = v.width(l.z) - f.sd * l.x - f.d; return far > -4 && far < 9 && Math.abs(f.z - l.z) < f.w + 2 && !v.lee(l.x, f.lvl, l.z); }) && s.graspable('L')) { o.x = o.y = 0; if (!s.tow) o.handL = o.handR = true; else o[s.arm.L ? 'handR' : 'handL'] = o[s.arm.L ? 'handL' : 'handR'] = true; o.hold = false; return o; } // hangs on while a sea goes by
    if (s.line && (s.hauling || s.lineNear() >= 0) && !s.arm.R && !s.hung && !s.lead && gap > 2.2 && s.grip > .3 && (s.tow || !next)) { o.handR = true; if (s.tow) { o.handL = true; o.hold = false; } }
    const there = p => v.open && flat(p, meet(v, p)) < 3; // people already waiting where the rope will come down
    if (s.tow && away && there(sw.f.c) && list.some(d => !there(d.f.c))) { o.hold = false; return o; }
    if (s.tow) { if (gap < 2.4 && !s.hung && (s.aboard < s.cap || v.k < .4)) { toward(hook); if (act) o.clip = true; } else toward(low); }
    else if (next && !(s.hung && s.L < 3 && !s.room)) take(away || s.hung ? list.find(d => !there(d.f.c)) || next : next, 1.7);
    return o;
  }
}
globalThis.Mate = Mate;
}
