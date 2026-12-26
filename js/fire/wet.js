// Water in the building. Every litre from a hose ends up somewhere: it runs along the floors into the low spots, under shut doors and through open ones,
// down the stairs, through cracks and burnt holes onto whatever is below, and out of the front door. It puts fire out where it lies, and boils away doing it.
(function () {
const { Tower, F, FLOORS, X0, Z0, NX, NZ, PER, FLIGHT } = Fire, { Flood } = Water, N = PER * FLOORS, FILM = .0008;
class Pool {
  constructor(T) {
    this.T = T; const f = this.f = new Flood(N, 1, FILM, .005); this.fall = new Float64Array(N); this.out = 0; this.steam = 0; this.in = 0; this.void = new Uint8Array(N); this.turn = 0;
    for (let c = 0; c < N; c++) { const [x, y, z, k] = T.centre(c), st = x < -8 && z < -1.5; if (st && k === FLOORS - 1) this.void[c] = 1; const u = Math.min(1, (FLIGHT.z0 - z) / (FLIGHT.z0 - FLIGHT.z1)); f.z[c] = y + (st ? x < -10 ? u * FLIGHT.rise : F - u * FLIGHT.rise : .0022 * (Math.sin(x * 1.31 + k * 2.1) + Math.sin(z * 1.77 - k) + Math.sin(x * .57 - z * .83 + k * 4)) + .0066); } // floors in an old building are never quite level, so water finds the dips
    this.join();
  }
  // Which cells run into which. Doors come and go, so their edges are kept apart.
  join() {
    const T = this.T, f = this.f; f.edges.length = 0; const st = c => { const r = c % PER; return r % NX < 4 && (r / NX | 0) < 5; };
    for (let c = 0; c < N; c++) { if (this.void[c]) continue; const r = c % PER, i = r % NX, j = r / NX | 0, k = c / PER | 0; for (const [d, x, z, ok] of [[1, 1, 0, i < NX - 1], [-1, -1, 0, i > 0], [NX, 0, 1, j < NZ - 1], [-NX, 0, -1, j > 0]]) { const n = c + d; let o = ok && T.zi[n] === T.zi[c] && !this.void[n]; if (o && st(c) && st(n) && x && (i + (x > 0 ? 0 : -1)) === 1 && j > 1) o = false; if (o && st(c) !== st(n) && i > 1) o = false; if (o) { if (d > 0) f.edge(c, n, x, z); } else f.edge(c, -1, x, z); if (!k && j === NZ - 1 && z > 0 && i > 9 && i < 13) { f.edges.pop(); f.edge(c, -2, 0, 1, i === 12 ? .8 : .9); } } if (st(c) && j === 4 && i > 1 && k < FLOORS - 1) f.edge(c + PER + NX, c, 0, -1); } // the top of each flight meets the landing above
    const l = this.links = T.links(), n = new Map(); for (const [, , p] of l) n.set(p, (n.get(p) || 0) + 1); this.doors = l.map(([a, b, p]) => { const x = p.wall.along === 'x'; return { p, w: p.w / n.get(p), e: f.edge(a, b, x ? 0 : 1, x ? 1 : 0, 0) }; });
  }
  cell(x, y, z) { if (x > X0 && x < -8 && z > Z0 && z < -1.5) { const k = Math.max(0, Math.min(FLOORS - 2, Math.floor((x < -10 ? y + .25 : y - .4) / F))); return k * PER + Math.floor(z - Z0) * NX + Math.floor(x - X0); } return this.T.cell(x, y, z); }
  add(x, y, z, L, vx = 0, vz = 0) { const c = this.cell(x, y, z); this.in += L; if (c < 0 || this.void[c]) { this.out += L; return -1; } this.f.add(c, L / 1000, vx * .5, vz * .5); return c; }
  step(dt) {
    const T = this.T, f = this.f, h = f.h; if (!f.live) return; if (T.links() !== this.links) this.join();
    for (const { p, w, e } of this.doors) { if (!T.shut(p)) { e.gap = 0; e.w = w; } else if (p.open > 0) { e.gap = 0; e.w = w * .16; } else { const o = T.low(p); if (o > 0) { e.gap = 0; e.w = w * o; } else { e.w = w; e.gap = p.chock ? .05 : .012; } } }
    f.step(dt); for (const q of [10, 11, 12]) { const c = (NZ - 1) * NX + q; if (f.over[c]) { this.out += f.over[c] * 1000; f.over[c] = 0; } }
    if (++this.turn % 6) return; const d6 = dt * 6; for (let c = 0; c < N; c++) { // slower things, ten times a second: soaking through, boiling off
      const d = h[c]; if (d <= 0) continue; const z = T.zones[T.zi[c]]; let go = 0; if (T.holes[c]) go = d; else if (c >= PER && T.timber(c) && d > FILM * .6) go = Math.min(d, d6 * (d * (.012 + (1 - T.slab[c]) * .3))); if (go > 0) { this.fall[c] += go; }
      const hot = T.b[c] * .00016 + Math.max(0, z.T - 90) / 600 * .00002 + .0000004, s = Math.min(d - go, d6 * hot); if (s > 0) { this.steam += s * 1000; z.T = Math.max(0, z.T - s * 1000 * 5 * (92.5 / z.V)); } const left = Math.max(0, d - go - s); if (left > 0) { const m = left / d; f.qx[c] *= m; f.qz[c] *= m; } else f.qx[c] = f.qz[c] = 0; h[c] = left;
      if (left > .0004) T.wet[c] = Math.max(T.wet[c], Math.min(1, left * 170));
    }
  }
  // Water coming through a floor falls as drops, or as a sheet when there is a hole
  drip(S) {
    if (this.turn % 2) return; const T = this.T, l = S.drops, R = Dice.roll, busy = l.length > 380; for (let c = 0; c < N; c++) { const w = this.fall[c] * 1000; if (w < (busy ? .6 : .1)) continue; this.fall[c] = 0; const [x, y, z] = T.flight(c) ? T.stepAt(c) : T.centre(c), h = T.holes[c]; l.push({ x: x + (R() - .5) * .9, y: y - .62, z: z + (R() - .5) * .9, vx: h ? (R() - .5) * .6 : 0, vy: h ? -1 : -.1, vz: h ? (R() - .5) * .6 : 0, L: w, kind: 'drip', t: 0, max: 9 }); }
  }
  // Everything standing in it is dragged along by it
  push(S, dt) {
    const f = this.f; if (!f.live) return; for (const d of S.dolls) { if (d.state === 'safe' || d.by || d.g !== S.tower || d.p.hL.w === 0) continue; const p = d.f.hip, c = this.cell(p.x, d.g ? p.y - d.gap + .1 : p.y - .3, p.z); d.wade = 0; if (c < 0) continue; const h = f.h[c]; if (h < .02) continue; d.wade = h; const u = f.qx[c] / h, w = f.qz[c] / h, r = Water.shove(d, h, f.z[c] + h, u, 0, w, dt); if (r > (d.own ? .85 : .6) && !(d.down > 0)) S.knock(d, null, .8); }
    for (const c of S.rubble.l) { const q = this.cell(c.x, c.y, c.z); if (q < 0 || f.h[q] < .03) continue; const u = f.qx[q] / f.h[q], w = f.qz[q] / f.h[q]; if (u * u + w * w < .2) continue; const nx = c.x + u * dt * .7, nz = c.z + w * dt * .7; if (c.rest && !this.T.blocked(nx, c.y + .1, nz)) { c.x = nx; c.z = nz; c.y = Math.max(c.y, f.z[q] + f.h[q] * .8); } }
  }
  deep(x, y, z) { const c = this.cell(x, y, z); return c < 0 ? 0 : this.f.h[c]; }
  get held() { let v = this.f.volume * 1000; for (const w of this.fall) v += w * 1000; return v; }
}
Object.assign(Fire, { Pool }); void Tower;
})();
