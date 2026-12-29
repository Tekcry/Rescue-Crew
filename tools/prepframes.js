// The frames while the game makes every rescue ready behind the main menu, in the idle time after the page comes up: how many of them are long, the longest, and how long until all seven are ready.
// node tools/prepframes.js [slow=1] [times=1] [root]   slow: how many times slower the browser's processor is made (the graphics card is not slowed). Nobody touches the menu meanwhile: with a pointer moving over it the making waits.
// The first second and a half is left out: that is the page itself coming up. A long frame here is the picture behind the menu standing still.
const path = require('path'), [, , RATE = '1', N = '1', ROOT = path.join(__dirname, '..')] = process.argv, here = [ROOT, path.join(__dirname, '..'), process.env.PW || ''].filter(Boolean), { chromium } = require(require.resolve('playwright', { paths: here }));
let flags = []; for (const d of here) try { flags = require(path.join(d, 'handover/tools/flags.js')); break; } catch {}
(async () => {
  const b = await chromium.launch({ args: flags });
  for (let k = 0; k < +N; k++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(900000); p.on('pageerror', e => console.log('error on the page: ' + e.message));
    await p.addInitScript(() => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: 'trawler', weather: 'storm', time: 'day' })); const f = globalThis.FRAMES = [], tick = () => { f.push(performance.now()); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    const cdp = await p.context().newCDPSession(p); await p.goto('file:///' + ROOT.replace(/\\/g, '/') + '/index.html', { waitUntil: 'commit' }); await p.waitForFunction('globalThis.__game'); const t0 = await p.evaluate(() => performance.now()); await p.waitForTimeout(1500); if (+RATE > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +RATE });
    await p.waitForFunction('__game.ready'); const r = await p.evaluate(t0 => { const f = FRAMES.filter(t => t > t0 + 1500), g = []; for (let i = 1; i < f.length; i++) g.push(f[i] - f[i - 1]); g.sort((a, b) => b - a); return { ready: Math.round(performance.now() - t0), frames: g.length, over34: g.filter(x => x > 34).length, over50: g.filter(x => x > 50).length, over100: g.filter(x => x > 100).length, longest: g.slice(0, 8).map(Math.round) }; }, t0);
    console.log(`slow x${RATE}: every rescue ready ${(r.ready / 1000).toFixed(1)} s after the page came up; ${r.frames} frames, ${r.over34} over 34 ms, ${r.over50} over 50 ms, ${r.over100} over 100 ms; the longest ${r.longest.join(', ')} ms`); await p.close();
  }
  await b.close();
})();
