# Boot 1 release candidate: boot-1-rc1

Game change against body-r1-rc4: `js/storm/art.js` only (+33 -5). No test edited. Main (v0.5.27) not merged yet; only index.html's version line should differ.

**What players see:** pilot, crewman, casualties, kid and firefighter get boot 1. The five swimmers look the same as rc4, because their fins stay on (0 pixels differ, close up, all five, three views). Boot 1 on a swimmer shows only if fins are switched off. Space suits keep the old boot.

## Checks (logs in rc1/)
- smoke 16, sizes 5, sizes-hoist 3, skid 52, seats 38, body 30, bodies 16: 0 FAIL. same.js sea storm 90: exit 0.
- Kit, six scenes, build and rc4 give the same row in every scene:

| scene | result | clip pairs | deepest cm | joint lines | slide cm |
|---|---|---|---|---|---|
| door-sit | pass | 0 | 0 | 0 | 0 |
| skid-out | FAIL | 0 | 0 | 3 | 1.8 |
| skid-off | FAIL | 33 | 33 | 0 | 0 |
| wire-hang | FAIL | 13 | 33 | 0 | 0 |
| swim | FAIL | 15 | 18.2 | 11 | none set |
| deck-feet | FAIL | 16 | 18.7 | 10 | 14.8 |

- 352 kit pictures compared with rc4: 163 differ. rc4 against itself also differs (122 of 352: light, shadow, smoke). Of the largest differences opened, the only real one is the crewman's boots in deck-feet (rc1/in-game-crop.png).

## Pictures, all opened
- rc1/swimmers-boots.png: five swimmers, fins off, front / side / above.
- rc1/swimmers-fins.png: the same, fins on.
- rc1/swimmers-play.png: 9 m, game lens, actual pixels, fins on and off.
- boot-1-closeup.png: pilot, crewman, casualty, firefighter, kid. "TODAY" is rc4.
- rc1/strips1.png, strips2.png: side-view strips of the six scenes.

NOT opened: the kit's 71 enlarged review pages. Not run: swimmers.js, the dive scene, any scene with a casualty's or firefighter's boots in close contact.

## Clipping and faults seen
Boot 1:
1. Toe in the deck, heel high (all wearers): fault 1, goes with the ankle joint.
2. Outlines of the two boots meet between the feet: fault 5, known.
3. Small pale wedges at the outer bottom corner of the heels, back view: known, with fault 1.
4. Swimmers, fins off: the outline ends in a short tick at the outer bottom corners, front view.

Not from this change, same in rc4:
5. Fins on: heel of the leg shows through the foot pocket (suit colour under the black), ragged pocket edge; the two blades touch.
6. Swimmers' knee band: ragged upper edge with small dark ticks above it.

Tool: `node handover/tools/body/boot1-swimmers.js [rc4 tree]`.
