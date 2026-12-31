# Holds: where a person can grab, climb and stand

One data format for every map. A map says where its holds are; one finder answers "what can this person take hold of here" and one rule makes the prompt.

- `js/holds.js` - the format and the finder (`Holds`). Knows no mission.
- `js/storm/holdmap.js` - the sea maps declared in it (`Rescue.HoldMap`): trawler hull (as on main, and as the owner ruled), keel bar, flood roofs and drainpipes, roof / rock / hill at the waterline, RIB side, rig wreckage, deck rails, deckhouse rails, walls and containers.
- `node test/holds.js` - proof (about 6 min; `node test/holds.js hull town boat hang rig deck map` runs parts): the same answers to the last bit as the game's own `Sim.bilge`, `eaves`, `gunwale`, `ledgeOf`, `flotsam`, `handhold`, `graspable`.

STATE: the game does not load either file yet. It still uses its old finders. The switch-over is in `feedback/status/climb-holds.md`.

## Add holds to a new map (a few lines)

Holds are written in the metres of the thing they are on, so they move, roll and sink with it. One set per thing:

```js
const jetty = Holds.check({ obj: deck, near: 30, holds: [
  { kind: 'edge', a: [4, 0, -10], b: [4, 0, 10], in: [-1, 0, 0], above: 'deck', stand: .8,     // quay edge: hands over it, stand 0.8 m inboard
    grips: [[-10, -2], [3, 10]], slack: 1 },                                                   //   ...but only where there is a coping to close a hand on; -2 to 3 is smooth
  { kind: 'rail', a: [-4, -6, 3], b: [-4, 0, 3], in: [1, 0, 0], rise: [-.3, 6], hands: 2 },    // ladder: climbed hand over hand to b, its top
  { kind: 'rim',  x0: -2, x1: 2, z0: -3, z1: 3, y: 1.2, above: 'deck' },                       // all four edges of a box top
  { kind: 'wall', use: 'hang', x0: -4, x1: 4, z0: -10, z1: 10, y: 0 },                         // an arm round it at the waterline
  { kind: 'edge', smooth: true, a: [-4, 0, -10], b: [-4, 0, 10], in: [1, 0, 0] },              // sheet piling: there, and nothing to hold
  { kind: 'bare', x0: -4, x1: 4, z0: -10, z1: 10, y: 0 } ] });                                 // slipway: whoever lies on it slides
const found = Holds.find([jetty, ...], body);                    // nearest climb this person can take, or null
const ask = Holds.prompt(found);                                 // { key: 'act', label: 'Climb up', at } or null
const grab = Holds.find([jetty, ...], body, { use: 'hang' });    // nearest thing to hang on to in the water
```

- `obj` needs `pos`, `q`, `local(worldPoint, out)`, `world(x, y, z, out)`; `gone: true` switches it off. Every `Ship`, `Roof`, `Keel`, `Rib` and wreckage `Part` already has these.
- `near`: nobody further than this from `obj.pos` (|dx| + |dz|) is looked at. `when(obj, body)`: only while true. `more(obj, local, body)`: holds that come and go (loose cargo).
- `body` is `{ c, lv, wet, on, busy, hooked, tow, grip, down }`. At sea: `Rescue.HoldMap.body(sim)`.
- `Holds.check` throws on a mistyped hold when the map is made.

## Holdable against smooth (owner, 31 Dec: a climb only where a hand can close on something)

- A hold is declared only where a hand closes on something: a keel, a rail, an edge, a pipe.
- `grips: [[lo, hi], ...]` on an edge: the stretches with something to hold. The rest of the edge is smooth and gives no prompt. `slack`: a body within this of a grip's end is sent to that end.
- `smooth: true` on any hold: the surface is there and nothing on it can be held. Never offered. Use it so a map says "smooth" on purpose and not by leaving a gap.
- `bare`: a flat top with nothing to hold; `Holds.under(sets, point)` finds whoever lies on it.
- The trawler: `HoldMap.keel2(v)` is one edge with one grip (the low-side bilge keel, 3.6 m aft to 4.7 m forward of the middle, slack 1.1), the high side declared smooth. `HoldMap.bilge2(sim)` matches `bilge()` on branch climb-fix to the last bit.

