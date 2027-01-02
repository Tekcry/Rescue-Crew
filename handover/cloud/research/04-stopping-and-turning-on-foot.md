# Technique card 4: stopping and turning on foot (stop from a jog, turn, sidestep, back up, the wide low stance on a moving deck)

**Sources read as search summaries only; pages could not be opened.**
**The three facts I am least sure of:** (1) steps, distance and time to stop from a jog on each surface: my own sums, nobody has measured it; (2) grip of boots on wet painted steel (0.4) and wet roofing sheet (0.2): my working values, no published number found; (3) the tipping angles for each stance: my rigid-block sums, real people step sooner.

Status: CARD ONLY, research session, no game code. 2 Jan 2027.
**How the facts were read:** this session could open NO web page. Every sourced line was read from a SEARCH SUMMARY of the linked page. (mine) = my reasoning or sum; there are many here, because nobody has measured a person in boots stopping on wet steel. A page check is owed.

## Today in the game (read in the code)
- `WALK` in js/storm/sim.js: 3 m/s with fins on, 3.5 fins off, 2 leading somebody, 2.2 clipped to the hook. `poseStand` draws a planted stance or a run with high knees; `Sim.walk` and `legs` place the feet to keep up. Stopping and turning are as quick as the stick.
- `sw.brace` halves the speed; fins come off after 3 s on something solid and dry (`finState`).

## (a) How a person really does it
**Stopping from a jog (3 m/s).** No study measures it. What is measured: a walk stops inside 2 steps; a flat-out run takes about 5.6 steps and 2.5 m [1]. A planned stop starts braking BEFORE the last step and ends with both feet down; a surprise stop bends the knee and hip more to hold the body back [2][3]. The leg brakes from the far end in: ankle, knee, hip [3]. The trunk works too: head and pelvis tilt back against it [4].
The sequence (mine, assembled from those): 1) steps shorten; 2) each braking foot lands AHEAD of the hips, heel first, knee giving, hips sinking, arms out low; 3) the last step brings the other foot level: two feet down, weight settles back over the middle.
**How far** (my sums: d = v²/(2 mu g), t = v/(mu g), from 3 m/s; these are the best the surface allows, a person needs more):
| Surface | Grip (mu) | Shortest stop | Card's target |
|---|---|---|---|
| Non-skid deck paint, wet (spec minimum 0.8 to 0.9 [5]) | 0.8 | 0.57 m, 0.38 s | 2 steps, 1.0 m, 0.6 s |
| Plain wet painted steel, chequer plate | 0.4 (mine) | 1.15 m, 0.76 s | 3 steps, 1.6 m, 1.0 s |
| Wet smooth roofing sheet; oily steel | 0.2 (mine; see card 6) | 2.29 m, 1.53 s | cannot stop short: 4 steps, 3 m, 1.8 s, or a slip |
Walking needs a grip of only 0.17 to 0.19 [6]; turning needs 0.38 to 0.54 by speed [7]; walking down a 20 degree slope 0.45 [8]. Sheet metal is the most slippery roofing when wet [9].
**Turning.** Two ways: the step turn (plant the OUTSIDE foot, step away from it: wider base, easier) and the spin turn (pivot on the INSIDE foot: narrower, more twist, the risky one on a slick floor) [10]. The body leans into the turn, more with speed and tightness [11]. A half turn on the spot: 2.5 steps in 1.5 s [12]. A jogging turn of 2 m radius leans 25 degrees and needs grip 0.46; on wet steel (0.3) the tightest jogging turn is 3.1 m, so a sharp turn means dropping to a walk first (my sums, tan(lean) = v²/(r g)).
**Backing up.** Slower than forward, shorter steps, like walking run backwards (toe down first, heel last) [13]; 0.7 to 1.0 m/s (mine). **Sidestep:** lead foot out a shoulder width, trailing foot closes to hip width, feet never cross, 0.5 to 0.8 m/s (mine, no source found).
**In fins.** Do not walk a deck in fins; if it must be done, shuffle BACKWARDS so the blades trail [14].
**The wide low stance.** Crews stand wider at sea than ashore, and wider as the sea gets up [15]. Navy research counts every moment a person must step, grab or stop work to stay up, and models the person as a block that either slides or tips [16]. My block sum: feet together tips at 0.10 g sideways (a 6 degree deck); feet 0.8 m apart and knees bent, 0.44 g (24 degrees). Fore and aft the base is only a boot long, so people stand with the feet apart ALONG the way the deck moves.

