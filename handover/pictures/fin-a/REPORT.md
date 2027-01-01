# Fin A worn, real size, flexible blade (branch fin-a, on v0.5.30)

Card: CARD-ANKLE-FIN-A.md (branch body-fit-r1b), fin and blade part. Rigid on the shin as today; the ankle is its own later release. Colouring is "A as drawn" until the owner picks from the colour sheet: it is paint only.

## What changed
- js/fin.js (new): fin A as one welded skin (heel plate, pocket, rails, ribbed blade with two vents), heel strap, two buckles. 77.9 cm heel strap to tip (today's fin: 60 cm). Ported from the approved sheet tool.
- js/storm/art.js: swimmers with the approved body wear fin A over boot 1; the boot stays on under it. The old skeleton keeps the old fin.
- The blade bends, drawing only, no sim change: in the water it trails the kick (30 deg at most each way); stood or sat on something, a blade that points down into the surface curls up to lie on it (40 deg at most). Bent skins are made once per 2.5 deg and shared.
- js/outfit.js: row `fins` is fin A, `fins0` the old fin. index.html loads js/fin.js.
- test/outfit.js: loads js/fin.js (listed edit; nothing weakened).

## Pictures (opened)
- blade-bends.png: the blade straight, 20 and 40 deg up, 30 deg down and up, side and three-quarter.
- in-game-live-and-build.png: live v0.5.30 above, build below: stood on a deck, walking, on the upturned hull.

## What I see, clipping listed
- Stood on a deck: the fin lies on the deck, blade flat.
- Walking: the lifted foot's blade is curled up a little in the air. It should be straight there; the rule cannot tell a lifted foot from a planted one without the ankle work.
- Upturned hull: both fins lie on the steel, blades side by side.
- Swimming in the game: the fins are under the water and hardly seen; the kick bend shows only in blade-bends.png.
- Kit, boxes round the whole foot and fin, live against build (deepest cm / pairs): swim 22.7/15 and 22.7/15; deck-feet 18.7/16 and 19.7/18; deck-walk 20.6/31 and 24.8/33; hull-feet 28.7/22 and 41.3/23. Worse by about the extra length, as the card said.
- New pair: stood with feet together, left fin in right fin 19.7 cm by boxes (the card's "blades touch").
- Hull, bilge keel plate: 41.3 cm against 28.7 live.
- Pilot and crewman: unchanged, boots.

## Tests
HULLLINE
Exit 0: outfit, smoke, swimmers, skid, seats, sizes, same.js sea and trawler storm 90 (identical, no sim change).

## Not done
Frame time not measured (each fin is about 1400 triangles plus outline). No far-away lighter model. Colouring not final. Hull rule for fins (ships.js finOver) still uses the old length. No winch scene, as ruled.
