// node test/names.js   No field of the AI crew may take the name of one of its own actions. On 3 Jan led.js kept the chosen person in this.pick, over the action pick(): once off the hook and in the water, the game stopped.
const fs = require('fs'), path = require('path'), js = path.join(__dirname, '..', 'js'), bad = [];
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const files = walk(js).filter(f => !/[\\/]space[\\/]/.test(f)).map(f => ({ f: path.relative(js, f), t: fs.readFileSync(f, 'utf8') })).filter(q => /class Mate\b|Mate\.prototype/.test(q.t));
const names = new Set(); for (const q of files) for (const m of q.t.matchAll(/^ {2}([a-zA-Z]\w*)\([^)]*\) \{/gm)) names.add(m[1]);
for (const q of files) q.t.split('\n').forEach((l, i) => { for (const m of l.matchAll(/\bthis\.(\w+)(?: = |\s*=\s*this\.\w+ = )(?!function|\()/g)) if (names.has(m[1])) bad.push(`${q.f}:${i + 1} this.${m[1]}`); });
for (const b of bad) console.log('FAIL', b, 'takes the name of an action'); console.log(bad.length ? 'FAIL' : 'PASS', `names: ${files.length} files of the AI crew, ${names.size} actions, ${bad.length} names taken twice`); process.exit(bad.length || !files.length || names.size < 20 ? 1 : 0);
