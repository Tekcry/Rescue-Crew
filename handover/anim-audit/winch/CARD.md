# Winch look, the remainder - card for Gate 1 (1 Jan 2027). Gear art. No legs, feet or fins in any beat.

Owner's sheet (opened): `rc-joints/handover/pictures/owner-sheets/winch-look-1-gear.jpg`. Approved as proposed: A steel double hook, B 3 cm grey wire, D guide line 1.8 cm with a 24 cm bag "lowered from the door", E "an arm and ring for each rope", F grey drum.

## Already in the game on anim-audit 9c21605 (read in the code, seen in the kit pictures of cards 1+2)
- A hook: `Art.hook()` in js/storm/art.js. B wire 3 cm grey: js/main.js:44. F drum grey: art.js hoist line.
- D, in part: the line is already 1.8 cm and the bag 24 cm (js/main.js:45). NOT done: it still starts at the hook.

## E. Arm and ring for each slide rope (art only, nothing in the rescue reads it)
- Today: each rope starts at a point in the air, 2.75 m out from the centre line, 1.2 m above the sill (y 0.36), 0.9 m outboard of the door's head rail and 1.1 m below it, held by nothing (art.js `SlideRopes`, anchor `2.75, sill.y + 1.2, sill.z`).
- Build: for the forward and aft seats (z -1.04 and 1.10), a yellow tube arm 3.8 cm thick rooted on the door's head rail (x 1.85, y 1.42 in metres), running 0.9 m out to x 2.75, with one thin brace back to the rail like the winch arm's braces, and a steel ring 11 cm across under its end. For the middle seat no new arm: a ring under the winch drum at x 2.75, as the sheet's footnote says.
- The rope's top moves UP to the ring (y 1.23 at the arms and 1.46 under the drum, from 0.36). It stays at x 2.75 and at each seat's z, so where people slide and land is unchanged. `ropeTo()` in sim.js is not touched.
- CORRECTED 05:14: my first figures here were in the helicopter model's own scale (two thirds of a metre). In metres the arm is 0.9 m, a short arm as on the sheet. No departure.
- Checks: kit pictures front/side/back/other with a rope out in each of the three seats and with none; arm against heads, raised signal arms, the wire to an end-seat mover (clip tool, heli parts); seats.js, skid.js, lockstep unchanged by construction but run.

## D. Guide line "lowered from the door" - needs a ruling before any code
- Today (js/storm/ships.js `guide()`, `guidePull()`): the line's top end IS the hook. The bag drops from under the hook; a swimmer who takes the line hauls the hook to them with it (force up to 430 N on the hook), and it snaps at 3.6 m of stretch. That haul is gameplay.
- Research: HOIST-TECHNIQUE.md:159 "a weighted light line on a weak link, lowered first" - the weighted end goes down first from the door, the helicopter end is made fast to the hook. So "from the door" and "pulls the hook" are both true in the real method, one after the other.
- Option 1 (recommended): the real order. On the line press the crewman drops the bag from the door sill beside their seat; while nobody holds it the line's top is at the sill, in the crewman's hand (line drawn door to bag, as on the sheet). When a swimmer takes it, the top is clipped to the hook and from then everything is as today (haul, snap, wind-in). Moving the top from the sill to the hook: 0.5 s when the hook is within 3 m of the door; if the hook is already further down the wire, the top runs down the wire to it at 12 m/s. Simulation change in `guide()` (one anchor point that is the sill or the hook), deterministic, both crew shapes re-run for lockstep. The crewman's arm: hand out to the sill while it pays out - upper body only.
- Option 2: look only, nothing more built: thickness and bag are done; the line keeps starting at the hook. Differs from the sheet's bottom row.
- Option 3: the line belongs to the door for good and never pulls the hook. Removes the haul. Owner's kind of decision; not proposed.

## Hours (agent time)
E 1.5. D option 1: 2.5. Report with kit and area run: 1. Total 5 (3 if D is option 2).

## "Before" pictures, taken 05:09 on 1628078 (game code 9c21605)
- New kit scene `handover/tools/kit/scenes/rope-anchor.js`: three in the doorway over a tanker's deck, each goes down their own rope in turn; four views close on the head of the door. Run: `handover/kit-out/winch-before/`, table copied to `before/table.txt`.
- Opened: review-1.png, `before/front-0060.png`, `before/other-0100.png`. They show each rope starting in the air at about chest height of a seated person, a little outboard of the sill, held by nothing; the door's head rail is 0.6 m above that. The arm goes from that rail.
- NOT part of this card, found by the run and only listed: the slide itself fails the kit - 203 clipping pairs, deepest 31.5 cm (head and torso through the door sill and the skid step as each person leaves the seat), 48 joint lines (feet jumping 24-25 cm in a step). That is the "dive and slide rope from the seat" move, which has no accepted card yet. The other 17 sheet pages of this run were not opened; they show that move, not the anchors.

## E BUILT AS WIP 05:11 (art only, js/storm/art.js, 3 edits, commit fcd31e6) - before the card is accepted, because nothing else was open to me; one revert takes it out
- Pictures `after/front-0060.png`, `after/other-0100.png`, `after/side-0100.png`, `after/back-0100.png`, all four opened: both arms with brace and ring read at the head of the door from outside, from aft and from inside; each rope hangs from its ring; the middle rope from a ring under the drum. Kit rope-anchor lists are IDENTICAL to before (203 pairs, 31.5 cm, 48 joint lines: all the slide move's own), errors 0.
- Seen and NOT fixed: the middle rope runs 17 cm inboard of the winch wire and, seen from inside or outside, straight through the hook and its bumper when the hook is wound up (`after/back-0100.png`). It did before as well (`before/front-0060.png`); it shows more now that the rope starts higher. Moving that rope moves where the middle seat slides: simulation, needs your word.
- The arms and rings are not in the clipping tool's list of helicopter parts: nothing measures a body against them. By the pictures they are above every head in the doorway.
- Not run on this: the area tests (art only; they go with the Gate 2 report). The other 76 pictures of the run were not opened.
- Sheet pages of the after run opened so far: review-1 (before run) and review-2 to review-9 of `handover/kit-out/winch-e1/` (steps 26, 40, 67, 73, 78, 94, 100, 120, four views each): arms, braces and rings the same in every one, nothing through them. Pages 10-19 NOT opened yet.
- For part D: `test/line.js` covers the drop, the take and the haul of the guide line. Option 1 must leave it passing untouched; it goes in that report.
