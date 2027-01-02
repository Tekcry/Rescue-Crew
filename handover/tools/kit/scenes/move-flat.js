// On a level rig deck: from standing to a walk, a jog, stop, straight back at a walk, a turn to the side.
module.exports = require('./_move.js')('move-flat', 'Level deck: walk, jog, stop, turn back, turn aside', { mission: 'rig', steps: 300, where: 's => ({ m: s.rig.by.QA, x: -9, y: 0, z: 8.9 })', legs: [[0, 1, 0, .45], [80, 1, 0, 1], [140, 1, 0, 0], [190, -1, 0, .45], [245, 0, -1, .45]] });
