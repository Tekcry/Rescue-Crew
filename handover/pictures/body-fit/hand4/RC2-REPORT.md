# Hand step 4, hand-4-rc2 (on v0.5.29 + boot 1 rc4)

Replaces hand-4-rc1, whose report looked at winch and doorway holds. Owner, 1 Jan: nothing on the winch, hook, wire, strop, ropes, rings, sill or door post. Those pictures and the per-hold table are removed. The code is the same as rc1 plus the merge.

## What it is
- The approved hand (js/hand.js, untouched) at 1.25x on every figure with the approved body: flight glove (pilot, crew), rescue glove (swimmers), bare hand with a thin skin-dark outline (casualties). Forearm narrows to the wrist; a soft band where the sleeve ends.
- At rest: loose open hand standing, walking, swimming, treading water; palm flat on the thigh or the floor when seated.
- On every hold the hand is a plain closed fist at exactly today's position. Nothing adjusted, nothing checked. One frame so the owner knows how it looks meanwhile: rc2/fist-on-the-wire-meanwhile.png.
- Unchanged: fire mission and space (old skeleton keeps the ball), baked bystanders, the dog.

## Pictures (opened)
- rc2/hands-looks.png: eight looks, five rest poses, v0.5.29 above, build below, close.
- rc2/far-hands-looks.png: the same at play distance.
- rc2/hands-swimmer.png, rc2/far-hands-swimmer.png: swimmer 1, three views.

## What I see in them
- Bare hands are much smaller than the old ball. At play distance a casualty's hands are a few pixels: they read as hands, but small. This is the approved size (1.25x); say if it should be bigger.
- Standing: the open hand lies against the front of the thigh, touching, not through.
- Treading water: the swimmer's open hand passes in front of the chest harness.
- Seated on the floor: palm flat beside the hip, on the floor.
- At the controls: fists where the balls were.
- The sheet's "at the controls" row is the pose without a cockpit.

## Tests, exit 0
outfit (now loads js/hand.js: listed edit, stricter), smoke, swimmers, same.js sea and trawler storm 90.

## Not done
Frame time not measured. No in-game picture of bench-seated palms. Kit reads the hand as a box, not per finger. The hold tests and fire test passed on rc1 before the merge and were not re-run.
