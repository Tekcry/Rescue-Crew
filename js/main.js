// Rescue Crew - game loop, shared camera, sound, HUD and screens
{
const { Sim, WEATHER, DT, LMIN, clamp } = Rescue, { Figure, V, PAL } = Art, $ = i => document.getElementById(i), T = THREE;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rescue-crew.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rescue-crew.' + k, JSON.stringify(v)); } catch {} } };
let opt = { weather: 'storm', hold: true, sound: true, music: 'low', time: 'day', view: 'free', mission: 'trawler', craft: 'heli', ...store.get('opt', {}) }; if (!WEATHER[opt.weather]) opt.weather = 'storm'; if (!RESCUES[opt.mission]) opt.mission = 'trawler';
let sim, mode = 'title', paused = false, figs = [], mate = new Mate(), mates = [new Mate(), new Mate(), new Mate()]; Crew.store = store;

// ---------- Scene ----------
const canvas = $('view'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(PAL.fog); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
const scene = new T.Scene(); scene.fog = new T.FogExp2(PAL.fog, Art.FOG);
const hemi = new T.HemisphereLight(0xd5eef2, 0x2c6673, 1.75), sun = new T.DirectionalLight(0xfff1d8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 150 }); sun.shadow.bias = -.004; sun.shadow.normalBias = .09; scene.add(hemi, sun, sun.target);
sim = new Sim(opt.weather, { demo: true, hold: true, mission: RESCUES[opt.mission].fire ? 'trawler' : opt.mission, craft: RESCUES[opt.mission].only || opt.craft });
const sky = Art.skyDome(), sea = Art.ocean(sim.sea), rain = Art.rain(), puffs = new Art.Puffs(1300), H = Art.helicopter(), Bt = Art.lifeboat(), wrecks = [0, 1, 2].map(() => Art.wreck()); scene.add(sky.m, sea.m, rain.m, puffs.m, H.g, Bt.g, ...wrecks.map(w => w.g)); let decks = [], boxes = Art.cargo(90), mix = 1; scene.add(boxes.g);
const spot = new T.SpotLight(0xfff0c4, 55, 70, .2, .25, 1.15); scene.add(spot, spot.target);
const cone = new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { o: { value: .1 } }, vertexShader: 'varying vec3 n,v;varying float l;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;l=-position.y;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float o;varying vec3 n,v;varying float l;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(1.,.95,.81,o*smoothstep(.0,.55,f)*(1.25-l)*smoothstep(1.5,6.,length(v)));}' })); cone.renderOrder = 5; cone.onBeforeRender = () => { cone.material.uniforms.o.value = cone.material.opacity; cone.material.uniformsNeedUpdate = true; }; // no hard outline, so rain and haze seem to carry the light
 scene.add(cone);
const flares = [0, 1, 2].map(() => ({ g: Art.glow('#ff4a32', 5), m: Art.mesh(Art.rod(.045, .34), 0xd8332a, { line: false }), p: V(), lit: 1 })), flareL = new T.PointLight(0xff3a22, 60, 26, 1.6); scene.add(flareL, ...flares.flatMap(f => [f.g, f.m])); const lampGlow = Art.glow('#fff0c0', 1.6); scene.add(lampGlow);
const ropeM = new T.InstancedMesh(Art.rod(.036, 1, .036, 6), Art.toon(0xffe27a), 16); ropeM.frustumCulled = false; scene.add(ropeM); const hookM = Art.mesh(new T.TorusGeometry(.11, .04, 8, 14), 0xdfe6ea); scene.add(hookM);
const lineM = new T.InstancedMesh(Art.rod(.018, 1, .018, 5), Art.toon(0xff5a1f), 12), bagM = Art.mesh(new T.CylinderGeometry(.1, .13, .34, 10), 0xff5a1f); lineM.frustumCulled = false; scene.add(lineM, bagM); // the guide line and its weighted bag
const bolt = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, fog: false })); bolt.frustumCulled = false; scene.add(bolt);
// Each swimmer's own float, and the flares they send up
const floats = [0, 1, 2].map(() => { const m = Art.junk('ring'); m.visible = false; scene.add(m); return { m, k: 0 }; }), shells = [0, 1, 2, 3].map(() => { const c = Art.chute(), g = Art.glow('#ff5a3a', 6), l = Art.glow('#fff1d0', 2.4); c.g.visible = g.visible = l.visible = false; scene.add(c.g, g, l); return { c, g, l }; }), shellL = new T.PointLight(0xff6a48, 0, 160, 1.1); scene.add(shellL);
let junkM = [], night = false;
const beacons = Array.from({ length: 14 }, () => { const g = Art.glow('#eaffb0', 1.3); g.visible = false; scene.add(g); return g; }); // the little lights on life vests
const lineMatBack = () => { const u = Art.lineMat.uniforms; u.q.value = Art.FOG; u.f.value.setHex(Art.time(night, onFire() ? 0 : bad() / 2), T.LinearSRGBColorSpace); };
const BAD = { squall: 0, storm: 1, monster: 2 }, bad = () => BAD[opt.weather] || 0; // how rough the weather is
function setTime(t) { night = t === 'night'; const w = onFire() ? 0 : bad(); rain.level(w); stage?.setTime(night); const f = Art.time(night, w / 2); R.setClearColor(new T.Color().setHex(f, T.LinearSRGBColorSpace)); scene.fog.color.setHex(f); if (sim.fire) stage?.setTime(night); hemi.color.setHex(night ? 0x7f9fc9 : 0xd5eef2); hemi.groundColor.setHex(night ? 0x0c1c2c : 0x2c6673); sun.color.setHex(night ? 0xa9c6ff : 0xfff1d8); sun.intensity = night ? .75 - w * .12 : 2.3 - w * .55; spot.intensity = night ? 150 : 55; cone.material.opacity = night ? .11 : .075; }

let stage = null; const onFire = () => !!RESCUES[opt.mission].fire; // the fire rescue has its own scene, built the first time it is picked
function load(s) {
  document.body.classList.toggle('fire', !!s.fire); if (s.fire) { sim = s; if (!stage) { stage = new FireStage(R, sound); } stage.setTime(night); stage.load(s, !!s.demo); roster(); return; } if (stage) { lineMatBack(); }
  sim = s; decks.forEach(d => { scene.remove(d.a.g); d.a.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }); decks = s.decks.map(d => { const a = d.raft ? Art.raft() : Art[d.kind](d); scene.add(a.g); return { d, a }; }); flares.forEach(f => f.lit = 1); figs.forEach(f => scene.remove(f.g)); junkM.forEach(m => scene.remove(m)); figs = s.dolls.map(d => { const f = new Figure(d); scene.add(f.g); return f; }); junkM = s.junk.map(j => { const m = Art.junk(j.kind); scene.add(m); return m; }); sea.setSea(s.sea); cams.forEach(c => { c.fresh = true; c.pull = 1; }); far.fill(false); heads = []; share.fill(0); paneOf.fill(0); roster();
}

