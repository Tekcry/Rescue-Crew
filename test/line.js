// The guide line on a deck: taken with the right hand, it stays round the waist with both hands free for the casualty.  node test/line.js
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'limp', 'ships', 'wash', 'ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), idle = { x: 0, y: 0, yaw: 0, up: 0 }; let bad = 0; const say = (ok, what, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) bad++; };
const still = { swim: { x: 0, y: 0 } }, go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const o = f(i) || {}; s.step({ pilot: idle, winch: 0, ...o, crew: [0, 1, 2].map(k => ({ ...still, ...(o.crew?.[k] || {}) })) }); s.events.length = 0; s.fuel = 400; } };
const toward = (s, d, p) => { const x = p.x - d.f.c.x, z = p.z - d.f.c.z, l = Math.hypot(x, z) || 1; return { x: x / l, y: -z / l }; };
const deck = (w = 'squall') => { Dice.seed(5); const s = new Sim(w, { mission: 'tanker' }), T = s.tanker, d = s.swimmer; T.boarding = () => {}; go(s, 5); s.letHook(); d.mode = 'free'; d.seat = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; const z = -20; d.place(T.world(0, 1, z, V()), V(1, 0, 0));
  const p = s.people[0]; s.people.forEach(q => { if (q !== p) q.state = 'lost'; }); p.state = 'deck'; p.g = T; p.ves = T; p.spot = V(1.3, 0, z + .3); p.place(T.world(1.3, 1, z + .3, V()), V(-1, 0, 0));
  const at = off => { const q = T.world(off, 0, z, V()); s.heli.pos.set(q.x - 2.92, q.y + 17, q.z); s.heli.v.set(0, 0, 0); s.alt = s.heli.pos.y; s.holdAt.copy(s.heli.pos); }; at(8); s.L = 16.3; s.heli.point(s.C.hoist, s.hoistNow); s.hoistPrev.copy(s.hoistNow); s.cable.forEach((q, i) => { q.x = s.hoistNow.x; q.y = s.hoistNow.y - 16.3 * (i + 1) / 16; q.z = s.hoistNow.z; q.vx = q.vy = q.vz = 0; }); go(s, 150, () => { at(8); return {}; }); return { s, d, T, at, p }; };
const gap = (s, d) => s.as(d, () => s.hookGap());
// takes the line and pulls the hook in
const haul = o => { const { s, d, at } = o; let n = 0; go(s, 60 * 30, i => { at(8); const l = s.line, near = l && !l.by && s.as(d, () => s.lineNear()) >= 0, e = l && l.end; if (l && l.by && gap(s, d) < 2.4) return {}; n++; return { line: i === 0, crew: [{ handR: near || !!(l && l.by), swim: e && !l.by && !near ? toward(s, d, e) : { x: 0, y: 0 } }] }; }); return n / 60; };
{ const o = deck(), { s, d, at, p } = o, g0 = gap(s, d), took = haul(o), g1 = gap(s, d), grip1 = d.own.grip;
  say(g0 > 5 && s.line && s.line.by === d && g1 < 2.8, 'pulls the hook in with the right hand', `from ${g0.toFixed(1)} m to ${g1.toFixed(1)} m in ${took.toFixed(0)} s`);
  go(s, 240, () => { at(8); return {}; }); const g2 = gap(s, d);
  say(s.line && s.line.by === d && g2 < 3.6 && d.own.grip > grip1 - .01, 'hands off, the line stays round the waist and the hook stays in reach', `hook ${g2.toFixed(1)} m away after 4 s, grip ${grip1.toFixed(2)} to ${d.own.grip.toFixed(2)}`);
  go(s, 120, () => { at(8); return { winch: .6 }; }); /* the pilot gives them some slack */
  go(s, 60, () => { at(8); return { crew: [{ handL: true, handR: true, swim: toward(s, d, p.f.c) }] }; }); const tow = s.as(d, () => s.tow);
  say(tow === p && s.line && s.line.by === d, 'both hands take hold of the casualty with the line still held', `holding ${tow ? tow.name : 'nobody'}, hook ${gap(s, d).toFixed(1)} m away`);
  go(s, 200, () => { at(8); return { crew: [{ handL: true, handR: true, clipHold: true }] }; });
  say(p.strop >= 1 && (s.hung === p || s.carry === p), 'and fits the strop and hooks them on without letting the line go first', `strop ${(p.strop || 0).toFixed(2)}, on the hook: ${s.hung === p || s.carry === p}`); }
{ const o = deck(), { s, d, at } = o; haul(o); go(s, 30, () => { at(8); return {}; }); const had = s.line && s.line.by === d; go(s, 2, i => { at(8); return { crew: [{ float: i === 0 }] }; }); go(s, 20, () => { at(8); return {}; });
  say(had && !(s.line && s.line.by), 'B lets the line go'); }
{ const o = deck(), { s, d, at } = o; haul(o); go(s, 30, () => { at(8); return {}; }); s.as(d, () => s.knock(d, V(2, 0, 0), 1.5)); go(s, 20, () => { at(8); return {}; });
  say(!(s.line && s.line.by), 'knocked off their feet, the line is lost'); }
{ const o = deck(), { s, d, at, p } = o; go(s, 60, () => { at(8); return { crew: [{ handL: true, handR: true, swim: toward(s, d, p.f.c) }] }; }); const tow = s.as(d, () => s.tow), far = gap(s, d); go(s, 150, () => { at(8); return { crew: [{ handL: true, handR: true, clipHold: true }] }; });
  say(tow === p && far > 5 && p.strop >= 1 && !s.hung, 'the strop can be fitted before the hook arrives', `hook ${far.toFixed(1)} m away, strop ${(p.strop || 0).toFixed(2)}`); }
process.exit(bad ? 1 : 0);
