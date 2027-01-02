// Standing still on a pitched roof. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('stand-pitched', 'Standing on a pitched roof', 'flood', F.roof('w1', 2.4, 0, '0, 1'), 'walk', [[4, 1, 0, 0]], { near: 4 });
