# Winch look - Gate 2 report, round 3

Branch `winch-look` (worktree `rc-winch`), tag `anim-audit-winch-r3`. Nothing pushed.
Round 2 (`anim-audit-winch-r2`, b43ba7cb) was accepted except item 3, the middle slide rope hanging through the stowed hook. This round is that one item, on top of main.

## What changed since round 2

1. c79618f2 - main e3433d8c merged (v0.5.30: new body proportions, helmet 1, knee pads, boot 1, plus the hand preview commit on main's tip). `js/main.js`, `js/storm/art.js` and `js/storm/ships.js` were touched by both sides; git merged all three without a conflict, nothing resolved by hand.
2. 8dc5b0dc - GAME CHANGE, its own commit: the middle slide rope's anchor moved 18 cm toward the forward seat, z -0.02 to -0.20, middle seat only. Three places together:
   - `js/storm/sim.js` line 399 (where a slider lands) and line 405 (the sea under the rope);
   - `js/storm/art.js` `ROPEAT.z[0]` (the ring under the winch drum) and the rope's drawn top in `SlideRopes.update`.
   The forward and aft ropes are not touched.

## Item 3 - result

`r3/arms/front-0060.jpg`: the winch wire with the stowed hook, and the middle rope, are now two separate lines side by side; the rope no longer runs through the hook or its bumper. `r3/arms/other-0060.jpg` (from above and outboard) shows the same with the slider on the rope. `r3/arms/back-0100.jpg` and `other-0100.jpg`: the three rings, the two arms, the rope plumb from its ring.
Opened by me: those four pictures, and the two line pages below.

Slider leaving the middle seat with the 18 cm shift (scene `rope-anchor`, three go down in turn, `r3/arms/check.log`):
- Against the same merged tree WITHOUT the anchor commit (`r3/arms/check-merge-without-anchor.log`): 254 clipping pairs with, 257 without; 57 joint lines with, 66 without. The slide move itself is old and full of faults on main (head through the sill and the skid step up to 37.4 cm, knees bent backwards) - not this branch's, not touched.
- No arm or leg of the middle slider through a neighbour on any step while sliding (measured). The ropes are not parts the kit measures: against the forward rope I can only say what `other-0060.jpg` shows - the slider on the middle rope with the forward rope clear of them - on that one step.
- One pair between people, steps 0-11: the middle sitter's left hand 8.2 cm in the forward sitter's right upper arm, sat, before anybody slides. It is there WITHOUT the anchor commit too, and was not there in round 2: it came in with main's new body or hands, not with this branch.
- Gap to the forward rope: was 102 cm, now 84 cm. To the aft rope: was 112 cm, now 130 cm.

## The reviewer's pages, re-shot on the merged tree

- `r3/pages/line-door-0048.jpg` (round 2 sheet page 22): the bag falls first with the line trailing. Same as round 2.
- `r3/pages/line-door-0108.jpg` (round 2 sheet page 3, step 109 there; the kit pictured step 108 this run): the held line taut from the hook. Same as round 2.
- `r3/arms/other-0100.jpg`, `back-0100.jpg`, `front-0060.jpg`: as above. The crew in them wear the new body, helmet 1 and boots.

## Kit

| scene | round 2 | round 3 | note |
|---|---|---|---|
| door-sit | pass, 0 pairs | pass, 0 pairs | |
| line-door | FAIL 9 pairs 24.2 cm, 2 joint lines | FAIL 5 pairs 28.6 cm, 1 joint line | all are the rescuer's own hands and forearms in their own head, and the strop loop in the torso - the old hang pose on the new helmet, from main |
| slide-rope | FAIL 29 pairs 33 cm, 4 joint lines | FAIL 26 pairs 37.4 cm, 3 joint lines | the old slide move, from main |
| rope-anchor | FAIL 265 pairs 32.2 cm, 61 joint lines | FAIL 254 pairs 37.4 cm, 57 joint lines | as above |

"pass" and smaller counts mean the lists, not that the moves are right. Sheet of the three-scene run: 34 pages, NOT opened this round beyond the two pages the reviewer asked for (round 2's were all opened; the look is unchanged).

## Tests

Run on 8dc5b0dc (merge + anchor). Logs in `r3/`.

| test | result | note |
|---|---|---|
| `area.js heli --jobs 1` | 18 ok, 1 absent (winch-pose is not on main), smoke FAIL | seats 38, skid, swimmers, dive-stays, solo-winch, pilot-seat, seat-wheel, joints, and `same.js` storm 90 on sea and trawler, full crew and one person plus AI: all ok, both sides agree |
| `test/smoke.js` inside that run | FAIL, one line: menu "longest frame 256 ms, 200 allowed" | a timing line. I was running another test on the machine at the same moment - my fault |
| `test/smoke.js` again, alone | 16 ok, 0 FAIL | the same line reads 196 ms. Close to its limit on this machine |
| `test/line.js` | 24 ok, 1 FAIL | "squall, wire clear: keeps the hook in reach when the helicopter is carried 7 m off: 3.9 m away". Round 2 was 25 ok. The SAME line fails with the same figures on plain main e3433d8c (`r3/line-on-main-e3433d8c.log`): it came in with main, not with this branch. Run twice here, same result |
| `test/seat-lock.js` | 35 ok, 0 FAIL | |
| `test/rope.js` (the slide rope) | 19 ok, 0 FAIL | |

No test file edited. No test's expected figure moved because of the anchor: seats, seat-lock, skid and rope pass as written, and the lockstep runs agree between the two sides.
Not run: the other sea missions' lockstep beyond sea and trawler (tanker, rig) - the later, shorter list asked for trawler only.

## Known blocker for release, not from this branch

- `test/line.js` 1 FAIL on main e3433d8c itself (above).
- The sitters' hands: middle sitter's left hand 8.2 cm in the forward sitter's arm, from main's new body or hands.

## Listed, unchanged

- No hand at the sill on the trail line, and the take is a one-frame jump of the line's top: until card 6.
- Arms 3.8 cm read thin: the owner's call, pictures `r3/arms/back-0100.jpg`, `other-0100.jpg`.
- Not tested: iPad, real controller, real online game, by ear.

Agent time for round 3: 0.9 h (most of it the test area, which took 25 minutes on a loaded machine).
