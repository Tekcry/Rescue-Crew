// Plays every storm without a screen, using the same AI crew that fills empty roles.
// node test/crew.js [squall|storm|monster] [null|pilot|swimmer]   Set V=1 for a running trace.
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim, WEATHER, clamp } = Rescue; let bad = 0;
// A stand-in for a person: slower to react and sloppier than the AI
const sloppy = mate => { const q = []; let last = -9; return s => { q.push([mate.pilot(s), mate.swimmer(s)]); const [p, w] = q.length > 24 ? q.shift() : [{ x: 0, y: 0, yaw: 0, up: 0 }, { x: 0, y: 0, winch: 0, grab: false }], n = Math.sin(s.t * 1.7) * .22; const grab = w.grab && s.t - last > 1.5; if (grab) last = s.t; return [{ ...p, x: clamp(p.x + n, -1, 1), y: clamp(p.y - n, -1, 1) }, { ...w, grab }]; }; }; // people do not press twice in a row
function run(w, hold, who) {
  const s = new Sim(w, { hold }), ai = new Mate(), man = sloppy(new Mate()); let grip = 1, clear = 99, slips = 0, n = 0;
  while (!s.over && n++ < 60 * 560) {
    const h = man(s), p = who === 'pilot' ? h[0] : ai.pilot(s), a = who === 'swimmer' ? h[1] : ai.swimmer(s); s.step({ pilot: p, swim: { x: a.x, y: a.y }, grab: a.grab, winch: a.winch });
    grip = Math.min(grip, s.grip); clear = Math.min(clear, s.above); for (const e of s.events) if (e.type === 'slip') slips++; s.events.length = 0; if (!isFinite(s.swimmer.f.c.x)) { console.log('NaN'); bad++; break; }
    if (process.env.V && n % 180 === 0) console.log((n / 60).toFixed(0), 'heli', s.heli.pos.toArray().map(v => v.toFixed(1)).join(), s.swimmer.mode, 'L', s.L.toFixed(1), 'grip', s.grip.toFixed(2), s.target() ? s.target().d.name + ' ' + s.target().dist.toFixed(1) : '-');
  }
  const ok = s.over === 'done' && s.saved >= s.people.length - 1; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', w.padEnd(8), hold ? 'hover hold' : 'fight wind', ('person: ' + (who || 'none')).padEnd(16), s.over, `${s.saved}/${s.people.length} in ${(n / 60).toFixed(0)} s, lowest grip ${grip.toFixed(2)}, dropped ${slips}, lowest height ${clear.toFixed(1)} m, airframe ${s.hull.toFixed(2)}`);
}
for (const w of process.argv[2] ? [process.argv[2]] : Object.keys(WEATHER)) for (const hold of [true, false]) for (const who of [null, 'pilot', 'swimmer']) if (!process.argv[3] || process.argv[3] === String(who)) run(w, hold, who);
process.exit(bad ? 1 : 0);
