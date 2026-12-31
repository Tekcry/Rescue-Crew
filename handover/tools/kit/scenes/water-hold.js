// A rescuer in the water takes hold of a panicking casualty: swims the last metre with the hand out (right trigger held) and holds on. Folded in from the old one-off handover/tools/hold.js (its side 'a': the rescuer comes in from the casualty's side).
module.exports = {
  name: 'water-hold', area: 'water', title: 'In the water: the rescuer takes hold of a panicking casualty',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 180, every: 15,
  clip: { hook: false },
  setup: () => { const s = S(); go(20); const q = s.people.filter(q => !q.dog && !q.hurt)[2], d = s.swimmers.find(d => d !== s.flyer) || s.swimmer, x = 70, z = 90, h = s.sea.at(x, z, s.t, {}).h;
    q.state = 'water'; q.ves = q.g = q.snag = null; q.warm = 1; q.home = V3(x, 0, z); q.place(V3(x, h, z), V3(0, 0, -1)); s.panics = w => w === q && !q.calmed;
    s.as(d, () => { s.letHook(); d.mode = 'free'; d.seat = d.done = null; for (const w of [d.p.hL, d.p.hR]) w.w = 1 / w.m; d.place(V3(x + .1, h, z + 1.35), V3(0, 0, -1)); }); pin = V3(x + 30, 40, z); go(6);
    Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 0) { hold(7); stick(.9, 0); } if (i === 170) { hold(7, false); stick(0, 0); } }; Kit.label = () => d.mode + ' / ' + q.state + (q.calmed ? ', calmed' : ', panicking') + ', ' + Math.hypot(d.f.c.x - q.f.c.x, d.f.c.z - q.f.c.z).toFixed(2) + ' m apart'; return { mode: d.mode, state: q.state, wet: d.wet }; },
  views: { front: { level: [0, 1.5, 4.2] }, side: { level: [4.2, 1.5, 0] }, back: { level: [0, 1.5, -4.2] } /* from 1.5 m above them: lower, a wave crest puts the camera under water */, other: { level: [5, 3.2, 5], fov: 30 } },
  viewNotes: { other: 'from above and to one side, as from the helicopter door (nobody else is driven in this scene)' }
};
