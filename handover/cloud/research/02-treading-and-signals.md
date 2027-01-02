# Technique card 2: treading water and resting in fins and a lifejacket; signalling the helicopter from the water

**Sources read as search summaries only; pages could not be opened.**
**The three facts I am least sure of:** (1) the arm shapes for "send the strop" (one study-card set only) and "ready for pick-up" (two sets disagree): the official picture pages were never seen; (2) how a swimmer in fins treads: no source, my reasoning; (3) rotor wash of about 50 knots: my own momentum sum, no measured figure for these helicopters.

Status: CARD ONLY, research session, no game code. 2 Jan 2027.
**How the facts were read:** this session could open NO web page. Every sourced line was read from a SEARCH SUMMARY of the linked page. The official signal figures are pictures and were not seen: the arm shapes come from study cards and unofficial copies of the manuals. (mine) = my reasoning or sum. A page check is owed, on the signals above all.

## Today in the game (read in the code)
- `poseTread`: hands scull out at the sides, feet circle. `poseFloat` (B): chest up on the ring, resting. `poseWave`: right arm up and waving, used by casualties. `poseFlare`: arm up with the flare. The rescuer has no signal to the helicopter; the radio wheel speaks instead.
- Casualties without a lifejacket ride lower (`d.low`), mouth near the surface.

## (a) How it is really done
**Treading.** Of four patterns tested on experts, eggbeater and upright breaststroke kick cost least; flutter and "running" cost about a quarter more oxygen (29.4 against 23.2) [1]. Effort rises in step with the weight that has to be held up [2], so a lifejacket or inflated vest turns treading into near rest (mine). In long fins an eggbeater is not practical (blades strike each other): the swimmer stands in the water on a slow, wide flutter from the hips, hands sculling flat at chest depth (mine; the manual only says flutter, never bicycle, in fins [3]). Work clothes shorten treading time [4].
**Resting.** On the back, limbs spread; in waves the head tips up to keep water out of the face [5]. Back to the wind and sea [3].
**In a lifejacket.** A ship's lifejacket must hold the mouth 12 cm clear with the body leaning BACK at least 20 degrees, and turn an unconscious person face up within 5 s [6]; in tests some clothed people turned late or not at all [7]. With no crotch strap it rides up round the ears and the mouth dips [8]. So: head and shoulder tops out, trunk reclined, legs hanging forward and down, chin on the front lobes (mine).
**Survivors waiting in cold water** curl up: knees to chest, arms pressed to the sides (HELP), or huddle; only possible in a lifejacket; cuts cooling by about a third [9].
**Cramp:** stop, roll on the back, pull the toes to the shin [10].

**Signals, swimmer in the water to the helicopter (US Coast Guard and Navy set):**
| Signal | What the arm does | Held | Source |
|---|---|---|---|
| I am all right | One arm straight up, open hand, still | 2 s | [11][12] two sets agree |
| In trouble, need help | One arm waving hard | until seen | [11] |
| Ready for pick-up / ready to be hoisted | One arm up, THUMB UP | 2 s | [11][13]; one set gives a different shape for "ready for pick-up" [12] |
| Lower the cable | One arm up, thumb DOWN | 2 s | [11] |
| Send the basket | BOTH arms up in a V, open hands | 2 s | [11][12] two sets agree |
| Send the stretcher | One arm straight up, the other bent over the head touching its elbow | 2 s | [12] |
| Send the strop | One arm up, palm forward, pumped back and forth | 2 s | [12] one set only |
| Send the raft | Fists, arms crossed over the head | 2 s | [11] |
- Night: the same arm with a light stick in the hand = all right; the light waved = come and get me; strobe on = emergency [12][14].
- Deck signals to a winching helicopter: both arms above level, thumbs up = hoist; arms out level, fists, thumbs down = do not hoist [15].
- Rule: nobody signals anything doubtful while still on the hook [16].
- Australian surf lifesavers: one arm WAVED over the head = need help [17]. One arm straight up and still means "all right" to a helicopter but "come back in" from a beach [17][18]: the waving arm is trouble in both, which is the one that matters. No Australian winchman water signal was found; thumb up on a raised arm fits every set seen (mine).
Hold time 2 s is mine: no source gives one.

## (b) What goes wrong
- Rotor wash: spray driven flat into the face; people under a hover have been unable to breathe [19]; it disables a survivor with no mask [3]. Working figure about 50 knots straight down then outward (my momentum sum for a 9 t helicopter with a 16.4 m rotor: sqrt(420 / 2.45) = 13 m/s at the disc, twice that below = 26 m/s), in line with general figures of 53 to 60 knots [20].
- Lifejacket riding up, face-down in a lifejacket, unconscious: drowns wearing it [7][8].
- Treading instead of floating burns heat and strength; in cold water it brings the end sooner [21].
- Cramp with nothing to float on [10].
- A wave or a thumb misread while hooked on: snatched by the wire [16].

## (c) The game version
| Move | What is seen | Target |
|---|---|---|
| Tread (stick at rest) | Upright, slow wide flutter from the hips, fin blades passing each other with a gap, hands sculling at chest depth, head bobbing with the swell | loop 1.2 s |
| Rest (B, as now) | Rolls back 45 degrees in 0.5 s, vest or ring under the chest, legs out ahead, fins breaking the surface, back to the wind | 0.5 s in, 0.4 s out |
| All right | After any water entry: one arm straight up, open hand, still | 0.3 s up, 1 s held |
| Ready to hoist | Hooked on: one arm up, thumb up; winch operator answers by starting the winch | 0.3 s up, held until the wire moves |
| Send basket | Both arms up in a V | 0.3 s up, 1.5 s held |
| Help | One arm waving hard | as long as held |
- Player: the radio wheel's calls drive the arm: choosing "Basket" makes the V, "Ready" the thumb, "Help" the wave. Nothing new to press. The all-right arm after a jump is automatic, and the AI pilot will not leave until it has seen it (a swimmer who surfaces limp gets no arm and the helicopter stays).
- AI swimmer unprompted: signals every request the same way; rests on its back whenever it waits; turns its back to the helicopter inside the wash.
- Casualties: lifejacket = reclined, chin on the jacket, feet forward; cold ones curl up (HELP) and do not wave; no lifejacket = upright, head back, low (as now).
- Cost: resting on the back wins grip back (as now); treading with a casualty in the arm does not. Inside the wash, facing the helicopter with no mask, a casualty chokes: their strength falls faster.

