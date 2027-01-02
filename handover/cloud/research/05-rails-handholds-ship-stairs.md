# Technique card 5: hands on rails and handholds in heavy weather ("one hand for the ship"), up and down steep ship stairs

**Sources read as search summaries only; pages could not be opened.**
**The three facts I am least sure of:** (1) hang times (two hands 10 to 30 s, one hand 1 to 3 s): a guess from grip-strength norms, no source; (2) the force of water on deck on a person: my own drag sum; (3) which way to face going down a ship stair: only the US Navy and a US ladder page were seen and they disagree; the UK code's words were not seen.

Status: CARD ONLY, research session, no game code. 2 Jan 2027.
**How the facts were read:** this session could open NO web page. Every sourced line was read from a SEARCH SUMMARY of the linked page. (mine) = my reasoning or sum. A page check is owed.

## Today in the game (read in the code)
- A hand button near a rail, a wall or a container edge takes it (`Sim.graspable`, js/storm/holdmap.js: rail at 1.1 m, deckhouse rails, box edges; "Hold on / Rail"). Both hands on a rail saves a person from a sea on deck and costs grip. Waiting crew take a rail in both hands and get low when a sea is coming.
- Stairs (js/storm/ground.js): feet land on the flat of each tread; no hands on the stair rails, same speed as the deck.

## (a) How real crews do it
**The rule.** One hand does the work, the other holds the ship. On ladders it becomes three points of contact and both hands free for the rails; carrying in both hands on a ship's ladder is called tempting fate by the US Navy's safety office [1]. (No origin for the saying was found.)
**Going out on deck in heavy weather** (UK code for merchant seafarers): lifelines rigged before the weather comes; nobody on deck unless the ship or a life needs it; lifejacket, and a harness that clips to the lifeline [2][3]. Clipped crew wear two tethers (1 m and 2 m) so one is always on while the other moves [4].
**Moving** (seamanship practice; no source found that words it, so this is mine): watch two or three seas from shelter; go as the deck comes level; keep to the high side; hand to hand, the next hold in the hand before the last is let go; when a sea comes aboard, drop low, wrap both arms round something fixed, face away, let it pass.
**The rail.** Top rail at least 1.0 m above the deck, gaps under it 23 and 38 cm, posts 1.5 m apart [5]. That is hip height: the hand rests on it with a slightly bent elbow, and a hard lurch can fold a person over it, because the body's middle is at the same height (mine). Best grip size about 32 mm, up to 40 for a simple grab [6]. Gloves cost about 20 % of grip [7]. A man's squeeze is about 40 to 50 kg a hand, so 390 to 490 N [8] (my conversion).
**How long can a hand hold?** Not found. My sum: an 80 kg person weighs 785 N; two hands squeeze 780 to 980 N; so hanging by two hands is near the limit and by one hand beyond most people. Working figures (mine, a guess): two cold wet gloved hands 10 to 30 s; one hand 1 to 3 s.
**Steep ship stairs.** Slope 50 to 70 degrees, rise 17 to 30 cm, treads only 10 cm deep, 46 cm wide, rails both sides [9]. A boot is 30 cm: going down facing out, only the heel is on the tread [10].
- UP: face the stair, a hand on each rail, one tread at a time, the hands sliding or stepping up the rails ahead of the feet.
- DOWN, US Navy: facing forward (away from the stair), with the "trailing hand": the strong hand holds the rail BEHIND the body, palm under the rail, the body turned a little toward that hand (which also gives the boots more tread); one tread at a time. If the feet go, the arm is already stretched behind and holds [10][11]. US work-safety guidance for ladders says the opposite: never come down facing away [12]. The UK code's wording was not seen. Nearly 80 % of navy ladder injuries happen going DOWN [13].
- Speed: ordinary stairs about 1.8 to 2 treads a second down and 1.1 to 1.3 up [14]. A steep 10-tread ship stair, both hands on: about 6 to 8 s either way (mine).
- Sliding down the rails on the hands with the feet off the treads is the sailors' shortcut (no source found that words the ban).
**Vertical ladders:** face it, three points of contact; a hand on a rung holds more than a hand on a side rail [15].

