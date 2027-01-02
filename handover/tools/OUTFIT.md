# The outfit table: who wears and carries what, as data

`js/outfit.js` holds everybody in the game as tables: one row per person, one list of rows per garment, hat or carried thing, and one function, `Outfit.build(d)`, that makes a figure from them. **The game builds every person from it** (class `Figure`, js/storm/art.js, is now only how they move). `Art.LOOK` is worked out from the same table, so a person is one row in one file.

Nobody looks different from v0.5.95: `test/outfit.js` compares with the old code, kept in `test/was/figure.js`; `handover/tools/outfit-sheet.js` compares the pictures. What it all costs: `node handover/tools/people-cost.js`.

## How it is drawn (since job 5 of cloud/tools)

- `share(shape)`: the same corners are in the card's memory once, whoever wears them. Where only the colours differ, the corners are shared and the colours are a second, small list.
- `weld(group)`: what never moves against the rest of its group is one piece for each way of painting (cloth, cloth seen from both sides, the inside of something, lamps). Each corner carries its colour: a colour needs no paint of its own. A row with `keep: true` stays a piece of its own.
- What lies wholly inside another solid piece of the same weld is left out. Nobody can see it from anywhere.
- `far(figure, on)`: from 45 m (times the picture quality and the zoom: js/main.js) a version with fewer corners.
- A bystander (js/scenery.js, built with fewer faces) is not welded here: `Scenery.bake` does the whole of them.
- `Outfit.build(d, { plain: true })` gives the pieces one by one, as the rows say them. For tests.

## What is in it

| Table | Rows today | A row is |
|---|---|---|
| `PEOPLE` | 71 (every look in the game: 26 crew, sea and rig + dog, 16 town and street, 16 fire, 12 space) | colours, `head` (a hat row), `kit` |
| `TORSO` | 13 | a garment or carried set: trunk, buckle, turnout, pressure, shirt, lifejacket, harness, swimmerKit, crashAxe, 4 dog pieces |
| `HATS` | 18 | hat, helmet, hair or beard; `ears: false`, `brow`, `mouth` |
| `BANDS` | 5 | rings round limbs: turnout bands, suit rings, rescue bands and leg loops, knee pads, hems |
| `HANDS`, `FEET` | 2, 4 | hand and cuff, paw; boots, fire boots, fins, paw |
| `HEAD` | 4 | skull, dog skull, head dressing, dog face |
| `LIMB` | 2 | limb thickness for a human and a dog |

A piece is one row: `[shape, sizes, colour, where, more]`, in metres on a body of size 1. Colours are numbers, or the name of one of the person's colours (`'suit'`, `'boot'`, ...), or `['shade', name, k]`. Rings, cuffs and boot tops are given as "so much thicker than the limb", so a change of body (`LIMB`) carries them along. The full format is in the comment at the top of the pieces in `js/outfit.js`.

## Add something

- A new person: one `PEOPLE` row. `P(kit, suit, leg, skin, glove, boot, { head })`, or the short forms `sea`, `civ`, `fire`, `walker`, `astro`.
- A new hat or hairstyle: one `HATS` row, then name it as a person's `head`.
- A new garment: one `TORSO` list, then put it in what someone wears (below).
- A new thing carried on the body: one `TORSO` list (as `crashAxe`); `as: 'name'` makes the figure keep hold of the piece (to show and hide it), `keep: true` keeps it out of the merging.

## Who wears what

