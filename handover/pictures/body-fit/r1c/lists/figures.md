# Figures (copied from logs; build against main)

Sources: `...\467709599058\scratchpad\logs\aud-{build,main}-<scene>.log`, `fit-all.log`, `floatair-*.txt`, `kit-tip\table.txt`, `kit-main\table.txt`.

Log shape notes: each frame line shows at most 3 pairs; "every step" line shows at most 12 pairs; the "deepest" list never holds more than 6 entries, so a count of 6 means the list looks truncated (true count not in log). Limit ("allowed") is 2 cm on every deepest entry.

## 1. Per scene

| scene | side | deepest-list pairs >2 cm | three deepest (cm, frame) | joints (what: most / limit unit, at s) | planted (what: slide cm / mean cm / spans) | jump cm (where) |
|---|---|---|---|---|---|---|
| bench | build | 6 (list looks truncated: capped at 6) | Casualty: head in helicopter winch operator seat and cabin fittings 14.3 (f03); Casualty: left thigh in Casualty: left hand 5.2 (f04); Casualty: torso in Casualty: right hand 4.3 (f04) | none ([]) | none ([]) | 0.1 (right foot at 0.02 s) |
| bench | main | 6 (list looks truncated: capped at 6) | Casualty: head in helicopter winch operator seat and cabin fittings 25.6 (f04); Casualty: left thigh in Casualty: left hand 16.4 (f01); Casualty: right thigh in Casualty: right hand 15.5 (f01) | none ([]) | none ([]) | 0.1 (left foot at 0.02 s) |
| bench-head | build | 6 (list looks truncated: capped at 6) | Casualty: head in helicopter winch operator seat and cabin fittings 13.3 (f02); Casualty: left thigh in Casualty: left hand 4.6 (f02); Casualty: torso in Casualty: left hand 3.4 (f02) | none ([]) | none ([]) | 0.1 (right foot at 0.03 s) |
| bench-head | main | 6 (list looks truncated: capped at 6) | Casualty: head in helicopter winch operator seat and cabin fittings 24.2 (f02); Casualty: left thigh in Casualty: left hand 16.3 (f01); Casualty: right thigh in Casualty: right hand 15.4 (f01) | none ([]) | none ([]) | 0.1 (right foot at 0.05 s) |
| bench-side | build | 6 (list looks truncated: capped at 6) | Casualty: head in helicopter winch operator seat and cabin fittings 13.2 (f02); Casualty: left thigh in Casualty: left hand 4.7 (f02); Casualty: torso in Casualty: left hand 3.4 (f02) | none ([]) | none ([]) | 0.1 (left foot at 0.05 s) |
| bench-side | main | 6 (list looks truncated: capped at 6) | Casualty: head in helicopter winch operator seat and cabin fittings 23.5 (f02); Casualty: left thigh in Casualty: left hand 16.4 (f01); Casualty: right thigh in Casualty: right hand 15.5 (f01) | none ([]) | none ([]) | 0.1 (left foot at 0.02 s) |
| cabin-door | build | 6 (list looks truncated: capped at 6) | Bench seat 2 (cook): torso in Bench seat 2 (cook): left forearm 7.2 (f01); Bench seat 3 (deckhand): torso in Bench seat 3 (deckhand): left forearm 7.2 (f01); Bench seat 2 (cook): right upper arm in Bench seat 3 (deckhand): left upper arm 7.1 (f01) | none ([]) | none ([]) | 0 (right hip at 0.17 s) |
| cabin-door | main | 6 (list looks truncated: capped at 6) | Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 (f01); Bench seat 2 (cook): right thigh in Bench seat 3 (deckhand): left thigh 19.3 (f01); Bench seat 3 (deckhand): right thigh in Bench seat 4 (engineer): left thigh 19.3 (f01) | none ([]) | none ([]) | 0 (right foot at 0.18 s) |
| cabin-fins | build | 6 (list looks truncated: capped at 6) | Bench seat 4 (engineer): head in helicopter winch operator seat and cabin fittings 7.6 (f02); Bench seat 2 (cook): torso in Bench seat 2 (cook): left forearm 7.2 (f01); Bench seat 3 (deckhand): torso in Bench seat 3 (deckhand): left forearm 7.2 (f01) | none ([]) | none ([]) | 0 (right shoulder at 0.08 s) |
| cabin-fins | main | 6 (list looks truncated: capped at 6) | Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 (f01); Bench seat 2 (cook): right thigh in Bench seat 3 (deckhand): left thigh 19.3 (f01); Bench seat 3 (deckhand): right thigh in Bench seat 4 (engineer): left thigh 19.3 (f01) | none ([]) | none ([]) | 0 (right knee at 0.28 s) |
| cabin-floor | build | 6 (list looks truncated: capped at 6) | Bench seat 2 (cook): torso in Bench seat 2 (cook): left forearm 7.2 (f01); Bench seat 3 (deckhand): torso in Bench seat 3 (deckhand): left forearm 7.2 (f01); Bench seat 2 (cook): right upper arm in Bench seat 3 (deckhand): left upper arm 7.1 (f01) | none ([]) | none ([]) | 0 (right foot at 0.10 s) |
| cabin-floor | main | 6 (list looks truncated: capped at 6) | Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 (f01); Bench seat 2 (cook): right thigh in Bench seat 3 (deckhand): left thigh 19.3 (f01); Bench seat 3 (deckhand): right thigh in Bench seat 4 (engineer): left thigh 19.3 (f01) | none ([]) | none ([]) | 0 (head at 0.25 s) |
| cabin-heads | build | 6 (list looks truncated: capped at 6) | Bench seat 4 (engineer): head in helicopter winch operator seat and cabin fittings 8.3 (f02); Bench seat 2 (cook): torso in Bench seat 2 (cook): left forearm 7.2 (f01); Bench seat 3 (deckhand): torso in Bench seat 3 (deckhand): left forearm 7.2 (f01) | none ([]) | none ([]) | 0 (right foot at 0.33 s) |
| cabin-heads | main | 6 (list looks truncated: capped at 6) | Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 (f01); Bench seat 2 (cook): right thigh in Bench seat 3 (deckhand): left thigh 19.3 (f01); Bench seat 3 (deckhand): right thigh in Bench seat 4 (engineer): left thigh 19.3 (f01) | none ([]) | none ([]) | 0 (left hand at 0.20 s) |
| casualty-water | build | 3 | Casualty: head in Casualty: right hand 10.4 (f04); Casualty: head in Casualty: right forearm 6.6 (f01); Casualty: left upper arm in Casualty: left hand 3.7 (f12) | none ([]) | none ([]) | 4.8 (right hand at 2.25 s) |
| casualty-water | main | 6 (list looks truncated: capped at 6) | Casualty: head in Casualty: right hand 13.1 (f01); Casualty: head in Casualty: right forearm 12 (f01); Casualty: head in Casualty: right upper arm 5.1 (f03) | none ([]) | none ([]) | 4.7 (right hand at 2.03 s) |
| deck-roll | build | 6 (list looks truncated: capped at 6) | Rescuer: right thigh in Rescuer: right hand 10.8 (f01); Rescuer: torso in Rescuer: left hand 9.4 (f05); Rescuer: left shin in Rescuer: right foot 9 (f04) | knee bent the wrong way: 20 / 10 deg at 2.35 s; thigh behind the body: 67 / 30 deg at 5.82 s; thigh folded up to the chest: 126 / 125 deg at 3.02 s | left foot on the deck: 10.9 / 6.8 / 8; right foot on the deck: 21.9 / 6 / 9 | 23.2 (right foot at 4.72 s) |
| deck-roll | main | 6 (list looks truncated: capped at 6) | Rescuer: right foot in deck and fittings 21.5 (f06); Rescuer: left foot in deck and fittings 17.4 (f12); Rescuer: torso in Rescuer: right forearm 11 (f03) | knee bent the wrong way: 96 / 10 deg at 3.87 s; thigh behind the body: 73 / 30 deg at 5.77 s; thigh folded up to the chest: 131 / 125 deg at 2.58 s; upper arm behind the body: 66 / 60 deg at 3.88 s | left foot on the deck: 7.4 / 4.9 / 7; right foot on the deck: 11.1 / 4.7 / 10 | 20 (left foot at 3.97 s) |
| deck-run | build | 6 (list looks truncated: capped at 6) | Rescuer: torso in Rescuer: left hand 10.8 (f05); Rescuer: left thigh in Rescuer: left hand 10.6 (f05); Rescuer: left foot in Rescuer: right foot 10.6 (f09) | knee bent the wrong way: 18 / 10 deg at 2.37 s; thigh behind the body: 64 / 30 deg at 5.75 s; thigh folded up to the chest: 134 / 125 deg at 4.75 s; upper arm behind the body: 65 / 60 deg at 4.75 s | left foot on the deck: 9 / 5.6 / 8; right foot on the deck: 5.4 / 4 / 8 | 22.2 (left foot at 2.10 s) |
| deck-run | main | 6 (list looks truncated: capped at 6) | Rescuer: left foot in deck and fittings 21.6 (f07); Rescuer: right foot in deck and fittings 13.6 (f04); Rescuer: torso in Rescuer: left hand 11.1 (f07) | knee bent the wrong way: 16 / 10 deg at 2.25 s; thigh behind the body: 70 / 30 deg at 3.82 s; thigh folded up to the chest: 126 / 125 deg at 4.9 s | left foot on the deck: 8.7 / 4.8 / 10; right foot on the deck: 6.2 / 4.2 / 7 | 27.2 (left foot at 2.15 s) |
| door-sit | build | 0 | none (list empty) | none ([]) | left hand on the hook: 0 / 0 / 1 | 0 (right foot at 1.57 s) |
| door-sit | main | 0 | none (list empty) | none ([]) | left hand on the hook: 0 / 0 / 1 | 0 (right hand at 0.38 s) |
| knock | build | 6 (list looks truncated: capped at 6) | Rescuer: torso in Rescuer: right foot 20.8 (f08); Rescuer: right shin in Rescuer: left foot 18.7 (f09); Rescuer: left shin in Rescuer: right foot 18.2 (f09) | thigh behind the body: 43 / 30 deg at 1.4 s; thigh out to the side: 58 / 50 deg at 1.4 s | none ([]) | 26.2 (left knee at 0.02 s) |
| knock | main | 6 (list looks truncated: capped at 6) | Rescuer: left foot in deck and fittings 27 (f07); Rescuer: right foot in deck and fittings 22.1 (f07); Rescuer: left thigh in deck and fittings 21.1 (f07) | knee bent the wrong way: 71 / 10 deg at 1.35 s; thigh out to the side: 86 / 50 deg at 1.33 s; thigh folded up to the chest: 161 / 125 deg at 1.35 s | none ([]) | 29.7 (left knee at 0.02 s) |
| pilot-seat | build | 0 | none (list empty) | none ([]) | none ([]) | 0.5 (right hand at 0.88 s) |
| pilot-seat | main | 0 | none (list empty) | none ([]) | none ([]) | 0.4 (right hand at 0.88 s) |
| skid-out | build | 0 | none (list empty) | none ([]) | left foot on the skid step: 0 / 0 / 1; right foot on the skid step: 0 / 0 / 1; right hand on the door sill: 0 / 0 / 1; left hand on the hook: 1.8 / 1.8 / 1 | 4.5 (right hand at 0.40 s) |
| skid-out | main | 0 | none (list empty) | none ([]) | left foot on the skid step: 0 / 0 / 1; right foot on the skid step: 0 / 0 / 1; right hand on the door sill: 0 / 0 / 1; left hand on the hook: 1.8 / 1.8 / 1 | 4.5 (right hand at 0.40 s) |
| swim | build | 6 (list looks truncated: capped at 6) | Rescuer: head in Rescuer: left hand 9.6 (f04); Rescuer: torso in Rescuer: right hand 9.1 (f04); Rescuer: head in Rescuer: left forearm 8 (f04) | upper arm behind the body: 115 / 60 deg at 5.47 s | none ([]) | 5.8 (left hand at 0.70 s) |
| swim | main | 6 (list looks truncated: capped at 6) | Rescuer: head in Rescuer: right hand 13.9 (f09); Rescuer: head in Rescuer: right forearm 10.2 (f09); Rescuer: torso in Rescuer: left hand 10.2 (f09) | upper arm behind the body: 116 / 60 deg at 1.65 s | none ([]) | 6.1 (left hand at 0.62 s) |
| three-up | build | 3 | Rescuer 1: left upper arm in Rescuer 2: right upper arm 4.3 (f03); Rescuer 1: right upper arm in Rescuer 3: left upper arm 3.1 (f05); Rescuer 1: left forearm in Rescuer 2: right upper arm 2.6 (f03) | not in log | not in log | not in log |
| three-up | main | 0 | none (list empty) | not in log | not in log | not in log |
| wire-hang | build | 6 (list looks truncated: capped at 6) | Rescuer: head in Rescuer: right hand 33 (f01); Rescuer: head in Rescuer: left hand 33 (f02); Rescuer: head in Rescuer: left forearm 31.8 (f02) | not in log | not in log | not in log |
| wire-hang | main | 6 (list looks truncated: capped at 6) | Rescuer: head in Rescuer: right hand 33 (f02); Rescuer: head in Rescuer: left hand 33 (f03); Rescuer: head in Rescuer: right forearm 33 (f02) | not in log | not in log | not in log |

