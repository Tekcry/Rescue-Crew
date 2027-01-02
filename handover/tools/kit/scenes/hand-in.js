// Somebody held only by hand, no strop on, in at the door from a low hover: casualty-in.js without the strop (owner, 3 Jan, v0.5.91 note 4).
const C = require('./casualty-in.js');
module.exports = { ...C, name: 'hand-in', title: 'Held by hand, no strop: in at the door from a low hover', steps: 168, every: 14,
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); let n = 0; while (!s.carry && n++ < 300) go(1); go(30); hold(12); n = 0; while (s.L > 2.9 && s.carry && n++ < 900) go(1); Kit.watch = [q, d, Winchman.now ? Winchman.now.d : s.crew]; /* the winch operator as DRAWN: s.crew is the sim's own, pinned on the seat and never seen */ Kit.names = ['Casualty', 'Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.label = () => q.state + ' / ' + d.mode + ' / strength ' + d.own.grip.toFixed(2); return { carry: !!s.carry, latched: !!s.latched, L: s.L, grip: d.own.grip, y: s.heli.pos.y }; } };
