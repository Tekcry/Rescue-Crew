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

## Grips: none fitted in step 4 (owner, 1 Jan: no move work before its gear is final)
The winch hook, wire, slide ropes and rings are being redrawn (branch winch-look) and the helicopter session is re-posing the strap, sill and hook hands. So every grip below is LEFT ON THE OLD BALL-HAND PLACEMENT until the winch look and the helicopter cards are released. Nothing is fitted, moved or re-measured on them. Step 5 starts only when the orchestrator says the winch look is live and merged.

Proposal for meanwhile: a hand that is HOLDING something is drawn as a neutral closed fist, the size of today's ball, on today's point. Open fingered hands only where nothing is held. One rule in the Figure ("is this hand pinned or told to hold"), no grip code.

| Hold (left as it is) | Open fingered hand there | With the closed fist |
|---|---|---|
| Doorway sill | worse than the ball: a flat glove floats 7 cm over the sill | sits on the sill as the ball does |
| Door post | not seen in my pictures | as the ball |
| Hook, strap and rings in the doorway | about the same as the ball | as the ball |
| Wire at the skid step, wire and hook hanging | worse: an open glove beside the wire, not round it | as the ball, with knuckles |
| Strop, slide rope | not seen close | as the ball |
| Hull climb, rails, RIB wheel (step 6) | flat palm about 10 cm off the steel, not measured | as the ball |
| Holding a casualty | fine open | open kept |
| Pilot's stick and collective | fine open, resting | open kept |
Not holds, fitted in step 4: arms hanging and ready, palms on the knees seated, palms on the floor, swimming stroke, carrying nothing.
Confidence: one kit run on the old branch with the OLD winch look, one frame per hold. The fist itself is not drawn yet: first picture of the build is the fist beside today's ball, and I stop if it is worse.

## Tools that read a hand as a ball (step 9), and what breaks
- Kit `check.js` and `clipping.js`: read the Figure's parts; a fingered hand must be measured by its pieces (palm, fingers, thumb), else "hand in X" numbers are a 6.5 cm ball that is no longer drawn. The old branch has this for `anim-audit.js` only; I port it to the kit's own copy in my worktree (never `rc-grip-rc`) and say so.
- `joints.js`: wrist angle is new; no limit line exists for it yet. Reported, not gated.
- `sea/hullclip.js`: stays a ball until step 6. test/hull-clip.js numbers are therefore the ball's.
- Kit strap slide (`handRadiusCm`): assumes a ball radius; reported as is.

## Tests (lighter gate: what the hand touches)
outfit, smoke, swimmers, seats, skid, seat-lock, pilot-seat, body, bodies, sizes (the hold tests only to prove no hand point moved), same.js trawler and sea storm 90, expert 100% on the helicopter missions. Kit: door-sit, skid-out, wire-hang, strop-hang, two-up, swim, against rc6. Frame time with five swimmers on this machine, before and after (about 1,150 triangles a hand; a tablet is not measured).

## Pictures I will show (all opened, clipping listed)
Every look's hands, main against build, close and at play distance: at rest standing and seated, swimming, carrying nothing, holding a casualty; and the closed fist beside today's ball on the sill, hook, wire and strop (old winch look, for comparison only, nothing fitted). Plus one sheet of the fire people proving they did not change.

## Hours
6 h agent time: port 1.5, outfit table 1, closed fist on holds 0.5, kit reading the real hand 1, pictures 1.5, tests 0.5.

## Decisions wanted
1. Closed fist on holds until they are re-fitted (my recommendation), or open hands everywhere.
2. Built on main v0.5.27 with or without the knee change.
