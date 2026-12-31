// Which test lines type a game size by hand (SPEEDUP-AUDIT item 5). Reads the sizes from the game (test/lib/sizes.js), then looks through test/*.js for the same number typed as a literal.
//   node handover/tools/test-literals.js            the list, by size, with file:line
//   node handover/tools/test-literals.js --all      every number equal to a named size, sure or not
//   node handover/tools/test-literals.js --json     the same as data
//   GAME=<another checkout> node handover/tools/test-literals.js   sizes from that game: a typed number that no longer equals the game's is marked STALE
// It can be wrong both ways: a 2.92 that means something else is listed (read the line), and a size written as a sum (1.5 + .2) is missed. Only numbers odd enough to be told apart are looked for
// (two decimals or more, or the hoist's 2.9 near miss); .5 and 1 are everywhere and would list every line.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..'), B = require(path.join(root, 'test/lib/boot.js'))(), Z = require(path.join(root, 'test/lib/sizes.js'))(B);
// the same sizes from THIS checkout's main-line values are not known here: what is compared is the typed number against the game the sizes came from
const named = []; const add = (name, v) => { if (typeof v === 'number' && Number.isFinite(v)) named.push({ name, v }); };
['hoist', 'doorOff', 'doorHold', 'pilotSeat', 'crewSeat'].forEach(k => Z[k].forEach((v, i) => add(k + '.' + 'xyz'[i], v))); add('home', Z.home); add('near', Z.near); add('tall', Z.tall); for (const k of Z.parts) add('ball ' + k, Z.ballOf(k));
const odd = v => /\.\d\d/.test(String(Math.abs(v))), lit = v => { const a = Math.abs(v), s = String(a); return [s, s.replace(/^0\./, '.')]; };
const files = fs.readdirSync(path.join(root, 'test')).filter(f => /\.js$/.test(f) && f !== 'sizes.js'), out = [];
for (const f of files) { const lines = fs.readFileSync(path.join(root, 'test', f), 'utf8').split(/\r?\n/); lines.forEach((l, i) => {
  if (/^\s*\/\//.test(l)) return;
  for (const n of named) { if (!odd(n.v)) continue; for (const s of new Set(lit(n.v))) { const re = new RegExp('(^|[^\\d.\\w])' + s.replace('.', '\\.') + '(?![\\d])', 'g'); let m, c = 0; while ((m = re.exec(l))) c++; if (c) out.push({ size: n.name, value: n.v, file: 'test/' + f, line: i + 1, times: c, typed: s }); } }
  if (/- 2\.9(?!\d)/.test(l)) out.push({ size: 'hoist.x', value: Z.hoistX, file: 'test/' + f, line: i + 1, times: 1, typed: '2.9', stale: true }); }); }
// one typed number can match several names of the same value (two balls of one radius): kept once per line, names joined
// SURE: the hoist's offset typed on a line that places the helicopter, the wire or the hold point. Everything else is only the same number and has to be read
const src = {}, text = o => (src[o.file] || (src[o.file] = fs.readFileSync(path.join(root, o.file), 'utf8').split(/\r?\n/)))[o.line - 1]; for (const o of out) o.sure = /^2\.92?$/.test(o.typed) && new RegExp('[-+] ' + o.typed.replace('.', '\\.') + '(?!\\d)').test(text(o)) && /heli|holdAt|h\.pos|cable|at\.set/.test(text(o));
const ALL = process.argv.includes('--all'); const by = new Map(); for (const o of out) { if (!o.sure && !ALL) continue; const k = o.file + ':' + o.line + ':' + o.typed, w = by.get(k); if (w) { if (!w.size.split(' | ').includes(o.size)) w.size += ' | ' + o.size; } else by.set(k, { ...o }); } const rows = [...by.values()];
if (process.argv.includes('--json')) console.log(JSON.stringify({ game: B.root, rows }, null, 1));
else { const g = new Map(); for (const r of rows) (g.get(r.size) || g.set(r.size, []).get(r.size)).push(r); console.log('sizes from ' + B.root + '\n' + (ALL ? 'every number equal to a named size (most mean something else: read the line)' : 'sure ones only (--all for every equal number)') + '\n' + rows.length + ' typed numbers in ' + new Set(rows.map(r => r.file)).size + ' of ' + files.length + ' test files\n');
  for (const [k, l] of [...g].sort((a, b) => b[1].length - a[1].length)) console.log(k + ' = ' + l[0].value + '  (' + l.length + ' lines)\n' + l.map(r => '  ' + r.file + ':' + r.line + '  typed ' + r.typed + (r.times > 1 ? ' x' + r.times : '') + (r.stale ? '  NOT the game\'s ' + r.value : '')).join('\n')); }
