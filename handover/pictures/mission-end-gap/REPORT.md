# Mission-end gap - battery on 373a8ca (1 Jan 2027)

Tree: branch `mission-end-gap` 373a8ca = d948490 + main 961469a (v0.5.24) merged, exported with `git archive`. Main has since moved to db9a569 (townart.js, index.html only): not merged.
Change against main: `js/storm/relief.js` 3 lines (STRAND = 12: helicopter lost, no relief coming, no boat -> the rescue ends "crew" 12 s after the wreck comes to rest), new `test/stranded.js` (8 lines), one line in `test/all.sh`. No test edited or weakened.

Results (`battery/gap-SUMMARY.txt`, every log beside it):
- stranded 8 ok 0 FAIL.
- same.js storm 90: sea, trawler, tanker, rig, flood, each with a full crew and solo (one person + AI): 10 of 10 exit 0. smoke exit 0.
- relief 23, respawn 75, late 11, score 38, own-plan 10, solo-winch 27, dive-stays 6, winch-call 4, hoist 15: all 0 FAIL. respawn trawler/tanker/rig/flood exit 0.
- crew.js pilot, 2 rows each: squall trawler 3/3 277 s, 3/3 292 s; storm trawler 6/6 346 s, 6/6 438 s; monster trawler 4/9 366 s, 3/9 388 s; squall flood 8/8 469 s, 7/8 1192 s; storm flood 5/10 561 s, 9/10 701 s; monster flood 7/12 450 s, 1/12 ended "crew" at 268 s. All rows end; none "not ended".
- Kit: `check.js changed --base 961469a`: "3 files differ; scenes picked: none" - nothing drawn or posed changes, so there is no review sheet.

NOT done: the same crew rows on main for comparison; no run of the seed that never ended on the body build (trawler storm seed 5 hold 0, body-r1-rc3 report section 0.2) on this branch; nothing played by a person. squall flood "fight wind" took 1192 s (19.9 min) with one helicopter lost - at the 15-20 minute mission limit; not looked into (may be the same on main).

## Added later: the same crew rows on main 961469a (battery/gapmain-SUMMARY.txt)

- main crew squall pilot trawler exit 0 : saved 3/3 in 261 s,saved 3/3 in 111 s, 0 not ended
- main crew squall pilot flood exit 0 : saved 7/8 in 442 s,saved 7/8 in 610 s, 0 not ended
- main crew storm pilot trawler exit 0 : saved 6/6 in 364 s,saved 6/6 in 401 s, 0 not ended
- main crew storm pilot flood exit 0 : saved 6/10 in 477 s,saved 3/10 in 470 s, 0 not ended
- main crew monster pilot trawler exit 1 : saved 5/9 in 1200 s,saved 4/9 in 373 s, 1 not ended
- main crew monster pilot flood exit 0 : saved 4/12 in 641 s,saved 8/12 in 581 s, 0 not ended
- DONE
