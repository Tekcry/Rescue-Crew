// Animation audit: a side-view strip through one action in the running game, the clipping tool on every frame, and the motion measured from the sim at every step.
// node handover/tools/anim-audit.js <scene> [root] [out folder]     (from the repository's root; scenes are in anim-audit-scenes.js; root is the game to run, this checkout by default)
// Writes <out>/<scene>-strip.jpg, <out>/<scene>-view.png (the player's own picture) and <out>/<scene>.json (numbers and the clipping list). KEEP=1 keeps the single frames as <scene>-NN.png. SOFT=1 draws in software.
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const SCENES = require('./anim-audit-scenes.js'), scene = process.argv[2], sc = SCENES[scene], name = scene + (process.env.TAG || ''); if (!sc) { console.log('scenes: ' + Object.keys(SCENES).join(' ')); process.exit(1); }
const R0 = path.resolve(process.argv[3] || sc.root || '.'), OUT = path.resolve(process.argv[4] || 'handover/anim-audit') + path.sep, HERE = __dirname;
const J = ['hd', 'nk', 'sL', 'sR', 'hL', 'hR', 'eL', 'eR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR'], JN = { hd: 'head', nk: 'neck', sL: 'left shoulder', sR: 'right shoulder', hL: 'left hip', hR: 'right hip', eL: 'left elbow', eR: 'right elbow', aL: 'left hand', aR: 'right hand', kL: 'left knee', kR: 'right knee', fL: 'left foot', fR: 'right foot' };

