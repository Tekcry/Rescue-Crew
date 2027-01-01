// The sea on the tanker's deck. Where a real crest stands above her side it runs in over the edge, and from then on it is water:
// it falls down the slope of the deck, builds up against the deckhouse and the containers, squeezes past them, takes loose cargo and people along,
// and pours off again wherever it finds an edge. Nothing fades away. Same sums on every computer, and no drawing in here.
(function () {
const { Sim, Ship, ROOM, RAIL, BOX, DT, clamp, _ } = Rescue, { V, UP, G } = _, { Flood, shove } = Water, S = 2, NX = 15, NZ = 95, N = NX * NZ, X = i => (i - 7) * S, Z = j => (j - 47) * S, l1 = V(), l2 = V(), l3 = V(), W = {};
class Deck {
  constructor(v) {
    this.v = v; const f = this.f = new Flood(N, S, .003, .012); this.on = new Uint8Array(N); this.pack = new Float32Array(N); this.rim = []; this.n = 0; this.at0 = {}; const H = v.house;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const c = j * NX + i, x = X(i), z = Z(j), a = Math.abs(x); if (a > v.width(z) - .4) continue; this.on[c] = 1; f.z[c] = a < H.x && z > H.z0 + .5 && z < H.z1 - .5 ? H.h : a > 11 && a < 13 && v.ramp ? v.slope(12, z) : 0; }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const c = j * NX + i; if (!this.on[c]) continue; for (const [di, dj] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const p = i + di, q = j + dj, o = p >= 0 && p < NX && q >= 0 && q < NZ && this.on[q * NX + p]; if (o) { if (di + dj > 0) f.edge(c, q * NX + p, di, dj); } else { const e = f.edge(c, -2, di, dj); this.rim.push({ e, c, x: X(i) + di, z: Z(j) + dj, nx: di, nz: dj, sea: -99 }); } } }
    this.told = new Float64Array(16).fill(-9); this.slapT = -9;
  }
  // Containers in the way leave only the gaps between and under them
  crowd() { const p = this.pack; p.fill(0); for (const b of this.v.cargo) if (b.y < 1.5) for (let j = Math.max(0, Math.floor((b.z0 + 95) / S)); j <= Math.min(NZ - 1, Math.floor((b.z1 + 95) / S)); j++) for (let i = Math.max(0, Math.floor((b.x0 + 15) / S)); i <= Math.min(NX - 1, Math.floor((b.x1 + 15) / S)); i++) { const w = Math.min(b.x1, X(i) + 1) - Math.max(b.x0, X(i) - 1), l = Math.min(b.z1, Z(j) + 1) - Math.max(b.z0, Z(j) - 1); if (w > 0 && l > 0) p[j * NX + i] = Math.min(1, p[j * NX + i] + w * l / 4); }
    for (const e of this.f.edges) if (e.b >= 0) e.w = 1 - .9 * Math.max(p[e.a], p[e.b]); }
  step(s, t) {
    const v = this.v, f = this.f, n = this.n++, wx = s.wx, sea = s.sea; if (n % 15 === 0) this.crowd();
    if (n % 6 === 0) {
      const c = Math.cos(v.yaw), a = Math.sin(v.yaw), m = sea.waves[0], sd = v.weather = m.dx * c - m.dz * a > 0 ? -1 : 1; let any = false;
      for (const r of this.rim) {
        const p = v.world(r.x, 0, r.z, l3), h = sea.at(p.x, p.z, t, W).h, over = h - p.y, up = h - r.sea, first = r.sea === -99; r.sea = h; const e = r.e; let H = Math.max(0, over), U = 0;
        // A crest hitting her weather side rides up it and comes over at speed for as long as it is still rising
        if (r.nx === sd && !first && over < 3.5) { const run = over + wx.run * clamp(h / sea.amp / .6, 0, 1); if (run > 0 && up > -.05) { const q = clamp((.3 + run * .42) * wx.thick, 0, 2.7); if (q > H) { H = q; U = -(5.5 + q * 1.3); } } }
        e.H = Math.min(H, 4); e.U = U; if (H > .02) any = true;
        if (U && H > .25) { const k = clamp(Math.floor((r.z + 96) / 12), 0, 15); if (t - this.told[k] > 4) { this.told[k] = t; s.emit('board', this.v.world(r.x, 0, r.z, l3), Math.min(3.4, H * 1.35)); } }
      }
      if (any) f.live = true;
    }
    if (!f.live) { if (n % 6 === 0) for (const c of v.cargo) c.px = c.pz = c.lift = 0; return; }
    const g = l1.set(0, -G, 0).applyQuaternion(v.qi); f.ax = g.x; f.az = g.z; if (n & 1) f.step(DT * 2);
    if (n % 6 === 3) this.push(s, t);
  }
  // Water piled up on one side of a container pushes it to the other, and lifts some of its weight off the deck
  push(s, t) {
    const v = this.v, f = this.f, side = (x, z) => { const c = this.cell(x, z); return c < 0 || f.z[c] > 1 ? 0 : Math.min(f.h[c], BOX.y); };
    for (const b of v.cargo) { if (b.y > 1.5) { b.px = b.pz = b.lift = 0; continue; } const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, w = (side(b.x0 - .8, z - 2) + side(b.x0 - .8, z + 2)) / 2, e = (side(b.x1 + .8, z - 2) + side(b.x1 + .8, z + 2)) / 2, a = side(x, b.z0 - .8), o = side(x, b.z1 + .8); b.px = clamp((w * w - e * e) * 1.7, -7, 7); b.pz = clamp((a * a - o * o) * .7, -4, 4); b.lift = clamp((w + e + a + o) / 4 * .55, 0, .85); }
    for (const r of this.rim) { const c = r.c, h = f.h[c]; if (!r.nx || h < .9) continue; const u = (f.qx[c] * r.nx) / h; if (u < 3) continue; const i = Math.floor((r.z - RAIL.z) / 8), k = r.nx * (i + 1); if (i >= 0 && i < RAIL.n && !v.broken[k] && Dice.roll() < h * u * .006) { v.broken[k] = 1; v.bang(s, { x: r.nx * v.width(r.z), y: 0, z: r.z }, 2); } }
    if (t - this.slapT > 2.5) { const H = v.house; let best = 0, at = null; for (let j = 0; j < NZ; j++) { const z = Z(j); if (z < H.z0 - 3 || z > H.z1) continue; for (const x of z < H.z0 ? [-8, -4, 0, 4, 8] : [-14, 14]) { const c = this.cell(x, z), q = f.h[c]; if (q > 1.1 && q > best) { best = q; at = [x, z]; } } } if (at) { this.slapT = t; s.emit('slap', v.world(at[0], 2, at[1], l3), best); } }
  }
  cell(x, z) { const i = Math.floor((x + 15) / S), j = Math.floor((z + 95) / S); if (i < 0 || j < 0 || i >= NX || j >= NZ) return -1; const c = j * NX + i; return this.on[c] ? c : -1; }
  // Depth and flow at a spot, blended from the patches around it that lie on the same level
  at(x, z, o = this.at0) {
    const f = this.f, m = this.cell(x, z); o.h = o.u = o.w = 0; o.z = m < 0 ? 0 : f.z[m]; if (m < 0) return o; const gx = (x + 15) / S - .5, gz = (z + 95) / S - .5, i0 = Math.floor(gx), j0 = Math.floor(gz), fx = gx - i0, fz = gz - j0; let k = 0, bed = 0;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const i = i0 + a, j = j0 + b; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const c = j * NX + i; if (!this.on[c] || Math.abs(f.z[c] - f.z[m]) > 1.3) continue; const w = (a ? fx : 1 - fx) * (b ? fz : 1 - fz); k += w; o.h += f.h[c] * w; o.u += f.qx[c] * w; o.w += f.qz[c] * w; bed += f.z[c] * w; }
    if (k > 0) { o.h /= k; o.u /= k; o.w /= k; o.z = bed / k; } if (o.h > .003) { o.u /= o.h; o.w /= o.h; } else o.u = o.w = 0; return o;
  }
  // Is a big one on its way to this spot?
  coming(l) { const f = this.f, sd = this.v.weather || 1; if (!f.live) return false; for (let r = 0; r <= 11; r += 1) { const x = l.x + sd * r, c = this.cell(x, l.z); if (c < 0) { for (const q of this.rim) if (q.nx === sd && Math.abs(q.z - l.z) < 2.5 && q.e.H > .35) return true; return false; } if (f.z[c] > 4 && l.y < 5) return false; if (f.h[c] > .35 && (r < 2 || f.qx[c] * -sd / f.h[c] > 2)) return true; } return false; }
}
Ship.prototype.boarding = function (s, t) { if (!this.water) this.water = new Deck(this); if (this.k < 1.05) this.water.step(s, t); else this.water.f.live = false; };
const o1 = {};
// What it does to someone standing there: the depth and the speed of it decide. Below the knee and slow they wade; more takes their legs away and carries them along
Sim.prototype.deluge = function (d) {
  const v = this.tanker, w = v.water; if (!w || !w.f.live || v.gone || d.under || d.p.hL.w === 0) return; const f = d.f.hip; if (Math.abs(f.x - v.pos.x) + Math.abs(f.z - v.pos.z) > v.half * 1.5) return; const l = v.local(f, l1), y = l.y; if (v.covered(l) && Math.abs(l.x) < ROOM.x && y > ROOM.y && l.z < ROOM.z1) return;
  const q = w.at(l.x, l.z, o1); if (q.h < .02 || y < q.z - 1) return; const top = q.z + q.h, feet = d.g === v ? y - d.gap : y - (d.down > 0 ? .25 : d.tall), deep = Math.min(q.h, top - feet); d.wade = Math.max(0, deep); if (deep < .03) return;
  const own = d.own, held = d.state === 'held' ? d.by : null, n = own ? d.brace || 0 : held ? held.brace || 0 : 0, pull = deep * Math.sqrt(q.u * q.u + q.w * q.w); let limit = d.dog ? .5 : 1; if (own && n) { if (pull > .5) own.grip = Math.max(0, own.grip - DT * Math.min(2, pull * .16) * (n > 1 ? .2 : .36)); if (own.grip > 0) limit = n > 1 ? 21 : 7; } else if (held && n) limit = 5;
  else if (!own && d.state === 'deck') { if (pull > .8 && this.t - (d.swept ?? -9) > 6) d.hangs = Dice.roll() < (d.grips ? pull < 5 ? .92 : pull < 10 ? .6 : .2 : pull < 5 ? .5 : pull < 10 ? .25 : .06); /* a rail in both hands is worth a lot */ if (pull > .8) d.swept = this.t; if (d.hangs) limit = 9; } // some of them have hold of something, and it does not always do
  const firm = pull < limit && limit > 1, u = l2.set(q.u, 0, q.w).applyQuaternion(v.q), dv = v.velAt(f, l3), y1 = v.world(l.x, top, l.z, l1).y; shove(d, deep, y1, u.x + dv.x, u.y + dv.y, u.z + dv.z, DT, firm ? .9 : 0);
  if (!firm && deep > .3) for (const p of d.all) if (p.y < y1) p.ay += p.b * G * .85;
  if (d.state === 'safe') return; if (pull > limit && deep > .16) { if (d.down > 0) d.down = Math.max(d.down, .45); else this.knock(d, null, .8 + Math.min(1.1, pull * .09)); if (d.down > 0) d.rolled = this.t; } else if (d.sw) { d.sw.vx += u.x * DT * .5 * Math.min(1, deep * 2); d.sw.vz += u.z * DT * .5 * Math.min(1, deep * 2); }
};
// ---- Bodies ----
// People in the water, or lying where they fell, are solid to each other: wherever two would overlap they are pushed apart, firmly but without a jolt. Whoever is being held is kept at arm's length by the hold itself.
const FREE = { water: 1, hull: 1, deck: 1, held: 1, hung: 1 }, loose = d => d.p.hL.w !== 0 && !d.raft && (d.own ? d.mode === 'free' || d.mode === 'off' : !!FREE[d.state]);
const WIRE = [.25, .5, .75, 1];
Rescue.Sim.prototype.crush = function () {
  const D = this.dolls, skin = a => a.shell || (a.shell = [...a.core, a.p.hd]); for (let i = 0; i < D.length; i++) { const a = D[i]; if (!loose(a)) continue; const la = a.wet > .15 || a.down > 0; for (let j = i + 1; j < D.length; j++) {
    const b = D[j]; if (!loose(b)) continue; const f = a.f.c, g = b.f.c, X = g.x - f.x, Y = g.y - f.y, Z = g.z - f.z; if (X * X + Y * Y + Z * Z > 4.4) continue; const tied = a.by === b || b.by === a || a.own && a.own.arm && (a.own.arm.L === b || a.own.arm.R === b) || b.own && b.own.arm && (b.own.arm.L === a || b.own.arm.R === a) || this.hung === a && this.hung2 === b || this.hung === b && this.hung2 === a; if (tied && !(a.wet > .3 && b.wet > .3 && !(a.fight > 0) && !(b.fight > 0)) || a.state === 'hung' && b.state === 'hung') continue;
    const up = !la && !(b.wet > .15 || b.down > 0), gap = tied ? .02 : up ? .05 : .1, hard = up ? 70 : 110; for (const p of skin(a)) for (const q of skin(b)) { let x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, n = Math.sqrt(x * x + y * y + z * z); const w = p.r + q.r + gap; if (n >= w) continue; if (n < .02) { x = .6 + a.seed % 1; y = 0; z = .8; n = Math.hypot(x, z); } x /= n; y = y / n * .35; z /= n; const v = (q.vx - p.vx) * x + (q.vz - p.vz) * z, k = v > 1 ? 0 : Math.min(14, (w - Math.min(n, w)) * hard + Math.max(0, -v) * 7); p.ax -= x * k; p.ay -= y * k; p.az -= z * k; q.ax += x * k; q.ay += y * k; q.az += z * k; }
  } }
  // The wire and the hook against people: it slides round them, and a swinging hook gives them a shove. Whoever is on it, or has it in their hands, is let alone
  { const R = [this.lead && this.lead.mode === 'off' ? this.lead : null, this.hung, this.hung2].filter(Boolean); if (R.length && this.L > 2) for (const d of D) { if (!loose(d) || R.includes(d) || d === this.carry || d.state === 'held' || d.state === 'carried' || d.state === 'hung') continue; for (const r of R) { const p = r.p.sL, q = d.p.sL, x = p.x - q.x, y = p.y - q.y, z = p.z - q.z; if (x * x + y * y + z * z > .65) continue; const hv = this.hookV, rv = Math.min(Math.hypot(p.vx - q.vx, p.vy - q.vy, p.vz - q.vz), Math.max(hv ? Math.min(hv[0], hv[1], hv[2]) : 0, d.g && d.g.v ? Math.hypot(q.vx - d.g.v.x, q.vy - d.g.v.y, q.vz - d.g.v.z) : Math.hypot(q.vx, q.vy, q.vz))) * (q.sub > 0 ? .25 : 1); if (rv > 4 && !d.by) { this.hitBy(d, rv); this.hitBy(r, rv * .7); } /* one of the two has to be really travelling: the wire for three steps running, or the one it meets */ } } } /* whoever is swinging on the wire is eighty kilos coming at you: both of you feel it, the one stood still the more */
  const C = this.cable, k = this.hook, on = this.lead, P = this.wireP || (this.wireP = { x: 0, y: 0, z: 0 }); if (this.L > 2) for (const d of D) {
    if (!loose(d) || d === on || d === this.carry || d === this.hung || d === this.hung2 || d.load && this.loading(d) /* being lifted into the basket, right under the hook: as if in it */) continue; const c = d.f.c; let s = null; for (let i = 0; i < C.length; i++) { const b = C[i], a = i ? C[i - 1] : this.hoistNow; if (Math.min(Math.abs(b.x - c.x) + Math.abs(b.z - c.z), Math.abs(a.x - c.x) + Math.abs(a.z - c.z)) > 1.9 || c.y > Math.max(a.y, b.y) + 1.2 || c.y < Math.min(a.y, b.y) - 1.2) continue; s = s || skin(d); for (const q of s) for (const f of WIRE) { P.x = a.x + (b.x - a.x) * f; P.y = a.y + (b.y - a.y) * f; P.z = a.z + (b.z - a.z) * f; const x = P.x - q.x, y = P.y - q.y, z = P.z - q.z, n = Math.hypot(x, z) || .01, w = q.r + (b === k && f === 1 ? .14 : .05); if (x * x + y * y + z * z > w * w) continue; if (b === k && f === 1 && k.w) { const hv = this.hookV, rv = Math.hypot(k.vx - q.vx, k.vy - q.vy, k.vz - q.vz) * (hv && hv[0] > .01 ? Math.min(hv[0], hv[1], hv[2]) / hv[0] : 1); if (rv > 4) { const big = this.basket || this.hung; this.hitBy(d, Math.min(rv * (big ? 1.5 : .75), big ? 99 : 10.5) * (k.sub > 0 ? .25 : 1)); } /* an empty hook breaks bones; it takes the basket or somebody on it to kill */ /* in the water it is floating, and the sea takes most of the blow */ } /* the hook is a kilo or two of steel, the basket or somebody on it a great deal more: at speed it injures */ const e = Math.min(70, (w - Math.min(n, w)) * 900 + 8), X = x / n * e, Z = z / n * e; if (b.w) { b.ax += X * f; b.az += Z * f; } if (i && a.w) { a.ax += X * (1 - f); a.az += Z * (1 - f); } const m = (b === k ? k.m : 1.2) / q.m; q.ax -= X * m * .5; q.az -= Z * m * .5; } }
  }
};

