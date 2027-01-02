# CLOUD FALLS status (branch cloud/falls, from main 9e52906 v0.5.74)

## 2027-01-02 05:17 UTC - step 2/3 WORK IN PROGRESS, do not merge yet (commit: the one that adds this entry)
- Done: RESEARCH.md (b6a6637). First version of falls and limp body, appended to js/storm/limp.js.
- Tests with it: fall 15 ok, bodies 16 ok. Earlier run of this code, before the last fixes: hurt, plights, swimmers, swept, lives, respawn, grab, carry, strop, hoist pass.
- FAILING because of this change: climb (AI at grip 0.4 by w6, without its ring), limp ("nothing flies off" 13.9 m/s, drag distance, "still at rest" worse than on main).
- FAILING on main too: deadly (2 lines), limp "still at rest" (0.51 m/s).
- A temporary debug line (__FALLDBG) is still in limp.js and comes out before release.
- Not run yet: same.js, play, smoke, jump. Not made yet: test/ragdoll.js, kit scenes, strips and clips.
- Next: fix climb and limp, then lockstep.

## 2027-01-02 04:53 UTC - started (no code commit yet)
- Inbox: read, `handover/cloud/falls/INBOX.md` does not exist on main yet.
- Done: branch made, tools and sim read (sim.js people/fell/solveAll, ships.js footing/comeDown/knock/ledgeCatch, limp.js, kit).
- Baseline on main 9e52906, this cloud machine (node only): test/fall.js 15 ok; test/bodies.js 16 ok; test/limp.js 11 ok, 1 FAIL ("still at rest: 0.51 m/s", limit 0.5) - fails on main before any change of mine.
- Found: `test/dead-on-hook.js` named in the task does not exist on main; "winded" wall hit is not in main either. I build both here (recommended option), in new files where possible.
- Next: step 1 research (RESEARCH.md), then step 2/3 in a new file js/storm/ragdoll.js.
