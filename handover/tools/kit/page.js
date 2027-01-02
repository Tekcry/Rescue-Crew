// Tool kit, the part that runs in the page (added by boot.js after the game has started and the worktree's own Clipping, Joints and audit helpers are in).
// A scene's setup says who is watched and what the controller does:
//   Kit.watch = [doll, ...]   Kit.names = ['Rescuer', ...]   Kit.act = i => { ... }   Kit.done = i => bool   Kit.label = i => 'text'
// Scenes ported from the animation audit (AA.tracks, AA.names, AA.act, LABEL) and from the joint tool's moves (JT.me, JT.act, JT.done, JT.label, JT.free) run as they stand: both ways of saying it are read.
(function () {
const T = THREE, J = ['hd', 'nk', 'sL', 'sR', 'hL', 'hR', 'eL', 'eR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR'], r4 = v => Math.round(v * 1e4) / 1e4, arr = v => [v.x, v.y, v.z];
const Kit = globalThis.Kit = { watch: null, names: null, act: null, done: null, label: null, rec: [], i: 0, notes: [] };
Kit.init = (sea, W, H) => {
  Kit.sea = sea; Kit.W = W; Kit.H = H;
  if (!globalThis.AA) globalThis.AA = { tracks: [], names: [], rec: [], stub: true };
  // the joint tool's moves speak to JT
  globalThis.JT = { sea, act: null, done: null, label: null, info: null, me: null, names: new Map(), hidden: new Set(),
    figs: () => Kit.figs(), draw: () => Kit.draw(), people: () => (S().dolls || []).filter(d => d && d.p && !d.dog && !d.gone), name: d => Kit.nameOf(d),
    // in space: off the seat and loose in the middle of a room, the way through the station open (as handover/tools/joints-moves.js sets it up)
    free: who => { const s = S(), d = who || s.crew[0]; try { for (const c of s.crew) c.nohat = false; if (s.ship) s.ship.dogs = s.ship.bleed = 1; if (s.st.hatch) { s.st.hatch.tube = 1; s.st.hatch.k = s.st.hatch.to = 1; } for (const h of s.st.hatches || []) h.k = h.to = 1; if (s.st.p) s.st.p.fill(1); for (const h of s.st.holes || []) h.open = false; if (s.st.sort) s.st.sort(); } catch (e) { Kit.notes.push('JT.free: ' + e.message); }
      const q = (s.people || []).find(m => !m.gone && m.z && m.z.room >= 0 && !m.strapped), at = q ? q.z.c.clone().add(V3(.9, .1, .2)) : V3(12, -.1, -.3); s.put(d, at, V3(1, 0, 0)); JT.me = d; } };
};
Kit.figs = () => Kit.sea ? __x('figs') : (St() && St().figs) || [];
Kit.draw = () => { if (Kit.sea && AA.drawNow) AA.drawNow(); else __game.render(); };
// who is watched: what the scene said, in any of the three ways
Kit.people = () => Kit.watch && Kit.watch.length ? Kit.watch : AA.tracks && AA.tracks.length ? AA.tracks : JT.me ? [JT.me] : (S().crew && S().crew.length ? [].concat(S().crew).filter(d => d && d.p) : []);
Kit.nameOf = d => { const P = Kit.people(), i = P.indexOf(d), n = Kit.names || (AA.names && AA.names.length ? AA.names : null); if (i >= 0 && n && n[i]) return n[i]; let m = JT.names.get(d); if (!m) { const base = d.name || d.role || 'somebody', taken = new Set(JT.names.values()); m = base; for (let k = 2; taken.has(m); k++) m = base + ' (' + k + ')'; JT.names.set(d, m); } return m; };
Kit.labelNow = () => { try { return Kit.label ? Kit.label(Kit.i) : globalThis.LABEL ? LABEL() : JT.label ? JT.label(Kit.i) : ''; } catch (e) { return ''; } };

// ----- clipping: the worktree's own Clipping, on the parts the scene names -----
// spec: { heli, deck, hook, allow } at sea (given to the audit's AA.set as it stands); 'fire' (Clipping.fire); 'space' (Clipping.strict or Clipping.space where the worktree has them).
// Kit.parts(set): a scene's own extra parts, added to the set before it is checked. Gives { list: [{ a, b, cm, allowed, at }] over the allowance only, note }
Kit.clip = spec => {
  const C = globalThis.Clipping; if (!C) return { list: [], note: 'no clipping tool in this worktree' };
  let r = null, note = null;
  if (spec === 'fire' || spec && spec.fire) { const set = C.fire(__game); if (Kit.parts) Kit.parts(set); Kit.seen(set); r = C.check(set, null, { min: 1 }); }
  else if (spec === 'space' || spec && spec.space) {
    if (C.strict && C.spaceSolid) { Kit.SOL = Kit.SOL || C.spaceSolid(__game); r = C.strict(__game, null, null, Kit.SOL, {}); }
    else if (C.space) r = C.space(__game, null, null);
    if (r) { /* the space measures read every suit and person in the station: kept to the pairs the watched are in, unless everybody was asked for. Their names there: P1, P2 ... for the crew, their own name for the others */ const s = S(), nm = Kit.people().map(d => d.own ? 'P' + (s.crew.indexOf(d) + 1) : d.name || 'somebody');
      if (!Kit.everybody) { r = { ...r, list: (r.list || []).filter(l => nm.some(n => String(l.a).startsWith(n + ' ') || String(l.b).startsWith(n + ' '))) }; note = 'space clipping: only the pairs the watched suit is in (' + nm.join(', ') + ' in the lines); --everybody lists everyone in the station'; } else note = 'space clipping: EVERYBODY in the station is in the list; the watched suit is ' + nm.join(', '); }
    else return { list: [], note: 'this worktree\'s clipping.js has no measure for space (Clipping.space): clipping NOT measured' };
  } else if (Kit.sea && AA.set) { const set = AA.set(spec || {}); if (Kit.parts) Kit.parts(set); Kit.seen(set); r = C.check(set, null, { min: 1 }); }
  else if (Kit.set) r = C.check(Kit.set(), null, { min: 1 });
  else return { list: [], note: 'no parts named for this scene: clipping NOT measured' };
  const list = (r.list || []).filter(l => l.bad !== undefined ? l.bad : l.cm > (l.allowed ?? 2)).map(l => ({ a: l.a, b: l.b, cm: l.cm, allowed: l.allowed ?? 2, at: l.at || null, cyl: l.cyl ?? undefined }));
  return { list, note };
};

// every part that was given to the clipping tool on any step, by name: what is not in this list was not measured (a strap, a rope, new gear)
Kit.partNames = new Set(); Kit.seen = set => { for (const p of (set && set.parts) || []) if (p && p.name) Kit.partNames.add(p.name); };

// ----- one row for the record: where every joint of everybody watched is, and what carries them -----
Kit.sample = () => {
  const s = S(), h = s.heli || null, qi = h && h.q ? new T.Quaternion().copy(h.q).conjugate() : null, v = new T.Vector3(), row = { t: r4(s.t || 0), d: [], hook: s.hook && s.hook.x !== undefined ? [r4(s.hook.x), r4(s.hook.y), r4(s.hook.z)] : null };
  for (const d of Kit.people()) { const w = [], hl = qi ? [] : null; for (const j of J) { const q = d.p[j]; w.push(r4(q.x), r4(q.y), r4(q.z)); if (hl) { v.set(q.x, q.y, q.z).sub(h.pos).applyQuaternion(qi); hl.push(r4(v.x), r4(v.y), r4(v.z)); } }
    let ring = null; try { if (typeof d.local === 'function') { d.local(0, .4, .17, v); ring = [r4(v.x), r4(v.y), r4(v.z)]; } } catch (e) { ring = null; } /* the chest ring, where js/main.js starts the strap it draws up to the hook */
    row.d.push({ w, hl, ring, wire: Kit.wireTo(d), rad: { aL: d.p.aL && d.p.aL.r || null, aR: d.p.aR && d.p.aR.r || null }, mode: d.mode || d.state || '', pin: d.own && d.own.pins ? Object.keys(d.own.pins).filter(j => d.own.pins[j]).join(' ') : '' }); }
  return row;
};

// how near the winch wire comes to the middle of a watched rescuer's head at this step, m (the animation audit's own measure, AA.wire, taken here at every step so that the record has the step too). null where there is no wire or the body is not a player's.
Kit.wireTo = d => { try { const s = S(); if (!Kit.sea || !d.own || !s.cable || !s.hoistNow) return null; const pts = [s.hoistNow, ...s.cable], q = d.p.hd; let m = 9; for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j], ax = b.x - a.x, ay = b.y - a.y, az = b.z - a.z, l = ax * ax + ay * ay + az * az || 1, u = Math.max(0, Math.min(1, ((q.x - a.x) * ax + (q.y - a.y) * ay + (q.z - a.z) * az) / l)); m = Math.min(m, Math.hypot(a.x + ax * u - q.x, a.y + ay * u - q.y, a.z + az * u - q.z)); } return m < 9 ? r4(m) : null; } catch (e) { return null; } };

