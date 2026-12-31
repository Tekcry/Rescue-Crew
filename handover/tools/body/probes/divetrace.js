// node divetrace.js ROOT seed [PATCHFILE]  : COM distance out and out-speed every 0.25 s of the 32 m dive
const fs = require('fs'), path = require('path'), js = path.resolve(process.argv[2]);
const warn = console.warn; console.warn = () => {}; require(path.join(js, 'js/math.js')); require(path.join(js, 'js/water.js')); globalThis.THREE = require(path.join(js, 'vendor/three.min.js')); console.warn = warn;
const P = process.argv[4] ? require(path.resolve(process.argv[4])) : null;
for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'ai']) { let src = fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'); if (P) src = P(f, src); (0, eval)(src); }
const { Sim } = Rescue, idle = { x: 0, y: 0, yaw: 0, up: 0 };
const still = { swim: { x: 0, y: 0 } }, go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const o = f(i) || {}; s.step({ pilot: idle, winch: 0, ...o, crew: [0, 1, 2].map(k => ({ ...still, ...(o.crew?.[k] || {}) })) }); s.log = (s.log || []).concat(s.events.map(e => ({ ...e, t: s.t }))); s.events.length = 0; s.fuel = 400; } };
const step = (s, ...who) => go(s, 150, i => ({ crew: [0, 1, 2].map(k => ({ grab: i === 0 && who.includes(k) })) }));
const over = (s, x, z, h = 20) => { s.heli.pos.set(x, s.sea.at(x, z, s.t, {}).h + h, z); s.heli.v.set(0, 0, 0); s.alt = s.heli.pos.y; s.holdAt.set(x, 0, z); };
const SEED = +process.argv[3] || 1, h = 32, Q = !!process.env.Q; Dice.seed(SEED * 100 + h); const s = new Sim('squall', { swimmers: 1 }), d = s.swimmer; over(s, 60, 60, h); go(s, 30); step(s, 0);
let t0 = null, o = null, done = false, out = 0;
const com = () => { let vx = 0, vy = 0, vz = 0, m = 0, cx = 0, cy = 0, cz = 0; for (const q of d.all) { const w = q.m || 1; vx += (q.x - q.px) * w; vy += (q.y - q.py) * w; vz += (q.z - q.pz) * w; cx += q.x * w; cy += q.y * w; cz += q.z * w; m += w; } return { v: [vx / m * 60, vy / m * 60, vz / m * 60], c: [cx / m, cy / m, cz / m] }; };
go(s, 60 * 6, i => { if (d.own.dive && t0 === null) { t0 = s.t; o = new THREE.Vector3(1, 0, 0).applyQuaternion(s.heli.q).setY(0).normalize(); }
  if (t0 !== null && !done) { const k = Math.round((s.t - t0) * 60); const c = com(); const e = s.log.find(e => e.type === 'plunge'); if (e) { done = true; out = Math.hypot(d.f.c.x - s.heli.pos.x, d.f.c.z - s.heli.pos.z); console.log('plunge at', (s.t - t0).toFixed(2), 'out', out.toFixed(2), 'L', s.L.toFixed(1), 'load', s.load.toFixed(2)); }
    else if (!Q && k % 15 === 0) console.log((s.t - t0).toFixed(2), 'comOut', ((c.c[0] - s.heli.pos.x) * o.x + (c.c[2] - s.heli.pos.z) * o.z).toFixed(2), 'vOut', (c.v[0] * o.x + c.v[2] * o.z).toFixed(2), 'vy', c.v[1].toFixed(2), 'y', (c.c[1]).toFixed(1), 'up.y', d.f.up.y.toFixed(2), 'th', (d.own.dive ? d.own.dive.th : 0).toFixed(2), 'L', s.L.toFixed(1), 'load', s.load.toFixed(2), 'mode', d.mode); }
  return { crew: [{ clipHold: i < 50 }] }; });
