# The body: three proposals

Sheets to choose from. Nothing in the game is changed: the figures are drawn by tools in `handover/tools/body/`, with the game's own Figure, paint and outline, and the new hand from `js/hand.js`.

Pictures: `handover/pictures/body/`

- `overview-stand.png`, `overview-wave.png`, `overview-seat.png` - today and the three proposals side by side, every wearer. Start here.
- `p1-…`, `p2-…`, `p3-…` - one proposal on one wearer (`swimmer`, `fire`, `adult`, `kid`, `astro`), two sheets of four poses. In each pair today is on the left, the proposal on the right, same scale; under each row is what the measuring tool found.
- `fins.png` - the swimmer's fins out of the water. `dog.png` - the dog.

The full lists (every wearer, every pose, 2 cm clipping and joint limits): `handover/tools/body/LISTS.md`.

## The three, in one table

Sizes are in the figure's own units as in `js/storm/sim.js` (times 1.2 for a swimmer or astronaut gives centimetres on screen, times 1 for a firefighter or resident, times 0.7 for a kid). "cm" columns are at scale 1.

| | Today | Proposal 1 | Proposal 2 | Proposal 3 |
|---|---|---|---|---|
| In one line | | least visible change | as 1, wider shoulders, slightly smaller head | passes everything |
| Shoulder, out from the spine | 21 cm | 21 | 24 (+3) | 25 (+4); pressure suit 28.5 |
| Hip, out from the spine | 12 cm | 13.5 (+1.5) | 13.5 | 14 (+2) |
| Head ball radius / helmet | 23.5 / 27.5 to 32 | same | 22.1 / 25.9 to 30.1 (6% smaller) | 20.7 / 24.2 to 28.2 (12% smaller) |
| Trunk width | 42 cm (suit 50) | same | same | 39.5 (suit 44) |
| Upper arm / forearm radius | 7.8 / 6.8 | 7.4 / 6.4 | 7.4 / 6.4 | 7.0 / 6.2 |
| Thigh / shin radius | 10 / 8.5 | 8.8 / 7.8 | 8.8 / 7.8 | 8.5 / 7.5 |
| Room between the thighs (scale 1) | 4 cm (suit -1.4) | 9.4 (suit 4.7) | 9.4 (suit 4.7) | 11 (suit 6.4) |
| Wrist, ankle | none | both | both | both |
| Hands | ball | the new hand | the new hand | the new hand |
| Fins out of the water | worn | clipped on the back, boots on | same | same |
| Poses with nothing over 2 cm (of 40) | 3 | 39 | 39 | 40 |
| Things over 2 cm, all poses | 219 | 1 | 1 | 0 |
| Upper arm in trunk (joined parts) | 4.7 to 15.6 cm | 4.4 to 14.6 | 2.5 to 11.3 | 0.7 to 2.9 |
| Joints past human range | 20 | 0 | 0 | 0 |
| Hours to fit body and hands | | 38 | 42 | 48 |

## What each fault needs

| Fault in BODY-AT-REST.md | Proposal 1 | Proposal 2 | Proposal 3 |
|---|---|---|---|
| Raised arm 19 to 28 cm into the head | Gone, by pose only: a waving upper arm goes 34 to 50 degrees out from straight up (a wide Y), and a rail overhead is held 4 to 22 cm outside the shoulder | Gone: 30 to 44 degrees, rail 2 to 14 cm out | Gone: 26 to 40 degrees, rail straight above the shoulder for all but the firefighter (6 cm) and astronaut (7 cm) |
| Legs cross (shin in foot 12.6, thigh in thigh 12.4) | Room between the thighs more than doubles; see the limit below | same | a little more |
| Upper arm in trunk 4.3 to 10.3 | Not solved: 4.4 to 8.2, astronaut 14.6 | Half solved: 2.5 to 5.2, astronaut 11.3 | Solved: 0.7 to 2.1, astronaut 2.9 |
| No ankle | Solved: the sole lies on what it stands on | same | same |
| Fins worn out of the water and in the pilot seat | Solved: clipped on the back | same | same |
| One sit pose for all seat heights | Solved: the hips sit on the seat, feet go to the floor or hang if the seat is too high, knees point up | same | same |
| Lying bodies half in the deck | Solved: the body lies on its back or on what it wears there; heels, hands and head come down to the deck | same | same |
| Dog's legs 8 to 15 cm inside its trunk | Solved the same way in all three, see below | | |

