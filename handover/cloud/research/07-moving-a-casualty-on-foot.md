# Technique card 7: moving a casualty on foot (lead by the arm, two-handed assist, drags, fireman's carry, and which is used when)

**Sources read as search summaries only; pages could not be opened.**
**The three facts I am least sure of:** (1) the limb order of the fireman's carry lift: from general knowledge, found in no summary; (2) the hold for leading by the arm and all speeds marked (mine): no source; (3) "the living first" for the dead: inferred from one surf lifesaving rule, not found in any helicopter rescue manual.

Status: CARD ONLY, research session, no game code. 2 Jan 2027.
**How the facts were read:** this session could open NO web page. Every sourced line was read from a SEARCH SUMMARY of the linked page. (mine) = my reasoning or sum. The steps of the fireman's carry and the arm hold for leading were NOT found in any summary: those two are written from general knowledge and marked. A page check is owed.

## Today in the game (read in the code)
- A hand button takes a casualty on a deck (`heldOnDeck`): they walk led by the hand at 2 m/s (`WALK.lead`), two at once at 1.6. Somebody hurt is dragged: 1.2 m/s by one rescuer, 2.8 with help. js/storm/basket.js draws the drag: from behind the head, a hand under each armpit, rescuer hinged at the hips, casualty's hips and heels trailing, then the shoulders lifted over the basket's side (0.7 s).
- The dead lie where they fell (`corpse`) or sink slowly.

## (a) How it is really done, and when
**The rule for choosing** [1]: danger here and now = emergency move (go, spine second); casualty failing = urgent move; safe and stable = package them properly first. Drags pull along the length of the body, never sideways [2].
| Casualty | Move | Hands, feet, weight | Real speed |
|---|---|---|---|
| Walking, frightened | Lead by the arm (not sourced; mine) | Rescuer half a pace behind and beside, on the side of the drop; inside hand cups the elbow or holds the upper arm; outside hand free for the rail. No weight carried: the hand steers and catches | a walk, about 1.3 m/s [3] |
| Conscious, leg hurt or weak | Human crutch | Stand on the hurt side; their arm over your neck, your far hand holds that wrist; your near arm round their back gripping clothes at the hip [4][5]. Step with their bad leg. Your shoulder and the wrist hold take part of their weight | 0.5 to 0.8 m/s (mine) |
| Same, two rescuers | Two-person assist or seat carry | One each side, an arm over each neck, free arms round the waist [6]; or seated on linked arms (must be able to hold on) [7] | about 0.8 m/s (mine) |
| Unconscious or cannot stand, one rescuer | Collar (clothes) drag | Crouch behind the head; both hands grip the collar and shoulders of the jacket; the head is cradled between the forearms; lift with the legs, walk BACKWARDS [2][8] | 0.7 m/s: 30 m in 41.7 s with an 85 kg dummy [9] |
| Same, bare skin or loose clothes, or over a sill or steps | Under-arm drag (Rautek) | Sit them up; from behind both arms under the armpits; both hands on ONE of their forearms folded across their chest, thumbs on top with the fingers, not wrapped [10][8]. Their back is on your chest, their head on your shoulder. Heels trail | the same; works up steps [10] |
| Unconscious, two rescuers | Fore-and-aft carry | One holds as for the Rautek, the other takes the legs; feet first; the safest two-person carry on stairs [11] | 0.4 m/s for a carried stretcher as a guide [3] |
| Unconscious, a ladder or a climb | Fireman's carry | Across both shoulders, one of the rescuer's arms through the legs holding the casualty's wrist, the other hand free [12]. The lift from the ground (mine, from the military method, not seen in a source): raise them to standing from behind, step round, duck under their raised arm, shoulder into the belly, arm between the legs, stand with the legs | a slow walk (mine) |
| Dead | Last, and only if it costs no risk | Surf lifesaving rule: treat as alive until plainly dead; risk nobody and nothing for a body [13] | |
Never by the wrists (they pull out of joint) and not by the ankles (the head bounces) [14][12]. Down steps: head first, rescuer backwards, the head held clear of the treads [15]. The fireman's carry is out of favour ashore (smoke rises, hard on a spine) but still right for a ladder [12][14].
Loads: sliding a person on cloth takes a pull of about 70 to 75 % of their weight [16]; for 80 kg on a deck I make it 350 to 590 N (mine). In an under-arm drag the rescuer carries a third to a half of the weight, bent over (mine).

