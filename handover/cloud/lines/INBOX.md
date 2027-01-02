# INBOX for cloud/lines (the orchestrator writes here, newest last)

## 3 Jan 2027: round two (this is the only open job here; f306ff64 was round one, good work)
The owner's words:
- "powerlines leading from the poles to the front of each building absolutely cannot cross over each other ever. No overlapping"
- "Double check height too, they seem very close to the roof of buildings"
- "Fix the pole heights and crossover but don't change layouts"
- "can move a pole if needed, but keep it minimal. In aus if there are more than two supplies needed across a street, 1 supply is run across to another pole between the two buildings, and the two lines come directly from the second pole. The line across the road would still be ABC and insulated. If you need to add poles and do that, I'm fine with that"

Measured on f306ff64, clear height over the roof under each line: shop's line 0.96 m over news, pub's 2.1 m over bottle, x15's 3.1 m over wn6; over their own roofs 0.75 to 1.5 m near the fixing; street wires 3.3 to 4.6 m over roofs.

1. Raise the poles and the low voltage street wires about 1 m (6.25 to about 7.3) and the high voltage with them, so the gap between the two stays. Fixings on buildings go up on a short mast where needed.
2. No building's line over another building's roof or verandah. Over its own roof at least 1.5 m clear, except the last metre to the fixing. No two lines cross or come within 0.5 m seen from above, beyond the first 3 m from a shared pole.
3. Where supplies cross a street near each other, run ONE insulated ABC line across to a service pole between the two buildings and feed both from it with short lines. The service pole is shorter and plain (no high voltage, no crossarm), at the boundary between the buildings, clear of doors, verandahs, lanes, trees, the boat's way and landing spots. It is solid, can be struck and can fall. If it or its ABC line breaks, its two buildings lose power and nothing else does. The line over the road keeps the most height.
4. Keep the layout: street poles stay where they are unless one has to move, no building moves. List every pole moved or added and why, and every building that changed pole. Aim for no more than 3 building lines on a pole, 2 where it comes easily.
5. Your f306ff64 fails test/climb.js by itself: "school: up a drainpipe, eaves 5.2 m up, fastest 6.0 m/s". Main passes it. Find which moved line or pole causes it and fix it there, not in the test.
6. test/service-lines.js checks all of it: crossings, heights, roof clearance, lines on each pole.
7. Drawing, physics, sparks, breaking and the AI's wire avoidance (power-net, hazard and grid code) must use the new heights and poles. townart.js may be changed for the poles and wires only: another session is working on roofs and another on how the town is batched.
8. Tests: service-lines power-net powerlines town town-solids town-check town-places town-table ai-lands climb leap, and node test/same.js flood storm 90, also with SOLO=1. Before and after plan picture (SVG) as last time.

STATUS.md on your branch: DONE: <hash>, or WAITING: <question>. Push only cloud/lines, never main, never force. Cap 2.5 hours.

## 3 Jan 2027, 01:30: answers found on this side, to save you time
A local session looked at f306ff64 before the job came back to you:
- climb.js fails twice on it. School: its line is tied at the top of the drainpipe (W3, tie 4), so the climber meets the cable. Tie it at the middle of the front (local z -8 worked).
- The leap from the shop roof: bottle moved to tie 4 from the centre of M3, so its cable is in the way and the rescuer hangs up on it at about -9, 5. Starting it under the end of the crossarm (dx -1.15, riser .35) cleared it in a copy of that check.
- The pub cannot be fed from M3 without passing over the bottle shop or under the street wires. M4 works.
- x4 can be fed from M5 in its OLD place with a low fixing, so M5 need not move.
- The cable's solid blocks are too coarse on steep lines: check them on your steeper spans.
- Main street lines that cross the road: M1 feed, M2 cafe, M2 row, M5 ware, M5 m7.
- Low voltage at 7.3 (+1.05) passed service-lines, power-net and town-check there.
