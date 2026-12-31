#!/bin/bash
# preview.sh <worktree-path> <name> "<note>" : puts one build worktree's game, at its current commit, into preview/<name>/ of THIS checkout.
# Run from the release worktree (rc-grip-rc). It changes only preview/ ; it never commits and never pushes. See PREVIEW.md.
KEEP=4
die() { echo "preview: $*" >&2; exit 1; }
[ $# -eq 3 ] || die 'usage: handover/tools/preview.sh <worktree-path> <name> "<note>"'
src=$1; name=$2; note=$3
case "$name" in index|live|preview) die "name '$name' is reserved";; esac
[[ "$name" =~ ^[a-z0-9][a-z0-9-]{0,23}$ ]] || die "bad name '$name': small letters, digits and hyphens only, 24 at most, starting with a letter or digit"
[[ "$note" != *$'\n'* && "$note" != *$'\r'* && -n "$note" ]] || die "the note must be one line and not empty"
[ ${#note} -le 200 ] || die "the note must be 200 characters or fewer"

tools=$(cd "$(dirname "$0")" && pwd) || die "cannot find the tools folder"
root=$(git -C "$tools" rev-parse --show-toplevel) || die "preview.sh is not inside a git checkout"
[ -d "$src" ] || die "no such worktree: $src"
srctop=$(git -C "$src" rev-parse --show-toplevel) || die "not a git worktree: $src"
commit=$(git -C "$srctop" rev-parse --short=7 HEAD) || die "no commit in $src"
branch=$(git -C "$srctop" rev-parse --abbrev-ref HEAD) || die "no branch in $src"
git -C "$srctop" cat-file -e HEAD:index.html || die "$src has no index.html at $commit"
[ -z "$(git -C "$srctop" status --porcelain --untracked-files=no -- . ':(exclude)handover' ':(exclude)test' ':(exclude)tools' ':(exclude)preview')" ] || echo "preview: NOTE $src has uncommitted game changes; they are NOT in the preview (commit $commit only)"

dest="$root/preview/$name"; tmp=$(mktemp -d) || die "no temp folder"; now=$(date +%s)
trap 'rm -rf "$tmp"' EXIT

# 1. the game files of that commit, byte for byte, without tests, handover, pictures, tools and any previews it carries
git -C "$srctop" archive --format=tar -o "$tmp/game.tar" HEAD -- . \
  ':(exclude)test' ':(exclude)handover' ':(exclude)tools' ':(exclude)preview' ':(exclude)README.md' ':(exclude)package.json' \
  ':(exclude)package-lock.json' ':(exclude).gitignore' ':(exclude).nojekyll' ':(exclude)mn_x_*.png' ':(exclude)*.md' \
  && mkdir "$tmp/game" && tar -xf "$tmp/game.tar" -C "$tmp/game" || die "could not copy the game files from $src"
[ -f "$tmp/game/index.html" ] || die "copy has no index.html"

# 2. refuse what the isolation does not cover: a preview shares the live game's site, so these would be shared with it
bad=$(grep -rlE 'serviceWorker|indexedDB|caches\.(open|match|keys|delete)|document\.cookie|BroadcastChannel|SharedWorker|localStorage *\[|sessionStorage *\[|(local|session)Storage\.(key|length)\b' "$tmp/game" --include='*.js' --include='*.html' --exclude-dir=vendor)
[ -z "$bad" ] || die "these files use storage, caches or channels that preview.sh does not keep apart from the live game - extend the shim in preview-lib.js first: $bad"

# 3. label, own saved data, own online rooms, own cache entries
node "$tools/preview-lib.js" stamp "$tmp/game" "$name" "$branch" "$commit" "$now" "$note" || die "stamping failed; nothing was changed"

# 4. swap it in, drop the oldest beyond $KEEP, rewrite the list
mkdir -p "$root/preview" && rm -rf "$dest" && mv "$tmp/game" "$dest" || die "could not write $dest"
old=$(node "$tools/preview-lib.js" old "$root/preview" "$KEEP") || die "could not list the previews"
for o in $old; do
  [[ "$o" =~ ^[a-z0-9][a-z0-9-]{0,23}$ && "$o" != "$name" && -f "$root/preview/$o/PREVIEW.json" ]] || die "will not remove '$o'"
  rm -rf "$root/preview/$o" && echo "preview: removed the oldest preview '$o' (at most $KEEP are kept)" || die "could not remove $o"
done
node "$tools/preview-lib.js" index "$root/preview" || die "could not write preview/index.html"

# 5. proof that nothing outside preview/ changed in this checkout
out=$(git -C "$root" status --porcelain -- . ':(exclude)preview') || die "git status failed"
[ -z "$out" ] || echo "preview: NOTE this checkout has other uncommitted changes outside preview/ (not made by this tool): commit ONLY preview/"
size=$(du -sk "$dest") || die "du failed"
echo "preview: ok  preview/$name/  from $branch $commit  (${size%%[!0-9]*} KB on disk)"
echo "preview: next  git add preview && commit && release as in PREVIEW.md; link https://tekcry.github.io/Rescue-Crew/preview/$name/"
