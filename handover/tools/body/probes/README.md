# Probes used for the release 1 report (copies of scratch scripts, kept so a new session can re-run them)

Git Bash. `export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"`. BEFORE = a plain copy of main (`git archive main | tar -x -C <BEFORE>`).

- `dive-seeded.js`: the dive part of `test/swimmers.js` with a seed. `node dive-seeded.js <root of a tree> <variant> <seed>`; variant `-` for the tree as it is, or one of the names in the file to put one old skeleton number back. Prints the distance out at the splash from 12, 20 and 32 m.
- `crew-seeded.js`: `test/crew.js` plus a trace of every death (who, mode, grip, wire, what killed) and a `PATCH` env to swap source text. It must sit in a tree's `test/` folder to run: copy it to `<tree>/test/zz-crew.js` (never commit it there). `SEED=n HOLD=0|1 HARM=1 node test/zz-crew.js storm pilot <flood|tanker|trawler>`. One row a process: a row run after another row in one process differs from the row alone, and runs with no SEED are not repeatable (`js/math.js` seeds the dice from `Math.random()`).
- `crew-run.sh <tree folder name in the scratchpad> <seed> <hold> <mission> <tag>`: one such run, output to `zz-out-<tag>-<mission>-s<seed>-h<hold>.txt`. The path inside is the old session's scratchpad: change it.
- `crew-make.js`: builds the PATCH strings for the old-number variants.
- `results/crew-seeded-rows.txt`: the result row of every seeded run behind the AI crew table in FIT-LOG (B = seeds 1-6, D = seeds 7-24, T = trawler; `before` = main 58d6764, `r1` = release 1 with the wire fix).

## Added 31 Dec 2026 / 1 Jan 2027 (release 1 re-report)

- `results/crew-old-commits/`: the 96 seeded rows of the first rework report. They were run on commits BEFORE the tip (main b6e1667, r1b 9040623 and others) and are kept as a record only. The rows of the re-report are in `results/crew-tip/`.
- `limp-rules/`: what the limp rules in `js/storm/limp.js` were tuned with. `probe.js` (rest shake and height for each of the 24 seeds of test/limp.js), `probe2.js` (one seed traced), `drag.js` (the drag block traced), `limp.exp.js` (limp.js with each rule behind an env switch) and `sweep.sh` (the eight neighbouring settings). Paths inside are the session's scratchpad: change them.
- `limp-rules/pics-probe-*.js`: one-expression probes for `handover/tools/body/limp-pics.js` (`PROBE=<file> node handover/tools/body/limp-pics.js <root> <out>`).
- `battery-tip.sh`: the battery of the re-report (lockstep on seven missions, smoke, 26 feature tests, dive-many, joints, and 19 fire and space tests that use limp bodies, fire in three storms).