Every-step line, number of pairs listed (max 12 shown) and deepest:

| scene | build | main |
|---|---|---|
| bench | no every-step line in log | no every-step line in log |
| bench-head | no every-step line in log | no every-step line in log |
| bench-side | no every-step line in log | no every-step line in log |
| cabin-door | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 4 (engineer): head in helicopter winch operator seat and cabin fittings 8.5 cm at 0.1167 s | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 cm at 0.0167 s |
| cabin-fins | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 4 (engineer): head in helicopter winch operator seat and cabin fittings 8.5 cm at 0.1167 s | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 cm at 0.0167 s |
| cabin-floor | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 4 (engineer): head in helicopter winch operator seat and cabin fittings 8.5 cm at 0.05 s | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 cm at 0.0167 s |
| cabin-heads | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 4 (engineer): head in helicopter winch operator seat and cabin fittings 8.5 cm at 0.0667 s | 31 steps: 12 pairs listed (looks capped at 12); deepest Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh 19.3 cm at 0.0167 s |
| casualty-water | no every-step line in log | no every-step line in log |
| deck-roll | no every-step line in log | no every-step line in log |
| deck-run | no every-step line in log | no every-step line in log |
| door-sit | 211 steps: nothing over the allowance | 211 steps: nothing over the allowance |
| knock | no every-step line in log | no every-step line in log |
| pilot-seat | 136 steps: 10 pairs listed; deepest Pilot: left thigh in Pilot: left hand 16.4 cm at 0.0167 s | 136 steps: 12 pairs listed (looks capped at 12); deepest Pilot: left forearm in Pilot: left thigh 17.2 cm at 0.0167 s |
| skid-out | 188 steps: nothing over the allowance | 188 steps: nothing over the allowance |
| swim | no every-step line in log | no every-step line in log |
| three-up | 210 steps: 8 pairs listed; deepest Rescuer 1: right upper arm in Rescuer 3: left upper arm 7 cm at 1.3333 s | 210 steps: nothing over the allowance |
| wire-hang | 101 steps: 12 pairs listed (looks capped at 12); deepest Rescuer: head in Rescuer: right hand 33 cm at 0.0167 s | 101 steps: 12 pairs listed (looks capped at 12); deepest Rescuer: head in Rescuer: right hand 33.1 cm at 0.4 s |

## 2. Call-outs (build against main, with frame ids)

"where" = frame line (frame id), every-step line (time in s), or deepest list (frame id). The same pair can appear in all three.

