// With nobody flying: how the wind swings and what the sea does with people and wrecks left in it
// node test/drift.js [trawler|tanker|rig] [squall|storm|monster] [seconds]
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..'), warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, [, , M = 'trawler', W = 'storm', secs = 300] = process.argv; let bad = 0; const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++; };
Dice.seed(7); const s = new Sim(W, { mission: M, hold: true }), idle = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, swim: { x: 0, y: 0 } };
const p0 = s.people.map(d => d.f.c.clone()), a0 = Math.atan2(s.meanWind.z, s.meanWind.x), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); let lo = 99, hi = 0, la = 9, ha = -9, lost = {};
while (s.t < +secs && !s.over) { s.step(idle); s.events.length = 0; const sp = Math.hypot(s.meanWind.x, s.meanWind.z), a = wrap(Math.atan2(s.meanWind.z, s.meanWind.x) - a0); lo = Math.min(lo, sp); hi = Math.max(hi, sp); la = Math.min(la, a); ha = Math.max(ha, a);
  if (!isFinite(s.heli.pos.x) || s.people.some(d => !isFinite(d.f.c.x))) { say(false, 'NaN at ' + s.t.toFixed(1)); process.exit(1); } for (const d of s.people) if (d.state === 'lost' && !lost[d.name]) lost[d.name] = s.t; }
const w = s.wx.wind, turn = (ha - la) * 57.3;
say(hi - lo > w * .25 && turn > 20, `${M} ${W}: steady wind runs from ${lo.toFixed(1)} to ${hi.toFixed(1)} m/s (nominal ${w}) and swings through ${turn.toFixed(0)} degrees`);
s.people.forEach((d, i) => console.log('    ', (d.name || '').padEnd(9), d.state.padEnd(6), 'moved', d.f.c.distanceTo(p0[i]).toFixed(0).padStart(4), 'm, warm', d.warm.toFixed(2), lost[d.name] ? 'lost at ' + lost[d.name].toFixed(0) + ' s' : ''));
const wet = s.people.filter((d, i) => (d.state === 'water' || d.state === 'lost') && !d.g), far = wet.filter(d => d.f.c.distanceTo(p0[s.people.indexOf(d)]) > 25 || d.state === 'lost');
if (M !== 'flood' && wet.length) say(far.length >= wet.length * .5, `${far.length} of ${wet.length} people in the water were carried well away or lost`);
process.exit(bad ? 1 : 0);
