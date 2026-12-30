// The scripted moves the joint-limit tool (handover/tools/joints.js) is run on, and the page they run in. Used by test/joints.js (the lists) and handover/tools/joints-pics.js (the pictures).
// The sea moves are the animation audit's own scenes (handover/tools/anim-audit-scenes.js) with its own helpers (handover/tools/anim-audit.js, the part that runs in the page), so they are the same moves the audit looked at.
// const M = require('./joints-moves.js'); const b = await M.launch(); const r = await M.run(b, 'swim'); r.lines is the list. M.run(b, name, { stop: { key, figure } }) stops at the step that fault is at its worst and leaves the page open in r.page.
const path = require('path'), fs = require('fs'), R0 = path.resolve(__dirname, '..', '..'), SCENES = require('./anim-audit-scenes.js');
const AUDIT = (() => { const t = fs.readFileSync(path.join(__dirname, 'anim-audit.js'), 'utf8'), a = t.indexOf('const PAGE = () => {'), b = t.indexOf('// ---------- the numbers'); if (a < 0 || b < a) throw new Error('joints-moves: the page part of anim-audit.js was not found'); return t.slice(a + 'const PAGE = '.length, t.lastIndexOf('};', b) + 1); })();

// ---------- the moves ----------
// sea: a scene of the audit's (its setup is run as it stands), or a setup of our own. stage: the fire and the two space stations. steps: how long it is watched. Everything in setup and act runs in the page.
const MOVES = {
  'walk-flat': { title: 'Standing and walking on flat ground (the street in the fire)', mission: 'fire', role: 'firefighter', steps: 420,
    setup: () => { go(60); const s = S(), d = s.crew.find((c, i) => St().who && St().who[i]) || s.crew[s.crew.length - 1]; JT.me = d; JT.act = i => { P[0].axes[1] = i >= 90 && i < 300 ? -1 : 0; P[0].axes[0] = i >= 300 && i < 360 ? 1 : 0; }; JT.label = i => i < 90 ? 'standing' : i < 300 ? 'walking' : i < 360 ? 'walking to the side' : 'stopped'; } },
  'deck-run-turn': { title: 'Running and a sharp turn on a deck (the tanker)', scene: 'deck-run', steps: 384 },
  'swim': { title: 'Swimming: treading water, front crawl, a turn, stopping', scene: 'swim', steps: 480 },
  'door-sit': { title: 'Sitting in the helicopter doorway', scene: 'door-sit', steps: 240 },
  'seat-to-skid': { title: 'From the seat on to the step of the skid', scene: 'skid-out', steps: 204 },
  'hull-climb': { title: 'The trawler hull climb, out of the water on to the upturned hull', mission: 'trawler', weather: 'squall', sea: true, steps: 1400,
    setup: () => { const s = S(), b = s.boats[0], d = s.swimmer, SIDE = 1; pin = V3(b.pos.x + 40, 45, b.pos.z + 40); go(90); let Z = 0, far = 0; for (let z = -7; z <= 7; z += .5) { const w = V3(0, 2, z).applyQuaternion(b.q).add(b.pos), n = Math.min(...s.people.map(o => o.f.c.distanceTo(w))); if (n > far) { far = n; Z = z; } }
      const at = V3(SIDE * (3.675 * Math.sqrt(1 - Math.abs(Z / 12.6) ** 3) + .35), 0, Z).applyQuaternion(b.q).add(b.pos); at.y = s.sea.at(at.x, at.z, s.t, {}).h;
      s.as(d, () => { s.letHook(); d.mode = 'free'; d.seat = d.done = null; for (const k of [d.p.hL, d.p.hR]) k.w = 1 / k.m; d.place(at, V3(-SIDE, 0, 0).applyQuaternion(b.q)); }); d.own.grip = 1; { const nI = V3(-SIDE, 0, 0).applyQuaternion(b.q), a = Math.atan2(-nI.x, -nI.z); __x('view.forEach(v => { v.a = ' + a + '; if (v.A !== undefined) v.A = ' + a + '; })'); } go(40); { let n = 0; while (!s.eaves() && n++ < 240) go(1); }
      AA.tracks = [d]; AA.names = ['Rescuer']; let up = 0, began = false; JT.act = i => { if (!d.haul && !(d.g && d.g.keel)) { if (i % 30 === 1) hold(0); if (i % 30 === 3) hold(0, false); } }; JT.done = () => { if (d.haul) began = true; const on = !!(d.g && d.g.keel); up = !d.haul && on ? up + 1 : 0; return began && up > 90; }; JT.label = () => d.haul ? 'climbing ' + (d.haul.ph || '') : d.g && d.g.keel ? 'up on the hull' : 'in the water'; JT.info = () => ({ began, up: up > 90 }); } },
  'boom-lift': { title: 'The boom lift: the ladder truck worked from its seat, slewed, raised and run out', mission: 'fire', role: 'truck', steps: 420,
    setup: () => { go(60); JT.act = i => { P[0].axes[0] = i >= 30 && i < 150 ? .8 : i >= 270 && i < 360 ? -.8 : 0; P[0].axes[1] = i >= 120 && i < 240 ? -.8 : 0; hold(7, i >= 200 && i < 330); }; JT.label = i => i < 30 ? 'sat at the controls' : 'working the ladder'; } },
  'space-float': { title: 'Floating in space (the station: the crew in their suits, and the people aboard)', mission: 'space', role: 'astronaut', steps: 300,
    setup: () => { go(60); JT.free(); go(20); const d = S().crew[0]; d.z.v.set(.25, .05, -.1); JT.label = () => 'floating'; } },
  'space-hand-over-hand': { title: 'Hand over hand in space (the station)', mission: 'space', role: 'astronaut', steps: 600,
    setup: () => { go(60); JT.free(); go(40); JT.act = i => { P[0].axes[1] = -1; const k = Math.floor(i / 45) % 2; hold(6, k === 0); hold(7, k === 1); }; JT.label = i => 'hand over hand, ' + (Math.floor(i / 45) % 2 ? 'right' : 'left') + ' hand'; } },
  'dead-float': { title: 'Floating in space (Dead Air: the other suit, and the people aboard)', mission: 'dead', role: 'astronaut', steps: 300,
    setup: () => { go(60); JT.free(); go(20); const d = S().crew[0]; d.z.v.set(.2, .05, -.1); JT.label = () => 'floating'; } },
  'dead-hand-over-hand': { title: 'Hand over hand in space (Dead Air)', mission: 'dead', role: 'astronaut', steps: 600,
    setup: () => { go(60); JT.free(); go(40); JT.act = i => { P[0].axes[1] = -1; const k = Math.floor(i / 45) % 2; hold(6, k === 0); hold(7, k === 1); }; JT.label = i => 'hand over hand, ' + (Math.floor(i / 45) % 2 ? 'right' : 'left') + ' hand'; } }
};

