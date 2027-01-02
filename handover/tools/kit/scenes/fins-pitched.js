// Fins still on, walking on a pitched roof. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('fins-pitched', 'Fins on, walking on a pitched roof', 'flood', F.roof('w1', 2.4, -4, '0, 1', ', fins: true'), 'walk', [[1.6, 1, 0, .6], [.8, 0, 1, .6], [.4, 1, 0, 0]], { near: 4 });
