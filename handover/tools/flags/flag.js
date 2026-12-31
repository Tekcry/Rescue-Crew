// Flags the steps of a run that a person should look at first.
//   node handover/tools/flags/flag.js <run folder> [--out <folder>] [--no-pictures] [--skip CODE,CODE] [--quiet]
// Writes <out>/flags.json (default <out> is the run folder) and prints the list. See FLAGS.md.
const fs = require('fs'), path = require('path'), lib = require('./lib.js');
function args(argv) { const o = { _: [] }; for (let i = 0; i < argv.length; i++) { const a = argv[i]; if (a === '--out') o.out = argv[++i]; else if (a === '--skip') o.skip = argv[++i].split(','); else if (a === '--max-tier') o.maxTier = +argv[++i]; else if (a.startsWith('--')) o[a.slice(2)] = true; else o._.push(a); } return o; }
function summary(M) {
  const T = M.totals, out = [];
  out.push(`${M.run}`);
  out.push(`scenes ${T.scenes}, steps run ${T.stepsRun}, step pictures ${T.frames}, overview pictures ${T.overviews}, other pictures (strips, sheets) ${T.others}`);
  out.push(`FLAGGED: ${T.flaggedSteps} of ${T.picturedSteps} pictured steps = ${T.flaggedFrames} of ${T.frames} step pictures`);
  out.push('  ' + T.byTier.map(t => `tier ${t.tier} (${['', 'measured fault', 'worth a look', 'key pose'][t.tier]}): ${t.steps} steps, ${t.frames} pictures`).join('; '));
  out.push('  by rule (steps): ' + (Object.entries(T.byCode).map(([c, v]) => `${c} ${v.steps}`).join(', ') || 'none'));
  for (const s of M.scenes) {
    out.push(''); out.push(`${s.name} [${s.source}] ${s.title ? '- ' + s.title.slice(0, 90) : ''}`);
    out.push(`  views ${s.views.join(', ')}; steps run ${s.stepsRun}; pictures ${s.frames.length}; flagged steps ${s.steps.length} of ${s.pictured.length}`);
    for (const st of s.steps) for (const f of st.flags) out.push(`  step ${String(st.step).padStart(4)}  ${f.code.padEnd(6)} ${f.view ? '[' + f.view + '] ' : ''}${f.reason}`);
    for (const n of s.notes) out.push('  note: ' + n);
  }
  return out.join('\n');
}
function plain(M) { // what goes in flags.json: no pixel buffers, paths as written
  return { made: new Date().toISOString(), run: M.run, limits: M.limits, totals: M.totals, rules: M.rules, cannotJudge: lib.CANNOT, unmeasuredByTheRunsOwnNotes: M.unmeasured, others: M.others, notes: M.notes,
    scenes: M.scenes.map(s => ({ scene: s.name, title: s.title, source: s.source, views: s.views, stepsRun: s.stepsRun, measured: s.measured, notes: s.notes,
      flagged: s.steps.map(st => ({ step: st.step, tier: st.tier, why: st.flags.map(f => ({ code: f.code, tier: f.tier, view: f.view, reason: f.reason })), pictures: st.frames.map(f => f.file) })),
      frames: s.frames.map(f => ({ view: f.view, step: f.step, file: f.file, flagged: f.flagged, tier: f.tier, codes: f.codes, flat: f.flat, spread: f.spread, change: f.change })), overviews: s.overviews.map(o => o.file) })) };
}
if (require.main === module) {
  const o = args(process.argv.slice(2)); if (!o._[0]) { console.error('usage: node flag.js <run folder> [--out <folder>] [--no-pictures] [--skip CODE,CODE]'); process.exit(2); }
  const M = lib.run(o._[0], { pictures: !o['no-pictures'], skip: o.skip, log: o.quiet ? null : m => console.error(m) }), out = path.resolve(o.out || o._[0]);
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'flags.json'), JSON.stringify(plain(M), null, 1));
  if (!o.quiet) console.log(summary(M)); console.log('\nwrote ' + path.join(out, 'flags.json'));
}
module.exports = { args, summary, plain };
