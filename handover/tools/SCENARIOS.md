# How to write a scenario sheet

A mission at sea is one entry in `js/storm/scenarios.js`: plain data, no code. It reuses the places, people and troubles the game already has.

1. Copy the sheet below into `SHEETS`, under a new name in small letters with dashes (`three-hulls`). Keep `draft: true`.
2. `node handover/tools/scenario.js three-hulls` until it says "Nothing wrong found."
3. `node handover/tools/scenario.js three-hulls --play` : the AI crew plays it to the end (under a minute).
4. Open `index.html?m=three-hulls`. DRAFT and its name stay on the screen. Add `&d=monster`, `&t=day`, `&as=pilot` or `&seed=5` to try it another way.
5. Released only when the owner has played it: take `draft: true` out, and it is on the menu.

## The worked example

```js
'two-rafts': {
  name: 'Two rafts', draft: true, weather: 'storm', time: 'night', cabin: 4, minutes: 12,
  places: [['wreck', 0, 0, { yaw: .7, life: .9 }], ['raft', 17, 14], ['raft', -34, -20]],
  base: ['rock', 0, 105],
  people: [
    ['Skipper', 'skipper', ['hull', 0], { flare: 1 }],
    ['Deckhand', 'deckhand', ['hull', 0], { seat: [0, 3.08, 1.8], wait: 'sit' }],
    ['Cook', 'cook', ['raft', 0]],
    ['Engineer', 'engineer', ['raft', 1]],
    ['Biscuit', 'dog', ['raft', 1]]
  ]
}
```

One upturned boat, with the skipper standing on it and the deckhand sitting further along. The cook is sitting in the near raft, the engineer and the dog in the far one. The cabin takes four, so five people make two trips to the lighthouse rock. Played by the AI, storm, seed 3: four aboard by 1:39 and set down by 2:05, the engineer fetched last, all five safe at 3:11.

`last-off` in the same file is the one to copy for people on a ship, two of them hurt, and a raft that can wait.

## The lines

Distances are metres: x is to the right (east), z is toward the base (south). The middle of the scene is 0, 0.

| Line | What it is | Left out |
|---|---|---|
| `name` | as the player sees it. Not "Trawler": the sim puts fishing nets round people in a mission of that name | needed |
| `draft` | `true`: from a link only, not on the menu | on the menu |
| `weather`, `time` | what the link opens with: `squall` `storm` `monster`; `day` `night` `any`. On the menu the player's own choice counts | the player's |
| `minutes` | how long it should take, 20 at most. For the checker: a clock in the game is `lose: { clock }` | needed |
| `places` | `['wreck', x, z, { yaw, life }]` `['raft', x, z]` `['tanker', x, z, { yaw, sinks }]` `['rig']` `['town']` | needed |
| `base` | `['rock', x, z]`, or `['tender', x, z]` (a ship). The rig and the town bring their own | none: people only have to be got into the cabin, and there is no refuelling |
| `cabin` | how many it is rated for. Two more make it heavy. 10 places in all | needed |
| `people` | `[name, looks, where, trouble]`, one line each | needed |
| `count` | how many of the list, from the top: a number or `{ squall, storm, monster }` | all |
| `fuel` | times the usual tank | 1 |
| `swell`, `blow` | which way the big waves and the wind come from: degrees for the swell, radians for the wind | as the Trawler |
| `win`, `lose`, `when`, `together` | an ending of its own, a clock, and what is said and happens when: see below | everybody safe or lost, or no crew left |
| `by` | `{ storm: { ... } }`: places, base, people, count or ending that are different in one weather. Its places replace all the others | the same in all three |

**When things go wrong** is in the places. `life` is how long a hull stays up: 1 is 380 s in a squall, 330 s in a storm, 300 s in a monster storm. `sinks` is the seconds a tanker has, one number or one for each weather. The list, the sliding containers and the seas aboard follow from it. The rig's fire and falling floors and the town's rising flood come with the place.

**Where**

| | |
|---|---|
| `['hull', n]` | on wreck n, the first is 0. A second person on the same hull needs a `seat` |
| `['sea', x, z, n]` | in the water, measured from wreck n. Without n: from the middle of the scene, and 1.4 times as far |
| `['raft', n]` | sitting in raft n, the first is 0. Six at most in each. They stay warm and a raft does not sink, so they can wait: what runs out is the fuel. Not hurt ones |
| `['deck', x, z]` | on the tanker. Bow -95, stern 95; the deckhouse is z 62 to 86 |
| `['rig', floor, x, z]`, `['roof', id, x, z]`, `['perch', x, y, z]` | on a floor of the rig, on a roof of the town (ids in `Rescue.TOWN`), or up something in the town |

**In the flood** people wait only in the town itself: on its buildings, in its streets and on the bridge, never at the valley and farm houses, on the hillsides or out in the open flood. The checker refuses anybody else. What counts as the town is its own list of places, `Rescue.TOWN.places()` in `js/storm/town.js`, and 20 m round each: there is no second list. The water tower and the fire station are not on it.

