#!/bin/sh
# Every storm with one and two simulated players in Dead Air. Run from the repository root of the tree with js/dead in it.
for s in ${SEEDS:-1 2 3}; do for w in squall storm monster; do for n in 1 2; do echo "$w $s $n"; done; done; done | xargs -P"${P:-1}" -L1 timeout 300 node test/dead-hands.js
