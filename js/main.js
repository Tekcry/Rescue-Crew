// Rescue Crew - game loop, shared camera, sound, HUD and screens
{
const { Sim, WEATHER, DT, LMIN, clamp } = Rescue, { Figure, V, PAL } = Art, $ = i => document.getElementById(i), T = THREE;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('rescue-crew.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('rescue-crew.' + k, JSON.stringify(v)); } catch {} } };
let opt = { weather: 'storm', hold: true, sound: true, music: 'low', time: 'day', mission: 'trawler', ...store.get('opt', {}) }; if (!WEATHER[opt.weather]) opt.weather = 'storm'; if (!RESCUES[opt.mission]) opt.mission = 'trawler';
let sim, mode = 'title', paused = false, figs = [], mate = new Mate(); Crew.store = store;

// ---------- Scene ----------
const canvas = $('view'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(PAL.fog); R.autoClear = false; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false;
const scene = new T.Scene(); scene.fog = new T.FogExp2(PAL.fog, Art.FOG);
const hemi = new T.HemisphereLight(0xd5eef2, 0x2c6673, 1.75), sun = new T.DirectionalLight(0xfff1d8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 150 }); sun.shadow.bias = -.004; sun.shadow.normalBias = .09; scene.add(hemi, sun, sun.target);
sim = new Sim(opt.weather, { demo: true, hold: true, mission: opt.mission });
const sky = Art.skyDome(), sea = Art.ocean(sim.sea), rain = Art.rain(), puffs = new Art.Puffs(), H = Art.helicopter(), wrecks = [0, 1, 2].map(() => Art.wreck()); scene.add(sky.m, sea.m, rain.m, puffs.m, H.g, ...wrecks.map(w => w.g)); let decks = [], boxes = Art.cargo(90), mix = 1; scene.add(boxes.g);
const spot = new T.SpotLight(0xfff0c4, 55, 70, .2, .25, 1.15); scene.add(spot, spot.target);
const cone = new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true).translate(0, -.5, 0), new T.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: .075, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false })); cone.renderOrder = 5; scene.add(cone);
const flares = [0, 1, 2].map(() => ({ g: Art.glow('#ff4a32', 5), m: Art.mesh(Art.rod(.045, .34), 0xd8332a, { line: false }), p: V(), lit: 1 })), flareL = new T.PointLight(0xff3a22, 60, 26, 1.6); scene.add(flareL, ...flares.flatMap(f => [f.g, f.m])); const lampGlow = Art.glow('#fff0c0', 1.6); scene.add(lampGlow);
const ropeM = new T.InstancedMesh(Art.rod(.036, 1, .036, 6), Art.toon(0xffe27a), 16); ropeM.frustumCulled = false; scene.add(ropeM); const hookM = Art.mesh(new T.TorusGeometry(.11, .04, 8, 14), 0xdfe6ea); scene.add(hookM);
const bolt = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, fog: false })); bolt.frustumCulled = false; scene.add(bolt);
let junkM = [], night = false;
const beacons = Array.from({ length: 14 }, () => { const g = Art.glow('#eaffb0', 1.3); g.visible = false; scene.add(g); return g; }); // the little lights on life vests
function setTime(t) { night = t === 'night'; const f = Art.time(night); R.setClearColor(new T.Color().setHex(f, T.LinearSRGBColorSpace)); scene.fog.color.setHex(f); hemi.color.setHex(night ? 0x7f9fc9 : 0xd5eef2); hemi.groundColor.setHex(night ? 0x0c1c2c : 0x2c6673); sun.color.setHex(night ? 0xa9c6ff : 0xfff1d8); sun.intensity = night ? .75 : 2.3; spot.intensity = night ? 150 : 55; cone.material.opacity = night ? .11 : .075; }

function load(s) {
  sim = s; decks.forEach(d => { scene.remove(d.a.g); d.a.g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }); decks = s.decks.map(d => { const a = d.raft ? Art.raft() : Art[d.kind](d); scene.add(a.g); return { d, a }; }); flares.forEach(f => f.lit = 1); pull = 1; figs.forEach(f => scene.remove(f.g)); junkM.forEach(m => scene.remove(m)); figs = s.dolls.map(d => { const f = new Figure(d); scene.add(f.g); return f; }); junkM = s.junk.map(j => { const m = Art.junk(j.kind); scene.add(m); return m; }); sea.setSea(s.sea); cams.forEach(c => c.fresh = true); roster();
}

