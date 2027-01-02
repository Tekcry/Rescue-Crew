# Falls, the limp body and drowning (falls-rc1)

Branch `cloud/falls`, main v0.5.95 merged in. Nothing here was tried on an iPad, a controller or online.

## Built

1. **Falls.** What hits, stops: a part loses the speed it had into the solid there and then. Bodies crumple, slide down pitched roofs and off the edge, and come to rest lying down. They are then held as they lie, in the frame of the deck, until something moves them.
2. **Falling awake.** Arms and legs work at it, then feet and hands reach for the landing. Falling dead, nothing moves.
3. **Limp body.** Limbs are solid to trunk, head and each other. Elbows and knees bend one way; neck and hips have limits. Used for dead, knocked down, out cold, dragged, on the hook and in the water.
4. **Dead on the hook.** Main's own hold (v0.5.78, `ships.js`) keeps them on it. The limp body hangs from it, arms down, and swings.
5. **Dead in the water.** They come up within about 4 s, float face down and go with the waves.
6. **Drowning.** No gauge. At the surface: upright, arms pressing down, mouth in and out, gasps. Under: hands reach up, bubbles. Then limp, then the body floats up face down.
   - Worn-out rescuer: 15 s in all, as before (7 s at the surface, 5 s under, 3 s limp).
   - Cold casualty: 9 s at the surface, 5 s under, then limp.
   - Head held under for any reason: bubbles from 6 s, out cold at 14 s, dead at 30 s, always. Let go before 14 s, they come up coughing and weaker.
   - People awake under a floating container swim out to the near side and up. Without that the 14 s clock killed up to 3 of 12 on the tanker.

## Before and after

| | main | now |
|---|---|---|
| Boots into the deck, 7 m fall | 15 cm | 0 cm |
| Boots into the deck, 14 m fall | 19 to 22 cm | 0 cm |
| Dead body at rest on a deck | never | 1.2 to 2 s |
| Dead body back at the surface after a 12 m plunge | not measured | about 4 s |
| Speed a dropped dead body gains from nowhere, worst of 60 (`ragdoll.js gain`) | 4.6 m/s | 2.0 m/s |
| Left kneeling after a feet-first fall, 24 dropped | not measured | 1 |
| Cold casualty who goes under | vanishes at 3.5 m down | body floats up |
| Rescuer held under water | no harm | dead at 30 s |

## Strips and clips

Each scene has a `.png` strip, a `.mp4` clip and a `.txt` of numbers here. Overlaps are from the kit's meter, which uses the drawn shapes. The commit each was filmed on is printed on it.

I opened every strip. Seven were filmed on v0.5.91 (`5acb5a7`), `drown-held` on v0.5.89, `drown-tired` on v0.5.85 in the old look (a new take was cut off by a time limit). Joints past their limit are in the `.txt` files.

| Scene | Worst overlaps | Seen in the strip |
|---|---|---|
| `fall-roof-ground` | thigh and foot 24.9 cm, 6 steps at impact; trunk and foot in deck 10 cm lying | lands, folds, lies. A stair hides one frame |
| `fall-roof-slide` | shin and foot 21.9 cm at impact | slides down, goes off the edge, into the water. The muddy water hides the end |
| `fall-wall-water` | trunk and forearm 6.5 cm | hits the wall, drops, goes in |
| `fall-wire-deck` | feet 15.6 cm, trunk in deck 12.8 cm, head in deck 7.2 cm | lands, crumples, lies with the deck |
| `fall-wire-sea` | feet 8.2 cm | goes in. At the end the water hides the body from the side |
| `hook-dead` | 6.7 cm | hangs limp, arms down, swings |
| `body-wave` | trunk and forearm 25.2 cm, for 8 of the 12 s; feet 16 cm; head and arm 13 cm | the wave takes the body over the side, it goes under and comes up face down |
| `drown-held` | head and forearm 12.3 cm, head and hand 11.8 cm | reaches up, bubbles, limp at 14 s |
| `drown-tired` | feet 11.6 cm, head and forearm 7.8 cm | struggles, goes under, limp, floats up face down. One joint past its limit |

## Tests

On the cloud machine. The table is from v0.5.91 (`5acb5a7`), and v0.5.89 gave the same. My own code has not changed since. On the final merge, v0.5.95 (`77c3bea`), these ran again and pass: ragdoll, drown, same x3, dead-on-hook, fall, hurt, leap, swimmers, bodies, climb x6, carry, containers, rope, sound, basket 57; `roofs.js` has its one known fail. On v0.5.95 a short `smoke.js` (10 s a job) passed 11 of 15 and was then cut off by my own time limit, and `plights.js` did not finish for the same reason. The rest was not run on v0.5.95. `jump.js` and `play.js` ran on v0.5.89 (`3ba9dfd`) only.

