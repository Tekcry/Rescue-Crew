// Rescue Crew - game loop, shared camera, sound, HUD and screens
{
const { Sim, WEATHER, DT, LMIN, clamp } = Rescue, { Figure, V, PAL } = Art, $ = i => document.getElementById(i), T = THREE;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rescue-crew.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rescue-crew.' + k, JSON.stringify(v)); } catch {} } };
let opt = { weather: 'storm', hold: true, sound: true, music: 'low', time: 'day', view: 'free', mission: 'trawler', ...store.get('opt', {}) }; if (!WEATHER[opt.weather]) opt.weather = 'storm'; if (!RESCUES[opt.mission]) opt.mission = 'trawler';
let sim, mode = 'title', paused = false, figs = [], mate = new Mate(), mates = [new Mate(), new Mate(), new Mate()]; Crew.store = store;

// ---------- Scene ----------
const canvas = $('view'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(PAL.fog); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
const scene = new T.Scene(); scene.fog = new T.FogExp2(PAL.fog, Art.FOG);
const hemi = new T.HemisphereLight(0xd5eef2, 0x2c6673, 1.75), sun = new T.DirectionalLight(0xfff1d8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 150 }); sun.shadow.bias = -.004; sun.shadow.normalBias = .09; scene.add(hemi, sun, sun.target);
sim = new Sim(opt.weather, { demo: true, hold: true, mission: RESCUES[opt.mission].fire ? 'trawler' : opt.mission });
const sky = Art.skyDome(), sea = Art.ocean(sim.sea), rain = Art.rain(), puffs = new Art.Puffs(1300), H = Art.helicopter(), wrecks = [0, 1, 2].map(() => Art.wreck()); scene.add(sky.m, sea.m, rain.m, puffs.m, H.g, ...wrecks.map(w => w.g)); let decks = [], boxes = Art.cargo(90), mix = 1, rigM = null, townM = null; const gun = Art.cannon(), aimer = $('aim'); gun.visible = false; H.g.add(gun); scene.add(boxes.g);
const spot = new T.SpotLight(0xfff0c4, 55, 170, .2, .35, 1.15); scene.add(spot, spot.target);
// What a crew takes out at night: a head torch each, a light on the hoist that looks straight down, a glow stick on the hook, and tape on every vest that throws a beam back
const torches = [0, 1, 2].map(() => { const l = new T.SpotLight(0xeef4ff, 0, 38, .5, .6, .5); l.visible = false; l.dir = V(0, 0, -1); l.dot = Art.glow('#eef4ff', .5); l.dot.visible = false; scene.add(l, l.target, l.dot); return l; }), down = new T.SpotLight(0xfff4d8, 0, 60, .5, .7, .7), stick = Art.glow('#6dff9a', .7), glints = Array.from({ length: 23 }, () => { const g = Art.glow('#f4f8ff', 1); g.visible = false; scene.add(g); return g; }); down.visible = stick.visible = false; scene.add(down, down.target, stick);
const cone = new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { o: { value: .1 } }, vertexShader: 'varying vec3 n,v;varying float l;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;l=-position.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float o;varying vec3 n,v;varying float l;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(1.,.95,.81,o*smoothstep(.0,.55,f)*(1.25-l)*smoothstep(1.5,6.,length(v)));}' })); cone.renderOrder = 5; cone.onBeforeRender = () => { cone.material.uniforms.o.value = cone.material.opacity; cone.material.uniformsNeedUpdate = true; }; // no hard outline, so rain and haze seem to carry the light
 scene.add(cone);
const flares = [0, 1, 2].map(() => ({ g: Art.glow('#ff4a32', 5), m: Art.mesh(Art.rod(.045, .34), 0xd8332a, { line: false }), p: V(), lit: 1 })), flareL = new T.PointLight(0xff3a22, 60, 26, 1.6); scene.add(flareL, ...flares.flatMap(f => [f.g, f.m])); const lampGlow = Art.glow('#fff0c0', 1.6); scene.add(lampGlow);
const ropeM = new T.InstancedMesh(Art.rod(.036, 1, .036, 6), Art.toon(0xffe27a), 16); ropeM.frustumCulled = false; scene.add(ropeM); const hookM = Art.mesh(new T.TorusGeometry(.11, .04, 8, 14), 0xdfe6ea); scene.add(hookM); const strapM = [0, 1].map(() => { const m = Art.mesh(Art.rod(.028, 1, .028, 6), 0xffd21f, { line: false }); m.frustumCulled = false; scene.add(m); return m; }), loopM = Art.mesh(new T.TorusGeometry(.2, .035, 6, 18), 0xffd21f, { line: false }); loopM.scale.set(.8, 1.35, 1); scene.add(loopM);
const lineM = new T.InstancedMesh(Art.rod(.018, 1, .018, 5), Art.toon(0xff5a1f), 12), bagM = Art.mesh(new T.CylinderGeometry(.1, .13, .34, 10), 0xff5a1f); lineM.frustumCulled = false; scene.add(lineM, bagM); // the guide line and its weighted bag
const bolt = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, fog: false })); bolt.frustumCulled = false; scene.add(bolt);
// Each swimmer's own float, and the flares they send up
const floats = [0, 1, 2].map(() => { const m = Art.junk('ring'); m.visible = false; scene.add(m); return { m, k: 0 }; }), shells = [0, 1, 2, 3].map(() => { const c = Art.chute(), g = Art.glow('#ff5a3a', 6), l = Art.glow('#fff1d0', 2.4); c.g.visible = g.visible = l.visible = false; scene.add(c.g, g, l); return { c, g, l }; }), shellL = new T.PointLight(0xff6a48, 0, 160, 1.1); scene.add(shellL);
let junkM = [], night = false;
const beacons = Array.from({ length: 20 }, () => { const g = Art.glow('#eaffb0', 1.3); g.visible = false; scene.add(g); return g; }); // the little lights on life vests
const lineMatBack = () => { const u = Art.lineMat.uniforms; u.q.value = Art.FOG; u.f.value.setHex(Art.time(night, onFire() ? 0 : bad() / 2), T.LinearSRGBColorSpace); };
const BAD = { squall: 0, storm: 1, monster: 2 }, bad = () => BAD[opt.weather] || 0; // how rough the weather is
function setTime(t) { night = t === 'night'; const w = onFire() ? 0 : bad(); rain.level(w); stage?.setTime(night); const f = Art.time(night, w / 2); R.setClearColor(new T.Color().setHex(f, T.LinearSRGBColorSpace)); scene.fog.color.setHex(f); if (sim.fire) stage?.setTime(night); hemi.color.setHex(night ? 0x7f9fc9 : 0xd5eef2); hemi.groundColor.setHex(night ? 0x0c1c2c : 0x2c6673); H.cabin.color.setHex(night ? 0xff4a34 : 0xffd9a0); H.cabin.intensity = night ? 3 : 5; /* red inside, to save the crew's night eyes */ sun.color.setHex(night ? 0xa9c6ff : 0xfff1d8); sun.intensity = night ? [.34, .17, .07][w] : 2.3 - w * .55; spot.intensity = night ? 270 : 55; cone.material.opacity = night ? .11 : .075; }

let stage = null; const onFire = () => !!RESCUES[opt.mission].fire; // the fire rescue has its own scene, built the first time it is picked
function load(s) {
  document.body.classList.toggle('fire', !!s.fire); if (s.fire) { sim = s; if (!stage) { stage = new FireStage(R, sound); } stage.setTime(night); stage.load(s, !!s.demo); roster(); return; } if (stage) { lineMatBack(); }
  sim = s; decks.forEach(d => { scene.remove(d.a.g); d.a.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }); if (rigM) { scene.remove(rigM.g); rigM.g.traverse(o => { if (o.isMesh || o.isPoints) o.geometry.dispose(); }); } rigM = s.rig ? Art.rig(s.rig) : null; if (rigM) scene.add(rigM.g); if (townM) { scene.remove(townM.g); townM.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); } townM = s.town ? Art.town(s.town) : null; if (townM) scene.add(townM.g); Art.muddy(s.town); gun.visible = !!rigM; document.body.classList.toggle('rig', !!rigM); decks = s.decks.filter(d => d.kind !== 'mod').map(d => { const a = d.raft ? Art.raft() : Art[d.kind](d); scene.add(a.g); return { d, a }; }); flares.forEach(f => f.lit = 1); figs.forEach(f => scene.remove(f.g)); junkM.forEach(m => scene.remove(m)); figs = s.dolls.map(d => { const f = new Figure(d); scene.add(f.g); return f; }); junkM = s.junk.map(j => { const m = Art.junk(j.kind, j.i); scene.add(m); return m; }); sea.setSea(s.sea); cams.forEach(c => { c.fresh = true; c.pull = 1; }); far.fill(false); heads = []; share.fill(0); paneOf.fill(0); roster();
}

