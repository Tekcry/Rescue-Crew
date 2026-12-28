// "Dead Air": a station of a hundred and fifty metres that has been silent for five days. What is where, which of it can be got into this time, its hatches and what holds them, its rails, and its air.
// No drawing in here, and nothing but the rescue's own dice, so that every computer in an online rescue has the same station.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { Station, Kit, BOAT, OUT, DOOR } = Space, { space, way, near, sub } = Kit, n1 = V();

// ---------- What is where ----------
// The spine lies along x, the docking hall at its near end and the engines at its far one. Rooms stand out from it on both sides, every thirteen metres, and a crawlway joins their far ends on one side: the second way round. The beam with the wings goes across the middle, on top.
// ax: the way a room runs, from a to b, and t: where its middle is across that. h, hy: half as wide and half as high as it is, c: where its corners are cut off. vol in cubic metres
const SP = 1.75, NORTH = [-13.5, -3], SOUTH = [3, 13.5], side = (id, name, x, s, kind) => ({ id, name, ax: 'z', a: s < 0 ? NORTH[0] : SOUTH[0], b: s < 0 ? NORTH[1] : SOUTH[1], t: x, h: 2.3, hy: 2.05, c: 3.35, vol: 165, s, kind }), hallway = (id, name, a, b) => ({ id, name, ax: 'x', a, b, t: 0, h: SP, hy: 1.6, c: 2.65, vol: (b - a) * 10.5, kind: 'spine' });
const LIST = [
  { id: 'hall', name: 'Docking hall', ax: 'x', a: 59.2, b: 72, t: 0, h: 3.4, hy: 2.9, c: 5, vol: 420, kind: 'hall' }, side('suits', 'Suit room', -12.5, 1, 'suits'), hallway('east', 'East corridor', 5.4, 58), hallway('mid', 'Crossing', -4.2, 4.2), null /* the ship */, hallway('west', 'West corridor', -57, -5.4),
  side('power', 'Power room', -12.5, -1, 'power'), side('lifeA', 'Life support A', 12.5, -1, 'life'), side('lifeB', 'Life support B', -51.5, -1, 'life'),
  { id: 'crawl', name: 'Crawlway', ax: 'x', a: -57, b: 59, t: -14.75, h: .86, hy: .86, c: 1.6, vol: 300, kind: 'crawl' }, { id: 'link', name: 'Crawlway', ax: 'z', a: -15.6, b: -3.95, t: 60.65, h: .86, hy: .86, c: 1.6, vol: 30, kind: 'crawl' },
  side('command', 'Command', 51.5, -1, 'command'), side('cabins', 'Cabins', 38.5, -1, 'cabins'), side('green', 'Greenhouse', 25.5, -1, 'green'), side('lab', 'Laboratory', 12.5, 1, 'lab'), side('galley', 'Galley', 25.5, 1, 'galley'), side('lounge', 'Lounge', 38.5, 1, 'lounge'), side('medical', 'Medical', 51.5, 1, 'medical'),
  side('workshop', 'Workshop', -25.5, -1, 'workshop'), side('stores', 'Stores', -25.5, 1, 'stores'), side('gym', 'Gym', -38.5, -1, 'gym'), side('wash', 'Washrooms', -38.5, 1, 'wash'), side('mech', 'Mechanical bay', -51.5, 1, 'mech'),
  { id: 'engine', name: 'Engine room', ax: 'x', a: -72, b: -58.2, t: 0, h: 3.4, hy: 2.9, c: 5, vol: 430, kind: 'engine' },
  { id: 'boatE', name: 'Lifeboat', ax: 'z', a: -9.6, b: -4.7, t: 67.6, h: 1.25, hy: 1.25, c: 1.95, vol: 18, kind: 'boat' }, { id: 'boatW', name: 'Lifeboat', ax: 'z', a: 14.8, b: 19.7, t: -38.5, h: 1.25, hy: 1.25, c: 1.95, vol: 18, kind: 'boat' },
  { id: 'lock', name: 'Airlock', ax: 'z', a: 14.1, b: 16, t: -12.5, h: 1.1, hy: 1.1, c: 1.75, vol: 9, kind: 'lock' } /* at the outer end of the suit room, wherever that is */
]; LIST.forEach((m, i) => { if (m) m.i = i; }); const ID = Object.fromEntries(LIST.filter(Boolean).map(m => [m.id, m.i]));
const SIDES1 = LIST.filter(m => m && m.s), FIRST = SIDES1.map(({ id, name, kind }) => ({ id, name, kind }));
// The same sixteen drums, but not always the same rooms in them. want: which room is to be at which place along the corridor. Rooms only change with others on their own side
function arrange(want) {
  SIDES1.forEach((m, i) => Object.assign(m, FIRST[i])); for (const id in want) { const a = SIDES1.find(m => m.id === id), b = SIDES1.find(m => m.s === a.s && m.t === want[id]); if (!b || a === b) continue; const q = { id: a.id, name: a.name, kind: a.kind }; Object.assign(a, { id: b.id, name: b.name, kind: b.kind }); Object.assign(b, q); }
  for (const m of SIDES1) ID[m.id] = m.i; LIST[ID.lock].t = LIST[ID.suits].t;
}
const PX = 67.4, PORT = { id: 'south', m: ID.hall, p: V(PX, 0, 4.5), n: V(0, 0, 1) } /* in the side of the hall, so that the rooms, the beam and the wings all lie across the ship's windows */, SKIN = { spine: 2.15, side: 2.95, end: 3.95, crawl: 1.25, boat: 1.6 };

