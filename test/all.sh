#!/bin/sh
# Every rescue in every storm, a few at a time. Prints one line per run and fails if any run fails.
cd "$(dirname "$0")/.."; T=$(mktemp -d); N=${1:-$(getconf _NPROCESSORS_ONLN)}
for m in rig trawler tanker flood; do for w in squall storm monster; do for p in null pilot swimmer beside; do echo "$w $p $m"; done; done; done |
  xargs -P "$N" -I{} sh -c 'set -- {}; node test/crew.js $1 $2 $3 > '"$T"'/$3-$1-$2.log 2>&1' ; E=$?
seq 1 3 | sed 's/.*/squall &\nstorm &\nmonster &/' | xargs -P "$N" -I{} sh -c 'set -- {}; node test/fire.js $1 $2 > '"$T"'/fire-$1-$2.log 2>&1' || E=1
for m in rig trawler tanker flood; do node test/respawn.js $m || E=1; done > "$T/respawn.log" 2>&1
node test/respawn-fire.js > "$T/respawn-fire.log" 2>&1 || E=1
printf 'squall\nstorm\nmonster\n' | xargs -P "$N" -I{} sh -c 'node test/late.js {} > '"$T"'/late-{}.log 2>&1' || E=1
node test/ai-names.js > "$T/ai-names.log" 2>&1 || E=1
node test/step.js > "$T/step.log" 2>&1 || E=1
node test/orders-fire.js > "$T/orders-fire.log" 2>&1 || E=1
for m in trawler tanker rig flood; do node test/orders-sea.js $m || E=1; done > "$T/orders-sea.log" 2>&1
node test/strop.js > "$T/strop.log" 2>&1 || E=1
node test/score.js > "$T/score.log" 2>&1 || E=1
node test/relief.js > "$T/relief.log" 2>&1 || E=1
node test/stranded.js > "$T/stranded.log" 2>&1 || E=1 # the helicopter lost, no relief left, somebody of the crew alive: the rescue ends
node test/sound.js > "$T/sound.log" 2>&1 || E=1
node test/control.js > "$T/control.log" 2>&1 || E=1
node test/space-danger.js > "$T/space-danger.log" 2>&1 || E=1
node test/space-know.js > "$T/space-know.log" 2>&1 || E=1
node test/space-prompts.js > "$T/space-prompts.log" 2>&1 || E=1
node test/prompt.js > "$T/prompt.log" 2>&1 || E=1
node test/grab.js > "$T/grab.log" 2>&1 || E=1
node test/axe.js > "$T/axe.log" 2>&1 || E=1
for t in apart hoist wire-heli winch-call carry snag; do node test/$t.js || E=1; done > "$T/winch.log" 2>&1
node test/radio.js > "$T/radio.log" 2>&1 || E=1
node test/skid.js > "$T/skid.log" 2>&1 || E=1
node test/load.js > "$T/load.log" 2>&1 || E=1
node test/calm.js > "$T/calm.log" 2>&1 || E=1
node test/solo-winch.js > "$T/solo-winch.log" 2>&1 || E=1
node test/dive-stays.js > "$T/dive-stays.log" 2>&1 || E=1 # alone with the AI flying: a dive from the step, tied on, is not wound back out of the water
node test/own-plan.js > "$T/own-plan.log" 2>&1 || E=1 # the AI pilot beside a person flies its own plan with no order standing, and does as it is told when it is told
node test/fall.js > "$T/fall.log" 2>&1 || E=1
node test/ragdoll.js > "$T/ragdoll.log" 2>&1 || E=1 # limp bodies: lie down, come to rest, nothing inside anything, no speed from nowhere
node test/drown.js > "$T/drown.log" 2>&1 || E=1 # drowning: the stages in order, held under always drowns
node test/adrift.js > "$T/adrift.log" 2>&1 || E=1
node test/noguard.js > "$T/noguard.log" 2>&1 || E=1
node test/boat.js > "$T/boat.log" 2>&1 || E=1
node test/line.js > "$T/line.log" 2>&1 || E=1
for w in squall storm monster; do node test/slack.js $w || E=1; done > "$T/slack.log" 2>&1
node test/swept.js > "$T/swept.log" 2>&1 || E=1
for m in trawler tanker; do node test/drift.js $m storm || E=1; done > "$T/drift.log" 2>&1
for w in squall storm monster; do node test/town.js $w || E=1; done > "$T/town.log" 2>&1
node test/roofs.js > "$T/roofs.log" 2>&1 || E=1
node test/hull-climb.js > "$T/hull-climb.log" 2>&1 || E=1 # out of the water on to an upturned trawler
node test/hull-clip.js > "$T/hull-clip.log" 2>&1 || E=1 # the same climbs in the browser: nothing drawn deeper than 2 cm through the steel, the bilge keel or the keel on any step
node test/reel.js > "$T/reel.log" 2>&1 || E=1
node test/hose.js > "$T/hose.log" 2>&1 || E=1
node test/gear.js > "$T/gear.log" 2>&1 || E=1
node test/escape.js > "$T/escape.log" 2>&1 || E=1
node test/deadly.js > "$T/deadly.log" 2>&1 || E=1
node test/shaft.js > "$T/shaft.log" 2>&1 || E=1
node test/ruin.js > "$T/ruin.log" 2>&1 || E=1
node test/nozzle.js > "$T/nozzle.log" 2>&1 || E=1
node test/doors.js > "$T/doors.log" 2>&1 || E=1
node test/blaze.js > "$T/blaze.log" 2>&1 || E=1
node test/plan.js 12 > "$T/plan.log" 2>&1 || E=1
node test/hurt.js > "$T/hurt.log" 2>&1 || E=1
node test/monitor.js > "$T/monitor.log" 2>&1 || E=1
node test/collapse.js > "$T/collapse.log" 2>&1 || E=1
node test/rotor.js > "$T/rotor.log" 2>&1 || E=1
node test/strike.js > "$T/strike.log" 2>&1 || E=1
node test/tail.js > "$T/tail.log" 2>&1 || E=1
node test/body.js > "$T/body.log" 2>&1 || E=1
node test/people.js > "$T/people.log" 2>&1 || E=1
node test/lives.js > "$T/lives.log" 2>&1 || E=1
node test/bodies.js > "$T/bodies.log" 2>&1 || E=1
node test/unsafe.js > "$T/unsafe.log" 2>&1 || E=1
node test/space.js > "$T/space.log" 2>&1 || E=1
node test/space-rescue.js > "$T/space-rescue.log" 2>&1 || E=1
node test/space-open.js > "$T/space-open.log" 2>&1 || E=1
node test/space-ship.js > "$T/space-ship.log" 2>&1 || E=1
seq 1 6 | sed 's/.*/squall &\nstorm &\nmonster &/' | xargs -P "$N" -I{} sh -c 'set -- {}; node test/space-ai.js $1 $2 > '"$T"'/space-ai-$1-$2.log 2>&1' || E=1
node test/space-feel.js > "$T/space-feel.log" 2>&1 || E=1
(node test/dead.js; node test/dead-power.js; node test/dead-danger.js) > "$T/dead.log" 2>&1 || E=1
(for w in squall storm monster; do echo $w 1 1; echo $w 2 2; done) | xargs -P "$N" -L1 node test/dead-hands.js > "$T/dead-hands.log" 2>&1 || E=1
seq 1 3 | sed 's/.*/squall &\nstorm &\nmonster &\nstorm & one/' | xargs -P "$N" -L1 node test/dead-ai.js > "$T/dead-ai.log" 2>&1 || E=1
node test/space-hands.js > "$T/space-hands.log" 2>&1 || E=1
node test/space-lanyard.js > "$T/space-lanyard.log" 2>&1 || E=1
node test/space-limbs.js > "$T/space-limbs.log" 2>&1 || E=1
for w in squall storm; do node test/space-novice.js $w 1 || E=1; done > "$T/space-novice.log" 2>&1
(node test/space-faults.js; node test/space-leave.js; node test/space-neck.js; node test/space-play.js; node test/space-knock.js; node test/space-rack.js; node test/space-rollsame.js; node test/space-rollsame.js dead; for s in 9 14 16; do node test/dead-expert.js $s; done; node test/space-eye.js; node test/space-chase.js; node test/space-grab.js space; node test/space-grab.js dead; node test/space-adrift.js space; node test/space-adrift.js dead; node test/space-past.js; node test/space-stir.js; node test/space-push.js; node test/space-roll.js; seq 1 3 | sed "s/.*/squall &\nstorm &\nmonster &/" | xargs -P "$N" -L1 node test/space-solo.js) > "$T/space-faults.log" 2>&1 || E=1
for m in rig trawler tanker flood fire; do node test/same.js $m storm 90 || E=1; done > "$T/same.log" 2>&1
node test/same.js rig storm 240 >> "$T/same.log" 2>&1 || E=1 # long enough for the rescuer to be out, so that the blades are struck and the helicopter falls
for w in storm monster; do node test/same.js space $w 180 || E=1; done >> "$T/same.log" 2>&1
for w in squall storm; do node test/same.js dead $w 150 || E=1; MOORED=1 node test/same.js dead $w 150 || E=1; done >> "$T/same.log" 2>&1
for w in squall monster; do MOORED=1 node test/same.js space $w 240 || E=1; done >> "$T/same.log" 2>&1
NOCRASH=1 node test/same.js flood monster 420 >> "$T/same.log" 2>&1 || E=1
SOLO=1 NOCRASH=1 node test/same.js trawler storm 90 >> "$T/same.log" 2>&1 || E=1
for m in rig trawler tanker flood; do SEATS=1 NOCRASH=1 node test/same.js $m storm 120 || E=1; done >> "$T/same.log" 2>&1
for t in seats parked scan; do node test/$t.js > "$T/$t.log" 2>&1 || E=1; done
node test/sizes.js > "$T/sizes.log" 2>&1 || E=1 # every measure a test may ask for by name is there and agrees with the game's own numbers (under a second)
node test/sizes-hoist.js > "$T/sizes-hoist.log" 2>&1 || E=1 # the hoist's place by name, the same number the tests used to type (2 s)
node test/solid.js > "$T/solid.log" 2>&1 || E=1 # the solid-thing declaration gives the same way out and standing height as the flood town's own roofs (30 s)
node test/outfit.js > "$T/outfit.log" 2>&1 || E=1 # the outfit table builds every person the game draws, piece for piece as the figure builder does (50 s)
node test/holds.js > "$T/holds.log" 2>&1 || E=1 # the shared hold format finds the same climbs and holds as the game's own finders (3 to 6 minutes)
node test/seat-lock.js > "$T/seat-lock.log" 2>&1 || E=1 # nobody changes seat in the helicopter: no "Change seat", no wheel of seats, for every crew, in a real browser (100 s)
node test/jump.js > "$T/jump.log" 2>&1 || E=1 # every direct link on jump.html, in a real browser (66 s)
node test/pilot-seat.js > "$T/pilot-seat.log" 2>&1 || E=1 # a person flying with an AI rescuer on the wire, in a real browser
node test/seat-wheel.js > "$T/seat-wheel.log" 2>&1 || E=1 # the seat wheel is pointed with the left stick, which flies nothing meanwhile
node test/rope-turn.js > "$T/rope-turn.log" 2>&1 || E=1 # down the slide rope they turn to where the picture looks, and land without a jerk
node test/dead-on-hook.js > "$T/dead-on-hook.log" 2>&1 || E=1 # a dead rescuer or casualty hangs limp on the hook and is brought in
node test/hook-loop.js > "$T/hook-loop.log" 2>&1 || E=1 # on a deck going down the AI rescuer with the basket is taken up, and does not take the hook and let it go again
node test/hand-held.js > "$T/hand-held.log" 2>&1 || E=1 # held by hand with no strop: a low hover gets them in at the door, climbing away loses them
node test/hook-overhead.js > "$T/hook-overhead.log" 2>&1 || E=1 # the AI at the winch does not lower the hook on to somebody's head
node test/rope-hull.js > "$T/rope-hull.log" 2>&1 || E=1 # the slide rope comes down on an upturned hull, not through it
node test/rope.js > "$T/rope.log" 2>&1 || E=1 # the slide rope, from the step to a deck or the water
node test/winch-view.js > "$T/winch-view.log" 2>&1 || E=1 # the pilot's view with the wire out: up the picture stays the way the nose points, whatever angle the camera had
node test/view-split.js > "$T/view-split.log" 2>&1 || E=1 # the view goes across to the winch first and the screens part after it, never both at once; and the other way round coming back
node test/smoke.js > "$T/smoke.log" 2>&1 || E=1 # every rescue in a real browser: needs playwright, and SOFT=1 where there is no graphics card
for m in rig tanker; do node test/ai-rails.js $m || E=1; done > "$T/ai-rails.log" 2>&1 # the AI crew use the rails, and are no slower for it
node test/culprit.js > "$T/culprit.log" 2>&1 || E=1 # the tool that says which side of a joined commit broke a test (1 s)
node test/replay.js > "$T/replay.log" 2>&1 || E=1 # a report played again in two copies of the game, one with a crash put in (90 s, needs playwright)
node test/asset-budget.js > "$T/asset-budget.log" 2>&1 || E=1 # no model, effect, material or texture costs more than its budget (30 s, needs playwright)
node test/again.js > "$T/again.log" 2>&1 || E=1 # each rescue played twice with the menu in between: needs playwright as well
cat "$T"/*.log; rm -r "$T"; exit $E