### (a) bench-head and bench: pairs involving "head"

**bench-head - head pairs**

| side | where | pair | cm |
|---|---|---|---|
| build | frame bench-head-01 | Casualty: head in helicopter winch operator seat and cabin fittings | 12 |
| build | frame bench-head-02 | Casualty: head in helicopter winch operator seat and cabin fittings | 13.3 |
| build | deepest list, frame bench-head-02 | Casualty: head in helicopter winch operator seat and cabin fittings | 13.3 |
| main | frame bench-head-01 | Casualty: head in helicopter winch operator seat and cabin fittings | 17.4 |
| main | frame bench-head-02 | Casualty: head in helicopter winch operator seat and cabin fittings | 24.2 |
| main | deepest list, frame bench-head-02 | Casualty: head in helicopter winch operator seat and cabin fittings | 24.2 |

**bench - head pairs**

| side | where | pair | cm |
|---|---|---|---|
| build | frame bench-01 | Casualty: head in helicopter winch operator seat and cabin fittings | 11.7 |
| build | frame bench-02 | Casualty: head in helicopter winch operator seat and cabin fittings | 13.2 |
| build | frame bench-03 | Casualty: head in helicopter winch operator seat and cabin fittings | 14.3 |
| build | frame bench-04 | Casualty: head in helicopter winch operator seat and cabin fittings | 13.9 |
| build | deepest list, frame bench-03 | Casualty: head in helicopter winch operator seat and cabin fittings | 14.3 |
| main | frame bench-01 | Casualty: head in helicopter winch operator seat and cabin fittings | 16.3 |
| main | frame bench-02 | Casualty: head in helicopter winch operator seat and cabin fittings | 23.2 |
| main | frame bench-03 | Casualty: head in helicopter winch operator seat and cabin fittings | 25.4 |
| main | frame bench-04 | Casualty: head in helicopter winch operator seat and cabin fittings | 25.6 |
| main | deepest list, frame bench-04 | Casualty: head in helicopter winch operator seat and cabin fittings | 25.6 |

### (b) cabin-floor and cabin-heads: floor sitter against bench sitter; deepest between neighbours

**cabin-floor - floor sitter (stoker) against a bench sitter**

| side | where | pair | cm |
|---|---|---|---|
| build | frame cabin-floor-02 | Bench seat 3 (deckhand): left foot in On the floor (stoker): left foot | 7.1 |
| build | every step, at 0.0167 s (31 of 31 steps) | Bench seat 3 (deckhand): left foot in On the floor (stoker): left foot | 7.1 |
| build | every step, at 0.2 s (31 of 31 steps) | Bench seat 6 (cadet): left foot in On the floor (stoker): torso | 6.5 |
| build | deepest list, frame cabin-floor-01 | Bench seat 3 (deckhand): left foot in On the floor (stoker): left foot | 7.1 |
| main | - | none in log (lists show top 3 per frame / top 12 every step / top 6 deepest only) | - |

**cabin-floor - deepest pair between bench neighbours**

| side | pair | cm | where |
|---|---|---|---|
| build | Bench seat 2 (cook): right upper arm in Bench seat 3 (deckhand): left upper arm | 7.1 | frame cabin-floor-01; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-floor-01 |
| main | Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh | 19.3 | frame cabin-floor-01; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-floor-01 |
| main | Bench seat 2 (cook): right thigh in Bench seat 3 (deckhand): left thigh | 19.3 | frame cabin-floor-01; frame cabin-floor-02; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-floor-01 |
| main | Bench seat 3 (deckhand): right thigh in Bench seat 4 (engineer): left thigh | 19.3 | frame cabin-floor-01; frame cabin-floor-02; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-floor-01 |

**cabin-heads - floor sitter (stoker) against a bench sitter**

| side | where | pair | cm |
|---|---|---|---|
| build | every step, at 0.0167 s (31 of 31 steps) | Bench seat 3 (deckhand): left foot in On the floor (stoker): left foot | 7.1 |
| build | every step, at 0.25 s (31 of 31 steps) | Bench seat 6 (cadet): left foot in On the floor (stoker): torso | 6.5 |
| build | deepest list, frame cabin-heads-01 | Bench seat 3 (deckhand): left foot in On the floor (stoker): left foot | 7.1 |
| main | - | none in log (lists show top 3 per frame / top 12 every step / top 6 deepest only) | - |

**cabin-heads - deepest pair between bench neighbours**

| side | pair | cm | where |
|---|---|---|---|
| build | Bench seat 2 (cook): right upper arm in Bench seat 3 (deckhand): left upper arm | 7.1 | frame cabin-heads-01; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-heads-01 |
| main | Bench seat 1 (skipper): right thigh in Bench seat 2 (cook): left thigh | 19.3 | frame cabin-heads-01; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-heads-01 |
| main | Bench seat 2 (cook): right thigh in Bench seat 3 (deckhand): left thigh | 19.3 | frame cabin-heads-01; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-heads-01 |
| main | Bench seat 3 (deckhand): right thigh in Bench seat 4 (engineer): left thigh | 19.3 | frame cabin-heads-01; every step, at 0.0167 s (31 of 31 steps); deepest list, frame cabin-heads-01 |

Note cabin-heads build: frame cabin-heads-01 carries "CAMERA inside Rescuer 1: head".

Note cabin-heads main: frame cabin-heads-02 carries "CAMERA inside Rescuer 1: head".

### (c) deck-run and deck-roll

**deck-run - pairs with "deck"**

| side | where | pair | cm |
|---|---|---|---|
| build | frame deck-run-12 | Rescuer: right shin in deck and fittings | 2.6 |
| main | frame deck-run-03 | Rescuer: left foot in deck and fittings | 8 |
| main | frame deck-run-04 | Rescuer: right foot in deck and fittings | 13.6 |
| main | frame deck-run-07 | Rescuer: left foot in deck and fittings | 21.6 |
| main | frame deck-run-08 | Rescuer: left shin in deck and fittings | 2.5 |
| main | frame deck-run-09 | Rescuer: left foot in deck and fittings | 9.1 |
| main | frame deck-run-11 | Rescuer: right foot in deck and fittings | 12.5 |
| main | frame deck-run-12 | Rescuer: left foot in deck and fittings | 15.9 |
| main | frame deck-run-12 | Rescuer: right foot in deck and fittings | 8.7 |
| main | deepest list, frame deck-run-07 | Rescuer: left foot in deck and fittings | 21.6 |
| main | deepest list, frame deck-run-04 | Rescuer: right foot in deck and fittings | 13.6 |

**deck-run - foot-in-foot / shin-in-foot pairs**

| side | where | pair | cm |
|---|---|---|---|
| build | frame deck-run-08 | Rescuer: left shin in Rescuer: right foot | 3.2 |
| build | frame deck-run-09 | Rescuer: left foot in Rescuer: right foot | 10.6 |
| build | frame deck-run-09 | Rescuer: right shin in Rescuer: left foot | 10.3 |
| build | frame deck-run-12 | Rescuer: left foot in Rescuer: right foot | 4.3 |
| build | deepest list, frame deck-run-09 | Rescuer: left foot in Rescuer: right foot | 10.6 |
| build | deepest list, frame deck-run-09 | Rescuer: right shin in Rescuer: left foot | 10.3 |
| main | frame deck-run-05 | Rescuer: left foot in Rescuer: right foot | 6.7 |

**deck-run - knee / hip (thigh) joint lines**

| side | what | most | limit | unit | at s | over |
|---|---|---|---|---|---|---|
| build | knee bent the wrong way | 18 | 10 | deg | 2.37 | true |
| build | thigh behind the body | 64 | 30 | deg | 5.75 | true |
| build | thigh folded up to the chest | 134 | 125 | deg | 4.75 | true |
| main | knee bent the wrong way | 16 | 10 | deg | 2.25 | true |
| main | thigh behind the body | 70 | 30 | deg | 3.82 | true |
| main | thigh folded up to the chest | 126 | 125 | deg | 4.9 | true |