// ---------- The draw ----------
// Everything there is to do lies along the near part of the corridor: the power room opposite the suit room, a life support room, and two or three rooms with people in them. Three or four people have the far side of the crossing as well. The rest is sealed, and nothing behind it
const COLS = [51.5, 38.5, 25.5, 12.5], NORTHS = ['lifeA', 'command', 'cabins', 'green', 'workshop', 'gym'], SOUTHS = ['lab', 'galley', 'lounge', 'medical', 'stores', 'mech'], mix = (l, r) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
// how a hatch may be held: by ice round it, by a crank that has seized, or by the air on one side of it
const HOLD = { squall: ['ice', 'free'], storm: ['ice', 'jam', 'free'], monster: ['ice', 'jam', 'air'] }, CAUSES = ['wet', 'plug', 'cable', 'fuse'], THREATS = ['debris', 'tank', 'orbit', 'air'];
function draw(level, n, r, want = {}) {
  const many = n > 2, pw = want.pw || (n === 1 ? 38.5 : many ? 25.5 - 13 * (r() * 2 | 0) : 38.5 - 13 * (r() * 2 | 0)), put = { power: pw, suits: pw }, north = mix(COLS.filter(c => c !== pw && (n !== 1 || c > 20)), r), south = mix(COLS.filter(c => c !== pw && (n !== 1 || c > 20)), r), N = mix(NORTHS.filter(id => id !== 'lifeA'), r), S = mix(SOUTHS, r), more = want.rooms ? want.rooms.slice() : [S[0], r() < .5 ? N[0] : S[1]], life = 'lifeA', west = many && !want.rooms ? [r() < .5 ? N[1] : S[2]] : []; put.lifeA = north.shift();
  for (const id of more) { const l = SOUTHS.includes(id) ? south : north; if (l.length) put[id] = l.shift(); } for (const id of west) put[id] = -12.5 - 13 * (r() * 2 | 0); more.push(...west); const boat = want.boat || 'boatE', open = ['hall', 'east', 'crawl', 'link', 'power', 'suits', 'lock', life, boat, ...more, ...west.length || want.west ? ['mid', 'west'] : []], hold = {}, kinds = mix([...HOLD[level], ...HOLD[level]], r); for (const id of ['mid', 'west', 'power', life, ...more]) hold[id] = kinds[Math.floor(r() * kinds.length)]; hold.suits = 'free'; if (n === 1) { hold.power = 'free'; for (const id of [life, ...more]) hold[id] = r() < .5 ? 'ice' : 'free'; } /* ice goes by itself once there is heat */ if (hold.mid !== 'free') hold.west = 'free'; if (want.hold) Object.assign(hold, want.hold);
  return { dead: true, fix: [], full: false, life, boat, more, open, put, has: () => false, hold, cause: want.cause || CAUSES[r() * 4 | 0], threat: want.threat || THREATS[r() * 4 | 0], cell: r() * 3 | 0, turn: (r() < .5 ? -1 : 1) * (1.1 + r() * .4) };
}

