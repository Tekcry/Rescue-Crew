# Direct links (jump)

A link that opens the game straight at a rescue, a place and a moment. No menu, no playing up to it.

- All links, as a page of big buttons: `jump.html` (live: `<live address>/jump.html`; in a preview: `<live address>/preview/<name>/jump.html`). The page builds its list from `js/jump.js`, so a new place appears on it by itself.
- One link by hand: `index.html?m=trawler&d=storm&t=day&seed=3&as=swimmer&at=hull-low`
- Links are relative, so the same ones work at the live address, in any preview and from a file.

## Parameters

| Name | Also | Values | Left out |
|---|---|---|---|
| `m` | `mission` | `trawler` `tanker` `rig` `flood` `fire` `space` `dead` | `trawler` (when `at` is given) |
| `d` | `weather`, `difficulty` | `squall` `storm` `monster` (also `easy` `medium` `hard`, `1` `2` `3`) | what the menu last had |
| `t` | `time` | `day` `night` (nothing in the fire or in space) | what the menu last had |
| `seed` | | a whole number, 0 or more. The same number is the same rescue | `3` |
| `as` | `role` | `pilot` `swimmer`; fire: `truck` `firefighter`; space: `astronaut` | the place's own seat; with no place, swimmer / firefighter / astronaut |
| `at` | `scene` | a place of that rescue, below | the rescue from its beginning |

One person opens a link. On a helicopter rescue the AI takes the other seat, as in any solo game. A controller picked up afterwards takes the seat over as it always does.

The page needs `m` or `at` in its address to do anything. Any other address is the ordinary game: `js/jump.js` is not even fetched.

## Places (34 links: 12 beginnings and these 22)

