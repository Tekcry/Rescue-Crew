// The rescuer waiting upright in the water, in a sea: sculling hands, slow fins. Beside them a casualty the cold is taking, lower in the water and hardly moving.
module.exports = {
  name: 'tread', area: 'water', title: 'Treading water in a sea beside somebody cold',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 360, every: 30,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, h = s.heli; pin = h.pos.clone(); pin.y = 32; const x = h.pos.x + 25, z = h.pos.z, lv = (a, b) => s.sea.at(a, b, s.t, {}).h; putFree(d, V3(x, lv(x, z) - .4, z), V3(0, 0, -1)); const q = s.people.find(p => !p.dog && !p.hurt); s.panics = () => false; q.state = 'water'; q.ves = q.g = q.snag = q.boat = null; q.hang = undefined; q.warm = .2; q.place(V3(x - 2, lv(x - 2, z) - .5, z), V3(1, 0, 0)); q.home = V3(x - 2, 0, z); go(60);
    Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = () => { q.warm = .2; }; Kit.label = () => 'treading, casualty ' + q.f.c.distanceTo(d.f.c).toFixed(1) + ' m off'; return { state: q.state, wet: q.wet }; },
  views: { front: { level: [0, .5, 4.6] }, side: { level: [4.8, .5, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
