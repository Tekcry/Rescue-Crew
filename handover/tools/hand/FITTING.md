# Fitting the one hand into the game

Not done. This is the plan for the fitting step. `js/hand.js` is standalone today: nothing loads it, `index.html` is untouched.

Line numbers are from v0.5.18 (e794c70). Three builds are changing hand poses now (trawler climb, space movement, helicopter step-off), so re-read each place before editing.

## What the hand gives

```js
const h = Hand.make({ kind: 'rescue', side: 'L', S: d.S, lod: 'mid', color: L.skin, cuff: L.band });
parent.add(h.g);                 // h.g sits at the wrist: fingers +y, palm -z, right thumb on -x
h.named('relaxed');              // open, relaxed, fist, point
const a = h.grip({ type: 'bar', r: .02 });   // shuts on it; a.at is where the bar's middle lies from the wrist
h.ease(Hand.solve('rescue', held, h.k).pose, dt * 10);   // open and shut over a few frames
```

- Kinds: `bare`, `rescue`, `flight`, `fire`, `medical`, `space`.
- Held things: `bar`, `wire`, `rope`, `hose`, `tool` (radius `r`), `wrist` (`w`, `d`), `hook` (`r`, `R`), `flat`, `ledge` (lip `t` optional).
- `Hand.solve` keeps every answer, so a grip is worked out once per glove, size and thing (about 5 ms the first time, measured on this desktop, not on a tablet).
- Detail: `near` 2,210 to 2,246 triangles (own eyes), `mid` 1,126 to 1,154 (crew mates), `far` 390 to 396, no outline. Two draw calls a hand, one when far.
- A pose change rewrites about 500 corners (near) and their normals. Only call `set`, `ease` or `grip` when the pose changes.

## The one thing that moves everything: where the hand point is

| Mission | Today the sim's hand point `aL`/`aR` is | With the new hand |
|---|---|---|
| Sea, flood, fire (everybody seen from outside) | the middle of the ball, put on the held thing | the wrist must sit back from the thing by the grip's own `a.at` |
| Space, Dead Air | the wrist; `PALM .1` and `THICK .045` already taken off the rail | unchanged in kind; the numbers barely move (below) |

Recommended: keep every sim as it is and convert in the drawing. For each hand the drawing takes the sim's point as "where the palm is on the thing", and places the wrist at `point - R * a.at`, where `R` is the hand's turn. The sims, the lockstep and the AI then do not change. The forearm is drawn to the new wrist (it gets shorter by about 8 cm at scale 1.2, as on the approved sheet).

Where held things lie from the wrist, measured from the model:

| Glove, figure scale | Thing | Along the hand | In front of the palm's middle |
|---|---|---|---|
| Space, 1.2 | 2.4 cm rail | 9.9 cm | 4.7 cm |
| Space, 1.2 | flat wall | 6.4 cm | 3.2 cm |
| Rescue, 1.2 | 2 cm bar | 9.4 cm | 4.3 cm |
| Rescue, 1.2 | hook shank | 9.3 cm | 4.1 cm |
| Rescue, 1.2 | winch wire | 8.7 cm | 2.7 cm |
| Rescue, 1.2 | ledge edge | 9.1 cm | 3.0 cm |
| Flight, 1.02 | cyclic, 2.2 cm | 8.2 cm | 4.2 cm |
| Flight, 1.02 | flat (door sill) | 5.2 cm | 2.5 cm |
| Fire, 1 | cannon grip, 2 cm | 8.7 cm | 4.2 cm |
| Fire, 1 | lever, 1.2 cm | 8.4 cm | 3.4 cm |
| Fire, 1 | hose, 3.2 cm | 9.2 cm | 5.3 cm |
| Fire, 1 | axe handle | 8.6 cm | 3.8 cm |

## Which glove each look wears

| Kind | Looks in `LOOK` |
|---|---|
| `rescue` | swimmer, swimmer2 to swimmer5 |
| `flight` | pilot, crew |
| `fire` | every look with `fire: 1` (fire1 to fire8) |
| `space` | every look with `space: 2` (walker1 to walker4, drifter); `cuff: L.band` |
| `medical` | medic, para, para2 |
| `bare`, `color: L.skin` | everybody whose glove is their skin: ship's people, residents, civ1 to civ12, police, astro1 to astro7 |