// ---------- Cameras: one shared view that peels apart when swimmers go out, and closes up again ----------
// 0 pilot, 1 to 3 swimmers, 4 title, 5 shared. At ease = 0 every pane is a slice of one picture, so the joins are invisible.
// Swimmers close to each other share a pane. One who swims off gets their own, which grows out of the same column.
const cams = [0, 1, 2, 3, 4, 5].map(() => ({ c: new T.PerspectiveCamera(55, 1, .1, 1500), p: V(), l: V(), bp: V(), bl: V(), mp: V(), ml: V(), fresh: true, pull: 1, wide: 0 })), fresh4 = () => [0, 1, 2, 3].map(() => ({ a: 0, t: 0, A: 0, T: 0 })); let side = true, wide = false, apart = 0, ease = 0, view = fresh4(), turnTo = fresh4();
let over = 0, heads = []; const SPLIT_TIME = 1.1, far = [false, false, false], share = [0, 0, 0], paneOf = [0, 0, 0], smooth = v => v * v * v * (v * (v * 6 - 15) + 10), near2 = () => sim.boatmode ? [15, 12] : [9.5, 7.5];
function layout() {
  const w = innerWidth, h = innerHeight; document.documentElement.style.setProperty('--z', clamp(Math.min(w / 1280, h / 720), 1, 3).toFixed(3)); side = w > h * 1.05; document.body.classList.toggle('side', side); R.setSize(w, h, false);
}
// Where each pane is on the screen, measured from the top left: the pilot's half, then the swimmers' half cut into shares
function rects() {
  const W = innerWidth, HH = innerHeight, g = share.map(smooth), sum = g.reduce((a, b) => a + b, 0) || 1, l = [{ i: 0, x: 0, y: 0, w: side ? W / 2 : W, h: side ? HH : HH / 2, f: 1 }]; let at = 0;
  g.forEach((v, k) => { const f = v / sum; if (f < .004) return; l.push(side ? { i: k + 1, x: W / 2, y: at * HH, w: W / 2, h: f * HH, f } : { i: k + 1, x: at * W, y: HH / 2, w: f * W, h: HH / 2, f }); at += f; }); return l;
}
const pane = i => rects().find(v => v.i === i) || rects()[0], shown = k => ease < .001 ? 5 : paneOf[k]; // which camera a swimmer's player is looking through
function parting(dt) {
  const h = sim.heli.pos, sw = sim.swimmers, [out, back] = near2(), was = [...paneOf]; for (const d of sw) { const n = d.mode === 'dead' ? 0 : d.f.c.distanceTo(h); if (n > out) far[d.n] = true; else if (n < back) far[d.n] = false; }
  wide = sw.some(d => far[d.n]); const gap = (a, b) => sw[a].f.c.distanceTo(sw[b].f.c);
  if (wide) { // who leads a pane, and who is close enough to share it
    const old = heads; heads = []; for (const k of old) if (far[k] && !heads.some(j => gap(j, k) < 6)) heads.push(k);
    for (const d of sw) { const k = d.n; if (!far[k]) { paneOf[k] = 0; continue; } if (heads.includes(k)) { paneOf[k] = k + 1; continue; } const j = heads.find(j => gap(j, k) < (was[k] === j + 1 || old.includes(k) ? 9 : 6)); if (j === undefined) { heads.push(k); paneOf[k] = k + 1; } else paneOf[k] = j + 1; }
    if (apart === 0) share.forEach((_, k) => share[k] = heads.includes(k) ? 1 : 0); else share.forEach((v, k) => share[k] = clamp(v + (heads.includes(k) ? dt : -dt) / SPLIT_TIME, 0, 1));
    for (const d of sw) if (paneOf[d.n] !== was[d.n] && paneOf[d.n] === d.n + 1 && share[d.n] < .05 + (apart === 0 ? 1 : 0)) { Object.assign(view[d.n + 1], view[was[d.n]]); if (apart > 0) cams[d.n + 1].fresh = true; }
  } else paneOf.fill(0);
  apart = clamp(apart + (wide ? dt : -dt) / SPLIT_TIME, 0, 1); ease = smooth(apart); if (!apart) { heads = []; }
}
let quality = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(quality); let stale = 2; for (const e of ['resize', 'fullscreenchange', 'orientationchange']) addEventListener(e, () => { layout(); stage?.relayout(); stale = 2; });
const up = V(), tmp = V(), tmp2 = V(), tmp3 = V(), M = new T.Matrix4(), q4 = new T.Quaternion(), qa = new T.Quaternion(), qb = new T.Quaternion(), YU = V(0, 1, 0), one = V(1, 1, 1); let shake = 0;
// How much of the line from a player to their camera is clear of the ship and her containers
function sight(a, b) { let k = 1; for (const { d } of decks) { if (d.raft || d.gone) continue; const p = d.local(a, tmp2).clone(), q = d.local(b, tmp2).clone(); if (Math.abs(p.z) > d.half + 9) continue; const hw = d.width(p.z), hull = d.T && p.y < -.2 && Math.abs(p.x) > hw - 1 ? [{ x0: -hw, x1: hw, y0: -d.deep, y1: -.1, z0: -d.half, z1: d.half }] : []; for (const l of [d.solid, d.cargo, hull]) for (const o of l) { if (o.roof) continue; for (const m of [.35, .05]) { let t0 = 0, t1 = 1; for (const [s, e, lo, hi] of [[p.x, q.x, o.x0 - m, o.x1 + m], [p.y, q.y, o.y0 - m, o.y1 + m], [p.z, q.z, o.z0 - m, o.z1 + m]]) { const v = e - s; if (Math.abs(v) < 1e-5) { if (s < lo || s > hi) t0 = 2; continue; } const x = (lo - s) / v, y = (hi - s) / v; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); } if (t0 >= t1 || t0 > .02) { if (t0 < t1 && t0 < k) k = t0; break; } } } } return k; } // standing right against a wall: tries again without the margin
const indoors = d => { const v = sim.tanker; if (!v || v.gone) return false; const l = v.local(d.f.c, tmp2), r = Rescue.ROOM; return Math.abs(l.x) < r.x && l.z > r.z0 && l.z < r.z1 && l.y > r.y - .5 && l.y < r.top; };
function cameras(dt, t) {
  if (mode === 'play') parting(dt);
  // The camera belongs to the players: nothing the helicopter does turns it. The stick moves a goal and the view eases after it.
  view.forEach((v, i) => { const o = turnTo[i], f = v => v * Math.abs(v) * .6 + v * .4; v.A += f(o.a) * 1.7 * dt; v.T = clamp(v.T + f(o.t) * 1 * dt, -.5, 1.1);
    // Only if the pilot asks for it (Pause > Camera: follows) does it stay behind the tail. Looking away with the stick is free, and it eases back a moment after you let go.
    if (i || mode !== 'play' || sim.boatmode || opt.view === 'free' || sim.fire) { v.B = undefined; return; } const to = sim.camYaw - sim.yaw; if (v.B === undefined) v.B = v.A - to; const turned = Math.abs(o.a) > .05 || Math.abs(o.t) > .05 || v.A !== v.was; v.B += v.A - (v.was ?? v.A); v.idle = turned ? 0 : (v.idle || 0) + dt; if (v.idle > .7) { const e = Math.exp(-2.4 * dt); v.B = Math.atan2(Math.sin(v.B), Math.cos(v.B)) * e; v.T *= e; } v.A += Math.atan2(Math.sin(to + v.B - v.A), Math.cos(to + v.B - v.A)); v.was = v.A; });
  if (sim.boatmode && mode === 'play' && !turnTo[0].a && (sim.speed || 0) > 2) { const v = view[0], d = sim.camYaw - sim.yaw - v.A; v.A += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * .55); } // a boat goes where it points, so its view comes round behind it, slowly
  for (const v of view) { const e = 1 - Math.exp(-(v.B === undefined ? 6 : 4.2) * dt), l = 2.6 * dt; v.a += clamp((v.A - v.a) * e, -l, l); v.t += clamp((v.T - v.t) * e, -l, l); }
  if (ease < .001) for (const k of [1, 2, 3]) Object.assign(view[k], view[0]);
  const boat = sim.boatmode, h = tmp3.copy(sim.heli.pos), y = sim.camYaw, sw = sim.swimmers, first = heads.length ? sw[heads[0]] : sw.reduce((a, b) => b.f.c.distanceTo(sim.heli.pos) > a.f.c.distanceTo(sim.heli.pos) ? b : a), s = first.f.c; if (boat) h.y += 2; const cy = Math.cos(y), sy = Math.sin(y), sees = (x, z) => sim.sea.at(x, z, sim.t, {}).h;
  // The camera rig trails its subject smoothly, then the free look swings the whole rig round that subject
  const go = (cam, px, py, pz, lx, ly, lz, k, w, X, Y, Z) => {
    const e = cam.fresh ? 1 : 1 - Math.exp(-k * 2 * dt); cam.fresh = false; cam.mp.lerp(tmp.set(px, py, pz), e); cam.ml.lerp(tmp.set(lx, ly, lz), e); cam.bp.lerp(cam.mp, e); cam.bl.lerp(cam.ml, e); // eased twice, so it never starts or stops with a jerk
     cam.p.copy(cam.bp); cam.l.copy(cam.bl);
    if (w && (w.a || w.t)) { qa.setFromAxisAngle(tmp.set(cy, 0, -sy), -w.t); qb.setFromAxisAngle(YU, -w.a).multiply(qa); for (const p of [cam.p, cam.l]) { p.x -= X; p.y -= Y; p.z -= Z; p.applyQuaternion(qb); p.x += X; p.y += Y; p.z += Z; } }
    if (cam.foot !== undefined) { const k = cam.foot ? Math.max(.2, sight(tmp.set(X, Y + .7, Z).clone(), cam.p)) : 1; cam.pull += (k - cam.pull) * (1 - Math.exp(-(k < cam.pull ? 12 : 2) * dt)); if (cam.pull < .995) { cam.p.sub(tmp.set(X, Y + .7, Z)).multiplyScalar(cam.pull).add(tmp); cam.p.y += (1 - cam.pull) * 1.6; } }
    cam.p.y = Math.max(cam.p.y, sees(cam.p.x, cam.p.z) + 1.3); const j = calm ? 0 : shake * .25; const b = calm || mode !== 'play' ? 0 : clamp((sim.wind.length() - 13) / 18, 0, 1) * .07; cam.c.position.copy(cam.p).add(tmp.set(Math.sin(t * 47) * j + (Math.sin(t * 5.3) + Math.sin(t * 8.9)) * b, Math.sin(t * 53) * j + Math.sin(t * 7.1) * b, 0)); cam.c.lookAt(cam.l);
  };
  if (mode === 'title') { const a = 2.45 + Math.sin(t * .1) * .3, w = innerWidth > 860, r = (w ? 25 : 30) * (sim.tanker ? 2.3 : 1.5), wx = Math.cos(a + 1.57), wz = Math.sin(a + 1.57), o = w ? 6.5 : 0; go(cams[4], Math.cos(a) * r + h.x * .5, sim.tanker ? 24 : 15, Math.sin(a) * r + h.z * .5, h.x * .6 + wx * o * 1.6, w ? sim.tanker ? 19 : 11 : 6, h.z * .6 + wz * o * 1.6, 2); return; }
  // shared camera: keeps everyone in frame and backs off as the cable runs out
  const gap = Math.min(40, Math.hypot(s.x - h.x, s.y - h.y, s.z - h.z)), vs = sim.heli.v, ss = Math.min(1, vs.length() / 20), mx = (h.x * 1.2 + s.x * .8) / 2, my = (h.y + s.y) / 2, mz = (h.z * 1.2 + s.z * .8) / 2, bk = (side ? 18 : 25) + gap * .75 + ss * 4 + (boat ? 5 : 0), sd = 7; go(cams[5], mx + sy * bk + cy * sd, my + 3.2 + gap * .12 + (boat ? 4.5 : 0), mz + cy * bk - sy * sd, mx - sy * 5, my + .9 + (boat ? 1.5 : 0), mz - cy * 5, 5, view[0], mx, my, mz);
  // chase camera. Over a deck it lifts and looks down, so the pilot can see the rope and who is at the end of it
  over += ((boat ? 0 : sim.decks.length ? 1 : .6) * +(sw.some(d => d.mode !== 'sill' && d.f.c.distanceTo(sim.heli.pos) < 60)) - over) * (1 - Math.exp(-1.2 * dt));
  const v = sim.heli.v, sp = Math.min(1, v.length() / 20), rb = 22 + sp * 4 - over * 3 + (boat ? 3 : 0), hi0 = boat ? 9.5 : 6.8; go(cams[0], h.x + sy * rb, h.y + hi0 + over * 8, h.z + cy * rb, h.x - sy * 12 * (1 - over * .5), h.y + 3.6 - over * 11 - (boat ? 1.6 : 0), h.z - cy * 12 * (1 - over * .5), 5, view[0], h.x, h.y, h.z);
  // swimmers: looks steeply down while they are high, drops to wave level in the water, and backs off when two of them share the pane
  for (const d of sw) {
    const cam = cams[d.n + 1]; if (share[d.n] <= 0 && !heads.includes(d.n) && ease > 0 && paneOf[d.n] !== d.n + 1) continue; const mates = sw.filter(m => m === d || (paneOf[m.n] === d.n + 1)), c = mates.reduce((a, m) => a.add(m.f.c), V()).divideScalar(mates.length); cam.wide += (Math.max(...mates.map(m => m.f.c.distanceTo(c))) - cam.wide) * (1 - Math.exp(-2 * dt)); const w = cam.wide * 1.5 + (1 - Math.min(1, pane(d.n + 1).f * 1.4)) * 1.2;
    const foot = cam.foot = d.mode === 'free' && !d.own.dive || !!d.g, room = indoors(d), hi = foot ? 0 : clamp((c.y - sees(c.x, c.z)) / 14, 0, 1), up = d === sim.lead && sim.L < 3 && !foot && !boat ? 1 : 0, off = foot ? (room ? .7 : 1.05) * Math.min(1, pane(d.n + 1).f * 1.6) : up ? 6.5 : 1.6, sho = foot ? off : 0, back = (room ? 4.4 : foot ? 6.2 : 9.2 - hi * 1.2) + w, lift = (room ? 6.2 : foot ? 2.3 : 4 + hi * 3.6 - up * 5.4) + w * .3;
    go(cam, c.x + sy * back + cy * off, c.y + lift, c.z + cy * back - sy * off, c.x - sy * (foot ? 3 : 1.2) + cy * sho, c.y + (foot ? .9 : .4) - hi * .9, c.z - cy * (foot ? 3 : 1.2) - sy * sho, 7, view[d.n + 1], c.x, c.y, c.z);
  }
}