const launch = async () => require('playwright').chromium.launch({ args: require('./flags.js') });
const VW = 1000, VH = 640;
// A page with the game started in it for this move, the helpers, and the joint tool. root: the game to run (this checkout by default)
async function open(b, name, root) {
  const mv = MOVES[name]; if (!mv) throw new Error('no such move: ' + name + ' (' + Object.keys(MOVES).join(' ') + ')'); const sc = mv.scene ? SCENES[mv.scene] : null, sea = !!(sc || mv.sea), R = path.resolve(root || R0);
  const mission = sc ? sc.M || 'trawler' : mv.mission, weather = sc ? sc.W || 'squall' : mv.weather || 'squall', role = sc ? sc.role || 'swimmer' : mv.role || 'swimmer', seed = sc ? sc.seed || 3 : mv.seed || 3;
  const c = await b.newContext({ viewport: { width: VW, height: VH } }), p = await c.newPage(); p.setDefaultTimeout(600000); const errs = []; p.on('pageerror', e => errs.push(String(e.message).split('\n')[0]));
  await p.addInitScript(([w, m]) => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: m, weather: w, time: 'day' })); let T = 0; performance.now = () => T; globalThis.tickT = ms => { T += ms; }; let q = 77; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647; globalThis.reseed = () => { q = 77; }; /* the same run every time: the game draws its own seed as it starts, so the dice are put back just before */
    const g = i => ({ index: i, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }); globalThis.P = [g(0)]; navigator.getGamepads = () => P; }, [weather, mission]);
  await p.route('**/js/main.js*', r => { const t = fs.readFileSync(R + '/js/main.js', 'utf8'); r.fulfill({ contentType: 'text/javascript', body: t.replace(/requestAnimationFrame\(tick\);\r?\n\}/, 'requestAnimationFrame(tick);globalThis.__x=s=>eval(s);\n}') }); });
  await p.goto(require('url').pathToFileURL(path.join(R, 'index.html')).href); await p.waitForFunction('globalThis.__game'); try { await p.waitForFunction('globalThis.__game && __game.ready', null, { timeout: 6000 }); } catch (e) { } /* everything loaded before the first step, so that the same move is the same run every time */
  await p.evaluate(([seed, role, sea]) => { requestAnimationFrame = () => 0; globalThis.V3 = (x, y, z) => new THREE.Vector3(x, y, z); globalThis.S = () => __game.sim; globalThis.St = () => __game.stage; Dice.seed(seed); Crew.join('pad0', role); reseed(); __game.start(); globalThis.pin = null;
    globalThis.hold = (n, on = true) => { P[0].buttons[n] = { value: on ? 1 : 0, pressed: !!on }; };
    globalThis.go = n => { for (let i = 0; i < n; i++) { tickT(1000 / 60); if (globalThis.pin) { const h = S().heli; h.pos.copy(pin); h.v.set(0, 0, 0); h.w.set(0, 0, 0); S().holdAt.copy(pin); S().alt = pin.y; S().hull = 1; S().fuel = 400; } __game.controls(); if (!sea && globalThis.Orders) Orders.update(); __game.advance(1 / 60); } };
    globalThis.tap = n => { hold(n); go(2); hold(n, false); go(2); };
    globalThis.bare = on => { const keep = new Set(); for (let e = document.getElementById('view') || document.querySelector('canvas'); e; e = e.parentElement) keep.add(e); document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !e.closest('#jt-mark')) e.style.visibility = on ? 'hidden' : ''; }); };
    if (sea) globalThis.look = __x(`(a,b,fov=55)=>{draw(1/60,sim.t);const c=cams[0].c;c.clearViewOffset();c.position.set(...a);c.lookAt(...b);c.fov=fov;c.aspect=View.w/View.h;c.updateProjectionMatrix();c.updateMatrixWorld();sea.u.o.value.set(Math.round((a[0]+b[0])/2),Math.round((a[2]+b[2])/2));R.shadowMap.needsUpdate=true;puffs.u.k.value=View.h*R.getPixelRatio()/(2*Math.tan(fov*Math.PI/360));pass(c,0,0,View.w,View.h);return c}`);
  }, [seed, role, sea]);
  if (sea) await p.evaluate('(' + AUDIT + ')()');
  await p.addScriptTag({ path: path.join(__dirname, 'joints.js') });
  await p.evaluate(([sea, VW, VH]) => {
    const JT = globalThis.JT = { sea, hidden: new Set(), act: null, done: null, label: null, info: null, names: new Map(),
      figs: () => sea ? __x('figs') : (St() && St().figs) || [],
      draw: () => { if (sea) AA.drawNow(); else __game.render(); },
      people: () => (S().dolls || []).filter(d => d && d.p && !d.dog && !d.gone),
      name: d => { let n = JT.names.get(d); if (!n) { const base = (sea && AA.tracks.includes(d) ? AA.names[AA.tracks.indexOf(d)] : null) || d.name || d.role || 'somebody', taken = new Set(JT.names.values()); n = base; for (let k = 2; taken.has(n); k++) n = base + ' (' + k + ')'; JT.names.set(d, n); } return n; },
      // in space: off the seat and loose in the middle of a room, with the way through the station open (as handover/tools/space-grip-pics.js sets it up)
      free: () => { const s = S(), d = s.crew[0]; try { for (const c of s.crew) c.nohat = false; if (s.ship) s.ship.dogs = s.ship.bleed = 1; if (s.st.hatch) { s.st.hatch.tube = 1; s.st.hatch.k = s.st.hatch.to = 1; } for (const h of s.st.hatches || []) h.k = h.to = 1; if (s.st.p) s.st.p.fill(1); for (const h of s.st.holes || []) h.open = false; if (s.st.sort) s.st.sort(); } catch (e) { JT.freeErr = e.message; }
        const q = (s.people || []).find(m => !m.gone && m.z && m.z.room >= 0 && !m.strapped), at = q ? q.z.c.clone().add(V3(.9, .1, .2)) : V3(12, -.1, -.3); s.put(d, at, V3(1, 0, 0)); JT.me = d; },
      // N steps: the move's own hands on the controls, one step of the game, the figures drawn (the head, hands and feet turn in the drawing), every body read and checked
      run: (N, stop) => { const W = JT.W = Joints.watch(); let i = 0, hit = null; if (sea) { AA.on = true; AA.i = 0; } for (; i < N; i++) { if (JT.act) JT.act(i); go(1); JT.draw(); const figs = JT.figs(), seen = JT.people().filter(d => { const f = figs.find(f => f.d === d), on = !!d.own || !f || !f.g || f.g.visible !== false; if (!on) JT.hidden.add(JT.name(d)); return on; }); W.step(seen, i, d => figs.find(f => f.d === d), JT.name); JT.i = i; /* the crew are always read (a player's own body is left out of their own picture and is still a body); anybody else who is not drawn at this step (shut in a cupboard, not yet found) is not read */
          if (stop) { const f = W.now.find(f => W.key(f) === stop.key); if (f && (f.figure >= stop.figure * .97 || i >= stop.step && stop.step !== undefined && f.figure >= stop.figure * .8)) { hit = f; break; } } if (JT.done && JT.done(i)) { i++; break; } }
        const l = W.list(); return { steps: i, hidden: [...JT.hidden], bodies: [...W.bodies], lines: W.lines(), list: l, hit, label: JT.label ? JT.label(JT.i) : '', info: JT.info ? JT.info() : null, freeErr: JT.freeErr || null }; },
      // a picture from a free camera, and where a point in the world lands in it
      cam: null, shot: (eye, at, fov = 38) => { bare(true); if (sea) JT.cam = look(eye, at, fov); else { const c = JT.cam || (JT.cam = new THREE.PerspectiveCamera(fov, VW / VH, .05, 600)); c.layers.enable(1); c.fov = fov; c.position.set(...eye); c.lookAt(...at); c.updateProjectionMatrix(); c.updateMatrixWorld(); __game.render(); St().shot(c, 0, 0, VW, VH, null); } },
      // where to look from: the first places round the body from which nothing stands between the eye and the joint (the body's own parts and the water left out), two of them well apart
      views: (at, d) => { const F = d.f, J = new THREE.Vector3(...at), rel = J.clone().sub(F.c), side = Math.sign(rel.dot(F.right)) || 1, back = rel.dot(F.fwd) < -.12 ? -1 : 1, aim = F.c.clone().lerp(J, .5), fig = JT.figs().find(f => f.d === d), scene = sea ? __x('scene') : St().scene, ray = new THREE.Raycaster(); ray.camera = JT.cam || new THREE.PerspectiveCamera();
        if (fig && fig.g) fig.g.visible = true; /* a player's own body is left out of their own picture: here it is wanted */ const own = o => { for (let e = o; e; e = e.parent) if (fig && e === fig.g) return true; return false; }, shown = o => { for (let e = o; e; e = e.parent) if (e.visible === false) return false; return true; }, solid = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return o.isMesh && m && !m.transparent && m.depthWrite !== false; };
        const clear = eye => { const dir = J.clone().sub(eye), far = dir.length(); ray.set(eye, dir.normalize()); ray.far = far - .12; let hits = []; try { hits = ray.intersectObjects(scene.children, true); } catch (e) { return true; } return !hits.some(h => h.distance > .05 && solid(h.object) && shown(h.object) && !own(h.object)); };
        const out = [], dirs = []; for (const dist of sea ? [3.1, 2.2, 1.5] : [1.9, 1.4, 1.0, .75]) for (const [r, f, u, name] of [[side, .15 * back, .08, side < 0 ? 'from the left' : 'from the right'], [.2 * side, back, .1, back < 0 ? 'from behind' : 'from in front'], [side * .7, back * .7, .25, 'from the ' + (back < 0 ? 'back' : 'front') + ' ' + (side < 0 ? 'left' : 'right')], [side * .7, -back * .7, .25, 'from the ' + (back < 0 ? 'front' : 'back') + ' ' + (side < 0 ? 'left' : 'right')], [.2 * side, -back, .1, back < 0 ? 'from in front' : 'from behind'], [-side, .15 * back, .08, side < 0 ? 'from the right' : 'from the left'], [side * .5, back * .5, .8, 'from above'], [side * .5, back * .5, -.7, 'from below']]) {
            if (out.length >= 2) break; const v = new THREE.Vector3().addScaledVector(F.right, r).addScaledVector(F.fwd, f).addScaledVector(F.up, u).normalize(); if (dirs.some(q => q.dot(v) > .55)) continue; const eye = aim.clone().addScaledVector(v, dist); if (clear(eye)) { dirs.push(v); out.push({ eye: eye.toArray(), aim: aim.toArray(), name, fov: sea ? 36 : 58 }); } }
        if (!out.length) out.push({ eye: aim.clone().addScaledVector(F.right, side * 1.5).addScaledVector(F.up, .2).toArray(), aim: aim.toArray(), name: 'from the ' + (side < 0 ? 'left' : 'right') + ' (nothing clear was found: something may stand in the way)', fov: 50 }); return out; },
      at: p => { const v = new THREE.Vector3(...p).project(JT.cam), cv = document.querySelector('canvas').getBoundingClientRect(); return [cv.left + (v.x + 1) / 2 * cv.width, cv.top + (1 - v.y) / 2 * cv.height, v.z]; },
      mark: (p, text) => { let m = document.getElementById('jt-mark'); if (!m) { m = document.createElement('div'); m.id = 'jt-mark'; m.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:99999;font:bold 15px sans-serif'; document.body.appendChild(m); } const [x, y] = JT.at(p);
        m.innerHTML = `<div style="position:absolute;left:${x - 26}px;top:${y - 26}px;width:46px;height:46px;border:3px solid #ff2bd6;border-radius:50%;box-shadow:0 0 0 2px #000,inset 0 0 0 2px #000"></div><div style="position:absolute;left:${x - 3}px;top:${y - 3}px;width:6px;height:6px;background:#ff2bd6;border-radius:50%;outline:1px solid #000"></div><div style="position:absolute;left:8px;top:8px;right:8px;color:#fff;background:rgba(0,0,0,.72);padding:6px 9px;border-left:5px solid #ff2bd6">${text}</div>`; return [x, y]; } };
  }, [sea, VW, VH]);
  const setup = sc ? sc.setup : mv.setup; const info = await p.evaluate('(' + setup.toString() + ')()');
  return { p, c, errs, mv, sc, sea, info };
}
// Runs a move to its end (or to opt.stop) and gives the list. With opt.keep the page stays open in r.page
async function run(b, name, opt = {}) {
  const o = await open(b, name, opt.root), r = await o.p.evaluate(([N, stop]) => JT.run(N, stop), [opt.steps || o.mv.steps, opt.stop || null]);
  r.name = name; r.title = o.mv.title; r.errs = o.errs; r.setup = o.info; if (opt.keep) { r.page = o.p; r.context = o.c; } else await o.c.close(); return r;
}
module.exports = { MOVES, launch, open, run, VW, VH, ROOT: R0 };
