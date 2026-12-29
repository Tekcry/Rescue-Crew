// What can go badly wrong on the station by somebody's own hand: air let out of rooms with people in them, and what moving air does with whatever is loose.
// Nothing here warns anybody. A hatch with nothing behind it has frost round its seal and a dark window; air on its way out can be heard and felt. No drawing in here, and nothing but the rescue's own dice.
// Loaded after ai.js. Without this file the station is as careful as it was: every hook in the other files asks whether it is there.
(function () {
const { DT, clamp, _ } = Rescue, { V } = _, { Station, SpaceSim, HUB, LOCK, LAB, HAB, OUT, BOAT } = Space, a1 = V(), ROOMS = [HUB, LOCK, LAB, HAB, BOAT];
const GALE = 45, MOST = 5, LIFT = .5, DOOR = h => h.id === 'inner' || h.id === 'outer';

// ---------- Air let out ----------
// The airlock's doors look after each other only while the station has power. In the dark they are two plain doors: each opens when it is asked to, whatever the other is doing
Object.defineProperty(Station.prototype, 'manual', { get() { return this.dead; } });
Object.assign(Station.prototype, {
  // A hatch held shut by air on one side and next to none on the other. Its valve opens all the same, and everything joined to the full side goes through it
  bleeds(h) { return !DOOR(h) && h.id !== 'port' && h.b >= 0 && !this.free(h) && !this.vents(h); },
  valve(h) { h.bleed = this.bleeds(h); h.vent = true; },
  // Is this room open to space: a hole too big to matter how big, or the outer door
  gaping(m) { if (m < 0) return true; for (const h of this.holes) if (h.open && h.m === m && h.r > .16 && !(h.seam && h.seam.pinned)) return true; return false; },
  // The way air takes out of a room that is losing it: the first hatch, open or with its valve open, on the way to somewhere open to space, or failing that to a room with much less in it
  drain(m) {
    const p = this.p, from = [m], via = [null]; for (let i = 0; i < from.length; i++) { const k = from[i]; if (i && (this.gaping(k) || k >= 0 && p[k] < p[m] - .3)) return via[i]; if (k < 0) continue;
      for (const h of this.hatches) { if (h.k < .1 && !h.vent) continue; const o = h.a === k ? h.b : h.b === k ? h.a : null; if (o === null || from.includes(o)) continue; from.push(o); via.push(i ? via[i] : h); } } return null;
  },
  // How hard the air in each room is on its way out, and where to
  draught() {
    const p = this.p, G = this.gale || (this.gale = ROOMS.map(() => ({ a: 0, r: 0, p: V(), h: null }))), W = this.wasP || (this.wasP = p.slice());
    for (const m of ROOMS) { const g = G[m], rate = Math.max(0, W[m] - p[m]) / DT; W[m] = p[m]; g.r += (rate - g.r) * Math.min(1, DT * 4); g.a = 0; g.h = null; if (g.r < .004 || this.gaping(m)) continue; /* a room with the hole in it has its own wind */
      const h = this.drain(m); if (!h) continue; const way = h.a === m ? 1 : -1; g.h = h; g.a = Math.min(MOST * 2, GALE * g.r); g.p.copy(h.c); g.p[h.ax] += way * (h.k > .5 ? 1.2 : -.35); /* through an open one, up against a shut one */ }
  }
});
{ const wind = Station.prototype.wind; // the pull of a hole, and now of air leaving by a hatch as well
  Station.prototype.wind = function (q, m, o) { wind.call(this, q, m, o); const g = this.gale && m >= 0 && this.gale[m]; if (!g || !g.a) return o; const x = g.p.x - q.x, y = g.p.y - q.y, z = g.p.z - q.z, l2 = x * x + y * y + z * z, l = Math.sqrt(l2) || .01, a = Math.min(MOST, g.a / (l2 + 1)) / l; o.x += x * a; o.y += y * a; o.z += z * a; return o; }; }

Object.assign(SpaceSim.prototype, {
  // Once a step, after the station's own air
  hazard() {
    const S = this.st; S.draught(); for (const b of this.crates) if (!b.moor) { const m = S.at(b.p); if (m >= 0) { S.wind(b.p, m, a1); b.v.addScaledVector(a1, .5 * DT); } } // a loose rack is heavy, and goes all the same
    for (const d of this.people) if (!d.gone && !d.suit && d.state === 'in' && d.z.room >= 0 && !d.z.by && !d.strapped && !d.buckle && !d.z.afloat) { S.wind(d.z.c, d.z.room, a1); if (a1.lengthSq() > LIFT * LIFT) d.blown = this.t + 1.2; } // nobody without a suit on keeps hold of anything in that
    let g = null; for (const q of S.gale) if (q.a > 1 && (!g || q.a > g.a)) g = q; if (g && this.t > (this.rushT || 0)) { this.rushT = this.t + .45; this.emit('rush', g.p, Math.min(1, g.a / 6), { m: g.h.a, solid: 1 }); }
  },
  hazardSum(add) { for (const q of this.st.gale || []) add(q.r); }
});

// ---------- The AI ----------
// It can see whether the airlock's lamps are lit. In the dark it shuts the other door before it opens one, and where it cannot get at the other door it waits for whoever can
if (globalThis.SpaceMate) { const crank = SpaceMate.prototype.crank; SpaceMate.prototype.crank = function (h, want) { const S = this.s.st; if (want && S.manual && DOOR(h)) { const o = S.hatches.find(q => q !== h && DOOR(q)); if (o.k > 0 || o.to) { const m = this.d.z.room; return (m === LOCK || o.sides.includes(m)) && crank.call(this, o, 0) || this.rest(); } } return crank.call(this, h, want); }; }
// Working a door by hand with somebody in tow, it can be pulled off the lever: it lets go and takes hold again, where before it held on to nothing for ever
if (globalThis.SpaceMate) { const use = SpaceMate.prototype.use; SpaceMate.prototype.use = function (ref, room, p, n) { const j = this.d.own.job; if (j && j.ref === ref && j.late > .4 && this.d.z.room === room) { this.offT = this.t + 1.5; } if (this.offT > this.t && this.d.z.room === room && !(j && j.ref === ref && !(j.late > .4))) return { ...this.go(room, V(p.x + n.x * .85, p.y + n.y * .85, p.z + n.z * .85)), L: false, R: false, use: false }; /* hands off the rail, or the arm holds it short of the lever */ return use.call(this, ref, room, p, n); }; }
void clamp; void LAB; void HAB;
})();
