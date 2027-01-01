# One-person hang, on the winch look

Branch `one-hang` (rc-hang), on top of winch look r4 (`anim-audit-winch-r4`, which carries main 672c19dd, v0.5.31, new hands). Tag `anim-audit-one-hang-r1`.

## What it is

One rescuer alone on the wire hangs from their own chest strap: sat back, knees bent, the hook in front of the upper chest and face, the right fist closed on the hook, the left hand low with the spare strop. On live today they hang by the hands with the hook through the helmet.

The two-person path is not touched: pair hang, strop hang, hook-up and carry use live code. The chest-strap hang is on only when the lead is alone on the hook, not in the basket, not diving and out of the water.

## Game files changed (against winch look r4)

- `js/storm/seats.js`: `hangBody`, `limbW`, consts `HANGS`, `LW`.
- `js/storm/sim.js`: `orient` (turn about the mass centre), `RECLINE`, `HOOKUP`, `wireClear`, `hangLean`, second strap set in `tie`, `hangAlone` switch in step, wire pulled straight only when hung alone.
- `js/main.js`: the red lifting strap chest to hook, the spare strop loop carried in the left hand. The old turn of the ring flat to the chest is dropped: the hook hangs in line with the wire.

## The hand on the hook (posed once, on the new hook and new hand)

