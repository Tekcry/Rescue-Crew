// Dragging somebody who cannot walk along a rig deck: light stick, then the full stick, then stop
module.exports = require('./_move.js')('move-drag', 'Dragging somebody hurt: light stick, full stick, stop', { mission: 'rig', steps: 400, lead: true, hurt: true, where: 's => ({ m: s.rig.by.QA, x: -8, y: 0, z: 8.9 })', legs: [[0, 1, 0, 0], [15, 1, 0, .4], [130, 1, 0, 1], [360, 0, 0, 0]] });
