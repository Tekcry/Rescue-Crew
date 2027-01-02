// Down a rig flight: a walk with a hand to the rail, then the stick right over.
module.exports = require('./_move.js')('move-stairs-down', 'Down a flight: walk with a hand on the rail, then run', { mission: 'rig', steps: 260, where: 's => { const m = s.rig.by.S2a; return { m, x: .2, y: m.rise, z: m.half - m.land + .6 }; }', legs: [[0, 0, -1, .4], [190, 0, -1, 1]] });
