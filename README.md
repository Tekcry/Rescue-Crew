# Rescue Crew

> **Work in progress.** Unfinished builds and how to go on with them are in `handover/`. Whoever takes over the oil rig: read `handover/rig-notes.md` too, it is newer than the handover's own section. Take this note out when that folder goes.

Couch co-op rescues at sea, on a burning oil rig, in a burning building and on a holed space station, for one to four players on one screen. Cartoon 3D, physics-driven, built around teamwork and talking to each other.

## Play

Play at https://tekcry.github.io/Rescue-Crew/ once GitHub Pages is on (Settings > Pages > Deploy from a branch > `main`, `/ (root)`). Every push to `main` then updates it. Run `tools/version.sh 1.5` (the next number) before each push. It sets the number on the main menu and makes browsers load the new files.

Or open `index.html` in Chrome or Edge. Nothing to install, and it works offline. If a browser won't read controllers from a local file, run `npm start` instead.

1. Set the mission, difficulty, time and flying, then **Play**. Left and right change a row. Rows that don't apply are hidden.
2. Press **A** on each controller to join. Keyboard: **Space** joins on WASD, **L** joins on the arrows.
3. Left or right changes role. Press **A** again when ready.

Roles are chosen before each rescue and remembered separately for each. In the helicopter missions there are two: one **Pilot** and up to three **Swimmers**. That is only where you start: anyone can change to any free seat of the helicopter at any time (see Seats). Anyone dropping in mid-rescue presses **A** (or **Space** or **L** on a keyboard nobody is using) and picks from the places still free; everyone else stays where they are. AI takes the pilot or swimmer if nobody does, so solo play works from either seat.

The game never tells players what to do. Working it out is part of it. The buttons are behind **Controls** on the crew screen and **Settings > Controls > Button layout**: one drawing of the controller, keyboard or touch screen in your hands, with a few words on each button. Tabs split it into Pilot, Swimmer and Camera seat (Firefighter and Truck for the fire). LB and RB turn the page.

**Settings**, on the main menu and the pause menu, has the sound, music and score on one page, look speed and the button layout on another, and full screen on a third where the browser allows it.

## On screen

- **Count** at the top: people rescued out of the total.
- **Compass**, along the top of each picture, a quarter of the horizon wide. Degrees and points, centred on the way that player looks. On it: the wind (a small arrow, where it comes from), home base, people the camera has found (yellow), pings and team mates in their own colours. The one nearest the middle shows how far off it is, in metres.
- **Fuel** is the fine line under the pilot's compass, with the water tank above it on the oil rig. It colours when it runs low. The small dot on it is how fast the helicopter is slipping sideways.
- **Button labels.** Whatever you can use has a round picture on the middle of it, with your button on its corner, and beside it what to do and, under that, what it is done to: Pick up, Fire extinguisher. People go by what they do. One picture for each kind of action. What your own hands can do stands along the bottom as a button and a word, and stays there. In the helicopter, the ship and on the fire truck everything you can do is one list at the right-hand edge, with a tag for each player when several of you share the view. The winch hook has its label at the hook itself, where it clips on, and none while you are on it: the winch and Unhook are then in your own row. The guide line's label sits at the nearest place along the line.
- **Radio.** Orders and answers are spoken, each person with their own voice. With no AI partner about, the same button opens a wheel of calls to the other players, on this screen and online. An AI kept waiting says what it is waiting for, and says it again less and less often. Settings > Sound turns it off.
- **Holding somebody in the water.** Taken from behind, they lie on their back with their face clear and your arm across their chest. Some are in a panic (more of them in worse weather): come at one from the front and they climb on to you, push you under and wear you out until it is broken. People, the cable and the hook are solid to each other.
- **The hook never catches.** It drags over ships, rails, roofs and the rig and comes free every time, and the pilot has no cutter.
- **Settings > Display** moves all of it in from the edges: side margins, and top and bottom. On Auto, a screen much wider than 16 by 9 keeps it near the middle.
- **Ping.** Everyone has a button that marks the spot they are looking at, or the person or helicopter nearest the middle of their view: a pin in their colour for the whole crew, in the world and on every compass. It holds for five seconds, and there is no other until it has faded.
- **Bar beside the swimmer**: grip.
- Damage shows as smoke.

## Rescues

| Rescue | What happens |
|---|---|
| Trawler | A capsized boat in a squall: lift everyone straight into the helicopter. In a storm there are two wrecks, and in a monster storm three, spread out and sinking one after another, each with a life raft |
| Tanker | Up to 14 people on a 190 m ship going down by the bow, with about 60 containers working loose and one person up in the control room. She lies side-on to the seas and lasts about three and a half minutes, then it is a water rescue |
| Oil rig | 12 workers, different ones each time, scattered over a burning rig that is coming down. See **Oil rig** below |
| Flood | 8 to 12 people in a town the river has taken: on roofs, a stuck bus, a van, up a tree. The water keeps rising and runs fast down the streets. See **Flood** below |
| Fire | A burning five-storey building with up to 8 people inside. See **Fire** below |
| Space station | Debris has holed the Lab. 5 to 7 people: some inside with the air running out, one adrift outside with their line cut. See **Space station** below |

**Seas on deck.** Where a real crest stands up against the tanker's weather side it runs over the edge and across the deck. Ankle deep only pushes. Knee deep and up takes your feet away, makes you drop whoever you hold, and carries you towards the far rail, or through it once the rail has gone. Holding a rail with both hands, or standing behind a container or the deckhouse, saves you, and hanging on costs grip. Big seas break containers loose and climb over the top of the deckhouse. The deeper she sits, the more come aboard. In a Squall they are only splashes. Containers break loose from the top of a stack down, lean out over an edge and tip off it, and nothing stays up once what it stood on has gone.

**The crew.** People start all along the ship, two of them right aft behind the deckhouse. As the water reaches them they move up the ship a stretch at a time, each to their own spot, and some freeze and hang on. Few make it to the top of the deckhouse. Whoever is swept off is one more person in the water, a long way from the last.

**Wind.** The steady wind carries the helicopter along, harder on its flank than on its nose, so holding still means leaning into it. The nose tends to swing into the wind, gusts arrive in half a second from slightly different quarters, and the air is rough and sinking on the sheltered side of a ship, worst behind the deckhouse. Assisted trims out most of the steady wind and none of the gusts. Full control trims out nothing.

The wind is never steady for long. Over a minute or so it backs and veers, by about 45 degrees in a squall and 110 in a monster storm, and it drops into lulls and rises well above its average. The seas come in sets: a run of big ones, then a quieter spell.

**Drift.** Wind, waves and a tide carry everything afloat away from the wreck, each person at their own pace. Leave someone long enough and they are out of sight, and past about 280 m they are lost. `node test/drift.js` measures both.

**Waiting.** People do not all wait the same way. On a capsized hull one stands and one sits astride the keel. On the tanker some keep a hand on the rail, and when a sea is coming anyone who can reach a rail takes it in both hands and gets low. That often saves them: swept off their feet, they hang on by the rail for a few seconds before it tears them away.

**Being swept.** Knocked flat by water you can still push the stick to steer your slide, and hold a hand button to catch a rail as you go past. In a flood, a hand button near a roof edge, a pole or a tree holds on against the current. `node test/swept.js` checks these.

**On a deck.** The swimmer can stay on the rope and grab people from it, or unhook and run around in third person. Each hand has its own button and holds on only while it is down: one person in each hand, both hands on one person, or a rail to steady yourself. Bring them to the hook and clip them on for the winch to lift. Holding on tires the arms, everywhere. The pilot has to hold the rope near them. Decks heave with the waves, tilt as they flood, and people slide off. Containers snap their lashings one by one, slide, break the rails and float for a while before they sink. One that hits you knocks you flat. The more the ship tilts, floods and shudders, the harder it is to keep your balance.

**The winch cable.** Steel wire with a heavy hook. The wind leans it but does not float it, it hangs taut under its load and in a curve when it is slack, and it is solid along its whole length: it lies over a ship's rail, a deckhouse, a container, a wreck or the helicopter itself and bends there. Against the helicopter that is the cabin and the skids: with the load swung under and across to the far side the wire runs down the door side, bends under the skid and goes on from there, and the helicopter feels the pull where it bends. Slack wire has the stiffness of steel rope: it sags, loops and lies on a deck in a curve, never in a kink, and it is drawn as a curve through its joints. It does not hold anybody up: a rescuer clipped on with the wire slack stands on their own feet, and stays on them while fitting a strop. `node test/slack.js` checks the shape. Someone swinging on the wire as they near the door slows the winch, the way a winch operator does, so the swing is not wound up into the helicopter; `node test/hoist.js` checks that.

**The lighthouse.** In Tanker, and in Trawler from a storm up, the helicopter is rated for six passengers (five in Trawler, eight on the oil rig), so the pilot ferries people to a lighthouse on a rock. Hover low over its pad and they get out one at a time. The pad also refuels. Meanwhile the swimmer can stay behind and gather the next group: people wait where they are left on a deck, and stay warm in a life raft.

A rescue ends when everyone is safe or lost and every swimmer is back in their seat.

## The result

Every rescue ends on one page: stars out of five, a percentage, people saved, how many of the crew came back unharmed, hurt or lost, the time, and the best on this device for that mission and difficulty. It says **New best** when it is one. Nothing about it shows during play.

- **Stars.** Everybody saved is worth 80 per cent and a crew with nobody lost 20. Five stars and 100% are for both, and for nothing else. Short of a full save each person is worth an equal part of the 80, and the crew only move a run about inside half of the next person's part: a run with more saved always scores more than one with fewer. Every 20 per cent is a star, and anybody saved is worth one.
- **The crew** are players and AI alike, an AI pilot too. Coming back hurt is shown and costs nothing. Losing one does, and somebody who was lost stays lost here: at sea whoever comes as relief is another person in their place. Hurt in the fire and in space is a wound or passing out. At sea it is a bad fall or a blow from the hook, worn out in the water, arms burnt out on the rig, a shock from the live wire, or a falling plate. Stumbles do not count.
- **Best** is the higher percentage, then the shorter time: that is all the time counts for. It is kept in the browser only. Online everyone sees the same result and each device keeps its own best.

`node test/score.js` checks all of it. A crew member who dies and is replaced by a relief still counts as lost, and the page counts whoever is alive in the crew's places at the end as unharmed or hurt: a crew of two with one dead and relieved reads "2 unharmed, 1 lost". For the stars the crew is still as many as set out, so a death costs the same with a relief or without. `node test/relief.js` checks that for every way a relief can be built (the same body alive again, a new body in its place), and against the real rescues.

## Not everyone is just waiting

Each rescue rolls its own trouble, more of it in worse weather, so the same mission does not play the same way twice.

- **Trawler (Storm, Monster):** one or two people in the water are tangled in the trawl. Nobody can take hold of them until a swimmer alongside holds **X / J** to cut them free with the knife on their chest strap. The cook may still be inside the second hull, in the air that went over with it, tapping on the steel. In the water alongside, hold **X / J** to dive under for them: it takes one long breath and most of your grip, letting go half way means starting again, and their air does not last.
- **Flood:** someone may have slipped down a tree and be hugging the trunk at the water line, losing their hold. Someone else may still be in their car, afloat against a lamp post and going down: hold **X / J** beside it to break the window, then pull them out. Left too long they drown in it. And gran and the dog may never have got all the way out onto the roof: they are jammed to the chest in a gap in the slates, knocking and waving a rag. Hold **X / J** beside them to cut the boards away with the crash axe at your hip, and they climb out. The water reaches the attic in the end. If the house breaks loose first they go with it, still shut in, and are lost when it goes down: nothing lets them out but a rescuer.
- **Tanker and oil rig:** one or two people are badly hurt and flat on the deck, with a dressing round the head. They cannot walk or flee. One rescuer alone can only drag them slowly; with a second rescuer beside them, hands free, they move at a walk. A strop takes three times as long to get round them. The basket takes them at once.
- **Oil rig:** a worker or two may be hanging by their hands from a torn handrail off the edge of a deck. They cannot hang on for ever, and it is a long way down. The crane driver may be shut in the access cage outside the cab, nearly sixty metres up beside the boom, with the gate jammed: from the winch, hold **X / J** to force it. If the crane goes over first, they go with it.
- **Fire:** a child may be shut in a wardrobe: you hear them, and the heat camera shows them through the door, but only opening the wardrobe (**A / E**, any wardrobe opens) brings them out. Someone may be sitting out on an upper window sill: the ladder reaches them, or a firefighter at the window inside. If the room behind them goes up, they jump. The lift may have stopped when the power went, level with a floor or between two, with one or two people in it banging on the doors: see **The lift**. On Blaze and Inferno one of the first crew in may be down somewhere inside, the alarm on their air set sounding every few seconds. In full kit they are too heavy for one: alone you can only drag them (**B / F**), and it takes a second firefighter beside you to get them up onto a shoulder.

An AI partner cuts, breaks, forces and opens when it gets there, and comes to help lift if you tell it to follow you. Left to work alone it gets a downed firefighter up slowly by itself.

## Flood

The river is over its banks and the town is under two metres of brown water that is still coming up.

- **Where people are.** On roofs, on a bus stuck in the main street, on a van, in a tree, on a traffic signal. The lowest go under first.
- **The current.** It runs fastest down the middle of the streets and slowly through the yards. Anyone swept off is carried down to the railway bridge at the bottom of the town, where the water backs up, then under it and away down the river. Past that they are lost.
- **What the water brings.** Cars, tree trunks, crates and barrels come down the streets and knock into anyone in their way.
- **Roofs.** A swimmer can pull themselves out of the water on to a roof that is low enough, walk on any roof, and dive off the edge. The helicopter can set down on a flat one.
- **In the way.** Power lines down the main street, trees, the church spire and the water tower.
- **Climbing out.** A swimmer can pull up over any eave within about a metre and a half of the water, with somebody in hand if need be. Higher walls have a drainpipe near each corner, good for about five metres, which takes both hands and some strength. The AI rescuer uses both: it walks to the edge and jumps, swims round buildings, climbs out, goes in for somebody who is on their own rather than wait for a busy wire, and gets out of the water when there is nothing to do in it.
- **The live wire.** One power pole in the main street, a different one each time, has a wrecked transformer on it and a wire hanging into the water. It arcs every second or so. Within five metres of the end each arc jolts the muscles and takes strength; stay there, or go in with tired arms, and it kills. Touching the wire is the end. The sparks, the buzz and the flicker on the water are the only warning.
- **Houses that go.** Two to four timber houses give way in every rescue, different ones at different times. One creaks and shifts for a few seconds, tears off its footings, swings out into the street and rides down it, grinding along whatever it meets, with anyone on its roof still up there. A hard knock can take the next house with it. It comes to bits as it goes, or on the piers of the railway bridge.
- **Drop-off.** The helicopter is rated for six. The relief centre is on the hill to the east, with a lit pad.
- **The town.** Houses, two rows of shops (hardware, bakery, post office, inn), flats, a church, a garage, a warehouse, a water tower, a school with its sports ground and a fire station.
- **The valley.** The town lies on the floor of a mountain valley that bends out of sight up and down the river. Hedged fields, farms and houses climb both sides along two roads that go under the water, with forest above them and three ranks of mountains behind, the highest with snow. By night only the lit windows show. All of it is scenery: the physics treats the valley outside the town as open water.
- **The railway.** The line crosses the river on the bridge, runs on a bank to each side of the valley and goes into a tunnel at both ends. The station is on the east side, with a train held at the platform.

