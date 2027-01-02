// The shared hold format (js/holds.js, js/storm/holdmap.js) finds the same climbs as the game's own finders, to the last bit:
// Sim.bilge() on the upturned trawlers and the town half of Sim.eaves() in the flood, swept round every hull and every roof at several moments,
// alone, with somebody sat on the hull, with somebody in hand and with tired arms. And the prompt is on the same spot.
// The same for the side of the inflatable boat (Sim.gunwale), wreckage afloat (Sim.ledgeOf, Sim.flotsam), an arm round a roof, the rock or the hill (Sim.handhold),
// and a hand on a rail, a deckhouse, a container or the keel bar (Sim.graspable).   node test/holds.js [hull|town|boat|hang|rig|deck|map ...]   (no words: all of it, about 6 minutes)
// GAME=<another checkout> node test/holds.js hull   takes the game's own files from there and the format from here. Against branch climb-fix (the owner's ruling:
// the hull is climbed only along the bilge keel) the hull finder compared is HoldMap.bilge2, the ruled hull.
const fs = require('fs'), R = __dirname + '/../', G = process.env.GAME ? process.env.GAME.replace(/[\\/]*$/, '/') : R, only = process.argv.slice(2), run = k => !only.length || only.includes(k); console.warn = () => {}; require(G + 'js/math.js'); require(G + 'js/water.js'); globalThis.THREE = require(G + 'vendor/three.min.js');
for (const f of ['holds', 'storm/sim', 'storm/limp', 'storm/ships', 'storm/rails', 'storm/seats', 'storm/wash', 'storm/rig', 'storm/wreck', 'storm/collapse', 'storm/town', 'storm/rib', 'storm/holdmap', 'storm/scout', 'storm/pour', 'storm/harm', 'storm/relief', 'storm/ai', 'storm/rig-ai', 'storm/led']) (0, eval)(fs.readFileSync((f === 'holds' || f === 'storm/holdmap' ? R : G) + 'js/' + f + '.js', 'utf8'));
const V = (x, y, z) => new THREE.Vector3(x, y, z), { HULL, HoldMap } = Rescue, RULED = /wetT/.test(String(Rescue.Sim.prototype.bilge)); let bad = 0; if (G !== R) console.log('note', `the game's files are from ${G}; its hull finder is ${RULED ? 'the ruled one (bilge keel only)' : 'the one on main'}`); const say = (ok, t, n = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t, n); };
// The same, to the last bit: numbers by Object.is, vectors by their three numbers, the thing and the pipe by being the very same object
const same = (a, b, path = '') => { if (a === b) return ''; if (typeof a === 'number' || typeof b === 'number') return Object.is(a, b) ? '' : `${path}: ${a} against ${b}`; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return `${path}: ${a} against ${b}`;
  if (a.isVector3 || b.isVector3) return same(a.x, b.x, path + '.x') || same(a.y, b.y, path + '.y') || same(a.z, b.z, path + '.z'); if (path === '.d' || path === '.pipe' || path === '.v') return path + ': not the same thing';
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort(); if (ka.join() !== kb.join()) return `${path}: has ${ka} against ${kb}`; for (const k of ka) { const e = same(a[k], b[k], path + '.' + k); if (e) return e; } return ''; };
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; // the test's own dice: the game's are left alone
const mk = (mission, w, o = {}) => { Dice.seed(5); const s = new Rescue.Sim(w, { mission, hold: true, swimmers: 1, ...o }), go = k => { for (let i = 0; i < k; i++) { s.step({ pilot: { x: 0, y: 0, yaw: 0, up: 0 }, winch: 0, crew: [{ swim: { x: 0, y: 0 } }] }); s.events.length = 0; s.fuel = 400; } }; return { s, go }; };
// The swimmer is put where the test wants them, afloat with free hands, and everything is put back afterwards
const SUB = ['sL', 'sR', 'hL', 'hR'], soak = (d, v) => { for (const j of SUB) d.p[j].sub = v; } /* how wet somebody is comes from how far under their shoulders and hips are */;
const put = (s, f) => { const d = s.swimmer, o = d.own, was = [d.f.c.clone(), d.f.hip.clone(), SUB.map(j => d.p[j].sub), d.g, d.haul, d.mode, o.grip, o.arm.L, o.arm.R, s.carry, d.f.right.clone(), d.down]; soak(d, 1); d.g = null; d.haul = null; d.mode = 'free'; o.grip = 1; o.arm.L = o.arm.R = null; s.carry = null;
  try { return s.as(d, f); } finally { d.f.right.copy(was[10]); d.down = was[11]; d.f.c.copy(was[0]); d.f.hip.copy(was[1]); SUB.forEach((j, i) => d.p[j].sub = was[2][i]); [, , , d.g, d.haul, d.mode, o.grip, o.arm.L, o.arm.R, s.carry] = was; } };
