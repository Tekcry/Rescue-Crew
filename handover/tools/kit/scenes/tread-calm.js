// In fins: sculling hands, slow kick, upright. A touch of the stick must not throw them over; into the crawl and out of it is one smooth move.
module.exports = {
  name: 'tread-calm', area: 'water', title: 'The rescuer treading calm flood water: waiting, the stick touched, a short swim, the stop',
  mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 480, every: 45,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, free = (x, z) => s.town.decks.every(r => Math.hypot(r.pos.x - x, r.pos.z - z) > Math.hypot(r.hw || 5, r.half || 5) + 3) && s.people.every(p => Math.hypot(p.f.c.x - x, p.f.c.z - z) > 12); let at = null;
    for (let x = -60; x <= 60 && !at; x += 4) for (let z = 60; z >= -40 && !at; z -= 4) { let ok = true; for (let k = 0; k <= 8 && ok; k += 4) ok = free(x + k, z); if (ok) at = [x, z]; } if (!at) throw new Error('no open water'); const [x, z] = at; pin = V3(x + 40, 60, z + 40);
    putFree(d, V3(x, s.sea.at(x, z, s.t, {}).h - .4, z), V3(0, 0, -1)); s.people.forEach(p => { if (p.state === 'water') p.warm = 1; }); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 150 || i === 190) stick(1, 0); if (i === 153 || i === 194) stick(0, 0); if (i === 240) stick(1, 0); if (i === 360) stick(0, 0); }; Kit.label = i => i < 150 ? 'treading' : i < 240 ? 'treading, stick touched twice' : i < 360 ? 'swimming off' : 'stopped, treading'; return { wet: d.wet }; },
  views: { front: { level: [0, .1, 4.4] }, side: { level: [4.4, .1, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
