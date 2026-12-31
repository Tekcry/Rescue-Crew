// node trace2.js ROOT seed [PATCH] : body-frame trace of hook/harness during the snatch
const fs = require('fs'), path = require('path'), root = path.resolve(process.argv[2]), js = path.join(root, 'js'), warn = console.warn; console.warn = () => {};
require(path.join(js, 'math.js')); require(path.join(js, 'water.js')); globalThis.THREE = require(path.join(root, 'vendor/three.min.js')); console.warn = warn;
const P = process.argv[4] ? require(path.resolve(process.argv[4])) : null;
const LIST = fs.readFileSync(path.join(root, 'test/zz-dive-many.js'), 'utf8').match(/for \(const f of (\[[^\]]*\])/)[1];
for (const f of eval(LIST)) { let src = fs.readFileSync(path.join(js, 'storm', f + '.js'), 'utf8'); if (P) src = P(f, src); (0, eval)(src); }
const { Sim } = Rescue, seed = +process.argv[3];
Dice.seed(seed); const s = new Sim('storm', { hold: true, mission: 'trawler', plights: false }), pilot = new Mate(); pilot.led = true; pilot.man = () => true; let w = 0;
const run = (sec, m = {}) => { for (let i = 0; i < sec * 60 && !s.over; i++) { const p = pilot.pilot(s), c = { swim: { x: 0, y: 0 }, grab: !!m.grab && !i, clip: false, clipHold: !!m.clipHold, hold: false, handL: false, handR: false, up: false, float: false, flare: false, winch: 0 }; w = p.winch || 0; s.step(JSON.parse(JSON.stringify({ solo: true, pilot: { x: p.x, y: p.y, yaw: p.yaw, up: p.up }, crew: [c], swim: c.swim, winch: w, line: !!p.line, raft: !!p.raft }))); s.events.length = 0; } };
const d = s.swimmer; run(2); let n = 0; while (d.mode !== 'skid' && n++ < 60) run(.1, { grab: true }); n = 0; while (!d.own.dive && d.mode === 'skid' && n++ < 200) run(1 / 60, { clipHold: true });
n = 0; while (d.wet < .3 && n++ < 600) run(1 / 60); const inT = s.t, V3 = THREE.Vector3, f2 = v => v.toFixed(2);
for (let i = 0; i < 170; i++) { run(1 / 60); if (i % 3) continue; const p = d.p, f = d.f, h = s.sea.at(f.c.x, f.c.z, s.t, {}).h, sm = new V3((p.sL.x + p.sR.x) / 2, (p.sL.y + p.sR.y) / 2, (p.sL.z + p.sR.z) / 2), k = new V3(s.hook.x, s.hook.y, s.hook.z), r = k.clone().sub(sm);
  const wire = new V3().copy(s.hoistNow).sub(k).normalize(), D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), com = new V3(); let M = 0; for (const q of d.all) { com.x += q.x * q.m; com.y += q.y * q.m; com.z += q.z * q.m; M += q.m; } com.divideScalar(M).sub(sm);
  console.log('t', f2(s.t - inT), 'hip', f2(f.hip.y - h), 'up.y', f2(f.up.y), 'fwd.y', f2(f.fwd.y), '| hook in body up/fwd/rt', f2(r.dot(f.up)), f2(r.dot(f.fwd)), f2(r.dot(f.right)), '| wire in body up/fwd', f2(wire.dot(f.up)), f2(wire.dot(f.fwd)), 'wire.y', f2(wire.y), '| sticks sL sR nk hd', f2(D(k, p.sL)), f2(D(k, p.sR)), f2(D(k, p.nk)), f2(D(k, p.hd)), '| com up/fwd', f2(com.dot(f.up)), f2(com.dot(f.fwd)), 'load', f2(s.load), 'wet', f2(d.wet), 'w', w); }