Not decided by the owner: the work gloves on the ship and rig (stoker, oiler, derrick, tester, welder, sparky, driller, roughneck, diver). They fit none of the five. Recommended: the rescue glove's shape in their own `L.glove` colour (`Hand.make({ kind: 'rescue', color: L.glove })`). The dog keeps its paws.

## Files the fitting will touch

| File | What changes |
|---|---|
| `index.html` | one script tag for `js/hand.js`, before `js/storm/art.js` |
| `js/storm/art.js` `Figure` (:80, hands :97, placing :184) | the ball, thumb ball and cuff go; `ends[0..1]` hold a `Hand`. Fingers must run away from the elbow (today +y runs back up the arm) and the palm must turn to what is held, not always to body forward. Forearm drawn to the new wrist. `far()` (:178) switches the hand's detail |
| `js/storm/art.js` helicopter (:337) and `js/main.js` (:263) | the extra ball on the water-cannon stick becomes a flight glove gripping the stick |
| `js/main.js` (:275, :285, :324) | flare, rag and guide line hang off the hand point: move to the palm |
| `js/space/art.js` `glove` (:190), `hands` (:199), `Arms` (:204) | `glove()` goes. `hands()` keeps one `Hand` a side and eases it by `H.g` instead of swapping two prebuilt gloves. `Arms` uses `lod: 'near'` and grips what `H.k` says (rail, palm, hold, tool) |
| `js/fire/art.js` `Hands` (:572), `arm` (:628), `Kit` (:692) | the firefighter's own gloves become `Hand` (fire, near). Their frame is different (fingers -z, palm -y, life size scaled .5): wrap, do not rewrite the poses. `arm()`'s ".1 back, .034 up" becomes the grip's `a.at` |
| `js/fire/medart.js` (:35, :60) | twelve instanced balls become twelve hands (medical). They are placed with no turn today, so each needs a turn: palm to what they work on |
| `js/scenery.js` `person` (:43) | bystanders get the hand through `Figure`; build them at `far` or `mid` and bake as now |
| `js/space/limbs.js` (:12) | `PALM` and `THICK` per grip instead of one pair, only if the 2 mm matters |
| Tools that read hand meshes | `handover/tools/anim-audit.js` (:42, :51), `handover/tools/clipping.js` (:18, :41, :77), `handover/tools/sea/hullclip.js` (:13 to :26): all treat a hand as a ball. They must measure the new hand by its corners, or use `Hand.measure` |

No sim file needs to change if the drawing converts the hand point as above.

## Released grips to measure again

The hand is 20.5 cm (bare, scale 1.2) where the ball was 22 cm across with its middle on the thing. The palm is 2 to 3 cm from the thing's surface where the ball's skin was 10 cm.