// ---------- Draw state from physics ----------
const foam = []; let flash = 0, again = 0, nextBolt = 6, rot = 0, flareP = V();
// What the weather throws about. Squall: a light shower. Storm: heavy rain, foam in streaks, spray off the crests. Monster: all of it, thicker, and it closes the view in as gusts go by.
function storm(dt, t, h, sw) {
  const w = bad(), W = sim.wind, gale = W.length(), gust = clamp(gale / Math.max(6, sim.wx.wind) - .75, 0, 1), u = sea.u; Art.air.value = scene.fog.density = Art.lineMat.uniforms.q.value = Art.FOG * ([.95, 1.18, 1.38][w] + gust * [0, .1, .2][w]);
  u.wet.value = [.35, .8, 1][w]; u.blow.value.set(W.x / (gale || 1), W.z / (gale || 1), [0, .55, 1][w]); rain.u.k.value = [.7, 1, 1.15][w] * (.8 + .4 * gust); if (!w) return; const S = sim.sea, a = S.amp || 2;
  for (const c of h.pos.distanceTo(sw.f.c) > 30 ? [h.pos, sw.f.c] : [sw.f.c]) for (let i = 0; i < 3; i++) if (Math.random() < dt * [0, 9, 17][w] * (.5 + gust)) { // the wind tears the tops off waves
    const g = Math.random() * 6.28, l = 5 + Math.random() * 42, x = c.x + Math.cos(g) * l, z = c.z + Math.sin(g) * l, y = S.at(x, z, sim.t, {}).h; if (y > a * .3) for (let j = 0; j < 3; j++) puffs.add(x + (Math.random() - .5) * 4, y + .15, z + (Math.random() - .5) * 4, W.x * .75, 1 + Math.random() * 1.6, W.z * .75, .5, 1.1 + Math.random() * .6, 0xe6f3f2, { grav: 1.6, grow: 3.4, op: night ? .2 : .3, drag: 1.2 }); }
  for (const { d } of decks) if (d.T && !d.gone && d.fronts.length) for (const f of d.fronts) if (f.h > .4 && !f.stop) for (let j = 0; j < 2; j++) if (Math.random() < dt * 34) { // spray off the front of every sea crossing the deck
    const z = f.z + (Math.random() * 2 - 1) * f.w * .85, wd = d.width(z), x = f.sd * (wd - f.d); if (Math.abs(x) > wd) continue; const p = d.world(x, f.lvl + f.h * .8, z, tmp), u = tmp2.set(-f.sd * f.v, 0, f.vz).applyQuaternion(d.q); puffs.add(p.x, p.y, p.z, u.x * .9 + W.x * .15, 1.5 + Math.random() * 2.4 * f.h, u.z * .9 + W.z * .15, .3 + f.h * .14, .7 + Math.random() * .5, 0xf0fffa, { grav: 9, grow: 2.4, op: night ? .4 : .6, drag: .5 }); }
  for (const { d } of decks) if (d.T && !d.gone && Math.random() < dt * [0, 1.6, 3.4][w]) { // seas breaking against the ship's side throw spray across her deck
    const f = tmp.set(1, 0, 0).applyQuaternion(d.q), s = f.x * W.x + f.z * W.z > 0 ? -1 : 1, z = (Math.random() * 1.8 - .9) * d.half; if (Math.hypot(d.pos.x - sw.f.c.x, d.pos.z - sw.f.c.z) > d.half + 60) continue; const p = d.world((d.hw + .6) * s, 0, z, V()), y = S.at(p.x, p.z, sim.t, {}).h, up = S.at(p.x, p.z, sim.t + .4, {}).h - y; if (up < .5 || p.y - y > 12 || y > p.y + 1) continue;
    const v = Math.sqrt(2 * 9 * Math.max(1.5, p.y - y + 1 + up * 1.4)); for (let j = 0; j < 14; j++) { const o = (Math.random() - .5) * 7, q = d.world((d.hw + .6) * s, 0, z + o, V()); puffs.add(q.x, y, q.z, W.x * .35, v * (.75 + Math.random() * .4), W.z * .35, .55, 1.9 + Math.random() * .6, 0xf0fffa, { grav: 9, grow: 3, op: night ? .4 : .6, drag: .35 }); } const n = Math.hypot(p.x - sw.f.c.x, p.y - sw.f.c.y, p.z - sw.f.c.z); if (n < 60) sound.burst(420, .3 * (1 - n / 60), .9); }
}
// The searchlight sweeps ahead of the nose. Come near someone and it slides across to them, never faster than a hand could swing it.
let lamp = null, lampOn = null;
function beam(dt, t, h, sw) {
  let want = sim.aim || (mode === 'title' ? sw.f.c : null); if (!want) { let bn = 30, b = null; const see = (d, k) => { const n = Math.hypot(d.f.c.x - h.pos.x, d.f.c.z - h.pos.z) + k - (d === lampOn ? 6 : 0); if (n < bn) { bn = n; b = d; } }; for (const d of sim.people) if (Rescue.OUT[d.state]) see(d, 0); for (const d of sim.swimmers) if (d.mode === 'free' || d.mode === 'off') see(d, 5); lampOn = b; want = b ? b.f.c : h.point(tmp.set(Math.sin(t * .55) * 11, sim.boatmode ? 0 : -22, -34), V()); }
  if (!lamp || lamp.distanceTo(want) > 160) lamp = want.clone(); lamp.addScaledVector(h.v, dt); const d = tmp2.copy(want).sub(lamp), n = d.length(), k = Math.min(1 - Math.exp(-2.6 * dt), 17 * dt / Math.max(n, .01)); lamp.addScaledVector(d, k); return lamp;
}
function draw(dt, t) {
  const h = sim.heli, boat = sim.boatmode, craft = boat ? Bt : H; H.g.visible = !boat; Bt.g.visible = boat; craft.g.position.copy(h.pos); craft.g.quaternion.copy(h.q); if (boat) { Bt.radar.rotation.y = t * 1.6; Bt.wheel.rotation.z = -sim.stick.x * 2; Bt.drum.rotation.x += sim.reel * dt * 3; Bt.nav[2].visible = t % 1.2 < .2; if (sim.engine > .5 && Math.random() < dt * (4 + 14 * sim.gas)) { h.point(tmp.set(Math.random() < .5 ? -1.6 : 1.6, .7, 8.7), tmp); puffs.add(tmp.x, tmp.y, tmp.z, h.v.x * .5, .8, h.v.z * .5, .3, 1.1, 0x66707c, { grav: -.6, grow: 2.5, op: .35, drag: 1 }); } } rot += dt * 26 * sim.rotor; H.rotor.rotation.y = rot; H.tail.rotation.x = rot * 2.3; H.disc.material.opacity = .15 * sim.rotor; H.drum.rotation.y += sim.reel * dt * 3;
  const cone0 = clamp(sim.thrust / 9.81 - .75, 0, .8) * .11; H.blades.forEach((b, i) => { b.rotation.x = cone0 * sim.rotor - .05 * (1 - sim.rotor) - .1 * (1 - sim.rotor) + Math.sin(rot + i * 1.57) * .02; }); // blades bend up with lift
  H.nav.forEach((n, i) => n.visible = i === 2 ? t % 1.2 < .12 : t % 1 < .75);
  wrecks.forEach((w, i) => { const b = sim.boats[i]; w.g.visible = !!b; if (b) { w.g.position.copy(b.pos); w.g.quaternion.copy(b.q); w.prop.rotation.z = t * Math.max(.15, 3 - sim.t * .05); } });
  for (const { d, a } of decks) { a.g.visible = !d.gone; a.g.position.copy(d.pos); a.g.quaternion.copy(d.q); for (const l of a.lamps) l.visible = night && (!d.T || d.k < .6 || d.k < .8 && Math.sin(t * 23) * Math.sin(t * 7) > 0);
    if (d.T && !d.gone) { a.rails(d.broken); a.prop.rotation.z = t * Math.max(.1, 2 - sim.t * .02); if (d.k < .85 && Math.random() < dt * 16) { d.world(a.funnel.x, a.funnel.y, a.funnel.z, tmp); puffs.add(tmp.x, tmp.y, tmp.z, Math.random() - .5, 3, Math.random() - .5, 1.7, 4.4, Math.random() < .5 ? 0x4a525e : 0x66707c, { grav: -.8, grow: 4, op: .6, drag: .8 }); }
      if (d.k > .3) for (let i = 0; i < 2; i++) if (Math.random() < dt * 26 * d.k) { const x = (Math.random() * 2 - 1) * d.hw, z = -d.half + Math.random() * d.half * 1.9; d.world(x, 0, z, tmp); const y = sim.sea.at(tmp.x, tmp.z, sim.t, {}).h; if (Math.abs(y - tmp.y) < 1.4) puffs.splash(tmp.x, y, tmp.z, 2 + d.k * 3); } } } // she smokes, and the sea boils where it climbs the deck
  for (const { a } of decks) a.update?.(t); boxes.update(sim, mix);
  sim.junk.forEach((j, i) => { junkM[i].position.copy(j.pos); junkM[i].quaternion.copy(j.q); junkM[i].visible = !j.stowed; });
  // cable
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
  const lp = h.point(boat ? tmp.set(.9, 5.45, -3.2) : tmp.set(.75, -1.95, -3), V()), aim = beam(dt, t, h, sw), dir = V().copy(aim).sub(lp).normalize(); spot.position.copy(lp); spot.target.position.copy(lp).addScaledVector(dir, 10); lampGlow.position.copy(lp); const len = Math.min(60, (lp.y + 1) / Math.max(.15, -dir.y)); cone.position.copy(lp); cone.quaternion.setFromUnitVectors(V(0, -1, 0), dir); cone.scale.set(len * .2, len, len * .2);
  const on = night && sim.engine > .5; spot.visible = cone.visible = lampGlow.visible = on;
  // sea
  const u = sea.u, ab = sim.above ?? 20; u.t.value = sim.t; u.o.value.set(Math.round(sw.f.c.x), Math.round(sw.f.c.z)); u.heli.value.copy(h.pos); u.wash.value = clamp(1.25 - ab / 24, 0, 1) * sim.rotor; foam.length = 0; for (const b of sim.boats) foam.push([b, 5.4, 14.4, clamp(1 + (b.pos.y + 4.4) / 3.5, 0, 1)]); for (const d of sim.decks) if (!d.raft && !d.gone) foam.push([d, d.hw + (d.T ? 1.4 : 9), d.half + (d.T ? 2 : 8), d.T ? clamp(1 + (d.pos.y + 10) / 10, 0, 1) : 1]); if (boat) foam.push([h, 3.6, 9.8, 1]); if (foam.length > 4) foam.sort((a, b) => a[0].pos.distanceToSquared(h.pos) - b[0].pos.distanceToSquared(h.pos)); for (let i = 0; i < 4; i++) { const f = foam[i]; if (!f) { u.bs.value[i].z = 0; continue; } const bf = tmp.set(0, 0, -1).applyQuaternion(f[0].q), bl = Math.hypot(bf.x, bf.z) || 1; u.boat.value[i].set(f[0].pos.x, f[0].pos.z, -bf.z / bl, bf.x / bl); u.bs.value[i].set(f[1], f[2], f[3]); } u.sp.value.copy(lp); u.sd.value.copy(dir).multiplyScalar(on ? 1 : -1); u.fl.value.copy(flareP); u.fk.value = fl; u.mk.value.set(sim.aim ? sim.aim.x : 0, sim.aim ? sim.aim.z : 0, sim.aim && !night ? 1 : 0); // by day the lookout's aim is a ring on the water
  beacons.forEach((b, i) => { const d = sim.people[i]; b.visible = night && !!d && d.sos && (d.state === 'water' || d.state === 'hull') && (t + i * .37) % 1.4 < .9; if (b.visible) b.scale.setScalar(1 + h.pos.distanceTo(d.f.c) * .05); if (b.visible) b.position.set(d.p.sR.x, d.p.sR.y, d.p.sR.z).addScaledVector(d.f.fwd, -.24).addScaledVector(d.f.up, .08); });
  // lightning
  flash *= Math.exp(-dt * 5); if (again && t > again) { again = 0; flash = Math.max(flash, .5); } if (!calm && bad() && t > nextBolt) { nextBolt = t + (bad() > 1 ? 6 + Math.random() * 10 : 14 + Math.random() * 18); const a = Math.random() * 6.28, r = 260 + Math.random() * 420, close = clamp(1.25 - r / 700, .3, 1); flash = .45 + close * .4; if (Math.random() < .5) again = t + .34; let x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r, y = 260; const pts = []; while (y > 0) { const nx = x + (Math.random() - .5) * 34, ny = y - 12 - Math.random() * 18, nz = z + (Math.random() - .5) * 34; pts.push(x, y, z, nx, ny, nz); x = nx; y = ny; z = nz; } bolt.geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); setTimeout(() => sound.thunder(close), r * 2.9); }
  bolt.material.opacity = clamp(flash * 2 - .3, 0, 1); u.flash.value = sky.u.flash.value = flash; hemi.intensity = (night ? .62 : 1.75 - bad() * .22) + flash * 2; sky.u.t.value = t; rain.u.t.value = t; rain.u.v.value.set(sim.wind.x * .8, -27, sim.wind.z * .8);
  storm(dt, t, h, sw);
  // spray off the water under the rotor and off wave crests
  if (sim.rotor > .5 && ab < 22) { const n = (22 - ab) * dt * 9; for (let i = 0; i < 3; i++) if (Math.random() < n) { const a = Math.random() * 6.28, r = 6 + Math.random() * 7, x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r; puffs.add(x, sim.sea.at(x, z, sim.t, {}).h + .1, z, Math.cos(a) * 7, 1.6, Math.sin(a) * 7, .3, .8, 0xf0fffa, { grav: 2, grow: 2.2, op: .5 }); } }
  for (const e of sim.events) { if (e.type === 'splash') puffs.splash(e.x, e.y, e.z, e.s); else event(e); } sim.events.length = 0; puffs.step(dt, sim.wind);
  if (sim.over === 'crash' && sim.overT < 3 && Math.random() < .5) puffs.add(h.pos.x, h.pos.y + 1, h.pos.z, Math.random() - .5, 3, Math.random() - .5, .7, 2.2, Math.random() < .5 ? 0x39414e : 0x66707c, { grav: -1, grow: 3, op: .7 });
  if (sim.hull < .75 && !sim.over && Math.random() < dt * (1 - sim.hull) * 24) puffs.add(h.pos.x, h.pos.y + 2.2, h.pos.z, Math.random() - .5, 2, 1 + Math.random(), .8, 2.2, 0x4a525e, { grav: -1, grow: 3, op: .55 }); // damage shows as smoke, not a number
  shake *= Math.exp(-dt * 4); if (sim.load > 2.6 && mode === 'play' && !paused) { shake = Math.max(shake, .25); if (t > (draw.r || 0)) { draw.r = t + .3; rumble('winch', .6, .5, 160); } }
  if (mode === 'play') for (const d of sim.swimmers) { const g = d.own.grip; if (g < .3 && g > 0 && d.mode === 'off' && t > (d.buzz || 0)) { d.buzz = t + .25 + g * 2; buzz(d, 0, .5, 90); sound.burst(260, .1, .1); } } // arms giving out
  sun.target.position.copy(h.pos).lerp(sw.f.c, .5); sun.position.copy(sun.target.position).add(tmp.set(-37, 56, 31)); cameras(dt, t);
}
const divider = $('split'), cuts = [...document.querySelectorAll('.cut')], eye = V(), aimAt = V();
function pass(c, x, y, w, h, who = sim.swimmers) { for (const { a } of decks) if (a.lid) a.lid.visible = !who.some(indoors);
  { const d = tmp.setFromMatrixPosition(c.matrixWorld).sub(cone.position), l = d.length() || 1, off = Math.acos(clamp(d.dot(tmp2.set(0, -1, 0).applyQuaternion(cone.quaternion)) / l, -1, 1)); cone.material.opacity = .11 * clamp((off - .2) / .16, 0, 1); } // seen from inside, the beam would only be a haze over everything
  R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.setScissorTest(true); R.clear(); R.render(scene, c); }
