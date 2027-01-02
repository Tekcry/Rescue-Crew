// The helicopter's body is solid against everything, a blow hurts the part that took it and the thing it struck, and an engine alight ends in an explosion. node test/body.js
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..');
const warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn; for (const f of ['sim', 'limp', 'ships', 'rails', 'wash', 'rig', 'wreck', 'collapse', 'town', 'rib', 'pour', 'seats', 'harm', 'relief', 'ai', 'rig-ai']) (0, eval)(fs.readFileSync(path.join(js, 'js/storm', f + '.js'), 'utf8'));
const { Sim, ROTOR } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + n, x); };
const inp = (p = {}) => ({ pilot: { x: 0, y: 0, yaw: 0, up: 0, ...p }, winch: 0, swim: { x: 0, y: 0 } }), make = (m, w = 'squall', hold = true) => { Dice.seed(3); const s = new Sim(w, { hold, mission: m }); for (let i = 0; i < 30; i++) s.step(inp()); return s; };
const put = (s, p, yaw = 0) => { const h = s.heli; s.parked = null; h.q.setFromAxisAngle(UP, yaw); h.v.set(0, 0, 0); h.w.set(0, 0, 0); h.pos.copy(p); s.holdAt.copy(p); s.alt = p.y; s.yaw = yaw; };
// Flown nose first at a point at this speed until something of it touches, then left alone for T seconds. Answers the deepest any part of the body was ever inside anything, or null if there was no clear air to start from
const ram = (s, at, yaw, sp, T = 3, from = 22) => { const h = s.heli, d = V(-Math.sin(yaw), 0, -Math.cos(yaw)), p = at.clone().addScaledVector(d, -from); put(s, p, yaw); const touch = () => { const r = s.rotors(); return r.main || r.tail || r.boom || s.bodyIn() > 0; }; if (touch()) return null;
  /* brought up to half a metre short of the first thing it would meet, without the game running */ let far = 0; while (far < from * 2 && !touch()) { p.addScaledVector(d, .25); far += .25; put(s, p, yaw); } if (far >= from * 2) return null; p.addScaledVector(d, -.5); put(s, p, yaw); if (touch()) return null;
  let deep = 0, t = 0; while (!s.bodyHits && s.blades && !s.tailLoss && deep < .02 && t < 1.5) { p.addScaledVector(d, sp / 60); put(s, p, yaw); h.v.copy(d).multiplyScalar(sp); s.hull = 1; s.step(inp()); t += 1 / 60; deep = Math.max(deep, s.bodyIn()); }
  const first = s.bodyHits || deep ? 'body' : !s.blades ? 'blades' : s.tailLoss ? 'tail' : 'nothing'; for (let i = 0; i < T * 60; i++) { s.step(inp()); deep = Math.max(deep, s.bodyIn()); } return { deep, first }; };
{ // nothing of it is ever inside anything: flown at houses, flats, a church, a bus, a pole and a tree from four sides at three speeds and two heights
  let n = 0, worst = 0, where = '', firsts = {}; const s0 = make('flood'); for (const type of ['house', 'flat', 'church', 'bus', 'pole', 'tree']) { const ids = [s0.decks.filter(v => v.type === type && (type !== 'house' || v.floors === 2))[0].id];
    for (const id of ids) for (const yaw of [0, 1.571, 3.142, 4.712]) for (const [sp, up] of yaw % 3 < 1 ? [[4, .5], [16, 3.5]] : [[16, .5], [4, 3.5]]) { const s = make('flood'), v = s.decks.find(o => o.id === id), r = ram(s, V(v.pos.x, v.pos.y + up, v.pos.z), yaw, sp, 1.5); if (!r) continue; n++; firsts[r.first] = (firsts[r.first] || 0) + 1; if (r.deep > worst) { worst = r.deep; where = `${id} from ${yaw.toFixed(1)} at ${sp} m/s, ${up} m over the eaves, ${r.first} first`; } } }
  ok('flood: flown into everything in the town, no part of the body is ever more than a hand inside anything', n >= 18 /* of 24: flights with a neighbour in the way are left out, and houses stand in rows */ && worst < .5, `${n} flights, deepest ${worst.toFixed(2)} m (${where}); first to touch: ${JSON.stringify(firsts)}`);
}
for (const [m, pick] of [['tanker', s => [s.tanker, ...s.decks.filter(v => v !== s.tanker && !v.raft).slice(0, 3)]], ['trawler', s => [s.boats[0]]], ['rig', s => [...s.rig.mods.filter(v => v.tall > 4).slice(0, 5), ...s.decks.filter(v => !v.rig && !v.raft).slice(0, 2)]]]) {
  let n = 0, worst = 0, where = ''; const k = pick(make(m)).length; for (let i = 0; i < k; i++) for (const yaw of [0, 1.571, 3.142, 4.712]) for (const [sp, up] of yaw % 3 < 1 ? [[4, 1.5]] : [[14, 6]]) { const s = make(m), v = pick(s)[i], r = ram(s, V(v.pos.x, v.pos.y + up, v.pos.z), yaw, sp, 1.5, (v.span || v.half || 8) + 24); if (!r) continue; n++; if (r.deep > worst) { worst = r.deep; where = `${v.id || v.kind || i} from ${yaw.toFixed(1)} at ${sp} m/s, ${r.first} first`; } }
  ok(m + ': nor into a ship, a rock or the rig', n > (m === 'trawler' ? 1 : 5) && worst < .5, `${n} flights, deepest ${worst.toFixed(2)} m (${where})`);
}
// A low house met with the nose: the rotor passes over the ridge, so it is the cabin that takes it
const nose = sp => { for (const [id, yaw] of NOSE) { const s = make('flood'), v = s.decks.find(o => o.id === id), r = ram(s, V(v.pos.x, v.pos.y + .5, v.pos.z), yaw, sp, 3); if (r && r.first === 'body' && s.lastBlow && s.lastBlow.part !== 'boom') return s; } return null; };
const NOSE = []; { const s0 = make('flood'); for (const v of s0.decks.filter(o => o.type === 'house' && o.floors === 2).slice(0, 3)) for (const yaw of [0, 1.571, 3.142, 4.712]) { if (NOSE.length) break; const s = make('flood'), r = ram(s, V(v.pos.x, v.pos.y + .5, v.pos.z), yaw, 5, .1); if (r && r.first === 'body' && s.lastBlow.part !== 'boom') NOSE.push([v.id, yaw]); } }
{ const a = nose(2.5), b = nose(7), c = nose(15);
  ok('a light knock on the cabin dents it and it flies on', a && a.cabinHp < 1 && a.cabinHp > .8 && a.hull > .8 && a.blades === 1 && a.downT === null, a && `cabin ${a.cabinHp.toFixed(2)}, airframe ${a.hull.toFixed(2)}, met a ${a.lastBlow.kind} at ${a.lastBlow.vn.toFixed(1)} m/s`);
  ok('a hard one crumples it', b && b.cabinHp < .65 && b.cabinHp < a.cabinHp, b && `cabin ${b.cabinHp.toFixed(2)}, airframe ${b.hull.toFixed(2)} at ${b.lastBlow.vn.toFixed(1)} m/s`);
  ok('flown into a house at speed it is finished', c && c.hull === 0 && c.downT !== null, c && `cabin ${c.cabinHp.toFixed(2)} at ${c.lastBlow.vn.toFixed(1)} m/s`);
}
{ // the stick is heavy with the cabin crushed in
  const go = hp => { const s = make('trawler'); put(s, V(300, 40, 300)); s.cabinHp = hp; for (let i = 0; i < 180; i++) s.step(inp({ x: 1 })); return Math.hypot(s.heli.v.x, s.heli.v.z); }, a = go(1), b = go(.3);
  ok('with the cabin crushed in the stick gives less', b < a * .75 && b > a * .2, `${a.toFixed(1)} m/s after 3 s whole, ${b.toFixed(1)} with the cabin at 30%`);
}
{ // the engine
  const climb = hp => { const s = make('trawler'); put(s, V(300, 40, 300)); s.engineHp = hp; for (let i = 0; i < 300; i++) s.step(inp({ up: 1 })); return s.heli.v.y; }, a = climb(1), b = climb(.5), c = climb(0);
  ok('a hurt engine has less to give, and a dead one will not hold it up', b < a - .5 && c < -1, `full lever: ${a.toFixed(1)} m/s whole, ${b.toFixed(1)} at half, ${c.toFixed(1)} with none`);
  const s = make('trawler'); put(s, V(300, 60, 300)); s.ignite(); const fuse = s.fuse; let t = 0, hp5 = 0; while (!s.heliBlown && t < 60) { s.step(inp()); t += 1 / 60; if (Math.abs(t - 5) < .01) hp5 = s.engineHp; }
  ok('alight in the air the engine fades and then it blows up', s.heliBlown && fuse >= 18 && fuse <= 43 && Math.abs(t - fuse) < .2 && hp5 < .8 && s.hull === 0 && s.blades === 0, `fuse ${fuse.toFixed(0)} s, blew at ${t.toFixed(0)} s, engine at ${hp5.toFixed(2)} after 5 s`);
  const w = make('trawler'); put(w, V(300, 60, 300)); w.bladeStrike({ kind: 'test', p: V(300, 63, 305), n: V(0, 0, -1), s: 2, v: null }); w.ignite(); ok('a wreck alight goes sooner', w.fuse >= 3 && w.fuse <= 12, `fuse ${w.fuse.toFixed(1)} s`);
  const d = make('trawler'); put(d, V(300, 60, 300)); d.ignite(); for (let i = 0; i < 60; i++) d.step(inp()); d.heli.pos.y = -6; d.step(inp()); ok('under the water the fire is out', d.fireT === 0 && !d.heliBlown);
  s.fresh(); ok('a new helicopter is whole', s.cabinHp === 1 && s.engineHp === 1 && s.skidHp === 1 && !s.fireT && !s.heliBlown && s.blades === 1);
}
// Coming down on a flat roof at a given speed
const land = (vy, prep) => { const s = make('flood'), v = s.decks.filter(o => o.type === 'flat' && !o.pitch).sort((a, b) => b.hw * b.half - a.hw * a.half)[0], h = s.heli; put(s, V(v.pos.x, v.pos.y + 2.62 + 2, v.pos.z)); if (prep) prep(s); let t = 0; while (!s.landed && t < 4) { h.v.set(0, vy, 0); h.w.set(0, 0, 0); s.step(inp({ up: -1 })); t += 1 / 60; } for (let i = 0; i < 90; i++) s.step(inp({ up: -1 })); return s; };
{ const a = land(-2), b = land(-5), c = land(-8.5), e = land(-16);
  ok('set down firmly nothing breaks', a.skidHp === 1 && a.cabinHp === 1 && a.hull > .95, `skids ${a.skidHp.toFixed(2)}, airframe ${a.hull.toFixed(2)}`);
  ok('a heavy landing bends the skids', b.skidHp < .85 && b.skidHp > 0 && b.cabinHp === 1 && b.blades === 1, `skids ${b.skidHp.toFixed(2)}, airframe ${b.hull.toFixed(2)}`);
  ok('a harder one takes the skids off and buckles the floor', c.skidHp === 0 && c.cabinHp < 1 && c.cabinHp > 0, `skids ${c.skidHp.toFixed(2)}, cabin ${c.cabinHp.toFixed(2)}, airframe ${c.hull.toFixed(2)}`);
  ok('dropped from height it is finished', e.hull === 0, `cabin ${e.cabinHp.toFixed(2)}${e.fireT ? ', alight' : ''}${e.heliBlown ? ', blown up' : ''}`);
  const f = land(-2.2, s => { s.skidHp = 0; }), g = land(-.8, s => { s.skidHp = 0; });
  ok('with the skids gone, put down with any speed on it goes over', f.blades === 0, `blades ${f.blades}`); ok('and put down as softly as it can be, it stays up', g.blades === 1 && g.landed, `blades ${g.blades}`);
  const b2 = land(-7, s => { s.ignite(); }); ok('alight and landed hard, it blows up there', !!b2.heliBlown);
}
{ // what is struck: wires, a chimney, a pole
  const s = make('flood'), T = s.town, p = T.poles[3], up = l => T.spans.filter(x => (T.poles[x.from] === p || T.poles[x.to] === p) && (!l || x.deck === l) && !x.cut).length, l = T.spans.find(x => T.poles[x.from] === p && x.wire !== undefined && x.deck.solid.filter(b => b.wire).length > 8).deck, w = l.solid.find(b => b.wire), n0 = up(l); s.blowOn(l, w, p.pos.clone(), V(1, 0, 0), 10, 5000);
  ok('a wire that is struck is cut, and only that one', n0 > 1 && up(l) === n0 - 1 && !l.solid.some(b => b.wire && b.n === w.n) && l.solid.some(b => b.wire) && !p.gone && !p.felled, n0 + ' to ' + up(l));
  const arm = p.solid.find(b => b.arm); s.blowOn(p, arm, p.pos.clone(), V(1, 0, 0), 10, 5000); { const on = k => T.spans.filter(x => x.kind === k && !x.cut && (T.poles[x.from] === p || T.poles[x.to] === p)).length; ok('the cross-arm taken off takes the rest of its wires, and not the services tied under it', !p.solid.some(b => b.arm) && on('lv') === 0 && on('abc') > 0, on('lv') + ' and ' + on('abc')); }
  const q = T.poles[9], tied = T.spans.filter(x => T.poles[x.from] === q || T.poles[x.to] === q);
  s.blowOn(q, null, q.pos.clone(), V(1, 0, 0), 2, 15000); const stood = !q.felled; s.blowOn(q, null, q.pos.clone(), V(1, 0, 0), 8, 60000);
  ok('a pole stands a nudge and goes over to a hard blow, with the wires that ran to it', stood && q.felled && tied.length > 1 && tied.every(x => x.cut) && T.poles.filter(x => x.felled).length === 1);
  const hs = s.decks.find(v => v.type === 'house' && v.solid.some(b => b.chimney)), ch = hs.solid.find(b => b.chimney); s.blowOn(hs, ch, hs.pos.clone(), V(1, 0, 0), 1, 3000); const kept = hs.solid.includes(ch); s.blowOn(hs, ch, hs.pos.clone(), V(1, 0, 0), 4, 20000);
  ok('a chimney stands a touch and is knocked off by a blow; the house stands', kept && !hs.solid.includes(ch) && !hs.gone && !hs.caved && hs.solid.some(b => b.body));
}
{ // flown tail first into the wires between two poles: the wire is cut where it was met
  const s = make('flood'); let done = null; for (const p of s.decks.filter(v => v.type === 'line' && Math.abs(Math.sin(v.yaw)) < .05 && v.solid.some(b => b.wire))) for (const sg of [1, -1]) for (const fr of [.5, .25, .75]) { if (done) break; const Y = sg * Math.PI / 2, tail = ROTOR.TAILHUB.clone().applyAxisAngle(UP, Y), w = p.solid.find(b => b.wire), mid = p.world((w.x0 + w.x1) / 2, w.y0, w.z0 + (w.z1 - w.z0) * fr, V()), at = b => V(mid.x - tail.x - b * sg, mid.y - tail.y, mid.z - tail.z); put(s, at(6), Y); let r = s.rotors(); if (r.main || r.tail || r.boom || s.bodyIn()) continue;
    let b = 6; while (b > -3 && !r.main && !r.tail && !r.boom) { b -= .1; put(s, at(b), Y); r = s.rotors(); } if (r.main || !r.tail || !r.tail.b || !r.tail.b.wire) continue; const q = r.tail.v /* the line it met, which may be a service line in front of the one it was backed at */, n0 = q.solid.filter(x => x.wire).length; s.heli.v.set(2 * sg, 0, 0); s.step(inp()); done = { lost: s.tailLoss, cut: n0 - q.solid.filter(x => x.wire).length, blades: s.blades, met: s.tailHit && s.tailHit.kind }; }
  ok('the tail rotor in the wires: it is gone, and so is the wire', done && done.lost === 1 && done.cut >= 1 && done.blades === 1, JSON.stringify(done));
  const T = s.town, held = [], n = {}; for (const x of T.spans) { if (x.cut) continue; const v = x.deck, b = v && v.solid.find(q => q.wire && q.n === x.wire), k = x.kind + (x.service ? ' service' : ''); if (b) s.blowOn(v, b, v.world((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2, V()), V(0, 1, 0), 10, 5000); n[k] = (n[k] || 0) + 1; if (!x.cut || v.solid.some(q => q.wire && q.n === x.wire)) held.push(k); }
  ok('and so does every other cable in the town, of every kind', !held.length && Object.keys(n).length > 2, JSON.stringify(n) + (held.length ? ' held: ' + held : ''));
}
{ // blown up on a house: the roof goes and the chimney with it
  const s = make('flood'), v = s.decks.find(o => o.type === 'house' && o.solid.some(b => b.chimney)); put(s, V(v.pos.x, v.pos.y + 4, v.pos.z)); s.explode(); ok('blown up on a house, the roof under it is broken in', v.caved > 0 && !v.solid.some(b => b.chimney) && !v.gone);
}
{ // and none of this happens to one that touches nothing
  for (const m of ['trawler', 'tanker', 'flood', 'rig']) { const s = make(m, 'storm'); for (let i = 0; i < 240; i++) s.step(inp()); const parked = s.bodyHits || 0; s.parked = null; for (let i = 0; i < 360; i++) s.step(inp({ up: i < 200 ? .6 : 0 })); ok(m + ': standing at its base and lifting off, nothing touches it', !parked && !s.bodyHits && s.cabinHp === 1 && s.skidHp === 1 && s.blades === 1 && !s.fireT, `airframe ${s.hull.toFixed(2)}`); }
}
process.exit(bad ? 1 : 0);
