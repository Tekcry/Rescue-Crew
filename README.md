# Rescue Crew

Couch co-op rescues for one to four players on one screen. Cartoon 3D, physics-driven, built around teamwork and talking to each other.

## Play

Play at https://tekcry.github.io/Rescue-Crew/ once GitHub Pages is on (Settings > Pages > Deploy from a branch > `main`, `/ (root)`). Every push to `main` then updates it. Run `tools/version.sh 1.5` (the next number) before each push. It sets the number on the main menu and makes browsers load the new files.

Or open `index.html` in Chrome or Edge. Nothing to install, and it works offline. If a browser won't read controllers from a local file, run `npm start` instead.

1. Pick a rescue, a storm, helicopter or boat, and day or night. Then **Play**.
2. Press **A** on each controller to join. Keyboard: **Space** joins on WASD, **L** joins on the arrows.
3. Left or right changes role. Press **A** again when ready.

Roles are chosen for each rescue and remembered separately. **Pause > Roles** swaps them mid-rescue. AI takes the pilot or swimmer if nobody does, so solo play works from either seat.

The game never tells players what to do. Working it out is part of it. Button lists are behind **Controls** on the crew screen.

## On screen

- **Dots**, one per survivor. The ring is how long they have left. Yellow is in someone's hands or on the cable, green is aboard, faded green is safe at the lighthouse.
- **Dial**: the ball is drift, the arrow is wind, the outer ring is fuel.
- **Bar beside the swimmer**: grip.
- Damage shows as smoke.

## Rescues

| Rescue | What happens |
|---|---|
| Trawler | A capsized boat. Lift everyone straight into the helicopter |
| Tanker | Up to 14 people on a 190 m ship going down by the bow, with about 60 containers working loose and one person up in the control room. She lasts about three and a half minutes, then it is a water rescue |
| Fleet | Three wrecks spread out, sinking one after another, each with a life raft |
| Collision | A sinking tanker and a capsized trawler side by side, up to 14 people |

**On a deck.** The swimmer can stay on the rope and grab people from it, or unhook and run around in third person. Each hand has its own button and holds on only while it is down: one person in each hand, both hands on one person, or a rail to steady yourself. Bring them to the hook and clip them on for the winch to lift. Holding on tires the arms, everywhere. The pilot has to hold the rope near them. Decks heave with the waves, tilt as they flood, and people slide off. Containers snap their lashings one by one, slide, break the rails and float for a while before they sink. One that hits you knocks you flat. The more the ship tilts, floods and shudders, the harder it is to keep your balance.

**The lighthouse.** In the last three rescues the helicopter seats six (five in Fleet) and the lifeboat eight, so the pilot ferries people to a lighthouse on a rock. Hover low over its pad, or bring the boat alongside, and they get out one at a time. The winch or lookout can hurry them along. The pad also refuels. Meanwhile the swimmer can stay behind and gather the next group: people wait where they are left on a deck, and stay warm in a life raft.

A rescue ends when everyone is safe or lost and every swimmer is back in their seat.

## Helicopter or boat

The lifeboat is 17 m long, rides the waves on its own hull and always rights itself. RT goes ahead, LT astern. Swimmers dive in from the side deck and climb back aboard anywhere along the hull, bringing whoever they hold with them. People on a deck or an upturned hull jump in when the boat comes near. Its crane carries the winch and reaches a tanker's deck. Hitting things fast damages it. With Hover hold on, it keeps its place when you let go.

## Several swimmers, one winch

Up to three players can be swimmers. One goes down on the hook. The others can dive in and swim, and the one on the hook can catch another swimmer and bring them up. That swimmer can be holding a survivor too. Swimmers can also hold each other in the water. Once the hook is wound in, anyone in the doorway can take it.

**Dive.** Hold clip while sitting down. Any height works, but a bad entry leaves you winded.

**Flare.** One every ten seconds. It climbs, then drifts down on a parachute. The AI pilot flies to it.

**Float.** Every swimmer carries one. In the water it holds them up while their grip comes back, but they swim slowly. Swimming and holding people is tiring without it.

The screen starts as one picture, gives swimmers their own view as they leave, and splits that again if they swim apart. It closes up when they come back together.

| Role | Job | If nobody takes it |
|---|---|---|
| Pilot | Flies and watches the sea | AI |
| Swimmer (up to three) | Goes down the cable or dives in, and brings people up | AI |
| Winch | Runs the cable. Also has the light and life rings if there is no lookout | Pilot runs the cable |
| Lookout | Aims the searchlight at night, or a ring on the water by day. Throws life rings, looks around | Light follows the swimmer |

People in the light, or holding a life ring, last longer in the cold.

Pick day or night before each rescue. The searchlight only works at night, when life vests also blink.

