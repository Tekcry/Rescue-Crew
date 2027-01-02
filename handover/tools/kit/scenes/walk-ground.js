// On foot on the ground: the flood relief hill. Set-up: _foot.js.
const F = require('./_foot.js');
module.exports = F.make('walk-ground', 'On foot on the ground, the flood hill', 'flood', "s => ({ v: s.decks.find(v => v.kind === 'hill'), x: -9, z: 10, n: [0, 1] })", 'walk', F.GO, { near: -5 });
