// A body at rest: the casualty sat on the cabin bench after the lift. Ported from rc-hands' anim-audit-scenes.js 'bench' (branch body-fit); the planted feet are the kit's own addition.
module.exports = {
  name: 'bench-rest', area: 'rest', title: 'At rest: the casualty sat on the cabin bench',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(30); hold(12); n = 0; while (q.state !== 'aboard' && n++ < 1500) go(1); hold(12, false); go(90);
    Kit.watch = [q]; Kit.names = ['Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => q.state + ' seat ' + q.sit; const sx = q.seat ? q.seat.x : 0, sz = q.seat ? q.seat.z : 0;
    // the bench is against the far wall of the cabin (x about -1.35) and they face forward along it: front is from forward, side from the door side, back from aft, other from the doorway. Aimed low enough that head and boots are both in
    Kit.views = { front: () => Kit.cam({ heli: [[sx + .35, .1, sz - 2.6], [sx, -.35, sz], 56] }), side: () => Kit.cam({ heli: [[sx + 2.7, .1, sz], [sx, -.35, sz], 56] }), back: () => Kit.cam({ heli: [[sx + .75, .62, sz + 1.7], [sx, -.3, sz], 62] }) /* from aft, high and a little inboard: over the backs of the next seats */, other: () => Kit.cam({ heli: [[2.6, -.2, sz - .6], [sx, -.3, sz], 58] }) };
    return { state: q.state, sit: q.sit, seat: q.seat ? [q.seat.x, q.seat.y, q.seat.z] : null, carry: !!s.carry }; },
  planted: [{ who: 0, j: 'fL', on: 'the cabin floor', frame: 'hl' }, { who: 0, j: 'fR', on: 'the cabin floor', frame: 'hl' }],
  viewNotes: { other: 'from the doorway', back: 'from aft, over the next seats: their backs hide everything but the head and neck. Tried 31 Dec and 1 Jan at three heights and from above (inside the wall rack): no back view of the body is to be had on this bench with the seats drawn. Judge the body from front, side and other' }
};
