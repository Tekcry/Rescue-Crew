// A flare fired standing on the ship's deck. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('flare-deck', 'Firing a flare, standing on a deck', 'tanker', 's => ({ v: s.tanker, x: 7.3, z: 20, n: [0, 1] })', 'flare', [[3, 1, 0, 0]], { near: 4 });
