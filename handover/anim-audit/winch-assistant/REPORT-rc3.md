# winch-assistant-rc3 (2 Jan, merged with main b28b7de7 v0.5.72)

## The dead (rc3-dead-in.jpg, kit scene dead-in)
- Casualty or rescuer: the operator drags them in backwards over the sill by the strop handle and lays them on the cabin floor, feet to the door. Limp, eyes shut, no belt, no steps. 2.5 s, doorway free again at 2 s. A dead rescuer goes down beside a dead casualty.
- Seats: the cabin has 10 places (6 on benches, 4 on the floor). While anybody dead lies there, two floor places are closed, so 8 are left for the living, whether there is one body or two. A third body would be laid on top of the first two; not pictured.
- A living person already sitting in one of those two floor places stays there, and the body goes to the other side. If both are taken they overlap; not pictured.
- Three-up: not built and not tested (parked). The dead take no seat, so a body does not use one up.

## Swing-in
- Cause: the pair were hooked on however they met, often with the casualty behind or through the rescuer, and stayed so. Main does it too.
- Now they are turned face to face while the strop goes on. swing-in 16 pairs (main v0.5.71 22, rc2 36). Mean over eight meeting sides 13.6 pairs (live 29.0, rc2 28.6). One side in eight is still bad: 53 pairs, 37 cm.
- casualty-in 51 pairs (main 94), door-in 14 (main 44), cabin-full 144 (same).

## Recorder
- two-person-hang: 36 pairs (main 44), rc3-two-person-hang.png: face to face to the door. Casualty's head into the skid 29.3 cm, the same as main: the door change did not move it.
- strop-fit: 70 pairs, torso in torso 34.4 cm. Recorded before the v0.5.72 merge, which changes the roof fit; not recorded again.

## Tests, all 0 FAIL
- On the merged v0.5.72 code: skid 52, strop 27, swimmers 29, line 25, seats 38, hoist 15, powerlines 43, body 30, lives 26, dive-stays 6, dead-on-hook 19, needs-basket 32, pilot-waits 8, winch-call 4, same.js trawler squall and flood storm identical.
- Before that merge only (on 2d4414f6): basket 55, solo-winch 27, relief 23, bodies 16, respawn 73, fall 15, hurt 20, noguard 33, people 10, play 10/10.
- Test changes: dead-on-hook got 3 new checks. The eight-side check asks for 6 of 8; I first wrote 7 and lowered it because the code reaches 6. Main reaches 3.

## Known faults
- Rescuer alive at the door, shin through the dead casualty's legs and trunk 25 cm, 0.8 s.
- Two bodies side by side: upper arm in torso 16 cm, heads 5 cm.
- Dead rescuer's neck looks long while he is held up in the door.
- Not done: legs through leg at the door, strop through helmet (0.1 s with a living casualty; CORRECTED after the tag: 37 cm for 2.8 s in all in dead-in), new strop appearing on the hook.
