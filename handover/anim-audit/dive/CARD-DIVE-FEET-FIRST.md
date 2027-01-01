# Technique card: free-fall entry, feet first

Status: CARD ONLY. No code written. Waiting for the card check.

## Today in the game

`Sim.diving` (js/storm/sim.js) turns the body to follow the fall, head first, in the `swan` pose and then the `entry` pose. A "clean" entry is scored as head leading (`along` above .55 buys more fall height). Real rescue swimmers never enter head first.

## The real method, with source

| Point | Source | Wording |
|---|---|---|
| Free fall is a deployment of its own, daylight, below 15 ft, not closer than 5 ft to the survivor, on three taps on the shoulder | Sheriff's air unit hoisting manual [SB], pages 7-8; read by me as text | "under 15 feet, clear to deploy Swimmer" |
| Swimmer wears helmet, FINS and rescue device before climbing out; crew chief grips the harness | [SB] page 7 | paraphrase |
| Entry posture: part seated, knees slightly bent, heels hit first | USCG Rescue Swimmer Manual M3710.4D via study cards [CGF] (secondary) | paraphrase, in feedback/research/HOIST-TECHNIQUE.md section 5 |
| Arms folded, one hand over the face holding the mask | Popular Science, USCG MH-60 training flight [PS] (secondary) | "arms folded and one hand over his face" |
| After surfacing: one raised hand = OK; "Swimmer away. Swimmer OK" | [PS], [SB] | as research section 5 |

NOT FOUND, said plainly:
- "Legs together" and "other arm across the chest" as wording: no source I could open says it. [PS] says "arms folded"; [CGF] gives the seated, knees-bent, heels-first posture. The card follows those two.
- No picture of the jump was opened. The USCG manual (CIM 3710.4C and 4D) and the NSARA manual returned "403 forbidden" to fetches; a county search and rescue manual (77 pages, read as text) has nothing on it; six other pages had nothing. The built-in browser was declined once, so I did not use it. A picture check is still owed if the gate needs one.

## The move in the game (about 1.2 s in the air from 4 m, unchanged timing)

1. Push off (0 to 0.15 s): from the sill, skid or deck edge the seat slides off forward; both hands leave the edge. No somersault, no head-down turn.
2. In the air: body upright, leaning back 10 to 15 degrees as if sat in a chair. Hips bent about 30 degrees, knees bent about 20 degrees, legs side by side, feet a fist apart.
3. Arms: right hand flat over the mask, elbow tucked in to the ribs. Left forearm across the chest, hand on the right upper arm or the vest ("arms folded"). Head level, eyes on the horizon.
4. Fins: on. Ankles bent so the toes point up and forward, fin blades angled up about 30 degrees from level, so the HEELS and the heel ends of the fins meet the water first and the blades do not slap flat or fold back.
5. Entry (last 0.5 s, the existing `entry` window): same pose held; on touch the knees give, the body sinks to the chest or over the head by fall speed, arms open to stop the sink. Then the existing float and swim.
6. After surfacing: one arm raised for a second (OK). Optional, cheapest to leave for later.

## Weight and limbs

- Gravity does the move. No gliding: the only effort is the push off and holding the tuck.
- Hands are planted: one on the mask, one on the other arm, through the whole fall.

## With the wire attached

- Real: free fall is made OFF the hook (that is what makes it free fall). In the game `own.dive` already ends the hang (`hangAlone` is off while diving) and the swimmer lets go. No change: a dive from the wire uses the same upright pose; the wire is not on them once the dive starts.
- Listed: "Hold to dive" from the ready pose on the hook stays as live.

## With fins on

- Fins stay on the feet (the fin clip is parked). Toes-up ankles keep the blades out of the shins and off each other: legs a fist apart gives blade clearance side to side. To be measured in the kit `dive` scene: fin against fin, fin against shin, hand against mask, forearm against vest.

## Game rules that change (needs a yes)

- `diving`: hold the body upright instead of turning it head-down (`D.th` stays near 0, at most the 15 degree lean back).
- Scoring: a clean entry becomes FEET leading (`along` below -.55) instead of head leading. Flat on the back or front stays a fall like any other. Head first becomes a bad entry.
- Poses: `poseSwan` and `poseEntry` replaced by one seated tuck with the entry give. No other pose touched. AI swimmer uses the same function.

## Tests it will need

- Kit scene `dive` (exists), main against build strip.
- test/dive-stays.js, swimmers.js, skid.js, smoke, same.js trawler storm 90.

## Hours

2 h build and light tests after a yes on the card.
