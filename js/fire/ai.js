// AI firefighters. One goes in, one runs the truck, and either works with a person in the other place.
{
const { Tower, F, FLOORS, Z1, Z0, LEVELS, HYDRANT, SUPPLY, RACK, SEATAT, PIPE, PER, LONG } = Fire, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
class Buddy {
  constructor(i, quick = 1) { this.i = i; this.quick = quick; this.n = 0; this.stuck = 0; this.sweep = 0; }
  think(s) { const d = s.crew[this.i]; this.n++; this.s = s; this.d = d; this.o = { x: 0, y: 0, yaw: d.own.yaw, pitch: 0 }; if (d.own.mode === 'dead' || d.own.mode === 'down' || d.own.mode === 'vault') return {}; if (d.role === 'truck') { this.driver(); } else this.inside(); return this.o; }
  get act() { return this.n % 20 === 0; }
  // ---------- Getting about ----------
  face(p, y) { const d = this.d, dx = p.x - d.f.c.x, dz = p.z - d.f.c.z, l = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz); this.o.yaw = d.own.yaw + clamp(wrap(want - d.own.yaw), -.14, .14) ; if (y !== undefined) this.o.pitch = Math.atan2(y - d.f.c.y - .1, l || .1); return Math.abs(wrap(want - d.own.yaw)) < .2; }
  walk(p, k = 1) { const d = this.d, dx = p.x - d.f.hip.x, dz = p.z - d.f.hip.z, l = Math.hypot(dx, dz); if (l < .05) return l; const c = Math.cos(this.o.yaw), n = Math.sin(this.o.yaw), m = Math.min(k, l * 1.6 + .15) / l, v = d.f.v, ux = dx / l, uz = dz / l, along = v.x * ux + v.z * uz, x = dx * m - (v.x - ux * along) * .3, z = dz * m - (v.z - uz * along) * .3; this.o.x = x * c - z * n; this.o.y = -(x * n + z * c); return l; } // steers against sideways drift
  price(c) { const T = this.s.tower, z = T.zones[T.zi[c]], w = this.water ? .25 : 1; return (T.slab[c] < .35 && !T.ledge[c] ? 9 : 0) + (T.b[c] > .08 ? 7 : 0) * w + clamp((z.T - 180) / 40, 0, 14) * w * .35; }
  gate(p) { return (p.za && p.za.sealed || p.zb && p.zb.sealed) ? 60 : p.locked ? 7 : this.s.tower.shut(p) ? 1.5 : 0; }
  // Walks to a point through doors, up stairs and round furniture. Returns how far is left.
  go(to, near = .5) {
    const s = this.s, d = this.d, T = s.tower, p = d.f.hip, me = { x: p.x, y: p.y - d.tall + .1, z: p.z }, key = `${to.x | 0},${to.y | 0},${to.z | 0}`; if (!T.inside(me.x, me.y, me.z) && !T.inside(to.x, to.y + .3, to.z) && p.z > Z1) return this.street(to); const onStairs = me.x < -8 && me.z < -1.5 && T.inside(me.x, me.y, me.z);
    if (!this.way || this.key !== key || (this.again = (this.again || 0) - 1) < 0 && (!onStairs || !this.way.length) || this.ver !== T.version) { const way = onStairs ? this.fromStairs(me, to) : T.route(me, to, c => this.price(c), q => this.gate(q)); this.again = 45; this.key = key; this.ver = T.version; if (!way) { this.way = null; return 99; } this.cost = way.cost; if (!onStairs) way.shift(); this.way = way; }
    const way = this.way; while (way.length > 1 && !(way[0].port && T.shut(way[0].port)) && Math.hypot(way[0].x - p.x, way[0].z - p.z) < (way[0].stair ? .45 : .55) && Math.abs(way[0].y - me.y) < 1.2) way.shift();
    if (!way.length) return Math.hypot(to.x - p.x, to.z - p.z); const w = way[0], q = w.port;
    if (q && T.shut(q)) { this.upTo(q); return 9; }
    if (q) { const a = q.wall.along === 'x'; const far = Math.sign(a ? w.z - q.wall.at : w.x - q.wall.at), off = (a ? p.z - q.wall.at : p.x - q.wall.at) * -far, wide = Math.abs(a ? p.x - q.c : p.z - q.c); if (off > -.3) { const u = wide < .2 + Math.max(0, off - .3) * .5 || off < .42 && wide < q.w / 2 - .22 ? .6 : -.72; this.toward(a ? { x: q.c, z: q.wall.at + far * u } : { x: q.wall.at + far * u, z: q.c }); return 9; } }
    const last = way.length === 1 && Math.abs(to.y - me.y) < 1.2 ? Math.hypot(to.x - p.x, to.z - p.z) : 9; if (last < near) return last; this.toward(last < 9 && way.length === 1 && Math.hypot(w.x - p.x, w.z - p.z) < 1 ? to : w); return last;
  }
  // Changed their mind on the stairs: up or down, whichever is quicker from here
  fromStairs(me, to) {
    const T = this.s.tower, low = me.x < -10 && me.z > -5, land = me.z <= -5, y = me.y - .1, k = clamp(Math.floor((y + (low ? .3 : -.5)) / F), 0, FLOORS - 2), h = k * F + F / 2, P = (x, y, z) => ({ x, y, z, c: T.cell(-10.5, k * F + .3, -1), stair: true }), a = P(-11, k * F, -1.4), b = P(-11, h, -5.6), c = P(-9, h, -5.6), d = P(-9, (k + 1) * F, -1.4);
    const ways = [[low ? [a] : land ? [b, a] : [c, b, a], { x: -10.5, y: k * F + .3, z: -1 }], [low ? [b, c, d] : land ? [c, d] : [d], { x: -9.5, y: (k + 1) * F + .3, z: -1 }]].map(([l, from]) => { const w = T.route(from, to, c => this.price(c), q => this.gate(q)); if (!w) return null; const n = w.cost, o = [...l, ...w]; o.cost = n + l.length * 4; return o; }).filter(Boolean).sort((a, b) => a.cost - b.cost); return ways[0] || null;
  }
  toward(p) { if (!this.eyes) this.face(p); this.walk(p); const v = this.d.pace || 0; this.stuck = v < .3 ? this.stuck + 1 : 0; if (this.stuck > 70) { this.o.x = Math.sin(this.n * .05); this.o.y = -.6; if (this.stuck > 105) { this.stuck = 0; this.way = null; } } }
  upTo(q) { const p = this.d.f.hip, a = q.wall.along === 'x', side = a ? Math.sign(p.z - q.wall.at) : Math.sign(p.x - q.wall.at), at = a ? { x: q.c, z: q.wall.at + side * .75 } : { x: q.wall.at + side * .75, z: q.c }, l = Math.hypot(at.x - p.x, at.z - p.z), on = this.face(q); if (l > .35) this.walk(at); else if (on) this.open(q); }
  open(q) { // with the hand, or with the axe if it is locked
    const s = this.s, d = this.d, o = d.own; if (!q.locked) { if (this.act) { const l = s.options(d)[0]; if (l && l.kind === 'door') this.o.act = true; else { this.o.y = .3; } } return; }
    if (o.load) { if (this.act) this.o.lift = true; return; } if (o.hose) { if (this.act) { this.o.swap = true; this.force = { q, till: this.n + 1200 }; } return; } if (o.tool !== 'axe') { if (this.act) this.o.swap = true; return; } this.o.use = true;
  }
  press(kind) { if (!this.act) return; const l = this.s.options(this.d)[0]; if (l && l.kind === kind) this.o.act = true; else if (this.s.options(this.d).some(o => o.kind === kind)) this.o.act = true; }
  // What is burning in front, near enough to matter
  threat(r = 7) {
    const s = this.s, T = s.tower, p = this.d.f.c, me = T.zoneAt(p.x, p.y, p.z), way = this.way || []; let b = null, bd = 1e9; const c0 = T.cell(p.x, p.y - .5, p.z); if (c0 < 0) return null; const near = new Set(); let n = 0; for (const w of way) { if (n++ > 6 || w.stair) break; near.add(T.zi[w.c]); } if (me) near.add(me.id);
    const [x0, , z0, k] = T.centre(c0); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const c = T.cell(x0 + i, k * F + .3, z0 + j); if (c < 0 || T.b[c] < .1 || !near.has(T.zi[c])) continue; const l = Math.hypot(i, j); if (l < bd && l <= r) { const [x, y, z] = T.centre(c); if (!T.sees({ x: p.x, y: p.y + .1, z: p.z }, { x, y: y + .7, z })) continue; bd = l; b = { x, y: y + .4, z, l, c }; } }
    const hot = [...near].map(i => T.zones[i]).sort((a, b) => b.T - a.T)[0]; return { fire: b, hot: hot && hot.T > 230 ? hot : null, zone: me };
  }
  fight(t) { // cool the hot gas first, then the seat of the fire, sweeping as it goes
    const d = this.d, o = d.own, T = this.s.tower; this.sweep += .16; const h = o.hose; if (!h || !h.wet) return false; if (!t.fire && !(t.hot && t.hot.T > 280)) return false; const p = d.f.c, z = t.zone || t.hot;
    if (t.fire) { const gas = t.hot && t.hot.T > 420 && Math.sin(this.sweep * .45) > .2, f = t.fire; this.eyes = true; const on = this.face({ x: f.x + Math.sin(this.sweep) * .5, z: f.z + Math.cos(this.sweep * .7) * .5 }, gas ? T.storey(p.y) * F + 2.9 : f.y); this.o.use = on || h.on; if (h.fog !== (f.l < 3 || o.hot > 300 && f.l < 6)) { if (this.n % 45 === 0) this.o.mode = true; } if (f.l > 4.5 && o.heat < .55 && o.hot < 420) return 'near'; if (f.l < 2.2 || o.hot > 380) this.o.y = -.5; else if (o.heat < .3 && o.hot < 260 && f.l > 2.8) this.o.y = .45; return true; }
    const q = t.hot, at = { x: q.x, z: q.z }; if (q !== t.zone) { const g = (this.way || []).find(w => T.zi[w.c] === q.id); if (g) { at.x = g.x; at.z = g.z; } else return false; } const up = T.storey(p.y) * F + 2.4; if (!T.sees({ x: p.x, y: p.y + .2, z: p.z }, { x: at.x, y: up, z: at.z })) return false; this.eyes = true; this.o.use = this.face({ x: at.x + Math.sin(this.sweep) * 1.5, z: at.z }, T.storey(p.y) * F + 2.8) || h.on; if (!h.fog && o.hot > 250 && this.n % 45 === 0) this.o.mode = true; return o.heat < .55 && o.hot < 420 ? 'near' : true;
  }
  // ---------- Going in ----------
  inside() {
    const s = this.s, d = this.d, o = d.own, T = s.tower, p = d.f.c, home = s.inHouse(d); this.eyes = false; this.water = !!(o.hose && o.hose.wet);
    if (!this.was || o.use || o.busy || o.mode !== 'on' || this.water || this.was.distanceTo(p) > .8) { this.was = (this.was || p.clone()).copy(p); this.wait = 0; } else if (++this.wait > 420) { this.wait = 0; this.way = null; this.goal = null; this.back = null; this.need = undefined; this.jig = 50; } // nothing has happened for seven seconds: think again
    if (this.jig > 0) { this.jig--; this.o.yaw = o.yaw; this.o.y = Math.sin(this.n * .11) > 0 ? 1 : -1; this.o.x = .5; return; } this.o.low = !o.load && (o.smoke > .35 || o.hot > 130);
    if (d.g === s.lift) return this.riding(); if (o.busy) return;
    if (this.n % 6 === 0 || !home) this.seen = home ? this.threat(12) : null; const t = this.seen, bad = t && (t.fire && t.fire.l < 6 || t.hot && t.hot.T > 330);
    if (o.load) { const w = this.exit(); if (w) return; this.go({ x: -.5, y: 0, z: 9.4 }); if (!home && p.z > Z1 + 1.9) { if (this.act) this.o.lift = true; return; }
      if (bad && !this.dash && t.fire && t.fire.l < 3.5 && (this.count(t) > 5 || t.hot && t.hot.T > 600)) { const h = this.line(); if (h && h.wet && o.heat < .5) { if (this.act) { this.o.lift = true; this.back = h; } this.o.x = this.o.y = 0; } } return; }
    if (this.back) { const h = this.back; if (!s.hoses.includes(h) || h.by && h.by !== d) this.back = null; else if (o.hose !== h) { this.fetch(h); return; } else this.back = null; }
    if (home && (o.heat > .6 || !this.water && !o.load && o.heat > .3 && o.hot > 330) || this.cool && o.heat > .2) { this.cool = true; if (this.water && t) this.fight(t); const back = T.storey(p.y - .5), core = T.zones[back * 11]; this.go(core.T > 90 && back ? { x: -9.6, y: (back - 1) * F, z: .2 } : { x: -9.6, y: back * F, z: .4 }); return; } this.cool = false;
    if (o.air < .3 || this.swap && o.air < .95) { this.swap = true; if (o.hose) { if (this.act) this.o.swap = true; return; } if (home) this.go({ x: -.5, y: 0, z: 9.4 }); else if (this.street(RACK) < .7) this.press('rack'); return; } this.swap = false;
    if (this.force) { const { q, till } = this.force; if (q.locked && T.shut(q) && this.n < till && !o.hose && home && flat(q, d.f.hip) < 3 && T.storey(p.y - .5) === q.k) { this.upTo(q); return; } this.force = null; } // hose down, axe out: see the door through before picking it up again
    // who next: a partner who is down, then whoever has least time
    const mate = s.crew.find(m => m !== d && m.own.mode === 'down' && !m.by && s.inHouse(m)); if (!this.goal || this.goal.by || !(this.goal.state === 'in' || this.goal.own && this.goal.own.mode === 'down') || mate && this.goal !== mate || this.n % 240 === 0) this.goal = mate || this.choose(); const g = this.goal;
    if (!g) { if (home) this.go({ x: -.5, y: 0, z: 9.4 }); return; } const k = T.storey(g.f.c.y - .4), at = { x: g.f.hip.x, y: k * F, z: g.f.hip.z };
    if (!home && s.seat && s.seat.human && s.lift.pos.y < 1.2 && g.zone && g.zone.z > 0 && g.zone.n > 6 && flat(s.lift.pos, p) < 14) { this.street(s.lift.pos); if (flat(s.lift.pos, p) < 2.2) this.press('platform'); return; } // a person on the ladder controls: ride with them
    if (this.need === undefined || this.n % 60 === 0) { const l = T.route({ x: p.x, y: d.f.hip.y - d.tall + .1, z: p.z }, at, c => this.price(c), q => this.gate(q)); this.need = !!l && l.some(w => w.c < T.b.length && w.c >= 0 && (T.b[w.c] > .08 || T.zones[T.zi[w.c]].T > 260)); }
    if (!home && !o.hose && !this.water) { const h = s.hoses.find(h => h.kind === 'dry' && h.ready && h.p.z > Z1 && flat(h.p, p) < 12); if (h) { if (this.street(h.p) < 1.1) this.press('dry'); return; } } // never go up without a reel
    if (this.need && !this.water) { // water first, from the outlet on the floor below if the hose will reach
      if (!o.hose) { const h = this.line(at); if (h) { this.fetch(h); return; } this.need = false; } else { const j = this.floorFor(k, at), q = PIPE(j); this.go({ x: q.x - .3, y: j * F, z: q.z - .3 }, .45); if (Math.hypot(q.x - p.x, q.z - p.z) < 1.2 && T.storey(p.y - .5) === j) { this.face(q); this.press(s.hoses.some(h => h.src === 'pipe' + j) ? 'uncouple' : 'couple'); } return; }
    }
    if (this.shift && o.hose && o.hose.wet) { const j = +o.hose.src.slice(4), q = PIPE(j); if (o.hose.kind === 'pipe') { this.go({ x: q.x - .3, y: j * F, z: q.z - .3 }, .45); this.back = o.hose; this.pick = [k, k, at.x | 0]; if (Math.hypot(q.x - p.x, q.z - p.z) < 1.2 && T.storey(p.y - .5) === j) { this.face(q); this.press('uncouple'); } return; } } this.shift = false; // too short from here: take it off and carry it up
    if (o.hose && o.hose.kind === 'supply') { if (this.act) this.o.swap = true; return; } if (bad && !this.water && !this.need) this.need = true;
    if (bad && this.water) { const r = this.fight(t); if (r === true) return; } const far = this.go(at, 1); this.o.use = this.o.use || false; if (this.water && o.hose.taut && T.storey(p.y - .5) >= k) this.tight = (this.tight || 0) + 1; else this.tight = 0; if (this.tight > 50) { this.tight = 0; if (+o.hose.src.slice(4) !== k && o.hose.kind === 'pipe') this.shift = true; else if (this.act || true) { this.o.swap = true; this.need = false; } return; } // out of hose: go on without it
    if (g.f.c.distanceTo(p) < 1.55 && T.zoneAt(p.x, p.y, p.z) === T.zoneAt(g.f.c.x, g.f.c.y, g.f.c.z)) { this.o.x = this.o.y = 0; if (this.act) this.o.lift = true; }
  }
  count(t) { const T = this.s.tower; let n = 0; for (const w of (this.way || []).slice(0, 8)) if (w.c < T.b.length && T.b[w.c] > .2) n++; return n; }
  // Pick a reel up, wherever it was left
  fetch(h) { const p = this.d.f.c, g = h.grab, k = this.s.tower.storey(g.y); if (this.s.tower.inside(g.x, g.y, g.z)) this.go({ x: g.x, y: k * F, z: g.z }, .6); else if (this.s.inHouse(this.d)) this.go({ x: -.5, y: 0, z: 9.4 }); else this.street(g); if (h.ready && g.distanceTo(p) < 1.9) this.press(h.kind); }
  // The nearest reel worth having
  line() { const s = this.s, p = this.d.f.hip, T = s.tower, me = T.zoneAt(p.x, p.y, p.z); let b = null, bd = 1e9; for (const h of s.hoses) { if (h.by || h.fixed || h.kind === 'supply') continue; const g = h.grab, z = T.zoneAt(g.x, g.y, g.z); if (z && z.T > 230 && z !== me) continue; const w = T.route({ x: p.x, y: p.y - .8, z: p.z }, { x: g.x, y: g.y, z: g.z }, c => this.price(c), q => this.gate(q)); const n = w ? w.cost : 1e9; if (n < bd) { bd = n; b = h; } } return bd < 120 ? b : null; }
  // Which outlet to couple to: the floor below is safer, if the hose is long enough from there
  floorFor(k, at) { const T = this.s.tower, j = Math.max(0, k - 1); if (this.pick && this.pick[0] === k && this.pick[2] === (at.x | 0)) return this.pick[1]; const q = PIPE(j), w = T.route({ x: q.x, y: j * F + .3, z: q.z }, at); let L = 0; if (w) for (let i = 1; i < w.length; i++) L += Math.hypot(w[i].x - w[i - 1].x, (w[i].y - w[i - 1].y), w[i].z - w[i - 1].z); const u = w && L < LONG.hose - 3 ? j : k; this.pick = [k, u, at.x | 0]; return u; }
  choose() { const s = this.s, T = s.tower, p = this.d.f.hip, l = s.people.filter(d => d.state === 'in' && !d.by && !s.crew.some(m => m !== this.d && m.buddy && m.buddy.goal === d)); let b = null, bs = 1e9; for (const d of l) { const w = T.route({ x: p.x, y: p.y - .8, z: p.z }, { x: d.f.hip.x, y: T.storey(d.f.c.y - .4) * F, z: d.f.hip.z }, c => this.price(c), q => this.gate(q)); const n = (w ? w.cost : 400) + d.life * 90 - (d === this.goal ? 25 : 0); if (n < bs) { bs = n; b = d; } } return b; }
  street(to) { const d = this.d, p = d.f.hip; let q = to; const T = this.s.tower; if (p.z > 11.9 && p.x > 5) { if (to.x < 5) q = { x: 6.9, z: 10.9 }; } else if (to.x > 5.5 && to.z > 12 && p.x < 6.4) q = { x: 6.9, z: 10.9 }; this.toward(q); return Math.hypot(to.x - p.x, to.z - p.z); }
  exit() { // a waiting platform at a window in this room is quicker than the stairs
    const s = this.s, d = this.d, p = d.f.c, z = s.tower.zoneAt(p.x, p.y, p.z), q = z && s.inHouse(d) && z.ports.find(q => q.kind === 'window' && flat(q, s.lift.pos) < 2.6 && Math.abs(s.lift.pos.y - q.k * F - .6) < 1.4); if (!q) return false; if (!q.open) return false; const i = s.inward(q), at = { x: q.x + i.x * .9, z: q.z + i.z * .9 }; this.face(q); if (Math.hypot(at.x - d.f.hip.x, at.z - d.f.hip.z) > .4) this.toward(at); else this.press('window'); return true;
  }
  riding() {
    const s = this.s, d = this.d, L = s.lift, T = s.tower, o = d.own; const q = T.ports.find(q => q.kind === 'window' && Math.hypot(q.x - L.pos.x, q.z - L.pos.z) < 2.7 && Math.abs(q.k * F + .6 - L.pos.y) < 1.4), z = q && (q.za || q.zb), who = z && s.people.some(m => m.state === 'in' && T.zoneAt(m.f.c.x, m.f.c.y, m.f.c.z) === z); this.eyes = true;
    if (o.load || !who) { if (L.pos.y < 1.3 && (o.load || (this.idle = (this.idle || 0) + 1) > 600)) { this.idle = 0; this.press('down'); } return; } this.face(q); if (Math.hypot(L.v.x, L.v.y, L.v.z) > .5) return; if (!q.open) { if (o.tool !== 'axe') { if (this.act) this.o.swap = true; } else { this.walk({ x: q.x, z: L.pos.z - .35 }); this.o.use = true; } } else this.press('window');
  }
  // ---------- The truck ----------
  driver() {
    const s = this.s, d = this.d, o = d.own, L = s.lift, T = s.tower; if (o.mode !== 'seat') return this.water1(); if (!s.mains && !s.supply.by && this.n > 60 && !s.crew.some(m => m.g === L)) { if (this.act) this.o.act = true; return; }
    if (!this.plan || this.n % 30 === 0) this.plan = this.job(); const P = this.plan, B = L.base; let yaw = .75, pitch = -.42, len = 6.6; if (P.q) { const x = P.q.x, y = P.q.k * F + .3 + (P.up || 0), z = Z1 + 1.95, h = Math.hypot(x - B.x, B.z - z); yaw = Math.atan2(x - B.x, B.z - z); pitch = Math.atan2(y - B.y, h); len = Math.hypot(h, y - B.y); }
    const room = (B.z - Z1 - 1.85) / Math.max(.05, Math.cos(L.yaw) * Math.cos(L.pitch)); len = Math.min(len, room); if (!P.q && L.pos.y > 2) { len = Math.min(len, 6.6); } const e = wrap(yaw - L.yaw), f = pitch - L.pitch, g = len - L.len; this.o.x = clamp(e * 5 - L.vy * 3, -1, 1); this.o.y = clamp(f * 8 - L.vp * 5, -1, 1); this.o.len = clamp(g * 1.4 - L.vl * .4, -1, 1); if (Math.abs(e) < .012) this.o.x = 0; if (Math.abs(f) < .008) this.o.y = 0; if (Math.abs(g) < .07) this.o.len = 0;
    this.o.yaw = L.aim.yaw; this.o.pitch = L.aim.pitch; if (P.fire && (s.tank > .25 || this.o0 && s.tank > .06)) { if (!this.spot || this.n % 24 === 0) { let b = -1; for (const c of T.cellsOf(P.fire)) { const v = T.b[c] * (.4 + Math.random()); if (v > b) { b = v; this.spot = T.centre(c); } } } const from = L.pos, t = { x: this.spot[0], z: this.spot[2], k: P.fire.k }, dx = t.x - from.x, dz = t.z - from.z, r = Math.hypot(dx, dz), hi = P.high && Math.sin(this.n * .021) > .3; this.o.yaw = Math.atan2(-dx, -dz); this.o.pitch = Math.atan2((hi ? t.k * F + 2.8 : t.k * F + .4) - from.y - .55, r) + .007 * r; const near = Math.abs(e) < .3 && Math.abs(f) < .2; this.o.use = near; } this.o0 = this.o.use;
  }
  job() {
    const s = this.s, T = s.tower, L = s.lift, rider = s.crew.find(m => m.g === L), win = z => z.ports.find(q => q.kind === 'window' && q.wall.at === Z1), south = z => z && z.z > 1.5; if (rider) { if (rider.own.load || this.fetch && rider.own.air < .3) return {}; const l = s.people.filter(p => p.state === 'in' && !p.by && south(p.zone) && win(p.zone)); if (!l.length) return {}; l.sort((a, b) => a.life - b.life); const keep = l.find(p => p === this.last) || l[0]; this.last = keep; return { q: win(keep.zone) }; }
    for (const m of s.crew) if (m.own.mode === 'on' && s.inHouse(m)) { const z = T.zoneAt(m.f.c.x, m.f.c.y, m.f.c.z); if (z && z.k && south(z) && win(z) && (m.own.load || m.human || this.held === m)) { this.held = m; return { q: win(z) }; } }
    const crewIn = z => s.crew.some(m => T.zoneAt(m.f.c.x, m.f.c.y, m.f.c.z) === z), hot = T.zones.filter(z => south(z) && z.burning > 2 && win(z) && win(z).open && !crewIn(z)).sort((a, b) => (b === this.on ? 1e6 : b === this.off ? -1e6 : 0) + b.burning * b.T - (a === this.on ? 1e6 : a === this.off ? -1e6 : 0) - a.burning * a.T)[0]; if (hot !== this.on) { this.on = hot; this.onT = s.t; } else if (hot && s.t - this.onT > 24) { this.off = hot; this.on = null; } if (hot && s.tank > .06) return { q: win(hot), up: .4, fire: hot, high: hot.T > 350 };
    return {};
  }
  water1() { // off the seat: run the supply line from the truck to the hydrant, then get back on
    const s = this.s, d = this.d, o = d.own, u = s.supply; this.eyes = false; if (o.busy) return; if (o.hose && o.hose !== u) { if (this.act) this.o.swap = true; return; } if (o.hose) { if (this.street(HYDRANT) < 1.6) this.press('hydrant'); return; } if (!s.mains && !u.by) { if (this.street(u.grab) < 1.2) this.press('supply'); return; } if (this.street(SEATAT) < .9) this.press('seat');
  }
}
globalThis.Buddy = Buddy;
}
