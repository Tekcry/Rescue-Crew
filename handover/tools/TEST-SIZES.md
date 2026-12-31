# Tests ask for sizes by name

Why: 14 tests type the hoist offset (2.92, one of them 2.9) and many more type seat and door numbers. When the helicopter or the body changes on purpose, those tests fail without being wrong.

## A new test

```js
const B = require('./lib/boot.js')(), Z = require('./lib/sizes.js')(B);   // more game files: require('./lib/boot.js')({ more: ['storm/rig'] })
const s = new B.Sim('squall', { mission: 'tanker' }); B.go(s, 60);
s.heli.pos.x -= Z.hoistX;                                                 // not 2.92
B.say(s.hook.y < s.heli.pos.y, 'the hook hangs under the helicopter'); B.done();
```

- `test/lib/boot.js`: the one sim boot (`Sim`, `V`, `go`, `say`, `done`). `GAME=<checkout>` takes the game's files from another branch.
- `test/lib/sizes.js`: `hoist`, `hoistX`, `doorOff`, `doorHold`, `pilotSeat`, `crewSeat`, `home`, `near`, `wireMin`, `wireMax`, `dt`, `tall`, `ballOf(part)`, `parts`. All read from a sim; none typed. `tall` is the lift that stands a body on a surface (0.93), not head height.
- `node test/sizes.js`: proves the names equal what the old tests type today. It fails when the game changes a size, which is the signal to convert the tests below.

## Old tests

- `node handover/tools/test-literals.js` lists every test line that types a number equal to a named size (137 lines in 63 files on main). READ each line before converting: 0.15, 0.95 and 0.12 are common numbers and most of those lines mean something else. The hoist lines (20, in 14 files) are real.
- Convert only after body-fit, climb-fix and space-move are merged: all three edit tests. Hoist first. `test/pilot-seat.js:12` types 2.9, not 2.92 - decide whether the 2 cm is meant before changing it.
- Not built yet: a named standing height and seat positions per seat name; add them to `sizes.js` when a test needs them, read from the sim, never typed.