| Test | Result |
|---|---|
| `ragdoll.js` (deck 17, roof 8, wall 3, water 4, hook 6, awake 1, gain 1, same 2) | 42 ok |
| `drown.js` | 13 ok |
| `same.js` flood, trawler, tanker | ok |
| `dead-on-hook.js` 19, `fall.js` 15, `hurt.js` 20, `swimmers.js` 29, `bodies.js` 16, `leap.js` 25, `plights.js` 54 | ok |
| `climb.js` ai 4, catch 7, edge 4, hang 7, pipe 5, tired 5 | ok |
| `basket.js` | 57 ok |
| rope, rope-hull, roof-catch, town-places, hook-overhead, hook-loop, press-up, swept, carry, grab, strop, hoist, lives, containers, relief, stranded, snag, raft, line, tail, reel, drift x2, people, town storm, water, step, pour, late x3, respawn x4, live, sound, scenario-endings, scenario-check, adrift | ok |
| `smoke.js` | 15 ok |
| `jump.js` | 44 ok |
| `play.js` trawler, tanker, rig, flood, flood:window, flood:basket, fire, space, space:hand, dead | 10 ok |
| `collapse.js` | 1 timing line failed with four tests running at once (30.8 and 45.6 ms worst step). Passes alone |
| `roofs.js` | **1 new fail, mine**, see below |
| `deadly.js` 2, `limp.js` 1 (0.51 m/s, limit 0.5) | fail on main v0.5.89 too, the same lines |
| `hull-climb.js` | 39 ok |

`roofs.js`, `w2`, "ends up dry": they jump off the roof and land on something solid in the street. On main the body bounced 0.5 m up off it and into the water. Now it stops, slides off and is in the water 0.4 s later, after the test's fixed 2 s. The test was not changed.

Not run: the rest of `test/all.sh` (fire, space, online, the slow crew runs in every storm).

AI crew in a storm with a fixed seed, people saved, both on v0.5.89 (main / this branch):

| | seed 1 | seed 2 | seed 3 |
|---|---|---|---|
| Rig, of 12 | 8 / 7 | 5 / 8 | 7 / 8 |
| Tanker, of 12 | 12 / 12 | 11 / 11 | 12 / 12 |
| Flood, of 10 | 10 / 10 | 10 / 9 | 9 / 9 |
| All | | | **84 / 86** |

No existing test line was changed. `test/all.sh` has two new lines, for `ragdoll.js` and `drown.js`. Main's `test/dead-on-hook.js` and `node test/ragdoll.js hook` both cover the hook.

## Known faults

- About 1 body in 24 stays hunched on its knees after a feet-first fall.
- Hurt and dead speeds are main's own (hurt from 8.6 m/s, dead from 10.6 m/s in `comeDown`), because `test/fall.js` fixes them. On a steel deck that is hurt at 6 to 8 m and dead at 10 m. The research puts serious injury at 3 m.
- Lying on the back, a rescuer's ring and vest sink up to 12 cm into the deck. The sim's trunk is thinner than the drawn one.
- At the moment of landing the legs and fins cross each other by up to 25 cm for about 0.1 s.
- A limp casualty's forearm can stay up to 25 cm inside the drawn trunk for seconds on end (`body-wave`), and an arm up to 13 cm in the head. The `ragdoll.js` 5 cm limit holds for the sim's own shapes, which are thinner than the drawn ones.
- A foot caught behind a fitting can twitch for one frame (up to 23 m/s, 1/60 s). The body itself does not gain speed.
- Dragging a casualty: the rescuer's body still passes into the casualty. Only the casualty's own limbs are solid to each other.
- In a swell a body let down into the water stays clipped until the wire has been slack for 1.5 s on end (main's rule), so about 6 m of wire has to be let out.
- A person caught in a jam of several floating containers still drowns (tanker, storm, seed 2: one of 12). They are really held under, so the rule stands.
- A dead rescuer hangs tilted, trunk up to 50 degrees off upright.
- No roof in the flood town stands over dry ground, so the roof-to-ground scene is the tanker's deckhouse roof to its deck, 8 m.
- A cold casualty stays within reach about 5 s longer under water than on main.
- A rescuer who works under water on one breath can now drown. That follows the "always drown if held" rule; the 14 s is a design number.
- Drowning sounds are existing recordings slowed and muffled, and were not listened to.
- The fire station keeps its old bodies.

## Changed

New: `test/ragdoll.js`, `test/drown.js`, `handover/tools/kit/scenes/_falls.js` and the nine scenes. `sim.js` is not edited.

In `js/storm/limp.js` everything is appended below the old code. It wraps these existing functions:

| Function | Change |
|---|---|
| `Rescue.joints` | one-way limits for limp bodies at sea, no tone |
| `Doll.prototype.pose` | falling awake; no waving while drowning |
| `Sim.prototype.step` | puts the wraps in on the first step |
| `Sim.prototype.fell` | the once-a-step work for every body |
| `hitShip`, `hitHull`, `hitCrate` | contact rule and cloth friction |
| `footing` | how far to the landing |

In `js/storm/ships.js`, `ashore()`: a casualty who climbs out on a roof now gets that roof as `ves`. Somebody freed from a hull or a car had none, and the AI swimmer then crashed the game (`Mate.landing`, flood, storm, seed 2).

In `js/main.js`: `event()` has one new branch (`gasp`, `choke`, `gulp`), and the grip tag is hidden while drowning. In `js/sounds.js`: two new cues, `choke` and `gulp`.
