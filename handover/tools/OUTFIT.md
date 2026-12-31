# The outfit table: who wears and carries what, as data

`js/outfit.js` holds, as tables, everything class `Figure` (`js/storm/art.js:80-176`) decides today in about 35 branches over a dozen flags: one row per person, one list of rows per garment, hat or carried thing, and ONE function, `Outfit.build(d)`, that makes a figure from them.

State, 31 Dec 2026: the table and builder exist and are PROVEN EQUAL to today's figures. **Nothing loads the file; nobody looks any different.** `Figure` is not changed. Switching `Figure` over to the table is the next step and waits for the body-fit branch to reach main (see "After body-fit").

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
| `rescue` (swimmer, swimmer2-5, pilot, crew) | harness (orange straps), hems, boots | harness (red straps), arm bands, leg loops, knee pads, FINS; with strops: spare strops, flare pistol, knife, (axe) |
| `survivor` | lifejacket; dry: shirt | as above but lifejacket |
| `civilian` | harness if wet, shirt if dry | - |
| `turnout` | turnout coat, bands, fire boots, helmet and mask | same |
| `pressure` | pressure suit, bubble helmet; `d.nohat`: soft cap | same |
| `station` | shirt (they are always dry) | same, no fins |
| `dog` | dog lifejacket; dry: collar | - |

A new scenario dresses someone its own way without a new branch: `Outfit.build(d, { wear: { torso: ['trunk', 'lifejacket', 'buckle'], feet: 'fins', hat: 'cap' } })` replaces any part of the answer; `{ person: row }` gives a person who is not in the table.

## Proof

`node test/outfit.js` (about 110 s, no browser, no game file touched). It loads the game's own drawing code and compares `new Art.Figure(d)` with `Outfit.build(d)` piece by piece: same order, shape type, every corner within 0.002 mm, place, turn, stretch, colour, material, shadow and outline, and that both keep hold of the same pieces (bones, hands, feet, strops, pistol, eyes, brows, mouth, ears, tail).

- 71 looks in the game = 71 people in the table, colours and kits equal.
- 6,728 figures (every look x not a player / player / player with swimmer's gear x dry x hurt x helmet off x axe x two sizes): 380,292 pieces, 0 differ.
- The people of every rescue as its own sim makes them (trawler 11, tanker 17, rig 17, flood 15, fire 10, space 10, dead 12), built and then MOVED one frame by the game's own `Figure.update`: 0 differ.
- Background people with fewer faces (2 levels), and 212 figures with the merging `js/scenery.js` does: 0 differ.
- It catches a piece moved 1 mm (6,720 figures fail) and a colour one step off (tried, then put back).

## What the survey found (nothing changed here; for decisions)

1. Only the FIRST swimmer has a helmet. `swimmer2` to `swimmer5` have no `head` in `LOOK`, so they are drawn bare-headed with no hair (`art.js:141`: the helmet is for looks named exactly swimmer, pilot, crew). The table copies this; giving them `head: 'swimHelmet'` is a five-word change once looks may change.
2. A player in the pilot's seat is drawn with FINS and knee pads today (`fins = d.own && !fire && !space`, `art.js:82`). Owner rule "the pilot outfit follows the player" and "fins on a waist clip out of the water" both land here: in the table this is one cell (`feet` for flight crew).
3. The non-player pilot and crewman wear the orange-strapped harness, players the red.
4. Space crew indoors are `space: 1`, always dry: shirt and trousers, same rows as townspeople.
5. Figures that do NOT come from `Figure` and so are not in the table: paramedics' limbs (`js/fire/medart.js:33`, own limb builder, body sizes restated), first-person arms and gloves in fire (`js/fire/art.js:572`) and space (`js/space/art.js:200-206`), the cockpit arm (`js/main.js:266`), the extra hi-vis bands bystanders get after the figure is built (`js/scenery.js:52`, `L.band`). The fire first-person view reads `LOOK` for sleeve colours (`fire/art.js:574`, `:623`).
6. Colour tables are in four files (`storm/art.js:50`, `scenery.js:28`, `fire/art.js:6`, `space/art.js:7`); `PEOPLE` is all of them in one place.
7. A lifejacket's collar is placed 1 cm back whatever the body size (`art.js:115`, a missing `* S`); kept as it is with `raw`.

## After body-fit (branch `body-fit` in `rc-hands`, read only, tip 17a9e93 when surveyed)

What it changes in `Figure`, and where each lands in the table:

- Limb radii become named (`RU .07, RF .058, RT .09, RS .074`) with rings as radius + the SAME offsets this table uses: change the four numbers in `LIMB.human`; dog thigh `.068`. No row changes.
- Hands: the ball hand is replaced by `Hand.make({ kind })` (`js/hand.js`) with kind fire / space / flight / medical / bare / rescue chosen by look. Table: `HANDS` gets a `kind` per kit and the cuff row becomes the soft wrist band; the choice by look name (`/^(medic|para)/`) becomes a column of `PEOPLE`.
- Fins: each foot holds BOTH fins and boots and shows one (`this.fins`, `d.fins`); a slab on the back when off (`finBack`), to become the waist clip (its technique card is the branch tip). Table: `feet: 'fins'` becomes a pair with a rule, and the stowed fins a `TORSO` piece with `as` and `keep`.
- Dog legs drawn from the flanks, the trunk tilted forward (`d.D.back`), flat feet when seated: all in `update`, not outfit; the builder must pass `leg` through `bones` and `ends`.

Steps once body-fit's first release is on main (about 2.5 h agent time, one release, no look change):
1. Rebase `outfit-table`, re-run `test/outfit.js`, fold the changes above into the rows until it is equal again (1 h).
2. Replace the body of `Figure`'s constructor and `face()` with `Object.assign(this, Outfit.build(d))`, add `js/outfit.js` to `index.html` before `js/storm/art.js` uses it, move `ball`/`pill` in by export instead of the builder's copies; `LOOK` becomes `Outfit.PEOPLE` (the other three files' `Object.assign(LOOK, ...)` rows go) (1 h).
3. Proof for that release: a picture test instead of this one (the old constructor is gone): the same figures rendered before and after must be the same pixels; `test/smoke.js`; `test/same.js` is not affected (drawing only) but run it (0.5 h).

## Limits

- The builder copies `ball` and `pill` from `art.js` (they are not exported) and reads how coarse the game is building from `Art.rod`; step 2 above removes both.
- `face()` (eyes, nose, ears, brows, mouth) is code, not rows: it is the same on everyone.
- The table restates the colours of `LOOK` until step 2; the test fails if the two drift.
- Not looked at on a screen: the proof is that the pieces are identical, not a picture. Nothing tried on a phone, tablet or controller.
