// Up the wire with a casualty: the rescuer has them in the strop, both on the hook, wound up from the water. Ported from anim-audit-scenes.js 'two-up'.
module.exports = {
  name: 'two-up', area: 'heli', title: 'Up the wire with a casualty',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 240, every: 24,
  clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(50); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 5) hold(12); if (s.L < 3.2) hold(12, false); }; Kit.label = () => 'wire ' + s.L.toFixed(1) + ' m'; return { carry: !!s.carry, latched: !!s.latched, strop: q.strop, L: s.L }; },
  planted: [{ who: 0, j: 'aL', on: 'the casualty', frame: 'o:1:nk', from: 60 }, { who: 0, j: 'aR', on: 'the casualty', frame: 'o:1:nk', from: 60 }],
  views: { front: { level: [0, .3, 4.6] }, side: { level: [4.6, .3, 0] }, back: { level: [0, .3, -4.6] }, other: d => { const h = S().heli; return [h.point(new THREE.Vector3(2.0, -.5, .7), new THREE.Vector3()).toArray(), d.f.c.toArray(), 46, { hide: 'heli' }]; } },
  viewNotes: { other: 'down the wire from the doorway, where the winch operator sits, with the HELICOPTER NOT DRAWN in this one view (the skid would cover the body)' }
};