// ---------- Cameras: one shared view that peels apart when swimmers go out, and closes up again ----------
// 0 pilot, 1 to 3 swimmers, 4 title, 5 shared. At ease = 0 every pane is a slice of one picture, so the joins are invisible.
// Swimmers close to each other share a pane. One who swims off gets their own, which grows out of the same column.
const cams = [0, 1, 2, 3, 4, 5].map(() => ({ c: new T.PerspectiveCamera(55, 1, .1, 1500), p: V(), l: V(), bp: V(), bl: V(), mp: V(), ml: V(), fresh: true, pull: 1, wide: 0 })), fresh4 = () => [0, 1, 2, 3].map(() => ({ a: 0, t: 0, A: 0, T: 0 })); const side = true; let wide = false, apart = 0, ease = 0, view = fresh4(), turnTo = fresh4();
let over = 0, heads = []; const SPLIT_TIME = 1.7, far = [false, false, false], share = [0, 0, 0], paneOf = [0, 0, 0], smooth = v => v * v * v * (v * (v * 6 - 15) + 10), near2 = () => [9.5, 7.5];
function layout() {
  View.measure(); const w = View.w, h = View.h; document.documentElement.style.setProperty('--z', clamp(Math.min(w / 1280, h / 720), 1, 3).toFixed(3)); document.body.classList.add('side'); { const t = h > w; if (t !== !$('turn').hidden) { $('turn').hidden = !t; if (t && mode === 'play' && !paused && !Crew.open && !Net.guest) pause(true); } } R.setSize(w, h, false); // landscape only
}
// Where each pane is on the screen, measured from the top left: the pilot's half, then the swimmers' half cut into shares
function rects() {
  const W = View.w, HH = View.h, g = share.map(smooth), sum = g.reduce((a, b) => a + b, 0) || 1, only = seen && !seen.s.some(Boolean), l = seen && !seen.p ? [] : [{ i: 0, x: 0, y: 0, w: side && !only ? W / 2 : W, h: side || only ? HH : HH / 2, f: 1 }]; let at = 0; if (only) return l;
  if (seen && !seen.p) { g.forEach((v, k) => { const f = v / sum; if (f < .004) return; l.push(side ? { i: k + 1, x: at * W, y: 0, w: f * W, h: HH, f } : { i: k + 1, x: 0, y: at * HH, w: W, h: f * HH, f }); at += f; }); return l.length ? l : [{ i: 0, x: 0, y: 0, w: W, h: HH, f: 1 }]; }
  g.forEach((v, k) => { const f = v / sum; if (f < .004) return; l.push(side ? { i: k + 1, x: W / 2, y: at * HH, w: W / 2, h: f * HH, f } : { i: k + 1, x: at * W, y: HH / 2, w: f * W, h: HH / 2, f }); at += f; }); return l;
}
let seen = null; // the seats at this screen, when it does not need to show them all: p for the front of the helicopter, s for each swimmer. Null means everyone is here
const seats = () => { const p = ['pilot', 'winch', 'lookout'].some(r => Crew.roles[r] && Crew.holders(r).some(Net.mine)), s = Crew.here(); return { p: p || !s.some(Boolean), s }; };
const pane = i => rects().find(v => v.i === i) || rects()[0], shown = k => ease < .001 ? 5 : paneOf[k]; // which camera a swimmer's player is looking through
// With the helicopter down, the pilot's picture goes to whoever is still out there, a few seconds after the crash
let watching = null;
function spectate() {
  let d = null; if (mode === 'play' && !sim.over && (!seen || seen.p || !sim.swimmers.some(m => seen.s[m.n] && m.mode !== 'dead')) && sim.downT !== null && sim.downT < 27) { const l = sim.swimmers.filter(m => m.mode !== 'dead'); d = l.includes(watching) ? watching : l[0] || null; }
  if (d !== watching) { if (d) Object.assign(view[0], view[paneOf[d.n]]); else Object.assign(view[0], fresh4()[0]); watching = d; cams[0].fresh = cams[5].fresh = true; cams[0].pull = cams[5].pull = 1; } return d;
}
// Does this swimmer look through their own camera? Always while they are loose. Taking a seat joins them to the helicopter's view, and so does clipping on out there.
// On the hook they get their own again once they are let further down, or reach out for someone. On the way out they keep the helicopter's until they are clear of it.
const riding = [null, null, null], loose3 = [false, false, false];
function ownView(d, h, out, back) {
  const k = d.n, on = d.mode === 'off' || d.mode === 'held'; if (d.mode === 'gun') return true; if (['dead', 'sill', 'in', 'out'].includes(d.mode)) { riding[k] = null; loose3[k] = false; return false; }
  if (!on) { riding[k] = null; loose3[k] = true; return true; }
  if (loose3[k]) { loose3[k] = false; riding[k] = sim.L; } const w = d.own.want, busy = (w.L || w.R) && !sim.carry && d.mode === 'off';
  if (riding[k] !== null) { riding[k] = Math.min(riding[k], sim.L); if (sim.L > riding[k] + 2 || busy) riding[k] = null; else return false; }
  const n = d.f.c.distanceTo(h); return n > out ? true : n < back ? false : far[k];
}
function parting(dt) {
  const here = seats(); seen = Net.up || !here.p ? here : null; const B = document.body.classList; B.toggle('nopilot', !!seen && !seen.p); B.toggle('single', !!seen); B.toggle('online', Net.up);
  const on = spectate(), h = on ? on.f.c : sim.heli.pos, sw = sim.swimmers, [out, back] = near2(), was = [...paneOf]; for (const d of sw) { if (seen && !seen.s[d.n]) { far[d.n] = false; continue; } if (!on) { far[d.n] = ownView(d, h, out, back); continue; } const n = d.mode === 'dead' ? 0 : d.f.c.distanceTo(h); if (n > out) far[d.n] = true; else if (n < back) far[d.n] = false; }
  wide = sw.some(d => far[d.n]); const gap = (a, b) => sw[a].mode === 'gun' || sw[b].mode === 'gun' ? 99 : sw[a].f.c.distanceTo(sw[b].f.c); // the cannon has a view of its own
  if (wide) { // who leads a pane, and who is close enough to share it
    const old = heads; heads = []; for (const k of old) if (far[k] && !heads.some(j => gap(j, k) < 6)) heads.push(k);
    for (const d of sw) { const k = d.n; if (!far[k]) { paneOf[k] = 0; continue; } if (heads.includes(k)) { paneOf[k] = k + 1; continue; } const j = heads.find(j => gap(j, k) < (was[k] === j + 1 || old.includes(k) ? 9 : 6)); if (j === undefined) { heads.push(k); paneOf[k] = k + 1; } else paneOf[k] = j + 1; }
    if (apart === 0) share.forEach((_, k) => share[k] = heads.includes(k) ? 1 : 0); else share.forEach((v, k) => share[k] = clamp(v + (heads.includes(k) ? dt : -dt) / SPLIT_TIME, 0, 1));
    for (const d of sw) if (paneOf[d.n] !== was[d.n] && paneOf[d.n] === d.n + 1 && share[d.n] < .05 + (apart === 0 ? 1 : 0)) { Object.assign(view[d.n + 1], view[was[d.n]]); if (apart > 0) cams[d.n + 1].fresh = true; }
  } else paneOf.fill(0);
  apart = clamp(apart + (wide ? dt : -dt) / SPLIT_TIME, 0, 1); ease = smooth(apart); if (!apart) { heads = []; } if (seen && !seen.s.some(Boolean)) ease = 1; // a pilot alone at this computer has the whole screen
}
let quality = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(quality); let stale = 2; const refit = () => { layout(); stage?.relayout(); stale = 2; }; for (const e of ['resize', 'fullscreenchange', 'orientationchange', 'pageshow']) addEventListener(e, refit); setInterval(() => { if (View.measure()) refit(); }, 300); // phones often settle on a new size a moment after they say it has changed
const up = V(), tmp = V(), tmp2 = V(), tmp3 = V(), M = new T.Matrix4(), q4 = new T.Quaternion(), qa = new T.Quaternion(), qb = new T.Quaternion(), YU = V(0, 1, 0), one = V(1, 1, 1); let shake = 0;
// How much of the line from a player to their camera is clear of the ship and her containers
function sight(a, b) { let k = 1; for (const d of rigM ? [...decks.map(o => o.d), ...sim.rig.mods.filter(m => Math.hypot(m.pos.x - a.x, m.pos.z - a.z) < m.span + 9 && Math.abs(m.pos.y - a.y) < 14)] : decks.map(o => o.d)) { if (d.raft || d.gone) continue; const p = d.local(a, tmp2).clone(), q = d.local(b, tmp2).clone(); if (Math.abs(p.z) > d.half + 9) continue; if (d.rig && Math.abs(p.x) > d.hw + 9) continue; const hw = d.width(p.z), hull = d.slab ? [d.slab] : d.T && p.y < -.2 && Math.abs(p.x) > hw - 1 ? [{ x0: -hw, x1: hw, y0: -d.deep, y1: -.1, z0: -d.half, z1: d.half }] : []; for (const l of [d.solid, d.cargo, hull]) for (const o of l) { if (o.roof) continue; for (const m of [.35, .05]) { let t0 = 0, t1 = 1; for (const [s, e, lo, hi] of [[p.x, q.x, o.x0 - m, o.x1 + m], [p.y, q.y, o.y0 - m, o.y1 + m], [p.z, q.z, o.z0 - m, o.z1 + m]]) { const v = e - s; if (Math.abs(v) < 1e-5) { if (s < lo || s > hi) t0 = 2; continue; } const x = (lo - s) / v, y = (hi - s) / v; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); } if (t0 >= t1 || t0 > .02) { if (t0 < t1 && t0 < k) k = t0; break; } } } } return k; } // standing right against a wall: tries again without the margin
const indoors = d => { const v = sim.tanker; if (!v || v.gone) return false; const l = v.local(d.f.c, tmp2), r = Rescue.ROOM; return Math.abs(l.x) < r.x && l.z > r.z0 && l.z < r.z1 && l.y > r.y - .5 && l.y < r.top; };
// The cannon seat, through their own eyes: carried by the helicopter but held level, and never turned by it unless the nose swings right out of the way
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function gunView(cam, v) {
  const nose = sim.camYaw - sim.yaw; if (!cam.gun) { cam.gun = true; v.A = v.a = nose; v.T = v.t = .3; } v.T = clamp(v.T, -.35, 1.1); v.t = clamp(v.t, -.35, 1.1); const e = wrapA(v.A - nose), m = 1.9; v.A = nose + clamp(e, -m, m); v.a = v.A + wrapA(v.a - v.A);
  sim.heli.point(Rescue.GUNEYE, cam.p); const y = sim.camYaw - v.a, c = Math.cos(v.t); cam.l.set(cam.p.x - Math.sin(y) * c * 10, cam.p.y - Math.sin(v.t) * 10, cam.p.z - Math.cos(y) * c * 10); for (const k of ['bp', 'mp']) cam[k].copy(cam.p); for (const k of ['bl', 'ml']) cam[k].copy(cam.l); cam.pull = 1;
}
function cameras(dt, t) {
  if (mode === 'play') parting(dt);
  // The camera belongs to the players: nothing the helicopter does turns it. The stick moves a goal and the view eases after it.
  // With no pilot at this screen, the helicopter is always seen from the way the swimmer is facing, near it or far away, so joining and leaving that view never swings the camera round
  if (mode === 'play' && seen && !seen.p && !watching && ease >= .001 && heads.length) Object.assign(view[0], view[heads[0] + 1]);
  view.forEach((v, i) => { const o = turnTo[i], f = v => v * Math.abs(v) * .6 + v * .4; v.A += f(o.a) * 1.7 * dt; v.T = clamp(v.T + f(o.t) * 1 * dt, -.5, 1.1);
    // Only if the pilot asks for it (Pause > Camera: follows) does it stay behind the tail. Looking away with the stick is free, and it eases back a moment after you let go.
    if (i || mode !== 'play' || opt.view === 'free' || sim.fire) { v.B = undefined; return; } const to = sim.camYaw - sim.yaw; if (v.B === undefined) v.B = v.A - to; const turned = Math.abs(o.a) > .05 || Math.abs(o.t) > .05 || v.A !== v.was; v.B += v.A - (v.was ?? v.A); v.idle = turned ? 0 : (v.idle || 0) + dt; if (v.idle > .7) { const e = Math.exp(-2.4 * dt); v.B = Math.atan2(Math.sin(v.B), Math.cos(v.B)) * e; v.T *= e; } v.A += Math.atan2(Math.sin(to + v.B - v.A), Math.cos(to + v.B - v.A)); v.was = v.A; });
  for (const v of view) { const e = 1 - Math.exp(-(v.B === undefined ? 6 : 4.2) * dt), l = 2.6 * dt; v.a += clamp((v.A - v.a) * e, -l, l); v.t += clamp((v.T - v.t) * e, -l, l); }
  const see0 = watching; if (ease < .001) for (const k of [1, 2, 3]) if (!cams[k].gun) Object.assign(view[k], view[0]);
  const h = tmp3.copy(sim.heli.pos), y = sim.camYaw, sw = sim.swimmers, first = heads.length ? sw[heads[0]] : sw.reduce((a, b) => b.f.c.distanceTo(sim.heli.pos) > a.f.c.distanceTo(sim.heli.pos) ? b : a), s = first.f.c; const cy = Math.cos(y), sy = Math.sin(y), sees = (x, z) => sim.sea.at(x, z, sim.t, {}).h;
  // The camera rig trails its subject smoothly, then the free look swings the whole rig round that subject
  const go = (cam, px, py, pz, lx, ly, lz, k, w, X, Y, Z) => {
    const e = cam.fresh ? 1 : 1 - Math.exp(-k * 2 * dt); cam.fresh = false; cam.mp.lerp(tmp.set(px, py, pz), e); cam.ml.lerp(tmp.set(lx, ly, lz), e); cam.bp.lerp(cam.mp, e); cam.bl.lerp(cam.ml, e); // eased twice, so it never starts or stops with a jerk
     cam.p.copy(cam.bp); cam.l.copy(cam.bl);
    if (w && (w.a || w.t)) { qa.setFromAxisAngle(tmp.set(cy, 0, -sy), -w.t); qb.setFromAxisAngle(YU, -w.a).multiply(qa); for (const p of [cam.p, cam.l]) { p.x -= X; p.y -= Y; p.z -= Z; p.applyQuaternion(qb); p.x += X; p.y += Y; p.z += Z; } }
    if (cam.foot !== undefined) { const k = cam.foot ? Math.max(.2, sight(tmp.set(X, Y + .7, Z).clone(), cam.p)) : 1; cam.pull += (k - cam.pull) * (1 - Math.exp(-(k < cam.pull ? 12 : 2) * dt)); if (cam.pull < .995) { cam.p.sub(tmp.set(X, Y + .7, Z)).multiplyScalar(cam.pull).add(tmp); cam.p.y += (1 - cam.pull) * 1.6; } }
    cam.p.y = Math.max(cam.p.y, sees(cam.p.x, cam.p.z) + 1.3); const j = calm ? 0 : shake * .25; const b = calm || mode !== 'play' ? 0 : clamp((sim.wind.length() - 13) / 18, 0, 1) * .07; cam.c.position.copy(cam.p).add(tmp.set(Math.sin(t * 47) * j + (Math.sin(t * 5.3) + Math.sin(t * 8.9)) * b, Math.sin(t * 53) * j + Math.sin(t * 7.1) * b, 0)); cam.c.lookAt(cam.l);
  };
  if (mode === 'title' && sim.rig) { const a = 2.4 + Math.sin(t * .07) * .2, w = View.w > View.h, r = w ? 132 : 185, o = !w ? 0 : View.w > 1000 ? 36 : 50; go(cams[4], Math.cos(a) * r, 34, Math.sin(a) * r - 8, Math.cos(a + 1.57) * o, w ? 36 : 20, Math.sin(a + 1.57) * o - 8, 2); return; } if (mode === 'title') { const a = 2.45 + Math.sin(t * .1) * .3, w = View.w > 860, r = (w ? 25 : 30) * (sim.tanker ? 2.3 : 1.5), wx = Math.cos(a + 1.57), wz = Math.sin(a + 1.57), o = w ? 6.5 : 0; go(cams[4], Math.cos(a) * r + h.x * .5, sim.tanker ? 24 : 15, Math.sin(a) * r + h.z * .5, h.x * .6 + wx * o * 1.6, w ? sim.tanker ? 19 : 11 : 6, h.z * .6 + wz * o * 1.6, 2); return; }
  // shared camera: keeps everyone in frame and backs off as the cable runs out
  const gap = Math.min(40, Math.hypot(s.x - h.x, s.y - h.y, s.z - h.z)), vs = sim.heli.v, ss = Math.min(1, vs.length() / 20), mx = (h.x * 1.2 + s.x * .8) / 2, my = (h.y + s.y) / 2, mz = (h.z * 1.2 + s.z * .8) / 2, bk = (side ? 18 : 25) + gap * .75 + ss * 4, sd = 7, own = seen && !seen.p; if (!sim.rig && !see0 && !own) go(cams[5], mx + sy * bk + cy * sd, my + 3.2 + gap * .12, mz + cy * bk - sy * sd, mx - sy * 5, my + .9, mz - cy * 5, 5, view[0], mx, my, mz);
  // chase camera. Over a deck it lifts and looks down, so the pilot can see the rope and who is at the end of it
  over += ((sim.decks.length ? 1 : .6) * +(sw.some(d => !sim.seated(d) && d.f.c.distanceTo(sim.heli.pos) < 60)) - over) * (1 - Math.exp(-1.2 * dt));
  if (sim.rig && !see0) { const sp = Math.min(1, sim.heli.v.length() / 20), rb = 21 + sp * 3, o = (side ? 6.5 : 4.5) * Math.min(1, cams[0].c.aspect / 1.4); for (const c of [cams[0], cams[5]]) go(c, h.x + sy * rb + cy * o, h.y + 8.6 + over * 2.5, h.z + cy * rb - sy * o, h.x - sy * 14 + cy * o, h.y - 1.5 - over * 3.5, h.z - cy * 14 - sy * o, 5, view[0], h.x, h.y, h.z); }
  const v = sim.heli.v, sp = Math.min(1, v.length() / 20), rb = 22 + sp * 4 - over * 3, hi0 = 6.8; if (!sim.rig && !see0) for (const c of own ? [cams[0], cams[5]] : [cams[0]]) go(c, h.x + sy * rb, h.y + hi0 + over * 8, h.z + cy * rb, h.x - sy * 12 * (1 - over * .5), h.y + 3.6 - over * 11, h.z - cy * 12 * (1 - over * .5), 5, view[0], h.x, h.y, h.z);
  // swimmers: looks steeply down while they are high, drops to wave level in the water, and backs off when two of them share the pane
  if (see0) { const c = see0.f.c, foot = see0.mode === 'free' && !see0.own.dive || !!see0.g, room = indoors(see0), hi = foot ? 0 : clamp((c.y - sees(c.x, c.z)) / 14, 0, 1), b = room ? 4.4 : foot ? 6.2 : 9.2 - hi * 1.2, u = room ? 6.2 : foot ? 2.3 : 4 + hi * 3.6, o = foot ? (room ? .7 : 1.05) : 1.6, sho = foot ? o : 0; for (const cam of [cams[0], cams[5]]) { cam.foot = foot; go(cam, c.x + sy * b + cy * o, c.y + u, c.z + cy * b - sy * o, c.x - sy * (foot ? 3 : 1.2) + cy * sho, c.y + (foot ? .9 : .4) - hi * .9, c.z - cy * (foot ? 3 : 1.2) - sy * sho, 7, view[0], c.x, c.y, c.z); } } else cams[0].foot = cams[5].foot = undefined;
  for (const d of sw) {
    const cam = cams[d.n + 1]; if (d.mode === 'gun') { gunView(cam, view[d.n + 1]); continue; } if (cam.gun) { cam.gun = false; cam.fresh = true; }
    if (share[d.n] <= 0 && !heads.includes(d.n) && ease > 0 && paneOf[d.n] !== d.n + 1) continue; const mates = sw.filter(m => m === d || (paneOf[m.n] === d.n + 1)), c = mates.reduce((a, m) => a.add(m.f.c), V()).divideScalar(mates.length); cam.wide += (Math.max(...mates.map(m => m.f.c.distanceTo(c))) - cam.wide) * (1 - Math.exp(-2 * dt)); const w = cam.wide * 1.5 + (1 - Math.min(1, pane(d.n + 1).f * 1.4)) * 1.2;
    const foot = cam.foot = d.mode === 'free' && !d.own.dive || !!d.g, room = indoors(d), hi = foot ? 0 : clamp((c.y - sees(c.x, c.z)) / 14, 0, 1), up = d === sim.lead && sim.L < 3 && !foot ? 1 : 0, off = foot ? (room ? .7 : 1.05) * Math.min(1, pane(d.n + 1).f * 1.6) : up ? 6.5 : 1.6, sho = foot ? off : 0, back = (room ? 4.4 : foot ? 6.2 : 9.2 - hi * 1.2) + w, lift = (room ? 6.2 : foot ? 2.3 : 4 + hi * 3.6 - up * 5.4) + w * .3;
    // how far back, how high and how far to the side: these change with where the swimmer is, and always gradually
    const o = [back, lift, off, foot ? 3 : 1.2, (foot ? .9 : .4) - hi * .9, sho], e = cam.fresh || !cam.o ? 1 : 1 - Math.exp(-3.5 * dt); cam.o = (cam.o || o).map((v, i) => v + (o[i] - v) * e); const [B, U, O, A, D, S] = cam.o;
    go(cam, c.x + sy * B + cy * O, c.y + U, c.z + cy * B - sy * O, c.x - sy * A + cy * S, c.y + D, c.z - cy * A - sy * S, 7, view[d.n + 1], c.x, c.y, c.z);
  }
}

