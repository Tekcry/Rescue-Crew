# RESCUE CREW - HANDOVER. YOU ARE THE ORCHESTRATOR

You have no earlier context. This is everything you need. Read all of it, then start work without waiting for me, except where it says to ask.

## 1. The project
Rescue Crew is my co-op rescue game for 1-4 players: cartoon 3D, heavily physics based, played in a browser on one shared screen, online with a code, or solo with AI partners. I play on an iPad Pro M4 from a Chrome Home Screen shortcut, landscape, with controllers. "It's a pure team focused game."

- Repository: https://github.com/Tekcry/Rescue-Crew (public). Live game: https://tekcry.github.io/Rescue-Crew/ (GitHub Pages, updates about a minute after a push to `main`).
- Live version: v4.54. Missions: trawler, tanker, oil rig, flooded town (helicopter), burning building (fire), space station.
- Plain browser scripts, vendored three.js r160, no build step, also works from `file://`. README.md explains every file, rule and test. Read it first.

## 2. Your job
1. Be the orchestrator. Start one sub session (subagent or child session, whichever you have) for each build in section 5, by yourself, straight away. I am asking for this: use as many at once as the machine can carry.
2. Give each one its section below word for word, plus sections 4, 6 and 7. They know nothing else.
3. Review their work yourself (look at the pictures, read the test output), then release it. Only you release.
4. Release ONE build at a time, in the order of section 5. A later build may be built meanwhile, but goes live only after the one before it is live and merged into it.
5. Tell me each time something new is live, and answer my questions while builds run.

**Which machine does what.** I am happy with as many separate Claude sessions as you like, including one desktop session on my own computer with its own processor and graphics card.
- If you ARE the desktop session: you are the orchestrator. Run builds here in local worktrees, take all pictures and run the long tests here, and do every release from here. If you can start cloud sessions as well, give them the builds that do not fit on this machine.
- If you are a cloud session: you are the orchestrator, each child session gets its own machine and one build. If I connect my computer, use it for pictures and long tests.
- One session per build. Two sessions never work on the same build.

**How many at once.** Each build uses 2-3 CPU cores when testing. Run (cores - 2) / 3 builds at a time, at least one. Overloading makes tests time out. If you are on a desktop with a graphics card, picture scripts use it by themselves; on a cloud machine put `SOFT=1` in front of them.

## 3. NO SEPARATE BRANCHES ON GITHUB
**This is a hard rule for you and for every session you start. Only `main` is used on GitHub. Never push any other branch. Never open a pull request.**
- Cloud sessions are often told by default to push their work to a `claude/...` branch. That does not apply here: my instruction overrides it. Put this rule at the top of every brief you write.
- Separate sessions are welcome. Separate branches on GitHub are not. Local branches and worktrees on a session's own disk are fine: they are never pushed.
- Every push goes to `main` by name: `git push origin main`. Never `git push` alone, never `--all`, never `--force`.
- The old branches have been deleted. If you ever see another branch there, a session broke this rule: tell me.

Unfinished work is in the repository as one file, `handover/work.bundle`, holding four local branches. Set up:

```
git clone https://github.com/Tekcry/Rescue-Crew.git && cd Rescue-Crew
git fetch handover/work.bundle 'refs/heads/*:refs/heads/*'
git worktree add ../rc-collapse collapse
git worktree add ../rc-grip grip
git worktree add ../rc-hose2 hose2
git worktree add ../rc-station station
npm i --no-save playwright && npx playwright install chromium   # for pictures; skip if a browser is already installed
node test/control.js && node test/step.js                       # quick proof that it runs
```

You need git, Node 20 or later and Python 3; on Windows use WSL 2 or Git Bash (the tests are shell and Node). ffmpeg, numpy and piper-tts only for re-recording voices (`tools/radio.py`, `tools/control.py`, voice file named in their headers).

- **Sub sessions on the same machine:** each works in its own worktree and commits locally. Nothing is pushed until you release it.
- **Sub sessions on separate machines (cloud, or cloud and desktop together):** they cannot see each other's disks, and cloud machines are wiped when idle. They share work through one small file each on `main`, not through branches. Each saves its work at every milestone by writing its own bundle, `git bundle create handover/work-NAME.bundle main..NAME`, and committing only that file to `main` (pull with rebase first, retry if refused). You fetch it into a local branch with `git fetch handover/work-NAME.bundle NAME:NAME`. This does not change the live game. Delete the file when that build is live.
- When all four builds are live, delete the `handover` folder.

