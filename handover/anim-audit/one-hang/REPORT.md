# One-person hang on the wire - port of piece 2 on to main

Branch `one-hang` (worktree `rc-hang`), from main e3433d8c (v0.5.30 plus the hand preview commit). Tag `anim-audit-one-hang-r1`. Nothing pushed.
Owner's decision: the single person goes into the game as built in piece 2 (399aaa8, "3b Hanging on the wire alone"); the two-person lift stays as live.

## What it is

On main the rescuer hangs with both hands up on the cable; on the new helmet those hands are inside the helmet (kit, scene wire-hang on main: 13 clipping pairs, hands 36.3 and 37.4 cm in the head, the hook 21.7 cm in the head, the strop loop 22.7 cm in the torso, on all 121 steps).
On the build the rescuer sits back under the hook: the ring at the top of the chest, the wire going up in front of the face, one hand on the side of the ring, the other out at the hip carrying the spare strop, knees bent, legs that swing to a kick. Same scene: pass, 0 pairs, 0 joint lines.

## What was lifted from 399aaa8, and what was not

Lifted, unchanged in what they do:
- `js/storm/seats.js`: `hangBody`, `limbW`, the figures `HANGS`.
- `js/storm/sim.js`: the sit-back rule `hangLean`, `wireClear` (hook stays in front of the chest, head back from the wire), the slow turn on the wire, a turn about the body's own middle (`orient`, new last argument), the chest-strap harness (hook rides in front of the top of the chest), the wire pulled straight by the weight.
- `js/main.js`: the short lifting strap drawn from chest to hook, the spare strop drawn in the hand, the ring lying flat to the chest.

NOT taken (stay as live): the pair hang and everything for a casualty on the hook, the step-off from the skid, the doorway elbow rule, the AI change, the old hang and swing poses' own hand figures.

## Changes I had to make to keep the rest as live (not in piece 2)

1. Piece 2 replaced the harness for everybody. Here there are two sets of harness lengths and only one holds at a time: the chest-strap set ONLY when one person is on the hook, nobody in their arms, not in the basket, not diving, not stood on anything, and lifted clear of the water. In every other case it is main's harness, untouched. The set not in use follows the body, so the change-over is gentle.
2. Piece 2 used the chest-strap set in the water too. That moved the swimmer enough to fail `test/swimmers.js` ("a float stays out", a line that sits at its limit on main). In the water it is now main's harness; the test passes untouched.
3. Piece 2 turned the hang close under the winch to face away from the door. Not taken: it belongs with piece 2's step-off, which is not ported. They face as on live.
4. `orient` on main had gained its own fifth argument (trim, for the dive); piece 2's is added as a sixth.

## What the pictures show (all opened by me)

- `strip-main-above-build-below.jpg`: steps 0, 40, 80, 120 - front, side, back, from above.
- `step-100-main-above-build-below.jpg`, `build-step-100-front-side-above.jpg`.
- Seen and not fixed (as built, no polish asked):
  - From the front the ring sits in front of the chin and mouth and the wire runs up the middle of the face. It does not touch; it does hide the mouth.
  - The spare strop loop hangs beside the left hip about a hand's width from the left hand with nothing joining them.
  - The legs are sat, knees forward, fins forward. Legs and fins are as piece 2 had them; held work, not judged.
- The hold on the ring is posed for main's hook. The winch look's hook is bigger and lands separately: this hold needs one re-check when both are on main.
- Hands to helmet: the kit lists no pair at its 2 cm allowance on any step; I did not measure the gap itself. In the pictures the ring hand is at the collar, the other at the hip.

## Kit

| scene | main e3433d8c | build |
|---|---|---|
| wire-hang (one person, 121 steps) | FAIL 13 pairs 37.4 cm | pass 0 pairs, 0 joint lines |
KIT2-PLACEHOLDER

"pass" means the lists are clean, not that the pose is right.

## Tests

TESTS-PLACEHOLDER

Not tested: iPad, real controller, real online game, by ear.

Agent time: HOURS-PLACEHOLDER
