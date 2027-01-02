# The speed gate: every release, against the live one

On the laptop (graphics card), before a release, in the candidate's folder:

    node test/gate.js

Exit 0 pass, 1 held, 2 could not run. It says what grew, and where. `changed.jpg` (its path is on the last line) has old beside new for the pictures that changed: look at it, the gate does not judge whether a picture is good.

On GitHub the `gate` job of release-check.yml does the counting half by itself (`SOFT=1 node test/gate.js --counts`): nothing is drawn there.

| | limit | why |
|---|---|---|
| draws a picture | +3%, 15 at least | a build against itself: 0 difference |
| triangles | +5%, 10k at least | same |
| shader programs | +2 | same |
| graphics memory | +5%, 4 MB at least | same |
| shadow pictures a picture | none | same |
| near black | +4 points, or 2 of 96 parts gone dark | |
| burnt white | +2 points | |
| flicker, camera still / turning | +0.6 / +1.2 points | a dot that goes lighter and back in three pictures |
| a person against what is behind them | falls under 14 of 441 | |

A price worth paying: `node test/gate.js --accept "why"` straight after the run that held. It goes into test/gate/prices.json with what it was and what it may be, and covers that much and no more. Commit it.

After a release: `node test/gate.js --record v0.5.86`, and commit test/gate/history.json. From then on anything more than a tenth over the best of the last ten releases is printed under CREEP, even if each step was small.

Missions and levels come from the game's own lists (RESCUES, Device). A level or mission the live build does not have is shown as new and cannot be held.
Milliseconds are this machine's, old and new in turns, and only reported. Shaders once built are kept in the temp folder (rc-gate): the first run after a big change to them takes several minutes, later ones about two to three.
NOT COVERED: a real iPad or iPhone, long play, the title page, two people on a split screen apart at sea, whether it looks real.