| Grip | Where | Why it moves | What to check |
|---|---|---|---|
| Boom lift: cannon grips and levers | `js/fire/basket.js` `gunGrip` (:13), `lever` (:16); `CAGE` in `js/fire/sim.js` (:31) | grips are 2 cm bars 15 cm long, 34 cm apart; fire glove is 11.7 cm wide at scale 1, so both hands fit. Lever knob (3.2 cm ball at the top) is not a bar: grip it as `bar r .012` below the knob or add a ball to the hand's list | `test/monitor.js`, `test/lift-clip.js`, `test/lift-operator.js`; `boom2-pics.js` |
| Doorway seat | `js/storm/seats.js` `doorBody` (:33), constants (:13) | hand on the sill is `SILLTOP + .105 * S`: that is the ball's half height. A flat hand needs 2.5 cm (flight, 1.02), so the wrist comes down 8 cm and the arm must still reach. Hand on knee tuned to 2 cm for the ball | `test/seats.js`, `test/skid.js`, `test/step.js`; anim-audit door-sit, door-in |
| Skid step | `js/storm/seats.js`; old poses in `js/storm/sim.js` (:229, :231, :395) | same sill and wire points; wire hold `WIRE .3` above the hook becomes a wire grip (2.7 cm in front) | `test/skid.js`, `test/hoist.js`; anim-audit skid-out, skid-off, skid-in |
| Trawler hull climb | `js/storm/ships.js` `hullPull` (:512), `bilge` (:502) | hand middle is held 16 cm off the steel, solid radius 15 cm. A flat palm is 3 cm off, a ledge grip on the bilge keel 3 cm. All stand-offs shrink by about 13 cm, so reach and body distance to the hull change | `test/hull-climb.js`, `test/hull-clip.js` (2 cm limit); `handover/tools/sea/hullclip.js` rewritten for fingers |
| Winch hook, wire, strop | `js/storm/sim.js` poses hang, swing, climb, carry, dangle, ride (:238 to :258); `js/storm/seats.js` hook hold | hands are placed about the hook by body offsets, 6 cm apart: two real hands on one hook shank need 11 cm each along it, so one goes on the shank and one on the wire above, or both stack on the wire | `test/hoist.js`, `test/strop.js`, `test/wire-heli.js`, `test/carry.js`; anim-audit strop-hang, wire-hang, two-up, hook-up |
| Space rails | `js/space/limbs.js` `round` (:48), `js/space/climb.js` | today wrist = rail - 10 cm along - 4.5 cm through. The new glove wants 9.9 and 4.7: 2 mm. Flat palm: 4.5 cm today, 3.2 cm wanted, so palms on walls come 1.3 cm closer | `test/space-hands.js`, `test/space-limbs.js`, `test/dead-hands.js`; `space-limb-clipping.js` |

Also to measure, not on the list above: hose and nozzle, axe, pry bar, water can, stretcher and paramedics' work tables (`js/fire/sim.js` :262 to :292, `js/fire/medic.js` WA/WB), rail pulls and guide line on ships (`js/storm/ships.js` :330 to :347), the RIB wheel (`js/storm/rib.js` :161), the pilot's stick and collective (pose 'pilot', `js/storm/sim.js` :260, not tied to the drawn grips today), space seat sticks (`js/space/shipart.js` :40), holding another person in every mission.

## At rest: the wrist, the hanging arm, the hand on the thigh

Answering the body-at-rest finding (rc-inventory `handover/anim-inventory/BODY-AT-REST.md`: thigh in hand 9-14 cm standing, 17-21 cm seated, "at 9.2 cm no rest pose can clear").

**Why it cleared nothing.** Two causes, and the hand's size is the smaller one. (1) The hand was measured as one 9.2 cm ball (18.4 cm across) centred on the sim's hand point. (2) The rest poses put that point where the thigh is: standing `hands(s, s * .3, .02, .06, .5)` (js/storm/sim.js:264) and seated `hands(s, s * .17, .1, .34, .6)` (:254) are 5 cm and 17 cm from the thigh's centre line, inside a thigh 10 cm in radius.

**The measuring shape.** `Hand.shape(kind, pose, k)` gives it, in the wrist's space, already turned by the wrist: the palm as a box, the ball of the thumb as an ellipsoid, and 15 rods (three bones a digit) with a radius at each end. `Hand.measure` and `rest.js` use the drawn corners themselves, which is finer still; the game's clipping tool should take the boxes and rods. Sizes, on the figure each wearer is drawn at:

| Glove | Figure scale | Long, wrist to middle fingertip | Wide, across the knuckles | Palm box, wide x long x deep | Wrist, wide x deep |
|---|---|---|---|---|---|
| Bare hand | 1.2 | 20.5 cm | 10.0 cm | 10.0 x 12.6 x 4.6 cm | 7.0 x 4.6 cm |
| Rescue glove | 1.2 | 20.9 cm | 11.0 cm | 11.0 x 12.9 x 5.0 cm | 7.5 x 5.0 cm |
| Flight glove | 1.02 | 17.8 cm | 9.1 cm | 9.1 x 10.9 x 4.2 cm | 6.3 x 4.2 cm |
| Fire glove | 1 | 19.3 cm | 11.7 cm | 11.7 x 11.9 x 5.0 cm | 7.2 x 5.0 cm |
| Medical glove | 1.2 | 20.5 cm | 10.1 cm | 10.1 x 12.6 x 4.7 cm | 7.1 x 4.7 cm |
| Space suit glove | 1.2 | 21.7 cm | 12.8 cm | 12.8 x 13.4 x 5.5 cm | 8.1 x 5.5 cm |

