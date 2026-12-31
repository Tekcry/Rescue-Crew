# Hand step 4, hand-4-rc1 (on main 8f069b49 = v0.5.28, plus the knee pads)

## What it is
- The approved hand (js/hand.js, untouched) on every figure with the approved body, 1.25x: flight glove (pilot, crew), rescue glove in the look's colour (swimmers), bare skin hand with a thin skin-dark outline (casualties). Forearm narrows to the wrist; a soft band where the sleeve ends.
- Rest: loose open hand when the arm hangs or swims; palm flat on the thigh (bench) and on the floor (floor sit), hand point 6 cm lower there for the approved body only.
- Holds: NOTHING fitted, moved or re-measured. A hand that holds is a plain closed fist on today's point: poses sill, skid, hang, swing, climb, jam, ride, flare, pilot, crew; anyone in the doorway or on the skid; the hull climb.
- Unchanged: everybody on the old skeleton (fire mission, space) keeps the ball; baked bystanders keep the ball; dog.
- Code: index.html 1 line; js/storm/art.js (Art.hand1, Figure.arms, hand frame in update); js/storm/sim.js 4 lines (palm, fist, two hand heights); js/outfit.js makes its hands with Art.hand1.

## Per hold, from the real build (rc1/in-game-*.png, opened)
| Hold | Verdict | Seen |
|---|---|---|
| At rest standing, floor sit | fine | open glove, flat palm on the floor |
| Doorway, hands at the hook | fist | reads as hands closed at the chest, as the ball did |
| Doorway sill | fist, NOT SEEN | no scene of mine has a hand on the sill itself. By the numbers the hand point is 12.6 cm over the sill and the fist is about 5 cm half-high: it would float about 7 cm. No picture to show; needs one from the helicopter session's seated pose |
| Skid step, hand on the wire | fist | closed on the wire, better than the ball |
| Hanging on the wire | fist, not good | hands up behind the helmet as on live (kit: head in hand 27 cm, live 33) |
| Holding a casualty (two-up) | fine | open gloves meet behind the back |
| Casualty into the cabin, hull climb | acceptable | hands small or hidden; as live |
| Swimming | fine | open hand in the stroke |
| Pilot's controls | fist | fists where the ball was |

## Clipping I can see
- Standing: the open hand lies against the front of the thigh, touching, not through.
- Wire: both fists inside the helmet rim, as the balls are on live.
- Swim: hand passes through the head in the stroke (kit 20.6 cm; live 18.2).
- Skid-out: upper arm in right hand 2.4 cm for one step (live 0).
- Bare hands are much smaller than the old ball; the sleeve band is the shirt's colour.

## Tests, 0 FAIL, exit 0
outfit (now loads js/hand.js: listed edit, stricter), smoke, swimmers, seats, skid, seat-lock, pilot-seat, body, bodies, sizes, hoist, strop, carry, fire.js storm 1, same.js sea and trawler storm 90.
Fire people (old body): every drawn point, placing and colour hashes the same as v0.5.28.
Kit: door-sit pass; skid-out 1 pair 2.4 cm, 3 joints; swim 13 pairs 20.6 cm; two-up 64 pairs 29.4 cm (rc4: 0 / 15, 18.2 / not run).

## Pictures (all opened)
rc1/hands-swimmer.png (v0.5.28 against build, six poses, three views), rc1/hands-looks.png (ten looks), rc1/far-hands-*.png (play distance), rc1/in-game-doorway-skid-casualty.png, rc1/in-game-holds.png.
Limits of the sheets: the tool poses "doorway" and "on the wire" without a helicopter or wire, so the hands end up at the face on both sides; judge those two from the in-game pictures. The tool builds fire1 and walker1 on the approved body, so they show fire and suit gloves that the game does not draw.

## Not done
- Kit by-pieces reading: one line in my copy of handover/tools/anim-audit.js (a real hand is boxed, not a ball). Not each finger.
- Frame time not measured. Expert run not run (light gate). Far play-distance sheets generated and opened only at sheet size.
- No in-game picture of bench-seated palms; from the tool only (floor sit).