// ---------- Draw state from physics ----------
const foam = []; let flash = 0, again = 0, nextBolt = 6, rot = 0, flareP = V();
// What the weather throws about. Squall: a light shower. Storm: heavy rain, foam in streaks, spray off the crests. Monster: all of it, thicker, and it closes the view in as gusts go by.
function storm(dt, t, h, sw) {
  const w = bad(), W = sim.wind, gale = W.length(), gust = clamp(gale / Math.max(6, sim.wx.wind) - .75, 0, 1), u = sea.u; Art.air.value = scene.fog.density = Art.lineMat.uniforms.q.value = Art.FOG * ([.95, 1.18, 1.38][w] + gust * [0, .1, .2][w]);
  u.wet.value = [.35, .8, 1][w]; u.blow.value.set(W.x / (gale || 1), W.z / (gale || 1), [0, .55, 1][w]); if (sim.town) u.blow.value.set(0, 1, [.45, .7, 1][w]); /* in a flood the streaks run with the current */ u.lv.value = sim.town ? sim.town.level(sim.t) : 0; rain.u.k.value = [.7, 1, 1.15][w] * (.8 + .4 * gust); if (!w) return; const S = sim.sea, a = S.amp || 2;
  for (const c of h.pos.distanceTo(sw.f.c) > 30 ? [h.pos, sw.f.c] : [sw.f.c]) for (let i = 0; i < 3; i++) if (Math.random() < dt * [0, 9, 17][w] * (.5 + gust)) { // the wind tears the tops off waves
    const g = Math.random() * 6.28, l = 5 + Math.random() * 42, x = c.x + Math.cos(g) * l, z = c.z + Math.sin(g) * l, y = S.at(x, z, sim.t, {}).h; if (y > a * .3) for (let j = 0; j < 3; j++) puffs.add(x + (Math.random() - .5) * 4, y + .15, z + (Math.random() - .5) * 4, W.x * .75, 1 + Math.random() * 1.6, W.z * .75, .5, 1.1 + Math.random() * .6, 0xe6f3f2, { grav: 1.6, grow: 3.4, op: night ? .2 : .3, drag: 1.2 }); }
  for (const { d } of decks) if (d.water && !d.gone && d.water.f.live) { const f = d.water.f, { S, NX } = Rescue.WASH; for (let i = 0; i < 26; i++) { // spray wherever fast water breaks on her deck
    const c = Math.random() * f.n | 0, h = f.h[c], v = f.speed(c); if (h < .15 || v < 3 || Math.random() > dt * 40 * Math.min(2, h * v * .2)) continue; const x = (c % NX - 7) * S + (Math.random() - .5) * S, z = ((c / NX | 0) - 47) * S + (Math.random() - .5) * S, p = d.world(x, f.z[c] + h, z, tmp), u = tmp2.set(f.qx[c] / h, 0, f.qz[c] / h).applyQuaternion(d.q); puffs.add(p.x, p.y, p.z, u.x * .9 + W.x * .15, 1.2 + Math.random() * 2 * Math.min(2, h + .4), u.z * .9 + W.z * .15, .25 + Math.min(h, 2) * .16, .7 + Math.random() * .5, 0xf0fffa, { grav: 9, grow: 2.4, op: night ? .4 : .6, drag: .5 }); } }
  for (const { d } of decks) if (d.T && !d.gone && Math.random() < dt * [0, 1.6, 3.4][w]) { // seas breaking against the ship's side throw spray across her deck
    const f = tmp.set(1, 0, 0).applyQuaternion(d.q), s = f.x * W.x + f.z * W.z > 0 ? -1 : 1, z = (Math.random() * 1.8 - .9) * d.half; if (Math.hypot(d.pos.x - sw.f.c.x, d.pos.z - sw.f.c.z) > d.half + 60) continue; const p = d.world((d.hw + .6) * s, 0, z, V()), y = S.at(p.x, p.z, sim.t, {}).h, up = S.at(p.x, p.z, sim.t + .4, {}).h - y; if (up < .5 || p.y - y > 12 || y > p.y + 1) continue;
    const v = Math.sqrt(2 * 9 * Math.max(1.5, p.y - y + 1 + up * 1.4)); for (let j = 0; j < 14; j++) { const o = (Math.random() - .5) * 7, q = d.world((d.hw + .6) * s, 0, z + o, V()); puffs.add(q.x, y, q.z, W.x * .35, v * (.75 + Math.random() * .4), W.z * .35, .55, 1.9 + Math.random() * .6, 0xf0fffa, { grav: 9, grow: 3, op: night ? .4 : .6, drag: .35 }); } const n = Math.hypot(p.x - sw.f.c.x, p.y - sw.f.c.y, p.z - sw.f.c.z); if (n < 60) sound.cue('wave', .55 * (1 - n / 60), n / 60); }
}
// The searchlight sweeps ahead of the nose. Come near someone and it slides across to them, never faster than a hand could swing it.
let lamp = null, lampOn = null;
function beam(dt, t, h, sw) {
  Net.spotOut = null; if (mode === 'play' && Net.up && Crew.holder('pilot') && !Net.mine(Crew.holder('pilot')) && !sim.aim && Net.spot) { const s = Net.spot; lampOn = null; return swing(dt, h, tmp3.set(s.x, s.y, s.z)); } // the pilot is at another computer, and so is where they look
  let want = sim.rig && aiming && (bad() || sim.jetOn || sim.gunner) ? sim.jetAt : sim.aim || (mode === 'title' ? sw.f.c : null);
  if (!want && mode === 'play' && Crew.holder('pilot')) { // it shines where the pilot looks. Only in a Squall does it settle on anyone the beam gets close to: any worse, and finding them is up to the crew
    const o = cams[0].c.position, d = cams[0].c.getWorldDirection(V()), k = d.y < -.03 ? Math.min(400, o.y / -d.y) : 400, p = d.multiplyScalar(k).add(o), x = p.x - h.pos.x, z = p.z - h.pos.z, l = Math.hypot(x, z), m = l > 62 ? 62 / l : 1; p.set(h.pos.x + x * m, 0, h.pos.z + z * m); if (sim.rig && sim.jetAt) p.copy(sim.jetAt); let b = null, bn = 1; if (sim.easy) for (const q of [...sim.people, ...sim.swimmers]) { if (q.own ? q.mode !== 'free' && q.mode !== 'off' : !Rescue.OUT[q.state]) continue; const n = Math.hypot(q.f.c.x - p.x, q.f.c.z - p.z) / ((q.own ? 15 : 8) + (q === lampOn ? 3 : 0)); if (n < bn) { bn = n; b = q; } } lampOn = b; want = b ? b.f.c : p;
  }
  if (!want) { let bn = 30, b = null; const see = (d, k) => { const n = Math.hypot(d.f.c.x - h.pos.x, d.f.c.z - h.pos.z) + k - (d === lampOn ? 6 : 0); if (n < bn) { bn = n; b = d; } }; for (const d of sim.people) if (Rescue.OUT[d.state]) see(d, 0); for (const d of sim.swimmers) if (d.mode === 'free' || d.mode === 'off') see(d, 5); lampOn = b; want = b ? b.f.c : h.point(tmp.set(Math.sin(t * .55) * 11, -22, -34), V()); }
  if (mode === 'play' && Net.up && Net.mine(Crew.holder('pilot'))) Net.spotOut = { x: +want.x.toFixed(2), y: +want.y.toFixed(2), z: +want.z.toFixed(2) }; return swing(dt, h, want);
}
function swing(dt, h, want) {
  if (!lamp || lamp.distanceTo(want) > 160) lamp = want.clone(); lamp.addScaledVector(h.v, dt); const d = tmp2.copy(want).sub(lamp), n = d.length(), k = Math.min(1 - Math.exp(-2.6 * dt), 17 * dt / Math.max(n, .01)); lamp.addScaledVector(d, k); return lamp;
}
function lamps(dt, h, lp, dir, on) {
  const { bp, bd } = Art.beams, set = (i, p, d, reach, edge) => { bp.value[i].set(p.x, p.y, p.z, reach); bd.value[i].set(d.x, d.y, d.z, edge); }; set(0, lp, dir, on ? 75 : 0, .978); const who = Crew.bodies();
  torches.forEach((l, i) => {
    const d = sim.swimmers[i]; l.visible = night && !!d; if (!d || !night) { l.intensity = 0; l.dot.visible = false; bp.value[i + 1].w = 0; return; } const lit = d.mode !== 'dead' && d.mode !== 'gun', out = lit && !sim.seated(d), f = d.f, flat = Math.hypot(f.fwd.x, f.fwd.z) > .35 ? f.fwd : f.up, body = Math.atan2(-flat.x, -flat.z);
    let y = body, dip = .24; if (mode === 'play' && who[i]) { const v = view[paneOf[i]]; y = sim.camYaw - v.a; if (d.g) y = body + clamp(wrapA(y - body), -1.7, 1.7); dip = clamp(.22 + v.t * .9, -.5, 1.2); } if (d.mode === 'off' && !d.g) dip += .45; const c = Math.cos(dip); l.dir.lerp(tmp.set(-Math.sin(y) * c, -Math.sin(dip), -Math.cos(y) * c), 1 - Math.exp(-9 * dt)).normalize();
    l.position.set(d.p.hd.x, d.p.hd.y + .14, d.p.hd.z).addScaledVector(l.dir, .3); l.target.position.copy(l.position).add(l.dir); l.intensity = out ? 9 : 0; l.dot.visible = lit; l.dot.position.copy(l.position); l.dot.scale.setScalar(.22 + h.pos.distanceTo(l.position) * .016); set(i + 1, l.position, l.dir, out ? 17 : 0, .9);
  });
  const out = night && on && sim.swimmers.some(d => !sim.seated(d) && d.mode !== 'dead') || night && on && !!sim.hung, k = sim.hoistNow; down.visible = night; down.position.set(k.x, k.y, k.z); down.target.position.set(k.x, k.y - 5, k.z); down.intensity = out ? 15 : 0; set(4, down.position, tmp.set(0, -1, 0), out ? 24 : 0, .9);
  stick.visible = night; stick.position.set(sim.hook.x, sim.hook.y, sim.hook.z); stick.scale.setScalar(.35 + h.pos.distanceTo(stick.position) * .02);
  glints.forEach((g, i) => { const d = i < 20 ? sim.people[i] : sim.swimmers[i - 20]; g.visible = false; if (!night || !d || (d.own ? sim.seated(d) || d.mode === 'dead' : !Rescue.OUT[d.state])) return; const s = Art.shone(d.f.c); if (s < .04) return; g.visible = true; g.position.copy(d.f.c).addScaledVector(d.f.fwd, d.wet > .3 ? .1 : .2); g.scale.setScalar(Math.min(1, s * 2.2) * (.35 + h.pos.distanceTo(d.f.c) * .022)); });
}
function draw(dt, t) {
  const h = sim.heli; H.g.position.copy(h.pos); H.g.quaternion.copy(h.q); rot += dt * 26 * sim.rotor; H.rotor.rotation.y = rot; H.tail.rotation.x = rot * 2.3; H.disc.material.opacity = (night ? .035 : .15) * sim.rotor; H.drum.rotation.y += sim.reel * dt * 3;
  const cone0 = clamp(sim.thrust / 9.81 - .75, 0, .8) * .11; H.blades.forEach((b, i) => { b.rotation.x = cone0 * sim.rotor - .05 * (1 - sim.rotor) - .1 * (1 - sim.rotor) + Math.sin(rot + i * 1.57) * .02; }); // blades bend up with lift
  H.nav.forEach((n, i) => n.visible = i === 2 ? t % 1.2 < .12 : t % 1 < .75);
  wrecks.forEach((w, i) => { const b = sim.boats[i]; w.g.visible = !!b; if (b) { w.g.position.copy(b.pos); w.g.quaternion.copy(b.q); w.prop.rotation.z = t * Math.max(.15, 3 - sim.t * .05); } });
  for (const { d, a } of decks) { a.g.visible = !d.gone; a.g.position.copy(d.pos); a.g.quaternion.copy(d.q); for (const l of a.lamps) l.visible = night && (!d.T || d.k < .6 || d.k < .8 && Math.sin(t * 23) * Math.sin(t * 7) > 0);
    if (d.T && !d.gone) { a.rails(d.broken); a.prop.rotation.z = t * Math.max(.1, 2 - sim.t * .02); if (d.k < .85 && Math.random() < dt * 16) { d.world(a.funnel.x, a.funnel.y, a.funnel.z, tmp); puffs.add(tmp.x, tmp.y, tmp.z, Math.random() - .5, 3, Math.random() - .5, 1.7, 4.4, Math.random() < .5 ? 0x4a525e : 0x66707c, { grav: -.8, grow: 4, op: .6, drag: .8 }); }
      if (d.k > .3) for (let i = 0; i < 2; i++) if (Math.random() < dt * 26 * d.k) { const x = (Math.random() * 2 - 1) * d.hw, z = -d.half + Math.random() * d.half * 1.9; d.world(x, 0, z, tmp); const y = sim.sea.at(tmp.x, tmp.z, sim.t, {}).h; if (Math.abs(y - tmp.y) < 1.4) puffs.splash(tmp.x, y, tmp.z, 2 + d.k * 3); } } } // she smokes, and the sea boils where it climbs the deck
  for (const { a } of decks) a.update?.(t); boxes.update(sim, mix); if (rigM) { rigM.update(t, dt, sim, { night, puffs }); const j = sim.jetAt; if (j) { gun.barrel.lookAt(j); gun.barrel.rotateY(Math.PI); } }
  sim.junk.forEach((j, i) => { junkM[i].position.copy(j.pos); junkM[i].quaternion.copy(j.q); junkM[i].visible = !j.stowed; });
  // cable
  { const on = sim.latched ? sim.carry : sim.hung, k = sim.hook, worn = on && !on.own; strapM.forEach((m, i) => { m.visible = !!worn; if (!worn) return; const f = on.f, s = on.S, a = i ? 1 : -1; tmp2.copy(f.hip).addScaledVector(f.up, (on.dog ? .34 : .4) * s).addScaledVector(f.right, a * .17 * s).addScaledVector(f.fwd, .2 * s); tmp.set(k.x, k.y, k.z).sub(tmp2); const l = tmp.length() || .01; m.position.copy(tmp2).addScaledVector(tmp, .5); m.scale.y = l; m.quaternion.setFromUnitVectors(YU, tmp.divideScalar(l)); }); // the spare strop hangs below the hook until someone is in it
    const fitting = sim.people.some(d => d.strop > 0 && d.strop < 1); loopM.visible = !worn && !fitting && sim.L > 1.6 && sim.downT === null; loopM.position.set(k.x, k.y - .34, k.z); loopM.rotation.y = t * .5; }
  let p = sim.hoistNow; for (let i = 0; i < 16; i++) { const c = sim.cable[i]; tmp.set(c.x - p.x, c.y - p.y, c.z - p.z); const l = tmp.length() || .001; q4.setFromUnitVectors(YU, tmp.divideScalar(l)); M.compose(tmp2.set((c.x + p.x) / 2, (c.y + p.y) / 2, (c.z + p.z) / 2), q4, one.set(1, l * 1.03, 1)); ropeM.setMatrixAt(i, M); p = c; } ropeM.instanceMatrix.needsUpdate = true; hookM.position.set(p.x, p.y, p.z); hookM.quaternion.copy(q4);
  { const l = sim.line; lineM.visible = bagM.visible = !!l; if (l) { let a = sim.hook; sim.lineP.forEach((c, i) => { if (i === 11 && l.by) c = l.by.p.aR; tmp.set(c.x - a.x, c.y - a.y, c.z - a.z); const n = tmp.length() || .001; q4.setFromUnitVectors(YU, tmp.divideScalar(n)); M.compose(tmp2.set((c.x + a.x) / 2, (c.y + a.y) / 2, (c.z + a.z) / 2), q4, one.set(1, n * 1.04, 1)); lineM.setMatrixAt(i, M); a = c; }); lineM.instanceMatrix.needsUpdate = true; bagM.position.set(a.x, a.y - (l.by ? .28 : 0), a.z); } }
  // people look at whoever is helping them
  const sw = sim.focus, tg = sim.as(sw, () => sim.target()); for (const f of figs) { const d = f.d, n = d.own ? null : sim.nearest(d.f.c); f.update(t, d.own ? sim.as(d, () => { const g = sim.target(); return ((d === sim.lead && sim.carry) || (d.mode === 'held' && sim.lead) || sim.tow || (g && g.dist < 14 && g.d) || {}).p?.hd; }) : d === sim.pilot ? null : d === sim.crew ? sw.p.hd : d.state === 'aboard' || d.state === 'safe' ? null : n.f.c.distanceTo(d.f.c) < 25 ? n.p.hd : h.pos, dt); }
  // the float rides on their back until it is wanted, then goes under their arms
  floats.forEach((f, i) => { const d = sim.swimmers[i]; f.m.visible = !!d && (d.own.ring > 0 || d.own.float); if (!d) return; f.k += ((d.own.float ? 1 : 0) - f.k) * (1 - Math.exp(-9 * dt)); const e = d.f, k = f.k; M.makeBasis(e.right, e.up, tmp.copy(e.fwd).negate()); qa.setFromRotationMatrix(M); qb.setFromAxisAngle(tmp.set(1, 0, 0), 1.45 * (1 - k)); f.m.quaternion.copy(qa).multiply(qb); f.m.position.copy(e.c).addScaledVector(e.fwd, -.27 * (1 - k)).addScaledVector(e.up, .1 - .02 * k); f.m.scale.set(.5 + .52 * k, .42 + .6 * k, .5 + .52 * k); });
  // flares in the air
  { let best = null; shells.forEach((o, i) => { const f = sim.shells[i], lit = f ? f.lit * (.88 + .12 * Math.sin(t * 37 + i) * Math.sin(t * 23)) : 0; o.c.g.visible = !!f; o.g.visible = o.l.visible = lit > .02; if (!f) return; const n = h.pos.distanceTo(f.p); o.c.g.position.copy(f.p); o.c.g.rotation.z = Math.sin(t * 1.7 + i) * .16; o.c.c.visible = !!f.open; o.g.position.copy(f.p); o.l.position.copy(f.p); o.g.scale.setScalar((7 + n * .07) * lit + .01); o.l.scale.setScalar((2 + n * .02) * lit + .01); if (lit && (!best || lit > best.lit)) best = { p: f.p, lit }; if (lit > .1 && Math.random() < dt * (f.open ? 16 : 60)) puffs.add(f.p.x, f.p.y, f.p.z, Math.random() - .5, .8, Math.random() - .5, .3, f.open ? 2.2 : 1.1, Math.random() < .5 ? 0xff9c86 : 0xffd0c0, { grav: -.5, drag: 1, grow: 3.5, op: .5 }); }); shellL.intensity = best ? (night ? 900 : 260) * best.lit : 0; if (best) { shellL.position.copy(best.p); sea.u.sh.value.set(best.p.x, best.p.y, best.p.z, best.lit * (night ? 1 : .35)); } else sea.u.sh.value.w = 0; }
  // flares: in the hand of whoever has one, then left burning on their hull until the sea reaches it
  const src = sim.people.filter(d => d.cast.flare || d.cast.on === 'hull'); let main = null, md = 1e9;
  flares.forEach((f, i) => { const d = src[i]; f.g.visible = f.m.visible = !!d; if (!d) return; const held = d.state === 'hull' || d.state === 'deck';
    if (held) { const a = d.p.aR, e = d.p.eR; tmp.set(a.x - e.x, a.y - e.y, a.z - e.z).normalize(); f.m.position.set(a.x, a.y, a.z).addScaledVector(tmp, .17); f.m.quaternion.setFromUnitVectors(YU, tmp); f.p.copy(f.m.position).addScaledVector(tmp, .2); } else if (d.boat) { d.boat.point(tmp.set(0, 3.0, -4.5), f.p); f.m.position.copy(f.p); }
    const wet = !held && !d.boat || sim.sea.at(f.p.x, f.p.z, sim.t, {}).h > f.p.y + .3; f.lit += ((wet ? 0 : 1) - f.lit) * .1; f.fl = f.lit * (.85 + .15 * Math.sin(t * 31 + i) * Math.sin(t * 17 + i)); const far = h.pos.distanceTo(f.p); f.g.position.copy(f.p); f.g.scale.setScalar((4 + far * .05) * f.fl + .01); f.m.visible = f.lit > .05; if (f.lit > .3 && far < md) { md = far; main = f; }
    if (f.lit > .5 && far < 130 && Math.random() < dt * 22) puffs.add(f.p.x, f.p.y, f.p.z, Math.random() - .5, 2.6, Math.random() - .5, .35, 2.6, Math.random() < .5 ? 0xff9c86 : 0xffc4b0, { grav: -1.2, drag: .8, grow: 4.5, op: .5 }); });
  const fl = main ? main.fl : 0; if (main) flareP.copy(main.p); flareL.position.copy(flareP).y += .5; flareL.intensity = 60 * fl;
  // searchlight follows the swimmer, or sweeps ahead in transit
  const lp = h.point(tmp.set(.75, -1.95, -3), V()), aim = beam(dt, t, h, sw), dir = V().copy(aim).sub(lp).normalize(); spot.position.copy(lp); spot.target.position.copy(lp).addScaledVector(dir, 10); lampGlow.position.copy(lp); const len = Math.min(60, (lp.y + 1) / Math.max(.15, -dir.y)); cone.position.copy(lp); cone.quaternion.setFromUnitVectors(V(0, -1, 0), dir); cone.scale.set(len * .2, len, len * .2);
  const on = night && sim.engine > .5; spot.visible = cone.visible = lampGlow.visible = on; lamps(dt, h, lp, dir, on);
  // sea
  const u = sea.u, ab = sim.above ?? 20; u.t.value = sim.t; u.o.value.set(Math.round(sw.f.c.x), Math.round(sw.f.c.z)); u.heli.value.copy(h.pos); u.wash.value = clamp(1.25 - ab / 24, 0, 1) * sim.rotor; foam.length = 0; for (const b of sim.boats) foam.push([b, 5.4, 14.4, clamp(1 + (b.pos.y + 4.4) / 3.5, 0, 1)]); for (const d of sim.decks) if (d.kind === 'roof') { if (!d.bare && d.deep > 2) foam.push([d, d.hw + .8, d.half + .8, .8]); } else if (!d.raft && !d.gone && d.kind !== 'mod') foam.push([d, d.hw + (d.T ? 1.4 : 9), d.half + (d.T ? 2 : 8), d.T ? clamp(1 + (d.pos.y + 10) / 10, 0, 1) : 1]); if (foam.length > 4) foam.sort((a, b) => a[0].pos.distanceToSquared(h.pos) - b[0].pos.distanceToSquared(h.pos)); for (let i = 0; i < 4; i++) { const f = foam[i]; if (!f) { u.bs.value[i].z = 0; continue; } const bf = tmp.set(0, 0, -1).applyQuaternion(f[0].q), bl = Math.hypot(bf.x, bf.z) || 1; u.boat.value[i].set(f[0].pos.x, f[0].pos.z, -bf.z / bl, bf.x / bl); u.bs.value[i].set(f[1], f[2], f[3]); } u.sp.value.copy(lp); u.sd.value.copy(dir).multiplyScalar(on ? 1 : -1); u.fl.value.copy(flareP); u.fk.value = fl; u.mk.value.set(sim.aim ? sim.aim.x : 0, sim.aim ? sim.aim.z : 0, sim.aim && !night ? 1 : 0); // by day the lookout's aim is a ring on the water
  beacons.forEach((b, i) => { const d = sim.people[i]; b.visible = night && !!d && d.sos && Rescue.OUT[d.state] && (t + i * .37) % 1.4 < .9; if (b.visible) b.scale.setScalar(1 + h.pos.distanceTo(d.f.c) * .05); if (b.visible) b.position.set(d.p.sR.x, d.p.sR.y, d.p.sR.z).addScaledVector(d.f.fwd, -.24).addScaledVector(d.f.up, .08); });
  // lightning
  flash *= Math.exp(-dt * 5); if (again && t > again) { again = 0; flash = Math.max(flash, .5); } if (!calm && bad() && t > nextBolt) { nextBolt = t + (bad() > 1 ? 6 + Math.random() * 10 : 14 + Math.random() * 18); const a = Math.random() * 6.28, r = 260 + Math.random() * 420, close = clamp(1.25 - r / 700, .3, 1); flash = .45 + close * .4; if (Math.random() < .5) again = t + .34; let x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r, y = 260; const pts = []; while (y > 0) { const nx = x + (Math.random() - .5) * 34, ny = y - 12 - Math.random() * 18, nz = z + (Math.random() - .5) * 34; pts.push(x, y, z, nx, ny, nz); x = nx; y = ny; z = nz; } bolt.geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); setTimeout(() => sound.thunder(close), r * 2.9); }
  bolt.material.opacity = clamp(flash * 2 - .3, 0, 1); u.flash.value = sky.u.flash.value = flash; hemi.intensity = (night ? [.2, .15, .11][bad()] : 1.75 - bad() * .22) + flash * 2; sky.u.t.value = t; rain.u.t.value = t; rain.u.v.value.set(sim.wind.x * .8, -27, sim.wind.z * .8);
  storm(dt, t, h, sw);
  // spray off the water under the rotor and off wave crests
  if (sim.rotor > .5 && ab < 22) { const n = (22 - ab) * dt * 9; for (let i = 0; i < 3; i++) if (Math.random() < n) { const a = Math.random() * 6.28, r = 6 + Math.random() * 7, x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r; puffs.add(x, sim.sea.at(x, z, sim.t, {}).h + .1, z, Math.cos(a) * 7, 1.6, Math.sin(a) * 7, .3, .8, 0xf0fffa, { grav: 2, grow: 2.2, op: .5 }); } }
  for (const e of sim.events) { if (e.type === 'splash') puffs.splash(e.x, e.y, e.z, e.s); else event(e); } sim.events.length = 0; puffs.step(dt, sim.wind);
  if (sim.downT !== null && Math.random() < .35) puffs.add(h.pos.x, h.pos.y + 1, h.pos.z, Math.random() - .5, 3, Math.random() - .5, .7, 2.2, Math.random() < .5 ? 0x39414e : 0x66707c, { grav: -1, grow: 3, op: .7 });
  if (sim.hull < .75 && !sim.over && Math.random() < dt * (1 - sim.hull) * 24) puffs.add(h.pos.x, h.pos.y + 2.2, h.pos.z, Math.random() - .5, 2, 1 + Math.random(), .8, 2.2, 0x4a525e, { grav: -1, grow: 3, op: .55 }); // damage shows as smoke, not a number
  shake *= Math.exp(-dt * 4); if (sim.load > 2.6 && mode === 'play' && !paused) { shake = Math.max(shake, .25); if (t > (draw.r || 0)) { draw.r = t + .3; rumble('winch', .6, .5, 160); } }
  if (mode === 'play') for (const d of sim.swimmers) { const g = d.own.grip; if (g < .3 && g > 0 && d.mode === 'off' && t > (d.buzz || 0)) { d.buzz = t + .25 + g * 2; buzz(d, 0, .5, 90); sound.cue('cloth', .5); } } // arms giving out
  sun.target.position.copy(h.pos).lerp(sw.f.c, .5); sun.position.copy(sun.target.position).add(tmp.set(-37, 56, 31)); cameras(dt, t);
}
const divider = $('split'), cuts = [...document.querySelectorAll('.cut')], eye = V(), aimAt = V();
function pass(c, x, y, w, h, who = sim.swimmers) { const eyes = c === sim.gunCam && ease > .6 ? sim.gunner : null; if (rigM) for (const m of H.chin) m.visible = !eyes; if (rigM) for (const f of figs) f.g.visible = f.d.state !== 'lost' && f.d !== eyes && f.d.f.c.distanceTo(c.position) < 125; // specks in the haze are not worth drawing
  for (const { a } of decks) if (a.lid) a.lid.visible = !who.some(indoors);
  { const d = tmp.setFromMatrixPosition(c.matrixWorld).sub(cone.position), l = d.length() || 1, off = Math.acos(clamp(d.dot(tmp2.set(0, -1, 0).applyQuaternion(cone.quaternion)) / l, -1, 1)); cone.material.opacity = .11 * clamp((off - .2) / .16, 0, 1); } // seen from inside, the beam would only be a haze over everything
  R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.setScissorTest(true); R.clear(); R.render(scene, c); }