The rescue boat (`js/storm/rib.js`, `js/storm/ribart.js`, `test/boat.js`) is put away until it has a mission of its own. `boat: true` on the flood in `js/rescues.js` brings it back, with its wharf and its crew.

## Oil rig

**The rig.** A main tower five levels high with the drilling derrick on top, and a crane beside it with a 54 m boom. Quarters with a helipad, the wells and the flare stand on their own legs at other heights. Catwalks one person wide and steep stairs join them. The derrick, the crane and the flare are too tall to fly over, and there is steel above most of the decks, so the helicopter only gets close at the helipad, the roof of the quarters and six small ledges hung off the sides.

**Coming apart.** No two rescues fail in the same order. The blocks swap times with each other, and so do the catwalks between the same two blocks, so a way across always lasts while there is somewhere to cross to. The three pick-up ledges on the middle block tear off one by one, though one stays as long as the block does. Plating and beams fall from the upper floors all the while, more of them later on: a crack and a trickle of rust, then a second later they land. They knock people down, may leave a survivor needing to be carried, and go through a rotor.

**Getting people out.** The helipad goes first, in about a minute and a half. After that swimmers go down on the winch, unhook and climb through the rig. Anyone who can walk follows the swimmer they meet. Anyone hurt has to be led by the hand. Bring them to a ledge, clip them on, and the pilot lifts them. The helicopter seats eight.

**Water.** Nobody on foot has any. The helicopter's water cannon is the only way to clear a path: it wets steel for half a minute or so and drains the tank in 30 seconds. It cannot see through a deck, so the pilot has to find an angle. The pilot can switch it on and aim it by looking. Better, someone takes the camera seat and works it in first person: either stick aims, the right hand button sprays, and the pilot is left to fly. Leaks light again once they dry. Whoever works the cannon sees it from their own seat in the cockpit, a hand on the joystick that aims it. The jet is one stream that thins and breaks into drops, bursts into a fan where it lands, and does not lie on the rig: it runs to the nearest edge and falls off in threads, and a deck is dry a few seconds after the jet moves on. The jet hurts whoever it hits, a little strength or a little life for every lump of water, and after enough of it throws them off their feet the way it is going, over an edge if there is one.

**The pilot's view of the winch.** With the wire out or someone at work below, the camera moves out to the door side and tips down, so the helicopter sits at the top of the picture and the hook and whoever is under it are clear of the tail. It slides across rather than turning, so the stick still means the same thing, and goes back behind when the wire is in.

**Rotor wash.** A hovering helicopter throws air down, and it runs outwards along the ground. From 12 m up nobody minds. At 9 m people on a deck or roof sway and step about, at 7 m they are brought to their knees, and at 5 m they are blown over. Rescuers who are braced ride it out, a floor overhead keeps it off, and people boarding at a low hover duck under the hub where it is calmest. Nothing tells the pilot but the people below.

**The sky** is one triangle that covers the screen, where it was a dome of 1,200. Each pixel works out which way it looks: a high overcast deck, low cloud in masses driven under it by the wind, bright where it is thin or faces the light and dark under its bulk, rain hanging from the far cloud, and haze into the horizon. A storm closes the deck over to grey. By night the moon stands where its light comes from, with stars only in the gaps; lightning lights the cloud it is in; the town lights the cloud over the fire.

**The helicopter** is the most detailed thing in the game and one of the cheaper ones to draw. Its rotor head has a swashplate, pitch links, dampers and aerofoil blades with swept tips; a turning rotor leaves a smear behind each blade. The instruments, radios and overhead switches are painted panels lit from behind, so they cost two triangles each. Trim too small to show a rounded corner is built square. The body is one lofted skin: the glass, doorway and paint are squares of that same skin, so nothing can gap, and a second skin lines the inside. Each side has one sliding door as wide as its doorway; the far one is shut and the near one is run right back on its rail. The nose is a solid cone up to the foot of a framed windscreen, with a solid roof over the pilots. Inside are the two pilots' seats, two seats behind them facing aft on the far side, and four across the back wall, with the strops, slide rope, first aid kit and folded basket on the wall above; anyone beyond six sits on the floor. On the oil rig the water cannon hangs from a tank slung under the cabin on a boom braced to the nose. About 23,500 triangles in 69 pieces, where it was 30,600 in 82.

**The rotor.** The blades reach 8.3 m out from the mast and turn 3.5 m above the cabin floor. If they touch anything solid the flight is over: a roof, a chimney, a pole or its wires, a tree, the hillside, a ship's deckhouse or cargo, the rig's legs, masts, jib and derrick, a piece of it coming down, an upturned hull, the sea. The blades break up and are thrown clear, the airframe is swung round and off whatever it hit, and with no lift it falls as eight tonnes falls: 54 m takes under three and a half seconds and ends at 30 m/s. What it lands on holds or gives way by how hard it comes down. A ship's deck and the roof of a block of flats hold. A house roof caves in under it, as deep as the flood in the house lets it, and a petrol station canopy or a bus roof gives sooner. On the rig the blow is the same as a falling piece of the rig's own steel: a catwalk under it is cut and goes, a deck is jarred and weakened. Nothing warns of any of it. An AI pilot keeps its blades and tail about 3.4 m clear of anything solid it can see, in every mission, and on the rig hovers above everything within 11 m; a gust, falling steel or its own speed can still catch it.

**The tail.** The tail rotor is a small disc on the end of the boom, 10 m behind the mast, and the tail is the part most easily put into something: backing up to a wall, turning beside a pole, landing with a building behind. If the tail rotor touches anything it is gone; a knock on the boom costs part of it, by how hard. With it gone nothing holds the airframe against the main rotor and the helicopter goes round about its mast, up to half a turn a second in the hover, and wanders as it goes. The pedals work only what is left. The spin is as strong as the power being asked for: lowering the lever and going down eases it, pulling the lever to stop the descent winds it up again, and flying fast lets the fin do most of the lost rotor's work. So there is a way down for a good pilot: keep the speed on, come down, and drop the lever right at the bottom. Set down still going round with the power on and the skids catch, it goes over, and the blades are in the ground. An AI pilot that loses its tail does not know this trick.

**The airframe.** The helicopter's body is solid: nose, cabin, engine cowl, boom and fin are tried against every wall, roof, gable, deck, hull, mast, pole, wire and floor of the rig, and it stops, slews and tips where it meets them. Nothing of it passes into anything. A blow hurts the part that took it, by how hard it was: a knock on the cabin dents it and it flies on, a hard one crushes it in and the stick gives less for the same push, and at speed it is finished. A blow on the engine costs power; a hurt engine climbs slowly and a dead one will not hold the helicopter up. A heavy landing bends the skids, a harder one takes them off and buckles the floor, and with the skids gone it can only be put down dead slow: with any speed on it goes over. A hard blow on the engine or the fuel, or a wire parting across the airframe, may set it alight. Alight, the engine fades and the fire reaches the fuel in its own time, sooner in a wreck than in the air and at once if it lands hard; then it blows up, and what it stands on takes the blast. The sea puts the fire out. Nothing on the screen says any of this: it is in how the helicopter flies, the smoke, and the sound.

**What it strikes.** The thing struck takes the same blow where it was struck. The rig's steel takes it as it takes any other load. In the town a chimney is knocked off its roof, a wire is cut (that one wire), a cross-arm goes with all its wires, a pole or a tree goes over to a hard enough blow and takes the wires that ran to it. Coming down belly first on a roof is a weight landing on it: a house roof gives, a block of flats holds. Walls hold; a hole through a wall or a roof where it was hit is not built yet.

**People and the helicopter.** A turning rotor kills whoever meets it, at once: crew, casualties, anybody. On level ground both rotors turn above head height, so it takes a higher place to stand, a slope, a tilted helicopter or somebody swinging on a short wire to reach one. The helicopter itself kills whoever it is dropped on (coming down at more than 2.5 m/s) and whoever it runs into at more than a fast run; set down on at a normal landing's pace, or nudged, they are knocked over and pushed out from under it. When it blows up it kills everybody within 9 m and throws down those within 18. Those sitting in it or on its skids are not in its way; what a crash does to them is the lives rule, which is not built yet. Nobody is warned.

**The supply ship.** Lies off to the south. Hover low over its deck to set people down, refuel and fill the tank.

**Where the water goes.** It lands, spreads, runs down stairs and leaning decks, drips through the catwalks and pours off the edges on to whatever is below. It puts out fire where it runs. The jet knocks people over, so aim past them.

**Coming down.** Fire weakens each part of the rig until it leans and falls: catwalks first, then the crane and the derrick, then whole sections. Water buys time. Steel scorches, glows and rots into holes, and gas explosions throw people off their feet. Nothing is left standing in the end but the stumps of the legs and of the risers under the middle block: a piece that catches on a stump and stands out of the sea works loose and breaks up within a few seconds, and one that has come down part way into a deck is eased back up on top of it. Nothing stays in the air with nothing under it.

**How it falls.** Every floor, stair, catwalk, tank, container, leg and length of crane boom is a solid block with its own weight. Nothing passes through anything.
- *Before:* the section groans, rivets fly from its joints with a spark and a trickle of rust, and it leans, stops as if it might hold, and leans again. There is always half a minute or more of this, however hard the section was hit. The only things that go sooner are a catwalk whose tower has gone and one cut through by falling steel.
- *A tower* (the quarters, the wells, the flare, the middle) buckles at the two legs on one side and turns over about the other two. Containers and tanks slide off first, the upper floors shear away, and it breaks up into floors, then into halves and what stood on them, as it strikes.
- *The derrick* loses two columns, bends, and goes over to the west, on to the catwalks and sometimes the roof of the quarters.
- *The crane* is the big one. The brake on its turntable lets go and the boom swings round on the wind: across the pick-up ledge and the catwalk to the flare while the derrick stands, right across the top deck once it has gone. The stays part and whip, the boom comes down, folds where it is hit and lies there. A length of it that lands across a catwalk it could not cut does not stay on it: the chords holding it to the next length part and it slides off and goes on down. About ten seconds later the tower goes over to the east and drags it off into the sea, the hook block swinging after it.
- *A catwalk* snaps in the middle, and each half swings down from its own end before it tears off. The helipad and the ledges hang by their edge for a moment too.
- *What it lands on* shakes, loses squares of deck and some of its strength, catches fire, and has its containers knocked loose. Catwalks and stairs are cut through, the last way across included: nothing is kept standing for being the only way off. A blow can start the next collapse, but only with the same warning first. People close to it are thrown off their feet, and a helicopter in the way is shoved and holed.

**Burnt.** Nothing pushes a rescuer out of the flames on the rig. Standing in them burns the strength out of their arms in a couple of seconds and kills them about three seconds after that; they walk out or they die. Somebody being held or carried burns as fast as somebody standing. Going into the sea does not undo a burn.

**Crushed.** Nobody rides a falling deck into the sea.
- Anybody standing on a floor, stair, catwalk, ledge or the helipad at the moment it breaks free dies at once. So does anybody hanging from its edge, shut in on it, or within four metres under it. What stands on a section goes with it: the helipad with the quarters, the crane, the derrick and the ledges with the middle block.
- Anybody a piece of two tonnes or more lands on at five metres a second or faster dies at once (seven if the piece is already afloat). Lighter pieces, small falling plates and beams, and heavy pieces that only slide into somebody still knock them down or hurt them as before.
- Somebody on the winch wire with their feet off the deck is not on it, and does not go down with it. Under it, they are under it like anybody else: the wire spares nobody.
- A survivor is lost. A rescuer is lost, and a relief may come by the rule in Losing someone.
- The groaning and the lean are the warning. People who can walk leave a section that has started to go, and any catwalk, stair or ledge made fast to it, for one that has not. If there is no way off and it is half way over, they climb the rail on the side it is not falling to and jump. The hurt cannot get up, and die with it unless they are carried off. So do the people hanging from a handrail and the crane driver in the cage. People in the water swim clear of a tower that is leaning.
- A plate through the turning rotor takes the blades off, and the helicopter comes down. One that meets the cabin is one blow, however long the helicopter takes to get clear of it.

**In the sea.** The first big piece throws up a crown of water and then a column up to thirty metres high, and sends out a ring wave about a metre high that lifts the supply ship, swimmers and everything afloat. Burning steel goes under in a cloud of steam. Most of it comes up again: decks, the accommodation blocks, containers and tanks float low, roll and drift, some for ten seconds and some for two minutes, then fill and go down. The legs, their bracing, the derrick and the crane sink at once. When the sea is crowded with wreckage, what is afloat fills and goes down sooner. What floats is solid: people in the water make for it and hang on, and a swimmer can hold it with a hand button or climb out on it (**A / E** where it lies flat and low). `node test/collapse.js` measures all of this, and four times a second walks every floor, loose piece, fire and person to see that each is standing on something, falling, afloat or gone, and that nothing is above the stumps at the end. It also checks the half minute of warning and who is crushed. `node tools/rig/shot.js . handover/pictures/collapse/end-storm- tools/rig/end.js` (with `W=squall`, `storm` or `monster`) brings every section down, counts what is drawn above twelve metres from three sides and takes the pictures.

