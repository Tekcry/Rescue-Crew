# Hand step 4, hand-4-rc3 (on v0.5.29 + boot 1 rc4)

Answers the review of hand-4-rc1 (feedback/reviews/hand-4-rc1.md). rc2 is withdrawn: it did not carry the fix.

## Fault fixed: the forearm trailed the hand by one frame
- Cause, as the reviewer named it: js/storm/art.js update placed the limbs before it worked out the wrist. The wrist block now runs first.
- Reviewer's script feedback/reviews/hand-4-rc1/forearm-lag.js on this tree (rc3/forearm-lag.txt): hovering 0.0 cm, flying 30.3 m/s 0.0 cm, for swimmer, pilot, crew, skipper, deckhand. Was 50.5 cm at 30 m/s.
- The same fault is why my earlier sheets showed hands with no forearm, which I did not list. The sheets are redrawn; the arm is joined to the hand in every cell.

## What the build is
- The approved hand (js/hand.js, untouched) at 1.25x on every figure with the approved body: flight glove, rescue glove, bare hand. Open and loose at rest, walking, swimming, treading; palm flat when seated.
- On every hold: a plain closed fist at exactly today's position. Nothing adjusted, nothing checked (owner, 1 Jan). One frame: rc3/fist-on-the-wire-meanwhile.png (taken on rc1; the hold code is unchanged).
- Unchanged: fire mission, space, baked bystanders, the dog.

## Pictures (all opened)
- rc3/in-game-flying.png: in the game, helicopter flying at 33 m/s. Pilot at the controls from ahead and from the right; people on the benches; the one sat on the floor. Arms joined to hands in all four.
- rc3/hands-looks.png, rc3/far-hands-looks.png: eight looks, five rest poses, v0.5.29 above, build below, close and play distance.
- rc3/hands-swimmer.png, rc3/far-hands-swimmer.png: swimmer 1, three views.
- New kit scene for the flying frame: handover/tools/kit/scenes/hand-rest.js.

## What I see, clipping listed
- Pilot: fists on the stick and lever, arms joined. Kit lists the pilot's left shin and thigh 12.6 and 12.4 cm into the seat fittings: legs, not hands; not compared with live.
- On the floor: palm flat on the floor beside the hip, arm joined. Kit lists their feet and shins 8 to 9 cm into the cabin floor: legs, not hands; not compared with live.
- Benches: palms flat on the thighs. In the wider view the hands lie at the knee end of the thigh.
- No hand or forearm pair is in the kit's clipping list for this scene.
- The crewman sits at the winch, so there is no close picture of them (winch holds are not pictured). They are seen small behind the pilot.
- Bare hands are much smaller than the old ball; at play distance a casualty's hands are a few pixels (the approved 1.25x).
- Standing, the open hand touches the front of the thigh. Treading water, the swimmer's open hand passes in front of the chest harness.

## Tests, exit 0
outfit (loads js/hand.js: listed edit, stricter), smoke, swimmers, same.js sea and trawler storm 90.

## Not done
Frame time not measured. The kit reads the hand as a box, not per finger. Fire and seat tests passed on rc1 and were not re-run. The hand-rest scene fails the kit's lists on the leg clipping above.
