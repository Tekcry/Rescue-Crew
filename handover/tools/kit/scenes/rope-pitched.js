// Down the slide rope on to a pitched iron roof (the two storey house). Set-up: _down.js.
module.exports = require('./_down.js').make('rope-pitched', 'Down the slide rope to a pitched roof', 'flood', "s => ({ v: s.town.by.w1, x: s.town.by.w1.hw * .45, z: 0 })", 'rope');
