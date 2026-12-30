# Animation audit - Rescue Crew v0.5.15 (live, `main` 46d78cf)

30 Dec 2026. Read-and-picture job: no game code was changed. Everything below was run in the game itself under Playwright on this PC. Nothing here was tested on an iPad, a real controller, a real online game or by ear.

Sheet of the five worst: [worst5.png](worst5.png). All numbers in one list: [numbers.md](numbers.md).

## The 15, worst first

Sorted by (how often seen) x (how bad). "How often" is 5 (every rescue, in plain view) down to 1. Score is out of 15: five checks, 0 to 3 each, 3 is right. Bad = 15 minus score.

| # | Animation | How often seen | Score /15 | What is wrong | Fix hours (core + tests and pictures) | Strip |
|---|---|---|---|---|---|---|
| 1 | Survivor taken from the door to a seat | 4 - every survivor | 3 | The survivor flies 6 m across the cabin in under a second with nobody holding them and lands with their shins 41 cm inside the seats. | 6 + 3 | [strip](casualty-in-strip.jpg) |
| 2 | Climbing out of the door on to the skid | 5 - every rescue | 6 | The body floats 97 cm out and down, 85 cm of it with no hand or foot gripping anything, and a thigh passes 26 cm through the door sill. | 3 + 2 | [strip](skid-out-strip.jpg) |
| 3 | Stepping off the skid on to the wire | 5 - every rescue | 6 | The body drifts 108 cm sideways with nothing pushing it, the hands slip 21 cm on the hook, and the forearms sit 36 cm inside the head. | 2 + 2 | [strip](skid-off-strip.jpg) |
| 4 | From the skid back into the cabin and sitting down | 4 - every return | 5 | The body is lifted 108 cm and turned round with no hand or foot on anything, arms up through the head by 39 cm. | 3 + 2 | [strip](skid-in-strip.jpg) |
| 5 | Stepping from the door down on to a deck | 3 - most deck jobs | 3 | The rescuer floats 3.7 m down curled in a ball without touching sill or skid, hands 31 cm inside the head, then a joint jumps 24 cm in one step on landing. | 4 + 2 | [strip](step-deck-strip.jpg) |
| 6 | Taking hold of someone in the water and towing them | 4 - every water rescue | 6 | The holding hand wanders 122 cm over the casualty, the two bodies overlap by 32 cm, and the casualty lies on top of the rescuer instead of being held across the chest from behind. | 5 + 2 | [strip](tow-strip.jpg) |
| 7 | Hooking on and fitting the strop in the water | 4 - every water rescue | 6 | No hand ever fits the strop: the hands drift 204 cm and 90 cm from the shoulders they should be on, the two heads and bodies merge by up to 31 cm, and a percentage counts up. | 6 + 3 | [strip](hook-up-strip.jpg) |
| 8 | Leading someone by the hand along a deck | 3 - tanker and rig | 4 | The two run at 4 m/s merged into one body (heads 22 cm into each other at the start, hand 23 cm inside the other's forearm) and the "held" hand slides 57 cm. | 4 + 2 | [strip](lead-strip.jpg) |
| 9 | Walking, running, stopping and turning on a deck | 3 - all deck work | 5 | Planted feet hold to 6-9 cm, but the rescuer sprints at 5.8 m/s in swim fins, a knee jumps 22 cm in one step on a sharp turn, and feet sink 15 cm into the deck. | 5 + 3 | [strip](deck-run-strip.jpg) |
| 10 | Down the slide rope to a deck | 2 - high hovers | 0 | Neither hand nor foot is on the rope (80-104 cm away); the body drops 6.7 m in 1.3 s folded through itself, feet 35 cm inside the head. | 6 + 3 | [strip](rope-strip.jpg) |
| 11 | Diving from the skid | 2 - player's choice | 2 | The feet skate 24 cm on the step during the turn, and the rescuer then dives head first from about 10 m with the hook still on. | 3 + 2 | [strip](dive-strip.jpg) |
| 12 | Swimming: treading, crawl, turn, stop | 4 - every water rescue | 9 | The body covers 2.6 m per arm cycle at 2.55 m/s, about twice what the stroke shown could give, and the arm passes 25 cm through the head on recovery. | 2 + 1 | [strip](swim-strip.jpg) |
| 13 | Sitting in the doorway with the hook | 5 - start of every rescue | 11 | Still and steady, but both thighs are sunk 25 cm through the door sill and the wire runs through the face. | 1 + 1 | [strip](door-sit-strip.jpg) |
| 14 | Knocked down by a sea and getting up | 2 - storms on deck | 5 | The knees jump 30 cm in the first step, shins and feet go 22-26 cm into the deck, and the rescuer gets up without a hand on the deck. | 5 + 2 | [strip](knock-strip.jpg) |
| 15 | A casualty waiting in the water (waving, panicking, worn out) | 4 - every water rescue | 11 | Mostly sound: only a head and one arm show, the arm brushes 10 cm into the head, and the three states are hard to tell apart. | 1 + 1 | [strip](casualty-water-strip.jpg) |

Total if every one is done alone: 56 + 31 = 87 hours. Done in the groups below it is nearer 60, because the first of each group pays for the shared part.

Each folder entry `<name>-view.png` is the same action from the view the player normally has.

## Being fixed elsewhere - not studied, no strips, no fix proposed

- Climb on to the trawler hull - being fixed (branch `trawler-climb`).
- Rescuer hanging on the winch alone, down and up - being fixed (hook at the chest, hands in front).
- Rescuer and casualty going up the wire together - being fixed.
- Casualty slipping out of a strop when lifted alone, the loop riding up - being fixed.
- Arriving at the door on the wire and being pulled in by doorway crew - being fixed. Rows 1 and 4 above are the parts of that which the other session is not touching (the trip from the door to a seat, and skid to sitting); row 1 should be agreed with that session before work starts, since both end at the door.
- Flood roof climb - known to be a slide, being fixed elsewhere.

## What fixes share code

- **Door and skid moves (rows 2, 3, 4, 5, the turn in 11, and 13).** All six use the one "move the hips along a smooth path" helper, which is why none of them has a limb doing the work. Replace it once with hand-over-hand and foot placements fixed to the sill, door post, skid step and wire, the same way the new hull climb does it. First one costs about 6 h for the shared part; the rest are then 1-3 h each. Together about 14 + 8 instead of 16 + 11.
- **Row 1** uses the same helper for the survivor and should be built on the same new part: two crew hands on the survivor's harness, survivor's seat and feet on the floor, then turned into the seat. 6 + 3.
- **Two people holding each other (rows 6, 7, 8).** One shared piece: a hand fixed to a named place on the other body, and the two bodies kept from passing through each other. Build once in the tow (5 + 2), then the strop (4 + 2) and leading by the hand (3 + 1).
- **Deck walking (rows 9, 14, and the feet in 8).** Same foot-placing code. Fins off or carried on deck with a real running speed, a foot placed for the stop and the sharp turn, and hands to the deck to get up. 8 + 4 together.
- **On their own:** slide rope (10), dive (11, beyond the shared turn), swimming speed (12), casualty in the water (15).

## How each number was measured

- The game was run at its normal 60 steps a second with the same button presses a player makes. At every step the tool recorded every joint of each body from the simulation (not from the picture), in the frame of whatever the body stands on or holds: the helicopter, the ship's deck, the hook, the other person, or the world for swimming.
- **Limb slide (cm):** for a hand or foot that is meant to be on something, the farthest it moves from where it was first put, in that thing's frame, while it is meant to be there. A foot on a deck counts only while it is flat (first half of its time down), so heel-lift is not counted as sliding.
- **Body travel with no limb holding (cm):** distance the middle of the torso moves, in the support's frame, during steps when no hand or foot is still (under 0.4 cm a step) in that frame. For swimming and falling this is expected and is not marked against the animation.
- **Clipping (cm):** the clipping tool from the `boom` branch, unchanged, run on every frame of every strip with each body part (torso, head, upper arms, forearms, hands, thighs, shins, feet), the hook, the cabin floor, skid step, skids, door sill and frame, cabin fittings, and the deck as parts. The figure is the least distance one part must move to clear the other. Parts joined at a joint are not counted; a few cm of contact is allowed for hands and feet on what they hold.
- **Joint range:** angles worked out from the recorded joints at every step and compared with ordinary human limits (knee the wrong way over 10 degrees, thigh behind the body over 30, thigh out sideways over 50, neck over 55, and so on).
- **Smooth start and end:** the largest distance any one joint moves in a single step, measured in the body's own axes so that travel of the whole body does not count, and the largest change in that from one step to the next.
- **Real practice** lines come from published helicopter hoist and rescue swimmer procedure as I know it; no crew was asked.

## Each animation, with its numbers

Scores are in the order: limbs do the work / clipping / true to real practice / joints in range / smooth start and end.

### 1. Survivor taken from the door to a seat - 0 / 0 / 0 / 1 / 2 = 3
- Survivor travels 609 cm in the helicopter's frame, 608 cm with no hand or foot still, in about 0.9 s. The rescuer on the skid is not touching them (rescuer's own body moves 327 cm, 321 unheld, during the wind-in).
- Clipping: survivor's shins 41 and 40 cm, thigh 33 cm inside the cabin seats once "seated"; survivor's torso 37 cm into the rescuer's forearm at the door.
- Joints: survivor's neck 75 degrees off the spine (limit 55), thigh 59 degrees out (limit 50).
- Largest joint jump 7.1 cm in one step.
- Real crews: the winch operator turns the survivor's back to the door, pulls them in by the harness on to the floor, seated, and only then moves them to a seat and belts them in.
- Smallest fix: survivor sits on the sill, is pulled back along the floor by two hands on the harness, turns and sits; the seat spot moved so legs are in front of the seat, not in it.

