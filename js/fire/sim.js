// The fire rescue: a crew on foot, the ladder truck, hoses, water, air and the people inside. Uses the same jointed bodies as the sea rescues.
// No drawing in here. The building and how fire moves through it are in tower.js.
(function () {
const { Sim, DT, clamp, _ } = Rescue, { V, Q, G, UP, H, Doll, stick, solve, settle } = _, { Tower, Reel, Rubble, F, FLOORS, PER, X0, X1, Z0, Z1, TOP } = Fire;
const SUB = Math.round(DT / H), a1 = V(), a2 = V(), a3 = V(), a4 = V(), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), box = (x0, x1, y0, y1, z0, z1, o) => ({ x0, x1, y0, y1, z0, z1, ...o });
const LEVELS = {
  squall: { name: 'Smoky', pace: .65, people: 4, seats: 1, pre: 45, tough: .85, patch: 1.1, stand: 230, weak: .2 },
  storm: { name: 'Blaze', pace: .85, people: 6, seats: 2, pre: 45, sealed: 1, tough: .52, patch: 2.1, stand: 175, weak: .35 },
  monster: { name: 'Inferno', pace: .98, people: 8, seats: 3, pre: 40, sealed: 2, tough: .54, patch: 2.9, stand: 145, weak: .45 }
};
const FOLK = [['Nan', 'nan'], ['Biscuit', 'dog'], ['Student', 'student'], ['Teacher', 'teacher'], ['Plumber', 'plumber'], ['Nurse', 'nurse'], ['Neighbour', 'neighbour'], ['Gardener', 'gardener'], ['Baker', 'baker']];
const TRUCK = { x: 0, z: 13.5, y: 3.3, body: box(-4.6, 5.6, 0, 2.6, 12.2, 14.8, { truck: 1 }) }, AMB = box(-18, -12.6, 0, 2.5, 11.6, 13.8, { amb: 1 }), HYDRANT = V(14, 0, 11), INLET = V(6.1, 0, 13.2), RACK = V(-3.2, 0, 11.7), SEATAT = V(0, 0, 11.7), OUTLETS = [V(2.4, .9, 12.1), V(3.6, .9, 12.1)], PIPE = k => V(-8.35, k * F + 1, 1.15);
const TANK = 1800, FLOW = { straight: 8, fog: 6.5, pipe: 6.5, cannon: 24, mains: 45 }, REELS = [V(-4.5, 0, 11.3), V(-5.4, 0, 11.3), V(-6.3, 0, 11.3)], SUPPLY = V(6.6, 0, 13.2), HEAVE = 1.25, SWING = .64;
const OUTSEAT = i => V(OUTLETS[i].x, .92, 12), PIPESEAT = k => V(-8.66, k * F + 1, 1.24);

// The platform at the end of the ladder. Something you can stand on, so it answers the same questions as a deck.
class Lift {
  constructor() { Object.assign(this, { yaw: .75, pitch: -.42, len: 6.6, vy: 0, vp: 0, vl: 0, sag: 0, sagV: 0, aim: { yaw: 0, pitch: -.1 }, pos: V(), q: Q(), qi: Q(), sp: V(), sq: Q(), sqi: Q(), v: V(), w: V(), n: V(0, 1, 0), half: 1, tilt: 0, quake: 0, k: 0, base: V(TRUCK.x, TRUCK.y, TRUCK.z) }); this.boxes = [box(-1.05, 1.05, -.14, 0, -.75, .75), box(-1.05, 1.05, 0, 1, -.79, -.71), box(-1.05, 1.05, 0, 1, .71, .79), box(-1.09, -1.01, 0, 1, -.75, .75), box(1.01, 1.09, 0, 1, -.75, .75)]; this.move(0); this.v.set(0, 0, 0); }
  tip(yaw, pitch, len, o) { return o.set(this.base.x + Math.sin(yaw) * Math.cos(pitch) * len, this.base.y + Math.sin(pitch) * len, this.base.z - Math.cos(yaw) * Math.cos(pitch) * len); }
  hits(tower, yaw, pitch, len) { // the ladder and the platform have to stay out of the building, the truck and the ground
    const t = this.tip(yaw, pitch, len, a1); if (t.y < .16) return true; for (let i = 0; i <= 12; i++) { const u = i / 12, x = this.base.x + (t.x - this.base.x) * u, y = this.base.y + (t.y - this.base.y) * u, z = this.base.z + (t.z - this.base.z) * u, m = i === 12 ? 1 : .3; if (x > X0 - m && x < X1 + m && z > Z0 - m && z < Z1 + m && y < TOP + .4) return true; }
    const b = TRUCK.body; return t.y < b.y1 + .3 && t.x > b.x0 - 1.1 && t.x < b.x1 + 1.1 && t.z > b.z0 - .9 && t.z < b.z1 + .9;
  }
  drive(inp, tower, load) { // heavy hydraulics: they take time to start and stop
    const go = (v, want, max, a) => v + clamp(want * max - v, -a * DT, a * DT); this.vy = go(this.vy, inp.x || 0, .42, .5); this.vp = go(this.vp, inp.y || 0, .26, .35); this.vl = go(this.vl, inp.len || 0, 2.1, 2.4);
    const n = { yaw: this.yaw + this.vy * DT, pitch: clamp(this.pitch + this.vp * DT, -.5, 1.3), len: clamp(this.len + this.vl * DT, 5.2, 26) }; for (const [k, v] of [['yaw', 'vy'], ['pitch', 'vp'], ['len', 'vl']]) { const t = { yaw: this.yaw, pitch: this.pitch, len: this.len }; t[k] = n[k]; if (this.hits(tower, t.yaw, t.pitch, t.len)) { if (Math.abs(this[v]) > (k === 'len' ? .7 : .12)) this.sagV -= Math.abs(this[v]) * .5; this[v] = 0; } else this[k] = t[k]; }
    const soft = .15 + this.len / 26; this.sagV += (-(this.sag + load / 160 * .05 * soft) * 30 - this.sagV * 2.6 - this.vp * 9 * soft) * DT; this.sag = clamp(this.sag + this.sagV * DT, -.5, .5); this.move(DT);
  }
  move(dt) { const o = a2.copy(this.pos); this.tip(this.yaw, this.pitch, this.len, this.pos); this.pos.y += this.sag; this.q.setFromAxisAngle(UP, -this.yaw); this.qi.copy(this.q).conjugate(); this.w.set(0, -this.vy, 0); if (dt) this.v.copy(this.pos).sub(o).divideScalar(dt); this.sp.copy(this.pos); this.sq.copy(this.q); this.sqi.copy(this.qi); }
  sub() {} local(p, o) { return o.set(p.x, p.y, p.z).sub(this.pos).applyQuaternion(this.qi); } world(x, y, z, o) { return o.set(x, y, z).applyQuaternion(this.q).add(this.pos); }
  velAt(p, o) { const x = p.x - this.pos.x, z = p.z - this.pos.z; return o.set(this.v.x + this.w.y * z, this.v.y, this.v.z - this.w.y * x); }
  floor(x, y, z) { return Math.abs(x) < 1.12 && Math.abs(z) < .82 && y > -.5 && y < 1.6 ? 0 : -99; } close() { return this.boxes; }
  out(p, r, n, body, near) { for (const b of near || this.boxes) { if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) continue; const s = [b.y1 + r - p.y, p.x - b.x0 + r, b.x1 + r - p.x, p.z - b.z0 + r, b.z1 + r - p.z, p.y - b.y0 + r], m = Math.min(...s), i = s.indexOf(m); n.set(i === 1 ? -1 : i === 2 ? 1 : 0, i === 0 ? 1 : i === 5 ? -1 : 0, i === 3 ? -1 : i === 4 ? 1 : 0); return m; } return 0; }
}

