// Thrown at a wall at 8 m/s: winded, the grip gone, and the fall goes on down the wall into the water.
module.exports = require('./_falls.js')('fall-wall-water', 'Into a wall at 8 m/s, winded, and down it into the water', { area: 'flood', mission: 'flood', steps: 240, cam: [6, 1, -2.5],
  go: `const R = s.town.by.church; go(30); pin = V3(R.pos.x + 60, R.pos.y + 45, R.pos.z + 60); loose(d); face = V3(-1, 0, 0).applyQuaternion(R.q); d.place(R.world(R.hw + 3.2, -1.4, 0, V3(0, 0, 0)), face); d.own.grip = 1; still(d, V3(face.x * 8, 1.5, face.z * 8));` });