function render() {
  if (sim.fire) { divider.style.opacity = 0; for (const c of cuts) c.style.opacity = 0; return stage.render(); }
  const W = View.w, HH = View.h, pr = R.getPixelRatio(), scale = f => puffs.u.k.value = HH * pr / (2 * Math.tan(f * Math.PI / 360)); R.shadowMap.needsUpdate = true;
  if (mode === 'title') { const c = cams[4].c; c.fov = W < HH ? 72 : 55; c.aspect = W / HH; c.updateProjectionMatrix(); scale(c.fov); divider.style.opacity = 0; for (const c of cuts) c.style.opacity = 0; return pass(c, 0, 0, W, HH); }
  sim.gunCam = sim.gunner ? cams[sim.gunner.n + 1].c : null; const k = ease, base = side ? 55 : 66, P0 = rects(), whole = P0.length === 1 && P0[0].w === W && P0[0].h === HH, wideFov = whole ? base : side ? (W / 2 / HH < .8 ? 70 : 55) : 92, sh = cams[5], P = rects(); scale(base + (wideFov - base) * k);
  // Each pane slides from "my slice of the shared picture" to "centred on my own player"
  // On the way the camera circles round what it is looking at, the short way, instead of cutting through it
  const aim = (i, v) => {
    const cam = cams[i], c = cam.c; aimAt.copy(sh.l).lerp(cam.l, k); { const ax = sh.p.x - sh.l.x, az = sh.p.z - sh.l.z, bx = cam.p.x - cam.l.x, bz = cam.p.z - cam.l.z, a = Math.atan2(ax, az), b = wrapA(Math.atan2(bx, bz) - a), n = k > .001 && k < .999 && cam.arc !== undefined ? cam.arc + wrapA(b - cam.arc) : b; cam.arc = n; const w = a + n * k, r = Math.hypot(ax, az) * (1 - k) + Math.hypot(bx, bz) * k; eye.set(aimAt.x + Math.sin(w) * r, sh.p.y + (cam.p.y - sh.p.y) * k, aimAt.z + Math.cos(w) * r); } const j = calm ? 0 : shake * .25; c.position.copy(eye).add(tmp.set(Math.sin(clock * 47) * j, Math.sin(clock * 53) * j, 0)); c.lookAt(aimAt);
    const zoom = 1 + (1 / Math.max(.3, v.f) - 1) * (side ? .62 : .4); c.fov = base + (Math.atan(Math.tan(wideFov * Math.PI / 360) * zoom) * 360 / Math.PI - base) * k; c.aspect = W / HH; c.setViewOffset(W, HH, v.x + (W / 2 - v.w / 2 - v.x) * k, v.y + (HH / 2 - v.h / 2 - v.y) * k, v.w, v.h); c.updateMatrixWorld();
  };
  if (k < .001) { aim(0, P[0]); const c = sh.c, a = cams[0].c; c.position.copy(a.position); c.quaternion.copy(a.quaternion); c.fov = base; c.aspect = W / HH; c.updateProjectionMatrix(); c.updateMatrixWorld(); pass(c, 0, 0, W, HH); }
  else for (const v of P) { aim(v.i, v); pass(cams[v.i].c, v.x, HH - v.y - v.h, v.w, v.h, sim.swimmers.filter(d => paneOf[d.n] === v.i)); }
  cuts.forEach((e, n) => { const v = P[n + (seen && !seen.p ? 1 : 2)]; e.style.opacity = v ? clamp(k * 5, 0, 1) : 0; if (v) e.style.transform = side ? `translate(${v.x}px,${v.y - 3}px) scale(${v.w / 6},1)` : `translate(${v.x - 3}px,${v.y}px) scale(1,${v.h / 6})`; });
  divider.style.opacity = whole || seen && !seen.p ? 0 : clamp(k * 5, 0, 1); divider.style.transform = side ? `scaleX(${k})` : `scaleY(${k})`;
  corner(k, W, HH, pr);
}
// Out on their own, swimmers keep the helicopter's view in the top left corner. It grows out of the corner as their own camera glides down to them
const small = new T.PerspectiveCamera(50, 16 / 9, .1, 1500), frame = $('corner'); let cornerOn = false;
function corner(k, W, HH, pr) {
  const on = !!seen && !seen.p && !watching && sim.downT === null && !sim.over && k > .02; if (on !== cornerOn) { cornerOn = on; frame.hidden = !on; document.body.classList.toggle('cornered', on); } if (!on) return;
  const s = getComputedStyle(frame), x = parseFloat(s.left), y = parseFloat(s.top), w = Math.round((side ? Math.max(W * .25, 190) : W * .44) * k), h = Math.round(w * 9 / 16); frame.style.width = w + 'px'; frame.style.height = h + 'px'; if (w < 8) return;
  small.position.copy(cams[0].p); small.lookAt(cams[0].l); small.updateMatrixWorld(); puffs.u.k.value = h * pr / (2 * Math.tan(small.fov * Math.PI / 360)); pass(small, x, HH - y - h, w, h, []);
}

