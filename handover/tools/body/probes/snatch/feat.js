// node feat.js ROOT [PATCH] : per-seed features of the snatch. columns explained in header
const fs = require('fs'), path = require('path'), root = path.resolve(process.argv[2]), js = path.join(root, 'js'), warn = console.warn; console.warn = () => {};
require(path.join(js, 'math.js')); require(path.join(js, 'water.js')); globalThis.THREE = require(path.join(root, 'vendor/three.min.js')); console.warn = warn;
const P = process.argv[3] ? require(path.resolve(process.argv[3])) : null;
const LIST = fs.readFileSync(path.join(root, 'test/zz-dive-many.js'), 'utf8').match(/for \(const f of (\[[^\]]*\])/)[1];
for (const f of eval(LIST)) { let src = fs.readFileSync(path.join(js, 'storm', f + '.js'), 'utf8'); if (P) src = P(f, src); (0, eval)(src); }
const { Sim } = Rescue, f2 = v => (+v).toFixed(2).padStart(6);
console.log('seed  hipMax ctrMax shMax  upyPk | entry: upy  vDown  out   L-d  | deepest hip | spikes(load>2.5): t/hipdepth/load ... | exit(hip up thru 0): t  vy  pitchRate upy  loadMax in last .3s');
for (const seed of (process.env.SEEDS || '1,2,3,4,5,6,7,8,9,10,11,12').split(',').map(Number)) {
  Dice.seed(seed); const s = new Sim('storm', { hold: true, mission: 'trawler', plights: false }), pilot = new Mate(); pilot.led = true; pilot.man = () => true; let w = 0;
  const run = (sec, m = {}) => { for (let i = 0; i < sec * 60 && !s.over; i++) { const p = pilot.pilot(s), c = { swim: { x: 0, y: 0 }, grab: !!m.grab && !i, clip: false, clipHold: !!m.clipHold, hold: false, handL: false, handR: false, up: false, float: false, flare: false, winch: 0 }; w = p.winch || 0; s.step(JSON.parse(JSON.stringify({ solo: true, pilot: { x: p.x, y: p.y, yaw: p.yaw, up: p.up }, crew: [c], swim: c.swim, winch: w, line: !!p.line, raft: !!p.raft }))); s.events.length = 0; } };
  const d = s.swimmer, sea = () => s.sea.at(d.f.c.x, d.f.c.z, s.t, {}).h; run(2); let n = 0; while (d.mode !== 'skid' && n++ < 60) run(.1, { grab: true }); n = 0; while (!d.own.dive && d.mode === 'skid' && n++ < 200) run(1 / 60, { clipHold: true });
  n = 0; while (d.wet < .3 && n++ < 600) run(1 / 60); const inT = s.t, dH = () => Math.hypot(s.hook.x - s.hoistNow.x, s.hook.y - s.hoistNow.y, s.hook.z - s.hoistNow.z);
  const ent = [d.f.up.y, -d.f.v.y, Math.hypot(d.f.c.x - s.heli.pos.x, d.f.c.z - s.heli.pos.z), s.L - dH()]; let hipMax = -9, cMax = -9, shMax = -9, upy = 0, deep = 9, spikes = [], inSp = false, prev = -1, exit = null, hist = [], tPk = 0;
  for (let i = 0; i < 480; i++) { run(1 / 60); const h = sea(), hip = d.f.hip.y - h, t = s.t - inT; hist.push(s.load); deep = Math.min(deep, hip); cMax = Math.max(cMax, d.f.c.y - h); shMax = Math.max(shMax, (d.p.sL.y + d.p.sR.y) / 2 - h);
    if (s.load > 2.5) { if (!inSp) spikes.push([t, hip, s.load]); else if (s.load > spikes[spikes.length - 1][2]) spikes[spikes.length - 1][2] = s.load; inSp = true; } else inSp = false;
    if (prev < 0 && hip >= 0 && t > .3) exit = [t, d.f.v.y, d.f.w.length(), d.f.up.y, Math.max(...hist.slice(-18))]; prev = hip;
    if (hip > hipMax) { hipMax = hip; upy = d.f.up.y; tPk = t; } }
  spikes = spikes.filter(x => x[0] < tPk); if (hipMax < .6) exit = null;
  console.log(String(seed).padStart(3), f2(hipMax), f2(cMax), f2(shMax), f2(upy), '|', ent.map(f2).join(''), '|', f2(deep), '|', spikes.map(x => x.map(v => v.toFixed(2)).join('/')).join(' '), '|', exit ? exit.map(f2).join('') : '-');
}