// ----- the run: steps from..to (a step is one 1/60 s of the game), every one measured. Step 0 is the moment the setup left, before anything moves -----
Kit.begin = (clipSpec, everybody) => { Kit.spec = clipSpec; Kit.everybody = !!everybody; Kit.i = 0; Kit.ended = false; Kit.JW = globalThis.Joints ? Joints.watch() : null; if (Kit.sea && !AA.stub) { AA.on = true; AA.i = 0; AA.rec.length = 0; } Kit.rec = []; Kit.partNames = new Set(); };
Kit.measure = quick => {
  const i = Kit.i; if (Kit.sea && !AA.stub) { if (AA.rec.length <= i) AA.sample(); } Kit.rec[i] = Kit.sample();
  const row = { step: i, clip: [], joints: [], label: Kit.labelNow() }; if (quick) return row;
  Kit.draw();
  const c = Kit.clip(Kit.spec); row.clip = c.list; if (c.note && !Kit.notes.includes(c.note)) Kit.notes.push(c.note);
  if (Kit.JW) { const figs = Kit.figs(), P = Kit.everybody ? JT.people().filter(d => { const f = figs.find(f => f.d === d); return !!d.own || !f || !f.g || f.g.visible !== false; }) : Kit.people().filter(d => !d.dog);
    Kit.JW.step(P, i, d => figs.find(f => f.d === d), Kit.nameOf); row.joints = Kit.JW.now.map(f => ({ who: f.who, joint: f.joint, kind: f.what, value: f.figure, limit: f.limit, unit: f.unit, at: f.at.map(r4), drawn: !!f.drawn })); }
  return row;
};
// to: the last step wanted. quick: nothing measured but the positions (the second run, for the flagged pictures)
Kit.run = (to, quick) => {
  const rows = []; if (Kit.i === 0 && !Kit.rec.length) rows.push(Kit.measure(quick));
  while (Kit.i < to && !Kit.ended) { const i = Kit.i; if (Kit.act) Kit.act(i); if (globalThis.AA && AA.act && AA.act !== Kit.act) AA.act(i); /* a scene taken from the audit list says it this way */ if (JT.act) JT.act(i); go(1); Kit.i = i + 1; rows.push(Kit.measure(quick)); if (Kit.soles && !quick) Kit.soleStep(Kit.i); if (Kit.done && Kit.done(i) || JT.done && JT.done(i)) Kit.ended = true; }
  return { rows, ended: Kit.ended, at: Kit.i };
};
// The soles against the deck the body stands on (a scene's setup sets Kit.soles = true): every drawn point of each boot and its fin (what is hidden is left out), in the deck's own frame, against the deck's own surface (its floor(), or the hull's skin()).
// A true measure where the boxes are not: a box round a curved tube or a sloping plate overstates. deep = the lowest point under the surface; gap = the lowest point above it while the game has that foot planted (or, where the body has no step state, while it stands still).
// On the hull the distance is taken square to the steel (the height above it times how upright the steel faces there), not straight up the hull's own axis: on its steep sides straight up would overstate.
// The surface function is itself checked against what is DRAWN: every 10th step a ray straight down the deck's own axis under each foot joint, on to whatever is drawn there (people, and sheets that are never painted, left out); how far the nearest drawn surface is from the function is in the record (surfaceOffCm, surfaceWorstCm). About 0 = the figures are against the picture; a steady offset = a frame fault in the function, and the sole figures are off by as much.
Kit.sole = {}; { const p = new T.Vector3(), l = new T.Vector3(), O = new T.Vector3(), U = new T.Vector3(), A = new T.Vector3(), ray = new T.Raycaster(); ray.camera = new T.PerspectiveCamera();
  const surf = (v, x, y, z) => v.skin ? v.skin(x, z) : v.kind === 'rib' ? Math.min(v.floor(x, y + .45, z), v.floor(0, y + .45, 0)) /* the boat's deck, not the top of its tubes: the crew stand inside the tubes */ : v.floor(x, y + .45, z);
  const drawnOff = (d, v, j) => { const q = v.local(p.set(d.p[j].x, d.p[j].y, d.p[j].z), l), x = q.x, y = q.y, z = q.z, f = surf(v, x, y, z); if (f < -50) return null; v.world(0, 0, 0, O); v.world(0, 1, 0, U).sub(O).normalize(); v.world(x, f + 1.2, z, A); ray.set(A, U.clone().negate()); ray.near = 0; ray.far = 2.4;
    const scene = __x('scene'), mine = __x('figs').map(g => g.g).filter(Boolean), own = o => { for (let k = o; k; k = k.parent) if (mine.includes(k)) return true; return false; }, shown = o => { for (let k = o; k; k = k.parent) if (k.visible === false) return false; return true; }, paint = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && m.colorWrite !== false && m.visible !== false; };
    let best = null; for (const h of ray.intersectObjects(scene.children, true)) { if (!h.object.isMesh || !paint(h.object) || !shown(h.object) || own(h.object)) continue; const e = 1.2 - h.distance; if (best === null || Math.abs(e) < Math.abs(best)) best = e; } return best === null || Math.abs(best) > .5 ? NaN : best * 100; };
  Kit.soleStep = i => { Kit.watch.forEach((d, k) => { const v = d.g, fg = Kit.sea ? __x('figs').find(f => f.d === d) : null; if (!v || !v.local || !fg || !fg.ends) return; [2, 3].forEach(e => { const m = fg.ends[e] && fg.ends[e][0]; if (!m) return; let low = 1e9, n = 0; m.updateWorldMatrix(true, true);
    const walk = o => { if (o.visible === false) return; const a = o.geometry && o.geometry.attributes.position; if (a) for (let j = 0; j < a.count; j++) { p.fromBufferAttribute(a, j).applyMatrix4(o.matrixWorld); const q = v.local(p, l), x = q.x, y = q.y, z = q.z, f = surf(v, x, y, z); if (f < -50) continue; n++; const h = (y - f) * (v.skin && v.nn ? Math.min(1, Math.max(.3, v.nn.y)) : 1); if (h < low) low = h; } o.children.forEach(walk); }; walk(m);
    if (!n) return; const key = k + ':' + e, w = Kit.sole[key] || (Kit.sole[key] = { who: Kit.names[k] || 'body ' + k, limb: e === 2 ? 'left foot' : 'right foot', on: v.keel ? 'hull' : v.kind || v.type || 'deck', deepCm: 0, deepStep: 0, gapCm: 0, gapStep: 0, steps: 0, deepSteps: 0, sum: 0, all: 0, off: [], none: 0 }), st = d.step && d.step[e - 2], down = st ? st.on && !st.sw : (d.pace || 0) < .1 /* no step state to read: only while stood still */, cm = Math.round(-low * 1000) / 10;
    w.steps++; w.all += -cm; if (cm > 0) { w.sum += cm; if (cm > 2) w.deepSteps++; } if (cm > w.deepCm) { w.deepCm = cm; w.deepStep = i; } if (down && -cm > w.gapCm) { w.gapCm = -cm; w.gapStep = i; }
    if (i % 10 === 0) { try { const o = drawnOff(d, v, e === 2 ? 'fL' : 'fR'); if (o === null) { /* off the surface */ } else if (o !== o) w.none++; else w.off.push(o); } catch (err) { if (!Kit.notes.includes('sole surface check: ' + err.message)) Kit.notes.push('sole surface check: ' + err.message); } } }); }); }; }
