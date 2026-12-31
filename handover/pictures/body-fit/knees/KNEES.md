# Knee pads: what was wrong, and the fix in body-r1-rc6

Owner: "the knees are clipping on the body, they don't look like knee pads". Tool: `node handover/tools/body/knees.js LEFT_TREE RIGHT_TREE OUT`.

## What was wrong (before/knees-poses.png, main against rc5)
- **It was never a pad.** It was a black ring 10 cm tall round the top of the SHIN, fixed to the shin. Main has the same ring; the approved body did not cause it, but its thinner shin makes it a little worse.
- **It sits below the joint.** It covers 6% of the kneecap standing (main 18%) and 0% in the doorway, kneeling, low seat and on the wire.
- **It clips when the knee bends.** Its top edge goes into the thigh: 2.3 cm standing, 6.5 cm in the doorway, 6.2 cm on the wire, 10.4 cm kneeling, 10.5 cm low seat (main 2.2 / 7 / 6.5 / 11.8 / 11.6).
- **Torn top edge.** The suit's outline came up through the ring as black teeth, in every pose and all five colours.
- **Why it does not read as a pad:** a band has no front, it is the same from every side, it is below the knee, and it is flat black like the boot tops and gloves.

## The fix (fix/knees-poses.png, fix/knees-colours.png: rc5 against rc6)
- A rounded dark-grey shell with a black edge over the kneecap, and a thin black strap round the back of the knee.
- It is centred on the knee JOINT and turned each frame to face where the knee points, so it rides any bend. Kneecap cover 100% in all six poses.
- No teeth: the pad has no ink of its own and the shin's ring is gone.
- Size on a 1.2 body: 17.5 cm wide, 21.6 cm tall, standing 3 cm proud of the leg.
- Who gets it: exactly who had the ring (the five swimmers, and a player dressed as pilot or crewman). Nobody else changes.
- Code: js/storm/art.js, 2 lines (Figure constructor, Figure.update). js/outfit.js and test/outfit.js follow (table row KNEE; the test now also compares the knee groups).

## Checks on rc6 (rc6/)
- 14 tests 0 FAIL: outfit, stranded, smoke, swimmers, skid, seats, seat-lock, body, bodies, sizes, relief, score, same.js trawler and sea storm 90.
- Kit door-sit pass; three-up 3 pairs 4.2 cm; swim 15 / 18.2 / 11; deck-feet 16 / 18.7 / 10: all as rc4. In-game strips opened: rc6/in-game-door.png, rc6/in-game-swim-deck.png.

## Limits, said plainly
- The kit does not measure the pad: it is not one of the kit's body parts, before or after. The cm figures above are from knees.js (the pad's own surface against the thigh and shin).
- The back half of the shell is inside the leg by design (42-45% of its surface); only the front shows.
- In the low seat the two pads come within a few cm of the chest harness; not measured.
- Kneeling pose = the game's 'perch' pose, which is what casualties do on a hull; a swimmer has no kneeling pose of their own.
- It changes how the swimmers look. Shape, size and grey are my choice, not the owner's pick: he should see fix/knees-poses.png before it ships. rc5 is the same build without it.
