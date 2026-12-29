// What can go badly wrong on the space station by somebody's own hand: air let out of rooms with people in them, and what the body does without it.
// node test/space-danger.js
const fs = require('fs'), path = require('path'), warn = console.warn; console.warn = () => {}; require('../js/math.js'); require('../js/water.js'); globalThis.THREE = require('../vendor/three.min.js'); console.warn = warn;
for (const f of ['storm/sim', 'storm/limp', 'space/shipart', 'space/station', 'space/move', 'space/climb', 'space/lanyard', 'space/limbs', 'space/ship', 'space/sim', 'space/rescue', 'space/tool', 'space/faults', 'space/perils', 'space/leave', 'space/ai', 'space/hazard']) (0, eval)(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'));
Space.FULL = false; // the same hole in the Lab every time
const { SpaceSim, OUT, HUB, LOCK, LAB, HAB, BOAT } = Space, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let bad = 0; const ok = (n, t, x = '') => { console.log(t ? 'ok  ' : 'FAIL', n, x); if (!t) bad++; }, near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const make = (w = 'squall', o = {}) => { Dice.seed(o.seed || 1); const s = new SpaceSim(w, { moored: true, crew: [1, 2], ...o }); s.seen = []; s.run = (sec, f = () => ({}), g = () => ({})) => { for (let i = 0; i < sec * 60; i++) { s.step({ crew: [f(i), g(i)] }); for (const e of s.events) s.seen.push(e.type); s.events.length = 0; } }; s.until = (f, most = 300) => { const t = s.t; while (!f() && s.t - t < most) s.run(1 / 60); return s.t - t; }; return s; };
const H = (s, id) => s.st.hatches.find(h => h.id === id), someone = (s, m, p) => { const d = s.people.find(d => !d.suit && d.plight === 'walk'); s.put(d, p, V(1, 0, 0)); d.z.room = m; d.wait = 1e9; return d; }, label = (s, d, h) => { const e = s.can(d).find(e => e.ref === h); return e ? e.label + (e.dead ? ' (dead)' : '') : 'nothing'; };
{ // the valve of a hatch with nothing behind it
  const s = make('squall'), S = s.st, h = H(s, 'lab'), d = s.crew[0], m = someone(s, HUB, V(1.5, 0, .4)); s.put(d, V(h.lev[0].x - .8, h.lev[0].y, h.lev[0].z + .3), V(1, 0, 0)); s.run(.5);
  ok('the Lab is empty, the Hub full, and the hatch between is held shut', S.p[LAB] < .05 && S.p[HUB] > .95 && !S.free(h) && !S.vents(h) && S.bleeds(h));
  ok('it offers its valve all the same, in the same words as ever', label(s, d, h) === 'Let air through', label(s, d, h));
  const x0 = m.z.c.x; S.valve(h); const t = s.until(() => h.k > .9, 60), tp = S.p[HUB]; ok('the Hub empties through it and the hatch swings open', h.k > .9 && tp < .15, `${t.toFixed(1)} s, pressure ${tp.toFixed(2)}`);
  ok('whoever was loose in there has been carried toward it', m.z.c.x - x0 > .5, `${(m.z.c.x - x0).toFixed(1)} m`); ok('and it could be heard', s.seen.includes('rush'));
  const t0 = s.t - t; s.until(() => m.out, 40); const awake = s.t - t0; ok('about a dozen seconds awake', awake > 9 && awake < 22, `${awake.toFixed(1)} s from the valve`);
  s.until(() => m.state === 'lost', 200); const dead = s.t - t0; ok('dead after about a minute and a half', m.state === 'lost' && dead > 80 && dead < 110, `${dead.toFixed(0)} s`);
}
{ // air comes back in time
  const s = make('squall'), S = s.st, h = H(s, 'lab'), m = someone(s, HUB, V(1.5, 0, .4)); S.valve(h); s.until(() => h.k > .9, 60); s.run(55); const vac = m.vac; ok('a minute without air: passed out, alive', m.out && m.state === 'in' && vac > 40, `${vac.toFixed(0)} s of it`);
  S.holes[0].open = false; s.until(() => S.p[HUB] > .6, 200); const top = m.vac; s.run(60); const mid = m.vac; s.run(120); ok('with air again the harm goes back down, slowly', m.state !== 'lost' && top < 88 && mid < top - 15 && m.vac < 1, `${top.toFixed(0)} s at worst, ${mid.toFixed(0)} a minute later, ${m.vac.toFixed(0)} after three`);
}
{ // the valve shut again while the air is still going
  const s = make('squall'), S = s.st, h = H(s, 'lab'), d = s.crew[0]; s.put(d, V(h.lev[0].x - .8, h.lev[0].y, h.lev[0].z + .3), V(1, 0, 0)); S.valve(h); s.run(2); ok('it can be shut again', label(s, d, h) === 'Shut', label(s, d, h)); S.turn(h, false); const p = S.p[HUB]; s.run(20); ok('and the Hub fills up again', p < .9 && S.p[HUB] > p && h.k === 0, `${p.toFixed(2)} to ${S.p[HUB].toFixed(2)}`);
}
{ // the airlock, with power and without
  const s = make('squall'), S = s.st, inn = H(s, 'inner'), out = H(s, 'outer'); S.holes[0].open = false; S.p[LAB] = 1; inn.k = inn.to = 1; S.sort(); s.run(1); S.turn(out, true); s.until(() => out.k > .9, 40); ok('lit: asked for the outer door, the inner one shuts first and the Hub keeps its air', inn.k === 0 && out.k > .9 && S.p[HUB] > .95);
  const q = make('squall'), Q = q.st, i2 = H(q, 'inner'), o2 = H(q, 'outer'), m = someone(q, HUB, V(1.2, 0, .9)); Q.holes[0].open = false; Q.p[LAB] = 1; const dark = sec => { for (let i = 0; i < sec * 60; i++) { q.run(1 / 60); Q.bat = 0; } }; Q.bat = 0; i2.k = i2.to = 1; Q.sort(); dark(1); ok('dark: the station has no power', Q.dead && Q.manual);
  Q.turn(o2, true); let t = 0; while (Q.p[HUB] >= .1 && t < 60) { dark(1 / 60); t += 1 / 60; } ok('dark: the outer door opens with the inner one open, and the Hub goes with it', i2.k === 1 && o2.k > .9 && Q.p[HUB] < .1, `${t.toFixed(1)} s`); dark(8); ok('whoever was loose in the Hub is out of it', m.z.room !== HUB, `in room ${m.z.room}, ${near(m.z.c, V(1.2, 0, .9)).toFixed(1)} m away`);
  const a = make('squall'), A = a.st, mate = new SpaceMate(1), i3 = H(a, 'inner'), o3 = H(a, 'outer'); A.holes[0].open = false; A.p[LAB] = 1; A.bat = 0; i3.k = i3.to = 1; A.sort(); a.put(a.crew[1], V(Space.LX, 0, 4.6), V(1, 0, 0)); mate.order = null; let low = 1; for (let n = 0; n < 60 * 60; n++) { mate.d = a.crew[1]; mate.s = a; mate.t = a.t; mate.i = 1; const r = mate.crank(o3, 1) || {}; a.step({ crew: [{}, r] }); a.events.length = 0; A.bat = 0; low = Math.min(low, A.p[HUB]); if (o3.k > .9) break; }
  ok('dark: the AI shuts the inner door before it opens the outer one', o3.k > .9 && i3.k === 0 && low > .9, `outer ${o3.k.toFixed(1)}, inner ${i3.k.toFixed(1)}, Hub never under ${low.toFixed(2)}`);
}
{ // the desperate carry: somebody with no suit, from the Habitat through the empty Lab to the ship. Whoever decides opens the valves; the partner does the carrying
  const s = make('squall'), S = s.st, lab = H(s, 'lab'), hab = H(s, 'hab'), mate = new SpaceMate(1), c = s.crew[1], P = s.people.find(d => !d.suit && d.z.room === HAB && d.plight === 'walk'), k = s.people.indexOf(P); c.buddy = mate; s.put(c, V(14, 0, 0), V(1, 0, 0)); c.z.room = LAB; for (const d of s.people) if (d !== P && d.z.room === HAB) d.hood = 1e9; /* the others have hoods on, which is no help to them in this */
  const step = () => { s.step({ crew: [{}, mate.think(s)] }); s.events.length = 0; }, till = (f, most) => { const t = s.t; while (!f() && s.t - t < most) step(); return s.t - t; }; let top = 0;
  S.valve(lab); const t1 = till(() => lab.k > .9, 60); ok('first the Hub and the ship are let out into the Lab', lab.k > .9 && S.p[HUB] < .15 && S.p[BOAT] < .15, `${t1.toFixed(0)} s`);
  S.valve(hab); const t0 = s.t; mate.tell({ kind: 'get', who: k, by: 0 }); const t2 = till(() => hab.k > .9, 60), t3 = till(() => P.z.by === c, 60), t4 = till(() => { top = Math.max(top, P.vac); return c.z.room === HUB && P.z.room === HUB; }, 90); S.turn(lab, false);
  const t5 = till(() => { top = Math.max(top, P.vac); return S.p[P.z.room] >= .3; }, 90), all = s.t - t0; till(() => P.state === 'safe' || P.state === 'lost', 240);
  ok('then the Habitat, and the carry: inside a minute and a half without air', P.state !== 'lost' && top < 90 && top > 20, `Habitat out in ${t2.toFixed(0)} s, in hand after ${t3.toFixed(0)}, in the Hub after ${t4.toFixed(0)}, air again after ${t5.toFixed(0)}: ${all.toFixed(0)} s in all, ${top.toFixed(0)} s without air`);
  ok('and they are strapped into a seat, alive', P.state === 'safe', P.state + ' ' + (P.strapped ? 'strapped' : ''));
}
Space.RISKS = { o2: 1, nh3: 1 }; // from here on every station has both lines leaking
{ // oxygen: a hiss, a tripped breaker, and what a spark does
  const s = make('storm'), S = s.st, O = s.oxy, folk = () => s.people.filter(d => !d.suit && d.z.room === HAB && d.state !== 'lost').length, n0 = folk(); ok('an oxygen line is leaking in the Habitat, and the Habitat breaker has tripped', !!O && O.m === HAB && O.leak && (S.torn[1] || S.sw[1] === false) && !S.feed(HAB), `${n0} people in there`);
  s.run(40); ok('it can be heard, and the air in there is rich with it', s.seen.includes('hiss') && S.rich[HAB] > .4, S.rich[HAB].toFixed(2)); ok('with no power there is no spark, and nothing happens', !s.seen.includes('spark') && !s.seen.includes('ablaze') && folk() === n0);
  S.torn[1] = false; S.sw[1] = true; const c = s.crew[0]; s.put(c, V(22, 0, 0), V(1, 0, 0)); const w = c.own.wound; s.until(() => s.seen.includes('ablaze'), 8); ok('power back on: the bare cable sparks, and the room goes up', s.seen.includes('spark') && s.seen.includes('ablaze') && S.blaze[HAB] > 5, `burning for ${S.blaze[HAB].toFixed(0)} s more`);
  ok('nobody in there without a suit lives through it', n0 > 0 && folk() === 0, `${n0} lost`); ok('and whoever is in a suit is thrown and hurt', c.own.wound > w + .3, `${w.toFixed(2)} to ${c.own.wound.toFixed(2)}`);
  for (const h of S.hatches) if (h.id === 'hab') h.k = h.to = 0; S.sort(); S.p[HAB] = 0; s.run(.2); ok('let the air out and it is out', S.blaze[HAB] === 0 && s.seen.includes('puffed'));
}
{ // the valve first
  const s = make('storm'), S = s.st, O = s.oxy, n0 = s.people.filter(d => !d.suit && d.z.room === HAB).length, mate = new SpaceMate(1), c = s.crew[1]; c.buddy = mate; s.put(c, V(21, 0, 0), V(1, 0, 0)); c.z.room = HAB; let t = 0; while (O.leak && t < 60) { s.step({ crew: [{}, mate.think(s)] }); s.events.length = 0; t += 1 / 60; }
  ok('the AI, in the room with it, shuts the valve', !O.leak, `${t.toFixed(0)} s`); s.run(45); ok('and the air clears', S.rich[HAB] < .4, S.rich[HAB].toFixed(2)); S.torn[1] = false; S.sw[1] = true; s.run(20); ok('then the power can go back on: sparks, no fire, nobody lost', s.seen.includes('spark') && !s.seen.includes('ablaze') && s.people.filter(d => !d.suit && d.z.room === HAB && d.state !== 'lost').length === n0);
}
{ // coolant
  const s = make('storm'), S = s.st, K = s.cool; s.run(20); ok('a coolant line is blowing in the Lab; with the Lab empty of air it all goes out of the hole', !!K && K.m === LAB && K.leak && S.p[LAB] < .1 && S.tox[LAB] === 0);
  S.holes[0].open = false; S.p[LAB] = 1; s.run(30); ok('the Lab mended and filled, it fills with ammonia', S.tox[LAB] > .6, S.tox[LAB].toFixed(2));
  const m = someone(s, LAB, V(10, 0, .3)), hooded = s.people.find(d => !d.suit && d !== m && d.z.room === HAB); s.put(hooded, V(11, 0, -.3), V(1, 0, 0)); hooded.z.room = LAB; hooded.wait = 1e9; hooded.hood = 200; const t0 = s.t; s.until(() => m.out, 60); const tf = s.t - t0; s.until(() => m.state === 'lost', 120); const tl = s.t - t0;
  ok('somebody with no suit in there passes out, and is dead in a minute or so', m.state === 'lost' && tf > 12 && tf < 35 && tl > 40 && tl < 90, `out after ${tf.toFixed(0)} s, dead after ${tl.toFixed(0)}`); ok('somebody in an air hood is not', hooded.state !== 'lost' && !hooded.out && hooded.vac < 5);
  const c = s.crew[0]; s.put(c, V(11.5, 0, 0), V(1, 0, 0)); s.run(15); const f = c.own.foul; ok('it settles on a suit', f > .3, f.toFixed(2)); K.did(K.valve); S.hatch.k = S.hatch.to = 0; S.sort(); S.tox[BOAT] = 0; const B = s.ship; s.put(c, s.berth(5), V(1, 0, 0)); c.z.room = BOAT; s.run(30); ok('and comes off it again in the cabin', c.z.room === BOAT && S.tox[BOAT] > .25, `cabin ${S.tox[BOAT].toFixed(2)} after 30 s`); void B;
  const d = s.crew[1]; d.own.foul = .8; s.put(d, V(3, .1, 6), V(1, 0, 0)); d.z.room = OUT; s.run(26); ok('half a minute outside and the suit is clean', d.own.foul < .05, d.own.foul.toFixed(2));
}
{ // thrusters
  const s = make('squall', { moored: false, far: 30 }), B = s.ship, d = s.crew[1]; s.run(.1); B.acc.set(0, 0, -.6); const dir = V(0, 0, .6).applyQuaternion(B.Q).normalize(), at = B.at(Space.SHIP.engines[2].p, V()).addScaledVector(dir, 4); /* four metres behind one of the engines */ s.put(d, at, V(1, 0, 0)); d.z.room = OUT; d.z.v.set(0, 0, 0); d.own.foul = 0; s.events.length = 0; s.plume(); const v = d.z.v.dot(dir);
  ok('somebody outside behind the thrusters is blown away, with fuel on the suit', v > .8 && d.own.foul > .15 && s.events.some(e => e.type === 'scorch'), `${v.toFixed(1)} m/s, fouled ${d.own.foul.toFixed(2)}`);
  const e = s.crew[0]; s.put(e, V().copy(B.P).addScaledVector(dir, -4), V(1, 0, 0)); e.z.room = OUT; e.z.v.set(0, 0, 0); e.own.foul = 0; e.plumeT = 0; s.plume(); ok('somebody in front of them is not', e.z.v.length() < .01 && !e.own.foul);
}
{ // leaving with the hatch open
  const s = make('squall'), S = s.st, B = s.ship, h = S.hatch, m = s.people.find(d => !d.suit); h.k = h.to = 1; S.sort(); s.run(.5); s.free(m); m.strapped = true; s.run(1); ok('docked, hatch open, somebody strapped in', B.held && m.state === 'safe' && S.p[BOAT] > .9);
  ok('it lets go all the same', B.loosen() && B.undock() && !B.held); s.run(8); ok('the cabin empties, and the Hub with it', S.p[BOAT] < .05 && S.p[HUB] < .1, `cabin ${S.p[BOAT].toFixed(2)}, Hub ${S.p[HUB].toFixed(2)}`); s.run(14); ok('whoever is strapped in passes out', m.out && m.state === 'safe'); s.run(80); ok('and dies', m.state === 'lost' && s.saved === 0);
}
{ // leaving with a line still made fast
  const s = make('squall'), S = s.st, B = s.ship, d = s.crew[1]; S.hatch.k = S.hatch.to = 0; S.sort(); s.run(.5); d.line = d.line || { on: false, draw() {}, fake: true }; const inside = d.z.room === BOAT || d.own.spot >= 0; ok('docked, hatch shut, one of the crew aboard with a line still fast to the station', B.held && inside && !!d.line && S.hatch.k === 0); B.undock(); s.run(.1);
  ok('the ship goes and they do not', !B.held && d.z.room === OUT && d.own.spot < 0 && s.seen.includes('snap'), `room ${d.z.room}`); ok('the cabin keeps its air', S.p[BOAT] > .9);
}
{ // lives
  const s = make('squall', { crew: [1, 2, 3] }), [a, b, c] = s.crew; a.human = true; s.run(.5); a.own.mode = 'dead'; a.gone = true; s.run(.1);
  ok('a player who dies takes the place of one the computer was playing', s.crew[0] === b && s.crew[1] === a && b.human && !a.human && b.own.mode === 'on' && s.swaps === 1 && s.seen.includes('takeover')); s.run(40); ok('and the dead stay dead', a.own.mode === 'dead' && !s.over);
  c.human = true; c.own.mode = 'dead'; c.gone = true; s.run(.1); ok('with nobody the computer is playing left, a dead player is out', s.crew[2] === c && s.swaps === 1 && !s.over); b.own.mode = 'dead'; s.run(.1); ok('everybody dead: that is the end, at once', s.over === 'crew');
}
// The result page counts the crew by body: the player's own is lost, the one they took over is not, and it is one lost however many times the page looks
{ (0, eval)(fs.readFileSync(path.join(__dirname, '../js/result.js'), 'utf8')); const s = make('squall', { crew: [1, 2, 3] }), [a, b] = s.crew; Result.watch(s); a.human = true; s.run(.5); a.own.mode = 'dead'; a.gone = true; s.run(5); s.end('done'); s.run(.1); const r = Result.of(s);
  ok('the result counts one of the crew lost when a dead player has taken another body over', !!r && r.lost === 1 && r.fine + r.hurt === 2 && s.crew[0] === b, r ? r.fine + ' unharmed, ' + r.hurt + ' hurt, ' + r.lost + ' lost' : 'no result'); }
{ // the second shower with nowhere left to come through: every place holed already. It threw, and the rescue stopped (Monster seed 1 with four playing)
  const s = make('monster'), S = s.st, w = s.wave; for (const q of S.plan.later ? S.plan.later() : [[LAB, 13.4, -1], [HAB, 22.8, 1]]) S.holes.push(S.hole(...q, .11)); const n = S.holes.length; if (s.dockT === undefined) s.dockT = 0; w.from = true; w.t = s.t + .1; let err = ''; try { s.run(6); } catch (e) { err = e.message; }
  ok('a second shower with every place already holed makes no hole, and does not throw', !err && S.holes.length === n && !!w.on, err || S.holes.length - n + ' new holes'); }
{ // a player outside a dark airlock whose inner door stands open: the AI inside shuts it for them
  const s = make('squall'), S = s.st, mate = new SpaceMate(1), me = s.crew[0], c = s.crew[1], inn = H(s, 'inner'), out = H(s, 'outer'); S.holes[0].open = false; S.p[LAB] = 1; S.bat = 0; S.dark = 5; inn.k = inn.to = 1; S.sort(); c.buddy = mate; me.human = true; c.human = false; s.put(c, V(3, -1, 0), V(1, 0, 0)); /* in reach of a wall: adrift in the middle of a room nobody can move */ c.z.room = HUB; const stand = () => { s.put(me, V().copy(out.c).add(V().copy(out.c).sub(inn.c).normalize().multiplyScalar(1.2)), V(0, 0, -1)); me.z.room = OUT; me.z.v.set(0, 0, 0); };
  let t = 0, low = 1, shutAt = 0; stand(); while (t < 90 && !(out.k > .9)) { if (inn.k === 0 && !shutAt) shutAt = t; if (inn.k === 0 && out.k === 0 && !out.to) S.turn(out, true); s.step({ crew: [{}, mate.think(s)] }); s.events.length = 0; S.bat = 0; S.dark = 5; /* dark whatever the wing gives this time */ if (out.k === 0) stand(); low = Math.min(low, S.p[HUB]); t += 1 / 60; }
  ok('dark: the AI inside shuts the inner door for a player who has stood at the outer one', shutAt > 10 && shutAt < 60, shutAt.toFixed(0) + ' s'); ok('and leaves it shut while they come in: the Hub keeps its air', out.k > .9 && inn.k === 0 && low > .9, 'outer ' + out.k.toFixed(1) + ', inner ' + inn.k.toFixed(1) + ', Hub never under ' + low.toFixed(2)); }
process.exit(bad ? 1 : 0);
