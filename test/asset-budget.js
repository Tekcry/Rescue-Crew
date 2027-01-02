// What every asset may cost (test/asset-budget.json): how many pieces it has, its draw calls with all of it shown, in the shadow map and in the water maps, its triangles and its memory on the card.
// Every mission and the title page are started in a real browser and counted by handover/tools/assets.js. An asset that has grown past its budget fails, and so does a new one that has none.
// The counts are of everything that is in the scene, wherever the camera looks, so they are the same on every computer and only a change to the asset itself moves them.
//
// Grown on purpose? Look at what it costs (node handover/tools/assets.js <mission>), then set the new budget and put the changed lines in the same commit: node handover/tools/assets.js --budget [mission ...]
// node test/asset-budget.js [mission ...]   (SOFT=1 on a machine with no graphics card, the counts are the same; ROOT=<folder> another copy of the game against this budget)
const fs = require('fs'), path = require('path'), { run, budget, LIMITS, ALL, plain } = require('../handover/tools/assets.js'), root = path.resolve(process.env.ROOT || path.join(__dirname, '..')), may = JSON.parse(fs.readFileSync(path.join(__dirname, 'asset-budget.json'), 'utf8')), only = process.argv.slice(2), missions = only.length ? only : ALL; let bad = 0;
const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
(async () => {
  const { results, all } = await run({ root, missions, blind: true }), now = budget(all);
  for (const m of missions) {
    const r = results.find(q => q.mission === m), is = now[m], was = may[m]; if (!was) { say(false, `${m}: no budget for this mission`); continue; } if (!r || r.errors.length || !is) { say(false, `${m}: ${r && r.errors.length ? [...new Set(r.errors)].slice(0, 3).join(' | ') : 'was not measured'}`); continue; }
    const sound = r.looks.every(l => l.sound); if (!sound) { say(false, `${m}: three.js numbers its objects in another way now, so no name can be trusted (handover/tools/assets.js, spy)`); continue; }
    let over = 0, less = 0; const name = k => k.includes(': ') ? k : plain(k);
    for (const k in is) { if (!was[k]) { over++; say(false, `${m}: ${name(k)} is new and has no budget: ${LIMITS.filter(l => is[k][l]).map(l => l + ' ' + is[k][l]).join(', ')}`); continue; } const more = LIMITS.filter(l => (is[k][l] || 0) > (was[k][l] || 0)); if (more.length) { over++; say(false, `${m}: ${name(k)} has grown: ${more.map(l => `${l} ${was[k][l] || 0} -> ${is[k][l]}`).join(', ')}`); } else if (LIMITS.some(l => (is[k][l] || 0) < (was[k][l] || 0))) less++; }
    const gone = Object.keys(was).filter(k => !is[k]).length; if (!over) say(true, `${m.padEnd(8)} ${Object.keys(is).length} assets, materials and textures within their budgets${less || gone ? ` (${less} cost less now, ${gone} gone: --budget lowers their budgets too)` : ''}`);
  }
  if (bad) console.log('Meant? node handover/tools/assets.js --budget ' + only.join(' ')); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