// ---------- Controls: any device in any role, AI in the empty core roles ----------
const pend = {}, sightV = V(); let aiming = false, spray = false; // spray: the pilot has the water cannon on
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const busy = Crew.open || (mode === 'play' && !paused);
  if (busy && (Input.owns(e.code) || (e.code === 'Enter' && !Crew.open))) e.preventDefault();
  if (e.code === 'Escape' && Crew.open) back(); else if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play' && !Crew.open) pause(!paused); } if (e.code === 'KeyM') setSound(!opt.sound); if (e.code === 'F11') { e.preventDefault(); full(); }
  if (e.code !== 'Enter') Input.last = 'keys'; else if (Crew.open && document.activeElement === document.body) Crew.go();
  if (busy) Input.key(e.code, true, e.repeat);
  else { const k = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' }[e.code]; if (k) { e.preventDefault(); menuNav(k); } }
});
addEventListener('keyup', e => Input.key(e.code, false)); addEventListener('blur', () => { Input.clear(); if (mode === 'play' && !paused) pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !paused) pause(true); });
let padSeen = false;
function controls() {
  const { gone, came } = Input.poll(); for (const id of came) Crew.came(id);
  for (const id of gone) if (Crew.gone(id) && mode === 'play') { if (!paused) pause(true); $('pauseP').textContent = `${Input.name(id)} disconnected`; }
  document.body.classList.toggle('asleep', Input.wait); if (mode === 'title' && !Crew.open && Input.pads.length && !padSeen) { padSeen = true; Menu.focus($('go')); } if (!Input.pads.length) padSeen = false;
  if (mode === 'title') { const n = Input.pads.length, t = n ? n + (n > 1 ? ' controllers' : ' controller') : boxed() ? 'For controllers and full screen: tekcry.github.io/Rescue-Crew' : ''; if ($('padP').textContent !== t) $('padP').textContent = t; }
  for (const h of Input.hits.splice(0)) {
    if (Crew.open) Crew.hit(h);
    else if (mode === 'play' && !paused) { if (h.k === 'menu') pause(true); else if (h.id.startsWith('pad') && !Crew.members.has(h.id) && !Net.on) { if (Crew.drop(h.id)) badges(); } else if (['act', 'back', 'clip', 'center', 'top', 'flare', 'float'].includes(h.k) && Crew.members.has(h.id)) (pend[h.id] || (pend[h.id] = {}))[h.k] = true; }
    else if (h.id.startsWith('pad')) menuNav(h.k.replace('stick-', ''));
  }
}
// Some previews show the game in a frame that blocks controllers or full screen. The game's own page has neither limit.
const HOME = 'https://tekcry.github.io/Rescue-Crew/', boxed = () => Input.blocked || !document.fullscreenEnabled && window.top !== window;
function full() { if (boxed()) return void window.open(HOME, '_blank', 'noopener'); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then?.(() => screen.orientation?.lock?.('landscape')?.catch?.(() => {}))?.catch?.(() => { if (window.top !== window) window.open(HOME, '_blank', 'noopener'); }); }
{ const v = $('ver'), name = v.textContent; v.onclick = () => { v.textContent = v.textContent === name ? `${name}. ${View.facts}` : name; }; } // tap the version for what the screen reports
$('full').onclick = $('full2').onclick = full; if (!document.fullscreenEnabled && !boxed()) $('full').hidden = $('full2').hidden = true;
function menuNav(k) {
  if (k === 'menu' && mode === 'play') return pause(false); if (k === 'back' && mode === 'play') return pause(false);
  const box = !$('net').hidden ? $('net') : mode === 'play' ? $('pause') : mode === 'title' ? $('title') : $('end'), b = Menu.buttons(box), at = b.indexOf(Menu.at(b)); if (box === $('net') && k === 'back') return $('netBack').click(); if (b[at] === codeBox) return spelling(k); if (box === $('net') && ['up', 'down', 'left', 'right'].includes(k)) { Menu.move(box, k); if (Menu.at(b) === codeBox) { if (!codeBox.value) codeBox.value = 'AAAA'; codeBox.setSelectionRange(spell, spell + 1); } return; }
  const on = b[at]; if ((k === 'left' || k === 'right') && on?.classList.contains('opt')) { turnRow(on, k === 'left' ? -1 : 1); return Menu.focus(on); }
  if (mode === 'title' && at >= 0 && (k === 'up' || k === 'down')) return Menu.focus(b[at + (k === 'up' ? -1 : 1)] || on); // one list, even when a short screen shows it in two columns
  if (['up', 'down', 'left', 'right'].includes(k)) Menu.move(box, k); else if (k === 'act' || k === 'menu') (k === 'act' && at >= 0 ? b[at] : box.querySelector('.main:not([hidden])'))?.click();
}
const buzz = (at, strong, weak, ms) => { if (sim.fire) return; const d = at.own ? at : sim.nearest(tmp3.set(at.x, at.y, at.z)), id = Crew.bodies()[d.n]; if (!calm && id) Input.rumble(id, strong, weak, ms); }; // the swimmer it happened to
function rumble(role, strong, weak, ms) { const id = Crew.holder(role) || (role === 'winch' ? Crew.holder('pilot') : null); if (!calm && id) Input.rumble(id, strong, weak, ms); }
function input() {
  const H = r => { const id = Crew.holder(r); return Net.mine(id) ? id : null; }, away = r => !!Crew.holder(r) && !H(r), rest = { x: 0, y: 0, yaw: 0, up: 0, winch: 0 }, rd = r => H(r) ? Input.read(H(r)) : null, took = (r, k) => { const p = pend[H(r)]; return !!(p && p[k]); };
  let p = rd('pilot'); const w = rd('winch'), l = rd('lookout'), deck = l || w, toss = r => took(r, H(r) && H(r).startsWith('pad') ? 'back' : 'act'), full = Crew.bodies(), who = Crew.here(); if (!Net.on) who.forEach((id, k) => { if (id && k >= sim.swimmers.length) suitUp(); });
  if (sim.rig && p) { if (took('pilot', H('pilot') === 'touchP' || H('pilot').startsWith('pad') ? 'back' : 'act')) spray = !spray; if (!sim.tank || sim.onPad || sim.gunner) { if (spray && !sim.tank) sound.cue('dry'); spray = false; } } else spray = false;
  if (spray) p = { ...p, winch: 0, tilt: clamp((p.tilt || 0) + (p.dpad || 0) - (p.dpad === undefined ? p.winch || 0 : 0), -1, 1) }; // with the cannon running, the winch thumb aims it
  else if (p && !w && p.stick !== undefined) p = { ...p, winch: clamp(p.face + p.stick * (.35 + .65 * Math.abs(p.stick)), -1, 1), tilt: p.dpad, look: p.stick ? p.look * .4 : p.look }; // flying alone, the pilot's right thumb runs the winch: up and down reels, sideways looks round, and the D-pad looks up and down
  // The pilot flies by the nose. Swimmers and the light move the way their own camera faces.
  const by = (o, a) => { const c = Math.cos(a), n = Math.sin(a); return { x: o.x * c + o.y * n, y: o.y * c - o.x * n }; }, looks = [0, 1, 2, 3].map(() => []), front = paneOf[sim.focus.n];
  const crew = sim.swimmers.map((d, k) => { const id = who[k]; if (!id && (full[k] || Net.guest)) return { swim: { x: 0, y: 0 } }; if (!id) { mates[k].led = full.some(Boolean) || Crew.members.size > 0; const a = sim.as(d, () => mates[k].swimmer(sim)); return { ...a, swim: { x: a.x, y: a.y } }; } const s = Input.read(id), q = pend[id] || {}, pad = id.startsWith('pad'); looks[paneOf[k]].push(s); return { swim: by(s, view[paneOf[k]].a), grab: !!q.act, clip: !!q.clip, clipHold: !!s.clip, handL: !!s.handL, handR: !!s.handR, up: !!s.act, flare: !!(q.flare || (pad && q.top)), float: !!(q.float || (pad && q.back)) }; });
  const gm = sim.gunner, gi = gm && who[gm.n] ? Input.read(who[gm.n]) : null, gc = gm ? cams[gm.n + 1].c : cams[0].c; if (gi) looks[paneOf[gm.n]].push({ look: gi.x, tilt: -gi.y }); // either stick aims
  const jets = sim.rig && !!(gi ? gi.handR || gi.handL : spray || l && l.handR); aiming = !!(sim.rig && (gi || !gm && (p || l))); const i = { pilot: p ? { x: p.x, y: p.y, yaw: p.turn, up: p.lift } : away('pilot') || Net.guest ? rest : (mate.led = full.some(Boolean), mate.pilot(sim)), crew, help: toss('winch') || took('lookout', 'act'), light: !sim.rig && deck && by(deck, view[0].a), line: took('winch', 'clip') || (H('pilot') ? took('pilot', 'clip') : false), ring: !sim.onPad && (l ? took('lookout', 'act') : toss('winch')) };
  if (sim.rig) i.jet = aiming ? { on: jets, at: sim.sightFrom(gc.position, gc.getWorldDirection(sightV)) } : i.pilot.jet; i.winch = w ? -clamp((w.winch || 0) + w.lift, -1, 1) : away('winch') ? 0 : p ? -(p.winch || 0) : i.pilot.winch; if (!p && i.pilot.line) i.line = true; // the pilot runs the winch, unless someone took that seat
  if (p) looks[0].push(p); if (l) looks[0].push(l, sim.rig ? { tilt: l.tilt === undefined ? -(l.winch || 0) : 0 } : { look: l.turn }); if (w) looks[front].push(w); const sum = k => l => clamp(l.reduce((v, o) => v + (o[k] || 0), 0), -1, 1); turnTo = looks.map(l => ({ a: sum('look')(l), t: sum('tilt')(l) }));
  for (const id in pend) if (pend[id].center && Net.mine(id)) { const m = Crew.members.get(id); if (!m) continue; const n = m.role === 'swimmer' ? paneOf[m.body] : m.role === 'winch' ? front : 0, v = view[n], to = sim.camYaw - sim.yaw; v.A = v.a + Math.atan2(Math.sin(to - v.a), Math.cos(to - v.a)); v.T = 0; if (v.B !== undefined) { v.was = v.A; v.B = 0; } }
  for (const k in pend) delete pend[k]; return i;
}
function suitUp() { const d = sim.joinSwimmer(), f = new Figure(d); scene.add(f.g); figs.push(f); } // another swimmer joins
{ const at = new Map(); // drag on the picture with a finger or the mouse to look around
  canvas.addEventListener('pointerdown', e => { if (mode !== 'play' || paused) return; const v = !sim.fire && ease > .5 && rects().find(v => e.clientX >= v.x && e.clientX < v.x + v.w && e.clientY >= v.y && e.clientY < v.y + v.h); at.set(e.pointerId, [e.clientX, e.clientY, v ? v.i : 0]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; if (sim.fire) { stage.drag({ x: e.clientX, y: e.clientY }, e.clientX - p[0], e.clientY - p[1]); p[0] = e.clientX; p[1] = e.clientY; return; } const v = view[p[2]], k = 3.2 / Math.min(View.w, View.h); v.A -= (e.clientX - p[0]) * k; v.T = clamp(v.T + (e.clientY - p[1]) * k * .7, -.5, 1.1); p[0] = e.clientX; p[1] = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => at.delete(e.pointerId)); }
for (const el of document.querySelectorAll('.stick')) { const who = Input.touch[el.dataset.s], nub = el.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = el.getBoundingClientRect(), R2 = r.width / 2; let x = (e.clientX - r.left - R2) / R2, y = (e.clientY - r.top - R2) / R2; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } who.x = x; who.y = -y; nub.style.transform = `translate(${x * 32}px,${y * 32}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; who.x = who.y = 0; nub.style.transform = ''; };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); mv(e); e.preventDefault(); }); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
for (const el of document.querySelectorAll('[data-b]')) { const [id, k, v] = el.dataset.b.split(' '), off = () => { if (v && Input.touch[id][k] === +v) Input.touch[id][k] = 0; el.classList.remove('on'); }; el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); if (v) Input.touch[id][k] = +v; if (!v || k === 'act' || k === 'clip') Input.hit(id, k); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); }
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch'); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);

// ---------- Sound: real recordings throughout, bar the turbine's thin whine ----------
const sound = {
  start() { if (this.x) { this.x.resume(); return; } try { const x = this.x = new (window.AudioContext || webkitAudioContext)(), o = this.out = x.createGain(); o.gain.value = opt.sound ? .5 : 0; o.connect(x.destination); this.s = new Sounds(x, o); this.heli = new Rotor(x, o); this.score = new Score(x, o); this.score.volume(opt.music); } catch { this.x = null; } },
  cue(k, g = 1, far = 0) { if (this.x && opt.sound) this.s.cue(k, g * (sim.fire ? 1 : 1.5), far); }, // louder at sea, over the helicopter
  thunder(k = .7) { if (this.x && opt.sound) this.s.thunder(k); },
  update() {
    if (!this.x) return; const S = this.s, n = this.x.currentTime; this.score.follow(mode, paused, sim); if (sim.fire) { this.heli.vol.gain.setTargetAtTime(0, n, .1); stage.hear(S, mode === 'end' ? 0 : paused ? .5 : 1); return; }
    S.hush('wind gale rain pelt sea roar crackle jet run motor'); const on = mode === 'play' && !paused, live = on ? 1 : .3, w = bad(), W = sim.wind.length(), gale = clamp((W - 8) / 20, 0, 1), f = sim.focus.f.c, high = clamp(1 - Math.max(0, f.y - 3) / 45, .15, 1);
    S.set('wind', (.22 + W * .012) * live, .85 + W * .012, 700 + W * 90); S.set('gale', gale * .75 * live, .8 + gale * .4); S.set('rain', [.16, .26, .2][w] * live); S.set('pelt', [0, .12, .34][w] * live); S.set('sea', [.28, .42, .6][w] * high * live, [1, .85, .72][w]); this.heli.fly(sim, live);
    const T = sim.tanker, B = sim.focus.g && sim.focus.g.rig && sim.focus.g.bay, near = B ? 1 : T && !T.gone ? clamp(1.3 - Math.max(0, Math.abs(f.z - T.pos.z) - T.half + Math.abs(f.y - T.pos.y)) / 40, 0, 1) : 0, bend = near * clamp(B ? .25 + B.lean : T ? T.k * 1.6 : 0, 0, 1); if (on && bend > .08 && n > (this.bend || 0)) { this.bend = n + 3 + Math.random() * (9 - bend * 5); this.cue('strain', .4 + bend * .6, .2); }
    const fire = rigM ? rigM.near * live : 0; S.set('roar', fire * .9, .95 + .05 * Math.sin(n)); S.set('crackle', fire * .7); S.set('jet', sim.jetOn ? .3 * live : 0, 1.15); S.set('motor', on ? Math.min(.09, Math.abs(sim.reel) * .03) : 0, .7 + Math.abs(sim.reel) * .14, 1400);
    let rush = 0; const wade = d => d.wade || (d.wade = 0); for (const { d } of decks) if (d.water && !d.gone && d.water.f.live) { const F = d.water.f, l = d.local(f, tmp2), { S: Z, NX, NZ } = Rescue.WASH, i0 = Math.round(l.x / Z) + (NX >> 1), j0 = Math.round(l.z / Z) + (NZ >> 1); for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) if (i >= 0 && j >= 0 && i < NX && j < NZ) { const c = j * NX + i, h = F.h[c]; if (h > .02) rush = Math.max(rush, Math.min(1, F.speed(c) * Math.min(1, h * 3) / 5)); } } S.set('run', Math.max(rush * .5, Math.min(.35, wade(sim.focus) * 2)) * live, .9 + rush * .3);
    if (on) S.steps(sim.swimmers.filter(d => d.human || d === sim.focus), () => 'step', d => d.g && d.g.rig ? d.wade || 0 : 0);
  }
};
function setSound(v) { opt.sound = v; store.set('opt', opt); $('snd2').textContent = v ? 'Sound: on' : 'Sound: off'; if (sound.out) sound.out.gain.value = v ? .5 : 0; }

// ---------- HUD ----------
const hex = n => '#' + n.toString(16).padStart(6, '0');
const toast = m => { $('toast').textContent = m; }; // for screen readers only, never drawn
function event(e) {
  const d = sim.people.reduce((a, b) => b.f.c.distanceTo(e) < a.f.c.distanceTo(e) ? b : a), n = d.name;
  if (e.type === 'noring') return sound.cue('cloth'); if (e.type === 'line') { sound.cue('line'); rumble('pilot', 0, .3, 90); return; } if (e.type === 'snap') { sound.cue('part'); buzz(e, .5, .8, 180); return; }
  if (sim.rig && rigEvent(e)) return;
  if (e.type === 'shot') sound.cue('shot'); else if (e.type === 'pop') sound.cue('pop'); else if (e.type === 'caught2') sound.cue('ring'); else if (e.type === 'plunge') { const g = clamp(e.s / 18, .3, 1); sound.cue('plunge', g); for (let i = 0; i < 4; i++) puffs.splash(e.x + (Math.random() - .5) * .8, e.y, e.z + (Math.random() - .5) * .8, 2 + e.s * .22); buzz(e, .5 * g, .4, 200); }
  else if (e.type === 'grab') { toast(`Got ${n}`, 'good'); sound.cue('grab'); buzz(e, .4, .6, 180); } else if (e.type === 'aboard') { toast(`${n} is on board`, 'good'); sound.cue('aboard'); }
  else if (e.type === 'slip') { toast(`${n} fell!`, 'bad'); sound.cue('slip'); shake = 1; buzz(e, 1, .6, 500); }
  else if (e.type === 'strop') { sound.cue('strop'); buzz(e, 0, .3, 200); } else if (e.type === 'weak') { buzz(e, .2, .8, 250); } else if (e.type === 'hold') { sound.cue('hold'); buzz(e, 0, .3, 60); } else if (e.type === 'lurch') { const far = Math.hypot(e.x - sim.nearest(e).f.c.x, e.z - sim.nearest(e).f.c.z), on = !!sim.nearest(e).g && (sim.nearest(e).g.T || sim.nearest(e).g.rig && far < 45), g = e.s * (on ? 1 : clamp(1 - far / 110, .15, .5)); sound.cue('lurch', g, on ? 0 : far / 130); if (on) { shake = Math.max(shake, .9 * e.s); buzz(e, .7 * e.s, .4, 450); } } else if (e.type === 'climb') sound.cue('climb'); else if (e.type === 'clip') { sound.cue('clip'); buzz(e, 0, .4, 70); } else if (e.type === 'safe') { toast(`${n} is safe`, 'good'); sound.cue('back', .7); } else if (e.type === 'slam') { shake = 1.4; toast('Wave strike!', 'bad'); sound.cue('strike'); rumble('pilot', 1, 1, 600); rumble('winch', .7, .7, 400); for (let i = 0; i < 5; i++) puffs.splash(e.x + (Math.random() - .5) * 4, e.y - 1.5, e.z + (Math.random() - .5) * 6, 5); } else if (e.type === 'ring') sound.cue('ring'); else if (e.type === 'caught') { toast(`${n} has the ring`, 'good'); sound.cue('splash', .5); } else if (e.type === 'bang' || e.type === 'snap') { const far = Math.min(e.distanceTo ? e.distanceTo(sim.nearest(e).f.c) : tmp.set(e.x, e.y, e.z).distanceTo(sim.nearest(e).f.c), 90), g = clamp(1 - far / 75, .06, 1); if (e.type === 'snap') { sound.cue('lash', g, far / 90); } else { sound.cue('bang', g * Math.min(1.2, .5 + (e.s || 1) * .2), far / 90); for (let i = 0; i < 4; i++) puffs.add(e.x + (Math.random() - .5) * 3, e.y - 1.2, e.z + (Math.random() - .5) * 3, (Math.random() - .5) * 3, 1.5, (Math.random() - .5) * 3, .5, .7, 0xb9b0a2, { op: .5, grow: 2.5, drag: 2, grav: 1 }); if (far < 16) { shake = Math.max(shake, .5 * g); buzz(e, .5 * g, .3, 160); } } } else if (e.type === 'knock') { sound.cue('knock', .8); if (tmp.set(e.x, e.y, e.z).distanceTo(sim.nearest(e).f.c) < 1.5) { shake = Math.max(shake, .7); buzz(e, .8, .5, 260); } }
  else if (e.type === 'board' || e.type === 'slap') { const c = sim.nearest(e).f.c, far = Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z), k = clamp(1 - far / 75, 0, 1) * clamp(e.s / 2.6, .2, 1), up = e.type === 'slap' ? 1.35 : 1; if (k) { sound.cue('wave', k, far / 75); if (far < 22) { shake = Math.max(shake, .7 * k); buzz(c.x === undefined ? e : sim.nearest(e), .7 * k, .4, 320); } }
    if (far < 150) for (let j = 0; j < 9 + e.s * 5; j++) puffs.add(e.x + (Math.random() - .5) * 13, e.y + Math.random(), e.z + (Math.random() - .5) * 13, sim.wind.x * .3, (3 + Math.random() * 3.4 * Math.sqrt(e.s)) * up, sim.wind.z * .3, .5 + e.s * .1, 1.3 + Math.random() * .7, 0xf0fffa, { grav: 9, grow: 2.8, op: night ? .4 : .62, drag: .35 }); }
  else if (e.type === 'back') sound.cue('back'); else if (e.type === 'fade') { sound.cue('sigh'); buzz(e, 1, 1, 700); } else if (e.type === 'drown') { sound.cue('sigh'); shake = Math.max(shake, .5); }
  else if (e.type === 'lost') { toast(`${n} was lost`, 'bad'); sound.cue('sigh', .7); } else if (e.type === 'hit') { shake = Math.max(shake, .6); sound.cue('hull'); rumble('pilot', .7, .4, 150); } else if (e.type === 'crash') { shake = 1.6; sound.cue('crash'); puffs.splash(e.x, e.y - 1, e.z, 6); }
}
// The rig coming apart
function rigEvent(e) {
  const c = sim.nearest(e).f.c, n = Math.min(Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z), Math.hypot(e.x - sim.heli.pos.x, e.y - sim.heli.pos.y, e.z - sim.heli.pos.z)), k = clamp(1.05 - n / 150, .12, 1), r = () => Math.random() - .5, S = rigM.smoke, W = sim.wind;
  if (e.type === 'blast') { sound.cue('blast', k * clamp(e.s, .4, 1.3), clamp(n / 170, 0, .9)); shake = Math.max(shake, 1.3 * k * clamp(1.3 - n / 60, 0, 1)); if (n < 30) { rumble('pilot', .7 * k, .6, 380); buzz(sim.nearest(e), .8 * k, .6, 380); } flash = Math.max(flash, night ? .16 * k : .05); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 9; S.add(e.x + r(), e.y + r(), e.z + r(), Math.cos(a) * v, 2 + Math.random() * 8, Math.sin(a) * v, 1.5 + Math.random() * 1.4, .45 + Math.random() * .5, [0xffd070, 0xff8a24, 0xff5a14][i % 3], { grav: -2, grow: 2, drag: 2.4, op: .9 }); if (i < 14) S.add(e.x + r() * 3, e.y + 1, e.z + r() * 3, Math.cos(a) * v * .5, 3 + Math.random() * 4, Math.sin(a) * v * .5, 2.6, 5, 0x1c1d20, { grav: -.8, grow: 2.8, drag: 1, op: .6 }); if (i < 18) puffs.add(e.x, e.y, e.z, Math.cos(a) * v * 1.5, 5 + Math.random() * 8, Math.sin(a) * v * 1.5, .13, 1.5 + Math.random(), 0xffb347, { grav: 9, drag: .3 }); } return true; }
  if (e.type === 'collapse') { sound.cue('fall', k * 1.1, clamp(n / 190, 0, .9)); if (n < 70) { shake = Math.max(shake, 1.2 * k); rumble('pilot', .8 * k, .6, 700); buzz(sim.nearest(e), k, .7, 700); } for (let i = 0; i < 34 * e.s; i++) S.add(e.x + r() * 30, e.y + r() * 5, e.z + r() * 22, r() * 5, r() * 4, r() * 5, 2.6, 4.5, 0x57534e, { grav: .4, grow: 2.6, drag: 1, op: .45 }); return true; }
  if (e.type === 'plunder') { sound.cue('burst', k, clamp(n / 190, 0, .9)); for (let i = 0; i < 80 * e.s; i++) S.add(e.x + r() * 38, 1, e.z + r() * 28, r() * 9, 9 + Math.random() * 14, r() * 9, 2 + Math.random() * 1.6, 2.4 + Math.random() * 1.2, 0xe8f6f4, { grav: 9, grow: 2.4, drag: .3, op: night ? .4 : .7 }); return true; }
  if (e.type === 'panel') { sound.cue('plate', k, clamp(n / 170, 0, .9)); for (let i = 0; i < 10; i++) puffs.add(e.x + r() * 2.6, e.y, e.z + r() * 2.6, r() * 3, r() * 2, r() * 3, .12, 1.2, 0xff8a2a, { grav: 7 }); for (let i = 0; i < 6; i++) S.add(e.x + r() * 2, e.y, e.z + r() * 2, r() * 2, 1, r() * 2, 1.1, 2, 0x3a3734, { grav: 0, grow: 2.4, op: .5 }); return true; }
  if (e.type === 'spat') { const hot = e.s > 1; if (hot && Math.random() < .5) sound.cue('hiss', .5 * k); for (let i = 0; i < (hot ? 3 : 2); i++) (hot ? S : puffs).add(e.x + r() * 1.6, e.y + .3, e.z + r() * 1.6, W.x * .2 + r() * 3, hot ? 3 + Math.random() * 2 : 1.6 + Math.random() * 2, W.z * .2 + r() * 3, hot ? 1.1 : .22, hot ? 2.4 : .6, 0xeef6f6, { grav: hot ? -.6 : 9, grow: hot ? 3 : 1.6, drag: 1, op: hot ? night ? .22 : .42 : .6 }); return true; }
  if (e.type === 'scorch') { sound.cue('hiss', clamp(e.s * 1.5, .4, 1)); buzz(e, .5, .8, 200); return true; }
  if (e.type === 'dry') { sound.cue('dry'); return true; } return e.type === 'follow';
}
const tally = () => `${sim.saved}/${sim.people.length}`; // the count at the top and at the end
function roster() { const t = tally(), e = $('roster'); if (e.textContent !== t) e.textContent = t; }
// Who is doing what, in each player's colour
function badges() {
  const sea = !RESCUES[Crew.rescue].fire;
  const put = (id, l) => { const box = $(id); box.replaceChildren(); for (const k of l) { const m = Crew.badge(k), core = Crew.roles[k].ai; if (!m && !core) continue; const ids = Crew.holders(k); for (const id of ids.length ? ids : [null]) { const m = Crew.badge(k, id), e = document.createElement('span'); e.className = 'seat'; if (m) e.append(m); else { const a = document.createElement('span'); a.className = 'chip'; a.textContent = 'AI'; e.append(a); } e.append(Crew.roles[k].name); box.append(e); } } };
  put('who1', sea ? ['pilot'] : ['truck', 'firefighter']); put('who2', sea ? ['swimmer', 'winch', 'lookout'] : []); const P = Crew.members.has('touchP'), S = Crew.members.has('touchS'); $('pane1').classList.toggle('mine', P); $('pane2').classList.toggle('mine', S); document.body.classList.toggle('lone', P !== S);
}
const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  roster(); waits();
  if (sim.fire) { stage.asks(); return stage.hud(); } seaAsks();
  const y = sim.camYaw - view[0].a, c = Math.cos(y), s = Math.sin(y), rel = v => [v.x * c - v.z * s, v.x * s + v.z * c], [dx, dy] = rel(sim.heli.v), [wx, wy] = rel(sim.wind), k = v => clamp(v * 6, -30, 30);
  $('ball').setAttribute('transform', `translate(${k(dx)} ${k(dy)})`); $('windA').setAttribute('transform', `rotate(${Math.atan2(wx, -wy) * 57.3})`); $('fuel').setAttribute('stroke-dasharray', `${(sim.fuel / sim.fuelMax).toFixed(3)} 1`);
  if (sim.rig) { $('water').setAttribute('stroke-dasharray', `${sim.tank.toFixed(3)} 1`); const gm = sim.gunner, n = ease < .001 ? 5 : gm ? gm.n + 1 : 0, v = n === 5 ? { x: 0, y: 0, w: View.w, h: View.h } : pane(n), on = aiming && sim.jetAt && !sim.over && sim.downT === null; if (on) { tmp.copy(sim.jetAt).project(cams[n].c); aimer.style.transform = `translate(${v.x + v.w * (tmp.x * .5 + .5)}px,${v.y + v.h * (.5 - tmp.y * .5)}px) translate(-50%,-50%)`; } aimer.className = on && tmp.z < 1 ? 'on' + (sim.jetOn ? ' wet' : sim.tank ? '' : ' dry') : ''; }
  marks();
}
// Buttons on whatever a swimmer can use
function seaAsks() {
  Ask.begin(); if (!sim.over) Crew.here().forEach((id, k) => { const d = sim.swimmers[k]; if (!id || !d) return; const n = shown(k), c = cams[n].c, r = n === 5 ? { x: 0, y: 0, w: View.w, h: View.h } : pane(n); if (r.w < 60 || r.h < 60) return; Ask.show(id, sim.asks(d), r, a => { tmp.set(a.x, a.y, a.z).project(c); return tmp.z > 1 ? null : [tmp.x * .5 + .5, .5 - tmp.y * .5]; }); Ask.hands(id, d.mode === 'gun' ? [['use', 'Spray'], ['swap', 'Back to the door']] : d.mode === 'free' && !d.g && d.wet > .3 && d.own.fade === null ? [['mode', 'Rest on float'], ['swap', 'Flare']] : Orders.partner(id) ? [['order', 'Orders']] : [], r, performance.now() / 1000); }); { const id = Crew.holder('pilot'); if (!sim.over && id && Net.mine(id) && Orders.partner(id)) Ask.hands(id, [['order2', 'Orders']], ease < .001 ? { x: 0, y: 0, w: View.w, h: View.h } : pane(0), performance.now() / 1000); } Ask.end();
}
// The grip bar follows the swimmer.
const gripTags = [...document.querySelectorAll('.gripTag')];
// Seconds until a lost player is back, one number each
function waits() {
  const l = []; if (mode === 'play' && !sim.over) { if (sim.fire) Crew.bodies().forEach((id, i) => { const d = sim.crew[i]; if (id && d && d.own.mode === 'dead') l.push(['firefighter', id, d.own.back]); }); else { const p = Crew.holder('pilot'); if (p && sim.downT !== null) l.push(['pilot', p, sim.downT]); Crew.bodies().forEach((id, k) => { const d = sim.swimmers[k]; if (id && d && d.mode === 'dead') l.push(['swimmer', id, d.own.back]); }); } }
  const box = $('waits'), key = l.map(v => v[1]).join(); if (box.dataset.k !== key) { box.dataset.k = key; box.replaceChildren(...l.map(([r, id]) => { const e = document.createElement('span'), b = Crew.badge(r, id), n = document.createElement('b'); if (b) e.append(b); e.append(n); return e; })); } l.forEach((v, i) => { const n = box.children[i].lastChild, t = '' + Math.ceil(v[2]); if (n.textContent !== t) n.textContent = t; });
}
function marks() { stage?.tags.forEach(e => e.style.display = 'none'); stage?.cuts.forEach(e => e.style.display = 'none');
  const put = (e, k, p, up2, show, m) => { const n = shown(k), c = cams[n].c, v = n === 5 ? { x: 0, y: 0, w: View.w, h: View.h } : pane(n); tmp.set(p.x, p.y + up2, p.z).project(c); if (!show || tmp.z > 1 || Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > .96) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${v.x + v.w * (tmp.x * .5 + .5) + m}px,${v.y + v.h * (.5 - tmp.y * .5)}px) translate(-50%,-100%)`; };
  gripTags.forEach((e, k) => { const d = sim.swimmers[k]; if (!d || seen && !seen.s[k]) { e.style.display = 'none'; return; } const g = d.own.grip, u = e.firstElementChild; u.style.width = g * 100 + '%'; u.className = g < .3 ? 'hot' : ''; if (d.own.fade !== null) { u.style.width = d.own.fade / 15 * 100 + '%'; u.className = 'hot fade'; } put(e, k, d.f.c, -.1, !sim.over && d.mode !== 'dead' && (d.mode === 'off' || d.mode === 'held' || g < 1), 46); });
}

