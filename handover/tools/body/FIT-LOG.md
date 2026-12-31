# Fitting the approved body and hand: what has been done

Branch `body-fit` (off main 58d6764, v0.5.19). Plan: `FITTING-PLAN.md`. One section per step, newest last.

## How to check a step

```
export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"
git archive main | tar -x -C <BEFORE>                       # a plain copy of main to compare against
node handover/tools/body/fit.js <OUT> <BEFORE> [wearer]     # still poses on the game's own Doll and Figure: fit-<wearer>.png, lists printed
node handover/tools/anim-audit.js <scene> <root> <OUT>      # door-sit, skid-out, skid-off, wire-hang, strop-hang: strip and 2 cm list
node test/joints.js                                         # joint lists per move
node test/same.js <mission> storm 90; node test/smoke.js
```

`fit.js` holds a real `Doll` in the game's own pose function with the muscles made exact (no physics) and measures the drawn `Figure` with `handover/tools/clipping.js`, the audit's part names and joined-part rule. Its eyes are drawn mid-blink (seed 0): the tool's, not the game's.

## Step 1: proportions and the dog

### What changed
- `js/storm/sim.js` `HUMAN`: `sh [.225, .43, 0]`, `hp [.13, 0, 0]`, `nk [0, .559, .026]`, `hd [0, .883, .071]`, `back .02`. Bone lengths unchanged.
- The 2 cm set-back of the shoulders is NOT a z offset of the shoulder joints: the Doll's frame is the line from hips to shoulders, so an offset would tilt every pose. The joints stay on that line and `Figure` draws the trunk leaning forward of it by atan(.02/.43) = 2.7 deg (`this.tilt`, used in `update`); neck and head are placed to match. Relative to the drawn chest the joints are where the approved sheet has them. Standing, the drawn trunk therefore leans 2.7 deg forward already; step 2's 4 deg lean must count that in.
- `Figure` (js/storm/art.js): limb radii upper arm .07, forearm .058, thigh .09, shin .074 (`RU, RF, RT, RS`); bands, cuff and boot collar keep their old stand-off from the limb. The shin has no taper: the approved sheets drew none. The forearm's taper comes with the hand (step 4).
- Standing hands 2 cm further out (`poseStand`, `.3` to `.32`): on wider hips the old place put the mitten 3.1 cm into the kid's thigh.
- Dog: drawing only. `DOG` in the sim is untouched, so the dog moves, floats and stands exactly as before. `Figure` draws each leg as the skeleton's own leg made .647 (front) or .611 (hind) as long and moved to the flank (`DL`, `flank()` in `update`): front 4 cm out, 1 along the spine, 12 down; hind 5, 4, 13. Bones come out .11 long, as approved. Hind upper leg radius .068.
- `js/scenery.js` `HUM` (bystanders): the same numbers.
- Space and Dead Air keep the old skeleton (`HUMAN0`, `new Doll({ old: 1 })` in js/space/sim.js `body`): js/space/limbs.js `SET` places the trunk by the old numbers, and with the new ones every astronaut's trunk read 5.8 cm longer than its bones (joint list 7 to 32 lines). They change in step 8.
- Not changed, with old numbers of their own: paramedics (js/fire/medart.js: `.48`, `.235`, `.86`), the carried-body grip in js/fire/sim.js:186 (`.21`, `.48`). Step 7.
- `test/swimmers.js`: the float test's own guard "the sea did leave them in the air" was `air > 30` frames; the new body is clear of the water 0.5 s (30 frames) where the old was 0.9 s. Guard now `air > 20`. The float itself stayed out in both.

### Measured, still poses (fit.js), things over 2 cm, main to this build
| | Standing | Seated | Cabin floor | Treading | Wire (old pose) |
|---|---|---|---|---|---|
| Swimmer | 6 to 2 (worst 5.6 to 3.1) | 11 to 10 | 4 to 4 | 0 to 0 | 9 to 7 |
| Pilot | 6 to 2 | pilot seat 11 to 10, seated 11 to 10 | | | |
| Adult | 2 to 2 (5.6 to 2.8) | 10 to 10 | 4 to 2 | 0 to 0 | wave 3 to 2 |
| Kid | 0 to 0 | 10 to 10 | 2 to 0 | 0 to 0 | |

What is left is the mitten against the thigh and trunk and the old seated and wire poses: steps 2, 4 and 5. Nothing got worse.

Dog (trunk against legs, worst): standing 9.8 to 2.4, sat 14.2 to 8.9, paddling 13.6 to 8.9. New: paw in its own upper leg 3.4 to 6.5 cm. With an 11 cm lower leg, a 7 cm paw ball and a 6.8 cm upper leg that overlap is in the approved dog itself (the stand-in never measured paws). Lower legs under the trunk sat and paddling are the game's paw targets: step 2.

### Measured, the five released grips
| Grip | Tool | Main | This build |
|---|---|---|---|
| Doorway seat | anim-audit door-sit | 0 over | 0 over |
| Skid step | anim-audit skid-out | 0 over | 0 over |
| Winch hook | anim-audit skid-off / wire-hang / strop-hang | 29 / 35 / 50 over | 30 / 34 / 37 over (main's old poses; the helicopter audit's piece 2 replaces them) |
| Hull climb | test/hull-clip.js | | 52 passed, 0 failed |
| Boom lift | boom2-pics.js walking; test/monitor, lift-clip, lift-operator | none | none; all pass |

Joint lists (test/joints.js, lines over): walk-flat 25 to 26, deck-run-turn 55 to 59, swim 17 to 16, door-sit 5 to 5, seat-to-skid 8 to 8, hull-climb 25 to 23, boom-lift 10 to 12, space and Dead Air unchanged (7, 8, 11, 12).

### Tests
same.js storm 90: sea, trawler, tanker, rig, flood, space, dead all identical. smoke: all ok. Pass: seats, skid, step, hoist, strop, wire-heli, carry, hull-clip, monitor, lift-clip, lift-operator, swimmers (after the guard), rope, raft, climb, respawn, plights, solo-winch, pilot-seat, people, bodies. hull-climb: the one known line ("squall: with somebody in hand there is no climb"), same on main.

### Not done, not verified
- test/crew.js (the AI tables) not run. Nothing on a tablet, controller or online.
- The fire-ground people and the firefighters have the new shoulders and limbs; only smoke, lockstep and the boom tests were run on the fire.
- Plan's hours: unchanged so far. The stand-in differed from the game in three places (shoulder set-back, the dog, space), all handled above.
