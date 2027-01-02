# Tools: what exists, and how to run it

Run everything from the root of the worktree to be checked. Look here before writing a new script: most one-off picture scripts below can be replaced by a kit scene.
Every browser tool starts Chrome through `handover/tools/flags.js` (graphics card; `SOFT=1` draws in software) and finds Playwright by itself or from `NODE_PATH`.

## Every build
| Tool | What it does | Run |
|---|---|---|
| `test/release.js` | The release checks side by side, one log a test, one summary. Lines in `test/known-red.json` are excused and printed | `node test/release.js --out <folder> [more tests]`, or `--only seats smoke` |
| `test/play.js` | The real game in a browser through its own frame loop, a rescue driven to the end in each mission; fails on a throw, a NaN, a black picture, a stopped loop | `node test/play.js [trawler tanker rig flood flood:window flood:basket space:hand]` |
| `test/same.js` | Lockstep: two copies fed the same buttons stay in step | `node test/same.js <mission> <weather> <seconds>` (`SOLO=1` one person plus AI) |
| `test/soak.js` | Many rescues without a browser, flown by people who do anything a hand can do, beside the AI crew: errors, freezes, values that are not numbers, an idle AI, people nobody can reach, a rescue without an end. The 2 minute form is in the release set | `node test/soak.js`, `--minutes 90 --at-once 3 --from 1000 --out <file>`, and a find again with `--play <mission> <weather> <day or night> <crew> <seed>` |
| `test/faults.js` | Breaks the game on purpose to see that the browser tests still catch it. Only in a copy | On GitHub: release-check.yml with faults=true, every browser job must go red |
| `test/device-step.js` | An online pair on opposite quality and frame-limit settings stays in step, every step compared; the real host and guest code, no internet. In the release set | `node test/release.js --only device-step` |
| `test/town-check.js` | The flood town as built: what a rework can break | `node test/town-check.js [seed ...] [--quiet]` |
| `test/joints.js`, `test/sizes.js` | Joint limits over scripted moves; the named sizes | `node test/joints.js`, `node test/sizes.js` |
| `test/all.sh` | Every rescue in every storm and most other tests. Long | `test/all.sh [at once]` |

## The kit (`handover/tools/kit/`, see KIT.md and FOR-BUILD-SESSIONS.md)
| Tool | What it does | Run |
|---|---|---|
| `kit/check.js` | One named scene of the real game stepped by hand: overlaps (2 cm), joint limits, slides, four views, strip, review sheet | `node handover/tools/kit/check.js <scene, area, changed or all> --out <folder>`; `--list` names the scenes |
| `kit/check.js --baseline` | The same against the saved lists in `kit/baseline/`: fails only on a new or deeper clash | `node handover/tools/kit/check.js changed --baseline` |
| `kit/refresh.js` | Refreshes every saved list and writes the commit message. Orchestrator, at each release | `node handover/tools/kit/refresh.js --out <folder>` |
| `kit/area.js` | An area's own tests, lockstep and smoke in one table | `node handover/tools/kit/area.js <area>` |
| `kit/surface.js` | Overlap between the DRAWN surfaces, where the boxes overstate | `node handover/tools/kit/surface.js <scene>` |
| `kit/boot.js` | For writing a tool: starts any mission with a seed and a crew, time stepped by hand, the same call the same run | `require` it; the head of the file has the recipe |
| `kit/book.js` | The move book: one page for the owner with every move, its films, numbers, faults and the surfaces nobody has a scene for. Table in `kit/moves.json` |
| `replay.js` | Plays a rescue again out of a feedback report ("Copy all"), from its seed and every input, in one copy of the game or in two at once, and 3 s past the end. For each: the step at which bodies first differ or "never", errors with file, line and step, the first event that differs; for two also the exact step they part and whose body. `--draw 1` draws as well, for an error in the drawing. `--strip <note>` draws pictures round a note. The log itself is `js/log.js`, its packing `js/squeeze.js`, its tests `test/log.js` and `test/replay.js` | `node handover/tools/replay.js <report> [<game folder> [<another>]]` |
| `culprit.js` | A joined commit fails some tests: runs only those on each parent alone, on main and joined, 3 at a time, and prints build against test and whose fault it is. FAIL lines count as well as the exit code. Test: `test/culprit.js` | `node handover/tools/culprit.js <joined commit> line hull-climb "SOLO=1 same rig storm 90"` |
| `kit/record.js` | One picture of a move for somebody to look at: from the side and on the player's own screen at fixed times, its technique card beside it, and a short text with the overlap, joint and slide numbers | `node handover/tools/kit/record.js two-person-hang --out <folder>`, or `strop-fit`, or any kit scene with `--at 0,1,2 --card <picture>` |
| `flags/sheet.js` | Review sheet of a kit run, worst frames first (check.js calls it) | `node handover/tools/flags/sheet.js <folder>` |
| `clipping.js`, `joints.js`, `anim-audit.js` | The measures themselves, used by the kit. `anim-audit.js` also runs its own older scenes | through the kit |

## Scenario sheets (`js/storm/scenarios.js`, how to write one: SCENARIOS.md)
| Tool | What it does | Run |
|---|---|---|
| `scenario.js` | Checks a sheet without a browser and prints it on one page: words, people, places or gear that do not exist, people off their deck or inside something, more people than the seats and time allow, over 20 minutes. `--play` has the AI crew play it to the end | `node handover/tools/scenario.js <name> [--play [seed]]`, or `--all` |
| `test/scenarios.js` | Every sheet loads; the sheets of live missions give exactly the live game, every value compared once a second for 90 s | `node test/scenarios.js [tanker, trawler or sheets] [weather] [seconds]` |
| `test/scenario-check.js` | The checker finds each fault it says it finds | `node test/scenario-check.js` |
| `test/scenario-play.js` | A draft opened from its link in a browser and played to its end by the AI | `node test/scenario-play.js <name>` (`OUT=<folder>` keeps pictures) |

