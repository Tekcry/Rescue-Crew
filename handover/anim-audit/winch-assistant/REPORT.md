# winch-assistant-rc1, 2 Jan 2027 (on main 9d9120b6, v0.5.68)

Card: feedback/design/winch-operator-technique.md. Pictures: `strip.jpg` (whole move), `close-ups.jpg`, `real-game.jpg` (real game, its own camera, AI pilot and AI rescuer).

## The steps
| Step | State |
|---|---|
| 1 hook out, 2 winch running | Done. Left hand on the forward door post (on the pendant while the winch runs, and always when somebody sits forward of him: the post is then out of reach) |
| 3 swing | As live |
| 4 pair arrives, casualty turned and pulled in | Done. Measured: left hand 0-5 cm from the post, right hand on the handle from 0.3 s to the sill |
| 5 backwards over the sill, sat, up, to the seat, belted | Done. Aboard at 2.0 s; belt on about 4 s later, play does not wait for it |
| 6 rescuer second | Done: in by 3.2 s in the real game. The operator turns away to the casualty; he does not shuffle aside |
| 7 strop | DIFFERENT: the straps are 75 cm and cannot reach the seats, so they leave the hook once the casualty is inside. The strop stays round them until belted, then the next one goes on. His hand goes to the hook for the swap: written, NOT looked at in a picture |
| 8 going out | Hand on the rescuer's back: written, NOT looked at in a picture |
| 9 stowed | As live |

## Changes to play
- The winch pays nothing out for the 2 s somebody is being brought in. Found in the real-game strip: the AI rescuer went back down at 0.8 s with the operator's hands still on the casualty.
- The rescuer cannot climb in during those 2 s. Boarding takes 2.0 s (was 0.9 s).
- Basket, dogs and a helicopter that is down keep the old way in.

## Tests, 0 FAIL
strop 25, seats 38, swimmers 29, hoist 15, line 25, dive-stays 6, solo-winch 27, skid 49, basket 55, needs-basket 32, body 30, winch-call 4, pilot-waits 8, play.js 10 of 10. same.js trawler squall (3 saved) and flood storm (1 saved): identical. respawn.js: 0 FAIL, run before the winch hold was added.
After those runs only winchman.js changed (drawing only: even hand speed); play.js was run again on it.
orders-sea.js: 2 FAIL ("goes down into the sea in -1 s", "then waits: down"). The same 2 on v0.5.68 alone.

## Kit, pair by pair against main before this job (79d92a0a)
The committed baseline files are older than the hang rebuild, so `--baseline` prints FAIL for all four scenes, and would for main too. Against main:
| Scene | Pairs was / now | New | Deeper |
|---|---|---|---|
| door-in | 46 / 44 | 0 | 3, by 1-3 cm |
| swing-in | 18 / 18 | 0 | 0 |
| casualty-in | 93 / 45 | 20 | 9 |
| cabin-full | 144 / 144 | 0 | 0 |

casualty-in has half the pairs, but it is NOT clean against "must not get worse": the casualty's left leg goes through the rescuer's right leg, up to 24 cm for 0.7 s. They are drawn toward the operator so that he can reach both the post and the handle. Opening the rescuer's knees further was tried and did not help.
New scene `brought-in` (8 s, measures the DRAWN operator): FAIL, 118 pairs, deepest 26.1 cm. It prints "same twice NO": only the drawn operator differs, by up to 2 cm; with him left out it is "yes".

## Known, not fixed
- Rescuer climbing in: own legs through each other 26 cm, right boot in the sill 24 cm (the old climb-in).
- Casualty getting up: knees in the body 25 cm; planted foot stretched 8 cm and hand 6 cm for 0.1-0.2 s.
- Spare strop, back on the hook, goes through the lap of the rescuer sat in the doorway (26 cm).
- Operator turning to the casualty: hips twisted 60 degrees past range; left hand still moves 15 cm in a step at its quickest.
- Casualty's hat and head 16 cm in the seat fittings, corner seat.
Not tried: real controller, online, iPad.
