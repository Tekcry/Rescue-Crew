// Picture sheet for the outfit table: every person as the game builds them now, from js/outfit.js, beside the same person as the code built them up to v0.5.95 (test/was/figure.js).
// Tools only: it loads the game of a worktree from file://, adds the old builder to the page and draws on a canvas of its own. No game file is touched. FAR=1: the new ones as they are drawn from 45 m, both at that size.
//   node handover/tools/outfit-sheet.js [ROOT] [OUTFOLDER]        defaults: this worktree, handover/pictures/outfit-table
// Each cell: WAS front | NOW front | WAS back | NOW back, the person's name and state, and how many pixels differ between was and now (both views). 0 = the same picture (2 of 255 is not counted).
// Pages: A every row as the rescue first meets them (not a player, wet), B the same dry where dry changes the kit, C players (crew looks with and without the swimmer's gear and the axe),
// helmets off, hurt heads. differ.txt lists every cell with a pixel that differs.
const path = require('path'), fs = require('fs'), url = require('url');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), OUT = path.resolve(process.argv[3] || path.join(ROOT, 'handover', 'pictures', 'outfit-table'));
function playwright() { try { return require('playwright'); } catch (e) { /* not on NODE_PATH */ } for (const d of [process.env.RC_PLAYWRIGHT, path.resolve(ROOT, '..', 'rc-climb', 'node_modules'), 'C:/Users/Micha/RescueCrew/rc-climb/node_modules'].filter(Boolean)) { try { return require(path.join(d, 'playwright')); } catch (e) { /* next */ } } throw new Error('playwright not found: set RC_PLAYWRIGHT'); }
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await playwright().chromium.launch({ args: require(path.join(__dirname, 'flags.js')) }), p = await b.newPage({ viewport: { width: 1000, height: 640 } }), errors = []; p.setDefaultTimeout(300000);
  p.on('pageerror', e => errors.push('ERR ' + String(e.message).split('\n')[0])); p.on('console', m => { if (m.type() === 'error') errors.push('CON ' + m.text().slice(0, 200)); });
  await p.addInitScript(() => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true })); let q = 77; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; });
  await p.goto(url.pathToFileURL(path.join(ROOT, 'index.html')).href); await p.waitForFunction('globalThis.__game && globalThis.Art && globalThis.Rescue');
  await p.evaluate(() => { requestAnimationFrame = () => 0; }); await p.addScriptTag({ path: path.join(__dirname, '..', '..', 'test', 'was', 'figure.js') });
  const pages = await p.evaluate(([MUT, FAR]) => { if (MUT) globalThis.Outfit.TORSO.buckle[0][3][2] -= .01; // MUTATE=1: the table's belt buckle 1 cm forward, to see that the pixel compare catches it (give another OUTFOLDER)
    const T = THREE, TW = 210, TH = 300, COLS = 2, ROWS = 5, CW = TW * 4 + 16, CH = TH + 34, { Figure, LOOK } = Art, Doll = Rescue._.Doll, V = (x, y, z) => new T.Vector3(x, y, z);
    const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(TW, TH, false); R.setClearColor(0x8d99a6);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, TW / TH, .1, 60), sun = new T.DirectionalLight(0xffffff, 1.15); scene.add(new T.HemisphereLight(0xffffff, 0x8a94a0, .95), sun, sun.target);
    const tile = document.createElement('canvas'); tile.width = TW; tile.height = TH; const tx = tile.getContext('2d', { willReadFrequently: true });
    // one figure alone, from the front (-1) or the back (1): its pixels
    const snap = (f, box, side) => { scene.add(f.g); const c = box.getCenter(V()), h = Math.max(box.max.y - box.min.y, 1.2), d = FAR ? 45 : h * 2.6; if (FAR) { cam.fov = 2 * Math.atan(TH / 1440 * Math.tan(25 * Math.PI / 180)) * 180 / Math.PI; cam.updateProjectionMatrix(); } cam.position.set(c.x - side * d * .42, c.y + h * .12, c.z + side * d * .9); cam.lookAt(c); cam.updateMatrixWorld(); sun.position.copy(cam.position).add(V(-side * 1.5, 3, 0)); sun.target.position.copy(c); sun.target.updateMatrixWorld();
      R.render(scene, cam); scene.remove(f.g); tx.drawImage(cv, 0, 0); return tx.getImageData(0, 0, TW, TH); };
    const Outfit = globalThis.Outfit, K = k => Outfit.PEOPLE[k].kit, all = Object.keys(Outfit.PEOPLE), cells = [];
    for (const k of all) cells.push(['A', k, {}]);
    for (const k of all) if (['rescue', 'survivor', 'civilian', 'station', 'dog'].includes(K(k))) cells.push(['B', k, { dry: 1 }]);
    for (const k of all) if (K(k) === 'rescue') for (const o of [{ own: {} }, { own: { strops: 2 } }, { own: { strops: 2 }, axe: 1 }, { own: { strops: 0 }, dry: 1 }]) cells.push(['C', k, o]);
    for (const k of ['skipper', 'diver', 'fire1', 'fire5', 'walker1', 'astro1']) cells.push(['C', k, { own: K(k) === 'rescue' || K(k) === 'survivor' ? { strops: 2 } : {} }]);
    for (const k of all) if (K(k) === 'pressure') cells.push(['C', k, { own: {}, nohat: 1 }]);
    for (const k of ['swimmer', 'swimmer2', 'pilot', 'skipper', 'cook', 'dog', 'civ1', 'police', 'fire1', 'walker1', 'astro1']) cells.push(['C', k, { hurt: 1, own: k === 'swimmer' ? { strops: 2 } : null }]);
    const out = [], differ = [], tell = o => [o.own ? 'player' + (o.own.strops !== undefined ? ' + gear (' + o.own.strops + ' strops)' : '') : 'not a player', o.dry ? 'dry' : 'wet', o.axe ? 'axe' : '', o.nohat ? 'helmet off' : '', o.hurt ? 'hurt' : ''].filter(Boolean).join(', ');
    let sheet = null, sx = null, n = 0, pageNo = 0, group = '';
    const flush = () => { if (sheet) { out.push([`sheet-${String(++pageNo).padStart(2, '0')}-${group}.png`, sheet.toDataURL('image/png')]); sheet = null; n = 0; } };
    for (const [grp, look, o] of cells) {
      if (grp !== group || n === COLS * ROWS) { flush(); group = grp; } if (!sheet) { sheet = document.createElement('canvas'); sheet.width = COLS * CW; sheet.height = ROWS * CH + 30; sx = sheet.getContext('2d'); sx.fillStyle = '#20242c'; sx.fillRect(0, 0, sheet.width, sheet.height); sx.fillStyle = '#fff'; sx.font = 'bold 15px sans-serif'; sx.fillText(`Outfit table, group ${grp}: each cell is WAS front | NOW front | WAS back | NOW back. "differ" = pixels not the same between was and now.`, 8, 20); }
      Dice.seed(3); const d = new Doll({ look, scale: 1.2, i: 0 }); d.state = 'idle'; d.dry = o.dry || 0; d.hurt = o.hurt; d.nohat = o.nohat; d.axe = o.axe; d.own = o.own || null; if (LOOK[look].fire) d.fire = 1; d.life = d.warm = 1; d.wet = 0; d.effort = 0; d.place(V(0, 1.2, 0), V(0, 0, -1)); if (d.frame) d.frame();
      const a = FigureWas(d), t = new Figure(d); a.update(1, null, 0); t.update(1, null, 0); if (FAR) { a.far(true); t.far(true); } a.g.updateMatrixWorld(true); t.g.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(a.g), x0 = (n % COLS) * CW, y0 = 30 + (n / COLS | 0) * CH; let bad = 0, worst = 0;
      [-1, 1].forEach((side, v) => { const A = snap(a, box, side); sx.putImageData(A, x0 + v * 2 * TW, y0 + 26); const B = snap(t, box, side); sx.putImageData(B, x0 + (v * 2 + 1) * TW, y0 + 26); for (let i = 0; i < A.data.length; i += 4) { const e = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2])); if (e > 2) bad++; if (e > worst) worst = e; } });
      const name = `${look} [${K(look)}] ${tell(o)} = ${t.wear.name}`; sx.fillStyle = bad ? '#ff6a5a' : '#9be564'; sx.font = 'bold 14px sans-serif'; sx.fillText(`${name}   differ ${bad}, by ${worst} of 255 at most`, x0 + 6, y0 + 19);
      sx.fillStyle = '#fff'; sx.font = '11px sans-serif'; ['WAS', 'NOW', 'WAS back', 'NOW back'].forEach((s, i) => sx.fillText(s, x0 + i * TW + 5, y0 + 40));
      differ.push([grp, look, tell(o), t.wear.name, bad, worst]); n++;
    }
    flush(); return { out, differ };
  }, [!!process.env.MUTATE, !!process.env.FAR]);
  for (const [name, data] of pages.out) fs.writeFileSync(path.join(OUT, name), Buffer.from(data.split(',')[1], 'base64'));
  const LIMIT = process.env.FAR ? 130 : 40, /* single dots where two surfaces meet: which of the two is drawn first has changed */ bad = pages.differ.filter(r => r[4] > LIMIT), lines = [`outfit sheet: ${pages.differ.length} cells on ${pages.out.length} pages, ${bad.length} cells with more than ${LIMIT} of 126000 dots that differ (the most: ${Math.max(...pages.differ.map(r => r[4]))}), page errors ${errors.length}`, ...errors.slice(0, 10), ...pages.differ.map(r => `${r[4] > LIMIT ? 'DIFFER' : 'same  '} ${r[0]} ${r[1].padEnd(10)} ${r[2]} = ${r[3]}: ${r[4]} px, by ${r[5]} of 255 at most`)];
  fs.writeFileSync(path.join(OUT, 'differ.txt'), lines.join('\r\n') + '\r\n'); console.log(lines[0]); for (const l of errors.slice(0, 10)) console.log(l); for (const r of bad) console.log('DIFFER', r.join(' | ')); console.log('pages:', pages.out.map(x => x[0]).join(' '));
  await b.close(); process.exit(bad.length || errors.length ? 1 : 0);
})();
