# The workbench

One person, pose, outfit and prop on a stage: turned, stepped and measured. Tools only. Nothing in the game loads it and it edits nothing.

- `bench.html` + `bench-page.js` - the page.
- `bench.js` - serves it, or runs it headless for pictures and a table.

## Open it

```
cd /c/Users/Micha/RescueCrew/rc-bench
node handover/tools/bench/bench.js serve
```

Open the address it prints (`http://localhost:8765/handover/tools/bench/bench.html`). It must be served: opened as a file the browser will not let the page read the game. Keep the tab in front while it starts (a browser draws nothing in a hidden tab, and the game's first frame is needed). Start takes 5 to 15 s.

Another worktree's body, no merge needed (this checkout's bench and kit are laid over it where it has none):

```
node handover/tools/bench/bench.js serve --root C:/Users/Micha/RescueCrew/rc-hands --port 8766
```

`--lan` lets a tablet on the same network open it. It shows that device the whole worktree: trusted networks only.

## The two modes (the "What" box at the top)

**STAND - one person on the stage.** Pick the person (every row of the worktree's `Art.LOOK`), tick player / swimmer gear / dry / hurt / helmet off / axe, set the size, pick a pose (every `pose...` method the worktree's `Doll` has) and a prop, each made by the game's own builder: crate, barrel, life ring, life raft, rescue basket, helicopter, upturned trawler hull, winch hook, strop loop, car, van, tree (moved with the six buttons; small things start 0.8 m in front, big things behind and the camera pulls back to take in both). `show solid balls` draws the body the physics knows, one ball per joint at the size the sim collides it with: where the drawn body is outside a ball (boots, fins, hands) the game lets that much into a deck or a wall. Drag to turn; `front side back other top`; `- +` or wheel or pinch for distance. `+1 +10 +60 play` run the pose's own clock (strokes, waves). "Measured now" is the worktree's own `Clipping.check` (2 cm flat, body against itself, the prop and the floor; joined segments exempt) and `Joints`.

A STAND pose is the limbs pulled to the pose's own targets on a held torso. It is NOT the game's physics: no gravity, seat, wire, water or deck. Five poses are done against something else and get a stand-in (the page says which): `sill` a hook in the lap, `skid` a wire, sill and step, `climb` a pipe, `hug` and `carry` somebody 0.4 m in front. "as placed" is how the body is built, not a pose the game shows. Use STAND to compare bodies, outfits and props. Its figures are never a release figure.

**MOVE - a kit scene in the real game.** Pick a scene (the same files `kit/check.js` runs, `handover/tools/kit/scenes/`). The page plays the game to the scene's moment, then `+1 +10 +60 play` step it and each step is measured by the kit's own `Kit.run`: the same clipping pairs and joint lines `check.js` prints. Free camera, or the game's own (see "Loading, the timeline and the cameras"); `front side back other` use the scene's own views where it has them. `again` starts the scene over. This is the measure that counts, but the release proof is still `check.js` and its review sheet: the page does not measure planted-limb slide, does no second run and makes no sheet.

