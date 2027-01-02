# Cloud book session: status (newest first)

## 2027-01-02 06:55 UTC - v0.5.76 and the steady recorder merged, batch 1 being refilmed
- Inbox read (17:00 note): refilm batch 1 with the steady recorder, then go on with the 63 older scenes, then the other missing places.
- Batch 1 was filmed once with the old recorder (26 of 26, no failures); cameras put right from those strips; now filming again on v0.5.76.
- Recorder: the half speed part now stops at 6 seconds (`record.js`).
- Next: read every strip, write the faults, baselines, REPORT.md.
- Counts: batch 1 places 26, scenes 26, filmed with the steady camera 0 so far.

## 2027-01-02 05:45 UTC - batch 1 scenes written, being checked
- Inbox read: first batch only. v0.5.75 merged.
- Done: 29 scene files for the 26 batch 1 places, most of them play right through; not filmed yet.
- All 26 play through and are named in moves.json. Slide rope to the hull: the game does not see the hull, the rescuer goes through it into the sea (a finding, filmed as it is).
- Now filming, 4 at once. Next: open every strip, write the faults.
- Counts: batch 1 places 26, scene written 26, filmed 0.

## 2027-01-02 04:58 UTC - started
- Commit: branch created from main 9e52906 (v0.5.74).
- Done: branch `cloud/book` made; read README, KIT.md, record.js, boot.js, page.js and the scenes; recorder being test-run on the cloud machine (software drawing, `SOFT=1`).
- Inbox: `handover/cloud/book/INBOX.md` is not on main yet (checked).
- Next: wait for `book.js` and `moves.json` (v0.5.75) on main, re-fetching every 10 minutes; then list every place with no scene.
- Counts: places 166, with a scene 63, missing 103 (figures from the task; not yet checked against moves.json).
