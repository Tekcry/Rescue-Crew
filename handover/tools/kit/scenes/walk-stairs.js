// Up a stair on the oil rig and back down. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('walk-stairs', 'Up a stair on the oil rig, and down', 'rig', F.rig('S1a', 0, -6.9, '0, 1'), 'walk', [[.3, 1, 0, 0], [3.2, 1, 0, .6], [.6, 1, 0, 0], [2.4, -1, 0, .6], [.4, 1, 0, 0]]);
