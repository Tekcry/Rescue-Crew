DONE: f306ff64807e29dfc35eec5962d6099f5a76157e
Faults before 7, after 0, in 52 service lines (test/service-lines.js, under 1 s). Before: 2 pairs crossing or overlapping, 2 crossing a street line, 3 not at the front.
What the owner saw: M2-feed crossed M1-cafe at 11, -37. Their poles are swapped over.
SERVICES: shop, canopy, bottle, feed, cafe, school, x4, x7 and nh2 changed. The other 43 entries are as they were.
One pole moved: M5, 2.8 m west (-8.7 to -11.5, in the grid only). From M4, x4's line ran under the street wires; from M5's old place it went through the tree. ware and m7 hang on M5, so their lines shift with it.
Tests, all pass, before and after: power-net, powerlines, town-solids, town-check (10 seeds), town-places, town-table, town, ai-lands, same flood storm 90, same with SOLO=1. service-lines passes after.
Rules chosen: crossing or under 0.5 m apart from above is a fault at any height; the first 3 m from a shared pole are not judged. Front of a house: its nearest street; of a shop, depot, church or school: the main street, as townart.js draws it.
Left: M3-pub still passes over 1.3 m of the corner of the bottle shop's roof, clear above it, as before.
Not checked: the town was not looked at in the browser. townart.js is not changed.
Picture: handover/cloud/lines/before-after.svg
