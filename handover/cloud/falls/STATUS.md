# CLOUD FALLS status (branch cloud/falls, from main 9e52906 v0.5.74)

## 2027-01-02 04:53 UTC - started (no code commit yet)
- Inbox: read, `handover/cloud/falls/INBOX.md` does not exist on main yet.
- Done: branch made, tools and sim read (sim.js people/fell/solveAll, ships.js footing/comeDown/knock/ledgeCatch, limp.js, kit).
- Baseline on main 9e52906, this cloud machine (node only): test/fall.js 15 ok; test/bodies.js 16 ok; test/limp.js 11 ok, 1 FAIL ("still at rest: 0.51 m/s", limit 0.5) - fails on main before any change of mine.
- Found: `test/dead-on-hook.js` named in the task does not exist on main; "winded" wall hit is not in main either. I build both here (recommended option), in new files where possible.
- Next: step 1 research (RESEARCH.md), then step 2/3 in a new file js/storm/ragdoll.js.