- trawler: `doorway` (seated, over the upturned hull), `hook` (on the wire just above the water), `hull-low` (in the water at the low side: the climb prompt), `on-hull` (standing on it), `pilot-hover` (flying, over somebody in the water)
- tanker: `doorway`, `pilot-hover` (over one of her crew on the main deck), `deck` (on foot beside them)
- rig: `doorway`, `pilot-hover` (over the helicopter deck), `deck` (on foot on it)
- flood: `doorway`, `pilot-hover` (over the garage roof), `roof-edge` (on foot at its edge: the dive prompt), `roof-low` (in the water under its eaves: the climb prompt)
- fire: `lift` (the truck's seat, at the boom lift's controls)
- space: `rail` (inside at the first rail past the port, helmet on, port open), `hull` (outside holding a rail, helmet on, one lanyard hooked on)
- trawler, tanker, rig, flood: `parked` (as the pilot, down on the pad at the base with the rotor turning: the Step out prompt). The helicopter is let down the last metres on its own power, held over the middle of the pad, until the rescue itself says it is parked. The trawler in a squall has no base: the link says so on the menu. In the flood the view opens turned to the side (from straight behind, the game's own camera there shows one dark colour)
- dead: no places yet, only its beginning

## Add a place

Everything is in `js/jump.js`. Find the table for the rescue (`trawler`, `tanker`, `rig`, `flood`, `fire`, `space`) and add a row:

```js
'my-place': { as: 'swimmer', say: 'One line for the button on jump.html',
  go: k => { k.over(k.hull(1, .1, 9), 14); k.run(10); k.free(k.hull(1, .1), k.V(-1, 0, 0)); k.run(40); },
  ok: k => k.mode === 'free' && k.d.wet > .3 },
```

- `as`: the seat. `go(k)`: puts the real rescue there. `ok(k)`: true when it is there (asked once, the moment `go` returns; `test/jump.js` fails the link if it is false).
- A new rescue: add its table to `POINTS`, its seats to `STARTS` and its name to `TITLES`.
- Then `node test/jump.js <rescue>`, and look at it in a browser.

What `go` and `ok` get (`k`), helicopter rescues:

- `k.s` the rescue (`Rescue.Sim`), `k.d` the player's body, `k.sw` the first rescuer not flying, `k.b` the first wreck, `k.mode` the body's mode (`sill` `skid` `off` `free` `fly` ...)
- `k.over(point, metres, from)` the helicopter with its winch over a point, everything aboard moved with it, held there until `go` ends (`k.pin = null` lets it go sooner)
- `k.run(n, me, top)` n steps of the real simulation; `me` is the player's own input (`{ grab: true }`), `top` the pilot's and the winch (`{ winch: 1 }` pays out)
- `k.until(test, most, me, top)` steps until `test()` is true
- `k.free(at, facing)` the body off the hook, on its feet or in the water there; `k.stand(deck, x, z, facing)` on anything in `s.decks`; `k.top(deck, x, z)` a point on its top; `k.on(deck)` standing on it
- `k.hull(side, along, off)` a point in the water off the upturned hull (side 1 is the low side); `k.keelTop()` a place to stand on it
- `k.asks('Climb up')` is that prompt showing; `k.level(x, z)` the water's height; `k.look(dir)` turn the camera

Fire and space: `k.s`, `k.d`, `k.mode`, `k.run(n, me)`, `k.asks(label)`. Space bodies are placed with the rescue's own `k.s.put(body, point, facing)`; call `wayIn(k)` first for anywhere past the ship (helmets, bolts, air, port).

Rules for a row:

- Set real state and step the real simulation. Nothing is drawn that the rescue is not doing.
- Keep the steps few: they run before the first picture. A step costs 2 to 4 ms on a desktop at sea, more on the tanker and in the fire. The slowest now is `hook`, 5 seconds of rescue.
- No `Math.random`. With the same seed the same link gives the same rescue (checked by the test).

## What a jumped game does differently

- A small blue tag at the left edge. It says `JUMP loading` from the moment the page's own script has run (before `js/jump.js` has even arrived), then `JUMP <rescue> <place>`. It goes when that rescue is left (Restart, Play again, Main menu all make an ordinary one).
- No best result is kept from it, and it is not measured against the kept best. The end screen says `(jump: not kept)`.
- The menu's saved choices and saved seats are put back after the jump, so the next ordinary visit opens as it was. (If a setting is changed during that same visit, the jumped rescue is saved with it.)
- Online: a page that is in an online game ignores the parameters. A jumped game can still be left for the menu and an online game opened from there in the ordinary way.
- The starting curtain is lifted by the clock: 1.2 s after the place is reached if it has not gone by itself (`Jump.LIFT`). The game's own curtain waits for a whole picture and counts again after every frame longer than a twentieth of a second, so on a machine whose frames are all that long it never lifted: the buttons showed over a dark screen and the rescue stood still. Parts whose shaders are not built yet may appear a moment after the curtain goes.
- A rescue with a scene of its own (fire, space, dead) is made once. Its title is no longer built first.
- If the place or the rescue is not known, the menu stays up and the tag says why.

## Test

```
export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules" && cd /c/Users/Micha/RescueCrew/rc-links && node test/jump.js
```

One line a link, with the ms from the tap until it can be played (place reached, curtain gone, rescue moving): over `LIMIT` (5000) fails the link. `THROTTLE=6 node test/jump.js` slows the processor six times, runs one link at a time and allows 5000 + 1500 for each time slower (12500 at 6); `LIMIT=<ms>` sets it by hand. Without `LIMIT` the test first brings up the plain page of a fixed older version (`PIN=<commit>`, 3a771a11 = v0.5.93 unless given) and makes the limit as many times longer as that took longer than on an idle machine (800 ms at full speed, 500 ms a time slower); its first line says how busy the machine was and what the limit is. A link over the limit is loaded again by itself, side by side with the same link of that older version, up to three times, and fails only if it is slower than 1.12 times the older one + 300 ms (longer on a slow machine) all three times. One link of each rescue is always loaded side by side, over the limit or not. `SLOW=<ms>` puts a delay in the loading on purpose, to see the test fail. The older version is taken with `git archive`, so the history has to hold it; set `PIN` to a newer release when loading has been made slower on purpose. Then: no parameters (file not fetched), the same link twice (same rescue, read at the moment of arrival with no frame played after it), results not kept, online ignored, touch screen seats, an unknown place, the loading tag (read while `js/jump.js` is still being asked for), slow frames (every frame made 100 ms longer: the curtain must still lift), `jump.html`. Last line `errors 0 []`. `node test/jump.js trawler` runs one rescue's links only. `BASE=http://127.0.0.1:8123/preview/<name>/ node test/jump.js` runs it against a served copy.

From the console of a jumped page: `Jump.check()`.

## How it is wired

- `js/main.js`: one line, above the line that begins `$('loading').remove(); aheadAll(); globalThis.__game = {`. When the address has `m=`, `mission=`, `at=` or `scene=` it fetches `js/jump.js` (same `?v=` as main.js itself) and calls `Jump.boot({ rescue, pick, clockTo, start, settleNow, unveil })`. The same line puts up the `JUMP loading` tag at once and says so on it if the file cannot be fetched.
- `Jump.boot` sets the rescue, level and time with the menu's own functions, joins one player, and calls the game's own `start()`. The seed: `Dice.seed` is stood in for during that one call, so `start()` itself is untouched. Then `settleNow()` sets the scene out whole at once and `unveil()` is the curtain's clock (above).
- `index.html` is not changed and no simulation file is changed.

## Limits

- Engines it has been run in: Chromium (all tests) and Playwright's WebKit 27.2 on Windows, phone-sized (956x440, scale 3, touch), software drawn at about 110 ms a frame. In that WebKit every link, and the ordinary Play button too, stopped behind the curtain before the fix; with it the fire and trawler links play. NOT run on a real phone or tablet or in Safari itself.
- The Play button on the menu still has the curtain fault on a machine whose frames are all over 50 ms (`rise()` in `js/main.js`): not changed here, the link's change is one line.
- Time to playable is about the game's own coming up (most of it) plus the place plus at most 1.2 s of curtain. Timing tool: `node handover/tools/jump-time.js file 6` (tables in `feedback/status/scene-links.md`).

- Tested headless on this machine only, from a file address. NOT yet run over http or inside a real preview copy (links are relative and jump.js is asked with main.js's own ?v=, so it should work; run the BASE line above to prove it). Not tested on an iPad, with a real controller or in a real online game.
- On a touch screen the seat is given to the touch controls for that seat; with a keyboard to the left half of the keyboard. A controller is only known to the browser after a button press, so it takes the seat over then.
- After the jump the rescue is live. An AI pilot flies where it thinks best, so a hover does not stay put: `doorway` and `hook` are right at the first picture and move on from there.
- `on-hull` stands the rescuer on the hull; it does not play the climb. The climb is one press from `hull-low`.
- `space` places make the way in as the game's own code leaves it when moored and open; the airlock doors are left as they are.
- The steps a place needs run before the first picture, behind the starting curtain. On a slow tablet `hook` may take a few seconds. Not measured on one.
- Sound starts at the first touch or key, as on any page opened without one.
