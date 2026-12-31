# test/limp.js on the approved body - findings, 31 Dec 2026 (not fixed)

Command: `node test/limp.js` (`V=1` prints the seeds and the fastest points). Fire mission, a person who has passed out, on the floor.

| Build | still at rest (limit 0.5) | nothing flies off (limit 12) | dragged along the floor |
|---|---|---|---|
| main b6e1667 | FAIL 0.50 | ok 11.9 | ok |
| rejected release 1, rework | FAIL 8.33 | FAIL 20.6 | FAIL 12.2 |

`js/storm/limp.js` and `js/fire/sim.js` are main's on the rework. Only the skeleton numbers differ.

1. Skeleton numbers put back to main's one at a time, rework otherwise: head point `hd` back gives rest 1.40 and flies 11.7; neck `nk` 4.69 / 13.0; shoulder width 5.92; shoulder height 6.53; hip width 7.97; `back` no change. The head point carries most of it.
2. On MAIN the twitch at rest is two limp rules pushing against each other: "hands rest against the body, not in it" and the upper-arm range rule. Either one off: rest 0.02 to 0.04.
3. `limpfix1.js` (the hand rule stands down while the arm rule is turning that arm): main rest 0.33 ok, flies 11.9, every line ok. Rework rest 1.56, still FAIL.
4. Rework, remaining after 3: the head. Neck rule strength `.35 * l` to `.1 * l`: rest 0.53, dragged ok, flies 20.3.
5. The same three changes (`limp-fix3.js` = 3 + 4 + hand push .01 to .004) on main: rest 6.15, FAIL. So tuning numbers moves the fault from one body to the other.
6. "Flies off" on the rework: seed 3 of the test, left foot, steps 23 to 28 of the collapse: the body sits down on its own heel; the foot is held between the floor, the knee's fold limit and the least-distance link from hip to foot. The stored speed reads 20 m/s; the foot itself moves about 5 cm a step. Main is at 11.9 of 12 in the same place.

Conclusion: the limp rules push single points without an equal push back, and sit on their limits on main already. A proper cure makes those rules push both ways and damps them, then re-proves every mission that uses a limp body. That is its own piece of work, about 3 to 4 h with lockstep, not a number change in the body release.
