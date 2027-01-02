// A casualty who can swim comes the last metres to the rescuer: untidy, chin up, then sits up in the water beside them.
module.exports = {
  name: 'swim-casualty', area: 'water', title: 'A casualty swimming to the rescuer, badly',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 360, every: 30,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, h = s.heli; pin = h.pos.clone(); pin.y = 32; const x = h.pos.x + 25, z = h.pos.z, lv = (a, b) => s.sea.at(a, b, s.t, {}).h; putFree(d, V3(x, lv(x, z) - .4, z), V3(0, 0, -1)); const q = s.people.find(p => !p.dog && !p.hurt); s.panics = () => false; q.state = 'water'; q.ves = q.g = q.snag = q.boat = null; q.hang = undefined; q.warm = 1; q.place(V3(x + 6.5, lv(x + 6.5, z) - .5, z), V3(-1, 0, 0)); q.home = V3(x + 6.5, 0, z); go(60);
    Kit.watch = [q, d]; Kit.names = ['Casualty', 'Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => (q.swam ? 'swimming' : 'upright') + ', rescuer ' + q.f.c.distanceTo(d.f.c).toFixed(1) + ' m off'; return { state: q.state, wet: q.wet }; },
  views: { front: { level: [0, .9, 4.6] }, side: { level: [4.8, .9, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [7, 2.2, 7], fov: 26 } }
};
