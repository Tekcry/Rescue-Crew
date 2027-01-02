// Tool kit: the ONE way to start the game for a tool. A headless browser (Playwright, as every existing tool uses), the game of any worktree loaded from file://,
// a mission, a weather, a seed and a crew shape, time stopped and stepped by hand so that the same call is the same run every time.
//
//   const Boot = require('<rc-kit>/handover/tools/kit/boot.js');
//   const b = await Boot.launch();                                  one browser for the whole run
//   const g = await Boot.open(b, { root: '.', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'] });
//   await g.page.evaluate(() => { go(120); return S().swimmer.mode; });        g.page is the Playwright page, the game started in it
//   await g.close(); await b.close();
//
// In the page afterwards: S() the sim, St() the stage (fire and space; null at sea), go(n) n steps of 1/60 s, hold(button, on, pad), tap(button, pad), stick(x, y, pad), pin (a Vector3 the helicopter is held at, or null),
// V3(x, y, z), bare(on) hides everything but the picture, __x(code) evaluates inside the game's own scope (js/main.js), P the pads. At sea the animation audit's own page helpers too (AA, pickup, putFree, onDeck, aimStick),
// taken from the anim-audit.js of the worktree being run. Clipping and Joints are loaded from that worktree's handover/tools as well, so a branch with a newer measuring tool is measured with its own.
const path = require('path'), fs = require('fs'), url = require('url');
const KIT = __dirname, KITROOT = path.resolve(KIT, '..', '..', '..'), VW = 1000, VH = 640;
const fwd = p => p.replace(/\\/g, '/');

// Playwright is installed in one worktree only (rc-climb). NODE_PATH still works; without it that copy is used. RC_PLAYWRIGHT names another node_modules folder.
function playwright() {
  try { return require('playwright'); } catch (e) { /* not on NODE_PATH */ }
  const dirs = [process.env.RC_PLAYWRIGHT, path.resolve(KITROOT, '..', 'rc-climb', 'node_modules'), 'C:/Users/Micha/RescueCrew/rc-climb/node_modules'].filter(Boolean);
  for (const d of dirs) { try { return require(path.join(d, 'playwright')); } catch (e) { /* next */ } }
  throw new Error('kit: playwright not found. Set NODE_PATH or RC_PLAYWRIGHT to a node_modules folder that has it (rc-climb/node_modules).');
}

// The measuring tools of the game being run: its own copies where it has them, the kit's own checkout's otherwise (said in notes)
function tools(root) {
  const R = path.resolve(root || '.'), notes = [], pick = name => { const own = path.join(R, 'handover', 'tools', name), mine = path.join(KITROOT, 'handover', 'tools', name); if (fs.existsSync(own)) return own; if (fs.existsSync(mine)) { notes.push(name + ' is not in ' + fwd(R) + ': the kit checkout\'s copy was used'); return mine; } return null; };
  const t = { root: R, clipping: pick('clipping.js'), clippingSolid: fs.existsSync(path.join(R, 'handover', 'tools', 'clipping-solid.js')) ? path.join(R, 'handover', 'tools', 'clipping-solid.js') : null, joints: pick('joints.js'), audit: pick('anim-audit.js'), flags: pick('flags.js'), notes };
  return t;
}
// The part of anim-audit.js that runs in the page (the same cut handover/tools/joints-moves.js makes), and its node-side measure(): both as text from the worktree's own file
function auditParts(file) {
  if (!file) return { page: null, measure: null };
  const t = fs.readFileSync(file, 'utf8'), a = t.indexOf('const PAGE = () => {'), b = t.indexOf('// ---------- the numbers'), c = t.indexOf('\n(async () => {');
  const page = a < 0 || b < a ? null : t.slice(a + 'const PAGE = '.length, t.lastIndexOf('};', b) + 1);
  let measure = null; if (b > 0 && c > b) { try { const m = /const J = \[[^\]]*\], JN = \{[^}]*\};/.exec(t); measure = new Function((m ? m[0] : '') + '\n' + t.slice(b, c) + '\nreturn measure;')(); } catch (e) { measure = null; } }
  return { page, measure };
}

async function launch(opt = {}) {
  const flags = require((opt.root && tools(opt.root).flags) || path.join(KITROOT, 'handover', 'tools', 'flags.js'));
  return playwright().chromium.launch({ args: flags });
}

