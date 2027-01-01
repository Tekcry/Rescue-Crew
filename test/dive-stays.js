// Alone as the swimmer with the AI flying: a dive from the step of the skid, tied on, while the helicopter is still far from the next casualty.
// The AI must leave them in the water. It used to wind them straight back out and up under the helicopter. node test/dive-stays.js
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '../js'), warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'pour', 'harm', 'relief', 'ai', 'rig-ai', 'led']) (0, eval)(fs.readFileSync(path.join(js, 'storm', f + '.js'), 'utf8'));
const { Sim } = Rescue; let bad = 0; const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++; };
function game(M, W, solo, seed) { // what main.js does with one person as the swimmer (test/solo-winch.js)
  Dice.seed(seed); const s = new Sim(W, { hold: true, mission: M, plights: false }), pilot = new Mate(); pilot.led = true; pilot.man = solo ? () => true : null;
  const g = { s, pilot, w: 0, run(sec, m = {}) { for (let i = 0; i < sec * 60 && !s.over; i++) { const p = g.stick || pilot.pilot(s), c = { swim: { x: 0, y: 0 }, grab: !!m.grab && !i, clip: false, clipHold: !!m.clipHold, hold: false, handL: false, handR: false, up: !!m.up, float: false, flare: false, winch: m.winch || 0 }; g.w = p.winch || 0;
    s.step(JSON.parse(JSON.stringify({ solo, pilot: { x: p.x, y: p.y, yaw: p.yaw, up: p.up }, crew: [c], swim: c.swim, winch: g.w, line: !!p.line, raft: !!p.raft }))); s.events.length = 0; } return s; } }; return g; }
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
for (const [W, seed] of [['squall', 3], ['storm', 7]]) {
  const g = game('trawler', W, true, seed), s = g.s, d = s.swimmer, high = () => d.f.hip.y - s.sea.at(d.f.c.x, d.f.c.z, s.t, {}).h; g.run(2); let n = 0; while (d.mode !== 'skid' && n++ < 60) g.run(.1, { grab: true });
  const t = s.target(), far = t ? flat(t.d.f.c, s.heli.pos) : 0; n = 0; while (!d.own.dive && d.mode === 'skid' && n++ < 200) g.run(1 / 60, { grab: n % 40 === 1, up: true }) /* the dive is the go-out button held (owner, 1 Jan): was clipHold. Pressed again every 40 steps, because the first press lands inside the half second after stepping out when the button is locked */; const dived = !!d.own.dive, from = high(), tied = s.lead === d || d.mode === 'off';
  if (!(dived && far > 18 && tied)) { say(false, `${W} seed ${seed}: a dive from the step, tied on, over 18 m from the casualty, to try it with (dived ${dived}, ${far.toFixed(1)} m, mode ${d.mode})`); continue; }
  n = 0; while (d.wet < .3 && d.mode !== 'dead' && n++ < 600) g.run(1 / 60); const inT = s.t, L0 = s.L; let top = -9, wound = 0, ups = 0, lowL = L0;
  for (let i = 0; i < 480 && d.mode !== 'dead'; i++) { g.run(1 / 60); if (g.w < -.2 && d.wet > .3) ups++; top = Math.max(top, high()); lowL = Math.min(lowL, s.L); } wound = L0 - lowL;
  say(d.mode !== 'dead' && top < 1.2 && wound < 3 && !ups, `${W} seed ${seed}: dived from ${from.toFixed(1)} m with the helicopter ${far.toFixed(1)} m from the casualty, and stayed in the water for the next 8 s (highest ${top.toFixed(1)} m above the sea, ${wound.toFixed(1)} m of wire wound in of ${L0.toFixed(1)}, the AI asked to wind in on ${ups} steps while they were in the water${d.mode === 'dead' ? ', DEAD' : ''})`);
  if (d.mode === 'dead') continue; const L1 = s.L; g.run(2, { winch: -1 }); say(s.L < L1 - 2, `${W} seed ${seed}: their own "winch up" button still lifts them (${L1.toFixed(1)} to ${s.L.toFixed(1)} m of wire in 2 s)`);
  g.run(60); say(d.mode !== 'dead' && !s.over, `${W} seed ${seed}: and the rescue goes on for the next minute (${d.mode}, ${s.L.toFixed(1)} m of wire out, helicopter ${(s.target() ? flat(s.target().d.f.c, s.heli.pos) : 0).toFixed(1)} m from the next casualty)`);
}
process.exitCode = bad ? 1 : 0;
