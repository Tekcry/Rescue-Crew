// The helicopter lost with no relief left and somebody of the crew still alive: the rescue must end, not hang.   node test/stranded.js
// Built on purpose, no luck in it: the first swimmer dies at 60 s (in a storm their relief comes to base, the one relief a storm has); the helicopter is lost the moment that relief stands at base.
// After the loss nobody touches a control. Before this rule the rescue never ended: "done" needs a PARKED helicopter beside the swimmer at base, and "crew" needs every swimmer dead.
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai', 'led']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue; let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t); };
const idle = { x: 0, y: 0, yaw: 0, up: 0, winch: 0 };
// one rescue: flown by the AI until the helicopter is lost (when: s => true), then nobody touches anything for `after` seconds. Returns how it stood at the loss and at the end
function run(weather, mission, seed, when, after, kill = true, opt = {}) {
  Dice.seed(seed); const s = new Sim(weather, { hold: true, mission, ...opt }), ai = new Mate(); let n = 0, killed = !kill, lost = null;
  while (!s.over && n++ < 60 * 900) { const p = lost ? idle : ai.pilot(s), a = lost ? { x: 0, y: 0 } : ai.swimmer(s);
    s.step({ pilot: p, swim: { x: a.x, y: a.y }, grab: a.grab, clip: a.clip, handL: a.handL, handR: a.handR, hold: a.hold, clipHold: a.clipHold, float: a.float, flare: a.flare, winch: p.winch, line: p.line, raft: p.raft, jet: p.jet }); s.events.length = 0;
    if (!killed && s.t > 60) { killed = true; s.die(s.swimmers[0]); }
    if (!lost && killed && when(s)) { lost = { t: s.t, alive: s.swimmers.filter(d => d.mode !== 'dead').length, coming: null }; s.ditch(); lost.coming = s.reliefT != null; }
    if (lost && s.t > lost.t + after) break; }
  return { s, lost, alive: s.swimmers.filter(d => d.mode !== 'dead').length };
}
{ // a storm: the one relief is used up by the swimmer who died, then the helicopter is lost with the relief swimmer stood at base
  const { s, lost, alive } = run('storm', 'trawler', 3, s => s.swimmers.some(d => d.mode === 'free' && d.g === s.base), 60);
  say(!!lost && !lost.coming && lost.alive > 0, `storm, trawler: helicopter lost at ${lost ? lost.t.toFixed(0) : '-'} s with ${lost ? lost.alive : 0} of the crew alive and no relief left to come`);
  say(s.over === 'crew' && alive > 0, `it ends ("${s.over}") with ${alive} of the crew still alive`);
  say(!!lost && s.over && s.t - lost.t > 5 && s.t - lost.t < 40, `${lost && s.over ? (s.t - lost.t).toFixed(0) : '-'} s after the loss: time to see the wreck, not for ever`); }
const out = s => s.swimmers.some(d => d.mode === 'free' && (d.g || d.wet > .3)); // a swimmer is off the wire, on a deck or in the water
{ // the worst of it: no relief at all. Lost while a swimmer is out of it: it ends
  let r; for (const seed of [4, 2, 9]) { r = run('monster', 'trawler', seed, out, 60, false); if (r.alive || !(r.lost && r.s.over === 'crew')) break; } const { s, lost, alive } = r; /* whether the wreck kills them is decided by one frame, so a change in how they walk moves it: the first of three seeds that leaves somebody alive is the one that proves it, and a rescue that does not end is never passed over */ /* seed 4 (was 1, where the swimmer now dies with the helicopter and nobody is left to show it ends with somebody alive; 2 and 4 leave one). Seed 1: the swimmer is in the water, clear of the wreck. On seed 2 they lie on the upturned hull it falls on, and one frame decides whether it kills them */
  say(!!lost && !lost.coming && s.over === 'crew', `monster, trawler: helicopter lost at ${lost ? lost.t.toFixed(0) : '-'} s, nothing comes, it ends ("${s.over}") ${lost && s.over ? (s.t - lost.t).toFixed(0) : '-'} s later with ${alive} of the crew alive`); say(alive > 0, 'somebody of the crew was alive when it ended (or this proves nothing)'); }
{ // a squall: a relief always comes. The rescue must NOT end while one is on its way, and the crew fly again
  const { s, lost } = run('squall', 'trawler', 2, s => s.t > 20, 70, false);
  say(!!lost && lost.coming && !s.over, `squall, trawler: helicopter lost at ${lost ? lost.t.toFixed(0) : '-'} s, a relief is coming: not ended 70 s later (${s.over || 'still going'})`);
  say(s.downT === null, 'and the relief helicopter is there by then'); }
{ // where there is a rescue boat the crew can still save people with it: the rule stands back
  const M = Rescue.MISSIONS || {}, boat = Object.keys(M).find(k => M[k].wharf);
  if (!boat) console.log('     no rescue with a boat in this build: not checked');
  else { const { s, lost, alive } = run('monster', boat, 2, s => out(s) || s.t > 45, 60, false, { boat: true }); /* boat: the rescue boat, which is put away for now (ships.js) */ if (!s.rib) console.log(`     ${boat}: no boat was built: not checked`); else if (!lost) console.log(`     ${boat}: over ("${s.over}") before the helicopter could be lost: not checked`); else say(alive === 0 || s.over !== 'crew', `monster, ${boat} (it has a boat): helicopter lost, ${alive} of the crew alive: ${s.over ? 'ended "' + s.over + '"' : 'not ended, the boat is theirs to use'}`); } }
process.exit(bad ? 1 : 0);
