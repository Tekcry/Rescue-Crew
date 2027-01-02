# cloud/tools: status

DONE 1: db6d5862

## Job 1: what every asset costs
- `handover/tools/assets.js` names every model, effect, material and texture after the code that makes it (plain words in `assets-names.json`), in all seven missions and on the title page. All of them in 107 to 134 s on this machine, which has 4 cores and no graphics card; a machine with a card was not tried.
- `test/asset-budget.json` and `test/asset-budget.js` (30 s). Proven on a copy of the game with a box added to the helicopter and three loose balls: it names both and fails. Two runs give the same counts.
- The budgets hold what is in the scene wherever the camera looks (pieces, draws with all of it shown, shadow, water, triangles, kB), not the draws of one picture: those change whenever the camera or the AI does.
- `node test/smoke.js` (v0.5.93, SOFT=1): all 15 pass. With SOFT=1 it leaves out its menu part (the longest frame while turning through the rescues), so that was NOT checked. No game file was changed.

Ten worst. Waste is in draw calls that need not be made, at the worse of two moments (2 s in, and at work), one player, Storm, 1920 x 1080:

| | Asset | Worst in | Waste | Picture / shadow / water draws | What to do |
|---|---|---|---|---|---|
| 1 | People at sea, body and clothes | tanker | 188 | 117 / 93 / 0 | 62 of the 117 are under 3 dots across and 44 are hidden: simpler far away, one shape for the shadow |
| 2 | People at sea, limbs | tanker | 131 | 92 / 74 / 0 | the same |
| 3 | Fire building doors | fire | 124 | 80 / 84 / 0 | 74 of 80 hidden; 75 materials of their own, most of them the same: share, then join |
| 4 | Oil rig | rig | 121 | 67 / 59 / 63 | 66 materials, only 13 different: share, then join |
| 5 | Flood town buildings | flood | 120 | 56 / 37 / 89 | join by material; join for the water map |
| 6 | People at sea, eyes and face | tanker | 107 | 90 / 48 / 0 | 85 of 90 under 3 dots across: leave out from far away |
| 7 | Street at the fire | fire | 76 | 12 / 7 / 0 | 1.04 million triangles, drawn while standing indoors; 39 MB |
| 8 | People at sea, small parts of the kit | tanker | 58 | 46 / 35 / 0 | leave out from far away |
| 9 | Floating wreckage | rig | 52 | 30 / 30 / 0 | 16 hidden; join for the shadow map |
| 10 | Upturned trawler | trawler | 49 | 32 / 24 / 24 | 18 materials, 16 different: share, then join |

Rows 1, 2, 6 and 8 are one thing: everybody at sea is drawn in full at any distance. Together that is about 484 of waste on the tanker.

Not covered: the two space stations were looked at only from inside the rescue ship, so what is drawn in their rooms and outside is counted in the scene but not in a picture. Draws on screens of another size differ in "tiny" only: an iPad shows more dots, so fewer things are under 3. Processor times (`--times`) name only what the asset's own file moves; what js/main.js moves itself has none.

DONE 2: fa2559ff

## Job 2: three tools that save checking time
- a) `node handover/tools/replay.js <report> <folder A> <folder B>`: plays the report on both at once and 3 s past its end. Prints the first step where bodies differ and whose (or "never"), errors with file and line, and the first event that differs. Proof, `test/replay.js` (86 s): a report made with the game's recorder, against copies with a crash put in at step 700, a nudge at step 400 and a list emptied: all 6 lines ok.
- b) `node handover/tools/culprit.js <joined commit> <tests>`: each test on each parent alone, on the joined commit and on main, 3 at a time; counts FAIL lines as well as the exit code. Proof, `test/culprit.js` (1 s). In a copy with a fault put into js/water.js on one side it named that side. On the real join ee4a3ac2 I stopped it at 110 s: what it had printed by then was right, the whole table was NOT seen.
- c) `test/jump.js`: a link over its time limit is loaded again side by side with the same link of v0.5.93, up to three times, and fails only if slower every time. Proof on one rescue (`dead`), with the limit forced down to 10 s: 9 s of delay put in fails (48.0, 47.5, 45.1 s beside 41.4, 41.3, 39.5); no delay and the processor kept busy by 3 other programs passes (55 s beside 61).
- NOT checked: jump.js with all its links, and on a machine with a graphics card. Here a page takes 17 to 60 s. A delay under about 12 % of the loading time is not caught.

