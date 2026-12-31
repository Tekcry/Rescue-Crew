# Flagged frames - one review sheet per run

Turns a run's pictures and measurements into one sheet: the frames worth a person's eyes first, enlarged, then an index of every frame. It orders the looking. It does not replace it: technique, contact and weight are still judged by a person (`feedback/ACCEPTANCE-GATE.md`).

## With the tool kit: nothing to run

`node handover/tools/kit/check.js <scene|area|changed>` makes this sheet itself after its table, beside `run.json`: `<out>/review-1.png ...`, `review.html`, `flags.json`. `--no-sheet` leaves it out, `--sheet-tier 2` is the short first pass. The commands below are for a folder of pictures the kit did not make (anim-audit, hull-climb sets) or to remake a sheet.

## Commands

From any worktree. Node only. The PNG reader and the page renderer come from Playwright, already installed in `rc-climb`:

```
export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules"
node handover/tools/flags/flag.js  <run folder> [--out <folder>] [--no-pictures] [--skip CODE,CODE] [--quiet]
node handover/tools/flags/sheet.js <run folder> [--out <folder>] [--max-tier 1|2|3] [--no-render] [--skip CODE,CODE]
```

- `flag.js` prints every flagged step with its reason and writes `flags.json`. About 10 s for 260 pictures.
- `sheet.js` does the same, then writes `review.html` and `review-1.png, review-2.png ...` (2000 px wide). About 80 s for 260 pictures.
- `--out`: where the files go. Default is the run folder itself. Use it when the run folder belongs to another worktree.
- `--max-tier 2`: enlarge faults and "worth a look" only. Key poses are then outlined in the index and counted on page 1, not enlarged. Use for a first pass, never for the release review.
- `--no-pictures`: skip the picture rules (MOTION, flat-colour CAMERA). `--skip`: leave rules out by code.

## What a run folder is

Three kinds are read, mixed freely:

| kind | files | written by |
|---|---|---|
| kit | `<run>/<scene>/run.json`, `<view>-<NNNN>.png` | the tool kit, `feedback/status/kit-run-format.md` format 1 |
| audit | `<run>/<scene>.json`, `<scene>-NN.png`, the same in `views/` or `frames/` | `anim-audit.js`, `anim-views.js` |
| hull | `<run>/<set>/<set>-step-NNN-<phase>-<view>.png`, `clipping.txt` (SHOT and CLIP lines) | `sea/hullclip.js` |

Any PNG no record claims is still listed and gets the picture rules. JPG strips and sheets are listed, not shown.

## The sheet

1. Page 1: scenes, steps, pictures, how many flagged and why, what each record measured, the parts the clipping tool measured, lines from the run's own `.md`/`.txt` files that say something was not measured, and what the tool cannot judge.
2. Enlarged pages, 4 pictures a page: section A measured faults, B worth a look, C key poses. Every view of a flagged step is shown together. Each picture carries scene, view, step, time, caption, file name and its reasons.
3. Flags for scenes that have no picture at all, as text.
4. Index: every step picture, rows are views, columns are steps. Outlined = flagged.

## Flags

| code | tier | meaning | read from |
|---|---|---|---|
| CLIP | 1 fault | a clipping line over 2 cm | kit `steps[].clip`, `worst.clip`; audit `frames[].bad`, `everyStep.over`; hull SHOT and CLIP lines |
| JOINT | 1 | elbow or knee past straight or the wrong way, range exceeded, limb longer than its bones, joint jumped over 8 cm in a step | kit `steps[].joints`; audit `who.*.joints`, `who.*.jointJump`, `joints[]` lines |
| PLANT | 1 | a planted hand or boot moved over 1 cm | kit `steps[].slide`, `worst.slide`; audit `who.*.planted` |
| WIRE | 1 | winch wire under 35 cm from the middle of a head | audit `wireToHeadSteps` |
| KIT | 1 | a step the kit flagged itself | kit `flagged` |
| CAMERA | 1, not a body fault | camera inside a solid or under water; picture missing or unreadable | audit `cameraInside`; hull "Cameras ... m outside the steel" at 0.05 m or less; picture 70% one colour or grey spread under 12 |
| DEEP | 2 look | the deepest clipping of the scene, any size from 0.3 cm | all clipping the record holds |
| NEAR | 2 | the deepest clipping still under 2 cm | the same |
| MOTION | 2 | greatest pixel change between consecutive pictures, per view | the pictures |
| KEY | 3 key pose | start, each contact change, end | the step captions: a change of caption (numbers ignored) is a contact change |
| PHASE | 3 | first and last pictured step of every phase | the same |

