// The rotor's wind: how people on a deck, a roof and a wreck stand under a hover at different heights. node test/blow.js
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, V = (x, y, z) => new THREE.Vector3(x, y, z); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n, x); };
const still = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, winch: 0, swim: { x: 0, y: 0 } };
// Hover up metres above whoever is on the first deck for ten seconds, the helicopter held in place by hand. Returns falls, the furthest anyone's balance went, and how far they were moved
function hover(mission, up, off = 5, seed = 1) {
  Dice.seed(seed); const s = new Sim('squall', { hold: true, mission }); for (let i = 0; i < 90; i++) s.step(still); const l = s.people.filter(d => d.state === 'deck' && !d.dog && !d.hurt && d.g), d = l[0]; if (!d) return null; let falls = 0, sway = 0, knees = 0, was = 1; const x0 = d.f.c.x, z0 = d.f.c.z, on = s.emit; s.emit = function (k, ...a) { if (k === 'knock' && a[0] === d.f.c) falls++; return on.call(this, k, ...a); };
  for (let i = 0; i < 600; i++) { if (up) { s.heli.pos.set(d.f.c.x - off, d.f.c.y - 1 + up, d.f.c.z); s.heli.v.set(0, 0, 0); s.thrust = 9.81; } s.step(still); if (d.rise < .7 && was >= .7 && !(d.down > 0)) knees++; was = d.rise ?? 1; if (d.sw) sway = Math.max(sway, Math.hypot(d.sw.x, d.sw.z)); }
  return { falls, sway, knees, d, moved: Math.hypot(d.f.c.x - x0, d.f.c.z - z0) };
}
for (const m of ['tanker', 'flood']) {
  const r = {}; for (const up of [0, 16, 12, 10, 9, 8, 7, 5]) { const l = [1, 2, 3].map(q => hover(m, up, 5, q)).filter(Boolean); r[up] = { falls: l.reduce((a, b) => a + b.falls, 0), knees: l.reduce((a, b) => a + b.knees, 0), sway: Math.max(...l.map(b => b.sway)) }; console.log(`     ${m} hover ${up || 'away'}: falls ${r[up].falls}, to their knees ${r[up].knees} in ${l.length * 10} s, most sway ${r[up].sway.toFixed(2)}`); }
  ok(m + ': nobody minds a hover at 12 m or more', r[16].falls <= r[0].falls && r[12].falls <= r[0].falls); ok(m + ': at 9 m they sway but mostly stand', r[9].sway > r[16].sway && r[9].falls <= r[0].falls + 1); ok(m + ': at 7 m they are brought to their knees', r[7].knees >= 1); ok(m + ': at 5 m they are blown over', r[5].falls >= 3); ok(m + ': lower is worse', r[7].falls >= r[9].falls && r[5].falls >= r[9].falls);
}
process.exit(bad ? 1 : 0);