The hand is 4.2 to 5.5 cm deep where the ball was 16.6 cm (18.4 x .9). Hung with the palm to the thigh it needs 2.5 cm of room beside the thigh, not 9.

**The wrist joint.** Between the cuff and the palm, at the hand's origin. `pose.w = [bend, side]` in radians; `Hand.LIMITS.wrist`: bend -70 (back of the hand towards the forearm) to 80 (palm towards the forearm), side -20 (towards the thumb) to 30 (towards the little finger). Turning the hand over stays the forearm's, 85 degrees each way. The cuff and sleeve stay on the forearm's line; the heel of the hand bends over 2 cm so the skin does not fold. `Hand.set`, `Hand.anchor`, `Hand.measure` and `Hand.shape` all take it. The flat holds use it by themselves: the fire glove's long cuff was 1.6 cm into a flat surface with a stiff wrist and is 0.0 with the wrist bent back 8 degrees.

**The proof.** `node handover/tools/hand/rest.js` (pictures `handover/pictures/hand/rest-1.png`, `rest-2.png`). The stand-in is today's numbers times the figure's scale: shoulder .21 out and .48 up, hip .12 out, arm .27 + .27, upper arm .078 thick, forearm .068, thigh .1 (a pressure suit 1.27 times those), chest `.42 x .36 x .27` at .37, hips `.35 x .3 x .25` at .07, a turnout coat's hem `.46 x .1 x .32` at .13. Counted at 2 cm: hand in thigh, hand in torso, forearm in thigh, forearm in torso. Upper arm in torso is listed and not counted, as in the game's own measuring (`handover/tools/anim-audit.js:51`, joined parts). It is run at today's shoulder (.21) and at .24 and .27.

