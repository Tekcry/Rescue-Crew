// Climbing by hand against the joint-limit tool, with no browser: the body of whoever plays is driven by a player's inputs (grips, legs, look) through each move, on the station and in Dead Air, and every step is read by handover/tools/joints.js.
// node handover/tools/space-hand-joints.js [move ...]     ALL=1 lists every line, not the worst of each fault.  Quick to run (a few seconds): for working on js/space/limbs.js. test/joints.js runs the same moves in the real page.
const fs = require('fs'), path = require('path'); console.warn = () => {}; require('../../js/math.js'); require('../../js/water.js'); globalThis.THREE = require('../../vendor/three.min.js');
for (const f of ['storm/sim', 'storm/limp', 'space/shipart', 'space/station', 'space/move', 'space/climb', 'space/lanyard', 'space/limbs', 'space/ship', 'space/sim', 'space/rescue', 'space/tool', 'space/faults', 'space/perils', 'space/leave', 'space/ai', 'space/hazard', 'dead/hulk', 'dead/power', 'dead/sim', 'dead/ai']) (0, eval)(fs.readFileSync(path.join(__dirname, '../../js', f + '.js'), 'utf8'));
const Joints = require('./joints.js'), T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Y = V(0, 1, 0);
const player = z => { let s = 'L', n = 0, w = 0; return () => { n++; if (z.fist && z.fist[s] && z.pull && z.pull.done || n > 70) { s = s === 'L' ? 'R' : 'L'; n = 0; w = 5; } return w-- > 0 ? {} : { [s]: true }; }; }; // hand over hand, as in test/space-hands.js
// where each is put, and the way they look to go along the rail or strap there
const PLACES = {
  space: () => { Dice.seed(3); const s = new Space.SpaceSim('squall', { moored: true, crew: [1, 2], empty: true }); return { s, at: V(13, -.1, .9), yaw: -Math.PI / 2 }; },
  dead: () => { Dice.seed(1); const s = new Space.Dead.DeadSim('monster', { crew: [1, 2], n: 1 }); return { s, at: V(56, .3, .4), yaw: Math.PI / 2 }; }
};
// each move: what a player's hands do at step i (0 is after a second at rest)
const MOVES = {
  'hand-over-hand': [600, (i, o, yaw, d, go) => { Object.assign(o, go()); }],
  'stop-and-hold': [400, (i, o, yaw, d, go) => { const k = i % 200; if (k >= 80) o.L = o.R = true; else Object.assign(o, go()); }],
  'push-off': [600, (i, o, yaw, d, go) => { const k = i % 200; if (k < 50) Object.assign(o, go()); else if (k < 90) o.L = o.R = o.push = true; }],
  'turn': [600, (i, o, yaw) => { o.yaw = yaw - Math.min(i, 300) * 2.75 / 60; o.pitch = Math.max(0, Math.min(1.35, (i - 300) * 1.7 / 60)); }],
  'turn-holding': [600, (i, o, yaw) => { o.L = o.R = true; o.yaw = yaw + Math.sin(i / 60) * 1.2; o.pitch = Math.sin(i / 90) * .8; }],
  'float': [300, (i, o, yaw, d) => { if (!i) d.z.v.set(.25, .05, -.1); }]
};
const want = process.argv.slice(2), all = !!process.env.ALL; let total = 0; const short = [];
for (const place of Object.keys(PLACES)) for (const move of Object.keys(MOVES)) { const name = place + '-' + move; if (want.length && !want.some(w => name.includes(w))) continue;
  const { s, at, yaw } = PLACES[place](), d = s.crew[0], [N, act] = MOVES[move]; s.put(d, at, V(0, 0, -1).applyAxisAngle(Y, yaw)); const idle = () => ({ hand: true, man: 1, yaw, pitch: 0 }), go = player(d.z); for (let i = 0; i < 60; i++) s.step({ crew: [idle(), {}] });
  const W = Joints.watch(), every = []; for (let i = 0; i < N; i++) { const o = idle(); act(i, o, yaw, d, go); s.step({ crew: [o, {}] }); s.events.length = 0; W.step([d], i, null, () => 'P1'); if (all) for (const f of W.now) every.push(i + ' ' + Joints.line(f)); }
  const L = W.lines(); total += L.length - 1; short.push((L.length - 1) + ' over  ' + name + (L.length > 1 ? '   worst: ' + L[0].slice(6, 110) : '')); console.log('== ' + name + '\n' + (all ? every : L).join('\n')); }
console.log('\n== In short\n' + short.join('\n') + '\njoint lines in all: ' + total); process.exit(0);
