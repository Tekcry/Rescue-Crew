# The tool kit

One way to start the game for a tool, one list of scenes, one check command, one area command. Everything is under `handover/tools/kit/`. Nothing in the game, the old tools or the tests is changed by it.

Run every command from the root of the worktree you want checked. The kit runs THAT worktree's game and measures with THAT worktree's `clipping.js`, `joints.js` and `anim-audit.js`, so a branch with a newer measuring tool is measured with its own. The kit itself can live in another worktree:

```
node C:/Users/Micha/RescueCrew/rc-kit/handover/tools/kit/check.js changed
```

Playwright is found in `rc-climb/node_modules` without setting anything (`NODE_PATH` or `RC_PLAYWRIGHT` override it). `SOFT=1` draws in software.

## The three commands

| Command | What it does |
|---|---|
| `check.js <scene\|area\|changed\|all>` | For each scene: clipping at every step, the joint list at every step, planted-limb slide, a strip, four views. One table, then ONE REVIEW SHEET (flagged frames first, then every frame). |
| `area.js <area\|changed>` | The area's own tests, lockstep (`test/same.js`, full crew and one person + AI), then smoke. One table with exit codes and failing lines. |
| `check.js --list` | The scenes and areas. |

`changed` reads `git diff --name-only main` and picks scenes (or areas) through `scenes/MAP.js`.

Options for `check.js`: `--out folder` (default `handover/kit-out` in the checked worktree, not committed; give it when the worktree is not yours), `--root worktree`, `--base branch`, `--no-flagged` (skip the second run), `--no-pics`, `--steps n`, `--no-sheet` (no review sheet), `--sheet-tier 2` (enlarge faults and looks only: a first pass, never the release review), `--everybody` (joints, and in space clipping, of everyone in the scene and not only the watched bodies), `--as "branch commit"` (the label to print when the root is a `git archive` copy of a tip).

Build sessions: the short page with the exact commands and what to paste into a Gate 2 report is `FOR-BUILD-SESSIONS.md` beside this file.
Options for `area.js`: `--jobs 3`, `--no-smoke`, `--no-lockstep`, `--timeout seconds`, `--out folder`.

Time, measured 31 Dec with four build sessions also running: one scene 30 to 75 s, all six scenes 5 min 14 s. `area.js` time is the tests' own.

## What comes out

```
<out>/table.txt, summary.json
<out>/review-1.png, review-2.png ...  the review sheet, 2000 px wide pages: page 1 the summary, then the flagged frames enlarged (faults, looks, key poses), then every frame
<out>/review.html, flags.json      the same sheet as one page, and the flags as data (made by handover/tools/flags/sheet.js; see flags/FLAGS.md)
<out>/<scene>/run.json            every step: clipping lines, joint lines, slide, picture names
<out>/<scene>/strip.jpg           the side view of every strip frame
<out>/<scene>/<view>-<step>.png   front, side, back, other (the other player's view), 1000 x 640
```

Pictures are taken at every strip frame and at every flagged step (the deepest step of the worst clipping pairs, the worst joint steps, the worst slide). `run.json` is described in `feedback/status/kit-run-format.md`.

## What the table means