**An AI crew on the rig.** The AI pilot watches the fuel: it heads for the supply ship while there is still enough to get there, and fills up whenever it is down on the deck anyway. While the crane's boom swings it gets out from under it and does not climb into it. It only hovers, and the rescuer only waits to be lifted, where there is open sky: the boom, the derrick and the flare count as steel overhead, as the decks do. A rescuer who goes down for somebody and comes back up without them leaves that person for a minute and tries the next. One with no strength left in their arms goes up to the seat to rest. The AI crew treats a section as going once it leans, and with it whatever stands on it or is made fast to it. A rescuer on foot does not go to fetch anybody on one, walks off it with whoever is following if the hook is not to hand, and stays on the wire over it; the pilot comes for them before anything else and winches them off it. Nobody is put down on a section that is nearly over, or in the water within sixty metres of a tower that is: the crew waits for it to fall. The crane driver is weighed with everybody else by how long each has left, and the crane goes early: the pilot hangs the hook beside the cage, the rescuer stays on the wire, forces the gate and brings them up. Somebody in the water under the steel is reached from the nearest open water: the rescuer goes down there and in to them on the wire. On foot the rescuer keeps out from under the boom while it swings and away from a length of it lying on a deck until the crane has gone, is not set down on anything that hangs from a section already well over, and goes back for a follower who is hurt and has fallen behind instead of waiting for them. People on the rig go onto a stair by its first step and leave it by its end, and step back from the edge of a floor where the one next to it has gone. People in the water swim hard, near a metre a second, away from a section that is leaning over them, and a hand flare left on something that has gone into the sea goes out. Somebody hanging from the edge of a deck by their hands is fetched by the AI crew the way the crane driver is, from the wire, where the wire can reach them; one hanging low under tall steel is picked up from the water after they drop. A rescuer held up by a fire the hose cannot get at (under the deck above) leaves that person for a minute and a half and is set down another way. People with no way off a section that is going jump sooner, once it is a third of the way over. A run of rail that something heavy lands on is bent flat over the edge. With somebody in hand the AI rescuer walks wide of the rail down the side of a stair, which used to pull that person in and the rescuer back with them. So that nothing has to be built by the graphics card at the moment a section breaks up, each kind of thing in the sea missions that is hidden or out of sight at the start is handed to the card to build in the background and then drawn once into a single pixel, one kind with each picture, over the first seconds of a mission (`node tools/rig/warm.js <root>` runs every mission by day and by night and prints what the first pictures cost; `node tools/rig/frames.js <root>` lists every long picture through a whole collapse).

## Several swimmers, one winch

Up to three players can be swimmers. One goes down on the hook. The others can dive in and swim, and the one on the hook can catch another swimmer and bring them up. That swimmer can be holding a survivor too. Swimmers can also hold each other in the water. Once the hook is wound in, anyone in the doorway can take it.

**In and out.** On the winch it is one at a time: go down, unhook, and the pilot reels in for the next. Two can come back up together, one holding the other. When the helicopter hovers low over a deck, the helipad or the supply ship, everyone can step straight out or climb straight in. A rescue ends once everybody is back in the helicopter, or standing on the pad beside it.

**The rescue strop.** Nobody goes on the hook without one. Hold them and hold clip for two seconds: a yellow loop goes round their chest. It can go on before the hook arrives, so a second swimmer can get people ready. With the hook in reach they are then clipped on. Two swimmers holding the same person do it in one. Stop halfway and it works loose. Once fitted it stays on until they are in the cabin, so clipping them again is instant. Lift someone without it and only your arms hold them, which tires you half as fast again in the air. Swimmers wear a harness and need no strop. A swimmer carries two, coiled at the left hip where everyone can see them, and the hook comes down with one of its own each time it has been wound right in. With the hook in reach its strop is the one used; away from it each one fitted is one of the swimmer's two. With none left nothing goes on until the hook arrives, or the swimmer sits in the cabin again and takes two more from the rail on the far wall. One that works loose goes back where it came from. Whatever a swimmer carries is on them to see: the ring on their back, the strops at one hip and the flare pistol holstered at the other. `node test/strop.js` checks all of this.

**With an AI rescuer, the winch is the order.** Pay it out while they sit in the door and they take the hook, step down on to the skid, ride it down and get to work on whoever is near where they land: strop on, on the hook, "Take them up", and the next one is ready while you lift the first. They come up themselves with the last. Orders still work for anything else.

**Dive.** Hold clip in your seat in the doorway and you push off the sill and drop close in under the door, without the hook. Hold it out on the step of the skid, where you stand with the hook clipped on, and you go with it: whoever has the hook on keeps it on, and the drum runs free behind them until the pilot touches the winch. Clip again in the water to let go of it.

**Guide line.** A light rope with a weighted bag, let down from the hook when a swimmer is off the cable. Take it with the right hand and hold to pull the hook to you. An AI rescuer does the same with the same buttons: it goes for a line let down within 12 m of it in the sea (18 m on a deck), takes it, and hauls the hook in rather than going after it. On your feet it then stays round your waist with both hands free for the casualty, the way a deck crew tends a hi-line, and the hook stays within reach. Hold the right hand again with nobody to grab and you pull more in. The float button lets it go, and so does being knocked down. In the water it has to stay in your hand. Pulling costs grip, and it runs out again if the pull is too hard. `node test/line.js` checks it. If the helicopter drifts more than 34 m off, or the bag jams, it parts at a weak link. There are three, and the lighthouse has more. The line has weight: it drops and hangs like wet rope, lies over a rail or the corner of a container and bends round it, and drags along what it touches. Alone out there with the AI flying, the AI keeps the hook at hand for you while you are off it, as it does at the winch when a person flies, and lets the line down unasked if the hook has hung out of your reach for a while; your own winch buttons still come first, for 5 seconds after each touch.

**What tires a swimmer.** Holding someone who is not clipped on, swimming, steep seas, hauling the guide line, bracing against water on deck, and being knocked down. Hanging on the hook costs nothing. Grip comes back quickly in the seat, in seconds on the float, and slowly standing still on a deck.

**On the trawler.** The upturned hull is a round back of wet steel, and boots hold on it near the top. Stand still or walk along it in a Squall and you stay put; go too far down the side and you slide. Hold a hand button beside the keel to kneel and hang on to it. A sea running knee deep over the hull takes the legs from anyone who is not holding on, and in a Monster it throws you off sooner or later. Someone you let go of up there sits down and holds on. From the water alongside, alone and with both hands free, **A / E** (Climb up) takes you out over the bilge keel on the low side on your hands and feet, hold by hold for about ten seconds: it leaves you low on the round of the hull with the walk up to the keel still to do, there is no climbing with somebody in hand or in tow, and the high side is out of reach unless a sea lifts you to it.

**Taking hold of someone.** People on deck turn to a rescuer in front of them and stand still with their arms up for the strop. The AI rescuer slows down, stops at arm's length, faces them, and waits with them while the strop goes on.

**Winch, alone.** With nobody human flying, the swimmers run it themselves from wherever they are, on the same buttons the pilot has: RB / LB on a controller (the D-pad up and down still work), T / G, Y / H, or Lower and Reel in on touch. Orders are then on D-pad right. Touch the winch and it is yours for the next five seconds, which is how to make it wait.

**The AI pilot beside a person.** Nobody has to tell it anything. With no order standing it flies its own plan, the same one it flies for an AI rescuer: to whoever is next, a steady hover for the rescuer to step out over, the winch down with them and up with whoever is on it, the hook kept by a rescuer who is off it, home when the cabin or the fuel says so. An order overrides that. One with an end (to the pad, to a place or a person, the raft, the fire) stands until it is done; any other (hold here, stay over me, winch up or down) stands for 20 seconds after the last word, and then it is back to its own judgement. While an order stands it holds the helicopter where it was told, winds in an empty hook it is about to fly off with, and lifts whoever is strapped and hooked on a second after the hook takes them, never while a strop is still going on. `node test/own-plan.js` and `node test/solo-winch.js` check it.

**Flare.** One every ten seconds. It climbs, then drifts down on a parachute. The AI pilot flies to it.

**Worn out.** A swimmer who runs out of grip in the water has 15 seconds to be pulled out, or they are lost. In Monster the cold and tiredness both bite harder. Being on the winch is safe: go up and rest.

**Life ring.** The same float can be given to someone in the water, which keeps them going longer. Sitting in the helicopter gets you a new one.

**In the doorway and on the skid.** Rescuers sit on the side of the doorway facing out, legs over the skid, up to three side by side. The one with the hook holds it in their lap. To go out on the winch they take the hook (the climb button), put a hand on the sill beside them and slide forward off it, feet down on to the step of the near skid, in one move of about two seconds, and stand there facing out, clipped on, one hand on the hook and one on the sill, resting their arms. Anyone seated may take the hook from the lap of the one who has it, until somebody is out on the step with it; after that a press does nothing and they wait in their seat. When the winch pays out they step off and their weight comes onto the wire. Wound back up, they get their feet on the step again and climb in from there. Someone they bring up goes in at the door first. Only one stands there at a time; the others wait in the doorway. With the basket fitted they sit straight into it from the door instead.

**Overloading.** The cabin takes two people more than it is rated for, and the one after that stays on the wire. Nothing on screen says so. An amber lamp comes on in front of each pilot, visible through the windscreen too, and a soft two-note chime sounds every two and a half seconds. At two over, the lamp flashes and the chime comes twice as often. Both stop as soon as enough people are off. Each person over the rating makes the climb slower, a hard turn cost more height, and every gust take more, and anyone on the wire as well makes it worse. An AI pilot goes to drop people off at the rated number.

**Life raft.** Outside the oil rig, the helicopter carries one packed raft, standing in the doorway. The pilot pushes it out over open water (B on a controller, Space or L on a keyboard, Raft on touch), or a swimmer sitting in the doorway does (B, F or K). It falls as a canister, opens on the water in a couple of seconds and holds six, who stop getting colder in it. Let go of someone beside it and they climb in. The helicopter lifts them from it later, in the same way as from the trawler's own rafts. Landing on the pad puts another raft aboard. An AI pilot drops it on the order Drop raft, and an AI swimmer fills it on Into the raft: on the hook they let go once the pilot has carried them alongside, and loose in the water they swim people over.

**Rescue basket.** It rides folded against the cabin's back wall. With the winch wound in and nothing on the hook, the pilot swaps the hook's strop for it and back (D-pad up on a controller, G or H on a keyboard, Basket on touch). It lifts two people at once and nobody in it needs a strop: bring someone to it and press clip. The price is that it catches the wind and swings. A basket that will not keep still can still be tried: it is a steel cage on a string, and it knocks down, injures or kills whoever is pushed at it, by how fast it is moving. It is still when it is sitting on a deck, in a squall, or when a second rescuer with empty hands is beside it holding it. So in a storm, in the water, it takes two. A rescuer who takes the hook while the basket is on it rides in it, sat on its floor with a hand on each rail, and the basket cannot be put on or taken off while anyone is climbing out or on the hook. Set down on a deck, in the water, or on anything else that takes its weight, they step out (the clip button, which now says Step out), load it from outside, and send it up without them. They get back in the same way when it comes down empty (Get in): nobody climbs into a basket with people in it, and nobody is grabbed or stropped from inside one. An AI rescuer does the same when its pilot has fitted the basket: down in it, out, people in two at a time if the pilot leaves it down for the second, and up in it last or when called back. Where it cannot be loaded, alone in a storm with everyone in the water, it stays in its seat and says Basket swinging, and it says the same stood beside a basket that will not keep still with someone in hand. AI pilots never fit it.

**Slide rope.** A thick rope lies coiled by the door. Out on the step, with a deck or the water more than 3 metres below, put a hand out (LT or RT) and you slide down it in a couple of seconds, without the winch. The rope is 22 metres long: from higher than that you come off the end of it and fall the rest. Any rescuer can, one after another or together, so the hook stays free. It hangs from the helicopter: the pilot ought to hold still until feet are down. If the helicopter is moving, the ground is not: above a fast walk it takes your feet from under you, and at speed it is a fall. Getting back up is still the winch's job. The tanker has two winching areas painted on her deck, yellow rings on the two stretches with nothing standing on them. Kicked out of the door it falls ahead of you, hangs taut above your hands and loose below them, lies where it lands, and is hauled back in once you are down.

**Float.** Every swimmer carries one. In the water it holds them up while their grip comes back, but they swim slowly. Swimming and holding people is tiring without it.

## Nothing is refused

The helicopter missions do not stop you doing something because it is dangerous, do not warn you, and do not quietly save anybody. The button says what it always says.

- **Falls.** A fall is paid for by how fast it ends and on what, rescuers and survivors alike. On steel or a roof: about 4 metres puts you on the floor, 6 injures, 10 kills. Into water: about 20 metres injures and 45 kills, and a clean dive is good for more. Injured means a rescuer is down for three seconds and loses half their strength, and a survivor is hurt, as the ones found hurt are. A body that is dead lies as it fell, limp, a survivor's as much as a rescuer's, and slides with the deck if the ship lists.
- **Unhooking** works at any height. So does letting go of somebody.
- **Stepping out** of the pilot's or the camera seat works in flight: on to a deck if one is just below the door, otherwise out and down. An AI takes an empty pilot's seat as before.
- **No strength left** on the hook, in the air: off it you come.
- **Drifting off.** A rescuer in the water who gets as far from the wreck as a survivor can before being lost is lost too; in the flood the river takes them under the bridge.
- **The hook, the basket and whoever is on the wire** hurt who they hit: an empty hook from about 5 m/s knocks down and from 12 injures, and does not kill; the basket or a loaded hook does that at half the speed and kills from about 7. Somebody swinging on the wire into somebody else is a blow to both, the one stood still the more. In the water all of it is cushioned.
- **The life raft** goes out wherever it is pushed out. Over a deck or a roof the canister bursts on it and is wasted, and it does to anybody under it what forty kilos does. The AI still only pushes it out over open water.
- **Rotor wash** is the same on a helipad and under a low hover as anywhere, it rolls whoever it has knocked down along the deck, and it swings whoever is on the wire.
- **The winch wire** never parts, whatever is on it and however hard it is pulled.

## Seats

The helicopter has a pilot's seat, a camera seat beside it and three places in the doorway. While you sit in one of them, a tap on one button moves you to the next that is free. Hold it and a wheel of the three comes up: push the left stick (or the move keys, or slide a finger) at a seat and let go to take it. A seat somebody is in is greyed and shows who, by their colour and number, or AI; the doorway is only greyed when all three places are taken. What you pick goes in with your other controls, so it is the same on every computer. It takes about a second, through the cabin. Every player has a body of their own, the pilot too, in a blue flight suit.

