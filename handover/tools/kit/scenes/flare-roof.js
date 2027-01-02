// A flare fired on a roof. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('flare-roof', 'Firing a flare on a roof', 'flood', F.roof('school', 0, 1, '1, 0'), 'flare', [[3, 1, 0, 0]], { near: 4 });
