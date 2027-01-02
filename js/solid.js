// One declaration per solid thing. A thing is a list of named parts in its own metres; from that one list come
// the way out for a ball inside it (collision), the height to stand at, the clipping tool's part list and the lines the debug view draws.
// Usage and limits: handover/tools/SOLID.md. Proven so far on ONE thing, the flood town's buildings (class Roof, js/storm/town.js): test/solid.js.
// NOT loaded by the game: no sim calls this yet, so it cannot put two computers out of step. It is fetched only with ?solids=1 (the debug view) and by tests and tools.
// Written to the sims' rules all the same (no Math.random, no **, nothing about drawing, no three.js), so that a sim can call it later.
(function () {
const part = (kind, name, o, flags) => { const p = { kind, name, blocks: 'all', stand: true, hold: false, clip: true, under: false, ...o, ...flags }; if (!p.blocks) p.stand = !!(flags && flags.stand); return p; };
// A box. flags: blocks 'all' | 'air' (stops the helicopter and the wire, not a person) | false; stand (its top can be stood on); hold (hands can take it: kept for the climb format, not read here);
// clip (goes in the clipping tool's list); under (a ball below its middle may be pushed out downwards: a slab, or a box that starts above the deck)
const box = (name, x0, x1, y0, y1, z0, z1, flags) => part('box', name, { x0, x1, y0, y1, z0, z1 }, flags);
// The top you walk on: flat, or with pitch a ridge along Z that climbs pitch metres a metre from each eave. y = 0 is the eaves. It pushes up only. sink: how far under it a ball is still brought back up
const deck = (name, hw, half, o = {}) => part('deck', name, { hw, half, pitch: o.pitch || 0, hip: !!o.hip, sink: o.sink ?? 1.1 }, o.flags);
// A standing round thing: a post, a tank, a mast. Not used by any thing yet (see SOLID.md)
const cyl = (name, x, z, r, y0, y1, flags) => part('cyl', name, { x, z, r, y0, y1 }, flags);
const thing = (name, parts) => { const T = { name, parts, boxes: parts.filter(p => p.kind === 'box'), cyls: parts.filter(p => p.kind === 'cyl'), deck: parts.find(p => p.kind === 'deck') || null }; return T; };

// A building as town.js makes one: walls from the eaves down, the roof to stand on unless it is bare, and what stands on the roof
function building(name, o) {
  const parts = o.walls === false ? [] : [box('walls', -o.hw, o.hw, -o.deep, -.02, -o.half, o.half, { stand: false, under: o.deep < 2 })]; // walls: false for a cable, which has no body of its own
  if (!o.bare) parts.push(deck('roof', o.hw, o.half, { pitch: o.pitch, hip: o.hip, sink: Math.min(1.1, o.deep * .5) }));
  for (const p of o.on || []) parts.push(o.bare && p.stand ? { ...p, stand: false } : p);
  return thing(name, parts);
}
// The declaration of a live Roof (js/storm/town.js), read from the fields its own collision uses
function fromDeck(d) {
  const kind = b => Object.keys(b).find(k => !/^[xyz][01]$/.test(k) && k !== 'air' && k !== 'slab' && b[k] === 1) || 'box';
  return building(d.id || d.type || 'roof', { hw: d.hw, half: d.half, deep: d.deep, pitch: d.pitch, hip: !!(d.plan && d.plan.roof.shape === 'hip'), bare: d.bare, walls: d.solid.some(b => b.body), on: d.solid.filter(b => !b.body).map((b, i) => box(kind(b) + ' ' + (i + 1), b.x0, b.x1, b.y0, b.y1, b.z0, b.z1, { blocks: b.air ? 'air' : 'all', stand: !d.bare && !b.air, under: b.y0 > 0 || !!b.slab })) });
}

// How high the deck is at x (and z, when the roof is hipped: it falls to the ends as well). caved: how deep a hollow it has become (Roof.cavedIn)
const level = (D, x, caved, z = 0) => caved ? -caved : D.pitch ? Math.max(0, D.hip ? Math.min(D.hw - Math.abs(x), D.half - Math.abs(z)) : D.hw - Math.abs(x)) * D.pitch : 0;
// One box against a ball of radius r at p: 0 if clear, else how far out, with the way out in n. The sum every box-faced thing repeats (Ship, Roof, Mod, Tower, Lift): kept in this one place
function boxOut(b, p, r, n, under) {
  if (p.x <= b.x0 - r || p.x >= b.x1 + r || p.y <= b.y0 - r || p.y >= b.y1 + r || p.z <= b.z0 - r || p.z >= b.z1 + r) return 0;
  const up = b.y1 + r - p.y, dn = under ? p.y - b.y0 + r : 99, a = p.x - b.x0 + r, c = b.x1 + r - p.x, d = p.z - b.z0 + r, e = b.z1 + r - p.z, m = Math.min(up, dn, a, c, d, e);
  if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (m === a) n.set(-1, 0, 0); else if (m === c) n.set(1, 0, 0); else n.set(0, 0, m === d ? -1 : 1); return m;
}
function cylOut(c, p, r, n) {
  if (p.y <= c.y0 - r || p.y >= c.y1 + r) return 0; const dx = p.x - c.x, dz = p.z - c.z, l = Math.sqrt(dx * dx + dz * dz), side = c.r + r - l; if (side <= 0) return 0;
  const up = c.y1 + r - p.y, dn = c.under ? p.y - c.y0 + r : 99, m = Math.min(up, dn, side);
  if (m === up) n.set(0, 1, 0); else if (m === dn) n.set(0, -1, 0); else if (l > 1e-9) n.set(dx / l, 0, dz / l); else n.set(1, 0, 0); return m;
}
// Which way out, and how far, for a ball of radius r at p (the thing's own metres). 0: it is clear. n: any object with set(x, y, z).
// Boxes in the order declared, the first one hit answers; then round things; then the deck. opt.air: the ball is the helicopter or the wire. opt.caved: the roof's hollow.
function out(T, p, r, n, opt) {
  const air = opt && opt.air;
  for (const b of T.boxes) { if (!b.blocks || b.blocks === 'air' && !air) continue; const m = boxOut(b, p, r, n, b.under); if (m) return m; }
  for (const c of T.cyls) { if (!c.blocks || c.blocks === 'air' && !air) continue; const m = cylOut(c, p, r, n); if (m) return m; }
  const D = T.deck; if (!D || !D.blocks || Math.abs(p.x) > D.hw || Math.abs(p.z) > D.half || p.y < -D.sink) return 0;
  const up = level(D, p.x, opt && opt.caved, p.z) + r - p.y; if (up <= 0) return 0; n.set(0, 1, 0); return up;
}
// The height to stand at under (x, y, z): the deck, or the top of anything on it that is no more than .9 above y. -99: nothing to stand on here
function floor(T, x, y, z, opt) {
  const D = T.deck; let f = D && D.stand && Math.abs(x) <= D.hw && Math.abs(z) <= D.half ? level(D, x, opt && opt.caved, z) : -99;
  for (const b of T.boxes) if (b.stand && b.y1 > f && y > b.y1 - .9 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) f = b.y1;
  for (const c of T.cyls) if (c.stand && c.y1 > f && y > c.y1 - .9 && (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < c.r * c.r) f = c.y1;
  return f;
}
// The highest any part reaches, and how far the thing reaches from its middle across the ground (what Roof.tall and Roof.span are)
function reach(T) {
  let tall = T.deck && T.deck.pitch ? T.deck.hw * T.deck.pitch : 0, span = T.deck ? T.deck.hw + T.deck.half : 0;
  for (const b of T.boxes) { tall = Math.max(tall, b.y1); span = Math.max(span, Math.abs(b.x0) + Math.abs(b.z0), Math.abs(b.x1) + Math.abs(b.z1), Math.abs(b.x0) + Math.abs(b.z1), Math.abs(b.x1) + Math.abs(b.z0)); }
  for (const c of T.cyls) { tall = Math.max(tall, c.y1); span = Math.max(span, Math.abs(c.x) + Math.abs(c.z) + c.r * 2); }
  return { tall, span };
}

// ---- for tools: none of this is for a sim ----
// A point of the thing in the world. at: { pos: {x, y, z}, q: {x, y, z, w} } or nothing for the thing's own metres
const turn = (q, x, y, z) => { if (!q) return [x, y, z]; const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); return [x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx]; };
const place = (at, x, y, z) => { const v = turn(at && at.q, x, y, z), p = at && at.pos; return p ? [v[0] + p.x, v[1] + p.y, v[2] + p.z] : v; };
// One slab for the clipping tool: middle c, its three axes u (the thing's own, then the world's), half sizes h
function slab(at, c, u, h) {
  const C = place(at, c[0], c[1], c[2]), U = u.map(a => turn(at && at.q, a[0], a[1], a[2])), lo = [0, 0, 0], hi = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const e = Math.abs(U[0][k]) * h[0] + Math.abs(U[1][k]) * h[1] + Math.abs(U[2][k]) * h[2]; lo[k] = C[k] - e; hi[k] = C[k] + e; }
  return { c: C, u: U, h, lo, hi };
}
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], THICK = .1; // a deck has no thickness of its own: the clipping tool is given this much under the top
// The clipping tool's parts (the format of Clipping.box, handover/tools/clipping.js), one per declared part, placed in the world. A ridged deck is two tilted slabs.
function clip(T, at, opt = {}) {
  const l = [], add = (p, boxes) => l.push({ name: T.name + ' ' + p.name, fixed: opt.fixed !== false, hull: [], boxes, blocks: p.blocks, stand: p.stand });
  for (const p of T.parts) { if (!p.clip) continue;
    if (p.kind === 'box') add(p, [slab(at, [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2], AX, [(p.x1 - p.x0) / 2, (p.y1 - p.y0) / 2, (p.z1 - p.z0) / 2])]);
    else if (p.kind === 'cyl') add(p, [slab(at, [p.x, (p.y0 + p.y1) / 2, p.z], AX, [p.r, (p.y1 - p.y0) / 2, p.r])]); // the box round it: an upper bound
    else if (!p.pitch) add(p, [slab(at, [0, -THICK / 2, 0], AX, [p.hw, THICK / 2, p.half])]);
    else { const a = Math.atan(p.pitch), cs = Math.cos(a), sn = Math.sin(a), len = p.hw / cs; add(p, [-1, 1].map(s => slab(at, [s * (p.hw / 2 - sn * THICK / 2), p.hw * p.pitch / 2 - cs * THICK / 2, 0], [[cs, -s * sn, 0], [s * sn, cs, 0], [0, 0, 1]], [len / 2, THICK / 2, p.half]))); }
  }
  return l;
}
// The lines the debug view draws: per part its edges as [x, y, z, x, y, z, ...] pairs of ends, and what it is to a person: 'stand', 'blocks', 'air' or 'none'
function wires(T, at, opt) {
  const caved = opt && opt.caved, seg = (o, a, b) => o.push(...place(at, a[0], a[1], a[2]), ...place(at, b[0], b[1], b[2]));
  const ring = (o, l) => { for (let i = 0; i < l.length; i++) seg(o, l[i], l[(i + 1) % l.length]); };
  return T.parts.map(p => { const o = [], is = p.stand ? 'stand' : p.blocks === 'all' ? 'blocks' : p.blocks === 'air' ? 'air' : 'none';
    if (p.kind === 'box') { const c = (i, y) => [i & 1 ? p.x1 : p.x0, y, i & 2 ? p.z1 : p.z0], O = [0, 1, 3, 2]; ring(o, O.map(i => c(i, p.y0))); ring(o, O.map(i => c(i, p.y1))); for (const i of O) seg(o, c(i, p.y0), c(i, p.y1)); }
    else if (p.kind === 'cyl') { const N = 16, at2 = (i, y) => [p.x + p.r * Math.cos(i / N * 6.283185307), y, p.z + p.r * Math.sin(i / N * 6.283185307)]; for (const y of [p.y0, p.y1]) ring(o, Array.from({ length: N }, (_, i) => at2(i, y))); for (let i = 0; i < N; i += 4) seg(o, at2(i, p.y0), at2(i, p.y1)); }
    else { const xs = p.pitch && !caved ? [-p.hw, 0, p.hw] : [-p.hw, p.hw], y = x => caved ? -caved : level(p, x); for (const x of xs) seg(o, [x, y(x), -p.half], [x, y(x), p.half]); for (const z of [-p.half, 0, p.half]) for (let i = 1; i < xs.length; i++) seg(o, [xs[i - 1], y(xs[i - 1]), z], [xs[i], y(xs[i]), z]); }
    return { name: T.name + ' ' + p.name, is, seg: o }; });
}
globalThis.Solid = { box, deck, cyl, thing, building, fromDeck, level, boxOut, out, floor, reach, clip, wires };
})();
