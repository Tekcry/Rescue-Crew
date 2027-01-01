# Winch look r4: hook, grey wire, grey drum added

Branch `winch-look`, on r3 merged with main 672c19dd (v0.5.31, new hands). Tag `anim-audit-winch-r4`.
Approved sheet: `rc-joints/handover/pictures/owner-sheets/winch-look-1-gear.jpg`.

## What is on it now

| Sheet | Part | State |
|---|---|---|
| A | Steel double hook, locking gates, swivel, rubber bumper with red band, 54 cm | NEW in r4 (`Art.hook()` in js/storm/art.js, `hookM = Art.hook()` in js/main.js) |
| B | Wire 3 cm, steel grey | NEW in r4 (js/main.js: `Art.rod(.015...)`, 0x7d8790) |
| D | Guide line 1.8 cm, bag 24 cm, lowered from the door | line from the door was in r2; thickness and bag size NEW in r4 (js/main.js) |
| E | Arm and ring per slide rope | in r2, middle anchor moved 18 cm in r3 |
| F | Grey drum | NEW in r4 (js/storm/art.js, drum colour 0xffd21f to 0x8f9aa3) |

Commits: c5826d5c (merge main), 5d538b64 (A, B, F and the D sizes), then the kit scene `winch-look`.
Game files changed in r4: js/main.js 4 lines, js/storm/art.js 9 lines. Art only. No sim.js, seats.js, ships.js. No pose, attach point or hold point changed.

## Why r2 and r3 lacked A, B, F

After the r1 verdict ("not the look alone") I rebuilt the look on main and kept main's hook, wire and line sizes at the main.js conflict, classing them with the cards work. The r2 report said so in one line but still called the branch the winch look. My error.

## Hook against bodies: old 30 cm ring (main 672c19dd) against new hook (build)

The attach point is unchanged. The ring was centred on it. The hook's eye is on it and the hook stands 53 cm up the wire from there, so the body of the hook and the bumper sit higher than the ring did.
Kit figures: deepest overlap in cm, and the number of steps it shows.

| Pose (scene) | Part against hook | Main, ring | Build, hook |
|---|---|---|---|
| Hang alone (wire-hang) | head | 21.7 cm, 121 steps | 17.0 cm, 121 steps |
| Hang alone | hands slide off the hold point | 0 cm | 0 cm |
| Pair hang (two-up) | rescuer head | 24.9 cm, 173 | 28.3 cm, 148 |
| Pair hang | casualty head | 17.0 cm, 135 | 15.4 cm, 141 |
| Pair hang | casualty torso | 20.4 cm, 40 | 26.0 cm, 38 |
| Pair hang | rescuer left hand / right hand | 8.7 / 5.2 cm | 8.0 / 6.1 cm |
| Strop hang (strop-hang) | rescuer head | 13.2 cm, 205 | 25.3 cm, 134 |
| Strop hang | casualty head | 19.9 cm, 325 | 19.8 cm, 318 |
| Strop hang | rescuer torso | 16.1 cm, 52 | 6.8 cm, 13 |
| Hook-up in the water (hook-up) | rescuer torso / casualty torso | 21.6 / 19.2 cm | 22.4 / 17.9 cm |
| Doorway ready (door-sit) | any | 0 pairs, pass | 0 pairs, pass |
| Out to the skid (skid-out) | torso, right thigh, right shin, head | none | 7.7, 10.0, 6.9, 3.3 cm, 1 to 6 steps - NEW |
| Off the skid (skid-off) | head | 33.5 cm, 89 | 35.2 cm, 89 |
| Stowed | helicopter | no overlap seen | no overlap seen (picture 4, right) |

Scene totals, pairs main / build: wire-hang 10 / 10, two-up 63 / 63, strop-hang 60 / 59, door-sit 0 / 0, hook-up 59 / 58, skid-out 1 / 5, skid-off 28 / 29.

Read of it: the hangs clip the hook on live today (the ring goes through the helmet). The new hook clips in the same places, within 6 cm either way, except the strop hang (rescuer's head 12 cm deeper) and the move out to the skid (4 new short overlaps as the longer hook swings past the legs and chest). I changed no pose for this: the one-person hang is the next job and is posed on this hook; the pair hang stays as live by the owner's ruling.

## Pictures (all opened by me)

In `handover/anim-audit/winch/r4/`:

1. `1-hook-close-hang-alone.jpg` - hook close, two angles, hang alone. CLIPPING: the hook passes through the back of the helmet (17 cm). Hands are at the hold point under the helmet, hidden by it. No clear "hook with a hand" view exists in the live poses: no live pose has a hand on the hook in the open.
2. `2-hook-in-hand-doorway-main-left-build-right.jpg` - doorway ready, ring on main, hook on build. Hook lies on the chest strap, bumper at the upper chest. No clipping seen. Neither hand holds it (same as live).
3. `3-drum-arms-rings.jpg` - grey drum, arms and rings, from outside, above and inside. No clipping on the gear. The hook hangs in front of the middle sitter's face from this camera (it is outboard of them).
4. `4-whole-helicopter-gear-out-and-guide-line.jpg` - whole helicopter with the wire out and a rescuer on it; stowed hook with the guide line down from the door sill and its bag. No clipping seen on the gear.
5. `5-hang-alone-main-left-pair-build-right-pair.jpg` - hang alone, front and side, main then build. CLIPPING both: ring / hook in the helmet, hands in the helmet (live pose).
6. `6-pair-hang-main-left-pair-build-right-pair.jpg` - pair hang, main then build. CLIPPING both: hook between the two heads and into them, as the ring is on live.

Not pictured: the wire closed in a fist. No live pose shows a fist on the bare wire clear of the helmet; the wire is 3 cm as on the sheet.

## Tests

Run one at a time on the build (logs in `winch/r4/logs/`):

| Test | Result |
|---|---|
| line | 24 ok, 1 FAIL - "squall, wire clear ... hook never more than 3.9 m away". Same line fails on plain main. |
| skid | 52 ok, 0 FAIL |
| seats | 38 ok, 0 FAIL |
| seat-lock | 85 ok, 0 FAIL |
| swimmers | 28 ok, 0 FAIL |
| hoist | 15 ok, 0 FAIL |
| strop | 25 ok, 0 FAIL |
| same.js trawler storm 90 | identical for 90 s, crew and solo |
| smoke | 15 ok, 1 FAIL - menu longest frame 311 ms of 200 allowed, run alone. Plain main 672c19dd run alone straight after: same line FAIL, 274 ms (one round 621). The machine was loaded by other sessions; not from this branch. Not re-run on a quiet machine. |

Kit: scenes above plus line-door FAIL 4 pairs 24.4 cm, rope-anchor FAIL 237 pairs 37.4 cm (old slide-rope poses, as r3: 254), winch-look FAIL 10 pairs (the hang alone). Kit out folder: handover/kit-out/r4 (not committed).

## Known, listed

- Hook through the helmet in every hang (live fault with the ring; figures above). Fixed for one person by the one-person hang, next.
- Move out to the skid: 4 new short overlaps of the hook with torso and right leg (1 to 6 steps, up to 10 cm).
- Strop hang: rescuer's head 12 cm deeper in the hook than in the ring.
- line.js "squall, wire clear" fails the same on plain main.
- Old slide-rope and line-door pose faults from r3 are unchanged.

## Hours

2.7 h agent time for r4 (estimate 1.5; the tests ran about three times slower than usual on the loaded machine).