DONE 3: e7cde79b

## Job 3: tests that failed on main (v0.5.94, each run three times)
| Test | Before | Now | Who was wrong |
|---|---|---|---|
| deadly.js | 2 FAIL, every time | all ok | the test: it put the ladder inside the truck by hand, and since e774fb6b the lift rightly refuses to move from there. With the blow taken out of the game the first line still fails (the commit says both: only the first was seen) |
| orders-sea.js trawler | 2 FAIL, every time | all ok | the game: an AI rescuer told "down" hung at the door for good, because a pilot back on its own plan never paid the winch out. One who came down on an upturned hull never counted as down |
| orders-sea.js flood | 2 FAIL, every time (since 33ea609e) | all ok | the game: with a rescuer on the hook at the door the pilot flew to the pad and hung 4.4 m over it for good. Now it lands |
| orders-sea.js rig, tanker | ok | ok | |
| roofs.js | ok three times | ok | nothing to fix |
| limp.js | 1 FAIL, every time: still at rest 0.51 m/s (limit 0.5) | STILL FAILS | the game, in js/storm/limp.js, which is not mine to touch |

For whoever has js/storm/limp.js: somebody lying still has a trembling elbow and hand. The joint rule turns the arm back into its range while the rule that keeps the hand off the body pushes the other way, 600 times a second: the elbow is given 4.2 m/s and gets nowhere. The file as it was at 0e821c15 passes all 12 lines (0.11 m/s). It was taken back in 826a85c6 because of deadly, plights-fire and basket. All three of its changes are needed: the hand rule, the gentler head and the speed cap. Each alone, and the hand rule with the head, still fails (0.60 to 5.57 m/s). I did not run deadly, plights-fire or basket with it.

The landing height itself is `padGap` in js/storm/ships.js, also not mine: the fix is in the pilot (`padGap`, js/storm/ai.js), with the 2 and 3.1 m of LAND written out a second time. Better: let `padGap` in ships.js take a rescuer at the door as wound in, and drop the one in ai.js.
Also run for the game fix, all ok: winch-call, own-plan, solo-winch, orders-fire, pilot-waits, ai-lands, hook-overhead, dead-on-hook, line, basket, people, hoist, stranded, needs-basket, roof-catch, expert, crew, seats, press-up, scenarios, same.js trawler (also SOLO=1) and flood. Not run: the other tests that load js/storm/ai.js.

DONE 4: d2d5f15e

## Job 4: the AI crew use handrails
Where a rail runs the way an AI rescuer walks, and a hand on it is wanted already (rolling deck, wind over 10 m/s), they now walk on a line 56 cm from it, so the near hand closes on it. Whoever follows them on the rig does the same. It is left alone where the floor is not clear, there is a fire, or too little of the walk is left for it to pay (`toRail`, js/storm/rails.js).

| Same walks, with and without (`test/ai-rails.js`) | Rescuer holds on, of the way where it is wanted | Who follows | Time |
|---|---|---|---|
| rig, 24 walks along railed edges | 2 % -> 22 to 24 % | 7 % -> 18 % | no slower; worst single walk +0.3 % |
| tanker, 40 walks | 0 % -> 13 % (walks of some length 50 to 70 %) | not measured | +0.8 %; worst single walk +6.7 %, one of 40 over your 5 % |

- Nobody got stuck. Whole rescues with the AI, 12 each way (rig and tanker, storm, seeds 11 to 13, v0.5.95 against this branch): 105 people saved both ways, 6591 s against 6342 s in all.
- In two single monster runs on the rig this branch saved 5 and 0, v0.5.95 saved 5 and 3. The 0 was the helicopter lost at 70 s with the wind hold off. Two runs say nothing either way, and I did not look into it.
- Stairs: a tread at a time a hand was on the rail about 88 % of the way before, and still is. Running up two at a time keeps both arms free on purpose; one at a time would be about 38 % slower, so I left that.
- Passed: rails, climb, step, lee, ai-lands, orders-sea (all four), people, fall, deadly, roofs, same.js tanker, rig storm 90, each also SOLO=1, and rig monster 90. Still fails: limp.js (1 line, job 3).
- Not checked: how it looks (no pictures were made of it), and any real online game.
