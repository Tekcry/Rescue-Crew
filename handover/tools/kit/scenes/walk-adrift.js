// On foot on the roof of a house that has come off its footings and drifts. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('walk-adrift', 'On foot on the roof of a house adrift', 'flood', "s => { const v = s.town.weak[0]; v.fate.at = s.t; return { v, x: v.hw * .15, z: -v.half * .35, n: [0, 1], wait: (s, v) => v.fate.phase === 2 && s.t - v.fate.t > 16 }; }", 'walk', [[.4, 1, 0, 0], [1.6, 1, 0, .6], [.6, 1, 0, 0], [1.5, -1, 0, .6], [.8, 1, 0, 0]]);
