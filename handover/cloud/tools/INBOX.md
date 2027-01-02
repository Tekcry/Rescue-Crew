# INBOX for cloud/tools

JOB 5, cap 4 hours: one shared wardrobe for all people, no visible change.
Why: the owner wants more detail on every person, their clothes and equipment, at no extra cost, and new uniforms must be easy to add. This is the groundwork; the detail comes later, after the owner has picked a direction. So nobody may look different after this job.
Today: class Figure (js/storm/art.js) builds every person in code. js/outfit.js holds the same people as tables (71 looks), but no game file loads it, and it was last proven equal at v0.5.21. Read handover/tools/OUTFIT.md first.
Measured at v0.5.93: flood, 6 people: 245 pieces drawn from 214 shapes, only 31 shapes shared; the dearest person is 82 pieces and 57,000 triangles, others 23 to 43 pieces and 6,000 to 32,000. Trawler, 11 people: 380 pieces, 349 shapes.
1. Bring the tables up to the live game and prove them equal again (test/outfit.js, handover/tools/outfit-sheet.js).
2. Make Figure build from the tables. Adding a person, garment, helmet or tool is then one row.
3. Share: the same shape is made once and used by everyone who wears it; colours must not need a shape or a material of their own. Pieces that move together become one.
4. Fewer triangles where nobody can see them; simpler versions further away, with no visible jump.
5. Report pieces, shapes, materials, triangles and memory before and after, per mission, and the time to build a figure.
Tests: outfit, smoke, body, bodies, joints, holds, hands if there is one, strop, dead-on-hook, hook-overhead, same.js flood and trawler storm 90. Nothing a sim reads may change. Merge origin/main first: other sessions change poses in js/storm/art.js, so touch only how a figure is built, not how it moves.
Push cloud/tools, "DONE 5: <hash>" in STATUS.md. The rules of your first prompt still hold.

ADDED 3 Jan 03:21 to job 5: js/join.js (coming in v0.5.98, flood-draws) already puts each person, the helicopter and the hook together into a few pieces as the game runs. Merge origin/main first and build on it: do not write a second joiner. What is left for you: the tables in use, shapes shared between people, fewer triangles, and simpler people far away. By your own job 1, people at sea are the largest waste of all (rows 1, 2, 6 and 8): that is the part that counts most.
