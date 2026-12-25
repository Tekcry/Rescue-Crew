#!/bin/sh
# Set the version shown on the main menu and make browsers fetch fresh files: tools/version.sh 1.5
[ -n "$1" ] || { echo "usage: tools/version.sh 1.5"; exit 1; }
cd "$(dirname "$0")/.." && sed -i.bak -E "s/((src|href)=\"(js|vendor|style)[^\"?]*)(\?v=[^\"]*)?\"/\1?v=$1\"/; s/(id=\"ver\">)[^<]*/\1v$1/" index.html && rm index.html.bak && grep -c "?v=$1" index.html