// ---- The rotor's own wind ----
// A hovering helicopter holds itself up by throwing air down. Where that air meets the ground it turns and runs outwards, hardest in a ring a few metres
// from the middle, and it drops away with height: from about thirteen metres up it is a breeze, from nine it makes people step about, from seven it has them on their knees, and lower than that it bowls them over.
// It pushes on their balance like the lurch of a deck does, so they are seen to stagger before they fall, and someone braced or on hands and knees rides it out.
Rescue.Sim.prototype.blast = function () {
  const h = this.heli, k = this.rotor * clamp(this.thrust / G, 0, 1.4) * (this.downT === null ? 1 : 0), t = this.t; if (k < .1) return;
  for (const d of this.dolls) {
    d.blown = 0; if (d.p.hL.w === 0 || d.raft || d.state === 'safe') continue; const hangs = d.state === 'hung' || d.mode === 'off' || d === this.carry; const f = d.f.c, x = f.x - h.pos.x, z = f.z - h.pos.z, r = Math.hypot(x, z); if (r > 20) continue;
    const g = d.g, wet = d.wet > .3, dy = h.pos.y - (f.y - (wet ? 0 : 1)); if (dy > 13 || dy < 1 || !g && !wet && !hangs) continue;
    let s = clamp((13 - dy) / 7, 0, 1) * (r < 6 ? .4 + .1 * r : clamp((20 - r) / 12, 0, 1)) * k; // the same on a helipad and under a low hover as anywhere: nobody is spared it for standing where helicopters come
    if (g && g.rig && this.rig.mods.some(m => { if (m === g || m.gone) return false; const l = m.local(f, l1); return l.y < -1.5 && Math.abs(l.x) < m.hw && Math.abs(l.z) < m.half && m.pos.y < h.pos.y; })) s = 0; // a floor overhead keeps it off
    if (s < .04) continue; d.blown = s; const n = r > .3 ? 1 / r : 0, w = s * (1 + .35 * Math.sin(t * 3.1 + d.seed * 5) * Math.sin(t * 1.7 + 1)); // it comes in gusts
    if (wet) { for (const q of d.all) { q.ax += x * n * w * .5; q.az += z * n * w * .5; } } else if (hangs && !g) { for (const q of d.all) { q.ax += x * n * w * .7; q.az += z * n * w * .7; } } /* on the wire it has nothing to stand against: it swings them */ else if (d.down > 0 && s > .5) { for (const q of d.all) { q.ax += x * n * w * 2.5; q.az += z * n * w * 2.5; } } /* and somebody it has put on the floor is rolled along it, off the edge if there is one */ else if (d.dog) { for (const q of d.core) { q.ax += x * n * w * 2; q.az += z * n * w * 2; } } else if (d.sw) { const P = 11 * w * (d.brace ? .35 : 1) * DT; d.sw.vx += x * n * P; d.sw.vz += z * n * P; if (s < .8 || d.brace) d.gale = 0; else if ((d.gale = (d.gale || 0) + DT) > 1.1) { d.gale = 0; this.knock(d, l2.set(x * n * 1.6, 0, z * n * 1.6), 1); } }
  }
};
Object.assign(Rescue, { Deck, WASH: { S, NX, NZ } });