## (b) What goes wrong
- The heel slip: at heel strike the heel skates forward, within 50 ms, with 60 % of the weight already on it [17]. Past 10 cm of slide or 0.5 m/s it is no longer recoverable [17]. The feet shoot ahead and the person sits down hard on the tailbone or back, or does the splits [17]. A hard heel-first stop on wet steel IS this slip (mine).
- The trip: the swinging foot catches a sill, a cleat, a pipe, a hose; the body pitches forward on to hands and knees [18].
- On a rolling deck: stopping while running "downhill" on a 10 degree roll with grip 0.3 takes 3.8 m; "uphill" 1.0 m (my sum). Crews stop on the up-roll.
- Slips, trips and falls are the first cause of injury on ships (29 to 44 % of claims) [19] and offshore (26 to 37 %) [20].
- In the game these end at a rail, through a gap in one, off an edge, or under a sea that arrives while the person is down.

## (c) The game version
| Move | What is seen | Target |
|---|---|---|
| Stop from a jog, good grip | Step 1 lands ahead, heel first, knee gives, arms drop out and low; step 2 comes level; hips settle back | 2 steps, 1.0 m, 0.6 s |
| Stop, wet plain steel | Three shortening steps, a visible skid of 10 to 20 cm under each heel, arms wider | 3 steps, 1.6 m, 1.0 s |
| Stop, wet roof or oil | Feet cannot hold: either four small steps over 3 m, or the heel goes (card 6) | 1.8 s, or a fall |
| Turn at a jog | Outside foot plants, body leans in, a curve of at least 2 m (3 m on wet steel) | 0.6 s for a quarter turn |
| Sharp turn | Brake one step, plant the outside foot, push off at half speed | 2 steps, 0.7 s |
| About turn, stood still | Three small steps on the spot | 0.8 s (real 1.5 s [12], shortened) |
| Sidestep | Step out, close, never crossed | 0.7 m/s |
| Back up | Short steps, toe first, head turned over the shoulder | 0.9 m/s |
| Braced stance | Feet 0.8 m apart along the roll, knees bent, hips low, arms a little out | 0.3 s to drop into, 0.3 s out |
| In fins on a deck | High-kneed backward shuffle | 1 m/s, and the 3 s before they come off as now |
- Player: the left stick only. Letting go of the stick is the stop: the body takes the steps the surface demands, and the player cannot shorten them. A full stick reversal at a jog is a stop and then a start, not a flip. Sidestep and backing happen when the stick points across or behind while a hand is on a hold or a casualty (the body keeps facing its work).
- The braced stance: automatic when standing still on a deck that rolls more than 6 degrees, or when a sea is coming (as `brace` now). It halves walking speed, as now.
- No warning on slick steel. A player who runs at the rail of a wet tanker and lets go late goes into or over it.
- AI crew unprompted: walks, not jogs, on wet plain steel and roofs; brakes early; stops on the up-roll; turns by the step turn; takes the stance when still.

## (d) Must never be seen
- A body that stops dead with the feet together, or slides to a halt with the legs still.
- A turn on the spot at a jog with no lean and no planted foot; the body spinning over gliding feet.
- Feet crossing in a sidestep; a backward run.
- The trunk leaning forward during the stop: it comes back.
- Boots sunk in the deck or floating over it while braking; a skid drawn with the foot off the surface.
- Fins walked forward at a jog.

