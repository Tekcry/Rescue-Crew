# Solid things: one declaration, three uses

`js/solid.js` lets a solid thing be written ONCE, as a list of named parts in its own metres. From that one list come:

1. collision: which way out, and how far, for a ball inside it (`Solid.out`);
2. the height to stand at (`Solid.floor`);
3. the clipping tool's part list (`Solid.clip`), so a new thing does not have to be typed into `handover/tools/clipping.js` by hand;
4. the lines of the debug view (`Solid.wires`, drawn by `js/solidview.js`).

State, 31 Dec 2026: FIRST SLICE. Proven on one thing only, the flood town's buildings (`class Roof`, `js/storm/town.js`). **No rescue calls it yet**: the game's collision is still its own code, so nothing in play has changed and lockstep cannot be affected. `js/solid.js` is not in `index.html`; it is fetched only by the debug view, tests and tools.

## See it

Add `?solids=1` to the game's address and start the Flood rescue. Every solid part is drawn as lines over the picture:

- green: can be stood on;
- red: stops a person, cannot be stood on (walls, posts, tree trunks);
- blue: stops the helicopter and the wire only (power lines, tree crowns, the church spire).

The lines are drawn through everything (so a roof plane under its tiles can be seen); things behind a building show through it. Pictures: `handover/pictures/solid/solid-w2.png`, `solid-church.png`, `solid-flats.png`; retake with `node handover/tools/solid-pic.js` (needs the tool kit's `boot.js`; it also checks that only `?solids=1` fetches the two files). Not tried on a phone or tablet.

What the view already shows about the town (differences between drawn and solid, none changed here): tiles overhang the solid roof by 0.35 m at eaves and gables and sit about 0.1 m above it; drawn walls are 0.25 m inside the solid walls; a chimney's cap and pot stand up to 0.41 m above its solid top; the flat-roof kerb (0.2 m) is drawn only.

## Declare a thing

```js
// a house: walls from the eaves down, a ridged roof, a chimney on it. y = 0 is the eaves.
const house = Solid.building('w2', { hw: 4.6, half: 6.5, deep: 3.7, pitch: .42,
  on: [Solid.box('chimney', 1.15, 2.05, 0, 2.9, -3.45, -2.55)] });

// anything else: a free list of parts
const shed = Solid.thing('shed', [
  Solid.box('walls', -2, 2, -3, -.02, -3, 3, { stand: false }),
  Solid.deck('roof', 2, 3),                                   // flat top at y = 0; { pitch: .4 } for a ridge along Z
  Solid.box('tank', -1, 1, 0, 1.2, -1, 1),
  Solid.box('aerial', -.1, .1, 1.2, 6, -.1, .1, { blocks: 'air' }),
  Solid.cyl('flue', 1.5, 2, .2, 0, 1.5, { stand: false }) ]);
```

Parts:

- `Solid.box(name, x0, x1, y0, y1, z0, z1, flags)`
- `Solid.deck(name, hw, half, { pitch, sink })` - the top people walk on, flat or ridged along Z; pushes up only; one per thing. `sink`: how far under it a ball is still brought back up.
- `Solid.cyl(name, x, z, r, y0, y1, flags)` - a standing round post or tank.
- `Solid.building(name, { hw, half, deep, pitch, bare, on: [parts] })` - walls + roof + what stands on it, as the town makes its buildings. `bare`: no roof to stand on (a pole, a tree, the water tower).
- `Solid.fromDeck(roof)` - the declaration of a live `Roof` from the game, read from the fields its own collision uses.

Flags (defaults in brackets): `blocks` 'all' | 'air' | false ['all'] - 'air' stops the helicopter and wire only; `stand` [true] - its top can be stood on; `under` [false] - a ball below may be pushed out downwards (a thin slab, or a box that starts above the deck); `clip` [true] - goes in the clipping list; `hold` [false] - hands can take it (kept for the climb and hand-hold format; nothing reads it yet).

## Use it

```js
const n = new THREE.Vector3();                         // any object with set(x, y, z)
const d = Solid.out(house, p, r, n);                   // p in the thing's own metres; 0 = clear, else move p by d along n
const d2 = Solid.out(house, p, r, n, { air: true });   // the ball is the helicopter or the wire: 'air' parts count too
const y = Solid.floor(house, x, yNow, z);              // -99 = nothing to stand on here
const { tall, span } = Solid.reach(house);             // highest point; reach across the ground from the middle
const parts = Solid.clip(house, { pos, q });           // clipping tool parts, placed in the world: push into set.parts
const lines = Solid.wires(house, { pos, q });          // [{ name, is: 'stand' | 'blocks' | 'air' | 'none', seg: [x,y,z, x,y,z, ...] }]
Solid.boxOut(box, p, r, n, under);                     // the one box sum on its own
```

`{ caved: metres }` as the last argument of `out`, `floor` and `wires` gives a roof that has caved in (what `Roof.cavedIn` is).

Rules copied from `Roof`: boxes are tried in the order declared and the FIRST one hit answers; then round parts; then the deck. A top is stood on only if it is no more than 0.9 m above the feet.

## Proof

`node test/solid.js` (about 65 s, no browser). For all 54 decks of the flood town (21 named things: buildings, the bus, the canopy, the water tower and the bridge; 17 more houses; 6 poles with wires; 10 trees) it sweeps a grid over each thing and its margin, fine across every face, with ball sizes 0.05, 0.2 and 0.35 m, and requires the SAME NUMBERS (`===`) as the game:

- 58,077,465 ball tests against `Roof.out`: distance and direction, 0 differ;
- every point against `Roof.floor`: 0 differ; `tall` and `span` equal;
- caved-in roofs (1.4 m, four buildings): 0 differ;
- house `w2` declared by hand (the example above, with the sums written as the town writes them): 0 differ;
- clipping parts finite, the chimney part on the game's chimney, the two roof slabs on the slopes.

Unchanged by this slice (run on the branch): `node test/same.js flood storm 90`, `node test/smoke.js`.

## Limits - read before relying on it

- No rescue calls it. Moving a thing on to it is a separate change, each with its own lockstep proof (`test/same.js` for its rescue, both crew shapes) even when the numbers are equal.
- Exact equality depends on the same sums in the same order. Write a size the way the game computes it if the last digit matters: the town's chimney is `1.6 - .45`, which is 1.1500000000000001, not 1.15. `test/solid.js` uses the sums; the literals in the example above are for reading.
- `{ air: true }` is NOT proven: the helicopter does not use `Roof.out`; it has its own routines (`js/storm/ships.js:689`, `js/storm/harm.js:62`, where a pitched roof is a wedge with gable walls). The helicopter against a declaration is future work.
- `Solid.cyl` is tested only on a made-up post; nothing in the game is round in its collision today. In the clipping list it is the box round it (an upper bound).
- A deck has no thickness; the clipping list gives it 0.1 m under the top. A caved-in roof is not in the clipping list.
- One deck per thing, centred, flat or ridged along Z. No hull section, no slope along Z, no rails, no climb edges (those belong to the climb and hand-hold format, `js/holds.js`).
- The view knows only the flood town. It draws the declaration made by `Solid.fromDeck`, which the test proves equal to the game's collision - so today it shows the game's real collision.

## Order to move other things on to it

Easiest and safest first; each is one release with its own proof:

1. Flood town `Roof.out` / `Roof.floor` call `Solid.out` / `Solid.floor` (numbers already proven equal; `town.js` only).
2. Rig decks (`js/storm/rig.js` `Mod`, rows `:37`): drawing already reads the same boxes; add `fromMod`, same sweep test.
3. Tanker and trawler deck boxes (`Ship.out`, `js/storm/ships.js`): cargo boxes move, so the declaration needs a moving-part list.
4. Fire: the truck's 9 `SOLIDS` boxes (`js/fire/sim.js:40`), which the clipping tool today rebuilds from the DRAWN meshes; then the building (`tower.js`).
5. Helicopter: one shape in place of `AIRFRAME`, the hit routine's literals, `BELLY`, `SKIDS`, the balls in `ships.js` and `harm.js`. Needs the air side proven first.
6. Trawler hull last: needs a hull-section part (`HULL` sums, `ships.js:145-160`), and changes most.

Do 2 to 4 only after the branches editing `ships.js`, `rig.js` and `tower.js` have landed. `Solid.boxOut` is the shared sum for the five near-copies of the box routine (Ship, Roof, Mod, Tower, Lift) the speed-up audit lists; replacing them is not in this slice.
