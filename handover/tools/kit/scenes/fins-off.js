// Fins come off after three seconds on a roof (they step out of the door wearing them). Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('fins-off', 'Fins off, on a roof', 'flood', F.roof('school', -2, 1, '1, 0', ', fins: true'), 'walk', [[3.2, 1, 0, 0], [1.2, 1, 0, .5], [.4, 1, 0, 0]], { near: 4 });
