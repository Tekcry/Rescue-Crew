// Pictures of the winch operator: node handover/tools/body/winchman-pics.js TREE OUTDIR. Trawler, squall, one rescuer sat in the middle doorway seat.
// Seated in flight (hook stowed); hook out and stopped; winch running. The tool lets the hook go and sets the wire length and winch speed itself; the game is not changed.
const path = require('path'), TREE = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), K = path.join(TREE, 'handover', 'tools', 'kit'), Boot = require(path.join(K, 'boot.js'));
(async () => { const b = await Boot.launch(); try { const g = await Boot.open(b, { root: TREE, mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'] }); g.page.on('pageerror', e => console.log('ERR', e.message)); require('fs').mkdirSync(OUT, { recursive: true });
    const shot = async (name, eye, aim, fov) => { await g.page.evaluate(([e, a, f]) => { const h = S().heli, p = l => { const v = h.point(V3(...l), V3()); return [v.x, v.y, v.z]; }; bare(true); look(p(e), p(a), f); }, [eye, aim, fov]); await g.page.screenshot({ path: path.join(OUT, name + '.png') }); await g.page.evaluate(() => bare(false)); };
    const views = async tag => { await shot(tag + '-outside', [6.4, -.1, -1.6], [1.4, -.4, -.45], 34); await shot(tag + '-aft', [4.6, .1, 2.8], [1.4, -.45, -.5], 36); await shot(tag + '-pilot', [.8, .3, -2.25], [1.3, -.6, -.5], 70); await shot(tag + '-close', [4.1, -.1, -.5], [1.5, -.45, -.45], 34); console.log(tag, await g.page.evaluate(() => JSON.stringify({ phase: Winchman.now.phase, k: Winchman.now.k, L: +S().L.toFixed(2) }))); };
    await g.page.evaluate(() => go(90)); await views('seated');
    await g.page.evaluate(() => { S().letHook(); for (let i = 0; i < 40; i++) { S().L = Math.min(5, S().L + .05); go(1); } }); await views('going-out');
    await g.page.evaluate(() => { for (let i = 0; i < 150; i++) { S().L = Math.min(5, S().L + .05); go(1); } }); await views('hook-out');
    await g.page.evaluate(() => { for (let i = 0; i < 90; i++) { S().reel = 2; go(1); } S().reel = 2; }); await views('running');
    await g.close(); } finally { await b.close(); } })();