// ---------- in the page ----------
const PAGE = () => {
  const J = ['hd', 'nk', 'sL', 'sR', 'hL', 'hR', 'eL', 'eR', 'aL', 'aR', 'kL', 'kR', 'fL', 'fR'], r4 = v => Math.round(v * 1e4) / 1e4, T = THREE, t1 = new T.Vector3(), q1 = new T.Quaternion();
  const AA = globalThis.AA = { rec: [], tracks: [], on: false, i: 0, act: null, names: [] };
  const go0 = go; globalThis.go = n => { for (let k = 0; k < n; k++) { if (AA.on && AA.act) AA.act(AA.i); go0(1); if (AA.on) { AA.sample(); AA.i++; } } };
  globalThis.stick = (x, y) => { P[0].axes[0] = x; P[0].axes[1] = y; };
  // turn the player's own camera until the stick pushed forward sends them the way given (over the deck they stand on): the stick steers by the camera
  globalThis.aimStick = (d, want) => { const s = S(), head = () => { const c0 = d.g ? d.g.local(d.f.c, new T.Vector3()).clone() : d.f.c.clone(); stick(0, -1); go(24); const c1 = d.g ? d.g.local(d.f.c, new T.Vector3()).clone() : d.f.c.clone(); stick(0, 0); go(30); return Math.atan2(c1.x - c0.x, c1.z - c0.z); }; let a = head(); for (let k = 0; k < 3; k++) { const e = Math.atan2(Math.sin(want - a), Math.cos(want - a)); if (Math.abs(e) < .12) break; __x('view.forEach(v => { v.a += ' + e + '; if (v.A !== undefined) v.A += ' + e + '; })'); go(10); const b = head(), e2 = Math.atan2(Math.sin(want - b), Math.cos(want - b)); if (Math.abs(e2) > Math.abs(e)) { __x('view.forEach(v => { v.a -= ' + 2 * e + '; if (v.A !== undefined) v.A -= ' + 2 * e + '; })'); go(10); a = head(); } else a = b; } return a; };
  // down the wire into the water with somebody put there to be picked up, 1.3 m off
  globalThis.pickup = calm => { const s = S(), d = s.swimmer, h = s.heli; pin = h.pos.clone(); pin.y = 13; go(60); tap(0); go(110); hold(13); let n = 0; while (d.wet < .45 && n++ < 1500) go(1); hold(13, false); go(30); const q = s.people.find(p => !p.dog), at = d.f.c.clone().add(new T.Vector3(1.3, -.1, .1)); s.panics = () => !calm; q.state = 'water'; q.ves = q.g = q.snag = q.boat = null; q.hang = undefined; q.warm = 1; q.place(at, new T.Vector3(-1, 0, 0)); q.home = new T.Vector3(at.x, 0, at.z); go(20); return q; };
  // a rescuer stood on the tanker's deck, the helicopter held well clear
  globalThis.onDeck = (d, x, z, fwd) => { const s = S(), v = s.tanker, at = v.world(x, v.floor(x, 40, z) + d.tall + .05, z, new T.Vector3()); putFree(d, at, fwd || new T.Vector3(0, 0, 1)); pin = new T.Vector3(at.x + 40, at.y + 30, at.z); return at; };
  // a rescuer put down somewhere, off the hook and on their own feet or in the water
  globalThis.putFree = (d, at, fwd) => { const s = S(); s.as(d, () => { if (s.lead === d) s.letHook(); d.mode = 'free'; d.seat = d.done = null; d.own.step = null; for (const k of [d.p.hL, d.p.hR]) k.w = 1 / k.m; d.place(at, fwd); for (const b of d.all) { b.px = b.x; b.py = b.y; b.pz = b.z; } }); d.own.grip = 1; };
  AA.sample = () => {
    const s = S(), h = s.heli, qi = q1.copy(h.q).conjugate(), k = s.hook, row = { t: r4(s.t), L: r4(s.L), hook: [r4(k.x), r4(k.y), r4(k.z)], d: [] };
    for (const d of AA.tracks) { const w = [], hl = [], gl = d.g ? [] : null; for (const j of J) { const q = d.p[j]; w.push(r4(q.x), r4(q.y), r4(q.z)); t1.set(q.x, q.y, q.z).sub(h.pos).applyQuaternion(qi); hl.push(r4(t1.x), r4(t1.y), r4(t1.z)); if (gl) { d.g.local(t1.set(q.x, q.y, q.z), t1); gl.push(r4(t1.x), r4(t1.y), r4(t1.z)); } }
      const f = d.f, v = a => [r4(a.x), r4(a.y), r4(a.z)], gi = d.g ? (d.g.keel ? 'keel' : 'deck' + s.decks.indexOf(d.g)) : null;
      row.d.push({ w, hl, gl, gi, c: v(f.c), up: v(f.up), right: v(f.right), fwd: v(f.fwd), mode: d.mode || d.state, down: r4(d.down || 0), rise: r4(d.rise ?? 1), wet: r4(d.wet), pace: r4(d.pace || 0), pl: d.step && d.planted ? d.step.map((k, i) => { if (!k.on || k.sw) return 0; const st = d.stride; if (!(d.pace > .35) || !st) return 1; return ((d.ph || 0) + (i ? .5 : 0)) % 1 < st.duty * .5 ? 1 : 0; }) : null, /* a foot counts as planted while it is flat on the deck: the first half of its time down, before the heel comes up. The sim pins it for the same stretch */ sub: r4(d.p.aL.sub + d.p.aR.sub) }); }
    AA.rec.push(row);
  };
  // ----- cameras: each gives [eye, at, fov] -----
  const arr = a => [a.x, a.y, a.z];
  AA.camHeli = (d, eye, at, fov = 36) => { const h = S().heli; return [arr(h.point(new T.Vector3(...eye), new T.Vector3())), arr(h.point(new T.Vector3(...at), new T.Vector3())), fov]; };
  AA.camSide = (d, dir, dist = 4.2, up = .25, fov = 34, lift = 0) => { const c = d.f.c, e = [c.x + dir[0] * dist, c.y + up + lift, c.z + dir[2] * dist]; if (AA.minY !== undefined) e[1] = Math.max(e[1], AA.minY()); return [e, [c.x, c.y + lift, c.z], fov]; };
  // ----- clipping: the body's segments by name, the other bodies, the hook, the helicopter piece by piece, and the deck close by -----
  const who = d => AA.names[AA.tracks.indexOf(d)] || d.name;
  AA.set = o => {
    const figs = __x('figs'), parts = [], P = (...a) => { const p = Clipping.part(...a); if (p.boxes.length) parts.push(p); };
    for (const d of AA.tracks) { const f = figs.find(f => f.d === d); if (!f || !f.g.visible) continue; const n = who(d);
      P(n + ': torso', f.torso); P(n + ': head', f.head); const seg = ['upper arm', 'forearm', 'thigh', 'shin']; f.bones.forEach(([m], i) => P(n + ': ' + (i < 4 ? 'left ' : 'right ') + seg[i % 4], m)); f.ends.forEach(([m], i) => P(n + ': ' + ['left hand', 'right hand', 'left foot', 'right foot'][i], m)); }
    if (o.hook !== false) P('hook', __x('hookM'));
    if (o.heli) { const H = __game.heli, inv = new T.Matrix4(), q = new T.Vector3(); H.g.updateWorldMatrix(true, true); inv.copy(H.g.matrixWorld).invert(); const L = b => q.set(...b.c).applyMatrix4(inv), big = b => Math.min(...b.h) > 1, near = b => { const l = L(b); return l.y < 2.4 && l.z > -4.6 && l.z < 4.2 && !big(b); };
      const kinds = [['cabin floor', l => l.y < -1.2 && l.y > -1.7 && Math.abs(l.x) < 1.2], ['skid step', l => l.y < -2.3 && l.y > -2.56 && l.x > 1.85], ['skids and struts', l => l.y <= -1.7], ['door sill and frame', l => l.x > 1.7 && l.y > -1.7], ['winch operator seat and cabin fittings', l => true]];
      const kind = b => { const l = L(b); return kinds.find(k => k[1](l))[0]; }; for (const [k] of kinds) P('helicopter ' + k, H.g, { pick: b => near(b) && kind(b) === k, not: [H.rotor, H.blades, H.disc, H.tdisc].filter(Boolean) }); }
    if (o.deck) { const c = AA.tracks[0].f.c, R = o.deck === true ? 3 : o.deck, close = b => b.hi[0] > c.x - R && b.lo[0] < c.x + R && b.hi[1] > c.y - 2.5 && b.lo[1] < c.y + 2.5 && b.hi[2] > c.z - R && b.lo[2] < c.z + R && Math.min(...b.h) < 1.5;
      for (const e of __x('decks')) P('deck and fittings', e.a.g, { pick: close, fixed: true }); const rg = __x('rigM'); if (rg) P('rig', rg.g, { pick: close, fixed: true }); }
    const allow = []; for (const d of AA.tracks) { const n = who(d).replace(/[^\w ]/g, '.'); for (const s of ['left', 'right']) { allow.push([n + ': torso', n + ': ' + s + ' upper arm', 99], [n + ': torso', n + ': ' + s + ' thigh', 99], [n + ': ' + s + ' upper arm', n + ': ' + s + ' forearm', 99], [n + ': ' + s + ' forearm', n + ': ' + s + ' hand', 99], [n + ': ' + s + ' thigh', n + ': ' + s + ' shin', 99], [n + ': ' + s + ' shin', n + ': ' + s + ' foot', 99]); } allow.push([n + ': torso', n + ': head', 99], [n + ': left thigh', n + ': right thigh', 6], [n + ': ', n + ': ', 4]); }
    allow.push(['.*: (left|right) hand', 'hook', 8], ['.*: (left|right) (hand|foot)', 'helicopter|deck|rig', 4], ['.*: ', '.*: ', 4]); for (const a of o.allow || []) allow.push(a);
    return { parts, allow, skip: (a, b) => /^(helicopter|deck|rig)/.test(a) && /^(helicopter|deck|rig)/.test(b) };
  };
  AA.clip = o => { const cam = __x('cams[0].c'), r = Clipping.check(AA.set(o), cam, { min: 1 }); return { list: r.list.map(l => ({ a: l.a, b: l.b, cm: l.cm, allowed: l.allowed, bad: l.bad, seen: l.seen })), inside: r.inside }; };
};

