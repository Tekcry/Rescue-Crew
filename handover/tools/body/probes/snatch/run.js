// node run.js ROOT [PATCHFILE]   env SEEDS=1,2  : 12 storm seeds of zz-dive-many with per-seed peaks (hips, centre, shoulders, head, hook above sea; peak load)
const fs = require('fs'), path = require('path'), root = path.resolve(process.argv[2]), js = path.join(root, 'js'), warn = console.warn; console.warn = () => {};
require(path.join(js, 'math.js')); require(path.join(js, 'water.js')); globalThis.THREE = require(path.join(root, 'vendor/three.min.js')); console.warn = warn;
const P = process.argv[3] ? require(path.resolve(process.argv[3])) : null;
const LIST = fs.readFileSync(path.join(root, 'test/zz-dive-many.js'), 'utf8').match(/for \(const f of (\[[^\]]*\])/)[1];
for (const f of eval(LIST)) { let src = fs.readFileSync(path.join(js, 'storm', f + '.js'), 'utf8'); if (P) src = P(f, src); (0, eval)(src); }
const { Sim } = Rescue;
function game(M, W, solo, seed) { Dice.seed(seed); const s = new Sim(W, { hold: true, mission: M, plights: false }), pilot = new Mate(); pilot.led = true; pilot.man = solo ? () => true : null;
  const g = { s, pilot, w: 0, run(sec, m = {}) { for (let i = 0; i < sec * 60 && !s.over; i++) { const p = g.stick || pilot.pilot(s), c = { swim: { x: 0, y: 0 }, grab: !!m.grab && !i, clip: false, clipHold: !!m.clipHold, hold: false, handL: false, handR: false, up: false, float: false, flare: false, winch: m.winch || 0 }; g.w = p.winch || 0;
    s.step(JSON.parse(JSON.stringify({ solo, pilot: { x: p.x, y: p.y, yaw: p.yaw, up: p.up }, crew: [c], swim: c.swim, winch: g.w, line: !!p.line, raft: !!p.raft }))); s.events.length = 0; } return s; } }; return g; }
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), TR = process.env.TRACE;
const seeds = (process.env.SEEDS || '1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number); let fails = 0; const tops = [];
console.log('seed hips  ctr   shld  head  hook  load  tHip  vyMax upyAtHip LatPeak far');
for (const seed of seeds) {
  const g = game('trawler', 'storm', true, seed), s = g.s, d = s.swimmer, sea = () => s.sea.at(d.f.c.x, d.f.c.z, s.t, {}).h; g.run(2); let n = 0; while (d.mode !== 'skid' && n++ < 60) g.run(.1, { grab: true });
  const t = s.target(), far = t ? flat(t.d.f.c, s.heli.pos) : 0; n = 0; while (!d.own.dive && d.mode === 'skid' && n++ < 200) g.run(1 / 60, { clipHold: true });
  if (!d.own.dive) { console.log(seed, 'no dive'); continue; }
  n = 0; while (d.wet < .3 && d.mode !== 'dead' && n++ < 600) g.run(1 / 60); const inT = s.t;
  const m = { hip: -9, c: -9, sh: -9, hd: -9, hk: -9, load: 0, vy: -9 }; let tHip = 0, upy = 0, Lp = 0;
  for (let i = 0; i < 480 && d.mode !== 'dead'; i++) { g.run(1 / 60); const h = sea(), p = d.p, shy = (p.sL.y + p.sR.y) / 2;
    if (d.f.hip.y - h > m.hip) { m.hip = d.f.hip.y - h; tHip = s.t - inT; upy = d.f.up.y; Lp = s.L; } m.c = Math.max(m.c, d.f.c.y - h); m.sh = Math.max(m.sh, shy - h); m.hd = Math.max(m.hd, p.hd.y - h); m.hk = Math.max(m.hk, s.hook.y - h); m.load = Math.max(m.load, s.load); m.vy = Math.max(m.vy, d.f.v.y);
    if (TR && i % +TR === 0) console.log('  t', (s.t - inT).toFixed(2), 'hip', (d.f.hip.y - h).toFixed(2), 'c', (d.f.c.y - h).toFixed(2), 'sh', (shy - h).toFixed(2), 'hook', (s.hook.y - h).toFixed(2), 'up.y', d.f.up.y.toFixed(2), 'vy', d.f.v.y.toFixed(2), 'L', s.L.toFixed(2), 'dHoist', Math.hypot(s.hook.x - s.hoistNow.x, s.hook.y - s.hoistNow.y, s.hook.z - s.hoistNow.z).toFixed(2), 'load', s.load.toFixed(2), 'w', g.w.toFixed(2), 'spool', +!!s.spool, 'wet', d.wet.toFixed(2), d.mode); }
  const f2 = v => v.toFixed(2).padStart(5); if (m.hip >= 1.2) fails++; tops.push(m.hip);
  console.log(String(seed).padStart(3), f2(m.hip), f2(m.c), f2(m.sh), f2(m.hd), f2(m.hk), f2(m.load), f2(tHip), f2(m.vy), f2(upy), f2(Lp), f2(far), d.mode);
}
const sn = tops.filter(v => v > .6); console.log('over 1.2:', fails, ' snatched(>0.6):', sn.length, ' mean snatch hips:', (sn.reduce((a, b) => a + b, 0) / (sn.length || 1)).toFixed(2), ' max:', Math.max(...tops).toFixed(2));
