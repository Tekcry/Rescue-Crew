// Tool kit: refresh every overlap baseline, in one command. For the orchestrator, at each release, on the tree that is about to go live (everything merged, before the version commit):
//
//   node handover/tools/kit/refresh.js [scene or area ...] [--at-once 6] [--out folder]        all scenes unless some are named
//
// 1. Judges nothing and hides nothing: it runs every scene twice, prints what was and what is for each (pairs, deepest cm, new, deeper, better, gone) and writes baseline/<scene>.json.
// 2. Writes <out>/commit-message.txt: a line a scene. It does NOT commit: read the FAIL lines first (each is a clash this release adds), then
//      git add handover/tools/kit/baseline && git commit -F <out>/commit-message.txt
// Refuses when js/ or index.html has uncommitted changes, so that a baseline always belongs to a commit. Exit 0 when every scene was measured and came out the same twice.
const path = require('path'), fs = require('fs'), os = require('os'), { spawnSync, execFileSync } = require('child_process'), root = path.resolve(__dirname, '..', '..', '..'), BASE = path.join(__dirname, 'baseline');
const a = process.argv.slice(2), words = []; let out = null, many = '6'; for (let i = 0; i < a.length; i++) if (a[i] === '--out') out = a[++i]; else if (a[i] === '--at-once') many = a[++i]; else words.push(a[i]);
const git = (...w) => execFileSync('git', w, { cwd: root, encoding: 'utf8' }).trim(), dirty = git('status', '--porcelain', '--', 'js', 'index.html', 'vendor'); if (dirty) { console.error('the game has uncommitted changes; commit them first:\n' + dirty); process.exit(2); }
out = path.resolve(out || fs.mkdtempSync(path.join(os.tmpdir(), 'baseline-'))); fs.mkdirSync(out, { recursive: true });
const read = () => Object.fromEntries(fs.readdirSync(BASE).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(BASE, f), 'utf8'))])), was = read();
const r = spawnSync(process.execPath, [path.join(__dirname, 'check.js'), ...(words.length ? words : ['all']), '--rebaseline', '--at-once', many, '--out', out, '--root', root], { encoding: 'utf8', maxBuffer: 1 << 28 }), txt = (r.stdout || '') + (r.stderr || ''); process.stdout.write(txt);
const now = read(), ran = JSON.parse(fs.readFileSync(path.join(out, 'summary.json'), 'utf8')).scenes.map(s => s.scene), say = b => !b ? 'none' : !b.pairs ? 'not measured' : Object.keys(b.pairs).length + ' pairs, ' + Math.max(0, ...Object.values(b.pairs)) + ' cm';
const same = /came out the same twice/.test(txt), L = ['Kit: overlap baselines refreshed on ' + git('rev-parse', '--short', 'HEAD'), '', 'Pairs and deepest, was -> now:', ...ran.map(n => n + ': ' + (say(was[n]) === say(now[n]) ? 'unchanged, ' + say(now[n]) : say(was[n]) + ' -> ' + say(now[n])))];
fs.writeFileSync(path.join(out, 'commit-message.txt'), L.join('\n') + '\n'); console.log('\n' + L.slice(2).join('\n') + '\n\nCommit message: ' + path.join(out, 'commit-message.txt').replace(/\\/g, '/')); process.exit(r.status || !same ? 1 : 0);
