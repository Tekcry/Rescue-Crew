// Things that stand about in a town: cars, people watching, trees and street furniture. Drawing only, nothing here moves or is felt.
// Shared by the street outside the fire and by the flooded town.
(function () {
const T = THREE, { mesh, rod, rbox, toon, lineMat, steps, LOOK, Figure, V, lite } = Art;
const ball = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), lits = {}, lit = c => lits[c] || (lits[c] = new T.MeshBasicMaterial({ color: c }));
const paint = new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps });

// Many small models become a few meshes: everything plainly painted shares one mesh with a colour at each corner, the outlines share another.
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), keep = [], sets = new Map(), v = V(), N = new T.Matrix3(), all = { p: [], n: [], c: [], i: [], k: paint, cast: true };
  const walk = m => {
    if (m.isSprite || m.userData.keep || (m.isMesh && (m.material.map || m.material.transparent))) { keep.push(m); return; }
    if (m.isMesh && !m.isInstancedMesh) {
      const k = m.material, plain = k.isMeshToonMaterial && k.side === T.FrontSide && !k.flatShading && !(k.emissive && k.emissive.getHex()) && (!k.vertexColors || k === paint), e = plain ? all : sets.get(k) || sets.set(k, { p: [], n: [], c: null, i: [], k, cast: k !== lineMat && !k.isMeshBasicMaterial }).get(k);
      const mt = inv.clone().multiply(m.matrixWorld), geo = m.geometry, P = geo.attributes.position, Q = geo.attributes.normal, s = e.p.length / 3, flip = mt.determinant() < 0, I = geo.index, col = k.color, C = k === paint && geo.attributes.color; N.getNormalMatrix(mt); /* something already merged keeps the colours it was given */
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mt); e.p.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); e.n.push(v.x, v.y, v.z); if (e.c) C ? e.c.push(C.getX(i), C.getY(i), C.getZ(i)) : e.c.push(col.r, col.g, col.b); }
      for (let i = 0; i < (I ? I.count : P.count); i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2; flip ? e.i.push(s + a, s + c, s + b) : e.i.push(s + a, s + b, s + c); }
    }
    for (const c of m.children) walk(c);
  }; walk(g);
  const out = []; for (const e of [all, ...sets.values()]) { if (!e.i.length) continue; const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(e.p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(e.n, 3)); if (e.c) q.setAttribute('color', new T.Float32BufferAttribute(e.c, 3)); q.setIndex(e.i); const m = new T.Mesh(q, e.k); m.castShadow = e.cast; m.receiveShadow = e.cast; out.push(m); }
  for (const m of keep) { m.updateMatrixWorld(true); inv.clone().multiply(m.matrixWorld).decompose(m.position, m.quaternion, m.scale); } g.clear(); g.add(...out, ...keep); return g;
}

