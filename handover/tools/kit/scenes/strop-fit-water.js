// The strop put on somebody in the water by a rescuer who is on the hook, clipped on, and the wire taking both up into the pair hang.
module.exports = {
  name: 'strop-fit-water', area: 'heli', title: 'Strop on in the water, clip on, take-up',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 300, every: 15, clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); let n = 0; while (!s.carry && n++ < 200) go(1); go(20); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; let on = -1;
    Kit.act = i => { if (i === 1) hold(2); if (s.latched && on < 0) { on = i; hold(2, false); } if (on >= 0 && i === on + 45) hold(12); if (s.L < 3.4) hold(12, false); }; Kit.label = () => `strop ${(q.strop || 0).toFixed(2)} ${s.latched ? 'clipped' : ''} wire ${s.L.toFixed(1)} wet ${d.wet.toFixed(1)}`; return { carry: !!s.carry, from: q.stropFrom }; },
  views: { front: { level: [0, .5, 4.2] }, side: { level: [4.2, .5, 0] }, back: { level: [0, .5, -4.2] }, other: { level: [-4.2, .5, 0] } }
};
