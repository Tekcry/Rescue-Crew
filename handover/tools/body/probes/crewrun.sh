#!/bin/bash
# crewrun.sh <tree> <mission> <seeds...>  : both rows (HOLD 0 and 1) for each seed, one row a process, full log kept
export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"
S=/c/Users/Micha/AppData/Local/Temp/claude/s/317964979583/scratchpad
OUT=/c/Users/Micha/RescueCrew/rc-hands/handover/tools/body/probes/results/crew-r1b
t=$1; m=$2; shift 2
cd $S/$t || exit 1
for s in "$@"; do for h in 1 0; do
  ( SEED=$s HOLD=$h HARM=1 WHO=1 node test/zz-crew.js storm pilot $m 2>&1 | cut -c1-1600 ) > $OUT/${TAG:-$t}-$m-s$s-h$h.txt
done; done
echo done > $OUT/DONE-$t-$m
