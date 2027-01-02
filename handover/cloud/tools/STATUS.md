# cloud/tools: status

DONE 1: db6d5862

## Job 1: what every asset costs
- `handover/tools/assets.js` names every model, effect, material and texture after the code that makes it (plain words in `assets-names.json`), in all seven missions and on the title page. All of them in 107 to 134 s on this machine, which has 4 cores and no graphics card; a machine with a card was not tried.
- `test/asset-budget.json` and `test/asset-budget.js` (30 s). Proven on a copy of the game with a box added to the helicopter and three loose balls: it names both and fails. Two runs give the same counts.
- The budgets hold what is in the scene wherever the camera looks (pieces, draws with all of it shown, shadow, water, triangles, kB), not the draws of one picture: those change whenever the camera or the AI does.
- `node test/smoke.js` (v0.5.93, SOFT=1): all 15 pass. With SOFT=1 it leaves out its menu part (the longest frame while turning through the rescues), so that was NOT checked. No game file was changed.

Ten worst. Waste is in draw calls that need not be made, at the worse of two moments (2 s in, and at work), one player, Storm, 1920 x 1080:

| | Asset | Worst in | Waste | Picture / shadow / water draws | What to do |
|---|---|---|---|---|---|
| 1 | People at sea, body and clothes | tanker | 188 | 117 / 93 / 0 | 62 of the 117 are under 3 dots across and 44 are hidden: simpler far away, one shape for the shadow |
| 2 | People at sea, limbs | tanker | 131 | 92 / 74 / 0 | the same |
| 3 | Fire building doors | fire | 124 | 80 / 84 / 0 | 74 of 80 hidden; 75 materials of their own, most of them the same: share, then join |
| 4 | Oil rig | rig | 121 | 67 / 59 / 63 | 66 materials, only 13 different: share, then join |
| 5 | Flood town buildings | flood | 120 | 56 / 37 / 89 | join by material; join for the water map |
| 6 | People at sea, eyes and face | tanker | 107 | 90 / 48 / 0 | 85 of 90 under 3 dots across: leave out from far away |
| 7 | Street at the fire | fire | 76 | 12 / 7 / 0 | 1.04 million triangles, drawn while standing indoors; 39 MB |
| 8 | People at sea, small parts of the kit | tanker | 58 | 46 / 35 / 0 | leave out from far away |
| 9 | Floating wreckage | rig | 52 | 30 / 30 / 0 | 16 hidden; join for the shadow map |
| 10 | Upturned trawler | trawler | 49 | 32 / 24 / 24 | 18 materials, 16 different: share, then join |

Rows 1, 2, 6 and 8 are one thing: everybody at sea is drawn in full at any distance. Together that is about 484 of waste on the tanker.

Not covered: the two space stations were looked at only from inside the rescue ship, so what is drawn in their rooms and outside is counted in the scene but not in a picture. Draws on screens of another size differ in "tiny" only: an iPad shows more dots, so fewer things are under 3. Processor times (`--times`) name only what the asset's own file moves; what js/main.js moves itself has none.
