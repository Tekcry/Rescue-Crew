// The escape rope. Every firefighter wears one: some fifteen metres of it, with a hook for the sill and a descender. Once it is set it stays set, and whoever comes to that window
// can go down it, one at a time. It cannot be used at another. Fire in the room burns through it, and so does fire out of a window below; then it parts, and whoever is on it falls.
// No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V, UP, G } = _, { FireSim, F, WT, Z0, Z1, TOP } = Fire, LEN = 15, SEG = .5, N = LEN / SEG + 1, PACE = 1.9, OFF = .27, a = V(), b = V();
const ease = v => { const u = clamp(v, 0, 1); return u * u * (3 - 2 * u); }, LIFE = 5; // seconds in a burning room before it is through
// How far off the wall a thing has to stay on the way down: the bands between the storeys stick out, and there is a roof over the front door
const clear = (r, y, g) => { let m = OFF + g; for (const d of r.sit) if (d.perchAt && !d.by && !d.hop && d.state === 'in' && Math.abs(y - d.perchAt.y) < 1.7) m = Math.max(m, OFF + g + .62 * ease((1.7 - Math.abs(y - d.perchAt.y)) / .9)); /* and it goes round whoever sits on a sill below */ if (r.q.wall.at === Z1 && r.q.wall.along === 'x' && r.q.c > -2.6 && r.q.c < 1.6) m = y < 2.95 ? 1.55 + g : y < 5 ? OFF + g + 1.28 * ease((5 - y) / 2.05) : m; return m; };
class Rope {
  constructor(q, S) {
    const X = q.wall.along === 'x', o = q.wall.at > 0 ? 1 : -1; Object.assign(this, { q, S, X, o, k: q.k, z: q.za || q.zb, by: null, burn: 0, low: 0, cut: -1, used: false, s: 0, t: 0 }); this.top = V(X ? q.c : q.wall.at + o * (WT / 2 + .13), q.k * F + q.y0 + .05, X ? q.wall.at + o * (WT / 2 + .13) : q.c); this.hook = V(X ? q.c : q.wall.at - o * (WT / 2 + .06), this.top.y, X ? q.wall.at - o * (WT / 2 + .06) : q.c);
    this.n = Array.from({ length: N }, (_, i) => { const u = i * .035, x = this.top.x + (X ? Math.sin(i * 1.9) * .16 : o * (.12 + u)), z = this.top.z + (X ? o * (.12 + u) : Math.sin(i * 1.9) * .16), y = this.top.y + .25 - i * .02; return i ? { x, y, z, px: x, py: y, pz: z } : { x: this.top.x, y: this.top.y, z: this.top.z, px: this.top.x, py: this.top.y, pz: this.top.z }; }); this.hip = V(); this.hv = V(); this.sit = S.people.filter(d => d.perchAt && Math.hypot(d.perchAt.x - this.top.x, d.perchAt.z - this.top.z) < 1.1 && d.perchAt.y < this.top.y);
  }
  off(p) { return ((this.X ? p.z : p.x) - this.q.wall.at) * this.o; }
  out(p, m) { const e = m - this.off(p); if (e > 0) { if (this.X) p.z += e * this.o; else p.x += e * this.o; } return e; }
  step() {
    const n = this.n, h = DT / 2, S = this.S; if (this.rest > 90 && !this.by) return; let move = 0; const j = this.by && this.t >= 1 ? Math.min(N - 2, Math.floor(this.s / SEG)) : 0;
    for (let k = 0; k < 2; k++) {
      for (let i = this.cut === 0 ? 0 : 1; i < N; i++) { const q = n[i], vx = (q.x - q.px) * .99, vy = (q.y - q.py) * .99, vz = (q.z - q.pz) * .99; q.px = q.x; q.py = q.y; q.pz = q.z; q.x += vx; q.y += vy - G * h * h; q.z += vz; }
      if (j) { a.copy(this.hip); a.y += .42; for (let i = 1; i <= j; i++) { const q = n[i], u = i * SEG / this.s; q.x = this.top.x + (a.x - this.top.x) * u; q.y = this.top.y + (a.y - this.top.y) * u; q.z = this.top.z + (a.z - this.top.z) * u; } } // drawn tight by whoever hangs on it
      for (let m = 0; m < 14; m++) { for (let i = 1; i < N; i++) { if (i === this.cut) continue; const p = n[i - 1], q = n[i], x = q.x - p.x, y = q.y - p.y, z = q.z - p.z, l = Math.hypot(x, y, z) || 1e-6; if (l <= SEG) continue; const wp = i - 1 <= j && !(this.cut === 0 && !j) ? 0 : 1, wq = i <= j ? 0 : 1; if (!(wp + wq)) continue; const e = (l - SEG) / l / (wp + wq); p.x += x * e * wp; p.y += y * e * wp; p.z += z * e * wp; q.x -= x * e * wq; q.y -= y * e * wq; q.z -= z * e * wq; } }
      for (let i = 0; i < N; i++) { const q = n[i]; if (!i && this.cut !== 0) continue; if (q.y < TOP) this.out(q, clear(this, q.y, 0)); if (q.y < .03) { q.y = .03; q.py = .03; q.px += (q.x - q.px) * .4; q.pz += (q.z - q.pz) * .4; } move = Math.max(move, Math.abs(q.x - q.px) + Math.abs(q.y - q.py) + Math.abs(q.z - q.pz)); }
    }
    this.rest = move < .0006 ? (this.rest || 0) + 1 : 0; void S;
  }
  // Fire at the sill, or flames out of a window it hangs past
  scorch() {
    if (this.cut >= 0) return; const S = this.S, T = S.tower, q = this.q, X = this.X, at = (k, i) => T.cell(X ? q.c : q.wall.at - this.o * i, k * F + .3, X ? q.wall.at - this.o * i : q.c), hot = (z, c) => clamp(((c < 0 ? 0 : T.b[c]) - .2) * 1.6, 0, 1) + (z && z.T > 450 ? clamp((z.T - 450) / 200, 0, .8) : 0);
    this.burn += DT * Math.min(1, hot(this.z, at(this.k, .6))) / LIFE; if (this.burn >= 1) return this.part(0); if (this.kids === undefined || S.n0 % 30 === 0) this.kids = T.ports.filter(p => p.kind === 'window' && p.open && p.k < this.k && p.wall.at === q.wall.at && p.wall.along === q.wall.along && Math.abs(p.c - q.c) < p.w / 2 + .15);
    for (const p of this.kids) { const z = p.za || p.zb, v = z.T > 380 ? hot(z, at(p.k, .6)) : 0; if (v > .2) { this.low += DT * Math.min(1, v) / LIFE / 1.6; if (this.low >= 1) return this.part(clamp(Math.round((this.top.y - (p.k * F + 2.3)) / SEG), 1, N - 2)); } }
  }
  part(i) { this.cut = i; this.rest = 0; const d = this.by, S = this.S; S.emit('snap', i ? this.n[i] : this.top, 1); if (d && this.s >= i * SEG - .3) S.offRope(d, true); }
}
Object.assign(FireSim.prototype, {
  ropeStep() { for (const r of this.ropes) { r.scorch(); r.step(); } },
  ropeAsk(d, add, foot) {
    const o = d.own, T = this.tower, p = d.f.hip; if (o.load || o.drag || !this.inHouse(d)) return; const k = T.storey(p.y - .5); if (!k) return;
    for (const q of T.ports) { if (q.kind !== 'window' || !q.open || q.k !== k || Math.hypot(q.x - p.x, q.z - p.z) > 1.8) continue; const r = this.ropes.find(r => r.q === q && r.cut < 0), w = { x: q.x, y: foot, z: q.z, port: q }, at = { x: q.x, y: q.k * F + q.y0 + .15, z: q.z };
      if (r) { if (r.by) add('inuse', w, 1.6, () => {}, .2, 'Rope in use', at); else add('slide', w, 1.6, () => this.mount(d, r), -.2, 'Slide down', at); } else if (o.rope) add('hook', w, 1.6, () => { o.rope = 0; o.busy = .9; this.ropes.push(new Rope(q, this)); this.emit('hook', q.k * F ? { x: q.x, y: at.y, z: q.z } : at, 1); }, .3, 'Hook rope', at); }
  },
  // Over the sill, and down
  mount(d, r) { const o = d.own; if (r.by || r.cut >= 0) return; if (o) { this.letGo(d); this.unhand(d); o.mode = 'vault'; o.vault = { slide: true }; } d.down = 0; d.slide = r; d.g = null; d.fast = 0; r.by = d; r.used = true; r.t = 0; r.s = 1.05; r.v = 0; r.rest = 0; r.from = d.f.hip.clone(); r.hv.set(0, 0, 0); this.emit('climb', d.f.c, .6); },
  sliding(d) {
    const r = d.slide, f = d.f, dt = DT, X = r.X, o = r.o, H = r.hip, inw = b.set(X ? 0 : -o, 0, X ? -o : 0).clone();
    if (r.t < 1) { r.t = Math.min(1, r.t + dt / 1.6); const e = r.t * r.t * (3 - 2 * r.t), off = clear(r, r.top.y, .24); a.set(r.top.x, r.top.y - .58, r.top.z); r.out(a, off); const arc = r.top.y + .5; H.lerpVectors(r.from, a, e); const u = Math.sin(Math.PI * r.t); H.y += (arc - Math.max(r.from.y, a.y)) * u; if (r.t >= 1) r.s = Math.max(.3, a.copy(H).setY(H.y + .42).distanceTo(r.top)); }
    else { // held off the wall by the feet, swinging on the line it hangs from
      const hv = r.hv, low = H.y - d.tall; r.v += (clamp(low * 1.6, .35, PACE) - r.v) * .06; r.s += r.v * dt; hv.y -= G * dt; hv.multiplyScalar(1 - .5 * dt); H.addScaledVector(hv, dt); a.copy(H); a.y += .42; a.sub(r.top); const l = a.length(); if (l > r.s) { a.multiplyScalar(1 / l); const pull = l - r.s; H.addScaledVector(a, -pull); const v = hv.dot(a) - r.v; if (v > 0) hv.addScaledVector(a, -v); } const y0 = X ? H.z : H.x; if (r.out(H, clear(r, H.y, .24)) > 0) { const w = X ? hv.z : hv.x, k = Math.max(w * o, .75) * o; if (X) hv.z = k; else hv.x = k; if (Math.abs(y0) && this.t - (r.kick || 0) > .4) { r.kick = this.t; this.emit('scuff', d.f.c, .5); } }
      if (r.cut > 0 && r.s >= r.cut * SEG - .3) return this.offRope(d, true); if (r.s >= LEN - .4) return this.offRope(d, false); const g = this.tower.floor(H.x, H.y - d.tall + .3, H.z); if (H.y - d.tall <= g + .03) { H.y = g + d.tall; return this.offRope(d, false); } }
    const k = 11; for (const q of d.all) { q.ay += G; q.ax += ((H.x - f.hip.x) * k - f.v.x + r.hv.x) * 22; q.ay += ((H.y - f.hip.y) * k - f.v.y + (r.t < 1 ? 0 : r.hv.y)) * 22; q.az += ((H.z - f.hip.z) * k - f.v.z + r.hv.z) * 22; }
    const lean = r.t < 1 ? .2 * r.t : .34; d.orient(a.copy(UP).addScaledVector(inw, -lean).normalize(), inw, 55, 13); if (d.dog) return; d.hands(1, .05, .62, .3, 1); d.hands(-1, -.03, .3, .3, 1); const st = Math.sin(r.s * 4.2); d.feet(-1, -.12, -.52 + .09 * st, .42, .9); d.feet(1, .12, -.52 - .09 * st, .42, .9);
  },
  // Down, or off it
  offRope(d, fall) {
    const r = d.slide, o = d.own; d.slide = null; r.by = null; r.rest = 0; r.t = 0; d.step = null; d.g0 = d.g = null; d.fast = 0; d.wv && d.wv.set(0, 0, 0); if (o) { o.mode = 'on'; o.vault = null; } if (!fall) { for (const q of d.all) { q.vx *= .3; q.vz *= .3; q.vy = Math.max(q.vy, -1); } this.emit('down', d.f.c, .4); return; } if (o) this.emit('knock', d.f.c, .6); else if (d.f.hip.y > 4) d.fell = d.f.hip.y; else d.life -= .3; d.down = Math.max(d.down || 0, 1);
  },
  // People who can walk go down it too, when they have been told to go or have lost whoever they were following down it. Not at the back, where there is no way round to the street from
  byRope(d) {
    if (d.dog || d.guide && d.guide.own.mode === 'on' && !d.sent) return false; const T = this.tower, h = d.f.hip, k = T.storey(h.y - .5); let r = null; for (const e of this.ropes) if (e.cut < 0 && e.k === k && e.q.wall.at !== Z0 && (d.sent || e.used) && e.z === T.zoneAt(h.x, h.y, h.z) && T.b[Math.max(0, T.cell(e.hook.x, k * F + .3, e.hook.z - (e.X ? e.o * .6 : 0)))] < .1) r = e; if (!r) return false;
    const x = r.top.x - (r.X ? 0 : r.o * .75) - h.x, z = r.top.z - (r.X ? r.o * .75 : 0) - h.z, l = Math.hypot(x, z), q = this.people.filter(m => m !== d && m.g && this.able(m) && m.f.hip.distanceTo(r.top) < h.distanceTo(r.top) - .05).length; if (l < .45 && !r.by) { this.mount(d, r); return true; } const near = r.by || q ? .9 + q * .7 : .1, v = l > near ? 2 : 0; if (d.ropeT === undefined) d.ropeT = 0; if (v && (d.pace || 0) < .3 && ++d.ropeT > 240) { if (d.ropeT > 900) d.ropeT = 0; return false; } this.walk(d, x / l * v, z / l * v, V(x / (l || 1), 0, z / (l || 1))); this.legs(d, this.t, 0); return true;
  }
});
Object.assign(Fire, { Rope, ROPE: { LEN, SEG, N } });
})();
