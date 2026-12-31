// node time.js <base> <throttle> [mission ...]   seconds from tap to playable for each link
const { chromium, devices } = require('playwright'), root = require('path').resolve(__dirname, '../..').replace(/\\/g, '/'); globalThis.THREE = {}; require(root + '/js/jump.js');
const base = process.argv[2] === 'file' ? 'file:///' + root + '/' : process.argv[2], rate = +process.argv[3] || 1, only = process.argv.slice(4), LIMIT = +process.env.LIMIT || 90000;
const links = Jump.links({}).filter(l => !only.length || only.includes(l.m) || only.includes(l.m + '-' + (l.at || 'start')));
(async () => { const b = await chromium.launch({ args: require(root + '/handover/tools/flags.js') });
  for (const l of links) { const ctx = await b.newContext({ ...devices['iPad (gen 7) landscape'], userAgent: undefined }), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 160))); p.on('console', m => { if (m.type() === 'error') errs.push('c:' + m.text().slice(0, 160)); });
    const cdp = await ctx.newCDPSession(p); if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    const t0 = Date.now(); let at = {}, out = '';
    try { await p.goto(base + l.href, { waitUntil: 'commit', timeout: LIMIT }); at.page = Date.now() - t0;
      await p.waitForFunction('globalThis.__game', null, { timeout: LIMIT, polling: 50 }); at.game = Date.now() - t0;
      await p.waitForFunction('globalThis.Jump && (Jump.on || Jump.why)', null, { timeout: LIMIT, polling: 50 }); at.there = Date.now() - t0;
      await p.waitForFunction('Jump.why || (__game.sim.t > Jump.on.t0 + .25 && !document.getElementById("veil").classList.contains("on") && document.body.dataset.mode === "play")', null, { timeout: LIMIT, polling: 50 }); at.play = Date.now() - t0;
      out = await p.evaluate('Jump.why || ""'); } catch (e) { out = 'TIMEOUT ' + String(e.message).split('\n')[0].slice(0, 80) + ' ' + await p.evaluate('JSON.stringify({g: !!globalThis.__game, J: !!globalThis.Jump, on: !!(globalThis.Jump && Jump.on), why: globalThis.Jump && Jump.why, mode: document.body.dataset.mode, veil: document.getElementById("veil") && document.getElementById("veil").className, t: globalThis.__game && __game.sim && __game.sim.t})').catch(() => '?'); }
    console.log((l.m + ' ' + (l.at || 'start ' + l.as)).padEnd(26), 'page', String(at.page ?? '-').padStart(6), 'game', String(at.game ?? '-').padStart(6), 'there', String(at.there ?? '-').padStart(6), 'PLAY', String(at.play ?? '-').padStart(6), out, errs.slice(0, 3).join(' | ')); await ctx.close(); }
  await b.close(); })();
