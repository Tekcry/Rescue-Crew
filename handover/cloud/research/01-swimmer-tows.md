# Technique card 1: rescue swimmer tows (approach, cross-chest, collar tow, the grab and the release, the unconscious casualty)

**Sources read as search summaries only; pages could not be opened.**
**The three facts I am least sure of:** (1) the hand-by-hand steps of the releases from a front and a rear head hold: from unofficial slides of a Navy school, not the manual; (2) tow speed 0.5 m/s and every stage time in (c): my own sums, nothing measured at sea; (3) the 6 to 8 ft stand-off: study cards that disagree with each other.

Status: CARD ONLY, research session, no game code. 2 Jan 2027.
**How the facts were read:** this session could open NO web page (network settings refuse every host). Every sourced line below was read from a SEARCH SUMMARY of the linked page, not the page. Lines marked (mine) are my own reasoning or sums. "Unofficial copy" = a document site carrying an official manual. A page check is owed.

## Today in the game (read in the code)
- LT / RT are the hands (js/storm/ships.js `take`, sim.js `swimBody`). Taken from behind in the water (`chest(d)`), the casualty lies back in `poseBack` with the rescuer's arm across the chest; the rescuer swims in `poseFloat`, at .65 of free speed (.45 with two in tow).
- Some casualties panic (`panics(d)`: 35 / 50 / 60 % in squall / storm / monster). Come at one from the front and they climb on (`heldFighting`, `poseHug`), push the rescuer under and cost grip until `fight` runs out.
- Free swim is 3.4 m/s (real: under 1 m/s, see timings). Not this card's to change; the stage times below are set in seconds, not metres.

## (a) How real crews do it
1. **Read them first.** A drowning person is upright, no kick, arms out sideways pressing down on the water, silent; it lasts about 20 to 60 s before they go under [9]. One who shouts and waves is in distress, not yet drowning, and can still take a line or a ring [9].
2. **Approach from behind whenever possible** [4]. The three named approaches are rear surface, underwater, and front surface [3]. Stop short: study cards give 6 to 8 ft off a fighting survivor [4b]. Talk first [4]. Lifeguards call the water in front of an active victim the danger zone [14].
3. **Underwater approach** (the answer to a panicking casualty who is facing you): at 6 to 8 ft surface-dive, swim under them, half-turn them so their back is to you, and come up already in the hold [2][3].
4. **Cross-chest carry.** From behind one shoulder the carrying arm goes over that shoulder and across the chest, hand under the FAR armpit; their near shoulder is jammed into the rescuer's own armpit and the arm clamps down on the chest [2]. The rescuer's hip is under the casualty's back and props them up; that arm does nothing else; the other arm and the legs swim [6]. In fins the kick is a flutter kick, never a bicycle kick [3]. For a fighter the free hand locks under the near armpit too ("controlled" carry: both arms hold, legs alone swim) [2][3].
5. **Collar or equipment tow**, when the chest cannot be got round (inflated lifejacket, bulky gear) [2]: one hand grips the collar or the jacket between the shoulder blades [3], arm locked straight, rescuer on the side, swimming with the other arm and the legs [6]. The lifejacket carries the casualty; the rescuer only pulls (mine).
6. **A grab round the neck.** "Suck, tuck, duck": snatch a breath, chin down and turned to the shoulder, then sweep both arms up to drive both bodies under; a drowning person lets go of what is sinking [5]. From a FRONT head hold: the arm on the side their head is comes over their arm, hand on their cheek with the thumb under the jaw, pushing the face away, while the other hand keeps their arm and turns them into the cross-chest carry [5]. From a REAR head hold: both hands on one of their wrists, pull it down to the hips, or both hands under their elbows and push up while the head drops out [5][6]. The swimmer must then surface WITH the casualty, in control [1]. A pure escape (swim away under water, come up out of reach, start again) is the last resort [1][5].
7. **Unconscious.** Take control at once and keep the airway clear [1]: turn them face up, then cross-chest or a two-handed armpit or head tow with the mouth held clear [7]. Speed to the hoist beats in-water breaths for a lone swimmer: breaths in deep water are for highly trained lifeguards only [10] and cost time (a trial: +14 s on a 70 s rescue) [11]. The litter is the first-choice lift for the unconscious [4].
8. **Under the helicopter.** Spray in an unmasked face disables a survivor: turn their BACK to the helicopter and to the wind and sea [3].

Real timings: approach in fins about 33 s and tow about 47 s in a pool trial, lengths not given in the summary [12]. Working speed for a fit swimmer in fins towing one adult: about 0.5 m/s, so 10 m in 20 s (mine, from the Navy pass mark 900 m in 27 min [13]). A swimmer is expected to work 30 minutes in heavy seas [2].

## (b) What goes wrong (the game's ways to die)
- The casualty climbs the rescuer: hands on the head and shoulders pressing down, involuntary [9]. Both go under. Would-be rescuers drown in numbers: 114 rescuers against 60 first victims in one four-year count of news reports [15]; 67 bystander-rescuer deaths on the Australian coast in 15 years [16].
- The casualty goes under before they are reached (20 to 60 s) [9]; then it is a search under water.
- Rescuer's exhaustion: cross-chest is the most tiring tow [7].
- Face in the rotor wash spray: cannot breathe, panic returns [3].
- A face-down tow: an unconscious casualty towed with the mouth in the water drowns in the rescuer's arm (mine).

