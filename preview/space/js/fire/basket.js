// The basket at the end of the ladder has two places to work at along its front rail: the water cannon in the middle and the drive panel to the right of it.
// Two people do both at once. One alone changes from one to the other with a button. Whoever sits at the turntable below drives faster, and overrides the panel.
// No drawing in here.
(function () {
const { DT, clamp, _ } = Rescue, { V, UP } = _, { FireSim, CAGE, F } = Fire, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), v1 = V(), v2 = V();
Object.assign(FireSim.prototype, {
  // Somewhere to stand in it: the emptiest corner, away from both places at the rail
  berth(d) { const L = this.lift; let b = null, bn = -1; for (const [x, z] of [[-.85, .4], [.85, .4], [0, .42], [-.9, -.3]]) { const w = L.world(x, d.std, z, V()); let n = 9; for (const m of this.dolls) if (m !== d && !m.by && (m.g === L || m.own && m.own.berth && m.own.mode === 'vault')) { const q = m.own && m.own.berth && m.own.mode === 'vault' ? L.world(m.own.berth[0], d.std, m.own.berth[1], v1) : m.f.hip; n = Math.min(n, Math.hypot(q.x - w.x, q.z - w.z)); } if (n > bn + .01) { bn = n; b = [x, z]; } } if (d.own) d.own.berth = b; return b; },
  board(d) { const [x, z] = this.berth(d); return () => this.lift.world(x, d.std, z, V()); },
  at(what) { return this.crew.find(m => m.own[what] && m.own.mode === 'on') || null; },
  // Where the cannon swivels, which way it points in the basket, and where its two grips are: k is -1 for the left one, 1 for the right
  gunLine(o) { const L = this.lift, a = L.aim.yaw + L.head, p = L.aim.pitch, c = Math.cos(p); return o.set(-Math.sin(a) * c, Math.sin(p), -Math.cos(a) * c); },
  gunGrip(k, o) { const L = this.lift, l = this.gunLine(v1), a = L.aim.yaw + L.head, M = CAGE.mount; return L.world(M[0] - l.x * CAGE.tiller + Math.cos(a) * CAGE.side * k, M[1] - l.y * CAGE.tiller - .02, M[2] - l.z * CAGE.tiller - Math.sin(a) * CAGE.side * k, o); },
  gunTip(o) { const l = this.gunLine(v1), M = CAGE.mount; return this.lift.world(M[0] + l.x * CAGE.tip, M[1] + l.y * CAGE.tip, M[2] + l.z * CAGE.tip, o); },
  // The two levers on the panel: the left one raises and turns, the right one runs the ladder out and in. They lean the way they are pushed
  lever(k, o) { const s = this.lift.stick, P = CAGE.panel; return this.lift.world(P[0] + k * .12 + (k < 0 ? s.x * .035 : 0), P[1] + .13, P[2] + (k < 0 ? -s.y : -s.len) * .045 + .02, o); },
  stationAsk(d, add, look) {
    const L = this.lift, o = d.own, p = d.f.hip, foot = p.y - d.tall; if (o.load || o.hose) return false; const go = k => () => { o.mon = o.steer = false; o[k] = true; o.still = 0; this.emit('take', d.f.c, .5); };
    if (o.mon || o.steer) { const k = o.mon ? 'steer' : 'mon', free = !this.at(k), c = o.mon ? CAGE.panel : CAGE.mount; add(free ? k === 'mon' ? 'monitor' : 'panel' : 'leave', { x: p.x, y: foot, z: p.z }, 3, free ? go(k) : () => { o.mon = o.steer = false; }, -9, free ? k === 'mon' ? 'Water cannon' : 'Controls' : 'Let go', L.world(c[0], c[1] - .1, c[2], V())); return true; }
    for (const [k, kind, c, label] of [['mon', 'monitor', CAGE.mount, 'Water cannon'], ['steer', 'panel', CAGE.panel, 'Controls']]) { if (this.at(k)) continue; const m = L.world(c[0], 0, c[2], V()), n = Math.hypot(m.x - p.x, m.z - p.z) || 1, dot = ((m.x - p.x) * look.x + (m.z - p.z) * look.z) / n; add(kind, m, 3, go(k), dot > .55 ? (o.pitch < -.12 ? -3 : -.1) - dot : dot > .2 ? .3 : 1.4, label, L.world(c[0], c[1] - .1, c[2], V())); }
    return false;
  },
  // Standing at one of them: square behind it, feet apart, both hands on. Gives back what is left of their controls
  station(d, inp) {
    const o = d.own, L = this.lift; if (!o.mon && !o.steer) { d.wide = 0; return inp; } const stick = Math.hypot(inp.x || 0, inp.y || 0); if (d.g !== L && (d.g || (d.airT || 0) > .3) || o.load || o.hose || o.mon && stick > .7 && (o.still = (o.still || 0) + DT) > .12) { o.mon = o.steer = false; d.wide = 0; return inp; } if (stick < .7) o.still = 0; d.wide = .07;
    const want = v2; if (o.mon) { L.aim.yaw = -L.head + clamp(wrap(o.yaw + L.head), -CAGE.turn, CAGE.turn); L.aim.pitch = clamp(o.pitch, -CAGE.down, CAGE.up); this.monUse = !!inp.use; const a = L.aim.yaw + L.head, M = CAGE.mount; L.world(M[0] + Math.sin(a) * CAGE.stand, 0, M[2] + Math.cos(a) * CAGE.stand, want); } else { this.riding = { x: inp.x || 0, y: inp.y || 0, len: (inp.use ? 1 : 0) - (inp.low ? 1 : 0) }; L.world(CAGE.panel[0], 0, CAGE.panel[2] + .56, want); }
    const x = want.x - d.f.hip.x, z = want.z - d.f.hip.z, l = Math.hypot(x, z), v = Math.min(1.5, l * 5); o.pull = l > .02 ? [x / l * v, z / l * v] : [0, 0]; return { ...inp, x: 0, y: 0, low: false, use: false };
  },
  // Down on the ground with it, whoever has been brought down steps out by themselves, one after another
  alight1(m) { const L = this.lift; if (L.pos.y > .95 || L.gate < .9 || m.hop || this.limp(m) || Math.abs(L.v.y) > .15 || this.t < (this.offT || 0)) return false; this.offT = this.t + 1.3; const w = L.world(-CAGE.w - 1.1 - (m.dog ? 0 : .1), 0, (this.offN = ((this.offN || 0) + 1) % 3) * .5 - .5, V()); m.hop = { t: 0, dur: 1.2, from: m.f.hip.clone(), mid: L.world(-CAGE.w, m.std + .12, 0, V()), to: V(w.x, m.std, w.z), home: V(w.x, 0, w.z) }; return true; } // out by the gate, once it is open
});
void UP; void F;
})();