const tally = () => ({ n: 0, found: 0, diff: 0, first: '', prompts: 0, promptOff: 0, near: 0, kinds: {} });
// One place: the old finder against the new one, and the prompt against the prompt rule
const at = (s, T, c, old, neu, fresh) => { if (s.town && s.town.roofs.some(r => { const l = r.local(c, new THREE.Vector3()); return r.plan.ledges.some(q => l.x > q.x0 - 1.2 && l.x < q.x1 + 1.2 && l.z > q.z0 - 1.2 && l.z < q.z1 + 1.2); })) return; /* awnings: Sim.eaves() has them, js/storm/holdmap.js (not in the game) does not */ const d = s.swimmer; d.f.c.copy(c); d.f.hip.copy(c); const a = old(), b = neu(), e = !a || !b ? (a || b ? `one finds a climb and the other does not (old ${!!a}, new ${!!b})` : '') : same(a, b); T.n++; if (a) { T.found++; const k = a.pipe ? 'pipe' : a.crawl ? (a.crawl.sd > 0 ? a.crawl.fin ? 'low side, bilge keel' : 'low side' : 'high side') : 'edge'; T.kinds[k] = (T.kinds[k] || 0) + 1; }
  if (e) { T.diff++; T.first = T.first || `at ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)} t ${s.t.toFixed(1)}: ${e}`; }
  const ask = s.asks(d).l.find(q => q.label === 'Climb up'), p = Holds.prompt(b); if (ask) { T.prompts++; if (!p || p.key !== ask.key || same(ask.at, p.at)) T.promptOff++; }
  if (b) { const n = fresh(); if (!n || n.obj !== b.d || (a.pipe ? n.hold.ref !== a.pipe : n.hold.kind === 'rail')) T.near++; } };
const report = (name, T, least) => { say(!T.diff && T.found >= least, name, `${T.n} places, ${T.found} with a climb (${Object.entries(T.kinds).map(([k, v]) => `${k} ${v}`).join(', ')})${T.first ? '; first difference ' + T.first : ''}`);
  say(!T.promptOff && T.prompts > 0, '     the prompt is on the same spot', `${T.prompts} prompts`); console.log('note', `     taking the nearest hold in place of the first in the map's order picks another thing or another kind at ${T.near} of ${T.found} places`); };

// Two finders that answer { v, p } or the like, at one place
const pair = (T, s, a, b, what = '') => { const e = !a || !b ? (a || b ? `one finds a hold and the other does not (old ${!!a}, new ${!!b})` : '') : same(a, b); T.n++; if (a) { T.found++; if (what) T.kinds[what] = (T.kinds[what] || 0) + 1; } if (e) { const c = s.swimmer.f.c; T.diff++; T.first = T.first || `${what} at ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)} t ${s.t.toFixed(1)}: ${e}`; } };
const tell = (name, T, least) => say(!T.diff && T.found >= least, name, `${T.n} places, ${T.found} with a hold${Object.keys(T.kinds).length ? ' (' + Object.entries(T.kinds).map(([k, v]) => `${k} ${v}`).join(', ') + ')' : ''}${T.first ? '; first difference ' + T.first : ''}`);
const lvl = (s, x, z) => s.sea.at(x, z, s.t, {}).h;

