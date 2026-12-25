#!/bin/sh
# Every rescue in every storm, a few at a time. Prints one line per run and fails if any run fails.
cd "$(dirname "$0")/.."; T=$(mktemp -d); N=${1:-$(getconf _NPROCESSORS_ONLN)}
for m in trawler tanker fleet collision; do for w in squall storm monster; do for p in null pilot swimmer; do echo "$w $p $m"; done; done; done |
  xargs -P "$N" -I{} sh -c 'set -- {}; node test/crew.js $1 $2 $3 > '"$T"'/$3-$1-$2.log 2>&1' ; E=$?
cat "$T"/*.log; rm -r "$T"; exit $E
