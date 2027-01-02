# STATUS of cloud/soak

## DONE 1: 3230405 - freezes and stuck people

**New:** `test/soak.js` plays whole rescues without a browser (all seven missions, every weather, day and night, the three crew shapes) with people whose hands do anything for 200 s and then only work. Its 2 minute form is in the release set. `test/names.js` now covers every class of the game, not only the flying crew. On the code before the v0.5.91 fix both find the freeze; on today's code no name is used twice.

**Run:** about 1 hour 45 minutes of soak in all, 2 or 3 at once: 76 rescues in the three long runs, about 11 hours of play. No error thrown, no frozen step, no value that is not a number, nobody outside the world.

**Found and fixed in the game (1):**
- An AI rescuer under a person's orders, up at the door on the hook with the cabin full, never sat down. With somebody on the wire the helicopter does not settle on the pad, so it hovered there for good. Cause: `noRoom()` is always false for an AI that has orders. Two conditions: `js/storm/ai.js` (`swimmer`, "at the door") and `js/storm/led.js` (`workLed`). `node test/soak.js --play tanker squall day pilot 2030`: 6 of 10 saved before, 9 of 10 now. The new line in `test/ai-lands.js` fails without the fix.

**Not fixed, worst first:**
1. **Without its tail rotor an AI-flown helicopter spins for the whole rescue.** The spin itself is meant (`tailStep`, js/storm/harm.js), but the AI pilot does not know about it (js/storm/ai.js never reads `tailLoss`). It keeps flying circles over the people at 5 to 7 m/s, never still enough for the rescuer to go down, and never lands for a repair or a replacement. 10 of 10 lost. A real pilot puts such a machine down at once. Needs a decision: fly to the pad with speed on and come in long, or a replacement helicopter. Play it: `node test/soak.js --play tanker squall day two 3005` (the knock comes at 5 to 10 s). Here the AI's hands fly for a person, with the same `pilot()` code as the AI pilot.
2. If a person pays the winch out only for a moment, the AI rescuer on "work" steps out, climbs in again, and so on. Seen, not counted as a fault.
3. A person's astronaut who pushes straight at a bar of the cargo frame in the docking hall (Dead Air) is held there as long as they push. The comment in js/space/climb.js (near line 124) says the racks never stop anybody. Steering round it frees them.

**Finds that were the soak's own fault, now mended there:** a basket hung on the hook for no reason (tanker storm night two 1013), a pilot who never went back to the controls (tanker squall day pilot 3020), a rig rescue cut off while it was still going on (rig squall night pilot 2005), an AI playing a hand-worked astronaut (dead squall night rescuer 3013). Each was played again and ends properly.

**Tests:** names, one-rescue (drawn in software), same.js flood and trawler storm 90 (also SOLO=1), ai-lands, needs-basket, orders-sea: pass. test/crew.js: see the end of this file.

**Not checked:** what is drawn or heard, the menus, online play. The long runs were not repeated after the fix; the rescue that found it was.