// ---------- Cameras: one shared view that peels apart when the swimmer goes down, and closes up again ----------
// 0 pilot, 1 winch, 2 title, 3 shared. At apart = 0 the two halves are slices of one picture, so the join is invisible.
const cams = [0, 1, 2, 3].map(() => ({ c: new T.PerspectiveCamera(55, 1, .1, 1500), p: V(), l: V(), bp: V(), bl: V(), mp: V(), ml: V(), fresh: true })); let views = [], side = true, wide = false, apart = 0, ease = 0, view = [{ a: 0, t: 0, A: 0, T: 0 }, { a: 0, t: 0, A: 0, T: 0 }], turnTo = [{ a: 0, t: 0 }, { a: 0, t: 0 }];
let pull = 1, over = 0; const SPLIT_AT = 9.5, JOIN_AT = 7.5, SPLIT_TIME = 1.1;
function layout() {
  const w = innerWidth, h = innerHeight; document.documentElement.style.setProperty('--z', clamp(Math.min(w / 1280, h / 720), 1, 3).toFixed(3)); side = w > h * 1.05; document.body.classList.toggle('side', side); R.setSize(w, h, false);
  views = side ? [{ x: 0, y: 0, w: w / 2, h }, { x: w / 2, y: 0, w: w / 2, h }] : [{ x: 0, y: h / 2, w, h: h / 2 }, { x: 0, y: 0, w, h: h / 2 }];
}
let quality = Math.min(devicePixelRatio || 1, 2); R.setPixelRatio(quality); let stale = 2; for (const e of ['resize', 'fullscreenchange', 'orientationchange']) addEventListener(e, () => { layout(); stale = 2; });
const up = V(), tmp = V(), tmp2 = V(), M = new T.Matrix4(), q4 = new T.Quaternion(), qa = new T.Quaternion(), qb = new T.Quaternion(), YU = V(0, 1, 0), one = V(1, 1, 1); let shake = 0;
// How much of the line from a player to their camera is clear of the ship and her containers
function sight(a, b) { let k = 1; for (const { d } of decks) { if (d.raft || d.gone) continue; const p = d.local(a, tmp2).clone(), q = d.local(b, tmp2).clone(); if (Math.abs(p.z) > d.half + 9) continue; const hw = d.width(p.z), hull = d.T && p.y < -.2 && Math.abs(p.x) > hw - 1 ? [{ x0: -hw, x1: hw, y0: -d.deep, y1: -.1, z0: -d.half, z1: d.half }] : []; for (const l of [d.solid, d.cargo, hull]) for (const o of l) { if (o.roof) continue; for (const m of [.35, .05]) { let t0 = 0, t1 = 1; for (const [s, e, lo, hi] of [[p.x, q.x, o.x0 - m, o.x1 + m], [p.y, q.y, o.y0 - m, o.y1 + m], [p.z, q.z, o.z0 - m, o.z1 + m]]) { const v = e - s; if (Math.abs(v) < 1e-5) { if (s < lo || s > hi) t0 = 2; continue; } const x = (lo - s) / v, y = (hi - s) / v; t0 = Math.max(t0, Math.min(x, y)); t1 = Math.min(t1, Math.max(x, y)); } if (t0 >= t1 || t0 > .02) { if (t0 < t1 && t0 < k) k = t0; break; } } } } return k; } // standing right against a wall: tries again without the margin
const indoors = () => { const v = sim.tanker; if (!v || v.gone) return false; const l = v.local(sim.swimmer.f.c, tmp2), r = Rescue.ROOM; return Math.abs(l.x) < r.x && l.z > r.z0 && l.z < r.z1 && l.y > r.y - .5 && l.y < r.top; };
function cameras(dt, t) {
  // The camera belongs to the players: nothing the helicopter does turns it. The stick moves a goal and the view eases after it.
  for (let i = 0; i < 2; i++) { const o = turnTo[i], f = v => v * Math.abs(v) * .6 + v * .4, m = ease < .001 && mode === 'play' ? [0, 1] : [i]; for (const j of m) { const v = view[j]; v.A += f(o.a) * 1.7 * dt; v.T = clamp(v.T + f(o.t) * 1 * dt, -.5, 1.1); } }
  for (const v of view) { const e = 1 - Math.exp(-6 * dt), l = 2.4 * dt; v.a += clamp((v.A - v.a) * e, -l, l); v.t += clamp((v.T - v.t) * e, -l, l); }
  if (ease < .001) Object.assign(view[1], view[0]);
  const h = sim.heli.pos, y = sim.camYaw, s = sim.swimmer.f.c; const cy = Math.cos(y), sy = Math.sin(y), sees = (x, z) => sim.sea.at(x, z, sim.t, {}).h;
  const foot = sim.loose || !!sim.swimmer.g, room = indoors();
  // The camera rig trails its subject smoothly, then the free look swings the whole rig round that subject
  const go = (cam, px, py, pz, lx, ly, lz, k, w, X, Y, Z) => {
    const e = cam.fresh ? 1 : 1 - Math.exp(-k * 2 * dt); cam.fresh = false; cam.mp.lerp(tmp.set(px, py, pz), e); cam.ml.lerp(tmp.set(lx, ly, lz), e); cam.bp.lerp(cam.mp, e); cam.bl.lerp(cam.ml, e); // eased twice, so it never starts or stops with a jerk
     cam.p.copy(cam.bp); cam.l.copy(cam.bl);
    if (w && (w.a || w.t)) { qa.setFromAxisAngle(tmp.set(cy, 0, -sy), -w.t); qb.setFromAxisAngle(YU, -w.a).multiply(qa); for (const p of [cam.p, cam.l]) { p.x -= X; p.y -= Y; p.z -= Z; p.applyQuaternion(qb); p.x += X; p.y += Y; p.z += Z; } }
    if (cam === cams[1]) { const k = foot ? Math.max(.2, sight(tmp.set(X, Y + .7, Z).clone(), cam.p)) : 1; pull += (k - pull) * (1 - Math.exp(-(k < pull ? 12 : 2) * dt)); if (pull < .995) { cam.p.sub(tmp.set(X, Y + .7, Z)).multiplyScalar(pull).add(tmp); cam.p.y += (1 - pull) * 1.6; } }
    cam.p.y = Math.max(cam.p.y, sees(cam.p.x, cam.p.z) + 1.3); const j = calm ? 0 : shake * .25; cam.c.position.copy(cam.p).add(tmp.set(Math.sin(t * 47) * j, Math.sin(t * 53) * j, 0)); cam.c.lookAt(cam.l);
  };
  if (mode === 'title') { const a = 2.45 + Math.sin(t * .1) * .3, w = innerWidth > 860, r = (w ? 25 : 30) * (sim.tanker ? 2.3 : 1.5), wx = Math.cos(a + 1.57), wz = Math.sin(a + 1.57), o = w ? 6.5 : 0; go(cams[2], Math.cos(a) * r + h.x * .5, sim.tanker ? 24 : 15, Math.sin(a) * r + h.z * .5, h.x * .6 + wx * o * 1.6, w ? sim.tanker ? 19 : 11 : 6, h.z * .6 + wz * o * 1.6, 2); return; }
  // how far apart are the two players? Split past one distance, rejoin at a shorter one, so it never flickers
  const gap = Math.hypot(s.x - h.x, s.y - h.y, s.z - h.z); if (gap > SPLIT_AT) wide = true; else if (gap < JOIN_AT) wide = false;
  apart = clamp(apart + (wide ? dt : -dt) / SPLIT_TIME, 0, 1); ease = apart * apart * apart * (apart * (apart * 6 - 15) + 10);
  // shared camera: keeps both in frame and backs off as the cable runs out
  const vs = sim.heli.v, ss = Math.min(1, vs.length() / 20), mx = (h.x * 1.2 + s.x * .8) / 2, my = (h.y + s.y) / 2, mz = (h.z * 1.2 + s.z * .8) / 2, bk = (side ? 18 : 25) + gap * .75 + ss * 4, sd = 7; go(cams[3], mx + sy * bk + cy * sd, my + 3.2 + gap * .12, mz + cy * bk - sy * sd, mx - sy * 5, my + .9, mz - cy * 5, 5, view[0], mx, my, mz);
  // chase camera
  // over a deck it lifts and looks down, so the pilot can see the rope and who is at the end of it
  over += ((sim.decks.length && sim.swimmer.mode !== 'sill' && gap < 60 ? 1 : 0) - over) * (1 - Math.exp(-1.2 * dt));
  const v = sim.heli.v, sp = Math.min(1, v.length() / 20), rb = 22 + sp * 4 - over * 3; go(cams[0], h.x + sy * rb, h.y + 6.8 + over * 8, h.z + cy * rb, h.x - sy * 12 * (1 - over * .5), h.y + 3.6 - over * 11, h.z - cy * 12 * (1 - over * .5), 5, view[0], h.x, h.y, h.z);
  // winch camera: looks steeply down while the swimmer is high, drops to wave level when they are in the water
  const hi = foot ? 0 : clamp((s.y - sees(s.x, s.z)) / 14, 0, 1), n = sim.L < 3 && !foot ? 1 : 0, off = foot ? 0 : n ? 6.5 : 1.6, back = room ? 4.6 : foot ? 7.4 : 9.2 - hi * 1.2, lift = room ? 6.2 : foot ? 3 : 4 + hi * 3.6 - n * 5.4;
  go(cams[1], s.x + sy * back + cy * off, s.y + lift, s.z + cy * back - sy * off, s.x - sy * 1.2, s.y + (foot ? .9 : .4) - hi * .9, s.z - cy * 1.2, 7, view[1], s.x, s.y, s.z);
}