## (c) The game version
| Stage | What is seen | Target |
|---|---|---|
| Stop short | Swimmer brakes 2 m off, upright, one palm up to the casualty | 0.4 s |
| Get behind | Swim round, or (front on a panicker) hold a hand button to duck under and come up behind | 1.5 s round, 1.2 s under |
| Set the hold | Arm over the near shoulder, hand to the far armpit, their shoulder into the armpit; the casualty tips back onto the hip, legs rise | 0.6 s |
| Tow | Rescuer half on the side, flutter kick, free arm pulling; casualty's face up, heels trailing | as far as it is |
| Grabbed | Casualty's arms round the neck, both heads sink | 0.5 s |
| Release | Breath, chin down, arms sweep up, both go under; hand to the cheek, face pushed away, turn them; up again behind them in the hold | 1.6 s |
| Total, clean rear approach | stop, hold, moving | about 1 s before the tow moves |

- Player: hold one hand button (LT or RT) near the casualty = take them; from behind it is the cross-chest hold. With a lifejacket too bulky to reach round (the rig's crew, `jacket 'E'`), the same press makes the collar tow: straight arm, hand between the shoulder blades. Both hand buttons = controlled carry on a fighter (no free arm, slower, they cannot turn).
- Grabbed: the stick does nothing. Press both hand buttons to go under (suck, tuck, duck) and come up behind. No prompt, no warning: a player who does nothing is held under and loses grip as now, and at zero drowns.
- Unconscious: lies face down (`limp`). Taking them turns them face up first (+0.5 s). Not taken face up within the time card 11 gives, they die in the water.
- AI swimmer unprompted: always circles to the back, ducks under a panicker, picks collar tow for a lifejacket, turns the casualty's back to the helicopter inside the wash.

## (d) Must never be seen
- The rescuer's arm through the casualty's neck, jaw or lifejacket; the hand must end under the far armpit.
- The casualty lying level on the water with nothing under them: the hip is under their back, and their legs trail lower than their chest.
- A tow with both of the rescuer's arms swimming. One arm (or both) is on the casualty the whole time.
- A face-down casualty being towed as if rescued. A casualty gliding to the rescuer's hand.
- Bicycle kicking in fins; fin blades through the casualty's legs.

## (e) By surface and weather
- Squall: calm casualties, rear approach, cross-chest. Storm and monster: more panic; spray from the wash and the wind, so the back-to-the-wind rule shows; cross-chest keeps control in breaking water [7].
- Rig (lifejackets): collar tow. Town (no lifejackets, current, things under the water): rear surface approach and collar or cross-chest; no ducking under in brown water with a car roof below (mine). Found unconscious in shallow flood water: suspect a neck injury [7]; the game can ignore it (question 4).
- Decks and roofs: not this card (card 7).

## (f) Questions for the owner (recommended answer first)
1. The release from a grab: **both hand buttons to go under and come up behind (recommended, it is the real move and a player can learn it)**, or keep today's "wear it out until it breaks"?
2. Collar tow for anyone in a bulky lifejacket, cross-chest for the rest: **yes (recommended)**, or cross-chest for all as now?
3. Should a face-down unconscious casualty die if not turned over in time: **yes, on card 11's clock (recommended)**, or stay alive until lifted?
4. In-water rescue breaths: **leave out (recommended: real lone swimmers go for the hoist)**, or add as a hold?

## (g) Sources (all read as search summaries only)
1. USCG Helicopter Rescue Swimmer Manual M3710.4D: https://media.defense.gov/2018/Nov/26/2002066208/-1/-1/0/CIM_3710_4D.PDF
2. Same manual, older edition: https://www.govinfo.gov/content/pkg/GOVPUB-TD5-PURL-LPS117832/pdf/GOVPUB-TD5-PURL-LPS117832.pdf
3. Same manual, unofficial copies: https://silo.tips/download/coast-guard-helicopter-rescue-swimmer-manual and https://dokumen.tips/documents/rescue-swimmer-manual-2000.html
4. US Navy SAR manual NTTP 3-50.1 (2009): https://ciehub.info/ref/NTTP/3-50x1_2009-04.pdf ; 4b. study cards of it (unofficial, sets disagree): https://quizlet.com/73892829/nttp-3-501-flash-cards/
5. Navy Surface Rescue Swimmer School slides, releases and escapes (unofficial): https://slidetodoc.com/surface-rescue-swimmer-school-releases-and-escapes-lt/
6. Marine Corps Water Survival MCRP 8-10B.6: https://www.marines.mil/portals/1/Publications/MCRP%208-10B.6.pdf
7. Royal Life Saving WA, contact tows: https://royallifesavingwa.com.au/your-community/aquatic-industry/contact-tow-techniques ; spinal: https://royallifesavingwa.com.au/your-community/aquatic-industry/spinal-injury-management
9. "Drowning doesn't look like drowning", US Army (secondary, after Pia): https://www.army.mil/article/109852/drowning_doesnt_look_like_drowning
10. International Life Saving, in-water resuscitation: https://medical.ilsf.org/wp-content/uploads/2023/01/MPS-08-In-water-resuscitation_V3.pdf
11. Pilot study of in-water breaths (the summary itself flagged the attribution as unsure): https://pubmed.ncbi.nlm.nih.gov/23085007/
12. Fin kick study, J Sports Sci Med 2012: https://jssm.org/jssm-11-682.xml-Fulltext
13. Navy SAR fitness test as given by a training site (secondary): https://mtntactical.com/?p=1489619
14. Aquatics International (secondary): https://www.aquaticsintl.com/?p=14604
15. Turgut and Turgut 2012: https://pubmed.ncbi.nlm.nih.gov/22709998/
16. Bystander rescuer deaths, Australian coast: https://pmc.ncbi.nlm.nih.gov/articles/PMC7494089

Not found: a "hand on chest block" or a named "wrist release" in any manual summary; the exact posture of the lifesaver's defensive position; a measured open-sea tow speed.
