# Checking your worktree: one command, one sheet

For every build session. Tools only: nothing here changes the game. Full detail: `KIT.md` (same folder) and `../flags/FLAGS.md`.

## 1. Run it

From the root of YOUR worktree (Git Bash). `<kit>` is `handover/tools/kit`: the kit is on main (since 901cdcc, 31 Dec), so merge main into your branch. On a branch that cannot take main yet, run main's copy by its full path from your worktree's root: `C:/Users/Micha/RescueCrew/rc-grip-rc/handover/tools/kit` (it still measures YOUR worktree, with your worktree's own clipping and joints tools).

```
node <kit>/check.js --list                      # the scenes and areas
node <kit>/check.js changed                     # the scenes your branch's changed files call for
node <kit>/check.js seat-hook seat-out           # or name scenes
node <kit>/check.js heli                        # or a whole area: heli trawler rest water deck fire space
node <kit>/area.js changed --jobs 1             # the area's tests + lockstep (full crew, and one person + AI) + smoke
```

- Output goes to `handover/kit-out/` in your worktree (do not commit it). Give `--out <folder>` to put it elsewhere, and ALWAYS when the worktree is not yours.
- One heavy browser run at a time on this machine: do not start two `check.js` at once, and keep `area.js` at `--jobs 1` while helicopter work is running.
- Time, measured 31 Dec with seven other sessions running: a scene 20 to 75 s, the review sheet 1 to 3 minutes on top, `area.js heli` see `feedback/status/tool-kit.md`.
- Exit code 0 = every scene passes its lists. It is not "the move is right".

## 2. Look at it

1. `handover/kit-out/table.txt` - the table and every CLIP, JOINT, SLIDE line.
2. `handover/kit-out/review-1.png` - page 1: what was flagged and why, what each record measured, what was NOT measured.
3. `review-2.png` onward, in order: A measured faults, B worth a look, C key poses (four views of each step side by side), then the index of every frame.
4. Open every enlarged page. Technique, contact, weight and limbs are judged by you from the key-pose pages (section C): the tool cannot judge them.

Every picture you report must be opened and checked for clipping by you first (owner's rule).

## 3. Paste into the Gate 2 report

```
KIT CHECK (branch <branch> <commit>, kit <kit commit>): node <kit>/check.js <what you ran>
<the whole of handover/kit-out/table.txt, including the REVIEW SHEET lines at its end>

Review sheet: <path>/review-1.png to review-N.png (N pages). Opened by me: all / pages ...
Flagged, section A (faults): <each flagged step: fixed in <commit> | explained: ...>
Flagged, section B (looks): <one line each>
Key poses (section C) checked against the technique card: <card line> - <page number that shows it>
Not measured in this run (from page 1): <the lines, or "nothing listed">
AREA: node <kit>/area.js <area>   <the last line of its table: n ok, n KNOWN, n FAIL, n TIMEOUT>
Not tested: a tablet, a phone, a real controller, online play.
```

Rules for that block:
- Paste the table as printed. Do not summarise a FAIL line away: fix it or explain it against its picture.
- A scene whose `same twice` column says `NO` is not repeatable: say so.
- `n/m` (not measured) can never be reported as clean.
- Kit clipping on the hull climb is a box measure and overstates round limbs: the release figure there is `handover/tools/sea/hullclip.js` and `test/hull-clip.js` (see `feedback/status/tool-kit.md`).
- A hand on the strap under the hook is judged ALONG THE STRAP from the chest ring (the `SLIDE`/`slide` line that says "along it from the chest ring"; it also gives how far the hand is off the strap's line). The old figure from the hook is printed beside it, marked "not judged": do not quote it as the slide.
- The BACK view of the doorway scenes, and the view down the wire in wire-hang and two-up, are taken with the helicopter NOT drawn (the view note says so): judge contact with the sill, floor and skid in the front and side views.
- Feet scenes (`deck-feet`, `hull-feet`, `rib-feet`) also print `sole` lines: every drawn point of boot and fin against the deck's own surface. They do not enter pass or fail; paste them with the table. A `sole` line ending `0 samples` was not checked against the drawn surface: read it as n/m.
- `dead-hand-over-hand` sets every room lamp full on for the pictures; the game starts that station dark. `n/m` clipping there on a branch with no space measure.
- In a tight room (fire, space) the camera is moved round the body when a wall is in the way: such a picture is not from where its view note says. Judge the pose, not the angle.
- `motion` and `wire` lines (sea scenes) are the old animation audit's numbers: joint jump, pop, torso turn, travel with no limb held, and the winch wire against the head. They do not enter pass or fail; paste them with the table. A `WIRE` line in capitals (under 35 cm) is flagged on the sheet: explain it against its picture.
- Gear the scene does not name is not measured. Page 1 of the sheet lists what was. Say what your move adds that is not on that list.

## 4. If your move has no scene

Add one file in `<kit>/scenes/` (copy the nearest; `KIT.md` "Add a scene", about ten lines) on YOUR branch, and say so in the report. Scenes are new files, so they merge cleanly.

## The check as a gate: --baseline

`node handover/tools/kit/check.js all --baseline` (or scenes, an area, changed) exits 0 unless something got WORSE than handover/tools/kit/baseline/: a pair that is not in it, or one more than 1 cm deeper. It prints what improved. All 50 scenes take about 5 minutes, three at a time, with no pictures. A failing scene is run a second time and fails only on what fails both times.

A pass is not a clean scene: known overlaps stay known. Joint limits and slides are not judged, and the two space scenes cannot be measured.

To accept a change on purpose, or after an improvement: `node handover/tools/kit/check.js <scene ...> --rebaseline`, then commit the files with the reason.
