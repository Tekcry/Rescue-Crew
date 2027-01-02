// The outfit table: what each kind of person wears and carries, as data, and the one function that builds a figure from it (class Figure, js/storm/art.js, calls it and moves what it gets).
// Each garment is a list of rows, each person is one row, and a new person or a new garment is a row, not a new branch. Usage, format and limits: handover/tools/OUTFIT.md. test/outfit.js proves that nobody looks different from before.
// It only draws: nothing here may be read by a sim.
(function () {
const INK = 0x20242c, HIVIS = 0xe8ff7a, STEEL = 0xb9c4cc, ORANGE = 0xff6a1f, RED = 0xe0312b, PALE = 0xdfe6ea, GOLD = 0xffd21f, SLATE = 0x3a4652, PI = Math.PI;
const nl = { line: false }, two = f => [f(-1), f(1)]; // nl: no outline. two: one row each side, left (-1) then right (1)

// ---- Sizes ----
// Limb thickness, in metres on a body of size 1. Bands, cuffs and boot tops are given as so much MORE than the limb they ride on, so a change of body changes them all.
// human: the approved body. human0: the body before it, for whoever is still on the old skeleton (fire, space: a skeleton without `back`).
const LIMB = { human: { up: .07, fore: .058, thigh: .09, shin: .074 }, human0: { up: .078, fore: .068, thigh: .1, shin: .085 }, dog: { up: .062, fore: .05, thigh: .068, shin: .052 } };
// A dog's legs are drawn from its flanks, not from the spine: [root joint, how much shorter, out to the side, along the spine, down from it]
const FLANK = { fore: ['s', .22 / .34, .04, .01, .12], hind: ['h', .22 / .36, .05, .04, .13] };
const BONES = [['up', 's', 'e', 0], ['fore', 'e', 'a', 1], ['thigh', 'h', 'k', 0], ['shin', 'k', 'f', 1]]; // [limb, from joint, to joint, which of the two lengths (d.D.arm or d.D.leg)]

// ---- Pieces ----
// A row is one drawn piece: [shape, sizes, colour, where, more]. Everything is in metres on a body of size 1, in the frame of what it is fixed to (trunk, head, hand or foot).
//   shape and sizes: 'rbox' [wide, high, deep, corner] | 'ball' [r, (faces round, faces down)] | 'rod' [r at the bottom, long, (r at the top), (faces)] | 'pill' [r, long]
//                    | 'torus' [R, r, faces, faces] | 'mask' [part: 0 frame, 1 skirt rim, 2 glass, 3 skirt back to the face] (the swimmers' dive mask: Art.mask) | 'helm' [r, in front of the ear, behind it from, to, how far down over it, swell, its width, and for the edge roll its thickness] (the aircrew helmet shell: Art.helm) | 'dome' [r, faces, faces, start round, how far round, start down, how far down] (part of a ball)
//   colour: a number, or the name of one of the person's own colours ('suit', 'leg', 'skin', 'glove', 'boot', 'band', 'hat', 'hair'), or one the kit sets ('cuff', 'strap', 'loop', 'sole'),
//           or ['shade', name, k, (k when the cloth is white)]: that colour made darker or lighter.
//   where: [x, y, z]; x may be ['side', x] for something on the outside of each hand.
//   more: { rot, size, line: false (no outline), cast: false (no shadow), as: 'name' (the figure keeps hold of it: this.name), keep: true (never merged: it is shown and hidden),
//           raw: [x, y, z] (not scaled with the body; as the game has it today), mat: { double } | { glass: opacity, double, noDepth } | { basic } }
// A ring round a limb is [limb, how much thicker than the limb, how tall, colour, how far along it]: along is metres from the middle, or [which length, times, plus].
const BANDS = {
  turnout0: [['fore', .006, .045, HIVIS, ['fa', .5, -.1]], ['shin', .007, .05, HIVIS, ['sh', .5, -.13]], ['up', .006, .045, HIVIS, 0]], // the same on the old skeleton, over the old boot
  turnout: [['fore', .006, .045, HIVIS, ['fa', .5, -.1]], ['shin', .007, .044, HIVIS, ['sh', .5, -.133]], ['up', .006, .045, HIVIS, 0]], // reflective bands on a turnout coat and trousers
  suitRings: [['up', .006, .06, 'band', 0], ['fore', .005, .03, STEEL, .02], ['thigh', .006, .06, 'band', -.04], ['shin', .005, .03, STEEL, .02]], // a pressure suit: the wearer's colour, and the rings of its joints
  rescue: [['up', .007, .05, PALE, -.02]], loops: [['thigh', .008, .035, RED, ['th', -.5, .12]]], vestLoops: [], // arm bands; the plain harness's leg loops; the crew's own are not rings: js/vest.js
  kneePads: [], // not a ring any more: see KNEE
  hems: [['shin', .008, .045, ['shade', 'leg', .72], ['sh', .5, -.135]]], // trouser hems, over the top of the boot's cuff
  suitHems: [['shin', .008, .045, ['shade', 'leg', .72], ['sh', .5, -.07]]] // the same over a suit's boot
};
const HANDS = {
  hand: [['ball', [.092], 'glove', null, { size: [1, 1.08, .9] }], ['ball', [.042], 'glove', [['side', .068], .03, -.055], nl], ['rod', [['fore', .015], .06, ['fore', .015], 12], 'cuff', [0, .105, 0], nl]], // palm, thumb, cuff
  paw: [['ball', [.07], 'glove']]
};
// A swimmer's knee pads: a group at the knee joint, turned each frame by the figure's update so the pad faces where the knee points. Rows as elsewhere; 'strap' is the band round the back of the knee, as much wider than the thigh as given.
const KNEE = [['ball', [1, 18, 12], SLATE, [0, 0, -.062], { line: false, size: [.06, .076, .046] }], ['ball', [1, 18, 12], INK, [0, 0, -.06], { line: false, size: [.073, .09, .042] }], ['strap', [['thigh', .005]], INK, null, nl]];
const FEET = {
  boots: [['boot1', [0], 'boot']], // boot 1, the rounded work boot (Art.boot1: boot, sole, shaft and cuff in one row; [1] adds a firefighter's reflective strip)
  suitBoots: [['rbox', [.15, .13, .28, .055], 'boot', [0, 0, -.07]], ['rbox', [.165, .04, .3, .015], 0x4a5260, [0, -.062, -.07], nl], ['rod', [['shin', .013], .05, ['shin', .013], 12], ['shade', 'boot', 1.45], [0, .085, .01], nl]], // a suit's boot, and the station's: boot, sole, top
  fireBoots: [['boot1', [1], 'boot']],
  fireBoots0: [['rbox', [.15, .13, .28, .055], 'boot', [0, 0, -.07]], ['rbox', [.165, .04, .3, .015], 0x15181d, [0, -.062, -.07], nl], ['rod', [['shin', .013], .05, ['shin', .013], 12], ['shade', 'boot', 1.6], [0, .085, .01], nl], ['rbox', [.155, .03, .1, .01], HIVIS, [0, .03, -.175], nl]], // the old skeleton's firefighter boot: the fire mission keeps it until its own fitting
  swimBoots0: [['rbox', [.15, .13, .28, .055], INK, [0, 0, -.07]], ['rbox', [.165, .04, .3, .015], 0x4a5260, [0, -.062, -.07], nl], ['rod', [['shin', .013], .05, ['shin', .013], 12], ['shade', INK, 1.45], [0, .085, .01], nl]],
  fins0: [['rbox', [.15, .1, .2, .045], INK, [0, 0, -.03]], ['rbox', [.23, .035, .34, .016], 'boot', [0, -.03, -.26]]], // the old fin (old skeleton): foot pocket and blade
  fins: [['finA', [], 'boot']], // fin A (js/fin.js), worn over boot 1
  swimBoots: [['boot1', [0], INK]], // a swimmer's boots, shown when the fins are off
  paw: [['ball', [.07], 'glove']]
};
const TORSO = {
  trunk: [['rbox', [.42, .36, .27, .12], 'suit', [0, .37, 0]], ['rbox', [.35, .3, .25, .11], 'leg', [0, .07, 0]], ['rbox', [.36, .06, .27, .025], INK, [0, .2, 0], nl], ['rod', [.075, .16], 'skin', [0, .57, 0], nl]], // chest, hips, belt, neck
  vestTrunk: [['rbox', [.42, .36, .27, .12], 'suit', [0, .37, 0]], ['rbox', [.35, .3, .25, .11], 'leg', [0, .07, 0]], ['rod', [.075, .16], 'skin', [0, .57, 0], nl]], // the same without the belt: the vest has its own
  // the crew's survival vest with its belt and pack (one row: js/vest.js), the chest ring, and the radio with its aerial and lamp
  vest: [['vest', []], ['torus', [.035, .012, 6, 12], PALE, [0, .42, -.16], nl], ['rbox', [.08, .112, .05, .0245], INK, [-.125, .46, -.155], nl], ['pill', [.008, .09], INK, [-.15, .56, -.15], nl], ['ball', [.016, 8, 6], 0xff4a3a, [-.105, .5, -.185], { line: false, mat: { basic: true } }]],
  buckle: [['rbox', [.075, .055, .02, .008], 0xc9ced6, [0, .2, -.137], nl]],
  // a firefighter's turnout coat, its reflective bands, the straps and the air set on the back
  turnout: [['rbox', [.46, .1, .32, .04], 'suit', [0, .13, 0]], ['rbox', [.465, .055, .325, .02], HIVIS, [0, .13, 0], nl], ['rbox', [.465, .055, .325, .02], HIVIS, [0, .33, 0], nl], ['rbox', [.05, .34, .3, .02], INK, [.13, .4, 0], nl], ['rbox', [.05, .34, .3, .02], INK, [-.13, .4, 0], nl],
    ['pill', [.1, .34], GOLD, [0, .34, .24]], ['rbox', [.26, .06, .08, .02], INK, [0, .25, .16], nl]],
  // the hard top of a pressure suit, the box on the chest that runs it, and the pack that keeps them alive
  pressure: [['rbox', [.5, .4, .34, .13], 'suit', [0, .36, 0]], ['rbox', [.42, .12, .3, .05], STEEL, [0, .1, 0], nl], ['rbox', [.42, .5, .2, .06], 'suit', [0, .36, .24]], ['rbox', [.3, .1, .03, .012], 'band', [0, .5, .345], nl], ['rbox', [.36, .06, .03, .012], 0x9aa6af, [0, .2, .345], nl], ['rbox', [.2, .13, .08, .02], SLATE, [0, .3, -.18], nl],
    ...[-.055, 0, .055].map(x => ['rbox', [.03, .03, .02, .006], x ? PALE : 0xff6a3a, [x, .32, -.225], nl]), ['torus', [.17, .03, 6, 18], STEEL, [0, .6, 0], { rot: [PI / 2, 0, 0], line: false }]],
  // a shirt: waistband, collar, buttons and a pocket
  shirt: [['rbox', [.44, .05, .285, .02], 'leg', [0, .24, 0], nl], ...two(s => ['rbox', [.11, .05, .07, .018], ['shade', 'suit', 1.25, .85], [s * .075, .545, -.105], { line: false, rot: [0, 0, s * -.45] }]),
    ...[.31, .39, .47].map(y => ['ball', [.017, 8, 6], ['shade', 'suit', .6], [0, y, -.137], nl]), ['rbox', [.1, .09, .016, .006], ['shade', 'suit', .86], [.115, .43, -.134], nl]],
  // the lifejackets (js/jacket.js): a ship's passenger jacket, and the cheap foam block a few ashore put on over their shirt
  lifejacket: [['jacket', 'E']], foamBlock: [['jacket', 'A']],
  // a rescue harness: shoulder straps, waist strap, lifting ring, radio with its aerial and lamp, a pouch at the hip and a pack on the back of the belt
  harness: [...two(s => ['rbox', [.055, .42, .3, .02], 'strap', [s * .12, .36, 0], nl]), ['rbox', [.44, .06, .3, .025], 'strap', [0, .27, 0], nl], ['torus', [.035, .012, 6, 12], PALE, [0, .42, -.16], nl],
    ['rbox', [.085, .11, .055, .018], INK, [-.125, .46, -.155], nl], ['pill', [.008, .09], INK, [-.15, .56, -.15], nl], ['ball', [.016, 8, 6], 0xff4a3a, [-.105, .5, -.185], { line: false, mat: { basic: true } }],
    ['rbox', [.11, .1, .05, .015], 'strap', [.12, .14, -.14], nl], ['rbox', [.3, .16, .05, .02], INK, [0, .1, .15], nl]],
  // what a swimmer carries: two spare strops (js/strop.js) hung from the belt at the back, the flare pistol in its holster at the right, a rescue knife handle down on the chest strap
  swimmerKit: [...[-.06, .06].map(x => ['strop', [], null, [x, .165, .192]]),
    ['rbox', [.045, .13, .11, .015], INK, [.232, .1, 0], nl], ['rbox', [.034, .05, .15, .01], ORANGE, [.24, .185, -.015], { line: false, as: 'pistol', keep: true }],
    ['rbox', [.034, .13, .026, .008], INK, [-.1, .43, -.165], nl], ['rbox', [.03, .055, .03, .008], 0xf2c230, [-.1, .52, -.165], nl]],
  crashAxe: [['rbox', [.03, .32, .034, .012], 0x8a5a2b, [.255, -.02, .1], nl], ['rbox', [.034, .09, .11, .008], 0xd6332a, [.255, .12, .13], nl], ['rbox', [.03, .09, .02, .004], 0xc9ced3, [.255, .12, .19], nl]], // in a loop behind the right hip, head up
  dogBody: [['pill', [.17, .42], 'suit', [0, .28, 0]]],
  dogJacket: [['rbox', [.38, .3, .4, .12], ORANGE, [0, .36, 0]], ['rbox', [.4, .06, .42, .02], 0xffffff, [0, .36, 0], nl]], // a dog's lifejacket
  dogCollar: [['rbox', [.3, .05, .34, .02], 0xd8332a, [0, .5, -.02], nl]],
  dogTail: [['pill', [.035, .26], 'suit', [0, -.12, .18], { as: 'tail', keep: true }]]
};
const IN_HAND = ['rbox', [.034, .05, .15, .01], ORANGE, null, nl]; // the flare pistol when it is drawn: it rides on the whole figure, not the trunk
// What every head has. The face (eyes, nose, ears, brows, mouth) is built by face() below; hats and hair are rows.
const HEAD = {
  skull: [['ball', [.235], 'skin', [0, 0, 0], { size: [1, 1.04, .96] }]],
  dogSkull: [['ball', [.19], 'skin', [0, 0, 0], { size: [1, .95, 1] }]],
  dressing: [['rod', [.243, .075, .243, 14], 0xf4f2ea, [0, .075, 0], { size: [1, 1, .97], line: false }], ['ball', [.04], 0xc2332b, [.15, .08, .17], { size: [1, 1, .5], line: false }]], // round a hurt head, and it has bled through
  dogFace: [['rbox', [.17, .13, .2, .06], 0xfff0dc, [0, -.06, -.2]], ['ball', [.045], INK, [0, -.01, -.31], nl], ...two(s => ['rbox', [.05, .22, .13, .024], 0x7d4520, [s * .19, .02, .02], { rot: [0, 0, s * .25], as: 'ears', keep: true }]), ['rbox', [.07, .1, .02, .009], 0xff7d8a, [0, -.15, -.27], nl]]
};
// The shell of an aircrew helmet (reference HGU-56/P): it widens over the ears, where it comes down over each ear as one piece and swells over the ear cup inside it (FR, BK: how far forward and back of the ear, EAR: how far down); edge roll all the way round its edge, stripe, vent slots, rear adjuster, reflective patch, chin strap with cup and buckle
const HELM = [.282, .5, .5, 1.2, 2.3, .11, .42], shell = stripe => [['helm', HELM, 0xf4f6f4, [0, .035, .03], { rot: [.42, 0, 0], mat: { double: true } }], ['helm', [...HELM, .014], INK, [0, .035, .03], { line: false, rot: [.42, 0, 0] }], ['torus', [.284, .01, 6, 18, 2.2], stripe, [0, .035, .03], { line: false, rot: [0, 1.5708, .47], size: [1, 1, 3.5] }],
  ...[-1, 0, 1].map(s => ['rbox', [.018, .02, .07, .006], INK, [s * .096, s ? .28 : .299, -.076], { line: false, rot: [-.38, 0, s * -.33] }]), ['rod', [.035, .03, .035, 10], INK, [0, -.023, .309], { line: false, rot: [1.776, 0, 0] }], ['rbox', [.12, .05, .012, .005], 0xdfe6ea, [0, .12, .3], { line: false, rot: [-.305, 0, 0] }],
  ['torus', [.243, .011, 6, 18, PI], INK, [0, -.012, -.02], { line: false, rot: [0, 0, PI] }], ['rbox', [.09, .035, .07, .015], INK, [0, -.252, -.03], { line: false }], ['rbox', [.03, .04, .018, .006], 0x8a94a0, [.154, -.2, -.02], { line: false, rot: [0, 0, .69] }]];
// Hats, helmets, hair and beards. ears: false hides the ears under it; brow: the colour of the eyebrows; mouth: where the mouth goes when a beard moves it
const HATS = {
  fireHelmet: { ears: false, rows: [['dome', [.28, 20, 12, 0, PI * 2, 0, 1.6], 'hat', [0, .07, .03], { mat: { double: true } }], ['rod', [.34, .03, .37, 22], 'hat', [0, .09, .05], { size: [1, 1, 1.12] }], ['rbox', [.06, .07, .5, .02], 'hat', [0, .34, .04], nl], ['rbox', [.15, .15, .04, .015], 0xfff3cf, [0, .2, -.27], { line: false, rot: [-.25, 0, 0] }],
    ['rbox', [.36, .24, .1, .05], 0x9fe6ff, [0, .0, -.215], { line: false, cast: false, mat: { glass: .3 } }], ['rbox', [.16, .13, .13, .05], INK, [0, -.14, -.22], nl]] }, // brimmed helmet, face mask and its hose
  softCap: { rows: [['dome', [.255, 16, 10, 0, PI * 2, 0, 1.8], 0xf4f6f4, [0, .02, .035], { rot: [.5, 0, 0], mat: { double: true } }], ['rbox', [.05, .3, .06, .02], SLATE, [0, .2, .06], { line: false, rot: [.5, 0, 0] }], ...two(s => ['rod', [.075, .05, .075, 10], SLATE, [s * .245, -.02, .02], { line: false, rot: [0, 0, 1.57] }]), ['rod', [.009, .16, .009, 5], SLATE, [.17, -.11, -.16], { line: false, rot: [1.2, 0, .5] }]] }, // worn under a space helmet, with the headset
  bubble: { ears: false, rows: [['dome', [.32, 20, 14, 0, PI * 2, 0, 2.3], 'suit', [0, .02, .04], { rot: [1.3, 0, 0], mat: { double: true } }], ['dome', [.3, 18, 10, PI * .5 - 1.15, 2.3, .85, 1.35], 0xffd98a, [0, .02, .0], { line: false, cast: false, rot: [0, PI, 0], mat: { glass: .3, double: true, noDepth: true } }],
    ...two(s => [['rbox', [.08, .09, .13, .02], SLATE, [s * .31, .12, -.02], nl], ['rod', [.03, .02, .03, 10], 0xfff6d8, [s * .31, .12, -.092], { line: false, rot: [1.57, 0, 0], mat: { basic: true } }]]).flat()] }, // a big round helmet behind a gold visor, a lamp each side
  swimHelmet: { ears: false, browZ: -.185, rows: [...shell(RED), ['mask', [2], 0xe4f7ff, [0, 0, 0], { line: false, cast: false, mat: { glass: .2, double: true } }], ['mask', [0], INK, [0, 0, 0], nl], ['mask', [1], 0x30363f, [0, 0, 0], { line: false, mat: { double: true } }], ['mask', [3], 0x30363f, [0, 0, 0], { line: false, mat: { back: true } }], ['mask', [3], 'skin', [0, 0, 0], nl],
    ['torus', [.304, .008, 6, 28, PI + 1.4], INK, [0, .035, .03], { line: false, rot: [1.5708, 0, -.7], size: [1, 1, 2.2] }], ...two(s => [['rbox', [.016, .035, 0.098, .006], INK, [s * 0.196, .035, -0.188], { line: false, rot: [0, s * 1.03, 0] }], ['rbox', [.02, .046, .03, .006], SLATE, [s * 0.159, .035, -0.210], { line: false, rot: [0, -s * 0.84, 0] }]]).flat(), ['rbox', [.05, .05, .02, .006], 0x8a94a0, [0, .035, .338], nl], ...two(s => ['rbox', [.034, .046, .02, .006], 0x8a94a0, [s * .249, .035, .204], { line: false, rot: [0, s * .96, 0] }]), ['rbox', [0.01, 0.088, 0.09, 0.004], SLATE, [-0.319, 0.05, -0.01], { line: false }], ['rbox', [0.068, 0.022, 0.09, 0.006], SLATE, [-0.29, 0.085, -0.01], { line: false }], ['rod', [0.031, 0.014, 0.031, 12], SLATE, [-0.327, -0.012, -0.04], { line: false, rot: [1.5708, 0, 0] }], ['rod', [0.031, 0.014, 0.031, 12], SLATE, [-0.327, -0.012, 0.02], { line: false, rot: [1.5708, 0, 0] }], ['rod', [0.025, 0.13, 0.025, 12], GOLD, [-0.327, -0.012, -0.02], { line: false, rot: [1.5708, 0, 0] }], ['rod', [0.0265, 0.01, 0.0265, 12], INK, [-0.327, -0.012, -0.068], { line: false, rot: [1.5708, 0, 0] }], ['rod', [0.0265, 0.01, 0.0265, 12], INK, [-0.327, -0.012, 0.038], { line: false, rot: [1.5708, 0, 0] }], ['rod', [0.035, 0.06, 0.035, 12], INK, [-0.327, -0.012, -0.115], { line: false, rot: [1.5708, 0, 0] }], ['rod', [0.028, 0.008, 0.028, 12], 0xeef4ff, [-0.327, -0.012, -0.146], { line: false, rot: [1.5708, 0, 0], mat: { basic: true } }], ['rbox', [0.014, 0.008, 0.022, 0.003], 0xfff2c0, [-0.327, -0.039, -0.07], { line: false, mat: { basic: true } }], ['ball', [0.009], 0xff3020, [-0.327, -0.012, 0.047], { line: false, mat: { basic: true } }]], lamp: [-0.327, -0.012, -0.152] }, // with a single-lens dive mask (glass, frame, soft skirt: Art.mask), a buckle each side, its strap round the outside of the shell with its keeper at the back and a clip each side behind the ear, and a helmet torch (Adalit L-30 kind) in a bracket on the wearer's left side of the shell; lamp: where its beam leaves from
  flightHelmet: { ears: false, browZ: -.185, rows: [...shell(ORANGE), ['pill', [.012, .16], INK, [.13, -.13, -.22], { rot: [0, 0, 1.2], line: false }]] }, // with a microphone
  skipper: { brow: 0xf4f4f0, mouth: [0, -.12, -.215], rows: [['rbox', [.34, .2, .16, .07], 0xf4f4f0, [0, -.17, -.12]], ['rod', [.24, .12, .29, 18], 0xf4f6f4, [0, .24, .02]], ['rod', [.245, .06, .245, 18], 0x22305a, [0, .165, .02], nl], ['rbox', [.3, .03, .16, .013], 0x1b2238, [0, .15, -.24], { rot: [.25, 0, 0] }]] }, // white beard and a peaked cap
  deckhand: { rows: [['dome', [.255, 18, 10, 0, 6.3, 0, 1.5], 0x2b3a55, [0, .06, .02], { rot: [.2, 0, 0] }], ['torus', [.235, .035, 8, 20], 0x3d4f7a, [0, .09, .02], { rot: [1.75, 0, 0] }]] }, // woolly hat
  bosun: { rows: [...[0, 1, 2, 3, 4].map(i => ['ball', [.1], 0x2a1c14, [Math.sin(i * 1.257) * .15, .19, .04 + Math.cos(i * 1.257) * .13], nl]), ['ball', [.2], 0x2a1c14, [0, .13, .06]], ['torus', [.225, .03, 8, 20], GOLD, [0, .1, .01], { rot: [1.75, 0, 0], line: false }]] }, // curls and a headband
  cadet: { rows: [['rod', [.25, .09, .22, 18], 0xffffff, [0, .19, .02]], ['ball', [.1], 0xe0872f, [0, .02, .24]], ...two(s => ['ball', [.085], 0xe0872f, [s * .2, .02, .08], nl])] },
  stoker: { rows: [['rbox', [.36, .16, .18, .07], 0x6b3f22, [0, -.17, -.1]], ['dome', [.25, 18, 10, 0, 6.3, 0, 1.4], 0x6d7680, [0, .07, .02]], ['rbox', [.26, .03, .16, .013], 0x59636e, [0, .13, -.22], { rot: [.2, 0, 0] }]] }, // beard and flat cap
  mate: { rows: [['ball', [.245], 0x3a2418, [0, .07, .05], { size: [1.04, .92, 1] }], ['ball', [.12], 0x3a2418, [0, .3, .1]]] }, // hair in a bun
  medic: { rows: [['ball', [.245], 0xd9d3c4, [0, .07, .05], { size: [1.03, .9, 1] }], ...two(s => ['torus', [.0755, .0055, 6, 20], INK, [s * .085, .03, -.222], nl])] }, // grey hair and glasses
  cook: { rows: [['rod', [.2, .14, .22, 18], 0xffffff, [0, .25, .03]], ['ball', [.25], 0xffffff, [0, .36, .03], { size: [1, .5, 1] }], ...two(s => ['ball', [.07], 0x3b2a20, [s * .22, -.02, .06], nl])] }, // chef's hat
  short: { rows: [['dome', [.25, 18, 10, 0, 6.3, 0, 1.35], 'hair', [0, .05, .03], { rot: [.25, 0, 0] }]] },
  long: { rows: [['ball', [.25], 'hair', [0, .06, .06], { size: [1.04, .95, 1] }], ['rbox', [.4, .34, .14, .06], 'hair', [0, -.14, .17]]] },
  cap: { rows: [['dome', [.255, 18, 10, 0, 6.3, 0, 1.3], 'hat', [0, .07, .02], { rot: [.15, 0, 0] }], ['rbox', [.3, .03, .2, .013], 'hat', [0, .13, -.27], { rot: [.15, 0, 0] }]] },
  police: { rows: [['rod', [.27, .1, .25, 18], 0x1b2238, [0, .22, .02]], ['rod', [.252, .05, .252, 18], 0xf4f6f4, [0, .16, .02], nl], ['rbox', [.3, .03, .16, .013], 0x10131c, [0, .14, -.24], { rot: [.25, 0, 0] }], ['rbox', [.07, .06, .02, .008], GOLD, [0, .23, -.25], nl]] },
  engineer: { rows: [['dome', [.27, 18, 10, 0, 6.3, 0, 1.45], GOLD, [0, .07, .02]], ['rod', [.3, .035, .3, 20], GOLD, [0, .1, -.03]], ['rbox', [.2, .06, .06, .025], 0x3b2a20, [0, -.075, -.23], nl]] } // hard hat and moustache
};

// ---- People ----
// One row a person: their colours, what is on their head, and the kit they are in when nothing says otherwise.
// kit: 'rescue' (the crew: harness; swimmer's gear when a player is in it) | 'survivor' (lifejacket) | 'civilian' (harness if wet, shirt if dry) | 'turnout' | 'pressure' | 'station' (space crew indoors) | 'dog'
const P = (kit, suit, leg, skin, glove, boot, o) => ({ kit, suit, leg, skin, glove, boot, ...o });
const sea = (suit, leg, skin, glove, head) => P('survivor', suit, leg, skin, glove, 0x222831, head ? { head } : null), fire = (coat, hat, skin = 0xf0b48a) => P('turnout', coat, coat, skin, INK, INK, { hat, head: 'fireHelmet' });
const walker = (band, skin) => P('pressure', 0xf1f3f4, 0xf1f3f4, skin, 0xc9d2d8, 0xaab5bd, { band, hair: 0x3b2a20, head: 'bubble', bare: 'softCap' }), astro = (c, leg, skin, head, hair) => P('station', c, leg, skin, skin, 0x4a5663, { head, hair, hat: hair });
const civ = (suit, leg, skin, head, hair, boot = 0x222831, o) => P('civilian', suit, leg, skin, skin, boot, { head, hair, hat: hair, ...o });
const PEOPLE = {
  // the crew. All five swimmers wear the same helmet (owner, 31 Dec)
  swimmer: P('rescue', 0xffcf1f, 0xffcf1f, 0xf0b48a, INK, 0xff5a1f, { head: 'swimHelmet' }), swimmer2: P('rescue', 0xff7a3c, 0xff7a3c, 0x8d5a3a, INK, 0xffcf1f, { head: 'swimHelmet' }), swimmer3: P('rescue', 0x35c3b0, 0x35c3b0, 0xf6c6a2, INK, 0xff5a1f, { head: 'swimHelmet' }),
  swimmer4: P('rescue', 0xe86a9a, 0xe86a9a, 0xb8774a, INK, 0xffcf1f, { head: 'swimHelmet' }), swimmer5: P('rescue', 0x9be564, 0x9be564, 0xe0a47c, INK, 0xff5a1f, { head: 'swimHelmet' }),
  pilot: P('rescue', 0x33507d, 0x33507d, 0xc98a5e, INK, INK, { head: 'flightHelmet' }), crew: P('rescue', 0x33507d, 0x33507d, 0xf0b48a, INK, INK, { head: 'flightHelmet' }),
  // people at sea and on the rig
  skipper: sea(0xd8332a, 0x2b3a55, 0xf2b08c, 0xf2b08c, 'skipper'), deckhand: sea(0x1aa79c, 0x3d4f7a, 0x8d5a3a, 0x8d5a3a, 'deckhand'), cook: sea(0xfafafa, 0x50586a, 0xf6c6a2, 0xf6c6a2, 'cook'), engineer: sea(0x7d56d6, 0x7d56d6, 0xb97a50, 0xb97a50, 'engineer'),
  bosun: sea(0x2f9e52, 0x2b3a55, 0x7a4a2e, 0x7a4a2e, 'bosun'), cadet: sea(0x3f7fe0, 0x3f7fe0, 0xf6c6a2, 0xf6c6a2, 'cadet'), stoker: sea(0x9a6a3c, 0x4a3b34, 0xe0a37c, 0x3b2a20, 'stoker'), mate: sea(0xe25fa0, 0x3a4660, 0xb97a50, 0xb97a50, 'mate'),
  medic: sea(0xbfe8ea, 0xbfe8ea, 0xf0b48a, 0xf4f6f4, 'medic'), purser: sea(0x23304f, 0x23304f, 0xe0a37c, 0xe0a37c), oiler: sea(0x5b6470, 0x3b424c, 0x8d5a3a, INK), painter: sea(0xf2e6c8, 0xb8d8e8, 0xf0b48a, 0xf0b48a),
  welder: sea(0xc97b2a, 0x5a4632, 0x7a4a2e, 0xd9c08a), sparky: sea(0xf0a020, 0x2f4a6b, 0xf0b48a, 0xd9c08a), driller: sea(0xb8352c, 0xb8352c, 0xc98a5e, 0xd9c08a), roughneck: sea(0x2c6fb0, 0x2c6fb0, 0x7a4a2e, 0xd9c08a),
  derrick: sea(0x3f8f7a, 0x33413e, 0xf6c6a2, INK), tester: sea(0xd0d6dc, 0x55657a, 0x8d5a3a, INK), diver: P('survivor', INK, INK, 0xe0a37c, 0xff5a1f, 0xffcf1f),
  dog: P('dog', 0xb9733a, 0xb9733a, 0xb9733a, 0xfff0dc, 0xfff0dc),
  // the town and the street (js/scenery.js)
  civ1: civ(0xd8563a, 0x33507d, 0xf0b48a, 'short', 0x3b2a20), civ2: civ(0x4a8fc7, 0x2b3a55, 0x8d5a3a, 'long', 0x20160f), civ3: civ(0xf2e6c8, 0x5a4632, 0xf6c6a2, 'cap', 0xb0533f), civ4: civ(0x5a9a6a, 0x3b424c, 0xb97a50, 'short', 0x1c140e),
  civ5: civ(0xe0b23b, 0x50586a, 0xe0a37c, 'long', 0xc98a3c), civ6: civ(0x7d56d6, 0x23304f, 0x7a4a2e, 'bosun', 0), civ7: civ(0x9aa3ad, 0x3a4660, 0xf0b48a, 'medic', 0), civ8: civ(0xe25fa0, 0x6b5a8a, 0xf6c6a2, 'mate', 0),
  civ9: civ(0x2f4a6b, 0x8a7a5c, 0xc98a5e, 'cap', 0x2f6a3a), civ10: civ(0xfafafa, 0x33413e, 0x8d5a3a, 'short', 0x6d7680), civ11: civ(0x3f8f7a, 0x20242c, 0xe0a37c, 'long', 0x7d4520), civ12: civ(0xc97b2a, 0x2b3a55, 0xf0b48a, 'deckhand', 0),
  police: civ(0x1b2238, 0x1b2238, 0xe0a37c, 'police', 0x1b2238, 0x222831, { band: HIVIS }), police2: civ(0x1b2238, 0x1b2238, 0x7a4a2e, 'police', 0x1b2238, 0x222831, { band: HIVIS }),
  para: civ(0x2f7d5a, 0x2f7d5a, 0xf6c6a2, 'short', 0xc98a3c, 0x222831, { band: HIVIS }), para2: civ(0x2f7d5a, 0x2f7d5a, 0x8d5a3a, 'mate', 0, 0x222831, { band: HIVIS }),
  // the fire (js/fire/art.js): two trucks' crews, and the people in the building
  fire1: fire(0xd9a441, GOLD), fire2: fire(0xc98a35, RED, 0x8d5a3a), fire3: fire(0xb99a66, 0xf4f6f4, 0xf6c6a2), fire4: fire(0x8a7a5c, 0x3f7fe0, 0xb97a50),
  fire5: fire(0x5d5a52, 0xff8a2a, 0xb97a50), fire6: fire(0x6b6252, 0x2f9e5a, 0xf6c6a2), fire7: fire(0x4f5560, 0xf4f6f4, 0x8d5a3a), fire8: fire(0x74664e, INK, 0xf0b48a),
  nan: P('civilian', 0xb58ad6, 0x6b5a8a, 0xf6c6a2, 0xf6c6a2, 0xe25fa0, { head: 'medic' }), student: P('civilian', 0x2f9e52, 0x33507d, 0x7a4a2e, 0x7a4a2e, 0xf4f6f4, { head: 'bosun' }), teacher: P('civilian', 0xe25fa0, 0x3a4660, 0xb97a50, 0xb97a50, 0x222831, { head: 'mate' }),
  plumber: P('civilian', 0x3f7fe0, 0x3f7fe0, 0x8d5a3a, 0x8d5a3a, 0x7d4520, { head: 'deckhand' }), nurse: P('civilian', 0x7fd6cf, 0x7fd6cf, 0xe0a37c, 0xe0a37c, 0xffffff, { head: 'mate' }), neighbour: P('civilian', 0xf2e6c8, 0x5b6470, 0xf0b48a, 0xf0b48a, 0x7d4520),
  gardener: P('civilian', 0x9a6a3c, 0x2f6a3a, 0xe0a37c, 0xe0a37c, 0x2f6a3a, { head: 'stoker' }), baker: P('civilian', 0xfafafa, 0x50586a, 0xf0b48a, 0xf0b48a, 0x222831, { head: 'cook' }),
  // space (js/space/art.js): the four who go outside and the one adrift, and the station's crew
  walker1: walker(0xffc21f, 0xf0b48a), walker2: walker(0x3fa8f0, 0x8d5a3a), walker3: walker(0xff7fbf, 0xf6c6a2), walker4: walker(0x7fd04a, 0xb97a50), drifter: walker(0xff5a2a, 0xb97a50),
  astro1: astro(0xd8563a, 0x8a6f52, 0xf6c6a2, 'long', 0x7d4520), astro2: astro(0x3f8f7a, 0x33413e, 0x8d5a3a, 'short', 0x1c140e), astro3: astro(0xe0b23b, 0x50586a, 0xf0b48a, 'cap', 0x2f4a6b), astro4: astro(0x7d56d6, 0x3a3a52, 0x7a4a2e, 'bosun', 0),
  astro5: astro(0xe25fa0, 0x3a4660, 0xe0a37c, 'mate', 0), astro7: astro(0x4a7a3a, 0x2f3a2a, 0xe0a37c, 'cap', 0x8a2f22), astro6: astro(0x5b8fb0, 0x2b3a55, 0xb97a50, 'long', 0x20160f)
};

// The same people as the rest of the game asks for them (Art.LOOK): their colours, and which of the crews or rescues they belong to. Worked out from the table, so a person is one row
const LOOK = Object.fromEntries(Object.entries(PEOPLE).map(([k, P]) => { const { kit, bare, ...L } = P; void bare; if (kit === 'survivor' || kit === 'dog') L.vest = 1; if (kit === 'turnout') L.fire = 1; if (kit === 'pressure') L.space = 2; if (kit === 'station') L.space = 1; return [k, L]; }));

// ---- What a person is wearing now ----
// From the person's row and what the rescue says of them (d.own: a player or an AI crew member is in it; d.dry; d.dog; d.hurt; d.nohat; d.axe; d.own.strops: carries a swimmer's gear).
// These are today's rules, as class Figure has them. o.wear replaces any part of the answer: that is how a new scenario dresses someone its own way.
function wear(d, o = {}) {
  const L = o.person || PEOPLE[d.look], own = !!d.own, hat = L.kit === 'pressure' && d.nohat ? L.bare : L.head, H = HATS[hat] || {};
  if (d.dog) return { name: d.dry ? 'dog, dry' : 'dog', body: 'dog', fat: 1, bands: [], hands: 'paw', feet: 'paw', torso: ['dogBody', d.dry ? 'dogCollar' : 'dogJacket', 'dogTail'], head: ['dogSkull', ...(d.hurt ? ['dressing'] : []), 'dogFace'], hat: null, ears: false, col: {}, ...o.wear };
  const fire = L.kit === 'turnout', suit = L.kit === 'pressure', space = suit || L.kit === 'station', crew = own && !fire && !space, gear = own && d.own.strops !== undefined, was = !d.D.back; /* was: still on the old skeleton, which keeps the old boot */
  const top = fire ? 'turnout' : suit ? 'pressure' : d.dry ? 'shirt' : L.kit === 'survivor' ? 'lifejacket' : L.kit === 'rescue' ? 'vest' : 'harness';
  return { name: (fire ? 'firefighter' : suit ? 'pressure suit' + (d.nohat ? ', helmet off' : '') : (crew ? (hat === 'flightHelmet' ? 'flight crew' : 'rescue swimmer') + ', ' : '') + top) + (gear ? ' + swimmer\'s gear' + (d.axe ? ' + axe' : '') : ''),
    body: 'human', fat: suit ? 1.27 : 1, bands: fire ? [was ? 'turnout0' : 'turnout'] : suit ? ['suitRings'] : crew ? ['rescue', L.kit === 'rescue' ? 'vestLoops' : 'loops', 'kneePads'] : space || was ? ['suitHems'] : ['hems'], hands: d.D.back ? 'hand1' : 'hand', /* hand1: the one hand (js/hand.js), made by Art.hand1 as class Figure makes it, on the approved body. Where that makes none the rows of `hand` stand in */ feet: crew ? [was ? 'fins0' : 'fins', was ? 'swimBoots0' : 'swimBoots'] : fire ? (was ? 'fireBoots0' : 'fireBoots') : space || was ? 'suitBoots' : 'boots',
    torso: [...(top === 'vest' ? ['vestTrunk', 'vest'] : ['trunk', top, ...(top === 'shirt' && !space && globalThis.Jacket.of(d) ? ['foamBlock'] : []), 'buckle']), ...(gear ? ['swimmerKit'] : []), ...(gear && d.axe ? ['crashAxe'] : [])], inHand: gear, head: ['skull', ...(d.hurt ? ['dressing'] : [])], hat: HATS[hat] ? hat : null, ears: H.ears !== false,
    col: { cuff: fire ? L.suit : suit ? L.band : crew ? INK : ['shade', 'suit', 1.22, .82], strap: RED }, ...o.wear };
}

// ---- What the card is given ----
// Two people in the same kit, or the same person's two boots, are drawn from ONE list of corners in the card's memory. share() gives back the first shape (or the first list) that says the same, whoever made it;
// where only the colours differ the corners are still shared, and the colours alone are another's. Pieces that never move against each other are welded into one (weld), and what lies wholly inside another solid
// piece of the same weld, which nobody can see from anywhere, is left out. From 45 m (js/main.js, far) a simpler version is drawn: corners nearer each other than a dot on the screen become one.
const stock = {}, paints = new Map(), lists = new Map(), shapes = new Map(), welds = new Map(), simple = new WeakMap(); let ids = 0;
const paintOf = (key, make) => { const k = key.join(); let m = paints.get(k); if (!m) paints.set(k, m = make()); return m; };
const TYPED = new WeakMap(), idOf = o => { let i = TYPED.get(o); if (!i) TYPED.set(o, i = ++ids); return i; };
function list(a) { const A = a.array, n = A.length, st = Math.max(1, n / 96 | 0); let h = n; for (let i = 0; i < n; i += st) h = Math.imul(h ^ A[i] * 1e6, 16777619) ^ h >>> 15; const k = A.BYTES_PER_ELEMENT * 8 + a.itemSize + '|' + n + '|' + h; let l = lists.get(k); if (!l) lists.set(k, l = []);
  for (const b of l) { const B = b.array; if (b === a) return a; let i = 0; while (i < n && A[i] === B[i]) i++; if (i === n && A.constructor === B.constructor) return b; } l.push(a); return a; } /* a few numbers say where to look; then every number is compared */
function share(g) { if (g.morphAttributes && Object.keys(g.morphAttributes).length) return g; delete g.attributes.uv; /* nobody wears a picture */ let k = ''; for (const n of Object.keys(g.attributes).sort()) { g.attributes[n] = list(g.attributes[n]); k += n + idOf(g.attributes[n]) + '|'; } if (g.index) { g.index = list(g.index); k += idOf(g.index); } const p = g.parameters; if (p && p.radius) k += 'r' + p.radius; const had = shapes.get(k); if (had) return had; shapes.set(k, g); return g; }
// Is this a closed solid with no hollow in it? Then the planes of its faces, for asking what is inside. As it is drawn, flat faces and all. X: its corners where they stand
function solid(m, flip, X, box) { const g = m.geometry, p = g.parameters || {}; if (m.material.transparent || m.material.side !== THREE.FrontSide || !/^(Box|Sphere|Cylinder|Capsule)Geometry$/.test(g.type) || p.openEnded || p.phiLength !== undefined && p.phiLength < 6.28 || p.thetaLength !== undefined && g.type === 'SphereGeometry' && p.thetaLength < 3.14) return null;
  if (Math.min(box[3] - box[0], box[4] - box[1], box[5] - box[2]) < .03) return null; /* too thin to hide anything */ const I = g.index.array, L = []; let n = 0, was = null;
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.sqrt(x * x + y * y + z * z) * flip; if (Math.abs(l) < 1e-7) continue; x /= l; y /= l; z /= l; const w = x * X[a] + y * X[a + 1] + z * X[a + 2]; if (was && Math.abs(x - was[0]) + Math.abs(y - was[1]) + Math.abs(z - was[2]) < 1e-4) continue; /* the other half of a square */ L.push(was = [x, y, z, w]); n++; }
  const P = new Float64Array(n * 4); L.forEach((e, i) => P.set(e, i * 4)); for (let i = 0; i < X.length; i += 3) for (let k = 0; k < P.length; k += 4) if (P[k] * X[i] + P[k + 1] * X[i + 1] + P[k + 2] * X[i + 2] - P[k + 3] > 3e-4) return null; return { m, P, box }; }
const IN = .001; // a corner counts as inside from 1 mm down
// Everything in g that is not kept apart becomes one piece for each way of painting: cloth and the like, cloth seen from both sides, the inside of something, lamps. Each corner has its colour, so no colour asks for a piece or a paint of its own
function weld(g, all) {
  const T = THREE, A = globalThis.Art, paint = globalThis.Scenery.paint, kinds = { front: paint, both: paintOf(['both'], () => new T.MeshToonMaterial({ vertexColors: true, gradientMap: A.steps, side: T.DoubleSide })), back: paintOf(['back'], () => new T.MeshToonMaterial({ vertexColors: true, gradientMap: A.steps, side: T.BackSide })), lamp: paintOf(['lamp'], () => new T.MeshBasicMaterial({ vertexColors: true })) };
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), keep = [], L = [], solids = [], sets = new Map(), N = new T.Matrix3();
  const walk = m => { const k = m.material; if (m.userData.keep || m.isMesh && (m.isInstancedMesh || k.map || k.transparent)) { keep.push(m); return; } if (m.isMesh && (k !== A.lineMat || k.visible)) L.push([m, inv.clone().multiply(m.matrixWorld)]); for (const c of m.children) walk(c); }; for (const c of g.children) walk(c);
  for (const e of L) { const P = e[0].geometry.attributes.position.array, M = e[1].elements, X = e[2] = new Float32Array(P.length), b = e[3] = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const q = X[i + k] = M[k] * P[i] + M[k + 4] * P[i + 1] + M[k + 8] * P[i + 2] + M[k + 12]; if (q < b[k]) b[k] = q; if (q > b[k + 3]) b[k + 3] = q; } }
  if (!all && L.length > 1) for (const e of L) { const s = solid(e[0], e[1].determinant() < 0 ? -1 : 1, e[2], e[3]); if (s) solids.push(s); }
  for (const [m, mt, pos, box] of L) { const k = m.material, geo = m.geometry, P = geo.attributes.position, Q = geo.attributes.normal, I = geo.index, n = I ? I.count : P.count, flip = mt.determinant() < 0, C = k.vertexColors && geo.attributes.color, col = k.color, how = k === A.lineMat ? k : k.isMeshBasicMaterial ? kinds.lamp : k.isMeshToonMaterial && !(k.emissive && k.emissive.getHex()) && !k.flatShading ? k.side === T.FrontSide ? kinds.front : k.side === T.DoubleSide ? kinds.both : kinds.back : k;
    let e = sets.get(how); if (!e) sets.set(how, e = { v: 0, t: 0, c: how.vertexColors, cast: how !== A.lineMat && how !== kinds.lamp && !k.isMeshBasicMaterial, l: [] }); e.v += P.count; e.t += n; e.l.push({ m, mt, pos, box, P, Q, I, n, flip, C, col }); }
  for (const [how, e] of sets) { const p = new Float32Array(e.v * 3), nn = new Float32Array(e.v * 3), cc = e.c && new Float32Array(e.v * 3), ix = new Uint32Array(e.t); let nv = 0, ni = 0;
   for (const { m, mt, pos, box, P, Q, I, n, flip, C, col } of e.l) { const at = new Int32Array(P.count).fill(-1), E = N.getNormalMatrix(mt).elements, q = Q.array, ia = I && I.array;
    const near = how === A.lineMat ? [] : solids.filter(s => s.m !== m && [0, 1, 2].every(j => box[j] < s.box[j + 3] && box[j + 3] > s.box[j])).map(s => { const inside = new Uint8Array(P.count), b = s.box, L = s.P; let any = 0, last = 0; for (let i = 0; i < P.count; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; if (x < b[0] || x > b[3] || y < b[1] || y > b[4] || z < b[2] || z > b[5]) continue; if (L[last] * x + L[last + 1] * y + L[last + 2] * z - L[last + 3] > -IN) continue; /* the plane that said no to the one before mostly says no again */ let ok = 1; for (let q = 0; q < L.length; q += 4) if (L[q] * x + L[q + 1] * y + L[q + 2] * z - L[q + 3] > -IN) { ok = 0; last = q; break; } inside[i] = ok; any |= ok; } return any ? inside : null; }).filter(Boolean);
    const put = i => { if (at[i] >= 0) return at[i]; const o = nv * 3, a = i * 3, x = q[a], y = q[a + 1], z = q[a + 2]; let u = E[0] * x + E[3] * y + E[6] * z, w = E[1] * x + E[4] * y + E[7] * z, r = E[2] * x + E[5] * y + E[8] * z; const l = Math.sqrt(u * u + w * w + r * r) || 1; p[o] = pos[a]; p[o + 1] = pos[a + 1]; p[o + 2] = pos[a + 2]; nn[o] = u / l; nn[o + 1] = w / l; nn[o + 2] = r / l; if (cc) if (C) { cc[o] = C.getX(i) * col.r; cc[o + 1] = C.getY(i) * col.g; cc[o + 2] = C.getZ(i) * col.b; } else { cc[o] = col.r; cc[o + 1] = col.g; cc[o + 2] = col.b; } return at[i] = nv++; };
    for (let i = 0; i < n; i += 3) { const a = ia ? ia[i] : i, b = ia ? ia[i + 1] : i + 1, c = ia ? ia[i + 2] : i + 2; if (near.length && near.some(s => s[a] && s[b] && s[c])) continue; ix[ni] = put(a); if (flip) { ix[ni + 2] = put(b); ix[ni + 1] = put(c); } else { ix[ni + 1] = put(b); ix[ni + 2] = put(c); } ni += 3; } }
   e.p = p.slice(0, nv * 3); e.n = nn.slice(0, nv * 3); e.c = cc && cc.slice(0, nv * 3); e.i = nv < 65536 ? new Uint16Array(ix.subarray(0, ni)) : ix.slice(0, ni); }
  const out = [], F = (a, n = 3) => new T.BufferAttribute(a, n); for (const [k, e] of sets) { if (!e.i.length) continue; const q = new T.BufferGeometry(); q.setAttribute('position', F(e.p)); q.setAttribute('normal', F(e.n)); if (e.c) q.setAttribute('color', F(e.c)); q.setIndex(F(e.i, 1)); out.push([share(q), k, e.cast]); }
  for (const m of keep) { m.updateMatrixWorld(true); inv.clone().multiply(m.matrixWorld).decompose(m.position, m.quaternion, m.scale); } g.clear(); hang(g, out); if (keep.length) g.add(...keep); return out; }