// 1. Upturned trawlers
if (run('hull')) for (const w of ['squall', 'storm', 'monster']) {
  const { s, go } = mk('trawler', w), T = tally(), T2 = tally(), T3 = tally(), d = s.swimmer, old = () => s.bilge(), neu = () => RULED ? HoldMap.bilge2(s) : HoldMap.bilge(s), fresh = () => { if (!RULED) return HoldMap.nearest(s); const f = neu(); return f && { obj: f.d, hold: { kind: 'edge' } }; }; go(60);
  for (let round = 0; round < 6; round++) { go(round ? 173 : 0);
    for (const b of s.boats) { if (b.pos.y < -20) continue; put(s, () => { s.bilge(); const k = b.keel || { world: (x, y, z, o) => o.set(x, y, z).applyQuaternion(b.q).add(b.pos) };
      const spot = (x, z, dy) => { const c = k.world(x, 0, z, V()); c.y = s.sea.at(c.x, c.z, s.t, {}).h + dy; return c; };
      // a net of places round the hull in its own frame, each jiggled, at three heights in the water; then rings of 24 directions out from its middle
      for (let x = -7; x <= 7; x += .5) for (let z = -14; z <= 14; z += .8) at(s, T, spot(x + (rnd() - .5) * .5, z + (rnd() - .5) * .8, [-.4, 0, .5, -1.05, -1.3][T.n % 5]), old, neu, fresh);
      for (let i = 0; i < 24; i++) for (const r of [2, 3.5, 4.5, 5.5, 7, 9, 12, 14, 18, 21]) { const c = V(b.pos.x + Math.cos(i * Math.PI / 12) * r, 0, b.pos.z + Math.sin(i * Math.PI / 12) * r); c.y = s.sea.at(c.x, c.z, s.t, {}).h; at(s, T, c, old, neu, fresh); }
      // somebody sat on the hull: climbers come up beside them. Three people, at places along the keel, moved each time
      const sit = s.people.filter(p => !p.dog).slice(0, 3), was = sit.map(p => [p.state, p.f.c.clone()]); sit.forEach((p, i) => { p.state = 'hull'; p.f.c.copy(k.world((rnd() - .5) * 3, 2, (rnd() - .5) * 20 + i, V())); });
      for (let x = -6; x <= 6; x += .5) for (let z = -13; z <= 13; z += .45) at(s, T2, spot(x + (rnd() - .5) * .5, z + (rnd() - .5) * .45, 0), old, neu, fresh); sit.forEach((p, i) => { p.state = was[i][0]; p.f.c.copy(was[i][1]); });
      // somebody in hand, on the hook with somebody, stood on something, already climbing, barely wet: no climb from either
      const p = s.people[0]; for (const [name, on, off] of [['tow', () => d.own.arm.L = p, () => d.own.arm.L = null], ['hooked', () => { d.mode = 'off'; s.carry = p; }, () => { d.mode = 'free'; s.carry = null; }], ['stood', () => d.g = b, () => d.g = null], ['climbing', () => d.haul = {}, () => d.haul = null], ['dry', () => { soak(d, .2); d.wetT = -9; }, () => soak(d, 1)]]) {
        on(); for (let z = -12; z <= 12; z += 1.5) for (const x of [3.2, 4, 5, -3.2, -4.5]) { const c = spot(x, z, 0); d.f.c.copy(c); const a = old(), e = neu(); T3.n++; if (a || e) { T3.diff++; T3.first = T3.first || name; } } off(); }
    }); }
  }
  report(`trawler ${w}: the hull finder gives what Sim.bilge() gives`, T, RULED ? 100 : 300); if (RULED) say(Object.keys(T.kinds).join() === 'low side, bilge keel', '     and only along the bilge keel: smooth plating has no climb'); say(!T2.diff && T2.found >= (RULED ? 60 : 200), '     and with people sat on the hull', `${T2.n} places, ${T2.found} with a climb${T2.first ? '; first difference ' + T2.first : ''}`); say(!T3.diff && T3.n > 100, '     and none with somebody in hand, on the hook, stood, climbing or barely wet', `${T3.n} places${T3.first ? '; a climb was offered: ' + T3.first : ''}`);
}

