# winch-assistant-rc4 (branch winch-rc4, on slide-rope-rc3; to be put on main v0.5.76 before the tag)

- Getting aboard at about half the time. Living, door to belted: 5.8 s to 3.2 s (average of six seats). Dead, door to laid: 2.5 s to 1.4 s. All stages kept, fewer and longer steps, the winch operator's hands on the same clock.
- Full three-person trawler rescue by the AI crew, squall, six seeds: 68.3 s to 67.4 s. First person aboard 3 s sooner (42 to 39 s). The rescuer already works on the next one while the last one sits down, so most of the gain does not show in the total.
- Two on the hook face each other from every meeting side (the soft links were crossed). The pair comes up side-on past the skid and turns in at the door.
- The last one on a deck goes up with the rescuer: limit 2.6 m to 3.2 m from the hook. It was luck before, and test/winch-call.js caught it.
- Slide rope landing: fins 8 cm in the deck (was 15), the 23 cm foot jump is gone.

Test changed: dead-on-hook asks 8 of 8 meeting sides (was 6).

Known faults: dead casualty and the rescuer's legs through each other up to 27 cm for about a third of a second at the sill; the spare strop in the rescuer's helmet for 14 steps (34 cm); casualty's shins in their own body 25 cm as they get up.

Added 2 Jan, on main v0.5.76: the AI at the winch no longer lowers the empty hook on to the rescuer waiting for it (it ran at 6 m/s straight on to their helmet and knocked them flat). It brakes by its stopping distance, waits about 0.8 m over their head, in reach, and comes down the rest once they are not under it. A player at the winch can still do it. New test hook-overhead.js.