Left over:

- Proposals 1 and 2: the astronaut sat on the floor has a glove 2.3 cm in the suit's hard top (the limit is 2). Proposal 3 has nothing.
- Legs crossing happens while a body sways or is thrown, which a still pose does not show. The tool gives the room between the legs in every pose (LISTS.md); the moving cases need the game's own audit once a proposal is fitted.

## What a player would notice

- **Proposal 1.** Standing people look the same from across the deck: legs a little slimmer with a gap between them, real hands in place of balls, boots flat on the deck. Arms hang 8 degrees out (firefighter 14, astronaut 25). Waving is a wide Y, not arms straight up. The swimmer walks the deck in boots with fins on the back.
- **Proposal 2.** As 1, with shoulders that read as shoulders: 3 cm wider each side. Arms hang closer (5 to 8 degrees, astronaut 18) and a wave is narrower. The head is 6% smaller; side by side with today it is hard to tell.
- **Proposal 3.** The figure reads slightly older and leaner: head 12% smaller, trunk 6% narrower, shoulders 4 cm wider each side. Arms hang almost straight down and an overhead reach goes straight up. The astronaut's suit top is 12% narrower. This is the one visible change of style; the overview sheets show how far it goes.

In all three the cartoon look is kept: same paint, same outline, same faces, same clothes and kit.

## Changes to the code, per proposal

Nothing below is done. Figure units, as in the code.

**Doll (`js/storm/sim.js`, `HUMAN`)**

| | Today | 1 | 2 | 3 |
|---|---|---|---|---|
| `sh` | [.21, .48, 0] | same | [.24, .48, 0] | [.25, .48, 0], pressure suit [.285, .48, 0] |
| `hp` | [.12, 0, 0] | [.135, 0, 0] | [.135, 0, 0] | [.14, 0, 0] |
| `arm`, `leg`, `nk`, `hd` | | same | same | same |

Bone lengths do not change in any proposal, so reach, stride and every seat and door distance stay as they are.

Also in the Doll, all three:

- a wrist: the hand has its own direction (`l`, `n`), as space already keeps in `d.z.hand`; bend -70 to 80, side -20 to 30 degrees (FITTING.md);
- an ankle: the foot keeps a toe direction and a sole normal (`p.fL.toe`, `p.fL.sole`, which the hull-climb already uses) in every state;
- pose targets in `pose()`: standing feet .13 to .15 (.16 in 3); arms at rest tipped out until they clear; wave and overhead reach by the angles above; seated by seat height; floor-sit and seated knees up (pole up, not forward); lying on the back with the root lifted by what is worn there.

**Art.Figure (`js/storm/art.js`)**

| | Today | 1 and 2 | 3 |
|---|---|---|---|
| upper arm, forearm radius | .078, .068 | .074, .064 | .07, .062 |
| thigh, shin radius | .1, .085 | .088, .078 | .085, .075 |
| head group scale | 1 | 1 (2: .94) | .88 |
| trunk group scale in x | 1 | 1 | .94, pressure suit .88 |
| hand | ball .092 | `Hand.make` on a wrist; forearm ends 6 cm (times glove scale) short of the hand joint and narrows to the cuff | same |
| boot | rigid on the shin | turns at the ankle; a pressure suit's boot 1.27 times larger, to match its leg | same |
| fins | whenever `d.own` | only in the water; on deck two blades on the back (.28 x .36 x .076 at y .37, z .184) and dark boots | same |

**The dog (`DOG`)**: `sh` [.13, .56, 0] to [.15, .57, .12]; `hp` [.12, 0, 0] to [.15, .04, .13] (third number: down from the spine); `arm` [.17, .17] to [.11, .11]; `leg` [.18, .18] to [.11, .11]; hind upper leg radius .075 to .068. Upper legs in the trunk go from 10.2 to 12.8 cm to 2.9 to 4.5 (0.9 to 2 below the top third). Same height at the back; legs read shorter because they now start at the flank, not the spine.

## Hours to fit

| Step | 1 | 2 | 3 |
|---|---|---|---|
| The hand into Figure and Doll (FITTING.md, six steps) | 24 | 24 | 24 |
| Limb radii, hips, ankle, fins state | 5 | 5 | 5 |
| Pose rules: rest, wave, overhead, seats by height, floor, lying | 6 | 6 | 6 |
| Shoulders: every arm target, seat and door pin re-checked | | 4 | 5 |
| Head and helmets (about 20 looks), trunk, pressure suit | | | 5 |
| Audits (clipping, joints, smoke), pictures | 3 | 3 | 3 |
| Total | 38 | 42 | 48 |

