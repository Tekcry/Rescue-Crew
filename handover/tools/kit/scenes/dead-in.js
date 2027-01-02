// A dead casualty dragged in at the door and laid on the cabin floor, then the rescuer, killed on the hook at the door, the same way and laid beside (owner, 2 Jan)
module.exports = {
  name: 'dead-in', area: 'heli', title: 'The dead dragged in and laid on the cabin floor: a casualty, then the rescuer', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 620, every: 20, clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(50); s.slay(q); hold(12); n = 0; while (s.L > 2.6 && n++ < 900) go(1); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; let at = -1;
    Kit.act = i => { if (at < 0 && q.laid && q.laid.t > 3) { at = i; s.die(d); } }; Kit.label = () => 'wire ' + s.L.toFixed(1) + (q.laid ? ' casualty ' + q.laid.t.toFixed(1) : '') + (d.laid ? ' rescuer ' + d.laid.t.toFixed(1) : ' ' + d.mode); return { carry: !!s.carry, dead: !!q.dead, L: s.L }; },
  views: { front: { heli: [[5.6, 1.2, -2.6], [.9, -.7, 0], 42] }, side: { heli: [[-1.5, .6, .1], [.5, -1, -.1], 90] }, other: { heli: [[.9, 3.2, .05], [.9, -1, 0], 50] } }
};