## (e) By surface and weather
- Trawler's upturned hull: wet round steel: the worst row of the table, plus its own slope.
- Tanker main deck: plain wet steel, oil near leaks: middle and worst rows; seas on deck (card 6).
- Rig walkways and helideck: non-skid and grating: best row; stairs are card 5.
- Town roofs: wet sheet iron on a pitch: no jogging at all; walk or crawl (card 6). Flood water to the knee stops a person by drag but hides kerbs and drains: trips, not slips (mine).
- Squall: as the table. Storm and monster: the roll and the wind add; stops lengthen "downhill"; the stance is held most of the time.

## (f) Questions for the owner (recommended answer first)
1. Three grip classes for surfaces (non-skid 2 steps / plain wet steel 3 steps / slick 4 steps or a slip): **yes (recommended; it is what makes the tanker and the roof feel different underfoot)**, or one stop for all?
2. May a late stop on slick steel put a player over the side with no warning: **yes (recommended, it fits "mistakes can kill")**, or always hold them at the rail?
3. The about turn at 0.8 s against the real 1.5 s: **0.8 s (recommended: shortest that still shows three planted steps)**?
4. Fins on a deck: **backward shuffle for the 3 s before they come off (recommended, real and funny)**, or keep the forward run?

## (g) Sources (all read as search summaries only)
1. Run-and-stop test: https://pmc.ncbi.nlm.nih.gov/articles/PMC4570872
2. Planned and unplanned stopping: https://www.mdpi.com/2076-3417/13/12/7323/html
3. Braking strategy, 2025: https://link.springer.com/10.1186/s12877-025-06562-9
4. Upper body in braking: https://core.ac.uk/download/161882326.pdf
5. Australian ship deck non-slip paint specification AP-S0072: https://vs.csiro.au/apas/wp-content/uploads/sites/2/2021/09/AP-S0072.pdf
6. Friction needed for walking: https://pmc.ncbi.nlm.nih.gov/articles/PMC3310324/table/T1
7. Friction needed for turning: https://stacks.cdc.gov/view/cdc/200701
8. Walking on roof slopes, review: https://pmc.ncbi.nlm.nih.gov/articles/PMC8455163
9. Roofing slip study (ASTM): https://store.astm.org/stp10740s.html
10. Step and spin turns: https://pubmed.ncbi.nlm.nih.gov/16129503/ ; https://pmc.ncbi.nlm.nih.gov/articles/PMC4274227
11. Lean in turning: https://stacks.cdc.gov/view/cdc/30209/cdc_30209_DS1.pdf
12. Half turn, 2.5 steps in 1.5 s (the exact paper was not isolated in the results): https://pmc.ncbi.nlm.nih.gov/articles/PMC10959554
13. Backward walking: https://pmc.ncbi.nlm.nih.gov/articles/PMC6771009
14. PADI on fins on deck: https://blog.padi.com/one-small-step-choosing-correct-entry-method/
15. Stance at sea: https://experts.umn.edu/en/publications/stance-width-and-angle-at-sea-effects-of-sea-state-and-body-orien/
16. Motion-induced interruptions: https://avestia.com/CDSR2014_Proceedings/papers/62.pdf
17. Slip severity: https://stacks.cdc.gov/view/cdc/187056/cdc_187056_DS1.pdf ; https://stacks.cdc.gov/view/cdc/191061/cdc_191061_DS1.pdf ; https://stacks.cdc.gov/view/cdc/190335/cdc_190335_DS1.pdf
18. Trip recovery: https://lab.prd.vanderbilt.edu/zelik/wp-content/uploads/sites/158/2016/03/Eveld_Maura1.pdf
19. Ship injury claims (secondary): https://splash247.com/gard-report-finds-routine-work-behind-most-seafarer-injuries/ ; https://www.marinelog.com/news/swedish-club-analysis-gives-new-insights-into-pi-claims/
20. Offshore injuries: https://oeuk.org.uk/wp-content/uploads/2021/12/OGUK-Health-and-Safety-Report-2021.pdf

Not found: any measured stop from a jog; a grip figure for boots on wet painted steel or wet roofing sheet; the navy tipping coefficients; step counts for a quarter turn; a speed for walking backwards.
