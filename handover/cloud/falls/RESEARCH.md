# Falls, limp bodies and drowning - research note

For the falls work (`cloud/falls`). The game's physics uses impact SPEED, so every height is converted with v = sqrt(2gh), g = 9.81, no drag.

How this was gathered: web search on 2 Jan 2027. Most source pages could not be opened from this machine (hosts blocked), so figures come from abstracts and search summaries of the cited pages. Anything without a source is marked "not sourced". No figure is invented.

## 1. Falls onto a hard surface

| Marker | Height | Impact speed | Source |
|---|---|---|---|
| "Fall from great height" in one study | over 3 m | 7.7 m/s | https://pmc.ncbi.nlm.nih.gov/articles/PMC9980355 |
| Current US field triage, all ages | over 10 ft (3.05 m) | 7.7 m/s | https://www.facs.org/media/1sgarjm5/trauma-algorithm-vfinal-revise-word-doc.docx |
| Survival odds drop sharply (OR 0.10 against 2-3 m) | 5 m and over | 9.9 m/s | https://pmc.ncbi.nlm.nih.gov/articles/PMC8324820 |
| CDC 2011 triage, adults (one storey = 10 ft) | over 20 ft (6.1 m) | 10.9 m/s | https://www.cdc.gov/mmwr/preview/mmwrhtml/rr6101a1.htm |
| Historical LD50 (half die) | 40 ft (12.1 m) | 15.5 m/s | https://link.springer.com/10.1007/s00068-017-0799-1 |
| Commonly cited LD50, four storeys | 48 ft (14.6 m) | 16.9 m/s | https://offgridweb.com/survival/falling-injuries-fatality-rates |
| Newer LD50 if a storey is 12 ft | 68 ft (20.7 m) | 20.2 m/s | https://link.springer.com/10.1007/s00068-017-0799-1 |
| LD90, seven storeys | 84 ft (25.6 m) | 22.4 m/s | https://offgridweb.com/survival/falling-injuries-fatality-rates |

