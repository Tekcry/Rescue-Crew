# Oil rig collapse: the builder's closing notes
These came in after the handover was written. Give them to whoever takes over the `collapse` branch, with its section of HANDOVER.md. Where the two differ, this is newer.

**The latest rig work is in `handover/work.bundle` (411cc4f).** The `collapse` branch still listed on GitHub is older: do not use it.

## Results
AI rescues of 12, AI only. Before is the v4.52 rig; v4.54 did not change it.

| Seed | Squall before / now | Storm before / now | Monster before / now |
|---|---|---|---|
| 1 | 12 / 12 | 8 / **3** | 5 / 8 |
| 2 | 11 / **4, crew lost** | 10 / 11 | 7 / 8 |
| 3 | 10 / **7, crew lost** | 12 / 10 | 8 / 8 |
| 4 | 11 / not run | 11 / not run | 11 / not run |

People on foot are knocked down 8-23 times a run (2-13 before). Rescues last 10-14 minutes.

Checks that fail: `collapse.js` "a sensible number at once" (97 loose blocks, limit 90), and `shed.js` "a beam knocks down whoever it lands on", which passes on `main` and has not been looked into. Not run on the merged code: `crew.js` for trawler, tanker and flood, `crew.js` with a person in a seat, the rest of `test/all.sh`.

Overlap between pieces is typically 2.7 cm; 3.7% of steps go over 10 cm, and the worst moment was 219 cm as freshly broken pieces come free. Step cost: about 2.0 ms standing (2.1-2.7 before), 3.8 ms average and 35 ms worst with every section forced down in turn. Collapse: 880-990k triangles, 670-900 draw calls (standing: 901k, 809).

## Left, in order
1. The AI losses. Trace squall 2, squall 3 and storm 1. Suspects: the crew is still on the hook or the quarters when that section falls; the swimmer waits up to a minute on the north ledge (PN) for somebody stuck on stair S4b; hits bring the middle block down too early (`strike()` in collapse.js, `bashed`). Then 4 or more seeds a storm. Aim: squall about 12, storm 9-11, monster 5-9.
2. The `shed.js` beam check: a poorly placed test person, or the beam really misses.
3. Number of blocks (`MOST`, 64, in collapse.js) and the 35 ms step, probably when a section is made.
4. All of `test/all.sh`, pictures, frame cost, then release.

## Good to know
- wreck.js is the solid-block solver, the same on every computer. collapse.js holds `Fall`, at `sim.rig.fall`. crashart.js draws. One small texture in rigart.js holds the place of every loose piece.
- `sea.rings` (the ring wave) is worked out both in the physics and in the sea shader: change both together.
- `m.solid` on a floor must stay a copy of PLAN's list. Pieces are taken out of it as they come off, so sharing it broke every rescue after the first.
- Bay `bm` is gone: the boom belongs to `cr`, on floor `JB`. A stair torn out by a hit gets its own bay, `x` plus the stair's id.
- A test that loads `rig` must also load `wreck` and `collapse` after it.
- Fallen floors have `gone = true`; `rig.cellAt()` finds where a burning square is now.
- Run: `node test/collapse.js` (`QUICK=1` for the short one), `SEED=2 HOLD=1 node test/crew.js squall null rig`, `node tools/rig/trace.js squall 2`, `node tools/rig/shot.js "$PWD" OUTFOLDER/ tools/rig/quarters.js` (also crane, afloat, night, and section with `B=qu|dk|cr|we|fl|mn|pad`). `tools/rig/shot.js` always draws in software: change its browser flags to use a graphics card.

## Weak spots
- The water cannon's jet passes through loose wreckage.
- Leg stumps are solid to wreckage but not to swimmers, and buckled legs pass through their own stumps for a second or two.
- The derrick's deck usually stays lying on the top deck instead of going into the sea.
- Nobody has listened to the four new sounds.