// 2. The flooded town: roof edges and drainpipes. Sim.eaves() asks the boat first; the town half is what the format answers
if (run('town')) for (const w of ['squall', 'storm', 'monster']) {
  const { s, go } = mk('flood', w), T = tally(), T2 = tally(), d = s.swimmer, old = () => s.eaves(), neu = () => s.rib && s.gunwale() || HoldMap.eaves(s), fresh = () => HoldMap.nearest(s); go(60);
  for (let round = 0; round < 5; round++) { go(round ? 600 : 0);
    put(s, () => { for (const r of s.town.roofs) { const lvl = (x, z) => s.sea.at(x, z, s.t, {}).h;
      for (let x = -r.hw - 1.6; x <= r.hw + 1.6; x += .7) for (let z = -r.half - 1.6; z <= r.half + 1.6; z += .7) { const inx = Math.abs(x) < r.hw - 1.2, inz = Math.abs(z) < r.half - 1.2; if (inx && inz) continue; const c = r.world(x + (rnd() - .5) * .6, 0, z + (rnd() - .5) * .6, V()); c.y = lvl(c.x, c.z) + [-.4, 0, .5][T.n % 3]; at(s, T, c, old, neu, fresh);
        if (T.n % 4 === 0) { d.own.grip = .15; at(s, T2, c, old, neu, fresh); d.own.grip = 1; d.own.arm.R = s.people[0]; at(s, T2, c, old, neu, fresh); d.own.arm.R = null; } } // tired arms, and somebody in hand: an edge still, a pipe not
      // and the water put where it would be at other moments of the flood, so every roof is tried low, at arm's length and high
      const y0 = r.pos.y; for (const up of [-.2, .6, 1.4, 2.5, 4, 5.5, 6]) { r.pos.y = lvl(r.pos.x, r.pos.z) + up; for (let i = 0; i < 40; i++) { const sx = rnd() < .5 ? -1 : 1, sz = rnd() < .5 ? -1 : 1, edge = rnd() < .5, c = r.world(edge ? (rnd() * 2 - 1) * (r.hw + 1.5) : sx * (r.hw + rnd() * 1.8 - .5), 0, edge ? sz * (r.half + rnd() * 1.8 - .7) : sz * (r.half - rnd() * 2.2 + .6), V()); c.y = lvl(c.x, c.z) + (rnd() - .5) * .6; at(s, T, c, old, neu, fresh); } } r.pos.y = y0; } }); }
  report(`flood ${w}: the roof finder gives what Sim.eaves() gives`, T, 1000); say((T.kinds.edge || 0) > 300 && (T.kinds.pipe || 0) > 300, '     edges and drainpipes both tried'); say(!T2.diff && T2.found > 20, '     and with tired arms or somebody in hand', `${T2.n} places, ${T2.found} with a climb${T2.first ? '; first difference ' + T2.first : ''}`);
}

// 3. The ruled hull, where the game's own finder is still the one on main: the declaration on its own
if (run('hull') && !RULED) { const { s, go } = mk('trawler', 'storm'), d = s.swimmer; go(60); let n = 0, got = 0, off = 0, far = 0, high = 0, two = 0;
  for (let round = 0; round < 3; round++) { go(round ? 173 : 0); put(s, () => { for (const b of s.boats) { d.f.c.copy(b.pos); s.bilge(); const k = b.keel; for (let x = -7; x <= 7; x += .5) for (let z = -14; z <= 14; z += .4) { const c = k.world(x + (rnd() - .5) * .5, 0, z + (rnd() - .5) * .4, V()); c.y = lvl(s, c.x, c.z); d.f.c.copy(c); const f = HoldMap.bilge2(s), l = k.local(c, V()); n++; if (!f) continue; got++;
    if (f.crawl.z < -3.6 || f.crawl.z > 4.7 || f.crawl.sd !== 1 || !f.crawl.fin) off++; if (l.z < -3.6 - 1.1 || l.z > 4.7 + 1.1) far++; if (Math.hypot(f.at.x - c.x, f.at.z - c.z) >= 3.2) high++; if (f.d !== k) two++; } } }); }
  say(got > 300 && !off, 'the ruled hull (owner, 31 Dec): a climb only where a hand closes on the bilge keel', `${n} places, ${got} with a climb, ${off} off the bilge keel`); say(!far && !high, '     none from beside smooth plating more than 1.1 m past its ends, none further than 3.2 m level from the hand hold', `${far}, ${high}`); console.log('note', `     ${two} of them were on the other hull than the one swept round: the nearest hold wins over every hull`);
  const set = HoldMap.keel2(s.boats[0].keel); say(set.holds[1].smooth && !Holds.can({ wet: 1 }, set.holds[1], set.obj), '     the high side is declared smooth and is never offered'); }

