// Work at a spot with a tool: feet hooked in, the tool walked along a path by hand, its power on the trigger, and what has been done so far kept here in the rescue itself.
// Sealing a plate over a hole is the first job of the kind. Any other (joining a cable, undoing a row of clamps) is another path with its own pins and its own finish.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { near } = Space, a1 = V(), a2 = V(), a3 = V();
// SIZE: half the plate. SEGS: how many pieces the seam is kept in. TIP: how fast the tool can be walked (m/s). MELT: seconds one piece wants at full power. PIN: seconds for a tack. The bead holds from .72 of the right heat
const SIZE = .37, SEGS = 40, TIP = .5, MELT = .3, PIN = .35, HOLDS = .72, COOL = 2.6;
class Seam {
  get N() { return SEGS; } get loop() { return true; } start(k) { return this.put((k ? 1 : -1) * SIZE, SIZE, V()); } lift() { return .5; } // its pieces, whether its end meets its beginning, where a tool is put down first, and how far below its middle a body floats
  // c: the middle. n: straight out of the surface. hot: how much heat burns through
  constructor(c, n, hot) { this.c = c.clone(); this.n = n.clone(); this.ex = V(1, 0, 0).addScaledVector(n, -n.x).normalize(); this.ey = V().crossVectors(n, this.ex); this.pins = [0, 0, 0, 0]; this.heat = Array(SEGS).fill(0); this.weak = Array(SEGS).fill(0); this.seal = Array(SEGS).fill(0); this.burnt = Array(SEGS).fill(0); this.hot = hot; this.side = SEGS / 4; this.step1 = SIZE * 2 / this.side; }
  // Where along the seam u is (0 to SEGS, from the upper left corner round by the right), and which way it runs there
  put(a, b, o) { return o.copy(this.c).addScaledVector(this.ex, a).addScaledVector(this.ey, b); }
  at(u, o) { u = (u % SEGS + SEGS) % SEGS; const k = Math.floor(u / this.side), f = (u / this.side - k) * 2 * SIZE - SIZE; return k === 0 ? this.put(f, SIZE, o) : k === 1 ? this.put(SIZE, -f, o) : k === 2 ? this.put(-f, -SIZE, o) : this.put(-SIZE, f, o); }
  along(u, o) { const k = Math.floor((u % SEGS + SEGS) % SEGS / this.side); return o.copy(k & 1 ? this.ey : this.ex).multiplyScalar(k === 0 || k === 3 ? 1 : -1); }
  corner(k, o) { return this.at(k * this.side, o); }
  closest(p) { let b = 0, bn = 1e9; for (let i = 0; i < SEGS; i++) { const n = near(this.at(i + .5, a3), p); if (n < bn) { bn = n; b = i + .5; } } return b; }
  get pinned() { return this.pins.every(v => v >= 1); }
  get done() { let n = 0; for (const v of this.seal) n += v; return n / SEGS; }
  cool() { for (let i = 0; i < SEGS; i++) { const h = this.heat[i] *= 1 - DT / COOL; if (this.burnt[i] === 1 && h < .35) { this.burnt[i] = .5; this.weak[i] = 0; } } } // what has burnt through has to cool before it takes again
  melt(u, p) { const i = Math.floor((u % SEGS + SEGS) % SEGS); for (const [k, w] of [[i, .85], [(i + 1) % SEGS, .075], [(i + SEGS - 1) % SEGS, .075]]) { if (this.burnt[k] === 1) { if (w > .5) this.heat[k] = Math.max(this.heat[k], .7); continue; } const h = this.heat[k] += p * w * DT / MELT; this.weak[k] = Math.max(this.weak[k], h); if (h > this.hot) { this.burnt[k] = 1; this.seal[k] = 0; this.weak[k] = 0; return 'burn'; } if (h >= HOLDS && !this.seal[k]) { this.seal[k] = 1; this.burnt[k] = 0; } } return null; }
}
// Something to cut through: a straight line across it, and here the idea is to burn right through
const THRU = 1.15;
class Cut {
  constructor(c, n, along, half, N = 12) { this.c = c.clone(); this.n = n.clone(); this.ey = along.clone(); this.ex = V().crossVectors(along, n); this.half = half; this.N = N; this.loop = false; this.step1 = half * 2 / N; this.heat = Array(N).fill(0); this.weak = Array(N).fill(0); this.seal = Array(N).fill(0); this.burnt = Array(N).fill(0); this.pins = []; }
  get pinned() { return true; } lift() { return .3; } start() { return this.at(0, V()); }
  at(u, o) { return o.copy(this.c).addScaledVector(this.ey, this.half - clamp(u, 0, this.N) * this.step1); } along(u, o) { return o.copy(this.ey).negate(); }
  get done() { let n = 0; for (const v of this.seal) n += v; return n / this.N; } cool() { for (let i = 0; i < this.N; i++) this.heat[i] *= 1 - DT / COOL; }
  melt(u, p) { const i = Math.min(this.N - 1, Math.floor(u)); for (const [k, w] of [[i, .85], [i + 1, .1], [i - 1, .1]]) { if (k < 0 || k >= this.N) continue; const h = this.heat[k] = Math.min(1.5, this.heat[k] + p * w * DT / MELT); this.weak[k] = Math.max(this.weak[k], h); if (h >= THRU && !this.seal[k]) { this.seal[k] = 1; return 'thru'; } } return null; }
}

