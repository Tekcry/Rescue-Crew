// Plays every mission in every storm without a screen, using the same AI crew that fills empty roles.
// node test/crew.js [squall|storm|monster|all] [null|pilot|swimmer|any] [trawler|tanker|fleet|collision]   Set V=1 for a running trace.
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'ships', 'ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim, WEATHER, MISSIONS, clamp } = Rescue; let bad = 0;
// A stand-in for a person: slower to react and sloppier than the AI
const sloppy = mate => { const q = []; let last = -9; return s => { q.push([mate.pilot(s), mate.swimmer(s)]); const [p, w] = q.length > 24 ? q.shift() : [{ x: 0, y: 0, yaw: 0, up: 0 }, { x: 0, y: 0, winch: 0, grab: false, clip: false, hold: false }], n = Math.sin(s.t * 1.7) * .22; const go = s.t - last > 1.5, grab = w.grab && go, clip = w.clip && go; if (grab || clip) last = s.t; return [{ ...p, x: clamp(p.x + n, -1, 1), y: clamp(p.y - n, -1, 1) }, { ...w, grab, clip }]; }; }; // people do not press twice in a row
function run(w, hold, who, mission) {
  const s = new Sim(w, { hold, mission }), ai = new Mate(), man = sloppy(new Mate()); let grip = 1, clear = 99, slips = 0, n = 0, on = 0, trips = 0, falls = 0, pad = false, foot = 0; const T0 = Date.now();
  while (!s.over && n++ < 60 * (+process.env.MAXT || 560)) {
    const h = man(s), p = who === 'pilot' ? h[0] : ai.pilot(s), a = who === 'swimmer' ? h[1] : ai.swimmer(s); s.step({ pilot: p, swim: { x: a.x, y: a.y }, grab: a.grab, clip: a.clip, hold: a.hold, winch: a.winch }); if (s.loose && s.swimmer.g) foot += 1 / 60; if (s.onPad && !pad) trips++; pad = s.onPad;
    grip = Math.min(grip, s.grip); clear = Math.min(clear, s.above); for (const e of s.events) { if (e.type === 'slip') slips++; if (e.type === 'grab') on++; if (e.type === 'knock') falls++; } s.events.length = 0; if (!isFinite(s.swimmer.f.c.x)) { console.log('NaN'); bad++; break; }
    if (process.env.V && n % 180 === 0) console.log((n / 60).toFixed(0), 'heli', s.heli.pos.toArray().map(v => v.toFixed(1)).join(), s.swimmer.mode, 'L', s.L.toFixed(1), 'grip', s.grip.toFixed(2), s.target() ? s.target().d.name + ' ' + s.target().dist.toFixed(1) : '-', s.people.map(d => d.state.slice(0, 4)).join(' '), s.tanker ? 'k ' + s.tanker.k.toFixed(2) + ' tilt ' + (s.tanker.tilt * 57).toFixed(0) + ' cargo ' + s.tanker.cargo.length + ' at ' + s.tanker.local(s.swimmer.f.c, new THREE.Vector3()).toArray().map(v => v.toFixed(0)) + ' hook ' + s.tanker.local(s.hook, new THREE.Vector3()).toArray().map(v => v.toFixed(0)) : '', s.loose ? 'gap ' + s.hookGap().toFixed(1) + (s.tow ? ' leading ' + s.tow.name : '') + (s.hung ? ' hung ' + s.hung.name : '') + (s.swimmer.g ? ' standing' : ' wet ' + s.swimmer.wet.toFixed(1)) : '');
  }
  const brutal = s.base && w === 'monster' && !hold && who; // a clumsy player, giant waves and no hover hold: half is a good day
  const ok = brutal ? s.over !== 'crash' && s.saved >= s.people.length / 2 : s.over === 'done' && s.saved >= s.people.length - (s.base ? 2 : 1); if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', mission.padEnd(9), w.padEnd(8), hold ? 'hover hold' : 'fight wind', ('person: ' + (who || 'none')).padEnd(16), s.over, `${s.saved}/${s.people.length} in ${(n / 60).toFixed(0)} s, lowest grip ${grip.toFixed(2)}, dropped ${slips}, lowest height ${clear.toFixed(1)} m, airframe ${s.hull.toFixed(2)}${s.base ? `, ${trips} trips, ${foot.toFixed(0)} s on foot, ${falls} falls` : ''}, ${((Date.now() - T0) / n).toFixed(2)} ms a step`);
}
const [, , W0, who0, m0] = process.argv, any = v => !v || v === 'all' || v === 'any';
for (const m of any(m0) ? Object.keys(MISSIONS) : [m0]) for (const w of any(W0) ? Object.keys(WEATHER) : [W0]) for (const hold of process.env.HOLD ? [process.env.HOLD === "1"] : [true, false]) for (const who of [null, 'pilot', 'swimmer']) if (any(who0) || who0 === String(who)) run(w, hold, who, m);
process.exit(bad ? 1 : 0);
