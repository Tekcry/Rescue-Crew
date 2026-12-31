// One player as the rescuer, the AI flies. Down on the wire, a casualty strapped and hooked on, hands off everything: the AI pilot winds them up by itself. Folded in from the old one-off handover/tools/sea/ailift.js.
module.exports = {
  name: 'ai-lift', area: 'heli', title: 'Hooked on with a casualty, nothing pressed: the AI pilot winds them up',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 300, every: 30,
  clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = s.people[0], h = s.heli; pin = h.pos.clone(); pin.y = 22; go(20); tap(0); go(130); hold(13); let n = 0; while (s.L < 15 && n++ < 900) go(1); hold(13, false); go(120); q.state = 'water'; q.place(d.f.c.clone().add(V3(.7, -.2, 0)), V3(0, 0, -1)); hold(7); go(8); hold(6); hold(2); n = 0; while (!(s.carry && s.latched) && n++ < 600) go(1); hold(2, false); hold(7, false); hold(6, false); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; const L0 = s.L;
    Kit.label = () => 'nothing pressed, wire ' + s.L.toFixed(1) + ' m (was ' + L0.toFixed(1) + ')'; return { carry: !!s.carry, latched: !!s.latched, L0 }; },
  views: { front: { level: [0, .3, 4.6] }, side: { level: [4.6, .3, 0] }, back: { level: [0, .3, -4.6] }, other: d => { const h = S().heli; return [h.point(new THREE.Vector3(2.0, -.5, .7), new THREE.Vector3()).toArray(), d.f.c.toArray(), 46, { hide: 'heli' }]; } },
  viewNotes: { other: 'down the wire from the doorway, where the winch operator sits, with the HELICOPTER NOT DRAWN in this one view (the skid would cover the body)' }
};
