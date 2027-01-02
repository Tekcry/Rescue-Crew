// Waiting in flat flood water, swimming off a few metres, stopping, and staying turned the way they swam.
module.exports = {
  name: 'tread-calm', area: 'water', title: 'Treading calm flood water, a short swim, and the stop',
  mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 480, every: 40,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, free = (x, z) => s.town.decks.every(r => Math.hypot(r.pos.x - x, r.pos.z - z) > Math.hypot(r.hw || 5, r.half || 5) + 3) && s.people.every(p => Math.hypot(p.f.c.x - x, p.f.c.z - z) > 12); let at = null;
    for (let x = -60; x <= 60 && !at; x += 4) for (let z = 60; z >= -40 && !at; z -= 4) { let ok = true; for (let k = 0; k <= 8 && ok; k += 4) ok = free(x + k, z); if (ok) at = [x, z]; } if (!at) throw new Error('no open water');
    const [x, z] = at; pin = V3(x + 40, 60, z + 40); putFree(d, V3(x, s.sea.at(x, z, s.t, {}).h - .4, z), V3(0, 0, -1)); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 150) stick(1, 0); if (i === 290) stick(0, 0); }; Kit.label = i => i < 150 ? 'treading' : i < 290 ? 'swimming to the right' : 'stopped'; return { at, wet: d.wet }; },
  views: { front: { level: [0, .5, 4.6] }, side: { level: [4.8, .5, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
