// What happens to the building once the fire has had its way: strips left hanging come down, walls with nothing under them follow, and the stairs crack in long heat.
(function () {
const { Tower, F, FLOORS, X0, Z0, NX, NZ, PER, FLIGHT } = Fire, { clamp } = Rescue;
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
    this.pairs = null; if (hi - lo > .15) { const o = { c: (lo + hi) / 2, w: hi - lo, y0: 0, y1: F, full: true, x: w.along === 'x' ? (lo + hi) / 2 : w.at, z: w.along === 'x' ? w.at : (lo + hi) / 2 }; if (keep) Object.assign(keep, o); else Object.assign(this.port(w, 'breach', o.c, o.w, 0, F, { open: 1 }), o); } this.remap(w.k); const m = (a + b) / 2; this.emit('topple', w.along === 'x' ? m : w.at, w.k * F + 1.2, w.along === 'x' ? w.at : m, .7, { along: w.along });
  },
  // Concrete does not burn, but it spalls, cracks and drops when it is cooked for long enough. The wall side holds longest.
  crumble(dt) {
    for (let k = 0; k < FLOORS - 1; k++) { const z = this.zones[k * 11], v = clamp((z.T - 200) / 380, 0, 1); if (v <= 0) continue; for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) { const c = k * PER + j * NX + i; if (!this.holes[c]) this.crack(c, dt * v / ((this.level.stand || 170) * 1.5) * (i === 0 || i === 3 ? .5 : 1) * (j < 2 ? .7 : 1)); this.char[c] = Math.max(this.char[c], Math.min(.62, this.char[c] + dt * v * .012)); } }
  },
  crack(c, n) { const was = this.slab[c]; if (this.holes[c]) return; this.slab[c] = Math.max(0, was - n); const [x, y, z] = this.stepAt(c); if (was >= .55 && this.slab[c] < .55 || was >= .3 && this.slab[c] < .3) this.emit(this.slab[c] < .3 ? 'groan' : 'plaster', x, y, z, 1, { cell: c, stone: 1 }); if (this.slab[c] > 0) return; this.holes[c] = 1; this.caves++; this.wm = null; this.byFloor[c / PER | 0] = this.byFloor[c / PER | 0].slice(); this.emit('cave', x, y, z, 1, { cell: c, items: 0, stone: 1 }); for (const q of [c - 1, c + 1, c - NX, c + NX]) if (q >= 0 && this.flight(q) && Math.abs(q % NX - c % NX) < 2 && !this.holes[q]) this.slab[q] = Math.max(.03, this.slab[q] - .08); },
  stepAt(c) { const [x, y, z] = this.centre(c), u = clamp((FLIGHT.z0 - z) / (FLIGHT.z0 - FLIGHT.z1), 0, 1); return [x, y + (x < -10 || u >= 1 ? u * FLIGHT.rise : F - u * FLIGHT.rise), z]; },
  // Which side of a flight you can still walk on, or null if there is a gap right across it. up: the second flight
  way(k, up) { const o = up ? 2 : 0; let both = true, a = true, b = true; for (let j = 0; j < 5; j++) { const p = !this.holes[k * PER + j * NX + o], q = !this.holes[k * PER + j * NX + o + 1]; a = a && p; b = b && q; both = both && p && q; } const x = up ? -9 : -11; return both ? x : a ? x - .5 : b ? x + .5 : null; }
});
void X0; void Z0;
})();