- Hold point moved from 29 cm beside the ring to the hook's shank, 23 cm up from the eye, between the two hooks and the rubber bumper. Closed fist, elbow out to the side level with the fist.
- Measured at rest, 5 m out (scene label, every step the same to 1 cm):
  - right hand to hook eye 23 cm (fist centre 4.5 cm from the shank's centre line)
  - right hand to head centre 52 cm, left hand to head centre 105 cm. No hand touches the helmet: 0 overlaps with the head.
  - hook eye to head centre 65 cm
  - on main 672c19dd: both hands in the helmet, 36 and 37 cm deep, hook 21.7 cm in the head.

## Kit, scene wire-hang (121 steps)

| | Result | Pairs | Deepest | Joint lines | Slide |
|---|---|---|---|---|---|
| main 672c19dd (ring) | FAIL | 10 | 32.9 cm | 0 | 0 |
| build before the fist went on the hook | pass | 0 | 0 | 0 | 0 |
| build, fist on the hook | FAIL | 2 | 7.9 cm | 0 | 0 |

The 2 pairs are the grip itself: right hand against hook 7.9 cm (the fist closed round the shank, every step) and right forearm against hook 3.3 cm (41 of 121 steps, the wrist end of the forearm beside the hooks). No scene rule was loosened to hide them.

## Pictures (opened by me)

- `strip-r2-main-above-build.jpg`: front, side, back, down the wire; main above, build below.
  - Main: CLIPPING - both hands and the hook inside the helmet.
  - Build: no body part in another. From dead ahead the bumper covers the nose and mouth (it is 25 cm in front of the face, not in it). The fist wraps the hook: listed above. The spare strop loop hangs beside the left leg a hand's width from the left hand with nothing joining them. The red strap from chest to hook is short and mostly hidden by the hook.

## Tests

Run one at a time on the build (logs in `one-hang/logs/`):

| Test | Result |
|---|---|
| swimmers | 28 ok, 0 FAIL |
| skid | 52 ok, 0 FAIL |
| same.js trawler storm 90 | identical for 90 s, crew and solo |
| smoke | 15 ok, 1 FAIL - menu longest frame 258 ms of 200. Same line fails on plain main on this machine (274 ms, see winch r4). |
| heli area | STILL RUNNING when this was written (7 of 19 runs after 20 minutes on the loaded machine). Result goes in `one-hang/AREA.md`. |

Two-person scenes, winch r4 against this build (same two-person code; they start from the new hang, so figures move a little):

| Scene | Pairs winch r4 | Pairs build | Deepest winch r4 | Deepest build |
|---|---|---|---|---|
| two-up (pair hang) | 63 | 61 | 29.4 cm | 29.5 cm |
| strop-hang | 59 | 58 | 38.9 cm | 37.8 cm |
| hook-up | 58 | 63 | 31.7 cm | 30.8 cm |
| skid-off (one person, into the hang) | 29 | 32 | 37.4 cm | 29.7 cm |

Not identical pair for pair: most pairs move by under 2 cm. Largest moves: hook-up, rescuer's left upper arm against the hook 7.9 to 15.5 cm (27 to 18 steps) and left thigh against the strop loop 9.0 cm for 11 steps to 12.9 cm for 40 steps; skid-off, hands in the head 37.4 to 29.0 cm and for 43 steps in place of 100.

## Known, listed

- Fist and forearm against the hook as above (the grip).
- Two-person scenes are not pair-for-pair identical to winch r4 (table above): hook-up has 5 more pairs.
- Heli area result not in yet.
- Bumper in front of the face from dead ahead.
- Spare strop loop not in the left hand.
- line.js "squall, wire clear" and the smoke menu frame-time line fail on plain main on this machine (see winch r4).

## Hours

About 1.2 h agent time on top of the earlier 2.5 h port on plain main.

## r2: chest ring plumb under the wire (owner, 1 Jan)

Tag `anim-audit-one-hang-r2`. One change, two numbers in js/storm/sim.js: `HOOKUP` V(0, .26, .385) to V(0, .4, .24), `RECLINE` .16 to .4.

- r1: the hook eye rode 38.5 cm forward of the chest centre and 26 cm up; the chest ring is 20 cm forward and 24 cm up. The ring sat 18 cm behind the wire line, the strap nearly level. (My three-line message gave 26 cm: I scaled the figures twice.)
- r2: the hook eye is 16 cm straight above the ring (4 cm forward of it). Wire, hook and ring are one line from the front and the side; the body leans back under it, legs as before; right fist still on the shank.
- Strip `strip-r2-main-above-build.jpg` (opened by me), main above, build below, same four views.
- Kit wire-hang: FAIL 3 pairs. Fist round the shank 6.2 cm (the grip, every step), forearm against the hook 7.5 cm (72 of 121 steps), helmet against the bumper 3.3 cm for 11 of 121 steps (NEW in r2, brief).
- Seen: bumper in front of the mouth and nose from dead ahead; spare strop loop not in the left hand.
- Tests on r2: swimmers 28 ok 0 FAIL; same.js trawler storm 90 identical. Not re-run on r2: skid, smoke, two-person scenes, heli area (the area run on r1 was stopped at 10 of 19 with no failure printed).
- Time: 25 minutes.

## r3: no jolt when the weight comes on (release check)

Tag `anim-audit-one-hang-r3`. r2 failed test/skid.js "no jolt as their weight comes onto the wire" in squall and storm (2.72 and 2.63 times body weight, limit 2.2): I had not re-run skid on r2.

- Cause: the new hook point and lean were applied the instant the weight came on.
- Fix, js/storm/sim.js only: the strap starts at the r1 length and lean (`HOOK0`, `RECLINE0`) and is drawn in to the plumb point (`HOOKUP`, `RECLINE`) over 1.5 s, starting 0.5 s after they hang alone (`hangT`, `hangW`). The test is not edited.
- skid: 52 ok, 0 FAIL. Load 1.36 / 1.35 / 1.35 times body weight (squall, storm, monster).
- swimmers 28 ok, hoist 15 ok, strop 25 ok, 0 FAIL; same.js trawler storm 90 identical.
- Kit wire-hang at rest: same as r2 (3 pairs: fist 6.1 cm, forearm 7.5 cm, helmet on the bumper 3.3 cm for 16 of 121 steps). Strip `strip-r3-main-above-build.jpg` opened by me: wire, hook and chest ring in one line from front and side, as r2.
- Not run on r3: smoke, two-person scenes, heli area.
