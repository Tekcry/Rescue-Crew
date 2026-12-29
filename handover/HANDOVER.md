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

Left to do, in order:
1. Play it, and decide from that how hard Monster should be (above). Listen to the five radio calls (`CALLS` in js/dead/stage.js; what is said is in `LINES` in js/radio.js): nobody has. After a merge that brings other new lines, record again: js/radio-data.js is made whole each time.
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