`Outfit.wear(d)` gives what a person has on now, from their `PEOPLE` row and what the rescue says of them (`d.own` a player or AI crew member is in it, `d.own.strops` they carry a swimmer's gear, `d.dry`, `d.dog`, `d.hurt`, `d.nohat`, `d.axe`). These are today's rules, unchanged:

| kit in the row | not a player | a player (`d.own`) |
|---|---|---|
| `rescue` (swimmer, swimmer2-5, pilot, crew) | harness (red straps, as the players'; owner 31 Dec 21:48), hems, boots | harness (red straps), arm bands, leg loops, knee pads, FINS; with strops: spare strops, flare pistol, knife, (axe) |
| `survivor` | lifejacket; dry: shirt | as above but lifejacket |
| `civilian` | harness if wet, shirt if dry | - |
| `turnout` | turnout coat, bands, fire boots, helmet and mask | same |
| `pressure` | pressure suit, bubble helmet; `d.nohat`: soft cap | same |
| `station` | shirt (they are always dry) | same, no fins |
| `dog` | dog lifejacket; dry: collar | - |

A new scenario dresses someone its own way without a new branch: `Outfit.build(d, { wear: { torso: ['trunk', 'lifejacket', 'buckle'], feet: 'fins', hat: 'cap' } })` replaces any part of the answer; `{ person: row }` gives a person who is not in the table.

## Proof as it was at v0.5.21 (history)

`node test/outfit.js` (about 110 s, no browser, no game file touched). It loads the game's own drawing code and compares `new Art.Figure(d)` with `Outfit.build(d)` piece by piece: same order, shape type, every corner within 0.002 mm, place, turn, stretch, colour, material, shadow and outline, and that both keep hold of the same pieces (bones, hands, feet, strops, pistol, eyes, brows, mouth, ears, tail).

- 71 looks in the game = 71 people in the table, colours and kits equal.
- 6,728 figures (every look x not a player / player / player with swimmer's gear x dry x hurt x helmet off x axe x two sizes): 380,292 pieces, 0 differ.
- The people of every rescue as its own sim makes them (trawler 11, tanker 17, rig 17, flood 15, fire 10, space 10, dead 12), built and then MOVED one frame by the game's own `Figure.update`: 0 differ.
- Background people with fewer faces (2 levels), and 212 figures with the merging `js/scenery.js` does: 0 differ.
- It catches a piece moved 1 mm (6,720 figures fail) and a colour one step off (tried, then put back).

## What the survey found (nothing changed here; for decisions)

1. DONE on branch `helmets` (owner 31 Dec: "Helmets for all five"): `swimmer2` to `swimmer5` now have `head: 'swimmer'` in `LOOK` (`art.js:52-55`) and `head: 'swimHelmet'` in `PEOPLE`. Same white helmet with the red crest and goggles as the first swimmer: that helmet is not in its wearer's suit colour, so none of the five is.
2. A player in the pilot's seat is drawn with FINS and knee pads today (`fins = d.own && !fire && !space`, `art.js:82`). Owner rule "the pilot outfit follows the player" and "fins on a waist clip out of the water" both land here: in the table this is one cell (`feet` for flight crew).
3. Everyone's harness straps are red (owner 31 Dec 21:48; before, the non-player pilot and crewman had orange).
4. Space crew indoors are `space: 1`, always dry: shirt and trousers, same rows as townspeople.
5. Figures that do NOT come from `Figure` and so are not in the table: paramedics' limbs (`js/fire/medart.js:33`, own limb builder, body sizes restated), first-person arms and gloves in fire (`js/fire/art.js:572`) and space (`js/space/art.js:200-206`), the cockpit arm (`js/main.js:266`), the extra hi-vis bands bystanders get after the figure is built (`js/scenery.js:52`, `L.band`). The fire first-person view reads `LOOK` for sleeve colours (`fire/art.js:574`, `:623`).
6. Colour tables are in four files (`storm/art.js:50`, `scenery.js:28`, `fire/art.js:6`, `space/art.js:7`); `PEOPLE` is all of them in one place.
7. A lifejacket's collar is placed 1 cm back whatever the body size (`art.js:115`, a missing `* S`); kept as it is with `raw`.

## After body-fit: the fold-in, row by row (history: all of it is done)

**A, B and C are DONE in js/outfit.js (tag body-r1-rc5). D does not apply: release 1 has no fins on the back.**

Read from `rc-hands`, branch `body-fit-r1b` tip 10546ac (release 1 rework, NOT yet accepted; re-check these lines against whatever commit reaches main), `git diff main...body-fit-r1b -- js/storm/art.js`. Line numbers are that branch's `js/storm/art.js`. Release 1 changes four things `Figure`'s constructor builds; everything else in the diff is `update` (how pieces are placed each frame) and is not outfit.

### A. The approved body (release 1) - numbers only, no row changes

| What | Game line | Table change |
|---|---|---|
| Human limb radii `RU .07, RF .058, RT .09, RS .074` (were .078 .068 .1 .085) | art.js:88 | `LIMB.human = { up: .07, fore: .058, thigh: .09, shin: .074 }` |
| Dog thigh .068 (was .075) | art.js:92 | `LIMB.dog.thigh = .068` |
| Every ring, cuff and boot top | art.js:94-97, 101, 103, 105 | NONE. Checked one by one: body-fit writes them as radius + offset and every offset is the one the table already has (turnout +.006 +.007 +.006; suit rings +.006 +.005 +.006 +.005; arm band +.007; leg loop +.008; knee pad +.011; hem +.008; cuff fore +.015; boot top shin +.013) |
| Trunk, hats, face, shirt, lifejacket, harness, swimmer's kit, axe | - | NONE: no line of them is in the diff |
| Shoulders, hips, neck, head places (`HUMAN` in sim.js:133, `back: .02`) | sim.js | Not outfit: they come in with the doll (`d.D`, `d.p`) |
| `this.tilt` (trunk leans forward of the hip-shoulder line) | art.js:83 | Not a row. The builder must set it: `out.tilt = W.body !== 'dog' && d.D.back ? [d.D.sh[1] / l, d.D.back / l] : null` with `l = Math.hypot(d.D.sh[1], d.D.back)`; `test/outfit.js` `holds()` gets `f.tilt` added |
| Space and Dead Air stay on the old skeleton (`HUMAN0`, `old: 1`) | space/sim.js:51 | Nothing: same radii for everyone, the skeleton is the doll's |

### B. Dog legs from the flanks (release 1) - one new table, builder passes it through

- Game (art.js:90, 92, 107): each dog leg is drawn shorter and moved to the flank. `DL = { L: [[d.p.sL, .22/.34, -.04, .01, .12], [d.p.hL, .22/.36, -.05, .04, .13]], R: [[d.p.sR, .22/.34, .04, .01, .12], [d.p.hR, .22/.36, .05, .04, .13]] }` = per leg `[root joint, how much shorter, out, along the spine, down]`.
- Table: `const FLANK = { dog: { fore: ['s', .22 / .34, .04, .01, .12], hind: ['h', .22 / .36, .05, .04, .13] } }` (out is signed by side: -1 left, +1 right).
- Builder: for a dog, bone length is `d.D.arm[i] * S * fore[1]` or `d.D.leg[i] * S * hind[1]`; `out.bones.push([m, p, q, leg])` (4th item, undefined for people); each of `out.ends` gets a 5th item, the same `leg` list for a dog, `null` for people.
- `test/outfit.js` `holds()`: add the 4th and 5th items to what is compared.

### C. Fins and boots as a pair (release 1) - `FEET` gets one row set, `wear` gets a pair

- Game (art.js:102-104): a player in a `rescue` or `survivor` kit has on EACH foot two groups, `fin` then `boot`, both `userData.keep`, each merged on its own (`Scenery.bake`), `fin.visible = false` when built; `this.fins = [[fin, boot], [fin, boot]]`. `update` (art.js:190-191) shows one of the two: `d.fins` on the doll decides, and with `d.fins` undefined the fins are worn everywhere, as live.
- The boot of that pair is NOT the person's `boot` colour: it is INK `0x20242c`, sole `0x4a5260`, top `shade(INK, 1.45)` (art.js:103). So swimmer (orange fins) gets black boots.
- Table rows:
  - `FEET.fins` unchanged (pocket INK, blade `'boot'`).
  - NEW `FEET.swimBoots: [['rbox', [.15, .13, .28, .055], INK, [0, 0, -.07]], ['rbox', [.165, .04, .3, .015], 0x4a5260, [0, -.062, -.07], nl], ['rod', [['shin', .013], .05, ['shin', .013], 12], ['shade', INK, 1.45], [0, .085, .01], nl]]` (`colour()` must take a number inside `['shade', n, k]`; it does: `colour(c[1])`).
  - `wear()`: `feet: crew ? ['fins', 'swimBoots'] : fire ? 'fireBoots' : 'boots'`.
- Builder: when `W.feet` is a list, make one group per name inside the foot group, in that order, bake each, `keep` each, hide the first (`fin.visible = false`), and `(out.fins ||= []).push([fin, boot])`. The foot group itself is still baked after (art.js:106), which leaves kept children alone.
- Nobody else's feet change: `boots`, `fireBoots`, `paw` rows stay.

### D. Stowed fins: the slab on the back now, the waist clip next

- Release 1 (art.js:136): `if (fins && d.look !== 'pilot' && d.look !== 'crew') this.finBack = B(.28, .36, .076, .016, L.boot, 0, .37, .184)` with `keep`, added to the trunk AFTER the face is built and before the merging, WITH an outline (no `line: false`). Shown only when the fins are off; `js/main.js:279` reads `fg.finBack.visible` to push the float ring back 8 cm.
- Table row: NEW `TORSO.finsStowed: [['rbox', [.28, .36, .076, .016], 'boot', [0, .37, .184], { as: 'finBack', keep: true }]]`.
- `wear()`: `torso: [..., ...(crew && hat !== 'flightHelmet' ? ['finsStowed'] : [])]` LAST in the list (it is the last piece on the trunk in the game). Note the game tests the look NAME (`pilot`, `crew`); in the table that is `head: 'flightHelmet'`, or better a new column `stow: false` on those two `PEOPLE` rows.
- Piece order check: the game adds it after `inHand` and the head's pieces, but those are on other groups (`g`, `head`); within `torso` it is last. So the table order matches.
- WAIST CLIP (card `rc-hands/handover/tools/body/CARD-FIN-CLIP.md`, commit 17a9e93, accepted with conditions, built after release 1, NO code yet): the same pair (7.6 cm thick, 28 x 36 cm) hangs from a ring on the harness belt at the LEFT hip, blades down the outside of the left thigh; sitting, it swings on to the left thigh. When built it lands as:
  - `TORSO.finsStowed` row moves from `[0, .37, .184]` (back) to the left hip and gains the ring: one more row `['torus', [.035, .012, 6, 12], PALE, [left hip], nl]`. Exact places come from the body session's fit sheets; not known yet.
  - It must swing (hip when standing, thigh when seated): so it needs `as: 'finBack'` (or a new name `finClip`) and `keep`, and `update` places it. `js/main.js:279` float offset then no longer applies (clip is not on the back): that line goes with the body session's change, not ours.
  - Two real fin shapes instead of a slab = the `FEET.fins` rows reused twice inside one kept group: the builder already has the rows.
  - The on/off moment is the doll's `d.fins` (true worn, false boots), run by the sim: not outfit.
  - If the clip is for pilots too (owner: a pilot in the back plays as a swimmer in pilot uniform) the `stow: false` cell on `pilot` and `crew` is the one place to change.

### E. NOT in release 1 (on `body-fit` 111c419, later release) - listed so the next fold-in is known

- Hands: the ball hand becomes `Hand.make({ kind })` (`js/hand.js`, 227 lines, loaded by index.html) at 1.25 size, for everyone except bystanders built as scenery (`LITE > 1` keeps the ball hand). Table: `HANDS.hand` becomes `{ make: 'Hand', kind }` plus the wrist band row; `kind` (fire / space / flight / medical / bare / rescue) becomes a column of `PEOPLE` or of the kit. `finBack` also hidden in a front seat (`d.mode` fly or gun): `update`, not outfit.

### Steps once body-fit's first release is on main (about 2.5 h agent time, one release, no look change)

1. Merge main into `outfit-table`. `node test/outfit.js` will FAIL on every human (limb radii) and the dog: expected. Apply A, B, C, D above (about 25 lines of `js/outfit.js`, 2 of the test) until it prints `all ok` again; re-run `node handover/tools/outfit-sheet.js` (0 cells may differ) and open the pages (1 h).
2. Replace the body of `Figure`'s constructor and `face()` with `Object.assign(this, Outfit.build(d))`, add `js/outfit.js` to `index.html` before `js/storm/art.js` uses it, move `ball`/`pill` in by export instead of the builder's copies; `LOOK` becomes `Outfit.PEOPLE` (the other three files' `Object.assign(LOOK, ...)` rows go) (1 h). This edits game files: a release.
3. Proof for that release: the old constructor is gone, so keep a copy of it in `test/` (frozen from the commit before) for `test/outfit.js` and the sheet to compare against; `test/smoke.js`; `test/same.js` both missions, both crew shapes (drawing only, but run it) (0.5 h).

## Owner's answers, 31 Dec 21:27

1. HELMETS FOR ALL FIVE SWIMMERS: done on branch `helmets` (four `LOOK` rows in `js/storm/art.js`, four `PEOPLE` rows here). Pictures `handover/pictures/looks/helmets-before-after.png`.
2. A PLAYER IN THE PILOT'S SEAT: boots, with the fins on the waist clip, knee pads kept. Built by the body session with the fin clip, not here. The row it becomes: in `wear()`, flight crew (`head: 'flightHelmet'`) keep `bands: ['rescue', 'kneePads']`, `feet` is the same `['fins', 'swimBoots']` pair as a swimmer's (section C) with the doll's `d.fins` false while in a front seat, and the `finsStowed` clip row is worn by them too: so the `stow: false` cell proposed in section D for `pilot` and `crew` is NOT added, and release 1's "no slab for pilot and crew" (art.js:136) ends when the clip is built.
3. STRAPS: answered 31 Dec 21:48, ALL RED for everyone (AI pilot and crewman change from orange). Built on branch `straps-red`: `art.js:118-120` three cells now `0xe0312b`, `strap: RED` in `wear()`. Pictures `handover/pictures/looks/straps-red-before-after.png` (the choice sheet was `straps-red-or-orange.png`). The flight helmet's crest stays orange.
4. Dress by player or by seat: not asked again; by player stays.
5. Black boots under every swimmer's fins in release 1: to mention when the clip is shown to him.

## Limits

- The builder has its own `ball` and `pill` (art.js does not export them) and reads how coarse the game is building from `Art.rod`.
- `face()` (eyes, nose, ears, brows, mouth) is code, not rows: it is the same on everyone.
- Pictures: `node handover/tools/outfit-sheet.js` draws every `PEOPLE` row from the table beside the game's own figure and compares the pixels (pages in `handover/pictures/outfit-table/`, 179 cells, 0 differ on main bb3e958; `MUTATE=1` shows the compare catches a buckle moved 1 cm). One standing pose only; the dog is seen along its back; drawn on the tool's own canvas and light, not in a game scene. Nothing tried on a phone, tablet or controller.