## Kinds

| kind | what | needs |
|---|---|---|
| `edge` | a line a hand goes over | `a`, `b` (ends), `in` (level, from the water on to the thing). Curved surface: `trace(obj, along, hold)` in place of the straight line |
| `rim` | the four edges of a flat or pitched top | `x0 x1 z0 z1` (or `box`), `y` (number or function of x). `riseAt: true` for things that tilt |
| `rail` | bar, ladder, pipe, chain | `a`, `b`. Upright (same x and z): taken as high as arms go, climbed to `b` |
| `curve` | a rail that is not straight | `trace(obj, local, body)` answering `[x, y, z]` or null |
| `box` | anything with edges: nearest point on it | `x0 x1 y0 y1 z0 z1` (or `box`, read each time: containers slide) |
| `wall` | the sides of something standing in the water, held at the waterline | `x0 x1 z0 z1`, `y`, `tall` |
| `bare` | flat surface with nothing to hold | `x0 x1 z0 z1`, `y` |

`use`: `'climb'` (default: out of the water on to it), `'hang'` (hold on in the water), `'brace'` (a hand on it while stood on the thing). `Holds.find` looks at one use at a time (`opt.use`).

Optional on any hold: `reach` (edge, rim: `[in, out]`, default -0.6 to 1.1 m; `{ level: m }` = level distance in the world from body to hand; rail, curve, box: one number), `rise` (`[low, high]` above the water, default -0.3 to 1.5; `riseOver: true` = strictly above low), `hands: 2` (not with somebody in tow), `grip` (least arm strength), `span`, `apart` and `clear` (kept clear of people already on it, via `opt.others`), `snaps`, `when(local, obj, body)`, `above` (`'deck'`, `'slope'`, `'wall'`), `stand`, `tags` (`wet`, `moving`), `id`, `ref`. Full list: the header of `js/holds.js`.

`Holds.find(sets, body, opt)`: nearest by default (edges with a `level` reach compare that distance, so the nearest wins across several things). `pick: 'first'` takes the first in the map's order (what most old code did), `pick: 'last'` the nearest with ties to the later, `kind:` one kind only, `reach:` for holds that do not give their own.

## What a climb gets from a hold

`found` = `{ obj, hold, at, n, rise, e, hand, stand, along, extra }`.

- `hand`: where the hands go, in the thing's metres. `at`: the same in the world.
- `stand`: where the body ends up, in the thing's metres.
- `n`: world direction on to the thing (face this way). `rise`: hold above the water. `e`: how far off the body is.
- `hold.above`, `hold.tags`: which climb to play (stand, crawl a wet slope, hang only).
- `extra`: whatever a `trace` adds (the hull gives `crawl`, which `hullPull` uses).
- Pin limbs in `obj`'s frame (`obj.world(...)` every step), as `hullPull` does, so they stay on a hull that rolls.

Technique for each climb: `feedback/research/WATER-AND-DECK-TECHNIQUE.md` section 6 (upturned hull: hand holds are keel, chine, fittings, rub rail; ladders: three points of contact). A new climb animation still needs its technique card (`feedback/ACCEPTANCE-GATE.md`).

## Limits

- The format finds the hold and makes the prompt. The climb animation is still per kind: `hullPull` (hull), the spring pull in `town.js` and `rig.js` (roof edge, wreckage, RIB), hand over hand (pipe).
- An `edge` runs along the thing's own x or z. A slanted edge needs a `trace`, a `rail` or a `curve`.
- `rim` (without `riseAt`), `wall` and upright `rail` take height from `obj.pos.y`: for things that stay upright.
- Not declared in it: space rails, Dead Air, fire. Helicopter door and skid stay with the seat tables.
- Nearest and first-in-order differ at about 35 of 42,000 flood places and at none on the trawlers (test output), so switching the flood to nearest changes play slightly.
- Seen while matching the old code, left as it is: on an off-centre piece of rig wreckage the old finder takes "which way is on to it" from the body's side of the piece's middle, not from the nearer edge (`face: 'middle'` keeps that).
- Nothing here was tried in a browser, on a tablet, with a controller or online.