// ---------- People ----------
// The same figures as the crew and the people they rescue, stood in a pose and left there.
const civ = (suit, leg, skin, head, hair, boot = 0x222831) => ({ suit, leg, skin, glove: skin, boot, head, hair, hat: hair });
Object.assign(LOOK, {
  civ1: civ(0xd8563a, 0x33507d, 0xf0b48a, 'short', 0x3b2a20), civ2: civ(0x4a8fc7, 0x2b3a55, 0x8d5a3a, 'long', 0x20160f), civ3: civ(0xf2e6c8, 0x5a4632, 0xf6c6a2, 'cap', 0xb0533f), civ4: civ(0x5a9a6a, 0x3b424c, 0xb97a50, 'short', 0x1c140e),
  civ5: civ(0xe0b23b, 0x50586a, 0xe0a37c, 'long', 0xc98a3c), civ6: civ(0x7d56d6, 0x23304f, 0x7a4a2e, 'bosun', 0), civ7: civ(0x9aa3ad, 0x3a4660, 0xf0b48a, 'medic', 0), civ8: civ(0xe25fa0, 0x6b5a8a, 0xf6c6a2, 'mate', 0),
  civ9: civ(0x2f4a6b, 0x8a7a5c, 0xc98a5e, 'cap', 0x2f6a3a), civ10: civ(0xfafafa, 0x33413e, 0x8d5a3a, 'short', 0x6d7680), civ11: civ(0x3f8f7a, 0x20242c, 0xe0a37c, 'long', 0x7d4520), civ12: civ(0xc97b2a, 0x2b3a55, 0xf0b48a, 'deckhand', 0),
  police: { ...civ(0x1b2238, 0x1b2238, 0xe0a37c, 'police', 0x1b2238), band: 0xe8ff7a }, police2: { ...civ(0x1b2238, 0x1b2238, 0x7a4a2e, 'police', 0x1b2238), band: 0xe8ff7a }, para: { ...civ(0x2f7d5a, 0x2f7d5a, 0xf6c6a2, 'short', 0xc98a3c), band: 0xe8ff7a }, para2: { ...civ(0x2f7d5a, 0x2f7d5a, 0x8d5a3a, 'mate', 0), band: 0xe8ff7a }
});
const CIVS = ['civ1', 'civ2', 'civ3', 'civ4', 'civ5', 'civ6', 'civ7', 'civ8', 'civ9', 'civ10', 'civ11', 'civ12'];
const HUM0 = { sh: [.21, .48, 0], hp: [.12, 0, 0], nk: [0, .56, 0], hd: [0, .86, .03], arm: [.27, .27], leg: [.36, .36] }; // the body before the approved one: the fire street's bystanders keep it until the fire mission is fitted (o.old)
const HUM = { sh: [.225, .43, 0], hp: [.13, 0, 0], nk: [0, .559, .026], hd: [0, .883, .071], back: .02, arm: [.27, .27], leg: [.36, .36] };
// Each arm: where the elbow and then the hand point, from the shoulder: [out to its own side, up, forward]
const POSE = {
  stand: {}, phone: { R: [[.1, -.8, .5], [-.25, .7, .65]] }, point: { R: [[.15, .1, 1], [.1, .45, 1]] }, head: { R: [[.9, .25, .4], [-1, .6, -.1]], L: [[.9, .25, .4], [-1, .6, -.1]] },
  cross: { R: [[.25, -1, .35], [-1, .1, .45]], L: [[.25, -1, .3], [-1, -.1, .55]] }, hips: { R: [[.8, -.75, -.25], [-.55, -.7, .35]], L: [[.8, -.75, -.25], [-.55, -.7, .35]] },
  wave: { L: [[.7, .5, .1], [.25, 1, .1]] }, mouth: { R: [[.15, -.9, .5], [-.5, .9, .35]] }, stop: { R: [[.1, 0, 1], [0, .5, .9]], L: [[.5, -.9, 0], [0, -1, .1]] }, carry: { R: [[.1, -.9, .3], [0, -.1, 1]], L: [[.1, -.9, .3], [0, -.1, 1]] },
  sit: { legs: 1, R: [[.2, -.9, .2], [-.1, -.5, .8]], L: [[.2, -.9, .2], [-.1, -.5, .8]] }, up: { R: [[.4, .8, .2], [.1, 1, .1]], L: [[.4, .8, .2], [.1, 1, .1]] }
};
function person(look, pose, o) { return lite(() => person_(look, pose, o), 2); }
function person_(look, pose = 'stand', o = {}) {
  const S = o.scale || 1.2, P = POSE[pose] || POSE.stand, sit = P.legs, hip = sit ? .52 * S : .785 * S, at = (x, y, z) => ({ x: x * S, y: hip + y * S, z: -z * S }), D = o.old ? HUM0 : HUM, p = { hd: at(0, D.hd[1], D.hd[2] - (o.gaze || 0) * .09), nk: at(...D.nk) };
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const sh = [s * D.sh[0], D.sh[1], 0]; p['s' + k] = at(...sh); p['h' + k] = at(s * D.hp[0], 0, 0);
    const a = P[k] || [[.19, -1, -.1], [.04, -1, .19]], n = l => { const m = Math.hypot(...l) || 1; return l.map(v => v / m * .27); }, e = n(a[0]), h = n(a[1]), el = [sh[0] + s * e[0], sh[1] + e[1], e[2]]; p['e' + k] = at(...el); p['a' + k] = at(el[0] + s * h[0], el[1] + h[1], el[2] + h[2]);
    if (sit) { p['k' + k] = at(s * .13, .02, .36); p['f' + k] = at(s * .13, -.34, .4); } else { p['k' + k] = at(s * .13, -.36, .02); p['f' + k] = at(s * .13, -.72, 0); }
  }
  const d = { S, D, look, dog: false, dry: true, own: null, state: o.scared ? 'in' : o.glad ? 'safe' : 'idle', seed: o.seed || 0, warm: 1, life: 1, wet: 0, effort: 0, p, f: { hip: V(0, hip, 0), c: V(0, hip + .3 * S, 0), up: V(0, 1, 0), right: V(1, 0, 0), fwd: V(0, 0, -1), v: V(), w: V() } };
  const f = new Figure(d); f.update(1, null, 0); f.g.traverse(m => { delete m.userData.keep; }); const L = LOOK[look]; /* a bystander never blinks, so their face can be merged too */ if (L.band) for (const y of [.26, .44]) f.torso.add(mesh(rbox(.435 * S, .05 * S, .285 * S, .02 * S), L.band, { at: [0, y * S, 0], line: false }));
  const g = f.g; if (o.at) g.position.set(o.at[0], o.at[1] || 0, o.at[2]); g.rotation.y = o.yaw || 0; return g;
}
// A knot of people along a line, facing a point, each in their own pose
function crowd(n, x0, z0, x1, z1, tx, tz, seed = 1, deep = 1.6) {
  const g = new T.Group(), poses = ['stand', 'phone', 'stand', 'head', 'cross', 'point', 'mouth', 'hips', 'phone', 'stand', 'cross', 'up']; let r = seed * 9301 + 49297; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  for (let i = 0; i < n; i++) { const u = (i + .2 + rnd() * .6) / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, nx = z1 - z0, nz = x0 - x1, m = Math.hypot(nx, nz) || 1, b = rnd() * deep, px = x + nx / m * b, pz = z + nz / m * b;
    g.add(person(CIVS[Math.floor(rnd() * CIVS.length)], poses[Math.floor(rnd() * poses.length)], { at: [px, 0, pz], yaw: Math.atan2(-(tx - px), -(tz - pz)) + (rnd() - .5) * .5, scale: 1.08 + rnd() * .2, scared: rnd() < .6, gaze: .6 + rnd() * .6, seed: i })); }
  return g;
}