Object.assign(Space.SpaceSim.prototype, {
  // Everybody at the same piece of work, in order
  mates(h) { return this.crew.filter(d => d.own.weld && d.own.weld.h === h); },
  atWork(d, h) { const z = d.z; this.letAll(d); z.push = null; z.wind = 0; d.own.job = null; d.own.weld = { h, u: null, q: h.seam.start(this.mates(h).length), on: 0, was: true, pin: 0, slip: 0 }; z.task = { p: h.seam.c.clone(), n: h.seam.n.clone(), both: true, low: h.seam.lift(), aside: 0 }; },
  leave(d, use) { d.own.weld = null; d.z.task = null; d.own.spent = !!use; },
  steady(d) { for (const m of this.crew) if (m !== d && (m.z.g.L && m.z.g.L.on === d || m.z.g.R && m.z.g.R.on === d)) return true; return false; }, // somebody has hold of them
  // i.pow: the trigger, 0 to 1. x and y walk the tool across and up the metal
  weld(d, i) {
    const o = d.own, z = d.z, w = o.weld, h = w.h, B = h.seam; if (!h.open || i.push || i.use && !w.was) return this.leave(d, i.use); w.was = !!i.use; const M = this.mates(h); z.task.aside = M.length > 1 ? M.indexOf(d) ? .58 : -.58 : 0; const pow = i.pow > .08 ? .2 + .8 * i.pow : 0; w.on = 0; if (near(z.c, B.c) > 1.5) return;
    if (!B.pinned) { // a tack in each corner first: whichever they look at, or else the nearest
      const e = z.look.dot(B.n), eye = d.p.hd, t = e < -.1 ? ((B.c.x - eye.x) * B.n.x + (B.c.y - eye.y) * B.n.y + (B.c.z - eye.z) * B.n.z) / e : 1, at = a1.set(eye.x, eye.y, eye.z).addScaledVector(z.look, t); let k = -1, bn = 9; for (let j = 0; j < 4; j++) { if (B.pins[j] >= 1 || M.some(m => m !== d && m.own.weld.pin === j && B.pins.filter(v => v < 1).length > 1)) continue; const n = Math.min(1, near(B.corner(j, a2), at)) + near(a2, w.q) * .4 - (j === w.pin ? .15 : 0); if (n < bn) { bn = n; k = j; } } if (k < 0) return; w.pin = k; const g = B.corner(k, a2).sub(w.q), l = g.length(); if (l > .004) w.q.addScaledVector(g, Math.min(1, 1.1 * DT / l)); if (l < .03 && pow) { const was = B.pins[k]; B.pins[k] = Math.min(1, was + pow * DT / PIN); w.on = pow; if (B.pins[k] >= 1) { this.emit('drive', w.q, 1, { m: z.room, solid: 1 }); w.u = null; } } return; }
    if (w.u === null) { let b = 0, bn = 1e9; for (let j = 0; j < B.N; j++) { if (B.seal[j]) continue; const n = near(B.at(j + .5, a2), w.q); if (n < bn) { bn = n; b = j + .5; } } w.u = b; }
    const push = a1.copy(B.ex).multiplyScalar(i.x || 0).addScaledVector(B.ey, i.y || 0), /* across and up the metal, wherever they look */ f = push.dot(B.along(w.u + .6, a2)), g = push.dot(B.along(w.u - .6, a2)); let v = (Math.abs(f) > .15 && f > 0 ? f : Math.abs(g) > .15 && g < 0 ? g : 0) * TIP; const shake = (this.steady(d) ? .7 : 1) * pow, t = this.t + d.seed * 9; w.slip = shake * .035 * (Math.sin(t * 2.3) + .6 * Math.sin(t * 3.9 + 1)); v += w.slip; w.u += v * DT / B.step1; w.u = B.loop ? (w.u % B.N + B.N) % B.N : clamp(w.u, .02, B.N - .02); const to = B.at(w.u, a2).sub(w.q), l = to.length(); if (l > .001) w.q.addScaledVector(to, Math.min(1, Math.max(.8, l * 10) * DT / l)); if (!pow || l > .05) return; w.on = pow; const r = B.melt(w.u, pow); if (r) this.emit(r, w.q, 1, { m: z.room, solid: 1 });
  },
  // Every step, whoever is there or not
  seams() { for (const h of this.st.holes) { const B = h.seam; if (!B || !h.open) continue; B.cool(); const n = B.done; h.patch = (B.pinned ? .3 : .1) + .7 * n; if (n * SEGS >= SEGS - 2) { h.patch = 1; h.open = false; B.seal.fill(1); this.emit('patched', h.out, 1, { m: -1, solid: 1 }); } } }
});
Object.assign(Space, { Seam, Cut, SEGS, SIZE, PIN, HOLDS }); void clamp;
})();
