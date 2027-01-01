// The closed fist of every glove, worked out once and written into js/hand.js as FISTS, so the game never works one out while it is played (60 to 190 ms each).
// node handover/tools/body/hand-fists.js          prints the table and says whether js/hand.js still holds the same one
// node handover/tools/body/hand-fists.js write    puts the table into js/hand.js
// Run it again after any change to a glove's shape or to the way a hand shuts.
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', '..', '..'), f = path.join(root, 'js', 'hand.js'); console.warn = () => {}; globalThis.THREE = require(path.join(root, 'vendor', 'three.min.js'));
let src = fs.readFileSync(f, 'utf8'); (0, eval)(src); const out = {}; for (const kind of Object.keys(Hand.GLOVES)) out[kind] = Hand.solve(kind, 'fist').pose;
const line = 'const FISTS = ' + JSON.stringify(out) + ';', re = /const FISTS = .*;/, had = (src.match(re) || [''])[0];
console.log(line.length + ' characters, ' + Object.keys(out).join(' ') + (had === line ? ': js/hand.js holds this table' : ': js/hand.js DIFFERS'));
if (process.argv[2] === 'write' && had !== line) { if (!had) throw new Error('no FISTS line in js/hand.js'); fs.writeFileSync(f, src.replace(re, () => line)); console.log('written'); } else if (had !== line) process.exitCode = 1;
