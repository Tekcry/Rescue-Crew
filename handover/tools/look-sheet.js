// Look sheets for the owner: people drawn alone, front and back, on the tool's own canvas. Tools only, no game file touched.
//   node handover/tools/look-sheet.js helmets BEFORE_ROOT [OUTFOLDER]     the five swimmers as BEFORE_ROOT's game draws them beside this worktree's game (before | after, front and back)
//   node handover/tools/look-sheet.js straps [OUTFOLDER]                  pilot, crewman and two swimmers: as today, all straps red, all straps orange (the two options come from the outfit table, js/outfit.js)
// Default OUTFOLDER handover/pictures/looks. One light browser run each.
const path = require('path'), fs = require('fs'), url = require('url');
const HERE = path.resolve(__dirname, '..', '..'), [, , MODE, A2, A3] = process.argv, TWO = MODE === 'helmets' || MODE === 'red', BEFORE = TWO ? path.resolve(A2) : null, OUT = path.resolve((TWO ? A3 : A2) || path.join(HERE, 'handover', 'pictures', 'looks'));
function playwright() { try { return require('playwright'); } catch (e) { /* not on NODE_PATH */ } for (const d of [process.env.RC_PLAYWRIGHT, path.resolve(HERE, '..', 'rc-climb', 'node_modules'), 'C:/Users/Micha/RescueCrew/rc-climb/node_modules'].filter(Boolean)) { try { return require(path.join(d, 'playwright')); } catch (e) { /* next */ } } throw new Error('playwright not found: set RC_PLAYWRIGHT'); }
const TW = 270, TH = 400;
// in the page: one picture (a data URL) for each cell and side. cell: { look, own, dry, table: use Outfit.build, strap, loop }
const SHOOT = ([cells, TW, TH]) => {
  const T = THREE, { Figure } = Art, Doll = Rescue._.Doll, V = (x, y, z) => new T.Vector3(x, y, z);
  const cv = document.createElement('canvas'); cv.width = TW; cv.height = TH; const R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(TW, TH, false); R.setClearColor(0x8d99a6);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, TW / TH, .1, 60), sun = new T.DirectionalLight(0xffffff, 1.15); scene.add(new T.HemisphereLight(0xffffff, 0x8a94a0, .95), sun, sun.target);
  return cells.map(o => { Dice.seed(3); const d = new Doll({ look: o.look, scale: 1.2, i: 0 }); d.state = 'idle'; d.dry = o.dry || 0; d.own = o.own || null; d.life = d.warm = 1; d.wet = 0; d.effort = 0; d.place(V(0, 1.2, 0), V(0, 0, -1)); if (d.frame) d.frame();
    let f; if (o.table) { const W = Outfit.wear(d); f = Outfit.build(d, { wear: { col: { ...W.col, ...(o.strap ? { strap: o.strap } : null), ...(o.loop && d.own ? { loop: o.loop } : null) } } }); Object.setPrototypeOf(f, Figure.prototype); } else f = new Figure(d);
    f.update(1, null, 0); f.g.updateMatrixWorld(true); const box = new T.Box3().setFromObject(f.g); scene.add(f.g);
    const pics = [-1, 1].map(side => { const c = box.getCenter(V()), h = Math.max(box.max.y - box.min.y, 1.2), dist = h * 2.35; cam.position.set(c.x - side * dist * .42, c.y + h * .12, c.z + side * dist * .9); cam.lookAt(c); cam.updateMatrixWorld(); sun.position.copy(cam.position).add(V(-side * 1.5, 3, 0)); sun.target.position.copy(c); sun.target.updateMatrixWorld(); R.render(scene, cam); return cv.toDataURL('image/png'); });
    scene.remove(f.g); return pics; });
};
// in the page: rows of labelled tiles into one sheet
const SHEET = async ([title, rows, TW, TH]) => {
  const n = Math.max(...rows.map(r => r.tiles.length)), cv = document.createElement('canvas'); cv.width = n * TW + 8; cv.height = 34 + rows.length * (TH + 30); const x = cv.getContext('2d'); x.fillStyle = '#20242c'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = 'bold 17px sans-serif'; x.fillText(title, 8, 22);
  for (const [j, r] of rows.entries()) { const y = 34 + j * (TH + 30); x.fillStyle = '#ffd21f'; x.font = 'bold 16px sans-serif'; x.fillText(r.label, 8, y + 20);
    for (const [i, t] of r.tiles.entries()) { const im = new Image(); im.src = t.src; await im.decode(); x.drawImage(im, 4 + i * TW, y + 28); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.fillText(t.label, 10 + i * TW, y + 46); } }
  return cv.toDataURL('image/png');
};
(async () => {
  if (!TWO && MODE !== 'straps') { console.log('usage: look-sheet.js helmets BEFORE_ROOT [OUT] | straps [OUT]'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); const b = await playwright().chromium.launch({ args: require(path.join(__dirname, 'flags.js')) }), errors = [];
  const open = async (root, table) => { const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); p.setDefaultTimeout(300000); p.on('pageerror', e => errors.push('ERR ' + String(e.message).split('\n')[0]));
    await p.addInitScript(() => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true })); let q = 77; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; });
    await p.goto(url.pathToFileURL(path.join(root, 'index.html')).href); await p.waitForFunction('globalThis.__game && globalThis.Art && globalThis.Rescue'); await p.evaluate(() => { requestAnimationFrame = () => 0; }); if (table) await p.addScriptTag({ path: path.join(root, 'js', 'outfit.js') }); return p; };
  const save = (name, data) => { fs.writeFileSync(path.join(OUT, name), Buffer.from(data.split(',')[1], 'base64')); console.log(path.join(OUT, name).replace(/\\/g, '/')); };
  if (MODE === 'helmets') {
    const looks = ['swimmer', 'swimmer2', 'swimmer3', 'swimmer4', 'swimmer5'], cells = looks.map(look => ({ look, own: { strops: 2 } })), pb = await open(BEFORE), pa = await open(HERE), B = await pb.evaluate(SHOOT, [cells, TW, TH]), A = await pa.evaluate(SHOOT, [cells, TW, TH]);
    const rows = looks.map((l, i) => ({ label: `Swimmer ${i + 1} (${l}), as a player with the swimmer's gear`, tiles: [{ label: 'BEFORE front', src: B[i][0] }, { label: 'AFTER front', src: A[i][0] }, { label: 'BEFORE back', src: B[i][1] }, { label: 'AFTER back', src: A[i][1] }] }));
    save('helmets-before-after.png', await pa.evaluate(SHEET, ['Helmet 1 on all five swimmers: before (main) and after, front and back', rows, TW, TH]));
  } else if (MODE === 'red') {
    const who = [['pilot', null, 'Pilot (AI)'], ['crew', null, 'Crewman (AI)'], ['pilot', { strops: 2 }, 'Pilot (player)'], ['swimmer', { strops: 2 }, 'Swimmer 1 (player)']], looks = who.map(w => w[0]), cells = who.map(([look, own]) => (own ? { look, own } : { look })), pb = await open(BEFORE), pa = await open(HERE), B = await pb.evaluate(SHOOT, [cells, TW, TH]), A = await pa.evaluate(SHOOT, [cells, TW, TH]);
    const rows = looks.map((l, i) => ({ label: who[i][2], tiles: [{ label: 'BEFORE front', src: B[i][0] }, { label: 'AFTER front', src: A[i][0] }, { label: 'BEFORE back', src: B[i][1] }, { label: 'AFTER back', src: A[i][1] }] }));
    save('straps-red-before-after.png', await pa.evaluate(SHEET, [(process.env.SHEET_TITLE || 'Harness straps all red: before (main) and after, front and back'), rows, TW, TH]));
  } else {
    const RED = 0xe0312b, ORANGE = 0xff6a1f, who = [['pilot', null, 'Pilot (AI)'], ['crew', null, 'Crewman (AI)'], ['swimmer', { strops: 2 }, 'Swimmer 1 (player)'], ['swimmer2', { strops: 2 }, 'Swimmer 2 (player)']], p = await open(HERE, true), rows = [];
    for (const [label, o] of [['TODAY: players red, AI pilot and crewman orange', {}], ['OPTION 1: all straps RED', { table: 1, strap: RED, loop: RED }], ['OPTION 2: all straps ORANGE (swimmers\' leg loops orange too)', { table: 1, strap: ORANGE, loop: ORANGE }]]) {
      const pics = await p.evaluate(SHOOT, [who.map(([look, own]) => ({ look, own, ...o, loop: look === 'pilot' || look === 'crew' ? null : o.loop })), TW, TH]); rows.push({ label, tiles: who.flatMap(([, , n], i) => [{ label: n + ', front', src: pics[i][0] }, { label: n + ', back', src: pics[i][1] }]) }); }
    save('straps-red-or-orange.png', await p.evaluate(SHEET, ['Harness straps, one colour for players and AI crew: today, all red, all orange', rows, TW, TH]));
  }
  for (const e of errors) console.log(e); await b.close(); process.exit(errors.length ? 1 : 0);
})();
