// The rescuer's stroke in flat flood water, clear of the buildings: full stick, half stick, a turn back the way they came, and the stop.
module.exports = {
  name: 'swim-calm', area: 'water', title: 'Swimming in calm flood water: crawl, half stick, about turn, stop',
  mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 600, every: 50,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, free = (x, z) => s.town.decks.every(r => Math.hypot(r.pos.x - x, r.pos.z - z) > Math.hypot(r.hw || 5, r.half || 5) + 3) && s.people.every(p => Math.hypot(p.f.c.x - x, p.f.c.z - z) > 12); let at = null;
    for (let x = -60; x <= 60 && !at; x += 4) for (let z = 60; z >= -40 && !at; z -= 4) { let ok = true; for (let k = -4; k <= 24 && ok; k += 4) ok = free(x, z - k); if (ok) at = [x, z]; } if (!at) throw new Error('no open water');
    const [x, z] = at; pin = V3(x + 40, 60, z + 40); putFree(d, V3(x, s.sea.at(x, z, s.t, {}).h - .4, z), V3(0, 0, -1)); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 20) stick(0, -1); if (i === 290) stick(0, -.5); if (i === 410) stick(0, 1); if (i === 530) stick(0, 0); }; Kit.label = i => i < 20 ? 'treading' : i < 290 ? 'crawl' : i < 410 ? 'half stick' : i < 530 ? 'about turn' : 'stopped'; return { at, wet: d.wet }; },
  views: { front: { level: [0, .9, 4.6] }, side: { level: [4.8, .9, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
