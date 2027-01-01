# Hang rebuild - hang-rebuild-rc1 (on main 13701c9f v0.5.49 + strop-gravity-rc1 c51e4547)
NOT FOR RELEASE. One rescuer alone and one casualty alone hang right. THE PAIR DOES NOT PASS MY GATE: see "The pair".

## What is built (js/storm/sim.js rings(), hangers(), plumb(); seats.js pairBody(); ships.js hookOn)
- Everybody who is lifted hangs by a strap of ONE length and their own weight. The strap is one stick with no give in it, from the hook to a small weight fixed to the trunk: the rescuer's chest ring (60 cm strap), or the two ends of the strop at the jacket's collar edge, as on the card (75 cm).
- The old ties are gone outside the basket: hook to both shoulders and neck (52, 46 cm), the two harness sets, the heads pushed apart, wireClear's push on the hook and head, the set lean of 23 degrees.
- While they hang the head is fixed to both shoulders: trunk, neck and head are one stiff piece.
- How far one person lies back is their weight: the ring comes straight over the middle of their weight, along the wire. Nothing sets the angle.
- Clip-on: the strap starts as long as the hook is far and is taken up at 6 m a second while the wire is slack (under 0.5 s from arm's reach), 1.8 m a second if it is tight.

## Measured (handover/tools/strop-gravity.js, log in strop/log.txt; pictures strop-views.jpg, opened)
| | Before (main + strop) | Now |
|---|---|---|
| Rescuer alone: strap drawn | 23 cm | 60 cm, straight, 0 cm in any body |
| Rescuer alone: ring to hook over 200 steps held | 34-52 cm (review session) | 60.3 to 60.3 cm |
| Rescuer alone: lean back, hook from the hips | set 23 deg | 32 deg; hook 1.01 m up, 0.53 m forward; hook 53 cm from the middle of the head |
| Rescuer alone: peak load going out of the door | - | 1.66 x weight |
| Casualty alone: straps drawn | 93 and 89 cm, bent round the head | 74 and 73 cm, straight, 0 cm in any body |
| On a deck before the lift | 106 and 121 cm | 70 and 53 cm (not longer than 75; slack, the hook hangs on them) |
| Pair: straps drawn | 51; 80 and 82 | 60; 76 and 79 (1 and 4 cm over) |
| Pair, still: casualty lower, leans | - | hips 24 cm lower, head 25 cm lower; rescuer 4 deg, casualty 6 deg; heads 69 cm apart centre to centre |
- (d) Who gives on a deck: the HOOK. With slack in the wire the hook comes to them. With the wire tight they are drawn to it.
- The hand can no longer reach the hook (77 cm away, arm 65): it holds the strap a little over half way up.
- For the clip-on builders: hook's bowl is 1.01 m above the rescuer's hips and 0.53 m in front (body of 1.2); chest ring at 0.50 up, 0.21 forward of the hips; strop ties at 0.60 up, 0.26 forward, 0.14 each side of the casualty's hips.

## Kit check (handover/tools/kit/check.js) - NONE PASS
- wire-hang (rescuer alone): FAIL, 2 pairs, 6.5 cm, 0 joint lines: the left hand and forearm in the spare strop it is holding. Nothing else. Picture rescuer-alone-four-views.jpg.
- strop-hang (pair): FAIL, 49 pairs, deepest 35.3 cm (hook in the rescuer's head while they swing), 6 joint lines (rescuer's hips twisted and thighs 60 deg out, legs round the casualty).
- two-up: FAIL, 58 pairs, 24.8 cm, 6 joint lines.
- Casualty alone: no kit scene exists; strop tool only.

## The pair - not done
- Built: both on their own straps, face to face, casualty 24 cm lower, rescuer's legs to the casualty's sides, right hand at their head, left on the strop, casualty's hands on their thighs. Jacket and vest fronts and heads solid to each other.
- NOT from gravity alone: each is held upright along the wire. Left to weight alone the one on the longer strap swings in under the other.
- Faults: in the kit scene the pair swings wide and the hook goes into the rescuer's head (pair-four-views.jpg shows it); limbs pass through each other; test/hoist.js fails 2 (pair wound in after the helicopter is thrown aside: 1.13 and 2.28 m of swing left in the last metres).
- The slow turn from rc1 is not carried over.

## Tests
0 FAIL: strop 25, skid 52, swimmers 29, line 25, seats 38, solo-winch 27, dive-stays 6; same.js trawler storm 90 identical. (All but strop and hoist were run before the last change, which only touches the pair.)
FAIL: hoist 13 ok, 2 FAIL (above). No test changed or retired.
Not done: door arrival pictures (they hang 44 cm lower under the hook; coming aboard passes in skid, seats, swimmers); seat-controls is not in this branch; no real-game stills.
