// The shared hold format (js/holds.js, js/storm/holdmap.js) finds the same climbs as the game's own finders, to the last bit:
// Sim.bilge() on the upturned trawlers and the town half of Sim.eaves() in the flood, swept round every hull and every roof at several moments,
// alone, with somebody sat on the hull, with somebody in hand and with tired arms. And the prompt is on the same spot.   node test/holds.js
const fs = require('fs'), R = __dirname + '/../'; console.warn = () => {}; require(R + 'js/math.js'); require(R + 'js/water.js'); globalThis.THREE = require(R + 'vendor/three.min.js');
for (const f of ['holds', 'storm/sim', 'storm/limp', 'storm/ships', 'storm/seats', 'storm/wash', 'storm/rig', 'storm/wreck', 'storm/collapse', 'storm/town', 'storm/holdmap', 'storm/rib', 'storm/scout', 'storm/pour', 'storm/harm', 'storm/relief', 'storm/ai', 'storm/rig-ai', 'storm/led']) (0, eval)(fs.readFileSync(R + 'js/' + f + '.js', 'utf8'));
const V = (x, y, z) => new THREE.Vector3(x, y, z), { HULL, HoldMap } = Rescue; let bad = 0; const say = (ok, t, n = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', t, n); };
// The same, to the last bit: numbers by Object.is, vectors by their three numbers, the thing and the pipe by being the very same object
const same = (a, b, path = '') => { if (a === b) return ''; if (typeof a === 'number' || typeof b === 'number') return Object.is(a, b) ? '' : `${path}: ${a} against ${b}`; if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return `${path}: ${a} against ${b}`;
  if (a.isVector3 || b.isVector3) return same(a.x, b.x, path + '.x') || same(a.y, b.y, path + '.y') || same(a.z, b.z, path + '.z'); if (path === '.d' || path === '.pipe') return path + ': not the same thing';
  const ka = Object.keys(a).sort(), kb = Object.keys(b).sort(); if (ka.join() !== kb.join()) return `${path}: has ${ka} against ${kb}`; for (const k of ka) { const e = same(a[k], b[k], path + '.' + k); if (e) return e; } return ''; };
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648; // the test's own dice: the game's are left alone
const mk = (mission, w) => { Dice.seed(5); const s = new Rescue.Sim(w, { mission, hold: true, swimmers: 1 }), go = k => { for (let i = 0; i < k; i++) { s.step({ pilot: { x: 0, y: 0, yaw: 0, up: 0 }, winch: 0, crew: [{ swim: { x: 0, y: 0 } }] }); s.events.length = 0; s.fuel = 400; } }; return { s, go }; };
// The swimmer is put where the test wants them, afloat with free hands, and everything is put back afterwards
const SUB = ['sL', 'sR', 'hL', 'hR'], soak = (d, v) => { for (const j of SUB) d.p[j].sub = v; } /* how wet somebody is comes from how far under their shoulders and hips are */;
const put = (s, f) => { const d = s.swimmer, o = d.own, was = [d.f.c.clone(), d.f.hip.clone(), SUB.map(j => d.p[j].sub), d.g, d.haul, d.mode, o.grip, o.arm.L, o.arm.R, s.carry]; soak(d, 1); d.g = null; d.haul = null; d.mode = 'free'; o.grip = 1; o.arm.L = o.arm.R = null; s.carry = null;
  try { return s.as(d, f); } finally { d.f.c.copy(was[0]); d.f.hip.copy(was[1]); SUB.forEach((j, i) => d.p[j].sub = was[2][i]); [, , , d.g, d.haul, d.mode, o.grip, o.arm.L, o.arm.R, s.carry] = was; } };
const tally = () => ({ n: 0, found: 0, diff: 0, first: '', prompts: 0, promptOff: 0, near: 0, kinds: {} });
// One place: the old finder against the new one, and the prompt against the prompt rule
const at = (s, T, c, old, neu, fresh) => { const d = s.swimmer; d.f.c.copy(c); d.f.hip.copy(c); const a = old(), b = neu(), e = !a || !b ? (a || b ? `one finds a climb and the other does not (old ${!!a}, new ${!!b})` : '') : same(a, b); T.n++; if (a) { T.found++; const k = a.pipe ? 'pipe' : a.crawl ? (a.crawl.sd > 0 ? a.crawl.fin ? 'low side, bilge keel' : 'low side' : 'high side') : 'edge'; T.kinds[k] = (T.kinds[k] || 0) + 1; }
  if (e) { T.diff++; T.first = T.first || `at ${c.x.toFixed(2)}, ${c.y.toFixed(2)}, ${c.z.toFixed(2)} t ${s.t.toFixed(1)}: ${e}`; }
  const ask = s.asks(d).l.find(q => q.label === 'Climb up'), p = Holds.prompt(b); if (ask) { T.prompts++; if (!p || p.key !== ask.key || same(ask.at, p.at)) T.promptOff++; }
  if (b) { const n = fresh(); if (!n || n.obj !== b.d || (a.pipe ? n.hold.ref !== a.pipe : n.hold.kind === 'rail')) T.near++; } };
const report = (name, T, least) => { say(!T.diff && T.found >= least, name, `${T.n} places, ${T.found} with a climb (${Object.entries(T.kinds).map(([k, v]) => `${k} ${v}`).join(', ')})${T.first ? '; first difference ' + T.first : ''}`);
  say(!T.promptOff && T.prompts > 0, '     the prompt is on the same spot', `${T.prompts} prompts`); console.log('note', `     taking the nearest hold in place of the first in the map's order picks another thing or another kind at ${T.near} of ${T.found} places`); };

// 1. Upturned trawlers
for (const w of ['squall', 'storm', 'monster']) {
  const { s, go } = mk('trawler', w), T = tally(), T2 = tally(), T3 = tally(), d = s.swimmer, old = () => s.bilge(), neu = () => HoldMap.bilge(s), fresh = () => HoldMap.nearest(s); go(60);
  for (let round = 0; round < 6; round++) { go(round ? 173 : 0);
    for (const b of s.boats) { if (b.pos.y < -20) continue; put(s, () => { s.bilge(); const k = b.keel || { world: (x, y, z, o) => o.set(x, y, z).applyQuaternion(b.q).add(b.pos) };
      const spot = (x, z, dy) => { const c = k.world(x, 0, z, V()); c.y = s.sea.at(c.x, c.z, s.t, {}).h + dy; return c; };
      // a net of places round the hull in its own frame, each jiggled, at three heights in the water; then rings of 24 directions out from its middle
      for (let x = -7; x <= 7; x += .5) for (let z = -14; z <= 14; z += .8) at(s, T, spot(x + (rnd() - .5) * .5, z + (rnd() - .5) * .8, [-.4, 0, .5][T.n % 3]), old, neu, fresh);
      for (let i = 0; i < 24; i++) for (const r of [2, 3.5, 4.5, 5.5, 7, 9, 12, 14, 18, 21]) { const c = V(b.pos.x + Math.cos(i * Math.PI / 12) * r, 0, b.pos.z + Math.sin(i * Math.PI / 12) * r); c.y = s.sea.at(c.x, c.z, s.t, {}).h; at(s, T, c, old, neu, fresh); }
      // somebody sat on the hull: climbers come up beside them. Three people, at places along the keel, moved each time
      const sit = s.people.filter(p => !p.dog).slice(0, 3), was = sit.map(p => [p.state, p.f.c.clone()]); sit.forEach((p, i) => { p.state = 'hull'; p.f.c.copy(k.world((rnd() - .5) * 3, 2, (rnd() - .5) * 20 + i, V())); });
      for (let x = -6; x <= 6; x += .5) for (let z = -13; z <= 13; z += .45) at(s, T2, spot(x + (rnd() - .5) * .5, z + (rnd() - .5) * .45, 0), old, neu, fresh); sit.forEach((p, i) => { p.state = was[i][0]; p.f.c.copy(was[i][1]); });
      // somebody in hand, on the hook with somebody, stood on something, already climbing, barely wet: no climb from either
      const p = s.people[0]; for (const [name, on, off] of [['tow', () => d.own.arm.L = p, () => d.own.arm.L = null], ['hooked', () => { d.mode = 'off'; s.carry = p; }, () => { d.mode = 'free'; s.carry = null; }], ['stood', () => d.g = b, () => d.g = null], ['climbing', () => d.haul = {}, () => d.haul = null], ['dry', () => soak(d, .2), () => soak(d, 1)]]) {
        on(); for (let z = -12; z <= 12; z += 1.5) for (const x of [3.2, 4, 5, -3.2, -4.5]) { const c = spot(x, z, 0); d.f.c.copy(c); const a = old(), e = neu(); T3.n++; if (a || e) { T3.diff++; T3.first = T3.first || name; } } off(); }
    }); }
  }
  report(`trawler ${w}: the hull finder gives what Sim.bilge() gives`, T, 300); say(!T2.diff && T2.found >= 200, '     and with people sat on the hull', `${T2.n} places, ${T2.found} with a climb${T2.first ? '; first difference ' + T2.first : ''}`); say(!T3.diff && T3.n > 100, '     and none with somebody in hand, on the hook, stood, climbing or barely wet', `${T3.n} places${T3.first ? '; a climb was offered: ' + T3.first : ''}`);
}

// 2. The flooded town: roof edges and drainpipes. Sim.eaves() asks the boat first; the town half is what the format answers
for (const w of ['squall', 'storm', 'monster']) {
  const { s, go } = mk('flood', w), T = tally(), T2 = tally(), d = s.swimmer, old = () => s.eaves(), neu = () => s.rib && s.gunwale() || HoldMap.eaves(s), fresh = () => HoldMap.nearest(s); go(60);
  for (let round = 0; round < 5; round++) { go(round ? 600 : 0);
    put(s, () => { for (const r of s.town.roofs) { const lvl = (x, z) => s.sea.at(x, z, s.t, {}).h;
      for (let x = -r.hw - 1.6; x <= r.hw + 1.6; x += .7) for (let z = -r.half - 1.6; z <= r.half + 1.6; z += .7) { const inx = Math.abs(x) < r.hw - 1.2, inz = Math.abs(z) < r.half - 1.2; if (inx && inz) continue; const c = r.world(x + (rnd() - .5) * .6, 0, z + (rnd() - .5) * .6, V()); c.y = lvl(c.x, c.z) + [-.4, 0, .5][T.n % 3]; at(s, T, c, old, neu, fresh);
        if (T.n % 4 === 0) { d.own.grip = .15; at(s, T2, c, old, neu, fresh); d.own.grip = 1; d.own.arm.R = s.people[0]; at(s, T2, c, old, neu, fresh); d.own.arm.R = null; } } // tired arms, and somebody in hand: an edge still, a pipe not
      // and the water put where it would be at other moments of the flood, so every roof is tried low, at arm's length and high
      const y0 = r.pos.y; for (const up of [-.2, .6, 1.4, 2.5, 4, 5.5, 6]) { r.pos.y = lvl(r.pos.x, r.pos.z) + up; for (let i = 0; i < 40; i++) { const sx = rnd() < .5 ? -1 : 1, sz = rnd() < .5 ? -1 : 1, edge = rnd() < .5, c = r.world(edge ? (rnd() * 2 - 1) * (r.hw + 1.5) : sx * (r.hw + rnd() * 1.8 - .5), 0, edge ? sz * (r.half + rnd() * 1.8 - .7) : sz * (r.half - rnd() * 2.2 + .6), V()); c.y = lvl(c.x, c.z) + (rnd() - .5) * .6; at(s, T, c, old, neu, fresh); } } r.pos.y = y0; } }); }
  report(`flood ${w}: the roof finder gives what Sim.eaves() gives`, T, 1000); say((T.kinds.edge || 0) > 300 && (T.kinds.pipe || 0) > 300, '     edges and drainpipes both tried'); say(!T2.diff && T2.found > 20, '     and with tired arms or somebody in hand', `${T2.n} places, ${T2.found} with a climb${T2.first ? '; first difference ' + T2.first : ''}`);
}

// 3. A map nobody has built: the format on its own, with the straight kinds the sea maps do not use
{ const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), .6), pos = V(40, 1, -20), obj = { pos, q, local: (p, o) => o.set(p.x - pos.x, p.y - pos.y, p.z - pos.z).applyQuaternion(q.clone().conjugate()), world: (x, y, z, o) => o.set(x, y, z).applyQuaternion(q).add(pos) };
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
  let threw = 0; for (const bad of [{ obj, near: 5, holds: [{ kind: 'edge', a: [0, 0, 0], b: [1, 0, 1], in: [1, 0, 0] }] }, { obj, near: 5, holds: [{ kind: 'ledge' }] }, { obj, near: 5, holds: [{ kind: 'rim', x0: 0, x1: 1 }] }, { obj, holds: [] }]) try { Holds.check(bad); } catch (e) { threw++; } say(threw === 4, 'a mistyped hold fails as the map is made'); }
process.exit(bad ? 1 : 0);
