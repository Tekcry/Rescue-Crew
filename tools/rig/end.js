// What is left when every section has come down, and whether anything of the rig is still drawn up in the air. A scene for shot.js:
// node tools/rig/shot.js <root> <out folder/prefix-> tools/rig/end.js   (W=squall|storm|monster, SEED)
// The check draws only the rig's own pieces, flames and lamps on a plain background, from three sides with the eye level with the top of the stumps, and counts what shows above that line.
await p.evaluate(() => {
  globalThis.inAir = __x(`(y0) => { draw(1 / 60, sim.t); const keep = new Map(); for (const o of scene.children) { keep.set(o, o.visible); if (o !== rigM.g && !o.isLight) o.visible = false; }
    const bg = scene.background, fog = scene.fog; scene.background = null; scene.fog = null; const gl = R.getContext(), c = new T.PerspectiveCamera(24, View.w / View.h, 50, 3000), res = [], col = R.getClearColor(new T.Color()).clone(), al = R.getClearAlpha();
    for (const [x, z] of [[0, 900], [900, 0], [-640, 640]]) { c.position.set(x, y0, z); c.lookAt(0, y0, 0); c.updateMatrixWorld(); R.setRenderTarget(null); R.setClearColor(0xff00ff, 1); R.clear(); R.render(scene, c); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, half = Math.floor(h / 2) - 2, px = new Uint8Array(w * half * 4); gl.readPixels(0, h - half, w, half, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let n = 0, top = 0; for (let i = 0; i < px.length; i += 4) if (!(px[i] > 240 && px[i + 1] < 16 && px[i + 2] > 240)) { n++; top = Math.max(top, i / 4 / w | 0); } res.push(n + ' px' + (n ? ', up to ' + (y0 + (top + 2) / (h / 2) * 900 * Math.tan(12 * Math.PI / 180)).toFixed(0) + ' m' : '')); }
    R.setClearColor(col, al); scene.background = bg; scene.fog = fog; for (const [o, v] of keep) o.visible = v; return res.join(' | '); }`);
  globalThis.high = () => { const s = S(), F = s.rig.fall, l = F.blocks.filter(b => !b.wet).map(b => b.ab[4]); return `${s.rig.mods.filter(m => m.hull).length} floors standing, ${F.blocks.length} loose pieces, ${l.length} of them dry, the highest reaching ${Math.max(0, ...l).toFixed(1)} m; ${s.people.filter(d => d.state === 'lost').length} people lost, ${s.squashed || 0} of them crushed`; };
});
const W = process.env.W || 'storm', line = y => p.evaluate(y => inAir(y), y), say = async (n, y) => console.log(`${W} ${n}: above ${y} m, from three sides: ${await line(y)}; ${await p.evaluate(() => high())}`);
await p.evaluate(() => { pin = V3(-170, 55, 130); go(90); }); await say('standing, to show the check sees it', 12);
await p.evaluate(() => { const R = S().rig; for (const id of ['pad', 'c3', 'dk', 'cr', 'pE', 'qu', 'we', 'fl', 'mn']) { const b = R.bays[id]; if (b.fell) continue; b.hp = Math.min(b.hp, .03); for (let i = 0; i < 3600 && !b.fell; i++) go(1); go(60 * 5); } });
await shot('a-falling', [-190, 40, 150], [0, 18, -10], 50); await p.evaluate(() => go(60 * 20)); await say('20 s after the last section', 12);
await shot('b-20s', [-190, 40, 150], [0, 6, -10], 50); await shot('c-20s-above', [-40, 190, 120], [0, 0, -15], 50); await shot('d-20s-east', [170, 22, 60], [0, 6, -10], 50);
await p.evaluate(() => go(60 * 130)); await say('150 s after', 12); await shot('e-150s', [-190, 40, 150], [0, 6, -10], 50); await shot('f-150s-above', [-40, 190, 120], [0, 0, -15], 50);
await p.evaluate(() => __game.render()); await p.screenshot({ path: OUT + 'g-as-played.png' });