class Hulk {
  constructor(L, rnd, plan) {
    arrange(plan.put || {}); this.L = L; this.plan = plan; this.mods = LIST; this.port = PORT; this.boat = null; this.arches = []; this.fixed = []; this.holes = []; this.events = []; this.lit = LIST.map(() => 0); this.wet = LIST.map(() => 0); this.dark = 0; this.lock = null; this.life = this.wing = false; this.sw = [false, false, false]; this.torn = [false, false, false]; this.bat = 0; this.tank = 1e9; this.flick = 0; this.plates = [];
    this.isOpen = LIST.map(m => !!m && plan.open.includes(m.id)); this.isOpen[BOAT] = this.isOpen[OUT] = true; const N = LIST.length; this.p = Array.from({ length: N }, (_, i) => this.isOpen[i] ? 1 : 0); this.stale = LIST.map((m, i) => !m ? 0 : this.isOpen[i] ? m.kind === 'spine' || m.kind === 'hall' ? .22 + rnd() * .1 : m.kind === 'crawl' ? .3 : .36 + rnd() * .16 : 0); this.fans = []; this.middle = V(); this.span = 125; this.round = [[PX, 0, 32], [30, 0, 36], [96, 0, 22], [96, 0, -22], [60, 0, -36], [PX, 16, 24], [PX, -16, 24], [20, -26, 0]]; /* places well clear of it, for a ship to go round by */ this.cold = LIST.map((m, i) => m ? .55 + .4 * rnd() : 0);
    this.hatches = []; this.join(rnd); this.solid = this.skins(); this.rails = []; this.rig(); this.sort(); this.anchors = []; for (const [y, z] of [[1, 16.6], [1.75, 14.6], [3.2, 12], [3.2, 9]]) this.anchors.push({ p: V(LIST[ID.lock].t + (z > 16 ? .9 : 0), y, z), n: V(0, z > 16 ? 0 : 1, z > 16 ? 1 : 0) }); this.long = true; this.outer = []; this.net = []; this.chain(); this.count = this.rails.length;
  }
  get big() { return null; } get dead() { return true; } feed() { return false; } fan() { return false; } get sunny() { return false; } quiet(m) { return (this.lit[m] || 0) * .95; }
  room0(id) { return ID[id]; }
  // ---------- Hatches ----------
  // a, b: the rooms either side, a on the lower one. half: how wide the way through is, from its middle. block: what holds it, and hold: how much of that is still to be got rid of
  hatch0(id, a, b, ax, s0, s1, t, half = DOOR, o = {}) { const m = (s0 + s1) / 2, k = half + .38, y = -.05, P = s => ax === 'x' ? V(s, y, t - k) : V(t + k, y, s), h = { id, a, b, ax, s0, s1, mid: m, t, tc: t, yc: 0, half, cut: half * 1.62, k: 0, to: 0, turn: 0, lev: [P(s0 - .1), P(s1 + .1)], sides: [a, b], c: ax === 'x' ? V(m, 0, t) : V(t, 0, m), wait: 0, block: null, hold: 0, ...o }; this.hatches.push(h); return h; }
  join(rnd) {
    const P = this.plan, I = ID, held = (h, id) => { const k = P.hold[id]; if (k && k !== 'free' && this.isOpen[h.a] && this.isOpen[h.b]) { if (k === 'air') { this.p[LIST[I[id]].i] = .72; } else { h.block = k; h.hold = 1; } } return h; };
    this.hatch0('hall', I.east, I.hall, 'x', 58, 59.2, 0); held(this.hatch0('mid', I.mid, I.east, 'x', 4.2, 5.4, 0), 'mid'); held(this.hatch0('west', I.west, I.mid, 'x', -5.4, -4.2, 0), 'west'); this.hatch0('engine', I.engine, I.west, 'x', -58.2, -57, 0);
    for (const m of LIST) { if (!m || !m.s) continue; const spine = m.t > 0 ? I.east : I.west; held(m.s < 0 ? this.hatch0(m.id, m.i, spine, 'z', -3, -SP, m.t) : this.hatch0(m.id, spine, m.i, 'z', SP, 3, m.t), m.id); if (m.s < 0) this.hatch0('back_' + m.id, I.crawl, m.i, 'z', -13.89, -13.5, m.t, .7); }
    this.hatch0('bend', I.crawl, I.link, 'x', 59, 59.79, -14.75, .72, { k: 1, to: 1, arch: true }); { const h = this.hatch0('link', I.link, I.hall, 'z', -3.95, -3.4, 60.65, .72); h.lev[0].x = h.t + LIST[I.link].h - .14; } /* in the crawlway there is no room beside a hatch: its lever is on the wall of the tube */ this.hatch0('boatE', I.boatE, I.hall, 'z', -4.7, -3.4, 67.6, .75); this.hatch0('boatW', LIST.find(m => m && m.s > 0 && m.t === -38.5).i, I.boatW, 'z', 13.5, 14.8, -38.5, .75);
    { const x = LIST[I.lock].t; this.hatch0('inner1', I.suits, I.lock, 'z', 13.5, 14.1, x, .75); this.outer1 = this.hatch0('outer1', I.lock, OUT, 'z', 16, 16.5, x, .75, { door: true }); }
    for (const h of this.hatches) if (this.isOpen[h.a] !== this.isOpen[h.b]) h.block = 'sealed';
    // somebody went this way before the lights went out, and left a hatch open here and there
    for (const id of ['hall', ...rnd() < .5 ? ['link'] : []]) { const h = this.hatches.find(h => h.id === id); h.k = h.to = 1; } for (const h of this.hatches) if (h.id.startsWith('back_') && this.isOpen[h.b] && rnd() < .3) h.k = h.to = 1;
  }
  // ---------- Rails: blue ones, as they are on a real station ----------
  rail(a, b, n, m, kind = 'rail', h) { const d = sub(b, a), l = d.length(); this.rails.push({ a, b, d: d.divideScalar(l), l, n, m, kind, h, c: V((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2) }); }
  rig() {
    for (const m of LIST) { if (!m || !this.isOpen[m.i]) continue; const X = m.ax === 'x', P = (s, t, y) => X ? V(s, y, m.t + t) : V(m.t + t, y, s), N = (t, y) => X ? V(0, y, t) : V(t, y, 0), cut = (t, y) => this.hatches.filter(h => h.ax !== m.ax && (h.a === m.i || h.b === m.i) && !y && ((X ? h.c.z : h.c.x) - m.t) * t > 0).map(h => [h.t - h.half - .75, h.t + h.half + .75]), row = (t, y, n, every, len, y0 = 0) => { const holes = cut(t, y); for (let s = m.a + .5; s < m.b - .45 - len; s += every) { if (holes.some(q => s + len > q[0] && s < q[1])) continue; this.rail(P(s, t, y0 + y), P(s + len, t, y0 + y), n, m.i); } };
      if (m.kind === 'crawl') { for (const t of [-1, 1]) row(t * (m.h - .1), 0, N(-t, 0), .72, .4); continue; } /* one hold is never more than an arm's length from the next, and always on more than one side */ const w = m.h - .13, hy = m.hy - .13; for (const t of [-1, 1]) row(t * w, 0, N(-t, 0), .74, .42, .1); for (const y of [-1, 1]) for (const t of m.h > 2 ? [-m.h * .42, m.h * .42] : [0]) row(t, y * hy, N(0, -y), .8, .46);
      for (const [s, e] of [[m.a + .13, 1], [m.b - .13, -1]]) if (!this.hatches.some(h => h.ax === m.ax && (h.a === m.i || h.b === m.i) && Math.abs(h.mid - s) < 1.4 && Math.abs((X ? h.c.z : h.c.x) - m.t) < .1) && !(m.id === 'hall' && e < 0)) this.rail(P(s, -.5, -.2), P(s, .5, -.2), X ? V(e, 0, 0) : V(0, 0, e), m.i); }
    { const x = LIST[ID.suits].t, R = SKIN.side + .2, T = 1.45 + .2; for (const a of [90, 40, 140, 0, 180, 270]) { const c = Math.cos(a * Math.PI / 180), q = Math.sin(a * Math.PI / 180), n = V(c, q, 0), P = (r, z) => V(x + c * r, q * r, z); for (const z of [14.35, 15.05, 15.75]) this.rail(P(T, z), P(T, z + .45), n, OUT); for (let z = 5; z < 13.2; z += .74) this.rail(P(R, z), P(R, z + .44), n, OUT); this.rail(P(T, 13.8), P(R - .3, 13.8), V(0, 0, 1), OUT); for (const [r, z] of [[T, 16.38], [R, 13.55]]) this.rail(V(x + c * r - q * .3, q * r + c * .3, z), V(x + c * r + q * .3, q * r - c * .3, z), n, OUT); this.rail(V(x + c * 1.25 - q * .25, q * 1.25 + c * .25, 16.55), V(x + c * 1.25 + q * .25, q * 1.25 - c * .25, 16.55), V(0, 0, 1), OUT); } } // outside, from the airlock's door along the suit room to the box on top of it
    for (const h of this.hatches) for (const e of [0, 1]) { const m = h.sides[e]; if (!this.isOpen[m]) continue; const s = e ? h.s1 + .1 : h.s0 - .1, q = h.half + .1, l = h.half * .62, P = (t, y) => h.ax === 'x' ? V(s, y, h.t + t) : V(h.t + t, y, s), n = h.ax === 'x' ? V(e ? 1 : -1, 0, 0) : V(0, 0, e ? 1 : -1); for (const [t0, y0, t1, y1] of [[-l, q, l, q], [-l, -q, l, -q], [q, -l, q, l], [-q, -l, -q, l]]) this.rail(P(t0, y0), P(t1, y1), n, m, 'rim', h); }
  }
  // ---------- What is solid ----------
  skins() {
    const cyl = (ax, a, b, t, r) => ({ ax, a, b, t, r }), box = (x0, x1, y0, y1, z0, z1) => ({ x0, x1, y0, y1, z0, z1 }), L = [cyl('x', -58.2, 59.2, 0, SKIN.spine), cyl('x', 59.2, 72.4, 0, SKIN.end), cyl('x', -72.2, -58.2, 0, SKIN.end), cyl('x', -57.6, 61.6, -14.75, SKIN.crawl), cyl('z', -14.75, -3.4, 60.65, SKIN.crawl), box(PX - .95, PX + .95, -.95, .95, 3.3, 4.5), cyl('x', 73, 82.5, 0, 1.75)];
    for (const m of LIST) if (m && m.s) { L.push(cyl('z', m.s < 0 ? -13.7 : 2, m.s < 0 ? -2 : 13.7, m.t, SKIN.side)); if (m.id === 'suits') L.push(cyl('z', 13.6, 16.4, m.t, 1.45)); } else if (m && m.kind === 'boat') L.push(cyl('z', m.a - .3, m.b + .3, m.t, SKIN.boat));
    L.push(box(-2.2, 2.2, 3.4, 6.2, -61, 61)); for (const w of Space.Dead.WINGS) L.push(box(w.x0, w.x1, 4.6, 5, w.z0, w.z1)); for (const q of Space.Dead.COOLERS) L.push(box(q.x0, q.x1, 5.1, 5.3, q.z0, q.z1)); return L;
  }
  sort() {
    const L = []; for (const m of LIST) if (m && this.isOpen[m.i]) L.push({ ax: m.ax, a: m.a, b: m.b, tc: m.t, yc: 0, h: m.h, hy: m.hy, c: m.c, m: m.i }); if (this.boat) for (const o of this.berths) L.push(space(o)); this.ways = [...this.hatches, ...this.arches]; for (const h of this.arches) L.push(way(h));
    this.hatches.forEach((h, i) => { if (!this.isOpen[h.a] && !this.isOpen[h.b]) return; const e = h.id === 'port' ? 1.7 : Math.min(1.7, h.half * 1.7), g = o => ({ ax: h.ax, tc: h.tc, yc: h.yc, h: h.half, hy: h.half, c: h.cut, m: h.a, gate: i, f0: h.s0, f1: h.s1, ...o }), at = h.at ?? h.mid; if (h.k > .6) L.push(g({ a: h.s0 - e, b: h.s1 + e })); else { if (this.isOpen[h.a]) L.push(g({ a: h.s0 - e, b: at - .07, wall1: true })); if (this.isOpen[h.b]) L.push(g({ a: at + .07, b: h.s1 + e, m: h.b, wall0: true })); } if (h.b === OUT) L.push({ ax: h.ax, a: h.s1, b: h.s1 + 4, tc: h.t, yc: 0, h: 2.2, hy: 2.2, c: 4, m: OUT, porch: true }); }); this.open = L;
  }
  at(p) {
    const o = this.boat; if (o && p.x >= o.x0 && p.x <= o.x1 && p.y >= o.y0 && p.y <= o.y1 && p.z >= o.z0 && p.z <= o.z1) return BOAT; for (const m of LIST) { if (!m) continue; const X = m.ax === 'x', s = X ? p.x : p.z, t = (X ? p.z : p.x) - m.t; if (s >= m.a && s <= m.b && Math.abs(t) < m.h + .02 && Math.abs(p.y) < m.hy + .02) return m.i; }
    for (const h of this.hatches) { const s = this.along(h, p) + h.mid; if (s > h.s0 - .03 && s < h.s1 + .03 && this.aside(h, p) < h.half * 1.42 + .3) return s < h.mid ? h.a : h.b; } return OUT;
  }
  // Rooms on the way from one to another: the fewest hatches, and of two ways the one with less in it
  route(a, b, shut) {
    if (a === b) return [a]; const D = new Map([[a, 0]]), from = new Map(), done = new Set(), len = m => m === BOAT ? 14 : LIST[m] ? LIST[m].b - LIST[m].a : 20; for (;;) { let k = null, kn = 1e9; for (const [m, l] of D) if (!done.has(m) && l < kn) { kn = l; k = m; } if (k === null || k === b) break; done.add(k); for (const h of this.hatches) { const o = h.a === k ? h.b : h.b === k ? h.a : null; if (o === null || o !== BOAT && !this.isOpen[o]) continue; if (shut && h.k < .6) continue; const l = kn + 6 + len(o) * (o === ID.crawl ? .75 : .5) + (h.k < .6 ? h.block ? 60 : 12 : 0); if (l < (D.get(o) ?? 1e9)) { D.set(o, l); from.set(o, k); } } }
    if (!from.has(b)) return shut ? null : [a]; const L = [b]; while (L[0] !== a) L.unshift(from.get(L[0])); return L;
  }
  // The two doors of the airlock: the inner one only with air behind it, the outer one only with none, and neither while the other is open. What the air is to do is done by hand at the same lever
  free(h) { if (h.block) return false; const o = this.pair(h); if (o && (o.k > 0 || o.to)) return false; return h.b === OUT ? this.p[h.a] < .06 : Station.prototype.free.call(this, h); }
  vents(h) { if (h.block) return false; const o = this.pair(h); if (o && (o.k > 0 || o.to)) return false; return h.b === OUT ? this.p[h.a] >= .06 : !this.free(h) && h.id !== 'port'; }
  pair(h) { return h.id === 'inner1' ? this.outer1 : h.id === 'outer1' ? this.hatches.find(q => q.id === 'inner1') : null; }
  // ---------- Air ----------
  // Nobody is short of oxygen in here. What kills them is what they breathe out: with no fan it stays in the room with them. Shut in, it comes slowly; through an open hatch it leaks away more slowly still, unless there is a fan standing in it. A flask of air thins it at once
  step() {
    const p = this.p, dt = DT, H = this.hatches; let moved = false; for (const h of H) { const was = h.k; if (h.k !== h.to && !(h.to === 0 && h.stuck > 0)) { h.k = clamp(h.k + (h.to ? 1 : -1) * dt / 2, 0, 1); if (was === 0 || was === 1) this.events.push({ type: h.to ? 'opening' : 'closing', x: h.c.x, y: h.c.y, z: h.c.z, s: 1, m: h.a, solid: 1 }); if (h.k === h.to) this.events.push({ type: h.to ? 'opened' : 'closed', x: h.c.x, y: h.c.y, z: h.c.z, s: 1, m: h.a, solid: 1 }); if (was > .6 !== h.k > .6) moved = true; } if (h.stuck > 0) h.stuck -= dt; } if (moved) this.sort();
    const vol = i => i === BOAT ? 45 : LIST[i].vol, heads = this.heads || p; for (const h of H) { if (h.k < .1 && !h.vent) continue; if (h.b === OUT) { if (h.vent) { p[h.a] = Math.max(0, p[h.a] - dt / 3.5); if (p[h.a] < .05) { h.vent = false; h.to = 1; } } else if (h.k > .1) p[h.a] = 0; continue; } const A = vol(h.a), B = vol(h.b), e = p[h.a] - p[h.b]; if (h.k > .1 || h.vent) { const q = clamp(e, -.35 * dt, .35 * dt) / Math.max(A, B); p[h.a] -= q * B; p[h.b] += q * A; if (h.vent && Math.abs(e) < .11) { h.vent = false; h.to = 1; } }
      if (h.k > .5) { const f = this.fans.some(q => q.h === h && q.on) ? 14 : 1, u = this.stale[h.a] - this.stale[h.b], q = u * dt * .11 * f * h.half * h.half; this.stale[h.a] = clamp(this.stale[h.a] - q / A * 10, 0, 1); this.stale[h.b] = clamp(this.stale[h.b] + q / B * 10, 0, 1); } }
    for (let i = 0; i < p.length; i++) if (this.isOpen[i]) this.stale[i] = clamp(this.stale[i] + dt * ((heads[i] || 0) * .16 / vol(i) * this.L.foul1 + this.L.creep) * (this.pace || 1) - (i === BOAT ? dt * .05 : 0), 0, 1); { const q = this.hatch; if (q && q.k < .1 && q.tube >= 1) { const e = p[q.a] - p[q.b], d = clamp(e * .5, -dt * .06, dt * .06); p[BOAT] += q.a === BOAT ? -d : d; } }
  }
  joined(m) { return [m]; } reach() {}
  chain() { this.outer = this.rails.filter(r => r.m === OUT); this.door = { p: V(LIST[ID.lock].t, 0, 17.3), to: [] }; this.net = [this.door]; }
  hooks() {}
}
Object.setPrototypeOf(Hulk.prototype, Station.prototype);
const WINGS = [], COOLERS = []; for (const z of [-60, -46, 34, 48]) for (const s of [-1, 1]) WINGS.push({ x0: s < 0 ? -41 : 6, x1: s < 0 ? -6 : 41, z0: z, z1: z + 12, s }); for (const z of [-26, 22.6]) for (const s of [-1, 1]) COOLERS.push({ x0: s < 0 ? -24 : 4, x1: s < 0 ? -4 : 24, z0: z, z1: z + 3.4 });
Space.Dead = { LIST, ID, PORT, PX, SKIN, SP, WINGS, COOLERS, Hulk, draw, mix, arrange, COLS, CAUSES, THREATS }; void near; void n1;
})();