// o: { root, mission, weather, seed, crew: [role, ...] (one pad each; the first is pad 0), time, viewport: [w, h], before: function run in the page before the game starts }
// Gives { page, context, errors, tools, sea, root, close() }.
async function open(b, o = {}) {
  const T = tools(o.root), R = T.root, mission = o.mission || 'trawler', weather = o.weather || 'squall', seed = o.seed || 3, crew = o.crew && o.crew.length ? o.crew : ['swimmer'], [W, H] = o.viewport || [VW, VH];
  if (!fs.existsSync(path.join(R, 'index.html'))) throw new Error('kit: no game at ' + fwd(R) + ' (index.html not found)');
  const c = await b.newContext({ viewport: { width: W, height: H } }), p = await c.newPage(), errors = []; p.setDefaultTimeout(600000);
  p.on('pageerror', e => errors.push('ERR ' + String(e.message).split('\n')[0])); p.on('console', m => { if (m.type() === 'error') errors.push('CON ' + m.text().slice(0, 300)); });
  await p.addInitScript(([w, m, time, pads]) => {
    localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: m, weather: w, time: time }));
    let T = 0; performance.now = () => T; globalThis.tickT = ms => { T += ms; };
    // The frames are the kit's too. Left to the browser, the title screen plays for as many frames as this computer gets through while the page loads, and one more real frame, of whatever length, lands after the rescue has started:
    // the sim then stands one to five steps further on, and everything drawn that swings or is eased (the strop on its hook, a limp limb) is at another point of its swing, so one tree measured differently from run to run (hull-strop, one run in four)
    const Q = []; globalThis.requestAnimationFrame = f => Q.push(f); globalThis.frame = now => { for (const f of Q.splice(0)) f(now); };
    let q = 77; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; globalThis.reseed = () => { q = 77; }; // the game draws its own seed as it starts: the dice are put back just before, so the same call is the same run
    const g = i => ({ index: i, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) });
    globalThis.P = Array.from({ length: pads }, (_, i) => g(i)); navigator.getGamepads = () => P;
  }, [weather, mission, o.time || 'day', crew.length]);
  await p.route('**/js/main.js*', r => { const t = fs.readFileSync(path.join(R, 'js', 'main.js'), 'utf8'), out = t.replace(/requestAnimationFrame\(tick\);\r?\n\}/g, 'requestAnimationFrame(tick);globalThis.__x=s=>eval(s);\n}'); r.fulfill({ contentType: 'text/javascript', body: out }); });
  await p.goto(url.pathToFileURL(path.join(R, 'index.html')).href + (o.query || '')); await p.waitForFunction('globalThis.__game');
  await p.evaluate(() => { for (let i = 1; i <= 5; i++) frame(i * 1000 / 60); }); // the title screen, five frames of it, always the same five
  if (o.before) await p.evaluate('(' + o.before.toString() + ')()'); // a scene's own switch thrown before the game starts (a mission option that is read at the start)
  const sea = await p.evaluate(([seed, crew, W, H]) => {
    globalThis.V3 = (x, y, z) => new THREE.Vector3(x, y, z); globalThis.S = () => __game.sim; globalThis.St = () => __game.stage;
    Dice.seed(seed); crew.forEach((r, i) => Crew.join('pad' + i, r)); reseed(); __game.start(); requestAnimationFrame = () => 0; frame(6 * 1000 / 60); globalThis.pin = null;
    const sea = !__game.stage;
    globalThis.hold = (n, on = true, pad = 0) => { P[pad].buttons[n] = { value: on ? 1 : 0, pressed: !!on }; };
    globalThis.stick = (x, y, pad = 0) => { P[pad].axes[0] = x; P[pad].axes[1] = y; };
    globalThis.go = n => { for (let i = 0; i < n; i++) { tickT(1000 / 60); if (globalThis.pin) { const s = S(), h = s.heli; h.pos.copy(pin); h.v.set(0, 0, 0); h.w.set(0, 0, 0); s.holdAt.copy(pin); s.alt = pin.y; s.hull = 1; s.fuel = 400; } __game.controls(); if (!sea && globalThis.Orders) Orders.update(); __game.advance(1 / 60); } };
    globalThis.tap = (n, pad = 0) => { hold(n, true, pad); go(2); hold(n, false, pad); go(2); };
    globalThis.bare = on => { const keep = new Set(); for (let e = document.getElementById('view') || document.querySelector('canvas'); e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !e.closest('#kit-mark')) e.style.visibility = on ? 'hidden' : ''; }); };
    if (sea && globalThis.__x) globalThis.look = __x(`(a,b,fov=55)=>{draw(1/60,sim.t);const c=cams[0].c;c.clearViewOffset();c.position.set(...a);c.lookAt(...b);c.fov=fov;c.aspect=View.w/View.h;c.updateProjectionMatrix();c.updateMatrixWorld();sea.u.o.value.set(Math.round((a[0]+b[0])/2),Math.round((a[2]+b[2])/2));R.shadowMap.needsUpdate=true;puffs.u.k.value=View.h*R.getPixelRatio()/(2*Math.tan(fov*Math.PI/360));pass(c,0,0,View.w,View.h);return c}`);
    else { let cam = null; globalThis.look = (a, b, fov = 55) => { const c = cam || (cam = new THREE.PerspectiveCamera(fov, W / H, .05, 600)); c.layers.enable(1); c.fov = fov; c.position.set(...a); c.lookAt(...b); c.updateProjectionMatrix(); c.updateMatrixWorld(); __game.render(); if (globalThis.Kit && Kit.unhide) Kit.unhide(); St().shot(c, 0, 0, W, H, null); return c; }; }
    return sea;
  }, [seed, crew, W, H]);
  const hasX = await p.evaluate(() => typeof globalThis.__x === 'function'); if (!hasX) T.notes.push('js/main.js did not take the __x hook (its last lines have changed): tools that look inside the game\'s own scope will fail');
  const A = auditParts(T.audit);
  if (T.clipping) await p.addScriptTag({ path: T.clipping }); if (T.clippingSolid) await p.addScriptTag({ path: T.clippingSolid }); if (T.joints) await p.addScriptTag({ path: T.joints });
  if (sea && A.page) await p.evaluate('(' + A.page + ')()'); else if (sea) T.notes.push('the page part of anim-audit.js was not found: no AA helpers');
  await p.addScriptTag({ path: path.join(KIT, 'page.js') }); await p.evaluate(([sea, W, H]) => Kit.init(sea, W, H), [sea, W, H]);
  return { page: p, context: c, errors, tools: T, measure: A.measure, sea, root: R, mission, weather, seed, crew, close: () => c.close() };
}

// Plays to a named moment: o.setup is a function (or its text) run in the page once the game has started; what it returns comes back
async function reach(g, setup, arg) { return g.page.evaluate('(' + setup.toString() + ')(' + JSON.stringify(arg === undefined ? null : arg) + ')'); }

module.exports = { launch, open, reach, tools, auditParts, playwright, VW, VH, KIT, KITROOT, fwd };
