# Holds: where a person can grab, climb and stand

One data format for every map. A map says where its holds are; one finder answers "what can this person climb here" and one rule makes the prompt.

- `js/holds.js` - the format and the finder (`Holds`). Knows no mission.
- `js/storm/holdmap.js` - the sea maps declared in it (`Rescue.HoldMap`): upturned trawler hull, flood roof edges and drainpipes.
- `node test/holds.js` - proof (80 s): same numbers to the last bit as `Sim.bilge()` and the town half of `Sim.eaves()`, plus a made-up jetty using the straight kinds.

STATE: the game does not load either file yet. It still uses its old finders. The switch-over is in `feedback/status/climb-holds.md`.

## Add holds to a new map (a few lines)

Holds are written in the metres of the thing they are on, so they move, roll and sink with it. One set per thing:

```js
const jetty = Holds.check({ obj: deck, near: 30, holds: [
  { kind: 'edge', a: [4, 0, -10], b: [4, 0, 10], in: [-1, 0, 0], above: 'deck', stand: .8 },   // quay edge: hands over it, stand 0.8 m inboard
  { kind: 'rail', a: [-4, -6, 3], b: [-4, 0, 3], in: [1, 0, 0], rise: [-.3, 6], hands: 2 },    // ladder: climbed hand over hand to b, its top
  { kind: 'rim',  x0: -2, x1: 2, z0: -3, z1: 3, y: 1.2, above: 'deck' },                       // all four edges of a box top
  { kind: 'bare', x0: -4, x1: 4, z0: -10, z1: 10, y: 0 } ] });                                 // slipway: nothing to hold, never offered
const found = Holds.find([jetty, ...], body);        // nearest hold this person can take, or null
const ask = Holds.prompt(found);                     // { key: 'act', label: 'Climb up', at } or null
```

- `obj` needs `pos`, `q`, `local(worldPoint, out)`, `world(x, y, z, out)`; `gone: true` switches it off. Every `Ship`, `Roof` and `Keel` already has these.
- `near`: nobody further than this from `obj.pos` (|dx| + |dz|) is looked at.
- `body` is `{ c, lv, wet, on, busy, hooked, tow, grip }`. At sea: `Rescue.HoldMap.body(sim)`.
- `Holds.check` throws on a mistyped hold when the map is made.

## Kinds

| kind | what | needs |
|---|---|---|
| `edge` | a line a hand goes over | `a`, `b` (ends), `in` (level, from the water on to the thing). Curved surface: a `trace(obj, along, hold)` function in place of the straight line |
| `rim` | the four edges of a flat or pitched top | `x0 x1 z0 z1`, `y` (number or function of x) |
| `rail` | bar, ladder, pipe, chain | `a`, `b`. Upright (same x and z): taken as high as arms go, climbed to `b` |
| `bare` | flat surface with nothing to hold | `x0 x1 z0 z1`, `y`. Found only by `Holds.under(sets, point)` |

Optional on any hold: `reach` (edge, rim: `[in, out]`, default -0.6 to 1.1 m; rail: one number, 1.5), `rise` (`[low, high]` above the water, default -0.3 to 1.5; `riseOver: true` = strictly above low), `hands: 2` (not with somebody in tow), `grip` (least arm strength), `span`, `apart` (kept clear of people already on it, via `opt.others`), `snaps` (stretches nobody goes up through), `when(local)`, `above` (`'deck'`, `'slope'`, `'wall'`), `stand`, `tags` (`wet`, `moving`), `id`, `ref`.

`Holds.find(sets, body, opt)`: nearest by default. `pick: 'first'` takes the first in the map's order (what the old code did), `kind:` limits to one kind.

## What a climb gets from a hold

`found` = `{ obj, hold, at, n, rise, e, hand, stand, along, extra }`.

- `hand`: where the hands go, in the thing's metres. `at`: the same in the world.
- `stand`: where the body ends up, in the thing's metres.
- `n`: world direction on to the thing (face this way). `rise`: hold above the water. `e`: how far outside the line the body is.
- `hold.above`, `hold.tags`: which climb to play (stand, crawl a wet slope, hang only).
- `extra`: whatever a `trace` adds (the hull gives `crawl`, which `hullPull` uses).
- Pin limbs in `obj`'s frame (`obj.world(...)` every step), as `hullPull` does, so they stay on a hull that rolls.

Technique for each climb: `feedback/research/WATER-AND-DECK-TECHNIQUE.md` section 6 (upturned hull: climb on at the lowest point; ladders: three points of contact). A new climb animation still needs its technique card (`feedback/ACCEPTANCE-GATE.md`).

## Limits

- The format finds the hold and makes the prompt. The climb animation is still per kind: `hullPull` (hull), the spring pull in `town.js` (roof edge), hand over hand (pipe).
- An `edge` runs along the thing's own x or z. A slanted edge needs a `trace` or a `rail`.
- `rim` and upright `rail` take height from `obj.pos.y`: for things that stay upright.
- Not yet declared in it: rig wreckage (`Sim.ledgeOf`), RIB side (`Sim.gunwale`), deck rails and containers (`Sim.graspable`), space rails, fire. Helicopter door and skid stay with the seat tables.
- Nearest and first-in-order differ at about 35 of 42,000 flood places and at none on the trawlers (test output), so switching the flood to nearest changes play slightly.
- Nothing here was tried in a browser, on a tablet, with a controller or online.
