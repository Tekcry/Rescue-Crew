// Writes clipping.txt from the scene results of anim-audit.js: node handover/tools/anim-audit-list.js <folder> "<heading>" scene [scene ...]
// Every line is the tool's own record over every step of the scene: nothing is left out and nothing is added by eye.
const fs = require('fs'), path = require('path'), [dir, head, ...scenes] = process.argv.slice(2), out = [head, ''];
for (const s of scenes) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, s + '.json'), 'utf8')), e = j.clipping.everyStep; if (!e) { out.push(`${s} - ${j.title}: NOT measured on every step (strip frames only)`, ''); continue; }
  const line = l => l.map(p => `${p.pair} ${p.cm} (${p.allowed === undefined ? '' : p.allowed + ', '}${p.steps}${p.first === undefined ? '' : ', ' + p.first + ' to ' + p.last + ' s'})`).join('; ');
  out.push(`${s} - ${j.title} (${e.steps} steps): ${e.over.length ? e.over.length + ' OVER the allowance' : 'nothing over the allowance'}`);
  if (e.over.length) out.push('  OVER, deepest on any step (cm, steps, first to last second it is over): ' + line(e.over));
  out.push('  wire to the middle of the head, nearest (m): ' + JSON.stringify(j.wireToHeadCentreM));
  out.push('  touching within the allowance, deepest on any step (cm, allowance, steps): ' + (line(e.within || []) || 'nothing'));
  if (j.clipping.bootsOnStep) { const b = j.clipping.bootsOnStep.boots.filter(x => x.aboveStepCm < 20); if (b.length) out.push('  boots on the skid step at the last step: ' + b.map(x => `${x.boot} ${x.aboveStepCm} cm above its top, ${x.ofItOnTheStepCm} of ${x.bootLengthCm} cm of the boot over it`).join('; ')); }
  if (j.clipping.model) out.push('  measured as: ' + j.clipping.model.filter(m => /^(Rescuer( 1)?: (head|left hand|torso)|hook|strop)/.test(m)).join('; '));
  out.push('');
}
fs.writeFileSync(path.join(dir, 'clipping.txt'), out.join('\n') + '\n'); console.log(out.join('\n'));
