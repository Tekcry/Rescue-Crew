// The lighthouse rock in four views, by day and by night. SOFT=1 node handover/cloud/soak/rock-pics.js OUTDIR [view,view] [day,night] [root of another checkout] [low|medium|high]
// Also prints the draw calls and triangles of each picture. Trawler in a storm, seed 3: the base is the lighthouse rock.
const path = require('path'), fs = require('fs'), Boot = require('../../tools/kit/boot.js'), [, , out, v0, t0, other, level] = process.argv, root = other ? path.resolve(other) : path.join(__dirname, '../../..');
const VIEWS = {
  heli: () => look([B.x + 46, 27, B.z + 52], [B.x, 4, B.z], 50), // from a helicopter on its way in
  near: () => look([B.x + 21, 4.5, B.z + 17], [B.x + 9, 1.6, B.z + 3], 50), // from a boat's height
  face: () => look([B.x + 15.5, 2.6, B.z + 2], [B.x + 10.5, 1.4, B.z - 4], 50), // as a swimmer under it sees it
  end: () => look([B.x - 12, 11, B.z - 48], [B.x, 3, B.z - 18], 45)
};
(async () => { fs.mkdirSync(out, { recursive: true }); const b = await Boot.launch(); for (const time of (t0 || 'day,night').split(',')) { const g = await Boot.open(b, { root, mission: 'trawler', weather: 'storm', time, seed: 3, crew: ['swimmer'], viewport: [960, 540] });
  await g.page.evaluate(level => { Device.set(level); globalThis.B = S().base.pos; pin = V3(B.x + 30, 25, B.z + 40); go(120); bare(true); }, level || 'high');
  for (const v of (v0 || Object.keys(VIEWS).join(',')).split(',')) { const n = await g.page.evaluate(f => { const d = (0, eval)('(' + f + ')'); d(); const i = __game.info; i.autoReset = false; i.reset(); d(); i.autoReset = true; return [i.render.calls, i.render.triangles]; }, VIEWS[v].toString()); await g.page.screenshot({ path: path.join(out, `${v}-${time}.png`) }); console.log(v, time, 'draw calls', n[0], 'triangles', n[1]); }
  if (g.errors.length) console.log(g.errors.slice(0, 3).join('\n')); await g.close(); } await b.close(); })();