// ---------- Cars ----------
// Front is +X. Lamps are painted on; pass on: true for a car with its lights lit.
// EVERY VEHICLE HAS AN INSIDE, from one kit of parts (floor, seats, dashboard, wheel, dark lining), and GLASS IN PANES. Front is +x in a car and -z in the bus; left and right are the driver's.
// Each pane has a name, its middle and its size in the vehicle's own metres, in g.userData.panes: [[name, [x, y, z], [long, tall, wide]], ...]. Side windows, middles at the size they are built (the trapped car is drawn 1.3 times that):
//   sedan, taxi  front-left/right .19, 1.38, -/+.75     back-left/right -.72, 1.38, -/+.75     hatch  front -.07, 1.38, .72   back -.95, 1.38, .72     suv  front -.03, 1.44, .81   back -1.24, 1.44, .81
//   pickup       front only .41, 1.42, .81     van  front only 1.51, 1.44, .83     bus  left-1..left-7 and right-1..right-7 from the front, every 1.61 along z, x -/+1.24, y -.73 from its roof; windscreen, rear
// Glass is one mesh a vehicle until somebody has to break it: car(kind, colour, { panes: true }) gives each pane its own mesh, its `name` the pane's, in g.userData.glass[name] (put .visible = false to break it). The trapped car in js/main.js is made so; so can any other be
const IN = { lining: 0x2b3038, seat: 0x4a5563, dash: 0x1c2128, wheel: 0x14171c }, GLASS = () => GLASS.m || (GLASS.m = new T.MeshToonMaterial({ color: 0x9fc6d6, gradientMap: steps, transparent: true, opacity: .28, depthWrite: false })), TINT = () => TINT.m || (TINT.m = new T.MeshToonMaterial({ color: 0x34485a, gradientMap: steps, transparent: true, opacity: .55, depthWrite: false })) /* a bus has dark windows */;
const inside = { // add(geometry, colour, place, options); a seat faces +x unless turned by yaw
  floor: (add, x, y, l, w) => add(rbox(l, .08, w, .01), IN.lining, [x, y, 0], { line: false }),
  dash: (add, x, y, w) => add(rbox(.34, .26, w, .08), IN.dash, [x, y, 0], { line: false }),
  wheel: (add, x, y, z) => add(new T.TorusGeometry(.17, .025, 6, 16), IN.wheel, [x, y, z], { line: false, rot: [0, 1.3, 0] }),
  seat: (add, x, y, z, wide, heads, col = IN.seat) => { const no = { line: false }; add(rbox(.5, .16, wide, .06), col, [x + .12, y, z], no); add(rbox(.14, .6, wide, .06), col, [x - .22, y + .28, z], { rot: [0, 0, .14], line: false }); for (const q of heads) add(rbox(.1, .17, .28, .05), col, [x - .28, y + .68, z + q], no); } };
function panes(g, list, apart, glass = GLASS()) { g.userData.panes = list; const geo = ([, at, d]) => new T.BoxGeometry(...d).translate(...at); if (apart) { g.userData.glass = {}; for (const p of list) { const m = new T.Mesh(geo(p).translate(...p[1].map(v => -v)), glass); m.position.set(...p[1]); m.name = p[0]; m.receiveShadow = true; g.userData.glass[p[0]] = m; g.add(m); } return; }
  const P = [], N = [], I = []; for (const p of list) { const q = geo(p), n = P.length / 3; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); for (const i of q.index.array) I.push(i + n); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); q.setIndex(I); const m = new T.Mesh(q, glass); m.name = 'glass'; g.add(m); }