**deck-run - other joint lines**

| side | what | most | limit | unit | at s | over |
|---|---|---|---|---|---|---|
| build | upper arm behind the body | 65 | 60 | deg | 4.75 | true |
| main | none | | | | | |

**deck-run - planted slide**

| side | what | slideCm | meanCm | spans |
|---|---|---|---|---|
| build | left foot on the deck | 9 | 5.6 | 8 |
| build | right foot on the deck | 5.4 | 4 | 8 |
| main | left foot on the deck | 8.7 | 4.8 | 10 |
| main | right foot on the deck | 6.2 | 4.2 | 7 |

**deck-roll - pairs with "deck"**

| side | where | pair | cm |
|---|---|---|---|
| build | frame deck-roll-11 | Rescuer: left shin in deck and fittings | 5.9 |
| main | frame deck-roll-01 | Rescuer: right foot in deck and fittings | 7.7 |
| main | frame deck-roll-02 | Rescuer: right foot in deck and fittings | 12.5 |
| main | frame deck-roll-02 | Rescuer: left foot in deck and fittings | 7.1 |
| main | frame deck-roll-03 | Rescuer: left foot in deck and fittings | 11 |
| main | frame deck-roll-04 | Rescuer: left foot in deck and fittings | 6.3 |
| main | frame deck-roll-05 | Rescuer: right foot in deck and fittings | 16.2 |
| main | frame deck-roll-06 | Rescuer: right foot in deck and fittings | 21.5 |
| main | frame deck-roll-07 | Rescuer: right shin in deck and fittings | 3.7 |
| main | frame deck-roll-08 | Rescuer: left foot in deck and fittings | 12.3 |
| main | frame deck-roll-09 | Rescuer: left foot in deck and fittings | 9.4 |
| main | frame deck-roll-09 | Rescuer: right foot in deck and fittings | 7.8 |
| main | frame deck-roll-11 | Rescuer: left foot in deck and fittings | 8.1 |
| main | frame deck-roll-12 | Rescuer: left foot in deck and fittings | 17.4 |
| main | frame deck-roll-12 | Rescuer: right foot in deck and fittings | 9.6 |
| main | deepest list, frame deck-roll-06 | Rescuer: right foot in deck and fittings | 21.5 |
| main | deepest list, frame deck-roll-12 | Rescuer: left foot in deck and fittings | 17.4 |

**deck-roll - foot-in-foot / shin-in-foot pairs**

| side | where | pair | cm |
|---|---|---|---|
| build | frame deck-roll-04 | Rescuer: left shin in Rescuer: right foot | 9 |
| build | frame deck-roll-09 | Rescuer: right shin in Rescuer: left foot | 5.2 |
| build | deepest list, frame deck-roll-04 | Rescuer: left shin in Rescuer: right foot | 9 |
| main | - | none in log (lists show top 3 per frame / top 12 every step / top 6 deepest only) | - |

**deck-roll - knee / hip (thigh) joint lines**

| side | what | most | limit | unit | at s | over |
|---|---|---|---|---|---|---|
| build | knee bent the wrong way | 20 | 10 | deg | 2.35 | true |
| build | thigh behind the body | 67 | 30 | deg | 5.82 | true |
| build | thigh folded up to the chest | 126 | 125 | deg | 3.02 | true |
| main | knee bent the wrong way | 96 | 10 | deg | 3.87 | true |
| main | thigh behind the body | 73 | 30 | deg | 5.77 | true |
| main | thigh folded up to the chest | 131 | 125 | deg | 2.58 | true |

**deck-roll - other joint lines**

| side | what | most | limit | unit | at s | over |
|---|---|---|---|---|---|---|
| build | none | | | | | |
| main | upper arm behind the body | 66 | 60 | deg | 3.88 | true |

**deck-roll - planted slide**

| side | what | slideCm | meanCm | spans |
|---|---|---|---|---|
| build | left foot on the deck | 10.9 | 6.8 | 8 |
| build | right foot on the deck | 21.9 | 6 | 9 |
| main | left foot on the deck | 7.4 | 4.9 | 7 |
| main | right foot on the deck | 11.1 | 4.7 | 10 |

### (d) wire-hang: head with hand / forearm

**wire-hang - head in hand / forearm**

| side | where | pair | cm |
|---|---|---|---|
| build | frame wire-hang-01 | Rescuer: head in Rescuer: right hand | 33 |
| build | frame wire-hang-01 | Rescuer: head in Rescuer: left hand | 31.9 |
| build | frame wire-hang-01 | Rescuer: head in Rescuer: right forearm | 27.6 |
| build | frame wire-hang-02 | Rescuer: head in Rescuer: left hand | 33 |
| build | frame wire-hang-02 | Rescuer: head in Rescuer: right hand | 33 |
| build | frame wire-hang-02 | Rescuer: head in Rescuer: left forearm | 31.8 |
| build | frame wire-hang-03 | Rescuer: head in Rescuer: left hand | 33 |
| build | frame wire-hang-03 | Rescuer: head in Rescuer: left forearm | 30.7 |
| build | frame wire-hang-04 | Rescuer: head in Rescuer: left hand | 22.9 |
| build | frame wire-hang-04 | Rescuer: head in Rescuer: left forearm | 17.5 |
| build | every step, at 0.0167 s (29 of 101 steps) | Rescuer: head in Rescuer: right hand | 33 |
| build | every step, at 0.3167 s (67 of 101 steps) | Rescuer: head in Rescuer: left hand | 33 |
| build | every step, at 0.3333 s (28 of 101 steps) | Rescuer: head in Rescuer: right forearm | 33 |
| build | every step, at 0.3833 s (69 of 101 steps) | Rescuer: head in Rescuer: left forearm | 33 |
| build | deepest list, frame wire-hang-01 | Rescuer: head in Rescuer: right hand | 33 |
| build | deepest list, frame wire-hang-02 | Rescuer: head in Rescuer: left hand | 33 |
| build | deepest list, frame wire-hang-02 | Rescuer: head in Rescuer: left forearm | 31.8 |
| build | deepest list, frame wire-hang-02 | Rescuer: head in Rescuer: right forearm | 31.2 |
| main | frame wire-hang-01 | Rescuer: head in Rescuer: right hand | 31.7 |
| main | frame wire-hang-01 | Rescuer: head in Rescuer: left hand | 26.3 |
| main | frame wire-hang-02 | Rescuer: head in Rescuer: right forearm | 33 |
| main | frame wire-hang-02 | Rescuer: head in Rescuer: right hand | 33 |
| main | frame wire-hang-02 | Rescuer: head in Rescuer: left hand | 32.5 |
| main | frame wire-hang-03 | Rescuer: head in Rescuer: left hand | 33 |
| main | frame wire-hang-03 | Rescuer: head in Rescuer: left forearm | 32 |
| main | frame wire-hang-04 | Rescuer: head in Rescuer: left hand | 20.3 |
| main | every step, at 0.4 s (34 of 101 steps) | Rescuer: head in Rescuer: right hand | 33.1 |
| main | every step, at 0.3667 s (68 of 101 steps) | Rescuer: head in Rescuer: left hand | 33 |
| main | every step, at 0.3333 s (34 of 101 steps) | Rescuer: head in Rescuer: right forearm | 33 |
| main | every step, at 0.3833 s (71 of 101 steps) | Rescuer: head in Rescuer: left forearm | 33 |
| main | deepest list, frame wire-hang-02 | Rescuer: head in Rescuer: right hand | 33 |
| main | deepest list, frame wire-hang-03 | Rescuer: head in Rescuer: left hand | 33 |
| main | deepest list, frame wire-hang-02 | Rescuer: head in Rescuer: right forearm | 33 |
| main | deepest list, frame wire-hang-03 | Rescuer: head in Rescuer: left forearm | 32 |

**wire-hang - other head pairs (hook, upper arm), for reference**

