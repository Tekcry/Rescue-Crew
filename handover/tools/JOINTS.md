# The joint-limit tool

Says whether a body is in a pose a person can be in. It reads the 14 joints of a body (`d.p`, the same Doll in the sea, the fire and space) from the simulation at any step and prints one line for everything past human range. The limits and their source are the table at the top of `handover/tools/joints.js`.

## Run it on your own strip (four lines)

In the page, wherever your tool already steps the game:

```js
await p.addScriptTag({ path: 'handover/tools/joints.js' });                 // once, after the game has loaded
const W = Joints.watch();                                                   // in the page, before your strip starts
W.step(people, n, d => figs.find(f => f.d === d));                          // after every step: people = the Dolls to check (S().dolls for everybody), n = the step number
console.log(W.lines().join('\n'));                                          // at the end: the JOINT lines, worst first, then "joints: N over"
```

`figs` is the list of drawn figures (`__x('figs')` in the sea, `__game.stage.figs` in the fire and in space). It may be left out: then the head's turn and the ankles are not checked in the sea and the fire. Draw the figures before each `W.step` (`draw(1/60, sim.t)` in the sea, `__game.render()` on a stage) or the "as drawn" readings are a step old.

One body at one moment, no watcher: `Joints.check(Joints.read(d)).map(f => Joints.line(f))`.

## From the command line

```
node test/joints.js                      every scripted move, the list per move, and the tool's own check of itself
node test/joints.js swim hull-climb      some moves only (SHORT=1: the ten worst of each)
node handover/tools/joints-pics.js OUT "swim#left ankle" seat-to-skid     pictures with the joint ringed: a line picked by words, or the worst three of a move
```

A new move is one entry in `MOVES` in `handover/tools/joints-moves.js`: a mission, a role, a `setup` that runs in the page, and how many steps to watch.

## What a line says

```
JOINT <who> <joint> <what> <figure> (limit <limit>) step <n>, over on <k> steps (<first> to <last>) [<mode>]
joints: N over
```

One line per body, joint and fault: the figure is the worst it got, `step` is where. `(as drawn)` marks a reading that comes from the drawn figure, because the simulation holds no direction for that part.

## What it checks

- Elbow and knee: bent backwards by more than 5 degrees, or folded past range (150 and 135).
- Shoulder: upper arm behind the body, across the chest, twisted. Hip: thigh folded up, behind, out to the side, across, twisted.
- Neck: head forward, back, to the side; turned round (as drawn, or with `Joints.read(d, { face })`).
- Wrist: in space only (the hand's direction is in the simulation there). Ankle: where the simulation gives the toes (the hull climb), otherwise as drawn.
- Spine: shoulders twisted against the hips, bent to the side.
- Every segment against its own bone (the body's own sticks), 1 cm. Hand and foot against the full length of the arm and leg, and what they are pinned to or have hold of against the same, 1 cm.
- Any joint that moves more than 8 cm in one step, seen from the body's own middle and axes.

## What it cannot measure, and how far to trust it

- **A twist is the least sure figure.** The body has no bone to carry the roll of an upper arm or a thigh, so the twist is read from which way the elbow or knee folds, against the front of the limb carried by the shortest turn from hanging down. For a limb raised near level and well out to the side this reads up to about 40 degrees more than a clinician would. Lines that say "twisted" rank last and should be looked at in a picture before they are acted on. "Bent backwards" is only said when the fold is within 30 degrees of straight the wrong way.
- With the upper arm above 120 degrees (near overhead) the elbow's direction is not judged: an arm up there can turn either way round.
- Forward bend of the spine: the torso is one stiff piece, so it shows as the hip. 25 degrees are allowed for it on top of the hip's 120.
- Forearm roll (palm up or down), fingers, and the roll of a foot (in or out) are not in the simulation and are not checked. In the sea and the fire a hand is always drawn in line with its forearm, so there is no wrist to check there.
- A whole body that jumps or spins in one step is not reported: jumps are seen from the body's own axes. Dogs are not read.
- In the scripted moves, people other than the crew who are not drawn at a step are not read at that step (the watcher itself reads whoever it is given).
- It reads joints, not surfaces: a limb through a wall or another limb is the clipping tool's job (`handover/tools/clipping.js`).
