// One casualty lifted alone in the strop, no rescuer on the hook: hanging at rest about 6 m under the winch. Set up as handover/tools/strop-gravity.js sets up its 'alone' case (off a tanker's deck).
module.exports = {
  name: 'strop-alone', area: 'heli', title: 'One casualty lifted alone in the strop, at rest',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 20,
  clip: {},
  setup: () => { const s = S(), d = s.swimmer, v = s.tanker, V3_ = (x, y, z) => new THREE.Vector3(x, y, z); onDeck(d, 2, 20); const q = s.people.find(p => !p.dog && !p.hurt && p.state === 'deck'), at = v.world(7.3, v.floor(7.3, 40, 20) + .95, 20, V3_(0, 0, 0)); q.place(at, V3_(0, 0, -1)); q.state = 'deck'; q.ves = v; q.spot = v.local(q.f.hip, V3_(0, 0, 0)); go(60); q.strop = 1;
    let LONG = 9 + 1.5 - 1.05; const over = () => { if (!s.hung) at.copy(q.f.hip); q.down = 0; const H0 = s.hoistNow, P0 = s.heli.pos; pin = V3_(P0.x + at.x - H0.x, at.y + 9, P0.z + at.z - H0.z); P0.copy(pin); s.heli.v.set(0, 0, 0); s.L = LONG; };
    for (let i = 0; i < 260; i++) { over(); if (i < 250) { const k = s.hook; k.vx *= .8; k.vz *= .8; } go(1); } s.as(d, () => s.hookOn(q)); LONG += .35; for (let i = 0; i < 100; i++) { over(); go(1); } for (let i = 0; i < 330; i++) { LONG = Math.max(6, LONG - .02); over(); go(1); }
    Kit.watch = [q]; Kit.names = ['Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = () => { over(); }; Kit.label = () => q.state + ' wire ' + s.L.toFixed(1) + ' m, hook ' + (Math.hypot(s.hook.x - q.p.hd.x, s.hook.y - q.p.hd.y, s.hook.z - q.p.hd.z) * 100).toFixed(0) + ' cm from the middle of the head'; return { hung: !!s.hung, state: q.state, L: s.L }; },
  views: { front: { level: [0, .3, 4.2] }, side: { level: [4.2, .3, 0] }, back: { level: [0, .3, -4.2] }, other: { level: [3, 1.2, 3] } }
};
