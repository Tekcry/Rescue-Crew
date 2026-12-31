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
  const s = S(), h = s.heli || null, qi = h && h.q ? new T.Quaternion().copy(h.q).conjugate() : null, v = new T.Vector3(), row = { t: r4(s.t || 0), d: [] };
  for (const d of Kit.people()) { const w = [], hl = qi ? [] : null; for (const j of J) { const q = d.p[j]; w.push(r4(q.x), r4(q.y), r4(q.z)); if (hl) { v.set(q.x, q.y, q.z).sub(h.pos).applyQuaternion(qi); hl.push(r4(v.x), r4(v.y), r4(v.z)); } }
    row.d.push({ w, hl, mode: d.mode || d.state || '', pin: d.own && d.own.pins ? Object.keys(d.own.pins).filter(j => d.own.pins[j]).join(' ') : '' }); }
  return row;
};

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
  while (Kit.i < to && !Kit.ended) { const i = Kit.i; if (Kit.act) Kit.act(i); if (JT.act) JT.act(i); go(1); Kit.i = i + 1; rows.push(Kit.measure(quick)); if (Kit.soles && !quick) Kit.soleStep(Kit.i); if (Kit.done && Kit.done(i) || JT.done && JT.done(i)) Kit.ended = true; }
  return { rows, ended: Kit.ended, at: Kit.i };
};
// The soles against the deck the body stands on (a scene's setup sets Kit.soles = true): every drawn point of each boot and its fin, in the deck's own frame, against the deck's own surface (its floor(), or the hull's skin()).
// A true measure where the boxes are not: a box round a curved tube or a sloping plate overstates. deep = the lowest point under the surface; gap = the lowest point above it while the game has that foot planted (or, where the body has no step state, while it stands still).
Kit.sole = {}; { const p = new T.Vector3(), l = new T.Vector3();
  Kit.soleStep = i => { Kit.watch.forEach((d, k) => { const v = d.g, fg = Kit.sea ? __x('figs').find(f => f.d === d) : null; if (!v || !v.local || !fg || !fg.ends) return; [2, 3].forEach(e => { const m = fg.ends[e] && fg.ends[e][0]; if (!m) return; let low = 1e9, n = 0; m.updateWorldMatrix(true, true);
    m.traverse(o => { const a = o.geometry && o.geometry.attributes.position; if (!a || o.visible === false) return; for (let j = 0; j < a.count; j++) { p.fromBufferAttribute(a, j).applyMatrix4(o.matrixWorld); const q = v.local(p, l), x = q.x, y = q.y, z = q.z, f = v.skin ? v.skin(x, z) : v.kind === 'rib' ? Math.min(v.floor(x, y + .45, z), v.floor(0, y + .45, 0)) /* the boat's deck, not the top of its tubes: the crew stand inside the tubes */ : v.floor(x, y + .45, z); if (f < -50) continue; n++; if (y - f < low) low = y - f; } });
    if (!n) return; const key = k + ':' + e, w = Kit.sole[key] || (Kit.sole[key] = { who: Kit.names[k] || 'body ' + k, limb: e === 2 ? 'left foot' : 'right foot', on: v.keel ? 'hull' : v.kind || v.type || 'deck', deepCm: 0, deepStep: 0, gapCm: 0, gapStep: 0, steps: 0, deepSteps: 0, sum: 0, all: 0 }), st = d.step && d.step[e - 2], down = st ? st.on && !st.sw : (d.pace || 0) < .1 /* no step state to read: only while stood still */, cm = Math.round(-low * 1000) / 10;
    w.steps++; w.all += -cm; if (cm > 0) { w.sum += cm; if (cm > 2) w.deepSteps++; } if (cm > w.deepCm) { w.deepCm = cm; w.deepStep = i; } if (down && -cm > w.gapCm) { w.gapCm = -cm; w.gapStep = i; } }); }); }; }
Kit.result = () => ({ soles: Object.values(Kit.sole).map(w => ({ ...w, meanDeepCm: Math.round(w.sum / Math.max(1, w.steps) * 10) / 10, meanHeightCm: Math.round(w.all / Math.max(1, w.steps) * 10) / 10, sum: undefined, all: undefined })), parts: [...Kit.partNames], rec: Kit.sea && !AA.stub ? AA.rec : null, own: Kit.rec, who: Kit.people().map(d => Kit.nameOf(d)), jointLines: Kit.JW ? Kit.JW.lines() : null, jointList: Kit.JW ? Kit.JW.list().map(f => ({ who: f.who, joint: f.joint, kind: f.what, value: f.figure, limit: f.limit, unit: f.unit, step: f.step, steps: f.steps, first: f.first, last: f.last, at: f.at.map(r4), drawn: !!f.drawn, severity: f.severity })) : null, notes: Kit.notes });

