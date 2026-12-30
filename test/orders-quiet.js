// Giving an order puts nothing on the screen but the caption: no word beside the picture, no ring where it points. What is said on the radio stands in the one caption line with the name of whoever says it. node test/orders-quiet.js
// A real browser (Playwright, Chromium), one player with an AI partner, in a helicopter rescue, the fire and the space station.
const path = require('path'), { chromium } = require('playwright'), ROOT = path.resolve(__dirname, '..').replace(/\\/g, '/'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
(async () => {
  const b = await chromium.launch({ args: require(path.join(__dirname, '..', 'handover', 'tools', 'flags.js')) });
  for (const M of (process.argv[2] ? [process.argv[2]] : ['trawler', 'fire', 'space'])) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(60000);
    await p.addInitScript(m => localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: m, weather: 'storm', time: 'day' })), M);
    await p.goto('file:///' + ROOT + '/index.html'); await p.waitForFunction('globalThis.__game'); await p.waitForTimeout(1200); await p.mouse.click(5, 5); await p.click('#go'); await p.waitForTimeout(300); await p.click('#crewGo').catch(() => 0);
    await p.waitForFunction(() => __game.sim && !__game.sim.demo && !document.getElementById('veil').classList.contains('on')); await p.waitForTimeout(M === 'space' ? 9000 : 2500); // at the station the control centre has its say first
    // what is showing that an order or the radio could have put there, and every element added anywhere while it is given
    await p.evaluate(() => { globalThis.__added = []; new MutationObserver(l => { for (const r of l) for (const n of r.addedNodes) if (n.nodeType === 1 && !n.closest('#said')) __added.push((n.id ? '#' + n.id : '') + '.' + n.className + ' in ' + (r.target.id || r.target.className)); }).observe(document.body, { childList: true, subtree: true });
      globalThis.__show = () => ({ pop: [...document.querySelectorAll('#orders > *')].filter(e => getComputedStyle(e).display !== 'none' && +getComputedStyle(e).opacity > 0).map(e => e.className + ': ' + e.textContent), cap: (e => e && e.classList.contains('on') ? [...e.childNodes].map(n => n.textContent).join(' | ') : '')(document.getElementById('said')), added: __added.splice(0) }); });
    const give = able => p.evaluate(able => { const id = [...Crew.members.keys()][0], w = Orders.partner(id); if (!w) return null; const l = Orders.wheel(id, w, Orders.game.eye(id).c), e = l.find(x => x && !!(x.o || x.aft) === able); if (!e) return ''; Orders.give(id, w, e); return e.label; }, able);
    const quiet = await p.evaluate(() => { __added.length = 0; return __show(); }); say(!quiet.pop.length, M + ': before any order, nothing of the orders is showing (' + (quiet.pop.join(', ') || 'nothing') + ')');
    const label = await give(true); await p.waitForTimeout(400); let s = await p.evaluate(() => __show());
    say(!!label, M + ': an order is given (' + label + ')'); say(!s.pop.length, '  nothing pops up for it (' + (s.pop.join(', ') || 'nothing') + ')'); say(!s.added.length, '  and no element is added to the page but in the caption (' + (s.added.join(', ') || 'none') + ')');
    say(s.cap === 'P1 | ' + label, '  it is in the caption, with the name of who said it (' + s.cap + ')');
    await p.waitForTimeout(4500); s = await p.evaluate(() => __show()); say(!s.cap.startsWith('P1 | ' + label) && !s.pop.length, '  and the caption has gone again when it has been read (' + (s.cap || 'nothing') + ')');
    await p.evaluate(() => { const id = [...Crew.members.keys()][0]; Orders.reply(Orders.partner(id).to, 'On my way'); }); await p.waitForTimeout(300); s = await p.evaluate(() => __show());
    say(/^AI( Pilot)? \| On my way$/.test(s.cap) && !s.pop.length && !s.added.length, M + ': what the AI answers is in the caption too, under its name, and nowhere else (' + s.cap + '; ' + (s.pop.join(', ') || 'nothing beside the picture') + ')');
    if (M === 'trawler') { await p.evaluate(() => { for (const id of Crew.members.keys()) Orders.say(id, 'Relief, 90 seconds', true); }); await p.waitForTimeout(300); s = await p.evaluate(() => __show()); say(s.cap === 'Base | Relief, 90 seconds' && !s.pop.length, 'trawler: the call from the base is in the caption (' + s.cap + ')'); }
    if (M === 'space') { await p.evaluate(() => { Orders.uncap(); const e = document.getElementById('said'); e.replaceChildren('Control speaking'); e.className = 'on'; e.by = ''; Orders.talk({ who: 0, text: 'Wait' }); }); await p.waitForTimeout(300); s = await p.evaluate(() => __show()); say(s.cap === 'Control speaking', 'space: the control centre is not cut off by an order (' + s.cap + ')'); await p.evaluate(() => { document.getElementById('said').className = ''; }); await p.waitForTimeout(300); s = await p.evaluate(() => __show()); say(s.cap === 'P1 | Wait', '  the order stands there once it has finished (' + s.cap + ')'); }
    const none = await give(false); if (none) { await p.waitForTimeout(400); s = await p.evaluate(() => __show()); console.log('     ' + M + ': an order that cannot be given from here (' + none + ') still says so beside the picture, and is not said on the radio: ' + (s.pop.join(', ') || 'nothing')); }
    say(!errs.length, M + ': no error on the page' + (errs.length ? ': ' + errs[0] : '')); await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
