// node floatair.js ROOT [variant]  : the float block of test/swimmers.js (seeded, Dice.seed(1)): frames clear of the water in four minutes of monster seas
const fs = require('fs'), path = require('path'), js = path.resolve(process.argv[2]), variant = process.argv[3] || '';
const warn = console.warn; console.warn = () => {}; require(path.join(js, 'js/math.js')); require(path.join(js, 'js/water.js')); globalThis.THREE = require(path.join(js, 'vendor/three.min.js')); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'ai']) { let src = fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8');
  if (f === 'sim' && variant) { const rep = (a, b) => { if (!src.includes(a)) throw new Error('no ' + a); src = src.replace(a, b); };
    if (variant === 'sh') rep('const HUMAN = { sh: [.225, .43, 0]', 'const HUMAN = { sh: [.21, .48, 0]');
    if (variant.includes('shw')) rep('const HUMAN = { sh: [.225, .43, 0]', 'const HUMAN = { sh: [.21, .43, 0]');
    if (variant.includes('shh')) rep('const HUMAN = { sh: [.225, .43, 0]', 'const HUMAN = { sh: [.225, .48, 0]');
    if (variant.includes('hp')) rep('hp: [.13, 0, 0], nk', 'hp: [.12, 0, 0], nk');
    if (variant.includes('hd')) rep('nk: [0, .559, .026], hd: [0, .883, .071], back: .02', 'nk: [0, .56, 0], hd: [0, .86, .03]'); }
  (0, eval)(src); }
const { Sim } = Rescue, idle = { x: 0, y: 0, yaw: 0, up: 0 };
const still = { swim: { x: 0, y: 0 } }, go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const o = f(i) || {}; s.step({ pilot: idle, winch: 0, ...o, crew: [0, 1, 2].map(k => ({ ...still, ...(o.crew?.[k] || {}) })) }); s.events.length = 0; s.fuel = 400; } };
const step = (s, ...who) => go(s, 150, i => ({ crew: [0, 1, 2].map(k => ({ grab: i === 0 && who.includes(k) })) }));
const over = (s, x, z, h = 20) => { s.heli.pos.set(x, s.sea.at(x, z, s.t, {}).h + h, z); s.heli.v.set(0, 0, 0); s.alt = s.heli.pos.y; s.holdAt.set(x, 0, z); };
for (const seed of (process.argv[4] || '1').split(',').map(Number)) { Dice.seed(seed); const s = new Sim('monster', { swimmers: 1 }), d = s.swimmer; over(s, 60, 60, 18); go(s, 30); step(s, 0); go(s, 60 * 6, i => ({ crew: [{ clipHold: i < 40 }] })); go(s, 1, () => ({ crew: [{ clip: true }] })); go(s, 90); go(s, 1, () => ({ crew: [{ float: true }] })); const on = d.own.float; let air = 0, kept = true, wetMin = 9, wsum = 0, n = 0, runs = 0, was = false; go(s, 60 * 240, () => { const a = d.wet < .05 && !d.g; if (a) air++; if (a && !was) runs++; was = a; if (!d.own.float) kept = false; wetMin = Math.min(wetMin, d.wet); wsum += d.wet; n++; return {}; });
  console.log((process.argv[2] + ' ' + (variant || '-')).padEnd(14), 'seed', seed, 'air frames', air, 'in', runs, 'spells; mean wet', (wsum / n).toFixed(3), 'float on', on, 'kept', kept, 'mode', d.mode); }
