// One sim boot for NEW tests (SPEEDUP-AUDIT item 5). Old tests each carry their own copy of these lines; they are left alone until the open branches are merged.
//   const { Sim, V, go, say, done } = require('./lib/boot.js')();            the storm sim files every sea test loads
//   const B = require('./lib/boot.js')({ more: ['storm/rig', 'storm/town'] }); further game files, in order
//   GAME=<another checkout> node test/x.js   takes the game's files from there (a branch not merged yet) and the test from here
const fs = require('fs'), path = require('path');
const BASE = ['storm/sim', 'storm/limp', 'storm/ships', 'storm/rails', 'storm/seats', 'storm/wash', 'storm/ai'];
module.exports = (o = {}) => {
  const root = (process.env.GAME || path.join(__dirname, '..', '..')).replace(/[\\/]*$/, '');
  if (!globalThis.Rescue || !globalThis.Rescue.Sim) { console.warn = () => {}; require(path.join(root, 'js/math.js')); require(path.join(root, 'js/water.js')); globalThis.THREE = require(path.join(root, 'vendor/three.min.js')); }
  const had = globalThis.__bootHad || (globalThis.__bootHad = new Set());
  for (const f of [...(o.files || BASE), ...(o.more || [])]) { if (had.has(f)) continue; had.add(f); (0, eval)(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8')); }
  let bad = 0; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), idle = { x: 0, y: 0, yaw: 0, up: 0 }, still = { swim: { x: 0, y: 0 } };
  // go(sim, steps, f): steps the sim with nobody touching anything unless f(i) says otherwise; fuel kept full so a long test does not end the rescue
  const go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const c = f(i) || {}; s.step({ pilot: idle, winch: 0, ...c, crew: [0, 1, 2].map(k => ({ ...still, ...(c.crew && c.crew[k] || {}) })) }); s.events.length = 0; s.fuel = 400; } };
  const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++; return ok; };
  return { root, Rescue, Sim: Rescue.Sim, Dice: globalThis.Dice, V, go, say, idle, still, get bad() { return bad; }, done: () => { console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0); } };
};
