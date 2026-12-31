# Card: the hand, fitting-plan step 4 (helicopter missions first)

No code before this is accepted. Base: body-r1-rc6 (or rc5).

## Found first
Step 4 was already built once, on branch `body-fit` (3ab5def2, 0f63ad1d: 37 lines in index.html, js/main.js, js/storm/art.js, js/storm/sim.js), before the card rule. It was never released. This card is a port of that, not a new build. I ran the kit on that branch to see a fingered hand on today's grips: `handover/pictures/body-fit/hand4/unfitted-grips-*.png` (opened).

## What step 4 changes
- `index.html`: one script tag, `js/hand.js` from branch `shared-hand`, untouched.
- `Figure`: ball hand, thumb ball and cuff rod replaced by the approved hand at 1.25x on a wrist. Glove by look: flight (pilot, crew), rescue shape in the look's own glove colour (swimmers, casualties), bare (skin colour, thin skin-dark outline).
- The sim's hand point stays where it is and becomes the middle of the palm. Wrist 6 cm x scale back along the forearm; forearm drawn elbow to wrist, narrowing, soft band at the cuff.
- Rest poses: loose hand when the arm hangs; palms on the knees on a bench seat; palms on the floor in a floor sit.
- `js/outfit.js` mirrors it (test/outfit.js demands table = Figure).
- No sim change except the seated hand targets (`poseSit`), so lockstep is checked, not assumed.

## What it leaves
- Fire mission: every Figure built there keeps the ball (firefighter, medic, para looks too). Space and Dead Air: own art, untouched.
- Baked bystanders (`Scenery.person`) keep the ball.
- No grip turns the hand to what it holds or shuts the fingers. That is steps 5-7, one card per grip.

## Per grip, fingered hand on today's placement (from the pictures)
| Grip | Verdict | What it looks like meanwhile |
|---|---|---|
| At rest standing, bench, floor | fine | rest poses are part of step 4 |
| Doorway seat, hands at the hook | fine | loose half-shut gloves in front of the chest, as the ball today |
| Doorway seat, hand on the sill | MUST re-fit in this release | the point is a ball's half height over the sill: a flat glove floats 7 cm above it. One constant in `doorBody` (wrist down 7 cm). Proposed inside step 4; tests seats, skid, step |
| Skid step, hand on the wire | acceptable | open glove lying against the wire, not round it. Shows more than a ball did; first grip of step 5 |
| Winch hook, wire, strop (hanging) | acceptable | hands sit up behind the helmet as today (kit: head in hand 23 cm; ball today 33 cm). Not worse, not good |
| Holding a casualty (two-up, strop, carry) | fine | gloves meet behind the casualty's back, fingers overlapping |
| Casualty into the cabin | acceptable | hands mostly hidden; hand jumps 17 cm in one step, same as today |
| Swimming, tow | fine | open hand reads as a stroke; mostly under water |
| Hull climb | acceptable, not measured | flat palm about 10 cm off the steel where the ball touched it. Small at play distance. Step 6 |
| Pilot's stick and collective | fine | hands rest on the grips open (the shut grip was card 1, not part of this) |
Confidence: from one kit run on the old branch, one frame per grip opened close. I will redo this table from the real build and stop if any "acceptable" turns out worse than the ball.

## Tools that read a hand as a ball (step 9), and what breaks
- Kit `check.js` and `clipping.js`: read the Figure's parts; a fingered hand must be measured by its pieces (palm, fingers, thumb), else "hand in X" numbers are a 6.5 cm ball that is no longer drawn. The old branch has this for `anim-audit.js` only; I port it to the kit's own copy in my worktree (never `rc-grip-rc`) and say so.
- `joints.js`: wrist angle is new; no limit line exists for it yet. Reported, not gated.
- `sea/hullclip.js`: stays a ball until step 6. test/hull-clip.js numbers are therefore the ball's.
- Kit strap slide (`handRadiusCm`): assumes a ball radius; reported as is.

## Tests (lighter gate: what the hand touches)
outfit, smoke, swimmers, seats, skid, step, seat-lock, pilot-seat, hoist, strop, carry, body, bodies, sizes, same.js trawler and sea storm 90, expert 100% on the helicopter missions. Kit: door-sit, skid-out, wire-hang, strop-hang, two-up, swim, against rc6. Frame time with five swimmers on this machine, before and after (about 1,150 triangles a hand; a tablet is not measured).

## Pictures I will show (all opened, clipping listed)
Every look's hands, main against build, close and at play distance: at rest, on the sill, on the hook, on the strop, holding a casualty, swimming. Plus one sheet of the fire people proving they did not change.

## Hours
6 h agent time: port 1.5, outfit table 1, sill re-fit 0.5, kit reading the real hand 1, pictures 1.5, tests 0.5.

## Decisions wanted
1. Sill re-fit inside step 4 (my recommendation) or the sill hand left floating until step 5.
2. Base: rc6 or rc5.