function render() {
  if (sim.fire) { divider.style.opacity = 0; for (const c of cuts) c.style.opacity = 0; return stage.render(); }
  const W = innerWidth, HH = innerHeight, pr = R.getPixelRatio(), scale = f => puffs.u.k.value = HH * pr / (2 * Math.tan(f * Math.PI / 360)); R.shadowMap.needsUpdate = true;
  if (mode === 'title') { const c = cams[4].c; c.fov = W < HH ? 72 : 55; c.aspect = W / HH; c.updateProjectionMatrix(); scale(c.fov); divider.style.opacity = 0; for (const c of cuts) c.style.opacity = 0; return pass(c, 0, 0, W, HH); }
  const k = ease, base = side ? 55 : 66, wideFov = side ? (W / 2 / HH < .8 ? 70 : 55) : 92, sh = cams[5], P = rects(); scale(base + (wideFov - base) * k);
  // Each pane slides from "my slice of the shared picture" to "centred on my own player"
  const aim = (i, v) => {
    const cam = cams[i], c = cam.c; eye.copy(sh.p).lerp(cam.p, k); aimAt.copy(sh.l).lerp(cam.l, k); const j = calm ? 0 : shake * .25; c.position.copy(eye).add(tmp.set(Math.sin(clock * 47) * j, Math.sin(clock * 53) * j, 0)); c.lookAt(aimAt);
    const zoom = 1 + (1 / Math.max(.3, v.f) - 1) * (side ? .62 : .4); c.fov = base + (Math.atan(Math.tan(wideFov * Math.PI / 360) * zoom) * 360 / Math.PI - base) * k; c.aspect = W / HH; c.setViewOffset(W, HH, v.x + (W / 2 - v.w / 2 - v.x) * k, v.y + (HH / 2 - v.h / 2 - v.y) * k, v.w, v.h); c.updateMatrixWorld();
  };
  if (k < .001) { aim(0, P[0]); const c = sh.c, a = cams[0].c; c.position.copy(a.position); c.quaternion.copy(a.quaternion); c.fov = base; c.aspect = W / HH; c.updateProjectionMatrix(); c.updateMatrixWorld(); pass(c, 0, 0, W, HH); }
  else for (const v of P) { aim(v.i, v); pass(cams[v.i].c, v.x, HH - v.y - v.h, v.w, v.h, sim.swimmers.filter(d => paneOf[d.n] === v.i)); }
  cuts.forEach((e, n) => { const v = P[n + 2]; e.style.opacity = v ? clamp(k * 5, 0, 1) : 0; if (v) e.style.transform = side ? `translate(${v.x}px,${v.y - 3}px) scale(${v.w / 6},1)` : `translate(${v.x - 3}px,${v.y}px) scale(1,${v.h / 6})`; });
  divider.style.opacity = clamp(k * 5, 0, 1); divider.style.transform = side ? `scaleX(${k})` : `scaleY(${k})`;
}