### 2. Climbing out of the door on to the skid - 1 / 0 / 1 / 2 / 2 = 6
- Body travels 97 cm, 85 cm with no limb holding. Feet once on the step hold to 2.6 and 3.3 cm (good). Right hand on the sill slides 18 cm, left hand on the wire 16 cm.
- Clipping: right thigh 26.5 cm and left thigh 19 cm through the door sill; forearm 24 cm into the other hand; head 21 cm into the left hand; head 19 cm into the hook.
- Joints: a hand goes 26 cm behind the back (limit 25).
- Joint jump 4.8 cm; torso turns 4.1 degrees in one step.
- Real crews: turn to face in, both hands on the door handhold, lower one foot then the other to the step, weight taken on the hoist.
- Smallest fix: hands fixed on door post and sill, one foot at a time down to the step, hips following the hands.

### 3. Stepping off the skid on to the wire - 1 / 0 / 1 / 2 / 2 = 6
- Body travels 108 cm, 104 cm with no limb holding. Feet on the step 0 cm slide until they leave. Hands on the hook slide 21 cm each.
- Clipping: head 36 cm into the left forearm, 32 cm into the hook, 30 cm into the right forearm.
- Joint jump 4.3 cm; change of 3.6 cm at the end.
- Real crews: the winch operator takes the weight on the wire first, then the rescuer pushes off the step with the feet and swings out sitting in the harness.
- Smallest fix: wire takes the weight (knees bend, harness tightens), feet push off the step, body swings out as a pendulum from the hook. The hanging pose itself is the other session's work; this is only the push-off.

