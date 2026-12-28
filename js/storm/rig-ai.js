// The AI crew on the oil rig. The pilot clears fire off the swimmer's route and hovers over the pick-up points; the swimmer gathers people and sends them up.
(function () {
const { Sim, Mod, HOIST, NOZZLE, clamp } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const plan = {
  // ---- What needs doing, worked out from what can be seen, so either seat can be a person ----
  // Who to go for next from the air
  rigNext() {
    const R = this.rig, m = this.nextUp, out = d => d.state === 'water' || d.state === 'deck', h = this.heli.pos, pass = this.passUp, later = d => !!pass && pass.get(d) > this.t; if (m && out(m.d) && this.t - m.t < 9 && !later(m.d)) return m.d; let b = null, bs = 1e9; const left = d => d.g && d.g.rig ? d.g.bay.hp * d.g.bay.life : 60;
    for (const d of this.people) { if (!out(d)) continue; const near = this.people.filter(o => out(o) && Math.abs(o.f.c.y - d.f.c.y) < 4 && flat(o.f.c, d.f.c) < 24).length, wet = d.state === 'water', s = flat(d.f.c, h) * .22 + (wet ? (d.warm < .3 ? 0 : 14) + (R.under(d.f.c, 7) ? 25 : 0) : Math.min(left(d), 420) * .12 * (d.warm + .3)) - near * 5 + (m && m.d === d ? -8 : 0) + (later(d) ? 400 : 0); /* somebody they have just been down for and could not get to waits until the others have had their turn */ if (s < bs) { bs = s; b = d; } }
    this.nextUp = b && { d: b, t: this.t }; return b;
  },
  rigGoal() { const d = this.rigNext(); if (!d) return null; const s = this.swimmer.f.c, c = Math.cos(this.camYaw), n = Math.sin(this.camYaw), dx = d.f.c.x - s.x, dz = d.f.c.z - s.z; return { d, dist: d.f.c.distanceTo(s), reach: 2.1, right: dx * c - dz * n, ahead: -(dx * n + dz * c) }; },
  // What a swimmer on foot is up to: fetching someone, bringing people to the rope, or done here
  rigPlan(sw) {
    const own = sw.own, R = this.rig, p = own.plan; if (p && this.t - p.t < (sw.g ? .45 : 1.5)) return p; const g = sw.g && sw.g.rig ? sw.g : null, crowd = this.people.filter(d => d.state === 'deck' && d.tail === sw), tow = [own.arm.L, own.arm.R].find(d => d && !d.own), n = crowd.length + (tow ? 1 : 0), o = own.plan = { t: this.t, mode: 'up', d: null, way: null, crowd, tow, d0: p && p.d };
    if (!g) return o; const spot = R.spot(sw.f.hip, g), home = spot && R.way(sw.f.hip, spot, { from: g }); o.spot = spot; o.home = home; const a = R.near(sw.f.hip, g), away = this.aboard >= this.cap || flat(this.heli.pos, sw.f.c) > 34, space = this.cap - (away ? 0 : this.aboard) - n - (this.hung ? 1 : 0), shaky = g.bay.lean > .3;
    if (!tow && a >= 0 && space > 0 && n < 6 && !shaky) {
      const cost = new Map(); for (const fire of [true, false]) { R.flood(a, () => false, fire); for (const d of this.people) if (d.state === 'deck' && !(own.led && (own.led.idle || own.led.only && own.led.only !== d)) && d.tail !== sw && d.g && d.g.rig && d.g.bay.lean < .45 && !cost.has(d)) { const k = R.near(d.f.hip, d.g); if (k >= 0 && R.prev[k] >= 0) cost.set(d, R.trail(k).length * 1.5 + (fire ? 0 : 38) + (d.hurt ? 9 + (n ? 30 : 0) : 0) + (d.warm - 1) * 40 - (d === o.d0 ? 12 : 0)); } }
      let b = null, bc = n ? (away ? 60 : 30) : 120; for (const [d, c] of cost) if (c < bc) { bc = c; b = d; } if (b) { o.mode = 'fetch'; o.d = b; o.way = R.way(sw.f.hip, b.f.hip, { from: g, to: b.g }); return o; }
    }
    if (n) { o.mode = 'bring'; o.way = home; } else o.way = home; return o;
  },
  // The fire worth putting out: closest to a swimmer, then across their route, then closing in on someone waiting
  rigFire() {
    const R = this.rig, m = this.hoseAt, no = this.noHose || (this.noHose = []); if (m && this.t - m.t < .5) return m.w; let w = null, near = false; const pick = (p, r) => { let b = null, bd = r; for (const a of R.fire) { if (a.m.f[a.c] < .15 || a.m.gone || Math.abs(a.w.y - p.y) > 3) continue; const n = flat(a.w, p); if (n < bd && !no.some(q => q.t > this.t && q.w.distanceTo(a.w) < 4)) { bd = n; b = a; } } return b && b.m.world(...b.m.mid(b.c, V()).toArray(), V()); };
    for (const sw of this.swimmers) { if (w || sw.mode !== 'free' || !sw.g || !sw.g.rig) continue; w = pick(sw.f.hip, 5.5); if (w) { near = true; break; } const p = this.rigPlan(sw); for (const y of [p.way, p.home]) if (!w && y && y.block >= 0) { w = pick(R.w[y.block], 6); near = !!w; } }
    if (!w) for (const d of this.people) if (d.state === 'deck' && d.g && d.g.rig && d.warm < .6) { w = pick(d.f.hip, 5); if (w) break; } this.hoseAt = { t: this.t, w, near }; return w;
  }
};
Object.defineProperties(Sim.prototype, Object.getOwnPropertyDescriptors(plan));

Object.assign(Mate.prototype, {
  // Somewhere to spray this from: near, clear of steel, and with a line to it
  vantage(s, w) {
    const h = s.heli.pos, R = s.rig, from = c => { const x = w.x - c.x, z = w.z - c.z, l = Math.hypot(x, z) || 1; return V(c.x + x / l * 4.6, c.y - 2.2, c.z + z / l * 4.6); }, at = V(w.x, w.y + .6, w.z), // with the nose, and the nozzle, turned towards it
      ok = c => R.space(c) && R.top(c, 7.5) < c.y && from(c).distanceTo(at) < 46 && R.sees(from(c), at); if (ok(h)) return h.clone(); let b = null, bs = 1e9;
    for (const r of this.led ? [15, 22, 30, 40] : [15, 22, 30]) for (const dy of this.led ? [4, 9, 16, 0, 24] : [4, 9, 16]) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, c = V(w.x + Math.cos(a) * r, w.y + dy, w.z + Math.sin(a) * r), n = flat(c, h) + Math.abs(c.y - h.y) * .6; if (n < bs && ok(c)) { bs = n; b = c; } } return b;
  },
  // The way round the derrick, the crane and anything else too tall to go over: a coarse map of the tops of things, seven metres a square
  airWay(s, p) {
    const R = s.rig, C = 7, X = 34, Z = 40, x0 = -115, z0 = -128, N = X * Z, h = s.heli.pos, id = (x, z) => clamp(Math.floor((x - x0) / C), 0, X - 1) + clamp(Math.floor((z - z0) / C), 0, Z - 1) * X, at = k => V(x0 + (k % X + .5) * C, 0, z0 + ((k / X | 0) + .5) * C);
    const down = Object.values(R.bays).filter(b => b.gone).length * 99 + Object.values(R.bays).filter(b => b.fell).length + Math.round(R.fall.crane.k * 10) * 7919; if (!this.tops || this.down !== down) { this.down = down; this.tops = Float32Array.from({ length: N }, (_, k) => { const t = R.top(at(k), 9), u = R.top(at(k), 13); return u + 5.5 > 70 ? u : t; }); /* a wider berth for the tall things */ this.lane = null; }
    if (this.lane && s.t - this.lane.t < .8 && this.lane.p.distanceTo(p) < 5) return this.lane.direct ? p : this.lane.w; const T = this.tops, tall = k => T[k] + 5.5 > 70, a = id(h.x, h.z), b = id(p.x, p.z), d = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), q = [b]; d[b] = 0;
    for (let n = 0; q.length && n < 30000; n++) { const k = q.shift(), i = k % X, j = k / X | 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v || i + u < 0 || i + u >= X || j + v < 0 || j + v >= Z) continue; const m = k + u + v * X; if (tall(m) && m !== a) continue; const c = d[k] + (u && v ? 1.41 : 1) * (1 + Math.max(0, T[m] - 40) * .02); if (c < d[m] - .01) { d[m] = c; from[m] = k; q.push(m); } } }
    let w = p, k = a; const clear = o => { const l = flat(h, o), n = Math.ceil(l / 4); for (let i = 1; i < n; i++) { const m = id(h.x + (o.x - h.x) * i / n, h.z + (o.z - h.z) * i / n); if (tall(m) && m !== a && m !== b) return false; } return true; };
    if (!clear(p) && from[a] >= 0) { w = null; for (let n = 0; k !== b && k >= 0 && n < 200; n++) { k = from[k]; const o = at(k); if (!clear(o)) break; w = o; } w = w || at(from[a]); } this.lane = { t: s.t, p: p.clone(), w, direct: w === p }; return w; // whoever asked compares this with what they asked for, to know they are on the last leg
  },
  rigFly(s) {
    const h = s.heli, sw = s.swimmer, R = s.rig, o = { x: 0, y: 0, yaw: 0, up: 0, jet: null }, c = Math.cos(s.yaw), n = Math.sin(s.yaw), loose = s.loose, base = s.wx.base ? 25 : 18;
    const go = (x, z, off = 0, stiff = .22, most = 9) => { const dx = x - h.pos.x - off * c, dz = z - h.pos.z + off * n, ax = clamp(dx * stiff, -most, most) - h.v.x * 1.15, az = clamp(dz * stiff, -most, most) - h.v.z * 1.15; o.x = clamp((ax * c - az * n) * .5, -1, 1); o.y = clamp(-(ax * n + az * c) * .5, -1, 1); this.nose = { x: x - h.pos.x, z: z - h.pos.z, d: Math.hypot(x - h.pos.x, z - h.pos.z) }; return Math.hypot(dx, dz); };
    const height = w => { w = Math.min(w, 74); o.up = Math.abs(w - h.pos.y) < 1 ? 0 : clamp((w - h.pos.y) * .24 - h.v.y * .1, -1, 1); };
    { const w = V(), k = R.fall.danger(h.pos, w); if (k >= 0) { const X = w.x * 13 - h.v.x * 1.15, Z = w.z * 13 - h.v.z * 1.15; o.x = clamp((X * c - Z * n) * .5, -1, 1); o.y = clamp(-(X * n + Z * c) * .5, -1, 1); o.up = w.y < 0 ? (h.pos.y > 52 ? -.35 : 0) : .7; return o; } } // steel coming down close by: get out from beside it
    // Up and over whatever is in between, then down at the far end
    const travel = (p0, y, off = 0) => { const p = this.airWay(s, p0), here = R.top(h.pos, 7.5); if (p !== p0) off = 0; const d = flat(h.pos, p), dx = (p.x - h.pos.x) / (d || 1), dz = (p.z - h.pos.z) / (d || 1); let need = p === p0 && !(here < h.pos.y && here + 5.5 > y && d > 1.5) ? y : Math.max(y, here + 5.5); if (d > 5) for (let i = 0; i < Math.min(d, 30); i += 4) { const t = R.top(V(h.pos.x + dx * i, 0, h.pos.z + dz * i), 7.5); if (t) need = Math.max(need, t + 5.5); } else this.stay = null; height(Math.max(need, s.warn ? h.pos.y + 5 : 0)); if (h.pos.y < need - 3 && d > 5) { this.stay = this.stay || h.pos.clone(); go(this.stay.x, this.stay.z); return d; } this.stay = null; const g = go(p.x, p.z, off, .22, d > 22 ? 15 : 9); return p === p0 ? g : flat(h.pos, p0); };
    const aboard = s.aboard, coming = s.people.some(d => d.state === 'boarding' || d.state === 'leaving'), out = s.outside, hanging = s.carry || s.hung || !s.seated(sw) && !loose, fire = this.led ? null : s.rigFire();
    // Back to the ship: full, finished, or out of water with a fire to fight
    const full = aboard > 0 && (aboard >= s.cap || !out && !loose), plan0 = loose && sw.g && sw.g.rig ? s.rigPlan(sw) : null, walk0 = plan0 && plan0.mode === 'fetch' && plan0.way && plan0.way.clear && plan0.way.far > 38, man = !loose && !hanging && s.gunner && fire && s.tank > .02, dry = s.tank < .04 && fire && (loose || s.gunner) || walk0 && (aboard >= 4 || s.tank < .3); // tops up and drops people off while the swimmer has a walk ahead
    { const far = flat(h.pos, s.base.pos) / 9; if (s.fuel < far + 50) this.thirst = true; else if (s.fuel > s.fuelMax * .9) this.thirst = false; } const low = this.thirst && !this.led && !coming && (!hanging || s.hung || s.fuel < flat(h.pos, s.base.pos) / 9 + 25); /* enough left to get back to the ship, and no more */
    const wait = sw.mode === 'dead' || this.ashore(s); if (wait && !s.hung || low || s.wireOff) this.ferry = true; /* no wire, no winch: down on the ship for a new one */ else if (!this.led && !coming && (!hanging || s.hung && aboard >= s.cap) && (full || dry)) this.ferry = true; if (this.ferry && !wait && !this.thirst && !s.wireOff && !aboard && !coming && (s.tank > .97 || !s.onPad && s.tank > .5) && !(s.onPad && s.fuel < s.fuelMax * .7)) this.ferry = false; /* down on the ship anyway: fills up before leaving */
    if (this.ferry && !(this.led && !wait)) { const b = s.base, p = b.world(0, 0, b.pad, V()), d = flat(h.pos, p), gap = h.pos.y - p.y; if (d < 4 || gap < 11 && d < 7) { go(p.x, p.z, 0, .3); o.up = clamp(((s.wireOff ? 0 : 4.4) - gap) * .24 + (b.v.y - h.v.y) * .06, -.5, 1); } else travel(p, p.y + (d < 45 ? 13 : 18)); return o; }
    if (this.led) return this.flyLed(s, o, { go, height, travel, base, want: base });
    if (h.pos.y - s.base.pos.y < 11 && flat(h.pos, s.base.pos) < 30) { o.up = 1; return o; }
    if (man) { // someone is at the cannon and nobody is out: put them where they can see the flames
      const at = this.vantage(s, fire); if (at) { travel(at, at.y); this.nose = { x: fire.x - h.pos.x, z: fire.z - h.pos.z, d: 14 }; return o; }
    }
    if (loose) {
      const plan = s.rigPlan(sw), here = sw.g && sw.g.rig ? plan.spot || sw.f.c : R.open(sw.f.c), ready = s.hung || s.tow && flat(sw.f.c, here) < 9 || !sw.g || plan.mode === 'up' && flat(sw.f.c, here) < 14 || plan.mode === 'bring' && plan.home && plan.home.clear || plan.mode === 'up' && !s.hoseAt.near;
      if (fire && s.tank > .02 && !ready) { // the hose
        if (!this.post || this.post.w.distanceTo(fire) > 6 || s.t - this.post.t > 5) this.post = { w: fire.clone(), t: s.t, at: this.vantage(s, fire) }; const at = this.post.at, give = () => { s.noHose = s.noHose.filter(q => q.t > s.t); s.noHose.push({ w: fire.clone(), t: s.t + 20 }); this.post = null; this.dud = 0; s.hoseAt = null; }; if (!at) give(); else { const d = travel(at, at.y), nz = h.point(NOZZLE, V()), tip = V(fire.x, fire.y + .6, fire.z); if (d < 9 && nz.distanceTo(tip) < 54 && R.sees(nz, tip)) { o.jet = { on: true, at: tip }; this.dud = 0; } else if (d < 4 && (this.dud = (this.dud || 0) + 1) > 240) give(); if (d < 6) this.nose = { x: fire.x - h.pos.x, z: fire.z - h.pos.z, d: 14 }; return o; }
      }
      this.post = null; const wet = !sw.g, y = wet ? Math.max(base, R.top(here, 8) ? R.top(here, 8) + 7 : 0) : Math.max(R.top(here, 8) + 8, here.y + 9), k = s.hook, d = this.drift || (this.drift = V()), low = s.L > 7; d.x += ((low ? k.x - s.hoistNow.x : 0) - d.x) * .03; d.z += ((low ? k.z - s.hoistNow.z : 0) - d.z) * .02; const l = Math.hypot(d.x, d.z), m = l > 8 ? 8 / l : 1, was = travel(V(here.x - d.x * m, 0, here.z - d.z * m), y, HOIST.x); if (was < 1.1 && s.hold) o.x = o.y = 0; if (fire && s.tank > .02) { const nz = h.point(NOZZLE, V()), tip = V(fire.x, fire.y + .6, fire.z); if (nz.distanceTo(tip) < 50 && R.sees(nz, tip)) o.jet = { on: true, at: tip }; } return o;
    }
    const g = s.rigGoal(); if (!g || s.carry || sw.mode === 'off' && sw.own.rise && !sw.g) { const t = R.top(h.pos, 8); height(t ? Math.max(t + 8, h.pos.y - 2) : Math.max(base, h.pos.y - 4)); if (!s.hold) go(h.pos.x, h.pos.z); return o; }
    const v = g.d.g && g.d.g.rig ? g.d.g : null; if (s.seated(sw) && v && (v.helipad || v.id === 'QR' && !R.bays.pad.fell && R.bays.pad.lean < .8) && s.room) { const m = R.by.H, p = m.world(-1.5, 0, 0, V()), d = flat(h.pos, p); if (d < 4) { go(p.x, p.z, 0, .3); o.up = clamp((3.5 - (h.pos.y - p.y)) * .3 - h.v.y * .06, -.45, 1); } else travel(p, p.y + 9); return o; } // low over the helipad: they climb in
    const p = v ? R.spot(g.d.f.hip, v) || g.d.f.c : R.under(g.d.f.c, 7) ? R.open(g.d.f.c) : g.d.f.c, t = R.top(p, 8), y = v ? Math.max(t + 8, p.y + 9) : Math.max(base, t ? t + 7 : 0), d = travel(p, y, HOIST.x); if (d < (v ? .9 : 2.5) && s.hold) o.x = o.y = 0; return o;
  },
  // Arms gone, on the wire with nobody in hand: up to the seat to get them back, as the crews at sea do
  rigTired(s) { const sw = s.swimmer; if (sw.mode === 'sill' || s.grip > .9) this.worn = false; else if (s.grip < .12 && !s.carry && !s.tow) this.worn = true; return !!this.worn && !s.loose && !s.carry; },
  rigReel(s) {
    const sw = s.swimmer, h = s.heli, hp = s.hoistNow, R = s.rig; if (['sill', 'gun', 'in', 'out'].includes(sw.mode) || this.skidWait(s, sw)) return 0;
    if (s.loose) { if (s.hung) return -1; const at = sw.g && sw.g.rig ? R.spot(sw.f.hip, sw.g) || sw.f.c : sw.f.c; if (this.ferry || flat(hp, at) > 9) return s.L > 5 ? -1 : 0; if (s.t < (this.freeT || 0)) return -1; if (sw.g && sw.g.rig && s.hook.y < sw.f.hip.y - 1.1 && s.L > 4) return -1; this.snag = s.hook.y > at.y + 2.5 && s.L > hp.y - s.hook.y + 3 ? (this.snag || 0) + 1 : 0; if (this.snag > 150) { this.freeT = s.t + 3; this.snag = 0; } const slack = s.L - Math.hypot(hp.x - at.x, hp.y - at.y - .9, hp.z - at.z); return slack > 2.2 ? -1 : slack < .5 ? 1 : 0; }
    const g = s.rigGoal(); if (s.wantUp || s.carry || sw.own.rise || !g || !s.room || this.rigTired(s)) return -1; const v = g.d.g && g.d.g.rig ? g.d.g : null, spot = v ? R.spot(g.d.f.hip, v) || g.d.f.c : g.d.f.c; if (sw.g) return s.L > h.pos.y - sw.f.hip.y + 4 ? 0 : 1; if (flat(spot, hp) > 7) return s.L > 5 ? -1 : 0; if (v && spot.y > sw.f.hip.y + .5) return -1;
    const floor = v ? spot.y - 1.6 : s.sea.at(sw.f.c.x, sw.f.c.z, s.t, {}).h; return s.L > h.pos.y - floor + 6 ? 0 : 1;
  },
  rigSwim(s) {
    const sw = s.swimmer, R = s.rig, h = s.heli, own = sw.own, o = { x: 0, y: 0, grab: false, clip: false, hold: !!(s.carry || s.tow) }, act = (++this.n % 24) === 0, hook = s.hook, hp = s.hoistNow, gap = s.hookGap();
    { // Down for somebody and back in the door with nobody: leave that one for a minute and try the next, as a person would
      const seat = sw.mode === 'sill', got = () => s.people.filter(d => d.state === 'aboard' || d.state === 'boarding' || d.state === 'safe').length, q = this.sortie; if (!seat && !q) this.sortie = { d: s.nextUp && s.nextUp.d, n: got() }; else if (seat && q) { this.sortie = null; const d = q.d; if (d && (d.state === 'water' || d.state === 'deck') && got() <= q.n) (s.passUp || (s.passUp = new Map())).set(d, s.t + 60); } }
    const head = (p, k = 1) => { const x = p.x - sw.f.c.x, z = p.z - sw.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); k = Math.min(k, l * .7); o.x = (x * c - z * n) / l * k; o.y = -(x * n + z * c) / l * k; return l; };
    if (sw.mode === 'sill') { const g = s.rigGoal(); if (!g || !s.room) return o; const v = g.d.g && g.d.g.rig ? g.d.g : null; if (v && (v.helipad || v.id === 'QR' && !R.bays.pad.fell && R.bays.pad.lean < .8)) return o; const p = v ? R.spot(g.d.f.hip, v) || g.d.f.c : R.under(g.d.f.c, 7) ? R.open(g.d.f.c) : g.d.f.c; if (flat(p, h.point(V(HOIST.x, 0, 0), V())) < (v ? 2.6 : 6) && s.grip > .98 && Math.hypot(h.v.x, h.v.z) < 3.5 && h.pos.y - p.y < 44) { if (++this.wait > 25) { o.grab = true; this.wait = 0; } } else this.wait = 0; return o; }
    if (sw.mode === 'skid') { const g = s.rigGoal(); if (act && s.canClimb && (own.skidUp || own.rise || !g || !s.room || this.rigTired(s))) o.grab = true; return o; } /* on the skid: in through the door when they have come up, otherwise waiting for the winch */
    if (sw.mode === 'off') {
      if (s.carry) { if (!s.latched) { o.clipHold = true; if (act) o.clip = true; } return o; } const g = s.rigGoal(); const worn = this.rigTired(s); if (s.canClimb && act && (own.rise || s.L < 2 && (!s.room || !g || worn))) { o.grab = true; return o; } if (own.rise || worn) return o;
      if (sw.g && sw.g.rig && sw.g.bay.lean < .6) { if (act) o.clip = true; return o; } if (g && (sw.wet > .1 || g.dist < 4)) { const k = Math.max(1, Math.hypot(g.right, g.ahead)); o.x = g.right / k; o.y = g.ahead / k; if (g.dist < g.reach + .8) o.hold = !s.spent; } return o;
    }
    if (!s.loose) return o; if (own.fade !== null) { o.clip = act; return o; }
    if (flat(hp, sw.f.c) > 30 && act && s.t - own.flareT > 15 && (s.tow || !sw.g)) o.flare = true;
    if (!sw.g && own.plan && own.plan.way && s.t - own.plan.t < 1.5) { head(own.plan.way.next); return o; } if (!sw.g && sw.f.c.y > 9 && gap > 4) { const a = R.near(sw.f.hip, null); if (a >= 0) { head(R.w[a]); return o; } } if (!sw.g || !sw.g.rig) { if (sw.wet > .3 && act && own.ring && !own.float && gap > 5 && s.grip < .92) o.float = true; const p = R.under(sw.f.c, 6) ? R.open(sw.f.c) : gap < 14 ? hook : sw.f.c; head(p); if (act && gap < 2.5 && !s.hung) o.clip = true; return o; }
    if (own.hot > .12) { const a = R.near(sw.f.hip, sw.g), e = a >= 0 ? R.flood(a, k => !R.hot[k] && R.cells[k].nb.every(n => !R.hot[n]), false) : -1; if (e >= 0) { const l = R.trail(e); head(R.w[l[Math.min(l.length - 1, 2)]]); return o; } } // out of the flames first
    const plan = s.rigPlan(sw), way = plan.way, near = plan.spot && flat(plan.spot, sw.f.c) < 3, low = Math.abs(hook.y - sw.f.c.y) < 3 && flat(hook, sw.f.c) < 8;
    const walk = w => { if (!w) return; if (w.block >= 0 && w.at < 5) { const b = R.w[w.block]; if (flat(b, sw.f.c) < 4) head(V(sw.f.c.x * 2 - b.x, 0, sw.f.c.z * 2 - b.z), .5); return; } own.jam = Math.hypot(sw.f.v.x, sw.f.v.z) < .35 ? (own.jam || 0) + 1 : 0; if (own.jam > 70) { own.jam = 0; own.tight = s.t + 2; } if (s.t < (own.tight || 0) && w.l.length > 1) { const a = R.near(sw.f.hip, sw.g), i = w.l.indexOf(a), c = R.w[w.l[Math.max(0, i)]]; head(flat(c, sw.f.c) > .5 && !(own.sq === a) ? c : (own.sq = a, R.w[w.l[Math.min(i + 1, w.l.length - 1)]])); } else head(w.next); }; // waits short of a fire for the water
    if (plan.mode === 'fetch') { const d = plan.d, n = d.f.c.distanceTo(sw.f.c); if (d.hurt && n < 3) { head(d.f.c); if (n < 2.4) o.hold = !s.spent; } else if (n > 2.6) walk(way); return o; }
    if (s.tow) { o.hold = true; if (gap < 2.5 && !s.hung) { o.clipHold = true; if (act) o.clip = true; head(hook, .5); } else if (near && low) head(hook); else walk(way); return o; }
    if (plan.mode === 'bring') { if (!near) { walk(way); return o; } if (low && !s.hung && s.room) { const d = plan.crowd.sort((a, b) => a.f.c.distanceTo(sw.f.c) - b.f.c.distanceTo(sw.f.c))[0]; if (d && head(d.f.c) < 2.3) o.hold = !s.spent; } return o; }
    if (gap < 2.5 && !s.hung) { if (act) o.clip = true; } else if (near && low) head(hook); else walk(way); return o;
  }
});
})();