// 4. The side of the inflatable boat (put away for now in the game: it is there only when a rescue is started with boat: true)
if (run('boat')) for (const w of ['squall', 'storm']) { const { s, go } = mk('flood', w, { boat: true, rib: [] }), T = tally(), d = s.swimmer, r = s.rib; go(60);
  for (let round = 0; round < 3; round++) { go(round ? 240 : 0); put(s, () => { for (const fast of [0, 0, 1]) { const v0 = r.v.clone(); if (fast) r.v.addScaledVector(V(0, 0, -1).applyQuaternion(r.q), 3 * (rnd() - .5));
    for (let x = -3; x <= 3; x += .22) for (let z = -4.6; z <= 4.6; z += .28) { const c = r.world(x + (rnd() - .5) * .2, 0, z + (rnd() - .5) * .3, V()); c.y = lvl(s, c.x, c.z) + [-.4, 0, .5][T.n % 3]; d.f.c.copy(c); pair(T, s, s.gunwale(), HoldMap.gunwale(s), 'gunwale'); if (T.n % 9 === 0) { d.haul = {}; pair(T, s, s.gunwale(), HoldMap.gunwale(s), 'while climbing'); d.haul = null; d.g = r; pair(T, s, s.gunwale(), HoldMap.gunwale(s)); d.g = null; } } r.v.copy(v0); } }); }
  tell(`flood ${w}: the boat's side gives what Sim.gunwale() gives`, T, 500); }

// 5. An arm round a roof, the rock or the hill, from the water
if (run('hang')) for (const [m, w] of [['flood', 'storm'], ['flood', 'monster'], ['trawler', 'storm'], ['tanker', 'storm']]) { const { s, go } = mk(m, w), T = tally(), d = s.swimmer; go(60);
  for (let round = 0; round < 3; round++) { go(round ? 600 : 0); put(s, () => { for (const r of s.decks) { if (r.kind !== 'roof' && r.kind !== 'rock' && r.kind !== 'hill') continue; const y0 = r.pos.y;
    for (const up of [null, -4, -1, -.3, .1, 1.5]) { if (up !== null) r.pos.y = lvl(s, r.pos.x, r.pos.z) + up - (r.tall || 0); for (let i = 0; i < (up === null ? 90 : 30); i++) { const edge = rnd() < .5, sx = rnd() < .5 ? -1 : 1, sz = rnd() < .5 ? -1 : 1, c = r.world(edge ? (rnd() * 2 - 1) * (r.hw + 1.6) : sx * (r.hw + rnd() * 2.4 - .9), 0, edge ? sz * (r.half + rnd() * 2.4 - .9) : (rnd() * 2 - 1) * (r.half + 1.6), V()); c.y = lvl(s, c.x, c.z) + (rnd() - .5) * .8; d.f.c.copy(c); pair(T, s, s.handhold(), HoldMap.handhold(s), r.kind); if (i % 6 === 0) pair(T, s, s.graspable('R', 1.6), HoldMap.graspable(s, 'R', 1.6)); } } r.pos.y = y0; } }); }
  tell(`${m} ${w}: an arm round what stands in the water gives what Sim.handhold() gives`, T, m === 'flood' ? 3000 : m === 'trawler' ? 100 : 0); }

