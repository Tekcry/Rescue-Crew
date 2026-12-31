// What each slide rope hangs from: three in the doorway over a tanker's deck, each goes down their own rope in turn (forward seat, middle, aft). The views are close on the head of the door, where the ropes start.
// Made for the winch look, part E (an arm and ring for each slide rope): run before and after. People are in it only to put the ropes out; their legs and feet are not what this scene judges.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]];
module.exports = {
  name: 'rope-anchor', area: 'heli', title: 'What each slide rope hangs from: three go down their ropes in turn',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer', 'swimmer', 'swimmer'],
  steps: 240, every: 20,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), L = s.swimmers, T = s.tanker, V3 = (x, y, z) => new THREE.Vector3(x, y, z); globalThis.pinTo = () => { const p = T.world(6, T.floor(6, 40, 20), 20, V3(0, 0, 0)); pin = V3(p.x - 2.75, p.y + .88 + 8, p.z - .62); }; pinTo(); go(120); for (let i = 0; i < 100; i++) { pinTo(); go(1); }
    Kit.watch = [...L, s.crew]; Kit.names = ['Rescuer 1', 'Rescuer 2', 'Rescuer 3', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; const order = [1, 0, 2].map(b => L.find(d => d.bay === b)).filter(Boolean);
    Kit.act = i => { pinTo(); order.forEach((d, k) => { if (i === 4 + k * 40) hold(7, true, d.n); if (i === 30 + k * 40) hold(7, false, d.n); }); }; Kit.label = () => L.map(d => d.mode + (d.own.rope ? ' on the rope' : '')).join(' / '); return { modes: L.map(d => d.mode), bays: L.map(d => d.bay), rope: L.map(d => !!s.as(d, () => s.ropeTo(d))) }; },
  views: { front: { heli: [[7.2, .5, .05], [2.2, .2, .05], 36] }, side: { heli: [[2.9, .7, 4.6], [2.3, .3, 0], 38] }, back: { heli: [[.3, .1, .05], [2.6, .5, .05], 70] }, other: { heli: [[4.6, 2.6, -2.4], [2.4, .5, 0], 46] } },
  viewNotes: { front: 'from outside, level with the head of the door', side: 'from aft, along the side of the helicopter', back: 'from inside the cabin, looking out through the door', other: 'from above and forward, outside' }
};
