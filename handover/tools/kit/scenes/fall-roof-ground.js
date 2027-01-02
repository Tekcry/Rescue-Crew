// Off the roof of the tanker's deckhouse, awake, 8 m down to the steel deck. (No roof in the flood town stands over dry ground.)
module.exports = require('./_falls.js')('fall-roof-ground', 'Off the deckhouse roof, 8 m down on to the steel deck', { area: 'deck', mission: 'tanker', steps: 260, deck: 2.5, cam: [6.5, 1.2, 1.5],
  go: `const T = s.tanker; go(30); pin = V3(T.pos.x + 70, T.pos.y + 50, T.pos.z); loose(d); face = V3(0, 0, -1).applyQuaternion(T.q); d.place(T.world(6, 9, 61.3, V3(0, 0, 0)), face); still(d, T.velAt(d.f.c, V3(0, 0, 0)).addScaledVector(face, 2.4));` });