Standing, the arm hanging. Inside, cm: hand in thigh / hand in torso / forearm in thigh / forearm in torso / upper arm in torso (listed only: joined at the shoulder, not counted, as in the game's own measuring).
| Wearer | Scale | Shoulder out | Hung straight down: worst, cm | Tipped out to clear at 2 cm, deg | Inside at that angle, cm | To clear altogether, deg | Wrist out from the hip joint, cm |
|---|---|---|---|---|---|---|---|
| Casualty, bare | S 1.2 | 0.21 | 6.9 | 4.5 | 1.6 / 0.0 / 1.2 / 1.9 / 8.6 | 9.0 | 15.4 |
| Casualty, bare | S 1.2 | 0.24 | 3.6 | 1.5 | 1.9 / 0.0 / 0.5 / 0.2 / 5.5 | 3.5 | 15.9 |
| Casualty, bare | S 1.2 | 0.27 | 0.3 | 0.0 | 0.3 / 0.0 / 0.0 / 0.0 / 2.2 | 0.5 | 18.0 |
| Rescue swimmer | S 1.2 | 0.21 | 7.1 | 4.5 | 1.8 / 0.0 / 1.4 / 1.9 / 8.6 | 9.0 | 15.4 |
| Rescue swimmer | S 1.2 | 0.24 | 3.8 | 2.0 | 1.5 / 0.0 / 0.2 / 0.0 / 5.4 | 3.5 | 16.4 |
| Rescue swimmer | S 1.2 | 0.27 | 0.5 | 0.0 | 0.5 / 0.0 / 0.0 / 0.0 / 2.2 | 0.5 | 18.0 |
| Pilot, winch operator | S 1.02 | 0.21 | 6.0 | 4.5 | 1.5 / 0.0 / 1.2 / 1.6 / 7.3 | 9.0 | 13.1 |
| Pilot, winch operator | S 1.02 | 0.24 | 3.2 | 1.5 | 1.7 / 0.0 / 0.6 / 0.2 / 4.7 | 3.5 | 13.5 |
| Pilot, winch operator | S 1.02 | 0.27 | 0.4 | 0.0 | 0.4 / 0.0 / 0.0 / 0.0 / 1.8 | 0.5 | 15.3 |
| Firefighter | S 1 | 0.21 | 8.0 | 10.5 | 0.0 / 0.0 / 0.0 / 2.0 / 6.2 | 14.5 | 17.8 |
| Firefighter | S 1 | 0.24 | 5.0 | 5.5 | 0.0 / 0.0 / 0.0 / 1.9 / 3.9 | 9.0 | 16.6 |
| Firefighter | S 1 | 0.27 | 2.1 | 0.5 | 0.6 / 0.0 / 0.0 / 1.8 / 1.7 | 4.0 | 15.4 |
| Paramedic | S 1.2 | 0.21 | 6.9 | 4.5 | 1.7 / 0.0 / 1.2 / 1.9 / 8.6 | 9.0 | 15.4 |
| Paramedic | S 1.2 | 0.24 | 3.6 | 1.5 | 1.9 / 0.0 / 0.5 / 0.2 / 5.5 | 3.5 | 15.9 |
| Paramedic | S 1.2 | 0.27 | 0.3 | 0.0 | 0.3 / 0.0 / 0.0 / 0.0 / 2.2 | 0.5 | 18.0 |
| Astronaut | S 1.2 | 0.21 | 10.7 | 9.5 | 0.0 / 0.0 / 0.9 / 1.9 / 10.3 | 14.0 | 20.4 |
| Astronaut | S 1.2 | 0.24 | 7.4 | 4.5 | 2.0 / 0.0 / 1.8 / 1.0 / 7.5 | 7.0 | 19.0 |
| Astronaut | S 1.2 | 0.27 | 4.1 | 2.0 | 1.6 / 0.0 / 0.6 / 0.0 / 4.3 | 3.5 | 20.0 |

Seated, the hand lying along the top of the thigh. Wrist: bent back (negative) / tipped to the little finger, degrees, limits -70..80 and -20..30. Elbow: right, up, back from the middle of the hips, in the figure's own units.
| Wearer | Scale | Shoulder out | Palm along the thigh, and round it, deg | Inside, cm | Wrist, deg | Elbow at | Verdict |
|---|---|---|---|---|---|---|---|
| Casualty, bare | S 1.2 | 0.21 | 0.40, 20 | 0.0 / 0.7 / 1.8 / 1.9 / 6.7 | -41 / 29 | 0.28, 0.22, 0.05 | ok |
| Casualty, bare | S 1.2 | 0.24 | 0.40, 20 | 0.0 / 0.7 / 1.8 / 2.0 / 4.2 | -39 / 28 | 0.28, 0.22, 0.05 | ok |
| Casualty, bare | S 1.2 | 0.27 | 0.40, 20 | 0.0 / 0.7 / 1.8 / 2.0 / 1.6 | -38 / 29 | 0.28, 0.22, 0.05 | ok |
| Rescue swimmer | S 1.2 | 0.21 | 0.40, 25 | 0.0 / 0.1 / 1.9 / 1.1 / 5.9 | -48 / 30 | 0.31, 0.23, 0.03 | ok |
| Rescue swimmer | S 1.2 | 0.24 | 0.40, 25 | 0.0 / 0.1 / 1.9 / 1.1 / 3.4 | -45 / 30 | 0.30, 0.22, 0.04 | ok |
| Rescue swimmer | S 1.2 | 0.27 | 0.40, 25 | 0.0 / 0.1 / 1.9 / 1.1 / 1.0 | -43 / 29 | 0.30, 0.22, 0.05 | ok |
| Pilot, winch operator | S 1.02 | 0.21 | 0.40, 25 | 0.0 / 0.0 / 1.7 / 1.0 / 4.8 | -48 / 30 | 0.30, 0.23, 0.03 | ok |
| Pilot, winch operator | S 1.02 | 0.24 | 0.40, 25 | 0.0 / 0.1 / 1.7 / 1.0 / 2.8 | -45 / 30 | 0.30, 0.22, 0.04 | ok |
| Pilot, winch operator | S 1.02 | 0.27 | 0.40, 25 | 0.0 / 0.1 / 1.7 / 1.1 / 0.8 | -43 / 29 | 0.30, 0.22, 0.05 | ok |
| Firefighter | S 1 | 0.21 | 0.70, 40 | 0.0 / 0.0 / 1.8 / 1.8 / 4.3 | -65 / -20 | 0.31, 0.26, -0.12 | ok |
| Firefighter | S 1 | 0.24 | 0.70, 30 | 0.0 / 0.0 / 1.8 / 1.9 / 1.9 | -70 / 26 | 0.32, 0.26, -0.13 | ok |
| Firefighter | S 1 | 0.27 | 0.65, 45 | 0.0 / 0.0 / 1.8 / 2.0 / 0.0 | -69 / -19 | 0.34, 0.24, -0.11 | ok |
| Paramedic | S 1.2 | 0.21 | 0.40, 20 | 0.0 / 0.7 / 1.8 / 1.9 / 6.7 | -41 / 29 | 0.28, 0.22, 0.05 | ok |
| Paramedic | S 1.2 | 0.24 | 0.40, 25 | 0.0 / 0.0 / 1.8 / 0.9 / 3.4 | -45 / 30 | 0.30, 0.22, 0.04 | ok |
| Paramedic | S 1.2 | 0.27 | 0.40, 20 | 0.0 / 0.8 / 1.8 / 2.0 / 1.6 | -38 / 29 | 0.29, 0.22, 0.05 | ok |
| Astronaut | S 1.2 | 0.21 | 0.40, 25 | 0.7 / 1.8 / 1.9 / 0.1 / 8.2 | -41 / 28 | 0.31, 0.24, 0.05 | ok |
| Astronaut | S 1.2 | 0.24 | 0.40, 25 | 0.8 / 1.7 / 1.9 / 0.1 / 5.8 | -37 / 28 | 0.31, 0.23, 0.06 | ok |
| Astronaut | S 1.2 | 0.27 | 0.40, 25 | 0.8 / 1.7 / 1.9 / 0.1 / 3.2 | -36 / 29 | 0.31, 0.22, 0.06 | ok |

Every wearer has a standing and a seated rest pose that clears at 2 cm, at every shoulder width tried.

**What the rest poses must be.**

- Standing: the arm hangs tipped out from straight down by 4.5 degrees (bare, rescue, flight, medical), 9.5 (space suit) or 10.5 (firefighter, for the coat's hem) to be inside 2 cm; by 9, 14 and 14.5 degrees to touch nothing at all. Use the second set: 9 degrees, and 14.5 for the two thick suits. Elbow bent 8 degrees forward, palm to the thigh, thumb forward, hand relaxed, wrist straight. That puts the wrist 15 to 18 cm out from the hip joint (20 for the space suit), about level with the top of the thigh.
- Seated: the palm lies on the thigh 40% of the way from hip to knee (70% for the firefighter, clear of the coat's hem), 20-25 degrees round to the thigh's outer side (30-45 for the firefighter), fingers to the knee. Elbow .28 to .31 out, .22 up, .05 forward of the hips (firefighter .31, .26, .12 back), in the figure's units. Wrist bent back 40 to 48 degrees and tipped 29 to the little finger (firefighter 65 back).
- Shoulder offset: none needed. Both poses clear at today's .21. Widening it to .24 makes the hanging arm clear at 1.5 to 5.5 degrees and looks more natural (the upper arm is 8.6 cm into the chest block at .21, 5.5 at .24), but it changes every animation's reach and every doorway, so it is not part of this fitting. If the owner wants it, it is its own job.

**What must change in the Doll (js/storm/sim.js).**

1. The hand point becomes the middle of the palm and the wrist is worked out 6 cm (times the hand's scale) back along the forearm: the two-bone arm solve at :132 onward aims the wrist, not the ball's centre. `arm: [.27, .27]` stays.
2. Standing rest (:264): replace `hands(s, s * .3, .02, .06, .5)` with the hanging pose above: palm centre about .29 out, .05 below the hips and .04 forward, in the figure's units (9 degrees), elbow pole pointing back, not out.
3. Seated (:254): replace `hands(s, s * .17, .1, .34, .6)` with the palm on the thigh's outer top: about .165 out, .085 up and .14 forward of the hips for a thigh running hip to knee as today, plus the hand's own depth, taken from `Hand.solve(kind, { type: 'bar', r: thigh radius, along: true })`'s anchor. The pilot's left hand (:260, `-.26, .06 + up * .1, .28`) is the same pose mirrored when it is not on the collective.
4. A new output per hand: the hand's frame (palm normal and finger direction), which the rest poses set to "palm on the thigh" and the grips set from the held thing. Today the Doll gives only a point, which is why the ball hid the problem.

**What must change in Art.Figure (js/storm/art.js:80).**

1. The ball hand, thumb ball and cuff rod (:97) go; a `Hand.make` per side is placed at the wrist, turned by the Doll's hand frame, with `pose.w` set from the angle between the forearm and that frame (clamped to `LIMITS.wrist`; past the clamp the hand frame gives way, not the wrist).
2. The forearm is drawn narrowing from .068 at the elbow to the wrist's half width plus 8 mm (the sleeve on the approved sheet), and ends at the wrist.
3. The audit's body parts (`handover/tools/anim-audit.js:42`) take "palm" and "fingers" from `Hand.shape` in place of the glove ball.


## What the hand does not do yet

- The wrist bends (see "At rest" above), but only the flat holds and the hand on a thigh set it by themselves. For every other hold the fitting sets `pose.w` from the forearm's line and the held thing's.
- A bar always lies straight across the palm. A bar held at a slant (an axe swung, a rope under load) needs the hand turned by the fitting, not a new grip.
- No ball or knob grip, no pinch, no holding a flat thing by its edge (a stretcher handle is a bar; a clipboard is not covered).
- The thumb is short, as approved. On bars over 3 cm it rests on the near side instead of closing the ring.
- The winch hook is a stand-in shape (shank 1.8 cm, bend 5 cm). The game's own hook must be measured and passed in.
- Two hands on one thing are solved one at a time: nothing stops a left and a right from overlapping each other. The fitting must space them (a hand is 10 to 12 cm wide at scale 1.2).
- The suit's wrist display (detail level 2 of the suit sheets) is not built.
- The approved sheet's bottom rows (each wearer, and their wrist) need the hand on a figure: that is the fitting.

- Where a fingertip lies on a held thing, the game's outline (a dark hull 1.2 cm outside every surface) is cut by the held thing and reads as jagged dark edges at the fingertips. It is the outline, not the hand: `handover/pictures/hand/outline-check.png` shows the same grip with the outline off, and the tool measures 0.00 cm. Today's hands do the same wherever they touch. A remedy to try in the fitting: draw the hand's outline thinner (6 mm) while it holds something.

## Time

About 24 hours of working time, in steps that can each be released and played. This is 8 hours more than the 16 on the approved sheet's notes: that estimate assumed one open and one shut hand; turning each hand to what it holds and re-measuring the six released grips is 4 of the difference, and the rest poses and the wrist (step 4b) the other 4.

| Step | Time | Notes |
|---|---|---|
| 1. Space and Dead Air: `glove`, `hands`, `Arms` | 4 h | same convention already; rails move 2 mm. Collides with the space-movement build (own-view gloves): do after it lands |
| 2. `Figure`: hand, forearm, glove per look, detail by distance, hand turned to the held thing | 6 h | the big one. Collides with the faces work in `Figure`, the trawler climb and the helicopter step-off builds |
| 3. Re-measure the six released grips and the holds listed above; fix what is over | 5 h | most of it is the hull climb and the doorway seat |
| 4. Firefighter's own hands, paramedics, cannon stick | 3 h | |
| 4b. Rest poses and the wrist: Doll hand frame, hanging and seated poses, forearm taper, audit parts from `Hand.shape` | 4 h | fixes fault 1 of the body-at-rest report; touches js/storm/sim.js, which the other steps do not |
| 5. Tools that read hand meshes; tests; pictures of every hold | 2 h | lighter gate: lockstep, each mission's lists, smoke, clipping lists |

## Not tested

- Nothing here was run on a tablet, with a real controller, online, or in a mission. Triangle counts are counted from the model; frame time on an iPad is not measured.
- The measuring tool measures the drawn skin and what is held. It does not measure the outline, which the game draws 1.2 cm outside every surface at close range.
- Oval things (a wrist) are measured with a first-order distance: exact at the surface, approximate deep inside.
