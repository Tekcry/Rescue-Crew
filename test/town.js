// The flooded town with nobody flying: is everyone where they should be, does the water come up, and does it carry them to the bridge?
// node test/town.js [squall|storm|monster]
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..'), warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, W = process.argv[2] || 'storm'; let bad = 0; const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++; };
Dice.seed(7); const s = new Sim(W, { mission: 'flood', hold: true, plights: false, places: W === 'monster' ? 'old' : undefined }), T = s.town, idle = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, swim: { x: 0, y: 0 } }, f = n => n.toFixed(1), at = d => d.f.c.toArray().map(f).join();
say(s.decks.length > 30 && s.base && s.base.kind === 'hill', `${s.decks.length} things to stand on or fly into, ${s.people.length} people, helicopter starts at ${s.heli.pos.toArray().map(f)}`);
{ const B = T.decks.filter(d => d.type !== 'bridge').map(d => { const c = Math.abs(Math.cos(d.yaw)) > .5, r = d.type === 'tree' ? 2.3 : 0; return { d, x0: d.pos.x - (c ? d.hw : d.half) - r, x1: d.pos.x + (c ? d.hw : d.half) + r, z0: d.pos.z - (c ? d.half : d.hw) - r, z1: d.pos.z + (c ? d.half : d.hw) + r }; }), hit = [];
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.x0 < b.x1 + .6 && b.x0 < a.x1 + .6 && a.z0 < b.z1 + .6 && b.z0 < a.z1 + .6 && !(a.d.type === 'pole' && b.d.type === 'pole')) hit.push(a.d.id + '/' + b.d.id); }
  say(!hit.length, 'no two buildings, trees or poles stand in each other: ' + hit.join(' ')); }
for (let i = 0; i < 300; i++) s.step(idle);
for (const d of s.people) { const c = d.cast, r = c.roof && T.by[c.roof[0]], q = r && r.plan && Rescue.TOWN.spots(r.plan).find(q => q.x === c.roof[1] && q.z === c.roof[2]), want = r ? r.pos.y + (q ? q.y : r.level(c.roof[1])) : c.perch[1], feet = c.roof ? d.f.hip.y - d.tall : d.f.hip.y, far = r ? Math.hypot(...r.local(d.f.hip, new THREE.Vector3()).toArray().filter((v, i) => i !== 1).map((v, i) => v - c.roof[1 + i])) : Math.hypot(d.f.hip.x - c.perch[0], d.f.hip.z - c.perch[2]);
  say(Math.abs(feet - want) < .45 && far < 1.2 && (c.roof ? d.state === 'deck' && d.g === r : d.state === 'hull'), `${d.name.padEnd(9)} ${c.roof ? 'on ' + c.roof[0] : 'holding on'}: ${d.state}, feet ${f(feet)} m (should be ${f(want)}), ${f(far)} m from their place`); }
const j0 = s.junk.filter(j => j.adrift).map(j => j.pos.z); let swept = {}, gone = {}, past = {}, low = 99;
while (s.t < T.f.T + 60 && !s.over) { s.step(idle); for (const d of s.people) { if (d.state === 'water' && !swept[d.name]) swept[d.name] = s.t; if (d.state === 'lost' && !gone[d.name]) gone[d.name] = s.t; if (d.f.c.z > 134 && d.state !== 'lost') past[d.name] = 1; if (!isFinite(d.f.c.x)) { say(false, 'NaN ' + d.name); process.exit(1); } } s.events.length = 0; }
const lv = T.level(s.t), moved = s.junk.filter(j => j.adrift).filter((j, i) => Math.abs(j.pos.z - j0[i]) > 20).length;
say(Math.abs(lv - T.f.rise) < .01, `water up ${f(lv)} m after ${f(s.t)} s`);
say(moved >= 8, `${moved} of ${j0.length} drifting things carried down the street`);
for (const d of s.people) console.log('    ', d.name.padEnd(9), d.state.padEnd(6), at(d), swept[d.name] ? `swept at ${f(swept[d.name])} s` : 'dry', gone[d.name] ? `gone at ${f(gone[d.name])} s, ${f(gone[d.name] - swept[d.name])} s after going in` : '', 'warm', d.warm.toFixed(2));
const wet = s.people.filter(d => swept[d.name]), away = wet.filter(d => past[d.name]), stuck = wet.filter(d => d.state === 'water' && d.f.c.z > 118 && d.f.c.z < 131 && s.t - swept[d.name] > 150);
say(wet.length >= { squall: 3, storm: 5, monster: 8 }[W], `${wet.length} swept off`); say(away.length >= (W === 'squall' ? 0 : 1) && !stuck.length, `${away.length} carried under the bridge and on down the river, ${wet.filter(d => gone[d.name]).length} lost to it, ${stuck.length} stuck at the bridge`);
say(s.junk.filter(j => j.adrift).every(j => !T.decks.some(d => { if (d.bare) return false; const l = d.local(j.pos, new THREE.Vector3()); return Math.abs(l.x) < d.hw - .3 && Math.abs(l.z) < d.half - .3 && l.y < 0 && l.y > -d.deep; })), 'nothing has drifted inside a building');
process.exit(bad ? 1 : 0);