**Trouble.** A number is the chance of it, 0 to 1, drawn again for each rescue.
`flare` has a flare. `pocket` under the hull in trapped air. `cab` shut in the crane, `dangle` hanging off the deck's edge (rig). `attic` jammed in the roof, `car: [x, z, yaw, chance]`, `slip: [x, z, chance]` (town).
`hurt` badly hurt: they lie where they are, cannot walk, one rescuer can only drag them, and off a deck, a floor or a roof they go up in the basket (from the sea, in a slow strop). On the `deck`, `rig`, `roof` or in the `sea`, and with no flare or other trouble. In the town use a flat roof well clear of the water (`shop`, `canopy`, `row`): off the bus, the garage or the church they slide or are washed away. As soon as one line says `hurt`, nobody else is hurt by chance, and `hurt: 0` on one line makes sure that nobody is. With no line saying it, a tanker and the rig draw it by chance as they always have: one person at most in a squall, two in the others.
How they wait: `wait` (`'stand'`, `'sit'`), `seat` (where on the hull), `warm` (1, less is colder), `jacket` (`'E'` full, `'A'` light, `'none'`).

Looks: any in the checker's message when one is wrong. `dog` is the dog.

## An ending of its own

`take-four` in the same file is the one to copy:

```js
win: { save: 4, more: true },
lose: { clock: 360, say: { clock: 'The storm has closed in' } },
together: { time: 20 },
when: [
  { at: 60, say: 'She is going down. The raft can wait', sink: 0, in: 90 },
  { left: 60, say: 'One minute left' }
]
```

Write only the lines it needs. The checker prints them back in words. Each `say` is 60 letters at most, on the screen under the clock for six seconds. It is not spoken.

| Line | What it does |
|---|---|
| `win: { save: n }` | finished and won as soon as n are safe at the base (in the cabin if there is no base) and the crew are back in. `'all'` or left out: everybody. Too few left alive to reach n: lost at once |
| `win: { aboard: true }` | in the cabin is enough |
| `win: { save: n, more: true }` | won at n, and it goes on for the rest until they are all in or the time is up. That no longer loses it |
| `win: { say }` | what the page at the end says. Left out: "Done" |
| `lose: { clock: s }` | the seconds they have, one number or `{ squall, storm, monster }`. Shown on the screen, red for the last 30. People still in the cabin when it runs out do not count, unless `aboard` |
| `lose: { lost: n }` | over when n people are dead |
| `lose: { say }` | one line for every way to lose, or `{ clock, lost, save, crew }`, a line each |
| `together: { time, say }` | so many seconds more on the clock for each person two rescuers brought in between them |
| `when: [{ ... }]` | each line once. One of `at` (seconds in), `left` (seconds left), `saved`, `lost`, `together` (so many people) says when. Then any of `say`, `time` (seconds on the clock, or off it with a minus) and `sink: 0, in: 90` (that hull, or `'tanker'`, goes down evenly from there) |

No crew left always loses. If nothing is said `at: 0`, the start says what is asked: "Save 4 of 7 in 6:00". The page at the end has the ending, the time and how many were brought in together. Finished early, the marks are out of the n asked for; with `more` they are out of everybody.

**Two people.** Brought in together means two rescuers each had hold of the same person, at once or one after the other, or one held them while the other was at their side for two seconds with both hands free. A pilot and one rescuer are not counted: with them it would be every time. So make it a reward and never the only way to win: one person with an AI pilot, and a pilot with one rescuer, never get it.

## What a sheet cannot say yet

The sim has no such thing, so the loader refuses the word instead of ignoring it, unless the line below says otherwise.

- An ending about anything but people, the crew and time: a thing to fetch, somebody by name, a place to reach.
- The fishing net as somebody's trouble. It goes with the name "Trawler".
- Fire, or a collapse, at a chosen time or on a ship. Only the rig has them, in its own order.
- Flood rise of its own. The town has one for each weather.
- Radio lines of its own. The radio speaks the crew's orders, the same in every mission.
- Where the helicopter starts: over the base, or 112 m south when there is none.
- Two tankers, or a tanker beside the town.

## The Tanker and the Trawler

Both are written as sheets, and the old entries in `ships.js` are still the ones played. Their sheets open as drafts: `?m=tanker-sheet`, `?m=trawler-sheet`. To change over, put the name in `TAKEN` at the top of `scenarios.js` (`['tanker', 'trawler']`). `node test/scenarios.js` proves that the two are the same game: run it again after any change to either, before changing over (afterwards there is no old entry to compare with).

## The checker's time

Minutes = 1.0 a person, and for each trip 0.35 and the way out and back at 9 m/s. It is there to catch a mission that cannot be done, not to balance one.

What the AI crew took, seed 3, one run each: Two rafts in a storm 3:11 (checker: 7 minutes), Last off in a storm 5:18 (9), Take four in a storm 3:32 with all 7 (9), Tanker in a monster storm 8:22 with 7 of 14 saved (17), Trawler in a monster storm 5:09 with 5 of 9 saved (11). The checker says about twice as long, for people who are not the AI. Nobody has timed real players on it.
