// Swimming: treading water, front crawl, a turn, stopping. Ported from anim-audit-scenes.js 'swim'.
module.exports = {
  name: 'swim', area: 'water', title: 'Swimming: treading water, front crawl, a turn, stopping',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 480, every: 40,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, h = s.heli; pin = h.pos.clone(); pin.y = 32; const x = h.pos.x + 25, z = h.pos.z; putFree(d, V3(x, s.sea.at(x, z, s.t, {}).h - .4, z), V3(0, 0, -1)); go(60); stick(0, -1); go(50); stick(0, 0); go(150); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 30) stick(0, -1); if (i === 330) stick(1, 0); if (i === 395) stick(0, 0); }; Kit.label = i => (i < 30 ? 'treading' : i < 330 ? 'crawl' : i < 395 ? 'turn' : 'stopped') + ' wet ' + d.wet.toFixed(1); return { wet: d.wet }; },
  views: { front: { level: [0, .9, 4.6] }, side: { level: [4.8, .9, 0] }, back: { level: [0, .9, -4.6] }, other: { level: [7, 2.2, 7], fov: 26 } },
  viewNotes: { other: 'where another swimmer in the water 10 m off would be (nobody else is in this scene)' }
};