## (b) What goes wrong
- Ladder falls: over 300 a year in the US Navy, 14 % of all injuries aboard [13]. A fall down one ship stair is about 2.5 m on to steel: 0.7 s, 7 m/s (my sum): wrist, ankle, ribs, back; deadly head first.
- Seas on deck: men swept overboard while working on deck in forecast heavy weather, one as the water drained out through the ports in the bulwark on the roll [16]. My drag sum: knee-deep water at 5 m/s puts about 1,100 N on two legs, more than the person weighs and five times what boots on wet steel resist (about 235 N): the feet go at once. Waist deep is several times that: more than two hands can hold. So shallow fast water takes the feet; deep green water takes the whole person unless they are wrapped round something or clipped on.
- Overboard: 6 of 20 cargo-ship cases died; in US fishing 204 deaths in 17 years, most seen by nobody [17].
- Falls by height: about half die from 12 to 15 m [18] (the rig's upper decks).
- Fingers tire: the grip opens without the person choosing it (mine).

## (c) The game version
| Move | What is seen | Target |
|---|---|---|
| Take the rail | Nearest hand goes out and down to hip height, closes round it, elbow soft; the body turns a quarter to it | 0.25 s |
| Walk with one hand on | Hand slides along the rail, lets go and re-takes at each post (every 1.5 m) | walking pace, no jog |
| Both hands, a sea coming | Turn to face the rail, both hands on, drop to a crouch with knees against the lower rail, head down and away | 0.5 s |
| The sea hits | Feet go out from under; the body streams out flat from the two hands; arms straight | as long as the water |
| Hanging on | Shaking arms, one hand opens, then the other | two hands 10 s of grip bar, one hand 2 s |
| Stair up | Face it, a hand on each rail, hand-foot-hand-foot | 10 treads in 5 s |
| Stair down | Facing out, one hand trailing behind on the rail with the palm under it, body a quarter turned, heel on each tread | 10 treads in 4 s |
| Stair down, fast | Both hands on the rails, feet skimming every second tread | 2 s; a roll, wet treads or tired grip and the feet go: fall to the deck below |
- Player: the hand buttons as now. On a stair the stick alone gives the slow safe way with hands drawn on the rails; holding both hand buttons while going down is the fast slide. Carrying or leading someone there is no free hand: the stair is taken at half speed with ONE hand on the rail, and a lurch can take both down it.
- No warnings. Letting go of the rail to grab a casualty as the sea arrives is the player's choice.
- AI crew unprompted: one hand on a rail whenever a rail is within reach on a rolling deck; both hands and the crouch when a sea is 1.5 s away (as the waiting crew do now); never the fast slide; on stairs always the slow way.
- Casualties: the fit ones do the same badly (late, one hand); the frozen ones hold with both arms and will not let go until their arm is taken (card 7).

## (d) Must never be seen
- A hand closed on air beside the rail, or through it; a hand that stays on one spot of rail while the body walks on (it slides or re-grips).
- A body standing upright in knee-deep fast water holding on with one relaxed hand.
- A body held against a sea with the arms bent: the arms go straight and the body streams out.
- Feet gliding down a stair slope; boots sunk through the treads; a jog down a ship stair with the hands swinging.
- Somebody hanging by one hand for more than a moment.

## (e) By surface and weather
- Trawler: low sides, gear on deck; the keel bar of the upturned hull is the only handhold (as now).
- Tanker: the longest open walk; rails at the side only, so the middle of the deck has nothing to hold: the crossing is the risk.
- Rig: grating, many stairs; "a hand on the rail on every stair" is the offshore rule as commonly told (not sourced). A stair in a leaning, groaning rig is steeper or shallower by the lean.
- Town: verandah rails, gutters, roof edges, poles; in the current a hold is life (as now).
- Squall: one hand on, normal walking. Storm: both hands when still, move in the lull, nothing carried across open deck. Monster: the real rule is nobody on deck unless a life depends on it [2], which is exactly when the game sends them.
- Wet and cold: gloves and wet steel cut the grip [7]; the grip bar should drain faster in monster weather (mine).

## (f) Questions for the owner (recommended answer first)
1. Stairs: **hands drawn on the rails and a slower, safe default, with a fast two-hand slide that can kill (recommended)**, or leave stairs as plain floor?
2. Going down facing out with the trailing hand (US Navy way): **yes (recommended: it reads well from the game camera and is real)**, or facing the stair as land rules say?
3. Hang times of about 10 s on two hands and 2 s on one: **accept as working numbers (recommended; they are my estimate, no source exists)**, or keep today's grip drain?
4. Lifelines and clipping on for the tanker crossing: **leave out for now (recommended: a new system; the rail and the lull already tell the story)**, or add a deck lifeline to clip to?

## (g) Sources (all read as search summaries only)
1. US Naval Safety Command, shipboard ladder falls: https://navalsafetycommand.navy.mil/Portals/29/Documents/LL%2018-05%20Shipboard%20Ladder%20Falls.pdf
2. UK Code of Safe Working Practices for Merchant Seafarers 2024 (mirror): https://www.steamshipmutual.com/sites/default/files/medialibrary/files/1.%20COSWP%202024.pdf
3. Steamship Mutual, work in adverse weather: https://www.steamshipmutual.com/work-safety-adverse-weather
4. Offshore racing tether guidance: https://www.rorc.org/files/downloads/2019-racing/offshore-special-regulations-2019---tether-guidance-for-competitors.pdf
5. Guard rails: https://cdn.standards.iteh.ai/samples/11522/d91da70b8e9a4bbfbdb94118329f51db/ISO-5480-1979.pdf ; https://www.ecfr.gov/current/title-46/chapter-I/subchapter-E/part-42/subpart-42.15/section-42.15-75
6. Handrail size: https://stacks.cdc.gov/view/cdc/197408 ; https://pmc.ncbi.nlm.nih.gov/articles/PMC9089462
7. Gloves and grip: https://stacks.cdc.gov/view/cdc/193248/cdc_193248_DS1.pdf
8. Grip strength norms: https://pubmed.ncbi.nlm.nih.gov/3970660/
9. US rule for ship stairs, 1910.25: https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.25
10. Naval Safety Command, trailing hand technique: https://navalsafetycommand.navy.mil/Portals/29/LL%2019-06%20Trailing%20Hand%20Technique%20%28Afloat%29.pdf
11. US Navy news on the same: https://www.navy.mil/Press-Office/News-Stories/Article/2239719/naval-safety-center-recommends-trailing-hand-technique-to-mitigate-shipboard-la
12. OSHA shipyard ladders: https://www.osha.gov/etools/shipyard/general-requirements/ladders
13. Navy ladder mishap figures: https://navalsafetycommand.navy.mil/Portals/100/Documents/LL%2020-32%20Shipboard%20Ladder%20Mishaps.pdf ; (secondary) https://maritime-executive.com/article/ladder-falls-navy-boots-aren-t-the-problem
14. Stair speeds: https://pmc.ncbi.nlm.nih.gov/articles/PMC6323185
15. Ladder hand holds: https://stacks.cdc.gov/view/cdc/221410/cdc_221410_DS1.pdf
16. Overboard reports: https://iomshipregistry.com/media/2279/ca114-final-elbe-max-manoverboard-fatality.pdf ; https://assets.publishing.service.gov.uk/media/547c6f3e40f0b60241000021/Vidar.pdf
17. Overboard outcomes: https://www.cdc.gov/mmwr/volumes/67/wr/mm6716a2.htm ; (secondary) https://www.pbo.co.uk/?p=77954
18. Fall height and death: https://pmc.ncbi.nlm.nih.gov/articles/PMC8041581

Not found: where the saying comes from; any wording on timing a move with the roll; how long a person can hang; a measured wave force on a person; the UK code's own words on stairs; a written ban on sliding the rails.
