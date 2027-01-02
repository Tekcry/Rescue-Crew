// Comes off the hook 14 m over the sea.
module.exports = require('./_falls.js')('fall-wire-sea', 'Off the wire 14 m over the sea', { area: 'water', mission: 'trawler', steps: 300, cam: [7, 1.6, 1.5],
  go: `const T = s.boats[0], up = () => d.f.c.y - s.sea.at(d.f.c.x, d.f.c.z, s.t, {}).h; pin = V3(T.pos.x + 45, 22, T.pos.z + 10); go(120); tap(0); go(200); hold(13); let n = 0; while (!(d.mode === 'off' && up() < 14) && n++ < 1500) go(1); hold(13, false); go(90); face = V3(0, 0, 1);`, act: `if (i === 12) s.as(d, () => s.unclip());` });
