// Checks the parts of the deck rescues that the AI crew does not use. node test/deck.js
const fs = require('fs'), path = require('path'); console.warn = () => {}; globalThis.THREE = require('../vendor/three.min.js');
for (const f of ['sim', 'ships', 'ai']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js/storm', f + '.js'), 'utf8'));
const { Sim, clamp } = Rescue, V = (x, y, z) => new THREE.Vector3(x, y, z), idle = { x: 0, y: 0, yaw: 0, up: 0 }; let bad = 0;
const say = (ok, name, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, more); };
const go = (s, n, f = () => ({})) => { for (let i = 0; i < n; i++) { const o = f(i) || {}; s.step({ pilot: idle, swim: { x: 0, y: 0 }, winch: 0, ...o }); s.events.length = 0; } };
// Put the swimmer on foot at a place, with the helicopter hovering above it
function drop(s, p, high = 14) { const sw = s.swimmer; sw.mode = 'free'; sw.seat = null; s.lead = null; s.hookAt = null; s.hook.w = 1 / s.hook.m; for (const q of [sw.p.hL, sw.p.hR]) q.w = 1 / q.m; sw.place(p, V(0, 0, -1)); s.heli.pos.set(p.x - 2.92, p.y + high, p.z); s.heli.v.set(0, 0, 0); s.holdAt.copy(s.heli.pos); s.alt = s.heli.pos.y; s.hoistNow.set(p.x, p.y + high + 1.5, p.z); s.L = high; s.cable.forEach((c, i) => { c.x = p.x; c.y = p.y + high + 1.5 - high * (i + 1) / 16; c.z = p.z; c.vx = c.vy = c.vz = 0; }); }
const steer = (s, p) => { const f = s.swimmer.f.c, x = p.x - f.x, z = p.z - f.z, l = Math.hypot(x, z) || 1; return { x: x / l, y: -z / l }; };
{ // running up and down a heaving deck: speed, stumbles and jolts
  const s = new Sim('storm', { mission: 'tanker' }), T = s.tanker, sw = s.swimmer; go(s, 5); drop(s, T.world(5, 1, -46, V())); go(s, 60); let top = 0, jolt = [], off = 0, vx = null;
  go(s, 720, i => { const to = T.world((i / 180 | 0) % 2 ? 4 : -4, 0, (i / 90 | 0) % 2 ? -51 : -41, V()), v = sw.f.v.clone(); if (vx) jolt.push(v.distanceTo(vx) * 60); vx = v; top = Math.max(top, sw.pace); if (!sw.g) off++; return { swim: steer(s, to) }; }); jolt.sort((a, b) => a - b);
  const j = jolt[jolt.length * .99 | 0]; say(top > 4 && off < 40 && sw.f.up.y > .8, 'runs on deck', `top ${top.toFixed(1)} m/s, off the ground ${(off / 7.2).toFixed(0)}%, 99th percentile push ${j.toFixed(1)} m/s2`);
  jolt = []; vx = null; go(s, 60); go(s, 240, () => { const v = sw.f.v.clone(); if (vx) jolt.push(v.distanceTo(vx) * 60); vx = v; }); jolt.sort((a, b) => a - b); say(jolt[jolt.length * .99 | 0] < 12, 'stands still on deck', `99th percentile push ${jolt[jolt.length * .99 | 0].toFixed(1)} m/s2`);
}
{ // people wait where they are put down
  const s = new Sim('squall', { mission: 'tanker' }), T = s.tanker, d = s.people[2]; go(s, 5); drop(s, T.world(-5.6, 1, -46.4, V()), 24); go(s, 90, () => ({ winch: -1 })); go(s, 60, () => s.swimmer.f.c.distanceTo(d.f.c) > 1.45 ? { swim: steer(s, d.f.c) } : {}); go(s, 2, () => ({ hold: true })); say(s.tow === d, 'takes someone by the hand', `${s.swimmer.f.c.distanceTo(d.f.c).toFixed(2)} m away, ${s.swimmer.mode}, lock ${(s.lockT || 0).toFixed(1)} at ${s.t.toFixed(1)}, ${d.state}`); const to = V(4, 0, -40);
  go(s, 420, () => ({ hold: true, swim: steer(s, T.world(to.x, 0, to.z, V())) })); say(s.tow === d, 'keeps hold while the button is down'); go(s, 1); say(!s.tow, 'lets go with the button'); const at = T.local(d.f.hip, V()); go(s, 300, () => ({ swim: steer(s, T.world(-4, 0, -52, V())) })); const now = T.local(d.f.hip, V()); say(d.state === 'deck' && !s.tow && at.x > 1 && now.distanceTo(at) < 1.5, 'leaves them somewhere to wait', `${d.state}, moved ${now.distanceTo(at).toFixed(1)} m`);
}
{ // into the life raft
  const s = new Sim('squall', { mission: 'fleet' }), r = s.rafts[0], d = s.people.find(p => p.state === 'water' && p.home === s.boats[0].home); go(s, 5); const p = d.f.c.clone(); drop(s, V(p.x + 1.4, p.y - .3, p.z), 26); go(s, 30); go(s, 2, () => ({ hold: true })); const got = s.tow === d; let n = 0; while (n++ < 60 * 25 && d.f.c.distanceTo(r.pos) > 3) go(s, 1, () => ({ hold: true, swim: steer(s, r.pos) })); go(s, 40, () => ({ hold: true, swim: steer(s, r.pos) })); go(s, 400); const w = d.warm; go(s, 300);
  say(got && d.state === 'raft' && Math.hypot(d.f.c.x - r.pos.x, d.f.c.z - r.pos.z) < 2 && d.f.c.y > r.pos.y && d.warm === w, 'swims someone to the raft', `${d.state}, ${(n / 60).toFixed(0)} s, ${d.f.c.distanceTo(r.pos).toFixed(1)} m from its middle, raft tilt ${(r.tilt * 57).toFixed(0)}`);
  go(s, 600, i => ({ swim: steer(s, r.pos) })); say(s.swimmer.g === r || s.swimmer.f.c.y > r.pos.y, 'swimmer can climb into the raft', s.swimmer.g === r ? 'standing' : 'beside');
}
{ // landing on the ship, and refuelling
  const s = new Sim('storm', { mission: 'tanker' }), b = s.base; s.fuel = 100; let hit = 0; go(s, 900, () => { const p = b.world(0, 0, b.pad, V()), h = s.heli, gap = h.pos.y - p.y, k = v => clamp(v, -1, 1); if (s.hull < 1) hit = s.hull; return { pilot: { x: k((p.x - h.pos.x) * .15 - h.v.x * .2), y: k(-(p.z - h.pos.z) * .15 + h.v.z * .2), yaw: 0, up: gap > 2.8 ? -.3 : -.1 } }; });
  const gap = s.heli.pos.y - b.world(0, 0, b.pad, V()).y; say(s.landed && gap > 2.1 && gap < 3 && s.hull > .9 && s.fuel > 200, 'lands on the pad', `gap ${gap.toFixed(2)} m, airframe ${s.hull.toFixed(2)}, fuel ${s.fuel.toFixed(0)}`);
}
{ // a full cabin takes nobody else, and the ship empties it. Help makes it quicker
  const time = help => { const s = new Sim('squall', { mission: 'tanker', saved: ['Cook', 'Deckhand', 'Biscuit', 'Engineer', 'Bosun', 'Cadet'] }), b = s.base; if (s.room) say(false, 'six fill the cabin'); let n = 0; while (s.aboard + s.people.filter(d => d.state === 'leaving').length && n++ < 60 * 30) go(s, 1, i => { const p = b.world(0, 0, b.pad, V()), gap = s.heli.pos.y - p.y; return { pilot: { x: 0, y: 0, yaw: 0, up: clamp((4.2 - gap) * .3, -.6, .6) }, help: help && n % 20 === 0 }; }); go(s, 600); return [n / 60, s.people.filter(d => d.state === 'safe').length, s.people.filter(d => d.inside).length]; }, a = time(false), h = time(true);
  say(a[1] === 6 && h[1] === 6 && a[2] === 6 && h[0] < a[0], 'ship takes everyone in', `${a[0].toFixed(1)} s, or ${h[0].toFixed(1)} s with help`);
}
{ // containers: how the cargo goes as she sinks, and what happens to someone in the way
  const s = new Sim('storm', { mission: 'tanker' }), T = s.tanker; let v = 0; const left = []; s.heli.pos.y = 60; s.alt = 60; const n0 = T.cargo.length, top = []; for (let i = 0; i < 60 * 190; i++) { s.step({ pilot: idle, swim: { x: 0, y: 0 }, winch: 0 }); s.events.length = 0; s.fuel = 400; s.hull = 1; for (const c of T.cargo) v = Math.max(v, Math.hypot(c.vx, c.vz)); if (i % 1200 === 1199) { left.push(T.cargo.length); const l = T.cargo.filter(c => c.loose).map(c => Math.hypot(c.vx, c.vz)).sort((a, b) => a - b); top.push(l.length ? l[l.length >> 1].toFixed(1) : '-'); } }
  say(left[2] > n0 * .6 && left[8] < n0 * .5 && v < 9, 'containers slide off as she sinks', `${n0} then every 20 s: ${left.join(' ')}. Typical speed ${top.join(' ')}, fastest ${v.toFixed(1)} m/s`);
  const q = new Sim('squall', { mission: 'tanker' }), U = q.tanker, c = U.cargo.find(c => c.z > 30 && c.x < -9); go(q, 5); drop(q, U.world(c.x + 3.4, 1, c.z, V()), 24); U.cargo = [c]; go(q, 60); let fell = false; c.loose = true; c.age = 1; for (let i = 0; i < 180; i++) { c.vx = 2.5; go(q, 1); if (q.swimmer.down > 0) fell = true; } go(q, 240); say(fell && q.swimmer.rise > .9 && (q.swimmer.g || q.swimmer.wet > .1), 'a sliding container knocks you down, and you get up', `up ${q.swimmer.f.up.y.toFixed(2)}, in ${q.swimmer.g ? 'one piece on deck' : 'the water'}`);
}
{ // into the control room and out again
  const s = new Sim('squall', { mission: 'tanker' }), T = s.tanker; go(s, 5); drop(s, T.world(11.5, 1, 43, V()), 30); go(s, 30); let n = 0; const to = V(1.5, 8.9, 72); while (n++ < 60 * 25 && T.local(s.swimmer.f.c, V()).distanceTo(to) > 1.6) { const w = T.route(T.local(s.swimmer.f.c, V()), to, V()); go(s, 1, () => ({ swim: steer(s, T.world(w.x, 0, w.z, V())) })); } const l = T.local(s.swimmer.f.c, V()); say(l.distanceTo(to) < 1.7, 'up the stairs into the control room', `${(n / 60).toFixed(0)} s, at ${l.toArray().map(v => v.toFixed(1))}`);
}
{ // knocked overboard: hands work again within a couple of seconds, and the hook can be taken
  const s = new Sim('squall', { mission: 'tanker' }), T = s.tanker; go(s, 5); drop(s, T.world(23, 0, 0, V()), 24); s.swimmer.down = 1; s.swimmer.rise = 0; let n = 0; while (n++ < 300 && s.swimmer.mode !== 'off') { const p = s.swimmer.f.c; s.hook.x = p.x + .8; s.hook.y = p.y + .8; s.hook.z = p.z; go(s, 1, () => ({ clip: true })); }
  say(s.swimmer.mode === 'off', 'takes the hook again after being knocked into the sea', `${(n / 60).toFixed(1)} s`);
}
{ // when the sea drives everyone up to the deckhouse, they find a place each
  const s = new Sim('monster', { mission: 'tanker' }), run = {}; let min = 99, long = 0; go(s, 60 * 75, i => { if (i % 6) return; const l = s.people.filter(d => d.state === 'deck'); l.forEach((a, x) => l.forEach((b, y) => { if (y <= x) return; const n = a.f.c.distanceTo(b.f.c), k = x + '-' + y; min = Math.min(min, n); run[k] = n < .8 ? (run[k] || 0) + .1 : 0; long = Math.max(long, run[k]); })); }); const up = s.people.filter(d => d.refuge).length; say(long < 1.8 && min > .4 && up > 4, 'people on the ship stand apart', `closest ${min.toFixed(2)} m in passing, longest under 0.8 m ${long.toFixed(1)} s, ${up} on the deckhouse`);
}
process.exit(bad ? 1 : 0);