// ---------- Screens ----------
function showScreen(m) { mode = m; Ask.clear(); document.body.dataset.mode = m; layout(); }
function start(o = {}) { if (Net.guest && !o.net) return; Crew.show(false); spray = false; apart = ease = 0; wide = false; sound.start(); paused = false; $('pause').hidden = true; mate = new Mate(); mates = [0, 1, 2].map(() => new Mate()); const net = o.net; delete o.net; const n = net ? net.n : Crew.bodies(true).filter(Boolean).length, seed = net ? net.seed : Math.random() * 4294967296 >>> 0; Input.hits.length = 0; for (const k in pend) delete pend[k]; if (Net.host) Net.begin({ seed, n }); Dice.seed(seed); acc = 0; ticks = 0; slip(false); if (onFire()) { load(new Fire.FireSim(opt.weather, { crew: ['truck', ...Array(Math.max(1, n)).fill('firefighter')], ...o })); badges(); showScreen('play'); canvas.focus(); toast('Fire'); return; } load(new Sim(opt.weather, { hold: opt.hold, mission: opt.mission, swimmers: Math.max(1, n), ...o })); view = fresh4(); turnTo = fresh4(); badges(); showScreen('play'); canvas.focus(); toast('Mayday. ' + RESCUES[opt.mission].name); }
function title() { Orders.clear(); if (Net.host && Net.busy) { Net.busy = false; for (const c of Net.peers.values()) c.live = false; Net.all({ t: 'back' }); Net.lobby(false); for (const m of Crew.members.values()) m.ready = false; } $('held').hidden = true; cornerOn = false; $('corner').hidden = true; document.body.classList.remove('nopilot', 'single', 'cornered'); seen = null; Crew.show(false); paused = false; $('pause').hidden = true; load(onFire() ? Object.assign(new Fire.FireSim(opt.weather, { front: true }), { demo: true }) : new Sim(opt.weather, { demo: true, hold: true, mission: opt.mission })); showScreen('title'); }
function pause(v) { paused = v; Orders.clear(); Net.freeze(v); $('pauseP').textContent = ''; $('pause').hidden = !v; if (v) (Input.last === 'pad' ? Menu.focus($('resume')) : $('resume').focus()); }
function crew() { room(); $('mute').hidden = !!sound.x && sound.x.state === 'running'; Crew.show(true, mode === 'play'); $('pause').hidden = true; }
function back() { Crew.show(false); if (mode === 'play') pause(true); else if (mode === 'title') { if (Net.guest) Net.leave(); $('go').focus(); } }
Crew.onBack = back; Crew.onGo = () => { badges(); if (Crew.playing && mode === 'play') { pause(false); canvas.focus(); } else start(); };
function finish() { Orders.clear();
  const n = sim.people.length, s = sim.saved, why = sim.over; showScreen('end'); sound.score?.finish(s && why !== 'crew');
  $('endT').textContent = tally() + ' rescued';
  const order = Object.keys(WEATHER), nx = order[order.indexOf(opt.weather) + 1], won = s === n; $('next').hidden = !(won && nx); if (nx) { $('next').textContent = 'Next: ' + (onFire() ? Fire.LEVELS : WEATHER)[nx].name; $('next').onclick = () => { pick(nx); title(); crew(); }; }
  if (won) { const b = store.get('best', {}); const bk = opt.mission + ' ' + opt.weather; const mark = sim.fire ? -sim.t : sim.fuel; if (!(b[bk] >= mark)) { b[bk] = mark; store.set('best', b); } } const first = $('next').hidden ? $('again') : $('next'); if (Input.last === 'pad') Menu.focus(first); else first.focus();
}
function music() { $('mus').textContent = 'Music: ' + opt.music; sound.start(); sound.score?.volume(opt.music); }
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { sound.start(); $('mute').hidden = true; }, true); // browsers only allow sound after a click or key press, a controller does not count
// The title menu: one setting a row, left and right change it. Rows that do not apply to the rescue are left out.
const level = w => (onFire() ? Fire.LEVELS : WEATHER)[w].name.replace(' storm', ''), ORDER = Object.keys(WEATHER);
const ROWS = {
  mission: { all: () => Object.keys(RESCUES), say: v => RESCUES[v].name, set: v => { rescue(v); title(); } },
  weather: { all: () => ORDER, say: v => level(v), pips: v => ORDER.indexOf(v) + 1, set: v => { pick(v); title(); } },
  time: { all: () => ['day', 'night'], say: v => v === 'night' ? 'Night' : 'Day', on: () => !onFire(), set: v => clockTo(v) },
  hold: { all: () => [true, false], say: v => v ? 'Assisted' : 'Full control', on: () => !onFire(), set: v => hold(v) }
};
function rows() { for (const e of document.querySelectorAll('.opt')) { const r = ROWS[e.dataset.o], v = opt[e.dataset.o], n = r.pips?.(v); e.hidden = !!r.on && !r.on(); e.children[2].firstElementChild.textContent = r.say(v); if (n) [...e.querySelectorAll('u')].forEach((u, i) => u.className = i < n ? 'on' : ''); e.setAttribute('aria-label', `${e.firstElementChild.textContent}: ${r.say(v)}`); } }
function turnRow(e, s) { const r = ROWS[e.dataset.o], l = r.all(); r.set(l[(l.indexOf(opt[e.dataset.o]) + s + l.length) % l.length]); rows(); }
document.querySelectorAll('.opt').forEach(e => e.onclick = v => { const b = e.getBoundingClientRect(), a = e.children[1].getBoundingClientRect(); turnRow(e, v.detail && v.clientX < (a.right + b.left + b.width * .5) / 2 && v.clientX > a.left - 12 ? -1 : 1); });
function pick(w) { opt.weather = w; store.set('opt', opt); setTime(onFire() ? 'night' : opt.time); rows(); }
function rescue(m) { opt.mission = m; Crew.turn(m); document.body.classList.toggle('fire', onFire()); setTime(onFire() ? 'night' : opt.time); store.set('opt', opt); rows(); }
function clockTo(t) { opt.time = t; store.set('opt', opt); setTime(onFire() ? 'night' : t); rows(); } // a building fire is always at night
function hold(v) { opt.hold = v; store.set('opt', opt); rows(); }
const TURN = { slow: .65, normal: 1, fast: 1.5 }; function lookAt(v) { opt.look = TURN[v] ? v : 'normal'; store.set('opt', opt); $('lookB').textContent = 'Look speed: ' + opt.look; if (stage) stage.turn = TURN[opt.look]; }
$('lookB').onclick = () => { const l = Object.keys(TURN); lookAt(l[(l.indexOf(opt.look) + 1) % 3]); };
function camera(v) { opt.view = v; delete opt.cam; store.set('opt', opt); $('camB').textContent = v === 'free' ? 'Camera: free' : 'Camera: follows'; }
$('camB').onclick = () => camera(opt.view === 'free' ? 'follow' : 'free');
$('mus').onclick = () => { const l = ['low', 'medium', 'off']; opt.music = l[(l.indexOf(opt.music) + 1) % 3]; store.set('opt', opt); music(); }; $('go').onclick = crew; $('crewGo').onclick = e => Crew.go(e.pointerType === 'touch'); $('crewBack').onclick = back; $('crewHelp').onclick = () => { Crew.help = !Crew.help; Crew.draw(); }; $('swap').onclick = $('swap2').onclick = () => { if (mode === 'end') title(); crew(); }; $('again').onclick = () => start(); $('home').onclick = $('home2').onclick = () => { if (Net.guest) Net.leave(); else title(); }; $('resume').onclick = () => { pause(false); canvas.focus(); }; $('restart').onclick = () => start(); $('pz').onclick = () => pause(true); $('snd2').onclick = () => { sound.start(); setSound(!opt.sound); };