const r1 = v => Math.round(v * 10) / 10, med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
Kit.result = () => ({ soles: Object.values(Kit.sole).map(w => ({ ...w, meanDeepCm: Math.round(w.sum / Math.max(1, w.steps) * 10) / 10, meanHeightCm: Math.round(w.all / Math.max(1, w.steps) * 10) / 10, surfaceSamples: w.off.length, surfaceOffCm: w.off.length ? r1(med(w.off)) : null, surfaceWorstCm: w.off.length ? r1(w.off.reduce((m, x) => Math.abs(x) > Math.abs(m) ? x : m, 0)) : null, surfaceNone: w.none, sum: undefined, all: undefined, off: undefined, none: undefined })), parts: [...Kit.partNames], rec: Kit.sea && !AA.stub ? AA.rec : null, own: Kit.rec, who: Kit.people().map(d => Kit.nameOf(d)), jointLines: Kit.JW ? Kit.JW.lines() : null, jointList: Kit.JW ? Kit.JW.list().map(f => ({ who: f.who, joint: f.joint, kind: f.what, value: f.figure, limit: f.limit, unit: f.unit, step: f.step, steps: f.steps, first: f.first, last: f.last, at: f.at.map(r4), drawn: !!f.drawn, severity: f.severity })) : null, notes: Kit.notes });