| side | where | pair | cm |
|---|---|---|---|
| build | frame wire-hang-03 | Rescuer: head in hook | 21.2 |
| build | every step, at 0.7667 s (64 of 101 steps) | Rescuer: head in hook | 25.7 |
| build | deepest list, frame wire-hang-03 | Rescuer: head in hook | 21.2 |
| main | frame wire-hang-01 | Rescuer: head in hook | 27.3 |
| main | frame wire-hang-03 | Rescuer: head in hook | 26.1 |
| main | frame wire-hang-04 | Rescuer: head in Rescuer: left upper arm | 20.7 |
| main | every step, at 0.5167 s (65 of 101 steps) | Rescuer: head in hook | 28.8 |
| main | every step, at 0.35 s (35 of 101 steps) | Rescuer: head in Rescuer: right upper arm | 21.2 |
| main | every step, at 0.6167 s (71 of 101 steps) | Rescuer: head in Rescuer: left upper arm | 21 |
| main | deepest list, frame wire-hang-01 | Rescuer: head in hook | 27.3 |

### (e) three-up: pairs between different rescuers

**three-up - different rescuers**

| side | where | pair | cm |
|---|---|---|---|
| build | frame three-up-03 | Rescuer 1: left upper arm in Rescuer 2: right upper arm | 4.3 |
| build | frame three-up-03 | Rescuer 1: left forearm in Rescuer 2: right upper arm | 2.6 |
| build | frame three-up-05 | Rescuer 1: right upper arm in Rescuer 3: left upper arm | 3.1 |
| build | every step, at 1.3333 s (8 of 210 steps) | Rescuer 1: right upper arm in Rescuer 3: left upper arm | 7 |
| build | every step, at 1.3333 s (5 of 210 steps) | Rescuer 1: right forearm in Rescuer 3: left upper arm | 6.3 |
| build | every step, at 1.3333 s (4 of 210 steps) | Rescuer 1: right upper arm in Rescuer 3: left forearm | 4.9 |
| build | every step, at 0.65 s (5 of 210 steps) | Rescuer 1: left upper arm in Rescuer 2: right upper arm | 4.3 |
| build | every step, at 1.3333 s (4 of 210 steps) | Rescuer 1: right forearm in Rescuer 3: left forearm | 3.8 |
| build | every step, at 0.55 s (1 of 210 steps) | Rescuer 1: left hand in Rescuer 2: right upper arm | 3.7 |
| build | every step, at 0.6167 s (3 of 210 steps) | Rescuer 1: left forearm in Rescuer 2: right upper arm | 3.5 |
| build | every step, at 0.6167 s (2 of 210 steps) | Rescuer 1: left upper arm in Rescuer 2: right forearm | 2.6 |
| build | deepest list, frame three-up-03 | Rescuer 1: left upper arm in Rescuer 2: right upper arm | 4.3 |
| build | deepest list, frame three-up-05 | Rescuer 1: right upper arm in Rescuer 3: left upper arm | 3.1 |
| build | deepest list, frame three-up-03 | Rescuer 1: left forearm in Rescuer 2: right upper arm | 2.6 |
| main | - | none in log (lists show top 3 per frame / top 12 every step / top 6 deepest only) | - |

three-up and wire-hang have no jump/pop/joints JSON line in either log (joints, planted, jump: not in log).

### (f) pilot-seat: all pairs and joint lines

**pilot-seat - all pairs**

| side | where | pair | cm |
|---|---|---|---|
| build | every step, at 0.0167 s (136 of 136 steps) | Pilot: left thigh in Pilot: left hand | 16.4 |
| build | every step, at 0.0167 s (136 of 136 steps) | Pilot: left forearm in Pilot: left thigh | 15.2 |
| build | every step, at 2.15 s (136 of 136 steps) | Pilot: left shin in Pilot: left hand | 15.1 |
| build | every step, at 1.05 s (136 of 136 steps) | Pilot: left forearm in Pilot: left shin | 11.9 |
| build | every step, at 1.75 s (136 of 136 steps) | Pilot: left thigh in helicopter winch operator seat and cabin fittings | 8.8 |
| build | every step, at 1.8333 s (136 of 136 steps) | Pilot: left shin in helicopter winch operator seat and cabin fittings | 7.1 |
| build | every step, at 1.1333 s (136 of 136 steps) | Pilot: right thigh in Pilot: right hand | 6.4 |
| build | every step, at 0.8667 s (136 of 136 steps) | Pilot: torso in Pilot: right forearm | 5.4 |
| build | every step, at 2.2 s (84 of 136 steps) | Pilot: right shin in Pilot: right hand | 4.8 |
| build | every step, at 1.7333 s (136 of 136 steps) | Pilot: left hand in helicopter winch operator seat and cabin fittings | 4.4 |
| main | every step, at 0.0167 s (136 of 136 steps) | Pilot: left forearm in Pilot: left thigh | 17.2 |
| main | every step, at 0.0167 s (136 of 136 steps) | Pilot: left thigh in Pilot: left hand | 17.1 |
| main | every step, at 1.1 s (136 of 136 steps) | Pilot: left shin in Pilot: left hand | 16 |
| main | every step, at 2.1833 s (136 of 136 steps) | Pilot: left forearm in Pilot: left shin | 13.9 |
| main | every step, at 1.9333 s (136 of 136 steps) | Pilot: left thigh in helicopter winch operator seat and cabin fittings | 10 |
| main | every step, at 0.0167 s (136 of 136 steps) | Pilot: torso in Pilot: right forearm | 8.7 |
| main | every step, at 2.1333 s (136 of 136 steps) | Pilot: right thigh in Pilot: right hand | 8.5 |
| main | every step, at 1.7333 s (136 of 136 steps) | Pilot: left shin in helicopter winch operator seat and cabin fittings | 8.3 |
| main | every step, at 1.9833 s (136 of 136 steps) | Pilot: right shin in Pilot: right hand | 6.8 |
| main | every step, at 1.15 s (136 of 136 steps) | Pilot: right forearm in Pilot: right thigh | 5.1 |
| main | every step, at 1.75 s (136 of 136 steps) | Pilot: left hand in helicopter winch operator seat and cabin fittings | 4.8 |
| main | every step, at 1.8333 s (109 of 136 steps) | Pilot: left forearm in helicopter winch operator seat and cabin fittings | 2.9 |

**pilot-seat - joint lines**

| side | what | most | limit | unit | at s | over |
|---|---|---|---|---|---|---|
| build | none | | | | | |
| main | none | | | | | |

pilot-seat: the 4 frame lines list no pairs and "deepest" is [] on both sides, yet the every-step line lists pairs (above). Counts on the every-step line: build 10 pairs, main 12 pairs (main looks capped at 12).

## 3. fit-all.log (still poses)

