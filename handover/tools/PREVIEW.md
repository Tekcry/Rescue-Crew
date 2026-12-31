# Preview link

Puts any build branch in front of the owner as a playable page WITHOUT releasing it. The live game is not touched: no version bump, no game file changed.

A preview is a folder on `main`: `preview/<name>/`. Only `main` is pushed, as always.

- Owner's link for one preview: `https://tekcry.github.io/Rescue-Crew/preview/<name>/`
- List of all current previews (bookmark this one on the iPad): `https://tekcry.github.io/Rescue-Crew/preview/`

## Once: install the tool on main

The tool is on branch `preview-tool` (worktree `rc-preview`). It adds only `handover/tools/preview*`, this file and `preview/index.html`.

```
cd /c/Users/Micha/RescueCrew/rc-grip-rc && git status --short && git merge --no-edit preview-tool && git -C ../Rescue-Crew merge --ff-only noai-rel && git -C ../Rescue-Crew push origin main
```

## From "branch X" to "link for the owner"

Run in the release worktree `rc-grip-rc`. Example: branch `anim-audit` in worktree `rc-audit`, preview name `audit`.

1. The build session commits its work (the preview is that worktree's CURRENT COMMIT; uncommitted changes are left out and the tool says so).
2. The release worktree must equal main, or an unreleased merge would go live with the preview. This line stops if it does not:

```
cd /c/Users/Micha/RescueCrew/rc-grip-rc && [ -z "$(git status --porcelain)" ] && [ "$(git rev-parse HEAD)" = "$(git -C ../Rescue-Crew rev-parse main)" ] && echo "equal to main"
```

3. Build the preview, commit only `preview/`, publish:

```
cd /c/Users/Micha/RescueCrew/rc-grip-rc && handover/tools/preview.sh ../rc-audit audit "Doorway seat and climb to the wire, rough" && git add preview && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Preview audit: doorway seat and climb to the wire, rough" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>" && git -C ../Rescue-Crew merge --ff-only noai-rel && git -C ../Rescue-Crew push origin main
```

4. Wait for the page (a minute or two), then check it. Repeat until the label shows the new commit and time:

```
export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules" && cd /c/Users/Micha/RescueCrew/rc-grip-rc && node handover/tools/preview-check.js audit && node /c/Users/Micha/RescueCrew/review1/live.js
```

Wanted output: `label PREVIEW audit <commit> <time> - not released`, `tag shown true`, `saved data ok`, `online rooms ok`, `errors 0 []`, and from live.js the unchanged live version with `errors 0 []`.

5. Give the owner `https://tekcry.github.io/Rescue-Crew/preview/audit/` and say in one line what to look at. Say it is rough and not released.

Publishing the same name again replaces that preview (new commit and time in the label, fresh files in the browser).

## Remove a preview

```
cd /c/Users/Micha/RescueCrew/rc-grip-rc && handover/tools/preview-rm.sh audit && git add -A preview && git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q -m "Preview audit removed" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>" && git -C ../Rescue-Crew merge --ff-only noai-rel && git -C ../Rescue-Crew push origin main
```

`preview.sh` keeps at most 4 previews and removes the oldest by itself (it prints which). Use `git add -A preview` whenever one was removed. Remove a preview when its work is released.

## Check before publishing (optional, local)

```
export NODE_PATH="C:/Users/Micha/RescueCrew/rc-climb/node_modules" && cd /c/Users/Micha/RescueCrew/rc-grip-rc && npx --yes http-server . -c-1 -p 8123
node handover/tools/preview-check.js http://127.0.0.1:8123/preview/audit/ C:/path/to/picture.png
```

(the first line in one shell, the second in another; stop the server by its process id afterwards). The optional second argument saves a picture of the menu.

## What the tool does

- `preview.sh <worktree-path> <name> "<note>"`: copies the game files of that worktree's current commit into `preview/<name>/` (everything tracked except `test`, `handover`, `tools`, `preview`, `*.md`, `package.json`, `mn_x_*.png`). Name: small letters, digits, hyphens, 24 at most. Note: one line, 200 characters at most, kept as `preview/<name>/NOTE.txt`. Never commits, never pushes, changes nothing outside `preview/`.
- Label: the version line on the menu and a small orange tag at the top centre of the screen, always shown, both read `PREVIEW <name> <commit> <time> - not released`. The page title and home-screen name also say PREVIEW.
- Saved data: the live game and every preview are on one site, so they share one browser store. The preview page starts with a small script that puts everything the game saves under `preview.<name>.` so it cannot read or change the live game's or another preview's data. On the first visit it copies the live game's settings in (read only) so margins and controls need not be set again; feedback notes are not copied.
- Feedback written inside a preview stays in that preview's own feedback list. Copy it out before the preview is removed.
- Online: room names get the prefix `pv-<name>-` and the version sent on joining is the preview label, so a preview can only meet the SAME preview at the SAME commit. Everyone must open the same preview link. The same free public introducer is used as live.
- Caches: every file is asked for with `?v=pv-<commit>-<time>`, at its own address, so nothing is shared with the live game's cached files and a re-published preview loads fresh.
- Service worker: the game has none. `preview.sh` REFUSES a branch whose game files use a service worker, IndexedDB, the Cache API, cookies or a broadcast channel, because the script above does not keep those apart. Extend the shim in `preview-lib.js` first.
- `preview/index.html`: rewritten on every run from each preview's `PREVIEW.json` and `NOTE.txt`.
- `preview-check.js <url-or-name>`: headless load; prints the label and `errors 0 []`; also proves in the page that a save lands under the preview's keys and that room names get the prefix. Exit code 0 only if all pass. Run on the live page it fails (no label).

## Size

- In the repository: only files that DIFFER from files already in the repository are stored; identical files are the same object in git. Measured: preview of main itself 14 KB; preview of `anim-audit` (4 changed game files) 196 KB before git packs it.
- In the checkout and on the site: 16.7 MB per preview (12 MB of it music, radio and sound data), 67 MB at the limit of 4. Each is a full, independent copy so a later live release cannot change or break a preview.

## Limits, said plainly

- The separation of saved data and rooms is done by the preview page itself, not by the browser. It was tested headless on a local server only. Not tested on an iPad, with a controller, or in a real online game.
- "Full screen" inside an embedded frame opens the LIVE game in a new tab (`HOME` in `js/main.js`), as on live. In an ordinary browser tab it is unaffected.
- If the live game is on the iPad home screen, a preview opened from there may open inside it or in Safari; either way its data is kept apart. Not tested.
- The orange tag sits at the top centre during play and does not take touches. If it covers something, change its style in `preview-lib.js` (`pvTag`).
- A preview is not a release: none of the release checks ran on it. Never tell the owner a preview is live work.
