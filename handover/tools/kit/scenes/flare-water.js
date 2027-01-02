// A flare fired afloat. Set-up: _water.js.
module.exports = require('./_water.js').make('flare-water', 'Firing a flare in the water', 'trawler', 200, `pin = h.pos.clone(); pin.y = 32; const x = h.pos.x + 25, z = h.pos.z; afloat(d, x, z, 0, -1); go(90); who(d); Kit.act = i => { if (i === 15) tap(3); }; Kit.label = () => 'flares up ' + s.shells.length + ', wet ' + d.wet.toFixed(1); return {};`);
