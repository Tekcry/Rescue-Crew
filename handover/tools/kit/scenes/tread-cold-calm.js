// No fins: the legs pedal. The cold puts them lower, head back, and slower.
module.exports = {
  name: 'tread-cold-calm', area: 'water', title: 'A casualty without fins treading calm flood water: fresh, tired, nearly spent',
  mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 540, every: 45,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, free = (x, z) => s.town.decks.every(r => Math.hypot(r.pos.x - x, r.pos.z - z) > Math.hypot(r.hw || 5, r.half || 5) + 3) && s.people.every(p => Math.hypot(p.f.c.x - x, p.f.c.z - z) > 12); let at = null;
    for (let x = -60; x <= 60 && !at; x += 4) for (let z = 60; z >= -40 && !at; z -= 4) { let ok = true; for (let k = 0; k <= 8 && ok; k += 4) ok = free(x + k, z); if (ok) at = [x, z]; } if (!at) throw new Error('no open water'); const [x, z] = at; pin = V3(x + 40, 60, z + 40);
    const lv = (a, b) => s.sea.at(a, b, s.t, {}).h, q = s.people.find(p => !p.dog && !p.hurt); s.panics = () => false; s.people.forEach(p => { if (p !== q) p.state = 'lost'; }); putFree(d, V3(x, lv(x, z) - .4, z), V3(0, 0, -1)); q.state = 'water'; q.ves = q.g = q.snag = q.boat = null; q.hang = undefined; q.warm = 1; q.place(V3(x - 2, lv(x - 2, z) - .5, z), V3(1, 0, 0)); q.home = V3(x - 2, 0, z); q.roam = 2; go(60);
    Kit.watch = [q, d]; Kit.names = ['Casualty', 'Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = i => { q.warm = i < 180 ? 1 : i < 360 ? .24 : .1; }; Kit.label = i => (i < 180 ? 'fresh' : i < 360 ? 'tired and cold' : 'nearly spent') + ', rescuer ' + q.f.c.distanceTo(d.f.c).toFixed(1) + ' m off'; return { state: q.state, wet: q.wet }; },
  views: { front: { level: [0, .1, 4.4] }, side: { level: [4.4, .1, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
