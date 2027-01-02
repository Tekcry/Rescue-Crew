// The AI pilot LANDS at the drop-off, people get out once it is down, it waits until they are clear and no longer, and parked with the lever down the lift (and so the wash) falls to a tenth (js/storm/ships.js LAND, padGap, padBusy; js/storm/seats.js resting).
// An AI crew plays until its first drop-off is over. node test/ai-lands.js
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..', 'js'); console.warn = () => {}; require(path.join(js, 'math.js')); require(path.join(js, 'water.js')); globalThis.THREE = require(path.join(__dirname, '..', 'vendor/three.min.js'));
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai', 'led']) (0, eval)(fs.readFileSync(path.join(js, 'storm', f + '.js'), 'utf8'));
let bad = 0; const say = (ok, t, x = '') => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (x ? ' (' + x + ')' : '')); }, G = 9.81;
function run(M, W, seed, sec = 420) { Dice.seed(seed); const s = new Rescue.Sim(W, { hold: true, mission: M, plights: false }), pilot = new Mate(), man = new Mate(), out = new Map(), r = { outs: 0, drop: [], fell: 0, parks: 0, parked: 0, low: 1, blown: 0, wait: 0, leftWith: 0 }; let was = false, t0 = 0, lastOut = 0, done = false;
  for (let i = 0; i < sec * 60 && !s.over && !done; i++) { const p = pilot.pilot(s), a = s.as(s.swimmer, () => man.swimmer(s)); s.step(JSON.parse(JSON.stringify({ solo: true, pilot: { x: p.x, y: p.y, yaw: p.yaw, up: p.up }, crew: [{ ...a, swim: { x: a.x, y: a.y }, winch: 0 }], swim: { x: a.x, y: a.y }, winch: p.winch || 0, line: !!p.line, raft: !!p.raft }))); s.events.length = 0;
    const b = s.base, pad = b.world(0, 0, b.pad, new THREE.Vector3()), gap = s.heli.pos.y - pad.y, on = !!s.parked && s.parked.v === b; if (on && !was) { r.parks++; t0 = s.t; } if (on && s.t - t0 > 3) r.low = Math.min(r.low, s.thrust / G);
    if (!on && was) { r.parked += s.t - t0; r.wait = s.t - lastOut; r.leftWith = s.people.filter(d => d.state === 'aboard').length; if (r.outs) done = true; } was = on; if (r.outs && !on && !s.rig && gap > 8) done = true; if (s.rig && r.outs && s.t - lastOut > 12) done = true;
    for (const d of s.people) { if (d.state === 'leaving' && !out.has(d)) { out.set(d, 1); r.outs++; lastOut = s.t; r.drop.push(gap - 2.62); } if (out.get(d) === 1 && d.state === 'safe' && d.down > 0 && !d.hurt) { out.set(d, 2); r.fell++; } if (out.has(d)) r.blown = Math.max(r.blown, d.blown || 0); } }
  r.most = r.drop.length ? Math.max(...r.drop) : 9; r.t = s.t; return r; }
for (const [M, W, seed, where] of [['flood', 'storm', 2, 'the hill'], ['tanker', 'storm', 3, 'the rock']]) { const r = run(M, W, seed), who = `${M} ${W}, on ${where}`;
  say(r.parks >= 1, `${who}: the AI pilot lands at the drop-off`, `${r.parks} time${r.parks === 1 ? '' : 's'}, ${r.parked.toFixed(0)} s on the pad`);
  say(r.outs > 0 && r.most < .15, `${who}: people get out once it is down, not from a hover`, `${r.outs} out, skids at most ${r.most.toFixed(2)} m over the pad as they did`);
  say(r.fell === 0, `${who}: nobody who got out went down`, r.fell + ' did');
  say(r.low < .15, `${who}: parked, its lift and wash fall to about a tenth`, `${(r.low * 100).toFixed(0)}% of its weight`);
  say(r.leftWith === 0 && r.wait < 10, `${who}: it lifts off with the cabin empty, and does not wait long`, `${r.wait.toFixed(0)} s after the last one got out, ${r.leftWith} still aboard`); }
{ const r = run('rig', 'storm', 4), who = 'rig storm, on the support ship'; say(r.outs > 0 && r.most < 1 && r.fell <= 1, `${who}: in a big sea it comes down to the deck and they step out with the skids under a metre up, landed or not`, `${r.outs} out, skids at most ${r.most.toFixed(2)} m up, landed ${r.parks} time${r.parks === 1 ? '' : 's'}, ${r.fell} went down`); }
{ // the rule for somebody flying it themselves: parked with the lever let go, the lift eases to a tenth; any power takes it off
  Dice.seed(2); const s = new Rescue.Sim('storm', { hold: true, mission: 'flood', plights: false }); say(Math.abs(Rescue.LAND.down - 2) < 1e-9 && Rescue.LAND.hover === 4.4, 'the numbers are in Rescue.LAND', JSON.stringify(Rescue.LAND));
  s.hung = { f: { c: s.heli.pos } }; say(s.padGap() === Rescue.LAND.hover, 'with somebody on the hook it waits at the hover height'); s.hung = null; }
process.exit(bad ? 1 : 0);
