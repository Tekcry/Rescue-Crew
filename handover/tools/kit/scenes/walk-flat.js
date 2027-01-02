// On foot on a flat roof (the school). Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('walk-flat', 'On foot on a flat roof', 'flood', F.roof('school', -4, 1, '1, 0'), 'walk', F.GO);