// 6. Wreckage of the rig afloat: an edge to hang on to, a flat piece to pull out on to
if (run('rig')) { const { s, go } = mk('rig', 'monster'), T = tally(), T2 = tally(), d = s.swimmer; go(60 * 325);
  for (let round = 0; round < 6; round++) { go(60 * 25); put(s, () => { for (const r of s.rig.fall.parts) { if (r.gone) continue; const y0 = r.pos.y;
    for (const up of [null, -.6, .2, 1, 1.5]) { if (up !== null) r.pos.y = lvl(s, r.pos.x, r.pos.z) + up; for (const b of r.solid) for (let i = 0; i < 14; i++) { const o = () => (rnd() < .5 ? -1 : 1) * rnd() * 2.2, c = r.world(b.x0 + (b.x1 - b.x0) * rnd() + (rnd() < .6 ? o() : 0), b.y1, b.z0 + (b.z1 - b.z0) * rnd() + (rnd() < .6 ? o() : 0), V()); c.y = lvl(s, c.x, c.z) + (rnd() - .5) * .8; d.f.c.copy(c); const lv = lvl(s, c.x, c.z);
      pair(T, s, s.ledgeOf(), HoldMap.ledgeOf(s), 'ledge'); pair(T, s, s.eaves(), HoldMap.ledgeOf(s)); for (const reach of [1.3, 2.4]) pair(T2, s, s.flotsam(c, lv, reach), HoldMap.flotsam(s, c, lv, reach), 'edge'); pair(T2, s, s.handhold(), HoldMap.handhold(s)); } } r.pos.y = y0; } }); }
  tell('rig monster: a flat piece of wreckage gives what Sim.ledgeOf() gives', T, 500); tell('     and an edge of wreckage to hang on to gives what Sim.flotsam() gives', T2, 2000); }

// 7. A hand on something, stood on a deck: the rail, the deckhouse rails, a wall or a container, and the keel bar on a hull
if (run('deck')) { const hands = (T, s) => { const d = s.swimmer, a = rnd() * 6.283; d.f.right.set(Math.cos(a), 0, Math.sin(a)); for (const k of ['L', 'R']) for (const reach of [.95, 1.6]) { const o = s.graspable(k, reach); pair(T, s, o, HoldMap.graspable(s, k, reach), o ? o.v.keel ? 'keel bar' : Math.abs(Math.abs(o.p.x) - (o.v.width(o.p.z) - .18)) < 1e-9 && o.p.y === 1.1 ? 'rail' : o.v.ramp && o.p.y === o.v.house.h + 1.1 ? 'deckhouse rail' : 'wall or container' : ''); } };
  { const { s, go } = mk('tanker', 'storm'), T = tally(), d = s.swimmer, v = s.tanker, H = v.house; go(60);
    for (let round = 0; round < 4; round++) { go(round ? 60 * 45 : 0); put(s, () => { d.g = v; const on = (x, y, z) => { d.f.c.copy(v.world(x, y, z, V())); hands(T, s); };
      for (let i = 0; i < 2500; i++) { const z = (rnd() * 2 - 1) * v.half, sx = rnd() < .5 ? -1 : 1; on(sx * (v.width(z) - rnd() * 1.8), .7 + rnd() * 2.4, z); } // along both rails, from the deck to above them
      for (let i = 0; i < 1500; i++) rnd() < .5 ? on((rnd() * 2 - 1) * 12, H.h + rnd() * 2, H.z0 - .5 + rnd() * 2.6) : on((rnd() < .5 ? -1 : 1) * (H.x - rnd() * 2), H.h + rnd() * 2, H.z0 + rnd() * (H.z1 - H.z0)); // on top of the deckhouse
      for (const b of [...v.solid, ...v.cargo]) for (let i = 0; i < 12; i++) { const o = () => (rnd() < .5 ? -1 : 1) * rnd() * 1.4; on(b.x0 + (b.x1 - b.x0) * rnd() + o(), b.y0 - .6 + (b.y1 - b.y0 + 1.6) * rnd(), b.z0 + (b.z1 - b.z0) * rnd() + o()); } }); } // round every wall and container, lashed or loose
    tell('tanker storm: a hand on the ship gives what Sim.graspable() gives', T, 4000); say(['rail', 'deckhouse rail', 'wall or container'].every(k => T.kinds[k] > 100), '     rails, deckhouse rails and walls or containers all tried'); }
  { const { s, go } = mk('trawler', 'storm'), T = tally(), d = s.swimmer; go(60);
    for (let round = 0; round < 3; round++) { go(round ? 173 : 0); put(s, () => { for (const b of s.boats) { d.g = null; d.f.c.copy(b.pos); s.bilge(); const k = b.keel; if (!k || k.gone) continue; d.g = k; for (let i = 0; i < 1500; i++) { const z = (rnd() * 2 - 1) * HULL.half, p = k.bar(z); d.f.c.copy(k.world(p.x + (rnd() - .5) * 4.4, p.y + rnd() * 1.6, z, V())); d.down = i % 3 ? 0 : 1; hands(T, s); } d.down = 0; } }); }
    tell('trawler storm: the keel bar gives what Sim.graspable() gives', T, 3000); }
  for (const [m, list] of [['flood', s => s.decks.filter(r => r.kind === 'roof' && r.solid.length > 1)], ['rig', s => s.rig.mods.filter(r => !r.gone)]]) { const { s, go } = mk(m, 'storm'), T = tally(), d = s.swimmer; go(60);
    put(s, () => { for (const r of list(s)) { d.g = r; for (const b of r.solid) for (let i = 0; i < 10; i++) { const o = () => (rnd() < .5 ? -1 : 1) * rnd() * 1.4; d.f.c.copy(r.world(b.x0 + (b.x1 - b.x0) * rnd() + o(), b.y0 - .6 + (b.y1 - b.y0 + 1.6) * rnd(), b.z0 + (b.z1 - b.z0) * rnd() + o(), V())); hands(T, s); }
      for (let i = 0; i < 20; i++) { const z = (rnd() * 2 - 1) * r.half; d.f.c.copy(r.world((rnd() < .5 ? -1 : 1) * (r.width(z) - rnd() * 1.5), .7 + rnd() * 2, z, V())); hands(T, s); } } });
    tell(`${m} storm: a hand on ${m === 'rig' ? 'a deck of the rig' : 'a roof'} gives what Sim.graspable() gives`, T, 500); } }

