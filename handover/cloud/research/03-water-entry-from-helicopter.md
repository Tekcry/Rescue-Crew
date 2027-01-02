# Technique card 3: entering the water from a helicopter (the feet-first jump, heights and limits, fins and mask, when crews are lowered instead)

**Sources read as search summaries only; pages could not be opened.**
**The three facts I am least sure of:** (1) the door sequence (one tap on the chest, three on the shoulder, mask on the forehead): from unofficial copies of the manual; (2) the 12 ft least depth: one summary gave it to the Coast Guard manual, another to a Navy copy; (3) the kill heights 10 m and 15 m in (c): my own steps, loosely hung on one model study of untrained jumpers.

Status: CARD ONLY, research session, no game code. 2 Jan 2027. Adds to `handover/anim-audit/dive/CARD-DIVE-FEET-FIRST.md` (the pose in the air, already built); this card covers the door sequence, the limits and the choice between jumping and the wire.
**How the facts were read:** this session could open NO web page. Every sourced line was read from a SEARCH SUMMARY of the linked page. (mine) = my reasoning or sum. A page check is owed.

## Today in the game (read in the code)
- Hold X in the doorway seat (off the hook) or on the skid step: `own.dive`, `Sim.diving` holds the body plumb, `poseSwan` then `poseEntry` (seated tuck, right hand over the mask, left forearm across the chest). Entry is scored by fall speed and by feet leading (`along`); a bad one over 9 m/s knocks the swimmer out and costs grip.
- No height limit, no depth check, no door sequence, no all-right signal.

## (a) How real crews do it
**Limits.** US Coast Guard free fall: at most 15 ft (4.5 m) on the radar altimeter, at least 12 ft (3.7 m) of water, daylight only, trained rescue swimmers only [1]. US Navy: 15 ft in a hover, or 10 ft at 10 knots forward [2]. A model study puts likely injury for untrained people feet first at about 15 m and above [3].
**The door sequence** [1][4]:
1. Fins, mask, snorkel and harness go on in the cabin; the mask sits up on the forehead while the swimmer waits.
2. Swimmer sits in the doorway, legs out, the crew safety belt round the chest.
3. Swimmer checks their own kit: thumb up to the winch operator.
4. ONE tap on the chest from the operator: swimmer lets the belt go. Mask down.
5. THREE taps on the shoulder: go. The swimmer looks at the height for themselves first.
6. Off the sill by a push of the hands, not a spring [5]: upright, slightly sat, eyes on the HORIZON (looking down tips the body onto its face [5]), knees a little bent, fin tips UP, one hand holding the mask on the face, the other arm across the chest [1][6].
7. Up again: "I am all right" to the helicopter (one arm straight up, card 2) [2]. The crew reports "Swimmer away" [2].
Why fin tips up and soft knees: a blade that meets the water flat takes the whole slam and folds the ankle or strips the fin; the knees take the stop instead of the spine (mine).
**Timings** (my sums, t = sqrt(2h/g), v = sqrt(2gh), no air drag):
| Fall | Time | Speed at the water |
|---|---|---|
| 3 m (10 ft) | 0.78 s | 7.7 m/s |
| 4.5 m (15 ft, the real limit) | 0.96 s | 9.4 m/s |
| 6 m | 1.11 s | 10.8 m/s |
| 10 m | 1.43 s | 14.0 m/s |
| 15 m | 1.75 s | 17.2 m/s |
| 20 m | 2.02 s | 19.8 m/s |
The game's own "bad entry over 9 m/s" line sits almost exactly on the real 15 ft limit (9.4 m/s). The door sequence has no published time; I estimate 4 to 6 s in life.
**When they are lowered instead.** Night; above 15 ft; shallow or unknown water; anyone not a trained swimmer (my inversion of the limits in [1]). Heavy seas, surf, high wind and fast water: the swimmer goes down ON the hook and stays on it, stopped about 3 m above the water and then lowered into a trough [7][8]. Australia: after a crewman stepped from a hover into a shallow lake and broke his ankle (1997), that operator's rule became: jump only out at sea; in a bay, lake or river, winch [9]. New South Wales crews treat being in the water at all as the least wanted option, and clip to the hook BEFORE going in [10]. Surf lifesaving helicopter crews do train a surf jump [11].