## (b) What goes wrong
- The rescuer's back: manual handling is 62 % of paramedic injuries [17]. The drag that just stops: one fit instructor in seven could not finish 30 m [9].
- A floppy head: face up in rain or shallow water and unsupported, an unconscious person chokes or drowns; that is why both real drags hold the head (forearms, or the rescuer's shoulder) (mine from [18]).
- A hurt spine moved by a Rautek or a fireman's carry: worse [10][12]. When a sea or the flood is coming, it is moved anyway [1].
- Walking backwards on a deck: the rescuer cannot see the cleat, the sill, the edge (mine).
- A wet wrist slipping out of the hand; a collar riding up over the face (mine).
- No hand left for the ship: both are on the casualty when the sea arrives (card 5).

## (c) The game version
| Move | What is seen | Target |
|---|---|---|
| Take the arm | Hand to their elbow, they turn to go with the rescuer; rescuer between them and the edge | 0.3 s, then 2 m/s as now (real 1.3; kept) |
| Human crutch | Duck under their arm, hand takes the wrist, other arm round the back to the hip; they lean; a three-legged step | 0.7 s to set, 1.2 m/s |
| Collar drag | Crouch behind the head, two fistfuls of collar, forearms either side of the head, stand part way, walk backwards; their heels and seat trail | 0.6 s to set, 1.2 m/s as now |
| Under-arm drag | Sit them up (0.4 s), arms under the armpits, both hands on their forearm, lean back, walk backwards; only the heels trail | 0.9 s to set, 1.2 m/s |
| Second rescuer takes the legs | Fore-and-aft carry, feet first | 0.5 s to join, 2.0 m/s (2.8 today: real is nearer 1; see question 3) |
| Fireman's carry | Up to standing, duck under, stand with them across the shoulders, one hand free | 2.0 s to lift, 1.0 m/s, and it can climb |
| Set down | Reverse, always to the seat first, then the back, head last and held | 0.5 s |
- Which the game picks on the hand button: walking casualty = the arm; hurt but conscious = the crutch; unconscious in a jacket or coat = collar drag; unconscious in a shirt, or at a sill, a step or the basket's side = under-arm drag (today's basket.js drag). A second player or AI who takes hold makes it the fore-and-aft carry. Both hand buttons held on an unconscious casualty at a ladder or pipe = fireman's carry.
- Cost: every drag and carry drains the rescuer's grip bar; at zero the casualty is put down (dropped, on a slope). The fireman's carry drains fastest.
- AI crew unprompted: walks on the drop side; drags along the ship, not across the roll; stops and crouches over the casualty for a sea; a second AI always takes the legs; leaves the dead until the living are off, and says so on the radio in its own dry way.
- Dead: can be taken like the unconscious (same moves, fully limp, head unsupported by choice of nobody). Counts for nothing on the clock; costs the time.

## (d) Must never be seen
- A casualty sliding along behind a hand with their body level and nothing trailing; or "dragged" while their feet walk.
- The rescuer walking forwards in a drag, upright, arms straight behind.
- Hands on wrists or ankles for a drag. A head left to bump along the deck or loll back in the Rautek.
- The casualty's arm through the rescuer's neck in the crutch; the carried body through the rescuer's head in the fireman's carry.
- A limp body that keeps its shape: arms and head hang, always down.

