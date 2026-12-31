// The seat wheel in the helicopter on a controller, in a browser: hold Y and the wheel comes up, push the LEFT stick at a seat and let go to take it. Until v5.08 it was the right stick, which is a long reach from Y.
// While the wheel is up the left stick flies nothing.  node test/seat-wheel.js
// Since the seat lock (owner, 31 Dec: no changing seats in the helicopter) the wheel is switched off and the pilot has no seat button: this now proves that Y held, with either stick, picks no seat and takes nothing from the stick. The rest of it is test/seat-lock.js.
const path = require('path'), R0 = path.join(__dirname, '..'), { chromium } = require('playwright'); let bad = 0; const say = (ok, t) => { console.log(ok ? 'ok  ' : 'FAIL', t); if (!ok) bad++; };
(async () => { const b = await chromium.launch({ args: require(path.join(R0, 'handover/tools/flags.js')) }), c = await b.newContext({ viewport: { width: 800, height: 500 } }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: 'trawler', weather: 'squall', time: 'day' })); let T = 0; performance.now = () => T; globalThis.tickT = ms => { T += ms; }; globalThis.P = [{ index: 0, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }]; navigator.getGamepads = () => P; });
  await p.goto(require('url').pathToFileURL(path.join(R0, 'index.html')).href); await p.waitForFunction('globalThis.__game');
  const o = await p.evaluate(() => { requestAnimationFrame = () => 0; Dice.seed(3); Crew.join('pad0', 'pilot'); __game.start(); const s = __game.sim, me = s.flyer, h = s.heli;
    const fr = k => { let tip = 0; for (let i = 0; i < k; i++) { tickT(1000 / 60); __game.controls(); Orders.update(); __game.advance(1 / 60); if (i % 10 === 0) __game.render(); tip = Math.max(tip, Math.abs(s.tip ? s.tip.x : 0), Math.abs(s.tip ? s.tip.y : 0)); } return tip; }, btn = (i, v) => { P[0].buttons[i] = { value: v, pressed: !!v }; }, ax = (a, v) => { P[0].axes[a] = v; };
    const pick = stick => { btn(3, 1); fr(50); ax(stick, 1); const tip = fr(30); btn(3, 0); fr(3); ax(stick, 0); fr(120); return { seat: s.seatOf(me), tip }; };
    fr(120); const seat0 = s.seatOf(me), right = pick(2), left = pick(0); return { seat0, right, left }; });
  say(o.seat0 === 'fly', 'a person in the pilot\'s seat to begin with: ' + o.seat0);
  say(o.right.seat === 'fly', 'Y held and the right stick pushed: no seat is picked (' + o.right.seat + ')');
  say(o.left.seat === 'fly', 'Y held and the left stick pushed at a seat: no seat is picked either, the wheel is off (' + o.left.seat + ')');
  say(o.left.tip > .02, 'and the left stick goes on flying the helicopter while Y is held (' + o.left.tip.toFixed(3) + ')');
  say(!errs.length, 'no error on the page' + (errs[0] ? ': ' + errs[0] : '')); await b.close(); process.exit(bad ? 1 : 0); })();
