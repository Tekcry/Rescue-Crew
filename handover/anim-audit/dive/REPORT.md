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