const hang = (g, l) => { for (const [q, k, cast] of l) { const m = new THREE.Mesh(q, k); m.castShadow = m.receiveShadow = cast; g.add(m); } };
// a weld that has been made before for somebody dressed the same is not made again
function welded(key, g, make, all) { let l = welds.get(key); if (!l) { const q = new THREE.Group(); make(q); l = weld(q, all); const loose = q.children.filter(m => !l.some(e => e[0] === m.geometry)); l = { l, loose }; welds.set(key, l); } hang(g, l.l); for (const m of l.loose) g.add(m.clone()); }
// a limb and the bands that ride on it, as one
function limb(m) { const A = globalThis.Art, rings = m.children.filter(c => c.material !== A.lineMat); if (!rings.length || !globalThis.Scenery) return; const q = new THREE.Group(), R = m.geometry.parameters; q.add(new THREE.Mesh(m.geometry, m.material)); for (const c of rings) { m.remove(c); q.add(c); } const [[geo, k]] = weld(q); geo.parameters = R; m.geometry = geo; m.material = k; }
// the rest of a figure, once it is together: bands go into the limb they ride on, a pad and its strap are one, and every shape left is looked up in the shared ones
function tidy(f) { const A = globalThis.Art, off = !A.lineMat.visible;
  f.bones.forEach(([m], i) => { if (!(i % 4 === 1 && f.hands)) limb(m); }); /* a forearm that ends in the one hand is cut to length first: arms(), js/storm/art.js */
  for (const [k] of f.knees || []) weld(k); for (const q of f.spare || []) weld(q);
  for (const p of f.fins || []) { const fa = p[0].userData.fa; if (!fa) { continue; } const F = fa.userData.fin, rest = new THREE.Group(), body = F.body; for (const c of [...fa.children]) if (c !== body && c !== F.ink) rest.add(c); weld(rest); for (const c of [...rest.children]) fa.add(c); }
  const hands = new Set(); for (const h of f.hands || []) if (h) h.g.traverse(m => hands.add(m)); const blades = new Set((f.fins || []).map(p => p[0].userData.fa && p[0].userData.fa.userData.fin.body)), drop = [];
  f.g.traverse(m => { if (!m.isMesh) return; if (off && m.material === A.lineMat) { if (!hands.has(m) && !(m.parent && blades.has(m.parent))) drop.push(m); return; } if (!hands.has(m) && !blades.has(m)) m.geometry = share(m.geometry); }); for (const m of drop) m.parent.remove(m); } /* the black outlines belong to the old look: where that is not on they are not even made ready */
