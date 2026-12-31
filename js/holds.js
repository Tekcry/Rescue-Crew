// Not loaded by index.html yet: the game still uses its old finders. Proof it gives the same numbers: node test/holds.js. How to use it: handover/tools/HOLDS.md
// Holds: where a hand can take hold of something and a body can get up on to it. One format for every map, one finder, one prompt rule.
// Nothing here knows about a mission. A map declares its holds as data, in the metres of the thing they are on, so they move, roll and sink with it.
// Sim state only: no drawing, no Math.random. The same on every machine.
//
// A SET is one thing with holds on it:   { obj, near, holds: [...] }
//   obj   what the holds ride on. It needs local(worldPoint, out), world(x, y, z, out), q (its turn), pos, and may have gone (true: no longer there)
//   near  nobody further than this from obj.pos (|dx| + |dz|, metres) is looked at
//
// A HOLD is one of four kinds. Every number is in obj's own metres.
//   edge  { kind: 'edge', a: [x, y, z], b: [x, y, z], in: [x, 0, z], above, stand }
//         a line a hand goes over. a, b: its ends. in: level, pointing from the water on to the thing ("which side is up").
//         above: 'deck' (stand on it), 'slope' (crawl up it), 'wall' (nothing: hang only). stand: how far inboard of the hand line the body ends up
//         A curved surface gives trace(obj, along, hold) in place of the straight line: it answers { hand: [x, y, z], stand: [x, y, z], extra } or null where nothing holds
//   rim   { kind: 'rim', x0, x1, z0, z1, y, above }
//         the four edges of a flat or pitched top in one line. y: its height, a number or a function of x. For things that stay upright
//   rail  { kind: 'rail', a: [x, y, z], b: [x, y, z], in: [x, 0, z] }
//         a bar, a rung line or a pipe a hand closes round. Upright ones (a pipe, a ladder) are climbed hand over hand to b, the top
//   bare  { kind: 'bare', x0, x1, z0, z1, y }
//         a flat surface with nothing to hold. Never offered as a climb. Holds.under() finds it: whoever is on it stays low and slides
// Any hold may also have:
//   reach [in, out]   how far inside and outside the line a body may be, metres. edge and rim: default [-.6, 1.1]. rail: one number, default 1.5
//   rise  [low, high] how far the hold may be above the water at the body. Default [-.3, 1.5]. riseOver: true means it must be strictly above low
//   hands 2           needs both hands: not with somebody in tow.   grip: least strength left in the arms (0-1)
//   span  [lo, hi]    edge: where along it a body may come from.    apart: metres kept from anybody already on the thing (opt.others)
//   snaps [{ gt | ge, lt | le, to }]   edge: stretches along it nobody goes up through, and which end of each they are sent to
//   when  (local) => true|false       only for a body on this side of the thing
//   tags  { wet, moving }             for whatever plays the climb: wet steel, a hull that rolls
//   id, ref                           the map's own
//
// A BODY is who is asking: { c, lv, wet, on, busy, hooked, tow, grip }
//   c: where they are, world. lv: height of the water there. wet: 0-1 how far in the water. on: what they stand on, if anything
//   busy: already climbing. hooked: on the wire with somebody. tow: somebody in hand. grip: 0-1
(() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), REACH = [-.6, 1.1], RISE = [-.3, 1.5];
  // The prompt rule, first half: may this body take this hold at all? Out of the water, with free hands, and not already at something
  function can(body, hold) {
    if (body.on || body.busy || body.wet < .25 || body.hooked) return false; if (hold.kind === 'bare') return false;
    if (hold.hands === 2 && body.tow) return false; if (hold.grip !== undefined && !(body.grip > hold.grip)) return false; return true;
  }
  const high = (hold, rise) => { const r = hold.rise || RISE; return rise > r[1] || (hold.riseOver ? rise <= r[0] : rise < r[0]); };
  // Each answers null, or { at (world), n (world, on to the thing), rise, e (how far outside the line), hand, stand, along, extra }
  const KIND = {
    edge(obj, hold, l, body, opt) {
      if (hold.when && !hold.when(l)) return null; const a = hold.a, b = hold.b, axis = a[0] === b[0] ? 'z' : 'x', i = axis === 'z' ? 2 : 0, lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]), here = l[axis];
      if (hold.span && (here < hold.span[0] || here > hold.span[1])) return null; let u = clamp(here, lo, hi);
      if (hold.apart && opt.others) for (const p of opt.others(obj, hold)) if (Math.abs(p[axis] - u) < hold.apart) u = clamp(p[axis] + (here >= p[axis] ? hold.apart : -hold.apart), lo, hi); // up beside anybody already there, never through them
      if (hold.snaps) for (const s of hold.snaps) if ((s.gt !== undefined ? u > s.gt : u >= s.ge) && (s.lt !== undefined ? u < s.lt : u <= s.le)) { u = s.to; break; }
      const n = hold.in, st = hold.stand || 0, t = hold.trace ? hold.trace(obj, u, hold) : axis === 'z' ? { hand: [a[0], a[1], u], stand: [a[0] + n[0] * st, a[1], u + n[2] * st] } : { hand: [u, a[1], a[2]], stand: [u + n[0] * st, a[1], a[2] + n[2] * st] }; if (!t) return null;
      const h = t.hand, e = (l.x - h[0]) * -n[0] + (l.z - h[2]) * -n[2], r = hold.reach || REACH; if (e > r[1] || e < r[0]) return null;
      const at = obj.world(h[0], h[1], h[2], V()), rise = at.y - body.lv; if (high(hold, rise)) return null;
      return { at, n: V(n[0], n[1], n[2]).applyQuaternion(obj.q), rise, e, hand: h, stand: t.stand, along: u, extra: t.extra };
    },
    rim(obj, hold, l, body) {
      const ex = Math.max(hold.x0 - l.x, l.x - hold.x1), ez = Math.max(hold.z0 - l.z, l.z - hold.z1), e = Math.max(ex, ez), r = hold.reach || REACH; if (e > r[1] || e < r[0]) return null;
      const x = clamp(l.x, hold.x0, hold.x1), z = clamp(l.z, hold.z0, hold.z1), y = typeof hold.y === 'function' ? hold.y(x) : hold.y || 0, rise = obj.pos.y + y - body.lv; if (high(hold, rise)) return null;
      const n = ex > ez ? V(l.x - hold.x1 > hold.x0 - l.x ? -1 : 1, 0, 0) : V(0, 0, l.z - hold.z1 > hold.z0 - l.z ? -1 : 1), st = hold.stand === undefined ? .8 : hold.stand, top = hold.top || 0;
      return { at: obj.world(x, top, z, V()), n: V(n.x, 0, n.z).applyQuaternion(obj.q), rise, e, hand: [x, top, z], stand: [x + n.x * st, y, z + n.z * st], along: ex > ez ? z : x };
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
    bare() { return null; }
  };
  // The finder. sets: every thing with holds, in the map's order. Answers the nearest hold this body can take, or null.
  // opt.pick 'first': the first in the map's order that will do, which is what the maps did before this format. opt.kind: only holds of that kind.
  // opt.others(obj, hold): where anybody already on obj is, in obj's metres. The answer adds obj, hold and set to what the kind found.
  function find(sets, body, opt = {}) {
    const c = body.c, first = opt.pick === 'first'; let best = null;
    for (const set of sets) { const obj = set.obj; if (obj.gone || Math.abs(c.x - obj.pos.x) + Math.abs(c.z - obj.pos.z) > set.near) continue; let l = null;
      for (const hold of set.holds) { if (opt.kind && hold.kind !== opt.kind || !can(body, hold)) continue; l = l || obj.local(c, V()); const f = KIND[hold.kind](obj, hold, l, body, opt); if (!f) continue;
        f.obj = obj; f.hold = hold; f.set = set; if (first) return f; if (!best || Math.max(0, f.e) < Math.max(0, best.e)) best = f; } }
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
  function check(set) {
    if (!set.obj || !(set.near > 0) || !Array.isArray(set.holds)) throw new Error('holds: a set needs obj, near and holds');
    for (const h of set.holds) { if (!KIND[h.kind]) throw new Error('holds: unknown kind ' + h.kind); const need = { edge: ['a', 'b', 'in'], rim: ['x0', 'x1', 'z0', 'z1'], rail: ['a', 'b'], bare: ['x0', 'x1', 'z0', 'z1'] }[h.kind]; for (const k of need) if (h[k] === undefined) throw new Error('holds: ' + h.kind + (h.id ? ' ' + h.id : '') + ' needs ' + k);
      if (h.kind === 'edge' && h.a[0] !== h.b[0] && h.a[2] !== h.b[2]) throw new Error('holds: an edge runs along x or along z of its own thing' + (h.id ? ': ' + h.id : '')); }
    return set;
  }
  globalThis.Holds = { find, can, prompt, under, check, KIND, REACH, RISE };
})();