## Looking
| Tool | What it does | Run |
|---|---|---|
| `town-views.js`, `town-look.js` | The flood town from the same places every time, one build or two side by side; by day and night with its drawing cost | see the head of each file |
| `sea-shot.js` | Sea missions from a free camera or the player's own, scenes in `sea/` | `node handover/tools/sea-shot.js <root> <out/> handover/tools/sea/<scene>.js` |
| `space-hand-pics.js`, `space-hand-clipping.js`, `space-hand-joints.js` | Climbing by hand in space: strips before and after; how often arms are in the body or a wall; joint limits without a browser | see the head of each file |
| `bench/` | Workbench page: people, kit and poses on sliders (BENCH.md) | `node handover/tools/bench/bench.js` |
| `body/viewer.js`, `hand/viewer.html` | The body and the hand alone | `node handover/tools/body/view.js` |
| `contact.js`, `grid.js`, `sheet.js` | Several pictures on one sheet | `node handover/tools/contact.js OUT.jpg COLUMNS picture...` |
| `preview.sh` | A build put up under its own address (PREVIEW.md) | `handover/tools/preview.sh` |

## Cost
| Tool | What it does | Run |
|---|---|---|
| `draw-calls.js` | Draw calls and triangles for a frame of each sea mission | `node handover/tools/draw-calls.js <root>` |
| `assets.js` | Every model, effect, material and texture by name, in every mission and on the title page: pieces, draw calls in the picture, shadow and water maps, triangles, share of the screen, drawn for nothing, memory; one table sorted by waste with a line of advice each. Under 2 minutes for all. `--times` adds the processor's work with its noise. The plain names are in `assets-names.json` | `node handover/tools/assets.js [mission ...] [--out <folder>] [--times]` |
| `test/asset-budget.js` | Fails when an asset costs more than its line in `test/asset-budget.json`, or is new and has none. On purpose: `node handover/tools/assets.js --budget [mission ...]` in the same commit. 30 s | `node test/asset-budget.js [mission ...]` |
| `test/device-limit.js` | The frame limit at 60, 90, 120 and 144 Hz, and what each device starts on. No browser | `node test/device-limit.js` |
| `test/device-time.js` | Milliseconds a picture at each quality setting, in a desktop, an iPad-sized and an iPhone-sized window | `node test/device-time.js [mission]` (needs `NODE_PATH`) |
| `ruin-cost.js`, `jump-time.js`, `tools/loadtime.js` | Step cost while the fire building falls; seconds from a link to play; menu change and start, longest frame | see the head of each file |

## How the game picks these today
- Input (`js/input.js`): every controller, each half of the keyboard and each touch half is its own device (`pad0`, `keysL`, `keysR`, `touchP`, `touchS`); `Input.last` is the kind used most recently. iPhone and iPad are known by `Input.wait` (user agent, or MacIntel with touch points), which also holds back the first controller read until a tap.
- Settings > Display (`js/device.js`, drawing only, never read by a sim): quality, frame limit, frame-rate readout.

  | | Low | Medium | High (the game as it was) |
  |---|---|---|---|
  | Picture dots to a screen dot, at most | 1 | 1.5 | 2 |
  | Shadow map, and redrawn at most | 1024, 20 a second | 1024, 30 a second | 2048, as before |
  | Spray and rain | half | three quarters | all |
  | People keep their ink lines to | 27 m | 36 m | 45 m |

  iPhone and iPad start on Medium and 60 and are offered 30, 60, 120; everything else starts on High and No limit.
- A machine that still cannot keep up is given fewer dots, 18 % at a time, never under about 0.6, until the quality is chosen again. A frame limit of 30 does not count as slow.
- Where the time goes (flood, this laptop, 2 Jan): about 17 ms a picture, 3 of it the sim, most of the rest the processor handing over some 600 separate things to draw. Fewer dots hardly change it here; joining or hiding objects would.

## One-off picture scripts
The other `*-pics.js`, `*-concept.js`, `*-sheet.js`, `*-game.js` and `*-probe.js` files were each written for one look or one fault; their first line says which. Kept as a record.

## Stress test page

`bench/index.html`, on the live site at `/bench/` (not linked from the menu). Opened once on a device it measures what that device can draw, in the game's own scenes, and gives a text to copy and a short code. Full test under 15 minutes, quick test under 3. `?auto=full` starts by itself.

- Read a short code: `node bench/decode.js <code>`.
- What each effect costs: the third button, or `/bench/?cost&<address words>`, for example `/bench/?cost&look=f`. Under 3 minutes, one Copy button. Each effect is switched on and off in the same frozen flood scene: ms a picture, draws, memory, pictures a second, alone and all together. An effect joins with one line in its own file: `(globalThis.Costs = globalThis.Costs || []).push({ name: 'low mist', on: () => {...}, off: () => {...} });`, and `needs: 'natural light'` in it if it stands on another. The rules and the options (`only=mist` for one effect measured finer, `place=trawler,storm,night`, `level=low`) stand at the top of `bench/cost.js`. Check it: `node test/cost-page.js desktop`.
- Check the page itself after changing js/main.js or the scenes: `node test/bench-page.js desktop` (also `ipad`, `iphone`: window sizes, not those devices; `ENGINE=webkit`, `BREAK=1`).
- It reaches into js/main.js by two pieces of its text and says so plainly if they have changed.
