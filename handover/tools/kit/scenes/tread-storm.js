// The same in a storm sea, rising and dropping with the swell.
module.exports = {
  name: 'tread-storm', area: 'water', title: 'The rescuer treading a storm sea: waiting, the stick touched, a short swim, the stop',
  mission: 'trawler', weather: 'storm', seed: 3, crew: ['swimmer'],
  steps: 480, every: 45,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, h = s.heli; pin = h.pos.clone(); pin.y = 32; const x = h.pos.x + 70, z = h.pos.z + 40;
    putFree(d, V3(x, s.sea.at(x, z, s.t, {}).h - .4, z), V3(0, 0, -1)); s.people.forEach(p => { if (p.state === 'water') p.warm = 1; }); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 150 || i === 190) stick(1, 0); if (i === 153 || i === 194) stick(0, 0); if (i === 240) stick(1, 0); if (i === 360) stick(0, 0); }; Kit.label = i => i < 150 ? 'treading' : i < 240 ? 'treading, stick touched twice' : i < 360 ? 'swimming off' : 'stopped, treading'; return { wet: d.wet }; },
  views: { front: { level: [0, .1, 4.4] }, side: { level: [4.4, .1, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [0, 6, .1], fov: 36 } }, viewNotes: { other: 'from above' }
};