A measure taken at a step with no picture is shown on the nearest pictured step, and the reason says so. When a record gives no step (audit planted limbs), the first and last pictures are flagged for comparison.

## Add a rule

Add one object to `RULES` in `rules.js`:

```js
{ code: 'STRAP', tier: 1, means: 'A strap passes through something.',
  run(s, add, L) { for (const c of s.clip) if (/strap/.test(c.a + c.b) && c.cm > L.clipCm) add(c.step, `${c.a} in ${c.b} ${c.cm} cm`, { key: c.a + c.b, rank: c.cm }); } }
```

- `s` is one scene: `frames`, `pictured`, `labels`, `clip`, `joints`, `slide`, `camera`, `wire`, `kit`, `views`, `measured` (see `newScene()` in `lib.js`). Picture measures on each frame: `flat`, `spread`, `change`, `changeFrom`.
- `add(step, reason, { view, key, rank })`. `view` only for a flag about one view's picture. Same `key` on the same pictured step merges, highest `rank` kept.
- `L` is the limits table at the top of `lib.js`.
- A new kind of measurement needs a reader first: fill a field on the scene in `readKit` / `readAudit` / `readHull` in `lib.js`, then write the rule.

## Limits

- It reads records. It measures nothing in the game. A part the clipping tool was not given (straps, ropes, new gear) can never raise CLIP. Known case: the safety strap across the float ring in `card1/views/three-up-1-back-04.png` is caught by no rule. Its step (57) is not flagged in three-up-1 at all, so that picture is only in the index. The fix is in the measuring tool: add the strap meshes to the parts list of `clipping.js`; CLIP then fires with no change here.
- It cannot judge technique, contact (holding), weight, effort, or whether a pose looks stiff. Page 1 says so on every sheet.
- With sparse strips (12 pictures a scene) most pictures are a phase start or end, so about two thirds get flagged. The gain is order and layout: faults first, all views of a step side by side. `--max-tier 2` gives the short first pass.
- anim-audit takes each view on its own run and the runs differ step for step. Reasons name the run a measure came from; the other views of that step may not show it exactly.
- audit joint and jump times are seconds inside a person's watched stretch; if a scene starts that stretch late, the flagged step is early by that offset.
- CAMERA by flat colour is tuned on two sets (highest normal picture 49% one colour, lowest spread 32.6). Proven on real pictures 31 Dec: the kit's space scene, back view, steps 150 to 300 (camera in a wall, picture 90 to 100% one colour) were all flagged. It also flags dark but valid space pictures with a spread of 7 to 11 (steps 500 to 600 there): look before retaking.
- A kit run is read from its `worst` lists: ONE flag per clipping pair, joint line and planted limb, at its worst step, with how many steps it lasted in the reason. Only the 8 deepest pairs and 8 worst joint lines of a scene are flagged; the count of the rest is in the notes on page 1 and they are all in `table.txt`. Measured on real kit runs: six scenes 70 pages (36 faults steps), fourteen scenes about 160.
- MOTION compares pictures, so sea, rain and a moving helicopter count as change.
- The index loads every picture at full size: about 1 minute per 100 pictures of 1280 x 720.
- Not looked at on an iPad.
