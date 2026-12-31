# Body release 1 - Gate 2 re-report, FOURTH round (1 Jan 2027), tag `body-r1-rc4`

**READ THIS SECTION FIRST.** It answers the five points of the verdict on rc3 (`feedback/reviews/body-r1-rc3.md`). Everything below the line "THIRD round" is the earlier record; where they differ, this section wins. Nothing was tested on a phone, tablet, controller, online or by ear. All numbers are tool output. My hours for this round: @HOURS@.

## 0. SAID FIRST

1. **Three-up doorway is NOT fixed (point 2): STOPPED as ordered, figures in section 2.** The cause is the approved body's lower shoulder joint; the arms in the doorway are placed by `doorBody` in `js/storm/seats.js` (helicopter session's file). A body-side try had no effect. 7 pairs, 7.2 cm, unchanged.
2. **The seed-1 float line is green by ONE frame (point 1b)**: 31 frames clear of the water, the line needs more than 30. It is the same every run (seeded). I found no float difference between the bodies over 12 seeds; details in 1b. No body-side number was changed for it.
3. **My reading of the dive cause in the rc3 addendum was wrong.** I wrote neck and head offsets; measured, it is the shoulder joint height (.43 against .48). Section 1a.
4. **The rows worse than main are not the foot.** None of the six is cured by the boot or ankle releases; each is traced to a skeleton number in section 3. They stay worse in rc4.
5. Main moved to e6806ee9 (v0.5.26, mission-end gap) during this round; that is what is merged, not c07919cd. "Main" below is e6806ee9 unless a line says 961469a.

## 1. `test/swimmers.js` green on the build

**1a. Dive push.** Cause, measured by putting each skeleton number back alone (`probes/dive-seeded.js`, 32 m, seeds 1-3): old shoulder height .48 gives main's distances; old neck/head offsets change nothing. `Doll.orient` turns the body with forces on shoulders, hips, neck and head about the middle of the trunk; that is not a pure turn, it also pushes the body along, and with the shoulders 5 cm lower the same dive turn carried the body 0.7 to 1.0 m further out. Fix (`js/storm/sim.js`, 3 lines added, 2 changed): `orient` takes an optional `trim`, which takes out that share of the net push; only `diving()` passes one, and only for the approved skeleton (`d.D.back ? .2 : 0`). Old body, fire, space and every other move: untouched code path.

| 32 m dive, m out from the helicopter | main | build rc3 | build rc4 |
|---|---|---|---|
| seeded, 12 seeds, lowest to highest | 7.60 - 8.32 | 8.21 - 9.01 (3 seeds) | 7.51 - 8.43 |
| `swimmers.js` 10 runs | 7.7 - 8.4, 27 ok 0 FAIL x10 | 8.6 - 9.2, 4 of 9 runs FAIL | 7.7 - 8.7, **28 ok 0 FAIL x10** |

12 m and 20 m dives: 5.3-5.7 and 6.4-7.1 (main 5.4-5.7 and 6.5-7.0). Logs `r1e/SUMMARY.txt`, `swimmers-tip5-*.log`, `swimmers-m2-*.log`, `seeded-*.txt`. `zz-dive-many` exit 0; `same.js` sea and trawler exit 0; limp, deadly, body, escape, space-limbs, hoist, skid, seats, solo-winch byte-identical to their rc3 logs. The test's limit stays 9.0 (not edited); it could go back to main's 8.6 only with a wider margin than 8.7 - not proposed.

**1b. Float, seed 1.** The line asks that the float holds the casualty more than 30 frames clear of the water. rc3: 30. rc4: 31. Main: 56. Over 12 seeds (`probes/floatair.js`) frames clear where the float is kept: build 31 40 126 85 55 37 91, main 56 60 138 95 34 58 43 - neither is higher throughout. Float lost in the big sea: build seeds 2 4 6 8 11, main 4 6 8 11; the test looks only at seed 1. With the old shoulder height alone seed 1 reads 53; with the old head offsets the float is lost. So the approved body does not float differently in any way I can measure; seed 1 landed on the limit, and the dive fix moved it one frame to the right side. I changed nothing for it. If one frame is not enough, the honest fix is in how the float holds (main loses it on 4 of 12 seeds), which is not a body change.

**1c. Cable pull.** The number is the highest wire load during the dive, in body weights (limit 2.5). 32 m, 10 runs: main 1.1 - 2.1, build 1.2 - 2.2. Seeded 12: main up to 2.2, build up to 2.4 (one seed; rc3 had 2.4 there too). It is the snatch as the wire comes taut at the end of the dive; the build's is 0.1 to 0.2 higher because the body still ends up to 0.1 m further out on some seeds. Main reaches 2.2 itself.

