// Nothing of the game is heard once it is out of sight: the page hidden, put away or frozen stands every audio context still, and it goes on when the game is seen again. node test/quiet.js
// A real browser (Playwright, Chromium). Hiding is played: the page is told it is hidden, and sent the same events a browser sends. Not a tablet, and nothing here listens: it reads what state each audio context is in and whether its clock moves.
const path = require('path'), { chromium } = require('playwright'), ROOT = path.resolve(__dirname, '..').replace(/\\/g, '/'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
(async () => {
  const b = await chromium.launch({ args: [...require(path.join(__dirname, '..', 'handover', 'tools', 'flags.js')), '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: true, music: 'low', hold: true, mission: 'trawler', weather: 'storm', time: 'day' }));
    const all = globalThis.__ctx = []; for (const k of ['AudioContext', 'webkitAudioContext']) { const C = window[k]; if (C) window[k] = class extends C { constructor(...a) { super(...a); all.push(this); } }; }
    globalThis.__tags = 0; const A = window.Audio; window.Audio = function (...a) { __tags++; return new A(...a); };
    let hid = false; Object.defineProperty(document, 'hidden', { get: () => hid, configurable: true }); Object.defineProperty(document, 'visibilityState', { get: () => hid ? 'hidden' : 'visible', configurable: true });
    globalThis.__hide = (v, how) => { hid = v; if (how === 'page') dispatchEvent(new Event(v ? 'pagehide' : 'pageshow')); else if (how === 'freeze') document.dispatchEvent(new Event(v ? 'freeze' : 'resume')); else document.dispatchEvent(new Event('visibilitychange')); };
  });
  await p.goto('file:///' + ROOT + '/index.html'); await p.waitForFunction('globalThis.__game');
  const st = () => p.evaluate(async () => { const t0 = __ctx.map(x => x.currentTime); await new Promise(f => setTimeout(f, 250)); return { n: __ctx.length, states: __ctx.map(x => x.state), moved: __ctx.map((x, i) => x.currentTime - t0[i] > .05), tags: __tags + document.querySelectorAll('audio,video').length }; });
  const still = s => s.n > 0 && s.states.every(q => q !== 'running') && s.moved.every(m => !m), going = s => s.n > 0 && s.states.every(q => q === 'running') && s.moved.every(m => m), tell = s => s.states.join(',') + (s.moved.some(m => m) ? ', clock moving' : ', clock still');
  await p.evaluate(() => __hide(true)); await p.evaluate(() => __hide(false)); let s = await st(); say(s.n === 0, 'hidden and seen again before any sound was started: no audio context is made (' + s.n + ')');
  await p.mouse.click(5, 5); await p.evaluate(() => __game.sound.start()); await p.waitForFunction(() => __ctx.length && __ctx.every(x => x.state === 'running'), null, { timeout: 8000 }).catch(() => 0);
  s = await st(); say(going(s), 'on the menu with sound started: ' + s.n + ' audio context, running (' + tell(s) + ')'); say(s.tags === 0, 'and no audio or video element anywhere: all of the sound is in that context (' + s.tags + ')');
  for (const [how, name] of [['vis', 'the page hidden (another app in front)'], ['page', 'the page put away (pagehide)'], ['freeze', 'the page frozen']]) {
    await p.evaluate(h => __hide(true, h), how); await p.waitForTimeout(150); s = await st(); say(still(s), name + ', on the menu: every context stands still (' + tell(s) + ')');
    await p.evaluate(h => __hide(false, h), how); await p.waitForTimeout(150); s = await st(); say(going(s), '  and seen again: it goes on (' + tell(s) + ')');
  }
  await p.evaluate(() => { __hide(true); __hide(true, 'page'); }); await p.waitForTimeout(150); s = await st(); say(still(s), 'hidden and then put away, both: still (' + tell(s) + ')');
  await p.evaluate(() => { __game.sound.start(); }); await p.waitForTimeout(150); s = await st(); say(still(s), 'sound asked for while out of sight: still nothing (' + tell(s) + ')');
  await p.evaluate(() => { __hide(false, 'page'); }); await p.waitForTimeout(150); s = await st(); say(going(s), '  and seen again: it goes on (' + tell(s) + ')');
  // a rescue
  await p.evaluate(() => { requestAnimationFrame = () => 0; __game.start({ net: { seed: 4242, n: 1 } }); }); await p.waitForTimeout(200); s = await st(); say(going(s), 'in a rescue: running (' + tell(s) + ')');
  await p.evaluate(() => __hide(true)); await p.waitForTimeout(150); s = await st(); say(still(s), 'hidden in a rescue: every context stands still (' + tell(s) + ')');
  await p.evaluate(() => __hide(false)); await p.waitForTimeout(150); s = await st(); say(going(s), '  and seen again: it goes on (' + tell(s) + ')');
  // a tablet that will not start sound again without a touch
  await p.evaluate(() => { __hide(true); }); await p.waitForTimeout(150); await p.evaluate(() => { const x = __ctx[0]; x.__resume = x.resume; x.resume = () => Promise.reject(new Error('not without a touch')); __hide(false); }); await p.waitForTimeout(150); s = await st(); say(still(s), 'a browser that refuses to start sound again by itself: silent for now (' + tell(s) + ')');
  await p.evaluate(() => { const x = __ctx[0]; x.resume = x.__resume; }); await p.mouse.click(5, 5); await p.waitForTimeout(200); s = await st(); say(going(s), '  the next touch starts it (' + tell(s) + ')');
  // sound that was not going is not started by coming back
  await p.evaluate(async () => { await __ctx[0].suspend(); __hide(true); }); await p.waitForTimeout(150); await p.evaluate(() => __hide(false)); await p.waitForTimeout(150); s = await st(); say(still(s), 'sound that was standing still before the page was hidden is not started by coming back (' + tell(s) + ')');
  say(!errs.length, 'no error on the page' + (errs.length ? ': ' + errs[0] : '')); await b.close(); process.exit(bad ? 1 : 0);
})();
