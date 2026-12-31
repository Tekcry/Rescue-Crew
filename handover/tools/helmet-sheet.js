// Helmet close-ups for the owner and the reviewer: heads as the game draws them, from the sides a player sees. Tools only, no game file touched.
//   node handover/tools/helmet-sheet.js OUTFOLDER LABEL=ROOT [LABEL=ROOT ...]
// ROOT is a folder with index.html (this worktree, or a `git archive` copy of another commit). One row per look and root.
//   ZOOM=3 AIM=0,-.2,.25  a close crop: three times nearer, aimed that far (x, y, z in metres) from the middle of the head
//   NIGHT=1            dark scene, for a concept that draws its own beam (the concept file sees NIGHT)
//   CONCEPT=file.js    a picture-only concept: the file is the body of function (f, T, look), run on the built figure of every row whose label does not start with TODAY, with VARIANT = the first letter of the label (no game file touched)
//   LOOKS=swimmer,pilot   which looks (default the five swimmers, pilot, crew)     NAME=file name stem (default helmet)
// Writes NAME-close.png (front, side, three-quarter, back, from below, from above and behind) and NAME-play.png (whole figure at play distance, front, side, back, three-quarter).
const path = require('path'), fs = require('fs'), url = require('url');
const HERE = path.resolve(__dirname, '..', '..'), OUT = path.resolve(process.argv[2] || '.'), ROOTS = process.argv.slice(3).map(a => { const i = a.indexOf('='); return [a.slice(0, i), path.resolve(a.slice(i + 1))]; });
const LOOKS = (process.env.LOOKS || 'swimmer,swimmer2,swimmer3,swimmer4,swimmer5,pilot,crew').split(','), NAME = process.env.NAME || 'helmet';
function playwright() { try { return require('playwright'); } catch (e) { /* next */ } for (const d of [process.env.RC_PLAYWRIGHT, path.resolve(HERE, '..', 'rc-climb', 'node_modules'), 'C:/Users/Micha/RescueCrew/rc-climb/node_modules'].filter(Boolean)) { try { return require(path.join(d, 'playwright')); } catch (e) { /* next */ } } throw new Error('playwright not found: set RC_PLAYWRIGHT'); }
const CW = +process.env.SIZE || 330, CH = CW, PW = 150, PH = 230, ONLY = process.env.VIEWS ? process.env.VIEWS.split(',').map(Number) : null; // SIZE=640 VIEWS=0,1 : bigger tiles, only those close views
// view: [name, yaw (0 = from the front, 90 = from the figure's left side), pitch up (deg)]
const CLOSE = [['front', 0, 0], ['side', 90, 0], ['three-quarter', 40, 8], ['back', 180, 0], ['from below', 35, -30], ['above and behind', 150, 40], ['from above', 0, 48], ['left side', -90, 0], ['three-quarter left', -40, 8], ['straight above, long lens', 0, 89.5, 3]].filter((v, i) => !ONLY || ONLY.includes(i)), PLAY = [['front', 0, 12], ['side', 90, 12], ['back', 180, 12], ['three-quarter', 40, 25]];
const SHOOT = ([looks, CLOSE, PLAY, CW, CH, PW, PH, ZOOM, AIM, CONCEPT]) => {
  const T = THREE, { Figure } = Art, Doll = Rescue._.Doll, V = (x, y, z) => new T.Vector3(x, y, z);
  const cv = document.createElement('canvas'), R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setClearColor(0x8d99a6);
  const scene = new T.Scene(), sun = new T.DirectionalLight(0xffffff, 1.15); scene.add(new T.HemisphereLight(0xffffff, 0x8a94a0, .95), sun, sun.target);
  const shot = (c, dist, yaw, pitch, w, h, fov) => { cv.width = w; cv.height = h; R.setSize(w, h, false); const cam = new T.PerspectiveCamera(fov, w / h, .05, 80), a = yaw * Math.PI / 180, p = pitch * Math.PI / 180; cam.position.set(c.x + Math.sin(a) * Math.cos(p) * dist, c.y + Math.sin(p) * dist, c.z - Math.cos(a) * Math.cos(p) * dist); cam.lookAt(c); cam.updateMatrixWorld(); sun.position.copy(cam.position).add(V(1.2, 2.5, 0)); sun.target.position.copy(c); sun.target.updateMatrixWorld(); R.render(scene, cam); return cv.toDataURL('image/png'); };
  return looks.map(look => { Dice.seed(3); const d = new Doll({ look, scale: 1.2, i: 0 }); d.state = 'idle'; d.dry = 0; d.own = look === 'pilot' || look === 'crew' ? null : { strops: 2 }; d.life = d.warm = 1; d.wet = 0; d.effort = 0; d.place(V(0, 1.2, 0), V(0, 0, -1)); if (d.frame) d.frame();
    const keepS = globalThis.Scenery; if (CONCEPT !== null) globalThis.Scenery = undefined; /* a concept row: pieces left apart so the concept can swap them */ const f = new Figure(d); globalThis.Scenery = keepS; if (CONCEPT) new Function('f', 'T', 'look', CONCEPT)(f, T, look); f.update(1, null, 0); f.g.updateMatrixWorld(true); scene.add(f.g);
    const hc = f.eyes[0].parent.getWorldPosition(V()).add(V(...AIM)), box = new T.Box3().setFromObject(f.g), bc = box.getCenter(V()), bh = box.max.y - box.min.y;
    const out = { close: CLOSE.map(([, yaw, pitch, lens]) => lens ? shot(hc, 1.75 / ZOOM * 30 / lens, yaw, pitch, CW, CH, lens) : shot(hc, 1.75 / ZOOM, yaw, pitch, CW, CH, 30)), play: PLAY.map(([, yaw, pitch]) => shot(bc, bh * 3.4, yaw, pitch, PW, PH, 30)) };
    scene.remove(f.g); return out; });
};
const SHEET = async ([title, sub, rows, TW, TH]) => {
  const n = Math.max(...rows.map(r => r.tiles.length)), cv = document.createElement('canvas'); cv.width = n * TW + 8; cv.height = 56 + rows.length * (TH + 30); const x = cv.getContext('2d'); x.fillStyle = '#20242c'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#fff'; x.font = 'bold 17px sans-serif'; x.fillText(title, 8, 22); x.font = '13px sans-serif'; x.fillText(sub, 8, 44);
  for (const [j, r] of rows.entries()) { const y = 56 + j * (TH + 30); x.fillStyle = '#ffd21f'; x.font = 'bold 15px sans-serif'; x.fillText(r.label, 8, y + 20);
    for (const [i, t] of r.tiles.entries()) { const im = new Image(); im.src = t.src; await im.decode(); x.drawImage(im, 4 + i * TW, y + 28); x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif'; x.fillText(t.label, 9 + i * TW, y + 44); } }
  return cv.toDataURL('image/png');
};
(async () => {
  if (!ROOTS.length) { console.log('usage: helmet-sheet.js OUTFOLDER LABEL=ROOT [LABEL=ROOT ...]'); process.exit(2); }
  fs.mkdirSync(OUT, { recursive: true }); const b = await playwright().chromium.launch({ args: require(path.join(__dirname, 'flags.js')) }), errors = [], res = [];
  let last;
  for (const [label, root] of ROOTS) { const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); p.setDefaultTimeout(300000); p.on('pageerror', e => errors.push('ERR ' + label + ' ' + String(e.message).split('\n')[0]));
    await p.addInitScript(() => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true })); let q = 77; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; });
    await p.goto(url.pathToFileURL(path.join(root, 'index.html')).href); await p.waitForFunction('globalThis.__game && globalThis.Art && globalThis.Rescue'); await p.evaluate(() => { requestAnimationFrame = () => 0; });
    res.push(await p.evaluate(process.env.NIGHT ? eval('(' + String(SHOOT).replace('0x8d99a6', '0x0a0f16').replace('1.15', '.2').replace(', .95)', ', .14)') + ')') : SHOOT, [LOOKS, CLOSE, PLAY, CW, CH, PW, PH, +process.env.ZOOM || 1, (process.env.AIM || '0,0,0').split(',').map(Number), !process.env.CONCEPT ? null : /^TODAY/.test(label) ? '' : 'const VARIANT = ' + JSON.stringify(label[0]) + ', LABEL = ' + JSON.stringify(label) + ', NIGHT = ' + !!process.env.NIGHT + ';' + fs.readFileSync(process.env.CONCEPT, 'utf8')])); last = p; }
  const save = (name, data) => { fs.writeFileSync(path.join(OUT, name), Buffer.from(data.split(',')[1], 'base64')); console.log(path.join(OUT, name).replace(/\\/g, '/')); };
  const rowsC = [], rowsP = [];
  for (const [li, look] of LOOKS.entries()) { for (const [ri, [label]] of ROOTS.entries()) rowsC.push({ label: `${look} - ${label}`, tiles: CLOSE.map(([n], i) => ({ label: n, src: res[ri][li].close[i] })) });
    rowsP.push({ label: `${look}: ` + ROOTS.map(r => r[0]).join(' | '), tiles: ROOTS.flatMap(([label], ri) => PLAY.map(([n], i) => ({ label: `${label} ${n}`, src: res[ri][li].play[i] }))) }); }
  const names = ROOTS.map(r => r[0]).join(' against ');
  save(NAME + '-close.png', await last.evaluate(SHEET, [`Helmet 1 close: ${names}`, 'each head as the game draws it (standing doll, grey ground); a row per look and build', rowsC, CW, CH]));
  save(NAME + '-play.png', await last.evaluate(SHEET, [`Helmet 1 at play distance: ${names}`, 'whole figure at about the size it has on screen in play', rowsP, PW, PH]));
  for (const e of errors) console.log(e); await b.close(); process.exit(errors.length ? 1 : 0);
})();
