# Falls, the limp body and drowning (falls-rc1)

Branch `cloud/falls`, main v0.5.76 merged in. Nothing here was tried on an iPad, a controller or online.

## Built

1. **Falls.** What hits, stops: a part loses the speed it had into the solid there and then. Bodies crumple, slide down pitched roofs and off the edge, and come to rest lying down. They are then held as they lie, in the frame of the deck, until something moves them.
2. **Falling awake.** Arms and legs work at it, then feet and hands reach for the landing. Falling dead, nothing moves.
3. **Limp body.** Limbs are solid to trunk, head and each other. Elbows and knees bend one way; neck and hips have limits. Used for dead, knocked down, out cold, dragged, on the hook and in the water.
4. **Dead on the hook.** They stay on it, arms down, and swing. Laid down or in the water with the wire slack for 1.2 s, they come off it.
5. **Dead in the water.** They float face down and go with the waves.
6. **Drowning.** No gauge. At the surface: upright, arms pressing down, mouth in and out, gasps. Under: hands reach up, bubbles. Then limp, then the body floats up face down.
   - Worn-out rescuer: 15 s in all, as before (7 s at the surface, 5 s under, 3 s limp).
   - Cold casualty: 9 s at the surface, 5 s under, then limp.
   - Head held under for any reason: bubbles from 6 s, out cold at 14 s, dead at 30 s, always. Let go before 14 s, they come up coughing and weaker.

## Before and after

| | main | now |
|---|---|---|
| Boots into the deck, 7 m fall | 15 cm | 0 cm |
| Boots into the deck, 14 m fall | 19 to 22 cm | 0 cm |
| Dead body at rest on a deck | never | 1.2 to 2 s |
| Bodies that gain over 2.8 m/s from nowhere, 120 dropped | 13, worst 6.7 m/s | 0 |
| Left kneeling after a feet-first fall, 24 dropped | not measured | 1 |
| Cold casualty who goes under | vanishes at 3.5 m down | body floats up |
| Rescuer held under water | no harm | dead at 30 s |

## Strips and clips

Each scene has a `.png` strip, a `.mp4` clip and a `.txt` of numbers here. Overlaps are from the kit's meter, which uses the drawn shapes.

STRIPS

## Tests

TESTS

No existing test line was changed. `test/all.sh` has two new lines, for `ragdoll.js` and `drown.js`. The task named a dead-on-hook test; main has none, so `node test/ragdoll.js hook` covers it.

## Known faults

- About 1 body in 24 stays hunched on its knees after a feet-first fall.
- Hurt and dead speeds are main's own (hurt from 8.6 m/s, dead from 10.6 m/s in `comeDown`), because `test/fall.js` fixes them. On a steel deck that is hurt at 6 to 8 m and dead at 10 m. The research puts serious injury at 3 m.
- Dragging a casualty: the rescuer's body still passes into the casualty. Only the casualty's own limbs are solid to each other.
- A dead body is let go of the hook when somebody else takes the hook or the basket goes on.
- No roof in the flood town stands over dry ground, so the roof-to-ground scene is the tanker's deckhouse roof to its deck, 8 m.
- A cold casualty stays within reach about 5 s longer under water than on main.
- A rescuer who works under water on one breath can now drown. That follows the "always drown if held" rule; the 14 s is a design number.
- Drowning sounds are existing recordings slowed and muffled, and were not listened to.
- The fire station keeps its old bodies.

## Changed

New: `test/ragdoll.js`, `test/drown.js`, `handover/tools/kit/scenes/_falls.js` and the nine scenes. `sim.js` and `ships.js` are not edited.

In `js/storm/limp.js` everything is appended below the old code. It wraps these existing functions:

| Function | Change |
|---|---|
| `Rescue.joints` | one-way limits for limp bodies at sea, no tone |
| `Doll.prototype.pose` | falling awake; no waving while drowning |
| `Sim.prototype.step` | puts the wraps in on the first step |
| `Sim.prototype.fell` | the once-a-step work for every body |
| `Sim.prototype.die`, `slay` | killed on the hook, they stay on it |
| `hitShip`, `hitHull`, `hitCrate` | contact rule and cloth friction |
| `footing` | how far to the landing |
| `wireSolid` | leaves out the body hanging on the hook |

It also slows `reel` over the last metres when a body is wound in.

In `js/main.js`: `event()` has one new branch (`gasp`, `choke`, `gulp`), and the grip tag is hidden while drowning. In `js/sounds.js`: two new cues, `choke` and `gulp`.
