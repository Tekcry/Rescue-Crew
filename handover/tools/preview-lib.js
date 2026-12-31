// Helper for preview.sh and preview-rm.sh. Not run by hand. See PREVIEW.md.
//   node preview-lib.js stamp <preview dir> <name> <branch> <commit> <epoch seconds> <note>
//   node preview-lib.js index <preview root>        rewrites <preview root>/index.html from each preview's PREVIEW.json
//   node preview-lib.js old <preview root> <keep>   prints the names of the previews beyond the newest <keep>, one a line
const fs = require('fs'), path = require('path');
const NAME = /^[a-z0-9][a-z0-9-]{0,23}$/, MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const two = n => String(n).padStart(2, '0'), when = t => { const d = new Date(t * 1000); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${two(d.getHours())}:${two(d.getMinutes())}`; };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const die = m => { console.error('preview: ' + m); process.exit(1); };
// one replacement that must happen, or the build branch has changed shape and the preview would not be isolated or labelled
const swap = (text, re, to, what) => { if (!re.test(text)) die(`cannot stamp: ${what} not found in index.html`); return text.replace(re, to); };

// What runs first in a preview page, before any game file. It keeps the preview apart from the live game and from other previews:
// saved data goes under its own key prefix (the live game and previews share one site, so one localStorage), and online rooms get their own names.
const shim = name => `<script>
// PREVIEW ISOLATION, added by handover/tools/preview.sh. Not part of the game.
(function () {
  var P = 'preview.${name}.', S = Storage.prototype, get = S.getItem, set = S.setItem, del = S.removeItem, key = S.key;
  S.getItem = function (k) { return get.call(this, P + k); };
  S.setItem = function (k, v) { return set.call(this, P + k, v); };
  S.removeItem = function (k) { return del.call(this, P + k); };
  S.clear = function () { var mine = [], i, k; for (i = 0; i < this.length; i++) { k = key.call(this, i); if (k && k.indexOf(P) === 0) mine.push(k); } for (i = 0; i < mine.length; i++) del.call(this, mine[i]); };
  // first visit: start from the live game's settings (read only, never written back), so margins and controls need not be set again. Feedback notes are not copied.
  try { if (!get.call(localStorage, P + 'seeded')) { for (var i = 0, n = [], k; i < localStorage.length; i++) { k = key.call(localStorage, i); if (k && k.indexOf('preview.') !== 0 && k.indexOf('feedback') < 0) n.push(k); } for (i = 0; i < n.length; i++) set.call(localStorage, P + n[i], get.call(localStorage, n[i])); set.call(localStorage, P + 'seeded', '1'); } } catch (e) {}
  var R = 'pv-${name}-', wrapped;
  function wrap(Real) { function Peer(id, o) { var p = new Real(typeof id === 'string' ? R + id : id, o), connect = p.connect; p.connect = function (to, o2) { return connect.call(p, R + to, o2); }; return p; } Peer.prototype = Real.prototype; Peer.preview = R; return Peer; }
  Object.defineProperty(window, 'Peer', { configurable: false, get: function () { return wrapped; }, set: function (v) { wrapped = v ? wrap(v) : v; } });
  window.PREVIEW = { name: '${name}', storage: P, rooms: R };
})();
</script>`;

function stamp(dir, name, branch, commit, t, note) {
  if (!NAME.test(name)) die('bad name');
  const file = path.join(dir, 'index.html'), stampV = `pv-${commit}-${t}`, label = `PREVIEW ${name} ${commit} ${when(+t)} - not released`;
  let h = fs.readFileSync(file, 'utf8');
  const nl = h.includes('\r\n') ? '\r\n' : '\n';
  h = swap(h, /\?v=[^"'&\s>]*/g, '?v=' + stampV, 'the ?v= on the game files'); // fresh files on every publish, never the live copy's cache entries
  h = swap(h, /(id="ver"[^>]*>)[^<]*/, '$1' + esc(label), 'the #ver version line');
  h = swap(h, /<title>[^<]*<\/title>/, `<title>PREVIEW ${name} - Rescue Crew</title>`, '<title>');
  h = swap(h, /(<meta charset=[^>]*>)/, '$1' + nl + '<meta name="robots" content="noindex">' + nl + shim(name).replace(/\n/g, nl), 'the charset line in <head>');
  h = h.replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*/, '$1PV ' + name);
  const tag = `<div id="pvTag" aria-hidden="true" style="position:fixed;z-index:2147483647;top:env(safe-area-inset-top,0px);left:50%;transform:translateX(-50%);pointer-events:none;white-space:nowrap;font:700 11px/1.5 system-ui,sans-serif;color:#fff;background:rgba(200,50,0,.88);padding:1px 10px;border-radius:0 0 7px 7px;letter-spacing:.3px">${esc(label)}</div>`;
  h = swap(h, /(<body[^>]*>)/, '$1' + nl + tag, '<body>');
  fs.writeFileSync(file, h);
  const man = path.join(dir, 'manifest.webmanifest');
  if (fs.existsSync(man)) { const m = JSON.parse(fs.readFileSync(man, 'utf8')); m.name = `PREVIEW ${name} - Rescue Crew`; m.short_name = `PV ${name}`; m.start_url = './'; m.scope = './'; fs.writeFileSync(man, JSON.stringify(m, null, 1)); }
  fs.writeFileSync(path.join(dir, 'NOTE.txt'), note + '\n');
  fs.writeFileSync(path.join(dir, 'PREVIEW.json'), JSON.stringify({ name, branch, commit, made: +t, time: when(+t), label }, null, 1) + '\n');
  console.log(label);
}

function list(root) {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root).filter(n => NAME.test(n) && fs.existsSync(path.join(root, n, 'PREVIEW.json'))).map(n => {
    const p = JSON.parse(fs.readFileSync(path.join(root, n, 'PREVIEW.json'), 'utf8')); let note = ''; try { note = fs.readFileSync(path.join(root, n, 'NOTE.txt'), 'utf8').trim(); } catch {}
    return { ...p, name: n, note };
  }).sort((a, b) => b.made - a.made || (a.name < b.name ? -1 : 1));
}

function index(root) {
  const all = list(root);
  const rows = all.map(p => `<li><a href="./${p.name}/"><b>${esc(p.name)}</b></a><span>${esc(p.time)}, branch ${esc(p.branch)}, commit ${esc(p.commit)}</span><p>${esc(p.note)}</p></li>`).join('\n');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Rescue Crew previews</title>
<style>body{font:17px/1.45 system-ui,sans-serif;background:#10202e;color:#e8f0f6;margin:0;padding:22px;max-width:760px}h1{font-size:22px;margin:0 0 4px}a{color:#ffd24a}ul{list-style:none;padding:0;margin:18px 0}li{background:#1b3246;border-radius:10px;padding:14px 16px;margin:0 0 12px}li a{font-size:21px;display:block;padding:4px 0}li span{font-size:14px;opacity:.75}li p{margin:6px 0 0}.n{opacity:.75;font-size:15px}</style>
</head>
<body>
<h1>Rescue Crew previews</h1>
<p class="n">Rough work to try before it is finished. Not released. Each preview keeps its own saved settings and its own online rooms. <a href="../">The live game is here</a>.</p>
<ul>
${rows || '<li>No previews just now.</li>'}
</ul>
</body>
</html>
`;
  fs.mkdirSync(root, { recursive: true }); fs.writeFileSync(path.join(root, 'index.html'), html.replace(/\n/g, '\r\n'));
  console.log(`index: ${all.length} preview${all.length === 1 ? '' : 's'}${all.length ? ' (' + all.map(p => p.name).join(', ') + ')' : ''}`);
}

const [cmd, ...a] = process.argv.slice(2);
if (cmd === 'stamp' && a.length === 6) stamp(...a);
else if (cmd === 'index' && a.length === 1) index(a[0]);
else if (cmd === 'old' && a.length === 2) { for (const p of list(a[0]).slice(+a[1])) console.log(p.name); }
else die('usage: see the top of preview-lib.js');
