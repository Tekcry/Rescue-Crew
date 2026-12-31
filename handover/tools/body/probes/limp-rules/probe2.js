// node probe.js <tree> [seedIndexList]   prints per-seed rest shake per point and heights
const fs = require('fs'), path = require('path'), root = process.argv[2], js = path.join(root, 'js'), warn = console.warn; console.warn = () => {}; require(path.join(js, 'math.js')); require(path.join(js, 'water.js')); globalThis.THREE = require(path.join(root, 'vendor/three.min.js')); console.warn = warn;
for (const f of ['storm/sim', 'storm/limp', 'storm/ships', 'fire/tower', 'fire/wood', 'fire/ruin', 'fire/wet', 'fire/reel', 'fire/sim', 'fire/bar', 'fire/burn', 'fire/rack', 'fire/rope', 'fire/flee', 'fire/basket', 'fire/medic']) (0, eval)(fs.readFileSync(path.join(js, f + '.js'), 'utf8')); const { FireSim, F } = Fire, V = (x, y, z) => new THREE.Vector3(x, y, z);
const cold = seed => { Dice.seed(seed); const s = new FireSim('storm', { plights: false, crew: ['truck', 'firefighter'] }), T = s.tower; T.b.fill(0); T.h.fill(0); T.f.fill(0); for (const z of T.zones) { z.T = 0; z.S = 0; z.sealed = false; z.U = 0; } s.rules = () => {}; return { s, T }; }, go = (s, n, f) => { for (let i = 0; i < n; i++) { f && f(i); s.step({ crew: [{}, {}] }); s.events.length = 0; } };
const only = process.argv[3] ? process.argv[3].split(',').map(Number) : null; let shake = 0, speed = 0;
for (let i = 0; i < 24; i++) { if (only && !only.includes(i)) continue;
  const { s } = cold(i + 1), l = s.people.filter(p => !p.dog), d = l[0]; for (const o of s.people) if (o !== d) o.state = 'safe'; d.state = 'in'; d.life = 1; const a = Dice.roll() * 6.28; d.place(V(-1 + (i % 6) * 1.1, 2 * F + d.tall, 0), V(Math.sin(a), 0, Math.cos(a))); go(s, 40); for (const q of d.all) { q.vx += Math.sin(a * 3) * (i % 3); q.vz += Math.cos(a * 3) * (i % 3); } if (i % 2) d.life = .5; else { d.life = 0; d.state = 'lost'; }
  let sp = 0, spk = '', spi = 0; const names = Object.keys(d.p);
  go(s, 40, n => { d.all.forEach((q, j) => { const v = Math.hypot(q.vx, q.vy, q.vz); if (v > sp) { sp = v; spk = names[j]; spi = n; } }); }); speed = Math.max(speed, sp); go(s, 200);
  if (process.env.TR) { const k = process.env.TR.split(","); go(s, 14, () => console.log(k.map(n => n + " " + [d.p[n].x, d.p[n].y - 2 * F, d.p[n].z].map(v => (v * 100).toFixed(1)).join(",")).join("  "))); }
  const was = d.all.map(q => [q.x, q.y, q.z]), mx = names.map(() => 0); go(s, 30, () => d.all.forEach((q, j) => { mx[j] = Math.max(mx[j], Math.hypot(q.x - was[j][0], q.y - was[j][1], q.z - was[j][2]) * 60); was[j] = [q.x, q.y, q.z]; }));
  const m = Math.max(...mx); shake = Math.max(shake, m);
  console.log(`i${i} ${d.state} shake ${m.toFixed(2)} [${names.map((k, j) => mx[j] > .2 ? k + mx[j].toFixed(1) : '').filter(Boolean).join(' ')}] fly ${sp.toFixed(1)} ${spk}@${spi} still=${!!d.still}` + (process.env.H ? ' y: ' + names.map((k, j) => k + (d.all[j].y - 2 * F).toFixed(2)).join(' ') + ' up.y ' + d.f.up.y.toFixed(2) + ' fw.y ' + d.f.fwd.y.toFixed(2) : ''));
}
console.log('SHAKE', shake.toFixed(2), 'FLY', speed.toFixed(1));