- **Nobody at the controls:** the AI has them at once and holds the helicopter where it is until it gets an order. When someone sits down there again it hands over without a jolt. Alone and at the controls, you get an AI rescuer.
- **Parked.** Set the skids down on a pad, a deck, a flat roof or a field and let go of the power, and it is parked. Rotor turning, it does not slide, rock or drift, and on a rolling deck it goes exactly where the deck goes. It leaves when somebody adds power. While it is parked everyone aboard can step out at their own door, the pilot included, and get back in to any free seat. The AI does not take it away while its pilot is on foot, unless it is ordered to or whatever it stands on is going.
- **On foot** a pilot can do everything a swimmer can.

**The camera seat** looks through a stabilised camera in a ball under the nose, and the searchlight goes wherever it looks. Zoom is one to ten times. It keeps to the place it is pointing at while the helicopter moves. By night the picture is thermal: people and engines white, sea and ground dark, dimmed by heavy rain and spray. A button swaps it for the plain picture and back.

**Squall only:** **The scanner** watches that picture, as the search systems on real rescue aircraft do, and draws a box round anything warm and the size of a person. It needs them in the picture, in line of sight and big enough: closer or zoomed in, in clearer weather, and not behind a wave, a wall or a hull. After about a second of steady view the box firms up, and that person is marked on everyone's compass and in the world until 25 seconds after they were last seen. Now and then it looks twice at a bit of warm wreckage. `node test/scan.js` measures it.

**Taking the camera seat does not change what you see.** X opens the camera (on the rig, the water cannon; spraying opens it too) and A looks up again.

**The laser** (hold RB with the camera open, keyboard X or J, touch Laser): a green line from the camera turret to whatever it is on, with a bright spot there, seen by the whole crew. In a Storm or Monster nobody is found or marked by the machine: the person at the camera spots them, and says where or points. An AI pilot flies to where it points.

On the oil rig the same seat works the water cannon from the cockpit, and zooming in goes over to the camera. `node test/seats.js` and `node test/parked.js` check the seats and the parking.

## Pictures

The screen starts as one picture, gives swimmers their own view as they leave, and splits that again if they swim apart. It closes up when they clip on to the hook or sit back in the helicopter.

| Role | Job | If nobody takes it |
|---|---|---|
| Pilot | Flies, works the winch | AI |
| Swimmer (up to three) | Goes down the cable or dives in, and brings people up | AI |

People in the light last longer in the cold.

Pick day or night before each rescue. Out at sea, night is close to black. What there is to see by is what real crews carry:

- **Searchlight** under the nose. It goes with the camera when someone has the camera seat, and otherwise shines where the pilot looks. In a Squall it then settles by itself on anyone the beam gets close to. In a Storm or Monster someone has to find them. An AI pilot works its own light.
- **Thermal camera**, from the camera seat.
- **Hoist light**, straight down, while someone is out.
- **Head torch** on every swimmer. It points where they look.
- **Glow stick** on the hook, and lights on some life vests, not all. Reflective tape on the vests flashes back when a beam crosses it.
- On the rig, the deck lamps fail after about two minutes.

The helicopter flies by its nose, in the style of Battlefield 2: tilt to move, and more tilt with more power goes faster. The stick sets the lean itself: a small push is a small lean, full stick is about 20 degrees, and it levels when you let go. Pull the nose up to slow down. The bumpers swing the tail, and a bank at speed pulls the nose round into the turn. **Assisted** also holds height and brakes when you let go. **Full control** levels more slowly, keeps drifting until you stop it, and sinks slowly without power. Turning the helicopter never turns the camera: only the right stick does, and pressing it looks past the nose. **Pause > Camera** has a setting that follows behind the tail instead. Without hover hold, the power stays where you leave it and trims itself to the weight on board, so a level helicopter in still air keeps its height. Gusts, a hard lean, a downdraught behind a ship or someone coming onto the wire still move it, and it will not come back by itself.

## Fire

One player runs the truck, up to three go in as firefighters. AI fills either job. Bring people to the ambulance.

**The building.** Five storeys of flats off one corridor, four to a floor, stacked the same all the way up as a real block is: kitchen, living room, bedroom and bathroom each. The ground floor gives up a kitchen to the lobby and has the laundry, and the top floor joins two flats into one. Windows sit on one grid, the same on every floor and either side of the middle. Every room is furnished for what it is, lit by ceiling lights, lamps and wall lights along the corridor, and all of it burns, falls apart and goes dark as the fire reaches it.

**Stairs and lift.** The stairs open on the corridor of every floor and nowhere else. One lift shaft stands in the middle of the building, across from the street door, and opens on every corridor in the same place, with the store cupboard beside it. A lit number over its doors tells which floor the car is at, with an arrow when it is caught above it or below it. The doors are steel: only a crowbar moves them, in three heaves. With the car in front of you, help people down or up out of it by hand (**A / Space**), or let them step out if it is level. Doors opened where the car is not are an open drop, and hitting the bottom kills at once, as does a fall of more than about a floor on to the car. A shorter drop on to its roof only hurts: whoever took it opens the nearest doors from inside, and anybody else there can be handed out through them. Nobody is left alive in the shaft where no one can get to them. `node test/shaft.js` checks it.

**The fire.** Always at night. Every square metre of floor burns, runs out of fuel, gets wet and dries again. Each room tracks its heat, smoke, oxygen and unburnt gas. Smoke fills a room from the ceiling down, spills over the head of the door into the corridor, and rises through the stairs and the lift shaft, which fill from the top. With the layer at head height you see about an arm's length standing: crouch under it. A shut door keeps it out, open windows and fog from a hose clear it. Water turns fire to steam and leaves embers, which smoke and flare up again if they are not soaked. Fire spreads along ceilings, through open doors, up the stairs and through burnt floors, and comes back in rooms that were put out but left hot.

**Reading it.** Walls, floors and ceilings brown, blacken and crack where it has burned, in a V that spreads out as it climbs, and the marks never fade. Doors char from the top down on the side facing the fire. Smoke hangs in a layer that thickens and drops, and pushes out under and around shut doors when there is fire behind them.

**What works, as it does for real crews**

| Technique | In the game |
|---|---|
| Door control | A shut door holds fire back for minutes. Forcing one lets air in |
| Read the smoke | Smoke puffing round a shut door, stained windows and heat with little flame mean a room starved of air. Open it and it blows |
| Vent it first | Break its window from the ladder and wait, and the gas clears before anyone opens the door |
| Crack the door | Stay low and open it a hand wide, put fog through the gap, shut it, then go in |
| Heat camera | Sees through smoke, in the colours real crews' cameras share: white hot (cold is black, warm is white, people white), then yellow from 150 degrees, orange from 300 and red from 450. Flames, the hot layer under a ceiling, embers, hot doors and anything that burned a minute ago all show, and water shows cool. It sees surfaces: a fire or a person behind a wall or a door only shows as a warm patch on it |
| Sound the floor | Look down and swing the axe. Solid boards thud, burnt ones crack |
| Cool the gas first | Short sprays at a hot ceiling stop a room flashing over |
| Jet or fog | The jet reaches further. Fog shields you and cools gas close by |
| Stay low | Air near the floor is cooler and clearer |
| Standpipe | Connect a reel to the red pipe on the floor below the fire and take the hose up |
| Vent, enter, isolate, search | Up the ladder, break the window, get in, shut the door, search |
| Air | The last third of the bottle is for getting out. A low heartbeat starts then, and quickens |

**Tools.** The truck stands with every locker open and like beside like, on the side facing the building: six axes, four crowbars, four water cans, three hose reels, and four spare escape ropes hung over the reels (look up at them). **A / Space** takes one and leaves a gap, and puts it back in any free place of its kind. You carry an axe or a crowbar, not both, so taking one hangs the other up. You start with an axe from the rack. It cuts doors, walls, windows and weak floors. The crowbar springs a locked door quietly and in about a second (hold **RT / E** at the lock side), levers the lift doors apart and gets a beam off somebody twice as fast, but cuts nothing except glass. The heat camera is always on the chest. Carry a hose reel in both hands to the red pipe on any landing (or to the truck) and connect it. The reel stays there and you walk off with the nozzle. Disconnect it and the hose winds back to the reel, which can then be carried to another floor. The truck's ladder has a platform to ride and a water cannon. The basket has two places to work at along its front rail: the water cannon in the middle and the drive panel beside it. Two people do both at once. One alone changes over with **A / Space** and lets go with **Y / R**. From the panel it moves at under half speed, a full basket is slower still, and the seat on the truck overrides it. There is room for two crew and one or two rescued people, who step out by themselves on the ground. An AI firefighter with no way up on foot waits by the truck for the platform and rides it to a window. Whatever a firefighter carries is on them to see: axe in the hand or on the belt, heat camera in the hand or on its chest strap, air set on the back. Its tank runs dry unless someone runs the supply hose to the hydrant.

**Falling apart.** Fire eats the floor above it. Plaster drops, boards sag and crack, then sections fall through and spread the fire below. Weak spots give way sooner under your weight. Whatever is no longer joined to an outside wall, the brick round the stairs and lift, or a partition still standing underneath comes down in one piece, with its joists, its plaster and the furniture on it. The pieces break on what they hit, damage it, set light to it, heap up on each other, and burn away. Nothing hangs in the air with nothing holding it. The edges of a room hold longest, and water stops it. `node test/ruin.js` checks it. Inner walls burn through too, and plaster comes away to the laths. A room that blows takes its door, and often a wall and parts of the floors above and below, with it.

**Water can.** Nine and a half litres under pressure, about forty seconds of spray (**RT / E**). It holds a doorway or puts out a fire that is still small, and does little to a room that is alight. One hand carries it and the other works the nozzle, so your tool stays on the belt and you cannot hold a hose. **Y / R** stands it on the floor, and picking somebody up does the same. Hung back on the truck it fills up again from the truck's tank.

**Escape rope.** Every firefighter wears one, fifteen metres long. At a broken or open window above the ground **A / Space** hooks it over the sill, and there it stays: anybody on the crew can slide down it, one at a time, but not with somebody over the shoulder. People who can walk go down it too when you send them out, or after the firefighter they were following has used it, but not at the back of the building. Yours is spent once it is set; take another from the truck. A burning room burns it through in about five seconds, and so does fire out of a window it hangs past. Whoever is on it then falls.

**Doors.** They swing away from you, push aside whoever is behind them, and move you out of the way rather than shut on you. A locked one rattles.

**Carrying.** You kneel, take hold and heave them over your right shoulder, where they hang loose and swing as you walk. You are slower, use more air and have no hands free for tools. A firefighter who goes down can be carried out too. With one person on your shoulder you can drag a second along the floor by the wrist. That is slower still.

**Flame.** A turnout coat does not catch light, but fire gets through it. A second in the flames is only a fright, three leave you injured, and five put you down. The coat blackens and smokes, the visor cracks, and your breath comes hard. The smoking stops; the burnt cloth stays burnt, and lets the next fire through sooner. A floor that is alight gives way under you quicker. Anybody over your shoulder has no such coat and burns at once.

**Getting hurt.** A room that blows kills whoever is standing in the doorway and puts anyone low there on the floor until they are carried out. Further off it only hurts. Falling through a floor hurts and takes the hose out of your hands, and a ceiling coming down on you hurts too. An injured firefighter is slower and uses more air, and mends outside. Either can leave you pinned under a beam: someone has to lift it off (X), and after a minute under it you pass out. An AI partner, even the one on the truck, comes for you.

**Who you find.** Not everyone waits at a window. Some have passed out in the smoke, some are asleep in bed and may wake and walk when you reach them, some hide in the far corner of a room and make no sound, some are pinned under a beam, and some can walk and will follow whoever finds them down the stairs, as long as the way is not burning or locked.

**Sending people out.** Anyone awake and able to walk goes when you tell them it is clear (**A / Space** beside them; everybody in earshot goes). They run the real way out by themselves, one behind another. Flames, a hole, or smoke down to their heads stops them: they back off, crouch, call, and look again a little later. A firefighter beside them takes them through smoke, but never through fire.

**The ambulances.** Three wait down the street with their back doors open. Whoever is set down is fetched by a pair with a stretcher. Whoever walks out is met, given a blanket and walked over. An ambulance with both stretchers filled drives off. People count as safe from the moment they are in the street.

**The hose.** Each reel holds 18 m, and that is all there is. From the pipe on a landing it covers about two thirds of a floor, so the far rooms take another way in: the ladder, or a hose from the truck. It lies where you walked, round every corner and door frame and over the steps, and it does not stretch. When the reel is empty it draws tight round whatever it passes and stops you. Go back the way you came and it lets go, and the slack winds in behind you. A hose through a doorway keeps that door from shutting: it rests ajar on it, and air gets through.

**The nozzle.** Water leaving it pushes back. The jet comes out at 31 m/s, fog at 17 and the truck's cannon at 40. Opening it takes about half a second to build to full pressure, and the line jumps as it does. It uses the same water as a gentler hose would: 6.5 litres a second from a pipe on a landing, 8 from the truck, 24 from the cannon.

| | On your own | With somebody behind you |
|---|---|---|
| Holding it | It climbs and wanders, by six or seven degrees. Crouching more than halves that | Nearly still |
| Moving with the water on | A creep, a little over 1 m/s | About 3 m/s |
| Moving with it shut | 3.7 m/s | 3.7 m/s |
| Opened at a run | It gets away from you, whips about for a second or two and knocks down whoever is next to it | It holds |

To help, come up behind whoever has the nozzle and press **A / Space**: the button says **Back up**, and under it **Hose**. You take the weight of the line, keep up by yourself while your stick is still, and let go by walking off or pressing **Y / R**. An AI partner that is following you does it without being asked. Fog kicks less than half as hard as the jet.

The jet throws chairs and lamps over, washes loose debris along the floor, drives people back, bursts open a door that is not latched and only rattles one that is locked. The cannon pushes the whole basket back by up to a hand's width at full reach, and it swings to rest when the water stops. `node test/nozzle.js` checks all of this.

**How the AI works a hose.** In arcs, not at one flame after another: short bursts at the hot gas first, then the base of the fire from side to side, then it shuts the nozzle, lets the steam clear, looks, and goes back over what still glows. Alone it shuts the nozzle to move.

**One outlet, one hose.** A pipe or truck outlet with a hose on it shows **In use**, and under it **Outlet**, to anybody holding a reel. There is nothing to press: it is only telling you. And a hose somebody is holding cannot be disconnected by anyone else. An AI never takes a hose off an outlet to put its own there. A hose is 18 m, too short to reach a corridor from another landing, so when the pipe on a floor is taken it uses a line lying there, connects to the truck (ground floor), or backs you up on yours.

