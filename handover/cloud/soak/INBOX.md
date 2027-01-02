# INBOX for cloud/soak

Low priority: after your three jobs. The rules of your first prompt still hold, with one change: for these jobs you may change how things are drawn in js/storm/fleet.js, js/storm/art.js and the files of the helicopter and vehicles. Merge origin/main before each job. Still not yours: js/look.js, js/storm/townart.js, town.js, ships.js, wash.js, limp.js, and everything about people (cloud/tools job 5 and others have that).

The owner: "a similar graphical detail pass of vehicles, making them more detailed, realistic and believable while optimising performance. [...] basically all assets, ranked by how often they are seen by players [...] maybe in a table for ease of further use."

JOB 4, cap 3 hours: the ranking, and one table for all assets. No visible change.
a) Play every mission by script from the seats players really use (pilot, rescuer on the hook, on foot, in the water; day and night) and measure for every asset except people: in how many frames it is seen, and how large on the screen. Score = share of time seen x size. Use handover/tools/assets.js from origin/cloud/tools for the costs if it is there (read only, do not change it there).
b) Write handover/assets/RANKING.md, best seen first, one row each: asset, missions, score, draw calls, triangles, textures, how believable it is today (1 to 5, with one line on what looks false), what the real one has that ours lacks, effort. Vehicles marked as such: helicopter outside and cabin, trawler, tanker, rig, lifeboats and rafts, small boats, cars, utes, trucks, the train, aircraft, and the spacecraft.
c) Make assets data, as js/outfit.js does for people (read handover/tools/OUTFIT.md): one table of parts, each a row (shape, size, colour or material, place, from which distance it is drawn), one builder that shares shapes and materials and joins what moves together, and simpler versions further away with no visible jump. A new vehicle should be rows, not new code. Move ONE vehicle over, the car in the flood, prove it is the same picture, and write the guide: handover/tools/ASSETS.md.

JOB 5 and on, cap 3 hours each: one asset at a time from the top of the ranking, vehicles before other things of the same score. Most likely the helicopter's outside comes first, then its cabin.
- Research first: photos and drawings of the real thing in service, sources noted. Build what the real one has: panel lines, rivets where they can be seen, doors, handles, hinges, windows with thickness, lamps, markings, wear, salt and dirt where they really gather. Invented names and numbers only, no real operator's markings or logos.
- Style: believable, natural light, no black outlines, no glitter. People stay cartoon-like; things may be realistic.
- What people stand on, hold, climb or hit stays exactly where it is, and no physics changes.
- Cost: no dearer than today in draw calls, triangles and texture memory, measured near and far. If detail needs more, save it elsewhere on the same asset first.
- Pictures before and after, same camera, day and night, near and from where players see it most. Check for parts passing through each other.
- Tests: smoke, solid, the tests that name the files you changed, same.js for the missions it is in, storm 90.
Each asset is its own commit. Push cloud/soak and add "DONE 5a: <hash> <asset>" and so on to STATUS.md.
