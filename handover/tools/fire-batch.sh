#!/bin/sh
# batch.sh tree tag level first last
for i in $(seq $4 $5); do node "$(dirname "$0")/fire-run.js" $1 $3 $i; done > $2_$3_$4.txt 2>&1