**Told to put a fire out,** an AI partner starts where you send it and then goes on, room by room, to whatever else it knows to be burning on that floor: fire it has seen, heard of over the radio, or seen glowing under a shut door. It looks back into the rooms it has done before it reports the fire out. When it follows you and its hose will not reach any further, it puts it down and comes along.

**What the AI looks after.** It shuts the door on a fire it is walking away from, unless a hose runs through the doorway, somebody is in it or still in the room, or it is about to go back in. It steps off boards that are burnt nearly through, if it can see them. With a third of its air left it goes out and does not go back for a hose. The platform stands still while anybody climbs on or off.

**How the AI searches.** It knows the plan of the block, since every floor is the same, and nothing else. All the rest it has to see (through smoke only as far as anybody could), hear (a cry gives a rough place, not a room), feel with the back of a hand on a shut door, or be told by the other AI over the radio a few seconds later. It goes to the floor that is burning, then the ones above, then below, finishes one flat before the next, and looks round each room until it has seen the floor of it. With both hands free it holds up the heat camera, which shows it people, flames and the floor through smoke, but only straight ahead and not round corners, and it looks at each wardrobe with it. With a hose in its hands it has no camera. A room it cannot get to is left and tried again later. Two of them search different floors. People who can walk are sent out, not carried, while it goes on to the next. It turns back for a new air bottle with a third left. Driven back by heat without water, it searches another floor first. If the floors that matter most are cut off, it asks for the platform and goes in at a window before it searches below the fire. It does the same from the street when it knows of somebody on the second floor or higher and the way up is burning. When every room has been searched and somebody is still missing it goes round once more, and stands still for a few seconds in each room with a wardrobe to listen. Cut off inside, it goes to a window on the street side and waits for the platform there.

**The fire sets the clock.** No room stays clear in a burning building. After about twelve minutes (eleven on Inferno) the smoke is through every gap, under every door and down the lift shaft, and over the next few minutes it fills every room to the floor, whatever is shut or open. Nobody still inside lasts long after that, not in a wardrobe, not in the lift and not sitting in a window, so a rescue is over inside twenty minutes whatever the crew does. Nothing on screen counts down: you see the smoke come, under the doors and, from the street, out round every window that is still shut, and people who were hiding start to cough.

**An AI firefighter is careful with flame.** It runs through only as much fire as its coat will take: about two metres in a sound, cool coat, less in one that is hot or burnt thin, measured along the way it means to go and only from what it has seen. Floor beyond the fire that it has not seen lately does not count as a far side. Faced with more, it waits, and then goes for water or another way; only with its air nearly gone does it run regardless. No other step takes it into flame it can see. Caught in fire, it makes for the nearest clear floor, tries another way if a push gets nowhere, and otherwise goes back to where it last stood clear. Nobody who goes down in the flames gets up again while the flames are on them or within a step of them, the doorstep included. The AI holds back from a burning lobby from the doorstep as it would inside.

**The AI and the platform.** Stepping out of a window onto the platform with somebody in your arms is a drop, and they land on the deck. The AI steps out only when the platform is up at the sill and standing still, the AI at the controls holds it still while that happens, the firefighter lifts them again before doing anything else, and with somebody lying on the deck the platform comes down and stays down; it is not taken back up as a water tower with them on it. A firefighter carrying somebody never runs through flame: they wait, and then go to a window for the platform.

**The AI looks up.** A ceiling gives warning before it comes down: plaster falls from it, then it groans. The AI notes a ceiling it can see that has got that far and counts the floor under it as a worse way to go, as it does a weak floor. It still passes under one when there is no other way, and a ceiling that comes down with no warning catches it as it would anybody.

**Big fires can beat a single AI.** One firefighter who has to find people first cannot be everywhere, and on Inferno some are lost before it reaches them. More hands, and somebody saying where to look, make the difference.

**Water.** What comes out of a hose stays in the building until it drains, boils or soaks away. It pools, runs under doors and down the stairs, drips through floors and pours through holes. Deep or fast water pushes people and can take their feet away. A straight jet knocks people over.

**Doors.** The axe cuts where it lands. Hack out the lock and the door opens. Hack out enough of the middle and you can climb through.

**Stairs.** They burn and fall like any other floor. The ladder is the other way up.

**On screen.** Firefighters see through their own eyes and always have their own picture. The truck seat stands back so you can see the ladder. Doors, people, reels and anything else in reach show the button to press, for whichever controller, keyboard or screen you are on. Dots mark things a step further off. The bars at the lower left are air and heat.

## Space station

Up to four astronauts, all in the same suit. One player on their own gets an AI partner, who follows, helps at the hatch, brings in anyone of the crew who has passed out, and takes orders. Two or more have no AI with them. Bring people to the ship. Somebody who has passed out stays out and has to be strapped into a seat: hold Use at a free seat with them on your line or in your hand. Those who are awake find a seat by themselves.

**The way in.** The rescue begins aboard the ship, already joined on to the station, in the dark. Everybody takes a helmet from the suit rack (the visor lights up when it goes on) and whatever tools they want. At the hatch, let the air through at the valve and loosen the bolts, then crank it open. The hatch says what it is still waiting for. Playing again (until the page is loaded afresh) starts at the hatch with that done.

**Night.** The rescue begins just after sunset. It stays dark for a minute and a half to two and a half, and the sun comes up a few seconds after the first of the crew is out on the hull. After that every orbit has 100 seconds of light and 60 of dark. Each camera carries a searchlight that shines where it looks, the ship has lamps in its nose and round the ring, and a fault can be logged in the plain picture only while something lights it. The heat picture needs no light.

**The list.** Damage is found as you go. People who are awake in the next room are heard knocking, but only with air on both sides of the door: nothing is heard through a vacuum. Somebody adrift is found by seeing them. A look through the window of a shut hatch shows what is wrong behind it, the plan on a wall and the board of switches show what the station keeps an eye on, and outside anything in plain sight within sixteen metres counts. So does a camera held on something for a second, once the ship is flying again. Hold down on the D-pad to see the list. The maps on the walls show only what has been found.

**Control.** This is the one mission with somebody to guide it. The crew tell the control centre by radio what they have found and done, and it answers a second or three later, with a hint where to look and not the exact place. The words are shown as they are spoken. It knows only what it has been told, and does not repeat it back. Settings > Sound > Radio turns the voices off and leaves the words.

**The visor.** The helmet glass marks what the crew have found, and only that: a hole, a plate to fetch for it, people, somebody adrift, and the ship when you have somebody to bring home. While it is in another room the mark stands on the next door on the way: on its lever while it is shut, in the middle of it once it is open. One mark is bright, with what to do there, to what, and how far it is. Before the hatch is open it leads to the helmet, the air valve, the bolts and the lever, and with somebody passed out aboard, to a free seat. The others are faint, and fainter still when nobody can get there yet. A mark out of sight waits at the rim of the glass and points the way. The picture from behind the ship marks the port, or the shaft when that is what is wanted next, and the cameras mark whatever has been logged.

**Joining on.** The port is at the end of the Hub, and the shaft is in the ship's tail, so the pilot backs in. Within about 15 metres of the port the view flies over to the camera on the ring by itself (A changes back and forth). While it does, the sticks act as seen in that picture. Its brackets draw together the faster you close, and turn amber when that is too fast to be caught. Bring the ring to within a couple of metres, slowly and square. Somebody at the shaft (Y again, once it is near) runs it out and slides its ring over the middle. The petals catch, the ship swings to rest, and winding the left stick round closes the twelve hooks. When the pressures match the hatch can be opened. One person can do all of it, a step at a time. After that everybody can get up (RB) and float through. People are safe once they are aboard the ship.

**The end.** Once everybody has been brought aboard (or is lost) the crew decide. When the last of them is in the ship it is over. Or they go on and mend what is left: with every fault put right the lights come back room by room, the hum returns and the station stops turning. The count is of people, whichever way it ends.

**Flying again.** With its hatch shut, the pilot can let go of the station (A in the seat), and come back as often as they like. The ring at the end of the shaft catches anybody adrift within a metre and a half, if they are not going by too fast. It takes hold of a propellant module whose clamps are off, which can then be pulled away straight. The hull shelters whoever is behind it from a shower, and the lamps light the dark side. Flying off for good, 75 metres out, ends the rescue with whoever is aboard, once nobody of the crew is left on the station.

**The ship** has four rooms in a line: the cockpit, the rescue bay with the tools, the bay for people and the airlock. A hard knock lets air out through a small hole in its side, which any suit can patch (hold Use). It goes on the list and the maps by itself. While the ship is joined on, the hole drinks from the station's tanks.

**Moving.** LT and RT (Q and E, U and O) are your left and right hand. Squeeze one and it reaches for the best hold ahead, closes on it and draws you past. Let go and you glide on as you were going. So: left, right, left, right. Both together stop you and hold you still. You go where you look, or the way the left stick says. A hold beside or behind you is something to push off from. A hand that has closed on something never lets go by itself, indoors or out: held on to for too long, the arm runs out and stops you. In your own picture your hands stay where you can see them, at rest and through a pull. A hand closes only on what the arm can reach: squeezed with nothing in reach it does nothing, and nothing draws you across a room. Adrift indoors with nothing in reach, the air the fans move carries you slowly to the nearest rail; outside nothing does, which is what the lines are for. Nothing is drawn on a hold to mark it. Your body comes round after your look, and your head turns only as far as a neck does: with both hands shut on a rail the arms stop you coming round further than they reach, so let one go to turn right round. Arms keep to what a shoulder, an elbow and a wrist do, and go round your chest and each other, not through. Hold A and let go for a push with the legs. The longer it is held, up to about a second, the harder the push, and the legs fold as it winds up. Legs push against something: with nothing in reach of a hand or a foot there is no push. Nor is there anything to turn against: adrift like that your body keeps the way it lies, and only your head turns, until a hand, a foot or a line has something again. People push people: run into somebody and you share your speed with them by what each of you weighs, and whoever has hold of something gives less. Winding in on a line, your hands turn over as fast as the line comes in, each shut on it as it pulls. As you hold to push off, the picture draws back a little and your head ducks: that is your legs folding. Your helmet is solid at its full size, and the computer's crew, like you, turn on nothing when they are adrift. There is no up in space but your own. LB rolls you to the left and RB to the right for as long as it is held (2 and 3, or 8 and 9, on a keyboard), gently at first and right over if you keep it down. Looking up or down, held past the end, takes you over head first. The picture is your helmet's and rolls with you. Nothing rights you, and adrift only your head rolls, as far as a neck does. Settings > Controls > **In space** has an automatic way instead, which is also how the touch screen and the AI climb.

**Dev view.** For whoever is building the game: **Settings > Display > Dev view**. With it on, in space, pressing the right stick in looks at your own body from behind, a little above, and pressing it again goes back to your own eyes. Hold the left stick in and the right stick takes that view round you and over you; it goes back behind when you leave the view. Where the body would hide the hands it is drawn thin, and in a narrow room the view goes above you before it goes inside a wall.

**Solid.** Nobody goes through anybody, through a loose rack or through a wall. Two pass easily in a room and in a wide hatch, but not in the shaft or the ship's own doorways: those are taken head first, one at a time, legs drawn up, and whoever turns back inside one goes out feet first. A hand that cannot get to the hold it wants gives that hold up for a few seconds and takes another. AI crew give way there, first to people playing, then to whoever is bringing somebody.

**Arms and legs** are the body's own: bones of a fixed length, an elbow and a knee that swing no faster than a joint does, a hand that closes round the rail it holds or lies flat on a wall or a door. A limb that would be inside a wall, a rail or somebody else swings its joint round to where there is room, and folds in against the body when there is none. It is not perfect yet: in the shaft and against a door frame a limb, or the head of somebody being led, can still be in the wall for a moment (`node test/space-limbs.js` counts how often and how far).

**Bringing people.** Hold Use on somebody who cannot move and they are tied to your waist, two at most. They trail behind on a short line and both your hands stay free. Hold Use on them again to untie them. Prompts show only for what is within reach and in plain sight. A hand squeezed while looking straight at somebody close by takes hold of them instead.

**Tools.** You can carry one of each kind. A row of squares low in the picture shows what is on you, with the one in hand lit, and B (1, 0, or Next tool on the screen) takes the next. Everything carried hangs on the suit. When a job needs something you do not have, its name stands under the prompt.

**Two lanyards outside.** Nothing is automatic. Two short lanyards hang from the bar across your chest, each with a hook. The bar is the one place on the suit you can see for yourself, so every line is seen to start there: a steel ring on the bar, and at the far end the hook shut round its rail. A lanyard hangs in a bow by whatever it has to spare and is straight only at its full length. X clips one on to the rail in reach, and the second on to the next rail before the first comes off: hold X to take off the one further back. A hook slides along its rail with you and stops at the rail's end. The two marks at the lower left show them: a closed yellow hook round a bar is on, a faint open hook is off, a red broken one has been parted by debris. Y pulls you in on a lanyard, hand over hand. There is no jet. With no hook on and both hands open you drift, and there is no way back by yourself: once you are lost for good you start again aboard the ship, as anybody of the crew who is lost does.

**The long line.** One 25 metre line is on a reel by the outer door. Hold Use there to take it, and again to stow it. It is made fast to a ring on the chest bar, and when it leads away behind you it goes over your shoulder. The reel gives a little more than is needed and takes it up again lazily, so the line hangs in a bow and is straight only while it is pulled on. Y brings in whoever is on it, hand over hand along the line with both hands while the reel takes up what they gain. A line that has been cut trails from its wearer in loose bends. It is how one of the crew goes out after another who is adrift, takes hold of them and brings them back. The AI partner does this by itself, and works its own hooks.

**Lights.** Each room has its own light, the same seen from inside it or from next door. A room with no air or no power is dark but for red lamps and a strip or two that flicker, and the lamp on your helmet comes on. The rest of the station is dim and uneven until what is wrong has been mended.

**No two rescues are alike.** The dice draw what is wrong and where: two or three faults for one person, more for a bigger crew and in worse weather. One of them is always a great hole or dead life support. Somebody on their own also gets more air, more power, one person fewer to bring home, and work that lies nearer to the airlock.