- Near-certain death height: not sourced as a single figure. The best sourced marker is LD90 at 84 ft. Historical reports describe no survivors above 50 ft, which newer data contradicts (https://link.springer.com/10.1007/s00068-017-0799-1).
- Height alone does not decide it. Age, height, circumstances and the body part that touches first are independent predictors of death (Lapostolle 2005, https://gwern.net/doc/biology/2005-lapostolle.pdf).
- Injuries by height: chest and pelvis injuries get more severe with height (https://pmc.ncbi.nlm.nih.gov/articles/PMC8199183). Severe brain lesions rise with height. Axial loading endangers spine and pelvis (https://www.nature.com/nature-index/topics/l4/injury-patterns-and-mechanisms-in-falls-from-height).
- Posture: feet first is the most survivable. Against feet first, survival odds were 0.11 for landing on the side and 0.17 for landing on the back (small single-hospital study, https://pmc.ncbi.nlm.nih.gov/articles/PMC8324820). Feet-first landings break the heel bone, tibia and fibula (https://link.springer.com/article/10.1007/s12024-025-00939-3).
- Head-first mortality figure: not sourced.
- A roof that gives (corrugated iron) against steel or concrete: not sourced. Treat all as hard.
- Terminal velocity belly down is about 53-56 m/s (https://en.wikipedia.org/wiki/Terminal_velocity). About half of it is reached after 3 s. Game falls are far below this, so ignoring drag is fine.

## 2. Falls into water

| Marker | Height | Impact speed | Source |
|---|---|---|---|
| Feet-first dive, critical height for injury (model and experiment) | about 15 m | 17.2 m/s | https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9328685/ |
| Cliff divers, average height, 79% of injuries on water entry | 13 m | 16.0 m/s | https://pubmed.ncbi.nlm.nih.gov/28807431/ |
| Professional cliff divers, average height | 19 m | 19.3 m/s | https://pubmed.ncbi.nlm.nih.gov/28807431/ |
| FAA survival threshold, feet first (1965 report) | - | about 100 ft/s (30.5 m/s) | https://rosap.ntl.bts.gov/view/dot/20740 |
| FAA human tolerance limit (1968 report) | - | 116 ft/s (35.4 m/s) | https://www.faa.gov/data_research/research/med_humanfacs/oamtechreports/1960s/1968/196819 |
| Golden Gate Bridge, 98% lethal | 67 m (220 ft) | 106-112 ft/s recorded (32-34 m/s); 36.3 m/s with no drag | https://pubmed.ncbi.nlm.nih.gov/23261913/ and the FAA 1968 report |

- Posture is critical. Feet first was about five to seven times safer than other orientations (FAA 1965). Most fatal bridge jumpers landed sideways or flat (FAA 1968).
- Unconscious on entry means drowning. Of 169 fatal Golden Gate jumps, 17 had no fractures and 8 who seemed almost uninjured drowned (FAA 1968).
- Injuries from flat entries at 10-20 m: not sourced as a threshold. The dive study gives lower critical heights for head-first and hands-first entry than for feet first, but those values were not retrieved.
- "Survivable feet first at 20-28 m": only the 19 m professional average is sourced. 27 m competition diving is not sourced here.

## 3. How a limp body falls and comes to rest

- No protective reflexes. People who fell in a faint had more face and forehead injuries (38% against 22%) and far fewer arm injuries (33% against 78%) than people who fell awake (https://www.jstage.jst.go.jp/article/neurotraumatology/35/2/35_09/_article/-char/en).
- Intoxicated people falling on stairs had more head and neck injuries (42.9% against 30.5%) (https://pmc.ncbi.nlm.nih.gov/articles/PMC6027135).
- Tumbling, landing as oriented, limbs folding to joint limits, resting prone, supine or on the side with limbs splayed: not sourced. This follows from no muscle tone. Design assumption.
- Sliding on a roof: wet sheet metal and wet plywood lose a remarkably large amount of sliding friction, and dry clothing slides much more easily than footwear on both (Nagata, ASTM 2003, https://store.astm.org/stp10740s.html). The actual coefficients: not sourced (paper not open to us). The 0.2-0.4 figure is not sourced.
- Nearest sourced number: friction people actually used in a wet bathtub was 0.10-0.44, mean 0.235 (https://www.aafs.org/sites/default/files/media/documents/AAFS-2012-C45.pdf).
- Slide starts when tan(pitch) is greater than mu. That is plain physics. With mu = 0.25, a body slides on any roof steeper than 14 degrees.
- Unconscious body on a rolling deck: not sourced. Same physics: it slides to the low side once the deck angle passes atan(mu), and rolls if it lies along the axis of the roll.

## 4. How a conscious person falls

- Arms go out to break the fall. Falling on an outstretched hand with the wrist bent back is the usual cause of distal radius (wrist) fractures (https://www.ncbi.nlm.nih.gov/books/NBK536916/).
- Arms swing to fight rotation. In trips, arm movement helps most in the turning plane and buys room for a recovery step (https://www.biorxiv.org/content/10.1101/2021.08.03.454896v1). Windmilling in a long free fall: not sourced.
- People who jump land feet first more often and get more leg and pelvis fractures (https://www.nature.com/nature-index/topics/l4/injury-patterns-and-mechanisms-in-falls-from-height).
- Bent knees cut the landing force: 1.34 body weights knee-flexed against 1.81 straight-kneed in drop landings (https://pubmed.ncbi.nlm.nih.gov/30539115/).
- Parachute landing fall: land on the balls of the feet, then roll onto the side of the calf, thigh, buttock and back, to spread the impact over time and area (https://en.wikipedia.org/wiki/Parachute_landing_fall).

| | Conscious | Unconscious or dead |
|---|---|---|
| In the air | Arms out, legs seeking the ground | Limp, tumbles |
| First contact | Feet or hands | Whatever is lowest, often head or face |
| After contact | Knees bend, rolls | Folds and stays |
| Typical injuries | Heel, leg, spine, wrist | Head, face |

## 5. A body in water

- A passive drowning victim is motionless, face down, at the bottom or near the surface (Red Cross lifeguard manual, https://www.redcross.org/content/dam/redcross/training-services/no-index/LG_PM_digital.pdf).
- The usual float is face down, head low, arms and legs hanging forward (popular science source only, https://www.scienceabc.com/eyeopeners/why-do-corpses-float.html).
- A lifejacket is designed to turn an unconscious person face up. A buoyancy aid will not (https://www.rya.org.uk/blog/everything-you-need-to-know-about-lifejackets). It can fail: approved jackets have left seafarers face down in calm water (https://data.consilium.europa.eu/doc/document/ST-12009-2019-INIT/en/pdf).
- A drowned body sinks almost at once and refloats only when decomposition gas builds, days later (https://pmc.ncbi.nlm.nih.gov/articles/PMC6474513).
- Clothing air keeping a fresh body afloat, and rolling passively with waves: not sourced.

## 6. Drowning sequence

| Stage | Real time | What is seen and heard | Source |
|---|---|---|---|
| Cold shock | about 1 min | Gasping, cannot control breathing | https://csbc.ca/1-10-1-principle/ |
| Swim failure | about 10 min (2 to 30) | Arms and legs stop working | https://csbc.ca/1-10-1-principle/ and https://www.siriusmedx.com/en_CA/blog/instructor-s-blog-5/the-1-10-1-had-it-right-52 |
| Instinctive drowning response | 20-60 s at the surface | Upright, arms out to the sides pressing down, mouth at water level, head tilted back, no kick, no waving, no calling | https://en.wikipedia.org/wiki/Instinctive_drowning_response and https://www.army.mil/article/109852/drowning_doesnt_look_like_drowning |
| Breath-hold, then involuntary gasp | duration not sourced | Goes under. Water is breathed in. Laryngospasm may briefly block it. | https://pmc.ncbi.nlm.nih.gov/articles/PMC8928428 |
| Unconscious | within about 2 min | Limp | https://www.ncbi.nlm.nih.gov/books/NBK430833/ (or NBK554620; not checked which) |
| Cardiac arrest | about 5 min; brain injury at 4-6 min | Still | same reviews |

- Hypothermia takes about 1 hour to cause unconsciousness (1-10-1 rule).
- Sounds: drowning is quiet. The person cannot call out. Gasping or hyperventilating is in the Vittone list (not re-checked today). Coughing and gurgling: not sourced.

## What the game should use

Sourced rows use the tables above. "Design" means a choice for play, not a source.

| Case | Impact speed | Height | Basis |
|---|---|---|---|
| Hard - knocked down | 4.5 m/s | 1 m | Design |
| Hard - injured | 7.7 m/s | 3 m | Sourced (triage over 10 ft) |
| Hard - dead | 15.5 m/s | 12 m | Sourced (LD50 40 ft). Making it certain death is design. |
| Hard - limp, side, back or head first | dead at 10 m/s (5 m) | | Direction sourced (odds 0.1-0.2). The number is design. |
| Water - winded | 10 m/s | 5 m | Design |
| Water - injured | 17 m/s | 15 m | Sourced (feet-first critical height) |
| Water - dead | 30 m/s | 46 m | Sourced (FAA 100 ft/s) |
| Water - flat or limp entry knocks out, then drowns | 17 m/s | 15 m | Mechanism sourced. The number is design. |

| Drowning stage | Real | Game (design) |
|---|---|---|
| Surface struggle, silent | 20-60 s | 8 s |
| Under, breath-hold and gasp | up to about 2 min | 6 s |
| Unconscious, limp, face down | by about 2 min | from 14 s |
| Dead | about 5 min | at 30 s |
| Cold shock gasping on entry | about 1 min | 3 s |