// ----- pictures: the four views. A view is { heli: [eye, at, fov] } in the helicopter's own metres, { body: [right, up, forward], aim: [right, up, forward], fov, who } in the watched body's own axes from its middle,
// { from: k, fov } out of the head of watched body k at the first, { world: [eye, at, fov] }, or a function in the page giving [eye, at, fov]. -----
Kit.cam = (view, who) => {
  const P = Kit.people(), d = P[view && view.who !== undefined ? view.who : who || 0] || P[0], F = d.f, c = F.c;
  if (typeof view === 'function') return view(d);
  if (view.heli) { const h = S().heli; return [arr(h.point(new T.Vector3(...view.heli[0]), new T.Vector3())), arr(h.point(new T.Vector3(...view.heli[1]), new T.Vector3())), view.heli[2] || 36]; }
  if (view.world) return view.world;
  if (view.from !== undefined) { const o = P[view.from], e = new T.Vector3(o.p.hd.x, o.p.hd.y, o.p.hd.z), to = new T.Vector3().copy(c).sub(e).normalize(); e.addScaledVector(to, .35); /* just in front of their face, so their own helmet is not the picture */ return [arr(e), arr(c), view.fov || 60]; }
  const at = (o, base) => new T.Vector3().copy(base).addScaledVector(F.right, o[0]).addScaledVector(F.up, o[1]).addScaledVector(F.fwd, o[2]);
  if (view.level) { /* round the body on the level, whichever way up it is: [east, up, north] turned to the way it faces over the ground */ const f = new T.Vector3(F.fwd.x, 0, F.fwd.z); if (f.lengthSq() < .01) f.set(F.up.x, 0, F.up.z); f.normalize(); const r = new T.Vector3(-f.z, 0, f.x), o = view.level, a = view.aim || [0, 0, 0]; return Kit.clearEye([arr(new T.Vector3().copy(c).addScaledVector(r, o[0]).addScaledVector(f, o[2]).setY(c.y + o[1])), arr(new T.Vector3().copy(c).addScaledVector(r, a[0]).addScaledVector(f, a[2]).setY(c.y + a[1])), view.fov || 36], view); }
  return Kit.clearEye([arr(at(view.body, c)), arr(at(view.aim || [0, 0, 0], c)), view.fov || 36], view);
};
// a camera placed round a body may be the other side of a wall: it is brought in along its own line until nothing solid stands between it and what it looks at (the watched bodies themselves left out). view.clear === false leaves it where it is
Kit.clearEye = (cam, view) => { if (view && view.clear === false) return cam; try { const scene = Kit.sea ? __x('scene') : St().scene, a = new T.Vector3(...cam[1]), e = new T.Vector3(...cam[0]), dir = e.clone().sub(a), far = dir.length(), ray = new T.Raycaster(a, dir.normalize(), .05, far), mine = Kit.figs().map(f => f.g).filter(Boolean); /* people are not walls: nobody counts as in the way */ ray.camera = new T.PerspectiveCamera();
  const own = o => { for (let q = o; q; q = q.parent) if (mine.includes(q)) return true; return false; }, shown = o => { for (let q = o; q; q = q.parent) if (q.visible === false) return false; return true; }, solid = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return o.isMesh && m && !m.transparent && m.depthWrite !== false; };
  const hit = ray.intersectObjects(scene.children, true).find(h => h.distance > .45 && solid(h.object) && shown(h.object) && !own(h.object)); if (hit) { const d = Math.max(.9, hit.distance - .15); cam = [arr(a.clone().addScaledVector(dir, d)), cam[1], Math.max(cam[2], Math.min(100, 2 * Math.atan(1.15 / d) * 180 / Math.PI)) /* brought in close, the lens is widened so that the whole body is still in the picture */]; } } catch (err) { /* left where it is */ } return cam; };
const DEF = { front: { level: [0, .25, 4.2] }, side: { level: [4.2, .25, 0] }, back: { level: [0, .25, -4.2] }, other: { level: [6.5, 3.5, 6.5], fov: 24 } };
Kit.shoot = name => { const view = Kit.views && Kit.views[name] || Kit.specs && Kit.specs[name] || DEF[name], cam = Kit.cam(view); bare(true); look(...cam); return cam; };
// a player's own body is left out of their own picture: in these pictures it is wanted (called by look() on a stage, between the game's own drawing and the shot)
Kit.unhide = () => { const P = Kit.people(); for (const f of Kit.figs()) if (P.includes(f.d) && f.g) f.g.visible = true; };
// every joint of everybody watched, for telling whether a second run is the same run
Kit.state = () => Kit.people().map(d => J.map(j => [d.p[j].x, d.p[j].y, d.p[j].z]).flat());
})();
