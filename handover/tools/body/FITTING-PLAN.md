# Fitting plan: the approved body and the shared hand into the game

Not started. Helicopter missions first. Each step can be released and played by itself. Hours are working time. Line numbers are from v0.5.18 (e794c70); main is at v0.5.19 (58d6764), where `pose()` in `js/storm/sim.js` was split into one function per pose, so re-read every place before editing.

Before step 1: a new branch from main; bring in `js/hand.js` (branch `shared-hand`) and `handover/tools/hand`, `handover/tools/body` (branch `body-model`). 0.5 h.

## What is being fitted

| | Today | Approved |
|---|---|---|
| `HUMAN.sh` (js/storm/sim.js:132) | [.21, .48, 0] | [.225, .43, -.02] (2 cm back; check the sign of z in the Doll) |
| `HUMAN.hd` | [0, .86, .03] | [0, .885, .03] |
| `HUMAN.hp` | [.12, 0, 0] | [.13, 0, 0] |
| arm, leg bone lengths | [.27, .27], [.36, .36] | same |
| upper arm, forearm radius (js/storm/art.js Figure :80) | .078, .068 | .07, .058, forearm narrowing to the cuff |
| thigh, shin radius | .1, .085 | .09, .074, shin narrowing to the ankle |
| hand | ball .092 | `Hand.make`, 1.25x; flight glove at most 1.45x, fire 1.35x |
| bare hand | - | 1.14 wide, 1.3 thick, thin skin-dark outline |
| standing | legs straight, upright | trunk 4 deg forward, legs at 98.4% length, one foot 4 cm ahead, arms as today |
| seated in a seat | hips 13 cm over the seat point | on a 40 cm seat, hips and knees about 90 deg |
| fins | whenever `d.own` | only in the water; on deck on the back |
| `DOG` (:133) | sh [.13, .56, 0], hp [.12, 0, 0], arm [.17, .17], leg [.18, .18] | sh [.17, .57, .12], hp [.17, .04, .13], arm [.11, .11], leg [.11, .11], hind upper leg radius .068 |

One Doll and one Figure serve the sea, flood, helicopter and fire-ground people, so steps 1, 2 and 4 show in every mission that draws them. Space and Dead Air have their own art and change only in step 8.

## Steps