### 4. From the skid back into the cabin and sitting down - 0 / 0 / 1 / 2 / 2 = 5
- Body travels 108 cm, 104 cm with no limb holding. No hand or foot is fixed to anything during the move.
- Clipping: head 39 cm into each forearm, 34 cm into each hand; thigh 23 cm through the sill; torso 20 cm into the sill; thighs 20 cm into cabin fittings once seated.
- Joints: neck 66 degrees (limit 55), knee 14 degrees the wrong way (limit 10), thigh 36 degrees behind (limit 30).
- Joint jump 4.2 cm.
- Real crews: hands to the door handhold, sit back on to the sill, swing the legs in.
- Smallest fix: the reverse of row 2 on the same hand and foot spots.

### 5. Stepping from the door down on to a deck - 0 / 0 / 1 / 2 / 0 = 3
- Body travels 366 cm, all of it with no limb holding: sill to deck without touching the skid.
- Clipping: head 31 cm into the right hand, 28 cm into the left hand and right forearm; right foot 20 cm into the deck on landing; thigh 18-19 cm into sill and fittings at the start.
- Joints: thigh 58 degrees out (limit 50), thigh folded 127 degrees (limit 125).
- Joint jump 23.8 cm in one step (left hand at landing); torso turns 5.8 degrees in a step.
- Real crews: from a low hover step to the skid holding the door, then one foot to the deck, usually still on the hook until clear.
- Smallest fix: go by the skid using row 2's move, then a step down with one hand on the door post until a foot is on the deck.