Address parameters: `?move=<scene>`; for STAND `?look=pilot&pose=sit&prop=crate`. (`?scene=` and `?mission=` belong to the game's own direct links and are not used.)

## Loading, the timeline and the cameras (owner's play, 31 Dec)

**Loading.** The page shows a line that says what it is doing and a bar that keeps moving even while the page itself stands still (starting the game and playing a scene to its moment each freeze the page for some seconds). The line stays up until the first picture has been drawn, so there is never a bare stage. If the browser cannot run the page at all, or takes the 3D picture away, the line says so.

**Step and rewind.** Every step that is run is recorded. The slider under "Step and rewind" goes back and forth through them; `|<  -10  -1  +1  +10  +60  >|` do the same by buttons; `play` runs forward (`slow` = a quarter speed). Rewound, the picture, "Measured now" and the solids are those of that step, and the camera is still free. `+1` and `play` first go forward through the recording, then run the game on from its last step.
- How: at the end of each step the game's own state is kept (every plain object, list and number table reachable from the sim in MOVE, from the doll in STAND; a thing that has not changed is kept once). Going back puts those values into the same objects and draws. About 900 things and under 1 ms a step at sea. Nothing about the game is written in the bench.
- Proof to run: `shot --scene <name> --rewind` goes back to the first step and the middle, checks the last step is put back thing for thing, runs on 20 steps and compares every joint of everybody watched, the clip pairs and the joint lines with a second page that never went back. It prints SAME or DIFFERENT and exits 1 on DIFFERENT.
- Limits: what is not the game's state is not rewound: sea spray, smoke and other drawn effects, and the game's own eased camera, carry on from where they are. In STAND the recording starts over at each new person or pose. The oldest steps go after 3600 (a minute).

**Camera.** `follow` turns about the watched body and rides with it; `fixed` turns about a point that stays put while the body moves; `in-game` (MOVE only) is the game's own camera and screen as the player has it, and a drag turns it as the right stick does (at sea; on the fire and station stages the drag does nothing). Drag turns; two fingers, the right button or Shift+drag slide the camera anywhere; wheel, pinch or `- +` for distance; `centre` brings it back to the body. `about:` picks which watched body it turns about. `front side back other` are the scene's own views (the ones `check.js` pictures), `top` is from above.
- `follow` keeps the chosen body whole and in the middle of the part of the window the panel leaves, also after a rewind: it backs off until every part is in, and a view asked for by name (`front side back other`, and the start) that has something in the way (a door post, a seat) is swung round the body by the least that clears it. A scene's own view is used only where it shows the whole body in plain sight in this window; otherwise the bench's own view from the same side. Your own pinch, wheel, `- +` or slide is left alone; `centre` or a view button frames it again.
- A MOVE opens in the in-game view when the window is wider than tall. Held upright the game itself shows only its "turn your device" sign, so there a MOVE opens in the free camera. `?cam=follow` opens in the free camera always.

## Headless: pictures and a table

```
node handover/tools/bench/bench.js list                                   # looks, poses, props, scenes of this worktree
node handover/tools/bench/bench.js shot --out <folder> --look swimmer,pilot --pose ,sit,hang --own --gear
node handover/tools/bench/bench.js shot --out <folder> --look all --no-pics              # every person as placed: does each build, what clips
node handover/tools/bench/bench.js shot --out <folder> --look swimmer --pose stand --prop helicopter --own --gear --balls
node handover/tools/bench/bench.js shot --out <folder> --scene skid-out --steps 120 --every 60
node handover/tools/bench/bench.js shot --out <folder> --scene skid-out --steps 60 --every 30 --game --rewind      # + in-game and free-camera pictures, and the rewind proof
```

Writes `<stem>-front|side|back|other.png` (1280 x 720, panel included), `table.txt`, `result.json`. Default folder `handover/bench-out` in the served worktree (do not commit it; give `--out` when the worktree is not yours). Exit 0 = the page started, no page error, clipping measured in every cell. `n/m` = not measured, never clean. One heavy browser run at a time on this machine.

## How it stays right on any branch

- The page reads the game's own `index.html` and loads what it lists, so the body, figure, looks and poses are the worktree's. Nothing about the body is written in the bench.
- It starts the game with the tool kit's own page code, read as text from `kit/boot.js` (start-up script, the `__x` hook, `S() St() go() hold() look()`), then adds the worktree's own `clipping.js`, `joints.js`, the page part of `anim-audit.js` and `kit/page.js`. If `boot.js` changes shape the page stops and says so; the three patterns are at the top of `boot()` in `bench-page.js`.
- The game's saved options in the browser are put back as soon as the game has started (the kit's start-up overwrites them).

## Limits

