#!/bin/bash
# sweep.sh <hand> <neckcap> <fast>: builds a tree copy of limp.js with these numbers and runs test/limp.js
export NODE_PATH="C:/Users/Micha/RescueCrew/Rescue-Crew/node_modules"; N=C:/Users/Micha/AppData/Local/Temp/claude/s/467709599058/scratchpad; T=$N/limp/t-$1-$2-$3; mkdir -p $T/js/storm
node -e "
const fs=require('fs');let s=fs.readFileSync('$N/limp/limp.final.js','utf8');s=s.replace('Math.min(.002, r - n)','Math.min($1, r - n)').split('.02 / mm').join('$2 / mm').replace('mm > .02','mm > $2').replace('FAST = 8 / 600','FAST = $3 / 600');fs.writeFileSync('$T/limp.js',s)"
cd $N/x && r=$(LIMPJS=$T/limp.js node test/zz-limp.js 2>&1); echo "$1 $2 $3 | FAIL $(echo "$r" | grep -c '^FAIL') | $(echo "$r" | grep -o 'highest point [0-9.]*\|still at rest: [0-9.]*\|flies off: [0-9.]*\|walks [0-9.]* m and they slide [0-9.]*\|hips no higher than [0-9.]*\|nothing faster than [0-9.]*' | tr '\n' ';')"
