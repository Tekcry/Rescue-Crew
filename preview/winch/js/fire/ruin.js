// What happens to the building once the fire has had its way: strips left hanging come down, walls with nothing under them follow, and the stairs crack in long heat.
(function () {
const { DT, _: { G } } = Rescue, { Tower, F, FLOORS, X0, Z0, NX, NZ, PER, FLIGHT } = Fire, { clamp } = Rescue;
Object.assign(Tower.prototype, {
  flight(c) { const r = c % PER; return c < PER * (FLOORS - 1) && r % NX < 4 && (r / NX | 0) < 5; }, // a patch of the stairs: concrete, and it belongs to the storey it climbs from
  // Ledges are held up by the wall on one side and by the floor on the other. Take the floor away and they sag, then go.
  sag(dt) {
    const { slab, holes, zi } = this, D = [-1, 1, -NX, NX]; for (let c = PER; c < slab.length; c++) {
      if (!this.timber(c)) continue; const r = c % PER, i = r % NX, j = r / NX | 0, hall = this.zones[zi[c]].n === 2; let open = 0, held = 0; for (let n = 0; n < 4; n++) { if (n === 0 && !i || n === 1 && i === NX - 1 || n === 2 && !j || n === 3 && j === NZ - 1) continue; const q = c + D[n]; if (zi[q] === zi[c]) holes[q] ? open++ : held++; }
      if (!open) continue; const bad = 1 - slab[c], v = held === 0 ? .9 : held === 1 ? .05 + bad * .3 : (open > 1 ? .12 : .06) * Math.max(0, bad - .2) * (1 - Math.min(.9, this.wet[c])); /* sound boards hold, scorched ones do not */ if (!v) continue; slab[c] = Math.max(0, slab[c] - dt * v * (hall ? .45 : 1)); if (slab[c] <= 0) this.cave(c);
    }
  },
  // A light wall goes where the floor has gone from both sides of it
  topple() {
    for (const w of this.walls) { if (!w.soft || !w.k) continue; for (let i = 0; i < w.a1 - w.a0; i++) { const a = w.a0 + i + .5; if (w.ports.some(p => p.full && a > p.c - p.w / 2 && a < p.c + p.w / 2)) continue; const x = w.along === 'x', y = w.k * F + .3, c = this.cell(x ? a : w.at - .5, y, x ? w.at - .5 : a), d = this.cell(x ? a : w.at + .5, y, x ? w.at + .5 : a); if (this.holes[c] && this.holes[d]) this.fell(w, w.a0 + i, w.a0 + i + 1); } }
  },
  // One stretch of wall falls out, from floor to ceiling. It joins up with any gap beside it, and takes a door in it along.
  fell(w, a, b) {
    let lo = a, hi = b, keep = null; for (const p of [...w.ports]) { const s = p.c - p.w / 2, e = p.c + p.w / 2; if (e < lo - .05 || s > hi + .05) continue; if (p.kind === 'breach') { lo = Math.min(lo, s); hi = Math.max(hi, e); if (keep) { this.ports = this.ports.filter(q => q !== p); w.ports = w.ports.filter(q => q !== p); for (const z of [p.za, p.zb]) if (z) z.ports = z.ports.filter(q => q !== p); } else keep = p; } else if (e > lo + .02 && s < hi - .02) { if (p.kind === 'door' && !p.burnt) { p.burnt = true; p.open = 1; p.locked = false; p.hp = 0; } if (a >= s - .02) lo = Math.max(lo, Math.min(e, b)); else hi = Math.min(hi, s); } }
    for (const p of w.ports) if (p !== keep && p.kind !== 'breach') { const s = p.c - p.w / 2, e = p.c + p.w / 2; if (e > lo && e < hi && s <= lo) lo = e; if (s < hi && s > lo && e >= hi) hi = s; }
    this.pairs = null; if (hi - lo > .15) { const o = { c: (lo + hi) / 2, w: hi - lo, y0: 0, y1: F, full: true, x: w.along === 'x' ? (lo + hi) / 2 : w.at, z: w.along === 'x' ? w.at : (lo + hi) / 2 }; if (keep) Object.assign(keep, o); else Object.assign(this.port(w, 'breach', o.c, o.w, 0, F, { open: 1 }), o); } this.remap(w.k); const m = (a + b) / 2; if (w.k < FLOORS - 1) this.shaky(w.k + 1); for (const d of this.decor) { if (d.gone || d.zone.k !== w.k || d.kind === 'ceil' || d.kind === 'rug' || d.by) continue; const X = w.along === 'x', p = d.port, x = p ? p.x : d.x ?? (d.x0 + d.x1) / 2, z = p ? p.z : d.z ?? (d.z0 + d.z1) / 2; if ((p ? p.wall === w : Math.abs((X ? z : x) - w.at) < .65) && (X ? x : z) > a - .5 && (X ? x : z) < b + .5) this.shed1(d, x, d.y ?? w.k * F + 1.8, z); } this.emit('topple', w.along === 'x' ? m : w.at, w.k * F + 1.2, w.along === 'x' ? w.at : m, .7, { along: w.along });
  },
  // Concrete does not burn, but it spalls, cracks and drops when it is cooked for long enough. The wall side holds longest.
  crumble(dt) {
    for (let k = 0; k < FLOORS - 1; k++) { const z = this.cores[k], v = clamp((z.T - 200) / 380, 0, 1); if (v <= 0) continue; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const c = k * PER + j * NX + i; if (!this.holes[c]) this.crack(c, dt * v / ((this.level.stand || 170) * 1.5) * (i === 0 || i === 3 ? .5 : 1) * (j < 2 ? .7 : 1)); this.char[c] = Math.max(this.char[c], Math.min(.62, this.char[c] + dt * v * .012)); } }
  },
  crack(c, n) { const was = this.slab[c]; if (this.holes[c]) return; this.slab[c] = Math.max(0, was - n); const [x, y, z] = this.stepAt(c); if (was >= .55 && this.slab[c] < .55 || was >= .3 && this.slab[c] < .3) this.emit(this.slab[c] < .3 ? 'groan' : 'plaster', x, y, z, 1, { cell: c, stone: 1 }); if (this.slab[c] > 0) return; this.holes[c] = 1; this.caves++; this.wm = null; this.byFloor[c / PER | 0] = this.byFloor[c / PER | 0].slice(); this.emit('cave', x, y, z, 1, { cell: c, items: 0, stone: 1 }); for (const q of [c - 1, c + 1, c - NX, c + NX]) if (q >= 0 && this.flight(q) && Math.abs(q % NX - c % NX) < 2 && !this.holes[q]) this.slab[q] = Math.max(.03, this.slab[q] - .08); },
  stepAt(c) { const [x, y, z] = this.centre(c), u = clamp((FLIGHT.z0 - z) / (FLIGHT.z0 - FLIGHT.z1), 0, 1); return [x, y + (x < -10 || u >= 1 ? u * FLIGHT.rise : F - u * FLIGHT.rise), z]; },
  // ---------- What still holds a floor up ----------
  // A patch of floor stands while it is joined, through sound floor, to something that carries it: the outside walls, the brick round the stairs and the lift, or a partition still standing underneath.
  // Whatever has been cut off from all of those comes down in one piece.
  shaky(k) { (this.loose || (this.loose = new Uint8Array(FLOORS + 1)))[k] = 1; },
  // The partitions under each patch: four to a cell, one for each side, or none
  footings() {
    if (this.under) return this.under; const u = this.under = new Int16Array(PER * FLOORS * 4).fill(-1); this.walls.forEach((w, n) => { if (w.ext || w.k >= FLOORS - 1) return; for (let a = Math.round(w.a0); a < Math.round(w.a1); a++) { const x = w.along === 'x', y = (w.k + 1) * F + .3, c = this.cell(x ? a + .5 : w.at - .5, y, x ? w.at - .5 : a + .5), d = this.cell(x ? a + .5 : w.at + .5, y, x ? w.at + .5 : a + .5); if (c >= 0) u[c * 4 + (x ? 3 : 1)] = n; if (d >= 0) u[d * 4 + (x ? 2 : 0)] = n; } }); return u;
  },
  borne(c) {
    const r = c % PER, i = r % NX, j = r / NX | 0; if (!i || !j || i === NX - 1 || j === NZ - 1) return true; const u = this.footings(); for (let d = 0; d < 4; d++) { const q = c + (d === 0 ? -1 : d === 1 ? 1 : d === 2 ? -NX : NX); if (this.zi[q] === this.zi[c]) continue; if (this.zones[this.zi[q]].n < 1) return true; const n = u[c * 4 + d]; if (n < 0) continue; const w = this.walls[n], a = d < 2 ? Z0 + j + .5 : X0 + i + .5; if (!w.soft || !w.ports.some(p => p.full && a > p.c - p.w / 2 && a < p.c + p.w / 2)) return true; } return false;
  },
  // Every patch of a storey that nothing holds up any more
  adrift(k) {
    const ok = new Uint8Array(PER), l = [], at = k * PER; for (let r = 0; r < PER; r++) if (this.timber(at + r) && this.borne(at + r)) { ok[r] = 1; l.push(r); }
    while (l.length) { const r = l.pop(), i = r % NX, j = r / NX | 0; for (let d = 0; d < 4; d++) { if (d === 0 && !i || d === 1 && i === NX - 1 || d === 2 && !j || d === 3 && j === NZ - 1) continue; const q = r + (d === 0 ? -1 : d === 1 ? 1 : d === 2 ? -NX : NX); if (!ok[q] && this.timber(at + q)) { ok[q] = 1; l.push(q); } } }
    const o = []; for (let r = 0; r < PER; r++) if (!ok[r] && this.timber(at + r)) o.push(at + r); return o;
  },
  letDown() {
    const s = this.loose; if (!s) return; for (let k = 1; k < FLOORS; k++) { if (!s[k]) continue; s[k] = 0; const l = this.adrift(k); if (!l.length) continue; l.forEach((c, i) => this.cave(c, i + 1)); this.remap(k); this.remap(k - 1); s[k] = 1; if (k < FLOORS - 1) s[k + 1] = 1; }
  },
  // Whatever was fixed to a patch that has gone: a light on the ceiling under it, a rug on top of it
  strip(c, x, z) { const k = c / PER | 0; for (const d of this.decor) { if (d.gone) continue; if (d.kind === 'ceil' && d.zone.k === k - 1 && Math.abs(d.x - x) < .75 && Math.abs(d.z - z) < .75) this.shed1(d, d.x, d.y - .1, d.z); else if (d.kind === 'rug' && d.zone.k === k && x + .5 > d.x0 && x - .5 < d.x1 && z + .5 > d.z0 && z - .5 < d.z1) this.shed1(d, x, d.y, z); } },
  shed1(d, x, y, z) { d.gone = 1; d.on = 0; this.touch(d.zone.k); this.emit('drop', x, y, z, 1, { size: d.kind === 'rug' ? [.9, .03, .8] : d.kind === 'cupboard' ? [.9, .3, .5] : d.kind === 'curtain' ? [.9, .03, .5] : d.kind === 'art' ? [d.w, .04, d.h] : [.42, .1, .42], tint: d.kind === 'cupboard' ? 0x8a8478 : d.kind === 'ceil' || d.kind === 'sconce' ? 0x6a665c : 0x3a2a1c, hot: .15 }); },
  // Which side of a flight you can still walk on, or null if there is a gap right across it. up: the second flight
  way(k, up) { const o = up ? 2 : 0; let both = true, a = true, b = true; for (let j = 0; j < 5; j++) { const p = !this.holes[k * PER + j * NX + o], q = !this.holes[k * PER + j * NX + o + 1]; a = a && p; b = b && q; both = both && p && q; } const x = up ? -9 : -11; return both ? x : a ? x - .5 : b ? x + .5 : null; }
});

// ---------- What comes down ----------
// Pieces of the building: floor in slabs, joists, boards, plaster, wall, and the furniture that stood on it. Each falls, breaks up on what it hits, damages it, and lies on the floor or on whatever is lying there already.
// Nothing stays up once what it lies on has gone, and what lies in a fire burns away.
const TILE = 1, HEAP = .75, MOST = 240;
class Rubble {
  constructor(sim) { this.sim = sim; this.l = []; this.n = 0; }
  add(x, y, z, s, hot, v = 1) { const R = this.sim.rnd, l = this.l; if (l.length >= MOST) { const i = l.findIndex(c => c.rest && !c.trap); l.splice(i < 0 ? l.findIndex(c => !c.trap) : i, 1); } const c = { x, y, z, vx: (R() - .5) * 1.2 * v, vy: -R() * .6, vz: (R() - .5) * 1.2 * v, a: [R() * 6, R() * 6, R() * 6], w: [(R() - .5) * 5 * v, (R() - .5) * 3, (R() - .5) * 5 * v], s, hot, c: R(), rest: false, hit: false, t: 0, n: this.n++ }; l.push(c); return c; }
  plaster(e) { const R = this.sim.rnd; for (let i = 0; i < 2; i++) this.add(e.x + (R() - .5) * .5, e.y, e.z + (R() - .5) * .5, [.35 + R() * .35, .04, .3 + R() * .3], .12); }
  // A square metre of floor: it starts out level, as it lay, and tips as it goes. The furniture on it goes too, whole
  cave(e) {
    const R = this.sim.rnd, lay = (c, k) => { c.a = [(R() - .5) * k, 0, (R() - .5) * k]; c.w = [(R() - .5) * 2.4, (R() - .5) * .8, (R() - .5) * 2.4]; c.vx *= .3; c.vz *= .3; return c; };
    if (e.stone) { lay(this.add(e.x, e.y - .1, e.z, [.8, .2, .8], .1), .2).tint = 0x7c8484; for (let i = 0; i < 3; i++) this.add(e.x + (R() - .5) * .6, e.y - .2, e.z + (R() - .5) * .6, [.25 + R() * .25, .14, .2 + R() * .2], .1).tint = 0x7c8484; }
    else { const s = lay(this.add(e.x, e.y - .09, e.z, [.94, .13, .94], .45 + R() * .4), .15); s.slab = 1; const j = lay(this.add(e.x + (R() - .5) * .5, e.y - .2, e.z, [1.05, .15, .08], .8), .2); j.a[1] = Math.PI / 2; if (!(e.bulk > 6)) this.add(e.x + (R() - .5) * .4, e.y - .28, e.z + (R() - .5) * .4, [.5 + R() * .35, .04, .45 + R() * .3], .1); }
    for (const b of e.things || []) this.furniture(b, e.y);
  }
  furniture(b) { const R = this.sim.rnd, c = this.add((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, [(b.x1 - b.x0) * .94, (b.y1 - b.y0) * .8, (b.z1 - b.z0) * .94], b.hp < .7 ? .5 : .15); c.a = [0, 0, 0]; c.w = [(R() - .5) * .9, 0, (R() - .5) * .9]; c.vx *= .2; c.vz *= .2; c.whole = b.hard ? 2 : 1; c.tint = b.hard ? 0xa9b0b2 : b.hp < .7 ? 0x2a211c : ({ bed: 0x9a94a8, sofa: 0x4f7f7a, armchair: 0x8a5a48 })[b.kind] || 0x7a5a3a; }
  // A stretch of partition: studs, and the lath and plaster off both sides
  wall(e) { const R = this.sim.rnd, X = e.along === 'x'; for (let i = 0; i < 2; i++) { const c = this.add(X ? e.x + (i - .5) * .5 : e.x, e.y + .5, X ? e.z : e.z + (i - .5) * .5, [1.5 + R() * .4, .09, .07], .5, .8); c.a = [0, X ? Math.PI / 2 : 0, Math.PI / 2 - .2 + R() * .4]; } for (let i = 0; i < 3; i++) { const c = this.add(X ? e.x + (R() - .5) * .5 : e.x, e.y - .6 + i * .8, X ? e.z : e.z + (R() - .5) * .5, [.75 + R() * .25, .06, .7 + R() * .3], .25, 1.1); c.a = X ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]; if (i) c.tint = 0x8f887a; } }
  // What is left of a sofa or a table once it has burnt through, and things coming off the wall
  wreck(e) { const R = this.sim.rnd, b = e.item, n = b.light ? 2 : 5; for (let i = 0; i < n; i++) this.add(b.x0 + R() * (b.x1 - b.x0), b.y0 + .15 + R() * (b.y1 - b.y0) * .6, b.z0 + R() * (b.z1 - b.z0), [.25 + R() * .45, .05 + R() * .1, .2 + R() * .3], .5 + R() * .4, e.s).tint = 0x241a14; }
  drop(e) { this.add(e.x, e.y, e.z, e.size || [.6, .04, .45], e.hot || .15, .4).tint = e.tint || 0x4a3a2a; }
  // Splinters off a door, boards that have come away from it, and what is left when it goes
  timber(e) {
    const R = this.sim.rnd, p = e.port, X = p.wall.along === 'x', out = Math.sign(R() - .5), put = (dx, y, s, v) => { const c = this.add(X ? e.x + dx : e.x, y, X ? e.z : e.z + dx, s, 0, v); c.tint = e.tint || 0x6a4a30; c[X ? 'vz' : 'vx'] += out * (.8 + R() * 1.6) * v; c.a = X ? [Math.PI / 2, 0, 0] : [Math.PI / 2, 0, Math.PI / 2]; return c; };
    if (e.type === 'knob') { for (const s of [-1, 1]) { const c = this.add(e.x, e.y, e.z, [.1, .055, .055], 0, .6); c.tint = 0xffd98a; c[X ? 'vz' : 'vx'] = s * (.7 + R() * .6); } return; }
    if (e.type === 'board') { put(0, e.y, [e.size[0], .05, e.size[1]], .5); return; } const n = e.type === 'chop' ? 1 + (e.chips || 0) : 7; for (let i = 0; i < n; i++) put((R() - .5) * (n > 6 ? p.w : .3), e.y + (R() - .5) * (n > 6 ? 1.6 : .3), n > 6 ? [.14 + R() * .3, .05, .4 + R() * .8] : [.04 + R() * .09, .035, .12 + R() * .2], n > 6 ? .8 : 1);
  }
  // Blown out of a room: the door in pieces, plaster, framing, whatever was standing there
  blast(e) { const R = this.sim.rnd, z = e.zone, p = e.port, far = (c, x, z0) => { c.vx = x * (3 + R() * 6) + (R() - .5) * 3; c.vz = z0 * (3 + R() * 6) + (R() - .5) * 3; c.vy = 1 + R() * 3.5; }; const dx = p.x - z.x, dz = p.z - z.z, n = Math.hypot(dx, dz) || 1; for (let i = 0; i < 7; i++) far(this.add(p.x + (R() - .5), e.y - .4 + R() * 1.4, p.z + (R() - .5), [.16 + R() * .3, .06, .5 + R() * .9], .8, 3), dx / n, dz / n); for (let i = 0; i < 12; i++) { const a = R() * 6.283; far(this.add(z.x + Math.cos(a), e.y + R(), z.z + Math.sin(a), R() < .5 ? [.2 + R() * .4, .04, .2 + R() * .4] : [.08 + R() * .1, .07, .4 + R() * .8], .5 + R() * .5, 3), Math.cos(a), Math.sin(a)); } }
  // How high the middle of a piece lies here: on the floor, the furniture, the heap that is there already, or the water it floats in
  bed(c, T) {
    const f = T.floor(c.x, c.y + .1, c.z); let y = f; for (const o of this.l) { if (o === c || !o.rest || o.n > c.n && o.y >= c.y || o.y > c.y + .02) continue; const x = o.x - c.x, z = o.z - c.z; if (x * x + z * z > .16) continue; const t = o.y + o.s[1] * .5; if (t > y && t < f + HEAP) y = t; }
    const p = this.sim.pool, w = p ? p.deep(c.x, f + .1, c.z) : 0; if (w > .1 && f + w * .8 > y) y = f + w * .8; return y + c.s[1] / 2 + .01;
  }
  // Long pieces do not come to rest with an end in a wall
  clear(c, T) { for (let n = 0; n < 3; n++) { let hit = false; for (const [l, a] of [[c.s[0], c.a[1]], [c.s[2], c.a[1] + Math.PI / 2]]) { if (l < .4) continue; const x = Math.cos(a) * l * .46, z = -Math.sin(a) * (Math.cos(c.a[0]) < 0 ? -1 : 1) * l * .46; for (const e of [-1, 1]) if (T.blocked(c.x + x * e, c.y + .06, c.z + z * e)) { c.x -= x * e * .4; c.z -= z * e * .4; hit = true; } } if (!hit) return; } }
  // It lands: harder things and longer falls do more to the floor and to whatever stood there, and what comes down burning sets light to it
  strike(c, v, T, more) {
    const S = this.sim, q = T.cell(c.x, c.y + .1, c.z); if (q < 0) return; const m = c.s[0] * c.s[1] * c.s[2], hit = Math.min(.3, m * v * .09); if (c.s[0] > .5 && c.t > .1) S.emit('crash', c, Math.min(1, v / 9));
    if (hit > .02) { T.wear(q, hit); const b = T.items.find(b => b.furn && c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1 && b.y0 < c.y && b.y1 > c.y - .7); if (b) { b.hp -= hit * 2.5; if (b.hp <= 0 && !b.hard) T.wreck(b); } } if (c.hot > .4 && T.f[q] > .1 && T.wet[q] < .3) T.h[q] += .25 * Math.min(1, m * 8);
    const R = S.rnd; if (c.slab && v > 3.5) { c.slab = 0; c.s = [.9, .07, .3]; for (const e of [-1, 1]) more.push([c.x + e * .15, c.y + .1, c.z + e * .3, [.7 + R() * .35, .05, .2 + R() * .08], c.hot, c.vx, c.vz]); } // the slab breaks into its boards
    if (c.whole === 1 && v > 4) { const [a, b, d] = c.s; c.whole = 0; c.s = [a * .8, b * .45, d * .8]; for (let i = 0; i < 3; i++) more.push([c.x + (R() - .5) * a, c.y + b * .3, c.z + (R() - .5) * d, [.3 + R() * .4, .06 + R() * .08, .2 + R() * .3], c.hot, (R() - .5) * 3, (R() - .5) * 3, c.tint]); }
  }
  step() {
    const S = this.sim, T = S.tower, dt = DT, more = []; let dead = 0; this.beat = (this.beat || 0) + 1; const gone = T.caves !== this.caves0; this.caves0 = T.caves; /* a board went this step: whatever lay on it goes now, not at its next look */ for (const c of this.l) {
      c.t += dt; c.hot = Math.max(0, c.hot - dt * .02); if (c.trap) continue; if (c.rest) {
        if ((this.beat + c.n) % 30) { if (gone && c.y > this.bed(c, T) + .05) { c.rest = false; c.hit = true; } continue; } const q = T.cell(c.x, c.y + .1, c.z), v = q >= 0 ? T.b[q] : 0; if (v > .3) { c.hot = Math.max(c.hot, v * .8); if (c.whole !== 2 && !(c.whole > 0 && c.t < 20)) for (let i = 0; i < 3; i++) c.s[i] *= 1 - .006 * v; if (c.s[0] < .12 || c.s[2] < .035) { c.dead = 1; dead++; continue; } }
        const y = this.bed(c, T); if (c.y > y + .05) { c.rest = false; c.hit = c.y < y + 1; } else if (c.y < y - .02 && c.y > y - .5) c.y = y; continue; }
      c.vy -= G * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; for (let i = 0; i < 3; i++) c.a[i] += c.w[i] * dt; const b = T.blocked(c.x, c.y, c.z); if (b) { c.x -= c.vx * dt * 2; c.z -= c.vz * dt * 2; c.vx *= -.3; c.vz *= -.3; }
      if (!c.hit && c.vy < -2.5) for (const d of S.dolls) { if (d.state === 'safe' || d.state === 'lost' || Math.hypot(d.f.c.x - c.x, d.f.c.z - c.z) > .5 || c.y > d.p.hd.y + .2 || c.y < d.f.c.y - .4) continue; c.hit = true; const big = c.s[0] > .68, soon = S.t - (d.struck ?? -9) < 1.5; if (big && !soon) d.struck = S.t; /* a floor comes down in dozens of pieces, and it is one blow */ if (soon) ; else if (d.own) { if (big) { S.knock(d, { x: c.vx, y: -1, z: c.vz }, .8); S.hurt(d, .08); /* the ceiling itself did the harm; loose pieces come down for minutes, and must not knock out somebody in a helmet by themselves */ } d.own.heat = Math.min(1, d.own.heat + c.hot * .1); S.emit('thud', d.f.c, big ? 1 : .4); } else { d.life -= big ? .06 : .02; S.emit('thud', d.f.c, .5); } c.vx *= -.4; c.vz *= -.4; c.vy *= .3; break; }
      if (c.y > T.floor(c.x, c.y + .1, c.z) + HEAP + c.s[1]) continue; const f = this.bed(c, T); if (c.y < f) { c.y = f; if (c.vy < -2) this.strike(c, -c.vy, T, more); if (c.vy > -1.2) { c.rest = true; c.vx = c.vy = c.vz = 0; for (const i of [0, 2]) c.a[i] = Math.round(c.a[i] / Math.PI) * Math.PI; this.clear(c, T); c.y = this.bed(c, T); } c.vy *= -.22; c.vx *= .5; c.vz *= .5; c.w = c.w.map(w => w * .35); for (const i of [0, 2]) c.a[i] += (Math.round(c.a[i] / Math.PI) * Math.PI - c.a[i]) * .8; } // lies flat
    }
    if (dead) this.l = this.l.filter(c => !c.dead); for (const [x, y, z, s, hot, vx, vz, tint] of more) { const c = this.add(x, y, z, s, hot, .7); c.vx += vx * .4; c.vz += vz * .4; c.vy = .4 + S.rnd() * .8; c.hit = true; if (tint) c.tint = tint; }
  }
}
Object.assign(Fire, { Rubble }); void TILE;
})();