// ---------- the numbers, from what was recorded at every step ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), at = (l, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]], deg = r => r * 180 / Math.PI, ang = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, dot(a, b) / ((len(a) * len(b)) || 1)))));
const cm = v => +(v * 100).toFixed(1), jid = j => J.indexOf(j);
function measure(rec, k, spec) {
  const R = rec.map(r => ({ t: r.t, L: r.L, hook: r.hook, all: r.d, ...r.d[k] })), n = R.length, a0 = spec.from || 0, a1 = Math.min(n - 1, spec.to || n - 1), out = { steps: a1 - a0 + 1, seconds: +((a1 - a0 + 1) / 60).toFixed(2) };
  const fr = spec.frame || 'hl', inF = (f, r, j) => f === 'gl' ? (r.gl ? at(r.gl, jid(j)) : null) : f === 'hook' ? sub(at(r.w, jid(j)), r.hook) : f[0] === 'o' ? sub(at(r.w, jid(j)), at(r.all[+f.split(':')[1]].w, jid(f.split(':')[2]))) : at(r[f], jid(j)), loc = (r, j) => inF(fr, r, j), body = r => { const a = loc(r, 'hL'), b = loc(r, 'hR'), c = loc(r, 'sL'), d = loc(r, 'sR'); return a && [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4]; };
  // (e) the largest move of any joint in one step, seen from the body's own middle and axes, and the largest change in that move from one step to the next (a pop shows there)
  const own = r => J.map((j, i) => { const e = sub(at(r.w, i), r.c); return [dot(e, r.right), dot(e, r.up), dot(e, r.fwd)]; }); let jump = 0, jumpAt = '', jumpEv = null, pop = 0, popAt = '', turn = 0, turnAt = 0, prev = null, prevD = null;
  for (let i = a0; i <= a1; i++) { const o = own(R[i]); if (prev) { const D = o.map((p, j) => sub(p, prev[j])); D.forEach((d, j) => { const l = len(d); if (l > jump) { jump = l; jumpAt = JN[J[j]] + ' at ' + ((i - a0) / 60).toFixed(2) + ' s'; jumpEv = [prev[j], o[j]].map(p => p.map(v => +v.toFixed(2))); } if (prevD) { const e = len(sub(d, prevD[j])); if (e > pop) { pop = e; popAt = JN[J[j]] + ' at ' + ((i - a0) / 60).toFixed(2) + ' s'; } } }); prevD = D; const tu = Math.max(ang(R[i].up, R[i - 1].up), ang(R[i].fwd, R[i - 1].fwd)); if (tu > turn) { turn = tu; turnAt = (i - a0) / 60; } } prev = o; }
  out.jointJump = { cm: cm(jump), where: jumpAt, fromToInBodyAxes: jumpEv }; out.pop = { cm: cm(pop), where: popAt }; out.torsoTurn = { degPerStep: +turn.toFixed(1), at: +turnAt.toFixed(2) };
  // the whole body: its travel in the frame of what carries it, and the largest change of its speed in one step
  let travel = 0, glide = 0, kick = 0, kickAt = 0, pv = null; const ends = spec.ends || ['aL', 'aR', 'fL', 'fR'], HOLD = .004;
  for (let i = a0 + 1; i <= a1; i++) { const a = body(R[i - 1]), b = body(R[i]); if (!a || !b || R[i].gi !== R[i - 1].gi && fr === 'gl') { pv = null; continue; } const v = sub(b, a), l = len(v); travel += l; const held = ends.some(j => { const p = loc(R[i - 1], j), q = loc(R[i], j); return len(sub(q, p)) < HOLD; }); if (!held) glide += l; if (pv) { const e = len(sub(v, pv)); if (e > kick) { kick = e; kickAt = (i - a0) / 60; } } pv = v; }
  out.bodyTravel = { cm: cm(travel), withNoLimbHolding: cm(glide), frame: fr }; out.bodyKick = { cmPerStep: cm(kick), at: +kickAt.toFixed(2) };
  // (a) what ought to be planted: how far each such hand or foot moves from where it was put, in the frame of what it is on
  out.planted = []; for (const c of spec.contacts || []) { const f = c.frame || fr, L2 = (r, j) => inF(f, r, j); let worst = 0, sum = 0, spans = 0, p0 = null, cur = 0, gi = null;
    for (let i = Math.max(a0, c.from || 0); i <= Math.min(a1, c.to || a1); i++) { const r = R[i], on = c.when === 'step' ? r.pl && r.pl[c.j[1] === 'L' ? 0 : 1] : c.when ? c.when(r) : true, p = on ? L2(r, c.j) : null; if (!p || r.gi !== gi && f === 'gl') { if (p0) { sum += cur; spans++; } p0 = null; cur = 0; gi = r.gi; if (!p) continue; } if (!p0) { p0 = p; cur = 0; continue; } cur = Math.max(cur, len(sub(p, p0))); worst = Math.max(worst, cur); }
    if (p0) { sum += cur; spans++; } out.planted.push({ what: JN[c.j] + ' on ' + c.on, slideCm: cm(worst), meanCm: spans ? cm(sum / spans) : null, spans }); }
  // (d) joints: the furthest each goes, against what a person can do
  const lim = { kneeBack: 0, hipBack: 0, hipSpread: 0, hipFold: 0, armBack: 0, neck: 0, elbowIn: 0, kneeFold: 0 }, when = {};
  for (let i = a0; i <= a1; i++) { const r = R[i], P = j => at(r.w, jid(j)), up = r.up, fw = r.fwd, rt = r.right, put = (key, v) => { if (v > lim[key]) { lim[key] = v; when[key] = +((i - a0) / 60).toFixed(2); } };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dn = [-up[0], -up[1], -up[2]];
    for (const [s, sg] of [['L', -1], ['R', 1]]) { const th = sub(P('k' + s), P('h' + s)), sh = sub(P('f' + s), P('k' + s)), tl = len(th), t = th.map(v => v / tl), fx = dot(t, fw), ux = dot(t, up), rx = dot(t, rt) * sg, phi = deg(Math.atan2(fx, -ux));
      put('hipBack', Math.max(0, -phi)); put('hipFold', Math.max(0, phi)); put('hipSpread', deg(Math.asin(Math.max(-1, Math.min(1, rx)))));
      /* a knee folds one way only: the shin swings back from the front of the thigh. The front of the thigh is the body's forward, turned as the thigh is turned from hanging straight down */
      const w = cross(dn, t), cc = dot(dn, t), ww = cross(w, fw), www = cross(w, ww), front = cc > -.99 ? [fw[0] + ww[0] + www[0] / (1 + cc), fw[1] + ww[1] + www[1] / (1 + cc), fw[2] + ww[2] + www[2] / (1 + cc)] : fw, bend = ang(th, sh), sl = len(sh), perp = sub(sh.map(v => v / sl), t.map(v => v * dot(sh, t) / sl)), pl = len(perp); put('kneeFold', bend); if (bend > 12 && pl > 1e-3 && dot(perp, front) / pl > .3) put('kneeBack', bend * dot(perp, front) / pl);
      const ua = sub(P('e' + s), P('s' + s)), ul = len(ua), af = dot(ua, fw) / ul, au = dot(ua, up) / ul, ar = Math.abs(dot(ua, rt) / ul), back = au < 0 ? deg(Math.atan2(-af, -au)) : -af > .6 ? 90 + deg(Math.asin(Math.min(1, au))) : 0; if (af < 0 && ar < .7) put('armBack', back); /* behind the line of the body with the arm down, or more than a little behind it with the arm up */
      const hand = sub(P('a' + s), P('s' + s)), across = -dot(hand, rt) * sg, behind = -dot(hand, fw); if (behind > .12 && across > .1) put('elbowIn', Math.min(across, behind) * 100); }
    put('neck', ang(sub(P('hd'), P('nk')), up)); }
  const LIMITS = { kneeBack: ['knee bent the wrong way', 10, 'deg'], hipBack: ['thigh behind the body', 30, 'deg'], hipSpread: ['thigh out to the side', 50, 'deg'], hipFold: ['thigh folded up to the chest', 125, 'deg'], armBack: ['upper arm behind the body', 60, 'deg'], neck: ['head off the line of the spine', 55, 'deg'], elbowIn: ['hand behind the back and across it', 25, 'cm'], kneeFold: ['knee folded', 150, 'deg'] };
  out.joints = Object.keys(lim).map(key => ({ what: LIMITS[key][0], most: +lim[key].toFixed(0), limit: LIMITS[key][1], unit: LIMITS[key][2], at: when[key] ?? null, over: lim[key] > LIMITS[key][1] }));
  if (spec.more) Object.assign(out, spec.more(R.slice(a0, a1 + 1), { at, jid, sub, dot, len, cm }));
  return out;
}