// ----- pictures: the four views. A view is { heli: [eye, at, fov] } in the helicopter's own metres, { body: [right, up, forward], aim: [right, up, forward], fov, who } in the watched body's own axes from its middle,
// { from: k, fov } out of the head of watched body k at the first, { world: [eye, at, fov] }, or a function in the page giving [eye, at, fov]. -----
Kit.cam = (view, who) => {
  const P = Kit.people(), d = P[view && view.who !== undefined ? view.who : who || 0] || P[0], F = d.f, c = F.c;
  if (typeof view === 'function') return view(d);
  if (view.heli) { const h = S().heli; return [arr(h.point(new T.Vector3(...view.heli[0]), new T.Vector3())), arr(h.point(new T.Vector3(...view.heli[1]), new T.Vector3())), view.heli[2] || 36]; }
  if (view.world) return view.world;
  if (view.from !== undefined) { const o = P[view.from], e = new T.Vector3(o.p.hd.x, o.p.hd.y, o.p.hd.z), to = new T.Vector3().copy(c).sub(e).normalize(); e.addScaledVector(to, .35); /* just in front of their face, so their own helmet is not the picture */ return [arr(e), arr(c), view.fov || 60]; }
  const at = (o, base) => new T.Vector3().copy(base).addScaledVector(F.right, o[0]).addScaledVector(F.up, o[1]).addScaledVector(F.fwd, o[2]);
  if (view.feet) { /* round the feet, in the frame of what they stand on: [right, up, ahead] from the point of the surface under the middle of the two feet, up being the deck's own up, ahead the way the body faces along the deck. Rides with a rolling deck, so the feet stay in the picture */ const v = d.g, o = view.feet, a = view.aim || [0, .1, 0], mid = new T.Vector3((d.p.fL.x + d.p.fR.x) / 2, (d.p.fL.y + d.p.fR.y) / 2, (d.p.fL.z + d.p.fR.z) / 2), up = new T.Vector3(0, 1, 0); let base = mid;
    if (v && v.local && v.world) { const q = v.local(mid, new T.Vector3()), f = v.skin ? v.skin(q.x, q.z) : v.kind === 'rib' ? v.floor(0, q.y + .45, 0) : v.floor(q.x, q.y + .45, q.z), O = v.world(0, 0, 0, new T.Vector3()); up.copy(v.world(0, 1, 0, new T.Vector3())).sub(O).normalize(); if (f > -50) base = v.world(q.x, f, q.z, new T.Vector3()); }
    const fw = new T.Vector3().copy(F.fwd).addScaledVector(up, -F.fwd.dot(up)); if (fw.lengthSq() < .01) fw.copy(F.up).addScaledVector(up, -F.up.dot(up)); if (view.own && v && v.world) fw.copy(v.world(0, 0, -1, new T.Vector3())).sub(v.world(0, 0, 0, new T.Vector3())); /* own: ahead is the vessel's own bow, whichever way the body has turned */ fw.normalize(); const r = new T.Vector3().crossVectors(fw, up), pt = o => arr(new T.Vector3().copy(base).addScaledVector(r, o[0]).addScaledVector(up, o[1]).addScaledVector(fw, o[2])); return Kit.clearEye([pt(o), pt(a), view.fov || 32], view); }
  if (view.level) { /* round the body on the level, whichever way up it is: [east, up, north] turned to the way it faces over the ground */ const f = new T.Vector3(F.fwd.x, 0, F.fwd.z); if (f.lengthSq() < .01) f.set(F.up.x, 0, F.up.z); f.normalize(); const r = new T.Vector3(-f.z, 0, f.x), o = view.level, a = view.aim || [0, 0, 0]; return Kit.clearEye([arr(new T.Vector3().copy(c).addScaledVector(r, o[0]).addScaledVector(f, o[2]).setY(c.y + o[1])), arr(new T.Vector3().copy(c).addScaledVector(r, a[0]).addScaledVector(f, a[2]).setY(c.y + a[1])), view.fov || 36], view); }
  return Kit.clearEye([arr(at(view.body, c)), arr(at(view.aim || [0, 0, 0], c)), view.fov || 36], view);
};
// a camera placed round a body may be the other side of a wall: it is brought in along its own line until nothing solid stands between it and what it looks at (the watched bodies themselves left out). view.clear === false leaves it where it is
Kit.clearEye = (cam, view) => { if (view && view.clear === false) return cam; try { const scene = Kit.sea ? __x('scene') : St().scene, a = new T.Vector3(...cam[1]), e = new T.Vector3(...cam[0]), dir = e.clone().sub(a), far = dir.length(), ray = new T.Raycaster(a, dir.normalize(), .05, far), mine = Kit.figs().map(f => f.g).filter(Boolean); /* people are not walls: nobody counts as in the way */ ray.camera = new T.PerspectiveCamera();
  const own = o => { for (let q = o; q; q = q.parent) if (mine.includes(q)) return true; return false; }, shown = o => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }, solid = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return o.isMesh && m && !m.transparent && m.depthWrite !== false; };
  const sides = new Map(); if (!Kit.sea) scene.traverse(o => { for (const m of [].concat(o.material || [])) if (m && m.side !== T.DoubleSide && !sides.has(m)) { sides.set(m, m.side); m.side = T.DoubleSide; } }); /* on a stage (fire, space) a wall is often drawn on one face only, and a ray from the body outwards meets its back: for this one ray every face counts, or the camera is left the far side of the wall */
  const block = h => h.distance > (Kit.sea ? .45 : .3) && solid(h.object) && shown(h.object) && !own(h.object), widen = d => Math.max(cam[2], Math.min(100, 2 * Math.atan(1.15 / d) * 180 / Math.PI)) /* brought in close, the lens is widened so that the whole body is still in the picture */;
  try { const hit = ray.intersectObjects(scene.children, true).find(block);
    if (hit && Kit.sea) { const d = Math.max(.9, hit.distance - .15); cam = [arr(a.clone().addScaledVector(dir, d)), cam[1], widen(d)]; }
    else if (hit) { /* on a stage the room is tight: never pushed back out through the wall. If the wall is nearer than 1.1 m the same view is tried swung round the body (40, 80 and 120 degrees either way and from straight opposite, level and raised) and the clearest line is taken; view notes cannot say which, so the picture's own note does: Kit.swung */
      let best = { d: hit.distance - .12, dir: dir.clone(), swung: 0 }; if (best.d < 1.1) { const up = new T.Vector3(0, 1, 0), side = new T.Vector3().crossVectors(dir, up); if (side.lengthSq() < .01) side.set(1, 0, 0); side.normalize();
        for (const lift of [0, .5]) for (const turn of [40, -40, 80, -80, 120, -120, 180]) { const v = dir.clone().applyAxisAngle(up, turn * Math.PI / 180).applyAxisAngle(side, lift).normalize(); ray.set(a, v); ray.far = far; const h = ray.intersectObjects(scene.children, true).find(block), d = h ? h.distance - .12 : far; if (d > best.d + .25) best = { d, dir: v, swung: turn }; if (best.d >= 1.6) break; } }
      const d = Math.max(.35, Math.min(far, best.d)); cam = [arr(a.clone().addScaledVector(best.dir, d)), cam[1], widen(d)]; if (best.swung) Kit.swung = (Kit.swung || 0) + 1; }
  } finally { for (const [m, s] of sides) m.side = s; } } catch (err) { /* left where it is */ } return cam; };
