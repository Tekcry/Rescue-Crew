export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"
cd "C:/Users/Micha/AppData/Local/Temp/claude/s/107961477041/scratchpad/$1" || exit 1
( SEED=$2 HOLD=$3 HARM=1 node test/zz-crew.js storm pilot $4 2>&1 | cut -c1-1100 ) > "../zz-out-$5-$4-s$2-h$3.txt"
