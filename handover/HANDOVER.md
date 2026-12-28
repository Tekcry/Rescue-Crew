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
- Old branches from earlier work may still be listed there. Everything in them is already in `main` or in the file below. Do not use them, and do not delete them unless I say so.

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

Built (js/storm/collapse.js, wreck.js, crashart.js; README "Coming down" and "In the sea"): every floor, tank, leg and length of crane boom is a solid block that can tear loose, fall, hit and float. Sections groan and lean for half a minute or more, topple about the legs that still hold, break up on what they hit, throw up a crown and column of water and a ring wave that lifts boats and swimmers. Wreckage floats, can be held and climbed on, then sinks. v4.54 is merged in. The spray was just changed from round white puffs to torn streaks, and I have not reviewed the new pictures. Progress picture: `handover/pictures/rig-collapse.jpg`.

Results on the merged code: basket, cable, calm, lee, monitor, parked, plights, pour, respawn rig, roofs, seats, snag, step, and `same.js` for rig and tanker all pass. test/collapse.js passes 19 checks and fails one, step cost.

AI rescues of 12 people, taken shortly before the merge:

| Seed | Squall | Storm | Monster |
|---|---|---|---|
| 1 | 12/12 | **3/12, fails** | 8/12 |
| 2 | **4/12, helicopter and crew lost** | 11/12 | 8/12 |
| 3 | **7/12, helicopter and crew lost** | 10/12 | 8/12 |

Live v4.51-4.54 for comparison: Squall 12/12, Storm 9-11, Monster 5-9.

Left to do, in order:
1. Step cost: 3.81 ms a step with 97 loose blocks, worst step 35 ms. That will stutter on my iPad. Bring it down (let still blocks sleep, fewer contacts, spread the breaking up over several steps).
2. The easiest storm must be safe for an AI crew: find why the helicopter was lost on Squall seeds 2 and 3 and why Storm seed 1 stopped at 3/12 (`node tools/rig/trace.js squall 2`). Rerun 4 or more seeds in each storm.
3. Look at new pictures: `SOFT=1 node tools/rig/shot.js . OUTFOLDER/ tools/rig/quarters.js` (also section.js, crane.js, afloat.js, night.js). Check the spray, the ring wave and the crane, and that nothing passes through anything.
4. Frame cost in the browser during a collapse, then the other sea tests, including the rig row of test/crew.js with a person in each seat.

What I asked for: "The oil rig falling apart is poor, the buildings all clip through eachother like they don't exist and they don't tumble and fall dynamically hitting and damaging anything physical on the way down to the water, especially the crane. They also don't seem to splash much in the water... majority of the debris would float first before eventually sinking. The oil rig collapsing should be a spectacle and almost movie like."

### 2nd: Space lanyards, hands and solid bodies (branch `grip`)
What I asked for: "Players should have to manage the double lanyards on the exterior of the space station, nothing should be automatic, and they should be able to get lost and drift away with no way back, unless another player helps them." "The controls are still a bit strange, and I don't like how the players hands and body don't interact dynamically with the world (like rest hands on walls/doors/grab on to rails properly), all while respecting that their limbs are all solid and should not clip anywhere at all." "First person views arms should only reach realistic distances, move in realistic angles, and never show detached from the body."

Built (js/space/lanyard.js, js/space/limbs.js): X clips a hook on, or takes off the one further back; hooks slide along their rail and stop at its end; nothing is automatic; the jet, automatic line and fraying line are gone; debris can part one lanyard; a 25 m long line on a reel by the outer door, Y reels in; AI works its own hooks and fetches a drifting player (45, 98 and 99 s in three tests); adrift with no help you respawn after 30 s; first-person arms are the body's own joints with fixed bone lengths; hands grip rails, lie flat on walls and doors; rings show the hold each hand would take.

Results: test/space-hands.js (22), test/space-lanyard.js and test/control.js pass. AI Squall seeds 1 and 4 saved 5/5 before the limb work.