### 6. Taking hold of someone in the water and towing them - 0 / 0 / 1 / 3 / 2 = 6
- Right hand on the casualty's far shoulder moves 122 cm from where it was put. Top speed towing 1.92 m/s.
- Clipping: rescuer's forearm 32 cm, upper arm 29 cm, hand 29 cm inside the casualty's torso; torso 29 cm into casualty's thigh; upper arm 26 cm and head 22 cm into the casualty's head.
- Joint jump 7.6 cm; no joint out of range.
- Real crews: come up behind, arm across the chest or a grip on the harness, casualty on their back with the rescuer's hip under them, side stroke with fins at about 0.5-1 m/s.
- Smallest fix: hand fixed to the far shoulder or lifejacket collar, casualty's back held off the rescuer's chest, towing speed halved.

### 7. Hooking on and fitting the strop in the water - 0 / 0 / 1 / 3 / 2 = 6
- Hands meant to be on the casualty's shoulders drift 204 cm (left) and 90 cm (right).
- Clipping: rescuer's head 35 cm into own left forearm; right hand 31 cm and forearm 27 cm inside the casualty's torso; rescuer's torso 30 cm into the hook; thighs 20 cm into the casualty's legs.
- Joint jump 6 cm (casualty's head, in the first 0.2 s).
- In the picture only two heads show above the water, pressed together; no strop is seen going on.
- Real crews: from behind, strop over the head and under both arms, toggle pulled down tight, strop to the hook at chest height, thumbs up.
- Smallest fix: three held poses with the hands on the strop (over the head, under each arm, tighten), bodies kept a forearm apart, both chests lifted enough to be seen. The slipping-out on the lift is the other session's work.

### 8. Leading someone by the hand along a deck - 1 / 0 / 1 / 1 / 1 = 4
- Feet hold to 6.4-8.2 cm (rescuer) and 7.4-9.4 cm (survivor). The hand on the survivor's hand moves 57 cm.
- Clipping: heads 22 cm into each other at the start; hand 23 cm inside the survivor's forearm; forearm 23 cm into survivor's hand; torso 21-23 cm into survivor's hands.
- Joints: survivor's knee 21 degrees the wrong way and thigh 64 degrees behind when stopping; rescuer's thigh 59 degrees behind.
- Joint jump 20.7 cm (survivor's knee), 14.4 cm (rescuer's knee).
- In the strip the two bodies overlap for the whole run.
- Real crews: one hand on the survivor's lifejacket or upper arm, survivor on the sheltered side, at a walk.
- Smallest fix: survivor kept a full arm's length to one side and half a pace behind, hand fixed to hand, speed capped at a fast walk.

### 9. Walking, running, stopping and turning on a deck - 2 / 1 / 1 / 1 / 0 = 5
- Planted feet move at most 8.6 cm (left, mean 5.7) and 6.1 cm (right, mean 3.6) over 8 holds each. This is the best limb work in the audit.
- Top speed 5.8 m/s, in fins.
- Clipping: feet 15 cm into the deck; hands 12 cm into torso and thigh on the arm swing.
- Joints: knee 14 degrees the wrong way on the sharp turn; thigh 68 degrees behind the body on the stop.
- Joint jump 21.8 cm in one step and a change of 14.3 cm (right knee at the sharp turn).
- Real crews: fins off and clipped to the harness before walking on a deck; walk braced, never sprint.
- Smallest fix: fins shown carried on deck, run capped near 3.5 m/s, a planted pivot foot for the turn and a last short step for the stop, feet kept on top of the deck.

### 10. Down the slide rope to a deck - 0 / 0 / 0 / 0 / 0 = 0
- Drops 6.7 m in 1.33 s (5 m/s). Farthest each hand is from the rope's line during the slide: 89 and 104 cm; feet 80 and 92 cm. Body travel 730 cm, 728 with no limb holding.
- Clipping: head 35 cm into own right foot, 27 cm into left foot; shins 34 and 29 cm inside the torso; head 34 cm into forearm and hand at the start.
- Joints: knee 133 degrees the wrong way, thigh reads 180 degrees both behind and folded: the legs pass through the body.
- Joint jump 23.6 cm on landing; torso turns 7.8 degrees in a step.
- In the strip the rescuer is a ball beside a rope that bends away from them. The helicopter hides frames 1-4 of the side view.
- Real crews: both hands and both feet clamped on the rope, body upright, braking before the deck, about 2-3 m/s.
- Smallest fix: one held pose with hands and insteps fixed on the rope, rope straight through the grip, slower drop with a brake at the bottom.

### 11. Diving from the skid - 1 / 0 / 0 / 1 / 0 = 2
- Feet on the step slide 24 and 19.5 cm during the 0.4 s turn to face out. Body travel 81 cm, 81 unheld.
- Clipping: head 28 cm into left hand; torso 23 cm into the door sill; forearm 22 cm into cabin fittings; shins 17-18 cm into the skid step as they leave.
- Joints: knee 17 degrees the wrong way.
- Joint jump 10.3 cm; torso turns 11.3 degrees in one step.
- From the hover used here (13 m) it is a head-first dive with the hook attached.
- Real crews: free-fall entry is feet first from about 3-5 m at low speed, off the hook, one hand on the mask, legs together.
- Smallest fix: step-round turn with feet lifted and placed, hook let go before leaving, feet-first drop with arms crossed; refuse or kill above a set height (owner's rule that mistakes can kill).

### 12. Swimming: treading, crawl, turn, stop - 1 / 1 / 2 / 3 / 2 = 9
- 2.55 m/s, 0.99 arm cycles a second, 2.57 m per arm cycle. A strong swimmer in fins makes about 1-1.4 m/s.
- Clipping: head 25 cm into the left hand and 21 cm into the forearm on recovery; hand 13 cm into the torso.
- Joints in range (the "arm behind" reading of 118 degrees is the overarm recovery, checked by eye).
- Joint jump 6.1 cm.
- Real crews: head-up crawl or side stroke with fins, eyes on the casualty.
- Smallest fix: arm rate tied to speed (or speed cut to about 1.6 m/s), recovering arm kept outside the head.

### 13. Sitting in the doorway with the hook - 3 / 0 / 2 / 3 / 3 = 11
- Body moves 0.7 cm; hands on the hook 0.3 cm; joint jump 0.4 cm.
- Clipping: thighs 25.5 and 24 cm through the door sill, 19-20 cm into cabin fittings; head 18 cm into right forearm; the wire crosses the face.
- Real crews: sit on the sill with legs out, one hand on a handhold, hook clipped to the harness by the winch operator.
- Smallest fix: raise the sitting spot so the thighs rest on the sill, hold the hook at the chest clear of the face.

### 14. Knocked down by a sea and getting up - 1 / 0 / 1 / 3 / 0 = 5
- Knee moves 30.1 cm in the first step after the hit. Body travel 311 cm, 240 unheld (a fall, so partly expected).
- Clipping: left foot 26 cm, shins 21-22 cm, right foot 22 cm into the deck; hand and forearm 14 cm into the deck when lying; hands 19-21 cm into own thighs.
- In the strip the rescuer goes from flat to standing in about 0.7 s with no hand pushing on the deck.
- Real practice: a person gets a hand and a knee down, pushes up to one knee, then stands.
- Smallest fix: ease into the fall over 3-4 steps, keep limbs on top of the deck, get up through hands-down and one-knee poses with hands and knee fixed.
- The knock was started by calling the game's own knock-down with a 2.2 m/s shove, not by a real wave.

### 15. A casualty waiting in the water - 2 / 2 / 2 / 3 / 2 = 11
- Clipping: head 10 cm into the right upper arm, 9 cm into the hand.
- Joint jump 4.5 cm. No joint out of range.
- Only the head and one arm are above water in all three states.
- Real casualties: waving is both arms high; panic is climbing at the water, head back; worn out is face low and still.
- Smallest fix: make the three states plainly different above the water line.

## The rest, one line each (not studied)

- Carrying a hurt casualty on deck: hurt body dragged by a pull toward the rescuer; looks like a drag, not a carry.
- Rig stairs and ladders: no ladder climb exists; levels are changed by walking ramps and by a pull-up at edges that is a push on the whole body.
- Pulling up out of the water on to floating wreckage: whole body pushed up and over, no hand grip.
- Holding a rail in a sea: survivors clamp to the rail when swept; hands not checked.
- Pilot in the seat: sits still, hands not seen on the controls from the player's view.
- Winch operator at the door: same sitting pose as row 13.
- Changing seats: same smooth-path helper as rows 2-5.
- Casualty alone on the hook: being fixed.
- Strop fitted on a deck: same counter as row 7, standing.
- Survivors waiting on an upturned hull: sitting and clinging poses, not checked.
- Survivor walking to and boarding a landed helicopter: same smooth-path helper for the step up.
- Survivors sitting in the cabin: seat spots put legs inside the seats (seen in row 1).
- Firing a flare, throwing a ring float: arm poses only.
- Raft, basket and the fast boat: riding poses, not checked.
- Guide line handling and pipe climb: not checked.
- Stumbling on a moving helicopter step-off: a fall, same code as row 14.
- Swimmer hit by the hook or wire: pushed aside, not checked.

## Not verified

- Nothing was tested on an iPad, a real controller, a real online game or by ear.
- The clipping tool measures boxes round each part, so it reads a few cm deep on round limbs; figures under about 6 cm should not be relied on. Large hollow shells (fuselage skin, ship hulls) were not checked.
- Water hides most of the body in rows 6, 7, 12 and 15; the clipping there comes from the simulation, and the eye check covers only what shows above the surface.
- On the deck strips (rows 8 and 9) the ship's rail crosses in front of the legs.
- People were placed in position for the water and deck scenes rather than played there from the start of a mission; the knock-down was triggered directly.
- The joint-range readings for arms are flags, confirmed by eye only where the text says so.
- Each scene was run on one mission in one sea state (trawler or tanker, squall). Other missions and sea states were not run.
- The fix hours are estimates from reading the code, not from doing the work.
- The other session's branch was not audited; that follows when it reports each piece done.
