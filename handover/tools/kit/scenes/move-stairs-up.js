// Up a rig flight: a walk, then the stick right over.
module.exports = require('./_move.js')('move-stairs-up', 'Up a flight: walk, then run', { mission: 'rig', steps: 260, where: 's => { const m = s.rig.by.S2a; return { m, x: 0, y: 0, z: -m.half + m.land - .7 }; }', legs: [[0, 0, 1, .4], [170, 0, 1, 1]] });