## How this was measured, and its limits

- Poses are still, made by rule in `body.js`. Today's figure uses the game's own targets and two-bone reach from `sim.js`; the proposals use new rules. Nothing was run in the game, on an iPad, on a controller or online.
- Today's standing height assumes the ankle 9 cm above the deck. The boot or fin "in floor" figures for today (2.7 to 6.4 cm) depend on that.
- Clipping: body parts as capsules, rounded boxes and balls of the drawn sizes, the new hand by its drawn skin; 2 cm rule; joined parts not counted, as in `handover/tools/anim-audit.js`. Upper arm in trunk is listed apart, from 30% down the arm.
- Joints: `handover/tools/joints.js` from main. One fault found in that tool: it splits a wrist's angle into "bend" and "side" against the hand's own palm, so a wrist bent back more than about 35 degrees reads as bent sideways. Those lines are shown in LISTS.md with the angles from the hand's own frame beside them (all inside 70 back, 30 side). Not fixed: the tool is not mine to change.
- Drawing shortcuts in the proposals: the firefighter's forearm band and the swimmer's wrist band are not drawn on the new forearm; the clipped fins are two plain blades.
- The firefighter and resident at scale 1 have 72 cm legs: on a 45 cm seat their feet do not reach the floor in any proposal. That is the figure's leg length, which no proposal changes.

## The tools

```
node handover/tools/body/view.js                  the viewer: sliders for every proportion, today beside it, the list live
node handover/tools/body/pics.js [OUT] [only]     the sheets (only: overview, fins, dog, p2, p2-fire, close ...)
node handover/tools/body/lists.js --md            LISTS.md
node handover/tools/body/dog.js                   the dog's figures
```

`pics.js` and `lists.js` take `JOINTS=<path to handover/tools/joints.js>` while that tool is only on main.

Render note: in one long run of every sheet the last sheets came out with dark eyes (a drawing fault of the long run, not of the model). Render one wearer at a time, e.g. `node handover/tools/body/pics.js handover/pictures/body p3-kid`.

## Helicopter missions only (added 31 Dec)

The owner narrowed the choice to what the helicopter missions show. Pictures: `handover/pictures/body/m-*.png` (32 sheets, every one opened). Lists: `MISSION-LISTS.md` (made by `node lists.js --md --mission`).

People: rescue swimmer, pilot / winch crewman, ordinary adult, kid. Poses: standing, seated in the helicopter, sat in the doorway, treading water, on the hook, lying on a deck. Firefighter and astronaut: one standing row each in the lists, no new work. Dog: standing, sat in the cabin, paddling, carried on the hook.

### Result

