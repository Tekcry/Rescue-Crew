// A body at rest: the casualty sat on the cabin bench after the lift. Ported from rc-hands' anim-audit-scenes.js 'bench' (branch body-fit); the planted feet are the kit's own addition.
module.exports = {
  name: 'bench-rest', area: 'rest', title: 'At rest: the casualty sat on the cabin bench',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(30); hold(12); n = 0; while (q.state !== 'aboard' && n++ < 1500) go(1); hold(12, false); go(90);
    Kit.watch = [q]; Kit.names = ['Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => q.state + ' seat ' + q.sit; const sx = q.seat ? q.seat.x : 0, sz = q.seat ? q.seat.z : 0;
    Kit.views = { side: () => Kit.cam({ heli: [[.9, -.35, -.5], [sx, -.6, sz - .2], 44] }), front: () => Kit.cam({ heli: [[sx + 1.6, -.3, sz], [sx, -.6, sz], 50] }), back: () => Kit.cam({ heli: [[sx - .2, .35, sz + 1.3], [sx, -.7, sz - .1], 60] }), other: () => Kit.cam({ heli: [[2.25, .3, 1.75], [sx, -.6, sz], 60] }) };
    return { state: q.state, sit: q.sit, seat: q.seat ? [q.seat.x, q.seat.y, q.seat.z] : null, carry: !!s.carry }; },
  planted: [{ who: 0, j: 'fL', on: 'the cabin floor', frame: 'hl' }, { who: 0, j: 'fR', on: 'the cabin floor', frame: 'hl' }],
  viewNotes: { back: 'from above and behind, inside the cabin', other: 'from the doorway seat' }
};
