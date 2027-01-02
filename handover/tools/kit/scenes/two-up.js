// Up the wire with a casualty: the rescuer has them in the strop, both on the hook, wound up from the water. Ported from anim-audit-scenes.js 'two-up'.
module.exports = {
  name: 'two-up', area: 'heli', title: 'Up the wire with a casualty',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 240, every: 24,
  clip: { heli: true }, // the skids, the step, the doorway and the floor: they come up past them
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(50); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 5) hold(12); if (s.L < 3.2) hold(12, false); }; Kit.label = () => 'wire ' + s.L.toFixed(1) + ' m'; return { carry: !!s.carry, latched: !!s.latched, strop: q.strop, L: s.L }; },
  planted: [{ who: 0, j: 'aL', on: 'the casualty', frame: 'o:1:nk', from: 60 }, { who: 0, j: 'aR', on: 'the casualty', frame: 'o:1:nk', from: 60 }],
  views: { front: { level: [0, .3, 4.6] }, side: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(4, 0, -2.6).applyQuaternion(h.q).setY(0); /* from outboard and a little ahead, so that the skid never comes between */ return [[c.x + o.x, c.y + .3, c.z + o.z], [c.x, c.y, c.z], 46]; }, back: { level: [0, .3, -4.6] }, other: d => { const h = S().heli, e = h.point(new THREE.Vector3(2.4, -.4, 5.5), new THREE.Vector3()); e.y = Math.min(e.y, d.f.c.y + 2.5); /* never more than 2.5 m above the body: from the window itself, with little wire out, the body is under its own helmet */ return [e.toArray(), d.f.c.toArray(), Math.max(14, Math.min(44, 2 * Math.atan(1.7 / e.distanceTo(d.f.c)) * 180 / Math.PI)) /* the lens narrowed with the length of wire out, so the body fills about half the picture's height */, { hide: 'heli' }]; } },
  viewNotes: { other: 'from the pilot\'s side of the helicopter, looking back at the wire, the camera brought down to no more than 2.5 m above the body, with the HELICOPTER NOT DRAWN in this one view (straight down from the winch operator\'s seat the body is hidden under its own helmet)' }
};
