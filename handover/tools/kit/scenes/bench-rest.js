// A body at rest: the casualty sat on the cabin bench after the lift. Ported from rc-hands' anim-audit-scenes.js 'bench' (branch body-fit); the planted feet are the kit's own addition.
module.exports = {
  name: 'bench-rest', area: 'rest', title: 'At rest: the casualty sat on the cabin bench',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(30); hold(12); n = 0; while (q.state !== 'aboard' && n++ < 1500) go(1); hold(12, false); go(90);
    Kit.watch = [q]; Kit.names = ['Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => q.state + ' seat ' + q.sit; const sx = q.seat ? q.seat.x : 0, sz = q.seat ? q.seat.z : 0;
    // the bench is against the far wall of the cabin (x about -1.35), they face the door: front is from the door side, side from forward, back from aft (the wall is behind them), other from the doorway seat. Aimed at the chest so that the head and the feet are both in
    Kit.views = { front: () => Kit.cam({ heli: [[sx + 2.7, .15, sz], [sx, -.1, sz], 50] }), side: () => Kit.cam({ heli: [[sx + .35, .1, sz - 2.3], [sx, -.1, sz], 50] }), back: () => Kit.cam({ heli: [[sx + .35, .1, sz + 2.3], [sx, -.1, sz], 50] }), other: () => Kit.cam({ heli: [[2.6, -.2, sz - .6], [sx, -.2, sz], 55] }) };
    return { state: q.state, sit: q.sit, seat: q.seat ? [q.seat.x, q.seat.y, q.seat.z] : null, carry: !!s.carry }; },
  planted: [{ who: 0, j: 'fL', on: 'the cabin floor', frame: 'hl' }, { who: 0, j: 'fR', on: 'the cabin floor', frame: 'hl' }],
  viewNotes: { back: 'from aft along the bench (the cabin wall is behind them)', other: 'from the doorway' }
};
