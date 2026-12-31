#!/bin/bash
export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"
S=/c/Users/Micha/AppData/Local/Temp/claude/s/317964979583/scratchpad; cd $S/r1bx || exit 1; O=$S/logs/limp-grid.txt; : > $O
run() { r=$(env $1 node test/limp.js 2>&1); echo "$1 | FAIL $(echo "$r" | grep -c '^FAIL') | $(echo "$r" | grep -o 'still at rest: [0-9.]*\|flies off: [0-9.]*\|nothing faster than [0-9.]*' | tr '\n' ' ') | $(echo "$r" | grep '^FAIL' | cut -c6-40 | tr '\n' ';')" >> $O; }
for le in .1 .06 .15; do for lh in .004 .002 .007; do run "LE=$le LH=$lh"; done; done
for lt in .08 .2; do run "LE=.1 LH=.004 LT=$lt"; done
for lr in .01 .04; do run "LE=.1 LH=.004 LR=$lr"; done
for lc in .7 .9; do run "LE=.1 LH=.004 LC=$lc"; done
echo DONE >> $O
