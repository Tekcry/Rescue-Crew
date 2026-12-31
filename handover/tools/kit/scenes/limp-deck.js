// A hurt casualty on the tanker's deck goes down beside the rescuer, lies there, is taken hold of and dragged. Made for body release 1 (1 Jan 2027): how a limp body of the approved proportions falls and settles in a helicopter mission. Set-up as the audit's 'lead', with the survivor hurt.
module.exports = {
  name: 'limp-deck', area: 'deck', title: 'A hurt casualty goes down on the tanker deck, lies, is taken hold of and dragged',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 330, every: 22,
  clip: { hook: false, deck: 2.5 },
  setup: () => { const s = S(), d = s.swimmer, T = s.tanker; onDeck(d, 12.6, -24); go(60); const a = aimStick(d, 0), v = V3(Math.sin(a), 0, Math.cos(a)).applyQuaternion(T.q).setY(0).normalize(), at = onDeck(d, 12.6, -24, v); const q = s.people.find(p => !p.dog && p.state === 'deck' && !p.hurt); q.place(at.clone().add(V3(v.z * .95, 0, -v.x * .95)), v.clone()); q.ves = T; q.spot = T.local(q.f.hip, V3(0, 0, 0)); q.snag = null; go(30); q.hurt = true; q.down = .5;
    Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 150) hold(7); if (i === 190) stick(0, -1); if (i === 310) stick(0, 0); };
    Kit.label = i => (i < 150 ? 'going down / lying' : s.as(d, () => s.tow) === q ? 'held' + (i >= 190 ? ', dragged' : '') : 'not held') + ', fastest point ' + Math.max(...q.all.map(p => Math.hypot(p.vx - q.p.hL.vx, p.vy - q.p.hL.vy, p.vz - q.p.hL.vz))).toFixed(1) + ' m/s against its own hip'; return { n: q.f.c.distanceTo(d.f.c), state: q.state, hurt: q.hurt }; }
};