| Fault | What puts it right |
|---|---|
| A great hole | A plate welded on from outside |
| A small hole | A patch, from inside |
| A torn power cable | Switch that line off at the board in the Hub, clip one end to the bracket, bring the other to it, join them with the cable tool, switch it on again. A live end knocks you out for a few seconds, throws you off and tears the suit. The rooms on a line that is off have no light and no fan |
| A jammed solar wing | Cut the strap at its foot with a welder, then crank it out. Winding the left stick is quicker, too fast and it slips |
| Life support | Start the pump, the scrubber and the fan, each in a room of its own, in the order the lit pipe shows. One that is waiting for another says which |
| A leaking propellant module | Two tanks that go off if they meet, sooner in worse weather. Shut its valve on the wall inside, let go of its four clamps outside, always the one with the green lamp, and shove it off with the left stick keeping it straight. Leaning too far it swings back. Left alone it groans, glows and takes the wall with it |
| A fire | Balls of flame that drift with the air and split in two. Switch that line off and they shrink away in still air, or put them out one by one with an extinguisher, which pushes you backwards |

The tanks fill whatever is sound, and every leak drinks from them. Without the wing the battery runs down, and with it the lights and fans. Air that nobody moves goes foul. The maps on the walls show what is left in the tanks and in the battery.

**Hatches** cannot be moved while the pressure on their two sides differs. Where there is air on both sides, hold Use on the lever to let it through, and the hatch opens when they match.

**A great hole.** Take a plate and a welder from beside the outer door or from the ship's rack (one press takes both, and one tool hangs on your hip at a time), put the plate over the hole from outside, tack the four corners, then run the tool round the edge. Nobody can weld without a welder on their hip. RT is the tool's power and the left stick walks it. Too fast or too weak leaves a dull gap, too slow burns through, and both have to be gone over again. Somebody holding you makes it steadier, and a second person can start from the other side. Once the plate is tacked the tanks begin to fill the Lab, as far as the seam holds.

**The Habitat** has air for 6, 5 or 4 minutes by difficulty. Without a suit a person in a vacuum passes out in 12 seconds and dies in 90. Those who can walk go to the ship by themselves once there is air all the way. Others have to be led, and one is behind a rack that must be worked loose. The ship has two packs of four hoods. Hold Use on somebody to put one on them: it brings round whoever has passed out, and lets them walk through thin air and smoke for three minutes, though not through a vacuum. One more is adrift outside.

**The second shower** comes soon after the Habitat is opened and makes a small new hole, two in Monster. Hold Use on it for three seconds, or shut a hatch.

| Place | Use |
|---|---|
| Lever beside a hatch | Hold Use: opens or shuts it |
| Outer and inner door | Each shuts the other first, then lets the air out or in |
| Plates and welders, beside the outer door and in the ship | Hold Use to take one, or the two together |

## Dead Air

A second rescue in space. A station of a hundred and fifty metres has been silent for five days. Eight people are somewhere in it. The ship has five spare seats and the lifeboat three. It begins aboard Rescue 11, already joined on to the side of the docking hall with the hatch still shut: gear from the racks, let the pressure through, crank the hatch. The station lies across the ship's windows, and the ship's searchlight goes slowly along it.

**The station.** A docking hall, a long corridor with sixteen rooms off it in two rows, an engine block, a beam of 122 m with eight wings across the middle, and a crawlway 1.7 m wide along the backs of the rooms on one side: the second way round. Six or seven rooms can be got into in any one rescue and the rest are sealed off. Which ones they are and where along the corridor is drawn afresh each time, always with the power room across from the suit room, life support, and a lifeboat. The more there are to play, the further away it all lies. There is no up in there: hand holds run along every side, never more than an arm's length apart, and there are loops for the feet on the floor and on the ceiling.

**Waking it up.**

1. In the power room four switches are up: air, heating, lifeboat, radio. The station can carry two at once, so two have to come down first.
2. In the suit room hang three batteries. Little windows show which one still has something in it. Any of them can be taken and fitted: a flat one does nothing, and has to come out again. It is as much to carry as a person, and one is all anybody carries.
3. Outside, on top of the suit room, the cable from the wings hangs loose beside its box. It is safe to connect in the dark. Once the sun is on the wings it is live, and gives a shock.
4. The sun comes up soon after that. From the pilot's seat the left stick turns the whole station with the ship; a dial over the main switch shows how much sun the wings get.
5. Then the main switch. It can be thrown at any time. With something missing it clicks and that is all; with more than two switches up it goes off with a bang in the face of whoever threw it, and so does a third switch put up while it is live. A battery pulled out of a live board does the same.

Air clears the haze, heating melts the ice off hatches and brings people round, the lifeboat takes three once it has charged, and the radio brings in one call. But the thaw makes water, and water creeps over the sockets: mop it up, or there is a bang and a floating fire. Fires want an extinguisher, or the main switch off. Somebody who goes at one with bare hands is burnt, and so is anybody of the station it drifts into. A flask of air can be opened anywhere, and is gone.

About a minute later it all goes dark again: whatever broke it in the first place is still broken. It is there to be seen from the start: a wet plug, two crossed plugs, a torn cable or a burnt fuse. Then comes the last trouble, one of four: debris that holes a room, a tank in life support that has to be let down at its valve, the station losing height until somebody pushes it up from the pilot's seat (the views shake and the top of the air glows orange underneath her), or bad air at the far end. Each of them is announced by one call on the radio: one plain sentence (in `LINES` in js/radio.js), whose words stand in the picture only for as long as the voice takes to say them, and for the same time with the radio switched off. Nothing stays on screen that says what to do. Nothing else is said: mission control, which talks a crew through the small station, keeps quiet here.

With that mended, and air and heating on, life support is a place to stay: whoever gets there is saved, and those who are awake make their own way.

**Dark.** At first there is no light but the lamps on the helmets, a torch or two that somebody left on, and the ship's own through its hatch. Signs over the hatches go on glowing: a room's name in its colour, a green line round a hatch that can be worked and a red one round a hatch that is sealed off. Small green arrows on the walls always point back to the ship. The helmet lamp sits just behind the eye, so it lights whatever is in front of the face, however close: no view goes black with the nose against a wall or a crate.

**Hatches** need no power. One is held by ice (break it), by a seized crank (force it) or by the air on the far side (let it through by hand). A crowbar is about two and a half times as quick as bare hands.

**Air.** Nobody is short of oxygen. What harms them is what they breathe out, which stays round them with no fan to move it: a shut room with three people in it goes bad in a few minutes. An open hatch helps very little. A fan set in an open hatch clears the room, and so, once, does a flask of air opened in it. The haze shows how bad a room is.

**The people** are cold and muddled. Some have passed out and have to be towed, some stay where they are, some hide until a rescuer is close, and some wander off. Whoever is awake comes along, slowly, when they are told to, and in bad air may forget what they were doing.

js/dead/hulk.js is the station and its air, power.js its power and everything that comes of it, sim.js the rescue, ai.js the partner, outside.js, inside.js and works.js how it looks, stage.js the light and what is drawn. Everything about bodies, hands, lines and the ship is shared with the space station (js/space). Hatches are named after the room behind them ("Power room hatch"), the two ends of the join "Ship hatch" and "Station hatch", the airlock's outer door "Outer hatch".

Outside, the two lanyards of the space station are worked by hand here too (js/space/lanyard.js). The way from the outer door to the box is one yellow rail: up the end of the airlock, over its edge, along its top, up the step and along the suit room's roof as far as the box. A hook put on at the door slides the whole of it, so the job takes one press out and one back; everywhere else outside there are only rungs, and a hook goes from one to the next. `atEdge` and `zone` in js/dead/sim.js say where this station's airlock is, since it is not where the small station has its own: somebody past the door frame and off to one side of it is out of the doorway, and somebody squarely in front of the open door and close is in it. All the outside rails are drawn (js/dead/outside.js). With a crew, whoever is nearest the pilot's seat turns her to the sun (`flier` in js/dead/ai.js) while whoever sees to the power waits by the main switch. `steer` in js/dead/sim.js takes anybody standing in a doorway that is not their way out of its mouth first. The air goes bad at a pace of its own for one player (0.5), two (1) and three or four (1.1): `S.pace` in js/dead/sim.js.

**Last breath**, the hardest of the three, is meant to save few unless the crew know exactly what to do. The air goes bad a third faster and does so nearly as fast for one player as for two (0.85) and much faster for three or four (2.5), two people in each room have passed out and have to be carried, and the mend does not hold: 45 seconds after what broke the power is put right it breaks once more, and has to be put right again (`alone`, `many`, `faint` and `twice` in `LEVELS`, js/dead/sim.js). Cold station and Bad air are as they were.

`node handover/tools/dead-pics.js FOLDER run|faults|four|black|caption [squall|storm|monster] [seed]` takes the pictures and makes the checks that need a browser: a whole rescue stage by stage, every fault and last trouble set up by hand, one, two or four players (`PADS=`) with triangles and draw calls, and a measurement that no view with the lamp on is black. `kit-pics.js` and `result-pic.js` take the kit in the hand and the result page. `node test/dead-hands.js WEATHER SEED PLAYERS` plays a whole rescue with stand-ins for people at the controls and `node test/dead-ai.js WEATHER SEED [one]` with the AI: each fails only if the rescue does not end inside twenty minutes or somebody is left waiting on what cannot happen, and prints who was saved, where they ended and how long it took.

## Weather and air

Effects follow the conditions, so they only show when they would in real life.

| Where | What you see and hear |
|---|---|
| Squall | A light shower, rings on the water |
| Storm | Heavy rain, darker cloud, spray torn off crests, foam in streaks along the wind, some lightning |
| Monster | Driving rain and a howling wind that close the view in with each gust, buffeted cameras, more lightning, seas breaking right across the tanker's deck |
| Burning rooms | Embers, falling ash, bits of ceiling coming down alight, creaks |
| Street | Black smoke from windows whose rooms are burning, smoke through the roof once the top floor is full, and ash and haze that build with the fire |

Thunder arrives after the flash by the distance to the strike.

**The sea and what stands in it.** A hull, a rock or a wreck changes the water round it, in the physics as well as the picture. Waves pile up against the side they hit and throw spray up it. Behind a big hull the water lies in its lee, far calmer, and the waves only fill in again a few hundred metres on, so the sheltered side of the tanker is the place to work from. A small wreck stops the short chop but the long swell rolls round it. As the tanker goes under she shelters less and less. Each view also keeps a map of the sea's own height round what it looks at, redrawn every other frame. Everything painted reads it: white where the water stands against it now, dark and wet where it has stood in the last few seconds, with the foam it churned left behind on the surface for a while. People, wreckage and loose containers are in the map too. Spray is drawn as drops streaked along their flight with mist behind, and water from a hose, a cannon or off a deck is drawn as a glassy stream that breaks into spray, not as beads. The big swells come in groups, higher and lower along each crest and from one crest to the next, so no stretch of sea repeats. Whitecaps travel with the crest that broke.
Wherever the sea meets something (a hull, a rock, a rig leg, a house in the flood, a raft) the water breaks white along its true outline, climbs as it runs in and falls away as it runs out.

**Flood water** is drawn as a river, not a sea. Streaks, slow swirls and lines of scum are carried along at the speed of the water where they are: fast down the streets, slow through the yards, backed up at the bridge. It bends round whatever stands in it, piles up on the side it runs at, lies flat and dark behind it, and sheds a thin trail of foam from corners and walls it runs past. White water is kept for where it is violent: the fastest streets on Monster, and below the bridge. The line it leaves on a wall is thin and muddy.

## Physics notes

Ships ride the same waves as everything else. The tanker floods on a clock, so the bow goes under first and the stern lifts. Feet are planted and pushed off one at a time by a jointed body with momentum, so runners lean into turns, take time to stop, stumble, fall and get back up, and slide when it gets too steep. Each container is its own sliding weight with friction. There are two kinds of boat, the 25 m trawler and the 190 m tanker, drawn to scale with the people and the helicopter.

## Playing online

**Online > Host** gives a four-letter code. Everyone else picks **Online**, types the code and joins, then chooses a role. Up to four computers, each with its own full-screen view, and several people can share one of them. The host picks the mission and starts it.

- The free public PeerJS server only introduces the computers. After that they talk directly, or through its free relay when a home router blocks that.
- Every computer runs the whole rescue itself from the same controls (`js/net.js`, `js/math.js`), so only button presses are sent: 20 to 30 KB a second to each player.
- Everyone needs the same version. If the host leaves, the rescue ends. If anyone else leaves, AI takes over a core role.
- `node test/same.js [mission|fire|space] [weather] [seconds]` proves two copies stay identical, and with `SEATS=1` in front does so with people changing seats, pinging and searching.

## Views

In the helicopter, everyone sees the helicopter. A swimmer's camera glides down to third person as they are lowered away from it, and stays theirs until they clip on to the hook or sit back in the helicopter, however close it is. Lowering them again, or reaching for someone from the hook, gives it back. The camera seat has a picture of its own. When nobody at that screen is looking at the helicopter, it stays in the top left corner, seen from the way the swimmer is facing. Landscape only.

## Losing someone

**In the helicopter missions, dead is dead.** Whoever dies stays dead and counts as crew lost on the result page. A relief comes from base: on Squall 45 seconds after it is called, as often as it is needed; on Storm after 90 seconds, once; on Monster nobody comes. It is called the moment somebody dies or the helicopter is lost, and whoever dies while it is on its way comes with it. If the helicopter was lost, the relief is another helicopter over the pad with new crew in the dead ones' seats. If it is still flying, the new crew are waiting at the lighthouse, the supply ship or the base, or are in the helicopter where there is none. The radio says once that relief is on its way and roughly how long, and there is no countdown. A lost helicopter is on the same rule and the same clock as a lost crew member: if a relief is already on its way the new helicopter comes with it, and if none is left to send, none comes. While they wait, a dead player sees through the eyes of a crew mate who is still alive.

**Those aboard a crash ride it down.** Nobody is taken out of a falling helicopter. When it has stopped, gone into the sea or blown up, each of those in it or on its skids is killed or lives by how hard the hardest blow was: under 5 m/s everybody lives, at 14 m/s and over nobody does, in between it is a chance for each, and nobody lives through its blowing up. The living are thrown clear, knocked down, and play on from where they lie. Survivors who were in the cabin are killed the same way or are back in the water, colder. Crew who were not aboard play on with no winch and no lift until the relief comes. With everybody dead and no relief to come the rescue ends at once; with a relief on its way it waits for it. On Monster, crew left alive with no helicopter play on, and it is for them to leave.

**The dead do not vanish.** Anybody who dies with their chest out of the water stays there as a body: limp, with its own weight and joints, thrown by what killed it, lying on whatever is under it and never inside it. A turning rotor throws it the way the blade was going, an explosion throws it outward, and on a listing deck it slides and may go over the side. Nobody can do anything with it. A dead crew member lies where they fell, and stays there when the relief arrives as somebody else. Of the others, at most 8 bodies are kept at once (each costs about 0.15 ms a step); after that the oldest is let go. Somebody lost under the water leaves nothing, as before.

