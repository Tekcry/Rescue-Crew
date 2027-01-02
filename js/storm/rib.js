// The rescue boat: a small inflatable with a hard hull, for the flooded town. A place each for up to four crew: the wheel, the bow and one a side, with room in the stern for four people off a roof or out of the water.
// It is moored at a wharf under the relief hill. People brought back to the wharf are as safe as those the helicopter sets down on the pad.
// Same sums on every computer: no Math.random, no ** and nothing here knows about drawing.
(function () {
const { Sim, Ship, DT, clamp, MISSIONS, _ } = Rescue, { V, Q, UP, G, Rigid } = _, W = {}, W2 = {}, t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), fw = V(), rt = V();
const box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });
const HALF = 3.2, BEAM = 1.34, TUBE = .42, DECK = .1, RIM = .44, MASS = 1000, TOP = 4.4; // half its length and width, the tubes round it, the height of the floor and of the tubes, and the push of the engine
const PTS = [-2.5, -.9, .9, 2.7].flatMap(z => [-1, 1].map(s => V(s * (z < -2 ? .7 : 1.02), -.12, z)));
const HELM = V(0, .78, .5), WHEEL = V(0, 1.02, -.1), POSTS = [HELM, V(0, DECK, -2.05), V(-.56, DECK, -1.1), V(.56, DECK, -1.1)], SEATS = [V(-.92, .66, 1.45), V(.92, .66, 1.45), V(-.92, .66, 2.3), V(.92, .66, 2.3)]; // the crew: wheel, bow, port, starboard. The rescued sit on the tubes in the stern, two a side
const RINGN = 12, REACH = 15; // the ring on its line: joints in the line, and how much of it there is

class Rib extends Rigid {
  constructor(x, y, z, yaw) {
    super(MASS, V(3300, 3500, 760), V(x, y, z)); Object.assign(this, { kind: 'rib', rib: true, half: HALF, hw: BEAM, span: 4.4, tall: 1.2, solid: [box(-.34, .34, 0, 1.0, -.5, -.02, { console: 1 })], cargo: [], home: V(x, 0, z), berth: V(x, y, z), yaw0: yaw, n: V(0, 1, 0), qi: Q(), pp: V(), pq: Q(), sp: V(), sq: Q(), sqi: Q(), tilt: 0, k: 0, quake: 0, helm: null, thr: 0, want: null, tied: true, hold: V(x, 0, z), speed: 0, turn: 0, bumpT: -9, wetK: 0, lo: [] });
    this.q.setFromAxisAngle(UP, yaw); this.pp.copy(this.pos); this.pq.copy(this.q); this.done();
  }
  // How wide it is at a point along it: straight sides, and a rounded bow
  width(z) { if (Math.abs(z) > HALF) return 0; const u = clamp((-1.3 - z) / (HALF - 1.3), 0, 1); return BEAM * Math.sqrt(1 - u * u * .93); }
  floor(x, y, z) { const w = this.width(z); return Math.abs(x) > w || Math.abs(z) > HALF ? -99 : Math.abs(x) > w - TUBE || z < -HALF + TUBE ? RIM : DECK; }
  level() { return RIM; }
  railed() { return false; } lee() { return false; } covered() { return false; } slope() { return 0; } open(l, o) { return o.copy(l); } route(a, b, o) { return o.copy(b); } top() { return this.pos.y + 1; }
  close(l, r = 0) { const b = this.solid[0]; return l.x > b.x0 - r - .5 && l.x < b.x1 + r + .5 && l.z > b.z0 - r - .5 && l.z < b.z1 + r + .5 && l.y < b.y1 + r + .5 ? this.solid : []; }
  // Near enough to the side to go over it
  edge(l) { const w = this.width(l.z), x = w - Math.abs(l.x), b = HALF + l.z, s = HALF - l.z, e = Math.min(x, b, s); if (e > .5) return null; l.nx = e === x ? l.x < 0 ? -1 : 1 : 0; l.nz = e === x ? 0 : e === b ? -1 : 1; return l; }
  out(p, r, n) {
    if (Math.abs(p.z) > HALF + r || p.y > 1.05 + r || p.y < -.55) return 0; const w = this.width(clamp(p.z, -HALF, HALF)), ax = Math.abs(p.x), b = this.solid[0]; if (ax > w + r) return 0;
    if (p.y > DECK + r * .5 && p.x > b.x0 - r && p.x < b.x1 + r && p.z > b.z0 - r && p.z < b.z1 + r) { const a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, u = b.y1 + r - p.y, m = Math.min(a, c, d, e, u); if (m > 0) { n.set(m === a ? -1 : m === c ? 1 : 0, m === u ? 1 : 0, m === d ? -1 : m === e ? 1 : 0); return m; } }
    const tube = ax > w - TUBE || p.z < -HALF + TUBE, up = (tube ? RIM : DECK) + r - p.y; if (up <= 0) return 0; if (!tube || p.y > .12) { n.set(0, 1, 0); return up; }
    if (p.z > -HALF + TUBE) { n.set(p.x < 0 ? -1 : 1, 0, 0); return w + r - ax; } n.set(0, 0, -1); return HALF + r + p.z;
  }
  // How far a point is from the side of the boat, on the flat. Less than nothing is inside it
  gap(p) { const l = this.local(p, t5), z = clamp(l.z, -HALF, HALF), x = clamp(l.x, -this.width(z), this.width(z)), d = Math.hypot(l.x - x, l.z - z); return d > 0 ? d : Math.abs(l.x) - this.width(z); }
  // It floats on eight points, so it rides the chop and lies over in a turn. The engine pushes from the stern: the bow comes up, and past a few metres a second it planes and settles again
  move(t, sea, still, s) {
    this.pp.copy(this.pos); this.pq.copy(this.q); const m = this.m, f = fw.set(0, 0, -1).applyQuaternion(this.q).setY(0).normalize(), r = rt.set(-f.z, 0, f.x), C = sea.at(this.pos.x, this.pos.z, t, W2), vx = this.v.x - C.vx, vz = this.v.z - C.vz, vf = vx * f.x + vz * f.z, vr = vx * r.x + vz * r.z; let wet = 0;
    for (const l of PTS) { const p = this.point(l, t1), w = sea.at(p.x, p.z, t, W), b = clamp((w.h - p.y) / .5 + .5, 0, 1); if (!b) continue; wet += b; const v = this.velAt(p, t2); this.push(0, b * m * G * .3 + (w.vy - v.y) * m * .55 * b, 0, p); }
    const k = this.wetK = clamp(wet / 3, 0, 1), on = this.load(s), full = 1 / (1 + .04 * on.length); for (const [d, l] of on) { const p = this.point(l, t1); this.push(0, -(d.own ? 32 : 26) * G, 0, p); } this.f.y -= m * G; // every one aboard sits it lower and takes a little off how it goes
    const thr = this.helm ? this.thr : 0, push = thr * (thr < 0 ? 2.1 : TOP) * k * full, drag = (.1 * vf + .0262 * vf * Math.abs(vf)) * k, side = vr * (1.5 + .55 * Math.abs(vr)) * k, af = push - drag; this.f.x += (f.x * af - r.x * side) * m; this.f.z += (f.z * af - r.z * side) * m;
    // steering: the engine turns the stern, so it answers best with power on, and hardly at all adrift
    let rate = 0; const steer = !!this.helm && this.want !== null; if (steer) { const at = Math.atan2(-f.x, -f.z), e = Math.atan2(Math.sin(this.want - at), Math.cos(this.want - at)); rate = clamp(e * 2.4, -1.75, 1.75) * clamp(.25 + .5 * Math.abs(thr) + Math.abs(vf) / 9, 0, 1) * full; } this.turn = rate; const wy = this.w.y; this.tq.y += (rate - wy) * this.I.y * (steer ? 4.5 : .8) * k;
    const lift = m * G * (.17 * Math.max(0, thr) * (Math.exp(-(vf - 4) * (vf - 4) / 9) + .3)) * k, lean = clamp(wy * vf * .055, -.42, .42) * m * G * .5 * k; // about the axis across it, and the one along it
    this.tq.x += r.x * lift - f.x * lean; this.tq.z += r.z * lift - f.z * lean; this.tq.x -= this.w.x * 4200; this.tq.z -= this.w.z * 4200;
    if (this.tied || !this.helm) { const h = this.hold, dx = h.x - this.pos.x, dz = h.z - this.pos.z, n = Math.hypot(dx, dz), a = n > .05 ? clamp(n * 2.2, 0, 7) / n : 0; this.f.x += (dx * a - this.v.x * 1.6) * m; this.f.z += (dz * a - this.v.z * 1.6) * m; if (this.tied) { const at = Math.atan2(-f.x, -f.z), e = Math.atan2(Math.sin(this.yaw0 - at), Math.cos(this.yaw0 - at)); this.tq.y += (e * 3 - wy * 2) * this.I.y; } } // made fast at the wharf, or lying to its anchor with nobody at the wheel
    if (s && s.wash && s.heli && s.rotor) { s.wash(this.pos, t1); this.f.x += t1.x * m * .5; this.f.z += t1.z * m * .5; }
    this.step(DT); this.speed = vf; this.done();
  }
  load(s) { const l = this.lo; l.length = 0; if (!s || !s.swimmers) return l; for (const d of s.people) if (d.state === 'rib') l.push([d, SEATS[d.berth]]); for (const d of s.swimmers) if (d.own.helm) l.push([d, HELM]); else if (d.g === this && d.mode === 'free') l.push([d, this.local(d.f.hip, V())]); return l; }
}
for (const k of ['done', 'local', 'world', 'sub']) Rib.prototype[k] = Ship.prototype[k];