// Far off: on or off, for one figure. Corners of one colour that lie within CELL of each other and face much the same way become one, and a face left with no size goes
const CELL = .03; // at 45 m a dot of a 1440 line screen is 29 mm: nothing moves by more than half of one
function coarse(g) { let q = simple.get(g); if (q) return q; const P = g.attributes.position, Q = g.attributes.normal, C = g.attributes.color, I = g.index; if (!Q || !I || P.count < 60) { simple.set(g, g); return g; } const box = new Map(), to = new Uint32Array(P.count), p = [], n = [], c = [], w = [], ix = [], r = (x, k) => Math.round(x * k);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = r(x, 1 / CELL) + ',' + r(y, 1 / CELL) + ',' + r(z, 1 / CELL) + ',' + (Q.getX(i) > 0 ? 1 : 0) + (Q.getY(i) > 0 ? 1 : 0) + (Q.getZ(i) > 0 ? 1 : 0) + (C ? ',' + r(C.getX(i), 4095) + ',' + r(C.getY(i), 4095) + ',' + r(C.getZ(i), 4095) : ''); let k = box.get(key); if (k === undefined) { box.set(key, k = w.length); w.push(0); p.push(0, 0, 0); n.push(0, 0, 0); if (C) c.push(C.getX(i), C.getY(i), C.getZ(i)); } to[i] = k; w[k]++; p[k * 3] += x; p[k * 3 + 1] += y; p[k * 3 + 2] += z; n[k * 3] += Q.getX(i); n[k * 3 + 1] += Q.getY(i); n[k * 3 + 2] += Q.getZ(i); }
  for (let k = 0; k < w.length; k++) { const l = Math.hypot(n[k * 3], n[k * 3 + 1], n[k * 3 + 2]) || 1; for (let j = 0; j < 3; j++) { p[k * 3 + j] /= w[k]; n[k * 3 + j] /= l; } } for (let i = 0; i < I.count; i += 3) { const a = to[I.getX(i)], b = to[I.getX(i + 1)], d = to[I.getX(i + 2)]; if (a !== b && b !== d && a !== d) ix.push(a, b, d); }
  q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (C) q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); q.setIndex(ix); q.parameters = g.parameters; q = share(q); simple.set(g, q); return q; }
