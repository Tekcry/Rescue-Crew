# winch-assistant-rc2, 2 Jan 2027 (on rc1 9f83182e, main 9d9120b6 v0.5.68)

Replaces rc1. rc1's automatic climb-in is gone.

## A. Seat to hook to down
- Found: from 0.3 to 0.9 s after winch down the rescuer stood up stiff, legs straight, BOTH hands off the hook on their own chest, strop flipping round the neck. That was the old "stand at the door" pose; the real hang only began after it. The winch operator also sat down and knelt again. Before: `rc2-start-before.jpg`.
- Now: they are in the real hang from the first step. The hand on the hook stays on it, the strop stays in the other hand, they lie back from 1 to 28 degrees as the winch takes them. The operator stays kneeling. After: `rc2-start-after.jpg` (a frame every 0.1 s, real game).
- Left: the trunk turns 9 degrees in one step as they come clear of the sill (10 before).

## B. At the door, two states
- "On the hook at the door": wire at 1.0 m, boots on the sill, one hand on an orange grab strap hung from the head of the doorway (new, drawn only), the other on the hook. They stay there. `rc2-door.jpg`.
- Winch down works at once: 0.4 m or more out in half a second, no press.
- "Seated": one press of the same button. Prompt reads "Sit down".
- At the door the arms rest at half the seat's rate, and the ring and two strops are handed back as in the seat.
- One exception: when the basket is called for, the hook is needed, so they still sit by themselves.

## C. With a casualty
The assistant takes the casualty in first; the rescuer waits on the hook and takes the grab strap once the casualty is past. Winch down is held for the 2 s of the boarding, then works. `rc2-pair-at-door.jpg`.

## D. AI
- AI rescuer goes straight back down when somebody is still to be fetched, and sits when the cabin is full, nobody is left, or they need rest. Traced headless with AI rescuer and AI pilot, trawler squall and trawler storm (6 of 6 saved).
- AI pilot treats somebody on the hook at the door as home: flies, ferries and lowers again only when still over the next person.

## Tests whose expectation changed (owner's order, 2 Jan)
- `skid.js`: "wound up again they are seated, no button" is now "they stay on the hook at the door", plus "winch down at once" and "one press sits them".
- `skid.js`: after a casualty, "rescuer is seated" is now "stays on the hook and can go straight down".
- `swimmers.js`: two on one winch: the one on the hook ends on the hook, and sits on their own press.

## Kit, and what it says about the pair
- door-in: 46 pairs on main; see the numbers in the WAITING message.
- swing-in and the start of casualty-in got worse in their one fixed case (18 to 41 pairs). Checked with the casualty met from eight sides, on live and on this: summed overlap 287 cm on live, 257 cm here. Not a regression. How the pair hang depends on which side they meet, and from about five sides in eight their thighs and trunk go through each other by 20-32 cm. LIVE has this now.
- brought-in now starts from a clean meeting, so the boarding itself is what is measured.

## Known faults, not fixed
- Pair at the door: casualty's legs through the rescuer's right leg, 24 cm at most, 0.7 s.
- Spare strop goes through the rescuer's helmet for 0.1 s (30 cm) as the next one is put on the hook.
- On the wire the pair overlap from some meeting sides (above).
- Not looked at: the operator's hand on the rescuer's back going out.
- Not tested: a real online game, a controller, an iPad.