- Not tried on a real tablet or phone, with a finger, or online. Seen at phone size (812 x 375) in the desktop browser's emulation only. Layout is a 300 px panel on the left (`<<` folds it).
- Not on the stage yet: fire furniture (its builder `furn` in `js/fire/art.js` is not exported and draws into a room, so it cannot be called from a tool without a game edit), rig, tanker, town and buildings (their builders need that mission's own sim); colour and size sliders with export; solids of anything but the person.
- STAND measures a figure only where it has `torso`, `head`, `bones`, `ends` (main and body-fit have); otherwise the body is one piece and the page says so.
- The dog's joints are not read (the joint tool does not read dogs).
- Scenes whose moment takes long to reach freeze the page while they are set up (the game is played to it in one go).
- The scene list comes from `bench.js serve`. On a plain static host there is no list; `?move=<name>` still works.
- A page left open keeps the game stopped except when stepped: nothing plays on its own.

## Phone and tablet, and a link with no server

- By touch: drag one finger on the picture to turn, pinch for distance, `<<` folds the panel away. Buttons are finger size where the device has no mouse.
- Wider than tall (phone on its side 956x440, tablet): panel down the left. Held upright and narrower than 820: panel along the bottom, picture above. The picture is always centred in what the panel leaves, and pulled back so a whole person fits.
- No node server is needed. A plain static site works (GitHub Pages; the repo already has `.nojekyll`): the page is `<site>/handover/tools/bench/bench.html`.
- The site must hold the game as it is at its root (`index.html`, `js/`, `lib/`, assets) plus `handover/tools/bench/` (`bench.html`, `bench-page.js`, `scenes.json`), `handover/tools/kit/` (`boot.js`, `page.js`, `scenes/`), `handover/tools/clipping.js`, `joints.js`, `anim-audit.js`. That is the repo as it stands on main: nothing is copied or built.
- `scenes.json` is the MOVE list for a site with no server. After adding or renaming a kit scene: `node handover/tools/bench/bench.js scenes > handover/tools/bench/scenes.json`. With `bench.js serve` the list is always made fresh.
- Two requests fail quietly on a static site and that is expected: `info.json` (branch and commit line, only the node server knows it) and `clipping-solid.js` (only on body-fit).
- Headless at a device size: `node handover/tools/bench/bench.js shot --viewport 956x440 --touch ...`.
- Checked in a headless browser at 956x440, 440x956 and 1180x820 with touch emulation. NOT checked on a real iPad or iPhone or with a finger.

## Show solids

- Tick `show solids` (STAND and MOVE). Pink wire balls are what the physics has for each person (every ball of every body in the scene, at its own radius). Where the art shows outside every ball - boots, fins, helmet rim, hands - the picture can pass through things.
- MOVE also loads the game's own `js/solid.js` and `js/solidview.js` and draws its boxes: green can be stood on, red blocks a person, blue stops the helicopter and wire only.
- LIMIT: the game declares boxes for the flood town's buildings only. Helicopter, ships, hull and props collide by their own code and are NOT drawn. To see boxes pick `MOVE: flood-town` (kit scene `flood-town.js`, made for this): 54 buildings drawn with their roofs, walls, chimneys and wires.
- Headless: add `--balls` to `shot` (with `--scene` it prints the counts).

A drag in the in-game view turns the picture only. It is put on the game's view for the length of one picture and taken off before the next step, because at sea the stick is read against the game's view: before 31 Dec a drag steered every scripted walker (the owner's deck runner went into the rail and fell). A scene now walks the same path whatever the camera was dragged to.

A scene's `before` (a switch the game reads as it starts, e.g. the rescue boat in rib-feet) is run by the bench as check.js runs it. `Bench.doll()` gives a script the body on show.

## People viewer for a preview: `bench.html?preview=<name>`

For the owner's phone or iPad: the people of a PREVIEW (`handover/tools/PREVIEW.md`), standing still, nothing else.

- Link: `https://tekcry.github.io/Rescue-Crew/handover/tools/bench/bench.html?preview=<name>` (for example `?preview=boot-1`, `?preview=helmet-1`). Add `&person=pilot` to open on one person (a name from the picker or a look name).
- The game files are the preview's own (`preview/<name>/`, all 101 scripts; none from the live game); the tools are the bench's. A name that is not a current preview says so and gives the list's address.
- On screen: the person, one bar along the bottom with a picker (Swimmer 1 to 5 in boots, Swimmer 1 in fins and gear, Pilot, Crewman, Casualty, Kid, Firefighter) and the preview's label (name, commit, time, "not released"). One finger turns, two fingers pinch for distance and slide.
- No panel, no poses, no props, no measures in this mode: the body is "as placed" (how it is built), not a game pose.
- Saved data: the preview's own first script is run, so anything saved goes under the preview's keys, never the live game's.
- Checked headless only (390x844, 844x390 and 1180x820 with touch emulation). Not tried on a real phone or iPad.