**Releasing a build**
1. In its worktree: merge current `main`, resolve (for index.html's script list, `python3 handover/tools/mergeidx.py`), run its tests again on the merged code.
2. `sh tools/version.sh 4.55 > /dev/null` (next number each time), commit.
3. In the main checkout, on `main`, clean: `bash handover/tools/release.sh NAME 4.55`. It pushes `main`, waits until the new version is live and compares the files.
Never release on a failing test you have not explained. Never force-push.

## 4. Rules for the code
- Online play is lockstep: every computer runs the same simulation from the same inputs. Simulation files (`*/sim.js`, ships, rig, tower, move, climb, rescue...) must never use `Math.random`, `**`, the clock, or anything from drawing, AI or one player's settings. Use `Dice`. `node test/same.js [mission|fire|space] [weather] [seconds]` must stay identical.
- AI runs on the host only, only produces the same inputs a person can, and may use `Math.random`.
- `node --check` every changed file. Comments inside a line must be `/* */`. Before adding a method or field to a class, grep that the name is unused.
- Labels are two parts: action on top, item or person underneath ("Pick up" / "Fire extinguisher"). See `SAID` and `words()` in js/prompt.js. Icons: 14 pictures only (js/icons.js).
- Keep triangles, draw calls and step time down. Never lower resolution to gain speed.
- Tests: scripts about a minute each, a few in parallel, always read the output. `test/all.sh` lists them all.
- Useful scripts in `handover/tools`: `couch.js` (three controllers), `join.js` (online), `set.js ROOT menu|phone|drop|fire`, `space-pics.js`, `cannon-pics.js`, `cable-clipping.js`, `space-limb-clipping.js`, `fire-run.js` and `fire-batch.sh` (seeded AI fire rescues), `fire-pics.js`, `dead-table.sh`. Each says at the top how to run it.

## 5. The builds, in release order

### 1st: Oil rig collapse (branch `collapse`)
Read `handover/rig-notes.md` first: it is newer than this section.

Built (js/storm/collapse.js, wreck.js, crashart.js; README "Coming down" and "In the sea"): every floor, tank, leg and length of crane boom is a solid block that can tear loose, fall, hit and float. Sections groan and lean for half a minute or more, topple about the legs that still hold, break up on what they hit, throw up a crown and column of water and a ring wave that lifts boats and swimmers. Wreckage floats, can be held and climbed on, then sinks. v4.54 is merged in. The spray now tears into streaks. Progress picture: `handover/pictures/rig-collapse.jpg`.

Results on the merged code: basket, cable, calm, lee, monitor, parked, plights, pour, respawn rig, roofs, seats, snag, step, and `same.js` for rig and tanker all pass. Two checks fail: test/collapse.js (97 loose blocks, limit 90) and test/shed.js ("a beam knocks down whoever it lands on", which passes on `main`).

AI rescues of 12 people, taken shortly before the merge:

| Seed | Squall | Storm | Monster |
|---|---|---|---|
| 1 | 12/12 | **3/12, fails** | 8/12 |
| 2 | **4/12, helicopter and crew lost** | 11/12 | 8/12 |
| 3 | **7/12, helicopter and crew lost** | 10/12 | 8/12 |

Live v4.51-4.54 for comparison: Squall 12/12, Storm 9-11, Monster 5-9.

State on branch `station` (29 Dec 2026, `main` v4.59 merged in):
- Done before the merge: hatch and people names of its own, mission control silent, the solo stall, the lamp behind the eye, the crawlway lever, the falling glow, the fuse box, the lifeboat charge for crews, the falling station (165 s), the hull left out of views from inside, the five radio calls recorded (nobody has listened) with their words shown only while spoken. Helmet marks and the people chip stay (owner, 29 Dec).
- On the merged code: lanyards outside fitted to this station (`atEdge`, `threaded` and `zone` in js/dead/sim.js; one yellow rail from the outer door over the airlock's edge to the box; the outside rails drawn). Other people's glove fingers have one rounding step (js/space/art.js, `glove`).
- Every game ends now. Four things had stopped some (the fourth below): (1) `steer` in js/dead/sim.js sent somebody standing in the join to the ship straight at the next door, through the join's wall: out of a doorway's mouth first now; (2) the doorway outside held on to anybody near its frame (`zone`); (3) whoever turns her to the sun waited at the end of the join for the person on their line, who was still in it (`tech` in js/dead/ai.js: on in until they are aboard).
- The design's own times stand (owner, 29 Dec: up to 15-20 minutes a mission is the limit; shorten only where a run would pass 20 or where time is plainly dead): the dark comes back 75 s after the lights, the thaw takes 70 s, the lifeboat 45 s, the hold times and the stray in the west corridor are as designed, and two players have the pace of 1 (`S.pace` in js/dead/sim.js; one alone 0.5, three or four 1.1). A shortening to ten minutes and a slower pace for two were tried at 767928f and taken out again. What stays from it: with a crew, whoever is nearest the pilot's seat turns her to the sun (`flier` in js/dead/ai.js) while whoever sees to the power waits by the main switch.
- Somebody shut out opens the outer door from outside (`to` in js/dead/ai.js): one game (Squall, two players, seed 6) never ended because one of them hung in front of the shut door until their air was gone.
- The test rule (owner, `feedback/test-rule.md` beside the worktrees): a whole-mission run fails only if it does not end, throws, leaves somebody waiting on what can never happen, or passes 1200 s. Saves and time are printed, not gated (`test/dead-hands.js` prints `slow` over 900 s; `test/dead-ai.js`). Feature tests and same.js pass or fail as before. Do not tune to the table without asking; do not delete a test.
- Merged: main v4.57 (space feedback), v4.58 (result page), v4.59 (the station's own hum). Dead Air reports to the result page as the space station does, with nothing of its own to add (`staged`, `own.wound`, `own.mode`): picture `handover/pictures/station/23-result-page.jpg`, tool `result-pic.js`. It has no sound loops of its own: the hum follows `quiet(m)` in js/dead/hulk.js, so a room without power has none (a line in test/sound.js). In js/space/art.js main's tools worn on the suit and Dead Air's own kit at the hip (crowbar, fan, air flask) are both kept. v4.57's `Control.step` names rooms from the small station's list and threw in Dead Air's rooms, which stopped the game in the browser: where the control centre is silent (`Control.on` false, only Dead Air sets it) the helmet mark has the thing's own name and asks for no step (js/space/visor.js). No test without a browser sees that: run `dead-pics.js FOLDER black` and `run` after every merge of js/space.
- Tests on the final code: dead 26, dead-power 24, space-hands 25, space-lanyard 24, space-limbs 8, control 17, step 5, radio 6, prompt 39, sound 23, score, all ok; same.js dead storm and squall 150 s, both forms, and space storm 180 s identical; no black view with the lamp on (396 views); a whole rescue in the browser with one player and with four, no error on the page. Weak, seen in `07-two-switches-down.jpg`: a prompt for something low in the picture sits on the button labels at the bottom (shared prompt code).
- Two AI (test/dead-ai.js), seeds 1-6, saved and seconds: Squall 8 800, 8 658, 8 852, 8 776, 7 768, 8 853. Storm 8 865, **8 656**, 8 750, 8 787, 8 675, 8 787. Monster 6 833, 8 802, 5 750, **8 791**, 5 736, 3 752. One alone, Storm seed 3: 8 in 839 s.
- Simulated players (test/dead-hands.js), seeds 1-6: saved, minutes, and where the saved ended (ship + lifeboat + stayed in life support); the best run of each row in bold. The ship has 5 spare seats and the lifeboat 3 berths once it is awake; anybody can stay once the fault is mended and air and heating run, so 8 can always be saved.

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 |
|---|---|---|---|---|---|---|
| Squall, 1 | 8/8 9.4 (1+1+6) | 8/8 10.9 (3+0+5) | 8/8 10.7 (2+1+5) | 8/8 9.1 (2+1+5) | **8/8 8.7 (2+1+5)** | 8/8 10.0 (3+0+5) |
| Squall, 2 | 8/8 14.2 (5+2+1) | 8/8 11.1 (5+0+3) | 8/8 11.2 (5+0+3) | 8/8 10.6 (4+0+4) | 8/8 12.1 (3+2+3) | **8/8 9.8 (2+0+6)** |
| Squall, 4 | 8/8 11.3 (5+0+3) | 8/8 9.8 (5+0+3) | 8/8 10.5 (5+0+3) | 8/8 11.2 (5+0+3) | **8/8 8.7 (5+0+3)** | 8/8 10.2 (5+0+3) |
| Storm, 1 | 8/8 13.5 (3+3+2) | 8/8 12.7 (3+0+5) | 8/8 10.6 (2+1+5) | 8/8 9.7 (2+1+5) | **8/8 9.6 (2+1+5)** | 8/8 10.3 (2+3+3) |
| Storm, 2 | 8/8 11.1 (5+0+3) | 8/8 10.7 (4+0+4) | 5/8 9.8 (5+0+0) | 8/8 11.3 (5+0+3) | 8/8 11.6 (5+3+0) | **8/8 10.0 (3+0+5)** |
| Storm, 4 | 8/8 10.4 (5+0+3) | 8/8 11.5 (5+0+3) | **8/8 9.2 (5+0+3)** | 8/8 11.2 (5+0+3) | 8/8 10.8 (5+0+3) | 8/8 9.6 (5+0+3) |
| Monster, 1 | 8/8 12.4 (3+3+2) | 8/8 12.9 (3+0+5) | 8/8 10.3 (2+1+5) | 8/8 10.1 (2+1+5) | **8/8 8.3 (1+1+6)** | 8/8 11.0 (2+3+3) |
| Monster, 2 | 8/8 14.6 (5+1+2) | 8/8 12.4 (5+0+3) | 5/8 7.8 (5+0+0) | **8/8 12.0 (5+0+3)** | 5/8 9.3 (5+0+0) | 5/8 8.2 (5+0+0) |
| Monster, 4 | **8/8 9.0 (5+0+3)** | 8/8 11.0 (5+0+3) | 8/8 9.6 (5+0+3) | 8/8 10.3 (5+0+3) | 8/8 12.7 (5+0+3) | 8/8 9.2 (5+0+3) |

  All 54 end. Median 10.6 minutes, shortest 7.8, longest 14.6, none over 15. The one alone sends the AI for people with Orders, as a person would; the test's player looks at a rail before taking it and tries the next one when the nearest will not come to hand (a rail 24 cm from the chest is not taken: shared code, the build 2 session has it).
- The table's shape, flagged and not tuned: Squall and Storm save nearly everybody, as wanted. Monster is not "low on average with one seed in six full": one and four simulated players save all eight on every seed, two players 8, 8, 5, 8, 5, 5, and two AI 6, 8, 5, 8, 5, 3. So Monster is too easy for one and for four, and about right for two. With two players, where it goes wrong three people die in one room (galley, gym) about six minutes in, before the air is back. `foul1` in `LEVELS` (js/dead/sim.js) is the number for how fast air goes bad, `S.pace` the one per crew size. Most people stay in life support and few go to the lifeboat.
- Triangles, four players (Storm seed 2, measured at 767928f): aboard the ship with her hatch open 380k (was 431k: from inside her, in four pictures, her own outside is left out, `seen` in js/dead/stage.js). Two later moments are over 400k: turning her to the sun with five people aboard, 420k, and the lit east corridor near the end, 422k; a frame that also draws the shadows afresh is about 50k more. Left for after release.
- Pictures: `handover/pictures/station/` (22 stages, retaken on v4.59, Storm seed 2, one player with the AI: that run took 16.0 minutes, the only one seen over 15; plus the result page) and `handover/pictures/station/faults/` (32; the kit and other-hands ones retaken on v4.57). The kit in the working hand (`kit-in-hand-*.jpg`, tool `kit-pics.js`) is set up by hand with the arms at rest: it looks large and close there; not seen at real work. Tools: `dead-pics.js`, `hands-pics.js`, `kit-pics.js`, `result-pic.js`, `contact.js`.

After v4.60 (Dead Air live), on branch `station2` cut from `main` v4.61:
- `test/smoke.js`, also in `test/all.sh`: each of the seven rescues is loaded in a real browser and played for a minute with one controller joined; in the fire and on both space stations the AI plays the joined player's body too, so the player's own picture, helmet glass and prompts go where a player goes. It fails on any error on the page or a black picture. About two minutes for all seven, four at a time (`PLAY=`, `WEATHER=`, `N=`; `SOFT=1` with no graphics card). With the v4.57 mistake put back it fails on Dead Air, which no other test did.
- A prompt keeps off the row of what the hands can do at the bottom of a picture (js/prompt.js, in `hands`, in the placing of a prompt, and where the rows are cleared: three lines). The helmet mark's words can still lie on that row (seen in `four-12-sunrise`): that is js/space/visor.js, not done.
- Last breath is harder, Cold station and Bad air play exactly as before (same saves and times on every seed). In `LEVELS` (js/dead/sim.js): `foul1` 1 (was .75), `creep` .0006 (.0004), `alone` .85 (the pace for one player, .5 elsewhere), `many` 2.5 (for three or four, 1.1 elsewhere), `faint` 2 (two in each room of three have passed out and must be carried), `twice` 45 (the mend does not hold: 45 s later the power goes once more and the same thing has to be mended again; js/dead/power.js, `second`). `SET=foul1=1.1,many=2 node test/dead-hands.js monster 3 4` tries other numbers without editing anything.
- No safeguards (owner, `feedback/no-safeguards.md`), in Dead Air's own rules: any battery can be taken and fitted, a flat one too (`dud`; it does nothing and comes out again), and one battery is all anybody carries; the main switch can be thrown at any time and says nothing about why nothing happens; thrown with more than two circuits up, or a third put up while it is live, or the battery pulled from a live board: a shock for whoever did it; a fire can be gone at with bare hands, which burns them and not the fire; fire burns the station's people as it burns the crew; a flask of air can be opened anywhere. The labels are the same as in the safe case. Tests for each in test/dead-power.js.
- Left as it is, on purpose: sealed hatches (welded: plain physics); the ship cannot be undocked (`ship.loosen` in js/dead/sim.js: the station is turned with her; say if that should go too); one player's slack (pace, the ship nearly turned, a longer last trouble). Not Dead Air's own, so left for the build 8 session and taken over by merging: every refusal at a hatch (`No suit`, `Needs helmets on`, `Still bolted`, `No air behind it`, `Under pressure`, `Line in the door`), coming back after dying (js/space/rescue.js; the lives rule), wounds and going down.
- Found on the way, live in v4.60: since v4.57 everything picked up goes on the belt (`own.bag`), and Dead Air's own things neither had a name in the row of what is carried nor left the belt when fitted, set up or used. Now they do (`carried` and `shed` in js/dead/sim.js).
- And with it: a battery is found on the belt as well as in the hand (`carried` in js/dead/power.js), so it can be fitted, and one in the slot taken out, with a crowbar or a fan carried too. Before, `Take out` did not show while anything was in the hand. Pictures: `handover/pictures/station/belt/` (the row of what is carried with its names, `Fit` with a flat battery, the flat one in the slot with `Take out`), taken with `node handover/tools/belt-pics.js FOLDER`.
- Two AI (test/dead-ai.js), saved and seconds, seeds 1-6:

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 |
|---|---|---|---|---|---|---|
| Squall | 8, 800 | 8, 658 | 8, 852 | 8, 776 | 7, 768 | 8, 853 |
| Storm | 8, 865 | 8, 656 | 8, 750 | 8, 787 | 8, 675 | 8, 787 |
| Monster | 4, 626 | 4, 806 | 4, 790 | 4, 654 | 5, 621 | 3, 522 |

- Simulated players (test/dead-hands.js): saved, minutes, where the saved ended (ship + lifeboat + stayed), the best of each row in bold, and the average saved:

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 | Average |
|---|---|---|---|---|---|---|---|
| Squall, 1 | 8/8 9.4 (1+1+6) | 8/8 10.9 (3+0+5) | 8/8 10.7 (2+1+5) | 8/8 9.1 (2+1+5) | **8/8 8.7 (2+1+5)** | 8/8 10.0 (3+0+5) | 8.0 |
| Squall, 2 | 8/8 14.2 (5+2+1) | 8/8 11.1 (5+0+3) | 8/8 11.2 (5+0+3) | 8/8 10.6 (4+0+4) | 8/8 12.0 (3+2+3) | **8/8 9.8 (2+0+6)** | 8.0 |
| Squall, 4 | 8/8 11.3 (5+0+3) | 8/8 9.8 (5+0+3) | 8/8 10.5 (5+0+3) | 8/8 11.2 (5+0+3) | **8/8 8.7 (5+0+3)** | 8/8 10.2 (5+0+3) | 8.0 |
| Storm, 1 | 8/8 13.5 (3+3+2) | 8/8 12.7 (3+0+5) | 8/8 10.6 (2+1+5) | 8/8 9.7 (2+1+5) | **8/8 9.6 (2+1+5)** | 8/8 10.3 (2+3+3) | 8.0 |
| Storm, 2 | 8/8 11.1 (5+0+3) | 8/8 10.7 (4+0+4) | 5/8 9.8 (5+0+0) | 8/8 11.3 (5+0+3) | 8/8 11.6 (5+3+0) | **8/8 10.0 (3+0+5)** | 7.5 |
| Storm, 4 | 8/8 10.4 (5+0+3) | 8/8 11.5 (5+0+3) | **8/8 9.2 (5+0+3)** | 8/8 11.2 (5+0+3) | 8/8 10.8 (5+0+3) | 8/8 9.6 (5+0+3) | 8.0 |
| Monster, 1 | 3/8 6.2 (3+0+0) | 5/8 9.4 (5+0+0) | 5/8 11.9 (4+0+1) | 5/8 10.8 (2+0+3) | **8/8 12.2 (2+2+4)** | 5/8 10.2 (2+1+2) | 5.2 |
| Monster, 2 | 4/8 7.0 (4+0+0) | **8/8 11.7 (4+1+3)** | 3/8 7.7 (3+0+0) | 6/8 14.7 (5+0+1) | 5/8 8.0 (5+0+0) | 3/8 6.2 (3+0+0) | 4.8 |
| Monster, 4 | 6/8 11.1 (5+0+1) | 5/8 10.1 (5+0+0) | **6/8 9.0 (5+1+0)** | 5/8 9.1 (5+0+0) | 5/8 7.4 (5+0+0) | 6/8 10.1 (5+0+1) | 5.5 |

  All 72 end, the longest in 14.7 minutes. Before, Monster was 8.0, 6.5 and 8.0 for one, two and four, and 5.8 for two AI. Its shape now: about five of eight on average, a full save on one seed in six for one and for two players; four players never get past six (the ship's five seats fill fast, and the rest die before the light), and two AI never past five. The stand-ins know exactly what to do: a crew that does not will save fewer.
- Triangles with four players (Storm seed 2): NOT under 400k yet. The water beads are twenty faces each (were eighty), the scraps plain boxes, and in three or four pictures ninety of each float about and not a hundred and fifty (`Clutter` in js/dead/inside.js): that took the clutter from about 24k to about 9k. Measured twice since: aboard with the hatch open 375k and 372k, outside at sunrise 416k and 410k, the lit east corridor with everybody in it 409k and 448k (the second with the shadows drawn afresh in that frame, which is about 50k by itself), turning her to the sun 341k and 365k. In the corridor it is the rooms 108k, the twelve people 150k between them, hatches 38k, the ship 26k. What would get it under: people nearer than 4.5 m keep their outlines in four pictures (js/space/stage.js, the line with `f.far(`; 3 m there would be the cheapest cut, and it is shared code), or the shadows of people left out in four pictures. `PADS=4 PARTS=1 node handover/tools/dead-pics.js FOLDER four storm 2` prints the parts.

- Merged: main v4.65 (sea, fire hoses and kit, the first space station's Monster numbers and airlock door, radio levels). Dead Air plays the same after it: Last breath with two players saves 4, 8, 3, 6, 5, 3 on seeds 1-6 as in the table, Bad air seed 2 with two 8/8 in 10.7 minutes, Cold station seed 5 alone 8/8 in 8.7. The 22 stage pictures are retaken on it (Storm seed 2, one player with the AI). Triangles with four players are left as they are for now: the orchestrator gives the `f.far(` change to whichever space session is last in js/space/stage.js.

After v4.69, on branch `station3` cut from `main` v4.69:
- v4.67 changed how a body moves in space (js/space/move.js, climb.js: nothing pulls a body to a hold out of reach, arms do not cross, and adrift with nothing in reach nobody can turn). Dead Air's own code plays the same; the stand-in players of test/dead-hands.js did not: they hung in the ship's cabin or the docking hall for the rest of the game, and games no longer ended. The stand-in now takes a hold with the hand on its own side, and pushes off the way it wants to go when two seconds by hand have got it nowhere. It is still about half as slow again indoors as before (the breakers at about 180 s, before about 110).
- Found by that: once there was light on the wings the cable could never be connected (a shock, and nothing else), and from 360 s the sun comes up whether the cable is in or not. A slow crew was then left with a station that could never have power, and the game did not end. Now a live cable goes in, and whoever puts it in takes the shock (js/dead/power.js, the `box` case; the AI does it too unless the shock would put them down). Test in test/dead-power.js.
- The tables on v4.69 with both of these, seeds 1-6. Two AI, saved and seconds:

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 |
|---|---|---|---|---|---|---|
| Squall | 8, 902 | 8, 641 | 8, 916 | 8, 693 | 8, 1152 | 8, 817 |
| Storm | 8, 866 | 8, 636 | 8, 855 | 8, 721 | 5, 601 | 8, 800 |
| Monster | 4, 583 | 4, 750 | 5, 848 | 4, 877 | 5, 666 | 3, 748 |

- Simulated players: saved, minutes, where the saved ended (ship + lifeboat + stayed), the best of each row in bold, the average saved. `slow` is over 15 minutes, `FAIL` did not end in 20:

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 | Average |
|---|---|---|---|---|---|---|---|
| Squall, 1 | 8/8 15.5 (4+0+4) slow | **8/8 11.6 (2+2+4)** | 8/8 17.2 (4+1+3) slow | 8/8 12.5 (3+0+5) | 8/8 12.3 (3+1+4) | 8/8 11.9 (3+1+4) | 8.0 |
| Squall, 2 | **8/8 13.0 (3+0+5)** | 8/8 16.9 (5+3+0) slow | 8/8 15.3 (5+0+3) slow | 8/8 16.6 (3+2+3) slow | 5/8 12.6 (4+0+1) | 5/8 13.3 (3+0+2) | 7.0 |
| Squall, 4 | 8/8 14.9 (5+2+1) | 8/8 15.8 (5+0+3) slow | 8/8 15.3 (5+0+3) slow | 8/8 16.7 (5+0+3) slow | **8/8 12.2 (5+0+3)** | 8/8 12.8 (5+0+3) | 8.0 |
| Storm, 1 | **8/8 11.7 (3+0+5)** | 8/8 15.5 (3+2+3) slow | 8/8 12.7 (3+0+5) | 8/8 15.3 (4+3+1) slow | 8/8 17.1 (3+2+3) slow | 8/8 13.2 (3+0+5) | 8.0 |
| Storm, 2 | 4/8 13.0 (3+0+1) | **6/8 19.9 (5+0+1) slow** | 1/8 20.0 (0+0+1) FAIL | 4/8 12.3 (4+0+0) | 5/8 9.8 (5+0+0) | 3/8 10.7 (3+0+0) | 3.8 |
| Storm, 4 | 8/8 15.4 (5+0+3) slow | 8/8 14.5 (5+0+3) | **8/8 12.7 (5+0+3)** | 8/8 17.3 (5+0+3) slow | 8/8 15.3 (5+0+3) slow | 8/8 13.7 (5+0+3) | 8.0 |
| Monster, 1 | 3/8 6.2 (3+0+0) | 3/8 7.1 (3+0+0) | **5/8 12.6 (5+0+0)** | 3/8 8.3 (3+0+0) | 4/8 9.4 (4+0+0) | 3/8 7.6 (3+0+0) | 3.5 |
| Monster, 2 | 4/8 11.5 (4+0+0) | **4/8 10.7 (4+0+0)** | 3/8 9.7 (3+0+0) | 3/8 10.0 (3+0+0) | 2/8 10.4 (2+0+0) | 3/8 7.4 (3+0+0) | 3.2 |
| Monster, 4 | **5/8 5.4 (5+0+0)** | 5/8 7.4 (5+0+0) | 5/8 7.5 (5+0+0) | 5/8 8.0 (5+0+0) | 3/8 7.4 (3+0+0) | 5/8 7.6 (5+0+0) | 4.7 |

  Cold station still saves nearly all (8.0, 7.0, 8.0) and Bad air all with one and with four; Bad air with two stand-ins and no AI fell from 7.5 to 3.8, and Last breath from 5.2, 4.8, 5.5 to 3.5, 3.2, 4.7. Sixteen of 54 are over 15 minutes (before: none), and one does not end: Bad air, two players, seed 3, where a stand-in towing two people hangs still in the middle of the docking hall with nothing in reach for eleven minutes. Nothing in `LEVELS` is changed for this: what moved is how fast and how surely a body gets about, and that is js/space. Whether a real player can be left hanging like that is not known.
- A prompt's button no longer touches the row of what the hands can do (js/prompt.js, in `hands`: the row counts 14 pixels taller), and everything placed by `Ask.dodge` keeps off that row too, which is the helmet mark's words and the gauge (js/prompt.js, `dodge`; nothing in js/space/visor.js is changed). test/prompt.js has a check for it.
- test/smoke.js: every method of every AI is wrapped in all seven rescues, and whatever one throws is named with its place and fails the rescue. With a player joined the other AI only follow, so for the first two thirds of the minute they are left to act of their own accord. In the fire the others then die by the fire's own `die` until the driver is the one AI left, and ten seconds more are played. A picture counts as black when it is black twice running or at the end: at sea one look in many is under a wave. Tried with the v4.65 mistake put back (`AI Buddy.alone ... js/fire/ai.js:74`) and with the sea's `Mate.pilot` broken.

- Merged: main v4.73. The same tables on it (they replace the v4.69 ones above as the standing of things). Two AI, saved and seconds:

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 |
|---|---|---|---|---|---|---|
| Squall | 8, 772 | 8, 802 | 8, 855 | 8, 661 | 8, 683 | 8, 792 |
| Storm | 8, 1052 | 8, 611 | 8, 772 | 6, 840 | 8, 664 | 8, 749 |
| Monster | 4, 500 | 4, 823 | 4, 715 | 4, 793 | 3, 641 | 3, 761 |

| | Seed 1 | Seed 2 | Seed 3 | Seed 4 | Seed 5 | Seed 6 | Average |
|---|---|---|---|---|---|---|---|
| Squall, 1 | 8/8 13.5 (3+0+5) | 8/8 14.7 (4+0+4) | 8/8 15.1 (3+2+3) slow | 8/8 12.9 (3+0+5) | 8/8 14.5 (4+1+3) | **8/8 12.3 (3+0+5)** | 8.0 |
| Squall, 2 | 8/8 16.3 (5+3+0) slow | 8/8 17.3 (5+1+2) slow | 8/8 15.0 (5+0+3) slow | **8/8 14.1 (3+0+5)** | 3/8 20.0 (0+0+3) FAIL | 8/8 16.5 (5+3+0) slow | 7.2 |
| Squall, 4 | 8/8 16.5 (5+0+3) slow | 8/8 15.9 (5+0+3) slow | 8/8 13.9 (5+0+3) | 8/8 12.8 (5+0+3) | **8/8 12.3 (5+0+3)** | 8/8 13.9 (5+0+3) | 8.0 |
| Storm, 1 | 8/8 12.9 (3+1+4) | 8/8 16.2 (3+2+3) slow | 8/8 13.3 (3+1+4) | 8/8 15.9 (4+1+3) slow | 8/8 16.7 (4+1+3) slow | **8/8 12.0 (2+1+5)** | 8.0 |
| Storm, 2 | 4/8 14.3 (4+0+0) | 6/8 15.9 (5+0+1) slow | 6/8 17.4 (5+1+0) slow | **6/8 15.7 (5+0+1) slow** | 5/8 11.0 (3+0+2) | 5/8 14.8 (2+0+3) | 5.3 |
| Storm, 4 | 8/8 13.3 (5+0+3) | 8/8 14.5 (5+0+3) | 8/8 15.3 (5+0+3) slow | 8/8 15.5 (5+0+3) slow | **8/8 11.7 (5+0+3)** | 8/8 14.0 (5+0+3) | 8.0 |
| Monster, 1 | 3/8 6.7 (3+0+0) | 3/8 7.1 (3+0+0) | **5/8 14.0 (4+0+1)** | 3/8 8.1 (3+0+0) | 4/8 9.8 (4+0+0) | 4/8 11.3 (3+0+1) | 3.7 |
| Monster, 2 | 3/8 7.7 (3+0+0) | 2/8 12.1 (2+0+0) | 3/8 8.6 (3+0+0) | 1/8 9.9 (1+0+0) | **3/8 7.2 (3+0+0)** | 2/8 7.4 (2+0+0) | 2.3 |
| Monster, 4 | 4/8 6.0 (4+0+0) | **5/8 7.4 (5+0+0)** | 3/8 7.5 (3+0+0) | 4/8 8.0 (4+0+0) | 3/8 7.4 (3+0+0) | 2/8 7.6 (2+0+0) | 3.5 |

  71 of 72 end. The one that does not: Cold station, two players, seed 5 (`DUMP=1150 node test/dead-hands.js squall 5 2`). A stand-in with two people on its line, on its way to the pilot's seat, comes to rest in the docking hall at about 66.5, -0.4, 2.8 with nothing in reach of a hand or a foot, and stays there: adrift nobody turns (js/space/move.js, the line with `z.gap > FOOTING`) and adrift there is no push to be had (js/space/climb.js, the line with `adrift there is no push`). On v4.69 the same happened at the same place in Bad air, two players, seed 3. Not mended: it is how a body moves, which is not Dead Air's.

- Merged: main v4.74 and v4.75 (the eye inside the helmet). The 22 stage pictures and the three in `belt/` are retaken on v4.75 (Bad air seed 2, one player with the AI: 8/8 in 17.3 minutes). `handover/tools/dead-pics.js` now plays ten steps in real time before each picture: a prompt eases to its place in real time, and with the game played fast it was caught half way, on the button row, where it does not stay (measured standing at a switch low in the picture: the prompt's box ends 25 pixels above the row).

Left to do, in order:
1. Play it, and decide from that whether Last breath is right now (the numbers are above). Listen to the five radio calls (`CALLS` in js/dead/stage.js; what is said is in `LINES` in js/radio.js): nobody has. After a merge that brings other new lines, record again: js/radio-data.js is made whole each time.
2. The moments over 400k triangles with four players: a far version of people nearer than 4.5 m in four pictures, or fewer rooms through open hatches.
3. Look at the kit in the hand at real work (forcing a hatch held by ice with the crowbar).
4. `arrange()` in js/dead/hulk.js moves rooms every run: never hard-code a room's number.
Dead Air may go live without my seeing pictures first (29 Dec).

### After those
- **Ask me first:** "Whiteout", a snow rescue on two snowmobiles roped together. A plane has crashed into a crevasse field with a storm coming; 8-10 minutes: ride roped and half blind, set anchors, climb down with an axe in each hand (LT and RT) while the other works the rope, haul people up, race out as the snow bridges collapse. I have seen this idea but not approved building it.
- **Offered, not answered:** invite-only sharing (private repository plus Cloudflare Pages and Access); a small fatigue symbol by the meter.
- **Later:** a boat mission of its own (the boat's code is kept behind `boat: true` in js/rescues.js); ideas discussed but not approved: my VIP rescue in a tower, a falling airliner, a hijacked ship.
- **Known weak spots:** Monster AI in space (2/7 on one seed) and storm sometimes 5/6; the radio has no voice line for "Force the lift doors". Nothing has ever been tested on my iPad, with a real controller, in a real online game or by ear: say so, do not claim it.

## 6. What I like and do not like
- Realistic, believable, physics based. Nothing clips through anything: people, limbs, ropes, hooks, wreckage. People are spread out, react and hold on; never standing around in a bunch.
- Short, tense missions, straight into action, heavy teamwork, everybody busy, different every run. They must also work solo and with two.
- No guidance, hints or warnings, and nothing for the pilot. The only help allowed: button labels, the Controls page, and in the space station mission the helmet marks and mission control's voice (a test).
- Minimal interface. The rescue count is just "0/24". Pictures only on things in the world, never on the helicopter; helicopter controls are a plain list at the right-hand edge. The main menu keeps its size. No graphics settings.
- No annoying sounds: no beeps, no harsh electronic noise. Real recorded sounds. Loud enough to be epic, quiet enough to talk over.
- One hero vehicle per mission. No role changes mid-game except when joining. The helicopter camera never turns by itself. Landscape only.
- AI partners follow my orders and do not play the mission for me. They only know what they could know.
- Everything somebody carries is visible on them.
- Original music and content only; inspired by, never copied.

## 7. How to talk to me
- Be direct and short. Lead with the answer. Plain words, no jargon, no filler, no flattery, no recap. Use a hyphen, never an em dash.
- Ask only when you truly need a decision, and only with the clickable multiple-choice question tool. Never ask me to type A or B.
- If you give me text to paste, show all of it in one code block.
- Send pictures of new work. Say what is not tested and what still feels weak.
- For facts from the web, give links, and say if you only read search summaries.
- Keep my name, email and other personal details out of the repository and out of anything sent to other services.
- Ask before deleting anything you did not make.

## 8. Start now
Set up (section 3), check the core count, start the sub sessions, and tell me in a few lines what is running and what comes first.

## Dead Air: the expert run (branch `station4`, on v4.80)

The owner's rule (`feedback/test-rule.md`, last section): on the hardest setting every seed 1-6 must have one played outcome with everybody saved and 100%. The proof is `test/dead-expert.js` (test only, never the game's AI): `node test/dead-expert.js SEED PLAYERS [monster]`, `LOG=30`, `SET=many=1.4`, `HUMAN=0` (no human delays), `PEEK=seconds WHO=crew`.

- The stand-in player moved to `test/dead-player.js`, shared by `test/dead-hands.js` and the expert. The expert is that player (same hands, same movement: inputs only, no movement numbers) with what a practised crew knows:
  - fans and flasks, which the AI never touches: a fan in the door of the fullest room, a flask in the next, one load from the rack by the port;
  - the power in the best order with the good battery, heating and radio off; with four, one on the switches and at the main switch when the cable goes in, one on battery and cable;
  - one of them in the pilot's seat as the cable goes on (the AI thinks of the sun only afterwards: 100-230 s lost);
  - whoever has least time is fetched first, not whoever is nearest.
- Human limits (class `Human`): everything pressed and every stick 0.25 s late; a new button no sooner than 0.15 s after another; look no faster than 3.2 rad/s; no button up for less than a twentieth of a second.
- Table on v4.80 (saved of 8, seeds 1-6): one expert with the AI 6, 8, 7, 8, 8, 8; two experts 7 (does not end), 8, 8, 8, 8, 6; four experts 0, 3, 2, 1, 0, 1. Full saves take 13.7-19.9 minutes. No crew death anywhere.
- Why four is short: `many: 2.5`. Every room's air, the spine's too, goes bad 2.5 times as fast with four players. People die at 219-327 s in rooms that have a fan in the door, and the light cannot be on before about 395 s. Trials, nothing committed: `many=1.4` gives the experts 6, 8, 8, 8, 7, 8 and the ordinary stand-ins 5, 6, 5, 6, 6, 5 (they were 3.5 on average); `many=1.2` gives the experts 7, 7, 8, 8, 8, 8. Slowing only the slow rise for four (a trial number in `hulk.js`, taken out again) did not help: 1, 7, 3, 5, 7, 2.
- Still short through the plan, not the numbers: five rooms and four tools with four players (the room left over is not emptied first); with two, the one who goes to the seat leaves a room (seed 6), and seed 1 does not end; with one, a third room gets neither fan nor flask (seeds 1 and 3).
- `LEVELS` is untouched.

### After v4.84 (build 2's movement) and the straps

- Straps (build 2's line, `js/dead/hulk.js`; drawn in `js/dead/inside.js` as orange bands on a cord to floor and ceiling). Stage pictures retaken.
- Expert plan since: the pilot is whoever is free (with four: the one who threw the switches sits down early, and the one at the cable comes back for the main switch); people are fetched by the time they have left (a fan counts four times, foul air leaves 164 s); a lone player's flask goes to the far room and the AI is sent to the near one; the look-limit turns from where the body looks now (the old one turned the long way round on v4.84).
- `many` on Monster is 2 (was 2.5). On v4.84 at 2.5 four experts got 5, 7, 7, 5, 4, 7: people died in tow in the east corridor at 287-308 s, the spine itself foul, with the light already on at 277-290 s. At 2.25: 8, 8, 8, 7, 8, 8. At 2.0 and 1.7: all six 100%. The stand-ins with four players: 6, 6, 6, 6, 5, 6 at 2.5; 6, 8, 6, 6, 8, 6 at 2.0; 7, 8, 7, 8, 8, 8 at 1.7.
- Expert table on v4.84 (Monster, seeds 1-6, all 100%, no crew lost): one expert with the AI 10.8-12.0 min; two experts 10.0-11.1 min; four experts (`many` 2) 7.7-10.7 min.
- Ordinary Monster on v4.84: stand-in, one player 8 on all six (8.9-11.3 min); two players 8, 8, 7, 8, 8, 5; two AI 4, 5, 4, 4, 4, 3. The new movement made Monster easy for people; only the AI still saves few. Nothing done about that: it needs a ruling.

### After v4.87: Monster made harder for ordinary play (branch `station5`)

- The owner: "Monster should be harder". On v4.84 one stand-in saved 8 of 8 on every Monster seed with no fan or flask.
- Monster is now `foul1: 2, alone: .75, many: 1.3` (was 1, .85, 2). A closed room with people in it goes foul twice as fast, which a fan in the door or a flask answers; the rates for one and four players are eased so that the slow rise of every room is no faster than before. Trials that did not do: `foul1=1.5` alone (stand-ins still 8 on two seeds, four experts short), `foul1=2, many=1.5` (three expert games short by two), `foul1=1.75, many=1.5` (two stand-in games at 7 and 8).
- Expert plan since v4.87: with two, the one for the power leaves a fan in the door of the room nearest the port on the way past; whoever is not on the power leaves the last trouble to the one who is and goes on fetching.
- Tables on v4.87 with these numbers, saved of 8, seeds 1-6 (minutes):
  - Monster, one expert with the AI: 8 on all six (10.9-13.1). Two experts: 8 on all six (9.5-10.7). Four experts: 8 on all six (7.8-11.1). All 100%, no crew lost.
  - Monster, stand-in, one player: 5, 5, 5, 5, 7, 5. Two: 6, 6, 5, 4, 5, 3. Four: 6, 8, 6, 8, 8, 6. Two AI: 4, 3, 3, 3, 3, 3.
  - Squall and Storm: 8 on every seed for one, two and four stand-ins (6.8-10.4 min) and for two AI (9.9-14.3 min). Before the movement fixes (v4.73) Storm with two stand-ins averaged 5.3 and Squall 7.2, and games took 12-17 min: both are easier and quicker now.

### After v4.89: Storm made harder for ordinary play (branch `station6`)

- Storm is now `foul1: 1.7, alone: .7` (was `foul1: .5`, and one player alone got the default half rate). `foul1` by itself could not place both: with one player at half rate, one stand-in still saved 8 on every seed at `foul1` 2.0, where two were already down to 3-6. Squall is untouched.
- Tables on v4.89 with these numbers, saved of 8, seeds 1-6 (minutes):
  - Storm, one expert with the AI: 8 on all six (9.8-11.9). Two experts: 8 on all six (9.1-11.6). Four experts: 8 on all six (8.6-9.8). All 100%, no crew lost.
  - Storm, stand-in, one player: 5, 5, 5, 8, 8, 8. Two: 6, 6, 5, 8, 5, 5. Four: 8 on all six. Two AI: 4, 4, 4, 3, 5, 3 (they were 8 on all six: the AI uses no fan or flask, so alone it now does no better on Storm than on Monster).
  - Monster for comparison (v4.89): stand-in, one player 5, 5, 5, 5, 7, 5; two 6, 6, 5, 4, 5, 3; two AI 4, 3, 3, 3, 3, 3.

### The AI sets a fan (branch `station6`)

- `fan1()` in `js/dead/ai.js`: an AI that is fetching takes a fan from a rack in the room it is in, and sets it in the door of the room with the most people in it (two or more, no fan there yet) before fetching. Never goes back for one. The player's AI partner under orders does not do it.
- Two AI, saved of 8, seeds 1-6, before and after: Squall 8s and 8s; Storm 4, 4, 4, 3, 5, 3 and 6 on all six; Monster 4, 4, 4, 2, 3, 3 and 6, 6, 1, 6, 3, 5.
- Monster seed 3 (4 to 1): the second fan went in three seconds before the two in that room died, and the AI at the cable hung outside the airlock door for four minutes with both lanyards hooked (`minded()` in `js/space/ai.js`, build 2's). Two rules against a late fan (not once the air is foul; not once somebody is more than half gone) made the whole table worse and are not in.
- `test/dead.js`: the check of how fast a shut room goes foul names its setting and covers all three (27 checks).

### v5.00: two experts short on Monster seeds 5 and 6, and the cable-first order (branch `station7`)

- `node test/dead-expert.js 5 2 monster` was 8/8 up to v4.96 and 5/8 from v4.97 (the wall-ahead grab in `js/space/climb.js`). Nothing broke: the stand-in's hands became 8-30 s slower through the game, and the seed had no margin (three in the fanned room die at 385 s when the corridor's air goes, unless the light is on by about 340 s).
- Fixed in the expert's plan, not the game: the cable first, in the dark. The sun starts to rise when the cable is on and needs over a minute to reach the wings, so it rises while the battery and the switches are seen to. Light at 250-311 s (was 297-388).
- Expert table on v5.00, all 8/8 at 100%, no crew lost (minutes): Monster one 9.6-12.0, two 9.7-10.5, four 8.1-12.6; Storm one 9.0-11.5, two 8.7-11.5, four 7.3-9.8.
- The owner's lighter test rule (2027-01-01): for a release, lockstep, the mission's own lists (every FAIL and throw counted) and the browser smoke test; for a rule change the expert check on Monster seeds 1-6 with four (report two); the AI table only when AI code changed; no stand-in tables. New work is on hold for playtesting.