| | poses with nothing over 2 cm | things over 2 cm | upper arm sunk in the trunk at the shoulder | joints past range |
|---|---|---|---|---|
| Today | 5 of 26 | 99 | 4.7 to 15.1 cm | 2 (pilot's hips) |
| Proposal 1 | 26 of 26 | 0 | 4.4 to 14.6 cm | 0 |
| Proposal 2 | 26 of 26 | 0 | 2.5 to 11.3 cm | 0 |
| Proposal 3 | 26 of 26 | 0 | 0.7 to 2.5 cm | 0 |

The high end of the arm column is the firefighter and astronaut rows. For the four mission people it is 4.4 to 8.2 (P1), 2.5 to 5.2 (P2), 0.7 to 2.1 (P3).

All three proposals clear every mission pose. So the choice between them is only about the shoulder join and the look, not about clipping in the poses.

### Where the three differ, said plainly (see `m-differences.png`)

- Proposal 1: same shoulders and head as today. Arms and legs slimmer, arms hang 8 degrees out. The upper arm still sits 7 to 8 cm inside the trunk at the shoulder, as today. It looks like today's character with thinner arms.
- Proposal 2: shoulders 6 to 7 cm wider overall (swimmer 69 to 75 cm), head 6% smaller (66 to 62 cm). Arm 4 to 5 cm in the trunk. The arm reads as a separate limb beside the chest.
- Proposal 3: shoulders 8 cm wider (77 cm), head 12% smaller (58 cm), trunk 6% narrower. Arm 1 to 2 cm in the trunk: the only one inside the 2 cm rule at the shoulder. The head is visibly smaller; this is the largest change to the cartoon look.

The poses themselves (hands on the knees, hands on the wire, hands on the controls, sculling hands) are the same in all three and are where most of today's clipping goes away.

### What changes in each pose, today to any proposal

- Standing: boots and fins out of the floor (today 2.7 to 3.5 cm in). Hands hang beside the thighs, not in front of the hips.
- Seated in the helicopter: today the forearms and hands are in the thighs (4.7 to 17.8 cm) and the shins in the floor; the pilot's hips are twisted 52 degrees. Proposed: thighs level, feet flat, hands on the knees; pilot's right hand on the cyclic between the knees, left on the collective.
- Sat in the doorway: today thighs are 3 to 5.4 cm in the sill. Proposed: thighs on the sill, shins hanging, hands on the knees.
- Treading water: today is already clean. Proposed: open hands sculling out to the sides, upper arms 35 degrees out.
- On the hook: today the hands and forearms are in the head (3.2 to 6 cm) and the hands in each other. Proposed: hands one above the other on the wire in front of the face, wire 18 to 36 cm in front of the spine.
- Lying on a deck: today the head is 9.9 to 17.4 cm in the deck (swimmer: torso 5.4). Proposed: head and back on the deck, arms at the sides.

### The dog

Same proposed dog in all three. Upper legs in the trunk: standing 12 to 2 cm, sat 14.2 to 3.3, paddling 13.5 to 2.5, on the hook 12.6 to 2.1. The proposed dog is still over 2 cm sat, paddling and on the hook; the legs need to move a further 1.5 cm out or slim again to pass. In the sat and hook tiles the head is drawn apart from the neck: a fault of this sheet's pose, not measured, not the game's.

### Assumptions and limits

- Seat 17.5 cm and pilot hips 33 cm above the floor, from `js/storm/seats.js`; sill drawn as a 1 m prop.
- The strop is not drawn. Fins worn in the water and on the wire, off in the cabin and doorway.
- Still poses only; nothing here is animated or in the game.
- The joint tool on main reads a wrist bent back past about 35 degrees as bent sideways; those 11 or 12 lines per proposal are listed apart as misreads.
- Label text overlaps a fin tip, a wire or a hair bun in a few tiles. No body clipping seen in any proposal tile beyond the lists.

## Second round: options A, B, C (after the owner saw overview-stand.png)

The owner's words: "hands and wrists are so small compared to the arms and clothes, shoulders look strange on all new variants. Body still needs to be proportionate but head can remain larger. They also look more stiff in the new poses." Proposals 1 to 3 above are withdrawn. Pictures: `handover/pictures/body/n-*.png`. Lists: `OPTIONS-LISTS.md`.

### The same in all three

- Today's shoulders, head and trunk, untouched (shoulder .21 out, arm 4 to 8 cm in the trunk as today, joined, not counted). No caps, no gap.
- The accepted hand, same shape, scaled up. A cuff band at the sleeve end 1.18 times the wrist, so no thin neck of wrist shows.
- Life in every pose: arms 21 deg (right) and 24 deg (left) out with elbows bent 26 and 17 deg, relaxed fingers, back of the hand half forward; one foot 2 cm wider and 4.5 cm back, toes out 13 and 7 deg, knees soft; head tilted 1 to 2.4 cm; seated one foot back and one hand nearer the knee.
- Floor, fin, sill, deck, wire and control fixes as in the first round.

### Where they differ (see `n-differences.png`)

| | Hands | Arms and legs | Boots |
|---|---|---|---|
| Option A | 1.4x | today's thickness | today's |
| Option B | 1.25x | slimmer, tapering to cuff and ankle (forearm 16 to 14 cm across on the swimmer) | today's |
| Option C | 1.6x (pilot's glove 1.45x) | a little slimmer (forearm 15 cm) | 1.14x |

Hand length by width, cm: swimmer today's mitten 22 across; A 29 by 15, B 26 by 14, C 33 by 18. Adult mitten 18; A 24 by 12, B 21 by 10, C 27 by 13. Kid mitten 13; A 17 by 8, B 15 by 7, C 19 by 9.

My read of the pictures: B's 1.25x hand still looks small beside today's mitten. A and C read in proportion to the sleeve; C is the closest to the weight of today's mitten.

### Measured

Mission poses (swimmer, pilot, adult, kid in six poses; firefighter and astronaut standing): A, B and C each 26 of 26 poses with nothing over 2 cm, no joint past range (13 to 15 wrist lines are the joint tool's known misread). Today: 5 of 26, 99 things over.

### What no longer fits at the larger hand

- Long-cuffed gloves. The pilot's flight glove passes up to 1.4x on A's arm and 1.45x on B's and C's; at 1.6x its cuff is 4.4 cm into the upper arm at the elbow. The firefighter's glove passes up to 1.35x; at 1.4x it is 2.3 to 2.7 cm in. So the options cap those two gloves (flight 1.45x, fire 1.35x; `hsMax` in body.js). Shortening the two cuffs in `js/hand.js` would lift the cap; that file was not mine to change.
- Grips (`grips.js`, the hand's own 19 holds, 4 wearers): 1x and 1.25x 76 of 76 fit. At 1.4x and 1.6x 75 of 76: the swimmer's glove on the bare winch wire gets no finger on it (the glove's fingers are too thick to close on a 1 cm wire). The on-the-hook pose itself still clears 2 cm. Every other hold fits at every scale. The grip run used 1.6x for the pilot too, not the capped 1.45x.
- Rest: hands hanging and hands on the thighs clear at every scale, at 21 deg out standing.

### Seen in the pictures (all 32 opened)

- No body part through another body part or surface in any option tile.
- Sheet faults, not clipping: the kid's hair is cut by the top edge of the doorway tiles; view labels sit over a wire or hair in a few tiles.
- The seven `n-overview-*` and `n-differences` were re-rendered after the glove cap; of those only `n-differences` and `n-overview-stand-front` were re-opened, the other six differ only in the pilot's Option C hand.
- The dog is unchanged from the first round (still 2.1 to 3.3 cm over sat, paddling, on the hook).

### Hours to put a chosen option in the game (estimate)

A 10 h, B 12 h, C 12 h, plus 1 h for the dog and 1 h if the two glove cuffs are shortened. Nothing here is in the game or animated yet.

## Third round: one body (B with natural shoulders)

The owner on the first look at A, B, C: "They all look the same to me. Better proportions but they all look slightly hunched shoulders, can you make the shoulders more natural?" and then "I think b looks the most proportional". Options A and C are withdrawn. Pictures: `handover/pictures/body/r-*.png`. Lists: `ONE-LISTS.md`. Parameters: `PARAMS.pn` in body.js.

### What it is

Option B (hands 1.25x, slim limbs tapering to cuff and ankle, relaxed poses) with:

- Shoulder joint 5 cm lower, 1.5 cm further out each side and 2 cm back on an adult (times 1.2 on the swimmer and pilot, .7 on a kid). The line now slopes from the neck down to the shoulder.
- Head 2.5 cm higher, same size, so a neck shows.
- Arms hang 11 deg out (was 21), elbows bent 13 and 8 deg (was 26 and 17).
- Bare hands drawn 14% wider and 30% thicker, with a thin skin-dark outline. The game's outline is at least 1.2 cm wide; between bare fingers it filled the gaps black, which was the dark stripes on the seated adult.

Why today reads hunched: the shoulder joint sits 7 cm under the top of the chest with an 8 cm arm on it, so the top of the arm is level with the top of the chest, and the head's underside is 7 cm above that.

### Measured

26 of 26 mission poses with nothing over 2 cm, no joint past range (9 wrist lines are the joint tool's known misread). Upper arm in trunk at the shoulder 3.8 cm (kid) to 6.6 (swimmer), from 4.7 to 8.2 today. Grips at 1.25x: all 76 holds fit.

### The one choice left

Hand size: 1.25x or 1.4x, on the same body (`r-hands-125-140.png`). Both clear every pose. At 1.4x the swimmer's glove cannot close a finger on the bare winch wire. My read: 1.25x is enough now the arms are slimmer.

### Seen in the pictures

- All ten sheets opened: `r-first-swimmer`, `r-first-adult`, `r-swimmer-1/2`, `r-crew-1/2`, `r-adult-1/2`, `r-kid-1/2`. No body part through another part or a surface.
- `r-hands-125-140.png` was opened, then its title and subtitle corrected and re-rendered; the corrected file was not re-opened. Its fourth column is empty.
- Weak spots: the seated adult's and kid's fingers arch a little above the thigh; the kid's hair is cut by the top edge of the doorway tiles; view labels sit over a wire or hair in a few tiles.

### Limits

- The thin bare-hand outline exists only in this drawing tool. In the game it needs a thinner outline for bare hands in `js/hand.js` or the art; neither was touched.
- The dog is unchanged. Nothing is in the game or animated.

### Hours to put it in the game (estimate)

12 h for the body, 1 h for the bare-hand outline, 1 h for the dog.

## Fourth round: ready stance and a real seat

The owner on `r-first-swimmer` and `r-first-adult`: "Idle stance looks too relaxed, arms shouldn't be straight down, the original arm angle and pose looks better as it looks like they are ready to action. No one stands that straight. Sitting in helicopter looks wrong too, seats wouldn't be that low, hips and legs are too high because of it. Find out a normal seat height, but I'd imagine hips/legs should be roughly 90 degrees." Body and shoulders unchanged. Pictures: `handover/pictures/body/s-*.png` (the `r-*.png` set is the round before). Parameters: `ready` and `seatH` in `PARAMS.pn`.

### Idle stance

- Arms: the game's own standing arms (hand 30 out, 2 up, 6 forward of the hips, from its shoulder), carried over angle for angle onto the new shoulder. 31 deg out, elbows bent 57 deg.
- Today's exact angles put the new hand just into the thigh. Hands are 1 cm further out than today to clear.
- Trunk leans 4 deg forward on bent knees, one foot half a step ahead. The game's standing legs are dead straight today, so the lean and knee bend are new.

### Seat

- One web search found no source stating a troop seat pan height, so no quoted figure is used. Used ordinary seat practice: the pan at the height of the back of the knee.
- Seat top 40 cm above the floor, with a seat back. Swimmer and pilot: thighs level, hips and knees about 90 deg, feet flat. Ordinary adult (lower leg 40 cm): feet flat, thighs slope down about 14 deg. Kid: feet do not reach.
- 43-46 cm does not suit these bodies: their legs are short for their height, and at 45 cm an ordinary adult's feet hang 5 cm or more off the floor.

### The game's helicopter (from js/storm/art.js and sim.js)

- Cabin floor y -1.008. Pilot and front passenger seats: cushion top -0.84, 17 cm above the floor. Pilot's hips pinned at -0.72, 29 cm above the floor.
- Cabin bench seats: cushion top -0.60, 41 cm above the floor. Right as they are.
- The two front seats are about 23 cm too low. Fix for the helicopter stream: raise them from y -0.78 to about -0.55, and `HELI.pilot.y` and `GUNSEAT.y` from -0.72 to about -0.50. What else hangs off those numbers (controls, eye point, the move to the door) was not checked.

### Measured and seen

- 26 of 26 mission poses with nothing over 2 cm, no joint past range, 7 wrist lines the joint tool misreads.
- All ten sheets opened (`s-first-swimmer`, `s-first-adult`, `s-<wearer>-1/2`). No body part through another part or a surface.
- Weak spots: the kid's hair touches the top edge of the seated and doorway tiles; view labels sit over a wire or hair in a few tiles; the sheet heading still says "Standing, arms at the sides".

## Fifth round: approved (31 Dec)

The owner approved the body on the `s-first` sheets: B, natural shoulders, today's ready stance, 40 cm seat, with one change: "less knee bend" standing. He also approved raising the two front helicopter seats (built in the fitting, controls and pilot view re-checked).

- Knees: `ready.knee` .965 to .984 (legs at 98.4% of full length, was 96.5%), forward foot 4 cm ahead (was 5). Lean 4 deg and the ready arms kept. Arms now 30 to 31 deg out, elbows 57 to 58 deg; only the swimmer's glove still needs the 1 cm outward move.
- Dog: legs start 2 cm further out again (`sh` and `hp` x .15 to .17). Upper legs in the trunk: standing 0.3 cm, sat 1.5, paddling 0.8, on the hook 0.4 (were 2.0, 3.3, 2.5, 2.1; today 12 to 14.2). `m-dog.png`. The dog's head stands clear of its neck when sat and on the hook, in today's dog as well: a fault of this tool's stand-in pose, not measured in the game.
- Lists: 26 of 26 poses nothing over 2 cm, no joint past range (`ONE-LISTS.md`).
- Opened after this change: `s-first-swimmer`, `s-first-adult`, `s-crew-1`, `s-kid-1`, `m-dog`. `s-swimmer-1`, `s-adult-1` and the four `-2` sheets were re-rendered and not re-opened; their seated, water, hook and lying poses did not change.
- Fitting plan: `FITTING-PLAN.md`.