## (e) By surface and weather
- Wet steel deck: the pull is easier and the rescuer's boots slip too (card 4); pull in the lull, uphill only as the deck levels (mine).
- Ship stairs: down = head first, rescuer backwards [15]; up = Rautek one step at a time [10], or the fireman's carry.
- Wet iron roof: drag along the ridge or the screw lines, never down the fall; the rescuer is on the eave side (mine).
- Flood water knee to waist deep: float them on their back and tow by the collar (card 1) instead of dragging (mine).
- Storm and monster: short moves between holds; nothing crosses open deck in the carry that needs two rescuers' four hands unless a lull allows it.

## (f) Questions for the owner (recommended answer first)
1. Add the human crutch for hurt but conscious casualties (today they are dragged): **yes (recommended: it shows the most limb work for the least time)**?
2. Fireman's carry, only at ladders and climbs, both hand buttons: **yes (recommended: it is where real services still use it)**, or leave it out (it is out of favour ashore)?
3. Two rescuers carrying at 2.8 m/s is nearly three times real: **bring it to 2.0 (recommended: still the fastest way, and it fits the 15 to 20 minute mission)**, or keep 2.8?
4. The dead: **can be moved, count for nothing, AI leaves them till last (recommended)**, or cannot be picked up at all?

## (g) Sources (all read as search summaries only)
1. EMT lifting and moving lesson (secondary): https://www.varsitytutors.com/practice/subjects/nremt-emt-level/lessons/lifting-moving-and-extrication-techniques
2. Occupant drags, Fire Fighting in Canada: https://www.firefightingincanada.com/back-to-basics-occupant-drags/
3. Hospital evacuation speeds: https://media.thunderheadeng.net/femtc/2016_d2-05-alonso-paper.pdf
4. One-rescuer carries (secondary): https://www.cert-la.com/?p=4844
5. Carrying and dragging (secondary, magazine): https://www.offgridweb.com/preparation/carrying-dragging-techniques-lets-get-carried-away/
6. Drags and carries slides: https://indico.un.org/event/1002393/attachments/4395/12433/02%20drags%20and%20carries.pdf
7. Two-person seat carry (secondary): https://www.sharecare.com/health/first-aid-risks/using-two-person-seat-carry
8. EMT module, lifting and moving: https://www.montgomerycountymd.gov/mcfrs-psta/Resources/Files/EMTMod1/ch03_Lifting_and_moving.pdf
9. Eglin and Tipton 2005, dummy drag after fire training: https://link.springer.com/article/10.1007/s00421-005-0015-6
10. Rautek grip (secondary): https://en.wikipedia.org/wiki/Franz_Rautek ; on board (secondary): https://www.yacht.de/en/sailing-knowledge/manoeuvre/medicine-is-the-rautek-handle-useful-on-board/
11. Patient evacuation, two-person carry: https://www.safety.rochester.edu/fire/PatientEvac.pdf
12. Fireman's carry (secondary): https://en.wikipedia.org/wiki/Fireman%27s_carry
13. Surf Life Saving NSW, body recovery: https://www.manula.com/manuals/slsnsw/pssops/jul.2023/en/topic/pss-8-9-body-recovery
14. Fire Engineering, carries and drags: https://www.fireengineering.com/firefighter-training/residential-search-and-rescue-carries-and-drags/
15. Rescue manual module (stairs): https://files.eric.ed.gov/fulltext/ED330876.pdf
16. Pull needed to slide a patient: https://www.researchgate.net/publication/7215877_Friction-Reducing_Devices_for_Lateral_Patient_Transfers_A_Biomechanical_Evaluation
17. Paramedic injuries: https://www.monash.edu/medicine/news/latest/2023-articles/study-into-workplace-injuries-faced-by-our-paramedics
18. Recovery position and the airway: https://www.nhs.uk/conditions/first-aid/recovery-position/

Not found: a written hold for leading by the arm; the limb order of the fireman's carry lift; the pull needed to drag a clothed body on a wet deck; any helicopter rescue manual's wording on the dead.