// 8. A map nobody has built: the format on its own, with the straight kinds the sea maps do not use
if (run('map')) { const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), .6), pos = V(40, 1, -20), obj = { pos, q, local: (p, o) => o.set(p.x - pos.x, p.y - pos.y, p.z - pos.z).applyQuaternion(q.clone().conjugate()), world: (x, y, z, o) => o.set(x, y, z).applyQuaternion(q).add(pos) };
  const jetty = Holds.check({ obj, near: 30, holds: [
    { kind: 'edge', id: 'quay', a: [4, 0, -10], b: [4, 0, 10], in: [-1, 0, 0], above: 'deck', stand: .8 },
    { kind: 'rail', id: 'ladder', a: [-4, -6, 3], b: [-4, 0, 3], in: [1, 0, 0], rise: [-.3, 6], hands: 2 },
    { kind: 'rail', id: 'mooring chain', a: [4.5, -.5, -8], b: [9, -2.5, -8], reach: 1.2, rise: [-3, 1.5] },
    { kind: 'bare', id: 'slipway', x0: -4, x1: 4, z0: -10, z1: 10, y: 0 }] });
  const who = (x, y, z, o = {}) => ({ c: obj.world(x, y, z, V()), lv: 0, wet: 1, on: null, busy: null, hooked: false, tow: null, grip: 1, ...o }), f = (x, y, z, o) => Holds.find([jetty], who(x, y, z, o));
  const a = f(4.7, -1, 2); say(a && a.hold.id === 'quay' && Math.abs(a.e - .7) < 1e-9 && Math.abs(a.rise - 1) < 1e-9 && Math.abs(a.stand[0] - 3.2) < 1e-9 && Math.abs(a.along - 2) < 1e-9, 'a straight edge: taken from the water side, stood 0.8 m inboard'); { const end = f(4.7, -1, 10.5); say(!f(6, -1, 2) && !f(4.7, -1, 2, { lv: -1 }) && end && end.along === 10, '     not from too far out, not when it is too high over the water; past its end the end is taken'); }
  const l = f(-4.6, -3, 3.2); say(l && l.hold.id === 'ladder' && Math.abs(l.hand[1] + 1.8) < 1e-9 && l.stand[1] === 0, 'an upright rail: taken as high as arms go, climbed to its top'); say(!f(-4.6, -3, 3.2, { tow: {} }), '     not with somebody in hand'); say(!f(-4.6, -3, 3.2, { on: obj }) && !f(-4.6, -3, 3.2, { wet: .1 }), '     not stood on something, not out of the water');
  const c = f(7, -1.2, -8.3); say(c && c.hold.id === 'mooring chain' && c.along > 0 && c.along < 1, 'a slanted rail: the nearest point along it'); say(!f(0, .2, 0) && Holds.under([jetty], obj.world(0, .2, 0, V())).hold.id === 'slipway' && !Holds.under([jetty], obj.world(0, 2, 0, V())), 'a bare surface: no climb is offered, and whoever lies on it is found');
  const p = Holds.prompt(a); say(p.key === 'act' && p.label === 'Climb up' && p.at.y === a.at.y + .2 && Holds.prompt(null) === null, 'the prompt: Climb up, a hand above the hold');
  // holdable against smooth: a coping in two stretches with smooth stone between, sheet piling with nothing on it, and an arm round the pier at the waterline
  const pier = Holds.check({ obj, near: 30, holds: [{ kind: 'edge', id: 'coping', a: [4, 0, -10], b: [4, 0, 10], in: [-1, 0, 0], grips: [[-10, -2], [3, 10]], slack: 1 }, { kind: 'edge', id: 'piling', smooth: true, a: [-4, 0, -10], b: [-4, 0, 10], in: [1, 0, 0] }, { kind: 'wall', use: 'hang', id: 'waterline', x0: -4, x1: 4, z0: -10, z1: 10, y: 0 }] }), g = (x, z, o) => Holds.find([pier], who(x, -1, z), o);
  { const on = g(4.7, 5), end = g(4.7, 2.4), none = g(4.7, .5); say(on && Math.abs(on.along - 5) < 1e-9 && end && end.along === 3 && !none, 'grips: a hold along the coping, sent to its end from within a metre of it, none beside the smooth stone between'); say(!g(-4.7, 5), '     a hold declared smooth is never offered');
    const h = g(-4.7, 5, { use: 'hang' }); say(h && h.hold.id === 'waterline' && h.hand[0] === -4 && Math.abs(h.hand[1] + .65) < 1e-9 && !g(4.7, 5, { use: 'brace' }), '     hanging on is asked for on its own: the nearer side at the waterline'); }
  { const lv = Holds.find([Holds.check({ obj, near: 30, holds: [{ kind: 'edge', a: [4, 0, -10], b: [4, 0, 10], in: [-1, 0, 0], reach: { level: 2 } }] })], who(5.5, -1, 0)); say(lv && Math.abs(lv.e - 1.5) < 1e-9 && !Holds.find([{ obj, near: 30, holds: [{ kind: 'edge', a: [4, 0, -10], b: [4, 0, 10], in: [-1, 0, 0], reach: { level: 2 } }] }], who(6.1, -1, 0)), 'a level reach: measured in the world from the body to the hand hold'); }
  let threw = 0; for (const bad of [{ obj, near: 5, holds: [{ kind: 'edge', a: [0, 0, 0], b: [1, 0, 1], in: [1, 0, 0] }] }, { obj, near: 5, holds: [{ kind: 'ledge' }] }, { obj, near: 5, holds: [{ kind: 'rim', x0: 0, x1: 1 }] }, { obj, holds: [] }]) try { Holds.check(bad); } catch (e) { threw++; } say(threw === 4, 'a mistyped hold fails as the map is made'); }
process.exit(bad ? 1 : 0);
