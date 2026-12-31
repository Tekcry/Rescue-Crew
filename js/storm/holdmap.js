// Not loaded by index.html yet. The holds of the sea maps, declared in the shared format of js/holds.js, and the two finders the game has today answered from them.
// Proof they give the same numbers as Sim.bilge() and Sim.eaves(): node test/holds.js. How to add a map: handover/tools/HOLDS.md
// Sim state only: no drawing, no Math.random.
(() => {
  const { HULL } = Rescue, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ENDS = HULL.half * .9, made = new WeakMap(), once = (k, f) => made.get(k) || (made.set(k, f = Holds.check(f())), f);
  // An upturned hull is round: where a hand holds and where boots hold is found by walking in over the steel from the side until it lies back far enough.
  // Over the bilge keel (low side, 3.6 m aft to 4.7 m forward of the middle) boots hold lower down; past its ends the steel is steeper and they only hold higher up
  const round = sd => (v, z) => { const fin = sd > 0 && z >= -3.6 && z <= 4.7; let x = sd * (HULL.beam + .6), hx = 0, hy = 0, up = false;
    for (; x * sd > 0; x -= sd * .1) { const y = v.skin(x, z); if (y < -50) continue; if (!hx && v.nn.y >= .5) { hx = x; hy = y; } if (v.nn.y >= (fin ? .8 : .885) && !(fin && x > 2.2)) { up = true; break; } }
    return hx && up ? { hand: [hx, hy, z], stand: [x, 0, z], extra: { crawl: { sd, z, hx, xe: x, fin } } } : null; };
  const side = sd => ({ kind: 'edge', id: sd > 0 ? 'low side' : 'high side', a: [sd * HULL.beam, 0, -ENDS], b: [sd * HULL.beam, 0, ENDS], in: [-sd, 0, 0], when: l => (l.x < 0 ? -1 : 1) === sd, trace: round(sd),
    span: [-(HULL.half + .5), HULL.half + .5], apart: 1.1, reach: [-.6, 2], hands: 2, above: 'slope', tags: { wet: true, moving: true },
    // the bilge keel runs from 4.7 m aft of the middle to 5.8 m forward of it: they go up over it or clear of its ends, never through the end of it
    snaps: sd > 0 ? [{ gt: -5.8, le: -4.6, to: -5.8 }, { gt: -4.6, lt: -3.6, to: -3.6 }, { ge: 5.7, lt: 6.85, to: 6.85 }, { gt: 4.7, lt: 5.7, to: 4.7 }] : undefined });
  // v: the upturned hull of one boat (ships.js Keel). Low side first
  const keel = v => once(v, () => ({ obj: v, near: 19, holds: [side(1), side(-1)] }));
  // d: one roof (town.js Roof). Its four edges, and a drainpipe near each corner where the wall is too high to reach over
  const roof = d => once(d, () => ({ obj: d, near: d.hw + d.half + 3, holds: [{ kind: 'rim', id: 'eaves', x0: -d.hw, x1: d.hw, z0: -d.half, z1: d.half, y: x => d.level(x), above: 'deck' },
    ...(d.pipesAt || []).map(p => ({ kind: 'rail', id: 'drainpipe', a: [p.x, -9, p.z], b: [p.x, 0, p.z], in: [-Math.sign(p.x), 0, 0], rise: [1.5, 5.6], riseOver: true, hands: 2, grip: .2, above: 'deck', ref: p }))] }));
  // Who is asking, for the swimmer whose turn it is
  const body = sim => { const s = sim.swimmer, c = s.f.c; return { c, lv: sim.sea.at(c.x, c.z, sim.t, {}).h, wet: s.wet, on: s.g, busy: s.haul, hooked: s.mode === 'off' && sim.carry, tow: sim.tow, grip: sim.grip }; };
  // Every thing with holds near this body, in the map's order
  const sets = (sim, c) => { const l = []; if (sim.town) for (const d of sim.town.roofs) l.push(roof(d));
    else if (sim.boats) for (const b of sim.boats) { if (Math.abs(c.x - b.pos.x) + Math.abs(c.z - b.pos.z) > 19) continue; const v = b.keel || (Rescue.Keel ? b.keel = new Rescue.Keel(b) : null); if (v) l.push(keel(v)); } return l; };
  // Anybody sat on the hull, in the hull's own metres: a climber comes up beside them
  const sat = sim => v => { const l = []; for (const q of sim.people) if (q.state === 'hull') { const p = v.local(q.f.c, V()); if (Math.abs(p.x) < 4) l.push(p); } return l; };
  // What Sim.bilge() answers
  const bilge = sim => { const b = body(sim), f = Holds.find(sets(sim, b.c), b, { pick: 'first', others: sat(sim) }); return f ? { d: f.obj, rise: f.rise, at: f.at, n: f.n, to: V(f.stand[0], f.stand[1], f.stand[2]), crawl: f.extra.crawl } : null; };
  // What the town half of Sim.eaves() answers: a roof edge anywhere before a drainpipe anywhere
  const eaves = sim => { const b = body(sim), l = sets(sim, b.c); let f = Holds.find(l, b, { pick: 'first', kind: 'rim' }); if (f) return { d: f.obj, rise: f.rise, at: f.at, n: f.n };
    f = Holds.find(l, b, { pick: 'first', kind: 'rail' }); return f ? { d: f.obj, rise: f.rise, pipe: f.hold.ref, at: f.at, n: f.n } : null; };
  // The nearest hold of any kind: what a new map would ask for
  const nearest = sim => { const b = body(sim); return Holds.find(sets(sim, b.c), b, { others: sat(sim) }); };
  Rescue.HoldMap = { keel, roof, body, sets, bilge, eaves, nearest };
})();