| wearer | pose | this build | main |
|---|---|---|---|
| swimmer (Rescue swimmer) | Standing | nothing over 2 cm; joints in range | 6 over 2 cm, worst torso in right hand 5.6 cm; joints in range<br>CLIP: torso in right hand 5.6 cm; torso in left hand 4.7 cm; left thigh in left hand 3.4 cm; right thigh in right hand 3.4 cm; torso in right forearm 2.6 cm; torso in left forearm 2.5 cm |
| swimmer (Rescue swimmer) | Seated on the cabin bench (40 cm) | nothing over 2 cm; joints in range | 13 over 2 cm, worst left shin in left hand 13.2 cm; joints in range<br>CLIP: left shin in left hand 13.2 cm; right shin in right hand 13.2 cm; left thigh in left hand 12.4 cm; right thigh in right hand 12.4 cm; left forearm in left thigh 11.7 cm; right forearm in right thigh 11.7 cm; left forearm in left shin 10.8 cm; right forearm in right shin 10.8 cm; torso in left forearm 8.3 cm; torso in right forearm 8.3 cm; left shin in seat cushion 5.2 cm; right shin in seat cushion 5.2 cm; torso in right hand 2.3 cm |
| swimmer (Rescue swimmer) | Seated low (pose sit: boat, raft, ledge) | 10 over 2 cm, worst left thigh in left hand 11 cm; joints in range<br>CLIP: left thigh in left hand 11 cm; right thigh in right hand 11 cm; left shin in left hand 10.2 cm; right shin in right hand 10.2 cm; torso in left forearm 8.5 cm; torso in right forearm 7.7 cm; left forearm in left thigh 7.7 cm; right forearm in right thigh 7.7 cm; left forearm in left shin 6.4 cm; right forearm in right shin 6.4 cm | 11 over 2 cm, worst left shin in left hand 13.2 cm; joints in range<br>CLIP: left shin in left hand 13.2 cm; right shin in right hand 13.2 cm; left thigh in left hand 12.4 cm; right thigh in right hand 12.4 cm; left forearm in left thigh 11.7 cm; right forearm in right thigh 11.7 cm; left forearm in left shin 10.8 cm; right forearm in right shin 10.8 cm; torso in left forearm 8.3 cm; torso in right forearm 8.3 cm; torso in right hand 2.3 cm |
| swimmer (Rescue swimmer) | On the cabin floor | 2 over 2 cm, worst left thigh in left hand 2.3 cm; joints in range<br>CLIP: left thigh in left hand 2.3 cm; right thigh in right hand 2.3 cm | 6 over 2 cm, worst torso in right forearm 5.5 cm; 4 joint lines<br>CLIP: torso in right forearm 5.5 cm; torso in left forearm 4.8 cm; left thigh in left hand 3.3 cm; right thigh in right hand 3.3 cm; left shin in floor 2.7 cm; right shin in floor 2.7 cm<br>JOINT: left hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); left hip thigh out to the side 51.2 deg (limit 45 deg); right hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); right hip thigh out to the side 51.2 deg (limit 45 deg) |
| swimmer (Rescue swimmer) | Treading water | nothing over 2 cm; joints in range | nothing over 2 cm; joints in range |
| swimmer (Rescue swimmer) | On the wire (pose hang) | 7 over 2 cm, worst head in right hand 18.9 cm; joints in range<br>CLIP: head in right hand 18.9 cm; head in right forearm 14.9 cm; head in left hand 14.4 cm; head in left forearm 12 cm; head in right upper arm 7.9 cm; head in left upper arm 7.6 cm; left hand in right hand 3.4 cm | 9 over 2 cm, worst head in right hand 16.3 cm; joints in range<br>CLIP: head in right hand 16.3 cm; head in right forearm 14.9 cm; head in left forearm 14.6 cm; head in right upper arm 14.4 cm; head in left hand 10.2 cm; left forearm in right hand 8.3 cm; right forearm in left hand 7.7 cm; head in left upper arm 6.4 cm; left hand in right hand 5.6 cm |
| crew/pilot (Pilot, crewman) | Standing | nothing over 2 cm; joints in range | 6 over 2 cm, worst torso in right hand 5.6 cm; joints in range<br>CLIP: torso in right hand 5.6 cm; torso in left hand 4.7 cm; left thigh in left hand 3.4 cm; right thigh in right hand 3.4 cm; torso in right forearm 2.6 cm; torso in left forearm 2.5 cm |
| crew/pilot (Pilot, crewman) | In the pilot seat (pose pilot) | 10 over 2 cm, worst left thigh in left hand 20.9 cm; 2 joint lines<br>CLIP: left thigh in left hand 20.9 cm; left shin in left hand 19.2 cm; left forearm in left thigh 18.5 cm; left forearm in left shin 14.8 cm; torso in right forearm 7.2 cm; right thigh in right hand 4.1 cm; torso in left hand 3.8 cm; left upper arm in left thigh 3.4 cm; right shin in right hand 3.2 cm; torso in left forearm 2.7 cm<br>JOINT: left hip twisted (the shin folds 53 deg round from the back of the thigh), past range by 8.3 deg (limit 0 deg); right hip twisted (the shin folds 53 deg round from the back of the thigh), past range by 8.3 deg (limit 0 deg) | 11 over 2 cm, worst left thigh in left hand 22.9 cm; 2 joint lines<br>CLIP: left thigh in left hand 22.9 cm; left forearm in left thigh 22.3 cm; left shin in left hand 21.4 cm; left forearm in left shin 19.2 cm; torso in right forearm 9.7 cm; right shin in right hand 5.5 cm; torso in left forearm 5.2 cm; right thigh in right hand 4.7 cm; right forearm in right thigh 4.3 cm; torso in left hand 2.9 cm; right forearm in right shin 2.6 cm<br>JOINT: left hip twisted (the shin folds 52 deg round from the back of the thigh), past range by 6.8 deg (limit 0 deg); right hip twisted (the shin folds 52 deg round from the back of the thigh), past range by 6.8 deg (limit 0 deg) |
| crew/pilot (Pilot, crewman) | Seated on the cabin bench (40 cm) | nothing over 2 cm; joints in range | 13 over 2 cm, worst left shin in left hand 13.2 cm; joints in range<br>CLIP: left shin in left hand 13.2 cm; right shin in right hand 13.2 cm; left thigh in left hand 12.4 cm; right thigh in right hand 12.4 cm; left forearm in left thigh 11.7 cm; right forearm in right thigh 11.7 cm; left forearm in left shin 10.8 cm; right forearm in right shin 10.8 cm; torso in left forearm 8.3 cm; torso in right forearm 8.3 cm; left shin in seat cushion 5.2 cm; right shin in seat cushion 5.2 cm; torso in right hand 2.3 cm |
| cast/casualty (Casualty in a lifejacket) | Standing | nothing over 2 cm; joints in range | 2 over 2 cm, worst left thigh in left hand 3.4 cm; joints in range<br>CLIP: left thigh in left hand 3.4 cm; right thigh in right hand 3.4 cm |
| cast/casualty (Casualty in a lifejacket) | Seated on the cabin bench (40 cm) | nothing over 2 cm; joints in range | 14 over 2 cm, worst left shin in left hand 13.2 cm; joints in range<br>CLIP: left shin in left hand 13.2 cm; right shin in right hand 13.2 cm; left thigh in left hand 12.4 cm; right thigh in right hand 12.4 cm; left forearm in left thigh 11.7 cm; right forearm in right thigh 11.7 cm; torso in left forearm 11.6 cm; torso in right forearm 11.6 cm; left forearm in left shin 10.8 cm; right forearm in right shin 10.8 cm; left shin in seat cushion 5.2 cm; right shin in seat cushion 5.2 cm; left foot in seat cushion 2.2 cm; right foot in seat cushion 2.2 cm |
| cast/casualty (Casualty in a lifejacket) | On the cabin floor | 2 over 2 cm, worst torso in left shin 7.6 cm; joints in range<br>CLIP: torso in left shin 7.6 cm; torso in right shin 7.6 cm | 8 over 2 cm, worst torso in left forearm 7.1 cm; 4 joint lines<br>CLIP: torso in left forearm 7.1 cm; torso in right forearm 7.1 cm; left foot in floor 4.7 cm; right foot in floor 4.7 cm; left thigh in left hand 3.3 cm; right thigh in right hand 3.3 cm; left shin in floor 2.7 cm; right shin in floor 2.7 cm<br>JOINT: left hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); left hip thigh out to the side 51.2 deg (limit 45 deg); right hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); right hip thigh out to the side 51.2 deg (limit 45 deg) |
| cast/casualty (Casualty in a lifejacket) | Treading water | nothing over 2 cm; joints in range | nothing over 2 cm; joints in range |
| adult (Ordinary person) | Standing | nothing over 2 cm; joints in range | 2 over 2 cm, worst left thigh in left hand 5.6 cm; joints in range<br>CLIP: left thigh in left hand 5.6 cm; right thigh in right hand 5.6 cm |
| adult (Ordinary person) | Seated on the cabin bench (40 cm) | nothing over 2 cm; joints in range | 14 over 2 cm, worst left shin in left hand 11 cm; joints in range<br>CLIP: left shin in left hand 11 cm; right shin in right hand 11 cm; left thigh in left hand 10.3 cm; right thigh in right hand 10.3 cm; left forearm in left thigh 9.7 cm; right forearm in right thigh 9.7 cm; left shin in seat cushion 9.5 cm; right shin in seat cushion 9.5 cm; left forearm in left shin 9 cm; right forearm in right shin 9 cm; left foot in seat cushion 8.9 cm; right foot in seat cushion 8.9 cm; torso in left forearm 6.7 cm; torso in right forearm 6.7 cm |
| adult (Ordinary person) | Seated low (pose sit: boat, raft, ledge) | 10 over 2 cm, worst left thigh in left hand 9.1 cm; joints in range<br>CLIP: left thigh in left hand 9.1 cm; right thigh in right hand 9.1 cm; left shin in left hand 8.5 cm; right shin in right hand 8.5 cm; left forearm in left thigh 6.4 cm; right forearm in right thigh 6.4 cm; left forearm in left shin 5.3 cm; right forearm in right shin 5.3 cm; torso in left forearm 3.7 cm; torso in right forearm 3.7 cm | 10 over 2 cm, worst left shin in left hand 11 cm; joints in range<br>CLIP: left shin in left hand 11 cm; right shin in right hand 11 cm; left thigh in left hand 10.3 cm; right thigh in right hand 10.3 cm; left forearm in left thigh 9.7 cm; right forearm in right thigh 9.7 cm; left forearm in left shin 9 cm; right forearm in right shin 9 cm; torso in left forearm 6.7 cm; torso in right forearm 6.7 cm |
| adult (Ordinary person) | On the cabin floor | nothing over 2 cm; joints in range | 4 over 2 cm, worst torso in left forearm 3.1 cm; 4 joint lines<br>CLIP: torso in left forearm 3.1 cm; torso in right forearm 3.1 cm; left thigh in left hand 2.7 cm; right thigh in right hand 2.7 cm<br>JOINT: left hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); left hip thigh out to the side 51.2 deg (limit 45 deg); right hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); right hip thigh out to the side 51.2 deg (limit 45 deg) |
| adult (Ordinary person) | Treading water | nothing over 2 cm; joints in range | nothing over 2 cm; joints in range |
| adult (Ordinary person) | Waving | 2 over 2 cm, worst head in right hand 4.6 cm; joints in range<br>CLIP: head in right hand 4.6 cm; head in right forearm 2.3 cm | 3 over 2 cm, worst head in right hand 5.5 cm; joints in range<br>CLIP: head in right hand 5.5 cm; head in right upper arm 4.7 cm; head in right forearm 4.2 cm |
| kid (Kid) | Standing | nothing over 2 cm; joints in range | nothing over 2 cm; joints in range |
| kid (Kid) | Seated on the cabin bench (40 cm) | nothing over 2 cm; joints in range | 14 over 2 cm, worst left shin in seat cushion 15.9 cm; joints in range<br>CLIP: left shin in seat cushion 15.9 cm; right shin in seat cushion 15.9 cm; left foot in seat cushion 11.4 cm; right foot in seat cushion 11.4 cm; left shin in left hand 7.7 cm; right shin in right hand 7.7 cm; left thigh in left hand 7.2 cm; right thigh in right hand 7.2 cm; left forearm in left thigh 6.8 cm; right forearm in right thigh 6.8 cm; left forearm in left shin 6.3 cm; right forearm in right shin 6.3 cm; torso in left forearm 4.7 cm; torso in right forearm 4.7 cm |
| kid (Kid) | Seated low (pose sit: boat, raft, ledge) | 10 over 2 cm, worst left thigh in left hand 6.4 cm; joints in range<br>CLIP: left thigh in left hand 6.4 cm; right thigh in right hand 6.4 cm; left shin in left hand 6 cm; right shin in right hand 6 cm; left forearm in left thigh 4.5 cm; right forearm in right thigh 4.5 cm; left forearm in left shin 3.7 cm; right forearm in right shin 3.7 cm; torso in left forearm 2.6 cm; torso in right forearm 2.6 cm | 10 over 2 cm, worst left shin in left hand 7.7 cm; joints in range<br>CLIP: left shin in left hand 7.7 cm; right shin in right hand 7.7 cm; left thigh in left hand 7.2 cm; right thigh in right hand 7.2 cm; left forearm in left thigh 6.8 cm; right forearm in right thigh 6.8 cm; left forearm in left shin 6.3 cm; right forearm in right shin 6.3 cm; torso in left forearm 4.7 cm; torso in right forearm 4.7 cm |
| kid (Kid) | On the cabin floor | nothing over 2 cm; joints in range | 2 over 2 cm, worst torso in left forearm 2.2 cm; 4 joint lines<br>CLIP: torso in left forearm 2.2 cm; torso in right forearm 2.2 cm<br>JOINT: left hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); left hip thigh out to the side 51.2 deg (limit 45 deg); right hip twisted (the shin folds 127 deg round from the back of the thigh), past range by 81.5 deg (limit 0 deg); right hip thigh out to the side 51.2 deg (limit 45 deg) |
| kid (Kid) | Treading water | nothing over 2 cm; joints in range | nothing over 2 cm; joints in range |
| dog (Dog) | Standing | 5 over 2 cm, worst left thigh in left foot 6.1 cm; joints in range<br>CLIP: left thigh in left foot 6.1 cm; right thigh in right foot 6.1 cm; left upper arm in left hand 5.3 cm; right upper arm in right hand 3.4 cm; torso in left forearm 2.4 cm | 4 over 2 cm, worst torso in right shin 9.8 cm; joints in range<br>CLIP: torso in right shin 9.8 cm; torso in left forearm 8.7 cm; torso in left shin 8.1 cm; torso in right forearm 7.5 cm |
| dog (Dog) | Seated low (pose sit: boat, raft, ledge) | 8 over 2 cm, worst torso in left forearm 8.9 cm; joints in range<br>CLIP: torso in left forearm 8.9 cm; torso in right forearm 8.9 cm; torso in left shin 5.5 cm; torso in right shin 5.5 cm; left thigh in left foot 3.5 cm; right thigh in right foot 3.5 cm; left upper arm in left hand 3.4 cm; right upper arm in right hand 3.4 cm | 6 over 2 cm, worst torso in left forearm 14.2 cm; joints in range<br>CLIP: torso in left forearm 14.2 cm; torso in right forearm 14.2 cm; torso in left shin 11.3 cm; torso in right shin 11.3 cm; torso in left hand 4.2 cm; torso in right hand 4.2 cm |
| dog (Dog) | Paddling | 8 over 2 cm, worst torso in right forearm 8.9 cm; joints in range<br>CLIP: torso in right forearm 8.9 cm; right thigh in right foot 6.5 cm; left thigh in left foot 5.9 cm; torso in right shin 4.9 cm; left upper arm in left hand 3.5 cm; right upper arm in right hand 2.8 cm; torso in right hand 2.5 cm; torso in right foot 2.1 cm | 6 over 2 cm, worst torso in right forearm 13.6 cm; joints in range<br>CLIP: torso in right forearm 13.6 cm; torso in right shin 10.9 cm; torso in left shin 10.2 cm; torso in right hand 8.4 cm; torso in right foot 8.4 cm; torso in left forearm 7 cm |

