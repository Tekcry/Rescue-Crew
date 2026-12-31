// The hand measured: every glove in every grip, how far any part of it is inside what it holds or inside itself, and every joint against its limit.
// node handover/tools/hand/measure.js [--joints] [--md]     (from the repository's root; no browser needed)
// Exits 1 if anything is over: 2 cm anywhere, 0.5 cm for a finger or thumb in the held thing, a joint outside its limit, or a grip where the palm or fewer than three digits are on the thing.
const path = require('path'), root = path.join(__dirname, '..', '..', '..');
globalThis.THREE = require(path.join(root, 'vendor', 'three.min.js')); const Hand = require(path.join(root, 'handover', 'tools', 'hand', 'hand.js'));
// what hands hold in the game, in metres
const HELD = [
  ['Lever, 1.2 cm bar', { type: 'bar', r: .012 }], ['Rail, 2 cm bar', { type: 'bar', r: .02 }], ['Space rail, 2.4 cm bar', { type: 'bar', r: .024 }], ['Thick rail, 3 cm bar', { type: 'bar', r: .03 }],
  ['Winch hook', { type: 'hook', r: .018, R: .05 }], ['Winch wire', { type: 'wire', r: .004 }], ['Rope', { type: 'rope', r: .009 }], ['Hose', { type: 'hose', r: .032 }], ['Tool handle', { type: 'tool', r: .016 }],
  ['Another wrist', { type: 'wrist', w: .07, d: .046 }], ['A gloved wrist', { type: 'wrist', w: .09, d: .062 }], ['Forearm', { type: 'bar', r: .082 }], ['Flat surface', { type: 'flat' }], ['Ledge', { type: 'ledge' }], ['Ledge, 3 cm lip', { type: 'ledge', t: .03 }],
  ['Fist', { type: 'fist' }], ['Pointing', { type: 'point' }], ['Open', 'open'], ['Relaxed', 'relaxed'],
];
const LIMIT = .02, FINGER = .005, cm = v => (v * 100).toFixed(2), args = process.argv.slice(2), md = args.includes('--md'), joints = args.includes('--joints');
let bad = 0; const rows = [];
if (require.main === module) {
  console.log('Triangles in one hand, outline included (skin + outline):'); for (const kind in Hand.GLOVES) console.log('  ' + Hand.GLOVES[kind].name.padEnd(17) + ['near', 'mid', 'far'].map(l => { const c = Hand.count(kind, l); return l + ' ' + c.all + ' (' + c.skin + ' + ' + c.outline + ')'; }).join('   '));
  console.log('\nSize on a figure of scale 1.2, cm: ' + Object.keys(Hand.GLOVES).map(k => { const s = Hand.size(k); return k + ' ' + cm(s.length) + ' long, ' + cm(s.width) + ' wide, wrist ' + cm(s.wrist) + ' by ' + cm(s.wristDeep); }).join('; '));
  console.log('\nInside what it holds and inside itself, cm (limit 2.00 flat; fingers and thumb in the held thing 0.50). gap: how far the palm and the furthest-off of the digits that are on it stop short.');
  const head = ['Glove', 'Holding', 'palm in', 'fingers in', 'thumb in', 'in itself', 'palm gap', 'digits on', 'worst joint', 'verdict'];
  for (const kind in Hand.GLOVES) for (const [name, held] of HELD) { for (const lod of ['near', 'mid']) { const m = Hand.measure(kind, held, lod), grip = !!m.anchor, on = m.gap.digits.filter(g => g !== null && g < .002).length;
      let worst = '', room = Infinity; for (const j of m.joints) { const r = Math.min(j.deg - j.lo, j.hi - j.deg); if (r < room) { room = r; worst = j.digit + ' ' + j.joint + ' ' + j.deg.toFixed(0) + ' of ' + j.lo + '..' + j.hi; } }
      const why = []; if (Math.max(m.inHeld.palm, m.inHeld.fingers, m.inHeld.thumb, m.inSelf) > LIMIT) why.push('over 2 cm'); if (Math.max(m.inHeld.fingers, m.inHeld.thumb) > FINGER) why.push('finger over 0.5 cm'); if (m.over.length) why.push('joint ' + m.over.join(', '));
      if (grip && Math.abs(m.gap.palm) > .001) why.push('palm off'); if (grip && on < 3) why.push('only ' + on + ' digits on'); if (why.length) bad++;
      if (lod === 'near' || why.length) rows.push([Hand.GLOVES[kind].name + (lod === 'near' ? '' : ' (' + lod + ')'), name, cm(m.inHeld.palm), cm(m.inHeld.fingers), cm(m.inHeld.thumb), cm(m.inSelf), grip ? cm(m.gap.palm) : '-', grip ? on + ' of 5' : '-', worst, why.length ? 'OVER: ' + why.join('; ') : 'ok']);
      if (joints && lod === 'near') rows.push(['', '', ...['index', 'middle', 'ring', 'little', 'thumb'].map(d => d + ' ' + m.joints.filter(j => j.digit === d).map(j => j.deg.toFixed(0)).join('/')), '', '', '']); } }
  if (md) { console.log('| ' + head.join(' | ') + ' |\n|' + head.map(() => '---').join('|') + '|'); for (const r of rows) console.log('| ' + r.join(' | ') + ' |'); }
  else { const w = head.map((h, i) => Math.max(h.length, ...rows.map(r => String(r[i]).length))); console.log(head.map((h, i) => h.padEnd(w[i])).join('  ')); for (const r of rows) console.log(r.map((v, i) => String(v).padEnd(w[i])).join('  ')); }
  const L = Hand.LIMITS; console.log('\nJoint limits, degrees. Finger: ' + Object.entries(L.finger).map(([k, v]) => k + ' ' + v.join('..')).join(', ') + '. Thumb: ' + Object.entries(L.thumb).map(([k, v]) => k + ' ' + v.join('..')).join(', ') + '.');
  console.log(bad ? '\n' + bad + ' OVER' : '\nNothing over: ' + Object.keys(Hand.GLOVES).length + ' gloves, ' + HELD.length + ' holds and poses, at near and mid detail.'); process.exit(bad ? 1 : 0);
}
module.exports = { HELD };