// ---------- Controls: any device in any role, AI in the empty core roles ----------
const pend = {};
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
    else if (mode === 'play' && !paused) { if (h.k === 'menu') pause(true); else if (h.id.startsWith('pad') && !Crew.members.has(h.id)) { if (Crew.drop(h.id)) badges(); } else if (['act', 'back', 'clip', 'center', 'top', 'flare', 'float'].includes(h.k) && Crew.members.has(h.id)) (pend[h.id] || (pend[h.id] = {}))[h.k] = true; }
    else if (h.id.startsWith('pad')) menuNav(h.k.replace('stick-', ''));
  }
}
// Some previews show the game in a frame that blocks controllers or full screen. The game's own page has neither limit.
const HOME = 'https://tekcry.github.io/Rescue-Crew/', boxed = () => Input.blocked || !document.fullscreenEnabled && window.top !== window;
function full() { if (boxed()) return void window.open(HOME, '_blank', 'noopener'); if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => { if (window.top !== window) window.open(HOME, '_blank', 'noopener'); }); }
$('full').onclick = $('full2').onclick = full; if (!document.fullscreenEnabled && !boxed()) $('full').hidden = $('full2').hidden = true;
function menuNav(k) {
  if (k === 'menu' && mode === 'play') return pause(false); if (k === 'back' && mode === 'play') return pause(false);
  const box = mode === 'play' ? $('pause') : mode === 'title' ? $('title') : $('end'), b = Menu.buttons(box), at = b.indexOf(Menu.at(b));
  const on = b[at]; if ((k === 'left' || k === 'right') && on?.classList.contains('opt')) { turnRow(on, k === 'left' ? -1 : 1); return Menu.focus(on); }
  if (mode === 'title' && at >= 0 && (k === 'up' || k === 'down')) return Menu.focus(b[at + (k === 'up' ? -1 : 1)] || on); // one list, even when a short screen shows it in two columns
  if (['up', 'down', 'left', 'right'].includes(k)) Menu.move(box, k); else if (k === 'act' || k === 'menu') (k === 'act' && at >= 0 ? b[at] : box.querySelector('.main:not([hidden])'))?.click();
}
const buzz = (at, strong, weak, ms) => { if (sim.fire) return; const d = at.own ? at : sim.nearest(tmp3.set(at.x, at.y, at.z)), id = Crew.bodies()[d.n]; if (!calm && id) Input.rumble(id, strong, weak, ms); }; // the swimmer it happened to
function rumble(role, strong, weak, ms) { const id = Crew.holder(role) || (role === 'winch' ? Crew.holder('pilot') : null); if (!calm && id) Input.rumble(id, strong, weak, ms); }
function input() {
  const H = r => Crew.holder(r), rd = r => H(r) ? Input.read(H(r)) : null, took = (r, k) => { const p = pend[H(r)]; return !!(p && p[k]); };
  let p = rd('pilot'); const w = rd('winch'), l = rd('lookout'), deck = l || w, toss = r => took(r, H(r) && H(r).startsWith('pad') ? 'back' : 'act'), who = Crew.bodies(); who.forEach((id, k) => { if (id && k >= sim.swimmers.length) suitUp(); });
  if (p && !w && p.stick !== undefined) p = { ...p, winch: clamp(p.face + p.stick * (.35 + .65 * Math.abs(p.stick)), -1, 1), tilt: p.dpad, look: p.stick ? p.look * .4 : p.look }; // flying alone, the pilot's right thumb runs the winch: up and down reels, sideways looks round, and the D-pad looks up and down
  // The pilot flies by the nose. Swimmers and the light move the way their own camera faces.
  const by = (o, a) => { const c = Math.cos(a), n = Math.sin(a); return { x: o.x * c + o.y * n, y: o.y * c - o.x * n }; }, looks = [0, 1, 2, 3].map(() => []), front = paneOf[sim.focus.n];
  const crew = sim.swimmers.map((d, k) => { const id = who[k]; if (!id) { const a = sim.as(d, () => mates[k].swimmer(sim)); return { ...a, swim: { x: a.x, y: a.y } }; } const s = Input.read(id), q = pend[id] || {}, pad = id.startsWith('pad'); looks[paneOf[k]].push(s); return { swim: by(s, view[paneOf[k]].a), grab: !!q.act, clip: !!q.clip, clipHold: !!s.clip, handL: !!s.handL, handR: !!s.handR, up: !!s.act, flare: !!(q.flare || (pad && q.top)), float: !!(q.float || (pad && q.back)) }; });
  const i = { pilot: p ? { x: p.x, y: p.y, yaw: p.turn, up: p.lift } : mate.pilot(sim), crew, help: toss('winch') || took('lookout', 'act'), light: deck && by(deck, view[0].a), line: took('winch', 'clip') || (H('pilot') ? took('pilot', 'clip') : false), ring: !sim.onPad && (l ? took('lookout', 'act') : toss('winch')) };
  i.winch = w ? -clamp((w.winch || 0) + w.lift, -1, 1) : p ? -(p.winch || 0) : i.pilot.winch; if (!p && i.pilot.line) i.line = true; // the pilot runs the winch, unless someone took that seat
  if (p) looks[0].push(p); if (l) looks[0].push(l, { look: l.turn }); if (w) looks[front].push(w); const sum = k => l => clamp(l.reduce((v, o) => v + (o[k] || 0), 0), -1, 1); turnTo = looks.map(l => ({ a: sum('look')(l), t: sum('tilt')(l) }));
  for (const id in pend) if (pend[id].center) { const m = Crew.members.get(id); if (!m) continue; const n = m.role === 'swimmer' ? paneOf[m.body] : m.role === 'winch' ? front : 0, v = view[n], to = sim.camYaw - sim.yaw; v.A = v.a + Math.atan2(Math.sin(to - v.a), Math.cos(to - v.a)); v.T = 0; if (v.B !== undefined) { v.was = v.A; v.B = 0; } }
  for (const k in pend) delete pend[k]; return i;
}
function suitUp() { const d = sim.joinSwimmer(), f = new Figure(d); scene.add(f.g); figs.push(f); } // another swimmer joins
{ const at = new Map(); // drag on the picture with a finger or the mouse to look around
  canvas.addEventListener('pointerdown', e => { if (mode !== 'play' || paused) return; const v = !sim.fire && ease > .5 && rects().find(v => e.clientX >= v.x && e.clientX < v.x + v.w && e.clientY >= v.y && e.clientY < v.y + v.h); at.set(e.pointerId, [e.clientX, e.clientY, v ? v.i : 0]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; if (sim.fire) { stage.drag({ x: e.clientX, y: e.clientY }, e.clientX - p[0], e.clientY - p[1]); p[0] = e.clientX; p[1] = e.clientY; return; } const v = view[p[2]], k = 3.2 / Math.min(innerWidth, innerHeight); v.A -= (e.clientX - p[0]) * k; v.T = clamp(v.T + (e.clientY - p[1]) * k * .7, -.5, 1.1); p[0] = e.clientX; p[1] = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => at.delete(e.pointerId)); }
for (const el of document.querySelectorAll('.stick')) { const who = Input.touch[el.dataset.s], nub = el.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = el.getBoundingClientRect(), R2 = r.width / 2; let x = (e.clientX - r.left - R2) / R2, y = (e.clientY - r.top - R2) / R2; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } who.x = x; who.y = -y; nub.style.transform = `translate(${x * 32}px,${y * 32}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; who.x = who.y = 0; nub.style.transform = ''; };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); mv(e); e.preventDefault(); }); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
for (const el of document.querySelectorAll('[data-b]')) { const [id, k, v] = el.dataset.b.split(' '), off = () => { if (v && Input.touch[id][k] === +v) Input.touch[id][k] = 0; el.classList.remove('on'); }; el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); if (v) Input.touch[id][k] = +v; if (!v || k === 'act' || k === 'clip') Input.hit(id, k); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); }
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch'); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);

// ---------- Sound: recorded helicopter and score, the rest synthesised ----------
const sound = {
  start() { if (this.x) { this.x.resume(); return; } try { const x = this.x = new (window.AudioContext || webkitAudioContext)(), o = this.out = x.createGain(); o.gain.value = opt.sound ? .5 : 0; o.connect(x.destination); const nb = this.nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type, f, q, g) => { const s = x.createBufferSource(), fl = x.createBiquadFilter(), v = x.createGain(); s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; v.gain.value = g; s.connect(fl).connect(v).connect(o); s.start(); return { f: fl.frequency, g: v.gain, v }; };
    this.wind = noise('bandpass', 420, .7, .1); this.rain = noise('highpass', 4200, .3, .035); this.howl = noise('bandpass', 560, 11, 0); this.beat = noise('lowpass', 900, .5, 0); this.groan = noise('bandpass', 74, 14, 0); this.heli = new Rotor(x, o); this.boat = new Diesel(x, o, nb);
    const w = x.createOscillator(), wg = x.createGain(); w.type = 'sawtooth'; w.frequency.value = 120; wg.gain.value = 0; w.connect(wg).connect(o); w.start(); this.wf = w.frequency; this.wg = wg.gain; this.score = new Score(x, o); this.score.volume(opt.music); } catch { this.x = null; } },
  update() { if (!this.x) return; this.score.follow(mode, paused, sim); if (sim.fire) { const n = this.x.currentTime; for (const g of [this.rain.g, this.howl.g, this.beat.g, this.groan.g, this.wg, this.heli.vol.gain, this.boat.vol.gain]) g.setTargetAtTime(0, n, .1); this.wind.g.setTargetAtTime(.02, n, .2); stage.hear(this.x, this.out, mode === 'end' ? 0 : paused ? .5 : 1); return; } stage?.loops && stage.hear(this.x, this.out, 0); const n = this.x.currentTime, s = (p, v) => p.setTargetAtTime(v, n, .08), live = mode === 'play' && !paused ? 1 : .3; s(this.wind.g, (.07 + sim.wind.length() * .006) * live); s(this.wind.f, 300 + sim.wind.length() * 16); { const w = bad(), gale = clamp((sim.wind.length() - 9) / 22, 0, 1); s(this.rain.g, [.02, .046, .066][w] * live); s(this.beat.g, [0, .045, .085][w] * live); s(this.howl.g, gale * gale * .3 * live); s(this.howl.f, 380 + gale * 330 + 40 * Math.sin(n * 1.7)); } this.heli.fly(sim, live); this.boat.run(sim, live); const T = sim.tanker, f = sim.focus.f.c, near = T && !T.gone ? clamp(1.3 - Math.max(0, Math.abs(f.z - T.pos.z) - T.half + Math.abs(f.y - T.pos.y)) / 40, 0, 1) : 0, m = Math.sin(n * .31) * Math.sin(n * .83 + 1); s(this.groan.g, near * live * clamp(T ? T.k * 1.6 : 0, 0, 1) * Math.max(0, m) * 1.6); s(this.groan.f, 62 + 26 * Math.sin(n * .47) + 8 * Math.sin(n * 2.1)); s(this.wg, mode === 'play' && !paused ? Math.min(.035, Math.abs(sim.reel) * .01) : 0); s(this.wf, 90 + Math.abs(sim.reel) * 32); },
  burst(f, g, dur, type = 'lowpass') { if (!this.x || !opt.sound) return; const x = this.x, s = x.createBufferSource(), fl = x.createBiquadFilter(), v = x.createGain(); s.buffer = this.nb; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, x.currentTime); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f * .25), x.currentTime + dur); v.gain.setValueAtTime(g, x.currentTime); v.gain.exponentialRampToValueAtTime(.001, x.currentTime + dur); s.connect(fl).connect(v).connect(this.out); s.start(); s.stop(x.currentTime + dur); },
  notes(l, type = 'triangle') { if (!this.x || !opt.sound) return; l.forEach((f, i) => { const x = this.x, o = x.createOscillator(), g = x.createGain(), t = x.currentTime + i * .11; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(this.out); o.start(t); o.stop(t + .4); }); },
  // struck steel: a few ringing partials over a thud, for the ship and her containers
  clang(g, low = 1) { if (!this.x || !opt.sound || g < .02) return; this.burst(300 * low, g * 1.2, .5); const x = this.x, t = x.currentTime; [97, 163, 241, 389, 563].forEach((f, i) => { const o = x.createOscillator(), v = x.createGain(), d = 1.3 / (1 + i * .6); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * low * (.96 + Math.random() * .08), t); o.frequency.exponentialRampToValueAtTime(f * low * .93, t + d); v.gain.setValueAtTime(g * .3 / (1 + i * .7), t); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v).connect(this.out); o.start(t); o.stop(t + d); }); },
  thunder(k = .7) { if (k > .7) this.burst(2600, .3 * k, .22); this.burst(260, .85 * k, 1.5); for (const [d, g] of [[500, .7], [1150, .5], [2100, .35]]) setTimeout(() => { if (mode === 'play' && !paused) this.burst(150 + Math.random() * 60, g * k, 1.9); }, d + Math.random() * 300); }
};
function setSound(v) { opt.sound = v; store.set('opt', opt); $('snd2').textContent = v ? 'Sound: on' : 'Sound: off'; if (sound.out) sound.out.gain.value = v ? .5 : 0; }

// ---------- HUD ----------
const hex = n => '#' + n.toString(16).padStart(6, '0');
const toast = m => { $('toast').textContent = m; }; // for screen readers only, never drawn
function event(e) {
  const d = sim.people.reduce((a, b) => b.f.c.distanceTo(e) < a.f.c.distanceTo(e) ? b : a), n = d.name;
  if (e.type === 'noring') return sound.burst(1100, .16, .05, 'bandpass'); if (e.type === 'line') { sound.burst(1600, .2, .35, 'bandpass'); rumble('pilot', 0, .3, 90); return; } if (e.type === 'snap') { sound.burst(3200, .4, .09, 'bandpass'); sound.burst(700, .3, .2); buzz(e, .5, .8, 180); return; }
  if (e.type === 'shot') { sound.burst(1800, .35, .5, 'bandpass'); sound.burst(500, .3, .15); } else if (e.type === 'pop') sound.burst(1200, .22, .35, 'bandpass'); else if (e.type === 'caught2') sound.burst(3000, .12, .5, 'bandpass'); else if (e.type === 'plunge') { const g = clamp(e.s / 18, .3, 1); sound.burst(700, .55 * g, .7); sound.burst(180, .5 * g, .5); for (let i = 0; i < 4; i++) puffs.splash(e.x + (Math.random() - .5) * .8, e.y, e.z + (Math.random() - .5) * .8, 2 + e.s * .22); buzz(e, .5 * g, .4, 200); }
  else if (e.type === 'grab') { toast(`Got ${n}`, 'good'); sound.notes([520, 700]); buzz(e, .4, .6, 180); } else if (e.type === 'aboard') { toast(`${n} is on board`, 'good'); sound.notes([520, 660, 880]); }
  else if (e.type === 'slip') { toast(`${n} fell!`, 'bad'); sound.notes([330, 220], 'sawtooth'); shake = 1; buzz(e, 1, .6, 500); }
  else if (e.type === 'weak') { buzz(e, .2, .8, 250); } else if (e.type === 'hold') { sound.burst(1500, .1, .05, 'bandpass'); buzz(e, 0, .3, 60); } else if (e.type === 'lurch') { const far = Math.hypot(e.x - sim.nearest(e).f.c.x, e.z - sim.nearest(e).f.c.z), on = !!sim.nearest(e).g && sim.nearest(e).g.T, g = e.s * (on ? 1 : clamp(1 - far / 110, .15, .5)); sound.clang(.34 * g, .42); sound.burst(150, .5 * g, 1.3); if (on) { shake = Math.max(shake, .9 * e.s); buzz(e, .7 * e.s, .4, 450); } } else if (e.type === 'climb') sound.burst(900, .12, .12); else if (e.type === 'clip') { sound.burst(2600, .22, .07, 'bandpass'); buzz(e, 0, .4, 70); } else if (e.type === 'safe') { toast(`${n} is safe`, 'good'); sound.notes([660, 880]); } else if (e.type === 'slam') { shake = 1.4; toast('Wave strike!', 'bad'); sound.burst(420, .9, 1.1); rumble('pilot', 1, 1, 600); rumble('winch', .7, .7, 400); for (let i = 0; i < 5; i++) puffs.splash(e.x + (Math.random() - .5) * 4, e.y - 1.5, e.z + (Math.random() - .5) * 6, 5); } else if (e.type === 'ring') sound.burst(700, .12, .2); else if (e.type === 'caught') { toast(`${n} has the ring`, 'good'); sound.notes([520, 620]); } else if (e.type === 'bang' || e.type === 'snap') { const far = Math.min(e.distanceTo ? e.distanceTo(sim.nearest(e).f.c) : tmp.set(e.x, e.y, e.z).distanceTo(sim.nearest(e).f.c), 90), g = clamp(1 - far / 75, .06, 1); if (e.type === 'snap') { sound.burst(3200, .3 * g, .09, 'bandpass'); sound.clang(.16 * g, 2.2); } else { sound.clang(.42 * g * Math.min(1, .5 + (e.s || 1) * .2), .8); for (let i = 0; i < 4; i++) puffs.add(e.x + (Math.random() - .5) * 3, e.y - 1.2, e.z + (Math.random() - .5) * 3, (Math.random() - .5) * 3, 1.5, (Math.random() - .5) * 3, .5, .7, 0xb9b0a2, { op: .5, grow: 2.5, drag: 2, grav: 1 }); if (far < 16) { shake = Math.max(shake, .5 * g); buzz(e, .5 * g, .3, 160); } } } else if (e.type === 'knock') { sound.burst(320, .3, .22); if (tmp.set(e.x, e.y, e.z).distanceTo(sim.nearest(e).f.c) < 1.5) { shake = Math.max(shake, .7); buzz(e, .8, .5, 260); } }
  else if (e.type === 'board' || e.type === 'slap') { const c = sim.nearest(e).f.c, far = Math.hypot(e.x - c.x, e.y - c.y, e.z - c.z), k = clamp(1 - far / 75, 0, 1) * clamp(e.s / 2.6, .2, 1), up = e.type === 'slap' ? 1.35 : 1; if (k) { sound.burst(380, .5 * k, 1.5); sound.burst(110, .55 * k, 1); if (far < 22) { shake = Math.max(shake, .7 * k); buzz(c.x === undefined ? e : sim.nearest(e), .7 * k, .4, 320); } }
    if (far < 150) for (let j = 0; j < 9 + e.s * 5; j++) puffs.add(e.x + (Math.random() - .5) * 13, e.y + Math.random(), e.z + (Math.random() - .5) * 13, sim.wind.x * .3, (3 + Math.random() * 3.4 * Math.sqrt(e.s)) * up, sim.wind.z * .3, .5 + e.s * .1, 1.3 + Math.random() * .7, 0xf0fffa, { grav: 9, grow: 2.8, op: night ? .4 : .62, drag: .35 }); }
  else if (e.type === 'fade') { sound.notes([300, 240], 'sawtooth'); buzz(e, 1, 1, 700); } else if (e.type === 'drown') { sound.notes([240, 180, 120]); shake = Math.max(shake, .5); }
  else if (e.type === 'lost') { toast(`${n} went under`, 'bad'); sound.notes([260, 200, 150]); } else if (e.type === 'hit') { shake = Math.max(shake, .6); sound.burst(500, .25, .25); rumble('pilot', .7, .4, 150); } else if (e.type === 'crash') { shake = 1.6; sound.burst(700, 1, 1.4); puffs.splash(e.x, e.y - 1, e.z, 6); }
}
const dot = (d, id) => `<li ${id ? `id="${id}"` : ''} style="--c:${hex(Art.LOOK[d.look].suit)};--w:${d.warm}"><i></i></li>`;
function roster() { $('roster').innerHTML = sim.people.map((d, i) => dot(d, 'p' + i)).join(''); } // one dot each: the ring is how long they have left
// Who is doing what, in each player's colour
function badges() {
  const sea = !RESCUES[Crew.rescue].fire;
  const put = (id, l) => { const box = $(id); box.replaceChildren(); for (const k of l) { const m = Crew.badge(k), core = Crew.roles[k].ai; if (!m && !core) continue; const ids = Crew.holders(k); for (const id of ids.length ? ids : [null]) { const m = Crew.badge(k, id), e = document.createElement('span'); e.className = 'seat'; if (m) e.append(m); else { const a = document.createElement('span'); a.className = 'chip'; a.textContent = 'AI'; e.append(a); } e.append(Crew.roles[k].name); box.append(e); } } };
  put('who1', sea ? ['pilot'] : ['truck', 'firefighter']); put('who2', sea ? ['swimmer', 'winch', 'lookout'] : []); const P = Crew.members.has('touchP'), S = Crew.members.has('touchS'); $('pane1').classList.toggle('mine', P); $('pane2').classList.toggle('mine', S); document.body.classList.toggle('lone', P !== S);
}
const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  sim.people.forEach((d, i) => { const e = $('p' + i); if (!e) return; const c = d.state + (d.warm < .3 && d.state !== 'aboard' && d.state !== 'safe' ? ' low' : ''); if (e.className !== c) { e.className = c; e.setAttribute('aria-label', `${d.name}, ${{ water: 'in the water', hull: 'on the hull', carried: 'on the cable', boarding: 'coming in', aboard: 'on board', deck: 'on deck', raft: 'in the raft', held: 'with the swimmer', hung: 'on the cable', leaving: 'getting out', safe: 'safe', lost: 'lost', in: 'inside' }[d.state]}`); } e.style.setProperty('--w', d.warm.toFixed(3)); });
  if (sim.fire) { stage.asks(); return stage.hud(); } seaAsks();
  const y = sim.camYaw - view[0].a, c = Math.cos(y), s = Math.sin(y), rel = v => [v.x * c - v.z * s, v.x * s + v.z * c], [dx, dy] = rel(sim.heli.v), [wx, wy] = rel(sim.wind), k = v => clamp(v * 6, -30, 30);
  $('ball').setAttribute('transform', `translate(${k(dx)} ${k(dy)})`); $('windA').setAttribute('transform', `rotate(${Math.atan2(wx, -wy) * 57.3})`); $('fuel').setAttribute('stroke-dasharray', `${(sim.fuel / sim.fuelMax).toFixed(3)} 1`);
  marks();
}
// Buttons on whatever a swimmer can use
function seaAsks() {
  Ask.begin(); if (!sim.over) Crew.bodies().forEach((id, k) => { const d = sim.swimmers[k]; if (!id || !d) return; const n = shown(k), c = cams[n].c, r = n === 5 ? { x: 0, y: 0, w: innerWidth, h: innerHeight } : pane(n); if (r.w < 60 || r.h < 60) return; Ask.show(id, sim.asks(d), r, a => { tmp.set(a.x, a.y, a.z).project(c); return tmp.z > 1 ? null : [tmp.x * .5 + .5, .5 - tmp.y * .5]; }); Ask.hands(id, d.mode === 'free' && !d.g && d.wet > .3 && d.own.fade === null ? [['mode', 'Rest on float'], ['swap', 'Flare']] : [], r, performance.now() / 1000); }); Ask.end();
}
// The grip bar follows the swimmer.
const gripTags = [...document.querySelectorAll('.gripTag')];
function marks() { stage?.tags.forEach(e => e.style.display = 'none'); stage?.cuts.forEach(e => e.style.display = 'none');
  const put = (e, k, p, up2, show, m) => { const n = shown(k), c = cams[n].c, v = n === 5 ? { x: 0, y: 0, w: innerWidth, h: innerHeight } : pane(n); tmp.set(p.x, p.y + up2, p.z).project(c); if (!show || tmp.z > 1 || Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > .96) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${v.x + v.w * (tmp.x * .5 + .5) + m}px,${v.y + v.h * (.5 - tmp.y * .5)}px) translate(-50%,-100%)`; };
  gripTags.forEach((e, k) => { const d = sim.swimmers[k]; if (!d) { e.style.display = 'none'; return; } const g = d.own.grip, u = e.firstElementChild; u.style.width = g * 100 + '%'; u.className = g < .3 ? 'hot' : ''; if (d.own.fade !== null) { u.style.width = d.own.fade / 15 * 100 + '%'; u.className = 'hot fade'; } put(e, k, d.f.c, -.1, !sim.over && d.mode !== 'dead' && (d.mode === 'off' || d.mode === 'held' || g < 1), 46); });
}

