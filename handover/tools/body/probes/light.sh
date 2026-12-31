#!/bin/bash
P=/c/Users/Micha/AppData/Local/Temp/claude/s/811385099004/scratchpad; R=/c/Users/Micha/AppData/Local/Temp/claude/s/317964979583/scratchpad/r1b; O=$R/handover/pictures/body-fit/r1e/final; mkdir -p $O; S=$O/SUMMARY.txt
export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"
echo "light gate on tree $(cat $P/tip7/COMMIT) (export of the merge + seats.js change)" > $S
(cd $R && node handover/tools/kit/check.js three-up door-sit skid-out --root $P/tip7 --out $P/kit-final > $O/kit.log 2>&1; echo "kit exit $?" >> $S; cp $P/kit-final/table.txt $O/kit-table.txt) &
cd $P/tip7
for t in smoke skid seats seat-lock dive-stays; do node test/$t.js > $O/$t.log 2>&1; echo "$t exit $? ok $(grep -c '^ok' $O/$t.log) FAIL $(grep -c '^FAIL' $O/$t.log)" >> $S; done
node test/zz-dive-many.js > $O/dive-many.log 2>&1; echo "dive-many exit $?" >> $S
for m in sea trawler; do node test/same.js $m storm 90 > $O/same-$m.log 2>&1; echo "same $m exit $?" >> $S; SOLO=1 node test/same.js $m storm 90 > $O/same-$m-solo.log 2>&1; echo "same $m SOLO=1 exit $?" >> $S; done
for i in 1 2 3 4 5 6 7 8 9 10; do node test/swimmers.js > $O/swimmers-$i.log 2>&1; echo "swimmers run $i exit $? ok $(grep -c '^ok' $O/swimmers-$i.log) FAIL $(grep -c '^FAIL' $O/swimmers-$i.log) | $(grep 'from 32 m' $O/swimmers-$i.log | cut -c1-90)" >> $S; done
wait; echo DONE >> $S
