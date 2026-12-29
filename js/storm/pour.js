// What the cannon throws does not vanish when it lands. On the rig it spreads over the plating, runs down stairs and leaning decks, drips through
// the catwalks and pours off the edges and through holes on to whatever is below. It puts out fire where it lies and boils off hot steel.
(function () {
const { Rig, Sim, DT, clamp, _ } = Rescue, { V, G } = _, { Flood, shove, hit } = Water, S = 1.5, A = S * S, m1 = V(), m2 = V();
class Pour {
  constructor(R) {
    this.R = R; const C = R.cells, n = C.length, f = this.f = new Flood(n, S, .0009, .014); f.sx = new Float64Array(n); f.sz = new Float64Array(n); this.t = 0;
    for (let k = 0; k < n; k++) { if (R.shut[k]) continue; const c = C[k], m = c.m, p = R.w[k]; f.z[k] = p.y; const out = [];
      for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const i = c.i + a, j = c.j + b, in_ = i >= 0 && j >= 0 && i < m.gx && j < m.gz, o = m.g0 + j * m.gx + i, d = m1.set(a, 0, b).applyQuaternion(m.q), l = Math.hypot(d.x, d.z) || 1, x = d.x / l, z = d.z / l; if (in_ && !R.shut[o]) { if (a + b > 0) f.edge(k, o, x, z); } else if (in_) f.edge(k, -1, x, z); else out.push([x, z]); }
      for (const [x, z] of out) { const to = c.nb.find(o => C[o].m !== m && (R.w[o].x - p.x) * x + (R.w[o].z - p.z) * z > .3); if (to !== undefined) { if (k < to) f.edge(k, to, x, z); } else f.edge(k, -2, x, z, .8, { x, z }); } }
    this.side = new Map(); for (const e of f.edges) if (e.b === -2) this.side.set(e.a, [e.x, e.z]);
    // Plating is not laid dead flat: it falls a little toward the nearest open edge, so water runs off it and does not lie. cx, cz: that fall, as a push on the water
    const cx = this.cx = new Float64Array(n), cz = this.cz = new Float64Array(n), by = new Map(); for (const k of this.side.keys()) { const m = C[k].m; if (!by.has(m)) by.set(m, []); by.get(m).push(k); }
    for (let k = 0; k < n; k++) { if (R.shut[k]) continue; const c = C[k], m = c.m, l = by.get(m); if (!l || m.bridge || m.rise) continue; const own = this.side.get(k); if (own) { cx[k] = own[0] * G * .04; cz[k] = own[1] * G * .04; continue; } let b = -1, bd = 1e9; const p = R.w[k]; for (const o of l) { const q = R.w[o], d = (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z); if (d < bd) { bd = d; b = o; } } if (b < 0) continue; const q = R.w[b], d = Math.sqrt(bd) || 1; cx[k] = (q.x - p.x) / d * G * .04; cz[k] = (q.z - p.z) / d * G * .04; }
  }
  at(m, x, z) { return m.g0 + clamp(Math.floor((z + m.half) / (m.half * 2) * m.gz), 0, m.gz - 1) * m.gx + clamp(Math.floor((x + m.hw) / (m.hw * 2) * m.gx), 0, m.gx - 1); }
  // Water landing on a floor, L litres of it. It keeps some of the way it was going
  land(m, p, L, vx, vz) { const l = m.local(p, m1); if (Math.abs(l.x) > m.hw + .4 || Math.abs(l.z) > m.half + .4) return; const k = this.at(m, l.x, l.z); if (!this.R.shut[k]) this.f.add(k, L / 1000 / A, clamp(vx * .3, -7, 7), clamp(vz * .3, -7, 7)); }
  step(s) {
    const f = this.f, R = this.R, C = R.cells; if (!f.live) return; const n = this.t++;
    if (n % 30 === 0) for (let k = 0; k < C.length; k++) { const q = C[k].m.n; f.sx[k] = G * q.x * q.y + this.cx[k]; f.sz[k] = G * q.z * q.y + this.cz[k]; } // decks lean, and water knows it
    if (n & 1) return; f.step(DT * 2); if (n % 6) return;
    for (let k = 0; k < C.length; k++) { const c = C[k], m = c.m; let h = f.h[k], drop = f.over[k] * A * 1000;
      if (h > 0) { if (m.bay.fell || m.gone) { f.h[k] = f.qx[k] = f.qz[k] = 0; h = 0; } else if (m.holes && m.hole[c.c]) { drop += h * A * 1000; f.over[k] += h; f.h[k] = f.qx[k] = f.qz[k] = 0; h = 0; }
        else { if ((m.bridge || m.rise) && h > .0004) { const q = Math.min(h, .0025); f.h[k] -= q; f.over[k] += q; drop += q * A * 1000; } // open grating
          if (h > .0012) { const w = Math.min(1, h / .02); m.wet_[c.c] = Math.min(1, m.wet_[c.c] + w * .1); if (m.f[c.c] > 0) { m.f[c.c] = Math.max(0, m.f[c.c] - w * .035); f.h[k] = Math.max(0, f.h[k] - .0012 * m.f[c.c]); } else f.h[k] = Math.max(0, f.h[k] - .00001); }
          if (!(m.bridge || m.rise) && f.h[k] > 0) { const h1 = f.h[k], q = Math.min(h1, .00015 + h1 * .05), r = 1 - q / h1; f.h[k] = h1 - q; f.qx[k] *= r; f.qz[k] *= r; if (this.side.has(k)) { f.over[k] += q; drop += q * A * 1000; } } } } /* what does not reach an edge goes down the deck drains: a film is gone in a couple of seconds, and at an edge it falls */
      if (drop > 2.5 && s.jet.length < 230) { f.over[k] = 0; const q = this.side.get(k), e = q && !(m.holes && m.hole[c.c]) ? .85 : 0, w = m.world(c.x, c.y - .2, c.z, m2); if (m.bay.fell) continue; s.jet.push({ x: w.x + (q ? q[0] : 0) * e, y: w.y - (e ? 0 : m.thick), z: w.z + (q ? q[1] : 0) * e, vx: (q ? q[0] : 0) * e * 1.1, vy: -.5, vz: (q ? q[1] : 0) * e * 1.1, t: .12, L: Math.min(drop, 60), run: 1 }); } }
  }
}
Object.assign(Sim.prototype, {
  // A lump from the cannon meeting somebody on its way
  struck(q, ox, oy, oz) {
    for (const d of this.dolls) { if (d.p.hL.w === 0 || d.state === 'lost' || d.under) continue; const c = d.f.c, dx = q.x - ox, dy = q.y - oy, dz = q.z - oz, l = dx * dx + dy * dy + dz * dz || 1, u = clamp(((c.x - ox) * dx + (c.y - oy) * dy + (c.z - oz) * dz) / l, 0, 1), x = ox + dx * u - c.x, y = oy + dy * u - c.y, z = oz + dz * u - c.z; if (x * x + z * z > .3 || Math.abs(y) > .95) continue;
      hit(d, q.L * .45, q.vx, q.vy, q.vz); d.hosed = (this.t - (d.hoseT || -9) > .6 ? 0 : d.hosed || 0) + 1; d.hoseT = this.t; /* it hurts: a little strength or a little life for every lump */ if (d.own) d.own.grip = Math.max(0, d.own.grip - .01); else if (!d.corpse) d.warm = Math.max(.02, d.warm - .004); if (d.hosed > (d.brace ? 24 : 9)) { this.knock(d, { x: q.vx * .22, y: .5, z: q.vz * .22 }, .9); /* and off their feet the way the jet is going, over an edge if there is one */ d.hosed = 0; } return true; } return false;
  },
  // Standing in it
  paddle(d) { const g = d.g, P = this.rig.pour; if (!g || !g.rig || !P || !P.f.live || d.p.hL.w === 0) return; const l = g.local(d.f.hip, m1), k = P.at(g, l.x, l.z), h = P.f.h[k]; d.wade = h; if (h < .02) return; const v = g.velAt(d.f.hip, m2); shove(d, h, d.f.hip.y - d.gap + h, P.f.qx[k] / h + v.x, v.y, P.f.qz[k] / h + v.z, DT, d.brace ? .8 : 0); }
});
Object.assign(Rescue, { Pour });
})();
