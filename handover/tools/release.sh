#!/bin/bash
# release.sh <local branch> <version> : puts one tested local branch live. Only main is ever pushed.
# Run from the main checkout, clean, on main. The branch must already contain the current main and have had tools/version.sh run on it.
[ -z "$(git status --porcelain)" ] || { echo "checkout not clean"; exit 1; }
git fetch -q origin main && git merge -q --ff-only origin/main || exit 1; was=$(git rev-parse HEAD)
git merge -q --ff-only "$1" || { echo "merge main into $1 first"; exit 1; }
git push -q origin main || exit 1; git log --oneline -1 | cat
U=https://tekcry.github.io/Rescue-Crew; ok=; T=$(mktemp -d); for i in $(seq 1 40); do curl -sS -m 15 "$U/?t=$RANDOM" > "$T/live.html" 2>/dev/null; grep -q "id=\"ver\">v$2" "$T/live.html" && { echo live; ok=1; break; }; sleep 5; done; [ -n "$ok" ] || { echo "not live yet"; exit 1; }
for f in $(git diff --name-only --diff-filter=AM $was HEAD -- js style.css); do curl -sS -m 40 "$U/$f?v=$2" > "$T/f" 2>/dev/null; cmp -s "$T/f" "$f" || echo "DIFFERENT $f"; done
