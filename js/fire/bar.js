// The truck's compartments, the crowbar, and the lift. Everyone has a compartment of their own on the truck, with an axe and a crowbar in it, and carries one of the two.
// An axe cuts. A crowbar parts things: it springs a locked door at the lock without cutting it, levers the landing doors of the lift apart, and gets a beam up sooner.
// No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V, UP, G } = _, { Tower, FireSim, F, FLOORS, LIFT } = Fire;
const BAY = i => V(-1.75 + i * .9, 0, 11.75), PRY = { door: 1.15, lift: .95 }, GAP = .34, REACH = 1.35; // where to stand at compartment i, how long one heave takes, and how far it parts the lift's doors
Object.assign(FireSim.prototype, {
  // ---------- Compartments ----------
  stock() { this.bays = [0, 1, 2, 3].map(() => ({ axe: 1, bar: 1, k: 0, near: false })); this.crew.forEach((d, i) => this.draw(d, i, 'axe')); },
  draw(d, i, kind) { const o = d.own, b = this.bays[i % 4]; if (o.has) b[o.has] = 1; o.has = kind; b[kind] = 0; if (o.tool !== 'tic') o.tool = kind; }, // one on its hook, the other in the hand: never both
  // A shutter rolls up for whoever it belongs to, and down again behind them
  shutters() { for (let i = 0; i < 4; i++) { const b = this.bays[i], d = this.crew[i], q = BAY(i), near = !!d && d.own.mode === 'on' && d.f.hip.z > 8 && Math.hypot(d.f.hip.x - q.x, d.f.hip.z - q.z) < (b.near ? 3.2 : 2.6); if (near !== b.near) { b.near = near; this.emit('shutter', q, near ? 1 : .8); } b.k = clamp(b.k + (near ? DT * 1.6 : -DT * .8), 0, 1); } },
  bayAsk(d, add) { const i = this.crew.indexOf(d), o = d.own, b = this.bays[i]; if (!b || o.load || o.drag || o.hose) return; const q = BAY(i), k = o.has === 'bar' ? 'axe' : 'bar'; add('bay', q, REACH, () => { if (b.k < .6) return; this.draw(d, i, k); o.tool = k; o.busy = .55; this.emit('stow', q); }, 0, k === 'bar' ? 'Take crowbar' : 'Take axe', { x: q.x, y: 1.55, z: 12.3 }); },
  // ---------- The crowbar ----------
  // What it could be set to from here: the doors of the lift, or a door that is locked
  pryable(d) {
    const T = this.tower, o = d.own, c = d.f.hip, k = T.storey(c.y - .5), lx = -Math.sin(o.yaw), lz = -Math.cos(o.yaw); { const e = d.human && this.sighted(d), q = e && e.p; if (q && q.kind === 'door' && q.locked && T.shut(q) && Math.hypot(q.x - c.x, q.z - c.z) < 1.7) return q; } /* the one they are looking at comes first */ let b = null, bn = 1.55; for (const q of T.ports) { if (q.k !== k || !(q.kind === 'lift' ? T.shut(q) : q.kind === 'door' && q.locked && T.shut(q) && !q.front && !q.burnt)) continue; const X = q.wall.along === 'x', far = Math.abs(X ? c.z - q.wall.at : c.x - q.wall.at), off = Math.abs((X ? c.x : c.z) - q.c); if (far > 1.35 || off > q.w / 2 + .35) continue; const x = q.x - c.x, z = q.z - c.z, n = Math.hypot(x, z); if ((X ? lz * Math.sign(q.wall.at - c.z) : lx * Math.sign(q.wall.at - c.x)) < .45 || n >= bn) continue; bn = n; b = q; } return b;
  },
  // Set it in the gap, get both hands to it and throw your weight on it
  heft(d, q) { const o = d.own; if (o.pry || o.swing > 0 || o.busy) return; const dur = q.kind === 'lift' ? PRY.lift : PRY.door; o.pry = { q, t: 0, dur }; o.busy = dur; this.emit(q.kind === 'lift' ? 'prise' : 'lever', this.edge(q, d), q.gap || 0); },
  // The point the claw bites at: the lock side of a door, or where the two leaves of the lift meet
  edge(q, d) { const X = q.wall.along === 'x', u = q.kind === 'lift' ? 0 : q.w / 2 - .06, s = Math.sign(X ? d.f.c.z - q.wall.at : d.f.c.x - q.wall.at) || 1; return X ? { x: q.c + u, y: q.k * F + (q.kind === 'lift' ? 1.34 : 1.12), z: q.wall.at + s * .12, s, X } : { x: q.wall.at + s * .12, y: q.k * F + 1.12, z: q.c - u, s, X }; },
  prying(d) {
    const o = d.own, p = o.pry; if (!p) return; const q = p.q, T = this.tower; if (!T.shut(q) || o.mode !== 'on' || o.has !== 'bar' || d.down > 0) { o.pry = null; return; } p.t += DT; o.last = this.t; if (p.t < p.dur) return; o.pry = null; const at = this.edge(q, d);
    if (q.kind === 'lift') return this.part(q); q.locked = q.tried = false; q.forced = 1; this.emit('forced', at); this.door(q, d);
  },
  // ---------- The lift ----------
  part(q, now) { // its landing doors come apart a little at every heave, and stay where they are put
    const T = this.tower, at = { x: q.x, y: q.k * F + 1, z: q.z }; q.gap = now ? 1 : Math.min(1, q.gap + GAP); if (q.gap < 1) { T.touch(q.k); return; } q.open = 1; T.remap(q.k); this.emit('parted', at);
    for (const m of this.people) if (m.shut === q) { m.shut = null; m.car = true; this.emit('found', m.f.c, 1); }
  },
  // Who can be reached in the car through these doors
  within(q) { return q.open ? this.people.filter(m => !m.hop && m.state === 'in' && (m.car ? q.k === this.tower.car.k : this.inShaft(m) && Math.abs(this.sole(m) - q.k * F) < 2.1)) : []; },
  // ---------- Down the shaft ----------
  inShaft(d) { const h = d.f.hip; return !d.by && !d.shut && h.y < Fire.TOP && this.tower.inWell(h.x, h.z); },
  sole(d) { const h = d.f.hip; return this.tower.floor(h.x, h.y - .1, h.z); }, // what is under them in there: the pit, or the roof of the car
  // To the bottom, or a long way on to the car, is the end of anybody. Less than that only hurts, and the doors are in reach. Nobody is left alive in there where nobody can get to them.
  plunge(d) {
    const o = d.own, h = d.f.hip; if (d.car || d.hop || d.shut || o && o.mode !== 'on' && o.mode !== 'down' || !this.tower.inWell(h.x, h.z) || h.y > Fire.TOP) { d.wellTop = null; return false; }
    d.wellTop = Math.max(d.wellTop ?? h.y, h.y); if (d.by) return false; const f = this.sole(d), low = h.y - f < 1.2; if (!d.g && !low) return false; const drop = d.wellTop - h.y; d.wellTop = h.y;
    if (drop > (f < .5 ? 2 : 5)) return this.smash1(d); if (o && o.mode === 'down' && !this.tower.ports.some(q => q.kind === 'lift' && q.open && Math.abs(q.k * F - f) < 1.1)) return this.smash1(d, true); return false;
  },
  smash1(d, still) { if (!still) { this.emit('fell', d.f.c, 1); this.emit('thud', d.f.c, 1); } d.fast = 0; if (d.own) this.kill(d); else { d.life = 0; d.state = 'lost'; d.gone = this.t; this.emit('lost', d.f.c); } return true; },
  // Handed down to the landing, or hauled up on to it
  handOut(m, d, q) { const T = this.tower, own = !!m.car || !q, c = own ? T.car : { k: q.k, y: this.sole(m), way: Math.sign(Math.round((this.sole(m) - q.k * F) * 2)) }, y = c.k * F, x = clamp(m.f.hip.x, -.3, .3), side = this.people.indexOf(m) % 2 ? 1 : -1; m.car = false; m.plight = 'walk'; m.zone = T.halls[c.k]; const step = !c.way; m.hop = { t: 0, dur: step ? 1 : 1.5, from: m.f.hip.clone(), mid: V(x * .5, Math.max(c.y, y) + m.tall * (c.way ? .62 : 1) + .1, LIFT.front + .1), to: V(side * .85, y + (this.limp(m) ? .4 : m.tall), -.3) }; if (d) { d.own.busy = m.hop.dur; d.own.help = m; } this.emit('lift', m.f.c); },
  // The body follows where the hands take it: out through the opening, bent low, and on to the landing
  hopping(m) {
    const h = m.hop, f = m.f; h.t = Math.min(1, h.t + DT / h.dur); const u = h.t * h.t * (3 - 2 * h.t), a = 1 - u, p = V().copy(h.from).multiplyScalar(a * a).addScaledVector(h.mid, 2 * u * a).addScaledVector(h.to, u * u), k = 11; for (const q of m.all) { q.ay += G; q.ax += ((p.x - f.hip.x) * k - f.v.x) * 22; q.ay += ((p.y - f.hip.y) * k - f.v.y) * 22; q.az += ((p.z - f.hip.z) * k - f.v.z) * 22; }
    const w = V(h.to.x - h.from.x, 0, h.to.z - h.from.z); if (w.lengthSq() < .01) w.set(0, 0, 1); w.normalize(); m.orient(V(0, 1, .9 * Math.sin(Math.PI * h.t)).normalize(), w, 50, 12); if (!this.limp(m)) { m.hands(-1, -.2, .5, .42, .8); m.hands(1, .2, .5, .42, .8); m.feet(-1, -.12, -.5 - .16 * Math.cos(h.t * 6), .2, .8); m.feet(1, .12, -.5 + .16 * Math.cos(h.t * 6), .16, .8); } if (h.t >= 1 && (f.hip.distanceTo(h.to) < .35 || (h.late = (h.late || 0) + DT) > 1)) { m.hop = null; m.step = null; m.g0 = m.g = null; m.wv && m.wv.set(0, 0, 0); m.home = h.home || V(h.to.x, this.tower.storey(h.to.y) * F, h.to.z); }
  },
  liftAsk(d, add, foot) {
    const T = this.tower, o = d.own, p = d.f.hip; if (T.inWell(p.x, p.z)) { // down the shaft, on the roof of the car, or in it: the doors have a catch on this side
      let k = clamp(Math.round((foot + .35) / F), 0, FLOORS - 1); if (T.inCar({ x: p.x, y: foot + .1, z: p.z })) k = T.car.k; const q = T.ports.find(q => q.kind === 'lift' && q.k === k), at = { x: q.x, y: foot + 1.2, z: q.z }; if (Math.abs(k * F - foot) > 2.1) return; if (T.shut(q)) add('release', { x: q.x, y: foot, z: q.z }, 2.6, () => { o.busy = .9; this.part(q, true); }, -2, 'Open doors', at); else add('climb', { x: q.x, y: foot, z: q.z }, 2.6, () => this.vault(d, () => V(q.x, k * F + d.std, -.75), 1.2, Math.max(foot, k * F) + d.std + .15), -2, 'Climb out here', at); return; }
    for (const q of T.ports) { if (q.kind !== 'lift' || Math.abs(q.k * F - foot) > 1 || p.z < q.z) continue; const at = { x: q.x, y: q.k * F + 1.15, z: q.z }, w = { x: q.x, y: foot, z: q.z + .1 };
      if (T.shut(q)) add('lift', w, 1.55, () => { if (o.has === 'bar' && !o.load && !o.hose) { o.tool = 'bar'; this.heft(d, q); } else if (this.t - (q.triedT ?? -9) > .7) { q.triedT = this.t; this.emit('locked', at); } }, .1, o.has === 'bar' && !o.load && !o.hose ? 'Force doors' : 'Stuck', at);
      else if (!o.load && !o.hose) { const m = this.within(q)[0]; if (m) add('out', { ...w, who: m }, 1.7, () => this.handOut(m, d, q), -1, (m.car ? T.car.y : this.sole(m)) < q.k * F - .3 ? 'Help up' : (m.car ? T.car.y : this.sole(m)) > q.k * F + .3 ? 'Help down' : 'Help out', { x: m.f.c.x, y: Math.max(q.k * F + .5, m.f.c.y), z: q.z }); } }
  }
});
Object.assign(Fire, { BAY, PRY }); void Tower; void UP;
})();