// The wharf: a floating pontoon that rises with the water, and steps from it up to the top of the hill
const PON = 11, RAMP = 13, HIGH = 7.6, TOPL = 1.6; // the pontoon, the steps, the top of the hill, and the landing at the head of the steps
class Wharf extends Ship {
  constructor(o) { super({ kind: 'wharf', half: RAMP, hw: 1.5, deep: 1, taper: 0, free: .55, house: null, ramp: null, pipes: null, rails: false, solid: [], side: 1, ...o }); this.span = 16; this.tall = 0; this.cargo = this.cargo || []; }
  move(t, sea, still, s) { this.pp.copy(this.pos); this.pq.copy(this.q); this.pos.set(this.home.x, (s && s.town ? s.town.level(t) : 0) + .55 + .05 * Math.sin(t * .8), this.home.z); this.q.setFromAxisAngle(UP, this.yaw); this.done(); if (!t) { this.pp.copy(this.pos); this.pq.copy(this.q); } }
  width(z) { return z < -PON || z > RAMP + TOPL ? 0 : this.hw; }
  level(x, z = -4) { return z <= 0 ? 0 : (HIGH + .06 - this.pos.y) * Math.min(1, z / RAMP); }
  slope() { return 0; }
  floor(x, y, z) { return Math.abs(x) > this.hw || z < -PON || z > RAMP + TOPL ? -99 : this.level(x, z); }
  railed() { return false; } lee() { return false; } covered() { return false; } top() { return this.pos.y; } close() { return []; } open(l, o) { return o.set(0, 0, Math.min(l.z, -1)); } route(a, b, o) { return o.copy(b); }
  edge(l) { if (l.z > 1) return null; const x = this.hw - Math.abs(l.x), b = l.z + PON, e = Math.min(x, b); if (e > .9) return null; l.nx = e === x ? l.x < 0 ? -1 : 1 : 0; l.nz = e === x ? 0 : -1; return l; }
  out(p, r, n) { if (p.z < -PON - r || p.z > RAMP + TOPL || Math.abs(p.x) > this.hw + r) return 0; const f = this.level(p.x, p.z), up = f + r - p.y; if (up <= 0 || up > 1.3) return 0; const x = this.hw + r - Math.abs(p.x), z = p.z + PON + r; if (up < .5 || p.z > 0) { if (Math.abs(p.x) > this.hw) return 0; n.set(0, 1, 0); return up; } if (z < x) { n.set(0, 0, -1); return z; } n.set(p.x < 0 ? -1 : 1, 0, 0); return x; }
}
MISSIONS.flood.wharf = { x: 89, z: -12, yaw: Math.PI / 2, berth: [83.2, -8.7, Math.PI / 2] };