class FireSim {
  constructor(level = 'storm', o = {}) {
    const L = this.level = LEVELS[level], rnd = this.rnd = o.rnd || Dice.roll; Object.assign(this, { fire: true, weather: level, t: 0, ot: 0, over: null, overT: 0, events: [], drops: [], tank: 1, mains: false, cannon: false, aimC: V(), pens: {} });
    const T = this.tower = new Tower(L, rnd); T.yard = [TRUCK.body, AMB, box(HYDRANT.x - .2, HYDRANT.x + .2, 0, .9, HYDRANT.z - .2, HYDRANT.z + .2, { hydrant: 1 })]; this.pool = new Fire.Pool(T); this.lift = new Lift(); this.rubble = new Rubble(this); this.hoses = REELS.map((p, i) => new Reel(this, i, 'hose', p)); this.supply = new Reel(this, 9, 'supply', SUPPLY); this.supply.couple('inlet', V(5.84, .78, 13.2), 0); this.supply.n[0].x = 5.84; this.hoses.push(this.supply); this.decks = [T, this.lift]; this.alight(o);
    this.crew = []; (o.crew || ['truck', 'firefighter']).forEach(r => this.recruit(r));
    this.dolls = [...this.crew, ...this.people]; for (const d of this.dolls) d.std = d.tall; this.swimmers = this.crew; this.remember();
  }
  // Another firefighter steps up, at the start or part way through
  recruit(r) { const i = this.crew.length, d = new Doll({ name: 'Crew ' + (i + 1), look: 'fire' + (i % 4 + 1), i, vest: 0, scale: 1 }); d.role = r; d.fire = 1; d.state = 'crew'; d.own = { mode: 'on', air: 1, heat: 0, tool: 'axe', yaw: 0, pitch: 0, hose: null, load: null, links: [], swing: 0, busy: 0, down: 0, nozzle: V(), aim: V(0, 0, -1), low: 0, fogT: 0, bell: 0 }; d.place(V(-1.5 + i * 1.3, d.tall, 10.6), V(0, 0, -1)); this.crew.push(d); d.std = d.tall; if (r === 'truck' && !this.seat) this.sit(d, true); if (this.dolls) { this.dolls.push(d); this.pts = this.keep = null; this.remember(); } return d;
  }
  alight(o) { // where it started, and who is home
    const T = this.tower, L = this.level, r = this.rnd, rooms = T.zones.filter(z => z.room), pick = l => l.splice(r() * l.length | 0, 1)[0], seats = []; const cand = rooms.filter(z => z.k >= 1 && z.k <= 3 && z.n !== 1 && (!o.front || z.n > 6));
    for (let i = 0; i < L.seats && cand.length; i++) { const c = cand.filter(z => !seats.some(s => s.k === z.k)), z = c.length ? c[r() * c.length | 0] : cand[0]; seats.push(z); cand.splice(cand.indexOf(z), 1); T.light(z, 2.2); const d = z.ports.find(p => p.kind === 'door'); if (d) { d.locked = false; d.open = 1; } T.smash(z.ports.find(p => p.kind === 'window')); }
    this.seats = seats; T.remap(); for (let i = 0; i < L.pre * 10; i++) T.step(.1); T.events.length = 0; this.people = []; // and it has got out into the corridor
    for (const z of seats) { const p = z.ports.find(p => p.kind === 'door'); for (const c of T.cellsOf(T.zones[z.k * 11 + 2])) if (Math.abs(T.centre(c)[0] - p.x) < L.patch) T.b[c] = Math.max(T.b[c], .45); }
    const lo = Math.min(...seats.map(s => s.k)); // Some rooms burned up all their air behind a shut door, and are waiting for more
    this.sealed = []; for (const z of rooms.filter(z => z.k >= 1 && z.n > 2 && !z.burning && !seats.includes(z)).sort(() => r() - .5)) { if (this.sealed.length >= (L.sealed || 0)) break; if (this.sealed.some(q => q.k === z.k)) continue; for (const p of z.ports) if (p.kind === 'door') { p.locked = false; p.open = 0; } this.sealed.push(z); z.sealed = true; z.T = 290; z.S = .97; z.o = .1; z.U = 1; for (const c of T.cellsOf(z)) { T.char[c] = .35 + r() * .3; T.f[c] = Math.max(.4, T.f[c] - .2); if (r() < .3) T.b[c] = .16; } } T.remap();
    const free = rooms.filter(z => z.n !== 1 && !z.sealed && !seats.includes(z) && z.k >= lo && !z.burning), folk = FOLK.slice(), near = free.filter(z => seats.some(s => s.k === z.k)); // some are cut off on the same floor, the rest are above it
    for (let i = 0; i < L.people && free.length; i++) { const c = near.filter(z => free.includes(z)), z = (i % 2 === 0 && c.length ? c[r() * c.length | 0] : free[r() * free.length | 0]); free.splice(free.indexOf(z), 1); const [name, look] = folk.splice(i ? r() * folk.length | 0 : 0, 1)[0], ok = T.waycells(), cells = T.cellsOf(z).filter(q => ok[q]), sill = cells.filter(q => Math.abs(T.centre(q)[2]) > 5 && Math.abs(T.centre(q)[0] - z.x) < 1.6), c0 = (r() < .55 && sill.length ? sill : cells), [x, y, zz] = T.centre(c0[r() * c0.length | 0]);
      const d = new Doll({ name, look, i, scale: i % 3 === 2 && look !== 'dog' ? .92 : 1, vest: 0 }); d.state = 'in'; d.dry = 1; d.warm = d.life = 1; d.zone = z; d.faint = r() < L.weak; if (d.faint) d.life = .52; d.place(V(x, y + d.tall, zz), V(0, 0, z.z < 0 ? -1 : 1)); d.home = V(x, y, zz); this.people.push(d); }
    for (const z of T.zones) if (this.people.some(d => d.zone === z)) for (const p of z.ports) if (p.kind === 'door' && r() < .75) p.open = 0; T.remap(); if (o.safe) for (const d of this.people) if (o.safe.includes(d.name)) this.free(d, true);
  }
  emit(type, p, s = 1, o) { this.events.push({ type, x: p.x, y: p.y, z: p.z, s, ...o }); }
  // What the music listens to
  get outside() { return this.left.length; } get swimmer() { return this.cue || (this.cue = { mode: 'sill' }); } get carry() { return this.crew.some(d => d.own.load); }
  get saved() { return this.people.filter(d => d.state === 'safe').length; }
  get left() { return this.people.filter(d => d.state !== 'safe' && d.state !== 'lost'); }
  inHouse(d) { return this.tower.inside(d.f.c.x, d.f.c.y, d.f.c.z) && d.f.c.z < Z1 - .1; }

