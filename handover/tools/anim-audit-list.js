// Writes clipping.txt from the scene results of anim-audit.js: node handover/tools/anim-audit-list.js <folder> "<heading>" scene [scene ...]
// Every line is the tool's own record over every step of the scene: nothing is left out and nothing is added by eye.
const fs = require('fs'), path = require('path'), [dir, head, ...scenes] = process.argv.slice(2), out = [head, ''];
for (const s of scenes) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, s + '.json'), 'utf8')), e = j.clipping.everyStep; if (!e) { out.push(`${s} - ${j.title}: NOT measured on every step (strip frames only)`, ''); continue; }
  const line = l => l.map(p => `${p.pair} ${p.cm} (${p.allowed === undefined ? '' : p.allowed + ', '}${p.steps}${p.first === undefined ? '' : ', ' + p.first + ' to ' + p.last + ' s'})`).join('; ');
  out.push(`${s} - ${j.title} (${e.steps} steps): ${e.over.length ? e.over.length + ' OVER the allowance' : 'nothing over the allowance'}`);
  if (e.over.length) out.push('  OVER, deepest on any step (cm, steps, first to last second it is over): ' + line(e.over));
  out.push('  wire to the middle of the head, nearest (m): ' + JSON.stringify(j.wireToHeadCentreM));
  out.push('  touching within the allowance, deepest on any step (cm, allowance, steps): ' + (line(e.within || []) || 'nothing'), '');
}
fs.writeFileSync(path.join(dir, 'clipping.txt'), out.join('\n') + '\n'); console.log(out.join('\n'));
