# INBOX for cloud/lines (the orchestrator writes here, newest last)

## 3 Jan 2027: f306ff64 read, good work. One more round, please
The owner adds: "Regarding power line connections to buildings, research what the maximum is, I don't think I've seen over 2 or 3 from each pole, I would almost limit it to 2 but base it off research."

Research: no published limit per pole was found (Ausgrid, Evoenergy and Energex manuals looked at, two of them would not open). So the rule follows what the owner has seen: **never more than 3 lines to buildings from one pole, 2 wherever it can be done.** All 24 poles are in use for 52 buildings, which is 2.2 a pole, so 2 everywhere would need more poles; 3 does not.

After your fix these are over 3: W2 has 5 (w6 x2 x12 wn2 wn3), M2 has 4 (shop row news cafe), E2 has 4 (m4 e1 x3 en1).

1. Add to test/service-lines.js: a pole with more than 3 building lines is a fault. Print how many poles have 1, 2 and 3.
2. Hand lines over to the next pole along the street, chain them if needed. If a pole between two others is the only clean way, one or two new poles on the west or east street are allowed, in line with the street's own, wired like the rest, clear of trees, lanes, the boat's way and landing spots.
3. Still no crossing, still at the front of each building, all the tests of the first round again, and the picture again.

Cap 1 hour. STATUS.md on your branch as before: DONE: <hash>. Push only cloud/lines. You need not merge main for this.

## 3 Jan 2027, later: nothing more to do here, thank you
The owner decided: fix heights and crossings, do not change the layout (no new poles, none moved). A local session does that on top of your f306ff64. Please do not start round two and push nothing more to cloud/lines.