Call-outs:

- Waving (adult), this build: 2 over 2 cm, worst head in right hand 4.6 cm; joints in range. Head pairs: head in right hand 4.6 cm; head in right forearm 2.3 cm
- Waving (adult), main: 3 over 2 cm, worst head in right hand 5.5 cm; joints in range. Head pairs: head in right hand 5.5 cm; head in right upper arm 4.7 cm; head in right forearm 4.2 cm
- Waving exists in fit-all.log only for the adult (Ordinary person); no waving pose for other wearers (not in log).
- On the wire (swimmer), this build: 7 over 2 cm, worst head in right hand 18.9 cm; joints in range. Head in hand/forearm: head in right hand 18.9 cm; head in right forearm 14.9 cm; head in left hand 14.4 cm; head in left forearm 12 cm. Other: head in right upper arm 7.9 cm; head in left upper arm 7.6 cm; left hand in right hand 3.4 cm
- On the wire (swimmer), main: 9 over 2 cm, worst head in right hand 16.3 cm; joints in range. Head in hand/forearm: head in right hand 16.3 cm; head in right forearm 14.9 cm; head in left forearm 14.6 cm; head in left hand 10.2 cm. Other: head in right upper arm 14.4 cm; left forearm in right hand 8.3 cm; right forearm in left hand 7.7 cm; head in left upper arm 6.4 cm; left hand in right hand 5.6 cm
- Dog, Standing: line counts build 5 CLIP / 0 JOINT (5 over 2 cm, worst left thigh in left foot 6.1 cm; joints in range); main 4 CLIP / 0 JOINT (4 over 2 cm, worst torso in right shin 9.8 cm; joints in range)
- Dog, Seated low (pose sit: boat, raft, ledge): line counts build 8 CLIP / 0 JOINT (8 over 2 cm, worst torso in left forearm 8.9 cm; joints in range); main 6 CLIP / 0 JOINT (6 over 2 cm, worst torso in left forearm 14.2 cm; joints in range)
- Dog, Paddling: line counts build 8 CLIP / 0 JOINT (8 over 2 cm, worst torso in right forearm 8.9 cm; joints in range); main 6 CLIP / 0 JOINT (6 over 2 cm, worst torso in right forearm 13.6 cm; joints in range)
- Pilot seat, this build: 10 over 2 cm, worst left thigh in left hand 20.9 cm; 2 joint lines. JOINT: Pilot, crewman left hip twisted (the shin folds 53 deg round from the back of the thigh), past range by 8.3 deg (limit 0 deg); Pilot, crewman right hip twisted (the shin folds 53 deg round from the back of the thigh), past range by 8.3 deg (limit 0 deg)
- Pilot seat, main: 11 over 2 cm, worst left thigh in left hand 22.9 cm; 2 joint lines. JOINT: Pilot, crewman left hip twisted (the shin folds 52 deg round from the back of the thigh), past range by 6.8 deg (limit 0 deg); Pilot, crewman right hip twisted (the shin folds 52 deg round from the back of the thigh), past range by 6.8 deg (limit 0 deg)

