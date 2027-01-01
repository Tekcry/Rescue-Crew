# fin-a-rc1: fin A worn, real size, flexible blade (on v0.5.30 + hand-4-rc3)

## What is in
- Fin A (js/fin.js, new): 78 cm, colouring A (dark pocket, web in the swimmer's own fin colour, black rails and ribs), over boot 1, which stays on under it. Rigid on the shin, as today. Old skeleton keeps the old fin.
- The blade bends, drawing only: trails the kick in the water (30 deg at most); on a deck, floor or upturned hull it bends just enough to lie on it (40 deg at most).
- The accepted hand build (hand-4-rc3) is merged in.
- test/outfit.js loads js/fin.js (listed edit, nothing weakened).

## Tests
- Exit 0: outfit, swimmers, skid, seats, sizes, same.js sea and trawler storm 90, smoke (run alone).
- smoke failed once when run beside eight other tests ("a shader failed" in flood and rig); passed alone.
- FAIL: hull-clip 50 of 52. Two cases, squall hull 1 low side: foot and fin 2.1 and 2.2 cm in the hull steel, limit 2 cm.

## Pictures (opened)
- standing-on-deck-in-game.png: live and build, in the game.
- five-swimmers.png: all five standing, swimming, doorway seat pose (no helicopter drawn), floor sit.
- blade-bends.png: the blade at set bends.

## Known faults
- Standing on a flat deck the fin is 7.4 cm under it (live 5.7): the rigid pocket tips with the shin. The ankle release fixes it.
- Feet together, one fin overlaps the other (19.6 cm by boxes).
- Walking: the lifted foot's blade curls a little in the air.
- Upturned hull: fin boxes 41 cm into the bilge keel plate (live 29), and the two hull-clip cases above.
- Swimmer 5's fin is all dark: its fin colour on live is dark.
- Swimming in the game the fins are under water and hardly seen.
- Outfit test now takes over 3 minutes (the fingered hand).
- Not measured: frame time. No lighter far-away model.
