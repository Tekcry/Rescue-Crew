// Cartoon ships: the tanker, the rescue ship and the life rafts. Deck level is y = 0 and the bow points to -Z, as in ships.js.
(function () {
const T = THREE, { mesh, rod, rbox, toon, textPlane, V, lineMat, steps } = Art;
// A hull from its outline: bands of colour from the deck down, with a filled deck on top
function hull(s, bands, deck) {
  const g = new T.Group(), N = 26, ring = []; for (let i = 0; i <= N; i++) { const z = -s.half + s.taper * Math.pow(i / N, 1.6); ring.push([s.width(z + .0001), z]); } ring.push([s.hw, s.half - .8], [s.hw - .8, s.half]);
  const pts = [...ring.map(([x, z]) => [x, z]), ...ring.slice(1).reverse().map(([x, z]) => [-x, z])], n = pts.length, pos = [], col = [], idx = [], c = new T.Color();
  for (const [y0, y1, k0, k1, hex] of bands) { c.setHex(hex); const o = pos.length / 3; for (const [y, k] of [[y0, k0], [y1, k1]]) for (const [x, z] of pts) { pos.push(x * k, y, z < 0 ? z * (1 - (1 - k) * .45) : z); col.push(c.r, c.g, c.b); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(o + i, o + j, o + n + i, o + j, o + n + j, o + n + i); } }
  const hg = new T.BufferGeometry(); hg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); hg.setIndex(idx); hg.computeVertexNormals();
  const m = new T.Mesh(hg, new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; g.add(m);
  const sh = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))), dg = new T.ShapeGeometry(sh); dg.rotateX(-Math.PI / 2); const d = new T.Mesh(dg, toon(deck, { side: T.DoubleSide })); d.receiveShadow = true; d.position.y = .005; g.add(d);
  const e = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts.map(([x, z]) => V(x, .02, z))), new T.LineBasicMaterial({ color: 0x14202c })); g.add(e); return g;
}
const adder = g => (geo, c, x, y, z, o = {}) => { const m = mesh(geo, c, { ...o, at: [x, y, z] }); g.add(m); return m; };
// Many copies of one part in a single draw call
function many(g, geo, c, l) { const m = new T.InstancedMesh(geo, toon(c), l.length), o = new T.Object3D(); l.forEach(([x, y, z, rx = 0, ry = 0, rz = 0], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true; m.frustumCulled = false; g.add(m); return m; }
function windows(add, x, y, z, w, d, n) { for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5; add(rbox(w / n * .72, .75, .08, .03), 0x9fdcf0, x + u * w, y, z - d / 2 - .02, { line: false }); } }
function flat(txt, w, h, col, x, y, z) { const p = textPlane(txt, w, h, col); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); return p; }
function tanker(s) {
  const g = hull(s, [[.0, -.5, 1, 1, 0xf4f2ea], [-.5, -3.6, 1, .985, 0x22405e], [-3.6, -4.0, .985, .98, 0xf4f2ea], [-4.0, -9, .98, .72, 0xc23a2c]], 0xb9583f), add = adder(g), [px, p0, p1] = s.pipes, H = s.house;
  // cargo pipes down the middle, and valves
  for (const x of [-.75, 0, .75]) add(rod(.15, p1 - p0), x ? 0xe2a93b : 0xd9e2e2, x, .16, (p0 + p1) / 2, { rot: [Math.PI / 2, 0, 0] }); many(g, rbox(2.2, .14, .3, .04), 0x6d3a2c, Array.from({ length: 10 }, (_, i) => [0, .07, p0 + 1.5 + i * 3.8]));
  for (const z of [-16, -8, 0, 8]) for (const x of [-3.6, 3.6]) { add(rod(.95, .1, .95, 20), 0x8f4231, x, .05, z + 2, { line: false }); add(rod(.62, .14, .62, 18), 0xd98a4a, x, .08, z + 2, { line: false }); }
  for (const z of [-12, -2, 7]) { add(new T.TorusGeometry(.3, .06, 8, 16), 0xe0312b, 0, .75, z); add(rod(.07, .6), 0x59636e, 0, .45, z); }
  // rails, with a gap each side amidships
  const post = [], bar = []; for (const x of [-1, 1]) for (let z = -20; z <= 18; z += 1.9) if (z < -.4 || z > 3) post.push([x * (s.hw - .18), .5, z]); many(g, rod(.04, 1), 0xf4f2ea, post);
  for (const x of [-1, 1]) for (const y of [.55, 1]) { bar.push([x * (s.hw - .18), y, -10.4, Math.PI / 2, 0, 0]); bar.push([x * (s.hw - .18), y, 10.8, Math.PI / 2, 0, 0]); } for (const [x, y, z] of bar) add(rod(.035, z < 0 ? 19.4 : 15), 0xf4f2ea, x, y, z, { rot: [Math.PI / 2, 0, 0], line: false });
  // foredeck
  add(rbox(1.6, .5, .9, .12), 0x59636e, 0, .25, -25); for (const x of [-.7, .7]) add(rod(.36, .5), 0xe2a93b, x, .55, -25, { rot: [0, 0, Math.PI / 2] }); add(rod(.1, 5, .06), 0xf4f2ea, 0, 2.5, -28); add(rod(.22, .22, .16), 0xfff0c0, 0, 5, -28, { line: false });
  // bridge house, wings and funnel
  const zc = (H.z0 + H.z1) / 2, d = H.z1 - H.z0; add(rbox(H.x * 2, H.h, d, .22), 0xf6f4ee, 0, H.h / 2, zc); add(rbox(H.x * 2 + .1, .28, d + .1, .08), 0xff5a1f, 0, 2.2, zc, { line: false }); windows(add, 0, 3.7, zc, 8.6, d, 8); windows(add, 0, 1.2, zc, 7, d, 4);
  for (const x of [-1, 1]) for (let i = 0; i < 5; i++) add(rbox(.08, .7, .85, .03), 0x9fdcf0, x * (H.x + .02), 3.7, zc - 3 + i * 1.5, { line: false }); add(rbox(1, 1.9, .1, .04), 0x22405e, 0, .95, H.z0 - .04, { line: false });
  add(rod(1.05, 2.6, .9, 22), 0xff5a1f, 2.6, H.h + 1.2, H.z1 - 1.6); add(rod(1.0, .5, .97, 22), 0x22405e, 2.6, H.h + 2.0, H.z1 - 1.6, { line: false }); add(rod(.08, 3), 0xf4f2ea, -3, H.h + 1.5, H.z1 - 1.2); add(rbox(1.7, .16, .2, .05), 0xf4f2ea, -3, H.h + 2.7, H.z1 - 1.2);
  for (const x of [-1, 1]) { const n = textPlane('BIG BERTHA', 9, 1.5, '#f4f2ea'); n.position.set(x * (s.hw + .03), -1.9, -8); n.rotation.y = x * Math.PI / 2; g.add(n); }
  const funnel = V(2.6, H.h + 2.7, H.z1 - 1.6), lamps = [[-4.6, 4.9, H.z0 - .3], [4.6, 4.9, H.z0 - .3], [0, 5.1, -28]].map(([x, y, z]) => { const l = Art.glow('#fff0c0', 2.6); l.position.set(x, y, z); g.add(l); return l; }); return { g, funnel, lamps };
}
function base(s) {
  const g = hull(s, [[0, -.6, 1, 1, 0xff5a1f], [-.6, -4.2, 1, .97, 0xf6f4ee], [-4.2, -7, .97, .7, 0x22405e]], 0x3f6f78), add = adder(g), H = s.house, zc = (H.z0 + H.z1) / 2, d = H.z1 - H.z0;
  add(rbox(H.x * 2, 2.7, d, .2), 0xf6f4ee, 0, 1.35, zc); add(rbox(H.x * 2 - 1, H.h - 2.6, d - 2.6, .2), 0xf6f4ee, 0, (H.h + 2.6) / 2, zc - .3); windows(add, 0, 3.8, zc - .3, 5.4, d - 2.6, 6); windows(add, 0, 1.5, zc, 6, d, 4); add(rbox(H.x * 2 + .06, .3, d + .06, .06), 0xff5a1f, 0, .5, zc, { line: false }); add(rbox(1.7, 2, .1, .04), 0xff5a1f, 0, 1, H.z1 + .03, { line: false });
  add(rod(.14, 4.5, .08), 0xf4f2ea, 0, H.h + 2.2, zc); add(new T.TorusGeometry(.6, .07, 6, 20), 0xf4f2ea, 0, H.h + 3.2, zc, { rot: [Math.PI / 2, 0, 0] }); add(rod(.6, 1.4, .5, 18), 0xff5a1f, -1.9, H.h + .4, zc + 2.6);
  // the pad
  const P = s.pad, ringM = (r0, r1, c, y) => { const m = new T.Mesh(new T.RingGeometry(r0, r1, 48), toon(c)); m.rotation.x = -Math.PI / 2; m.position.set(0, y, P); m.receiveShadow = true; g.add(m); }; ringM(0, 5, 0x2b4d57, .02); ringM(4.45, 4.8, 0xffd21f, .035); const h = flat('H', 4.6, 4.6, '#ffffff', 0, .05, P); h.rotation.z = Math.PI; g.add(h);
  for (const x of [-1, 1]) { const n = textPlane('RESCUE', 8, 1.7, '#ff5a1f'); n.position.set(x * (s.hw + .02), -2.3, -4); n.rotation.y = x * Math.PI / 2; g.add(n); }
  const post = []; for (const x of [-1, 1]) for (let z = -10; z <= 5; z += 1.5) post.push([x * (s.hw - .15), .45, z]); many(g, rod(.035, .9), 0xf4f2ea, post); for (const x of [-1, 1]) add(rod(.035, 15), 0xf4f2ea, x * (s.hw - .15), .9, -2.5, { rot: [Math.PI / 2, 0, 0], line: false });
  const lamps = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4, l = Art.glow(i % 2 ? '#9dffb0' : '#ffe08a', .9); l.position.set(Math.cos(a) * 4.9, .25, P + Math.sin(a) * 4.9); g.add(l); return l; }), top = Art.glow('#ff5a4a', 2.4); top.position.set(0, H.h + 4.6, zc); g.add(top); lamps.push(top); return { g, lamps };
}
function raft() {
  const g = new T.Group(), add = adder(g); add(new T.TorusGeometry(1.7, .3, 12, 30), 0xff6a1f, 0, .02, 0, { rot: [Math.PI / 2, 0, 0] }); add(new T.TorusGeometry(1.7, .23, 10, 30), 0xffd21f, 0, .3, 0, { rot: [Math.PI / 2, 0, 0] }); add(rod(1.6, .1, 1.6, 28), 0x2b4d57, 0, .06, 0, { line: false });
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + .52; add(rbox(.34, .16, .34, .05), 0xf4f2ea, Math.cos(a) * 1.72, .47, Math.sin(a) * 1.72, { rot: [0, -a, 0], line: false }); } const l = Art.glow('#eaffb0', 1.5); l.position.y = .9; g.add(l); return { g, lamps: [l] };
}
Object.assign(Art, { tanker, base, raft });
})();