## 2. Three-up doorway: 7 pairs, 7.2 cm - traced, not fixed, STOPPED

All seven pairs are the MIDDLE rescuer's arms while they go out of the door (mode "out"), into the arms of the two sitting beside them: left upper arm and forearm into Rescuer 2's right upper arm and forearm, steps 36-40, deepest 4.3 cm; right upper arm and forearm into Rescuer 3's left upper arm and forearm, steps 46-82, deepest 7.2 cm. Sitting still: 0.

| three-up with one number put back | pairs | deepest |
|---|---|---|
| rc4 as built | 7 | 7.2 cm |
| old shoulder height (.48), new width | 0 | 0 |
| old shoulder width (.21), new height | 4 | 5.3 cm |
| old hip width | 7 | 7.0 cm |
| elbow tuck set from `sim.js` for the approved body in the doorway (both scopes) | 7 | 7.2 cm |

The shoulder joint is 5 cm lower on the approved body, so the arm reaching the same hand pins comes out lower and wider, into the neighbour. The hand pins and the arm path while going out are set in `doorBody` (`js/storm/seats.js`), so the existing elbow-tuck rule in `sim.js` does not reach them. A fix is a gated change in `doorBody` or the seat spacing: the helicopter session's file. Tables in `r1e/cause/three-up-*.txt`.

## 3. Rows worse than main: one cause each

Method: the six scenes run with one skeleton number put back at a time (`r1e/cause/`, README there). None is the foot: the boot is the same in every column.

| row | main | rc4 | cause |
|---|---|---|---|
| wire-unclip 45 pairs / 32 joint lines (37 / 19) | lands dead on a container top 2.7 m up | lands on the deck pipes: thighs 29 cm into a pipe for 65 steps | a 15 m fall after unclipping; the approved body falls to a different spot. With the old neck/head offsets it lands as main does (38 pairs, 20 joint lines). The extra pairs are one body lying in pipework, not a new fault of the move. |
| deck-feet slide 14.8 cm (6.1) | | | the upper body's weight sits differently over the feet: old shoulder height, old shoulder width or old neck/head each bring it back to 6.2-6.7. |
| tow slide 116 cm (64.6), 73 pairs (64) | | | same cause as deck-feet: each of those three numbers alone gives 64-69 cm and 57-60 pairs. |
| hull-feet slide 29 cm (9.5) | | | hip joints 1 cm wider each side: old hip width gives 9.5, old neck/head 8.5. |
| raft-deck deepest 41.2 cm (31) | deck crew's head in the deck 31 cm | same pair, 41.2 cm | wider shoulders / head further forward as they are knocked flat: old shoulder width 29.2, old neck/head 27.7. |
| casualty-water 18.9 cm (13.6) | head into own right hand while waving | same pair | head sits 4 cm further forward and 2 cm higher: old neck/head 10.2. |
| "dropped" 47 vs 39 | | | counted per crew row (0 to 3 a row on both sides). Seeds 13-36: build 27, main 25, with the build attempting more lifts (saved 120 vs 107); first 12 seeds: build 20, main 14. Sign changes seed by seed; no drop reason is logged, so this is as far as it goes: no cause found beyond chance. |

All of these are the approved skeleton's own numbers, which the owner picked; I have not changed them. The slide rows could be answered by retuning the stance for the new body (deck and hull feet), which is move work and parked until boots and ankle are final.

Tried and NOT used: giving `orient` the old body's lever arms for the approved body, with no tuned number (`probes/lev.js`). Dive 7.42-8.31 with no trim, deck-feet 6.1 and tow 65.3 (= main), but wire-unclip 58 pairs and hull-feet deepest 38.4 cm worse than rc4. Offered as an alternative if you prefer principle to the .2.

## 4. Merge and smoke

Main e6806ee9 (v0.5.26) merged into `body-fit-r1b`, clean (index.html, js/storm/relief.js, js/storm/townart.js, test/all.sh, test/stranded.js, preview). Smoke on the merge: exit 0 (`r1e/merged-smoke.log`). stranded.js: 8 ok 0 FAIL.
`git diff --stat body-r1-rc3 body-r1-rc4 -- js test index.html`: @DIFFSTAT@

@BATTERY@

## 5. Review pages and the fire frame

@PAGES@