## (b) What goes wrong (the game's ways to die)
- Shallow or unknown water: the foot meets the bottom; broken ankle at hover height [9]. In the flood: a car roof, a fence, a shed under brown water (mine).
- Swell: the altimeter reads the crest. Jump into the trough and the fall is the hover height plus the wave: 4.5 m + a 4.5 m sea = 9 m = 13.3 m/s (mine).
- Sat down at the water: five people who went feet first off a 12 m bridge with hips and back bent all broke the same vertebra [12]. The "slightly sat" posture is for 15 ft, not for height.
- Looking down: face-plant, flat entry [5]. A flat slap on the ear can burst the drum [13].
- Hand off the mask: the mask goes (mine). Cold water under about 15 C: a gasp that cannot be stopped, then 1 to 3 minutes of uncontrolled breathing [14] (trained swimmers are hardened to it [14]; casualties are not, see card 11).
- On the wire instead: a crewman has been dragged off a boat and through the water by the cable [15]; the hook carries static until it touches the water [16].

## (c) The game version
| Stage | What is seen | Target |
|---|---|---|
| Ready | Sat on the sill, fins on, mask on the forehead, belt across the chest. Hold X: right hand pulls the mask down, thumb up | 0.3 s |
| Taps | The winch operator's hand: one tap on the chest (belt falls away), three quick taps on the shoulder | 0.5 s |
| Push off | Both hands press on the sill, seat slides off forward, hands leave last | 0.15 s |
| Fall | The tuck of the dive card; eyes level, fin tips up, right hand on the mask, left forearm across the chest | 0.8 to 1.0 s from 3 to 4.5 m |
| Entry | Heels first, knees give, sinks to the chest or over the head by speed, arms open to stop the sink | 0.5 s |
| All right | One arm straight up, held | 0.3 s up, 1 s held |
| Total from the press, 4 m | | about 2.3 s to the water, 3.6 s to the arm |
- Player: hold X as now. Nothing stops a jump from any height, over any water, at night: no warning, no refusal. The water decides.
- Suggested kills: over about 9.4 m/s (higher than 4.5 m) the existing knock and grip loss, rising with speed; over about 14 m/s (10 m) the legs or back go (down, cannot swim, must be rescued); over about 17 m/s (15 m) dead [3] for the order of size; the steps between are mine. Into water shallower than 3.7 m [1]: the feet strike what is under it: hurt at any height over 2 m, dead from 6 m (mine).
- AI swimmer unprompted: jumps only by day-bright squall, from 4.5 m or lower, over open sea; otherwise takes the hook and goes down the wire. In the town it never jumps. It waits for the three taps (the AI pilot's steady hover) before going.
- AI pilot: will not tap a swimmer out above 4.5 m unless ordered; a human pilot can hover at 20 m and a human swimmer can still go.

## (d) Must never be seen
- A head-first or swan dive; a somersault; arms out like wings.
- Fins pointing down at entry, or passing through each other.
- The hand leaving the mask before the water.
- A jump that starts with the swimmer already standing in the air: the hands press the sill and the seat slides off it.
- The swimmer entering with the wire still on them (free fall is off the hook).
- No splash column and no sink: a body at 9 m/s goes under.

## (e) By surface and weather
- Squall, open sea (trawler, tanker, rig): jump allowed by the real rule, 4.5 m or lower.
- Storm and monster: real crews go down on the hook and are placed in a trough [7][8]; a jump can still be made in the game, and the swell adds its height to the fall.
- Flood town: real rule is winch only [9]. Brown water, unknown depth. The jump is the trap of this mission.
- Beside a hull or the rig's legs: drop clear on the sheltered side, 5 to 10 m off the casualty, never on top of them (mine; no written rule found).
- On to a deck or a roof: nobody jumps on to steel: wire or slide rope (card 10).
- Cold sea against warm flood: the gasp belongs to the cold sea only [14].

## (f) Questions for the owner (recommended answer first)
1. Depth kill in the flood: **yes, jumping into water under 3.7 m deep hurts or kills with no warning (recommended; it is the real reason crews winch inland)**, or leave the flood jump safe?
2. The door taps (one on the chest, three on the shoulder) from the winch operator: **yes, 0.5 s (recommended: team feel, real, short)**, or jump on the press alone?
3. Height bands 4.5 / 10 / 15 m for knock / crippled / dead: **accept as proposed (recommended)**, or keep the single 9 m/s knock?
4. Should the AI swimmer refuse to jump outside the real limits: **yes (recommended, it teaches by example)**?

## (g) Sources (all read as search summaries only)
1. USCG Helicopter Rescue Swimmer Manual M3710.4D: https://media.defense.gov/2018/Nov/26/2002066208/-1/-1/0/CIM_3710_4D.PDF ; older edition: https://www.govinfo.gov/content/pkg/GOVPUB-TD5-PURL-LPS117832/pdf/GOVPUB-TD5-PURL-LPS117832.pdf
2. US Navy SAR manual NTTP 3-50.1 (2009): https://ciehub.info/ref/NTTP/3-50x1_2009-04.pdf
3. Pandey and others 2022, slamming forces in diving: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9328685/
4. Unofficial copies of the USCG manual (door steps, taps): https://www.scribd.com/document/394520287/RESCUE-SWIMMER-MANUAL ; https://www.scribd.com/document/38587552/CG-Manuel
5. Divers Alert Network, a helicopter jump account (secondary, divers not rescue crews): https://dan.org/?p=14660
6. Popular Science, on a Coast Guard training flight (secondary): https://www.popsci.com/technology/search-rescue-training-mission-coast-guard-helicopter/
7. Study cards of NTTP 3-50.1, direct deployment (unofficial, weak): https://www.brainscape.com/flashcards/nttp-3-501-navy-search-and-rescue-sar-ma-5789127/packs/8705500
8. AirMed and Rescue, surf rescue techniques (secondary): https://www.airmedandrescue.com/latest/long-read/surf-rescue-techniques-and-tactics
9. ATSB occurrence 199704244: https://www.atsb.gov.au/investigations/199704244
10. NSW Ambulance AW139 training notes (hosted by Sydney HEMS): https://sydneyhems.com/wp-content/uploads/2014/06/asnsw-aw139-training-notes-rev3.pdf
11. Surf Life Saving Queensland helicopter crew: https://lifesaving.com.au/memberships/helicopter-crew
12. Burst fractures from a 12 m jump: https://link.springer.com/article/10.1007/s00402-008-0698-3
13. MSD Manual, eardrum perforation: https://www.msdmanuals.com/professional/ear%2C-nose%2C-and-throat-disorders/middle-ear-and-tympanic-membrane-disorders/traumatic-perforation-of-the-tympanic-membrane
14. Cold shock: https://pmc.ncbi.nlm.nih.gov/articles/PMC4580772 ; https://www.coldwatersafety.org/cold-shock
15. ATSB AO-2020-053: https://atsb.gov.au/sites/default/files/media/5780200/ao-2020-053-final.pdf
16. Rotor Review 163 (secondary): https://issuu.com/rotorrev/docs/rr_163.winter.24.issuu/49

Not found: which hand holds the mask; whether the snorkel is in the mouth; a time for the door sequence; any written UK, Toll or CHC jump rule; a recorded case of a swimmer landing on a casualty.