  // ---------- Buttons ----------
  // Everything a person could do from where they stand, nearest first and favouring what they face
  options(d) {
    const T = this.tower, o = d.own, p = d.f.hip, l = [], look = a1.set(-Math.sin(o.yaw), 0, -Math.cos(o.yaw)).clone(), add = (kind, q, r, go, bias = 0, label, at) => { const x = q.x - p.x, z = q.z - p.z, n = Math.hypot(x, z), y = Math.abs((q.y ?? 0) - (p.y - d.std)); if (n > r || y > 2.1) return; l.push({ kind, n: n + bias - (n > .3 ? (x * look.x + z * look.z) / n * .55 : 0), go, label: label || kind, at: at || { x: q.x, y: foot + 1.15, z: q.z }, ref: q }); }, L = this.lift, inLift = d.g === L, foot = p.y - d.tall;
    if (inLift) { // out of the platform: through a window, or down to the ground
      for (const q of T.ports) if (q.kind === 'window' && q.open && Math.hypot(q.x - L.pos.x, q.z - L.pos.z) < 2.9 && Math.abs(q.k * F + .9 - L.pos.y - .3) < 1.5) { const s = this.inward(q); add('window', { x: q.x, y: foot, z: q.z }, 3.6, () => this.vault(d, () => a3.set(q.x + s.x * .85, q.k * F + d.std, q.z + s.z * .85), 1.1, q.k * F + 1.75), -1, 'Climb in'); }
      if (L.pos.y < 2.2) add('down', { x: p.x, y: foot, z: p.z }, 2, () => { const w = this.clear(L.pos, 1.7); this.vault(d, () => a3.set(w.x, d.std, w.z), .9, L.pos.y + 1.9); }, 0, 'Step off'); return l.sort((a, b) => a.n - b.n);
    }
    const lx = L.pos.x - p.x, lz = L.pos.z - p.z; if (Math.hypot(lx, lz) < 2.3 && Math.abs(L.pos.y - foot) < 1.4 && !this.inHouse(d)) add('platform', { x: L.pos.x, y: foot, z: L.pos.z }, 2.3, () => this.vault(d, () => L.world(0, d.std, 0, a3), .9, L.pos.y + 1.9), 0, 'Ride ladder');
    for (const q of T.ports) { if (q.k !== T.storey(p.y - .5) || flat(q, p) > 2.4) continue;
      if (q.kind === 'door' && !q.burnt && !q.front) add('door', { x: q.x, y: foot, z: q.z }, 1.75, () => this.door(q, d), T.shut(q) ? 0 : .35, q.tried && q.locked ? 'Locked' : q.closing ? 'Hold open' : !T.shut(q) ? 'Shut' : d.human && o.low > .5 ? q.open > 0 ? 'Shut' : 'Open a crack' : 'Open');
      if (q.kind === 'window' && q.open) { const s = this.inward(q), inside = this.inHouse(d), out = V(q.x - s.x * 1.9, 0, q.z - s.z * 1.9); const lift = flat(L.pos, out) < 2.4 && Math.abs(L.pos.y - q.k * F - .6) < 1.5; if (inside && lift) add('window', { x: q.x, y: foot, z: q.z }, 1.7, () => this.vault(d, () => L.world(0, d.std, 0, a3), 1.1, q.k * F + 1.8), -.5, 'Onto ladder'); else if (q.k === 0) add('window', { x: q.x, y: foot, z: q.z }, 1.6, () => this.vault(d, () => a3.set(q.x + s.x * (inside ? -.9 : .9), d.std, q.z + s.z * (inside ? -.9 : .9)), 1, 1.75), 0, inside ? 'Climb out' : 'Climb in'); } }
    for (const h of this.hoses) if (h.ready && !o.load && !o.hose) { const q = h.grab; add(h.kind, { x: q.x, y: h.src ? Math.max(foot, q.y - 1.2) : q.y - h.r, z: q.z }, 1.5, () => this.takeHose(d, h), -.2, h.kind === 'supply' ? 'Take supply hose' : h.wet ? 'Take hose' : 'Take reel', { x: q.x, y: q.y + (h.src ? .3 : .55), z: q.z }); }
    if (o.hose && o.hose.kind === 'supply') { if (flat(HYDRANT, p) < 1.7) add('hydrant', HYDRANT, 1.7, () => { const h = o.hose; o.hose = null; h.by = null; h.fixed = true; h.tip.set(HYDRANT.x - .2, .62, HYDRANT.z); h.still = 0; this.mains = true; this.emit('couple', HYDRANT); }, -1, 'Connect'); return l.sort((a, b) => a.n - b.n); }
    if (!o.load) {
      if (!this.seat) add('seat', SEATAT, 1.4, () => this.sit(d), 0, 'Get on');
      const k = T.storey(p.y - .5), pq = PIPE(k), at = [...(this.inHouse(d) ? [['pipe' + k, pq, { x: pq.x, y: k * F, z: pq.z }, PIPESEAT(k)]] : []), ...OUTLETS.map((q, i) => ['out' + i, q, q, OUTSEAT(i)])]; // where a reel can be coupled up, or let go again
      for (const [src, q, w, seat] of at) { const h = this.hoses.find(h => h.src === src), up = { x: q.x, y: q.y + .45, z: q.z }; if (h) add('uncouple', w, 1.3, () => { h.uncouple(); this.emit('couple', q); }, h === o.hose ? .1 : .5, 'Disconnect', up); else if (o.hose && o.hose.kind === 'dry' && o.hose.full) add('couple', w, 1.4, () => { o.hose.couple(src, seat, Math.PI / 2); this.emit('couple', q); }, -1, 'Connect', up); }
    }
    add('rack', RACK, 1.5, () => { o.busy = 1.8; o.fresh = true; this.emit('bottle', RACK); }, o.air > .97 ? 2 : 0, 'Fresh air'); return l.sort((a, b) => a.n - b.n);
  }
  // Someone close enough to pick up
  near1(d) { let b = null, bd = 1.75; for (const m of this.dolls) { if (m === d || !(m.state === 'in' || m.state === 'out' || (m.own && m.own.mode === 'down')) || m.by || !m.own && m.f.hip.z > Z1 + 1.2 && m.g !== this.lift && m.f.hip.y < 1.4) continue; const n = m.f.c.distanceTo(d.f.c); if (n < bd) { bd = n; b = m; } } return b; }
  // Something the axe would go through, straight ahead
  hackable(d) { const T = this.tower, c = d.f.c, k = T.storey(d.f.hip.y - .5), o = d.own; for (let r = .35; r < 1.6; r += .15) { const x = c.x - Math.sin(o.yaw) * r, z = c.z - Math.cos(o.yaw) * r, b = T.blocked(x, k * F + 1.3, z) || T.blocked(x, k * F + .7, z); if (b) return b.port && (b.port.kind === 'window' || b.port.locked && b.port.tried) ? { x: b.port.x, y: k * F + 1.3, z: b.port.z } : null; } return null; }
  // What each button does right here, for the badges on screen: { key, label, at }. Whatever else is in reach comes back as plain dots.
  asks(d) {
    const o = d.own, l = [], dots = []; if (this.over || d.down > 0 || o.busy) return { l, dots }; if (o.mode === 'seat') return { l, dots }; if (o.mode !== 'on') return { l, dots }; const q = this.options(d); q.forEach((e, i) => { if (e.kind === 'rack' && o.air > .97) return; if (!i) { l.push({ key: e.label === 'Locked' ? null : 'act', label: e.label, at: e.at }); } else dots.push(e.at); });
    if (!o.load) { const m = this.near1(d); if (m) l.push({ key: 'lift', label: 'Carry', at: { x: m.f.c.x, y: m.f.c.y + .45, z: m.f.c.z } }); if (o.tool === 'axe' && !o.hose) { const b = this.hackable(d); if (b) l.push({ key: 'use', label: 'Break', at: b }); } } else if (!this.inHouse(d) && d.f.hip.z > Z1 + 1.2) l.push({ key: 'lift', label: 'Put down', at: { x: d.f.c.x, y: d.f.c.y + .9, z: d.f.c.z } });
    const T = this.tower, p = d.f.hip, k = T.storey(p.y - .5), inn = this.inHouse(d), far = (a, r) => { const n = Math.hypot(a.x - p.x, a.z - p.z); if (n > 1.5 && n < r && Math.abs(a.y - p.y) < 1.9 && !q.some(e => e.at.x === a.x && e.at.z === a.z)) dots.push(a); }; if (!o.load) { for (const h of this.hoses) if (h.ready && !o.hose) far({ x: h.grab.x, y: h.grab.y + .4, z: h.grab.z }, 7); if (o.hose && o.hose.kind === 'dry') { if (inn) far({ x: PIPE(k).x, y: PIPE(k).y + .45, z: PIPE(k).z }, 7); } if (o.hose && o.hose.kind === 'supply') far({ x: HYDRANT.x, y: 1.3, z: HYDRANT.z }, 14); } if (!inn && o.air < .6) far({ x: RACK.x, y: 1.3, z: RACK.z }, 12); return { l, dots };
  }
  // What the hands can do with whatever they hold
  hands(d) { const o = d.own, h = o.hose; if (o.mode === 'seat') return [['spray', 'Water'], ['out', 'Extend'], ['in', 'Retract'], ['act', 'Get off']]; if (o.load) return [['lift', 'Put down']]; if (h && h.kind === 'supply') return [['swap', 'Put down']]; if (h && h.wet) return [['use', 'Spray'], ['mode', h.fog ? 'Jet' : 'Fog'], ['swap', 'Put down']]; if (h) return [['swap', 'Put down reel']]; return o.tool === 'axe' ? [['use', 'Swing'], ['swap', 'Heat camera']] : [['use', 'Look closer'], ['swap', 'Axe']]; }
  inward(q) { return q.wall.along === 'x' ? { x: 0, z: q.wall.at > 0 ? -1 : 1 } : { x: q.wall.at > 0 ? -1 : 1, z: 0 }; }
  clear(p, r) { let b = null, bd = 99; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (this.tower.inside(x, .5, z) || this.tower.yard.some(q => x > q.x0 - .4 && x < q.x1 + .4 && z > q.z0 - .4 && z < q.z1 + .4) || z < Z1 + .5 && Math.abs(x) < 12.6 && z > Z0 - .5) continue; const n = Math.abs(x) * .1 + Math.abs(z - 9.5); if (n < bd) { bd = n; b = { x, z }; } } return b || { x: p.x, z: p.z }; }
  door(q, d) {
    const T = this.tower, at = { x: q.x, y: q.k * F + 1, z: q.z }, low = d.human && d.own.low > .5; d.own.push = .4;
    if (q.closing) { q.closing = 0; return; } if (!T.shut(q)) { q.closing = .01; return; } if (q.locked) { q.tried = true; q.rattle = .45; this.emit('locked', at); return; }
    if (q.ajar < .2 && !(q.open > 0)) { const L = T.leaf(q), c = d.f.c, a = L.a + .6 * L.s, side = Math.sign((c.x - q.x) * -Math.sin(L.a) + (c.z - q.z) * -Math.cos(L.a)) || 1; void a; q.s = -side; } // away from you
    q.who = d; if (low) { if (q.open > 0) { T.set(q, 0); this.emit('shut', at); } else { T.set(q, .2); T.breath(q, 5); this.emit('door', at, .5); } return; } T.breath(q); T.set(q, 1); this.emit('door', at);
  }
  // Doors have weight. The leaf swings away from whoever opens it and shoves aside anyone behind it, and it cannot shut on someone standing in the way: it moves them out first.
  doors(dt) {
    const T = this.tower; for (const p of T.ports) {
      if (p.kind !== 'door' || p.front || p.burnt) continue; const to = p.closing ? 0 : T.shut(p) ? p.open > 0 ? .13 : 0 : 1, busy = p.closing || Math.abs(to - p.ajar) > .03; if (!busy) { p.stop = 1; p.jam = 0; continue; }
      const X = p.wall.along === 'x', L = T.leaf(p), y = p.k * F; let stop = 1, held = 0; for (const d of this.dolls) {
        if (d.state === 'safe' || d.state === 'lost' || d.by || d.own && (d.own.mode === 'seat' || d.own.mode === 'vault') || Math.abs(d.f.c.y - y - .8) > 1.3) continue; const c = d.f.c, limp = d.own ? d.own.mode === 'down' : d.life <= .55, shove = (x, z, v) => { for (const q of [...d.core, d.p.nk]) { q.vx += clamp(x * v - d.f.v.x, -2, 2) * .3; q.vz += clamp(z * v - d.f.v.z, -2, 2) * .3; } };
        if (p.closing) { const across = X ? c.z - p.wall.at : c.x - p.wall.at, along = (X ? c.x : c.z) - p.c; if (Math.abs(across) > .42 || Math.abs(along) > p.w / 2 + .15) continue; held = .4; const s = Math.sign(across) || 1; shove(X ? 0 : s, X ? s : 0, limp ? 1.2 : 1.9); continue; }
        if (!to || d === p.who) continue; const x = c.x - L.x, z = c.z - L.z, r = Math.hypot(x, z); if (r > p.w + .22 || r < .1) continue; const a = L.s * wrap(Math.atan2(-z, x) - L.a), m = Math.asin(Math.min(1, .3 / r)), now = p.ajar * 1.75; if (a < -.1 || a > 1.95 || a - m > now + .12) continue; const g = L.a + L.s * a; shove(-Math.sin(g) * L.s, -Math.cos(g) * L.s, limp ? 1.3 : 2); if (!p.jam) this.emit('thud', c, .4); p.jam = (p.jam || 0) + dt; if (p.jam < 1.6) stop = Math.min(stop, Math.max(p.ajar, (a - m) / 1.75)); }
      p.stop = stop; p.hold = held; if (!p.closing) continue; if (held) { if ((p.closing += dt) > 3) { p.closing = 0; this.emit('thud', { x: p.x, y: y + 1, z: p.z }, .5); } } else if (p.ajar < .12) { p.closing = 0; p.chock = this.hoses.some(h => h.n.some(q => Math.abs(q.y - y - .3) < .6 && Math.abs((X ? q.z : q.x) - p.wall.at) < .3 && Math.abs((X ? q.x : q.z) - p.c) < p.w / 2)); T.set(p, 0); this.emit('shut', { x: p.x, y: y + 1, z: p.z }); } // a hose through the doorway keeps it from closing all the way
    }
  }
  // Over a sill, into the platform or onto the seat: the body follows an arc, with whoever is on the shoulders
  vault(d, to, dur, top, done) { const o = d.own; o.vault = { t: 0, dur, from: d.f.hip.clone(), to, top, done }; o.mode = 'vault'; d.down = 0; this.emit('climb', d.f.c, .6); }
  sit(d, now) { const o = d.own; this.seat = d; this.letGo(d); const at = () => this.seatAt(a3), fix = () => { o.mode = 'seat'; for (const k of ['hL', 'hR']) { d.p[k].w = 0; } }; if (now) { d.place(at(), V(0, 0, -1)); fix(); } else this.vault(d, at, 1.1, 3.6, fix); }
  seatAt(o) { const y = this.lift.yaw; return o.set(TRUCK.x - Math.cos(y) * .95 - Math.sin(y) * .1, TRUCK.y + .45, TRUCK.z - Math.sin(y) * .95 + Math.cos(y) * .1); }
  leave(d) { this.seat = null; for (const k of ['hL', 'hR']) d.p[k].w = 1 / d.p[k].m; this.vault(d, () => a3.set(SEATAT.x, d.std, SEATAT.z - .2), 1.1, 3.9); }
  takeHose(d, h) { const o = d.own; if (o.hose) this.letGo(d); o.hose = h; h.take(d); this.emit('take', d.f.c); }
  // Set the reel down beside you. If it is coupled up it stays that way, and anyone can pick it up again.
  letGo(d) { const o = d.own, h = o.hose; if (!h) return; o.hose = null; const q = h.src ? h.tip : h.p; if (this.tower.blocked(q.x, q.y, q.z)) q.set(d.f.hip.x, d.f.hip.y, d.f.hip.z); h.release(); }
  // Down on one knee, arms round them, up and over the right shoulder. Everything the body does on the way comes from where it is held.
  lift1(d) {
    const o = d.own; if (o.load) { if (o.heave >= 1) { o.lower = true; o.heave = .999; o.busy = .9; } return; } const b = this.near1(d); if (!b) return;
    this.letGo(d); o.load = b; o.heave = 0; o.lower = false; b.by = d; b.down = 0; if (b.own) { b.own.was = 1; this.letGo(b); this.putDown(b, true); } else b.state = 'carried'; const f = d.f, S = d.S, inn = q => { a1.set(q.x, q.y, q.z).sub(f.hip); return [a1.dot(f.right), a1.dot(f.up), -a1.dot(f.fwd)]; };
    o.from = {}; for (const k of ['sL', 'sR', 'hL', 'hR']) o.from[k] = inn(b.p[k]); o.grip = { sL: [-.21 * S, .48 * S, 0], sR: [.21 * S, .48 * S, 0], hL: [-.12 * S, 0, 0], hR: [.12 * S, 0, 0], nk: [0, .56 * S, 0] };
    o.links = []; for (const k in o.from) for (const c in o.grip) { const s = stick(b.p[k], d.p[c], 1, 0, 3e-6); s.k1 = k; s.c1 = c; o.links.push(s); } this.hang(d); o.busy = HEAVE; this.emit('lift', d.f.c);
  }
  // Where the body lies in the carrier's own frame, part way through: facing them at the chest, then tipping over the shoulder until it hangs down the back
  lay(d, b, u) {
    const S = d.S, k = clamp((u - .42) / .58, 0, 1), e = k * k * (3 - 2 * k), th = e * (Math.PI / 2 + .42), cs = Math.cos(th), sn = Math.sin(th), up = [0, cs, sn], hip = [.2 + .06 * e, -.02 + (.48 * S + .3) * Math.sin(Math.min(1, e * 1.25) * Math.PI / 2), -.5 + .3 * e], D = b.D, B = b.S, P = {};
    for (const [n, x, y] of [['sL', D.sh[0], D.sh[1]], ['sR', -D.sh[0], D.sh[1]], ['hL', D.hp[0], 0], ['hR', -D.hp[0], 0]]) P[n] = [hip[0] + x * B, hip[1] + up[1] * y * B, hip[2] + up[2] * y * B]; return P;
  }
  drape(d, b, u) { const f = d.f, k = clamp((u - .42) / .58, 0, 1), th = k * k * (3 - 2 * k) * (Math.PI / 2 + .42), c = Math.cos(th), s = Math.sin(th); return [V().copy(f.up).multiplyScalar(c).addScaledVector(f.fwd, -s), V().copy(f.up).multiplyScalar(-s).addScaledVector(f.fwd, -c)]; }
  hang(d) { const o = d.own, u = o.heave, P = this.lay(d, o.load, u), k = o.lower ? 1 : Math.min(1, u / .42), e = k * k * (3 - 2 * k); for (const s of o.links) { const p = P[s.k1], q = o.from[s.k1], c = o.grip[s.c1]; s.l = Math.hypot(q[0] + (p[0] - q[0]) * e - c[0], q[1] + (p[1] - q[1]) * e - c[1], q[2] + (p[2] - q[2]) * e - c[2]); } }
  // One step of the lift, or of setting someone down. Gives back how far the knees are bent.
  heave(d, dt) { const o = d.own; if (o.lower) { o.heave -= dt / .95; if (o.heave <= .4) { this.putDown(d); return 0; } this.hang(d); return clamp((.8 - o.heave) / .35, 0, 1) * .8; } o.heave = Math.min(1, o.heave + dt / HEAVE); this.hang(d); const u = o.heave; return u < .22 ? u / .22 : u < .4 ? 1 : Math.max(0, 1 - (u - .4) / .42); }
  putDown(d) { const o = d.own, b = o.load; if (!b) return; o.load = null; o.lower = false; o.heave = 1; o.busy = .8; o.links = []; b.by = null; for (const q of b.all) { q.vx = d.f.v.x * .5; q.vy = Math.min(q.vy, 0); q.vz = d.f.v.z * .5; } if (b.own) return; b.state = 'in'; this.emit('down', b.f.c); }
  free(d, now) { d.state = 'safe'; d.by = null; d.rest = now ? 0 : 2.5; d.slot = this.people.filter(p => p.state === 'safe').length; if (now) d.place(this.spot(d), V(0, 0, -1)); else this.emit('safe', d.f.c); }
  spot(d) { return a4.set(-18 + (d.slot % 5) * 1.25, d.tall, 9.6 + (d.slot / 5 | 0) * 1.1); }

  // ---------- One step ----------
  step(inp) {
    this.ot = this.t; this.t += DT; const T = this.tower, dt = DT; if (this.over) this.overT += dt; const ins = inp.crew || []; const seat = this.seat, si = seat ? ins[this.crew.indexOf(seat)] || {} : {};
    const riders = this.dolls.filter(d => d.g === this.lift || (d.by && d.by.g === this.lift)); this.lift.drive(seat && seat.own.mode === 'seat' && !this.over ? { x: si.x || 0, y: si.y || 0, len: si.len || 0 } : {}, T, riders.reduce((s, d) => s + d.mass, 0));
    if (seat && si.yaw !== undefined) { this.lift.aim.yaw = si.yaw; this.lift.aim.pitch = si.pitch || 0; } this.cannon = !!(seat && seat.own.mode === 'seat' && si.use) && this.tank > 0; if (this.cannon) { this.tank = Math.max(0, this.tank - FLOW.cannon / TANK * dt); const l = this.lift, y = l.aim.yaw, p = l.aim.pitch; this.spray(l.world(0, .55, -1.05, a1), a2.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)), 27, .018, FLOW.cannon, 'straight', l.v, 40); l.sagV += .12 * dt * Math.sin(this.t * 30); }
    if (this.mains) this.tank = Math.min(1, this.tank + FLOW.mains / TANK * dt);
    this.doors(dt); T.step(dt); T.blasts(); for (const e of T.events) this.heard(e); T.events.length = 0;
    for (const d of this.dolls) { for (const q of d.all) { q.ax = q.az = 0; q.ay = -G; q.ax -= q.vx * .05; q.az -= q.vz * .05; } d.frame(); d.g = null; if (d.p.hL.w && d.state !== 'lost' && !(d.own && d.own.mode === 'vault')) { const vy = d.f.v.y; this.footing(d); if (d.g) { if (d.fast < -10.5 && d.own && d.own.mode === 'on') this.collapse(d); else if (d.fast < -6) this.fell(d); d.fast = 0; if (d.g === T && d.state !== 'safe' && T.tread(d.f.hip.x, d.f.hip.y - d.tall, d.f.hip.z, dt, d.own && d.own.load ? 1.8 : 1) && (d.creak = (d.creak || 0) - dt) <= 0) { d.creak = .55; this.emit('creak', d.f.c, 1); } } else d.fast = Math.min(d.fast || 0, vy); } }
    this.crew.forEach((d, i) => this.act(d, this.over ? {} : ins[i] || {})); for (const d of this.people) this.folk(d); for (const h of this.hoses) h.step(); this.rubble.step(); this.flow(); this.solveAll(); for (const d of this.dolls) d.frame(); if (!this.over) this.rules();
  }
  // Straight through the floor: winded, not finished
  fell(d) { if (d.own) { if (d.own.mode !== 'on') return; this.knock(d, null, 1.7); d.own.heat = Math.min(.95, d.own.heat + .12); } else { d.life -= .12; const z = this.tower.zoneAt(d.f.c.x, d.f.c.y, d.f.c.z); if (z) d.zone = z; } this.emit('fell', d.f.c, 1); }
  heard(e) {
    this.events.push(e); if (e.type === 'plaster') this.rubble.plaster(e); if (e.port && (e.type === 'chop' || e.type === 'board' || e.type === 'burst')) this.rubble.timber(e); if (e.type === 'cave') this.rubble.cave(e); if (e.type === 'backdraft') this.rubble.blast(e); if (e.type !== 'backdraft' && e.type !== 'flashover') return; const z = e.zone, p = e.port; for (const d of this.dolls) { if (d.state === 'safe' || d.state === 'lost') continue; const c = d.f.c, inZ = this.tower.zoneAt(c.x, c.y, c.z) === z, by = p && Math.hypot(c.x - p.x, c.z - p.z) < 3.6 && Math.abs(c.y - p.k * F - 1) < 2; if (!inZ && !by) continue; if (e.type === 'backdraft') { const x = c.x - z.x, zz = c.z - z.z, l = Math.hypot(x, zz) || 1; this.knock(d, { x: x / l * 6, y: 2.5, z: zz / l * 6 }, 1.5); } if (d.own) d.own.heat = Math.min(1, d.own.heat + (e.type === 'backdraft' ? .35 : .2)); else d.life -= .15; }
  }
  // One firefighter: what the buttons do, then the muscles
  act(d, inp) {
    const o = d.own, T = this.tower, f = d.f, dt = DT; o.busy = Math.max(0, o.busy - dt); o.push = Math.max(0, (o.push || 0) - dt); if (inp.yaw !== undefined) { o.yaw = inp.yaw; o.pitch = clamp(inp.pitch || 0, -1.2, 1.2); } o.aim.set(-Math.sin(o.yaw) * Math.cos(o.pitch), Math.sin(o.pitch), -Math.cos(o.yaw) * Math.cos(o.pitch)); const aim = o.aim;
    this.breathe(d); if (o.mode === 'dead') return;
    if (o.mode === 'seat') { if (inp.act) return this.leave(d); const y = this.lift.yaw; d.orient(UP, a1.set(Math.sin(y), 0, -Math.cos(y)), 70, 13); d.pose('pilot', this.t, { x: inp.x || 0, y: inp.y || 0, up: inp.len || 0, yaw: 0 }); return; }
    if (o.mode === 'vault') { const u = o.vault; u.t = Math.min(1, u.t + dt / u.dur); const e = u.t * u.t * (3 - 2 * u.t), to = u.to(), arc = Math.max(0, u.top - Math.max(u.from.y, to.y)) + .1, x = u.from.x + (to.x - u.from.x) * e, z = u.from.z + (to.z - u.from.z) * e, y = u.from.y + (to.y - u.from.y) * e + Math.sin(Math.PI * u.t) * arc, k = 11, v = a4.set((x - f.hip.x) * k, (y - f.hip.y) * k, (z - f.hip.z) * k); for (const q of [...d.all, ...(o.load ? o.load.all : [])]) { q.ay += G; q.ax += (v.x - f.v.x) * 22; q.ay += (v.y - f.v.y) * 22; q.az += (v.z - f.v.z) * 22; } const w = a1.set(to.x - u.from.x, 0, to.z - u.from.z).normalize().clone(); d.orient(a2.copy(w).multiplyScalar(.35 * Math.sin(Math.PI * u.t)).setY(1).normalize(), w, 50, 12); d.hands(-1, -.2, .5, .4, .8); d.hands(1, .2, .5, .4, .8); d.feet(-1, -.12, -.45 - .2 * Math.cos(u.t * 6), .25, .8); d.feet(1, .12, -.5 + .2 * Math.cos(u.t * 6), .2, .8); if (u.t >= 1 && f.hip.distanceTo(to) < .35 || (u.late = (u.late || 0) + dt) > u.dur + 1) { o.mode = 'on'; o.vault = null; d.step = null; d.g0 = d.g = null; d.wv && d.wv.set(0, 0, 0); if (u.done) u.done(); } return; }
    if (o.mode === 'down') { d.orient(null, null, 0, 3); return; }
    if (this.fallen(d)) { if (o.hose && d.down > .3) this.letGo(d); return; }
    // buttons
    if (inp.act && !o.busy) { const l = this.options(d); if (l.length) l[0].go(); if (o.mode === 'vault') return; } if (inp.lift && !o.busy) this.lift1(d); if (inp.swap) { if (o.hose) this.letGo(d); else if (!o.load) { o.tool = o.tool === 'axe' ? 'tic' : 'axe'; this.emit('take', f.c, .5); } } if (inp.mode && o.hose) { o.hose.fog = !o.hose.fog; this.emit('twist', f.c); }
    o.look = !!inp.use && o.tool === 'tic' && !o.hose && !o.load; if (o.fresh && !o.busy) { o.fresh = false; o.air = 1; }
    const h = o.hose, use = !!inp.use && !o.busy && !o.load, water = h && h.wet, head = V(-Math.sin(o.yaw), 0, -Math.cos(o.yaw)); let push = 0;
    // moving: stooped under the smoke, slowed by a hose or a person
    o.low += ((inp.low && !o.load ? 1 : 0) - o.low) * .12; const lift = o.load && o.heave < 1 ? this.heave(d, dt) : 0; d.tall = d.std * (1 - .3 * o.low - .38 * lift); const mag = Math.min(1, Math.hypot(inp.x || 0, inp.y || 0)), c = Math.cos(o.yaw), n = Math.sin(o.yaw), dx = (inp.x || 0) * c - (inp.y || 0) * n, dz = -(inp.x || 0) * n - (inp.y || 0) * c, vmax = (o.load ? o.load.dog ? 3.6 : 2.7 : water ? h.on ? 2.2 : 3.7 : h ? 4 : 4.7) * (1 - .45 * o.low) * (o.heat > .7 ? .75 : 1) * (o.load && o.heave < 1 ? 0 : o.busy ? .25 : 1), face = d.face2 || (d.face2 = head.clone());
    if (use || water && inp.use) face.lerp(head, .2); else if (mag > .15) face.lerp(a1.set(dx, 0, dz).normalize(), .16); if (face.lengthSq() < .02) face.copy(head); face.y = 0; face.normalize();
    // the tool in hand
    const hold = {}, chest = a1.copy(f.c).addScaledVector(f.up, .12).clone();
    if (water) { const at = o.nozzle.copy(chest).addScaledVector(aim, use ? .55 : .42).addScaledVector(f.right, .12); at.addScaledVector(UP, use ? d.human ? .24 : 0 : -.22); hold[1] = at.clone().addScaledVector(use ? aim : face, -.05); hold[-1] = at.clone().addScaledVector(use ? aim : face, -.3).addScaledVector(UP, -.05); h.on = use && (h.kind === 'pipe' || this.tank > 0); if (h.on) { push = h.fog ? 2.4 : 4.2; if (this.crew.some(m => m !== d && m.own.mode === 'on' && !m.own.hose && flat(m.f.c, f.c) < 1.5 && Math.abs(m.f.c.y - f.c.y) < .6 && (m.f.c.x - f.c.x) * head.x + (m.f.c.z - f.c.z) * head.z < .2)) push *= .35; } } // someone behind on the line takes the kick
    else if (h && h.kind === 'supply') { const at = o.nozzle.copy(chest).addScaledVector(face, .36).addScaledVector(UP, -.2); hold[1] = at.clone().addScaledVector(f.right, .06); hold[-1] = at.clone().addScaledVector(f.right, -.08).addScaledVector(face, -.12); } // the end of the big line, in both hands
    else if (h) { const w = .17; hold[1] = h.p.clone().addScaledVector(f.right, w).addScaledVector(UP, .39); hold[-1] = h.p.clone().addScaledVector(f.right, -w).addScaledVector(UP, .39); }
    else if (o.load) { const b = o.load.p; const mid = (p, q, k = .5) => V(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k); if (o.heave < .62) { hold[1] = mid(b.hL, b.sL, .35); hold[-1] = mid(b.hR, b.sR, .7); } else { hold[1] = mid(mid(b.hL, b.hR), mid(b.kL, b.kR), .6); hold[-1] = o.heave < .95 ? mid(b.hR, b.kR, .5) : 'light'; } }
    else if (o.tool === 'axe') { // both hands on the shaft, all the time
      if (use && o.swing <= 0) { o.swing = SWING; o.struck = false; } const at = (r, u, w) => chest.clone().addScaledVector(f.right, r).addScaledVector(UP, u).addScaledVector(head, w), rest = [at(.17, -.06, .3), at(-.15, -.24, .26)], up = [at(.2, .42, .06), at(.04, .16, .24)], hit = [at(.04, .06, .5), at(-.03, -.14, .3)];
      let k = 0, a = rest, b = rest; if (o.swing > 0) { o.swing = Math.max(0, o.swing - dt); const u = 1 - o.swing / SWING, e = v => v * v * (3 - 2 * v); if (u < .45) { a = rest; b = up; k = e(u / .45); } else if (u < .62) { a = up; b = hit; k = (u - .45) / .17; } else { a = hit; b = rest; k = e((u - .62) / .38); } if (u > .6 && !o.struck) { o.struck = true; this.strike(d, head); } }
      hold[1] = a[0].lerp(b[0], k); hold[-1] = a[1].lerp(b[1], k);
    } else { const at = chest.clone().addScaledVector(face, use ? .3 : .34).addScaledVector(UP, use ? .22 : .06); hold[1] = at.clone().addScaledVector(f.right, .09); hold[-1] = use ? at.clone().addScaledVector(f.right, -.09) : 'light'; } // the heat camera, held up to look through
    if (o.push && !h && !o.load) hold[1] = d.local(.1, .4, .5, V());
    if (h && h.on) { if (h.kind !== 'pipe') this.tank = Math.max(0, this.tank - (h.fog ? FLOW.fog : FLOW.straight) / TANK * dt); const e = a3.copy(o.nozzle).addScaledVector(aim, .22); h.fog ? this.spray(e, aim, 12, .2, FLOW.fog, 'fog', f.v, 50) : this.spray(e, aim, 23, .012, h.kind === 'pipe' ? FLOW.pipe : FLOW.straight, 'straight', f.v, 32); if (h.fog) o.fogT = .3; } o.fogT = Math.max(0, o.fogT - dt);
    if (push) for (const q of d.core) { q.ax -= aim.x * push * 1.6; q.az -= aim.z * push * 1.6; }
    let sx = 0, sz = 0; if (d.human && mag > .3 && d.g === T) { const z = T.zoneAt(f.hip.x, f.hip.y, f.hip.z); if (z) for (const q of z.ports) { if (q.kind === 'window' || q.kind === 'shaft' || T.shut(q)) continue; const X = q.wall.along === 'x', a = X ? f.hip.z - q.wall.at : f.hip.x - q.wall.at, w = X ? f.hip.x - q.c : f.hip.z - q.c, v = X ? dz : dx; if (Math.abs(a) > 1.2 || Math.abs(w) > q.w / 2 + .3 || Math.abs(w) < .12 || v * -Math.sign(a) < .45 * mag) continue; const k = clamp(-w * 2.6, -1.3, 1.3) * mag; if (X) sx = k; else sz = k; break; } } // shoulders line up with a doorway you are walking into
    if (d.g) { this.walk(d, dx * vmax + sx, dz * vmax + sz, face); this.legs(d, this.t, 0, hold); } else { d.orient(UP, face, 20, 7); d.pose('tread', this.t); }
    if (o.load) { const b = o.load; for (const q of b.all) q.ay += G * (o.heave < 1 ? 1 : .88); if (o.mode === 'on') d.orient(a2.copy(UP).addScaledVector(f.fwd, .16 * (1 - o.heave) + .06).normalize(), V(f.fwd.x, 0, f.fwd.z).normalize(), o.heave < 1 ? 300 : 70, o.heave < 1 ? 32 : 15); /* braced under the weight */ const [u, w] = this.drape(d, b, o.heave); b.orient(u, w, 30, 9); if (o.heave > .9) { b.hands(-1, -.12, .95, .1, .12); b.hands(1, .12, .95, .1, .12); } }
  }
  strike(d, head) {
    if (d.own.pitch < -.62 && d.g === this.tower) { const T = this.tower, x = d.f.c.x + head.x * .75, z = d.f.c.z + head.z * .75, y = d.f.hip.y - d.tall, c = T.cell(x, y + .1, z); if (c >= 0) { const w = T.timber(c) ? T.slab[c] : 1; this.emit('sound', { x, y: y + .05, z }, w); if (w < .5 && !T.ledge[c]) { T.wear(c, .1); for (const e of T.events) this.heard(e); T.events.length = 0; } d.own.hit = this.t; return; } } // sounding the floor: solid boards ring, burnt ones do not
    const T = this.tower, c = d.f.c, k = T.storey(d.f.hip.y - .5), slip = [(Dice.roll() - .5) * .16, (Dice.roll() - .5) * .2], tall = Dice.roll() * .7; for (let r = .35; r < 1.75; r += .12) for (const y of d.human ? [d.p.hd.y - .05 + Math.sin(d.own.pitch) / Math.max(.4, Math.cos(d.own.pitch)) * r + slip[1], k * F + 1.3] : [k * F + .8 + tall + slip[1], k * F + 1.3]) { const x = c.x + head.x * r - head.z * slip[0], z = c.z + head.z * r + head.x * slip[0], b = T.blocked(x, y, z); if (!b || (!b.wall && !b.port)) continue; const got = T.chop(b, x, z, y); for (const e of T.events) this.heard(e); T.events.length = 0; if (got === 'door' && b.port) T.breath(b.port); d.own.hit = this.t; return; }
    this.emit('swish', c, .5);
  }
  // Air in the bottle, heat through the coat, and what happens when either runs out
  breathe(d) {
    const o = d.own, T = this.tower, dt = DT, p = a1.set(d.p.hd.x, d.p.hd.y, d.p.hd.z), inside = this.inHouse(d), smoke = inside ? T.smokeAt(p) : 0; let hot = inside ? T.heatAt(p) : 0; if (!inside && d.g === this.lift) for (const q of T.ports) if (q.kind === 'window' && q.open && Math.hypot(q.x - p.x, q.z - p.z) < 2.2 && Math.abs(q.k * F + 1.8 - p.y) < 1.6) hot = Math.max(hot, (q.za || q.zb).T * .45); if (o.fogT) hot *= .45; o.smoke = smoke; o.hot = hot;
    if (o.mode === 'dead') { if ((o.back = Math.max(0, o.back - dt)) <= 0) this.revive(d); return; } if (o.mode === 'down') { const safe = !inside && d.g; if (safe && !d.by) { o.rest = (o.rest || 0) + dt; if (o.rest > 3) { o.mode = 'on'; o.air = Math.max(o.air, .5); o.heat = .2; o.rest = 0; d.rise = 0; d.step = null; this.emit('up', d.f.c); } } else if (!safe) { o.rest = 0; o.down -= dt; if (o.down <= 0) { o.mode = 'dead'; o.back = 30; this.emit('gone', d.f.c); } } return; }
    if (inside && smoke > .06) { const work = .75 + Math.min(1, (d.pace || 0) / 4) * .55 + (o.load ? .35 : 0) + (o.heat > .5 ? .25 : 0); o.air = Math.max(0, o.air - dt * work / 230); } o.bell -= dt; if (o.air < .33 && o.air > 0 && inside && o.bell <= 0) { o.bell = 1.1; this.emit('bell', d.f.c, 1 - o.air); }
    if (o.air <= 0 && smoke > .15) o.choke = (o.choke || 0) + dt * (.4 + smoke); else o.choke = Math.max(0, (o.choke || 0) - dt);
    o.heat = clamp(o.heat + dt * (hot > 170 ? (hot - 170) / 830 * .24 : -.07), 0, 1); if (o.heat >= 1 || o.choke > 9) this.collapse(d);
  }
  collapse(d) { const o = d.own; if (o.mode !== 'on') return; this.letGo(d); this.putDown(d, true); o.mode = 'down'; o.down = 50; o.rest = 0; o.choke = 0; d.tall = d.std; this.emit('collapse', d.f.c); }
  knock(d, v, T = 1.1) { if ((d.down || 0) > 0 || (d.rise ?? 1) < .5 || d.p.hL.w === 0 || (d.own && d.own.mode !== 'on') || d.state === 'carried') return; d.down = T; d.rise = 0; d.step = null; if (v) for (const q of d.all) { q.vx += v.x; q.vy += v.y; q.vz += v.z; } if (d.own) { this.letGo(d); this.putDown(d, true); } this.emit('knock', d.f.c, 1); }
  // Residents: they shelter low, wave at a window, and pass out when the smoke gets to them
  folk(d) {
    const T = this.tower, f = d.f, dt = DT, t = this.t; if (d.state === 'lost') return; const awake = d.life > .55;
    if (d.state === 'safe') { if (d.rest > 0) { d.rest -= dt; return; } d.life = Math.max(d.life, .8); const s = this.spot(d), x = s.x - f.hip.x, z = s.z - f.hip.z, n = Math.hypot(x, z), v = Math.min(2.4, n * 1.5); if (this.fallen(d) || !d.g) return; let vx = x / (n || 1) * v, vz = z / (n || 1) * v; if (f.hip.z > 11 && f.hip.x > -12 && Math.abs(x) > 2) vz = -1.6; const to = n > .6 ? a1.set(vx, 0, vz).normalize().clone() : V(0, 0, -1); this.walk(d, n > .4 ? vx : 0, n > .4 ? vz : 0, to); this.legs(d, t, 0); return; }
    const p = a1.set(d.p.hd.x, d.p.hd.y, d.p.hd.z), inside = this.inHouse(d); if (inside) { const s = T.smokeAt(p), hot = T.heatAt(p); d.life -= dt / this.level.tough * (Math.max(0, s - .12) / 170 + Math.max(0, hot - 110) / 900 / 11); if (d.life <= 0) { d.life = 0; if (d.by) { const c = d.by; c.own.load = null; c.own.links = []; d.by = null; } d.state = 'lost'; d.gone = t; this.emit('lost', f.c); return; } }
    if (d.state === 'carried') { if (!awake) d.pose('limp', t); return; }
    if (!inside && d.g && d.g !== this.lift && f.hip.z > Z1 + 1.2) return this.free(d); if (!awake || this.fallen(d) || !d.g) return;
    let near = null, nd = 5; for (const m of this.crew) { const n = m.f.c.distanceTo(f.c); if (n < nd && m.own.mode === 'on') { nd = n; near = m; } } const z = d.zone, win = z && z.ports.find(q => q.kind === 'window'), to = near ? a2.copy(near.f.c).sub(f.c).setY(0).normalize().clone() : win ? a2.set(win.x - f.c.x, 0, win.z - f.c.z).normalize().clone() : V(0, 0, 1), smoky = T.smokeAt(a3.set(f.c.x, f.c.y + .6, f.c.z)); d.tall = d.std * (1 - .3 * clamp(smoky * 2, 0, 1));
    this.walk(d, 0, 0, to); if (d.dog) d.pose('trot', t, { k: 0 }); else this.legs(d, t, 1); if ((d.call = (d.call || 2 + d.seed) - dt) < 0) { d.call = 5 + d.seed % 4; this.emit(d.dog ? 'bark' : 'cough', f.c, d.life); }
  }
  // ---------- Water ----------
  spray(from, dir, speed, spread, flow, kind, v, rate) {
    const O = this.owe || (this.owe = {}), k = kind + rate; O[k] = (O[k] || 0) + rate * DT; let n = Math.floor(O[k]); O[k] -= n; const r = Dice.roll;
    while (n-- > 0) { if (this.drops.length > 640) { const p = this.drops.shift(); this.pool.add(p.x, p.y, p.z, p.L); } const s = speed * (.94 + r() * .1), a = r() * 6.283, w = spread * Math.sqrt(r()), side = a4.set(dir.z, 0, -dir.x).normalize(), ux = dir.y * side.z - dir.z * side.y, uy = dir.z * side.x - dir.x * side.z, uz = dir.x * side.y - dir.y * side.x, cx = Math.cos(a) * w, cy = Math.sin(a) * w; this.drops.push({ x: from.x, y: from.y, z: from.z, vx: (dir.x + side.x * cx + ux * cy) * s + v.x, vy: (dir.y + uy * cy) * s + v.y, vz: (dir.z + side.z * cx + uz * cy) * s + v.z, L: flow / rate, kind, t: 0, max: kind === 'straight' ? 3 : kind === 'fog' ? .55 + r() * .25 : .32 + r() * .2, by: 0 }); }
  }
  flow() {
    const T = this.tower, l = this.drops, dt = DT, jet = p => p.kind === 'straight' || p.kind === 'fog'; let w = 0; this.pool.step(dt); this.pool.drip(this); this.pool.push(this, dt);
    for (const p of l) {
      p.t += dt; const n = p.kind === 'straight' ? 3 : 2, h = dt / n; let end = p.t > p.max; if (p.kind === 'fog') { const k = 1 - dt * 2.2; p.vx *= k; p.vy *= k; p.vz *= k; } p.vy -= G * dt;
      for (let i = 0; i < n && !end; i++) { const y0 = p.y; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; if (T.inside(p.x, p.y, p.z)) { const y = p.y - T.storey(Math.max(0, Math.min(y0, p.y))) * F; if (y > F - .2 && !(p.x < -8 && p.z < -1.4) && !this.pit(p)) { p.y -= .35; if (jet(p)) { w += T.water(p.x, p.y, p.z, p.L, p.kind); this.splash(p, .45, 0); this.emit('splat', p, p.L); } else p.vy = Math.min(0, p.vy); break; } } const b = p.y < TOP + .4 && T.blocked(p.x, p.y, p.z); if (b) { if (b.port && b.port.kind === 'door' && b.port.open > 0) { if (jet(p)) T.seep(b.port, T.zoneAt(p.x - p.vx * h * 2, p.y, p.z - p.vz * h * 2), p.L, p.kind); this.emit('steam', p, p.L); } if (b.port && b.port.kind === 'window' && p.kind === 'straight' && (b.port.wash = (b.port.wash || 0) + p.L) > 5) T.smash(b.port); p.x -= p.vx * h * 1.6; p.z -= p.vz * h * 1.6; if (jet(p)) { w += T.water(p.x, p.y, p.z, p.L, p.kind); if (Dice.roll() < .3) this.emit('splat', p, p.L); } this.splash(p, -.16, .25); break; } if (p.y <= T.floor(p.x, p.y + .15, p.z) + .03) { end = true; p.land = true; } }
      for (const d of this.dolls) if (d.state !== 'safe' && p.t > .08 && Math.abs(p.x - d.f.c.x) < .42 && Math.abs(p.z - d.f.c.z) < .42 && Math.abs(p.y - d.f.c.y) < .95) { if (d.own) d.own.heat = Math.max(0, d.own.heat - p.L * .09); if (p.t <= .12 && jet(p)) break; if (p.kind === 'straight') { Water.hit(d, p.L, p.vx, p.vy, p.vz); d.jet = this.t; } if (jet(p)) this.splash(p, .12, .1); break; } // cools a partner, and shoves whoever it hits: eight litres a second at twenty metres a second is a hard push, and the truck's cannon three times that
      if (!end) continue; if (!p.land) { const z = T.zoneAt(p.x, p.y, p.z), hot = z ? clamp(z.T / 500, .05, .9) : .3; w += T.water(p.x, p.y, p.z, p.L, p.kind); this.pool.steam += p.L * hot; this.pool.in += p.L * hot; p.L *= 1 - hot; this.splash(p, .3, 0); continue; } // fog hangs, boils in the heat, and what is left comes down
      p.dead = true; const got = p.kind === 'splash' ? 0 : T.water(p.x, p.y, p.z, p.L, 'straight'); w += got; const v = p.kind === 'straight' ? .8 : .3; this.pool.add(p.x, p.y, p.z, p.L, p.vx * v, p.vz * v); if (got > .3 || p.kind !== 'splash' && Dice.roll() < .3) this.emit(got > .3 ? 'steam' : p.kind === 'drip' ? 'drip' : 'splat', p, p.L);
    }
    if (l.some(p => p.dead)) this.drops = l.filter(p => !p.dead); for (const e of T.events) this.heard(e); T.events.length = 0; this.wetting = w;
  }
  // Broken up by whatever it hit: it loses its speed, and falls
  splash(p, k, up) { const r = Dice.roll, s = p.kind === 'straight' ? 2.4 : 1; if (p.kind === 'splash') { p.vx *= k; p.vz *= k; return; } p.vx = p.vx * k + (r() - .5) * s; p.vz = p.vz * k + (r() - .5) * s; p.vy = clamp(p.vy * .3, -2, 2) + r() * up * 6; p.kind = 'splash'; p.t = 0; p.max = 9; }
  pit(p) { const T = this.tower, c = T.cell(p.x, p.y, p.z); return c >= 0 && (T.holes[c] || c + PER < T.holes.length && T.holes[c + PER]); } // through a hole in the floor above
  // ---------- Bodies ----------
  solveAll() {
    const T = this.tower, L = this.lift, live = this.dolls.filter(d => d.state !== 'lost'), parts = live.flatMap(d => d.all), sticks = live.flatMap(d => d.links), hit = [];
    for (const d of live) { const o = d.own; if (o && o.load) sticks.push(...o.links); if (o && (o.mode === 'seat' || o.mode === 'vault') || d.by) continue; const cy = d.f.c.y, ks = T.storey(cy), near = [ks, T.storey(cy - .95), T.storey(cy + .5)].filter((k, i, l) => l.indexOf(k) === i).flatMap(k => T.near(d.f.c.x, k * F + 1, d.f.c.z)); hit.push([d, near, d.f.c.distanceTo(L.pos) < 3.2]); }
    const s = this.seat; if (s && s.own.mode === 'seat') { const p = this.seatAt(a1), y = L.yaw, w = s.D.hp[0] * s.S, rx = Math.cos(y) * w, rz = Math.sin(y) * w; for (const [q, k] of [[s.p.hL, -1], [s.p.hR, 1]]) { q.x = p.x + rx * k; q.y = p.y; q.z = p.z + rz * k; q.vx = q.vy = q.vz = 0; } }
    const pairs = []; for (let i = 0; i < hit.length; i++) for (let j = i + 1; j < hit.length; j++) if (hit[i][0].f.c.distanceTo(hit[j][0].f.c) < 1.3) pairs.push([hit[i][0], hit[j][0]]); const groups = this.crew.filter(d => d.own.load).map(d => [...d.all, ...d.own.load.all]);
    for (let n = 1; n <= SUB; n++) {
      for (const q of parts) { q.px = q.x; q.py = q.y; q.pz = q.z; if (!q.w) continue; q.vx += q.ax * H; q.vy += q.ay * H; q.vz += q.az * H; q.x += q.vx * H; q.y += q.vy * H; q.z += q.vz * H; }
      for (const st of sticks) solve(st);
      for (const [d, near, lift] of hit) { const limp = d.down > 0 || (d.own ? d.own.mode === 'down' : d.life <= .55 && d.state === 'in'), rub = limp ? .12 : d.g ? 0 : .02; for (const q of d.all) { if (d.g !== L) this.hitShip(T, q, rub, near); if (lift) this.hitShip(L, q, rub, L.boxes); } }
      for (const [a, b] of pairs) for (const p of a.core) for (const q of b.core) { const dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, l = Math.hypot(dx, dy, dz), r = p.r + q.r; if (l < r && l > .01) { const c = Math.min(r - l, .008) / l / 2; p.x += dx * c * (p.w ? 1 : 0); p.z += dz * c * (p.w ? 1 : 0); q.x -= dx * c * (q.w ? 1 : 0); q.z -= dz * c * (q.w ? 1 : 0); } }
      for (const q of parts) { if (!q.w) continue; q.vx = (q.x - q.px) / H; q.vy = (q.y - q.py) / H; q.vz = (q.z - q.pz) / H; const v = q.vx * q.vx + q.vy * q.vy + q.vz * q.vz; if (v > 900) { const c = 30 / Math.sqrt(v); q.vx *= c; q.vy *= c; q.vz *= c; } }
      for (const g of groups) settle(g, .05); for (const d of live) settle(d.all, d.planted ? .004 : .02);
    }
    for (const d of live) { const c = d.f.c; if (Math.abs(c.x) > 27) for (const q of d.core) q.vx -= Math.sign(c.x) * .4; if (c.z > 21 || c.z < -12) for (const q of d.core) q.vz -= Math.sign(c.z) * .4; }
  }
  rules() { for (const d of this.people) d.warm = d.life; this.swimmer.mode = this.crew.some(d => this.inHouse(d)) ? 'off' : 'sill'; const up = this.crew.filter(d => d.own.mode !== 'dead'), l = this.left; if (!l.length) this.end(this.saved ? 'done' : 'lost'); else if (!up.length) this.end('crew'); } // one of them down is replaced from the truck half a minute later; all of them at once is the end
  revive(d) {
    const o = d.own, i = this.crew.indexOf(d); if (d.by) { const c = d.by; c.own.load = null; c.own.links = []; c.own.lower = false; d.by = null; } this.letGo(d); this.putDown(d); Object.assign(o, { mode: 'on', air: 1, heat: 0, tool: 'axe', down: 0, rest: 0, choke: 0, swing: 0, busy: 0, low: 0, fogT: 0, bell: 0, was: 0 }); Object.assign(d, { down: 0, rise: 1, step: null, tall: d.std, g: null, fast: 0 }); for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(V(-1.5 + i * 1.3, d.tall, 10.6), V(0, 0, -1)); d.frame(); this.emit('up', d.f.c);
  }
  end(why) { this.over = why; this.overT = 0; }
  // ---------- Pictures between steps ----------
  remember() { const l = this.pts || (this.pts = this.dolls.flatMap(d => d.all)), L = this.lift; for (const q of l) { q.ox = q.x; q.oy = q.y; q.oz = q.z; } (L.op || (L.op = V())).copy(L.pos); (L.oq || (L.oq = Q())).copy(L.q); L.oy = L.yaw; L.oP = L.pitch; L.ol = L.len; this.ot = this.t; }
  blend(k) {
    if (k >= 1) return () => {}; const S = this.keep || (this.keep = new Float64Array(this.pts.length * 3)), L = this.lift, t = this.t, w = [L.pos.clone(), L.q.clone(), L.yaw, L.pitch, L.len]; let i = 0; for (const q of this.pts) { S[i++] = q.x; S[i++] = q.y; S[i++] = q.z; q.x = q.ox + (q.x - q.ox) * k; q.y = q.oy + (q.y - q.oy) * k; q.z = q.oz + (q.z - q.oz) * k; }
    L.pos.lerpVectors(L.op, w[0], k); L.q.copy(L.oq).slerp(w[1], k); L.yaw = L.oy + (w[2] - L.oy) * k; L.pitch = L.oP + (w[3] - L.oP) * k; L.len = L.ol + (w[4] - L.ol) * k; this.t = this.ot + (t - this.ot) * k; for (const d of this.dolls) d.frame();
    return () => { i = 0; for (const q of this.pts) { q.x = S[i++]; q.y = S[i++]; q.z = S[i++]; } L.pos.copy(w[0]); L.q.copy(w[1]); L.yaw = w[2]; L.pitch = w[3]; L.len = w[4]; this.t = t; for (const d of this.dolls) d.frame(); };
  }
}
for (const k of ['walk', 'legs', 'footing', 'fallen', 'hitShip']) FireSim.prototype[k] = Sim.prototype[k];
Object.assign(Fire, { FireSim, HEAVE, SWING, OUTSEAT, PIPESEAT, LEVELS, TRUCK, AMB, HYDRANT, INLET, RACK, SEATAT, OUTLETS, PIPE, REELS, SUPPLY, Lift, FLOW });
})();
