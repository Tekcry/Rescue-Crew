// Down the slide rope over the upturned hull. Set-up: _down.js.
module.exports = require('./_down.js').make('rope-hull', 'Down the slide rope to the upturned hull', 'trawler', "s => ({ at: () => { const b = s.boats[0], v = b.keel; return v ? v.world(0, v.skin(0, 0), 0, V3(0, 0, 0)) : V3(b.pos.x, b.pos.y + 1, b.pos.z); } })", 'rope');
