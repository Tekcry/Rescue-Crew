// On foot on a flat oil rig deck (the helideck). Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('walk-rig', 'On foot on an oil rig deck', 'rig', F.rig('H', -7, 3, '1, 0'), 'walk', F.GO);