// ---------- Screens ----------
function screen(m) { mode = m; Ask.clear(); document.body.dataset.mode = m; layout(); }
function start(o = {}) { apart = ease = 0; wide = false; sound.start(); paused = false; $('pause').hidden = true; mate = new Mate(); mates = [0, 1, 2].map(() => new Mate()); const n = Crew.bodies(true).filter(Boolean).length; if (onFire()) { load(new Fire.FireSim(opt.weather, { crew: ['truck', ...Array(Math.max(1, n)).fill('firefighter')], ...o })); badges(); screen('play'); canvas.focus(); toast('Fire'); return; } load(new Sim(opt.weather, { hold: opt.hold, mission: opt.mission, craft: craft(), swimmers: Math.max(1, n), ...o })); view = fresh4(); turnTo = fresh4(); badges(); screen('play'); canvas.focus(); toast('Mayday. ' + RESCUES[opt.mission].name); }
function title() { Crew.show(false); paused = false; $('pause').hidden = true; load(onFire() ? Object.assign(new Fire.FireSim(opt.weather, { front: true }), { demo: true }) : new Sim(opt.weather, { demo: true, hold: true, mission: opt.mission, craft: craft() })); screen('title'); }
function pause(v) { paused = v; $('pauseP').textContent = ''; $('pause').hidden = !v; if (v) (Input.last === 'pad' ? Menu.focus($('resume')) : $('resume').focus()); }
function crew() { $('mute').hidden = !!sound.x && sound.x.state === 'running'; Crew.show(true, mode === 'play'); $('pause').hidden = true; }
function back() { Crew.show(false); if (mode === 'play') pause(true); else if (mode === 'title') $('go').focus(); }
Crew.onBack = back; Crew.onGo = () => { badges(); if (Crew.playing && mode === 'play') { pause(false); canvas.focus(); } else start(); };
function finish() {
  const n = sim.people.length, s = sim.saved, why = sim.over; screen('end'); sound.score?.finish(s && why !== 'crash');
  $('endT').textContent = why === 'crash' ? sim.boatmode ? 'You sank' : 'You ditched' : why === 'drowned' ? 'Swimmer lost' : why === 'crew' ? 'Crew lost' : s === n ? 'Everyone is home' : s ? `${s} of ${n} saved` : 'Nobody came home';
  $('endL').innerHTML = sim.people.map(d => dot(d)).join(''); sim.people.forEach((d, i) => { const ok = (d.state === 'aboard' && why !== 'crash') || d.state === 'safe' || d.state === 'leaving', e = $('endL').children[i]; e.className = ok ? 'aboard' : 'lost'; e.setAttribute('aria-label', `${d.name}, ${ok ? 'saved' : 'lost'}`); });
  const order = Object.keys(WEATHER), nx = order[order.indexOf(opt.weather) + 1], won = s === n && why !== 'crash'; $('next').hidden = !(won && nx); if (nx) { $('next').textContent = 'Next: ' + (onFire() ? Fire.LEVELS : WEATHER)[nx].name; $('next').onclick = () => { pick(nx); title(); crew(); }; }
  if (won) { const b = store.get('best', {}); const bk = (craft() === 'boat' ? 'boat ' : '') + opt.mission + ' ' + opt.weather; const mark = sim.fire ? -sim.t : sim.fuel; if (!(b[bk] >= mark)) { b[bk] = mark; store.set('best', b); } sound.notes([520, 660, 780, 1040]); } const first = $('next').hidden ? $('again') : $('next'); if (Input.last === 'pad') Menu.focus(first); else first.focus();
}
function music() { $('mus').textContent = 'Music: ' + opt.music; sound.start(); sound.score?.volume(opt.music); }
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { sound.start(); $('mute').hidden = true; }, true); // browsers only allow sound after a click or key press, a controller does not count
// The title menu: one setting a row, left and right change it. Rows that do not apply to the rescue are left out.
const craft = () => RESCUES[opt.mission].only || opt.craft; // some rescues are helicopter only
const level = w => (onFire() ? Fire.LEVELS : WEATHER)[w].name.replace(' storm', ''), ORDER = Object.keys(WEATHER);
const ROWS = {
  mission: { all: () => Object.keys(RESCUES), say: v => RESCUES[v].name, set: v => { rescue(v); title(); } },
  weather: { all: () => ORDER, say: v => level(v), pips: v => ORDER.indexOf(v) + 1, set: v => { pick(v); title(); } },
  craft: { all: () => ['heli', 'boat'], say: v => v === 'boat' ? 'Lifeboat' : 'Helicopter', on: () => !RESCUES[opt.mission].only, set: v => { ride(v); title(); } },
  time: { all: () => ['day', 'night'], say: v => v === 'night' ? 'Night' : 'Day', on: () => !onFire(), set: v => clockTo(v) },
  hold: { all: () => [true, false], say: v => v ? 'Assisted' : 'Full control', on: () => craft() === 'heli', set: v => hold(v) }
};
function rows() { for (const e of document.querySelectorAll('.opt')) { const r = ROWS[e.dataset.o], v = opt[e.dataset.o], n = r.pips?.(v); e.hidden = !!r.on && !r.on(); e.children[2].firstElementChild.textContent = r.say(v); if (n) [...e.querySelectorAll('u')].forEach((u, i) => u.className = i < n ? 'on' : ''); e.setAttribute('aria-label', `${e.firstElementChild.textContent}: ${r.say(v)}`); } }
function turnRow(e, s) { const r = ROWS[e.dataset.o], l = r.all(); r.set(l[(l.indexOf(opt[e.dataset.o]) + s + l.length) % l.length]); rows(); }
document.querySelectorAll('.opt').forEach(e => e.onclick = v => { const b = e.getBoundingClientRect(), a = e.children[1].getBoundingClientRect(); turnRow(e, v.detail && v.clientX < (a.right + b.left + b.width * .5) / 2 && v.clientX > a.left - 12 ? -1 : 1); });
function pick(w) { opt.weather = w; store.set('opt', opt); setTime(onFire() ? 'night' : opt.time); rows(); }
function rescue(m) { opt.mission = m; Crew.turn(m); document.body.classList.toggle('fire', onFire()); setTime(onFire() ? 'night' : opt.time); ride(opt.craft); }
function ride(c) { opt.craft = c; Crew.craft = craft(); store.set('opt', opt); rows(); }
function clockTo(t) { opt.time = t; store.set('opt', opt); setTime(onFire() ? 'night' : t); rows(); } // a building fire is always at night
function hold(v) { opt.hold = v; store.set('opt', opt); rows(); }
const TURN = { slow: .65, normal: 1, fast: 1.5 }; function lookAt(v) { opt.look = TURN[v] ? v : 'normal'; store.set('opt', opt); $('lookB').textContent = 'Look speed: ' + opt.look; if (stage) stage.turn = TURN[opt.look]; }
$('lookB').onclick = () => { const l = Object.keys(TURN); lookAt(l[(l.indexOf(opt.look) + 1) % 3]); };
function camera(v) { opt.view = v; delete opt.cam; store.set('opt', opt); $('camB').textContent = v === 'free' ? 'Camera: free' : 'Camera: follows'; }
$('camB').onclick = () => camera(opt.view === 'free' ? 'follow' : 'free');
$('mus').onclick = () => { const l = ['low', 'medium', 'off']; opt.music = l[(l.indexOf(opt.music) + 1) % 3]; store.set('opt', opt); music(); }; $('go').onclick = crew; $('crewGo').onclick = e => Crew.go(e.pointerType === 'touch'); $('crewBack').onclick = back; $('crewHelp').onclick = () => { Crew.help = !Crew.help; Crew.draw(); }; $('swap').onclick = $('swap2').onclick = () => { if (mode === 'end') title(); crew(); }; $('again').onclick = () => start(); $('home').onclick = title; $('home2').onclick = title; $('resume').onclick = () => { pause(false); canvas.focus(); }; $('restart').onclick = () => start(); $('pz').onclick = () => pause(true); $('snd2').onclick = () => { sound.start(); setSound(!opt.sound); };

