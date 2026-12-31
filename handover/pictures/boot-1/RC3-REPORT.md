# boot-1-rc3 = main d66e2f15 + boot 1, fire people left alone

Fix for the reviewer's one fault (feedback/reviews/boot-1-rc2.md): everybody on the old skeleton keeps the OLD boot, the old trouser band and the old shin outline until the fire fitting. Boot 1 is not widened.
- js/storm/art.js: 5 conditions on `nb` (the approved body). js/outfit.js: rows `turnout0`, `fireBoots0`, `swimBoots0`, and `wear` picks them when the doll has no `back`.
- Proof, `rc3/fire-people-and-doorway.png` (opened): firefighter and two residents built on the old body, live against rc3. Every drawn point, placing and colour hashes the same (firefighter 45 pieces, residents 40). `node handover/tools/body/oldboots.js LIVE_TREE . OUT`.
- Boot wearer seated in the doorway: bottom row of the same sheet, a pilot in boots in the game's doorway pose. Boot 1 clean, hem on the cuff, no trouser through the boot. Limit: it is the pose out of the helicopter. In the game nobody in boots sits in the doorway today: all crew wear fins (`rc3/doorway-in-game-fins.png`, three-up scene).
- Tests, 0 FAIL, exit 0: outfit, smoke, swimmers, skid, seats, sizes, sizes-hoist, body, bodies, fire.js storm 1, same.js sea storm 90. Kit three-up: 3 pairs 4.2 cm, as rc4.
- Not in it: the knee pads (not live yet). Merge main again after v0.5.29.
- Not done: no in-game fire frame compared pixel for pixel (game frames differ run to run); the hash is of the figures themselves.