function far(f, on) { const skip = new Set(); for (const h of f.hands || []) if (h) skip.add(h.mesh).add(h.line); for (const p of f.fins || []) { const fa = p[0].userData.fa; if (fa) skip.add(fa.userData.fin.body); } f.g.traverse(m => { if (!m.isMesh || skip.has(m)) return; if (on) { const q = coarse(m.geometry); if (q !== m.geometry) { m.userData.full = m.geometry; m.geometry = q; } } else if (m.userData.full) { m.geometry = m.userData.full; m.userData.full = null; } }); }

// ---- The builder ----
// Makes what class Figure's constructor makes, with the same names (g, torso, head, bones, ends, spare, pistol, inHand, eyes, brows, mouth, ears, tail), from a doll d: { S, D, p, look, dog, dry, own, ... }.
function build(d, o = {}) {
  const A = globalThis.Art, T = THREE, S = d.S, L = o.person || PEOPLE[d.look], W = wear(d, o), R = LIMB[W.body === 'human' && !d.D.back ? 'human0' : W.body], fat = W.fat, out = { d, wear: W, bones: [] };
  const dog = W.body === 'dog', l = Math.hypot(d.D.sh ? d.D.sh[1] : 0, d.D.back || 0); out.tilt = !dog && d.D.back ? [d.D.sh[1] / l, d.D.back / l] : null; // the trunk leans forward of the hips-to-shoulders line
  const flank = (s, arm) => { const [j, k, x, y, z] = FLANK[arm ? 'fore' : 'hind']; return [d.p[j + s], k, s === 'L' ? -x : x, y, z]; }, legs = dog ? { L: [flank('L', 1), flank('L')], R: [flank('R', 1), flank('R')] } : null;
  const lite = { 12: 0, 9: 1, 6: 2 }[A.rod(1, 1, 1, 12).parameters.radialSegments] || 0; // how coarse the game is building just now (Art.lite): background people have fewer faces
  const one = out.one = !o.plain && !!globalThis.Scenery && !lite; /* one: pieces that move together are drawn as one, from shapes everybody shares. Not for a bystander, who is baked whole by js/scenery.js */ const ball = (r, a = 16, b = 10) => new T.SphereGeometry(r, lite ? Math.min(a, lite > 1 ? 10 : 12) : a, lite ? Math.min(b, lite > 1 ? 7 : 8) : b), pill = (r, l) => new T.CapsuleGeometry(r, l, lite > 1 ? 1 : lite ? 2 : 3, lite > 1 ? 6 : lite ? 8 : 10);
  const colour = c => typeof c === 'number' ? c : Array.isArray(c) ? new T.Color(colour(c[1])).multiplyScalar(c[3] !== undefined && colour(c[1]) === 0xfafafa ? c[3] : c[2]).getHex() : c in W.col ? colour(W.col[c]) : L[c];
  const len = { ua: d.D.arm[0], fa: d.D.arm[1], th: d.D.leg[0], sh: d.D.leg[1] }, size = v => Array.isArray(v) ? R[v[0]] + v[1] : v;
  const shape = (k, v) => k === 'rbox' ? A.rbox(v[0] * S, v[1] * S, v[2] * S, v[3] * S) : k === 'ball' ? ball(v[0] * S, v[1], v[2]) : k === 'rod' ? A.rod(size(v[0]) * S, v[1] * S, size(v[2] ?? v[0]) * S, v[3] ?? 12) : k === 'pill' ? pill(v[0] * S, v[1] * S) : k === 'mask' ? A.mask(S, v[0]) : k === 'helm' ? A.helm(v[0] * S, v[1], v[2], v[3], v[4], v[5], v[6], v[7] && v[7] * S) : k === 'torus' ? new T.TorusGeometry(v[0] * S, v[1] * S, v[2], v[3], v[4]) : new T.SphereGeometry(v[0] * S, v[1], v[2], v[3], v[4], v[5], v[6]);
  const keepOne = one ? paintOf : (k, make) => make(), stuff = (c, m) => !m ? colour(c) : m.back ? A.toon(colour(c), { side: T.BackSide }) : m.basic ? keepOne(['basic', colour(c)], () => new T.MeshBasicMaterial({ color: colour(c) })) : m.glass ? keepOne(['glass', colour(c), m.glass, m.double, m.noDepth], () => new T.MeshToonMaterial({ color: colour(c), transparent: true, opacity: m.glass, gradientMap: A.steps, ...(m.double ? { side: T.DoubleSide } : null), ...(m.noDepth ? { depthWrite: false } : null) })) : A.toon(colour(c), { side: T.DoubleSide });
  // one row, fixed to p. side: 1 on the left hand, -1 on the right
  const put = (p, [k, v, c, at, more = {}], side = 1) => {
    if (k === 'strop') { const q = new T.Group(), m = globalThis.Strop.make('belt', S); m.rotation.y = Math.PI / 2; q.add(m); q.position.set(...at.map(x => x * S)); q.userData.keep = true; p.add(q); (out.spare || (out.spare = [])).push(q); return q; }
    if (k === 'vest') return globalThis.Vest.on(p, S); if (k === 'jacket') return globalThis.Jacket.on(v, p, S);
    if (k === 'finA') { const fa = globalThis.Fin.make(S, colour(c)); p.add(fa); p.userData.fa = fa; return p; }
    if (k === 'boot1') { A.boot1(p, S, side, colour(c), !!v[0]); return p; } // side: -1 the left foot, 1 the right
    const q = { line: more.line, cast: more.cast, rot: more.rot, size: more.size }; for (const n in q) if (q[n] === undefined) delete q[n];
    if (at) { q.at = at.map(x => (Array.isArray(x) ? side * x[1] : x) * S); if (more.raw) more.raw.forEach((x, i) => { if (x !== null) q.at[i] = x; }); }
    const m = A.mesh(shape(k, v), stuff(c, more.mat), q); p.add(m); if (more.keep) m.userData.keep = true;
    if (more.as) { if (more.as === 'spare' || more.as === 'ears') (out[more.as] || (out[more.as] = [])).push(m); else out[more.as] = m; } return m;
  };
  const g = out.g = new T.Group(), torso = out.torso = new T.Group(), head = out.head = new T.Group(); g.add(torso, head); torso.matrixAutoUpdate = head.matrixAutoUpdate = false;
  // limbs: a pill from joint to joint, and the rings that ride on it
  for (const s of ['L', 'R']) for (const [limb, a, b, i] of BONES) {
    const arm = limb === 'up' || limb === 'fore', leg = dog ? legs[s][arm ? 0 : 1] : undefined, m = A.mesh(pill(R[limb] * fat * S, (arm ? d.D.arm : d.D.leg)[i] * S * (leg ? leg[1] : 1)), colour(dog || arm ? 'suit' : 'leg')); g.add(m); if (limb === 'shin' && !Array.isArray(W.feet) && FEET[W.feet][0][0] === 'boot1') m.children[0].geometry = A.shinInk(m.geometry, d.D.leg[1] * S, S); /* its outline ends inside the boot's cuff */ out.bones.push([m, d.p[a + s], d.p[b + s], leg]);
    if (limb === 'shin' && W.bands.includes('kneePads')) { const k = new T.Group(); for (const [kind, v, c, at, more] of KNEE) k.add(kind === 'strap' ? A.mesh(new T.SphereGeometry(size(v[0]) * S, 18, 2, 0, PI * 2, 1.41, .32), colour(c), { line: false }) : A.mesh(ball(...v), colour(c), { line: false, at: at.map(x => x * S), size: more.size.map(x => x * S) })); g.add(k); (out.knees || (out.knees = [])).push([k, d.p['h' + s], d.p['k' + s], d.p['f' + s]]); }
    if (limb === 'shin' && W.bands.includes('vestLoops')) { const q = globalThis.Vest.loop(S, R.thigh, s === 'L' ? -1 : 1); g.add(q); (out.loops || (out.loops = [])).push([q, d.p['h' + s], d.p['k' + s]]); }
    for (const n of W.bands) for (const [on, more, h, c, y] of BANDS[n]) if (on === limb) { const r = (R[limb] + more) * fat * S; m.add(A.mesh(A.rod(r, h * S, r, 12), colour(c), { at: [0, (Array.isArray(y) ? len[y[0]] * y[1] + y[2] : y) * S, 0], line: false })); }
  }
  // hands and feet
  out.ends = ['aL', 'aR', 'fL', 'fR'].map((k, i) => { const foot = i > 1, m = new T.Group(); m.matrixAutoUpdate = false; g.add(m); 
    if (foot && Array.isArray(W.feet)) { const pair = W.feet.map(n => { const q = new T.Group(); for (const row of FEET[n]) put(q, row, i === 2 ? -1 : 1); if (one && !q.userData.fa) weld(q); else if (globalThis.Scenery && !q.userData.fa) Scenery.bake(q); q.userData.keep = true; m.add(q); return q; }); pair[0].visible = false; (out.fins || (out.fins = [])).push(pair); } /* fins and boots: the figure's update shows one of the two */
    else { const hd = !foot && W.hands === 'hand1' ? A.hand1(m, d, A.LOOK[d.look] || L, S, i) : null; if (hd) (out.hands || (out.hands = []))[i] = hd; else for (const row of (foot ? FEET[W.feet] : HANDS[W.hands] || HANDS.hand)) put(m, row, foot ? (i === 2 ? -1 : 1) : i ? -1 : 1); }
    if (one) { if (!(out.hands || [])[i] && !(out.fins && foot)) weld(m); } else if (!dog && globalThis.Scenery) Scenery.bake(m); return [m, d.p[k], d.p[(foot ? 'k' : 'e') + k[1]], foot, dog ? legs[k[1]][foot ? 1 : 0] : null]; });
  const who = one && JSON.stringify([S, d.D, W, L, lite, globalThis.Jacket && globalThis.Jacket.of(d)]), dress = (p, name, rows) => { /* what never moves against the rest is one piece, made once for everybody dressed like this; what is shown, hidden or turned by itself stays itself */
    const loose = r => r[0] === 'strop' || r[4] && r[4].keep; if (one) welded(name + who, p, q => { for (const r of rows) if (!loose(r)) put(q, r); }, L.space); for (const r of rows) if (!one || loose(r)) put(p, r); };
  dress(torso, 'torso', W.torso.flatMap(n => TORSO[n]));
  if (W.inHand) { out.inHand = A.mesh(shape(IN_HAND[0], IN_HAND[1]), colour(IN_HAND[2]), { line: false }); out.inHand.visible = false; g.add(out.inHand); }
  const skin = W.body === 'dog' ? [] : [['ball', [.036], 'skin', [0, -.03, -.235], nl], ...(W.ears ? two(s => ['ball', [.058, 10, 8], 'skin', [s * .228, -.012, .015], { size: [.55, 1, .8] }]) : [])]; // nose and ears
  if (one) { dress(head, 'head', [...W.head.flatMap(n => HEAD[n]), ...skin, ...(W.hat ? HATS[W.hat].rows : [])]); face(out, head, d, L, W, S, put, T, A, []); tidy(out); }
  else { for (const n of W.head) for (const row of HEAD[n]) put(head, row); face(out, head, d, L, W, S, put, T, A, skin); if (W.hat) for (const row of HATS[W.hat].rows) put(head, row); if (globalThis.Scenery) { Scenery.bake(torso); Scenery.bake(head); } }
  g.traverse(m => { m.frustumCulled = false; }); return out;
}
// Eyes, nose, ears, brows and mouth: the same on everyone, so they are not rows
function face(out, h, d, L, W, S, put, T, A, skin) {
  const eyeW = stock.eyeW || (stock.eyeW = new T.MeshToonMaterial({ color: 0xffffff, emissive: 0x4a4e52, gradientMap: A.steps })) /* the whites of the eyes: their own, so that nothing else that is white can change them, and never quite dark */, black = stock.black || (stock.black = new T.MeshBasicMaterial({ color: 0x14161c })), dog = W.body === 'dog', H = HATS[W.hat] || {};
  const half = (g, from) => { if (!out.one || dog) return g; const P = g.attributes.position, I = g.index, l = []; for (let i = 0; i < I.count; i += 3) { const q = [I.getX(i), I.getX(i + 1), I.getX(i + 2)]; if (q.some(j => P.getZ(j) < from)) l.push(...q); } g.setIndex(l); return g; }; /* the back of an eye is inside the head (its rim stands out at the temple), and that of a pupil inside the eye, however wide or shut. A dog's stand out further */
  out.eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .085 * S, .03 * S, -(dog ? .165 : .195) * S); h.add(e); const w = A.mesh(half(ball2(T, .056 * S, 12, 10, A), .017 * S), eyeW, { line: false }); w.receiveShadow = false; e.add(w); const p = A.mesh(half(ball2(T, .03 * S, 10, 8, A), 0), black, { line: false, at: [0, 0, -.036 * S] }); e.add(p); e.pupil = p; p.add(A.mesh(ball2(T, .0095 * S, 6, 5, A), eyeW, { line: false, cast: false, at: [.011 * S, .012 * S, -.024 * S] })); e.userData.keep = true; return e; });
  if (dog) return;
  for (const row of skin) put(h, row);
  if (H.lamp) h.userData.lamp = new T.Vector3(...H.lamp.map(x => x * S));
  out.brows = [-1, 1].map(s => put(h, ['pill', [.014, .055], H.brow ?? 0x3b2a20, [s * .088, .125, H.browZ ?? -.2], { line: false, rot: [0, 0, 1.57 + s * .25], keep: true }]));
  out.mouth = A.mesh(ball2(T, .05 * S, 12, 8, A), black, { line: false, size: [1, .7, .5], at: (H.mouth || [0, -.115, -.195]).map(x => x * S) }); out.mouth.userData.keep = true; h.add(out.mouth);
}
const ball2 = (T, r, a, b, A) => { const lite = { 12: 0, 9: 1, 6: 2 }[A.rod(1, 1, 1, 12).parameters.radialSegments] || 0; return new T.SphereGeometry(r, lite ? Math.min(a, lite > 1 ? 10 : 12) : a, lite ? Math.min(b, lite > 1 ? 7 : 8) : b); };

globalThis.Outfit = { LOOK, share, far, limb, weld, PEOPLE, LIMB, BANDS, HANDS, FEET, TORSO, HEAD, HATS, wear, build };
})();
