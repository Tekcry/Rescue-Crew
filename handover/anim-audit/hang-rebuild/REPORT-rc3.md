# Hang rebuild rc3 - the pair, second pass (2 Jan)

FIRST LINE, kit: wire-hang PASS, strop-alone PASS, strop-hang FAIL (18 pairs, 17.6 cm - NONE at rest, all in the 3 s after the hard throw), two-up FAIL (43 pairs; after the water carry 4 remain, all the casualty's own forearms and hands in their own lifejacket, 5-11 cm). For the owner's eye.

On main 5dbbdac5 (v0.5.59) + seat-controls-rc5 c2610a78 + strap look C + hang-rebuild-rc2.

## Changed
1. Boots and shins out of the casualty. The casualty's hands are now on their own chest under the strop (seats.js pairBody: 25 cm each side, 27 up, 40 forward), not down at their sides where the rescuer's boots are. The rescuer's feet sit 8 cm lower beside the hips; a keep-out holds boots off the casualty's elbows and hands (sim.js). Tried first and dropped: arms at the sides with lower, wider or further-forward boots (boots still 7-12 cm in the arms), hands in the lap (18 cm in their own thighs).
2. Casualty 6 cm lower (STRAPS.grip 0.36 to 0.42).
3. Not changed: the door. In two-up the kit finds nothing in the skid or cabin at arrival (steps 192-240: 0-2 pairs, none with the helicopter); in the side strip the legs are seen across the skid but are not in it. The pull in was not looked at.
4. Not changed: the hard throw.

## Numbers
Kit strop-hang at rest (steps 0-125) and from 5.4 s: no pair at all. Thrown (steps 126-325): heads 17.6 and 15.1 cm in the hook (14 and 9 steps), boots 16 cm in the casualty's upper arms (30 steps), hands 7-10 cm in the casualty's trunk, casualty's forearms 4-5 cm in their own trunk.
Kit two-up after the water (step 67 on): casualty's trunk in their own left forearm 11.3 cm, right forearm 10.7, left hand 8.7, right hand 5.1 (to step 217). Nothing between the two people. Hands 2 cm further out cured this but put them 15 cm into the rescuer's thighs, so not kept.
Strop tool: rescuer alone 60/60; casualty alone 75, 74; deck 70, 51; PAIR lift 56, strop 70 and 72; 0 cm in any body.
STRAPS STILL SHORT IN THE PAIR (56 of 60; 70 and 72 of 75). Lowering the casualty did not do it: 36, 42 and 48 cm lower gave 54-56 and 70-72 every time. So the grip height is not the cause and I did not find what is; something other than the three straps carries part of the weight. Candidate not checked: the old carry's hook-to-shoulder lines (sim.js this.straps, near(k, p.sL, .95)).
hoist.js green: 0.66 and 0.78 m of swing left (limits 0.75 and 1.1; rc2 0.55 and 0.52).

## Checks
0 FAIL: hoist 15, strop 25, swimmers 29, seats 38; same.js trawler storm 90 identical. No test changed. Not rerun (pair code only changed): basket, skid, solo-winch, line, dive-stays - all 0 FAIL at rc5 on the same main.
NOT DONE: the real-game strip (no script for a pair lift in the real game; the kit pictures are drawn by the game's own renderer), the pull in at the door, the hard throw.
Seen in the pictures, not mine: the rescuer still has fins on the boots in the kit scenes.
Pictures opened by me: rc3/pair-at-rest-side.png, rc3/pair-at-rest-back.png (final build), two-up strip (one run earlier, same code). Not the review pages.
Tool change: strop-gravity.js prints body positions when PROBE=1 is set (nothing else changed).
Time: 2.0 h (cap 2).
