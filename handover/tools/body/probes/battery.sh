#!/bin/bash
# battery.sh <tree> <tag>: lockstep on seven missions, smoke, the feature tests, the joint list. One at a time. Logs to logs/<tag>-*.log
export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"
S=/c/Users/Micha/AppData/Local/Temp/claude/s/317964979583/scratchpad; cd $S/$1 || exit 1; L=$S/logs/$2
for m in sea trawler tanker rig flood space dead; do node test/same.js $m storm 90 > $L-same-$m.log 2>&1; echo "same $m exit $?" >> $L-SUMMARY.txt; done
node test/smoke.js > $L-smoke.log 2>&1; echo "smoke exit $?" >> $L-SUMMARY.txt
for t in seats skid step hoist strop wire-heli carry swimmers rope raft climb respawn plights solo-winch pilot-seat people bodies monitor lift-clip lift-operator winch-call dive-stays own-plan hull-climb relief limp; do node test/$t.js > $L-t-$t.log 2>&1; e=$?; echo "$t exit $e ok $(grep -c '^ok' $L-t-$t.log) FAIL $(grep -c '^FAIL' $L-t-$t.log)" >> $L-SUMMARY.txt; done
node test/zz-dive-many.js > $L-dive-many.log 2>&1; echo "dive-many 12 storm seeds: FAIL $(grep -c '^FAIL' $L-dive-many.log)" >> $L-SUMMARY.txt
node test/joints.js > $L-joints.log 2>&1; echo "joints exit $? JOINT lines $(grep -c JOINT $L-joints.log)" >> $L-SUMMARY.txt
echo DONE >> $L-SUMMARY.txt
