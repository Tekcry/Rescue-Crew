// Pictures of the solid-thing debug view (js/solidview.js) over the flood town, and a check that the address ?solids=1 fetches it and a plain address does not.
// node handover/tools/solid-pic.js            needs the tool kit's boot (rc-kit/handover/tools/kit/boot.js, or handover/tools/kit/boot.js once the kit is on main)
const path = require('path'), fs = require('fs'), url = require('url'), ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(ROOT, 'handover', 'pictures', 'solid');
const Boot = require([path.join(ROOT, 'handover/tools/kit/boot.js'), path.resolve(ROOT, '../rc-kit/handover/tools/kit/boot.js')].find(f => fs.existsSync(f)));
const SHOTS = [['solid-w2', [-17, 9.5, -36], [-27, 1.5, -52], 55], ['solid-church', [-2, 16, 34], [-22, 6, 52], 55], ['solid-flats', [0, 17, -8], [-17, 7, 12], 55]];
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await Boot.launch({ root: ROOT });
  const g = await Boot.open(b, { root: ROOT, mission: 'flood', weather: 'storm', seed: 3 });
  for (const f of ['solid', 'solidview']) await g.page.addScriptTag({ path: path.join(ROOT, 'js', f + '.js') });
  const n = await g.page.evaluate(() => { go(30); bare(true); return SolidView.update(); }); console.log('decks drawn', n);
  for (const [name, a, c, fov] of SHOTS) { for (const on of [true]) { await g.page.evaluate(([a, c, fov, on]) => { SolidView.update(); SolidView.group.visible = on; look(a, c, fov); }, [a, c, fov, on]); await g.page.screenshot({ path: path.join(OUT, name + (on ? '' : '-off') + '.png') }); } console.log('wrote', name); }
  console.log('errors', g.errors.length, g.errors.slice(0, 5)); await g.close();
  // the address: with ?solids=1 both files arrive and lines are made; without it neither is asked for
  for (const q of ['?solids=1', '']) { const c = await b.newContext(), p = await c.newPage(), asked = [], errs = []; p.on('request', r => { const f = path.basename(r.url().split('?')[0]); if (/^solid/.test(f)) asked.push(f); }); p.on('pageerror', e => errs.push(String(e.message)));
    await p.addInitScript(() => localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: 'flood', weather: 'storm' })));
    await p.goto(url.pathToFileURL(path.join(ROOT, 'index.html')).href + q); await p.waitForFunction('globalThis.__game', null, { timeout: 120000 }); await p.waitForTimeout(3000);
    const r = await p.evaluate(() => ({ solid: !!globalThis.Solid, view: !!globalThis.SolidView, lines: globalThis.SolidView && SolidView.group ? SolidView.group.children.length : 0, town: !!(__game.sim && __game.sim.town) }));
    console.log(JSON.stringify(q), 'asked for', asked.join(',') || 'nothing', JSON.stringify(r), 'errors', errs.length, errs.slice(0, 3)); await c.close(); }
  await b.close();
})();