const d0 = d => d.tall || .8;
const extra = {
  // ---- Setting out ----
  ribSetup() { const w = this.M.wharf; if (!w) return; this.wharf = new Wharf(w); this.rib = new Rib(w.berth[0], .2, w.berth[1], w.berth[2]); this.cast = null; this.castP = Array.from({ length: RINGN }, () => ({ x: 0, y: -900, z: 0, px: 0, py: -900, pz: 0 })); this.decks.push(this.wharf, this.rib);
    // what stands in the streets: cars under the water until it is over their roofs, and lamp posts
    const post = (x, z, yaw, hw, half, top) => { const q = Q().setFromAxisAngle(UP, yaw), qi = q.clone().conjugate(), pos = V(x, 0, z); return { pos, q, hw, half, top, local: (p, o) => o.set(p.x - x, p.y, p.z - z).applyQuaternion(qi), world: (a, b, c, o) => o.set(a, b, c).applyQuaternion(q).add(pos) }; };
    this.posts = [...this.town.stuck.map(([k, x, z, yaw]) => post(x, z, yaw, 1, 2.2, k === 'van' ? .9 : .55)), ...this.town.lamps.map(([x, z]) => post(x, z, 0, .16, .16, 99))]; },
  // Put a rescuer in the boat instead of the helicopter, each in a place of their own: the first at the wheel, the next in the bow, then one a side
  crewBoat(d) {
    const r = this.rib; if (this.lead === d) { this.lead = null; this.freeHook(); } d.own.crewed = d.own.boated = true; Object.assign(d, { mode: 'free', seat: null, done: null, down: 0, rise: 1, step: null, g: null, g0: null, airT: 0, raft: null, haul: null }); for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.state = 'pinned';
    const f = fw.set(0, 0, -1).applyQuaternion(r.q).setY(0).normalize().clone(), at = i => r.world(POSTS[i].x, POSTS[i].y + (i ? d.tall : 0), POSTS[i].z, V()), clear = i => i ? !this.swimmers.some(o => o !== d && o.mode !== 'dead' && o.f.hip.distanceTo(at(i)) < .7) : !r.helm, i = [0, 1, 2, 3].find(clear) ?? 1;
    d.place(at(i), i > 1 ? t1.set(i === 2 ? -1 : 1, 0, -.6).applyQuaternion(r.q).setY(0).normalize().clone() : f); for (const q of d.all) { q.vx = r.v.x; q.vy = r.v.y; q.vz = r.v.z; } d.own.dir2 = d.f.fwd.clone().setY(0).normalize(); if (!i) this.takeHelm(d); d.frame();
  },
  goAcross(s) { const a = this.across(s); if (!a) return false; s.haul = { d: a.d, x: a.x, z: a.z, end: this.t + 2, from: this.t }; this.as(s, () => { this.rail.L = this.rail.R = null; this.lockT = this.t + .6; }); s.brace = 0; s.own.post = null; this.emit('climb', s.f.c, .6); return true; },
  takeHelm(d) { const r = this.rib; r.helm = d; r.thr = 0; r.want = null; d.own.helm = true; d.raft = r; d.brace = 0; d.step = null; this.as(d, () => { this.rail.L = this.rail.R = null; this.lockT = this.t + .35; }); },
  leaveHelm() { const r = this.rib, d = r.helm; if (!d) return; r.helm = null; d.own.helm = false; d.raft = null; r.thr = 0; r.want = null; r.tied = r.pos.distanceTo(r.berth) < 5 && Math.abs(r.speed) < 2; if (r.tied) r.hold.set(r.berth.x, 0, r.berth.z); else r.hold.set(r.pos.x + r.v.x * .8, 0, r.pos.z + r.v.z * .8); d.own.lockT = this.t + .35; },
  // Busy with the boat: at the wheel, standing in it, or on the wharf or the hill it is moored to. Nobody waits for them, and the helicopter does not come for them
  afloat(d) { return !!this.rib && d.mode === 'free' && (!!d.own.helm || d.g === this.rib || !!d.own.crewed && (d.g === this.wharf || d.g === this.base || (d.airT || 0) < .5 && d.g0 === this.rib)); },
  // On their feet in it: a slow walk, and they stop at the side unless they mean to go over it
  inboard(d, v) { const r = this.rib, m = Math.hypot(v.x, v.z); if (m > 2.4) v.multiplyScalar(2.4 / m); const l = r.local(d.f.hip, t1), w = Math.max(.2, r.width(clamp(l.z, -HALF, HALF)) - TUBE - .12), u = v.applyQuaternion(r.qi); if (Math.abs(l.x) > w) u.x = Math.sign(l.x) * u.x > 0 ? (w - Math.abs(l.x)) * Math.sign(l.x) * 3 : u.x; if (l.z < -2.45 && u.z < 0) u.z = (-2.45 - l.z) * 3; if (l.z > 2.7 && u.z > 0) u.z = (2.7 - l.z) * 3; u.applyQuaternion(r.q); u.y = 0; },
  // Not walking about: they stay where they are in it, down on one knee with a hand on the line along the side once it is moving. Only a hard knock shifts them
  settle(d, still, hold) {
    const r = this.rib, l = r.local(d.f.hip, V()), w = Math.max(.2, r.width(clamp(l.z, -HALF, HALF)) - TUBE - .1), o = d.own; if (!still || !o.post) { o.post = V(clamp(l.x, -w, w), 0, clamp(l.z, -2.3, 2.6)); if (!still) return; } const lane = this.swimmers.find(m => m !== d && m.g === r && m.own.post && !m.own.helm && Math.hypot(m.own.post.x - o.post.x, m.own.post.z - o.post.z) < .7); if (lane && lane.n < d.n) { const x = o.post.x - lane.own.post.x, z = o.post.z - lane.own.post.z, n = Math.hypot(x, z) || 1; o.post.x = clamp(o.post.x + (x / n || .7) * DT, -w, w); o.post.z = clamp(o.post.z + (z / n) * DT, -2.3, 2.6); }
    const p = r.world(o.post.x, l.y, o.post.z, t1), v = r.velAt(p, t2), down = d.down > 0, k = down ? .5 : 1; for (const q of d.all) { q.ax += clamp((p.x - d.f.hip.x) * 38 - (d.f.v.x - v.x) * 9, -24, 24) * k; q.az += clamp((p.z - d.f.hip.z) * 38 - (d.f.v.z - v.z) * 9, -24, 24) * k; }
    if (down || Math.abs(r.speed) < 2.6) return; d.brace = Math.max(d.brace, 1); d.rise = Math.min(d.rise ?? 1, .7); const s = l.x < -.1 || l.x < .1 && d.n % 2 ? -1 : 1, W0 = r.width(clamp(l.z, -HALF, HALF)); d.f.right.dot(t3.set(s, 0, 0).applyQuaternion(r.q)) > 0 ? hold[1] ??= r.world(s * (W0 - .1), RIM + .06, l.z - .15, V()) : hold[-1] ??= r.world(s * (W0 - .1), RIM + .06, l.z - .15, V());
  },
  // The side of the boat, for someone in the water beside it: over it and in
  gunwale() { const s = this.swimmer, r = this.rib; if (s.g || s.wet < .25 || Math.abs(r.speed) > 2 || r.gap(s.f.c) > .95) return null; const l = r.local(s.f.c, V()), z = clamp(l.z, -1.9, 2.3), x = l.x < 0 ? -1 : 1, w = r.width(z); return { d: r, rise: RIM, at: r.world(x * w, RIM, z, V()), n: V(-x, 0, 0).applyQuaternion(r.q) }; },
  // Across the gap: into the boat from whatever they stand on beside it, or out of it on to a wharf or a roof
  across(s) {
    const r = this.rib; if (!s.g || s.down > 0 || Math.abs(r.speed) > 1.6) return null; if (s.g !== r) { if (r.gap(s.f.hip) > 1.7 || Math.abs(s.f.hip.y - d0(s) - r.pos.y) > 2.6) return null; const l = r.local(s.f.hip, V()), z = clamp(l.z, -2, 2.4); return { d: r, x: (l.x < 0 ? -1 : 1) * (z > .7 || z < -.7 ? .45 : .62), z, label: 'Get in' }; }
    let b = null, bd = 1.7; for (const d of [this.wharf, ...this.town.roofs]) { if (d.gone || d.fate && d.fate.phase === 2 || Math.abs(s.f.hip.x - d.pos.x) > (d.span || 14) + 3 || Math.abs(s.f.hip.z - d.pos.z) > (d.span || 14) + 3) continue; const l = d.local(s.f.hip, V()), z1 = d === this.wharf ? -1 : d.half, z0 = d === this.wharf ? -PON : -d.half, x = clamp(l.x, -d.hw, d.hw), z = clamp(l.z, z0, z1), e = Math.hypot(l.x - x, l.z - z), up = d.pos.y + d.level(x) - r.pos.y; if (e >= bd || up > 1.9 || up < -.4) continue; bd = e; b = { d, x: clamp(l.x, -d.hw + .6, d.hw - .6), z: clamp(l.z, z0 + .6, z1 - .6), label: d === this.wharf ? 'Step off' : 'Climb up' }; } return b;
  },
  // Their buttons in the boat. True when there is nothing else to offer
  ribAsks(s, add) {
    const r = this.rib, c = this.cast; if (s.own.helm) { add('act', 'Leave the wheel', r.world(WHEEL.x, WHEEL.y + .25, WHEEL.z, V())); return true; } if (s.g !== r) { const a = !this.as(s, () => this.tow) && this.doorGap(s) >= 3 && this.across(s); if (a) add('act', a.label, r.world(a.x, RIM + .5, a.z, V())); return !!a; }
    const tow = this.as(s, () => this.tow), at = this.atWheel(s) && !tow; if (at) add('act', 'Drive', r.world(WHEEL.x, WHEEL.y + .2, WHEEL.z, V())); if (c && c.by === s) { if (c.wet) add('use', c.who ? 'Pull in' : 'Haul in', c.who ? c.who.f.c : s.f.hip, c.who ? .5 : .25); } else if (this.canToss(s)) add('mode', 'Throw ring', s.f.c, .75); if (at || tow) return at; const a = this.across(s); if (a) add('act', a.label, a.d.world(a.x, a.d.level(a.x), a.z, V()), .4); return !!a;
  },
  // Could they take the wheel from where they are?
  atWheel(d) { const r = this.rib; return !!r && !r.helm && d.mode === 'free' && d.g === r && !(d.down > 0) && d.f.hip.distanceTo(r.world(HELM.x, HELM.y, HELM.z, t1)) < 1.15; },
  // The rescuer's buttons while they have the wheel, or are about to. True if they have been used up
  ribHands(inp) {
    const s = this.swimmer, r = this.rib; if (!r) return false;
    if (s.own.helm) { for (const h of ['L', 'R']) { const d = this.open(h); if (d) this.freed(d); this.rail[h] = null; } s.brace = 0; if (inp.grab && this.t > (this.lockT || 0)) this.leaveHelm(); return true; }
    if (inp.grab && this.t > (this.lockT || 0) && !this.tow && this.atWheel(s)) { this.takeHelm(s); this.emit('climb', s.f.c, .5); return true; } if (inp.grab && this.t > (this.lockT || 0) && !this.tow && !(s.g !== r && this.doorGap(s) < 3) && this.goAcross(s)) return true; return false;
  },
  // Is there a place beside the boat for someone here?
  byBoat(d, far = 1.9) { const r = this.rib; return !!r && Math.abs(r.speed) < 3 && Math.abs(d.f.c.y - r.pos.y - .7) < 2.8 && r.gap(d.f.c) < far; },
  intoRib(d) { const r = this.rib, n = [0, 1, 2, 3].find(i => !this.people.some(o => o !== d && o.state === 'rib' && o.berth === i)); if (n === undefined) return false; this.loosen(d); if (this.cast && this.cast.who === d) this.cast.who = null; Object.assign(d, { state: 'rib', raft: r, berth: n, rideT: 0, ves: null, spot: null, hang: undefined, wait: null, haul: null, leap: false }); if (d.ring) { d.ring.on = null; d.ring = null; } this.emit('climb', d.f.c, 1); return true; },
  arriveWharf(d) { Object.assign(d, { state: 'safe', raft: null, ves: this.wharf, spot: V(0, 0, RAMP + 2.4), safeT: -20, landed: true }); this.emit('safe', d.f.c, 1); },

  // ---- Every step ----
  ribStep(inp) {
    const r = this.rib; if (!r) return; const live = !this.over;
    if (live) for (const m of [...this.swimmers]) { const i = this.inputOf(inp, m); if (!i.boat) { m.own.boated = false; continue; } if (m.own.boated || m.mode === 'dead') continue; if (this.seated(m)) { if (this.swimmers.every(o => o === m || o.own.crewed)) this.joinSwimmer(); this.crewBoat(m); if (!this.lead && this.downT === null) { const o = this.swimmers.find(o => o.mode === 'sill'); if (o) this.as(o, () => { if (this.claim(o)) this.holdHook(this.C.hold.clone(), .4); }); } } else m.own.crewed = m.own.boated = true; } // someone has just taken a place in the boat: out of the doorway and into it, and the helicopter keeps a rescuer of its own
    const d = r.helm; if (d) { // the wheel: right hand ahead, left hand astern, and the stick is where the bow should point
      if (d.mode !== 'free' || d.down > 0 || d.own.fade !== null || !live) this.leaveHelm(); else { const i = this.inputOf(inp, d), x = i.swim.x, y = i.swim.y, m = Math.min(1, Math.hypot(x, y)), w = d.own.want; if (m > .2) { const c = Math.cos(this.camYaw), n = Math.sin(this.camYaw); r.want = Math.atan2(-(x * c - y * n), x * n + y * c); } else r.want = null;
        const go = w.R && !w.L ? 1 : w.L && !w.R ? -1 : w.L && w.R ? 0 : m > .2 ? m * .55 : 0; r.thr += clamp(go - r.thr, -2.6 * DT, 1.9 * DT); if (go) r.tied = false; } }
    this.ribBumps(r); if (r.quake) r.quake = Math.max(0, r.quake - DT * 1.2); r.done();
    if (live) { this.ribBoard(r); this.ringStep(); this.ribHome(r); }
  },
  // Everything solid in the town: houses standing and adrift, trees, poles, the bridge, the hill, the wharf, and what floats about loose. The boat bumps and slides off, and is shoved by anything bigger that is moving
  ribBumps(r) {
    const lv = this.town.level(this.t), f = fw.set(0, 0, -1).applyQuaternion(r.q).setY(0).normalize(), ext = (nx, nz) => { const a = nx * f.x + nz * f.z, b = nz * f.x - nx * f.z; return Math.sqrt(a * a * HALF * HALF + b * b * BEAM * BEAM); }; let hard = 0;
    const meet = (o, hx, hz, cx, cz) => { // one upright block of something, in its own metres
      const l = o.local(t1.set(r.pos.x, o.pos.y, r.pos.z), t2), x = clamp(l.x, cx - hx, cx + hx), z = clamp(l.z, cz - hz, cz + hz); let nx = l.x - x, nz = l.z - z, n = Math.hypot(nx, nz), deep = 0; if (n < .01) { const ex = hx - Math.abs(l.x - cx), ez = hz - Math.abs(l.z - cz); if (ex < ez) { nx = l.x < cx ? -1 : 1; nz = 0; deep = ex; } else { nx = 0; nz = l.z < cz ? -1 : 1; deep = ez; } n = 1; } nx /= n; nz /= n;
      const w = t3.set(nx, 0, nz).applyQuaternion(o.q).setY(0).normalize(), gap = (deep ? -deep : Math.hypot(l.x - x, l.z - z)) - ext(w.x, w.z); if (gap >= 0) return; const adrift = !!o.fate && o.fate.phase === 2, p = o.world(x, 0, z, t4), u = adrift ? o.velAt(p, t5) : null, ux = u ? u.x : 0, uz = u ? u.z : 0, ax = p.x - r.pos.x, az = p.z - r.pos.z;
      const push = Math.min(-gap, .22); r.pos.x += w.x * push; r.pos.z += w.z * push; const vn = (r.v.x - ux) * w.x + (r.v.z - uz) * w.z; if (vn >= 0) return; hard = Math.max(hard, -vn); r.v.x -= w.x * vn * 1.28; r.v.z -= w.z * vn * 1.28; r.v.x -= (r.v.x - ux) * .03; r.v.z -= (r.v.z - uz) * .03; // it gives a little, and rubs
      r.w.y += clamp((az * w.x - ax * w.z) * -vn * .11, -.9, .9); /* a knock on the bow swings the bow */ if (!adrift && o.kind === 'roof') o.quake = Math.max(o.quake || 0, Math.min(.2, -vn * .03)); };
    for (const o of this.decks) { if (o === r || o.gone || o.raft) continue; const R = (o.span || o.half || 20) + 6; if (Math.abs(o.pos.x - r.pos.x) > R + 6 || Math.abs(o.pos.z - r.pos.z) > R + 6) continue;
      if (o === this.wharf) { meet(o, 1.45, (PON + 3) / 2, 0, (3 - PON) / 2); continue; } if (o === this.base) { meet(o, o.hw + 5, o.half + 5, 0, 0); continue; } if (o.kind !== 'roof') continue;
      if (o.type === 'bridge') { meet(o, o.hw - .4, o.half, 0, 0); continue; } if (o.type === 'canopy' && o.pos.y - .45 - lv > 2.4) { for (const b of o.solid) if (b.post) meet(o, .35, .35, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); continue; }
      if (o.pos.y + (o.pitch ? o.hw * o.pitch : 0) < lv - .8 && !o.solid.some(b => b.y1 > 2)) continue; if (o.bare) { const h = o.type === 'tower' ? 3 : .3; meet(o, h, h, 0, 0); continue; } let hx = o.hw; if (o.pitch) hx = clamp(o.hw - (lv - o.pos.y - .55) / o.pitch, .3, o.hw); meet(o, hx, o.half, 0, 0); } // a roof going under is only as wide as what is left of it
    for (const o of this.posts) if (lv < o.top && Math.abs(o.pos.x - r.pos.x) < 7 && Math.abs(o.pos.z - r.pos.z) < 7) meet(o, o.hw, o.half, 0, 0);
    for (const j of this.junk) { if (j.stowed || j.on) continue; const g = r.gap(j.pos); if (g > j.r || Math.abs(j.pos.y - r.pos.y) > 1.2) continue; const x = j.pos.x - r.pos.x, z = j.pos.z - r.pos.z, n = Math.hypot(x, z) || 1, nx = x / n, nz = z / n, vn = (j.v.x - r.v.x) * nx + (j.v.z - r.v.z) * nz, a = r.m / (r.m + j.m); j.pos.x += nx * .1 * a; j.pos.z += nz * .1 * a; if (vn < 0) { const J = -vn * 1.2; j.v.x += nx * J * a; j.v.z += nz * J * a; r.v.x -= nx * J * (1 - a); r.v.z -= nz * J * (1 - a); hard = Math.max(hard, -vn * (1 - a) * 1.6); } }
    if (hard > .7 && this.t - r.bumpT > .45) { r.bumpT = this.t; r.quake = Math.min(1, hard * .16); this.emit('bump', r.pos, clamp(hard / 7, .12, 1)); if (hard > 4.5) for (const m of this.swimmers) if (m.g === r && !m.own.helm && m.mode === 'free') this.knock(m, null, .5 + hard * .06); if (hard > 7.5 && r.helm) { const m = r.helm; this.leaveHelm(); this.knock(m, null, .8); } }
    const ex = Math.max(0, Math.abs(r.pos.x) - 165) * -Math.sign(r.pos.x), ez = r.pos.z < -150 ? -150 - r.pos.z : 0; r.v.x += clamp(ex, -3, 3) * DT * 3; r.v.z += clamp(ez, -3, 3) * DT * 3; // the edge of the flood: it shoals, and the boat is turned back
  },
  // People come aboard: anyone let go of beside it, and anyone on a roof it is lying against. They get out again one at a time at the wharf
  ribBoard(r) {
    const crew = this.swimmers.some(m => m.g === r || m.own.helm), slow = Math.abs(r.speed) < 1.1 && Math.hypot(r.v.x, r.v.z) < 1.6; r.stepT = Math.max(0, (r.stepT || 0) - DT);
    for (const d of this.people) { if (d.state === 'safe' && !d.inside && d.landed) { const h = d.g === this.base; d.ves = h ? this.base : this.wharf; if (!h) d.spot = V(0, 0, RAMP + 2.4); else d.spot = V(0, 0, this.base.house.z1 + .5); continue; } /* up the steps, then across the grass to the door */ if (d.state === 'deck' && d.g === this.wharf) { this.arriveWharf(d); continue; } if (d.state !== 'deck' && !(d.state === 'hull' && d.boat && d.boat.perch) || d.snag || d.hurt || r.stepT > 0 || !crew || !slow || d.state === 'deck' && d.g === this.base) continue; if (d.g === r || this.byBoat(d, 1.5)) { if (this.intoRib(d)) r.stepT = 1.3; } else if (d.state === 'deck' && d.g && d.spot && d.g.kind === 'roof' && !d.g.bare && this.byBoat(d, 7) && this.people.filter(q => q.state === 'rib').length < 4) { const g = d.g, l = g.local(r.pos, t1); d.spot.set(clamp(l.x, -g.hw + .45, g.hw - .45), 0, clamp(l.z, -g.half + .45, g.half - .45)); } } // and those further off come to the edge to meet it
    if (slow && r.helm && Math.abs(r.thr) < .08) { // engine idling beside the wharf: a line goes round a bollard and brings it in alongside
      const l = this.wharf.local(r.pos, t1), e = Math.abs(l.x) - this.wharf.hw - BEAM - .3; if (l.z > -PON - .5 && l.z < 1 && e > -.6 && e < 4.6) { const n = t2.set(-Math.sign(l.x), 0, 0).applyQuaternion(this.wharf.q), v = r.v.dot(n), f = fw.set(0, 0, -1).applyQuaternion(r.q), a = clamp((f.x * n.x + f.z * n.z) * ((f.z * n.x - f.x * n.z) < 0 ? 1 : -1), -1, 1); r.v.addScaledVector(n, clamp(e * 1.6 - v, -1, 1) * 2.4 * DT); r.v.x -= r.v.x * .6 * DT; r.v.z -= r.v.z * .6 * DT; r.w.y += (a * .7 - r.w.y) * 1.5 * DT; } }
    const l = this.wharf.local(r.pos, t1), by = Math.hypot(Math.max(0, Math.abs(l.x) - this.wharf.hw), Math.max(0, -PON - l.z, l.z)) < 3.4 && slow; r.landT = by ? (r.landT ?? .5) - DT : .5; if (by && r.landT <= 0) { const x = clamp(l.x, -.5, .5), z = clamp(l.z + .6, -PON + 1, -1), d = this.people.filter(d => d.state === 'rib' && d.rideT > .8).sort((a, b) => a.berth - b.berth)[0]; if (d) { r.landT = 1.1; this.arriveWharf(d); d.haul = { d: this.wharf, x, z, end: this.t + 2.6, from: this.t }; this.emit('climb', d.f.c, 1); } }
  },
  // If its crew are lost and it is lying empty somewhere, another boat is brought round to the wharf for whoever comes next
  ribHome(r) {
    if (this.people.some(d => d.state === 'rib') || r.pos.distanceTo(r.berth) < 30) return; if (Math.abs(r.pos.x) < 200 && Math.abs(r.pos.z) < 200 && (this.swimmers.some(d => d.mode !== 'dead' && d.f.c.distanceTo(r.pos) < 45) || !this.swimmers.some(d => d.mode === 'free' && (d.g === this.base || d.g === this.wharf)))) return;
    r.pos.copy(r.berth); r.pos.y = this.town.level(this.t) + .2; r.q.setFromAxisAngle(UP, r.yaw0); r.v.set(0, 0, 0); r.w.set(0, 0, 0); r.helm = null; r.tied = true; r.hold.set(r.berth.x, 0, r.berth.z); r.pp.copy(r.pos); r.pq.copy(r.q); r.done();
  },

  // ---- Bodies in the boat ----
  sitIn(d, l, k) { const r = this.rib, p = r.world(l.x, l.y, l.z, t3), v = r.velAt(p, t4), m = 95 * k; for (const q of [d.p.hL, d.p.hR]) { q.ax += clamp((p.x - q.x) * 170 - (q.vx - v.x) * 18, -m, m); q.ay += clamp((p.y - q.y) * 170 - (q.vy - v.y) * 18, -60, m) + G * 2; q.az += clamp((p.z - q.z) * 170 - (q.vz - v.z) * 18, -m, m); } },
  // Somebody swept off it by a cable lets go of that cable and drops: it does not hold them again until they are in the water (at most 2 s)
  spills() {
    for (const d of this.people) if (d.spill) { d.spill -= DT; if (d.state !== 'water' || d.wet > .25 || d.spill <= 0) d.spill = 0; }
    if (this.cableNear) { const l = this.cableNear.filter(n => !n[0].spill); this.cableNear = l.length ? l : null; }
  },
  riding(d, t) { const r = this.rib, l = SEATS[d.berth]; d.rideT += DT;
    if (d.rideT > 3) { const p = r.world(l.x, l.y, l.z, t3); d.offT = Math.hypot(d.f.hip.x - p.x, d.f.hip.y - p.y, d.f.hip.z - p.z) > 1.8 ? (d.offT || 0) + DT : 0; if (d.offT > .25) { Object.assign(d, { state: 'water', raft: null, berth: undefined, wait: null, offT: 0, spill: 2, home: V(d.f.c.x, 0, d.f.c.z) }); this.emit('slip', d.f.c, 1); return; } } else d.offT = 0; /* swept off it, by a low cable say: in the water, to be fetched again, and no longer pulled along after their seat */
    const f = t1.set(-Math.sign(l.x) * .75, 0, -.66).applyQuaternion(r.q).setY(0).normalize().clone(); if (d.dog) d.orient(t2.copy(f).setY(.45).normalize().clone(), V(0, -1, 0), 50, 10); else d.orient(r.n, f, 60, 12); d.pose('sit', t); this.sitIn(d, l, Math.min(1, d.rideT * 1.4)); },
  helming(d, t) { const r = this.rib, f = V(0, 0, -1).applyQuaternion(r.q); d.orient(V().copy(r.n).addScaledVector(f, .08 + .05 * r.thr).normalize(), f.clone().setY(0).normalize(), 80, 14); d.pose('sit', t); const a = clamp(r.turn * .45, -.8, .8); for (const s of [-1, 1]) d.reach('arm', s, r.world(WHEEL.x + s * .19 * Math.cos(a), WHEEL.y - s * .19 * Math.sin(a), WHEEL.z + .06, V()), 1); this.sitIn(d, HELM, 1); d.own.dir2 = f.setY(0).normalize(); },

  // ---- The ring on a line ----
  // Thrown the way the rescuer faces, and a little towards anyone in the water that way. Whoever it reaches takes hold, and is hauled in to the side with the right hand
  canToss(s) { return !!this.rib && s.mode === 'free' && s.g === this.rib && !s.own.helm && !this.cast && !(s.down > 0) && !this.as(s, () => this.tow); },
  toss() {
    const s = this.swimmer; if (!this.rib || s.mode !== 'free' || s.g !== this.rib) return false; if (!this.canToss(s)) return true; const f = (s.own.dir2 && s.own.dir2.lengthSq() > .1 ? s.own.dir2 : s.f.fwd).clone().setY(0).normalize(), c = s.f.c; let b = null, bs = 1e9; for (const d of this.people) { if (d.state !== 'water' || d.snag) continue; const x = d.f.c.x - c.x, z = d.f.c.z - c.z, n = Math.hypot(x, z), a = (x * f.x + z * f.z) / (n || 1); if (n > REACH - .8 || a < .1) continue; const v = n - a * 6; if (v < bs) { bs = v; b = d; } }
    const T = b ? .75 + .035 * Math.hypot(b.f.c.x - c.x, b.f.c.z - c.z) : 1.05, w = b && this.sea.at(b.f.c.x, b.f.c.z, this.t, W), to = b ? V(b.f.c.x + w.vx * T, 0, b.f.c.z + w.vz * T) : V(c.x + f.x * 9, 0, c.z + f.z * 9), y0 = c.y + .45, y1 = this.sea.at(to.x, to.z, this.t, W).h, x = to.x - c.x, z = to.z - c.z, n = Math.hypot(x, z) || 1;
    this.cast = { by: s, p: V(c.x + x / n * .5, y0, c.z + z / n * .5), v: V((x - x / n * .5) / T, (y1 - y0) / T + G * T / 2, (z - z / n * .5) / T), len: 1, who: null, wet: false, t: 0, a: 0, dx: 0, dz: 0 }; for (const q of this.castP) { q.x = q.px = q.ox = c.x; q.y = q.py = q.oy = y0; q.z = q.pz = q.oz = c.z; } this.lockT = this.t + .3; this.emit('ring', c, 1); return true;
  },
  // What the ring and the boat do to bodies, along with the rest of the muscles: whoever has the ring is towed by it, and anyone knocked down in the boat is kept in it if they can be
  ribPull() {
    const r = this.rib, c = this.cast, who = c && c.who; for (const m of this.swimmers) if (m.g === r && !m.own.helm && m.mode === 'free') { if (m.down > 0) this.settle(m, true, {}); } else m.own.post = null; if (!who) return; const b = who.f, p = c.p, a = c.a || 0;
    for (const q of who.all) { q.ax += c.dx * a; q.az += c.dz * a; q.ay += .1 * a * q.sub; } for (const k of who.dog ? ['nk'] : ['aL', 'aR']) { const q = who.p[k]; q.ax += clamp((p.x - q.x) * 60 - (q.vx - b.v.x) * 8, -50, 50); q.ay += clamp((p.y - q.y) * 60 - (q.vy - b.v.y) * 8, -50, 50); q.az += clamp((p.z - q.z) * 60 - (q.vz - b.v.z) * 8, -50, 50); } for (const q of [...who.core, who.p.hd]) q.ay += 3 * q.sub;
  },
  stow() { this.cast = null; for (const q of this.castP) q.y = q.py = q.oy = -900; },
  ringStep() {
    const c = this.cast, P = this.castP; if (!c) return; const s = c.by, r = this.rib, hand = s.p.aR, on = s.mode === 'free' && !s.own.helm && (s.g === r || s.airT < .6), p = c.p, v = c.v; c.t += DT; if (c.who && (c.who.state !== 'water' || c.who.warm <= 0)) c.who = null; c.off = on ? 0 : (c.off || 0) + DT; if (c.off > .8) return this.stow();
    const w = this.sea.at(p.x, p.z, this.t, W), who = c.who, x = hand.x - p.x, y = hand.y - p.y, z = hand.z - p.z, n = Math.hypot(x, y, z) || .01;
    if (!c.wet) { v.y -= G * DT; p.addScaledVector(v, DT); c.len = Math.min(REACH, Math.max(c.len, n + .3)); if (p.y < w.h + .06) { c.wet = true; p.y = w.h + .06; v.set(w.vx, 0, w.vz); this.emit('splash', p, .5); } }
    else { const pull = on && s.own.want.R && !s.own.arm.R; if (pull) c.len = Math.max(.6, n - .9, Math.min(c.len, n + .05) - (who ? 2.1 : 4.6) * DT); else if (n > c.len) c.len = Math.min(REACH, c.len + Math.min(3 * DT, n - c.len)); // the line runs out through the hands unless it is being hauled
      c.a = 0; if (who) { const e = n - c.len, b = who.f, m = who.dog ? .2 : .38; if (e > 0) { const vr = ((b.v.x - s.f.v.x) * x + (b.v.z - s.f.v.z) * z) / n, a = c.a = clamp(e * 26 - vr * 7, 0, 15); c.dx = x / n; c.dz = z / n; r.v.x -= x / n * a * DT * .05; r.v.z -= z / n * a * DT * .05; }
        p.lerp(t1.set(b.c.x + x / n * m, w.h + .08, b.c.z + z / n * m), .3); v.copy(b.v);
        if (r.gap(b.c) < 1.15 && this.intoRib(who)) c.len = Math.min(c.len, 1.2); }
      else { v.x += (w.vx - v.x) * .06; v.z += (w.vz - v.z) * .06; if (n > c.len) { const e = Math.min(n - c.len, .16); p.x += x / n * e; p.z += z / n * e; if (n < 2.6) p.y += y / n * e; } p.x += v.x * DT; p.z += v.z * DT; if (p.y < w.h + .06 || n > 2.6) p.y += (w.h + .06 - p.y) * .4; const g = r.gap(p); if (g < .35 && n > 1.6 && p.y < r.pos.y + RIM) { t2.set(r.local(p, t1).x < 0 ? -1 : 1, 0, 0).applyQuaternion(r.q); p.x += t2.x * (.35 - g); p.z += t2.z * (.35 - g); }
        for (const d of this.people) if (d.state === 'water' && !d.snag && !d.ring && Math.hypot(d.f.c.x - p.x, d.f.c.z - p.z) < 1.5 && Math.abs(d.f.c.y - p.y) < 1.6) { c.who = d; d.roam = 1e9; this.emit('caught', d.f.c, 1); break; }
        if (!c.who && (n < 1.25 || c.len < .9) && c.t > 1) return this.stow(); } }
    // the line itself: hangs, floats, and lies over the side of the boat rather than through it
    const N = P.length, seg = Math.max(c.len, n) / (N - 1); P.forEach((q, i) => { if (!i) { q.x = q.px = hand.x; q.y = q.py = hand.y; q.z = q.pz = hand.z; return; } if (i === N - 1) { q.x = q.px = p.x; q.y = q.py = p.y; q.z = q.pz = p.z; return; } const ax = (q.x - q.px) * .97, ay = (q.y - q.py) * .97, az = (q.z - q.pz) * .97; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += ax; q.y += ay - G * DT * DT; q.z += az; });
    for (let k = 0; k < 6; k++) { for (let i = 1; i < N; i++) { const a = P[i - 1], b = P[i], X = b.x - a.x, Y = b.y - a.y, Z = b.z - a.z, d = Math.hypot(X, Y, Z) || .001; if (d <= seg) continue; const e = (d - seg) / d, wa = i > 1 ? 1 : 0, wb = i < N - 1 ? 1 : 0, S = wa + wb; if (!S) continue; if (wa) { a.x += X * e / S; a.y += Y * e / S; a.z += Z * e / S; } if (wb) { b.x -= X * e / S; b.y -= Y * e / S; b.z -= Z * e / S; } }
      for (let i = 1; i < N - 1; i++) { const q = P[i], h = this.sea.at(q.x, q.z, this.t, W).h + .03; if (q.y < h) q.y = h; const l = r.local(t1.set(q.x, q.y, q.z), t1), f = r.floor(l.x, l.y, l.z); if (f > -50 && l.y < f + .04) { r.world(l.x, f + .04, l.z, t2); q.x = t2.x; q.y = t2.y; q.z = t2.z; } } }
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(extra));
Object.assign(Rescue, { Rib, Wharf, RIB: { HALF, BEAM, TUBE, DECK, RIM, HELM, WHEEL, POSTS, SEATS, PON, RAMP, HIGH, TOPL } });
})();