// ---------- The hook caught on something ----------
// An empty hook dragged along the side of a ship, a rail, a roof or the steel of the rig can catch. The helicopter is then tied to it. Pulling only sets it harder: in the end the wire parts, and it tells on the helicopter.
// Wire let out goes slack, and a slack hook falls clear. Somebody down there can lift it off by hand. Or the pilot cuts the wire, and there is no winch until a new one has been fitted, back on the pad
const CATCH = { squall: 0, storm: 0, monster: 0 }, /* the hook never catches on anything now (it was .14, .4 and .9 a second): everything below that deals with a caught hook is never reached */ SLACK = 1.3, PULL = 8000 * 6, FIT = 7, s1 = V(), s2 = V(), s3 = V();
Object.assign(Rescue.Sim.prototype, {
  catchStep(inp) {
    const on = this.touchV, side = this.touchN; this.touchV = null; if (this.wireOff) return this.wireless(); const S = this.wireBit, k = this.hook, h = this.heli; this.catchT = Math.max(0, (this.catchT || 0) - DT);
    if (S) {
      const v = S.v; v.world(S.l.x, S.l.y, S.l.z, S.at); const d = Math.hypot(S.at.x - this.hoistNow.x, S.at.y - this.hoistNow.y, S.at.z - this.hoistNow.z), slack = this.L - d, held = this.lead && this.lead.mode === 'off' || this.carry || this.hung || this.basket || !k.w;
      if (held || v.gone || v.rig && v.bay && v.bay.gone || v.out(S.l, .55, s1, undefined, v.close(S.l, 1.5)) <= 0) return this.pullFree(held);
      S.loose = slack > .7 ? S.loose + DT : Math.max(0, S.loose - DT * .6); if (S.loose > SLACK) return this.pullFree();
      const tight = -slack; S.strain = tight > .9 ? S.strain + DT * tight : Math.max(0, S.strain - DT); if (tight > .4 && Dice.roll() < .02) this.damage(.0012 * tight, 'hit'); if (S.strain > 9) { this.damage(.07, 'hit'); return this.sever(); }
      const cut = inp && inp.pilot && inp.pilot.cut; S.cut = cut ? S.cut + DT : 0; if (S.cut > .7) this.sever(); return;
    }
    /* the pilot has no cutter any more */
    if (!on || on.raft || on.rib || this.catchT > 0 || !k.w || this.L < 5 || this.lead && this.lead.mode === 'off' || this.carry || this.hung || this.basket || this.line || this.landed) return;
    const u = on.velAt(s1.set(k.x, k.y, k.z), s2), fast = Math.hypot(k.vx - u.x, k.vz - u.z), drag = Math.hypot(h.v.x - u.x, h.v.z - u.z); if (Math.max(fast, drag) < 1.3 || side > .5 && fast < 2.2) return;
    if (Dice.roll() < CATCH[this.weather] * DT * (side > .5 ? .5 : 1.6)) this.wireBit = { v: on, l: on.local(s1.set(k.x, k.y, k.z), V()), at: V(k.x, k.y, k.z), F: V(), loose: 0, strain: 0, cut: 0, t: this.t }, this.emit('clip', k, 1), this.emit('snag', k, 1);
  },
  // Inside the solver: the hook stays where it is caught, and what the wire cannot give the helicopter has to
  gnaw(top) { const S = this.wireBit, k = this.hook, a = S.at; k.x = k.px = a.x; k.y = k.py = a.y; k.z = k.pz = a.z; const x = a.x - top.x, y = a.y - top.y, z = a.z - top.z, d = Math.hypot(x, y, z) || 1, e = d - this.L, f = e > 0 ? Math.min(1, e * .55) * PULL / d : 0; S.F.lerp(s3.set(x * f, y * f, z * f), .2); },
  pullFree(held) { this.wireBit = null; this.catchT = held ? 6 : 22; if (!held) this.emit('snap', this.hook, .4); },
  // The wire is cut at the winch and falls away
  // The wire goes with somebody on it: they are on nothing now
  partWire() { return; /* the wire never parts now: nothing calls this, and if anything does it does nothing */ if (this.wireOff) return; const l = this.lead; if (this.hung) { const d = this.hung; this.hung = null; this.links = []; this.freed(d); if (d.state === 'hung') d.state = 'water'; } if (this.hung2) { const d = this.hung2; this.hung2 = null; this.links2 = []; this.freed(d); if (d.state === 'hung') d.state = 'water'; } if (this.carry) this.drop('slip'); if (l && l.mode === 'off') { l.mode = 'free'; l.own.lockT = this.t + .5; } this.parted = (this.parted || 0) + 1; this.emit('snap', this.hook, 1); this.sever(); },
  sever() { return; /* the same: the wire is never cut */ this.wireFall = { t: 0, l: this.cable.map(q => ({ x: q.x, y: q.y, z: q.z, vx: q.vx, vy: q.vy, vz: q.vz })) }; this.wireBit = null; this.line = null; this.wireOff = { t: 0 }; if (this.lead) this.lead = null; this.emit('cut', this.hoistNow, 1); this.wireless(); },
  wireless() {
    const p = this.hoistNow, D = this.wireFall; this.L = 1; this.reel = 0; this.hookAt = null; this.pull && this.pull.multiplyScalar(.6); for (const q of this.cable) { q.x = q.px = p.x; q.y = q.py = p.y - .3; q.z = q.pz = p.z; q.vx = q.vy = q.vz = 0; }
    if (D) { D.t += DT; for (const q of D.l) { const w = this.sea.at(q.x, q.z, this.t, WV).h; q.vy = Math.max(q.y < w ? -1.6 : -24, q.vy - 9.81 * DT); q.vx *= .99; q.vz *= .99; const y = q.y + q.vy * DT; let f = -1e9; for (const v of this.decks) { if (v.gone || Math.abs(v.pos.x - q.x) + Math.abs(v.pos.z - q.z) > (v.half || 10) * 1.6 + 6) continue; const l = v.local(s1.set(q.x, q.y + .4, q.z), s2), g = v.floor(l.x, l.y + .5, l.z); if (g > -50) f = Math.max(f, v.world(l.x, g, l.z, s3).y + .04); } q.x += q.vx * DT; q.z += q.vz * DT; if (y < f) { q.y = f; q.vx *= .8; q.vz *= .8; q.vy = 0; } else q.y = y; } if (D.t > 7) this.wireFall = null; }
    // back on the pad the crew fit a new one
    this.wireOff.t = this.onPad && this.landed ? this.wireOff.t + DT : Math.max(0, this.wireOff.t - DT * .5); if (this.wireOff.t < FIT) return; this.wireOff = null; this.L = this.C.home; const c = this.heli.point(this.C.hold, V()); Object.assign(this.hook, { x: c.x, y: c.y, z: c.z, vx: 0, vy: 0, vz: 0 }); this.freeHook(); const s = this.swimmers.find(d => d.mode === 'sill'); if (s) { this.lead = s; this.tie(s); this.holdHook(this.C.hold.clone(), .8); } this.emit('strop', this.hoistNow, 1);
  }
});
const WV = {};
})();
