// The rescue boat in the flooded town: driving, bumping, picking people up by hand and with the ring, and landing them at the wharf.
// node test/boat.js [part ...]   Parts: drive walk hand ring full wharf shove crew end
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'limp', 'ships', 'wash', 'rig', 'town', 'rib', 'pour', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let bad = 0; const say = (ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + t); if (!ok) bad++; };
const parts = process.argv.slice(2), want = p => !parts.length || parts.includes(p);
const make = (w, n, rib, o = {}) => { Dice.seed(o.seed || 7); const s = new Sim(w, { mission: 'flood', hold: true, swimmers: n, rib, ...o }); s.mate = new Mate(); s.mates = s.swimmers.map(() => new Mate()); return s; };
// One step: the AI flies, and wears any suit nobody here is working
function step(s, crew = {}, fly) {
  while (s.mates.length < s.swimmers.length) s.mates.push(new Mate()); const p = fly || s.mate.pilot(s); s.step({ pilot: p, winch: p.winch || 0, line: p.line, crew: s.swimmers.map((d, k) => { const c = crew[k]; if (c) return { swim: { x: 0, y: 0 }, boat: true, ...c }; if (d.own.crewed) return { swim: { x: 0, y: 0 } }; const a = s.as(d, () => s.mates[k].swimmer(s)); return { ...a, swim: { x: a.x, y: a.y } }; }) }); s.log = (s.log || []).concat(s.events.map(e => e.type)); s.events.length = 0;
}
const stick = (s, dx, dz) => { const l = Math.hypot(dx, dz) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); dx /= l; dz /= l; return { x: dx * c - dz * n, y: -dx * n - dz * c }; };
const up = s => V(0, 1, 0).applyQuaternion(s.rib.q).y, head = s => { const f = V(0, 0, -1).applyQuaternion(s.rib.q); return Math.atan2(-f.x, -f.z); };
// Steer for a point, easing off near it
const drive = (s, x, z, slow = 0) => { const r = s.rib, dx = x - r.pos.x, dz = z - r.pos.z, d = Math.hypot(dx, dz), v = Math.hypot(r.v.x, r.v.z), stop = slow && d < v * v / 5 + slow; return { swim: stop ? { x: 0, y: 0 } : stick(s, dx, dz), handR: !stop && (!slow || d > 14 || v < 2.5), handL: stop && r.speed > .6 }; };
// Is any part of the boat inside something solid?
const inside = s => { const r = s.rib; let w = 0; for (const [x, z] of [[0, -3.1], [-1.2, 0], [1.2, 0], [-1.2, 3], [1.2, 3], [0, 0]]) { const p = r.world(x, 0, z, V()); for (const d of s.town.decks) { if (d.gone || d.type === 'canopy') continue; if (d.pos.y + (d.pitch ? 0 : 0) < s.town.level(s.t) + .3) continue; const l = d.local(p, V()); if (!d.bare && Math.abs(l.x) < d.hw && Math.abs(l.z) < d.half) w = Math.max(w, Math.min(d.hw - Math.abs(l.x), d.half - Math.abs(l.z))); } } return w; };
const ROUTE = [[74, -3], [50, -4], [47, -33], [2, -33], [0, 40], [2, 96], [0, 40], [2, -33], [47, -33], [50, -4], [72, -6]];

if (want('drive')) for (const w of ['squall', 'storm', 'monster']) {
  const s = make(w, 1, [0]); let i = 0, top = 0, low = 1, deep = 0, off = 0, hard = 0, n = 0; say(s.swimmers.length === 2 && s.lead === s.swimmers[1] && s.rib.helm === s.swimmers[0], `${w}: one on the boat starts at the wheel, and the helicopter has a rescuer of its own`); for (const d of s.people) d.state === 'x';
  while (i < ROUTE.length && n++ < 60 * 200 && !s.over) { const [x, z] = ROUTE[i]; if (Math.hypot(x - s.rib.pos.x, z - s.rib.pos.z) < 7) i++; step(s, { 0: s.rib.helm ? drive(s, x, z) : { grab: n % 30 === 0 } }); top = Math.max(top, s.rib.speed); low = Math.min(low, up(s)); deep = Math.max(deep, inside(s)); if (!s.rib.helm) off++; if (process.env.V && n % 120 === 0) console.log((n / 60) | 0, 'leg', i, s.rib.pos.toArray().map(v => v.toFixed(1)).join(), 'v', s.rib.speed.toFixed(1), 'up', up(s).toFixed(2), 'in', inside(s).toFixed(2), s.swimmers[0].mode, !!s.rib.helm); }
  hard = s.log.filter(e => e === 'bump').length; say(i === ROUTE.length, `${w}: across the town and back in ${(n / 60).toFixed(0)} s, ${hard} bumps, off the wheel ${(off / 60).toFixed(0)} s`); say(low > .75, `${w}: stays upright (leans ${(Math.acos(low) * 57.3).toFixed(0)} degrees at most)`); say(deep < .45, `${w}: never inside a building (${deep.toFixed(2)} m at worst)`); say(top > 9 && top < 17, `${w}: top speed ${top.toFixed(1)} m/s`);
}
if (want('drive')) { // the numbers: open water beyond the last street
  const s = make('squall', 1, [0]), r = s.rib; for (let i = 0; i < 60; i++) step(s, { 0: {} }); r.tied = false; r.pos.set(130, r.pos.y, 90); r.v.set(0, 0, 0); r.done(); r.q.setFromAxisAngle(V(0, 1, 0), 0); s.swimmers[0].place(r.world(0, .78, .5, V()), V(0, 0, -1)); const go = (o, t) => { for (let i = 0; i < t * 60; i++) step(s, { 0: o() }); }; const z0 = [r.pos.x, r.pos.z];
  let t9 = 0; for (let i = 0; i < 60 * 9; i++) { step(s, { 0: { swim: stick(s, 0, -1), handR: true } }); if (!t9 && r.speed > 9) t9 = i / 60; } const v = r.speed, a = head(s); let tt = 0; while (Math.abs(Math.atan2(Math.sin(head(s) - a), Math.cos(head(s) - a))) < 1.5 && tt < 600) { step(s, { 0: { swim: stick(s, -1, 0), handR: true } }); tt++; } const x0 = r.pos.x, v1 = r.speed; let ts = 0; const p0 = r.pos.clone(); while (r.speed > .5 && ts < 900) { step(s, { 0: { handL: true } }); ts++; }
  console.log(`     flat out ${v.toFixed(1)} m/s, 0 to 9 in ${t9.toFixed(1)} s, a right angle in ${(tt / 60).toFixed(1)} s, stops from ${v1.toFixed(1)} m/s in ${(ts / 60).toFixed(1)} s and ${p0.distanceTo(r.pos).toFixed(0)} m`); say(tt < 180 && ts < 420, 'turns and stops like a small boat');
}
process.exitCode = bad ? 1 : 0;
