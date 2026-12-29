// A lost swimmer or helicopter comes back after half a minute. Everyone lost at once ends the rescue.
// node test/respawn.js [mission]
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..'), warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim, MISSIONS } = Rescue; let bad = 0; const say = (ok, m, t) => { console.log(ok ? 'ok  ' : 'FAIL', m.padEnd(9), t); if (!ok) bad++; };
const play = (s, sec, done, still) => { const a = s.ai || (s.ai = [0, 1, 2, 3].map(() => new Mate())), t0 = s.t; while (s.t - t0 < sec && !s.over) { const p = a[3].pilot(s), crew = s.swimmers.map((d, i) => { const o = still ? { x: 0, y: 0 } : s.as(d, () => a[i].swimmer(s)); return { ...o, swim: { x: o.x, y: o.y } }; }); s.step({ pilot: p, winch: p.winch, line: p.line, jet: p.jet, crew }); s.events.length = 0; if (!isFinite(s.heli.pos.x + s.swimmers[0].f.c.x)) { say(false, s.M?.name || '', 'NaN'); return false; } if (done && done()) return s.t - t0; } return done ? null : s.t - t0; };
const out = s => s.swimmers[0].mode === 'free' || s.swimmers[0].mode === 'off';
for (const m of process.argv[2] ? [process.argv[2]] : Object.keys(MISSIONS)) {
  // the helicopter goes down while a swimmer is out
  let s = new Sim('squall', { hold: true, mission: m }); let t = play(s, 200, () => out(s)); say(t !== null, m, `swimmer out after ${t && t.toFixed(0)} s`);
  s.seat(s.people[1], true); s.ditch(); say(!s.over && s.aboard === 0 && s.people[1].state === 'water', m, 'crash with a swimmer out: rescue goes on, passenger back in the water'); s.swimmers[0].own.grip = 1; for (const d of s.people) d.warm = 1;
  t = play(s, 32, () => s.downT === null); say(t > 29 && t < 31, m, `new helicopter after ${t && t.toFixed(1)} s, airframe ${s.hull}, fuel ${(s.fuel / s.fuelMax).toFixed(2)}`); play(s, 4); say(s.over || s.heli.v.length() < 30 && s.above > 2 && s.hull > .9, m, `and it flies: ${s.above.toFixed(0)} m up`);
  // a swimmer dies
  s = new Sim('squall', { hold: true, mission: m }); play(s, 200, () => out(s)); const d = s.swimmers[0]; s.die(d); say(!s.over, m, 'swimmer dead, pilot alive: rescue goes on'); t = play(s, 32, () => d.mode !== 'dead'); say(t > 29 && t < 31, m, `swimmer back after ${t && t.toFixed(1)} s, ${d.mode === 'free' ? 'at the base' : 'in the helicopter'}`);
  if (s.base) { t = play(s, 150, () => s.seated(d)); say(t !== null, m, `picked up from the base after ${t && t.toFixed(0)} s${t === null ? ` ${d.mode} gap ${s.doorGap(d).toFixed(1)} heli ${s.heli.pos.toArray().map(v => v.toFixed(0))} at ${d.f.c.toArray().map(v => v.toFixed(0))} on ${d.g && (d.g.kind || d.g.id)}` : ''}`); } t = play(s, 240, () => out(s)); say(t !== null || !!s.over, m, 'and goes out again');
  // everyone at once
  s = new Sim('squall', { hold: true, mission: m, swimmers: 2 }); play(s, 2); s.ditch(); play(s, .1); say(s.over === 'crew', m, `crash with everyone aboard: ${s.over}`);
  s = new Sim('squall', { hold: true, mission: m, swimmers: 2 }); play(s, 200, () => out(s)); s.die(s.swimmers[0]); play(s, 2, null, true); const alive = s.swimmers.some(d => d.mode !== 'dead'); s.ditch(); play(s, .1, null, true); say(alive && s.over === 'crew', m, `swimmer dead, then the rest go down with the helicopter: ${s.over}`);
}
process.exit(bad ? 1 : 0);
