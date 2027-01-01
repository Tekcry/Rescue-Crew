# Card: ankle joint + fin A worn + flexible blade

No code before this is accepted. Base: hand-4-rc2 (v0.5.29 + boot 1 + hand), or main once those are live.
Sources: handover/tools/body/FIN-A-NOTES.md, FIN-BLADE-OPTION.md, BOOT-SHAPES.md (branch body-fit; measured sheets, no game code).

## Hours, said plainly
The 3 h + 1.5 h the owner was given are fin A worn and the flexible blade. The ankle was never in that figure. Ankle as below (drawing only): 4 h. Total 8.5 h. The old sheet's 8 h ankle moved the hips and the foot points in the sim; this card does not.

## The ankle
- Drawing only, in `Figure.update`. The sim's foot point, every pose and lockstep stay as they are. The foot turns about the ankle; nothing else moves.
- Range: 35 deg sideways, 35 toes up, 50 toes down. Past that the foot stops and a gap shows (decks steeper than about 23 deg sideways or 26 bow up).
- Approved body only. Fire mission and space keep the rigid foot.
- Boot wearers get it too (casualties, pilot): the same rule, sole flat on what they stand on.

## Which poses use it, and what the foot does
| Where | Today | With the ankle |
|---|---|---|
| Standing and walking on a deck | foot rigid on the shin: toe 5 to 18 cm into a tilted deck | sole flat on the deck's own slope; toe out of the deck |
| Walking, toe-off | toe stabs the deck | heel rises, sole stays on the deck up to 50 deg |
| Skid step | pocket floats 3 cm over the step | sole flat on the step, blade out over the air. The step's foot POINT is not touched (helicopter session owns that pose) |
| Doorway seat, legs hanging | foot square to the shin | toes drop 20 deg, relaxed. Feet only; no hand, sill or hook |
| Bench and floor seat | already flat (flatFeet) | same rule, now through the ankle limits |
| Hull climb, upturned hull | own rules today | kept as they are; the ankle only limits the angle |
| Swimming, treading | fin in line with the shin | toes pointed, 20 to 40 deg through the kick |
| On the wire | foot square | toes drop 20 deg. Feet only |

## Fin A worn
- Long tapered open-heel fin over black boot 1 on a heel strap, in the swimmer's fin colour. 77.9 cm heel strap to tip, 28.1 cm wide (today's blade is about half that long). Boots always on underneath.
- Worn everywhere, as live. Clip, stow and swap stay parked.

## Flexible blade
- Five bends, stiffer at the pocket: 4, 6, 8, 10, 12 deg, 40 deg in all.
- Standing: lies flat on the deck ahead of the boot, no bend. Toe-off: bends up to 30 deg, 16 cm of blade on the deck. Seated: flat on the floor, or hangs straight in the doorway. Swimming: trails each kick, up to 30 deg.
- Known and not fixed: crouched low, 15 cm of blade still goes under the deck. Feet together, the two blades touch edge to edge.

## Tests and scenes it touches
outfit, smoke, swimmers, skid, seats, sizes, hull-clip, same.js sea and trawler storm 90 (must be identical: no sim change). Kit: deck-feet and swim against live. No winch scene.

## Pictures, live against build, each opened, clipping listed
Standing on a flat deck and a deck tilted 15 deg; walking at toe-off; feet on the skid step; bench seat; swimming kick; a casualty in boot 1 on a tilted deck; fire people unchanged. Close and play distance.

## Decisions wanted
1. 8.5 h, not 4.5 h: go, or fin A and blade first (4.5 h) with the ankle after.
2. Fin A is twice as long as today's fin: confirm full size, or say a shorter cartoon length.
