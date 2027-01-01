# Dive feet first, rc1

Branch `dive-feet` (rc-dive), on one-hang r3 merged with main eedc9002 (v0.5.35). Tag `dive-feet-first-rc1`. Card: `CARD-DIVE-FEET-FIRST.md` (accepted).

## What changed

Game files: js/storm/sim.js, js/storm/ships.js.

1. The fall: body held upright and sat back about 11 degrees for the whole fall. It no longer turns head down.
2. The pose (`poseSwan`, `poseEntry`): one seated tuck. Knees a little bent, legs side by side, fins forward. Right hand to the face, left forearm folded across the chest. In the last half second the legs let down so the heels meet the water first.
3. Scoring: a clean entry is now FEET leading. Head first or flat is a fall like any other.
4. Button, sat in the doorway (owner, 1 Jan): A tap = take the hook, as before. A held 0.6 s = dive. The "Hold to dive" row in the doorway now shows the A button and a fill while held. X no longer dives from the seat. A press with nothing held behind it (the AI's) takes the hook at once, as before.
   - Keyboard and touch: nothing separate was changed. The dive follows whatever key or touch button is "act" (Space / L on the keyboards), tap or hold.
   - Out on the SKID the dive is still X held 0.5 s ("Hold to dive", X). Not changed, as told.
   - The fill is the prompt list's existing percent figure, not a drawn ring. NOT seen by me in a picture.

## With fins on, with the wire

- Fins stay on. Feet 36 cm apart: no fin against fin or fin against shin in the kit run (the first try at 18 cm apart had both).
- With the wire: a dive from the skid on the hook still goes "still on the hook" with the drum running free, as live; upright 0.98 to 0.99 at entry from 12, 20 and 32 m. From the seat they go without the hook, as live.

## Strip

`strip-main-above-build.jpg` (opened by me): three side views through the fall and one front view; main above, build below.
- Main: swan dive, head first.
- Build: upright, sat back, fins forward. CLIPPING and faults seen:
  - The right hand is at the mouth and chin, not up on the mask, and 7.6 cm into the face (58 of 145 steps).
  - Left forearm 8.7 cm into the padded vest (77 steps): the folded arm lies in it.
  - Feet against the skid step 5.8 cm before the jump: same on main (7.0 cm).
  - Toes are not pulled up: the fins point forward and a little down, so the fin blades, not the heels, lead slightly.

Kit scene dive: main FAIL 9 pairs 7.0 cm; build FAIL 9 pairs 8.7 cm. door-sit pass.

## Tests

| Test | Result |
|---|---|
| swimmers | 28 ok, 0 FAIL (3 lines turned, below) |
| skid | 52 ok, 0 FAIL (1 line turned, below) |
| seats | 38 ok, 0 FAIL |
| seat-lock | 85 ok, 0 FAIL |
| same.js trawler storm 90 | identical |
| dive-stays | 5 ok, 1 FAIL: "storm seed 7 ... stayed in the water" - they bob 1.5 m above the sea in the 8 s after entry, 1.2 allowed. The branch this is built on fails the same line for another seed (squall seed 3, 1.4 m) before any dive change. |
| smoke | 15 ok, 1 FAIL: menu frame time 318 ms of 200 (fails the same on plain main on this machine) |

All run BEFORE the merge of main eedc9002; after the merge only a syntax check. Not run: heli area.

## Tests changed (listed, none retired)

- test/swimmers.js line 10: entry check `entry.up < -.75` (head down) turned to `entry.up > .75` (upright); wording "jumps in feet first".
- test/swimmers.js, two seat dives ("the second dives from their seat", "one swimmer can tow another"): input `clipHold` for 40 steps turned to the go-out button held 45 steps.
- test/skid.js "holding dive in the seat": input `clipHold` for 40 steps turned to the go-out button held 44 steps.

## Known, listed

- Hand at the chin, not the mask; forearm in the vest; toes not up.
- The hold fill not seen in a picture; no drawn ring.
- dive-stays bob-height line; smoke frame-time line.
- No picture source for the real jump was opened (card says so).

## Facts asked for (no work done)

1. Spare strops on the rescuer: two coils at the left hip, parts of the figure model (js/storm/art.js, "two spare strops coiled at the left hip"). Rigid, no swing or droop.
2. The loop under the hook: one rigid ring drawn 34 cm under the hook, turning slowly. No physics. In the one-person hang it is moved to beside the left hand.
3. Putting a strop on a casualty: hold X next to them for 2 s (6 s if they are hurt). Let go and after 2.5 s it works loose over 4 s and goes back where it came from.
4. Hands: I found no hand animation in the fitting code (`fit` in js/storm/sim.js); the loop under the hook is hidden while it goes on. Not checked in a picture.
5. Same code for one or more rescuers: it is whoever holds X; the strop comes off the hook if the hook is within 3.2 m, else from that rescuer's own two spares.

## Hours

About 1.6 h agent time (the tests ran two to three times slower than usual).

## dive-skid-a: the dive from the skid is A held (owner, 1 Jan: "A held there too")

Tag `dive-skid-a`, branch dive-feet (rc-dive), on dive-feet-first-rc1 + main eedc9002 (v0.5.35).

- ON THE SKID: A held 0.6 s dives (same fill on the prompt as the doorway). A tap (0.3 s or less) climbs in, as today, now on letting go of the button. Let go between 0.3 and 0.6 s: nothing. X no longer dives anywhere.
- A press made in the half second after stepping out, while the button is locked, is kept as long as it stays held. Without this, pressing A early and holding did nothing (found in the kit scene, which runs the real game loop). The same early press in the doorway seat is NOT kept - listed, not fixed.
- DIVE HAND: the right hand is out of the face (kit: head pairs gone, were 7.6 cm). In the picture it is held about a hand's width in front of the mask, not on it. Toes: not changed (fins lead flat, as rc1).
- Files: js/storm/sim.js, js/storm/ships.js (skid prompt).

Tests changed (all for the new button, no check weakened):
- test/skid.js: three skid-dive inputs from `clipHold` to A pressed and held; the "let go too soon" hold is 24 steps (was 15) so it is past a tap; the last hold 12 steps (was 10).
- test/swimmers.js: six dive inputs from `clipHold` to A pressed and held.
- test/dive-stays.js: the dive input from `clipHold` to A held, pressed again every 40 steps; the harness passes `up` through.
- handover/tools/anim-audit-scenes.js scene 'dive': holds A from step 20 (was X from step 5).

Results (logs in `logs-skid-a/`): skid 52 ok, swimmers 28 ok, seats 38 ok, 0 FAIL; same.js trawler storm 90 identical; dive-stays 5 ok 1 FAIL (storm seed 7 bobs 1.5 m, 1.2 allowed - as rc1). Seats ran before the last two hand moves. Smoke not run.
Kit dive: FAIL 8 pairs, deepest 8.9 cm: feet on the skid step 5.9 and 5.3 (as main), left forearm in the vest 8.9, right hand on own upper arm 4.4, left hand on upper arm 3.5, upper arm on thigh 4.5 x2, upper arm on door frame 2.8 x2.
Picture `strip-skid-a.jpg` (opened by me): wind-up on the skid, three frames of the fall, one from the front. Hold fill on the prompt not seen in a picture.
Time: 1 h 40 (30 quoted): most of it waiting on runs on the loaded machine, plus three tries at the hand.

## dive-skid-a-rc2
dive-skid-a merged with main 06e7bad2 (v0.5.37), no conflicts. Added: the early A press is kept in the doorway seat too (same lines as on the skid). On the merge: skid 52 ok, swimmers 28 ok, seats 38 ok, 0 FAIL; same.js trawler storm 90 identical. Logs `logs-skid-a-rc2/`. No kit scene or picture on the merge.

## dive-vertical-rc1 (owner item 3, 1 Jan: "Diver should always dive vertically")
Branch dive-vertical (rc-dive), on dive-skid-a-rc2 (main 06e7bad2, v0.5.37). js/storm/sim.js only, no test changed.
- The diver no longer takes the helicopter's drift out with them: a step clear of the skid, then after 0.3 s the sideways speed dies away and the body is held plumb (no lean back). Dives off a ship's rail are untouched.
- Research: a feet-first entry is made upright and vertical from a hover; nothing found that wants a lean.
- Measured, seat dive from 20 m: helicopter still - sideways travel 0.46 m (was 2.5 m), lean 0.5 degrees. Helicopter drifting at 6.7 m/s - sideways 0.86 m (was 7.4 m), worst lean 16.6 degrees (was 55).
- Tests: swimmers 28 ok, skid 52 ok, dive-stays 6 ok (the 1.5 m bob failure is gone), 0 FAIL; same.js trawler storm 90 identical. Logs `logs-vertical/`.
- Not done: no picture, no kit scene, no tanker run; seats and smoke not run. Known: 16.6 degrees of lean is left when the helicopter is moving fast.
