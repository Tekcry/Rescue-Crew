# Tests ask for sizes by name

Why: 14 tests type the hoist offset (2.92, one of them 2.9) and many more type seat and door numbers. When the helicopter or the body changes on purpose, those tests fail without being wrong.

## A new test

See `test/sizes-hoist.js`: a whole test with no typed size, written on the two files below (3 ok on main and against body-fit).

- `test/lib/boot.js`: the one sim boot (`Sim`, `V`, `go`, `say`, `done`). `GAME=<checkout>` takes the game's files from another branch.
- `test/lib/sizes.js`: `hoist`, `hoistX`, `doorOff`, `doorHold`, `pilotSeat`, `crewSeat`, `home`, `near`, `wireMin`, `wireMax`, `dt`, `tall`, `ballOf(part)`, `parts`. All read from a sim; none typed. `tall` is the lift that stands a body on a surface (0.93), not head height.
- `node test/sizes.js`: proves the names equal what the old tests type today. It fails when the game changes a size, which is the signal to convert the tests below.

## Old tests

- `node handover/tools/test-literals.js` lists the SURE lines only: the hoist offset typed on a line that places the helicopter (19 lines in 14 files on main), and two coordinates of one named point typed side by side (none on main). `--likely` adds a number equal to a named size on a line that names what it belongs to, in a test that speaks of the helicopter (read each: several are still something else). `--all` lists every equal number (137 lines in 63 files): 0.15, 0.95 and 0.12 are common numbers and most of those mean something else.
- Convert only after body-fit, climb-fix and space-move are merged: all three edit tests. Hoist first. `test/pilot-seat.js:12` types 2.9, not 2.92 - decide whether the 2 cm is meant before changing it.
- Not built yet: a named standing height and seat positions per seat name; add them to `sizes.js` when a test needs them, read from the sim, never typed.

## The hoist conversion as a patch (NOT applied)

`handover/tools/test-hoist-by-name.patch`: 8 test files, 11 places, `2.92` -> `s.C.hoist.x` (cable deck line orders-sea slack strop swept swimmers). Exact: the game's hoist.x IS 2.92, so no result can change. Apply only after body-fit, climb-fix and space-move are on main: `git apply --check handover/tools/test-hoist-by-name.patch`, then `git apply`, then run those 8 tests; if `--check` fails a branch has touched the line, redo that line by hand.
Left out on purpose: the 9 lines that type `2.9` (basket hold noguard pilot-seat seat-lock smoke strop x2 swimmers). 2.9 is 2 cm short of the hoist; whether that is meant is a decision, so they stay typed and are listed by the scanner as `NOT the game's 2.92`.