// ---------- Online ----------
// The host's steps: everyone's controls together, sent on exactly as they are used here
let ticks = 0; const inputs = () => sim.fire ? stage.input(pend) : input();
const take = i => { if (i.jet?.at) i.jet.at = V(i.jet.at.x, i.jet.at.y, i.jet.at.z); if (i.hum) sim.crew.forEach((d, k) => { d.human = i.hum[k]; }); sim.remember(); sim.step(i); if (++ticks % 60 === 0) { const F = new Float64Array(1), U = new Uint32Array(F.buffer); let h = Dice.state | 0; for (const d of sim.fire ? [...sim.crew, ...sim.people] : sim.dolls) for (const v of [d.f.c.x, d.f.c.y, d.f.c.z]) { F[0] = v; h = Math.imul(h ^ U[0], 16777619) ^ Math.imul(U[1], 2246822519); } return h; } };
function lead(dt) { acc = Math.min(acc + dt, DT * 5); while (acc >= DT) { const w = inputs(); if (sim.fire) w.hum = sim.crew.map(d => !!d.human); const i = Net.merge(w), copy = i.jet?.at ? { ...i, jet: { ...i.jet, at: { ...i.jet.at } } } : i, s = take(i); Net.step(copy, s); acc -= DT; } Net.flush(); }
function follow(dt) {
  if (!Net.frozen) { const w = inputs(), i = {}, h = {}, put = (k, o, edges) => { const c = { ...o }; for (const e of edges) { if (c[e]) (h[k] || (h[k] = {}))[e] = true; delete c[e]; } (i.crew || (i.crew = {}))[k] = c; };
    if (sim.fire) stage.who.forEach((id, k) => { if (id && w.crew[k]) put(k, w.crew[k], ['act', 'lift', 'swap', 'mode']); });
    else { const L = r => Net.mine(Crew.holder(r)); if (L('pilot')) i.pilot = w.pilot; if (L('winch') || L('pilot') && !Crew.holder('winch')) i.winch = w.winch; if (L('lookout') || L('winch')) i.light = w.light; if (aiming) i.jet = w.jet; for (const k of ['line', 'help', 'ring']) if (w[k]) (h.x || (h.x = {}))[k] = true; Crew.here().forEach((id, k) => { if (id && w.crew[k]) put(k, w.crew[k], ['grab', 'clip', 'flare', 'float']); }); if (Net.spotOut) i.spot = Net.spotOut; }
    Net.give(paused ? {} : i, paused ? {} : h); }
  const [n, left] = Net.due(acc + dt, DT); acc = left; for (let k = 0; k < n; k++) { const [i, sum] = Net.queue.shift(), s = take(i); if (sum !== undefined && s !== sum) slip(true); }
}
function slip(v) { Net.slipped = v; $('held').hidden = !(v || Net.frozen); $('held').textContent = v ? 'Out of step with the host. Restart the rescue' : 'Paused'; }
let sent = '';
function online() { // tell the others when the settings or the seats change
  if (!Net.up) { sent = ''; return; } const key = Net.host ? JSON.stringify([Net.opt(), [...Crew.members].map(([id, m]) => [id, m.role, m.n, m.ready, m.body])]) : JSON.stringify([...Crew.members].filter(([id]) => Net.mine(id)).map(([id, m]) => [id, m.role, m.ready]));
  if (key === sent) return; sent = key; Net.host ? Net.lobby() : Net.claim();
}
Net.opt = () => ({ mission: opt.mission, weather: opt.weather, time: opt.time, hold: !!opt.hold });
Net.onMine = (k, l) => { if (mode === 'play' && !Crew.open) l = l.filter(([id, r]) => Crew.members.has(k + '/' + id) || !Crew.full(r) && (!Crew.roles[r].max || Crew.bodies().filter(Boolean).length < (sim.fire ? sim.crew.length - 1 : sim.swimmers.length))); Crew.theirs(k, l); if (mode === 'play') { Crew.bodies(); badges(); } };
Net.onLobby = (m, first) => {
  if (opt.mission !== m.opt.mission) rescue(m.opt.mission); pick(m.opt.weather); hold(m.opt.hold); clockTo(m.opt.time); if (first) { Crew.members.clear(); sent = '[]'; }
  const own = [...Crew.members].filter(([id]) => Net.mine(id)), old = m.ack !== Net.seq && !first, pre = Net.me + '/', l = m.l.map(([id, o]) => [id.startsWith(pre) ? id.slice(pre.length) : id, o]).filter(([id]) => !old || !Net.mine(id)); if (old) l.push(...own); else if (!first) sent = JSON.stringify(l.filter(([id]) => Net.mine(id)).map(([id, o]) => [id, o.role, o.ready])); for (const [id, o] of l) { const w = own.find(([i]) => i === id); if (w && w[1].low) o.low = true; }
  Crew.members.clear(); for (const [id, o] of l) Crew.members.set(id, o); if (first) { $('net').hidden = true; if (mode !== 'title') title(); crew(); } room(); Crew.draw(); if (mode === 'play') badges();
};
Net.onGo = m => { start({ net: m }); }; Net.onBack = () => { title(); crew(); }; Net.onFreeze = v => { $('held').hidden = !v && !Net.slipped; if (v) $('held').textContent = 'Paused'; }; Net.onRoom = () => { if (Net.host && Net.me) $('net').hidden = true; room(); }; Net.onNote = t => { $('netP').textContent = t; };
Net.onEnd = t => { for (const id of [...Crew.members.keys()]) if (!Net.mine(id)) Crew.members.delete(id); sent = ''; $('held').hidden = true; document.body.classList.remove('online', 'nopilot', 'single'); seen = null; const wait = !$('net').hidden; if (mode !== 'title' || Crew.open) { title(); } room(); if (t) { $('net').hidden = false; $('netP').textContent = t; } else if (!wait) $('net').hidden = true; };
function room() { document.body.classList.toggle('guest', Net.guest && !!Net.me); $('goNet').textContent = Net.up ? 'Online: ' + Net.code : 'Online'; const W = (onFire() ? Fire.LEVELS : WEATHER)[opt.weather].name; $('room').textContent = Net.up ? Net.guest ? Net.busy && mode === 'title' ? 'Rescue in progress' : `${RESCUES[opt.mission].name}, ${W}` : 'Code: ' + Net.code : ''; $('netOn').hidden = !Net.up; $('netOff').hidden = Net.up; $('netC').textContent = Net.code; }
// Orders to an AI partner: what js/orders.js needs to know about the game
Orders.game = {
  get s() { return sim; }, get stage() { return stage; }, get night() { return night; }, get live() { return mode === 'play' && !paused && !Crew.open && !sim.over; }, hand: to => sim.fire ? stage.ai[to] : to === 'pilot' ? mate : mates[to],
  eye(id) { if (sim.fire) { const p = stage.paneOf(stage.ids().indexOf(id)); return p ? { c: stage.cams[p.lead].c, r: { x: p.r.x * View.w, y: p.r.y * View.h, w: p.r.w * View.w, h: p.r.h * View.h } } : null; } const m = Crew.members.get(id); if (!m) return null; const n = m.role === 'swimmer' ? shown(m.body) : ease < .001 ? 5 : 0; return { c: cams[n].c, r: n === 5 ? { x: 0, y: 0, w: View.w, h: View.h } : pane(n) }; }
};
Net.onOrder = (to, o) => Orders.obey(to, o); Net.onSay = (to, text) => Orders.reply(to, text);
const codeBox = $('code'); codeBox.oninput = () => { codeBox.value = codeBox.value.toUpperCase().replace(/[^A-Z]/g, ''); }; codeBox.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('netJoin').click(); }; codeBox.onkeyup = e => e.stopPropagation();
const goJoin = () => { sound.start(); Net.join(codeBox.value); }; $('goNet').onclick = () => { room(); $('netP').textContent = ''; $('net').hidden = false; Menu.focus($(Net.up ? 'netBack' : 'netHost')); }; $('netHost').onclick = () => Net.open(); $('netJoin').onclick = goJoin; $('netBack').onclick = () => { if (Net.on && !Net.up) Net.leave(); $('net').hidden = true; Menu.focus($('goNet')); }; $('netLeave').onclick = () => { Net.leave(); $('net').hidden = true; room(); }; addEventListener('pagehide', () => { if (Net.on) Net.peer?.destroy(); });
// A controller spells the code: up and down change a letter, left and right move along
let spell = 0; function spelling(k) { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ', c = codeBox.value.padEnd(4, 'A').split(''); if (k === 'up' || k === 'down') { c[spell] = L[(L.indexOf(c[spell]) + (k === 'up' ? 1 : L.length - 1)) % L.length]; codeBox.value = c.join(''); } else if (k === 'left' || k === 'right') { if (k === 'left' && !spell) return Menu.focus($('netHost')); if (k === 'right' && spell === 3) return Menu.focus($('netJoin')); spell += k === 'left' ? -1 : 1; codeBox.value = c.join(''); } else return goJoin(); codeBox.setSelectionRange(spell, spell + 1); }

// ---------- Loop ----------
let last = 0, acc = 0, clock = 0, slow = 0, frames = 0;
function advance(dt) {
  if (Math.abs(dt - DT) < .0025) dt = DT; // steady 60 Hz screens get exactly one step a frame
  const live = !paused || Net.guest; if (live && mode === 'play' && Net.guest) follow(dt); else if (live && mode === 'play' && Net.host) lead(dt); else if (live) { acc = Math.min(acc + dt, DT * 5); while (acc >= DT) { let i; if (sim.fire) { i = stage.input(pend); if (mode === 'title' && sim.over && sim.overT > 5) return title(); } else if (mode === 'play') { i = input(); } else i = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, swim: { x: 0, y: 0 }, winch: mode === 'title' ? clamp((sim.tanker ? 6 : sim.wx.base ? 6 : 9) - sim.L, -1, 1) : 0 }; if (globalThis.__bot && mode === 'play' && !sim.fire) i = globalThis.__bot(sim); sim.remember(); sim.step(i); acc -= DT; } } if (live) { clock += dt; mix = clamp(acc / DT, 0, 1); const undo = sim.blend(mix); sim.fire ? stage.draw(dt, clock) : draw(dt, clock); if (mode === 'play') { hud(); Orders.draw(); } undo(); if (mode === 'play') { if (sim.over && sim.overT > (sim.over === 'crash' ? 3.5 : 1.8)) finish(); } }
}
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; controls(); Orders.update(); online(); advance(dt); sound.update(); if (!paused || Net.guest || frames < 3 || stale) { render(); if (stale) stale--; } frames++;
  if (!paused && document.visibilityState === 'visible') { slow = slow * .95 + (dt > .024 ? 1 : 0) * .05; if (slow > .8 && quality > .7 && frames > 60) { quality *= .82; R.setPixelRatio(quality); layout(); render(); slow = .3; } } // keep it smooth on slower machines
  requestAnimationFrame(tick);
}
rescue(opt.mission); pick(opt.weather); hold(opt.hold); clockTo(opt.time === 'night' ? 'night' : 'day'); camera(opt.view); lookAt(opt.look); setSound(opt.sound); if (onFire()) title(); else { load(sim); showScreen('title'); } const hot = window.claude?.hot;
hot?.snapshot?.(() => mode === 'play' && !sim.over ? { run: { crew: [...Crew.members].map(([id, m]) => [id, m.role]), w: opt.weather, h: opt.hold, m: opt.mission, safe: sim.people.filter(p => p.state === 'safe').map(p => p.name), saved: sim.people.filter(p => p.state === 'aboard').map(p => p.name), fuel: sim.fuel } } : {});
const boot = d => { if (d?.run && WEATHER[d.run.w]) { opt.weather = d.run.w; opt.hold = d.run.h; if (RESCUES[d.run.m]) rescue(d.run.m); pick(d.run.w); hold(d.run.h); for (const [id, role] of d.run.crew || []) Crew.join(id, role); start({ saved: d.run.saved, safe: d.run.safe, fuel: d.run.fuel }); pause(true); } }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
$('mus').textContent = 'Music: ' + opt.music; $('loading').remove(); globalThis.__game = { sound, set: (m, w) => { rescue(m); pick(w); }, lamp: () => lamp, get stage() { return stage; }, controls, get sim() { return sim; }, get ease() { return ease; }, info: R.info, start, advance, render, pass, title, get view() { return view; }, get panes() { return ease < .001 ? [] : rects(); }, paneOf, cams, beacons }; requestAnimationFrame(tick);
}
