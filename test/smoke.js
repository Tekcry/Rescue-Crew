// Every rescue really starts in a browser: each of the seven is loaded as a player would load it and played for a minute with one controller joined, and fails on any error on the page,
// on a picture that is black, or on a rescue that did not move on. In the fire and on the two space stations the AI plays the joined player's body as well, so that the player's own picture,
// helmet glass and prompts go where a player would go. No test without a browser sees a mistake in what is drawn: v4.57 stopped Dead Air on the first step inside it, and every other test passed.
// node test/smoke.js [rescue ...]   (PLAY=60 seconds, WEATHER=storm, N=4 at a time; SOFT=1 on a machine with no graphics card)
const path = require('path'), root = path.join(__dirname, '..'), SEC = +process.env.PLAY || 60, WEATHER = process.env.WEATHER || 'storm', N = +process.env.N || 4; let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { say(false, 'no browser to test in: ' + e.message.split('\n')[0]); process.exit(1); }
(async () => {
  const b = await chromium.launch({ args: require(path.join(root, 'handover/tools/flags.js')) }), url = 'file:///' + root.replace(/\\/g, '/') + '/index.html';
  let all = process.argv.slice(2); if (!all.length) { const p = await b.newPage(); await p.goto(url); await p.waitForFunction('globalThis.__game'); all = await p.evaluate(() => Object.keys(RESCUES)); await p.close(); }
  const one = async m => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = []; p.setDefaultTimeout(480000); p.on('pageerror', e => errs.push(String(e.message).split('\n')[0])); p.on('console', c => { if (c.type() === 'error' && !/favicon|Failed to load resource/.test(c.text())) errs.push(c.text().split('\n')[0]); });
    await p.addInitScript(([m, w]) => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: m, weather: w, time: 'day' })); const g = i => ({ index: i, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }); globalThis.P = [g(0)]; navigator.getGamepads = () => P; }, [m, WEATHER]);
    let r = null; try {
      await p.goto(url); await p.waitForFunction('globalThis.__game');
      r = await p.evaluate(sec => { requestAnimationFrame = () => 0; const roles = Object.keys(Crew.roles); Crew.join('pad0', roles[roles.length - 1]); __game.start(); const s = __game.sim, st = __game.stage, t0 = s.t, lit = []; let played = 0;
        if (st && st.ai && st.input && s.crew) { const input0 = st.input.bind(st); st.input = pend => { const was = input0(pend), s = __game.sim; if (!was || !was.crew) return was; return { ...was, crew: was.crew.map((o, i) => { const a = st.who && st.who[i] && st.ai[i]; if (!a) return o; played++; a.led = false; a.solo = true; const r = a.think(s) || {}, d = s.crew[i], q = st.aim && st.aim[i]; if (q) { q.yaw = d.z ? d.z.yaw : d.own.yaw; q.pitch = d.z ? d.z.pitch : d.own.pitch; } return r; }) }; }; }
        const look = () => { __game.render(); const cv = document.querySelector('canvas'), gl = cv.getContext('webgl2') || cv.getContext('webgl'), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (let i = 0; i < px.length; i += 16) if (.2126 * px[i] + .7152 * px[i + 1] + .0722 * px[i + 2] > 28) n++; lit.push(n / (px.length / 16)); };
        for (let i = 0; i < sec * 60; i++) { __game.advance(1 / 60); if (i % 300 === 299) look(); } /* a look every five seconds */
        const me = s.crew && st && st.who ? s.crew[Math.max(0, st.who.findIndex(Boolean))] : null;
        return { lit, t: __game.sim.t - t0, people: (s.people || []).length, ai: played > 0, room: me && me.z && me.z.room !== undefined ? me.z.room : null }; }, SEC);
    } catch (e) { errs.push(String(e.message).split('\n')[0]); }
    const dark = r ? r.lit.filter(v => v < .02).length : 0;
    say(!errs.length && r && r.t > SEC * .9 && r.lit.length && !dark, `${m.padEnd(8)} ${WEATHER}: ${r ? `${r.t.toFixed(0)} s played${r.ai ? ' by the AI' : ''}${r.room !== null ? ', now in room ' + r.room : ''}, ${r.people} people, ${r.lit.length} pictures, the darkest ${Math.round(Math.min(...r.lit) * 100)}% lit` : 'did not start'}${errs.length ? '; errors: ' + [...new Set(errs)].slice(0, 3).join(' | ') : ''}`);
    await p.close();
  };
  const left = all.slice(); await Promise.all(Array.from({ length: Math.min(N, left.length) }, async () => { while (left.length) await one(left.shift()); }));
  // The main menu, turned through every rescue twice once the game has had its idle time to make them ready: no picture may stand still for longer than FRAME ms (200: the first time a ready page is put up costs up to 170 ms in one frame on the machine this was written on, the second time under 50), and every one must come up.
  // What it does not cover: a rescue turned to in the first seconds, before it was made ready (tools/loadtime.js measures that).
  // A busy machine holds a frame up by itself, so a round that fails is tried again on a fresh page, three in all: a hitch of the game's own making is there every time.
  if (!process.argv.slice(2).length && !process.env.SOFT) { const FRAME = +process.env.FRAME || 200, seen = []; let r = null, errs = []; for (let go = 0; go < 3 && !(r && r.max <= FRAME && !errs.length); go++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); errs = []; r = null; p.setDefaultTimeout(240000); p.on('pageerror', e => errs.push(String(e.message).split('\n')[0]));
    await p.addInitScript(w => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: 'trawler', weather: w, time: 'day' })); }, WEATHER);
    try { await p.goto(url); await p.waitForFunction('globalThis.__game && __game.ready'); await p.waitForTimeout(1500);
      const at = await p.evaluate(() => { const L = globalThis.LT = { f: [] }, tick = () => { L.f.push(performance.now()); requestAnimationFrame(tick); }; requestAnimationFrame(tick); const b = document.getElementById('o-mission').getBoundingClientRect(); return [b.left + b.width * .92, b.top + b.height / 2]; }); await p.mouse.click(5, 5); await p.waitForTimeout(1500); /* the first click anywhere starts the sound, which is its own half second and not the menu's */
      const t0 = await p.evaluate(() => performance.now()), n = all.length * 2; const marks = []; for (let k = 0; k < n; k++) { const was = await p.evaluate(() => __game.shown); marks.push(await p.evaluate(() => performance.now())); await p.mouse.click(at[0], at[1]); await p.waitForFunction(v => __game.shown > v, was); await p.waitForTimeout(500); }
      r = await p.evaluate(([t0, marks, all]) => { const f = LT.f.filter(t => t > t0); let max = 0, at = 0; for (let i = 1; i < f.length; i++) if (f[i] - f[i - 1] > max) { max = f[i] - f[i - 1]; at = f[i - 1]; } const k = marks.filter(t => t <= at).length - 1; return { max: Math.round(max), to: all[(k + 1) % all.length] + (k < all.length ? '' : ', the second time') }; }, [t0, marks, all]);
    } catch (e) { errs.push(String(e.message).split('\n')[0]); } if (r) seen.push(r.max); await p.close(); }
    say(!errs.length && r && r.max <= FRAME, `menu     every rescue turned to twice: ${r ? `the longest frame ${r.max} ms, turning to ${r.to} (${FRAME} allowed${seen.length > 1 ? '; rounds: ' + seen.join(', ') : ''})` : 'did not get through'}${errs.length ? '; errors: ' + errs.slice(0, 3).join(' | ') : ''}`);
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
