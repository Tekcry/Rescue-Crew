# Rescue Crew

Couch co-op rescues for one to four players on one screen. Cartoon 3D, physics-driven, built around teamwork and talking to each other.

## Play

Play at https://tekcry.github.io/Rescue-Crew/ once GitHub Pages is on (Settings > Pages > Deploy from a branch > `main`, `/ (root)`). Every push to `main` then updates it. Run `tools/version.sh 1.5` (the next number) before each push. It sets the number on the main menu and makes browsers load the new files.

Or open `index.html` in Chrome or Edge. Nothing to install, and it works offline. If a browser won't read controllers from a local file, run `npm start` instead.

1. Pick a rescue, a storm, and day or night. Then **Play**.
2. Press **A** on each controller to join. Keyboard: **Space** joins on WASD, **L** joins on the arrows.
3. Left or right changes role. Press **A** again when ready.

Roles are chosen for each rescue and remembered separately. **Pause > Roles** swaps them mid-rescue. AI takes the pilot or swimmer if nobody does, so solo play works from either seat.

The game never tells players what to do. Working it out is part of it. Button lists are behind **Controls** on the crew screen.

## On screen

- **Dots**, one per survivor. The ring is how long they have left. Yellow is in someone's hands or on the cable, green is aboard, faded green is safe on the ship.
- **Dial**: the ball is drift, the arrow is wind, the outer ring is fuel.
- **Bar beside the swimmer**: grip.
- Damage shows as smoke.

## Rescues

| Rescue | What happens |
|---|---|
| Trawler | A capsized boat. Lift everyone straight into the helicopter |
| Tanker | Up to eight people on a ship that is going down by the bow. She lasts under three minutes, then it is a water rescue |
| Fleet | Three wrecks spread out, sinking one after another, each with a life raft |
| Collision | A sinking tanker and a capsized trawler side by side, up to ten people |

**On a deck.** The swimmer can stay on the rope and grab people from it, or unhook and run around in third person. On foot they take one person at a time by the hand, bring them to the hook and clip them on for the winch to lift. The pilot has to hold the rope near them. Decks heave with the waves, tilt as they flood, and people slide off.

**The ship.** In the last three rescues the helicopter seats four, so the pilot ferries people to a rescue ship. Hover low over its pad and they get out one at a time. The winch or lookout can hurry them along. The pad also refuels. Meanwhile the swimmer can stay behind and gather the next group: people wait where they are left on a deck, and stay warm in a life raft.

A rescue ends when everyone is safe or lost and the swimmer is back in their seat.

| Role | Job | If nobody takes it |
|---|---|---|
| Pilot | Flies and watches the sea | AI |
| Swimmer | Goes down the cable and brings people up | AI |
| Winch | Runs the cable. Also has the light and life rings if there is no lookout | Swimmer runs the cable |
| Lookout | Aims the searchlight at night, or a ring on the water by day. Throws life rings, looks around | Light follows the swimmer |

People in the light, or holding a life ring, last longer in the cold.

Pick day or night before each rescue. The searchlight only works at night, when life vests also blink.

The helicopter flies by its nose: tilt to move, turn with the pedals, and manage power for height. It keeps its speed when you let go. Hover hold keeps height and brakes gently. In Fight the wind a hard tilt also sinks unless you add power. Turning never moves the camera.

## Physics notes

Ships ride the same waves as everything else. The tanker floods on a clock, so the bow goes under first and the stern lifts. Legs are springs that hold a jointed body off the deck, so runners lean, stumble and slide when it gets too steep. The helicopter can land on a deck or hit the bridge.

## Sound

The score is an original orchestral action piece in D minor, played by recorded strings, brass and drums. It is cut into layers that run in time and build as the rescue does: flying out, swimmer on the cable, carrying someone, last person. It is mixed to sit under conversation and never reacts to waves or grip. **Pause > Music** sets it to low, medium or off.

`tools/score.py` holds the notes and renders them to `js/score-data.js`. The players are Versilian Studios' [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and the hi-hat from [VCSL](https://github.com/sgossner/VCSL), both CC0.

Browsers only allow sound after a click or key press, so press a key once if everyone is on controllers.

## Controls

Controllers and full screen need the game's own page. Previews that show it inside another page usually block both.

On iPhone and iPad, tap the screen once, then press any button on the controller. For full screen, use Share > Add to Home Screen. A controller picked up mid-rescue takes over from a lone touch or keyboard player, or joins in the next free role.

| | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Tilt, swim, run, aim light | Left stick | W A S D | Arrows |
| Pilot: more or less power | RT / LT | R / F | I / K |
| Reel in and lower | RT / LT | R / F | I / K |
| Turn the helicopter | LB / RB | Q / E | U / O |
| Look around (camera only) | Right stick or D-pad. Press the stick to look past the nose. Or drag the picture | Z / C | , / . |
| Climb on or off, grab, hook someone on, throw ring | A | Space | L |
| Hook or unhook the swimmer | Y | G | H |
| Call who is next | X | T | J |
| Pause | Start | P | P |

## Code

| File | What it does |
|---|---|
| `js/rescues.js` | Roles and controls text for each rescue |
| `js/input.js` | Controllers, keyboard halves and touch as interchangeable devices |
| `js/crew.js` | Joining, roles and the crew screen |
| `js/storm/sim.js` | Physics: sea, helicopter, cable, people |
| `js/storm/ships.js` | Rescues, ships, rafts, running on deck, hooking people on, drop-offs |
| `js/storm/ai.js` | AI pilot and AI swimmer |
| `js/storm/art.js` | People, helicopter, sea, sky and particles |
| `js/storm/fleet.js` | Tanker, rescue ship and raft models |
| `js/music.js` | Plays the score's layers |
| `js/score-data.js` | The rendered score |
| `manifest.webmanifest`, `icons/` | Home Screen app |
| `js/menu.js` | Directional menu movement |
| `js/main.js` | Loop, camera, sound, HUD and screens |

`npm test` plays every rescue in every storm without a screen, with AI alone and with a slow, clumsy stand-in for a person in each seat.

## Next

- Fire ladder: one player works the ladder, the other goes through the window.

Uses [three.js](https://threejs.org) (MIT) and the Lilita One and Nunito fonts (OFL), bundled in `vendor/`.
