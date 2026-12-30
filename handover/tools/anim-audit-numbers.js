// The numbers of the animation audit in one list, from the .json files anim-audit.js wrote: node handover/tools/anim-audit-numbers.js [folder]
const fs = require('fs'), path = require('path'), dir = path.resolve(process.argv[2] || 'handover/anim-audit');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); console.log('\n## ' + f.replace('.json', '') + ' - ' + r.title + ' (' + r.mission + ', ' + (/snap/.test(r.root) ? 'winch-pose commit 4ca8276' : 'live') + ')');
  for (const [w, m] of Object.entries(r.who)) { console.log(`- ${w}: ${m.seconds} s measured. Largest move of one joint in one step ${m.jointJump.cm} cm (${m.jointJump.where}); largest change of that from step to step ${m.pop.cm} cm (${m.pop.where}); torso turns at most ${m.torsoTurn.degPerStep} deg in a step; body's speed changes at most ${m.bodyKick.cmPerStep} cm per step in one step.`);
    console.log(`  Body travels ${m.bodyTravel.cm} cm (frame ${m.bodyTravel.frame}), ${m.bodyTravel.withNoLimbHolding} cm of it with no hand or foot held still.`);
    for (const p of m.planted) console.log(`  ${p.what}: moves up to ${p.slideCm} cm from where it was put (mean ${p.meanCm} cm over ${p.spans} holds).`);
    const over = m.joints.filter(j => j.over); console.log('  Joints past the limit: ' + (over.length ? over.map(j => `${j.what} ${j.most} ${j.unit} (limit ${j.limit}) at ${j.at} s`).join('; ') : 'none') + '. All: ' + m.joints.map(j => `${j.what} ${j.most}`).join(', '));
    const more = Object.entries(m).filter(([k]) => !['steps', 'seconds', 'jointJump', 'pop', 'torsoTurn', 'bodyTravel', 'bodyKick', 'planted', 'joints'].includes(k)); if (more.length) console.log('  ' + more.map(([k, v]) => k + ' ' + v).join(', ')); }
  const d = r.clipping.deepest; console.log('- Clipping, deepest per pair over all frames: ' + (d.length ? d.slice(0, 10).map(x => `${x.pair} ${x.cm} cm (frame ${x.frame}${x.seen === false ? ', out of the picture' : ''})`).join('; ') : 'none over the allowance') + (d.length > 10 ? `; and ${d.length - 10} more` : ''));
  if (r.clipping.cameraInside.length) console.log('- Side camera inside: ' + r.clipping.cameraInside.map(c => `frame ${c.frame} ${c.in.join(', ')}`).join('; '));
}
