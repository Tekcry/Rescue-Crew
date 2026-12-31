#!/bin/bash
# preview-rm.sh <name> : removes preview/<name>/ from THIS checkout and rewrites preview/index.html. Never commits, never pushes. See PREVIEW.md.
die() { echo "preview-rm: $*" >&2; exit 1; }
[ $# -eq 1 ] || die 'usage: handover/tools/preview-rm.sh <name>'
name=$1
[[ "$name" =~ ^[a-z0-9][a-z0-9-]{0,23}$ ]] || die "bad name '$name'"
tools=$(cd "$(dirname "$0")" && pwd) || die "cannot find the tools folder"
root=$(git -C "$tools" rev-parse --show-toplevel) || die "not inside a git checkout"
[ -f "$root/preview/$name/PREVIEW.json" ] || die "no preview called '$name' (looked for preview/$name/PREVIEW.json)"
rm -rf "$root/preview/$name" && node "$tools/preview-lib.js" index "$root/preview" && echo "preview-rm: removed preview/$name/ ; commit preview/ and release as in PREVIEW.md" || die "failed"
