// node dive.js ROOT [variant]   the dive part of test/swimmers.js, printing where the diver goes in
const fs = require('fs'), path = require('path'), js = path.resolve(process.argv[2]), variant = process.argv[3] || '';
const warn = console.warn; console.warn = () => {}; require(path.join(js, 'js/math.js')); require(path.join(js, 'js/water.js')); globalThis.THREE = require(path.join(js, 'vendor/three.min.js')); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'ai']) { let src = fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8');
  if (f === 'sim') { const rep = (a, b) => { if (!src.includes(a)) throw new Error('no ' + a); src = src.replace(a, b); };
    if (variant === 'sh') rep('const HUMAN = { sh: [.225, .43, 0]', 'const HUMAN = { sh: [.21, .48, 0]');
    if (variant.includes('shw')) rep('const HUMAN = { sh: [.225, .43, 0]', 'const HUMAN = { sh: [.21, .43, 0]');
    if (variant.includes('shh')) rep('const HUMAN = { sh: [.225, .43, 0]', 'const HUMAN = { sh: [.225, .48, 0]');
    if (variant.includes('hp')) rep('hp: [.13, 0, 0], nk', 'hp: [.12, 0, 0], nk');
    if (variant.includes('hd')) rep('nk: [0, .559, .026], hd: [0, .883, .071], back: .02', 'nk: [0, .56, 0], hd: [0, .86, .03]'); }
  (0, eval)(src); }
const { Sim } = Rescue, idle = { x: 0, y: 0, yaw: 0, up: 0 };
const still = { swim: { x: 0, y: 0 } }, go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const o = f(i) || {}; s.step({ pilot: idle, winch: 0, ...o, crew: [0, 1, 2].map(k => ({ ...still, ...(o.crew?.[k] || {}) })) }); s.log = (s.log || []).concat(s.events.map(e => ({ ...e, t: s.t }))); s.events.length = 0; s.fuel = 400; } };
const step = (s, ...who) => go(s, 150, i => ({ crew: [0, 1, 2].map(k => ({ grab: i === 0 && who.includes(k) })) }));
const over = (s, x, z, h = 20) => { s.heli.pos.set(x, s.sea.at(x, z, s.t, {}).h + h, z); s.heli.v.set(0, 0, 0); s.alt = s.heli.pos.y; s.holdAt.set(x, 0, z); };
const res = [], SEED = +process.argv[4] || 0;
for (const h of [12, 20, 32]) { if (SEED) Dice.seed(SEED * 100 + h); const s = new Sim('squall', { swimmers: 1 }), d = s.swimmer; over(s, 60, 60, h); go(s, 30); step(s, 0); let entry = null, out = 0, pull = 0, t0 = null, v0 = null, o0 = 0, c0 = 0, tE = 0; go(s, 60 * 6, i => { if (i > 60) pull = Math.max(pull, s.load); if (d.own.dive && t0 === null) { t0 = s.t; const o = new THREE.Vector3(1, 0, 0).applyQuaternion(s.heli.q).setY(0).normalize(); let vx = 0, vy = 0, vz = 0, m = 0, cx = 0, cz = 0; for (const q of d.all) { const w = q.m || 1; vx += (q.x - q.px) * w; vy += (q.y - q.py) * w; vz += (q.z - q.pz) * w; cx += q.x * w; cz += q.z * w; m += w; } v0 = [(vx * o.x + vz * o.z) / m * 60, vy / m * 60]; c0 = Math.hypot(cx / m - s.heli.pos.x, cz / m - s.heli.pos.z); o0 = Math.hypot(d.f.c.x - s.heli.pos.x, d.f.c.z - s.heli.pos.z); } const e = s.log.find(e => e.type === 'plunge'); if (e && !entry) { entry = { sp: e.s }; tE = s.t; out = Math.hypot(d.f.c.x - s.heli.pos.x, d.f.c.z - s.heli.pos.z); } return { crew: [{ clipHold: i < 50 }] }; });
  res.push(out.toFixed(2) + ' (pull ' + pull.toFixed(1) + ')'); }
console.log((process.argv[2] + ' ' + (variant || '-')).padEnd(16) + ' seed ' + SEED + ': ' + res.join('  '));
