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

TESTS

## Known, listed

- Fist and forearm against the hook as above (the grip).
- Bumper in front of the face from dead ahead.
- Spare strop loop not in the left hand.
- line.js "squall, wire clear" and the smoke menu frame-time line fail on plain main on this machine (see winch r4).

## Hours

HOURS