- `clip pairs`: pairs of parts deeper than 2 cm into each other on any step. Body against body, hook, helicopter, deck or whatever the scene names. Only the joined segments of one body are exempt. `deepest cm` is the worst.
- `joint lines`: lines from the joint-limit tool (`handover/tools/JOINTS.md`), one per body, joint and fault.
- `slide cm`: the furthest a hand or foot the scene calls planted moved from where it was put, in the frame of what it is on. Over 2 cm fails. `none set` = the scene names no planted limb.
- `sole` lines (only scenes that set `Kit.soles = true`: deck-feet, hull-feet, rib-feet): every drawn point of each boot and its fin against the surface the body stands on, in that vessel's own frame. `deepest cm under the surface` and for how many steps it was over 2 cm; `lowest point on average` (the mean over the run of the lowest drawn point's height above the surface: about 0 for a foot that stands on it, a steady figure well off 0 means the foot rides above or under it the whole time); `widest gap under a planted foot`. The surface is the game's own `floor()` (a deck) or `skin()` (the upturned hull; there the distance is taken square to the steel). Hidden parts of a foot are left out. Each line ends with the measure's check of itself: `the surface function against the DRAWN surface under the foot: x cm` (a ray straight down under the foot joint every 10th step on to what is drawn; about 0 = the figures are against the picture; a steady offset = the figures are off by that much; `NOT checked` = read the sole figures as n/m). On main bb3e958: tanker 0.5 cm, hull -0.3 cm, rescue boat 0 cm. Sole lines do NOT change pass/fail.
- `motion` lines (at sea, where the worktree's `anim-audit.js` has its `measure()`): the old animation audit's numbers for every watched body - the largest move of one joint in one step, the pop (the largest change of that from step to step), the torso's largest turn in a step, how far the body travels in the frame of what carries it and how much of that with no hand or foot held still (a glide), the body's kick. Printed, in `run.json` as `motion`; they do NOT change pass/fail: no limit has been set for them.
- `wire` lines (at sea): how near the winch wire comes to the middle of each watched player's head, at every step. `WIRE` in capitals = under 35 cm on some step; the review sheet then flags that step (rule WIRE). In `run.json` as `wire`. Not part of pass.
- `same twice`: flagged pictures come from a second run. `yes` = the second run had every joint where the first had it. `NO` = the scene is not repeatable; say so in any report.
- `n/m`: not measured (said in a note). A scene with clipping not measured cannot pass.
- `pass`: all of the above clean and no page error. `BROKE`: the scene did not run; the error is printed.

## What it does NOT check - a person must judge these from the pictures

- **Technique**: whether the move is the researched method. The kit has no idea.
- **Contact**: whether people who should hold each other do. 2 cm is about passing through, never a reason to move people apart.
- **Weight and gravity**: load under what carries it, limp parts drooping, effort shown.
- Hands and feet that should be planted but that the scene does not name.
- The curved steel of the trawler hull (`test/hull-clip.js` does, and `area.js trawler` runs it). Gear a scene does not name (straps, ropes).
- Whether the camera is inside something in the player's own view.
- Sound, a tablet, a real controller, online play.

`pass` means the lists are clean. `feedback/ACCEPTANCE-GATE.md` still applies in full: technique, contact, weight and limbs come first, and every picture is opened.

## Add a scene

One file in `scenes/`, named after the scene. Copy the nearest one. The least it needs:

```js
module.exports = {
  name: 'skid-out', area: 'heli', title: 'From the seat on to the skid step',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],     // one pad per crew entry
  steps: 204, every: 17,                                                  // how long it is watched; a picture set every 17 steps
  clip: { heli: true },                                                   // at sea: heli, deck, hook: false, allow. Or 'fire', or 'space'
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120);   // runs in the page: get to the moment
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;   // who is measured (at sea the audit's AA wants them too)
    Kit.act = i => { if (i === 4) hold(0); if (i === 7) hold(0, false); };            // what the controller does at each step
    Kit.label = () => d.mode; }
};
```

Optional: `planted: [{ who: 0, j: 'fL', on: 'the skid step', frame: 'hl', when: r => r.pin.includes('fL') }]` (frames: `hl` helicopter, `gl` deck, `hook`, `hookb` from the hook in the body's own axes, `hookhl`, `o:k:j`, `w` world, `strap` for a hand on the strap between chest ring and hook: the distance ALONG the strap from the chest ring (the line the game draws), so a lean that pivots the strap is not read as a slide; its line in the table also says how far the hand is off the strap's line; `beside: true` prints a line without judging it; `scenes/_holds.js` has the doorway's hands and feet ready made; a limb that was never planted in the run is left out of the table); `views: { front, side, back, other }`, each `{ heli: [eye, at, fov] }`, `{ level: [right, up, ahead], fov }` round the body, `{ body: [...] }` in the body's own axes, `{ feet: [right, up, ahead], aim: [...], fov }` round the feet in the frame of the deck they stand on (rides with a rolling deck; `own: true` fixes ahead to the vessel's bow and not the way the body faces; the feet scenes use it), `{ from: k }` out of watched body k's head, or set `Kit.views.side = () => [eye, at, fov]` in the setup; `hide: 'heli'` on a view (or a 4th item `{ hide: 'heli' }` from a view function) leaves the helicopter undrawn in that one picture - the back views of the doorway scenes use it, because from behind the cabin floor hides everything below the chest (people, hook and wire stay; contact with the helicopter is judged in the other three views); `Kit.done = i => bool` to stop early; `Kit.parts = set => { set.parts.push(Clipping.part(...)) }` for more surfaces; `everybody: true` to read the joints of everyone in the sim; `before: () => { ... }` run in the page BEFORE the game starts, for a mission option that is only read at the start (rib-feet switches the flood's boat on with it: in the page only, no game file); `Kit.soles = true` in the setup for the sole lines.

In the page: `S()` sim, `St()` stage, `go(n)`, `hold(button, on, pad)`, `tap`, `stick(x, y, pad)`, `pin`, `V3`, `__x(code)`; at sea also the audit's `pickup`, `putFree`, `onDeck`, `aimStick`. A scene copied from `anim-audit-scenes.js` or `joints-moves.js` runs as it stands (`AA.tracks`, `AA.act`, `LABEL`, `JT.act`, `JT.done`, `JT.free`).

A move that is already in the animation audit's list needs no set-up written twice: `module.exports = require('./_audit.js')('knock', { name: 'deck-knock', area: 'deck' });` makes the kit scene from the entry `knock` of the CHECKED worktree's own `handover/tools/anim-audit-scenes.js` (title, mission, crew, steps, clip, set-up, planted limbs). Give `views` in the second argument where the default four are not good enough.

If the scene is in a new area, add the area's files to `scenes/MAP.js` and its tests to `AREAS` in `area.js`.

## Use the boot in your own tool

```js
const Boot = require('<rc-kit>/handover/tools/kit/boot.js');
const b = await Boot.launch();
const g = await Boot.open(b, { root: '.', mission: 'trawler', weather: 'storm', seed: 7, crew: ['swimmer', 'swimmer'] });
const mode = await Boot.reach(g, () => { go(120); return S().swimmer.mode; });
await g.page.screenshot({ path: 'x.png' }); await g.close(); await b.close();
```

## Known limits

- Default views in a tight room (space) are brought in until no wall is in the way and the lens widened; a hand-set view per scene is better.
- The second run doubles the time of a scene that has something flagged.
- `area.js` knows the "fails on main too" list as of 31 Dec (top of `area.js`). Remove a line when its fix lands.
- A scene made through `_audit.js` whose entry the checked worktree's list does not have is left out of an area, `all` and `changed` run, with a line saying so; named outright it runs and prints BROKE.
- The old tools are untouched. Folded in so far as NEW scenes only (31 Dec): the sea one-offs `sea/slack.js`, `strop.js`, `fall.js`, `wash.js`, `swing.js`, `ailift.js` (hull-slack, hull-strop, wire-unclip, deck-wash, swing-in, ai-lift) and ten entries of the audit list through `_audit.js`. `sea/cut.js` has no scene: the game's `partWire()` does nothing now. The old files themselves go only after anim-audit, body-fit and space-move have merged, and on the orchestrator's word.

## The old tools and what does their job now

Nothing below has been deleted or edited. `stays` = still needed as it is. `kit` = the kit does the same job; the old file can go once the orchestrator says (after anim-audit, body-fit and space-move are on main).

| old tool | does | now |
|---|---|---|
| `anim-audit.js <scene>` | strip, clipping every step, motion numbers, wire to head | kit: `check.js <scene>` (every entry of its list is a kit scene; motion and wire lines in the table). STAYS as a file: the kit loads its page part and `measure()` from the checked worktree's copy |
| `anim-audit-scenes.js` | the audit's set-ups | stays: `scenes/_audit.js` reads it; twelve kit scenes are made from it |
| `anim-audit-numbers.js` | prints the motion numbers of a folder | kit: the `motion` lines of `table.txt`, `run.json` `motion` |
| `anim-audit-list.js` | writes clipping.txt from audit records | kit: the CLIP lines of `table.txt`, `run.json` `worst.clip` (every pair, steps, first to last) and `wire` |
| `anim-audit-worst.js`, `contact.js`, `grid.js`, `sheet.js` | pictures side by side on one sheet | kit: the review sheet; for any folder of pictures `node handover/tools/flags/sheet.js <folder>` |
| `joints-pics.js` | four views at the worst joint steps | kit: flagged steps of `check.js` |
| `joints-moves.js` | the joint tool's moves | stays (test/joints.js requires it); its moves that are kit scenes: fire-walk, dead-hand-over-hand, space-hand-over-hand |
| `sea/hullclimb.js`, `sea/slack.js`, `strop.js`, `fall.js`, `wash.js`, `swing.js`, `ailift.js`, `raftdeck.js` | one sea moment each | kit scenes hull-climb, hull-slack, hull-strop, wire-unclip, deck-wash, swing-in, ai-lift, raft-deck |
| `sea/cut.js`, `sea/hookblow.js` | the wire parting, the hook blown | no scene: on main neither shows anything (`partWire()` returns at once) |
| `fire-pics.js` part solo | hose poses | kit scene fire-hose |
| `lift-pics.js` | the AI at the ladder truck going to a window | kit scene fire-lift-ai |
| `sea/ailine.js`, `hold.js` | AI rescuer and the guide line; holding a panicking casualty | kit scenes ai-line, water-hold |
| `space-drive.js`, `solid-pic.js` | space travel, solid picture | kit scene space-hand-over-hand; already on the kit's boot |
| `clipping.js`, `joints.js`, `flags.js`, `sea-shot.js`, `sea/hullclip.js`, `fire-run.js`, `preview*.js/.sh`, `release.sh`, `mergeidx.py`, the node measures and reports, the menu checks, the whole playthroughs | - | stay |
| `lift-pair-pic.js`, the ambulance parts of `boom2-pics.js` | the ambulance pair at the basket | stay: the ambulance people are not jointed bodies (js/fire/medic.js keeps them as x, z, yaw), so the kit has no joints or parts of theirs to measure |
| the other fire, space and HUD picture one-offs | stills of one moment | not folded yet |

## Refreshing the baselines
`node handover/tools/kit/refresh.js --out <folder>` runs every scene twice, prints was and now, writes `baseline/*.json` and a commit message. For the orchestrator, at each release, on the merged tree: a list that is older than what is live fails good builds.
Read the FAIL lines before committing: each is a clash the release adds, and the refreshed list will excuse it from then on.
One tree gives the same figures every time. If the command says NOT THE SAME TWICE, something in the scene has real time or real chance in it: mend that, do not run it again until it passes.

## One picture of a move: record.js

`node handover/tools/kit/record.js <move or scene> [--at 0,0.5,1] [--card picture | --no-card] [--clip] [--all | --trim 0.5,4] [--out folder] [--root worktree]`

The side camera does not follow the limbs. `steady.js` plays the scene once without pictures and plans it: one angle, distance and lens for each shot, still while the hips stay near one place, otherwise along with them in straight lines at constant speed; carried by the deck or the helicopter when the body is. The text file prints how much the picture shook as the scene has its view and as filmed. A film leaves out the start and the end where nobody moves (`--all` keeps them, `--trim` chooses) and its length is in the text. `check.js` still draws its pictures from the scene's own views.

`--clip` also writes `<name>.mp4` (H.264, 1600 by 556, 30 a second, no sound, a few MB): the side view beside the player's own screen, at real speed and then at half speed. It needs `ffmpeg` on the path, and one to three minutes. The label is then compared with the numbers at every step, not only at the stills.

Writes `<name>.png` (side view over the player's own screen, one pair for each time, the technique card beside them) and `<name>.txt` (the eight deepest overlaps, joints, slides; all of them are in `numbers-<name>/`). Without `--at`: eight frames spread over the scene. Cards come from `feedback/design`. To give a move a name and a card of its own, add a line to `MOVES` at the top of the file.
Exit code 1 means the run broke or the pictures and the numbers are not the same run. Clashes do not fail it: it shows, `check.js --baseline` judges.

## The move book: book.js and moves.json

`node handover/tools/kit/book.js --out <folder> [--only <move>[,<move>]] [--at-once 3] [--page] [--web <folder>] [--root worktree]`

`moves.json` has one entry for every move in the game: its technique card, the owner's decision, every surface and situation it covers with the kit scene for each (`null` = NO SCENE), known faults and a status (researched, built, seen by owner, accepted). `book.js` films and measures every scene named there and writes one page, `index.html`, with films, pictures and cards beside it. All links are relative: open it from disk or copy the folder to a website.
A surface with `"feet": "<foot meter scene>"` also shows that scene's numbers from `feet.js`. `--only` records one move again into the same folder and keeps the rest; `--page` only writes the page again, after a change to `moves.json`. `--web <folder>` also makes a slim copy for the live site; `book/` in the repo is that copy: make it again after a refresh, and keep it under 25 MB.

When you add or change a move: put its scene in `moves.json` in the same commit, and the surfaces it also works on that have no scene as `null`. Write seen or accepted only with the owner's words behind it. Faults go in `feedback/clipping-list.md` first; here only the short line.

## Foot meter: `feet.js`

`node handover/tools/kit/feet.js <flat|stairs|steps|deck|roof|house|all> [--root worktree] [--against other worktree] [--json file]`

The rescuer's drawn feet and hips on each surface, from the real sim, no browser. Foot slip per step, start and stop distance, slide back, hip travel, treads per step, boots over an edge, falls. With `--against <a worktree of main>` each figure that differs is printed `was > now`. It measures; it does not pass or fail. One seed, rescuer only, no fins.
