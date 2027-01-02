// On foot on a pitched iron roof: along the slope, up it, and down. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('walk-pitched', 'On foot on a pitched roof: along, up and down', 'flood', F.roof('w1', 2.6, -4, '0, 1'), 'walk', [[.4, 1, 0, 0], [1.5, 1, 0, .6], [.9, 0, 1, .6], [.4, 1, 0, 0], [.9, 0, -1, .6], [.6, 1, 0, 0]]);
