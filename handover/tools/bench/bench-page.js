// Workbench: one person, pose, outfit and prop on a stage, turned, stepped and measured. TOOLS ONLY: this file and bench.html are loaded by nothing in the game.
// It carries nothing about the body. It reads the game's own index.html (three folders up), loads what that lists, and starts the game with the tool kit's own page code,
// taken as text from handover/tools/kit/boot.js: the start-up script, the __x hook on js/main.js and the helpers S() St() go() hold() look(). Then the worktree's own clipping.js, joints.js,
// the page part of anim-audit.js and kit/page.js. If boot.js changes shape the page says so and stops: it never falls back to a copy of its own.
//   STAND  one person alone on the bench's own canvas: any row of Art.LOOK, any pose method the Doll has, a prop from Art.junk. Measured with Clipping.check and Joints.
//   MOVE   a kit scene (handover/tools/kit/scenes/<name>.js, bench.html?move=<name>; the game's own direct links own ?scene= and ?mission=) set up in the real game and stepped with Kit.run: the same measure as check.js.
// For tools (bench.js shot, or the console): Bench.ready, Bench.error, Bench.stand({ look, pose, own, gear, dry, hurt, nohat, scale, prop }), Bench.step(n), Bench.view('front'), Bench.measure(), Bench.info.
(function () {
'use strict';
const RAF = window.requestAnimationFrame.bind(window), NOW = performance.now.bind(performance), Q = new URLSearchParams(location.search), TOOLS = 'handover/tools/', PW = 300;
const $ = id => document.getElementById(id), el = (tag, at, kids) => { const e = document.createElement(tag); for (const k in at || {}) if (k === 'text') e.textContent = at[k]; else if (k === 'html') e.innerHTML = at[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), at[k]); else e.setAttribute(k, at[k]); for (const c of kids || []) e.append(c); return e; };
const Bench = globalThis.Bench = { ready: false, error: null, mode: null, info: {}, notes: [] };
const wait = t => { const w = $('b-wait'); if (w) w.textContent = 'Workbench: ' + t; }, fail = m => { Bench.error = m; const w = $('b-wait'); if (w) { w.style.display = 'flex'; w.textContent = 'Workbench stopped.\n\n' + m; } throw new Error(m); };
const get = async (u, soft) => { let r; try { r = await fetch(u, { cache: 'no-store' }); } catch (e) { if (soft) return null; fail(location.protocol === 'file:' ? 'This page cannot read the game\'s files when it is opened as a file.\nServe it:  node handover/tools/bench/bench.js serve   and open the address it prints.' : 'Could not read ' + u + ': ' + e.message); } if (!r.ok) { if (soft) return null; fail('Could not read ' + u + ' (' + r.status + ').'); } return r.text(); };
const script = (src, text) => new Promise((ok, no) => { const s = document.createElement('script'); if (text !== undefined) { s.textContent = text + '\n//# sourceURL=' + src; document.body.append(s); ok(); } else { s.src = src; s.onload = ok; s.onerror = () => no(new Error('could not load ' + src)); document.body.append(s); } });
const run = code => (0, eval)(code); // in the page's own scope, as the kit's evaluate() does

// ---------- a kit scene file, read as the node tools read it ----------
function sceneFile(name) {
  const load = path => { const x = new XMLHttpRequest(); x.open('GET', TOOLS + 'kit/scenes/' + path + (/\.js$/.test(path) ? '' : '.js'), false); x.send(); if (x.status !== 200) throw new Error('no scene file ' + path + ' (' + x.status + ')'); const m = { exports: {} }; new Function('module', 'exports', 'require', x.responseText)(m, m.exports, p => load(p.replace(/^\.\//, ''))); return m.exports; };
  return load(name);
}

// ---------- start the game the kit's way ----------
async function boot() {
  wait('reading the tool kit\'s boot');
  const B = await get(TOOLS + 'kit/boot.js'), cut = (re, what) => { const m = re.exec(B); if (!m) fail('handover/tools/kit/boot.js has changed shape: its ' + what + ' was not found. The workbench starts the game with the kit\'s own code and will not guess. Fix the three patterns at the top of boot() in bench-page.js.'); return m; };
  const init = cut(/addInitScript\(([\s\S]*?\})\s*,\s*\[weather,/, 'start-up script')[1], hook = cut(/t\.replace\((\/.+?\/),\s*'([^']*)'\)/, '__x hook on js/main.js'), start = cut(/const sea = await p\.evaluate\(([\s\S]*?\})\s*,\s*\[seed, crew, W, H\]\);/, 'in-page helpers')[1];
  const info = JSON.parse(await get(TOOLS + 'bench/info.json', true) || '{}'); Object.assign(Bench.info, info);
  let sc = null; const name = Q.get('move'); if (name) { try { sc = sceneFile(name); } catch (e) { fail('Scene "' + name + '": ' + e.message); } }
  const o = Bench.o = { mission: Q.get('b-mission') || (sc && sc.mission) || 'trawler', weather: Q.get('b-weather') || (sc && sc.weather) || 'squall', seed: +(Q.get('b-seed') || (sc && sc.seed) || 3), crew: Q.get('b-crew') ? Q.get('b-crew').split(',') : (sc && sc.crew) || ['swimmer'], time: Q.get('b-time') || 'day' };
  // the game keeps its options in the browser; the kit's start-up writes its own over them. On the real site that is the player's own settings: put back as soon as the game has started, and again on leaving
  const KEY = 'rescue-crew.opt', kept = localStorage.getItem(KEY), back = () => { try { if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); } catch (e) { /* nothing to put back into */ } }; addEventListener('pagehide', back);
  run('(' + init + ')')([o.weather, o.mission, o.time, o.crew.length]);
  wait('reading the game (' + (info.branch || 'this folder') + ')');
  const doc = new DOMParser().parseFromString(await get('index.html'), 'text/html'), mine = [...document.body.children];
  for (const l of doc.head.querySelectorAll('link[rel=stylesheet]')) document.head.append(document.importNode(l, true));
  for (const a of doc.body.attributes) document.body.setAttribute(a.name, a.value);
  const list = [...doc.body.querySelectorAll('script')].map(s => s.getAttribute('src')).filter(Boolean); for (const s of doc.body.querySelectorAll('script')) s.remove();
  for (const n of [...doc.body.childNodes]) document.body.insertBefore(document.importNode(n, true), mine[0]);
  Bench.info.version = (/v=([\d.]+)/.exec(list[0] || '') || [])[1] || '';
  let n = 0; for (const src of list) { wait('loading the game ' + (++n) + ' of ' + list.length); if (/(^|\/)js\/main\.js/.test(src)) { const t = await get(src), out = t.replace(run(hook[1]), hook[2].replace(/\\n/g, '\n')); if (out === t) Bench.notes.push('js/main.js did not take the kit\'s __x hook (its last lines have changed): at sea the move mode cannot look inside the game'); await script(src, out); } else await script(src); }
  wait('starting ' + o.mission + ', ' + o.weather);
  // the kit waits for the game to say it is ready, 6 s at most. The __x hook is made by the game's first drawn frame, and a browser draws no frame in a tab that is not shown: waited for, and said plainly if it never comes
  for (let t = NOW(); ;) { const e = NOW() - t, g = globalThis.__game, x = typeof globalThis.__x === 'function'; if (g && x && (g.ready || e > 6000)) break; if (g && e > 25000) { if (document.hidden) fail('This tab is not being shown, so the browser has not let the game draw its first frame. Bring the tab to the front and reload.'); break; } if (e > 60000) fail('The game did not start (no __game after 60 s).'); await new Promise(r => setTimeout(r, 50)); }
  const W = innerWidth, H = innerHeight, sea = run('(' + start + ')')([o.seed, o.crew, W, H]); back();
  for (const f of ['clipping.js', 'clipping-solid.js', 'joints.js']) { const t = await get(TOOLS + f, true); if (t !== null && !/^\s*</.test(t)) await script(TOOLS + f, t); else if (f !== 'clipping-solid.js') Bench.notes.push(f + ' is not in this worktree: not measured'); }
  if (sea) { const t = await get(TOOLS + 'anim-audit.js', true), a = t ? t.indexOf('const PAGE = () => {') : -1, b = t ? t.indexOf('// ---------- the numbers') : -1; if (a >= 0 && b > a) run('(' + t.slice(a + 'const PAGE = '.length, t.lastIndexOf('};', b) + 1) + ')()'); else Bench.notes.push('the page part of anim-audit.js was not found: no AA helpers, clipping at sea NOT measured in move mode'); }
  await script(TOOLS + 'kit/page.js'); Kit.init(sea, W, H); Bench.sea = sea; Bench.scene = sc;
  if (sc) { wait('setting up the scene "' + sc.name + '" (this plays the game to the moment; it can take a while)'); await new Promise(r => setTimeout(r, 30));
    Bench.setup = run('(' + sc.setup.toString() + ')')(null); Kit.specs = sc.views && typeof sc.views === 'object' ? Object.fromEntries(Object.entries(sc.views).filter(([, v]) => typeof v !== 'function')) : null; for (const [k, v] of Object.entries(sc.views || {})) if (typeof v === 'function') { Kit.views = Kit.views || {}; Kit.views[k] = v; }
    Kit.begin(sc.clip || {}, !!sc.everybody); }
}

// ---------- the panel ----------
const ui = {};
function panel() {
  const p = el('div', { id: 'kit-mark' }), b = (text, fn, id) => el('button', { text, onclick: fn, ...(id ? { id } : {}) }), sel = (id, fn) => el('select', { id, onchange: fn }), chk = (id, text, fn) => el('label', { class: 'chk' }, [el('input', { type: 'checkbox', id, onchange: fn }), text]);
  const I = Bench.info, sc = Bench.scene;
  p.append(b('<<', () => { p.classList.toggle('shut'); dock(); draw(); }, 'b-fold'), el('h1', { text: 'Workbench' }),
    el('small', { text: [I.branch ? I.branch + ' ' + (I.commit || '') + (I.dirty ? ' +changes' : '') : '', Bench.info.version ? 'game v' + Bench.info.version : '', I.root || ''].filter(Boolean).join(' - ') || 'branch not known (not served by bench.js)' }),
    el('h2', { text: 'What' }), ui.scene = sel('b-scene', () => { const v = ui.scene.value, q = new URLSearchParams(); if (v) q.set('move', v); location.search = q.toString(); }));
  ui.scene.append(el('option', { value: '', text: 'STAND: one person on the stage' }));
  if (!sc) {
    p.append(el('label', { text: 'Person (outfit)' }), ui.look = sel('b-look', remake), el('div', { class: 'row' }, [chk('b-own', 'player', remake), chk('b-gear', 'swimmer gear', remake), chk('b-dry', 'dry', remake), chk('b-hurt', 'hurt', remake), chk('b-nohat', 'helmet off', remake), chk('b-axe', 'axe', remake), chk('b-balls', 'show solid balls', () => { pic(); draw(); })]),
      el('label', { text: 'Size' }), ui.scale = el('input', { type: 'range', id: 'b-scale', min: '.6', max: '1.5', step: '.05', value: '1.2', oninput: remake }),
      el('label', { text: 'Pose' }), ui.pose = sel('b-pose', () => { S1.pose = ui.pose.value; settle(); }), ui.poseNote = el('small', { class: 'dim' }),
      el('label', { text: 'Prop' }), ui.prop = sel('b-prop', prop), el('div', { class: 'row' }, [b('nearer', () => nudge(0, 0, -.1)), b('further', () => nudge(0, 0, .1)), b('left', () => nudge(-.1, 0, 0)), b('right', () => nudge(.1, 0, 0)), b('up', () => nudge(0, .1, 0)), b('down', () => nudge(0, -.1, 0))]), ui.propAt = el('small', { class: 'dim' }));
  }
  p.append(el('h2', { text: 'Step' }), el('div', { class: 'row' }, [b('+1', () => Bench.step(1)), b('+10', () => Bench.step(10)), b('+60', () => Bench.step(60)), ui.play = b('play', () => { Bench.playing = !Bench.playing; ui.play.classList.toggle('on', Bench.playing); }), sc ? b('again', () => location.reload()) : b('settle', settle)]), ui.at = el('pre'),
    el('h2', { text: 'Turn' }), el('div', { class: 'row' }, [...['front', 'side', 'back', 'other', 'top'].map(v => b(v, () => Bench.view(v))), b('-', () => zoom(1.2)), b('+', () => zoom(1 / 1.2))]), el('small', { class: 'dim', text: 'Drag the picture to turn it. Wheel or pinch, or - and +, for distance.' }),
    el('h2', { text: 'Measured now' }), ui.out = el('pre'), el('h2', { text: sc ? 'Worst so far in this run' : 'Notes' }), ui.sum = el('pre'), el('small', { class: 'dim', html: 'Lists are not the judgement. Technique, contact, weight and limbs are judged by a person from the picture (feedback/ACCEPTANCE-GATE.md). Not measured here: planted-limb slide (check.js does), straps and gear a scene does not name.' }));
  document.body.append(p, el('canvas', { id: 'b-stage' }), el('div', { id: 'b-drag' }));
  get(TOOLS + 'bench/scenes.json', true).then(t => { let l = []; try { l = JSON.parse(t || '[]'); } catch (e) { /* no list */ } for (const s of l) ui.scene.append(el('option', { value: s.name, text: 'MOVE: ' + s.name + ' - ' + s.title + ' (' + s.mission + ')' })); if (sc && !l.some(s => s.name === sc.name)) ui.scene.append(el('option', { value: sc.name, text: 'MOVE: ' + sc.name })); ui.scene.value = sc ? sc.name : ''; });
  // turning: one finger or the mouse turns, two fingers or the wheel change the distance
  const d = $('b-drag'), pts = new Map(); let gap = 0;
  d.addEventListener('pointerdown', e => { d.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; });
  d.addEventListener('pointermove', e => { const was = pts.get(e.pointerId); if (!was) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) { cam.yaw -= (e.clientX - was[0]) * .008; cam.pitch = Math.max(-1.45, Math.min(1.45, cam.pitch + (e.clientY - was[1]) * .008)); } else { const [a, c] = [...pts.values()], g = Math.hypot(a[0] - c[0], a[1] - c[1]); if (gap) cam.dist = Math.max(.6, Math.min(40, cam.dist * gap / g)); gap = g; } cam.named = null; draw(); });
  for (const k of ['pointerup', 'pointercancel']) d.addEventListener(k, e => { pts.delete(e.pointerId); gap = 0; });
  d.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
}
// where the panel is: down the left when the window is wider than tall, along the bottom when it is held upright. Read again at every picture, so turning a phone round needs nothing
function dock() { const p = $('kit-mark'), d = $('b-drag'); if (!p || !d) return [0, 0]; const port = innerWidth < innerHeight && innerWidth < 820, shut = p.classList.contains('shut'); document.body.classList.toggle('b-port', port); document.body.classList.toggle('b-shut', shut); $('b-fold').textContent = shut ? '>>' : '<<'; const r = p.getBoundingClientRect(); d.style.left = port ? '0' : r.width + 'px'; return port ? [0, r.height] : [r.width, 0]; }
const cam = { yaw: Math.PI, pitch: .12, dist: 4.6, fov: 36, named: 'front' };
function zoom(k) { cam.dist = Math.max(.6, Math.min(40, cam.dist * k)); cam.named = null; draw(); }
// where the camera is for the body it turns about: f is the body's own frame (c, fwd), so "front" is from in front of the person whichever way they face
function eyeOf(f) { const T = THREE, fw = new T.Vector3(f.fwd.x, 0, f.fwd.z); if (fw.lengthSq() < .01) fw.set(0, 0, -1); fw.normalize(); const base = Math.atan2(fw.x, fw.z), a = base + cam.yaw + Math.PI, cp = Math.cos(cam.pitch); /* yaw pi = from the front */
  const [pw, ph] = dock(), D = cam.dist * Math.max(innerHeight / Math.max(80, innerHeight - ph), .8 * innerHeight / Math.max(80, innerWidth - pw), 1) /* further back when the part of the window the panel leaves is short or narrow, so a whole person still fits */, at = new T.Vector3().copy(f.c), eye = new T.Vector3(at.x + Math.sin(a) * cp * D, at.y + Math.sin(cam.pitch) * D, at.z + Math.cos(a) * cp * D);
  // the panel covers the left (or, held upright, the bottom) of the picture: camera and aim are moved together so that the body sits in the middle of what is left
  aside(eye, at, cam.fov, pw, ph);
  return [eye, at]; }
function aside(eye, at, fov, pw, ph) { const T = THREE, dir = new T.Vector3().subVectors(at, eye), D = dir.length(); dir.normalize(); const right = new T.Vector3().crossVectors(dir, new T.Vector3(0, 1, 0)); if (right.lengthSq() < 1e-6) right.set(1, 0, 0); right.normalize(); const up = new T.Vector3().crossVectors(right, dir), m = 2 * D * Math.tan(fov * Math.PI / 360) / innerHeight /* metres to a pixel at the body */; eye.addScaledVector(right, -pw / 2 * m).addScaledVector(up, -ph / 2 * m); at.addScaledVector(right, -pw / 2 * m).addScaledVector(up, -ph / 2 * m); }
const VIEW = { front: [Math.PI, .06], side: [Math.PI / 2, .06], back: [0, .06], other: [Math.PI * .75, .5], top: [Math.PI, 1.45] };
Bench.view = v => { if (typeof v === 'string') { const a = VIEW[v]; if (!a) return; cam.yaw = a[0]; cam.pitch = a[1]; cam.named = v; } else Object.assign(cam, v, { named: null }); draw(); return { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }; };

// ---------- STAND: one person on the bench's own stage ----------
const UPY = 20, S1 = { d: null, f: null, pose: '', t: 0, i: 0, prop: null, propAt: [0, 0, .8], floor: 0, err: null };
const ARG = { hang: .9, swing: { x: 0, y: 0 }, trot: { k: .5 }, pilot: { x: 0, y: 0, up: 0, yaw: 0 }, crew: 0, stand: { hold: [] }, run: { hold: [] }, float: { hold: [] }, perch: { wait: 'sit', call: false }, jam: { wave: false }, ready: 0, entry: 1, swan: 1,
  // poses done against something else get a stand-in for it, in the body's own metres (right, up, forward from the hips): a hook in the lap, a wire and a sill and a step, a pipe, somebody 0.4 m in front
  sill: L => L(0, .3, .35), skid: L => ({ k: L(-.3, .75, .4), sill: L(.3, .35, .45), feet: [L(-.15, -.78, .1), L(.15, -.78, .1)] }), climb: L => L(0, 0, .3),
  hug: (L, d) => ({ f: { c: L(0, .3, .4), up: d.f.up.clone(), fwd: d.f.fwd.clone(), right: d.f.right.clone() } }), carry: (L, d) => ({ f: { c: L(0, .3, .4), up: d.f.up.clone(), fwd: d.f.fwd.clone(), right: d.f.right.clone() } }) };
const STANDIN = { sill: 'a hook in the lap', skid: 'a wire, a sill and a step where the helicopter would have them', climb: 'a pipe 0.3 m in front', hug: 'somebody 0.4 m in front', carry: 'somebody 0.4 m in front' }; // what the game hands each pose when nothing special is going on (js/storm/sim.js, the callers of pose())
// what can stand beside the person: each made by the game's own builder, whatever this worktree's builder makes. A builder that is missing or throws is said, not hidden
const PROPS = { crate: ['crate (sea junk)', () => Art.junk('crate', 0)], barrel: ['barrel (sea junk)', () => Art.junk('barrel', 0)], ring: ['life ring (sea junk)', () => Art.junk('ring', 0)], raft: ['life raft', () => Art.raft()], basket: ['rescue basket', () => Art.basket()], helicopter: ['helicopter', () => Art.helicopter()], hull: ['upturned trawler hull', () => Art.wreck()], hook: ['winch hook (a copy of the one in the game)', () => shownCopy('hookM')], strop: ['strop loop on the hook (a copy)', () => shownCopy('loopM')], car: ['car (scenery)', () => Scenery.car('sedan', 0xd8563a)], van: ['van (scenery)', () => Scenery.car('van', 0xf4f6f4)], tree: ['tree (scenery)', () => Scenery.tree()] };
// gear the game makes once inside js/main.js and keeps there: a copy of it, shown, for the stage
const shownCopy = name => { if (typeof globalThis.__x !== 'function') throw new Error('the game\'s own scope cannot be reached (no __x hook)'); const o = __x(name).clone(true); o.traverse(m => { m.visible = true; }); o.position.set(0, 0, 0); o.quaternion.identity(); return o; };
const made = r => r && r.isObject3D ? r : r && r.g && r.g.isObject3D ? r.g : null;
function stage() {
  const T = THREE, cv = $('b-stage'); cv.style.display = 'block'; const R = S1.R = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.setClearColor(0x8d99a6);
  const sc = S1.scene = new T.Scene(), sun = S1.sun = new T.DirectionalLight(0xffffff, 1.15); sc.add(new T.HemisphereLight(0xffffff, 0x8a94a0, .95), sun, sun.target); S1.cam = new T.PerspectiveCamera(cam.fov, 1, .05, 200);
  const fl = S1.floorM = new T.Group(), disc = new T.Mesh(new T.CylinderGeometry(2.2, 2.2, .04, 48), new T.MeshLambertMaterial({ color: 0x6f7b88 })); disc.position.y = -.02; fl.add(disc);
  for (const r of [.5, 1, 1.5, 2]) { const ring = new T.Mesh(new T.RingGeometry(r - .006, r + .006, 64), new T.MeshBasicMaterial({ color: 0xc8d2dc })); ring.rotation.x = -Math.PI / 2; ring.position.y = .002; fl.add(ring); }
  { const g = new T.Mesh(new T.BoxGeometry(.03, .004, .5), new T.MeshBasicMaterial({ color: 0xffd479 })); g.position.set(0, .003, -1.75); fl.add(g); } /* the mark the person faces */ sc.add(fl);
  const size = () => { R.setSize(innerWidth, innerHeight, false); S1.cam.aspect = innerWidth / innerHeight; S1.cam.updateProjectionMatrix(); draw(); }; addEventListener('resize', size); addEventListener('orientationchange', () => setTimeout(size, 300)); R.setSize(innerWidth, innerHeight, false); S1.cam.aspect = innerWidth / innerHeight; S1.cam.updateProjectionMatrix();
  for (const k of Object.keys(Art.LOOK)) ui.look.append(el('option', { value: k, text: k })); ui.look.value = Art.LOOK[Q.get('look')] ? Q.get('look') : Art.LOOK.swimmer ? 'swimmer' : Object.keys(Art.LOOK)[0];
  const P = Rescue._.Doll.prototype, names = Object.getOwnPropertyNames(P).filter(n => /^pose[A-Z]/.test(n)).map(n => n[4].toLowerCase() + n.slice(5)); ui.pose.append(el('option', { value: '', text: 'as placed (how the body is built; not a pose the game shows)' })); for (const n of names) ui.pose.append(el('option', { value: n, text: n }));
  ui.prop.append(el('option', { value: '', text: 'none' })); for (const k in PROPS) ui.prop.append(el('option', { value: k, text: PROPS[k][0] }));
  if (Q.get('pose')) { ui.pose.value = Q.get('pose'); S1.pose = ui.pose.value; }
  remake(); if (Q.get('prop')) { ui.prop.value = Q.get('prop'); prop(); }
}
function remake() {
  const T = THREE, look = ui.look.value, L = Art.LOOK[look], own = $('b-own').checked, V = (x, y, z) => new T.Vector3(x, y, z); if (S1.f) S1.scene.remove(S1.f.g);
  Dice.seed(3); const d = S1.d = new Rescue._.Doll({ look, scale: +ui.scale.value, i: 0, name: look }); d.state = 'idle'; d.dry = $('b-dry').checked ? 1 : 0; d.hurt = $('b-hurt').checked || undefined; d.nohat = $('b-nohat').checked || undefined; d.axe = $('b-axe').checked || undefined; d.own = own ? ($('b-gear').checked ? { strops: 2 } : {}) : null; if (L && L.fire) d.fire = 1; d.life = d.warm = 1; d.effort = 0;
  d.place(V(0, UPY, 0), V(0, 0, -1)); d.frame(); /* well above the sea's level: the game's people are drawn wet and faded below it */
  try { S1.f = new Art.Figure(d); S1.err = null; } catch (e) { S1.f = null; S1.err = 'This look could not be built alone: ' + e.message; out(); return; }
  S1.scene.add(S1.f.g); pic(); const box = new T.Box3(), one = new T.Box3(), shown = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; }; S1.f.g.traverse(o => { if (o.isMesh && shown(o)) { one.setFromObject(o); if (isFinite(one.min.y) && isFinite(one.max.y)) box.union(one); } }); /* only what is drawn: figures carry hidden pieces parked at the middle of the world */ if (box.isEmpty()) box.set(V(-.3, UPY - 1, -.3), V(.3, UPY + 1, .3)); S1.floor = box.min.y; S1.floorM.position.y = S1.floor; S1.tall = box.max.y - box.min.y; S1.home = d.all.map(q => [q.x, q.y, q.z]); S1.t = 0; S1.i = 0; S1.W = globalThis.Joints ? Joints.watch() : null;
  for (const q of d.core) q.w = 0; /* the torso is held where it stands: the bench shows what the limbs do, not the game's physics */
  if (S1.prop) place(); settle();
}
// the figure brought up to date with its doll
function pic() { const f = S1.f; if (!f) return; try { f.update(S1.t, null, 1 / 60); } catch (e) { S1.err = 'Figure.update: ' + e.message; } f.g.updateMatrixWorld(true); balls(); }
// the body the physics knows: one ball per joint, at the size the sim collides it with (Doll.p[j].r). Where the drawn body is outside a ball, the game lets that much of it into a deck or a wall
function balls() { const T = THREE, on = $('b-balls') && $('b-balls').checked, d = S1.d; if (S1.ballsG && (S1.ballsG.d !== d || !on)) { S1.scene.remove(S1.ballsG); S1.ballsG = null; } if (!on || !d) return; if (!S1.ballsG) { const g = S1.ballsG = new T.Group(); g.d = d; const m = new T.MeshBasicMaterial({ color: 0xff3df2, wireframe: true, transparent: true, opacity: .55, depthTest: false }); for (const q of d.all) { const s = new T.Mesh(new T.SphereGeometry(q.r, 12, 8), m); s.renderOrder = 9; g.add(s); } S1.scene.add(g); } d.all.forEach((q, i) => S1.ballsG.children[i].position.set(q.x, q.y, q.z)); }
// one step of 1/60 s: the pose's own muscles on the limbs, the body's own links, nothing else (no gravity, seat, wire, water or deck)
function tick() { const d = S1.d, _ = Rescue._, H = Rescue.DT / 10; for (const q of d.all) q.ax = q.ay = q.az = 0; d.frame();
  if (S1.pose) { try { const a = ARG[S1.pose]; d.pose(S1.pose, S1.t, typeof a === 'function' ? a((x, y, z) => d.local(x, y, z, new THREE.Vector3()), d) : a); S1.err = null; } catch (e) { S1.err = 'pose "' + S1.pose + '" needs something the bench does not hand it: ' + e.message; } }
  else d.all.forEach((q, i) => { const h = S1.home[i]; q.ax = (h[0] - q.x) * 400 - q.vx * 30; q.ay = (h[1] - q.y) * 400 - q.vy * 30; q.az = (h[2] - q.z) * 400 - q.vz * 30; });
  for (let s = 0; s < 10; s++) { for (const q of d.all) { q.px = q.x; q.py = q.y; q.pz = q.z; if (!q.w) continue; q.vx += q.ax * H; q.vy += q.ay * H; q.vz += q.az * H; q.x += q.vx * H; q.y += q.vy * H; q.z += q.vz * H; } for (const st of d.links) _.solve(st); for (const q of d.all) { q.vx = (q.x - q.px) / H * .995; q.vy = (q.y - q.py) / H * .995; q.vz = (q.z - q.pz) / H * .995; } _.settle(d.all, .02); }
  S1.t += Rescue.DT; S1.i++; }
function settle() { if (!S1.d || !S1.f) return; S1.d.aimAt = null; for (let i = 0; i < 120; i++) tick(); ui.poseNote.textContent = S1.pose ? 'Limbs pulled to this pose\'s own targets on a held torso. NOT the game\'s physics: no gravity, seat, wire, water or deck. For the real thing pick a MOVE.' + (STANDIN[S1.pose] ? ' Stand-in handed to this pose: ' + STANDIN[S1.pose] + '.' : '') : ''; pic(); draw(); out(); }
function prop() { const k = ui.prop.value; if (S1.prop) { S1.scene.remove(S1.prop); S1.prop = null; } S1.propErr = null; if (k) { try { const o = made(PROPS[k][1]()); if (!o) throw new Error('its builder gave nothing that can be drawn'); S1.prop = o; o.name = k; S1.scene.add(o); o.position.set(0, 0, 0); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), big = Math.max(b.max.x - b.min.x, b.max.z - b.min.z); S1.big = big > 2.5; S1.propAt = [0, 0, S1.big ? -Math.ceil(big / 2 + 1) : .8]; /* small things start in front, within reach; big things start behind, clear of the person */ if (S1.big) cam.dist = Math.max(cam.dist, big * 1.5 + 4); place(); } catch (e) { S1.prop = null; S1.propErr = 'The prop "' + k + '" could not be made alone in this worktree: ' + e.message; } } draw(); out(); }
function place() { const T = THREE, p = S1.prop; if (!p) return; p.position.set(0, 0, 0); p.updateMatrixWorld(true); const b = new T.Box3().setFromObject(p); p.position.set(S1.propAt[0] - (b.min.x + b.max.x) / 2, S1.floor - b.min.y + S1.propAt[1], -S1.propAt[2] - (b.min.z + b.max.z) / 2); /* its middle on the mark, its lowest point on the floor */ p.updateMatrixWorld(true); ui.propAt.textContent = 'prop: ' + S1.propAt[2].toFixed(1) + ' m in front (to its middle; less than 0 is behind), ' + S1.propAt[0].toFixed(1) + ' m to the right as seen from the front mark, ' + S1.propAt[1].toFixed(1) + ' m off the floor'; }
function nudge(x, y, z) { if (!S1.prop) return; S1.propAt[0] += x; S1.propAt[1] = Math.max(0, S1.propAt[1] + y); S1.propAt[2] += z; place(); draw(); out(); }

// what the worktree's own tools say about the person on the stage, as it stands now
function measureStand() {
  const T = THREE, C = globalThis.Clipping, f = S1.f, d = S1.d, r = { clip: [], joints: [], notes: [], measured: { clip: false, joints: false } }; if (!f) return r; f.g.updateMatrixWorld(true);
  if (C) { const n = d.name, parts = [], P = (name, o, opt) => { if (!o) return; const p = C.part(name, o, opt); if (p.boxes.length) parts.push(p); }, RD = { round: true }, seg = ['upper arm', 'forearm', 'thigh', 'shin'];
    if (f.torso && f.bones && f.ends) { P(n + ': torso', f.torso, RD); P(n + ': head', f.head, RD); f.bones.forEach(([m], i) => P(n + ': ' + (i < 4 ? 'left ' : 'right ') + seg[i % 4], m, RD)); f.ends.forEach(([m], i) => P(n + ': ' + ['left hand', 'right hand', 'left foot', 'right foot'][i], m, RD)); } else { P(n + ': whole body (this worktree\'s figure has no torso / bones / ends to name)', f.g, RD); r.notes.push('the figure is not in the parts the audit names: measured as one piece, so nothing of its own is found inside itself'); }
    if (S1.prop) P('prop: ' + S1.prop.name, S1.prop, {});
    { const y = S1.floor - .25, hh = [2.2, .25, 2.2]; parts.push({ name: 'floor', fixed: true, hull: [], boxes: [{ c: [0, y, 0], u: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], h: hh, lo: [-hh[0], y - hh[1], -hh[2]], hi: [hh[0], y + hh[1], hh[2]] }] }); }
    const allow = [], k = n.replace(/[^\w ]/g, '.'); for (const s of ['left', 'right']) allow.push([k + ': torso', k + ': ' + s + ' upper arm', 99], [k + ': torso', k + ': ' + s + ' thigh', 99], [k + ': ' + s + ' upper arm', k + ': ' + s + ' forearm', 99], [k + ': ' + s + ' forearm', k + ': ' + s + ' hand', 99], [k + ': ' + s + ' thigh', k + ': ' + s + ' shin', 99], [k + ': ' + s + ' shin', k + ': ' + s + ' foot', 99]); allow.push([k + ': torso', k + ': head', 99]);
    try { const c = C.check({ parts, allow }, null, { min: 1 }); r.measured.clip = true; r.clip = (c.list || []).filter(l => l.bad !== undefined ? l.bad : l.cm > (l.allowed ?? 2)).map(l => ({ a: l.a, b: l.b, cm: l.cm })); r.parts = parts.map(p => p.name); } catch (e) { r.notes.push('clipping NOT measured: ' + e.message); } }
  else r.notes.push('no clipping tool in this worktree: NOT measured');
  if (S1.W && !d.dog) { try { S1.W.step([d], S1.i, () => f, () => d.name); r.measured.joints = true; r.joints = S1.W.now.map(j => ({ who: j.who, joint: j.joint, kind: j.what, value: j.figure, limit: j.limit, unit: j.unit })); } catch (e) { r.notes.push('joints NOT measured: ' + e.message); } } else r.notes.push(d.dog ? 'the joint tool does not read the dog' : 'no joint tool in this worktree: NOT measured');
  return r;
}

// ---------- MOVE: a kit scene in the real game ----------
const M = { rows: [], worst: new Map() };
function stepMove(n) { const to = Kit.i + n, r = Kit.run(Math.min(to, 100000)); for (const row of r.rows) { M.rows[row.step] = row; for (const l of row.clip) { const k = l.a + ' in ' + l.b, w = M.worst.get(k); if (!w) M.worst.set(k, { ...l, step: row.step, steps: 1 }); else { w.steps++; if (l.cm > w.cm) { w.cm = l.cm; w.step = row.step; } } } } M.ended = r.ended; return M.rows[Kit.i]; }
function drawMove() { const P = Kit.people(); if (!P.length) return; if (cam.named && cam.named !== 'top' && (Kit.views && Kit.views[cam.named] || Kit.specs && Kit.specs[cam.named])) { try { Kit.draw(); const c = Kit.cam(Kit.views && Kit.views[cam.named] || Kit.specs[cam.named]), [pw, ph] = dock(), e = new THREE.Vector3(...c[0]), a = new THREE.Vector3(...c[1]); aside(e, a, c[2], pw, ph); bare(true); look([e.x, e.y, e.z], [a.x, a.y, a.z], c[2]); return; } catch (e) { Bench.notes.push('the scene\'s own "' + cam.named + '" view failed: ' + e.message); } } /* the scene's own view where it has one; any drag leaves it for the free camera */
  const [eye, at] = eyeOf(P[0].f); bare(true); try { look([eye.x, eye.y, eye.z], [at.x, at.y, at.z], cam.fov); } catch (e) { S1.err = 'look(): ' + e.message; } }

const movedMeasured = () => ({ clip: !!globalThis.Clipping && !Kit.notes.some(n => /NOT measured/.test(n)), joints: !!Kit.JW });
// ---------- both ----------
function draw() { if (!Bench.ready && !Bench.mode) return; if (Bench.mode === 'move') return drawMove(); if (!S1.R) return; if (S1.w !== innerWidth || S1.h !== innerHeight) { S1.w = innerWidth; S1.h = innerHeight; S1.R.setSize(innerWidth, innerHeight, false); S1.cam.aspect = innerWidth / innerHeight; } /* the window's size is read at every picture: a phone turned round or a pane resized tells nobody */ const f = S1.d ? S1.d.f : { c: new THREE.Vector3(), fwd: new THREE.Vector3(0, 0, -1) }, mid = S1.prop && S1.big ? new THREE.Vector3(S1.propAt[0] / 2, S1.floor + (S1.tall || 1.8) / 2, -S1.propAt[2] / 2) : new THREE.Vector3(0, S1.floor + (S1.tall || 1.8) / 2, 0) /* with something big on the stage the camera turns about the point half way to it */, [eye, at] = eyeOf({ c: mid, fwd: f.fwd }), c = S1.cam; c.fov = cam.fov; c.position.copy(eye); c.lookAt(at); c.updateProjectionMatrix(); S1.sun.position.copy(eye).add(new THREE.Vector3(1.5, 3, 0)); S1.sun.target.position.copy(at); S1.sun.target.updateMatrixWorld(); S1.R.render(S1.scene, c); }
const line = l => '  CLIP ' + l.a + ' in ' + l.b + ': ' + l.cm + ' cm', jl = j => '  JOINT ' + j.who + ' ' + j.joint + ' ' + j.kind + ' ' + j.value + ' ' + (j.unit || '') + ' (limit ' + j.limit + ')';
function out() {
  let m, at, sum;
  if (Bench.mode === 'move') { const row = M.rows[Kit.i] || { clip: [], joints: [], label: '' }; m = { ...row, measured: movedMeasured() }; at = 'step ' + Kit.i + '  ' + (Kit.i / 60).toFixed(2) + ' s' + (row.label ? '\n' + row.label : '') + (M.ended ? '\nthe scene says the move has ended' : '') + (Bench.scene.steps ? '\ncheck.js watches ' + Bench.scene.steps + ' steps' : '');
    const w = [...M.worst.values()].sort((a, b) => b.cm - a.cm), jw = Kit.JW ? Kit.JW.list() : []; sum = (w.length ? w.slice(0, 12).map(l => line(l) + ' at step ' + l.step + ', over on ' + l.steps).join('\n') : 'clipping: none over 2 cm') + '\n' + (jw.length ? jw.slice(0, 12).map(f => '  JOINT ' + f.who + ' ' + f.joint + ' ' + f.what + ' ' + f.figure + ' ' + (f.unit || '') + ' (limit ' + f.limit + ') at step ' + f.step + ', over on ' + f.steps).join('\n') : Kit.JW ? 'joints: none over' : 'joints: NOT measured') + (Kit.notes.length ? '\n' + Kit.notes.join('\n') : ''); }
  else { m = Bench.last = measureStand(); at = 'step ' + S1.i + '  ' + S1.t.toFixed(2) + ' s of the pose\'s own clock\nBench pose, not the game\'s physics: for comparing bodies, outfits and props. Never a release figure.'; sum = [...m.notes, ...Bench.notes].join('\n') || 'nothing to note'; }
  ui.at.textContent = at; ui.out.innerHTML = ''; const all = [...m.clip.map(line), ...m.joints.map(jl)];
  const mc = m.measured && m.measured.clip, mj = m.measured && m.measured.joints; /* what was not measured is never called clean */
  if (all.length) ui.out.append(el('span', { class: 'bad', text: all.join('\n') })); else if (mc && mj) ui.out.append(el('span', { class: 'ok', text: 'clean: no pair over 2 cm, no joint over its limit' })); else if (mc || mj) ui.out.append(el('span', { class: 'ok', text: mc ? 'clipping: no pair over 2 cm' : 'joints: none over its limit' }));
  if (!mc) ui.out.append(el('span', { class: 'bad', text: '\nCLIPPING NOT MEASURED (see the notes)' })); if (!mj) ui.out.append(el('span', { class: 'warn', text: '\nJOINTS NOT MEASURED (see the notes)' })); if (S1.err) ui.out.append(el('span', { class: 'warn', text: '\n' + S1.err })); if (S1.propErr && Bench.mode === 'stand') ui.out.append(el('span', { class: 'warn', text: '\n' + S1.propErr }));
  ui.sum.textContent = sum + (Bench.mode === 'move' && Bench.notes.length ? '\n' + Bench.notes.join('\n') : '');
}
Bench.step = n => { if (Bench.mode === 'move') stepMove(n); else { for (let i = 0; i < n; i++) tick(); pic(); } draw(); out(); return Bench.measure(); };
Bench.measure = () => Bench.mode === 'move' ? { step: Kit.i, ...(M.rows[Kit.i] || {}), measured: movedMeasured(), worst: [...M.worst.values()], jointList: Kit.JW ? Kit.JW.list().map(f => ({ who: f.who, joint: f.joint, kind: f.what, value: f.figure, limit: f.limit, unit: f.unit, step: f.step, steps: f.steps })) : null, notes: [...Kit.notes, ...Bench.notes], who: Kit.people().map(d => Kit.nameOf(d)) } : { step: S1.i, ...(Bench.last || measureStand()), look: S1.d && S1.d.look, pose: S1.pose, error: S1.err || S1.propErr || null, notes: [...((Bench.last || {}).notes || []), ...Bench.notes] };
Bench.stand = o => { if (Bench.mode !== 'stand') throw new Error('not in stand mode: open bench.html without ?move='); const set = (id, v) => { if (v !== undefined) $(id).checked = !!v; }; if (o.look) { if (!Art.LOOK[o.look]) throw new Error('no look "' + o.look + '"'); ui.look.value = o.look; } set('b-own', o.own); set('b-gear', o.gear); set('b-dry', o.dry); set('b-hurt', o.hurt); set('b-nohat', o.nohat); set('b-axe', o.axe); set('b-balls', o.balls); if (o.scale) ui.scale.value = o.scale; if (o.pose !== undefined) { ui.pose.value = o.pose; if (ui.pose.value !== o.pose) throw new Error('no pose "' + o.pose + '"'); S1.pose = o.pose; } remake(); if (o.prop !== undefined) { ui.prop.value = o.prop; prop(); if (o.propAt) { S1.propAt = o.propAt.slice(); place(); draw(); out(); } } return Bench.measure(); };
Bench.lists = () => ({ looks: Bench.mode === 'stand' ? [...ui.look.options].map(o => o.value) : Object.keys(Art.LOOK), poses: Bench.mode === 'stand' ? [...ui.pose.options].map(o => o.value) : [], props: Bench.mode === 'stand' ? [...ui.prop.options].map(o => o.value) : [] });

boot().then(() => {
  Bench.mode = Bench.scene ? 'move' : 'stand'; panel();
  if (Bench.mode === 'stand') stage(); else { if (!Kit.people().length) Bench.notes.push('the scene names nobody to watch'); stepMove(0); M.rows[0] = M.rows[0] || Kit.measure(); cam.named = 'side'; }
  $('b-wait').style.display = 'none'; Bench.ready = true; draw(); out();
  let last = 0; const loop = () => { RAF(loop); if (!Bench.playing) return; const now = NOW(); if (now - last < 15) return; last = now; if (Bench.mode === 'move' && M.ended) { Bench.playing = false; ui.play.classList.remove('on'); return; } Bench.step(1); }; RAF(loop);
}).catch(e => { if (!Bench.error) { Bench.error = String(e && e.stack || e); const w = $('b-wait'); if (w) { w.style.display = 'flex'; w.textContent = 'Workbench stopped.\n\n' + Bench.error; } } });
})();
