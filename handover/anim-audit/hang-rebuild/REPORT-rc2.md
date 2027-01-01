# Hang rebuild rc2 - the pair (2 Jan)

FIRST LINE, kit per hang scene: wire-hang PASS, strop-alone PASS, strop-hang FAIL (16 pairs, 18.4 cm), two-up FAIL (50 pairs, 29.3 cm - 40 of them are the old carry in the water in its first 0.8 s). NOT FOR RELEASE without the owner's eye.

Branch hang-rebuild in rc-hang, on main 68c19923 (v0.5.51) + strap look C 877ceac3 + seat-controls-rc4 560d7d29 + hang-rebuild-rc1.

## What changed since rc1
1. THE PAIR. The upright hold is gone. The leg grip is a fixed hold between the two pairs of HIPS only (sim.js STRAPS.grip: the casualty's hips 36 cm lower and 64 cm in front of the rescuer's, facing; brought there at 0.6 m/s from wherever they were clipped on). Each trunk is free to lie back from the hips and does so by its own weight on its own strap (the same turn that settles one person alone, same strength). It is a hold between the two of them, so it moves neither as a whole. The rescuer's boots are held outside the casualty's hips; hook and the wire just above it cannot enter either head.
2. Swing: a drag on the pair's sideways speed, 0.55 a second, said in the code. On main the upright holds took the swing out as a side effect.
3. Casualty lifted alone: arms DOWN at their sides (reaching up for the hook put both arms through their own head); strop tied 6 cm further forward so the hook clears the face (stick 73 cm, drawn 75).
4. Slow turn carried over from two-person-lift-rc1: out on the wire the two turn slowly together; from 7 m they turn so the rescuer faces in and the casualty goes in backwards.
5. Seated exit (rc4) now ends where they hang on the 60 cm strap: hips 0.94 m under the hook and 0.53 m behind it, facing the nose.
6. Kit: wire-hang marks the held spare strop as a hold (orchestrator's ruling); new scene strop-alone.

## Numbers
Strop tool (rc2/strop/): rescuer alone 60 drawn / 60 straight; casualty alone 75/75 and 74/74; deck 70 and 51 (hook gives, as rc1); PAIR lift 54/54, strop 71/71 and 72/72. 0 cm in any head, neck, arm or trunk in all four.
KNOWN: in the pair the rescuer's strap is drawn 6 cm short of its 60 (slack: part of their weight is on the leg grip) and the strop 3-4 cm short. Fix not made (cap): the casualty about 6 cm lower in STRAPS.grip.
Pair at rest (kit strop-hang steps 0-120): face to face, both lying back about 30 degrees, hook between them in front of both faces, centres 96 cm apart, casualty's hips 36 cm lower. Only faults at rest: the rescuer's boots in the casualty's upper arms 6-8 cm and forearms about 5 cm.
hoist.js: two on the hook, thrown 3 m and 6 m aside, wound in from 15 m: 0.55 and 0.52 m of swing left (rc1 1.09 and 1.78; limits 0.75 and 1.1).

## Known faults (also on feedback\clipping-list.md)
- THROWN HARD (kit strop-hang: helicopter 3.6 m sideways in one second with 4.3 m of wire): the pair's legs fly up to about level for a second, then the casualty lies flat under an upright rescuer for about 1.5 s; settled again 3 s after the throw. In that time: rescuer's head 18.4 cm into the hook (16 steps), casualty's 13 cm (5 steps), hands and a boot 9-12 cm into the casualty. rc2/strop-hang-strip.jpg shows it (steps 150-270).
- Rescuer's boots in the casualty's arms at rest, 5-8 cm (all the way up, two-up too).
- two-up's first 0.8 s is the old carry in the water (legs through each other, 20-29 cm): not the hang, not touched.
- Card says the rescuer's legs grip trunk AND arms, one hand at the casualty's head: the legs do; the right hand is at the head only loosely (not checked by eye from the far side).
- Seat exit and entry kit scenes fail as for rc4 (seat-out 17 pairs 30 cm; door-in 46 pairs 36.4 cm).
- Door arrival: rc2/two-up-strip.jpg, steps 192-240 (wire 2.6 to 1.9 m): rescuer facing in, casualty's back to the door. Pulling them in from there was not looked at.

## Pictures opened by me
rc2/two-up-strip.jpg (final), strop-hang strip and side picture (build before the last kit run; same code), strop-alone side (earlier build of the same pose), seat-out strip (rc4). Not every review page was opened.

## Checks (final build)
0 FAIL: strop 25, hoist 15, skid 49, swimmers 29, seats 38, basket 55, solo-winch 27, line 25, dive-stays 6; same.js trawler storm 90 identical. No test changed in rc2 (rc4 changed three files, listed in the seat-controls report).
Not done: real-game stills; nothing by ear, on a controller or online.
Time: about 4.3 h (cap 4).

## For the clip-on and strap builders
Unchanged from rc1 for one rescuer: bowl 1.01 m above the hips and 0.53 m forward; chest ring 0.50 up, 0.21 forward. Strop ties are now 0.60 up, 0.34 forward, 0.14 each side (were 0.26 forward).
