// Knocked flat and sliding along a deck, or carried by flood water: can the player still steer, and catch hold of something?  node test/swept.js
const fs = require('fs'), path = require('path'); console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js');
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, V = (x, y, z) => new THREE.Vector3(x, y, z), idle = { x: 0, y: 0, yaw: 0, up: 0 }; let bad = 0;
const say = (ok, name, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, more); };
const go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const o = f(i) || {}; s.step({ pilot: idle, swim: { x: 0, y: 0 }, winch: 0, ...o }); s.events.length = 0; } };
function drop(s, p, high = 14) { const sw = s.swimmer; sw.mode = 'free'; sw.seat = null; s.lead = null; s.hookAt = null; s.hook.w = 1 / s.hook.m; for (const q of [sw.p.hL, sw.p.hR]) q.w = 1 / q.m; sw.place(p, V(0, 0, -1)); s.heli.pos.set(p.x - 2.92, p.y + high, p.z); s.heli.v.set(0, 0, 0); s.holdAt.copy(s.heli.pos); s.alt = s.heli.pos.y; s.hoistNow.set(p.x, p.y + high + 1.5, p.z); s.L = high; s.cable.forEach((c, i) => { c.x = p.x; c.y = p.y + high + 1.5 - high * (i + 1) / 16; c.z = p.z; c.vx = c.vy = c.vz = 0; }); }
// thrown down beside the rail and sent sliding along it
function slide(inp) {
  Dice.seed(3); const s = new Sim('squall', { mission: 'tanker' }), T = s.tanker, sw = s.swimmer; go(s, 5); const z0 = -30, x0 = T.width(z0) - 1.5; drop(s, T.world(x0, 1, z0, V())); go(s, 90);
  const along = V(0, 0, 1).applyQuaternion(T.q), from = T.local(sw.f.c, V()).clone(); s.as(sw, () => s.knock(sw, along.clone().multiplyScalar(6.5), 2.2)); let held = 0, n = 0;
  go(s, 150, () => { n++; if (s.as(sw, () => s.rail.L || s.rail.R)) held++; return inp; }); const to = T.local(sw.f.c, V());
  return { at: sw.f.c.clone(), dz: to.z - from.z, dx: to.x - from.x, held: held / n, down: sw.down > 0, grip: sw.own.grip };
}
{ const a = slide({}), b = slide({ handL: true, handR: true }), c = slide({ swim: { x: -1, y: 0 } }), d = slide({ swim: { x: 1, y: 0 } });
  say(a.dz > 3.5 && /* 4.01 m when this was written with its limit at 4, 3.96 m since people no longer press through each other (074c52c5) */ a.held === 0, 'knocked down with no input: slides along the deck', `${a.dz.toFixed(1)} m along, ${a.dx.toFixed(1)} m across`);
  say(b.held > .5 && b.dz < a.dz * .6, 'holding both hands while sliding catches the rail', `${b.dz.toFixed(1)} m along instead of ${a.dz.toFixed(1)}, on the rail ${(b.held * 100).toFixed(0)}% of the time, grip ${b.grip.toFixed(2)}`);
  const sep = c.at.distanceTo(d.at); say(sep > 1 && sep < 9, 'the stick still steers a sliding body a little', `ends ${sep.toFixed(1)} m apart when pushed opposite ways, ${c.at.distanceTo(a.at).toFixed(1)} m from where no input leaves it`); }
{ // in flood water beside a lamp post or a roof: an arm round it stops the current taking you
  const run = hold => { Dice.seed(3); const s = new Sim('storm', { mission: 'flood', hold: true }), sw = s.swimmer, T = s.town; go(s, 5); const d = T.decks.find(k => k.type === 'pole') || T.decks.find(k => k.type === 'tree'), lv = T.level(s.t), p = V(d.pos.x + .5, lv + .2, d.pos.z - 1.6);
    drop(s, p, 20); go(s, 30); const z0 = sw.f.c.z; let held = 0, run = 0; go(s, 600, () => { const c = sw.f.c; run += s.sea.at(c.x, c.z, s.t, {}).vz / 60; if (s.as(sw, () => s.rail.L || s.rail.R)) held++; return hold ? { handL: true, handR: true } : {}; }); return { dz: sw.f.c.z - z0, held: held / 600, run, type: d.type, wet: sw.wet }; };
  const a = run(false), b = run(true);
  say(a.dz > a.run * .4 && a.dz > b.dz * 3, 'in the flood with no input: carried down the street', `${a.dz.toFixed(1)} m in 10 s, the water itself ran ${a.run.toFixed(1)} m, holding on ${b.dz.toFixed(1)} m`); /* against the water's own run there, not a typed 6 m: the body is carried at 0.47 of it since its proportions changed (451502e1), 0.57 before */
  say(b.held > .7 && Math.abs(b.dz) < 3, `holding on to a ${b.type} in the current`, `moved ${b.dz.toFixed(1)} m in 10 s, holding ${(b.held * 100).toFixed(0)}% of the time`); }
process.exit(bad ? 1 : 0);