## 4. floatair files, verbatim

**floatair-tip.txt**

```
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 1 air frames 30 in 1 spells; mean wet 0.574 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 2 air frames 2010 in 23 spells; mean wet 0.543 float on true kept false mode dead
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 3 air frames 1333 in 16 spells; mean wet 0.436 float on true kept false mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 4 air frames 1319 in 18 spells; mean wet 0.423 float on true kept false mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 5 air frames 133 in 3 spells; mean wet 0.577 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 6 air frames 1474 in 18 spells; mean wet 0.580 float on true kept false mode dead
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 7 air frames 84 in 2 spells; mean wet 0.577 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/tip - seed 8 air frames 1684 in 20 spells; mean wet 0.538 float on true kept true mode free
```

**floatair-main.txt**

```
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 1 air frames 56 in 3 spells; mean wet 0.577 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 2 air frames 1818 in 23 spells; mean wet 0.540 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 3 air frames 60 in 3 spells; mean wet 0.577 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 4 air frames 1444 in 20 spells; mean wet 0.426 float on true kept false mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 5 air frames 138 in 3 spells; mean wet 0.578 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 6 air frames 1427 in 18 spells; mean wet 0.539 float on true kept false mode dead
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 7 air frames 95 in 3 spells; mean wet 0.576 float on true kept true mode free
C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m - seed 8 air frames 1475 in 20 spells; mean wet 0.425 float on true kept false mode free
```

## 5. Kit check tables

Header lines, verbatim:

```
KIT CHECK  C:/Users/Micha/AppData/Local/Temp/claude/s/317964979583/scratchpad/r1b  body-fit-r1b 0e821c1  limit 2 cm clipping, 2 cm slide
KIT CHECK  C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad/m  main 831937d  limit 2 cm clipping, 2 cm slide
```

Each cell: build (tip) / main.

| scene | result | steps | clip pairs | deepest cm | joint lines | slide cm | errors | same twice |
|---|---|---|---|---|---|---|---|---|
| bench-rest | FAIL / FAIL | 121 / 121 | 9 / 21 | 14.5 / 27.6 | 0 / 1 | 0.3 / 3.2 | 0 / 0 | yes / yes |
| casualty-in | FAIL / FAIL | 145 / 145 | 145 / 153 | 33.3 / 36.5 | 18 / 16 | none set / none set | 0 / 0 | yes / yes |
| deck-walk | FAIL / FAIL | 385 / 385 | 32 / 28 | 21.7 / 22.9 | 18 / 17 | 10.4 / 9.3 | 0 / 0 | yes / yes |
| door-in | FAIL / FAIL | 226 / 226 | 48 / 55 | 33 / 33 | 18 / 17 | 0 / 0 | 0 / 0 | yes / yes |
| door-sit | pass / pass | 211 / 211 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | - / - |
| hull-climb | FAIL / FAIL | 592 / 650 | 5 / 10 | 7.3 / 11.3 | 17 / 17 | none set / none set | 0 / 0 | yes / yes |
| skid-off | FAIL / FAIL | 121 / 121 | 33 / 32 | 33 / 33 | 0 / 2 | 0 / 0 | 0 / 0 | yes / yes |
| skid-out | FAIL / FAIL | 205 / 205 | 0 / 0 | 0 / 0 | 3 / 3 | 1.8 / 1.8 | 0 / 0 | yes / yes |
| space-hand-over-hand | FAIL / FAIL | 601 / 601 | n/m / n/m | n/m / n/m | 3 / 3 | none set / none set | 0 / 0 | yes / yes |
| swim | FAIL / FAIL | 481 / 481 | 15 / 17 | 18.2 / 19.5 | 11 / 11 | none set / none set | 0 / 0 | yes / yes |
| three-up | FAIL / FAIL | 210 / 210 | 7 / 0 | 7.2 / 0 | 3 / 3 | none set / none set | 0 / 0 | yes / yes |
| two-up | FAIL / FAIL | 241 / 241 | 65 / 69 | 31.7 / 34.9 | 5 / 6 | 22.2 / 24.5 | 0 / 0 | yes / yes |
| wire-hang | FAIL / FAIL | 121 / 121 | 13 / 15 | 33 / 32.3 | 0 / 0 | 0 / 0 | 0 / 0 | yes / yes |

Scenes where the build is worse than main on a column (higher clip pairs, deepest cm, joint lines or slide cm; or FAIL against pass):

- casualty-in: joint lines 18 vs 16
- deck-walk: clip pairs 32 vs 28; joint lines 18 vs 17; slide cm 10.4 vs 9.3
- door-in: joint lines 18 vs 17
- skid-off: clip pairs 33 vs 32
- three-up: clip pairs 7 vs 0; deepest cm 7.2 vs 0
- wire-hang: deepest cm 33 vs 32.3

Other differences:

- hull-climb: steps 592 vs 650 (different, not ranked as better or worse)

Slide detail lines in the tables (build / main): bench-rest left foot on the cabin floor 0.3 cm at step 90 / 3.2 cm at step 74, right foot 0.2 cm at step 73 / 3.1 cm at step 63; deck-walk left foot on the deck 10.4 cm at step 231 / 9.3 cm at step 336, right foot 4.7 cm at step 125 / 5 cm at step 126; two-up left hand on the casualty 18.1 cm at step 240 / 24.5 cm at step 240, right hand 22.2 cm at step 195 / 17.6 cm at step 240; skid-out left hand on the hook 1.8 cm at step 64 / 1.8 cm at step 64.