**At a fire, dead is dead.** A firefighter who dies stays where they fell, in the coat they died in, and counts as crew lost on the result page. A second truck, Engine 12, is sent with another crew, and whoever was playing the dead one steps down from it as somebody else, with a full bottle, an axe and a rope. On Smoky it is there 45 seconds after the death and comes as often as it is needed. On Blaze it takes 90 seconds and comes once. On Inferno nobody comes. Somebody who dies while it is on its way arrives with it. The radio says once that a second crew is coming and roughly how long it will be, and there is no countdown. While they wait, a dead player sees through the eyes of a crew mate who is still on their feet. With no relief left to come, the rescue plays on as long as anybody can still act, and ends at once when nobody can: everyone dead, or down or pinned inside with nobody to get them out.

## Sound

There are three scores, all original and all played by a recorded orchestra. **Settings > Sound > Score** switches between them, mid-rescue too: the new one fades in on the level the music is already at. **Driving** (the default) and **Clock** are the same piece, in B minor at one steady tempo, with no drum kit and nothing synthesised: a ticking clock and a soft heartbeat, a held bass in basses, cellos, low piano and timpani, and a three-note chord whose voices take turns stepping up. In Driving the spiccato sixteenths carry it from the moment you fly out; in Clock they wait for the swimmer. **Original** is the action piece in D minor with strings, brass and drums. Each is cut into layers that run in time and build as the rescue does: flying out, swimmer on the cable, carrying someone, last person. The space station always has Clock, whatever is picked: only its first, quiet part, until somebody floats with no hold, or debris, a leak, thin air or a wall coming up too fast is near. All are mixed to sit under conversation, are matched in loudness level for level, and never react to waves or grip. **Pause > Music** sets the volume to low, medium or off. Only the chosen score is downloaded; another is fetched when you pick it.

`tools/score_clock.py` holds the notes of Driving and Clock and renders them to `js/score-clock.js` (one set of layers, two mixes); `tools/score.py` does the same for Original, to `js/score-data.js`. `tools/score_check.py` checks all three from the data files: whole-bar loops, layers that line up, no click at the loop seam, no clipping, and each level as loud in one score as in the others. The players are Versilian Studios' [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and the hi-hat from [VCSL](https://github.com/sgossner/VCSL), both CC0.

Every other sound is cut from real recordings by `tools/sounds.py` into `js/sound-data.js`: sea, wind, rain, thunder, fire, water, steel, timber, glass, doors, footsteps, breathing, coughs. `js/sounds.js` lays them over each other for each event and dulls them with distance. All are public domain (CC0):