// ---------- Draw state from physics ----------
const foam = []; let flash = 0, nextBolt = 6, rot = 0, flareP = V();
function draw(dt, t) {
  const h = sim.heli; H.g.position.copy(h.pos); H.g.quaternion.copy(h.q); rot += dt * 26 * sim.rotor; H.rotor.rotation.y = rot; H.tail.rotation.x = rot * 2.3; H.disc.material.opacity = .15 * sim.rotor; H.drum.rotation.y += sim.reel * dt * 3;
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
  // people look at whoever is helping them
  const tg = sim.target(), sw = sim.swimmer; for (const f of figs) { const d = f.d; f.update(t, d === sw ? (sim.carry || sim.tow || (tg && tg.dist < 14 && tg.d) || {}).p?.hd : d === sim.pilot ? null : d === sim.crew ? sw.p.hd : d.state === 'aboard' || d.state === 'safe' ? null : sw.f.c.distanceTo(d.f.c) < 25 ? sw.p.hd : h.pos, dt); }
  // flares: in the hand of whoever has one, then left burning on their hull until the sea reaches it
  const src = sim.people.filter(d => d.cast.flare || d.cast.on === 'hull'); let main = null, md = 1e9;
  flares.forEach((f, i) => { const d = src[i]; f.g.visible = f.m.visible = !!d; if (!d) return; const held = d.state === 'hull' || d.state === 'deck';
    if (held) { const a = d.p.aR, e = d.p.eR; tmp.set(a.x - e.x, a.y - e.y, a.z - e.z).normalize(); f.m.position.set(a.x, a.y, a.z).addScaledVector(tmp, .17); f.m.quaternion.setFromUnitVectors(YU, tmp); f.p.copy(f.m.position).addScaledVector(tmp, .2); } else if (d.boat) { d.boat.point(tmp.set(0, 3.0, -4.5), f.p); f.m.position.copy(f.p); }
    const wet = !held && !d.boat || sim.sea.at(f.p.x, f.p.z, sim.t, {}).h > f.p.y + .3; f.lit += ((wet ? 0 : 1) - f.lit) * .1; f.fl = f.lit * (.85 + .15 * Math.sin(t * 31 + i) * Math.sin(t * 17 + i)); const far = h.pos.distanceTo(f.p); f.g.position.copy(f.p); f.g.scale.setScalar((4 + far * .05) * f.fl + .01); f.m.visible = f.lit > .05; if (f.lit > .3 && far < md) { md = far; main = f; }
    if (f.lit > .5 && far < 130 && Math.random() < dt * 22) puffs.add(f.p.x, f.p.y, f.p.z, Math.random() - .5, 2.6, Math.random() - .5, .35, 2.6, Math.random() < .5 ? 0xff9c86 : 0xffc4b0, { grav: -1.2, drag: .8, grow: 4.5, op: .5 }); });
  const fl = main ? main.fl : 0; if (main) flareP.copy(main.p); flareL.position.copy(flareP).y += .5; flareL.intensity = 60 * fl;
  // searchlight follows the swimmer, or sweeps ahead in transit
  const lp = h.point(tmp.set(.75, -1.95, -3), V()), aim = sim.aim ? sim.aim : mode === 'title' || sim.loose || (tg && h.pos.distanceTo(tg.d.f.c) < 55) ? (sim.L > 3 || sim.loose || !tg ? sw.f.c : tg.d.f.c) : h.point(tmp.set(Math.sin(t) * 6, -22, -34), V()), dir = V().copy(aim).sub(lp).normalize(); spot.position.copy(lp); spot.target.position.copy(lp).addScaledVector(dir, 10); lampGlow.position.copy(lp); const len = Math.min(60, (lp.y + 1) / Math.max(.15, -dir.y)); cone.position.copy(lp); cone.quaternion.setFromUnitVectors(V(0, -1, 0), dir); cone.scale.set(len * .2, len, len * .2);
  const on = night && sim.engine > .5; spot.visible = cone.visible = lampGlow.visible = on;
  // sea
  const u = sea.u, ab = sim.above ?? 20; u.t.value = sim.t; u.o.value.set(Math.round(sw.f.c.x), Math.round(sw.f.c.z)); u.heli.value.copy(h.pos); u.wash.value = clamp(1.25 - ab / 24, 0, 1) * sim.rotor; foam.length = 0; for (const b of sim.boats) foam.push([b, 5.4, 14.4, clamp(1 + (b.pos.y + 4.4) / 3.5, 0, 1)]); for (const d of sim.decks) if (!d.raft && !d.gone) foam.push([d, d.hw + (d.T ? 1.4 : 9), d.half + (d.T ? 2 : 8), d.T ? clamp(1 + (d.pos.y + 10) / 10, 0, 1) : 1]); for (let i = 0; i < 4; i++) { const f = foam[i]; if (!f) { u.bs.value[i].z = 0; continue; } const bf = tmp.set(0, 0, -1).applyQuaternion(f[0].q), bl = Math.hypot(bf.x, bf.z) || 1; u.boat.value[i].set(f[0].pos.x, f[0].pos.z, -bf.z / bl, bf.x / bl); u.bs.value[i].set(f[1], f[2], f[3]); } u.sp.value.copy(lp); u.sd.value.copy(dir).multiplyScalar(on ? 1 : -1); u.fl.value.copy(flareP); u.fk.value = fl; u.mk.value.set(sim.aim ? sim.aim.x : 0, sim.aim ? sim.aim.z : 0, sim.aim && !night ? 1 : 0); // by day the lookout's aim is a ring on the water
  beacons.forEach((b, i) => { const d = sim.people[i]; b.visible = night && !!d && (d.state === 'water' || d.state === 'hull') && (t + i * .37) % 1.4 < .9; if (b.visible) b.scale.setScalar(1 + h.pos.distanceTo(d.f.c) * .05); if (b.visible) b.position.set(d.p.nk?.x ?? d.f.c.x, (d.p.nk?.y ?? d.f.c.y) + .62, d.p.nk?.z ?? d.f.c.z); });
  // lightning
  flash *= Math.exp(-dt * 5); if (!calm && t > nextBolt) { nextBolt = t + 7 + Math.random() * 14; flash = .75; const a = Math.random() * 6.28, r = 420; let x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r, y = 260; const pts = []; while (y > 0) { const nx = x + (Math.random() - .5) * 34, ny = y - 12 - Math.random() * 18, nz = z + (Math.random() - .5) * 34; pts.push(x, y, z, nx, ny, nz); x = nx; y = ny; z = nz; } bolt.geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); setTimeout(() => sound.thunder(), 900 + Math.random() * 1500); }
  bolt.material.opacity = clamp(flash * 2 - .3, 0, 1); u.flash.value = sky.u.flash.value = flash; hemi.intensity = (night ? .62 : 1.75) + flash * 2; sky.u.t.value = t; rain.u.t.value = t; rain.u.v.value.set(sim.wind.x * .8, -27, sim.wind.z * .8);
  // spray off the water under the rotor and off wave crests
  if (sim.rotor > .5 && ab < 22) { const n = (22 - ab) * dt * 9; for (let i = 0; i < 3; i++) if (Math.random() < n) { const a = Math.random() * 6.28, r = 6 + Math.random() * 7, x = h.pos.x + Math.cos(a) * r, z = h.pos.z + Math.sin(a) * r; puffs.add(x, sim.sea.at(x, z, sim.t, {}).h + .1, z, Math.cos(a) * 7, 1.6, Math.sin(a) * 7, .3, .8, 0xf0fffa, { grav: 2, grow: 2.2, op: .5 }); } }
  for (const e of sim.events) { if (e.type === 'splash') puffs.splash(e.x, e.y, e.z, e.s); else event(e); } sim.events.length = 0; puffs.step(dt, sim.wind);
  if (sim.over === 'crash' && sim.overT < 3 && Math.random() < .5) puffs.add(h.pos.x, h.pos.y + 1, h.pos.z, Math.random() - .5, 3, Math.random() - .5, .7, 2.2, Math.random() < .5 ? 0x39414e : 0x66707c, { grav: -1, grow: 3, op: .7 });
  if (sim.hull < .75 && !sim.over && Math.random() < dt * (1 - sim.hull) * 24) puffs.add(h.pos.x, h.pos.y + 2.2, h.pos.z, Math.random() - .5, 2, 1 + Math.random(), .8, 2.2, 0x4a525e, { grav: -1, grow: 3, op: .55 }); // damage shows as smoke, not a number
  shake *= Math.exp(-dt * 4); if (sim.load > 2.6 && mode === 'play' && !paused) { shake = Math.max(shake, .25); if (t > (draw.r || 0)) { draw.r = t + .3; rumble('winch', .6, .5, 160); } }
  if (mode === 'play' && sim.grip < .3 && sim.grip > 0 && sim.swimmer.mode === 'off' && t > (draw.g || 0)) { draw.g = t + .25 + sim.grip * 2; rumble('swimmer', 0, .5, 90); sound.burst(260, .1, .1); } // arms giving out
  sun.target.position.copy(h.pos).lerp(sw.f.c, .5); sun.position.copy(sun.target.position).add(tmp.set(-37, 56, 31)); cameras(dt, t);
}
const divider = $('split'), eye = V(), aimAt = V();
function pass(c, x, y, w, h, near = true) { for (const { a } of decks) if (a.lid) a.lid.visible = !(near && indoors()); R.setViewport(x, y, w, h); R.setScissor(x, y, w, h); R.setScissorTest(true); R.clear(); R.render(scene, c); }
function render() {
  const W = innerWidth, HH = innerHeight, pr = R.getPixelRatio(), scale = f => puffs.u.k.value = HH * pr / (2 * Math.tan(f * Math.PI / 360)); R.shadowMap.needsUpdate = true;
  if (mode === 'title') { const c = cams[2].c; c.fov = W < HH ? 72 : 55; c.aspect = W / HH; c.updateProjectionMatrix(); scale(c.fov); divider.style.opacity = 0; return pass(c, 0, 0, W, HH); }
  const k = ease, base = side ? 55 : 66, fov = base + ((side ? (W / 2 / HH < .8 ? 70 : 55) : 92) - base) * k, sh = cams[3]; scale(fov);
  // Each half slides from "my slice of the shared picture" to "centred on my own player"
  for (let i = 0; i < 2; i++) {
    const v = views[i], c = cams[i].c; eye.copy(sh.p).lerp(cams[i].p, k); aimAt.copy(sh.l).lerp(cams[i].l, k); const j = calm ? 0 : shake * .25; c.position.copy(eye).add(tmp.set(Math.sin(clock * 47) * j, Math.sin(clock * 53) * j, 0)); c.lookAt(aimAt); c.fov = fov; c.aspect = W / HH;
    const ox = side ? (i ? W / 2 : 0) + (i ? -1 : 1) * W / 4 * k : 0, oy = side ? 0 : (i ? HH / 2 : 0) + (i ? -1 : 1) * HH / 4 * k; c.setViewOffset(W, HH, ox, oy, v.w, v.h); c.updateMatrixWorld();
  }
  if (k < .001) { const c = sh.c, a = cams[0].c; c.position.copy(a.position); c.quaternion.copy(a.quaternion); c.fov = fov; c.aspect = W / HH; c.updateProjectionMatrix(); pass(c, 0, 0, W, HH); }
  else for (let i = 0; i < 2; i++) { const v = views[i]; pass(cams[i].c, v.x, v.y, v.w, v.h, !!i); }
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
    else if (mode === 'play' && !paused) { if (h.k === 'menu') pause(true); else if (h.id.startsWith('pad') && !Crew.members.has(h.id)) { if (Crew.drop(h.id)) badges(); } else if ((h.k === 'act' || h.k === 'call' || h.k === 'back' || h.k === 'clip' || h.k === 'center') && Crew.members.has(h.id)) (pend[h.id] || (pend[h.id] = {}))[h.k] = true; }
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
  if (['up', 'down', 'left', 'right'].includes(k)) Menu.move(box, k); else if (k === 'act' || k === 'menu') (k === 'act' && at >= 0 ? b[at] : box.querySelector('.main:not([hidden])'))?.click();
}
function rumble(role, strong, weak, ms) { const id = Crew.holder(role) || (role === 'winch' ? Crew.holder('pilot') : null); if (!calm && id) Input.rumble(id, strong, weak, ms); }
function input() {
  const H = r => Crew.holder(r), rd = r => H(r) ? Input.read(H(r)) : null, took = (r, k) => { const p = pend[H(r)]; return !!(p && p[k]); };
  const p = rd('pilot'), s = rd('swimmer'), w = rd('winch'), l = rd('lookout'), a = s ? null : mate.swimmer(sim), deck = l || w, toss = r => took(r, H(r) && H(r).startsWith('pad') ? 'back' : 'act');
  // The pilot flies by the nose. The swimmer and the light move the way the camera faces.
  const by = (o, a) => { const c = Math.cos(a), n = Math.sin(a); return { x: o.x * c + o.y * n, y: o.y * c - o.x * n }; }, A = view[0].a, B = view[1].a;
  const i = { pilot: p ? { x: p.x, y: p.y, yaw: p.turn, up: p.lift } : mate.pilot(sim), swim: s ? by(s, B) : { x: a.x, y: a.y }, grab: s ? took('swimmer', 'act') : a.grab, clip: s ? took('swimmer', 'clip') : a.clip, clipHold: !!(s && s.clip), handL: !!(s && s.handL), handR: !!(s && s.handR), hold: !s && a.hold, up: !!(s && s.act), help: toss('winch') || took('lookout', 'act'), light: deck && by(deck, A), ring: !sim.onPad && (l ? took('lookout', 'act') : toss('winch')) };
  i.winch = w ? -clamp((w.winch || 0) + w.lift, -1, 1) : p ? -(p.winch || 0) : i.pilot.winch; // the pilot runs the winch, unless someone took that seat
  const sum = (...l) => ({ a: clamp(l.reduce((v, o) => v + (o ? (o.look || 0) : 0), 0), -1, 1), t: clamp(l.reduce((v, o) => v + (o ? (o.tilt || 0) : 0), 0), -1, 1) }); turnTo = [sum(p, l, l && { look: l.turn }), sum(s, w)];
  for (const [k, l] of [[0, ['pilot', 'lookout']], [1, ['swimmer', 'winch']]]) if (l.some(r => pend[H(r)]?.center)) { const v = view[k], to = sim.camYaw - sim.yaw; v.A = v.a + Math.atan2(Math.sin(to - v.a), Math.cos(to - v.a)); v.T = 0; if (ease < .001) { view[1 - k].A = v.A; view[1 - k].T = 0; } }
  if (Object.keys(pend).some(id => pend[id].call || (pend[id].back && id.startsWith('pad') && id !== H('winch')))) { const d = sim.call(); if (d) { toast(`Next: ${d.name}`); sound.notes([620, 620]); } }
  for (const k in pend) delete pend[k]; return i;
}
{ const at = new Map(); // drag on the picture with a finger or the mouse to look around
  canvas.addEventListener('pointerdown', e => { if (mode !== 'play' || paused) return; at.set(e.pointerId, [e.clientX, e.clientY, ease > .5 && (side ? e.clientX > innerWidth / 2 : e.clientY > innerHeight / 2) ? 1 : 0]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { const p = at.get(e.pointerId); if (!p) return; const v = view[p[2]], k = 3.2 / Math.min(innerWidth, innerHeight); v.A -= (e.clientX - p[0]) * k; v.T = clamp(v.T + (e.clientY - p[1]) * k * .7, -.5, 1.1); if (ease < .001) Object.assign(view[1 - p[2]], { A: v.A, T: v.T }); p[0] = e.clientX; p[1] = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => at.delete(e.pointerId)); }
for (const el of document.querySelectorAll('.stick')) { const who = Input.touch[el.dataset.s], nub = el.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = el.getBoundingClientRect(), R2 = r.width / 2; let x = (e.clientX - r.left - R2) / R2, y = (e.clientY - r.top - R2) / R2; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } who.x = x; who.y = -y; nub.style.transform = `translate(${x * 32}px,${y * 32}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; who.x = who.y = 0; nub.style.transform = ''; };
  el.addEventListener('pointerdown', e => { id = e.pointerId; el.setPointerCapture(id); mv(e); e.preventDefault(); }); el.addEventListener('pointermove', mv); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
for (const el of document.querySelectorAll('[data-b]')) { const [id, k, v] = el.dataset.b.split(' '), off = () => { if (v && Input.touch[id][k] === +v) Input.touch[id][k] = 0; el.classList.remove('on'); }; el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); if (v) Input.touch[id][k] = +v; if (!v || k === 'act' || k === 'clip') Input.hit(id, k); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, off); }
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch'); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); }, true);

// ---------- Sound: recorded helicopter and score, the rest synthesised ----------
const sound = {
  start() { if (this.x) { this.x.resume(); return; } try { const x = this.x = new (window.AudioContext || webkitAudioContext)(), o = this.out = x.createGain(); o.gain.value = opt.sound ? .5 : 0; o.connect(x.destination); const nb = this.nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type, f, q, g) => { const s = x.createBufferSource(), fl = x.createBiquadFilter(), v = x.createGain(); s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; v.gain.value = g; s.connect(fl).connect(v).connect(o); s.start(); return { f: fl.frequency, g: v.gain, v }; };
    this.wind = noise('bandpass', 420, .7, .1); this.rain = noise('highpass', 4200, .3, .035); this.groan = noise('bandpass', 74, 14, 0); this.heli = new Rotor(x, o);
    const w = x.createOscillator(), wg = x.createGain(); w.type = 'sawtooth'; w.frequency.value = 120; wg.gain.value = 0; w.connect(wg).connect(o); w.start(); this.wf = w.frequency; this.wg = wg.gain; this.score = new Score(x, o); this.score.volume(opt.music); } catch { this.x = null; } },
  update() { if (!this.x) return; this.score.follow(mode, paused, sim); const n = this.x.currentTime, s = (p, v) => p.setTargetAtTime(v, n, .08), live = mode === 'play' && !paused ? 1 : .3; s(this.wind.g, (.07 + sim.wind.length() * .006) * live); s(this.wind.f, 300 + sim.wind.length() * 16); s(this.rain.g, .035 * live); this.heli.fly(sim, live); const T = sim.tanker, f = sim.swimmer.f.c, near = T && !T.gone ? clamp(1.3 - Math.max(0, Math.abs(f.z - T.pos.z) - T.half + Math.abs(f.y - T.pos.y)) / 40, 0, 1) : 0, m = Math.sin(n * .31) * Math.sin(n * .83 + 1); s(this.groan.g, near * live * clamp(T ? T.k * 1.6 : 0, 0, 1) * Math.max(0, m) * 1.6); s(this.groan.f, 62 + 26 * Math.sin(n * .47) + 8 * Math.sin(n * 2.1)); s(this.wg, mode === 'play' && !paused ? Math.min(.035, Math.abs(sim.reel) * .01) : 0); s(this.wf, 90 + Math.abs(sim.reel) * 32); },
  burst(f, g, dur, type = 'lowpass') { if (!this.x || !opt.sound) return; const x = this.x, s = x.createBufferSource(), fl = x.createBiquadFilter(), v = x.createGain(); s.buffer = this.nb; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, x.currentTime); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f * .25), x.currentTime + dur); v.gain.setValueAtTime(g, x.currentTime); v.gain.exponentialRampToValueAtTime(.001, x.currentTime + dur); s.connect(fl).connect(v).connect(this.out); s.start(); s.stop(x.currentTime + dur); },
  notes(l, type = 'triangle') { if (!this.x || !opt.sound) return; l.forEach((f, i) => { const x = this.x, o = x.createOscillator(), g = x.createGain(), t = x.currentTime + i * .11; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.2, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g).connect(this.out); o.start(t); o.stop(t + .4); }); },
  // struck steel: a few ringing partials over a thud, for the ship and her containers
  clang(g, low = 1) { if (!this.x || !opt.sound || g < .02) return; this.burst(300 * low, g * 1.2, .5); const x = this.x, t = x.currentTime; [97, 163, 241, 389, 563].forEach((f, i) => { const o = x.createOscillator(), v = x.createGain(), d = 1.3 / (1 + i * .6); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * low * (.96 + Math.random() * .08), t); o.frequency.exponentialRampToValueAtTime(f * low * .93, t + d); v.gain.setValueAtTime(g * .3 / (1 + i * .7), t); v.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(v).connect(this.out); o.start(t); o.stop(t + d); }); },
  thunder() { this.burst(240, .8, 2.6); }
};
function setSound(v) { opt.sound = v; store.set('opt', opt); $('snd2').textContent = v ? 'Sound on' : 'Sound off'; if (sound.out) sound.out.gain.value = v ? .5 : 0; }

// ---------- HUD ----------
const hex = n => '#' + n.toString(16).padStart(6, '0');
const toast = m => { $('toast').textContent = m; }; // for screen readers only, never drawn
function event(e) {
  const d = sim.people.reduce((a, b) => b.f.c.distanceTo(e) < a.f.c.distanceTo(e) ? b : a), n = d.name;
  if (e.type === 'grab') { toast(`Got ${n}`, 'good'); sound.notes([520, 700]); rumble('swimmer', .4, .6, 180); } else if (e.type === 'aboard') { toast(`${n} is on board`, 'good'); sound.notes([520, 660, 880]); }
  else if (e.type === 'slip') { toast(`${n} fell!`, 'bad'); sound.notes([330, 220], 'sawtooth'); shake = 1; rumble('swimmer', 1, .6, 500); }
  else if (e.type === 'weak') { rumble('swimmer', .2, .8, 250); } else if (e.type === 'hold') { sound.burst(1500, .1, .05, 'bandpass'); rumble('swimmer', 0, .3, 60); } else if (e.type === 'lurch') { const far = Math.hypot(e.x - sim.swimmer.f.c.x, e.z - sim.swimmer.f.c.z), on = !!sim.swimmer.g && sim.swimmer.g.T, g = e.s * (on ? 1 : clamp(1 - far / 110, .15, .5)); sound.clang(.34 * g, .42); sound.burst(150, .5 * g, 1.3); if (on) { shake = Math.max(shake, .9 * e.s); rumble('swimmer', .7 * e.s, .4, 450); } } else if (e.type === 'climb') sound.burst(900, .12, .12); else if (e.type === 'clip') { sound.burst(2600, .22, .07, 'bandpass'); rumble('swimmer', 0, .4, 70); } else if (e.type === 'safe') { toast(`${n} is safe`, 'good'); sound.notes([660, 880]); } else if (e.type === 'slam') { shake = 1.4; toast('Wave strike!', 'bad'); sound.burst(420, .9, 1.1); rumble('pilot', 1, 1, 600); rumble('winch', .7, .7, 400); for (let i = 0; i < 5; i++) puffs.splash(e.x + (Math.random() - .5) * 4, e.y - 1.5, e.z + (Math.random() - .5) * 6, 5); } else if (e.type === 'ring') sound.burst(700, .12, .2); else if (e.type === 'caught') { toast(`${n} has the ring`, 'good'); sound.notes([520, 620]); } else if (e.type === 'bang' || e.type === 'snap') { const far = Math.min(e.distanceTo ? e.distanceTo(sim.swimmer.f.c) : tmp.set(e.x, e.y, e.z).distanceTo(sim.swimmer.f.c), 90), g = clamp(1 - far / 75, .06, 1); if (e.type === 'snap') { sound.burst(3200, .3 * g, .09, 'bandpass'); sound.clang(.16 * g, 2.2); } else { sound.clang(.42 * g * Math.min(1, .5 + (e.s || 1) * .2), .8); for (let i = 0; i < 4; i++) puffs.add(e.x + (Math.random() - .5) * 3, e.y - 1.2, e.z + (Math.random() - .5) * 3, (Math.random() - .5) * 3, 1.5, (Math.random() - .5) * 3, .5, .7, 0xb9b0a2, { op: .5, grow: 2.5, drag: 2, grav: 1 }); if (far < 16) { shake = Math.max(shake, .5 * g); rumble('swimmer', .5 * g, .3, 160); } } } else if (e.type === 'knock') { sound.burst(320, .3, .22); if (tmp.set(e.x, e.y, e.z).distanceTo(sim.swimmer.f.c) < 1.5) { shake = Math.max(shake, .7); rumble('swimmer', .8, .5, 260); } }
  else if (e.type === 'lost') { toast(`${n} went under`, 'bad'); sound.notes([260, 200, 150]); } else if (e.type === 'hit') { shake = Math.max(shake, .6); sound.burst(500, .25, .25); rumble('pilot', .7, .4, 150); } else if (e.type === 'crash') { shake = 1.6; sound.burst(700, 1, 1.4); puffs.splash(e.x, e.y - 1, e.z, 6); }
}
const dot = (d, id) => `<li ${id ? `id="${id}"` : ''} style="--c:${hex(Art.LOOK[d.look].suit)};--w:${d.warm}"><i></i></li>`;
function roster() { $('roster').innerHTML = sim.people.map((d, i) => dot(d, 'p' + i)).join(''); } // one dot each: the ring is how long they have left
// Who is doing what, in each player's colour
function badges() {
  const put = (id, l) => { const box = $(id); box.replaceChildren(); for (const k of l) { const m = Crew.badge(k), core = Crew.roles[k].ai; if (!m && !core) continue; const e = document.createElement('span'); e.className = 'seat'; if (m) e.append(m); else { const a = document.createElement('span'); a.className = 'chip'; a.textContent = 'AI'; e.append(a); } e.append(Crew.roles[k].name); box.append(e); } };
  put('who1', ['pilot']); put('who2', ['swimmer', 'winch', 'lookout']); $('pane1').classList.toggle('mine', Crew.holder('pilot') === 'touchP'); $('pane2').classList.toggle('mine', Crew.holder('swimmer') === 'touchS');
}
const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud() {
  sim.people.forEach((d, i) => { const e = $('p' + i), c = d.state + (d === sim.called ? ' called' : '') + (d.warm < .3 && d.state !== 'aboard' && d.state !== 'safe' ? ' low' : ''); if (e.className !== c) { e.className = c; e.setAttribute('aria-label', `${d.name}, ${{ water: 'in the water', hull: 'on the hull', carried: 'on the cable', boarding: 'coming in', aboard: 'on board', deck: 'on deck', raft: 'in the raft', held: 'with the swimmer', hung: 'on the cable', leaving: 'getting out', safe: 'safe', lost: 'lost' }[d.state]}`); } e.style.setProperty('--w', d.warm.toFixed(3)); });
  const y = sim.camYaw - view[0].a, c = Math.cos(y), s = Math.sin(y), rel = v => [v.x * c - v.z * s, v.x * s + v.z * c], [dx, dy] = rel(sim.heli.v), [wx, wy] = rel(sim.wind), k = v => clamp(v * 6, -30, 30);
  $('ball').setAttribute('transform', `translate(${k(dx)} ${k(dy)})`); $('windA').setAttribute('transform', `rotate(${Math.atan2(wx, -wy) * 57.3})`); $('fuel').setAttribute('stroke-dasharray', `${(sim.fuel / sim.fuelMax).toFixed(3)} 1`);
  $('grip2').style.width = sim.grip * 100 + '%'; $('grip2').className = sim.grip < .3 ? 'hot' : ''; marks();
}
// A name tag only appears over the person a player has called, and only when they are in view. The grip bar follows the swimmer.
const tags = Array.from({ length: 14 }).map(() => { const e = document.createElement('div'); e.className = 'tag'; $('play').prepend(e); return e; }), gripTag = $('gripTag');
function marks() {
  const W = innerWidth, HH = innerHeight, one = ease < .001, v = one ? { x: 0, w: W, h: HH } : views[1], top = one || side ? 0 : HH / 2, c = one ? cams[3].c : cams[1].c;
  const put = (e, p, up2, show, m) => { tmp.set(p.x, p.y + up2, p.z).project(c); if (!show || tmp.z > 1 || Math.abs(tmp.x) > 1 || Math.abs(tmp.y) > .96) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${v.x + v.w * (tmp.x * .5 + .5) + m}px,${top + v.h * (.5 - tmp.y * .5)}px) translate(-50%,-100%)`; };
  tags.forEach((e, i) => { const d = sim.people[i]; if (d) { e.textContent = d.name; } put(e, d ? d.p.hd : sim.swimmer.p.hd, .75, d && d === sim.called && sim.heli.pos.distanceTo(d.f.c) < 55 && Rescue.OUT[d.state], 0); });
  put(gripTag, sim.swimmer.f.c, -.1, !sim.over && (sim.swimmer.mode !== 'sill' && !(sim.loose && sim.swimmer.g) || sim.grip < 1 && !sim.loose), 46);
}

// ---------- Screens ----------
function screen(m) { mode = m; document.body.dataset.mode = m; layout(); }
function start(o = {}) { apart = ease = 0; wide = false; sound.start(); paused = false; $('pause').hidden = true; mate = new Mate(); load(new Sim(opt.weather, { hold: opt.hold, mission: opt.mission, ...o })); for (const v of view) v.a = v.t = v.A = v.T = 0; for (const v of turnTo) v.a = v.t = 0; badges(); screen('play'); canvas.focus(); toast('Mayday. ' + RESCUES[opt.mission].name); }
function title() { Crew.show(false); paused = false; $('pause').hidden = true; load(new Sim(opt.weather, { demo: true, hold: true, mission: opt.mission })); screen('title'); }
function pause(v) { paused = v; $('pauseP').textContent = ''; $('pause').hidden = !v; if (v) (Input.last === 'pad' ? Menu.focus($('resume')) : $('resume').focus()); }
function crew() { $('mute').hidden = !!sound.x && sound.x.state === 'running'; Crew.show(true, mode === 'play'); $('pause').hidden = true; }
function back() { Crew.show(false); if (mode === 'play') pause(true); else if (mode === 'title') $('go').focus(); }
Crew.onBack = back; Crew.onGo = () => { badges(); if (Crew.playing && mode === 'play') { pause(false); canvas.focus(); } else start(); };
function finish() {
  const n = sim.people.length, s = sim.saved, why = sim.over; screen('end'); sound.score?.finish(s && why !== 'crash');
  $('endT').textContent = why === 'crash' ? 'You ditched' : s === n ? 'Everyone is home' : s ? `${s} of ${n} saved` : 'Nobody came home';
  $('endL').innerHTML = sim.people.map(d => dot(d)).join(''); sim.people.forEach((d, i) => { const ok = (d.state === 'aboard' && why !== 'crash') || d.state === 'safe' || d.state === 'leaving', e = $('endL').children[i]; e.className = ok ? 'aboard' : 'lost'; e.setAttribute('aria-label', `${d.name}, ${ok ? 'saved' : 'lost'}`); });
  const order = Object.keys(WEATHER), nx = order[order.indexOf(opt.weather) + 1], won = s === n && why !== 'crash'; $('next').hidden = !(won && nx); if (nx) { $('next').textContent = 'Next: ' + WEATHER[nx].name; $('next').onclick = () => { pick(nx); title(); crew(); }; }
  if (won) { const b = store.get('best', {}); const bk = opt.mission + ' ' + opt.weather; if (!(b[bk] >= sim.fuel)) { b[bk] = sim.fuel; store.set('best', b); } sound.notes([520, 660, 780, 1040]); } const first = $('next').hidden ? $('again') : $('next'); if (Input.last === 'pad') Menu.focus(first); else first.focus();
}
function music() { $('mus').textContent = 'Music ' + opt.music; sound.start(); sound.score?.volume(opt.music); }
for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { sound.start(); $('mute').hidden = true; }, true); // browsers only allow sound after a click or key press, a controller does not count
function pick(w) { opt.weather = w; store.set('opt', opt); document.querySelectorAll('[data-w]').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === w)); }
function rescue(m) { opt.mission = Crew.rescue = m; store.set('opt', opt); document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }
function clockTo(t) { opt.time = t; store.set('opt', opt); setTime(t); document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); }
function hold(v) { opt.hold = v; store.set('opt', opt); document.querySelectorAll('[data-h]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.h === '1') === v)); }
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { rescue(b.dataset.m); title(); }); document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { pick(b.dataset.w); title(); }); document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => hold(b.dataset.h === '1'));
$('mus').onclick = () => { const l = ['low', 'medium', 'off']; opt.music = l[(l.indexOf(opt.music) + 1) % 3]; store.set('opt', opt); music(); }; $('go').onclick = crew; $('crewGo').onclick = e => Crew.go(e.pointerType === 'touch'); $('crewBack').onclick = back; $('crewHelp').onclick = () => { Crew.help = !Crew.help; Crew.draw(); }; $('swap').onclick = $('swap2').onclick = () => { if (mode === 'end') title(); crew(); }; $('again').onclick = () => start(); $('home').onclick = title; $('home2').onclick = title; $('resume').onclick = () => { pause(false); canvas.focus(); }; $('restart').onclick = () => start(); $('pz').onclick = () => pause(true); $('snd2').onclick = () => { sound.start(); setSound(!opt.sound); };

