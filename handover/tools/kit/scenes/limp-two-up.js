// Up the wire with a casualty who is hurt and limp: taken hold of in the water, strop on, both wound up. Made for body release 1 (1 Jan 2027): how a limp body of the approved proportions hangs in the strop. Set-up as 'two-up', with the casualty hurt before the strop goes on.
module.exports = {
  name: 'limp-two-up', area: 'heli', title: 'Up the wire with a hurt, limp casualty in the strop',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 240, every: 24,
  clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); q.hurt = true; q.down = .5; hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 900) go(1); hold(2, false); hold(7, false); hold(6, false); go(50); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 5) hold(12); if (s.L < 3.2) hold(12, false); }; Kit.label = () => 'wire ' + s.L.toFixed(1) + ' m, casualty fastest point ' + Math.max(...q.all.map(p => Math.hypot(p.vx - q.p.hL.vx, p.vy - q.p.hL.vy, p.vz - q.p.hL.vz))).toFixed(1) + ' m/s against its own hip'; return { carry: !!s.carry, latched: !!s.latched, strop: q.strop, hurt: q.hurt, L: s.L }; },
  views: { front: { level: [0, .3, 4.6] }, side: { level: [4.6, .3, 0] }, back: { level: [0, .3, -4.6] }, other: d => { const h = S().heli; return [h.point(new THREE.Vector3(2.0, -.5, .7), new THREE.Vector3()).toArray(), d.f.c.toArray(), 46, { hide: 'heli' }]; } },
  viewNotes: { other: 'down the wire from the doorway, where the winch operator sits, with the HELICOPTER NOT DRAWN in this one view (the skid would cover the body)' }
};
