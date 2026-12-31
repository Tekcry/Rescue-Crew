# Boot 1 release candidate: boot-1-rc2

boot-1-rc1 plus body-r1-rc5. Read RC1-REPORT.md for the pictures, the kit table and the clipping list: all of it still holds.

- **Why rc2:** test/outfit.js was red on rc1 (the outfit table did not have boot 1). It was not in the light gate.
- **js/storm/art.js:** one line since rc1. `boot1` and `shinInk` are added to the list of names `Art` gives out, so the table can use them. Nothing drawn changes: the boots, fins and five-people sheets redrawn are byte for byte the rc1 ones. The play-distance sheet differs by 292 pixels, none at boot height; two runs of the same code differ by 368.
- **js/outfit.js (loaded by nothing):** boot 1, the raised trouser hem and the firefighter's band are rows; suits and the station keep the old boot. No test edited beyond rc5's.
- **Limit:** the table calls the game's own boot function, so test/outfit.js proves who wears which boot and where, not the boot's shape.
- **Checks (rc2/SUMMARY.txt):** smoke, stranded, outfit, swimmers, sizes, sizes-hoist, skid, seats, body, bodies, relief, score: 0 FAIL. same.js sea storm 90 exit 0. Kit scenes not re-run: no drawing or sim change since rc1.
- **Still open:** the kit's 71 enlarged review pages not opened; dive scene not run; main v0.5.27 not merged.