(async () => {
  const b = await chromium.launch({ args: require(HERE + '/flags.js') }), c = await b.newContext({ viewport: { width: 1000, height: 640 } }), p = await c.newPage(); p.setDefaultTimeout(600000);
  p.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').slice(0, 500))); p.on('console', m => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 500)); });
  await p.addInitScript(([w, m]) => { localStorage.setItem('rescue-crew.opt', JSON.stringify({ sound: false, music: 'off', hold: true, mission: m, weather: w, time: 'day' })); let T = 0; performance.now = () => T; globalThis.tickT = ms => { T += ms; }; const g = i => ({ index: i, id: 'Xbox', mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }); globalThis.P = [g(0)]; navigator.getGamepads = () => P; }, [sc.W || 'squall', sc.M || 'trawler']);
  await p.route('**/js/main.js*', r => { const t = fs.readFileSync(R0 + '/js/main.js', 'utf8'); r.fulfill({ contentType: 'text/javascript', body: t.replace(/requestAnimationFrame\(tick\);\r?\n\}/, 'requestAnimationFrame(tick);globalThis.__x=s=>eval(s);\n}') }); });
  await p.goto(require('url').pathToFileURL(path.join(R0, 'index.html')).href); await p.waitForFunction('globalThis.__game');
  await p.evaluate(([seed, role]) => { requestAnimationFrame = () => 0; globalThis.V3 = (x, y, z) => new THREE.Vector3(x, y, z); globalThis.S = () => __game.sim; Dice.seed(seed); Crew.join('pad0', role); __game.start(); globalThis.pin = null;
    globalThis.hold = (n, on = true) => { P[0].buttons[n] = { value: on ? 1 : 0, pressed: !!on }; }; globalThis.go = n => { for (let i = 0; i < n; i++) { tickT(1000 / 60); if (globalThis.pin) { const h = S().heli; h.pos.copy(pin); h.v.set(0, 0, 0); h.w.set(0, 0, 0); S().holdAt.copy(pin); S().alt = pin.y; S().hull = 1; S().fuel = 400; } __game.controls(); __game.advance(1 / 60); } }; globalThis.tap = n => { hold(n); go(2); hold(n, false); go(2); };
    globalThis.bare = on => document.querySelectorAll('body > *').forEach(e => { if (e.id !== 'view') e.style.visibility = on ? 'hidden' : ''; });
    globalThis.look = __x(`(a,b,fov=55)=>{draw(1/60,sim.t);const c=cams[0].c;c.clearViewOffset();c.position.set(...a);c.lookAt(...b);c.fov=fov;c.aspect=View.w/View.h;c.updateProjectionMatrix();c.updateMatrixWorld();sea.u.o.value.set(Math.round((a[0]+b[0])/2),Math.round((a[2]+b[2])/2));R.shadowMap.needsUpdate=true;puffs.u.k.value=View.h*R.getPixelRatio()/(2*Math.tan(fov*Math.PI/360));pass(c,0,0,View.w,View.h);return ''}`);
  }, [sc.seed || 3, sc.role || 'swimmer']);
  await p.addScriptTag({ path: HERE + '/clipping.js' }); await p.evaluate(PAGE);
  const info = await p.evaluate(sc.setup); if (info) console.log('setup', JSON.stringify(info));
  const N = sc.frames || 10, every = sc.every || 12, names = [], clips = [], viewAt = sc.viewAt ?? Math.floor(N / 2);
  for (let i = 0; i < N; i++) {
    const o = await p.evaluate(([n, first, opt]) => { if (first) { AA.on = true; AA.i = 0; AA.sample(); } else go(n); const cam = CAM(); bare(true); look(...cam); const r = AA.clip(opt); return { cam, label: globalThis.LABEL ? LABEL() : '', t: AA.i, clip: r }; }, [every, i === 0, sc.clip || {}]);
    const n = `${name}-${String(i + 1).padStart(2, '0')}`; await p.screenshot({ path: OUT + n + '.png' }); names.push([n, `${i + 1}  ${(o.t / 60).toFixed(2)} s  ${o.label}`]); clips.push({ frame: i + 1, step: o.t, label: o.label, bad: o.clip.list.filter(l => l.bad), touching: o.clip.list.filter(l => !l.bad), cameraInside: o.clip.inside });
    if (i === viewAt) { await p.evaluate(() => { bare(false); __game.render(); }); await p.screenshot({ path: OUT + name + '-view.png' }); }
    console.log(n, o.label, o.clip.list.filter(l => l.bad).slice(0, 3).map(l => `${l.a} in ${l.b} ${l.cm}`).join('; '), o.clip.inside.length ? 'CAMERA inside ' + o.clip.inside.join(', ') : '');
  }
  const rec = await p.evaluate(() => AA.rec), spec = sc.measure || {}, res = { scene: name, title: sc.title, root: R0, mission: sc.M || 'trawler', weather: sc.W || 'squall', framesEvery: every, who: {} };
  const tn = await p.evaluate(() => AA.tracks.map((d, i) => AA.names[i] || d.name)); tn.forEach((w, k) => { const s = Array.isArray(spec) ? spec[k] : k ? spec.other : spec; if (s !== null) res.who[w] = measure(rec, k, s || {}); });
  const deep = {}; for (const f of clips) for (const l of f.bad) { const key = l.a + ' in ' + l.b; if (!deep[key] || deep[key].cm < l.cm) deep[key] = { cm: l.cm, frame: f.frame, allowed: l.allowed, seen: l.seen }; } res.clipping = { deepest: Object.entries(deep).sort((a, b) => b[1].cm - a[1].cm).map(([k, v]) => ({ pair: k, ...v })), cameraInside: clips.filter(f => f.cameraInside.length).map(f => ({ frame: f.frame, in: f.cameraInside })), frames: clips };
  fs.writeFileSync(OUT + name + '.json', JSON.stringify(res, null, 1));
  const cols = sc.cols || (N > 10 ? 4 : N > 8 ? 5 : 4), W = 500, Hh = 320, q = await b.newPage({ viewport: { width: cols * W, height: Math.ceil(N / cols) * Hh + 34 } });
  await q.setContent(`<body style="margin:0;background:#111;font:bold 16px sans-serif"><div style="height:34px;line-height:34px;color:#fff;padding-left:8px">${sc.title} - ${res.mission}, ${res.weather} - a frame every ${(every / 60).toFixed(2)} s</div>` + names.map(([n, t]) => `<div style="position:relative;float:left;width:${W}px;height:${Hh}px"><img style="width:${W}px;height:${Hh}px;display:block" src="data:image/png;base64,${fs.readFileSync(OUT + n + '.png').toString('base64')}"><span style="position:absolute;left:6px;top:4px;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000">${t}</span></div>`).join(''));
  await q.screenshot({ path: OUT + name + '-strip.jpg', type: 'jpeg', quality: 88 }); await q.close(); if (!process.env.KEEP) for (const [n] of names) fs.unlinkSync(OUT + n + '.png');
  const m = res.who[tn[0]]; if (m) console.log(JSON.stringify({ jump: m.jointJump, pop: m.pop, turn: m.torsoTurn, travel: m.bodyTravel, kick: m.bodyKick, planted: m.planted, joints: m.joints.filter(j => j.over), extra: Object.fromEntries(Object.entries(m).filter(([k]) => !['steps', 'seconds', 'jointJump', 'pop', 'torsoTurn', 'bodyTravel', 'bodyKick', 'planted', 'joints'].includes(k))) }));
  console.log('deepest', JSON.stringify(res.clipping.deepest.slice(0, 6))); await b.close();
})();
