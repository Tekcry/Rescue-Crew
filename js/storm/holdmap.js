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
  // The keel bar along the top of it, to kneel over and keep a hand on: only for somebody already on the hull
  const bar = { kind: 'curve', use: 'brace', id: 'keel bar', trace: (v, l) => { const p = v.bar(l.z); return [p.x, p.y, p.z]; }, dist: 'world', reach: body => body.down > 0 ? 1.8 : 2.15 };
  // v: the upturned hull of one boat (ships.js Keel). Low side first. This is the hull as main b6e1667 has it: climbed anywhere the steel lies back
  const keel = v => once(v, () => ({ obj: v, near: 19, holds: [side(1), side(-1), bar] }));
  // THE OWNER'S RULING (31 Dec): the hull is climbed only where a hand can close on something. That is the bilge keel on the low side; the rest is smooth plating and has no prompt.
  // The same hull as branch climb-fix has it (ships.js bilge(), read at b83c8dc): one edge with one grip, the high side declared smooth, the nearest hold by level distance
  const FIN = [-3.6, 4.7], round2 = (v, z) => { const fin = z >= FIN[0] && z <= FIN[1]; let x = HULL.beam + .6, hx = 0, hy = 0, up = false;
    for (; x > 0; x -= .1) { const y = v.skin(x, z); if (y < -50) continue; if (!hx && v.nn.y >= .5) { hx = x; hy = y; } if (v.nn.y >= (fin ? .86 : .885)) { up = true; break; } }
    return hx && up ? { hand: [hx, hy, z], stand: [x, 0, z], extra: { crawl: { sd: 1, z, hx, xe: x, fin } } } : null; };
  const ruled = new WeakMap(), keel2 = v => ruled.get(v) || (ruled.set(v, Holds.check({ obj: v, near: 19, holds: [
    { kind: 'edge', id: 'bilge keel', a: [HULL.beam, 0, -HULL.half * .7], b: [HULL.beam, 0, HULL.half * .7], in: [-1, 0, 0], trace: round2, grips: [FIN], slack: 1.1, apart: 1.1, clear: 1,
      span: [-(HULL.half + 3.2), HULL.half + 3.2], reach: { level: 3.2 }, rise: [-1, 2], hands: 2, above: 'slope', tags: { wet: true, moving: true } },
    { kind: 'edge', id: 'high side', smooth: true, a: [-HULL.beam, 0, -HULL.half], b: [-HULL.beam, 0, HULL.half], in: [1, 0, 0] }, bar] })), ruled.get(v));
  // d: one roof (town.js Roof). Its four edges, and a drainpipe near each corner where the wall is too high to reach over
  const roof = d => once(d, () => ({ obj: d, near: d.hw + d.half + 3, holds: [{ kind: 'rim', id: 'eaves', x0: -d.hw, x1: d.hw, z0: -d.half, z1: d.half, y: x => d.level(x), above: 'deck' },
    ...(d.pipesAt || []).map(p => ({ kind: 'rail', id: 'drainpipe', a: [p.x, -9, p.z], b: [p.x, 0, p.z], in: [-Math.sign(p.x), 0, 0], rise: [1.5, 5.6], riseOver: true, hands: 2, grip: 1e-9, above: 'deck', ref: p })), wall(d)] }));
  // The sides of anything that stands in the water (a roof, the rock, the hill): somebody in the water gets an arm round it at the waterline
  const wall = d => ({ kind: 'wall', use: 'hang', id: 'waterline', x0: -d.hw, x1: d.hw, z0: -d.half, z1: d.half, y: x => d.level(x), tall: () => d.tall || 0, tags: { wet: true } });
  const rock = d => once(d, () => ({ obj: d, near: d.hw + d.half + 3, holds: [wall(d)] }));
  // The inflatable boat: over the tube on either side, anywhere along it, while it is going slowly. (lax: today's finder offers it even to somebody already climbing or on the hook)
  const rib = r => once(r, () => { const { RIM, BEAM, DECK } = Rescue.RIB; return { obj: r, near: Infinity, when: (r, body) => !(Math.abs(r.speed) > 2 || r.gap(body.c) > .95), holds: [1, -1].map(sd => ({ kind: 'edge', id: 'gunwale', a: [sd * BEAM, RIM, -1.9], b: [sd * BEAM, RIM, 2.3], in: [-sd, 0, 0],
    when: l => (l.x < 0 ? -1 : 1) === sd, trace: (r, z) => ({ hand: [sd * r.width(z), RIM, z], stand: [0, DECK, z] }), reach: [-Infinity, Infinity], rise: [-Infinity, Infinity], lax: true, above: 'deck', tags: { wet: true, moving: true } })) }; });
  // Wreckage afloat (wreck.js Part): any edge of it to hang on to, and the top of its first box to pull out on to while it lies flat, is big enough and is not being thrown about
  const lump = new WeakMap(), edges = b => lump.get(b) || (lump.set(b, { kind: 'box', use: 'hang', id: 'wreckage', box: b, awash: .35, tags: { wet: true, moving: true } }), lump.get(b));
  const part = d => once(d, () => ({ obj: d, near: Infinity, when: (d, body) => d.holds(body.c), more: d => d.solid.map(edges), holds: [{ kind: 'rim', id: 'ledge', get box() { return d.solid[0]; }, riseAt: true, face: 'middle', rise: [-.4, 1.6], above: 'deck', tags: { wet: true, moving: true },
    when: (l, d) => !(d.n.y < .86 || d.hw < 1 || d.half < 1.3 || d.v.length() > 5) }] }));
  // A deck somebody stands on: its rail, the rails of the deckhouse where it has one, and the edge of any wall or lashed container within reach of a hand
  const crate = new WeakMap(), corner = b => crate.get(b) || (crate.set(b, { kind: 'box', use: 'brace', id: 'edge', box: b, band: [.4, .8], skin: .05, dist: 'sqrt' }), crate.get(b));
  const deck = v => once(v, () => ({ obj: v, near: Infinity, more: (v, a) => v.close(a, 1.2).filter(b => !b.loose).map(corner), holds: [
    { kind: 'curve', use: 'brace', id: 'rail', dist: 'sqrt', trace: (v, a) => v.railed(a.x, a.z) && a.y < 2.6 ? [(a.x < 0 ? -1 : 1) * (v.width(a.z) - .18), 1.1, a.z] : null },
    { kind: 'curve', use: 'brace', id: 'deckhouse front rail', dist: 'sqrt', trace: (v, a) => v.ramp && a.y > v.house.h + .1 && a.z < v.house.z0 + 1.4 && Math.abs(a.x) < v.ramp.x0 ? [a.x, v.house.h + 1.1, v.house.z0 + .15] : null },
    { kind: 'curve', use: 'brace', id: 'deckhouse side rail', dist: 'sqrt', trace: (v, a) => v.ramp && a.y > v.house.h + .1 && Math.abs(a.x) > v.house.x - 1.4 ? [(a.x < 0 ? -1 : 1) * (v.house.x - .15), v.house.h + 1.1, a.z] : null }] }));
  // Who is asking, for the swimmer whose turn it is
  const body = sim => { const s = sim.swimmer, c = s.f.c; return { c, lv: sim.sea.at(c.x, c.z, sim.t, {}).h, wet: s.wet, on: s.g, busy: s.haul, hooked: s.mode === 'off' && sim.carry, tow: sim.tow, grip: sim.grip, down: s.down }; };
  // Every thing with holds near this body, in the map's order
  const sets = (sim, c, hull = keel) => { const l = []; if (sim.town) for (const d of sim.town.roofs) l.push(roof(d));
    else if (sim.boats) for (const b of sim.boats) { if (Math.abs(c.x - b.pos.x) + Math.abs(c.z - b.pos.z) > 19) continue; const v = b.keel || (Rescue.Keel ? b.keel = new Rescue.Keel(b) : null); if (v) l.push(hull(v)); } return l; };
  // Anybody sat on the hull, in the hull's own metres: a climber comes up beside them
  const sat = sim => v => { const l = []; for (const q of sim.people) if (q.state === 'hull') { const p = v.local(q.f.c, V()); if (Math.abs(p.x) < 4) l.push(p); } return l; };
  // What Sim.bilge() answers
  const bilge = sim => { const b = body(sim), f = Holds.find(sets(sim, b.c), b, { pick: 'first', others: sat(sim) }); return f ? { d: f.obj, rise: f.rise, at: f.at, n: f.n, to: V(f.stand[0], f.stand[1], f.stand[2]), crawl: f.extra.crawl } : null; };
  // What the town half of Sim.eaves() answers: a roof edge anywhere before a drainpipe anywhere
  const eaves = sim => { const b = body(sim), l = sets(sim, b.c); let f = Holds.find(l, b, { pick: 'first', kind: 'rim' }); if (f) return { d: f.obj, rise: f.rise, at: f.at, n: f.n };
    f = Holds.find(l, b, { pick: 'first', kind: 'rail' }); return f ? { d: f.obj, rise: f.rise, pipe: f.hold.ref, at: f.at, n: f.n } : null; };
  // The nearest hold of any kind: what a new map would ask for
  const nearest = sim => { const b = body(sim); return Holds.find(sets(sim, b.c), b, { others: sat(sim) }); };
  // What Sim.bilge() answers on branch climb-fix, from the ruled hull: only along the bilge keel, the nearest by level distance over every hull.
  // In the water, or thrown clear of it by a sea within the last second and a half; never from under the boat, and not while somebody is diving for a person trapped under it
  const bilge2 = sim => { const s = sim.swimmer, b = body(sim); if (!(s.wet >= .25) && sim.t - s.wetT < 1.5) b.wet = .25; if (b.lv - b.c.y > 1.15 || sim.people.some(q => q.snag && q.snag.kind === 'hull' && sim.t - (q.snag.held || -9) < .5)) return null;
    const f = Holds.find(sets(sim, b.c, keel2), b, { others: sat(sim) }); return f ? { d: f.obj, rise: f.rise, at: f.at, n: f.n, to: V(f.stand[0], f.stand[1], f.stand[2]), crawl: f.extra.crawl } : null; };
  // What Sim.gunwale() answers: the side of the inflatable boat
  const gunwale = sim => { const f = Holds.find([rib(sim.rib)], body(sim), { pick: 'first' }); return f ? { d: f.obj, rise: Rescue.RIB.RIM, at: f.at, n: f.n } : null; };
  // What Sim.ledgeOf() answers: a piece of wreckage to pull out on to
  const ledgeOf = sim => { const f = Holds.find(sim.rig.fall.parts.map(part), body(sim), { pick: 'first' }); return f ? { d: f.obj, rise: f.rise, at: f.at, n: f.n } : null; };
  // What Sim.flotsam(c, lv, reach) answers: the nearest edge of anything afloat, for anybody in the water at c
  const flotsam = (sim, c, lv, reach = 1.3) => { const f = Holds.find(sim.rig.fall.parts.map(part), { c, lv, wet: 1 }, { use: 'hang', reach }); return f ? { v: f.obj, p: V(f.hand[0], f.hand[1], f.hand[2]), wet: true } : null; };
  // What Sim.handhold() answers: in the water, a roof edge, the rock or the hill close enough to get an arm round
  const handhold = sim => { const s = sim.swimmer; if (s.g || s.wet < .25) return null; const b = body(sim); if (sim.rig) return flotsam(sim, b.c, b.lv);
    const l = []; for (const d of sim.decks) if (d.kind === 'roof') l.push(roof(d)); else if (d.kind === 'rock' || d.kind === 'hill') l.push(rock(d)); const f = Holds.find(l, b, { use: 'hang', pick: 'last' }); return f ? { v: f.obj, p: V(f.hand[0], f.hand[1], f.hand[2]), wet: true } : null; };
  // What Sim.graspable(k, reach) answers: the nearest rail, wall or container edge to one hand (k: 'L' or 'R') of somebody on a deck, or the keel bar on a hull
  const graspable = (sim, k, reach = .95) => { const s = sim.swimmer, v = s.g; if (!v) return handhold(sim); const b = body(sim); let f;
    if (v.keel) f = Holds.find([keel(v)], b, { use: 'brace' }); else { if (!v.railed) return null; b.c = s.f.c.clone().addScaledVector(s.f.right, k === 'L' ? -.3 : .3); f = Holds.find([deck(v)], b, { use: 'brace', reach }); }
    return f ? { v, p: V(f.hand[0], f.hand[1], f.hand[2]) } : null; };
  Rescue.HoldMap = { keel, keel2, roof, rock, rib, part, deck, body, sets, bilge, bilge2, eaves, nearest, gunwale, ledgeOf, flotsam, handhold, graspable };
})();
