# Boot 1 close-up sheet: faults 2 to 7

Sheet: `boot-1-closeup.png` (same tool, same layout: `node handover/tools/body/boot1-closeup.js`). All code changes are in `js/storm/art.js`. Fault 1 (toe in the deck, heel high) is not touched: it goes with the ankle-joint release.

How each cause was found: the sheet's own page, zoomed, with every outline painted its own colour (boot, shaft, cuff, shin). The outline is the game's own: a back-face shell pushed out along the normals by a fixed width on screen (2.3 cm at the sheet's 9 m, never under 1.2 cm). It is as thick on a kid as on an adult, which is why the kid showed most.

## 2. Ink spike at the instep (side view, all five)
- Cause: two outlines stood proud of the shaft over the instep and ended in mid air above the upper: the shaft's own (a whole shell with a floor under the ankle) and the shin's (its round end sits in the boot).
- Change: the shaft has no whole outline now, only a wall round its sides and back from the ankle up, open below (`shaftInk`, line 105, drawn in `boot1`, line 106). The shin's outline stops inside the cuff, 6 cm above the ankle, open (`shinInk`, line 108, used at line 121; not for fins, not for space suits). The shin itself is unchanged.
- Result: gone on all five.

## 3. Heel, back view: dashes in the sole, the kid's dark arc, a crescent on the deck
- Dashes: the floor of the boot's outline sloped down behind the heel (the end ring had half the lift of the ring beside it), so a strip of it faced the camera in front of the heel. Change: the end keeps the same lift (line 96). Gone on all five.
- Arc and crescent: the round end of the shin's outline hung out under the sole (1.5 cm on an adult, 1.8 cm on the kid, whose foot point is also 4 cm higher off the deck). Today's boot has the same arc on the kid. Change: `shinInk` as above. Gone on all five.

## 4. Pale sliver behind each heel (sole view)
- Cause: the outline's last ring is a line in the boot but a loop once pushed out, so the shell had a hole at the heel end (and at the toe).
- Change: both ends are closed with a fan of faces (line 100).
- Result: gone on all five.

## 5. Inner outlines of the two boots merge between the feet (front view)
- Not fixed. The game stands the feet 1.5 to 2 cm apart at the widest part of the sole (boot 1 is 1.5 cm wider than today's box), and each outline is 2.3 cm thick, so they must meet. Today's boot merges the same way in the left half of the sheet. Keeping them apart needs a narrower boot, a thinner inner outline or a wider stance: all change the picked look or the pose.
- Better than before: with the shaft's own outline gone, the deck now shows between the two shafts and cuffs; they merge only from the upper down.

## 6. Firefighter: ragged lower edge of the trouser band; boot stripe not seen from behind
- Ragged edge: the band's lower 6 mm went down into the sloped rim of the cuff, at nearly the same radius. Change: the band is 4.4 cm tall instead of 5, its top edge where it was, its lower edge on the cuff's top (line 122). Clean front, side and back.
- Thin dark lines across the band from behind (and across every other trouser hem): the lid of the cuff's outline came out through the hem. Change: the cuff's outline is open at the top (`cuffInk`) and closed lower by a lid that comes in onto the cuff's own rim, under the hem (`cuffLid`, line 105). Gone on all five. From behind and below, this lid shows as a thin dark line along the top edge of the cuff, where cuff and hem meet (clearest on the kid's white cuff).
- Boot stripe from behind: not fixed. The stripe lies over the instep and the heel hides it; today's boot shows none from behind either. A strip round the heel was tried on the boot's existing faces: it came out as two triangles with a notch, and it is a new mark on the boot, so it was taken out again. It needs its own small piece of geometry and the owner's yes.

## 7. Kid, side view: dark line above the sole with a white strip under it
- Cause: the floor of the shaft's outline, 2 cm under the ankle, came out through the side of the upper (the shaft is 3 mm wider than the boot).
- Change: as in 2, the shaft's outline has no floor.
- Result: gone (it was there, fainter, on the adults too).

## Seen on the new sheet and left
- Front: fault 5, as above.
- Side: a small hook of ink at the tip of the toe where it meets the deck (fault 1).
- Back: a small pale wedge of deck inside the outline at the outer bottom corner of each heel, and a small notch where the two heel outlines meet (heel off the deck: fault 1). A tiny tick at the outer edge of the cuff on the kid. All were on the sheet before.
- Back: the thin line along the top edge of the cuff (new, see 6).
- Sole: thin blue slivers of trouser hem at the outer side of the kid's boots, as before.
- No new clipping seen.

## Tests on this code
- smoke 16 ok, 0 FAIL. body 30 ok, 0 FAIL. seats 38 ok, 0 FAIL. skid 52 ok, 0 FAIL. test/sizes.js is not on this branch (it is on branch test-sizes), so it was not run.
- Kit check, same rows as recorded at 665b0b6 (kit-table.txt): deck-walk FAIL, 385 steps, 32 clip pairs, deepest 21.7 cm, 18 joint lines, slide 10.4 cm, 0 errors. skid-off FAIL, 121 steps, 33 pairs, 33 cm, 0 joint lines, slide 0. door-sit pass, 211 steps, 0, 0, 0, 0. No number changed.
