// A hurt, limp casualty in at the door with the rescuer and to a seat. As casualty-in, with the casualty hurt before they are taken hold of.
const C = require('./casualty-in.js');
module.exports = { ...C, name: 'casualty-in-hurt', title: 'A hurt, limp casualty in at the door', steps: 420, every: 15,
  setup: C.setup.toString().replace('q = pickup(true);', 'q = pickup(true); q.hurt = true; q.down = .5;').replace('s.L > 2.6', 's.L > 3.2').replace('n++ < 500', 'n++ < 900').replace("Kit.label =", "let got = -1; Kit.done = i => { if (q.state === 'aboard' && got < 0) got = i; return got >= 0 && i > got + 50; }; Kit.label =") };
