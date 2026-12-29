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
process.exit(bad ? 1 : 0);
