# Body release 1, reworked - Gate 2 re-report, THIRD round (1 Jan 2027)

**READ THIS SECTION FIRST.** It is written by the session of 1 Jan (no context of its own; started 00:10). Everything below the line "SECOND ROUND" is the 31 Dec report, kept as the record of faults 1 to 14 and A1 to A7; where this section and it differ, this section wins. Marked NOW = run or opened by this session on the tree named in A0.

Nothing here was tested on a phone, tablet, controller, online or by ear. All numbers are tool output.

## A0. Which tree

- Branch `body-fit-r1b`. Game and test files: commit **3ad0543** = main 961469a (v0.5.24, live) merged in (clean, no conflict) + candidate 826a85c (A2). Later commits add only logs, pictures, probes and this file: `git diff --stat 3ad0543 HEAD -- js test index.html` prints nothing.
- Tested tree: `git archive 3ad0543` unpacked. Main side: `git archive main` (961469a) unpacked.
- `git diff --stat main 3ad0543 -- js test index.html`: `js/fire/sim.js` 4, `js/scenery.js` 2, `js/space/sim.js` 2, `js/storm/art.js` 46 +-, `js/storm/ships.js` 2, `js/storm/sim.js` 37 +-, `test/swimmers.js` 6. **`js/storm/limp.js` is no longer changed** (A2).

## A1. The fail lines, each against main (job set by the orchestrator)

First on r1b merged with main 58dbffa (df3b63f, before the candidate), main beside it, same hour, logs `handover/pictures/body-fit/r1d/trace/tip-*.log`, `main-*.log`:

| test | main 58dbffa | build before the candidate | verdict |
|---|---|---|---|
| hull-climb | 38 ok 1 FAIL "squall: with somebody in hand there is no climb" | the same line | same on main |
| hold | 3 ok 1 FAIL "on a flooded roof never took it" | the same line | same on main |
| deadly | 31 ok 2 FAIL ("swung round into somebody", "handed in over the rail") | 29 ok 5 FAIL: those 2 + "could not get them over the shoulder", "at the head of the stairs: down them, 0.8 m lower, hurt 0.00", "the AI waits 13 s at flame it knows of" | **3 lines build only** |
| plights-fire | 34 ok 0 FAIL | 33 ok 1 FAIL "and still 0.67 m/s" | **build only** |
| basket | 55 ok 0 FAIL | 52 ok 3 FAIL "one rescuer can only drag them 0.6 m in 4 s", "the strop goes on slowly 10.0 s", "the basket takes them straight away 10.02 s" | **build only** |
| limp | 11 ok 1 FAIL "still at rest: 0.50 m/s" | 12 ok 0 FAIL | main fails |
| swimmers | 27 ok 0 FAIL | 27 ok 1 FAIL (float block seed 1, 30 frames, needs over 30) | build only, ruled KNOWN 31 Dec |
| collapse | 28 ok 0 FAIL | 27 ok 1 FAIL "a sensible number at once ... 3.94 ms a step" | timing line under load: COLLAPSELINE |

So seven lines were real regressions of the build. Traced by swapping single files into copies of the build (logs `trace/bisL-*.log`, `cand-*.log`):

1. **basket 3 = one rule of the limp tuning (0d6d75f), the limb speed cap** ("nothing limp moves faster than 8 m/s against its own trunk"). Probe `handover/tools/body/probes/deck-casualty.js` (the basket test's own setup, positions printed): on the tanker deck the cap catches both knees as a hurt casualty goes down (22 hits at 8.1 to 9.6 m/s in the first 1.5 s), and instead of slumping where they stood (main: hip 0.1 m from the spot, 1.1 m from the rescuer) the body topples flat sideways, hip 0.5 m and head 1.5 m from the spot, the head over the edge of the 30 cm raised walkway, 1.86 to 2.0 m from the rescuer: out of one rescuer's reach, so no tow, no strop, no basket. With only that rule removed: basket 55 ok, but `limp.js` 3 FAIL again (rest 0.53, flies 21.1, drag).
2. **deadly 3 + plights-fire 1 = the approved skeleton together with the new limp rules INSIDE THE FIRE MISSION.** Fire bodies on the old skeleton with main's limp rules: deadly 31/2 and plights-fire 34/0, exactly main. New skeleton with main's limp rules: deadly 6 FAIL. Old skeleton with the new limp rules: deadly 3 FAIL. The fire mission's lifts, stairs and AI were never fitted to the approved body (fitting plan step 7).
3. Five gentler caps tried (knees left out; cap 10; cap 12; knees alone at 12 or 16; the 8 kept only for a carried or dragged body): each turns one test green and another red by 0.2 m or less (`limp.js` drag line 5.5 / 4.1 m against a limit of 1.2 m apart; deadly up to 7 FAIL). The limp rules sit on their limits, as sections 2 and 7 of the earlier work found. Tuning stopped.

## A2. The candidate (826a85c) - WAITING ON THE ORCHESTRATOR'S RULING

Two game lines and one file:
- `js/fire/sim.js`: both `new Doll(...)` of the fire mission get `old: 1`: fire-mission bodies keep the skeleton they have on main, exactly as space and Dead Air do (`js/space/sim.js`) until their own fitting step.
- `js/storm/limp.js`: main's file again. The tuning of 0d6d75f is out.

What it costs, plainly:
- **Reverses ruling 0 of 31 Dec** ("limp tuned for the approved body, all of limp.js ok"). `test/limp.js` is a fire-mission test; on the candidate it reads LIMPLINE (main: 11 ok 1 FAIL, rest 0.50).
- **Fire-mission people keep the old proportions** until the fire fitting (step 7, about 5 h). A look point: the owner approved the body on swimmer, pilot, adult and kid sheets; he ordered helicopter missions first (31 Dec 11:40).
- Section 2 below (limp strip, limp table) describes the tuned rules and no longer holds; the strip is not retaken (it would show main's fire mission).
- The approved body's passed-out and hurt bodies in the HELICOPTER missions now use main's limp rules. Measured NOW, probe `probes/deck-casualty-rest.js`, a hurt casualty going down on the tanker deck, six seeds, main beside the candidate (`trace/storm-limp-probe.txt`): at rest after 11.5 s main 0.14 to 0.48 m/s against its own hip, candidate 0.16 to 0.47; one seed in six on each has one limb point thrown at about 10 m/s while settling (main seed 9 elbow 10.3; candidate seed 2 hand 9.5); head, hip and feet lie on the deck (head centre 0.54 = floor 0.30 + its radius) except candidate seed 4, where the head lies over the edge of the raised walkway on the lower deck (floor 0.00 there, checked with the deck's own `floor()`), not in it. No picture strip of this yet.