| Step | Hours | Files | Released grips to re-measure |
|---|---|---|---|
| 1. Proportions: shoulders, neck, hips, limb radii and taper, dog | 4 | `js/storm/sim.js` (HUMAN, DOG), `js/storm/art.js` (Figure) | all five, for elbow and upper-arm clearance only: the hand points do not move, but the shoulder is 5 cm lower, so overhead reach is 6 cm shorter at scale 1.2 (wire above the hook, hull climb, door edge) |
| 2. Poses: ready stance, seat by height with knees up, lying with the root lifted by what is worn, fins state | 3 | `js/storm/sim.js` (stand, sit, floor, lie poses), `js/storm/art.js` (fins, boots) | doorway seat (thigh and shin lines), skid step (stance on the step) |
| 3. Front seats up 23 cm | 3 | `js/storm/art.js` (:322 `seat(x, -.78, ...)` to about -.55), `js/storm/sim.js` (:286 `GUNSEAT`, `GUNEYE`, :287 `HELI.pilot`, pose 'pilot' stick and collective targets), `js/storm/seats.js` (`AISLE`, the move between seats), `js/storm/heliart.js` (stick, collective, panel), `js/main.js` (pilot's eye) | none of the five; pilot's stick and collective, and the pilot's view over the panel |
| 4. The hand in Figure: wrist frame in the Doll, hand per look, 1.25x with caps, forearm to the cuff, rest poses (ready arms, palm on thigh), thin bare outline | 8 | `index.html` (one script tag), `js/hand.js` (bare outline: own material, push clamp(d*.0004, .0014, .012), colour skin*.6; bare width and depth), `js/storm/sim.js` (hand frame), `js/storm/art.js` (Figure :97, :184, far :178), `js/scenery.js` | none yet: hands sit on today's points |
| 5. Helicopter grips: hand turned to what it holds, wrist set back by the grip's own offset | 5 | `js/storm/seats.js` (:13, :33 `doorBody`, hook hold), `js/storm/sim.js` (hang, swing, climb, carry, dangle, ride; skid), `js/main.js` (:263 cannon stick, :275 flare, :285 rag, :324 guide line), `js/storm/art.js` (:337) | doorway seat, skid step, winch hook (and wire, strop) |
| 6. Sea: hull, rails, RIB wheel | 3 | `js/storm/ships.js` (:502 `bilge`, :512 `hullPull`, :330 to :347), `js/storm/rib.js` (:161), `handover/tools/sea/hullclip.js` | hull climb |
| 7. Fire: firefighter's own hands, cannon grips and levers, hose, tools, paramedics | 5 | `js/fire/art.js` (:572, :628, :692), `js/fire/basket.js` (:13, :16), `js/fire/sim.js` (:31, :262 to :292), `js/fire/medart.js`, `js/fire/medic.js` | boom lift |
| 8. Space and Dead Air gloves | 4 | `js/space/art.js` (:190, :199, :204), `js/space/limbs.js` (:12) | space rails (not one of the five) |
| 9. Tools that read a hand as a ball; pictures of every hold | 2 | `handover/tools/anim-audit.js`, `handover/tools/clipping.js`, `handover/tools/joints.js` | - |

Total 37.5 h. Helicopter missions are complete after step 5: 23.5 h.

## The five released grips: what moves and what proves it

| Grip | Where | What moves | Tests |
|---|---|---|---|
| Doorway seat | `js/storm/seats.js` `doorBody` :33, constants :13 | hand on the sill is the ball's half height (`SILLTOP + .105 * S`); a flat glove needs about 3 cm at 1.25x, so the wrist comes down 7 cm. Hand on knee tuned for the ball | `test/seats.js`, `test/skid.js`, `test/step.js` |
| Skid step | `js/storm/seats.js`; `js/storm/sim.js` :229, :231, :395 | same sill and wire points; wire hold `WIRE .3` becomes a wire grip | `test/skid.js`, `test/hoist.js` |
| Winch hook, wire, strop | `js/storm/sim.js` :238 to :258; hook hold in `js/storm/seats.js` | two gloves on one shank need about 14 cm each at 1.25x: one on the shank, one on the wire above. The swimmer's glove closes on the bare wire at 1.25x (not at 1.4x) | `test/hoist.js`, `test/strop.js`, `test/wire-heli.js`, `test/carry.js` |
| Hull climb | `js/storm/ships.js` `hullPull` :512, `bilge` :502 | hand held 16 cm off the steel becomes 3 cm; reach and body distance to the hull change; shoulder 6 cm lower | `test/hull-climb.js`, `test/hull-clip.js` |
| Boom lift | `js/fire/basket.js` `gunGrip` :13, `lever` :16; `CAGE` `js/fire/sim.js` :31 | fire glove capped at 1.35x is 15.8 cm wide: the two 15 cm grips 34 cm apart still take one hand each; the lever knob is not a bar | `test/monitor.js`, `test/lift-clip.js`, `test/lift-operator.js` |

Grip offsets in `handover/tools/hand/FITTING.md` are at hand scale 1; multiply by 1.25 (`node handover/tools/body/grips.js --md` has them measured).

## Gate for each step

Lockstep and smoke tests, the step's tests above, the 2 cm clipping list and the joint list for the poses touched, expert run 100% on the helicopter missions, pictures of every changed pose opened. `HUMAN` is in the sim, so every expert and AI table must be run again after step 1.

## Risks

- Other builds are changing `Figure`, the pose functions and the doorway. Steps 1, 2 and 4 collide with them: land them one at a time, straight after a release.
- The measurements behind this plan come from a stand-in of the body (`body.js`), not the game's Doll. The first hour of step 1 is to check the stand-in's numbers against the real Figure.
- Frame time of real hands (1,100 to 2,200 triangles each) is not measured on a tablet.