- [ESC-50](https://github.com/karolpiczak/ESC-50), only clips its licence file lists as CC0. The clip numbers are in `tools/sounds.py`.
- Kenney's [Impact Sounds and RPG Audio](https://kenney.nl/assets/category:Audio), rubberduck's packs from OpenGameArt and Ben Burnes' Retail Therapy pack, collected in [free-sfx-library](https://github.com/Robj1925/free-sfx-library).

The helicopter is three layers of real recordings locked to one blade beat: the deep thump, the chop of the blades, and turbine and downwash. They follow power, speed, banking and distance. `tools/heli.py` cuts the loops into `js/heli-data.js` from [ESC-50](https://github.com/karolpiczak/ESC-50) clips 1-172649-D, 4-175000-A and 4-175000-B (K. J. Piczak, ESC-10 subset, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)), looped, filtered and mixed.

The space station's hum is the winch motor's recording, slowed and dulled, under a name of its own (`SAME` in `js/sounds.js`), so nothing of the fire truck is heard there. `node test/sound.js` checks that leaving one rescue for another leaves none of the first one's loops sounding, that no recording of the fire or its truck is used on the station, and that only the score that was asked for is playing.

**Out of sight, out of hearing.** A tablet goes on playing a page's sound with another app in front, and the game was heard behind whatever was opened next. All of the game's sound goes through one audio context (`sound.x`; there is no audio element), and `Away` in `js/main.js` stands it still when the page is hidden, put away or frozen and starts it again when the game is seen, if it was going; where a browser will not start sound again by itself, the next touch or key does. `node test/quiet.js` plays the hiding in a real browser and reads the context's state and clock. Any new sound must go through that context, or be stopped in `Away.off`.

**Voices.** Every spoken line is recorded one sentence at a time, with a short breath between sentences and no marks inside a sentence: the voice stalls at a comma or a dash. Write radio lines (`js/radio.js`) and control lines (`js/space/control.js`) as short plain sentences, then run `tools/radio.py` or `tools/control.py`. How loud the voices are is set per rescue in `LOUD` in `js/radio.js`: the radio's level, the control centre's level, and how far everything else steps back while a line is spoken. The numbers come from measuring the game's own output in the band a radio carries (330 to 3100 Hz): speech sits 9 dB or more over the loudest steady noise of that rescue, and the highest peak of a voice and of the noise together stay under full level. At sea, under the helicopter in a storm, that takes a louder radio and the rest stepping back by 7 dB; at the fire the rest steps back by 4.4 dB; the station is quiet and needs neither. A new kind of rescue needs a row of its own, or it is treated as one at sea.

Browsers only allow sound after a click or key press, so press a key once if everyone is on controllers.

## Orders for an AI partner

**Nothing pops up for an order.** What is said on the radio is shown one way only, in the caption at the foot of the picture, with the name of whoever says it: "P1 Come back", "P2 Coming round", "Base Relief, 90 seconds", "Ground ..." in Dead Air, "Control ..." at the station (`Orders.cap` in `js/orders.js`, on the line `js/space/control.js` makes; a line of Control's is not cut off, the order's words follow it). Everybody in the crew, person or AI, is P1 to P4 there, in that number's colour: an AI takes the lowest number no player has (`Orders.tag`). An order that cannot be given from here does not go out and shows nothing. `node test/orders-quiet.js` gives an order in a helicopter rescue, the fire and the station and checks that nothing but the caption shows.

With a person in the crew, the AI does what it is told. Otherwise it stays close, and it still backs out of heat and changes its own air bottle.

- **Tap** LB (in the pilot's and the camera seat, in space, and for a swimmer with no person flying: D-pad right), V, / or **Orders**: your partner sees to whatever you are looking at. That can be a person, a door, a fire, a hose, a window, a ship or a patch of floor.
- **Hold** it for a wheel of six, and point with the right stick, the movement keys or a finger. Letting go in the middle gives no order.
- From the camera seat, with an AI pilot and an AI rescuer, a tap on somebody sends both of them, and the wheel has orders for each.
- An AI pilot with nothing to do has a look where somebody pings, and an AI rescuer goes for whoever was pinged first.
- An AI pilot does not wait to be told when the cabin is full, or when the last person is aboard and the crew are in: it goes and drops them off, taking along anyone already in a strop on the hook, and comes back.

`js/orders.js` works out the order and draws the wheel. `js/fire/led.js`, `js/storm/led.js` and `js/space/ai.js` carry orders out.

## Controls

Controllers and full screen need the game's own page. Previews that show it inside another page usually block both.

On iPhone and iPad, tap the screen once, then press any button on the controller. For full screen, use Share > Add to Home Screen. A controller picked up mid-rescue takes over from a lone touch or keyboard player, or joins in the next free role.

| Pilot | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Tilt | Left stick | W A S D | Arrows |
| Turn | Look where you want to face: the helicopter turns to follow the camera | same | same |
| More or less power | RT / LT | R / F | I / K |
| Winch up or down | RB / LB | E / Q | O / U |
| Guide line: let it down, or wind it in | X | X | J |
| Water cannon on or off, on the oil rig. On a keyboard T and G (Y and H) then aim it up and down | B | Space | L |
| Life raft, everywhere else | B | Space | L |
| Rescue basket on or off the hook | D-pad up | G | H |
| Step out: on to what is under the door, or just out | A | Space | L |
| Change seat. Hold: pick a seat from the wheel (left stick or the move keys) | Y | T | Y |

| Swimmer | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Swim, swing, run | Left stick | W A S D | Arrows |
| Left hand, right hand (hold). The right hand also takes the guide line and pulls it in. On your feet it stays round your waist when you let go | LT, RT | Q, E | U, O |
| Hold for two seconds to fit the strop on whoever you hold, then clip them to the winch once the hook is in reach. With empty hands, clip yourself. Hold it to clip on as soon as the hook is in reach | X | X | J |
| In the doorway: take the hook and step down on to the skid. Climb in, or over a ship's rail | A | Space | L |
| Dive: from your seat in the doorway (without the hook), or from the step of the skid (with it) | Hold X | Hold X | Hold J |
| Change seat, sitting down. Hold: pick a seat from the wheel (left stick or the move keys) | Y | R | I |
| Flare | Y | R | I |
| Float, in the water | B | F | K |
| Winch up or down, when no person is flying | RB / LB, or D-pad up / down | T / G | Y / H |
| Orders | LB. D-pad right when no person is flying | V | / |

| Camera seat | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Aim | Either stick | W A S D, Z / C | Arrows, , / . |
| Zoom in or out | RT / LT | E / Q (or T / G) | O / U (or Y / H) |
| Open the camera | X | X | J |
| Laser (hold), with the camera open | RB | X | J |
| On the oil rig: spray (hold). The picture does not zoom there | RT | E | O |
| Thermal picture on or off | B | F | K |
| Change seat. Hold: pick a seat from the wheel (left stick or the move keys) | Y | R | I |
| Step out: on to what is under the door, or just out | A | Space | L |

| Firefighter | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Move | Left stick | W A S D | Arrows |
| Look and aim | Right stick | Z / C, T / G | , / ., Y / H |
| Use axe, crowbar, heat camera, hose, water can or water cannon (hold) | RT | E | O |
| Stay low (hold) | LT | Q | U |
| Doors, hose reels, connections, windows, ladder, air bottles, everything on the truck, escape rope, lift, "Go, it's clear", the basket's cannon and controls | A | Space | L |
| Lift someone, put them down, lift a beam off someone | X | X | J |
| Heat camera, put the reel down, let go in the basket | Y | R | I |
| At the basket's controls: turn and raise, run out, run in | Left stick, RT, LT | W A S D, E, Q | Arrows, O, U |
| Jet or fog | B | F | K |

| Rescue ship | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Slide sideways | Left stick | A / D | Left / right |
| Ahead, back | RT / LT | W / S | Up / down |
| Up, down | RB / LB, or left stick | R / F | I / K |
| Turn, aim a camera | Right stick | Z / C, T / G | , / ., Y / H |
| Change seat | Y | B | N |
| Camera on, off. Heat picture | A. B | Space. F | L. K |
| Pilot: the picture from the ring, on, off | A | Space | L |
| Zoom, or the shaft out and in | RT / LT | E / Q | O / U |
| Slide the ring, then wind the hooks | Left stick | W A S D | Arrows |
| Get up, once joined on | RB | R | I |
| The list (hold) | D-pad down | X | J |

| Space station | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Along what you hold | Left stick | W A S D | Arrows |
| Look | Right stick | Z / C, T / G | , / ., Y / H |
| Take hold of a person or a line (hold) | LT, RT | Q, E | U, O |
| Push off (hold, let go) | A | Space | L |
| Roll left, right (hold) | LB, RB | 2, 3 | 8, 9 |
| Levers, plates, patches (hold). At a seam: leave it | D-pad up | R | I |
| Orders | D-pad right | V | / |
| Power of the sealing tool | RT | E, or Q for half | O, or U for half |
| Clip a hook on to a rail. Hold: take off the one further back | X | X | J |
| Pull in on a lanyard, wind in the long line (hold) | Y | B | N |
| Next tool | B | 1 | 0 |

| Truck | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Turn and raise the ladder | Left stick | W A S D | Arrows |
| Extend, retract | RT / LT | R / F | I / K |
| Aim the water | Right stick | Z / C, T / G | , / ., Y / H |
| Spray (hold) | RB | E | O |
| Get off or on | A | Space | L |

| Everyone | Controller | Keyboard left | Keyboard right |
|---|---|---|---|
| Look around (camera only) | Right stick. Press it to look straight ahead. Or drag the picture | Z / C | , / . |
| Ping, in the helicopter missions | D-pad left | B | N |
| Pause | Start | P | P |

## Loading

The main menu never waits for a rescue to be made. What used to freeze it was the graphics card building shaders: the first use of an unfinished one stops everything until it is done (on Windows the three that paint the Earth took twenty seconds each).

- **Nothing is drawn with a shader that is not finished.** The card builds them in the background. Whatever needs a new one is left out of that picture and tried again in the next (`Shade` in `js/main.js`).
- **Every rescue's title page is made ahead**, in idle time on the main menu, a slice a frame, nearest in the row first, and kept. Nothing is made while a pointer or a key is moving about the menu. Turning to one that is ready makes nothing: it is put up as it stands. The sea rescues keep up to twelve pages (one for each rescue and weather turned to); the fire and the two stations keep their scene.
- **Turned to before it is ready**, the picture in front stays up and alive, a little dimmed, and changes when the new one can be drawn whole.
- **Starting a rescue** lowers a curtain until a whole picture can be drawn, three seconds at most. A crew by itself loses no time: the rescue waits, and its models are made behind the curtain a slice a frame (`pageLater`, `sceneLater`). The curtain is lowered first and the rescue itself made two frames on (`startSoon`), so that making its sim, which cannot be cut up (a fifth of a second for the fire and the rig), stands still behind the curtain and not in front of it. Online everybody starts at once, as before.
- **A test or a picture script that calls `__game.start()` itself** gets none of this: the rescue stands whole when the call returns, there is no curtain, and until the menu is up again every picture is drawn whole with the card waited for, whether it is drawn with `__game.render()` or with a stage's own `shot()`. Such a script stops the frames (`requestAnimationFrame = () => 0`), and nothing else would lift the curtain or bring in what a frame left out.
- **A rescue is warmed with the lamps its own picture will have.** A shader is built for so many lamps. While a rescue at sea is made ready behind another, the one in front is taken out of the scene for the warming picture, or every shader would be built for both rescues' lamps together and again when the picture is put up.
- **The next rescue's models are made while the card builds the last one's shaders** (`aheadAll`, a rescue's `built`): waited for one after another, the card's time was most of what making everything ready took. The card is still given one rescue's shaders at a time (`cardTurn`): handed two rescues' at once it is busy twice as long, no new shader can be taken into use while it is busy with any, and the rescue the menu turns to next waited behind both.
- **The four rescues at sea are drawn with the same count of lamps.** A shader is made for a count of lamps; the tanker had one more than the trawler and the flood and the rig two more, so everything the four share wanted its shaders made again for the tanker and again for the rig. Two lamps that give no light (`spareL`) fill the count up to the rig's. The rows are made ready in the direction the menu was last turned (`aheadDir`), the next one's models while the card is still on the last one's shaders, from the moment the page is up.
- **What only a played rescue shows is drawn once while the menu is up** (`seeAll`): a scene of its own with everything in it showing, lamps left as they are. A material that is only ever swapped in during play needs a hidden mesh of its own to be found (the ship's window, `paneNear` in `js/space/shipart.js`).
- **The curtain lifts two pictures later, and not straight after a frame that stood still** (`rise`). What a rescue writes on the glass is first painted with its first whole picture; at the space station a browser took half a second over it, and the curtain had gone up into that.
- **The rig and the fire are thought up while the page is still coming up** (`early`): a tenth to a fifth of a second each, which cannot be done a step at a time and was a frame that stood still with the menu up.
- **A see-through box with a fade across it is dear the first time a browser draws one**: a fifth of a second for the distance line under a visor mark, which the stylesheet drew at 92 in 100 over the whole line. Its 92 is in its colours now (`Visor.make`), and it is drawn the way the line above it already is. `SpaceArt.hullSteps` joins the builders that stop between their statements.
- **The rescue the menu is turned to jumps the queue**: everything else being made ready stands still until its picture is up, it gets ten times the share of the card a frame, and it is asked after every few thousandths of a second.
- **The pictures only a rescue draws** (the cockpit, the camera, the heat camera) want shaders of their own, and one of them, the sea in the heat camera, takes the card two seconds, during which no other new shader can be taken into use. They are asked for on the title page in idle time (`ready(c, true)`), and in a rescue only once the curtain is up if the title page did not get to it.
- **Back to the main menu** from the fire or a station, the scene has its title set out again behind the curtain a slice a frame, with the title it had before the rescue and not a new one.
- **A frame has a share and no more** of what is new to the graphics card: so many shaders made or first used, so many thousandths of a second of models handed over (`CAP`, `FIRST` in `Shade`), and a picture drawn for the first time out of sight shows only so many new models a go (`Shade.some`). The rest wait for the next frame. Behind the curtain the share is three times as large.
- **The card is not asked for a shader's logs** unless one has failed. three.js asks for three of them the first time any shader is used, and each is a question the card is waited for: a third of a second of a station's first picture.
- Making a scene ahead leaves the dice and the hour as it found them, and a rescue is always started fresh: `test/again.js` plays each one twice with the menu in between and compares them.

**Builders that stop between their statements.** The big ones are generators with `Steps` on the end of the name, and the plain name runs one to the end, so nothing that calls them changed: `rigSteps`, `townSteps` and `valleySteps` (`js/storm`); `streetSteps`, the fire scene's `buildSteps`, `loadSteps` and `dressSteps`, the truck's `buildSteps`, the house's `loadSteps` and `storeysSteps` (`js/fire`); `Space.shipArtSteps`, `hullSteps`, `insideSteps`, `outsideSteps`, `roomsSteps`, the hatches' `buildSteps` and the station scenes' `buildSteps`, `loadSteps`, `makeSteps` and `dressSteps` (`js/space`, `js/dead`). A loop that makes one thing a turn is a `for` and not a `forEach` there, so that it can stop between two of them. A scene is made whole by `new FireStage(R, sound)`, or a step at a time by `new FireStage(Symbol.for('later'))` and then its `buildSteps(R, sound)`. A `yield;` in one of them is a place where the picture in front may have its frame: put one after anything new that takes more than a few thousandths of a second.

A slice is as many steps as fit in eight thousandths of a second (half a frame's own time on a machine whose frames are long). A frame held up by making is not counted as a slow frame, so it never turns the sharpness down. What cannot be cut from the menu's side is a title page's sim being made (the fire's and the rig's take a fifth of a second: two long frames while everything is made ready) and a few single calls of the builders (a figure, a parked car, a room of Dead Air: a twentieth of a second at most).

`node tools/loadtime.js [slow] [day|night]` prints how long each change takes and the longest frame on the way; `node tools/prepframes.js [slow] [times]` counts the long frames while everything is made ready after the page comes up; `test/smoke.js` fails if turning through a ready menu holds a frame for over 200 ms.

## Code

| File | What it does |
|---|---|
| `tools/loadtime.js` | Times the main menu: each rescue chosen twice, started and left, with the processor slowed if asked |
| `tools/prepframes.js` | Counts the long frames while every rescue is made ready behind the menu |
| `test/again.js` | Plays each rescue, goes round the menu, plays it again: the same rescue and the same picture |
| `js/rescues.js` | Roles for each rescue |
| `js/keys.js` | The Controls panel: a drawing of each device and what every button does. Keep it in step with `js/input.js` |
| `js/input.js` | Controllers, keyboard halves and touch as interchangeable devices |
| `js/crew.js` | Joining, roles and the crew screen |
| `js/water.js` | Shallow water: spreads, flows, falls over edges, pushes people. Used by every mission |
| `js/sounds.js` | Sounds, and which recordings make up each one |
| `js/storm/sim.js` | Physics: sea, helicopter, cable, people |
| `js/storm/limp.js` | Joints for people who have gone limp |
| `js/storm/wash.js` | Seas breaking over the tanker's deck |
| `test/boat.js` | Drives the rescue boat across the town, lifts people in by hand and by ring, lands them, and checks four crew aboard |
| `test/lee.js` | Checks the lee and the pile-up round the tanker, the wrecks and the supply boat |
| `js/storm/pour.js` | The cannon's water running over the oil rig |
| `js/storm/ships.js` | Rescues, ships, rafts, running on deck, hooking people on, drop-offs |
| `js/storm/ai.js` | AI pilot and AI swimmer |
| `js/storm/rig.js` | The oil rig: its plan, fire, routes, how long each section lasts, water cannon, supply ship |
| `js/storm/town.js` | The flooded town: its buildings, rising water, current, drifting wreckage |
| `js/storm/rig-ai.js` | How the AI crew works the oil rig |
| `js/storm/wreck.js` | Solid blocks: how boxes fixed together push, rub, tumble and hang from each other, and wreckage you can stand on |
| `js/storm/collapse.js` | How the rig comes down: what buckles, tears and breaks, the crane, what a falling piece does, splashes, floating and sinking |
| `js/storm/rigart.js` | Oil rig models, flames, smoke and water |
| `js/storm/crashart.js` | Water thrown up, steam, sparks and dust, and the crane's wires |
| `js/storm/harm.js` | What the rotors and the airframe are touching, the loss of the blades and the tail, the fall, fire and explosion, what the helicopter does to what it hits and to people |
| `js/storm/relief.js` | A lost helicopter by the lives rule: those aboard ride it down, the relief helicopter comes on the clock `sim.js` keeps for a lost crew member; and the bodies of the dead |
| `js/storm/heliart.js` | Broken blades and their pieces in the air, and a roof caved in. Drawing only |
| `tools/rig/` | For looking at the rig coming down: `shot.js` takes pictures of a scene (`quarters.js`, `section.js`, `crane.js`, `afloat.js`, `night.js`, `end.js` for what is left at the end and whether anything is still drawn in the air), `sheet.js` puts them on one sheet, `trace.js` prints what happens to an AI rescue, `frames.js` times frames in the browser during a collapse. Each says at the top how to run it |
| `js/storm/seats.js` | Seats: changing over, getting out and in, and the parked helicopter |
| `js/storm/scout.js` | The camera under the nose, its scanner, who has been found, and pings |
| `js/storm/scope.js` | How those look: compass, pins, boxes, the thermal picture. And the touch buttons for each seat |
| `js/storm/rib.js` | The rescue boat, the wharf and the ring on its line: how they behave |
| `js/storm/ribart.js` | The same, as models |
| `js/storm/townart.js` | Flooded town models, the relief hill, and the valley and mountains round them |
| `js/storm/art.js` | People, helicopter, sea, sky and particles |
| `js/scenery.js` | Cars, bystanders, trees and street furniture, shared by the town maps |
| `js/storm/fleet.js` | Tanker, containers, lighthouse and raft models |
| `js/fire/tower.js` | The building, and how fire, smoke and water behave in it |
| `js/fire/wood.js`, `ruin.js` | Doors breaking under the axe. Floors, walls and stairs coming down, what still holds a floor up, and the falling pieces |
| `js/fire/wet.js`, `wetart.js` | Pools, drips and running water, and how they look |
| `js/fire/sim.js` | Firefighters, ladder, truck, carrying, dragging |
| `js/fire/bar.js` | The crowbar and the lift |
| `js/fire/burn.js`, `rack.js`, `rope.js` | Flame on people. What hangs on the truck, and the water can. The escape rope |
| `js/fire/flee.js` | People who run out by themselves |
| `js/fire/basket.js` | The basket's water cannon and drive panel |
| `js/fire/medic.js`, `medart.js` | Ambulances and their crews, and how they look |
| `js/fire/reel.js` | Hose reels, the nozzle and the people on it |
| `js/prompt.js` | Button badges on things you can use |
| `js/radio.js`, `js/radio-data.js` | The radio, and its recordings made by `tools/radio.py`. Voices: [LibriTTS](http://www.openslr.org/60/) (CC BY 4.0), spoken by [Piper](https://github.com/rhasspy/piper) |
| `js/fire/ai.js` | AI firefighter and truck |
| `js/fire/art.js` | Building, flames, smoke, truck and street |
| `js/fire/stage.js` | Cameras, controls and sound for the fire |
| `js/feedback.js` | The Feedback panel: notes with a photo, kept on the device, copied out as text and one sheet of photos |
| `js/space/ship.js` | The rescue ship: flight, seats, cameras, what has been found, joining on |
| `js/space/station.js` | The space station: walls, rails, hatches, air |
| `js/space/climb.js` | Hands on LT and RT, what is solid, and the line to a waist |
| `js/space/move.js` | Holding on, hand over hand, pushing off, and where arms and legs go: how a body moves with no weight |
| `js/space/sim.js` | Bodies, safety lines and loose racks on the station |
| `js/space/rescue.js` | People, the leak, patches, the shower, going down and coming back |
| `js/space/tool.js` | Work at a spot with a tool: the seam round a plate, and room for others of the kind |
| `js/space/ai.js` | AI astronaut |
| `js/space/sky.js` | The Earth, the sun, the stars, and the light they throw on everything |
| `js/space/control.js`, `js/space/control-data.js` | The control centre: what is said and when, and its recordings made by `tools/control.py` (voices as for the radio) |
| `js/space/visor.js` | The marks on the helmet glass, the canopy and the cameras: what needs doing, and the way there |
| `js/space/art.js` | How the station looks |
| `js/space/fixart.js` | How torn cables, a jammed wing and life support look |
| `js/space/faults.js` | What is wrong this time, and how each thing is put right |
| `js/space/perils.js` | The propellant module and the fire |
| `js/space/leave.js` | Letting go of the station, catching and towing with the ring, and leaving |
| `js/space/hazard.js` | What a mistake costs in space: air let out of rooms with people in them, oxygen fire, ammonia, thruster fuel on suits, leaving with a hatch open or a line fast, and the lives rule (the dead stay dead; a dead player takes over a crew member the computer was playing). Loaded after `ai.js`; the other space files only ask whether it is there. Nothing in it warns anybody. Checked by `test/space-danger.js` |
| `js/space/hazardart.js` | How those look: frost at a seal, a swollen body, the leaking lines and their valves, sparks, flames, flakes on a suit |
| `js/space/shipart.js` | Rescue 11: its rooms, doors, seats, tools and measurements for the game, and how it looks |
| `js/space/stage.js` | Cameras, light, controls and sound on the station |
| `js/space/view.js` | The ship seen from behind, its lamps, the station's windows at night, and how tense the music is |
| `js/dead/` | Dead Air: the big silent station, its rooms, air and people, and how it is drawn and lit |
| `js/music.js` | Plays the chosen score's layers, fetches a score when it is picked |
| `js/score-clock.js` | The rendered Driving and Clock scores |
| `js/score-data.js` | The rendered Original score |
| `js/heli.js`, `js/heli-data.js` | Helicopter sound and its recorded loops |
| `manifest.webmanifest`, `icons/` | Home Screen app |
| `js/menu.js` | Directional menu movement |
| `js/result.js` | The result of a rescue: what happened to the crew, the stars, the best on this device, and the page at the end. Reads the rescue, never changes it |
| `js/main.js` | Loop, camera, sound, HUD and screens |

`npm test` plays every rescue in every storm without a screen, with AI alone and with a slow, clumsy stand-in for a person in each seat. In the helicopter missions (`test/crew.js`) how many are saved and how long it takes are printed as numbers, not judged: a run fails only if it does not end, throws an error, has the crew frozen in place for 150 s, or goes past 1200 s. `SEED=n` gives another run of luck. `node test/deck.js` and `node test/swimmers.js` check the finer points, `node test/seats.js`, `node test/parked.js` and `node test/scan.js` the seats, the parked helicopter and the camera. `node test/reel.js` checks the hose reels and floors giving way, `node test/hose.js` the hose itself (its length, corners, bends, doors and stairs), `node test/nozzle.js` the nozzle, backing somebody up, what the jet does and the cannon, `node test/doors.js` doors, lifting, the axe and explosions, `node test/blaze.js` the stairs, tools, lift, people running out, basket, ambulances, smoke and carried bodies. `node test/gear.js` burns, the truck's racks and the water can, `node test/escape.js` the escape rope. `node test/late.js` leaves the crew in the street and checks that each fire ends the rescue by itself inside twenty minutes. `node test/fire.js all 1 3` plays three fires at each difficulty. It fails only if a rescue does not end within 20 minutes, throws an error or leaves an AI standing frozen. How many are saved, and how fast, it only reports. The same seed always plays the same rescue, and `AI=2` in front gives it to an AI that chooses differently. `node test/space.js` checks moving with no weight, `node test/space-rescue.js` the space station's air, hatches, patch and people, `node test/space-ship.js` the ship and joining on, `node test/space-ai.js storm 1` plays it with two AI astronauts, `node test/space-novice.js` with somebody who has only the left stick, the labels and the map to go by, and `node test/space-feel.js` measures how slowly and calmly bodies, hands and views move.

Uses [three.js](https://threejs.org) (MIT) and the Lilita One and Nunito fonts (OFL), bundled in `vendor/`.
