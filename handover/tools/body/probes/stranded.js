// node stranded.js ROOT [mission] : the mission-end gap of sim.js (rules: "done" needs every living swimmer seated, or stood at base beside a PARKED helicopter).
// Built on purpose, no luck in it: the first swimmer dies at 60 s (their relief comes to base, the one relief a storm has); the helicopter is lost the moment that relief stands at base, not yet aboard.
// After the loss the swimmer is given no input. No relief is left to send, the living swimmer stands at base, the helicopter is a wreck: the rescue cannot end. Prints how it stands at 1200 s.
const fs = require('fs'), path = require('path'), js = path.resolve(process.argv[2]), mission = process.argv[3] || 'trawler';
const warn = console.warn; console.warn = () => {}; require(path.join(js, 'js/math.js')); require(path.join(js, 'js/water.js')); globalThis.THREE = require(path.join(js, 'vendor/three.min.js')); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai', 'led']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue; Dice.seed(+process.env.SEED || 1); const s = new Sim('storm', { hold: true, mission }), ai = new Mate(); let n = 0, killed = false, ditched = false, last = '';
const how = () => s.swimmers.map(d => d.mode + (d.g === s.base ? ' at base' : d.g ? ' on a deck' : '')).join(', ');
while (!s.over && n++ < 60 * 1200) { const p = ditched ? { x: 0, y: 0, yaw: 0, up: 0, winch: 0 } : ai.pilot(s), a = ditched && !process.env.AISWIM ? { x: 0, y: 0 } : ai.swimmer(s); /* after the loss the swimmer stands still, as a person might; AISWIM=1 lets the AI swimmer carry on (it walks into the sea and dies, which ends it) */
  s.step({ pilot: p, swim: { x: a.x, y: a.y }, grab: a.grab, clip: a.clip, handL: a.handL, handR: a.handR, hold: a.hold, clipHold: a.clipHold, float: a.float, flare: a.flare, winch: p.winch, line: p.line, raft: p.raft, jet: p.jet }); s.events.length = 0;
  if (!killed && s.t > 60) { killed = true; s.die(s.swimmers[0]); }
  if (process.env.V && how() !== last) { last = how(); console.log(s.t.toFixed(0), last, 'parked', !!s.parked, 'reliefT', s.reliefT); }
  if (!ditched && killed && s.swimmers.some(d => d.mode === 'free' && d.g === s.base)) { ditched = true; console.log('helicopter lost at', s.t.toFixed(0), 's: swimmers', how(), '| reliefs used', s.reliefs || 0, '| relief coming', s.reliefT != null); s.ditch(); } }
console.log(mission, s.over ? 'ENDED "' + s.over + '" at ' + s.t.toFixed(0) + ' s' : 'NOT ENDED at ' + s.t.toFixed(0) + ' s', '| helicopter down', s.downT !== null, '| relief coming', s.reliefT != null, '| swimmers', how(), '| people', s.people.map(d => d.state).join(','));