## (d) Must never be seen
- A swimmer standing still in the water with the legs still (nothing holds them up).
- Fin blades through each other or through the other leg.
- A raised arm that lifts the body out of the water: the arm goes up, the body sinks a little (weight).
- A lifejacket wearer upright like a post, or floating with the jacket under the water line.
- A signal arm passing through the helmet, mask or the wire.

## (e) By surface and weather
- Squall: arm signals read clearly. Storm and monster: rain and spray; big slow whole-arm shapes are what still reads, which is why the real set is one arm, two arms, a wave (mine). Night or dark storm: the light stick on the raised hand [12].
- Cold sea (trawler, tanker): casualties in jackets curl up and keep still [9]. Warm flood: nobody curls; they hold on to something fixed, because the current is the danger (mine).
- On a deck or roof: the same arm shapes, stood up, feet planted; both thumbs up = hoist [15].

## (f) Questions for the owner (recommended answer first)
1. Signals come from the radio wheel choices and drive the arm (**recommended**), or a button of their own?
2. Use the US Coast Guard arm shapes above (**recommended: the only set found written down**), or wait for a page check of the Australian rescue helicopter manual [22], whose signals pages were not seen?
3. Should the pilot AI refuse to leave until the all-right arm is seen (**recommended: it is the real rule and it makes the arm matter**)?
4. Light stick on the raised hand in monster weather and night: **yes (recommended, cheap, real)**?

## (g) Sources (all read as search summaries only)
1. van Duijn and others 2021, treading patterns: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8417780/
2. Treading and sinking force: https://www.frontiersin.org/articles/10.3389/fphys.2021.719788/pdf
3. USCG rescue swimmer manual, unofficial copy: https://silo.tips/download/coast-guard-helicopter-rescue-swimmer-manual
4. Treading in clothes: https://arc.lib.montana.edu/ojs/index.php/IJS/article/view/364/250
5. Surfer Today (secondary): https://www.surfertoday.com/surfing/how-to-tread-water/amp
6. Lifejacket rules (LSA Code text in UK law): https://legislation.gov.uk/uksi/1992/2359/schedule/10/part/I/made/data.pdf
7. EU paper on lifejacket tests: https://data.consilium.europa.eu/doc/document/ST-12387-2019-REV-1/en/pdf
8. RNLI lifejacket performance: https://supporttool.rnli.org/-/media/rnli/downloads/lifejacket-performance.pdf ; crotch strap trial: https://www.pubmed.gov/24784155/
9. HELP (secondary): https://en.wikipedia.org/wiki/Heat_escape_lessening_position ; https://www.boat-ed.com/canada/studyGuide/The-HELP-and-Huddle-Positions/101199_115995/
10. Cramp (secondary): https://oceanswims.com/health-and-fitness/how-to-prevent-and-treat-cramps-while-swimming/
11. Study cards, rescue swimmer hand signals (unofficial): https://quizlet.com/689753676/rescue-swimmer-hand-signals-flash-cards/
12. Study cards, SAR (unofficial): https://www.brainscape.com/flashcards/sar-18023751/packs/22659297
13. Study cards, NTTP 3-50.1 (unofficial): https://www.brainscape.com/flashcards/3-501-sar-13978925/packs/21567646
14. USCG manual, unofficial copy (night): https://www.scribd.com/document/38587552/CG-Manuel
15. SOLAS training manual sample: https://issuu.com/alphamrn/docs/solas_training_manual_sample/137
16. USCG Auxiliary helicopter operations best practices: https://www.uscga-district-7.org/pdf/operations/helicopter_ops_best_practices.pdf
17. International Life Saving hand signals: https://www.ilsf.org/wp-content/uploads/2019/01/LPS-12-2012-Hand-Signals.pdf ; Beachsafe: https://beachsafe.org.au/surf-safety/lifeguards-top-tips
18. Surf Life Saving beach signals: https://www.manula.com/manuals/slsa/nipper-app-user-guide/1/en/topic/sign-me-up-on-patrol
19. Japan Transport Safety Board report: https://jtsb.mlit.go.jp/eng-air_report/JA110Y.pdf
20. FAA wake presentation: https://www.faasafety.gov/files/events/SO/SO35/2024/SO35127454/FY_24-25_NPP_25_Heli_Wake_Turbulence_EAA_Gathering_030924.pdf ; pilot guide (secondary): https://pilotswhoaskwhy.com/2024/01/29/understanding-rotor-downwash-the-ultimate-pilot-guide/
21. Cold water and treading: https://pmc.ncbi.nlm.nih.gov/articles/PMC6907394
22. AMSA rotary wing SAR manual v8 (contents list only seen): https://amsa.gov.au/sites/default/files/rotary-wing-rescue-standards-and-procedures-manual-v8.pdf

Not found: how a swimmer in fins treads, in any manual; a time to exhaustion for treading; an Australian or UK winchman's signal from the water; a measured downwash for the helicopter types.
