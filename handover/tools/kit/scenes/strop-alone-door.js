// A casualty wound up alone in the strop, in at the door and to a seat. Hooked on over the deck as in strop-alone, wound in by the winch button; the film opens 3.4 m under the drum.
module.exports = {
  name: 'strop-alone-door', area: 'heli', title: 'A casualty alone in the strop, in at the door', mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 420, every: 15, clip: { heli: true, allow: [['Winch operator: ', 'helicopter|Winch operator: ', 99]] },
  setup: require('./strop-alone.js').setup.toString().replace(/Kit\.watch = \[q\][\s\S]*$/, `Kit.watch = [q, s.crew]; Kit.names = ['Casualty', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; const P1 = pin.clone(); hold(12); let n = 0; while (s.L > 3.4 && n++ < 900) go(1); let got = -1;
    Kit.act = i => { if (q.state === 'aboard' && got < 0) { got = i; hold(12, false); } }; Kit.done = i => got >= 0 && i > got + 50; Kit.label = () => q.state + ', wire ' + s.L.toFixed(1) + ' m'; return { hung: !!s.hung, state: q.state, L: s.L }; }`),
  views: { side: { heli: [[7, -.1, -3.6], [1.7, -1, .3], 46] } }, viewNotes: { side: 'from outside and ahead of the door, fixed to the helicopter' }
};
