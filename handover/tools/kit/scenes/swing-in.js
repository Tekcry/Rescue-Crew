// Two on the hook, wound in after the helicopter is thrown 6 m to one side: the swing under the door. Folded in from the old one-off handover/tools/sea/swing.js.
module.exports = {
  name: 'swing-in', area: 'heli', title: 'Two on the hook wound in while swinging (helicopter thrown 6 m aside)',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 420, every: 30,
  clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = s.people[0], h = s.heli; pin = h.pos.clone(); pin.y = 22; go(20); tap(0); go(130); hold(13); let n = 0; while (s.L < 15 && n++ < 900) go(1); hold(13, false); go(120); q.state = 'water'; q.place(d.f.c.clone().add(V3(.7, -.2, 0)), V3(0, 0, -1)); hold(7); go(8); hold(6); hold(2); n = 0; while (!(s.carry && s.latched) && n++ < 600) go(1); hold(2, false); go(60); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; let end = -1;
    Kit.act = i => { if (i < 20) pin.x += .3; if (i === 20) hold(12); if (s.L <= 3 && end < 0) { end = i; hold(12, false); } }; Kit.done = i => end >= 0 && i > end + 30; Kit.label = i => 'wire ' + s.L.toFixed(1) + ' m, ' + Math.hypot(d.f.hip.x - s.hoistNow.x, d.f.hip.z - s.hoistNow.z).toFixed(1) + ' m out from under the winch'; return { carry: !!s.carry, latched: !!s.latched, L: s.L }; },
  views: { front: { level: [0, .3, 5.5] }, side: { level: [5.5, .3, 0] }, back: { level: [0, .3, -5.5] }, other: d => { const h = S().heli, e = h.point(new THREE.Vector3(2.4, -.4, 5.5), new THREE.Vector3()); return [e.toArray(), d.f.c.toArray(), Math.max(14, Math.min(44, 2 * Math.atan(1.7 / e.distanceTo(d.f.c)) * 180 / Math.PI)) /* the lens narrowed with the length of wire out, so the body fills about half the picture's height */, { hide: 'heli' }]; } },
  viewNotes: { other: 'from the pilot\'s side window, looking back and down at the wire, with the HELICOPTER NOT DRAWN in this one view (straight down from the winch operator\'s seat the body is hidden under its own helmet)' }
};
