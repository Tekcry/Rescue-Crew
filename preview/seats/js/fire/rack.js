// What the truck carries. Its shutters are up when it gets there, and like hangs with like: axes in a row, crowbars, water cans, hose reels, and the spare ropes over them.
// Anybody takes what they need. It leaves a gap, and goes back in any free place of its kind.
// The water can: nine and a half litres under pressure, some forty seconds of it, for a doorway or a fire that is still small. One hand carries it, and the other works the nozzle.
// No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V, UP, G } = _, { FireSim, F, TANK, REELS } = Fire, up = V(0, 1, 0); void UP;
const row = (n, x, step, y, z) => Array.from({ length: n }, (_, i) => V(x + i * step, y, z)), SLOT = { axe: row(6, -2.04, .1, 1.42, 12.5), bar: row(4, -1.3, .12, 1.5, 12.5), can: row(4, -.72, .2, .88, 12.5), rope: row(4, .25, .32, 1.78, 12.5), reel: REELS }; // where each thing hangs or stands
const BAYS = { axe: [-2.15, -1.4], bar: [-1.4, -.85], can: [-.85, .05], reel: [.05, 1.45], rope: [.05, 1.45] }; // the opening each kind is behind
const CAN = { L: 9.5, flow: .2375, tall: .56, speed: 13 }, REACH = 1.2, FACE = 11.9, NAME = { axe: 'axe', bar: 'crowbar', can: 'water can', rope: 'rope', reel: 'reel' };
Object.assign(FireSim.prototype, {
  stock() {
    this.racks = {}; for (const k of ['axe', 'bar', 'rope']) this.racks[k] = SLOT[k].map(() => 1); this.cans = SLOT.can.map((p, i) => ({ i, p: p.clone(), L: CAN.L, by: null, slot: i, vy: 0, lift: null, psi: 0, yaw: 0 })); this.ropes = []; this.crew.forEach((d, i) => this.draw(d, i, 'axe'));
  },
  // Change the tool on the belt: the old one goes back on a hook, and the new one leaves its hook empty. A new firefighter has no place by the truck yet, and takes the first
  draw(d, i, kind) { const o = d.own; if (o.has === kind) return true; const j = this.pick(kind, d); if (j < 0) return false; if (o.has) this.hang1(o.has, d); this.racks[kind][j] = 0; o.has = kind; if (o.tool !== 'tic') o.tool = kind; return true; },
  near3(k, d, on) { let b = -1, bn = 1e9; const x = d.f.hip.z > 9 && !this.inHouse(d) && Math.abs(d.f.hip.x) < 3 && this.t > 0 ? d.f.hip.x - Math.sin(d.own.yaw) * .3 : -9; this.racks[k].forEach((v, j) => { const n = Math.abs(SLOT[k][j].x - x); if (!!v === on && n < bn) { bn = n; b = j; } }); return b; },
  pick(k, d) { return this.near3(k, d, true); },
  hang1(k, d) { const j = this.near3(k, d, false); if (j < 0) return false; this.racks[k][j] = 1; return true; },
  canAt(j) { return this.cans.find(c => c.slot === j); },
  reelAt(j) { return this.hoses.find(h => h.reel === 'hose' && h.kind === 'dry' && !h.by && h.hung && h.p.distanceTo(REELS[j]) < .2); },
  // What the racks offer from here
  rackAsk(d, add) {
    const o = d.own, p = d.f.hip; if (o.load || o.drag || p.z < 9 || p.z > 13 || Math.abs(p.x) > 4) return; const h = o.hose; if (h && h.src) return;
    const lx = p.x - Math.sin(o.yaw) * .4, best = (k, on) => { if (lx < BAYS[k][0] - .1 || lx > BAYS[k][1] + .1) return -1; let b = -1, bn = REACH + .01; SLOT[k].forEach((q, j) => { const full = k === 'can' ? !!this.canAt(j) : k === 'reel' ? !!this.reelAt(j) : !!this.racks[k][j], n = Math.hypot(q.x - p.x + Math.sin(o.yaw) * .35, FACE - p.z); if (full === on && n < bn) { bn = n; b = j; } }); return b; };
    const ask = (kind, k, on, bias, label, go) => { const j = best(k, on); if (j < 0) return; const q = SLOT[k][j]; add(kind, { x: q.x, y: 0, z: FACE }, REACH, () => { go(j); o.busy = .45; this.emit('stow', q); }, bias, label, { x: q.x, y: k === 'reel' ? 1.16 : k === 'can' ? 1.25 : q.y, z: 12.3 }); };
    if (h) { if (h.kind === 'dry' && h.full) ask('stow', 'reel', false, -.1, 'Put reel back', j => { this.letGo(d); h.p.copy(REELS[j]); h.tip.copy(h.p); h.hung = true; h.yaw = h.drop = 0; }); return; }
    const high = (o.pitch || 0) > .08 ? -.4 : .35; // the ropes hang over the reels: look up at them
    for (const k of ['axe', 'bar']) if (o.has !== k) ask(k, k, true, 0, 'Take ' + NAME[k], () => { this.draw(d, 0, k); o.tool = k; }); else ask('stow', k, false, .3, `Put ${NAME[k]} back`, () => { if (!this.hang1(k, d)) return; o.has = null; if (o.tool !== 'tic') o.tool = null; });
    if (!o.can) ask('can', 'can', true, 0, 'Take water can', j => this.takeCan(d, this.canAt(j))); else ask('stow', 'can', false, -.1, 'Put water can back', j => this.setDown(d, j));
    if (!o.rope) ask('rope', 'rope', true, high, 'Take rope', j => { o.rope = 1; this.racks.rope[j] = 0; }); else ask('stow', 'rope', false, high + .5, 'Put rope back', j => { o.rope = 0; this.racks.rope[j] = 1; });
  },
  // ---------- The water can ----------
  canAsk(d, add) { const o = d.own; if (o.can || o.load || o.drag || o.hose) return; for (const c of this.cans) if (!c.by && c.slot === null) add('can', { x: c.p.x, y: c.p.y, z: c.p.z }, 1.3, () => this.takeCan(d, c), .1, 'Take water can', { x: c.p.x, y: c.p.y + CAN.tall, z: c.p.z }); },
  takeCan(d, c) { const o = d.own; if (!c || c.by) return; if (o.hose || o.rear || o.can) this.letGo(d); o.can = c; c.by = d; c.slot = null; c.lift = null; c.vy = 0; if (o.tool === 'tic') o.tool = o.has; this.emit('take', d.f.c); },
  // Stood on the floor beside them, or back in its place
  setDown(d, j) {
    const o = d.own, c = o.can, f = d.f, T = this.tower, L = this.lift; if (!c) return; o.can = null; c.by = null; c.psi = 0; c.vy = 0; if (j !== undefined) { c.slot = j; c.p.copy(SLOT.can[j]); c.yaw = 0; return; }
    const y = f.hip.y - Math.min(.5, d.tall * .6), g = d.face2 || f.fwd; for (const [a, b] of [[.34, .2], [.3, 0], [.1, .3], [0, 0]]) { c.p.set(f.hip.x - f.right.x * a + g.x * b, y, f.hip.z - f.right.z * a + g.z * b); if (!T.blocked(c.p.x, y, c.p.z) && !T.blocked(c.p.x, y + .4, c.p.z)) break; } if (d.g === L) { c.lift = L.local(c.p, V()); c.lift.set(clamp(c.lift.x, -1.1, 1.1), 0, clamp(c.lift.z, -.7, .7)); } this.emit('down', c.p, .4);
  },
  // In one hand, with the nozzle in the other. It keeps its pressure to nearly the last of it, and then only dribbles
  squirt(d, want) {
    const o = d.own, c = o.can, dt = DT, was = c.psi; want = want && c.L > 0; c.psi = clamp(c.psi + (want ? dt / .18 : -dt / .14), 0, 1); if (want && was <= 0) this.emit('squirt', o.nozzle, 1); if (c.psi <= 0 || c.L <= 0) return; const k = c.psi * clamp(.25 + c.L / 1.2, 0, 1); c.L = Math.max(0, c.L - CAN.flow * k * dt); this.spray(o.nozzle, o.aim, CAN.speed * (.5 + .5 * k), .035, CAN.flow * k, 'can', d.f.v, 40, d);
  },
  canHold(d, face, head, use, hold, chest) {
    const o = d.own, c = o.can, f = d.f, at = (r, u, w, v = face) => chest.clone().addScaledVector(f.right, r).addScaledVector(up, u).addScaledVector(v, w); hold[-1] = at(-.27, -.44, .06); o.two = Math.max(0, (o.two || 0) - DT * 3); const k = o.point = clamp((o.point || 0) + (use ? DT * 5 : -DT * 3), 0, 1), e = k * k * (3 - 2 * k), rest = at(.27, -.4, .1), aim = chest.clone().addScaledVector(f.right, .12).addScaledVector(o.aim, .46).addScaledVector(up, .06); hold[1] = rest.lerp(aim, e); o.nozzle.set(d.p.aR.x, d.p.aR.y, d.p.aR.z).addScaledVector(o.aim, .16); this.squirt(d, use && k > .7);
    void c;
  },
  // Where the cans are: in a hand, on the truck, in the basket, or on whatever floor is under them
  canStep() {
    const T = this.tower; for (const c of this.cans) { const d = c.by; if (d) { const f = d.f, a = d.p.aL; c.p.set(a.x, a.y - CAN.tall, a.z); c.yaw = Math.atan2(-f.fwd.x, -f.fwd.z); continue; }
      if (c.slot !== null) { const n = Math.min(CAN.L - c.L, DT * 1.2, this.tank * TANK); if (n > 0) { c.L += n; this.tank -= n / TANK; } continue; } // back on the truck it is filled again from the tank
      if (c.lift) { this.lift.world(c.lift.x, c.lift.y, c.lift.z, c.p); continue; } const y = T.floor(c.p.x, c.p.y + .15, c.p.z); if (c.p.y > y + .004) { c.vy -= G * DT; c.p.y = Math.max(y, c.p.y + c.vy * DT); if (c.p.y === y) { if (c.vy < -2) this.emit('thud', c.p, .7); c.vy = 0; } } else { c.p.y = y; c.vy = 0; } }
  }
});
Object.assign(Fire, { SLOT, BAYS, CAN, RACKAT: { axe: V(-1.79, 0, 11.4), bar: V(-1.12, 0, 11.4) } }); void F;
})();