Left to do, in order:
1. Redraw the two hook marks at the lower left so "on" and "off" are clear at a glance.
2. Take the pictures again (`space-grip-pics.js`): palms on a wall, passing a hatch, adrift, brought back, the reel. Fix what looks wrong. In first person, hands leave the picture during a pull when the rail is low beside you.
3. Limb clipping: more than 2 cm in up to 0.63% of samples, worst 9-13 cm into walls and rails (mostly the ship's shaft) and one 27 cm thigh overlap with a person in the first seconds. Get it to nil or a couple of centimetres. Add a test for clipping, reach and joint limits.
4. Step cost is about 1.7 ms against a 1 ms limit (v4.54: 0.6-1.2). Bring it down.
5. test/space-feel.js failed on "no speed from nowhere" (0.52 against 0.45) and Monster pull (3.68 against 3.6); the lanyard stop was softened since, not rerun.
6. Run space-rescue, -faults, -leave, -novice, -solo, -ship, -open, -ai and `same.js space` (none run on this code; `space-ship` has one old failure about a roof dock the game does not use). AI rescues on several seeds in all three storms. README.

### 3rd: Fire hoses and AI firefighters (branch `hose2`)
What I asked for: "Ai also doesn't naturally use fire hoses, they aim directly at each fire and instantly swap to the next fire. This needs to be more natural, and they always seem to know exactly where to go. Should the fire hoses and water cannons have more pressure?... could the fire fighters handle them solo or does it need two people? Can they move while spraying or have to stand still?"

Built (js/fire only): jet 31 m/s (was 23), fog 17 (12), cannon 40 (27), same litres per second, builds up over about 0.55 s. Alone: creep at 1.2 m/s (3.7 dry), the nozzle climbs and wanders, crouching halves that, opened at a run it gets away and whips. With a second person holding on behind ("Back up" / "Hose"): 3 m/s and nearly steady. AI sweeps in arcs, cools the gas first, then the base, checks for hot spots, shuts the nozzle to move. Each AI knows only what it has seen, heard, felt at a door or been told, and searches room by room.

Results, one truck AI and one firefighter AI: Smoky 24/24 on seeds 1-6 (before: 40/40 on 1-10; about 45 s slower now). Blaze and Inferno not run yet (before: Blaze 56/60 on seeds 1-10, Inferno 21/32 on 1-4).

Left to do, in order:
1. `node test/same.js fire` and test/orders-fire.js: never run on this code, and either one failing blocks release.
2. Failures to compare with `main` over several runs: hose.js "no stretch, 271 mm" (varies run to run), doors.js "shutting it while in the doorway moves you out" (0.24). water.js "opening a door on a flooded room takes someone's legs away" also fails on v4.54.
3. Blaze and Inferno AI runs; tune the search, never by giving the AI knowledge back.
4. Check, never yet looked at: AI backing up a player, the jet shoving furniture, debris and doors, basket sway, hose sound and rumble, the cannon.
5. Write test/nozzle.js, add it to test/all.sh; pictures of the cannon and an AI mid-sweep; README; blaze.js (takes about 5 minutes), plan, respawn-fire, plights-fire.

### 4th: "Dead Air", the big space station (branch `station`, code in js/dead)
The idea: a station 150 m long with 18 rooms has lost all power and radio. It is dark, frozen and silent; crews find survivors, wake part of it up, and get out. Short and tense: 10-12 minutes, straight into action, 8 survivors and 5 seats unless a lifeboat is saved. Each run opens 6-7 rooms and seals the rest. Research: `handover/plans/space-station-research.md`. Map: `handover/plans/dead-air-map.png`. Progress picture: `handover/pictures/space.jpg` (lower two).

| Time | What happens | Pressure |
|---|---|---|
| 0:00 | Dock hard, crank the hatch | Aboard and joined on from the start |
| 0:30 | Dark rooms, first survivors | Their air is going bad |
| 3:00 | Breakers off, ship turns the station to the sun, wire up one battery | The outside job must be done before sunrise |
| 5:00 | Lights and fans return; choose air, heat or a lifeboat | Ice melts onto live wires, fires start |
| 7:00 | It blacks out again, with one last threat | People are split up |
| 9:00 | Everyone out | More people than seats |

Built: rooms, hatches, survivors, four switches (two circuits at a time), a battery to carry, a cable outside that shocks in sunlight, turning to the sun, light returning room by room, thaw, water, floating fires, four causes, four last troubles, endings. v4.54 is merged in but nothing has been run since.

Results before that merge (simulated players): two players 8/8 in 9-14 min on seeds 1-2, 5/8 on Monster seed 3; one player 5-8 saved in 9-15 min; one player on Squall seed 1 got stuck beside three awake people in Stores (`LOG=60 node test/dead-hands.js squall 1 1`), cause unknown.

Left to do, in order:
1. Merge `main` once build 2 is live (shared movement code), then `DeadSim` needs its own `nameOf()` for hatch and people names (js/space/rescue.js has the small station's). Mission control (js/space/control.js) must NOT start in Dead Air.
2. test/dead.js, dead-power.js, dead-hands.js, space-hands.js, `same.js dead`.
3. The solo stall. Then prove no view with a helmet light on can be completely black.
4. Look at the wet, cable and fuse faults, the valve, the debris hole and the falling effect. Record the five radio calls (`CALLS` in js/dead/stage.js).
5. Balance to 10-12 minutes with 1, 2 and 4 players; four players drew about 400k triangles, bring that down. `arrange()` in js/dead/hulk.js moves rooms every run: never hard-code a room's number.
Send me pictures before release.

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