// ---------- Loop ----------
let last = 0, acc = 0, clock = 0, slow = 0, frames = 0;
function advance(dt) {
  if (Math.abs(dt - DT) < .0025) dt = DT; // steady 60 Hz screens get exactly one step a frame
  if (!paused) { acc = Math.min(acc + dt, DT * 5); while (acc >= DT) { let i; if (sim.fire) { i = stage.input(pend); if (mode === 'title' && sim.over && sim.overT > 5) return title(); } else if (mode === 'play') { i = input(); } else i = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, swim: { x: 0, y: 0 }, winch: mode === 'title' && !sim.boatmode ? clamp((sim.tanker ? 6 : sim.wx.base ? 6 : 9) - sim.L, -1, 1) : 0 }; if (globalThis.__bot && mode === 'play' && !sim.fire) i = globalThis.__bot(sim); sim.remember(); sim.step(i); acc -= DT; } clock += dt; mix = clamp(acc / DT, 0, 1); const undo = sim.blend(mix); sim.fire ? stage.draw(dt, clock) : draw(dt, clock); if (mode === 'play') hud(); undo(); if (mode === 'play') { if (sim.over && sim.overT > (sim.over === 'crash' ? 3.5 : 1.8)) finish(); } }
}
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; controls(); advance(dt); sound.update(); if (!paused || frames < 3 || stale) { render(); if (stale) stale--; } frames++;
  if (!paused && document.visibilityState === 'visible') { slow = slow * .95 + (dt > .024 ? 1 : 0) * .05; if (slow > .8 && quality > .7 && frames > 60) { quality *= .82; R.setPixelRatio(quality); layout(); render(); slow = .3; } } // keep it smooth on slower machines
  requestAnimationFrame(tick);
}
ride(opt.craft === 'boat' ? 'boat' : 'heli'); rescue(opt.mission); pick(opt.weather); hold(opt.hold); clockTo(opt.time === 'night' ? 'night' : 'day'); camera(opt.view); lookAt(opt.look); setSound(opt.sound); if (onFire()) title(); else { load(sim); screen('title'); } const hot = window.claude?.hot;
hot?.snapshot?.(() => mode === 'play' && !sim.over ? { run: { crew: [...Crew.members].map(([id, m]) => [id, m.role]), w: opt.weather, c: craft(), h: opt.hold, m: opt.mission, safe: sim.people.filter(p => p.state === 'safe').map(p => p.name), saved: sim.people.filter(p => p.state === 'aboard').map(p => p.name), fuel: sim.fuel } } : {});
const boot = d => { if (d?.run && WEATHER[d.run.w]) { opt.weather = d.run.w; opt.hold = d.run.h; if (d.run.c) ride(d.run.c); if (RESCUES[d.run.m]) rescue(d.run.m); pick(d.run.w); hold(d.run.h); for (const [id, role] of d.run.crew || []) Crew.join(id, role); start({ saved: d.run.saved, safe: d.run.safe, fuel: d.run.fuel }); pause(true); } }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
$('mus').textContent = 'Music: ' + opt.music; $('loading').remove(); globalThis.__game = { sound, get stage() { return stage; }, controls, get sim() { return sim; }, get ease() { return ease; }, info: R.info, start, advance, render, title, get view() { return view; }, get panes() { return ease < .001 ? [] : rects(); }, paneOf, cams, beacons }; requestAnimationFrame(tick);
}
