// Water lying on floors and decks. Real shallow water: every cell holds a depth and a momentum, gravity and the slope of the floor drive it,
// and what leaves one cell always arrives in another, falls over an edge, or boils away. The burning building, the tanker's deck and the rig all use it.
// Same sums on every computer: no Math.random, no ** and nothing here knows about drawing.
(function () {
const G = 9.81, DRY = 1e-5, MAXV = 14;
class Flood {
  // n cells of one size, metres across. film: how deep a still puddle sits before it starts to run
  constructor(n, size, film = .0008, drag = .006) {
    Object.assign(this, { n, size, film, drag, h: new Float64Array(n), qx: new Float64Array(n), qz: new Float64Array(n), z: new Float64Array(n), ax: 0, az: 0, sx: null, sz: null, over: new Float64Array(n), dh: new Float64Array(n), dx: new Float64Array(n), dz: new Float64Array(n) });
    this.edges = []; this.live = false; this.lost = 0; this.wetN = 0;
  }
  // a, b: the cells on either side, or b = -1 for a wall and -2 for a drop. x, z: which way b lies. w: how much of the side is open. gap: a slot at floor level, such as under a door
  edge(a, b, x, z, w = 1, o) { const e = { a, b, x, z, w, gap: 0, run: 0, H: 0, U: 0, ...o }; this.edges.push(e); return e; }
  add(c, m, vx = 0, vz = 0) { this.h[c] += m; this.qx[c] += m * vx; this.qz[c] += m * vz; this.live = true; }
  get volume() { let v = 0; for (let c = 0; c < this.n; c++) v += this.h[c]; return v * this.size * this.size; }
  speed(c) { const h = this.h[c]; return h > DRY ? Math.sqrt(this.qx[c] * this.qx[c] + this.qz[c] * this.qz[c]) / h : 0; }
  // Flow through one opening between two bodies of water that meet it at hl and hr, moving at ul and ur (after Harten, Lax and van Leer)
  step(dt) {
    if (!this.live) return; const { h, qx, qz, z, dh, dx, dz, over, size, film, sx, sz } = this, k = dt / size; dh.fill(0); dx.fill(0); dz.fill(0); const g2 = G / 2;
    for (const e of this.edges) {
      const a = e.a, b = e.b, ha = h[a], hb = b >= 0 ? h[b] : e.H; if (ha <= DRY && hb <= DRY) { e.run = 0; continue; }
      const nx = e.x, nz = e.z, ul = ha > DRY ? (qx[a] * nx + qz[a] * nz) / ha : 0, wl = ha > DRY ? (qz[a] * nx - qx[a] * nz) / ha : 0;
      let m = 0, fa = 0, fb = 0, t = 0;
      if (b === -1 || e.w < 1) { const s = Math.abs(ul) + Math.sqrt(G * ha), wall = ha * ul * ul + g2 * ha * ha + s * ha * ul, u = 1 - (b === -1 ? 0 : e.w); fa += Math.max(0, wall) * u; if (b >= 0) { const v = hb > DRY ? (qx[b] * nx + qz[b] * nz) / hb : 0, q = Math.abs(v) + Math.sqrt(G * hb); fb += Math.max(0, hb * v * v + g2 * hb * hb - q * hb * v) * u; } }
      if (b !== -1 && e.w > 0) {
        const za = z[a], zb = b >= 0 ? z[b] : e.H > 0 ? za + (e.Z || 0) : za - 99, zm = za > zb ? za : zb; let hl = ha + za - zm, hr = hb + zb - zm; if (hl < 0) hl = 0; if (hr < 0) hr = 0;
        const ur = b >= 0 ? hb > DRY ? (qx[b] * nx + qz[b] * nz) / hb : 0 : e.U, wr = b >= 0 && hb > DRY ? (qz[b] * nx - qx[b] * nz) / hb : 0;
        if (e.gap) { const lv = hl > hr ? hl : hr, d = hl - hr, o = lv < e.gap ? lv : e.gap; m = d ? (d > 0 ? 1 : -1) * .6 * o * Math.sqrt(2 * G * Math.abs(d)) : 0; fa += g2 * ha * ha; if (b >= 0) fb += g2 * hb * hb; if ((m > 0 ? ha : hb) < film) m = 0; const M = m * e.w; dh[a] -= M; if (b >= 0) dh[b] += M; else over[a] += M * k; e.run = M; dx[a] -= fa * nx; dz[a] -= fa * nz; if (b >= 0) { dx[b] += fb * nx; dz[b] += fb * nz; } continue; } // a slot: head drives it, and the wall above takes the push
        const cl = Math.sqrt(G * hl), cr = Math.sqrt(G * hr); let sl, sr; if (hl <= DRY) { sl = ur - 2 * cr; sr = ur + cr; } else if (hr <= DRY) { sl = ul - cl; sr = ul + 2 * cl; } else { sl = Math.min(ul - cl, ur - cr); sr = Math.max(ul + cl, ur + cr); }
        const ql = hl * ul, qr = hr * ur, pl = ql * ul + g2 * hl * hl, pr = qr * ur + g2 * hr * hr; let p;
        if (sl >= 0) { m = ql; p = pl; } else if (sr <= 0) { m = qr; p = pr; } else { const i = 1 / (sr - sl); m = (sr * ql - sl * qr + sl * sr * (hr - hl)) * i; p = (sr * pl - sl * pr + sl * sr * (qr - ql)) * i; }
        if (b >= 0 ? (m > 0 ? ha : hb) < film && Math.abs(za - zb) < .03 : m > 0 && ha < film) { m = 0; p = g2 * hl * hl; } // held by its own skin
        t = m > 0 ? m * wl : m * wr; fa += (p + g2 * (ha * ha - hl * hl)) * e.w; fb += (p + g2 * (hb * hb - hr * hr)) * e.w; m *= e.w; t *= e.w;
      }
      e.run = m; dh[a] -= m; dx[a] -= fa * nx - t * nz; dz[a] -= fa * nz + t * nx; if (b >= 0) { dh[b] += m; dx[b] += fb * nx - t * nz; dz[b] += fb * nz + t * nx; } else if (b === -2) { if (m > 0) over[a] += m * k; }
    }
    let n = 0; for (let c = 0; c < this.n; c++) {
      if (h[c] <= 0 && dh[c] <= 0) continue; let H = h[c] + dh[c] * k; if (H < 0) { this.lost -= H; H = 0; } if (H <= DRY) { h[c] = H; qx[c] = qz[c] = 0; if (H > 0) n++; continue; }
      let X = qx[c] + dx[c] * k + H * (sx ? sx[c] : this.ax) * dt, Z = qz[c] + dz[c] * k + H * (sz ? sz[c] : this.az) * dt; let v = Math.sqrt(X * X + Z * Z) / H; const f = 1 / (1 + dt * (this.drag * v / H + 3e-6 / (H * H))); X *= f; Z *= f; v *= f; if (v > MAXV) { X *= MAXV / v; Z *= MAXV / v; } h[c] = H; qx[c] = X; qz[c] = Z; n++;
    }
    this.wetN = n; this.live = n > 0 || this.edges.some(e => e.H > 0);
  }
}
// What moving water does to a body standing in it. Drag on whatever is under the surface, up to the full speed of the flow.
// deep: depth at the feet, top: height of the surface, u: how fast it runs there, own: how fast the floor itself moves, hold: 0 to 1, how much of it their grip takes.
// Returns depth times speed, the measure used for when people lose their footing: about 0.8 for an adult.
const SPAN = .42;
function shove(d, deep, top, ux, uy, uz, dt, hold = 0) {
  let vx = 0, vz = 0, m = 0; for (const q of d.all) { vx += q.vx * q.m; vz += q.vz * q.m; m += q.m; } vx = ux - vx / m; vz = uz - vz / m; const rel = Math.sqrt(vx * vx + vz * vz), wet = Math.min(deep, 1.7 * (d.S || 1)), c = 550 * SPAN * wet / 80 * rel * (1 - hold * .97), k = 1 - 1 / (1 + dt * c); let n = 0; for (const q of d.all) if (q.y < top) n += q.m; if (!n) return 0; const s = Math.min(1, k * m / n);
  for (const q of d.all) if (q.y < top) { q.vx += (ux - q.vx) * s; q.vz += (uz - q.vz) * s; q.vy += (uy - q.vy) * s * .3; } return deep * rel;
}
// A lump of water, kg at some speed, hitting someone: they are pushed, rocked, and knocked down if enough lands before they can catch their balance
function hit(d, kg, vx, vy, vz) {
  let m = 0; for (const q of d.all) m += q.m; const k = kg / 80, loose = d.down > 0; for (const q of loose ? d.all : d.core) { const s = loose ? k : k * .5; q.vx += vx * s; q.vy += vy * s * .3; q.vz += vz * s; }
  if (!loose) { d.shx = (d.shx || 0) + vx * k; d.shz = (d.shz || 0) + vz * k; if (d.sw) { d.sw.vx += vx * k * 3; d.sw.vz += vz * k * 3; } }
}
globalThis.Water = { Flood, shove, hit };
})();