The helicopter flies by its nose: tilt to move, turn with the pedals, and manage power for height. It keeps its speed when you let go, and a bank at speed pulls the nose round into the turn. Hover hold keeps height and brakes gently. In Fight the wind a hard tilt also sinks unless you add power. Turning never moves the camera.

## Physics notes

Ships ride the same waves as everything else. The tanker floods on a clock, so the bow goes under first and the stern lifts. Feet are planted and pushed off one at a time by a jointed body with momentum, so runners lean into turns, take time to stop, stumble, fall and get back up, and slide when it gets too steep. Each container is its own sliding weight with friction. There are two kinds of boat, the 25 m trawler and the 190 m tanker, drawn to scale with the people and the helicopter.

## Sound

The score is an original orchestral action piece in D minor, played by recorded strings, brass and drums. It is cut into layers that run in time and build as the rescue does: flying out, swimmer on the cable, carrying someone, last person. It is mixed to sit under conversation and never reacts to waves or grip. **Pause > Music** sets it to low, medium or off.

`tools/score.py` holds the notes and renders them to `js/score-data.js`. The players are Versilian Studios' [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and the hi-hat from [VCSL](https://github.com/sgossner/VCSL), both CC0.

The helicopter is three layers of real recordings locked to one blade beat: the deep thump, the chop of the blades, and turbine and downwash. They follow power, speed, banking and distance. `tools/heli.py` cuts the loops into `js/heli-data.js` from [ESC-50](https://github.com/karolpiczak/ESC-50) clips 1-172649-D, 4-175000-A and 4-175000-B (K. J. Piczak, ESC-10 subset, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), looped, filtered and mixed.

The lifeboat's diesels are synthesised.

Browsers only allow sound after a click or key press, so press a key once if everyone is on controllers.

## Controls

Controllers and full screen need the game's own page. Previews that show it inside another page usually block both.

On iPhone and iPad, tap the screen once, then press any button on the controller. For full screen, use Share > Add to Home Screen. A controller picked up mid-rescue takes over from a lone touch or keyboard player, or joins in the next free role.

| Pilot | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Tilt | Left stick | W A S D | Arrows |
| Turn | LB / RB | Q / E | U / O |
| More or less power (boat: ahead or astern) | RT / LT | R / F | I / K |
| Winch up or down | Y / A, or D-pad | T / G | Y / H |

| Swimmer | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Swim, swing, run | Left stick | W A S D | Arrows |
| Left hand, right hand (hold) | LT, RT | Q, E | U, O |
| Clip whoever you hold to the winch, or yourself with empty hands. Hold it to clip on as soon as the hook is in reach | X | X | J |
| Climb out or in, or over a ship's rail | A | Space | L |
| Dive, sitting down | Hold X | Hold X | Hold J |
| Flare | Y | R | I |
| Float, in the water | B | F | K |

| Everyone | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Look around (camera only) | Right stick. Press it to look past the nose. Or drag the picture | Z / C | , / . |
| Call who is next | B (swimmers: LB or RB) | V | M |
| Pause | Start | P | P |

Winch and lookout aim the light with the left stick and throw life rings with A (B for the winch).

## Code

| File | What it does |
|---|---|
| `js/rescues.js` | Roles and controls text for each rescue |
| `js/input.js` | Controllers, keyboard halves and touch as interchangeable devices |
| `js/crew.js` | Joining, roles and the crew screen |
| `js/storm/sim.js` | Physics: sea, helicopter, lifeboat, cable, people |
| `js/storm/ships.js` | Rescues, ships, rafts, running on deck, hooking people on, drop-offs |
| `js/storm/ai.js` | AI pilot and AI swimmer, for both craft |
| `js/storm/art.js` | People, helicopter, sea, sky and particles |
| `js/storm/fleet.js` | Tanker, containers, lighthouse, raft and lifeboat models |
| `js/music.js` | Plays the score's layers |
| `js/score-data.js` | The rendered score |
| `js/heli.js`, `js/heli-data.js` | Helicopter sound and its recorded loops, and the boat's engine |
| `manifest.webmanifest`, `icons/` | Home Screen app |
| `js/menu.js` | Directional menu movement |
| `js/main.js` | Loop, camera, sound, HUD and screens |

`npm test` plays every rescue in every storm without a screen, with AI alone and with a slow, clumsy stand-in for a person in each seat. `CRAFT=boat npm test` does the same in the lifeboat. `node test/deck.js` and `node test/swimmers.js` check the finer points.

## Next

- Fire ladder: one player works the ladder, the other goes through the window.

Uses [three.js](https://threejs.org) (MIT) and the Lilita One and Nunito fonts (OFL), bundled in `vendor/`.
