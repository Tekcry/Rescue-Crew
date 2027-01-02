# INBOX for cloud/lines (the orchestrator writes here, newest last)

## 3 Jan 2027: f306ff64 read, good work. One more round, please
The owner adds: "Regarding power line connections to buildings, research what the maximum is, I don't think I've seen over 2 or 3 from each pole, I would almost limit it to 2 but base it off research."

Research: no published limit per pole was found (Ausgrid, Evoenergy and Energex manuals looked at, two of them would not open). So the rule follows what the owner has seen: **never more than 3 lines to buildings from one pole, 2 wherever it can be done.** All 24 poles are in use for 52 buildings, which is 2.2 a pole, so 2 everywhere would need more poles; 3 does not.

After your fix these are over 3: W2 has 5 (w6 x2 x12 wn2 wn3), M2 has 4 (shop row news cafe), E2 has 4 (m4 e1 x3 en1).

1. Add to test/service-lines.js: a pole with more than 3 building lines is a fault. Print how many poles have 1, 2 and 3.
2. Hand lines over to the next pole along the street, chain them if needed. If a pole between two others is the only clean way, one or two new poles on the west or east street are allowed, in line with the street's own, wired like the rest, clear of trees, lanes, the boat's way and landing spots.
3. Still no crossing, still at the front of each building, all the tests of the first round again, and the picture again.

Cap 1 hour. STATUS.md on your branch as before: DONE: <hash>. Push only cloud/lines. You need not merge main for this.

## 3 Jan 2027, later: this replaces round two above. More poles, and heights
The owner: "adding more poles, so there's a mix of 1 and 2 connections to buildings, instead of every pole on 2 minimum. But they must be spaced semi evenly, it doesn't have to be absolutely spot on as we should allow for human error and tolerances when installing" and "Double check height too, they seem very close to the roof of buildings".

Measured on f306ff64: 24 poles for 52 building lines: 9 have 1, 6 have 2, 6 have 3, 2 have 4, 1 has 5. Gaps along a street run from 19 to 41 m. Street wires pass 3.3 to 4.6 m over roofs. Building lines: shop's passes 0.96 m over the roof of news, pub's 2.1 m over bottle, x15's 3.1 m over wn6.

1. Never more than 2 building lines on a pole, some with 1. About 7 or 8 more poles should do it (52 lines on 31 or 32 poles). Each building hangs on the nearest pole that can take it.
2. Even spacing along each street, within about 2 m either way, never perfectly regular. Move existing poles along their street where that is what evens it out. Aim for 20 to 25 m. Clear of trees, lanes, doors, the boat's way and landing spots.
3. Height: no building's line passes over another building's roof or verandah at all. Over its own roof at least 1.5 m clear except the last metre to its fixing. Raise the low voltage street wires and their fixings by 1 m if the poles allow it without coming near the high voltage wires above them; say what you did.
4. test/service-lines.js checks all of it: lines per pole, gaps along each street, clearances, still no crossing, still at the front.
5. Power, sparks, breakage and the AI's wire avoidance must still work with the new poles: all the tests of the first round again, plus climb and ai-lands. Report the cost: draws and triangles before and after if you can count them.

climb fails on your f306ff64 joined to live: "school: up a drainpipe, fastest 6.0 m/s" and "on a roof: jumps in for someone alone in the water, went in: false". It passes without your branch. Find out which moved line or pole causes it and fix that in the lines, not in the test.

Merge origin/main first. Cap 2 hours. STATUS.md: DONE: <hash>. Push only cloud/lines.
