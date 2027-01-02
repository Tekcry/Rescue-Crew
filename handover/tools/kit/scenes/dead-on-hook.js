// Killed on the wire, clipped on: the rescuer, then wound in and laid on the floor; and a casualty in the strop under the rescuer. They stay on and hang limp (owner, 2 Jan)
module.exports = {
  name: 'dead-on-hook', area: 'heli', title: 'A dead rescuer stays on the hook, hangs limp, is wound in', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 620, every: 30, clip: {},
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); pin.y = 24; go(20); tap(0); go(60); hold(13); let n = 0; while (s.L < 7 && n++ < 600) go(1); hold(13, false); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 10) s.die(d); if (i > 150) s.L = Math.max(1, s.L - .025); }; Kit.label = () => d.mode + ' wire ' + s.L.toFixed(1) + (d.own.laid ? ' laid in' : s.hung === d ? ' on the hook' : ''); return { mode: d.mode, L: s.L }; },
  views: { front: { level: [0, .3, 5.5] }, side: { level: [5.5, .3, 0] }, other: { heli: [[6.4, .9, -3.4], [.8, -.7, .5], 40] } }
};
