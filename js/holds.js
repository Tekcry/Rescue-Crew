// Not loaded by index.html yet: the game still uses its old finders. Proof it gives the same numbers: node test/holds.js. How to use it: handover/tools/HOLDS.md
// Holds: where a hand can take hold of something and a body can get up on to it. One format for every map, one finder, one prompt rule.
// Nothing here knows about a mission. A map declares its holds as data, in the metres of the thing they are on, so they move, roll and sink with it.
// Sim state only: no drawing, no Math.random. The same on every machine.
//
// A SET is one thing with holds on it:   { obj, near, holds: [...] }
//   obj   what the holds ride on. It needs local(worldPoint, out), world(x, y, z, out), q (its turn), pos, and may have gone (true: no longer there)
//   near  nobody further than this from obj.pos (|dx| + |dz|, metres) is looked at.   when(obj, body): only while this is true (afloat, slow enough ...)
//   more(obj, local, body)   holds that come and go (loose cargo, wreckage): asked each time, after holds
//
// A HOLD is one of these kinds. Every number is in obj's own metres.
//   edge  { kind: 'edge', a: [x, y, z], b: [x, y, z], in: [x, 0, z], above, stand }
//         a line a hand goes over. a, b: its ends. in: level, pointing from the water on to the thing ("which side is up").
//         above: 'deck' (stand on it), 'slope' (crawl up it), 'wall' (nothing: hang only). stand: how far inboard of the hand line the body ends up
//         A curved surface gives trace(obj, along, hold) in place of the straight line: it answers { hand: [x, y, z], stand: [x, y, z], extra } or null where nothing holds
//   rim   { kind: 'rim', x0, x1, z0, z1, y, above }   (or box: a box with those names, read each time)
//         the four edges of a flat or pitched top in one line. y: its height, a number or a function of x. top: the height the hand is put at. For things that stay upright,
//         unless riseAt: true (the height over the water is taken at the hand itself: for things that tilt)
//         face: 'middle': which way is on to it is taken from which side of the thing's own middle the body is, not from the nearer edge (what the wreckage finder did; wrong for a box that is off centre)
//   rail  { kind: 'rail', a: [x, y, z], b: [x, y, z], in: [x, 0, z] }
//         a bar, a rung line or a pipe a hand closes round. Upright ones (a pipe, a ladder) are climbed hand over hand to b, the top
//   curve { kind: 'curve', trace(obj, local, body) }   a rail that is not straight: trace answers the point on it for this body, [x, y, z], or null. dist: 'world' measures in the world
//   box   { kind: 'box', x0, x1, y0, y1, z0, z1 }   (or box: ...)   anything with edges: the nearest point on it. band [below, above]: only from this far under and over it.
//         skin: not when the hand is already this near. awash: not when the point is this far under water. dist: 'sqrt' for the plain root of the squares
//   wall  { kind: 'wall', x0, x1, z0, z1, y, tall }   the sides of something standing in the water, held at the waterline (up: this far above it) on the nearer side. sunk: gone once its top is this far under
//   bare  { kind: 'bare', x0, x1, z0, z1, y }
//         a flat surface with nothing to hold. Never offered. Holds.under() finds it: whoever is on it stays low and slides
// HOLDABLE AGAINST SMOOTH. A hold is only where a hand can close on something. Smooth plating is said in the data, two ways:
//   smooth: true             on any hold: the surface is there and nothing on it can be held. Never offered
//   grips [[lo, hi], ...]    on an edge: the stretches along it with something to close a hand on. The rest of it is smooth: a body beside the rest gets no hold,
//                            unless it is within slack metres of the end of a grip, and then it is sent to that end
// Any hold may also have:
//   use   'climb' (the default: out of the water on to the thing), 'hang' (hold on in the water), 'brace' (a hand on it while stood on the thing). find() looks at one use at a time
//   reach [in, out]   how far inside and outside the line a body may be, metres. edge and rim: default [-.6, 1.1]. rail, curve, box: one number (or a function of the body)
//         { level: metres }   edge: measured level in the world from the body to the hand point, and it must be under this
//   rise  [low, high] how far the hold may be above the water at the body. Default [-.3, 1.5]. riseOver: true means it must be strictly above low
//   hands 2           needs both hands: not with somebody in tow.   grip: least strength left in the arms (0-1).   lax: true: even while climbing or on the hook
//   span  [lo, hi]    edge: where along it a body may come from.    apart: metres kept from anybody already on the thing (opt.others).   clear: none at all within this of anybody there
//   snaps [{ gt | ge, lt | le, to }]   edge: stretches along it nobody goes up through, and which end of each they are sent to
//   when  (local, obj, body) => true|false   only for a body on this side of the thing, or only while the thing lies flat ...
//   tags  { wet, moving }             for whatever plays the climb: wet steel, a hull that rolls
//   id, ref                           the map's own
//
// A BODY is who is asking: { c, lv, wet, on, busy, hooked, tow, grip, down }
//   c: where they are, world. lv: height of the water there. wet: 0-1 how far in the water. on: what they stand on, if anything
//   busy: already climbing. hooked: on the wire with somebody. tow: somebody in hand. grip: 0-1. down: knocked off their feet
(() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), REACH = [-.6, 1.1], RISE = [-.3, 1.5];
  // The prompt rule, first half: may this body take this hold at all?
  // To climb: in the water, with nothing under them, not already at something. To hang on: in the water. To brace: stood on the very thing
  function can(body, hold, obj) {
    if (hold.kind === 'bare' || hold.smooth) return false; const use = hold.use || 'climb'; if (use === 'brace') return body.on === obj;
    if (body.on || body.wet < .25) return false; if (use === 'climb' && !hold.lax && (body.busy || body.hooked)) return false;
    if (hold.hands === 2 && body.tow) return false; if (hold.grip !== undefined && !(body.grip > hold.grip)) return false; return true;
  }
  const high = (hold, rise) => { const r = hold.rise || RISE; return rise > r[1] || (hold.riseOver ? rise <= r[0] : rise < r[0]); };
  const far = (hold, opt, body, d) => hold.reach !== undefined ? typeof hold.reach === 'function' ? hold.reach(body) : hold.reach : opt.reach !== undefined ? opt.reach : d;
  const root = (hold, x, y, z) => hold.dist === 'sqrt' || hold.dist === 'world' ? Math.sqrt(x * x + y * y + z * z) : Math.hypot(x, y, z);
  // Each answers null, or { at (world), n (world, on to the thing), rise, e (how far outside the line), hand, stand, along, extra }
  const KIND = {
    edge(obj, hold, l, body, opt) {
      const a = hold.a, b = hold.b, axis = a[0] === b[0] ? 'z' : 'x', i = axis === 'z' ? 2 : 0, lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]), here = l[axis];
      if (hold.span && (here < hold.span[0] || here > hold.span[1])) return null; let u = clamp(here, lo, hi); const there = (hold.apart || hold.clear) && opt.others ? opt.others(obj, hold) : null;
      if (hold.apart && there) for (const p of there) if (Math.abs(p[axis] - u) < hold.apart) u = clamp(p[axis] + (here >= p[axis] ? hold.apart : -hold.apart), lo, hi); // up beside anybody already there, never through them
      if (hold.snaps) for (const s of hold.snaps) if ((s.gt !== undefined ? u > s.gt : u >= s.ge) && (s.lt !== undefined ? u < s.lt : u <= s.le)) { u = s.to; break; }
      if (hold.grips) { const sl = hold.slack || 0; let g = null; for (const s of hold.grips) if (!(u < s[0] - sl || u > s[1] + sl)) { g = s; break; } if (!g) return null; u = clamp(u, g[0], g[1]); } // beside smooth plating there is no hold
      if (hold.clear && there) for (const p of there) if (Math.abs(p[axis] - u) < hold.clear) return null;
      const n = hold.in, st = hold.stand || 0, t = hold.trace ? hold.trace(obj, u, hold) : axis === 'z' ? { hand: [a[0], a[1], u], stand: [a[0] + n[0] * st, a[1], u + n[2] * st] } : { hand: [u, a[1], a[2]], stand: [u + n[0] * st, a[1], a[2] + n[2] * st] }; if (!t) return null;
      const h = t.hand, r = hold.reach || REACH, lev = r.level; let e = (l.x - h[0]) * -n[0] + (l.z - h[2]) * -n[2]; if (!lev && (e > r[1] || e < r[0])) return null;
      const at = obj.world(h[0], h[1], h[2], V()), rise = at.y - body.lv; if (high(hold, rise)) return null; if (lev) { e = Math.hypot(at.x - body.c.x, at.z - body.c.z); if (e >= lev) return null; }
      return { at, n: V(n[0], n[1], n[2]).applyQuaternion(obj.q), rise, e, hand: h, stand: t.stand, along: u, extra: t.extra };
    },
    rim(obj, hold, l, body) {
      const b = hold.box || hold, ex = Math.max(b.x0 - l.x, l.x - b.x1), ez = Math.max(b.z0 - l.z, l.z - b.z1), e = Math.max(ex, ez), r = hold.reach || REACH; if (e > r[1] || e < r[0]) return null;
      const x = clamp(l.x, b.x0, b.x1), z = clamp(l.z, b.z0, b.z1), top = hold.top !== undefined ? hold.top : hold.box ? b.y1 : 0, y = typeof hold.y === 'function' ? hold.y(x) : hold.y !== undefined ? hold.y : top;
      const at = obj.world(x, top, z, V()), rise = hold.riseAt ? at.y - body.lv : obj.pos.y + y - body.lv; if (high(hold, rise)) return null;
      const mid = hold.face === 'middle', n = ex > ez ? V((mid ? l.x > 0 : l.x - b.x1 > b.x0 - l.x) ? -1 : 1, 0, 0) : V(0, 0, (mid ? l.z > 0 : l.z - b.z1 > b.z0 - l.z) ? -1 : 1), st = hold.stand === undefined ? .8 : hold.stand;
      return { at, n: V(n.x, 0, n.z).applyQuaternion(obj.q), rise, e, hand: [x, top, z], stand: [x + n.x * st, y, z + n.z * st], along: ex > ez ? z : x };
    },
    rail(obj, hold, l, body) {
      const a = hold.a, b = hold.b, r = hold.reach === undefined ? 1.5 : hold.reach, n = hold.in || [0, 0, 0];
      if (a[0] === b[0] && a[2] === b[2]) { // upright: a pipe or a ladder. Taken as high as arms go, and never above the cap under its top
        const e = Math.hypot(l.x - a[0], l.z - a[2]); if (!(e < r)) return null; const rise = obj.pos.y + b[1] - body.lv; if (high(hold, rise)) return null;
        const y = Math.min(b[1] + (hold.cap === undefined ? -.3 : hold.cap), l.y + (hold.grab === undefined ? 1.2 : hold.grab));
        return { at: obj.world(a[0], y, a[2], V()), n: V(n[0], n[1], n[2]).applyQuaternion(obj.q), rise, e, hand: [a[0], y, a[2]], stand: b, along: y };
      }
      const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], k = clamp(((l.x - a[0]) * dx + (l.y - a[1]) * dy + (l.z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1), h = [a[0] + dx * k, a[1] + dy * k, a[2] + dz * k], e = Math.hypot(l.x - h[0], l.y - h[1], l.z - h[2]); if (!(e < r)) return null;
      const at = obj.world(h[0], h[1], h[2], V()), rise = at.y - body.lv; if (high(hold, rise)) return null; return { at, n: V(n[0], n[1], n[2]).applyQuaternion(obj.q), rise, e, hand: h, stand: h, along: k };
    },
    curve(obj, hold, l, body, opt) {
      const h = hold.trace(obj, l, body); if (!h) return null; const at = obj.world(h[0], h[1], h[2], V()), c = body.c, e = hold.dist === 'world' ? root(hold, at.x - c.x, at.y - c.y, at.z - c.z) : root(hold, h[0] - l.x, h[1] - l.y, h[2] - l.z);
      if (!(e < far(hold, opt, body, 1.5))) return null; const n = hold.in || [0, 0, 0]; return { at, n: V(n[0], n[1], n[2]).applyQuaternion(obj.q), rise: at.y - body.lv, e, hand: h, stand: h, along: 0 };
    },
    box(obj, hold, l, body, opt) {
      const b = hold.box || hold; if (hold.band && !(l.y > b.y0 - hold.band[0] && l.y < b.y1 + hold.band[1])) return null;
      const x = clamp(l.x, b.x0, b.x1), y = clamp(l.y, b.y0, b.y1), z = clamp(l.z, b.z0, b.z1), e = root(hold, x - l.x, y - l.y, z - l.z); if (hold.skin !== undefined && !(e > hold.skin)) return null; if (!(e < far(hold, opt, body, 1.3))) return null;
      const at = obj.world(x, y, z, V()); if (hold.awash !== undefined && !(at.y > body.lv - hold.awash)) return null; return { at, n: V(), rise: at.y - body.lv, e, hand: [x, y, z], stand: [x, b.y1, z], along: 0 };
    },
    wall(obj, hold, l, body) {
      const ex = Math.max(hold.x0 - l.x, l.x - hold.x1), ez = Math.max(hold.z0 - l.z, l.z - hold.z1), e = Math.max(ex, ez), r = hold.reach || [-.7, 1.3]; if (e > r[1] || e < r[0]) return null;
      const x = clamp(l.x, hold.x0, hold.x1), z = clamp(l.z, hold.z0, hold.z1), top = obj.pos.y + (typeof hold.y === 'function' ? hold.y(x) : hold.y || 0) + (hold.tall ? hold.tall() : 0); if (top < body.lv - (hold.sunk === undefined ? .2 : hold.sunk)) return null; // gone under
      const sx = l.x - hold.x1 > hold.x0 - l.x, sz = l.z - hold.z1 > hold.z0 - l.z, h = [ex > ez ? sx ? hold.x1 : hold.x0 : x, Math.min(body.lv + (hold.up === undefined ? .35 : hold.up), top) - obj.pos.y, ex > ez ? z : sz ? hold.z1 : hold.z0];
      return { at: obj.world(h[0], h[1], h[2], V()), n: (ex > ez ? V(sx ? -1 : 1, 0, 0) : V(0, 0, sz ? -1 : 1)).applyQuaternion(obj.q), rise: top - body.lv, e, hand: h, stand: h, along: ex > ez ? z : x };
    },
    bare() { return null; }
  };
  // The finder. sets: every thing with holds, in the map's order. Answers the nearest hold this body can take, or null.
  // opt.use: 'climb' (the default), 'hang' or 'brace': only holds for that. opt.kind: only holds of that kind. opt.reach: for holds that do not say their own.
  // opt.pick 'first': the first in the map's order that will do, which is what most maps did before this format. 'last': the nearest, and of two as near as each other the later.
  // opt.others(obj, hold): where anybody already on obj is, in obj's metres. The answer adds obj, hold and set to what the kind found.
  function find(sets, body, opt = {}) {
    const c = body.c, first = opt.pick === 'first', last = opt.pick === 'last', use = opt.use || 'climb'; let best = null, l = null, got = null;
    const one = (set, obj, hold) => { if ((hold.use || 'climb') !== use || opt.kind && hold.kind !== opt.kind || !can(body, hold, obj)) return false; l = l || obj.local(c, V()); if (hold.when && !hold.when(l, obj, body)) return false; const f = KIND[hold.kind](obj, hold, l, body, opt); if (!f) return false;
      f.obj = obj; f.hold = hold; f.set = set; if (first) { got = f; return true; } if (!best || (last ? !(Math.max(0, f.e) > Math.max(0, best.e)) : Math.max(0, f.e) < Math.max(0, best.e))) best = f; return false; };
    for (const set of sets) { const obj = set.obj; if (obj.gone || Math.abs(c.x - obj.pos.x) + Math.abs(c.z - obj.pos.z) > set.near || set.when && !set.when(obj, body)) continue; l = null;
      for (const hold of set.holds) if (one(set, obj, hold)) return got; if (set.more) { l = l || obj.local(c, V()); for (const hold of set.more(obj, l, body)) if (one(set, obj, hold)) return got; } }
    return best;
  }
  // The prompt rule, second half: one word, on the hold itself, a hand's breadth above it
  function prompt(found) { return found ? { key: 'act', label: 'Climb up', at: { x: found.at.x, y: found.at.y + .2, z: found.at.z } } : null; }
  // What is under a body with nothing on it to hold: the bare surface they lie on, or null. Whoever is on one stays low and slides
  function under(sets, c, slack = .6) {
    for (const set of sets) { const obj = set.obj; if (obj.gone || Math.abs(c.x - obj.pos.x) + Math.abs(c.z - obj.pos.z) > set.near) continue; let l = null;
      for (const hold of set.holds) { if (hold.kind !== 'bare') continue; l = l || obj.local(c, V()); const y = typeof hold.y === 'function' ? hold.y(l.x, l.z) : hold.y || 0; if (l.x >= hold.x0 && l.x <= hold.x1 && l.z >= hold.z0 && l.z <= hold.z1 && l.y >= y - .1 && l.y - y < slack) return { obj, hold, set, y }; } }
    return null;
  }
  // A map's declaration, checked once as it is made: a mistyped hold fails here, loudly, and not as a climb that never appears
  const NEED = { edge: ['a', 'b', 'in'], rim: ['x0', 'x1', 'z0', 'z1'], rail: ['a', 'b'], curve: ['trace'], box: ['x0', 'x1', 'y0', 'y1', 'z0', 'z1'], wall: ['x0', 'x1', 'z0', 'z1'], bare: ['x0', 'x1', 'z0', 'z1'] }, USE = ['climb', 'hang', 'brace'];
  function check(set) {
    if (!set.obj || !(set.near > 0) || !Array.isArray(set.holds)) throw new Error('holds: a set needs obj, near and holds');
    for (const h of set.holds) { const name = h.kind + (h.id ? ' ' + h.id : ''); if (!KIND[h.kind]) throw new Error('holds: unknown kind ' + h.kind); if (h.use && !USE.includes(h.use)) throw new Error('holds: ' + name + ' has unknown use ' + h.use);
      const o = (h.kind === 'rim' || h.kind === 'box') && h.box ? h.box : h; for (const k of NEED[h.kind]) if ((k.length === 2 ? o : h)[k] === undefined) throw new Error('holds: ' + name + ' needs ' + k);
      if (h.kind === 'edge' && h.a[0] !== h.b[0] && h.a[2] !== h.b[2]) throw new Error('holds: an edge runs along x or along z of its own thing' + (h.id ? ': ' + h.id : ''));
      if (h.grips && (h.kind !== 'edge' || !h.grips.every(g => g[0] <= g[1]))) throw new Error('holds: grips are stretches [lo, hi] along an edge: ' + name); }
    return set;
  }
  globalThis.Holds = { find, can, prompt, under, check, KIND, REACH, RISE };
})();
