// Three swimmers step out onto the helipad together from a low hover, then climb back in, without the winch.
const fs = require('fs'), path = require('path'), warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['sim', 'limp', 'ships', 'rails', 'seats', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'harm', 'relief', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js/storm', f + '.js'), 'utf8'));
const { Sim } = Rescue, V = (x, y, z) => new THREE.Vector3(x, y, z); let bad = 0; const ok = (t, name, more = '') => { if (!t) bad++; console.log(t ? 'ok  ' : 'FAIL', name, more); };
const s = new Sim('squall', { hold: true, mission: 'rig', swimmers: 3, everyone: true }), pad = s.rig.by.H, at = pad.world(-1.5, 3.1, 0, V()), idle = { x: 0, y: 0, yaw: 0, up: 0 };
for (const d of s.people) d.state = 'safe'; s.people[19].state = 'deck'; // someone left, so it does not end early
const step = (n, crew) => { for (let i = 0; i < n; i++) { s.heli.pos.copy(at); s.heli.v.set(0, 0, 0); s.alt = at.y; s.holdAt && s.holdAt.copy(at); s.step({ pilot: idle, winch: 0, crew: s.swimmers.map((d, k) => crew(d, k, i)) }); s.events.length = 0; } }, none = () => ({ swim: { x: 0, y: 0 } });
step(60, none); ok(s.swimmers.every(d => d.mode === 'sill'), 'all three start in the doorway'); ok(s.asks(s.swimmers[1]).l.some(a => a.label === 'Step out'), 'the button says so');
step(1, () => ({ swim: { x: 0, y: 0 }, grab: true })); step(110, none);
ok(s.swimmers.every(d => d.mode === 'free' && d.g === pad), 'all three are standing on the helipad', s.swimmers.map(d => d.mode + ':' + (d.g && d.g.id)).join(' ')); ok(s.swimmers.every(d => Math.hypot(d.f.v.x, d.f.v.z) < 1.5), 'and steady');
const door = k => s.heli.point(s.C.sills[k].clone().setX(2.4), V());
step(420, (d, k, i) => { if (d.mode !== 'free') return none(); const p = door(k), x = p.x - d.f.c.x, z = p.z - d.f.c.z, l = Math.hypot(x, z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw), g = Math.min(1, l); const press = i % 40 === k * 12; return { swim: { x: (x * c - z * n) / l * g, y: -(x * n + z * c) / l * g }, grab: press }; });
ok(s.swimmers.every(d => d.mode === 'sill'), 'all three are back in their seats', s.swimmers.map(d => d.mode).join(' ')); process.exit(bad ? 1 : 0);