// ---------- Loop ----------
let last = 0, acc = 0, clock = 0, slow = 0, frames = 0;
function advance(dt) {
  if (Math.abs(dt - DT) < .0025) dt = DT; // steady 60 Hz screens get exactly one step a frame
  if (!paused) { acc = Math.min(acc + dt, DT * 5); while (acc >= DT) { let i; if (mode === 'play') { i = input(); } else i = { pilot: { x: 0, y: 0, yaw: 0, up: 0 }, swim: { x: 0, y: 0 }, winch: mode === 'title' ? clamp((sim.tanker ? 6 : sim.wx.base ? 6 : 9) - sim.L, -1, 1) : 0 }; if (globalThis.__bot && mode === 'play') i = globalThis.__bot(sim); sim.remember(); sim.step(i); acc -= DT; } clock += dt; mix = clamp(acc / DT, 0, 1); const undo = sim.blend(mix); draw(dt, clock); if (mode === 'play') hud(); undo(); if (mode === 'play') { if (sim.over && sim.overT > (sim.over === 'crash' ? 3.5 : 1.8)) finish(); } }
}
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; controls(); advance(dt); sound.update(); if (!paused || frames < 3 || stale) { render(); if (stale) stale--; } frames++;
  if (!paused && document.visibilityState === 'visible') { slow = slow * .95 + (dt > .024 ? 1 : 0) * .05; if (slow > .8 && quality > .7 && frames > 60) { quality *= .82; R.setPixelRatio(quality); layout(); render(); slow = .3; } } // keep it smooth on slower machines
  requestAnimationFrame(tick);
}
rescue(opt.mission); pick(opt.weather); hold(opt.hold); clockTo(opt.time === 'night' ? 'night' : 'day'); document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => clockTo(b.dataset.t)); setSound(opt.sound); load(sim); screen('title'); const hot = window.claude?.hot;
hot?.snapshot?.(() => mode === 'play' && !sim.over ? { run: { crew: [...Crew.members].map(([id, m]) => [id, m.role]), w: opt.weather, h: opt.hold, m: opt.mission, safe: sim.people.filter(p => p.state === 'safe').map(p => p.name), saved: sim.people.filter(p => p.state === 'aboard').map(p => p.name), fuel: sim.fuel } } : {});
const boot = d => { if (d?.run && WEATHER[d.run.w]) { opt.weather = d.run.w; opt.hold = d.run.h; if (RESCUES[d.run.m]) rescue(d.run.m); pick(d.run.w); hold(d.run.h); for (const [id, role] of d.run.crew || []) Crew.join(id, role); start({ saved: d.run.saved, safe: d.run.safe, fuel: d.run.fuel }); pause(true); } }; hot?.ready ? hot.ready(boot) : boot(hot?.data);
$('mus').textContent = 'Music ' + opt.music; $('loading').remove(); globalThis.__game = { controls, get sim() { return sim; }, get ease() { return ease; }, info: R.info, start, advance, render, title, get view() { return view; }, cams, beacons }; requestAnimationFrame(tick);
}
