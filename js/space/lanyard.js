// Outside, two short lanyards at the waist are all that keeps anybody on the station, and whoever wears them works them. X puts a free hook on the rail in their hand; with both on, X takes off the one further back. A hook slides along its own rail and stops where the rail ends, so they go rail by rail: one on ahead, the other off behind.
// Held down, X takes off a hook even if it is the last. With neither on, and nothing in hand, nothing brings them back but somebody who comes after them, on the long line from the reel by the outer door.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { Move, SIDES, near, OUT, LOCK, DZ, SILL } = Space, a1 = V(), a2 = V(), b1 = V();
// How long a lanyard is, from the chest, and how far a hand can go to hook one on. HOLD: how long X is held to take off the last one. BRAKE: how hard a lanyard stops them (m/s2)
const LAN = 1.45, ARMS = 1.25, HOLD = .5, BRAKE = 2.2;
const hook = () => ({ r: null, p: V(), cut: false, t: 0 });
Object.assign(Move, {
  hooks(d) { return d.hooks || (d.hooks = [hook(), hook()]); },
  hooked(d) { let n = 0; if (d.hooks) for (const h of d.hooks) if (h.r) n++; return n; },
  // The nearest point to c of a rail and of whatever it runs on into (a hoop is one bent rail)
  slide(r, c, o) { let b = r, bn = near(this.st.on(r, c, o), c); for (let k = 0; k < 6; k++) { let to = null; for (const q of b.runs || []) { const l = near(this.st.on(q, c, a2), c); if (l < bn - 1e-4) { bn = l; to = q; } } if (!to) break; b = to; } this.st.on(b, c, o); return b; },
  // Is there a way out to the rails from here? Outside, or at the open outer door
  atEdge(d) { return d.z.room === OUT || d.z.room === LOCK && this.st.hatches[1].k > .9; },
  // Where a free hook would go: the rail in hand first, or else the nearest within reach that the other hook is not already on
  railFor(d) {
    const z = d.z, c = z.c; if (!this.atEdge(d)) return null; const H = this.hooks(d), on = H.find(h => h.r), same = r => on && (on.r === r || (r.runs || []).includes(on.r)); let b = null, bn = ARMS; for (const s of SIDES) { const r = z.rl && z.at[s] && z.sw !== s && z.rl[s]; if (r && r.m === OUT && !same(r)) { const p = this.st.on(r, z.at[s], V()); return { r, p }; } }
    for (const r of this.st.outer || []) { const x = r.c.x - c.x, y = r.c.y - c.y, w = r.c.z - c.z, f = r.l / 2 + ARMS; if (x * x + y * y + w * w > f * f) continue; const p = this.st.on(r, c, a1), n = near(p, c) + (same(r) ? .5 : 0) - ((p.x - c.x) * z.look.x + (p.y - c.y) * z.look.y + (p.z - c.z) * z.look.z) * .12; if (n < bn && (this.sees3(c, p, r) || this.sees3(this.shoulder(z, 'L', d.S, a2), p, r) || this.sees3(this.shoulder(z, 'R', d.S, a2), p, r))) { /* it is an arm that hooks on: what either shoulder has a clear line to will do */ bn = n; b = b || { r: null, p: V() }; b.r = r; b.p.copy(p); } } return b;
  },
  sees3(c, p, r) { const n = r.n; return (c.x - p.x) * n.x + (c.y - p.y) * n.y + (c.z - p.z) * n.z > (r.kind === 'rim' ? -1.1 : -.35); }, // not through the hull
  hookUp(d, q) { const h = this.hooks(d).find(h => !h.r && !h.cut); if (!h || !q) return false; h.r = q.r; h.p.copy(q.p); h.t = this.t; this.emit('clip', q.p, .8, { m: OUT, solid: 1 }); return true; },
  // The one further back
  back(d) { let b = null, bn = -1; for (const h of this.hooks(d)) if (h.r) { const l = near(h.p, d.z.c); if (l > bn + .02 || b && Math.abs(l - bn) <= .02 && h.t < b.t) { bn = l; b = h; } } return b; },
  unhook(d) { const h = this.back(d); if (!h) return false; h.r = null; this.emit('unclip', h.p, .7, { m: OUT, solid: 1 }); return true; },
  // Whoever they have hold of, if that one is still hooked on: a rescuer sees to those hooks first
  theirs(d) { for (const m of this.crew) if (m !== d && this.limp(m) && m.z.by === d && this.hooked(m)) return m; return null; },
  // What a press of X would do now: { label, at }
  clipDoes(d) { const m = this.theirs(d); if (m) return { off: m, at: this.back(m).p }; const n = this.hooked(d); if (d.z.room !== OUT && n) return { off: d, at: this.back(d).p }; const free = this.hooks(d).some(h => !h.r && !h.cut), q = free ? this.railFor(d) : null; if (q) return { on: q, at: q.p }; return n > 1 ? { off: d, at: this.back(d).p } : null; },
  clipper(d, i) {
    if (i.clip) { const t = d.clipT = (d.clipT || 0) + DT; if (t > HOLD && !d.clipped) { d.clipped = true; if (this.hooked(d)) this.unhook(d); } return; } if (d.clipT > 0 && !d.clipped) { const w = this.clipDoes(d); if (!w) this.emit('dull', d.z.c, .3, { m: d.z.room }); else if (w.on) this.hookUp(d, w.on); else this.unhook(w.off); } d.clipT = 0; d.clipped = false;
  },
  // Every step: hooks run along their rails after whoever wears them, and at the end of its rail a lanyard is a lanyard
  tethers() {
    for (const d of this.crew) {
      if (!d.hooks) continue; const z = d.z, c = z.c; if (d.gone || d.own.mode === 'dead' || z.afloat) { for (const h of d.hooks) h.r = null; continue; } if (z.room !== OUT && this.st.press(z.room) > .6) for (const h of d.hooks) h.cut = false; /* a fresh one off the wall, back inside */
      for (const h of d.hooks) { if (!h.r) continue; if (h.r.gone) { h.r = null; continue; } h.r = this.slide(h.r, c, b1); { const x = b1.x - h.p.x, y = b1.y - h.p.y, w = b1.z - h.p.z, l = Math.hypot(x, y, w), m = Math.min(l, 3 * DT); if (l > 1e-5) { h.p.x += x * m / l; h.p.y += y * m / l; h.p.z += w * m / l; } } this.leash(d, h.p, LAN); } }
  },
  // Stops somebody at the end of a line of length l made fast at p: brakes over the last of it, and never lets them past
  leash(d, p, L, hard = BRAKE) { const z = d.z, x = z.c.x - p.x, y = z.c.y - p.y, w = z.c.z - p.z, l = Math.hypot(x, y, w); if (l < L - .4) return false; const X = x / l, Y = y / l, W = w / l, v = z.v.x * X + z.v.y * Y + z.v.z * W, most = l < L ? Math.sqrt(2 * hard * (L - l)) : -Math.min(.25, (l - L) * 3); if (v > most) { const k = Math.min(v - most, 3.4 * DT); z.v.x -= X * k; z.v.y -= Y * k; z.v.z -= W * k; if (l > L - .05 && this.t > (d.tautT || 0)) { d.tautT = this.t + 1.2; this.emit('strain', p, .5, { m: OUT, solid: 1 }); } } if (l > L + .08) { const k = Math.min(l - L - .08, .02); z.c.x -= X * k; z.c.y -= Y * k; z.c.z -= W * k; } return l > L - .12; },
  // Hand over hand along their own lanyard, back to where it is made fast
  haulIn(d, i) { const z = d.z; if (!i.reel || z.held || z.by || !this.hooked(d)) return; const h = this.back(d), u = b1.copy(h.p).sub(z.c), l = u.length(); if (l < .75) return; z.haul = this.t; (z.haulP || (z.haulP = V())).copy(h.p); u.divideScalar(l); const v = z.v.dot(u); if (v < .55) z.v.addScaledVector(u, Math.min(.55 - v, 1.2 * DT)); },
  // With nothing in hand and no hook on, out there
  adriftOut(d) { const z = d.z; return z.room === OUT && !z.held && !z.task && !z.by && !this.hooked(d) && !(d.line && d.line.on) && z.gap > 1.35 && this.t - z.pushT > 1; },

  // ---------- The long line ----------
  // One of them, on a reel by the outer door. Whoever takes the end of it can go as far as it reaches, be wound in by others or wind themselves
  takeLine(d) { if (d.line || this.lines.some(l => l.reel && l.on)) return; const L = d.line = new Space.Line(this, d); L.reel = true; this.lines.push(L); this.pts = null; this.emit('clip', this.st.anchors[0].p, 1, { m: OUT, solid: 1 }); },
  lineFree() { return !this.lines.some(l => l.reel && l.on); },
  // Something runs through the outer door: a lanyard or the long line of somebody who is inside
  threaded() { return this.crew.some(d => !d.gone && d.z.room === LOCK && (this.hooked(d) || d.line && d.line.on)) || this.crew.some(d => !d.gone && d.z.room >= 0 && d.z.room !== LOCK && d.line && d.line.on); }
});
void clamp; void DZ; void SILL;
Object.assign(Space, { LAN, HOLD });
})();