const CARS = {
  sedan: { l: 4.4, w: 1.78, h: .74, cab: [2.3, .77, -.15] }, hatch: { l: 3.8, w: 1.72, h: .74, cab: [2.25, .77, -.4] }, suv: { l: 4.6, w: 1.9, h: .8, cab: [2.9, .66, -.5], y: .36, r: .38 },
  pickup: { l: 5.1, w: 1.9, h: .74, cab: [1.7, .7, .45], y: .38, r: .38, bed: 1 }, van: { l: 5.2, w: 1.95, h: .78, cab: [1.3, .74, 1.55], y: .34, r: .36, box: 1.6 }
};
function car(kind, col, o) { return lite(() => car_(kind, col, o)); }
function car_(kind, col, o = {}) {
  const base = kind === 'taxi' || kind === 'police' ? 'sedan' : kind, c = CARS[base] || CARS.sedan, { l, w, h } = c, y0 = c.y || .3, r = c.r || .33, g = new T.Group(), glass = o.on ? 0x34485a : 0x9fc6d6, dark = 0x20242c;
  const add = (geo, m, at, opt) => { const q = mesh(geo, m, { at, ...opt }); g.add(q); return q; }, top = y0 + h, ch = c.cab[1], cx = c.cab[2], cl = c.cab[0];
  if (o.solid) { add(rbox(l, h, w, .17, 2), col, [0, y0 + h / 2, 0]); add(rbox(cl, ch, w - .2, .17, 2), glass, [cx, top + ch / 2 - .06, 0]); add(rbox(cl - .5, .09, w - .24, .04), col, [cx, top + ch - .06, 0], { line: false }); for (const x of [cx - cl * .08, cx + cl / 2 - .28, cx - cl / 2 + .2]) add(rbox(.1, ch - .12, w - .17, .03), col, [x, top + ch / 2 - .05, 0], { line: false }); } // far off and dry: nobody will ever look in
  else { // a bonnet, a tail and two sides with the one inside between them, a roof on posts, and panes
    const a = cx - cl / 2 + .12, b = cx + cl / 2 - .1, m = (a + b) / 2, L = b - a, two = cl > 2 /* a second row of seats and a second pair of side windows */, no = { line: false }, at = two ? m : a + .36;
    if (l / 2 - b > .1) add(rbox(l / 2 - b, h, w, Math.min(.17, (l / 2 - b) * .45), 2), col, [(l / 2 + b) / 2, y0 + h / 2, 0]); add(rbox(a + l / 2, h, w, .17, 2), col, [(a - l / 2) / 2, y0 + h / 2, 0]);
    for (const z of [-1, 1]) { add(rbox(L + .3, h, .1, .04), col, [m, y0 + h / 2, z * (w / 2 - .05)]); add(rbox(L, h - .1, .04, .01), IN.lining, [m, y0 + h / 2 - .03, z * (w / 2 - .115)], no); add(rbox(.34, .05, .07, .02), 0x161a20, [at + .2, top - .2, z * (w / 2 - .16)], no); }
    for (const x of [a - .015, b + .015]) add(rbox(.05, h - .1, w - .22, .01), IN.lining, [x, y0 + h / 2, 0], no); inside.floor(add, m, y0 + .1, L + .1, w - .2); inside.dash(add, b - .15, top - .07, w - .24); inside.wheel(add, b - .42, top - .02, .4);
    inside.seat(add, at, y0 + .22, 0, w - .3, [-.42, .42]); if (two) inside.seat(add, a + .33, y0 + .24, 0, w - .36, []); /* one long seat in front: whoever is shut in sits in the middle of it */
    const F = cx + cl / 2 - .28, B = cx - cl * .08, E = cx - cl / 2 + .2; add(rbox(F - E + .14, .1, w - .16, .04), col, [(F + E) / 2, top + ch - .065, 0], { line: false }); /* over every post: the back ones used to stand out behind it. Its top is where it always was */ const mid = top + ch / 2 - .05, tall = ch - .12, zp = w / 2 - .14; for (const x of two ? [B, F, E] : [F, E]) for (const z of [-1, 1]) add(rbox(.1, tall, .09, .03), col, [x, mid, z * zp], no);
    const P = [['windscreen', [F + .03, mid, 0], [.03, tall, w - .36]], ['rear', [E - .03, mid, 0], [.03, tall, w - .36]]]; for (const [z, n] of [[-1, 'left'], [1, 'right']]) two ? P.push(['front-' + n, [(B + F) / 2, mid, z * zp], [F - B - .1, tall, .03]], ['back-' + n, [(B + E) / 2, mid, z * zp], [B - E - .1, tall, .03]]) : P.push(['front-' + n, [(F + E) / 2, mid, z * zp], [F - E - .1, tall, .03]]); panes(g, P, o.panes); }
  if (c.box) add(rbox(l - cl - .5, c.box, w, .12), col, [cx - cl / 2 - (l - cl - .5) / 2 + .08, y0 + c.box / 2, 0]); /* as high as it has always been: Nan sits on it */
  if (c.bed) { add(rbox(l / 2 + cx - cl / 2 - .1, .34, w - .08, .06), col, [(-l / 2 + cx - cl / 2) / 2, top + .1, 0]); add(rbox(l / 2 + cx - cl / 2 - .5, .06, w - .4, .02), dark, [(-l / 2 + cx - cl / 2) / 2, top + .26, 0], { line: false }); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { add(new T.CylinderGeometry(r, r, .24, 14), dark, [a * l * .31, r, b * (w / 2 - .1)], { rot: [1.57, 0, 0] }); add(rod(r * .5, .26, r * .5, 12), 0xc8ccd2, [a * l * .31, r, b * (w / 2 - .1)], { rot: [1.57, 0, 0], line: false }); }
  for (const s of [-1, 1]) { add(rbox(.16, .2, w - .06, .05), dark, [s * (l / 2 - .03), y0 + .14, 0], { line: false });
    for (const z of [-1, 1]) add(rbox(.07, .15, .36, .03), s > 0 ? lit(o.on ? 0xfffbe6 : 0xdfe3da) : lit(o.on ? 0xff3b30 : 0x8a2a24), [s * (l / 2 - .01), y0 + h - .2, z * (w / 2 - .3)], { line: false }); }
  add(rbox(.03, .12, .46, .01), 0xf4f6f4, [-l / 2 - .02, y0 + .3, 0], { line: false }); for (const z of [-1, 1]) add(rbox(.12, .1, .16, .03), col, [cx + cl / 2 - .2, top + .08, z * (w / 2 + .06)], { line: false });
  if (kind === 'taxi') add(rbox(.5, .16, .22, .05), lit(0xffd21f), [cx, top + ch + .08, 0]);
  if (kind === 'police') { add(rbox(l - .2, .22, w + .02, .04), 0x1b3a8a, [0, y0 + h * .5, 0], { line: false }); add(rbox(.3, .12, 1.1, .04), dark, [cx, top + ch + .04, 0], { line: false }); g.userData.beacons = [[cx, top + ch + .1, -.38, '#4a8cff'], [cx, top + ch + .1, .38, '#ff4a3a']]; for (const [x, y, z, k] of g.userData.beacons) add(rbox(.26, .13, .3, .04), lit(k === '#4a8cff' ? 0x4a8cff : 0xff4a3a), [x, y, z], { line: false }); }
  if (o.on) g.userData.lamps = [[l / 2 + .1, y0 + h - .2, -(w / 2 - .3)], [l / 2 + .1, y0 + h - .2, w / 2 - .3]];
  if (o.at) g.position.set(o.at[0], o.at[1] || 0, o.at[2]); g.rotation.y = o.yaw || 0; return g;
}

// ---------- Trees and street furniture ----------
function tree(kind, k, leaf) { return lite(() => tree_(kind, k, leaf)); }
function tree_(kind = 'round', k = 1, leaf = 0x4f8f4a) {
  const t = new T.Group(); if (kind === 'gum') { // pale bark, a low fork, flat plates of leaves
    const limb = (a, b, r0, r1) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), n = D.length(), m = mesh(rod(r0, n, r1), 0xd6cab4); m.position.copy(A).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), D.divideScalar(n)); t.add(m); }; limb([0, 0, 0], [.1, 1.9, 0], .2, .14);
    for (const [x, y, z, r] of [[.95, 3.3, .25, 1.05], [-.95, 3.5, -.3, 1], [.1, 4.2, -.2, .95], [-.15, 3.05, .95, .8]]) { limb([.1, 1.8, 0], [x * .8, y - .1, z * .8], .11, .05); t.add(mesh(new T.IcosahedronGeometry(r, 1), leaf, { at: [x, y, z], size: [1, .58, 1] })); } t.scale.setScalar(k); return t; }
  t.add(mesh(rod(.18, 2.4, .13), 0x6b4a2e, { at: [0, 1.2, 0] }));
  if (kind === 'pine') { for (const [y, r, h] of [[2.6, 1.5, 2], [3.8, 1.15, 1.8], [4.9, .8, 1.7]]) t.add(mesh(new T.ConeGeometry(r, h, 9), 0x2f6a4a, { at: [0, y, 0] })); }
  else if (kind === 'tall') { t.add(mesh(new T.IcosahedronGeometry(1, 1), leaf, { at: [0, 3.6, 0], size: [.9, 2, .9] })); t.add(mesh(new T.IcosahedronGeometry(.7, 1), leaf, { at: [.3, 2.5, .2], size: [1, 1.3, 1] })); }
  else for (const [a, b, c, r] of [[0, 3.1, 0, 1.2], [.75, 2.6, .3, .85], [-.75, 2.7, -.2, .9], [.1, 3.95, .1, .8], [-.2, 3, .8, .7]]) t.add(mesh(new T.IcosahedronGeometry(r, 1), leaf, { at: [a, b, c] }));
  t.scale.setScalar(k); return t;
}
const P = { steel: 0x2f3b45, grey: 0x6d737a, wood: 0x8a6a48 };
const items = {
  lamp(h = 5.2) { const g = new T.Group(); g.add(mesh(rod(.08, h, .055), P.steel, { at: [0, h / 2, 0] }), mesh(rod(.14, .3, .12), P.steel, { at: [0, .15, 0], line: false }), mesh(rbox(.14, .09, 1.2, .03), P.steel, { at: [0, h, .52], line: false }), mesh(rbox(.26, .1, .5, .04), P.steel, { at: [0, h - .02, 1.05] }), mesh(rbox(.2, .04, .4, .01), lit(0xfff0c0), { at: [0, h - .08, 1.05], line: false })); g.userData.light = [0, h - .16, 1.05]; return g; },
  signal(go) { const g = new T.Group(); g.add(mesh(rod(.07, 3.6, .07), P.steel, { at: [0, 1.8, 0] }), mesh(rbox(.34, .95, .3, .06), 0x20242c, { at: [0, 3.5, .08] })); [0xff4a3a, 0xffb020, 0x35d07a].forEach((c, i) => { const on = (go ? 2 : 0) === i; g.add(mesh(ball(.1), lit(on ? c : 0x2a2f38), { at: [0, 3.8 - i * .3, .24], line: false })); if (on) g.userData.light = [0, 3.8 - i * .3, .3, c]; }); return g; },
  bin() { const g = new T.Group(); g.add(mesh(rod(.27, .85, .23, 12), 0x2f6a4a, { at: [0, .43, 0] }), mesh(rod(.3, .08, .3, 12), 0x20242c, { at: [0, .88, 0], line: false })); return g; },
  bench() { const g = new T.Group(); for (const z of [-.14, .06, .26]) g.add(mesh(rbox(1.7, .05, .16, .02), P.wood, { at: [0, .46, z], line: false })); for (const y of [.7, .9]) g.add(mesh(rbox(1.7, .14, .05, .02), P.wood, { at: [0, y, -.26], line: false })); for (const x of [-.7, .7]) g.add(mesh(rbox(.07, .92, .5, .02), P.steel, { at: [x, .46, 0] })); return g; },
  shelter() { const g = new T.Group(); for (const x of [-1.6, 1.6]) g.add(mesh(rod(.05, 2.5, .05), P.steel, { at: [x, 1.25, -.5] })); g.add(mesh(rbox(3.6, .1, 1.5, .04), 0x2f3b45, { at: [0, 2.52, 0] }), mesh(rbox(3.2, 1.7, .04, .01), new T.MeshToonMaterial({ color: 0x9fd6e6, transparent: true, opacity: .35, gradientMap: steps }), { at: [0, 1.4, -.5], line: false }), mesh(rbox(1.2, .5, .06, .02), lit(0x4a8cff), { at: [1, 2.9, -.5] })); const b = items.bench(); b.scale.setScalar(.9); b.position.set(-.3, 0, -.1); g.add(b); return g; },
  barrier(w = 2.2) { const g = new T.Group(); for (let i = 0; i < 6; i++) g.add(mesh(rbox(w / 6, .22, .05, .01), i % 2 ? 0xf4f6f4 : 0xe0312b, { at: [-w / 2 + (i + .5) * w / 6, .92, 0], line: false })); for (const x of [-w / 2 + .15, w / 2 - .15]) for (const z of [-.22, .22]) g.add(mesh(rbox(.05, 1.05, .05, .01), 0xf0a020, { at: [x, .5, z * .6], rot: [z * .7, 0, 0], line: false })); return g; },
  cone() { const g = new T.Group(); g.add(mesh(rbox(.42, .04, .42, .01), 0xff6a1f, { at: [0, .02, 0], line: false }), mesh(rod(.16, .6, .04, 10), 0xff6a1f, { at: [0, .33, 0] }), mesh(rod(.115, .13, .085, 10), 0xf4f6f4, { at: [0, .38, 0], line: false })); return g; },
  post() { const g = new T.Group(); g.add(mesh(rbox(.5, 1.15, .42, .1), 0xd8332a, { at: [0, .78, 0] }), mesh(rod(.09, .4, .09), 0x20242c, { at: [0, .2, 0], line: false }), mesh(rbox(.3, .04, .02, .01), 0x20242c, { at: [0, 1.05, .22], line: false })); return g; },
  sign(col = 0x3f7fe0) { const g = new T.Group(); g.add(mesh(rod(.04, 2.6, .04), P.grey, { at: [0, 1.3, 0], line: false }), mesh(rod(.3, .04, .3, 16), col, { at: [0, 2.5, .03], rot: [1.57, 0, 0] })); return g; },
  pole(h = 8) { const g = new T.Group(); g.add(mesh(rod(.14, h, .1), 0x6b4a2e, { at: [0, h / 2, 0] }), mesh(rbox(2.2, .12, .12, .03), 0x6b4a2e, { at: [0, h - .5, 0] })); for (const x of [-.95, 0, .95]) g.add(mesh(rod(.05, .16, .05, 8), 0xd9e2ea, { at: [x, h - .36, 0], line: false })); return g; },
  planter() { const g = new T.Group(); g.add(mesh(rbox(1.3, .5, 1.3, .08), 0x8c8a84, { at: [0, .25, 0] }), mesh(rbox(1.1, .1, 1.1, .03), 0x4a3b34, { at: [0, .5, 0], line: false })); return g; },
  // a pavement table with two chairs and a parasol; bicycles in a rack; a market stall; a paper box; a bollard; a scooter
  cafe(col = 0xb0533f) { const g = new T.Group(); g.add(mesh(rod(.36, .04, .36, 12), 0xf1e7d0, { at: [0, .74, 0] }), mesh(rod(.03, .72, .03, 6), P.steel, { at: [0, .37, 0], line: false }), mesh(rod(.2, .03, .2, 10), P.steel, { at: [0, .02, 0], line: false }), mesh(rod(.02, 2.3, .02, 6), P.grey, { at: [0, 1.15, 0], line: false }), mesh(rod(1.15, .34, .03, 10), col, { at: [0, 2.3, 0] })); for (const s of [-1, 1]) g.add(mesh(rbox(.4, .04, .4, .02), P.wood, { at: [s * .72, .45, 0], line: false }), mesh(rbox(.04, .42, .4, .02), P.wood, { at: [s * .92, .68, 0], line: false }), mesh(rod(.03, .44, .03, 6), P.steel, { at: [s * .72, .22, 0], line: false })); return g; },
  bike(col = 0x3f7fe0) { const g = new T.Group(); for (const x of [-.52, .52]) g.add(mesh(rod(.33, .035, .33, 14), 0x20242c, { at: [x, .33, 0], rot: [1.57, 0, 0], line: false }), mesh(rod(.27, .04, .27, 12), 0x8f979e, { at: [x, .33, 0], rot: [1.57, 0, 0], line: false })); for (const [x, y, l, a] of [[-.2, .55, .74, .95], [.2, .55, .7, -.85], [0, .8, .62, 1.57], [-.5, .58, .56, -.3]]) g.add(mesh(rod(.022, l, .022, 6), col, { at: [x, y, 0], rot: [0, 0, a], line: false })); g.add(mesh(rbox(.24, .05, .1, .02), 0x20242c, { at: [-.36, .92, 0], line: false }), mesh(rod(.016, .46, .016, 6), 0x20242c, { at: [.44, .98, 0], rot: [1.57, 0, 0], line: false }), mesh(rod(.02, .5, .02, 6), col, { at: [.47, .74, 0], rot: [0, 0, .25], line: false })); return g; },
  rack(n = 3) { const g = new T.Group(), cols = [0x3f7fe0, 0xd8332a, 0x2f6a4a, 0xe0b23b]; for (let i = 0; i <= n; i++) g.add(mesh(rod(.025, .8, .025, 6), P.grey, { at: [0, .4, (i - n / 2) * .62], line: false })); g.add(mesh(rod(.025, n * .62, .025, 6), P.grey, { at: [0, .8, 0], rot: [1.57, 0, 0], line: false })); for (let i = 0; i < n; i++) { if (i === 1 && n > 2) continue; const b = items.bike(cols[i % 4]); b.position.set(.1, 0, (i - n / 2 + .5) * .62); b.rotation.x = (i % 2 ? .1 : -.08); g.add(b); } return g; },
  stall() { const g = new T.Group(); g.add(mesh(rbox(2.3, .8, 1, .04), 0x8a6a48, { at: [0, .4, 0] })); for (const x of [-1.1, 1.1]) for (const z of [-.5, .5]) g.add(mesh(rod(.03, 2.2, .03, 6), P.steel, { at: [x, 1.1, z], line: false })); for (let i = 0; i < 6; i++) g.add(mesh(rbox(.42, .06, 1.3, .01), i % 2 ? 0xf4f6f4 : 0x2f6a4a, { at: [-1.05 + i * .42, 2.22 - Math.abs(i - 2.5) * .01, 0], line: false })); [[-.75, 0xff7a3a], [0, 0xd8332a], [.75, 0x8fc04a]].forEach(([x, c]) => g.add(mesh(rbox(.6, .16, .7, .03), 0x6b4a2e, { at: [x, .88, 0], line: false }), mesh(rbox(.5, .1, .6, .04), c, { at: [x, .98, 0], line: false }))); return g; },
  newsbox(col = 0x3f5f9a) { const g = new T.Group(); g.add(mesh(rbox(.45, .75, .4, .04), col, { at: [0, .78, 0] }), mesh(rod(.05, .42, .05, 6), 0x20242c, { at: [0, .21, 0], line: false }), mesh(rbox(.34, .3, .02, .01), lit(0xe8eef4), { at: [0, .88, .2], line: false })); return g; },
  bollard() { const g = new T.Group(); g.add(mesh(rod(.07, .9, .08, 8), 0x20242c, { at: [0, .45, 0] }), mesh(rod(.075, .08, .075, 8), 0xf4f6f4, { at: [0, .72, 0], line: false })); return g; },
  scooter(col = 0xd8563a) { const g = new T.Group(); for (const x of [-.55, .55]) g.add(mesh(rod(.2, .1, .2, 12), 0x20242c, { at: [x, .2, 0], rot: [1.57, 0, 0], line: false })); g.add(mesh(rbox(.9, .2, .3, .08), col, { at: [-.1, .42, 0] }), mesh(rbox(.5, .1, .28, .04), 0x20242c, { at: [-.3, .58, 0], line: false }), mesh(rbox(.14, .6, .26, .05), col, { at: [.5, .55, 0], rot: [0, 0, -.25], line: false }), mesh(rod(.016, .5, .016, 6), 0x20242c, { at: [.42, .95, 0], rot: [1.57, 0, 0], line: false })); return g; },
  stretcher() { const g = new T.Group(); g.add(mesh(rbox(2, .1, .6, .04), 0xf4f6f4, { at: [0, .82, 0] }), mesh(rbox(.5, .14, .5, .05), 0xbfe8ea, { at: [-.7, .92, 0], line: false }), mesh(rbox(1.2, .1, .58, .04), 0xe0312b, { at: [.3, .9, 0], line: false })); for (const x of [-.8, .8]) for (const z of [-.24, .24]) g.add(mesh(rod(.025, .75, .025, 6), P.grey, { at: [x, .42, z], line: false }), mesh(rod(.08, .05, .08, 10), 0x20242c, { at: [x, .08, z], rot: [1.57, 0, 0], line: false })); return g; }
};
const item = {}; for (const k in items) item[k] = (...a) => lite(() => items[k](...a));
const set = (m, x, y, z, yaw = 0, k = 1) => { m.position.set(x, y, z); m.rotation.y = yaw; if (k !== 1) m.scale.multiplyScalar(k); return m; };
// A ship or a helicopter is hundreds of small parts that never move against each other: they become a handful of meshes.
// What the game moves, lights, hides or carries away afterwards is named in live and left as it is, with anything else that could not be merged
function weld(g, live = []) {
  for (const m of live) if (m) m.userData.keep = true;
  g.traverse(o => { const k = o.material; if (o.isLight || o.isInstancedMesh || o.isPoints || o.isLine || o.onBeforeRender !== T.Object3D.prototype.onBeforeRender || o.isMesh && (Array.isArray(k) || k.isShaderMaterial && k !== lineMat || k.vertexColors && k !== paint || !o.geometry.attributes.normal || o.renderOrder)) o.userData.keep = true; });
  bake(g); return g;
}
globalThis.Scenery = { CARS, paint, bake, weld, person, crowd, car, inside, panes, TINT, tree, item, set, lit, CIVS };
})();
