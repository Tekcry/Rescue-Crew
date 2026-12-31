// People who can walk, and have been told that the way is clear. They run the real way out by themselves: through the flat, along the corridor, down the stairs and into the street.
// They go by what they can see. Flames, smoke down to the height of their heads or a hole in the way stops them: they back off to where it was last good, crouch and call,
// and look again a little later, or go on under a firefighter's arm. They keep a gap to whoever is in front, and nobody runs through fire.
// No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V, stick } = _, { FireSim, F, PER, Z1 } = Fire, OUT = { x: -.5, y: 0, z: 9.5 }, HEAD = 1.5, LOOK = 7; void stick;
Object.assign(FireSim.prototype, {
  // On their feet, awake and with nothing holding them
  able(m) { return m.state === 'in' && !m.own && !m.heavy && !m.by && !m.towed && !m.trap && !m.asleep && !m.shut && !m.car && !m.hop && !m.slide && !m.perchAt && !m.fell && !this.limp(m) && !!m.g; },
  hears(d, m) { const p = d.f.c, q = m.f.c, n = p.distanceTo(q); return n < 5.5 && Math.abs(p.y - q.y) < 1.4 && (n < 1.6 || this.tower.sees(p, q)); },
  sendAsk(d, add, foot) { if (d.own.load) return; for (const m of this.people) if (!m.sent && this.able(m) && this.hears(d, m)) add('send', { x: m.f.c.x, y: foot, z: m.f.c.z, who: m }, 2.7, () => this.send(d), .35, "Go, it's clear", { x: m.f.c.x, y: m.f.c.y + .28, z: m.f.c.z }); },
  // Everyone within earshot who can walk
  send(d) { let n = 0; for (const m of this.people) if (!m.sent && this.able(m) && (this.hears(d, m))) { m.sent = { back: false, wait: 0, look: n * 5, tries: 0, safe: [m.f.hip.clone()] }; m.guide = null; m.way = null; m.fear = new Map(); n++; } if (n) this.emit('send', d.f.c); return n; },
  // How far anybody can see here, in metres, with their eyes at this height
  sight(p) { return this.tower.sight(p); },
  // Would they go through there? 0 yes, 1 smoke they could be led through, 2 not at all
  dread(c) { const T = this.tower, z = T.zones[T.zi[c]]; if (T.b[c] > .07 || T.holes[c] && c >= PER || z.T > 230) return 2; const r = c % PER, i = r % Fire.NX, j = r / Fire.NX | 0; for (const [d, ok] of [[-1, i > 0], [1, i < Fire.NX - 1], [-Fire.NX, j > 0], [Fire.NX, j < Fire.NZ - 1]]) if (ok && T.b[c + d] > .3 && T.zi[c + d] === T.zi[c]) return 2; return z.S > .5 && T.layer(z) < HEAD ? 1 : 0; },
  runOut(d) {
    const T = this.tower, f = d.f, h = f.hip, feet = h.y - d.tall + .1, s = d.sent, stairs = h.x < -8 && h.z < -1.5; let led = null; for (const m of this.crew) if (m.own.mode === 'on' && m.f.c.distanceTo(f.c) < 2.6 && !m.own.load) led = m;
    if (!this.inHouse(d)) { d.way = null; d.tall = d.std; this.walk(d, 0, 2.6, V(0, 0, 1)); this.legs(d, this.t, 0); return true; }
    const eye = V(f.c.x, h.y - d.tall + HEAD, f.c.z), murk = T.smokeAt(eye); d.tall += (d.std * (1 - .34 * clamp((s.wait > 0 ? .6 : 0) + murk * 1.5, 0, 1)) - d.tall) * .1;
    if (s.at && Math.hypot(h.x - s.at.x, h.y - s.at.y, h.z - s.at.z) < .6) { if ((s.still += DT) > 7) { s.still = 0; s.tries++; s.back = false; s.wait = 0; d.way = null; } } else { s.at = h.clone(); s.still = 0; } // getting nowhere: somebody has to fetch them
    // what lies ahead, as far as they can see it
    if (--s.look <= 0) { s.look = 12; let bad = 0; const here = T.cell(h.x, feet + .2, h.z), now = here < 0 ? 0 : this.dread(here); if (d.way && !s.back) { let n = 0, x = h.x, z = h.z; const far = Math.min(LOOK, T.sight(eye) * 1.6 + 1); for (const w of d.way) { if (w.c >= T.b.length) break; n += Math.hypot(w.x - x, w.z - z); x = w.x; z = w.z; if (n > far) break; if (n > 1.6 && !w.stair && !T.sees(eye, { x: w.x, y: w.y + .5, z: w.z }) && !T.sees(eye, { x: w.x, y: w.y + 1.6, z: w.z })) break; const v = this.dread(w.c); if (v > bad && !(v === 1 && led)) { bad = v; if (v === 2) { d.fear.set(w.c, this.t + 9); break; } } } }
      if (bad || !s.back && this.people.some(m => m !== d && m.sent && m.sent.back && m.f.c.distanceTo(f.c) < 1.5 && this.ahead(d, m))) { s.back = true; s.wait = 4 + (s.tries++ % 3); d.way = null; this.emit('cough', f.c, d.life); }
      else if (!s.back && !now && here >= 0 && !stairs && h.distanceTo(s.safe[s.safe.length - 1]) > 2.2) { s.safe.push(h.clone()); if (s.safe.length > 9) s.safe.shift(); } }
    if (s.back) { // to where it was last good; and if the fire comes there too, to the place before that
      let q = s.safe[s.safe.length - 1]; const c = T.cell(q.x, q.y - d.std + .3, q.z); if (s.safe.length > 1 && (c < 0 || this.dread(c) === 2)) { s.safe.pop(); q = s.safe[s.safe.length - 1]; d.way = null; }
      if (led && s.wait < 3.4 && this.dread(Math.max(0, T.cell(h.x, feet + .2, h.z))) < 2) { s.back = false; d.way = null; s.wait = 0; }
      else if (h.distanceTo(q) > .7 && this.toward(d, { x: q.x, y: T.storey(q.y - .5) * F, z: q.z }, 2.6)) return true;
      else { d.way = null; s.wait -= DT; this.hold(d); if ((d.call = (d.call || 1) - DT) < 0) { d.call = 3 + d.seed % 2; this.emit(d.dog ? 'bark' : 'cough', f.c, d.life); } if (s.wait <= 0) s.back = false; return true; }
    }
    if (!this.toward(d, OUT, murk > .3 ? 1.8 : 3.2)) { s.back = true; s.wait = 4; s.tries++; } return true;
  },
  // Is m in front of d on the way they are both going?
  ahead(d, m) { const w = d.way && d.way[0], x = m.f.c.x - d.f.c.x, z = m.f.c.z - d.f.c.z; if (!w) return false; const u = w.x - d.f.hip.x, v = w.z - d.f.hip.z, n = Math.hypot(u, v) * Math.hypot(x, z) || 1; return (x * u + z * v) / n > .35; },
  hold(d) { this.walk(d, 0, 0, V(d.f.fwd.x, 0, d.f.fwd.z).normalize()); this.legs(d, this.t, 0); },
  // Along the real way to a place. False when there is no way they would take
  toward(d, goal, v) {
    const T = this.tower, h = d.f.hip, feet = h.y - d.tall + .1, stairs = h.x < -8 && h.z < -1.5; if (!d.way || !stairs && ((d.wayT -= DT) < 0 || d.ver !== T.version) || d.goalX !== goal.x) { d.wayT = 1.5; d.ver = T.version; d.goalX = goal.x; const w = T.routeFrom({ x: h.x, y: feet, z: h.z }, goal, c => (d.fear && d.fear.get(c) > this.t ? 1e7 : T.b[c] > .25 ? 40 : 0), q => q.kind === 'door' && q.locked && T.shut(q) ? 1e7 : 0); if (w && !stairs) w.shift(); d.way = w; }
    if (!d.way || !d.way.length) return false; let k = 1; for (const m of this.dolls) { if (m === d || m.by || m.state === 'safe' || m.own && m.own.mode !== 'on' || !m.own && !m.sent) continue; const n = Math.hypot(m.f.c.x - d.f.c.x, m.f.c.z - d.f.c.z); if (n > 1.5 || Math.abs(m.f.c.y - d.f.c.y) > 1.3 || !this.ahead(d, m)) continue; if (!d.sent.back) k = Math.min(k, clamp((n - (m.own ? .5 : .95)) / .5, m.own ? .4 : 0, 1)); } // one behind another
    const w = d.way[0], x = w.x - h.x, z = w.z - h.z, l = Math.hypot(x, z) || 1; for (const r of [.55, .95]) { const c = T.cell(h.x + x / l * r, feet + .2, h.z + z / l * r); if (!stairs && c >= 0 && T.b[c] > .07 && T.sees(d.f.c, { x: h.x + x / l * r, y: d.f.c.y, z: h.z + z / l * r })) { if (d.bolt === undefined) d.bolt = this.rnd() < .3; if (d.bolt) break; /* some lose their heads and run straight through it */ d.fear && d.fear.set(c, this.t + 9); d.way = null; if (!d.sent.back) { d.sent.back = true; d.sent.wait = 4; } this.hold(d); return true; } } // flames at their feet
    this.onward(d, v * k); return true;
  }
});
void Z1; void PER;
})();