const DEF = { front: { level: [0, .25, 4.2] }, side: { level: [4.2, .25, 0] }, back: { level: [0, .25, -4.2] }, other: { level: [6.5, 3.5, 6.5], fov: 24 } };
// a view may ask for the helicopter not to be drawn in its own picture (hide: 'heli', or a 4th item { hide: 'heli' } from a view function): from behind somebody in the doorway the cabin floor hides everything below the chest.
// Its meshes are put on a layer no camera draws for that one picture and put back at once; people, hook and wire stay. Nothing is measured from pictures, so no figure changes.
// The player's camera and the small pictures in the corner take a second to reach their places after a scene has put somebody somewhere else: that second is drawn before the first step, with the rescue standing still, so a film begins with the picture as it is in play (record.js)
Kit.settle = () => { if (!Kit.sea) return; const cams = __x('cams'), draw = __x('()=>draw(1/60,sim.t)'); for (let n = 0; n < 120; n++) { for (const c of cams) c.fresh = true; draw(); } };
Kit.shoot = name => { const view = Kit.views && Kit.views[name] || Kit.specs && Kit.specs[name] || DEF[name], raw = name === 'side' && Kit.still || Kit.cam(view) /* still: record.js has planned it (steady.js) */, cam = raw.slice(0, 3), hide = view && view.hide || raw[3] && raw[3].hide, undo = []; if (hide === 'heli') { try { const people = Kit.figs().map(f => f.g).filter(Boolean); (function walk(o) { if (people.includes(o)) return; if (o.isMesh || o.isLine || o.isPoints || o.isSprite) { undo.push([o, o.layers.mask]); o.layers.set(31); } for (const k of o.children) walk(k); })(__game.heli.g); } catch (e) { /* no helicopter here */ } } if (Kit.still && name === 'side' && Kit.sea) for (const o of __x('H').nav || []) if (!undo.some(u => u[0] === o)) { undo.push([o, o.layers.mask]); o.layers.set(31); } /* the helicopter's navigation lights: each is a bright ball that covers what is being shown. The player's own screen keeps them */ bare(true); try { look(...cam); } finally { for (const [o, m] of undo) o.layers.mask = m; } return cam; };
// a player's own body is left out of their own picture: in these pictures it is wanted (called by look() on a stage, between the game's own drawing and the shot)
Kit.unhide = () => { const P = Kit.people(); for (const f of Kit.figs()) if (P.includes(f.d) && f.g) f.g.visible = true; };
// every joint of everybody watched, for telling whether a second run is the same run
Kit.state = () => Kit.people().map(d => J.map(j => [d.p[j].x, d.p[j].y, d.p[j].z]).flat());
})();
