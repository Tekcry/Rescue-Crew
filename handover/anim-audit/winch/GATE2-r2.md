# Winch look ALONE - Gate 2 report, round 2 (1 Jan 2027)

Branch `winch-look`, worktree `C:\Users\Micha\RescueCrew\rc-winch`, cut from main c42aa65b. Nothing pushed. Tag `anim-audit-winch-r2`.
Answers the verdict on `anim-audit-winch-r1` (NOT ACCEPTED, `feedback\reviews\anim-audit-winch-r1.md`). Card: `CARD.md` in this folder (accepted after the fact: E short 0.9 m arm, D option 1).

## What is on this branch
Game diff against main: `js/storm/art.js` (E: arms, braces, rings; rope drawn from its ring), `js/storm/ships.js` (D: bag from the door, made fast when taken), `js/main.js` (2 lines: one more line segment, drawn from the sill while the top is at the door). Nothing else.
NOT on it: any cards 1+2 code, the dive-wire change in `sim.js`, the new hook, wire and strap look (those are on anim-audit with cards 1+2). Main's hook, wire and line sizes are kept.

## The six faults of the verdict
| # | fault | state |
|---|---|---|
| 1 | `test/line.js` 4 FAIL on the tag | GONE here: 25 ok, 0 FAIL. The failures came from the higher hook of cards 1+2, which is not on this branch. |
| 2 | not the look alone | DONE: cut from main, E and D only. D separated cleanly (one conflict in `main.js`, main's sizes kept). |
| 3 | middle slide rope through the stowed hook and bumper | NOT BUILT - figures sent, ruling awaited. Wire x 2.92 z 0; middle rope x 2.75 z -0.02 = 17 cm apart; hook stowed 1.0 m under the winch. Clear needs about 26 cm = rope and ring 18 cm toward the forward seat. The rope is the simulation's slide line (`sim.js` 399, 405), so the anchor must move with the ring. |
| 4 | top of the line in mid-air 0.5 s after the take | FIXED: made fast to the hook in the same step it is taken; the stretch from the skid step to the hook is let out with it so the line does not snap. Probe: "top on the hook 0.00 s after the take". Still a DEPARTURE (allowed until card 6): no winch operator and no hand at the sill - the line starts at bare metal (sheet pages 2, 21, 22, 28). |
| 5 | line against the aft float and skid step: through or over? | MEASURED: OVER, never through. `handover/tools/line-float-probe.js`, output `line-float-probe.txt`, rescuer 0, -3 and +3.5 m along the helicopter: nearest 117 cm to the forward float, 169 cm to the aft float (surface to surface). It is 4 cm inside the simulation's skid box for the first 0.1 s as it leaves the sill (the sill overhangs that box). Floats measured as drawn: `pill(.15,.75)` at model (1.2, -1.6, -1.62 / 1.72), scale 1.5. |
| 6 | arms 2.5 cm, card says 3.8 | NOTHING TO BUILD: they are 3.8 cm. The tube radius is .0127 in the model's scale, the model is drawn at 1.5: 1.9 cm radius = 3.8 cm across. The "2.5 cm" in the first report was the model-scale figure - my error in the report, not in the build. |

## Kit (`r2/check.log`, records `r2/run-*.json`)
| scene | result | pairs | deepest | joint lines |
|---|---|---|---|---|
| door-sit | pass | 0 | 0 | 0 |
| line-door | FAIL | 9 | 24.2 cm | 2 |
| slide-rope | FAIL | 29 | 33 cm | 4 |

- slide-rope is IDENTICAL on main: 29 pairs, 33 cm, 4 joint lines, the same six listed lines (`r2/slide-rope-on-main.txt`, run on a `git archive` copy of main). The new parts add nothing to it.
- line-door has no run on main (the scene needs the door drop). Its 9 pairs are all the rescuer's own swimming and hauling pose in the water (head in hand, forearm, upper arm; torso and thigh in the left hand) - none is the line, the bag or the helicopter. Not fixed here: that pose is not winch look.
- The new parts (arms, rings, line, bag) are NOT parts the clipping tool measures. Item 5 is measured by the probe instead.

## Review sheet: 34 pages, all 34 opened by me (`r2/sheet/review-01..34.jpg`)
What the pages show:
1. Pages 2, 21, 22, 28: the bag goes out over the sill and falls; the line runs from the sill straight down past the skid step, in front of the skid. No hand, no operator (departure, item 4).
2. Pages 3, 4, 5, 23 (the take, steps 108-118): the top is on the hook in the first pictured step after the take; the line runs from the hook out and down, clear outside the float in the side view. The hook is pulled 20-30 cm toward the rescuer by the line, as on main.
3. Pages 6-10, 29: line held, from the hook. Unchanged behaviour.
4. Pages 11-18, 24, 30-33 (slide-rope): the move's own faults, same as main - hands and forearm in the head 27-33 cm, right elbow bent backwards 107 deg at the start, the back view's camera is under the cabin floor (dark, a picture fault). Nothing of this is new.
5. Pages 19, 20, 25, 26 (door-sit): main's own look, unchanged.
6. NO page of this sheet shows the arms and rings: all four views of the three scenes cut the door head off. They are shown in `r2/arms/` (rope-anchor scene, run on this branch) - see below.
No clipping of the new parts seen in any picture, with the one known exception of item 3 (middle rope through the stowed hook), which these three scenes do not picture.

## Arms and rings (E)
Scene `rope-anchor` (three go down their slide ropes in turn), run on this branch; four pictures opened by me: `r2/arms/front-0060.jpg`, `other-0100.jpg`, `side-0100.jpg`, `back-0100.jpg`. Log `r2/arms/check.log`.
- Both arms, each with its brace and a steel ring under the end, are there at the head of the door, forward and aft, from outside, from above and from inside. Each end rope starts at its ring. The middle rope starts at its ring under the drum.
- They are 3.8 cm (item 6) and still read thin, like rods, beside the 30 cm drum and the 7 cm ropes of main. Said so the reviewer can judge it against the owner's sheet; nothing changed.
- FAULT, known, item 3: in `front-0060` the middle rope and the winch wire are one line - the rope runs down through the stowed hook. Not fixed, ruling awaited.
- In `back-0100` the two end ropes lean away from plumb below their rings: each runs to where its foot lies on the deck, and the forward one is in a rescuer's hands. As on main; the ring only moved where the top is.
- The scene's lists (265 pairs, 32.2 cm, 61 joint lines) are the slide move itself - heads through the sill and the skid step on the way down. Not the new parts, not touched here. On anim-audit the same scene gave 203 pairs; main's slide is the older one.

## Tests (this branch, no test file edited)
- `test/line.js`: 25 ok, 0 FAIL (main: 0 FAIL). Run three times as the line code changed.
- `area.js heli --jobs 1`: 15 ok; 4 listed as FAIL only because this new worktree has no `node_modules` ("Cannot find module 'playwright'"); 1 absent (`winch-pose` is not on main). Log `r2/area-heli.log`.
- Those four re-run by hand with `NODE_PATH` set to rc-audit's modules: `pilot-seat` 8 ok 0 FAIL, `seat-wheel` 5 ok 0 FAIL, `joints door-sit seat-to-skid swim` exit 0, `smoke` exit 0.
- Lockstep in that run: sea and trawler, full crew and one person plus AI: 4 ok.
- Rest of the suite: not run on this branch.

## Not done, not claimed
- Item 3 (middle ring and rope), awaiting the ruling.
- The take with a hand on the line at the door: no operator is drawn until card 6.
- The line with the hook more than 5 m down starts at the hook, as on main (a change from the card, said in the first report).
- Arms against a raised signal arm or an end-seat mover's wire: not pictured.
- Not tested: iPad, real controller, real online game, by ear.

## Hours (agent running time)
This round: about 1.2.
