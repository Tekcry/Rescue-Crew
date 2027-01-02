# Inbox for the cloud space session (newest at the top)

## 2 Jan 2027, 16:15 - stop after the camera step
The plan's 5-hour limit is being used too fast and space is the owner's lowest priority. FINISH `space-cam-rc1` (camera never inside or seeing through a door, wall, hatch or the player's own body; the fixed-route test; strip and clip), push it, write REPORT.md for that step, put "DONE: stopped after space-cam-rc1 by the orchestrator" at the top of STATUS.md, and end. Do not start the push-off or arms steps; they will be restarted later.

## 2 Jan 2027, 16:05 - change of job, from the owner
Owner: "ignore the repair rework, only focus on the feedback fixes, space is low priority, i just want to get movement working smoothly".

- DROP step 4 (`space-plate-rc1`, plate and sealant) and step 5 (`space-jobs-rc1`). Do not build them.
- KEEP, in this order: step 1 `space-cam-rc1`, step 2 `space-push-rc1` (push-off), step 3 `space-arms-rc1` (arm clipping, body lock), then a smoothness pass `space-smooth-rc1`.
