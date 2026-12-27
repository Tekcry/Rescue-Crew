// How the flooded town looks: every roof, pole and tree in town.js, the relief hill, and what stands in the streets.
// Each model is built in its deck's own metres: y = 0 is the eaves or the flat of the roof, and the street is d.free + 2 below that.
(function () {
const T = THREE, { mesh, rod, rbox, toon, textPlane, V, steps } = Art, S = Scenery, PI = Math.PI;
const box = (w, h, d) => new T.BoxGeometry(w, h, d), rnd = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
const white = 0xf4f2ea, dark = 0x2b333c, glassC = 0x6f8fa3, stone = 0xd9d3c4, steel = 0x59636e, wood = 0x6b4a2e;
const adder = g => (geo, c, x, y, z, o = {}) => { const m = mesh(geo, c, { ...o, at: [x, y, z] }); g.add(m); return m; };
const flatText = (txt, w, h, col, x, y, z, ry = 0) => { const p = textPlane(txt, w, h, col); p.position.set(x, y, z); p.rotation.y = ry; return p; };
// Windows down one wall: a frame, the glass and a sill, on every floor that is still above the water
function windows(add, d, side, along, n, rows, w = 1.1, h = 1.3) {
  for (const y of rows) for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, a = u * (along - 1.2), lit = rnd(d.pos.x + y * 3 + i + side) > .82;
    if (Math.abs(side) === 1) { const x = side * (d.hw - d.wall + .01); add(box(.1, h + .16, w + .16), white, x, y, a, { line: false }); add(box(.12, h, w), lit ? 0xcfd9df : glassC, x + side * .02, y, a, { line: false }); add(box(.22, .07, w + .3), white, x + side * .06, y - h / 2 - .08, a, { line: false }); }
    else { const z = side / 2 * (d.half - d.wall + .01); add(box(w + .16, h + .16, .1), white, a, y, z, { line: false }); add(box(w, h, .12), lit ? 0xcfd9df : glassC, a, y, z + side / 2 * .02, { line: false }); add(box(w + .3, .07, .22), white, a, y - h / 2 - .08, z + side / 2 * .06, { line: false }); } }
}
// Which floors show: window heights in the deck's metres, lowest first
const floors = (d, top = -.9) => { const l = []; for (let y = -(d.free + 2) + 1.6; y < top; y += 3) if (y > -d.free - .9) l.push(y); return l; };
// A tiled roof with a ridge along Z, its gables, gutters and chimneys
function pitched(g, d, tile) {
  const add = adder(g), hw = d.hw, a = Math.atan(d.pitch), len = (hw + .35) / Math.cos(a), top = hw * d.pitch;
  for (const s of [-1, 1]) { const m = add(rbox(len, .16, d.half * 2 + .7, .05), tile, s * (hw + .35) / 2 - s * .02, top - (hw + .35) / 2 * d.pitch + .05, 0, { rot: [0, 0, -s * a] });
    for (let i = 1; i < 5; i++) { const u = i / 5 * len - len / 2; const r = mesh(box(.05, .05, d.half * 2 + .72), 0x000000, { line: false }); r.material = toon(new T.Color(tile).multiplyScalar(.72).getHex()); r.position.set(u, .09, 0); m.add(r); }
    add(rod(.07, d.half * 2 + .7, .07, 8), white, s * (hw + .36), -.1, 0, { rot: [PI / 2, 0, 0], line: false }); add(rod(.05, d.free + 1.2, .05, 8), white, s * (hw - .2), -(d.free + 1.2) / 2 - .1, d.half - .15, { line: false }); }
  add(rod(.11, d.half * 2 + .74, .11, 8), new T.Color(tile).multiplyScalar(.8).getHex(), 0, top + .1, 0, { rot: [PI / 2, 0, 0], line: false });
  const tri = new T.Shape([new T.Vector2(-hw + .25, 0), new T.Vector2(hw - .25, 0), new T.Vector2(0, (hw - .25) * d.pitch)]), geo = new T.ExtrudeGeometry(tri, { depth: d.half * 2 - .5, bevelEnabled: false }); geo.translate(0, 0, -d.half + .25); add(geo, d.col, 0, 0, 0);
  for (const s of [-1, 1]) add(rod(.42, .1, .42, 14), dark, 0, top * .45, s * (d.half - .22), { rot: [PI / 2, 0, 0], line: false }); // attic vents
  for (const b of d.solid) if (b.chimney) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; add(rbox(.9, b.y1 + .2, .9, .05), 0x9a4a3a, x, b.y1 / 2 - .1, z); add(rbox(1.04, .14, 1.04, .04), stone, x, b.y1 + .02, z, { line: false }); add(rod(.16, .34, .19, 10), 0xb0624c, x, b.y1 + .24, z, { line: false });
    add(rod(.015, 1.5, .015, 5), steel, x + .3, b.y1 + .8, z + .3, { line: false }); for (const [y, w] of [[1.45, .9], [1.2, .7], [.95, .5]]) add(box(w, .02, .02), steel, x + .3, b.y1 + y, z + .3, { line: false }); }
}
// A flat roof: gravel, a low kerb round it, and whatever stands on it
function flatTop(g, d, kerb = .2) {
  const add = adder(g); add(box(d.hw * 2 - .3, .06, d.half * 2 - .3), 0x767c80, 0, .0, 0, { line: false });
  for (const s of [-1, 1]) { add(rbox(.24, kerb + .3, d.half * 2 + .1, .04), white, s * (d.hw - .07), kerb / 2 - .15, 0); add(rbox(d.hw * 2 + .1, kerb + .3, .24, .04), white, 0, kerb / 2 - .15, s * (d.half - .07)); }
  for (const b of d.solid) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, l = b.z1 - b.z0;
    if (b.unit) { add(rbox(w, b.y1, l, .06), 0xb9c0c4, x, b.y1 / 2, z); add(rod(.32, .04, .32, 14), dark, x, b.y1 + .01, z, { line: false }); for (let i = 0; i < 4; i++) add(box(w + .02, .04, .03), steel, x, .2 + i * .17, z + l / 2, { line: false }); }
    if (b.hut) { add(rbox(w, b.y1, l, .06), d.col, x, b.y1 / 2, z); add(rbox(w + .3, .14, l + .3, .04), white, x, b.y1 + .05, z, { line: false }); add(box(.95, 1.95, .08), 0x39566e, x, .98, z + l / 2 + .02, { line: false }); add(box(.08, .08, .1), 0xd9c27a, x + .32, 1, z + l / 2 + .06, { line: false }); }
  }
}
function house(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2.4, rows = floors(d); d.wall = .25;
  add(rbox(d.hw * 2 - .5, H, d.half * 2 - .5, .06), d.col, 0, -H / 2, 0); pitched(g, d, d.tile);
  for (const s of [-1, 1]) { windows(add, d, s, d.half, 3, rows); windows(add, d, s * 2, d.hw, 2, rows); }
  if (rows.length) { add(rbox(.5, .5, .08, .1), white, d.hw - .3, rows[rows.length - 1] + 1.4, d.half * .5, { rot: [0, PI / 2, .5], line: false }); } // satellite dish
  add(box(d.hw * 2 - .44, .12, d.half * 2 - .44), white, 0, -(d.free + 2) + 3.05, 0, { line: false }); // the line between the floors
  return { g: S.bake(g), lamps: [] };
}
function flat(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2.4, rows = floors(d), front = d.pos.x < 0 ? 1 : -1; d.wall = .1;
  add(rbox(d.hw * 2 - .2, H, d.half * 2 - .2, .05), d.col, 0, -H / 2 - .02, 0); flatTop(g, d);
  if (d.shop) { // a shop front on the street side: the fascia and its name, an awning, and the tops of the windows
    add(rbox(.3, .75, d.half * 2 - .6, .05), 0x2b4d57, front * (d.hw - .02), -.85, 0); g.add(flatText(d.sign, 5.2, .52, '#fff3cf', front * (d.hw + .15), -.85, 0, front * PI / 2));
    for (let i = 0; i < 3; i++) { const z = (i - 1) * d.half * .62, m = add(rbox(1.5, .08, d.half * .56, .03), i % 2 ? 0xd8563a : white, front * (d.hw + .65), -1.62, z, { rot: [0, 0, -front * .3] }); add(box(.1, .8, d.half * .5), glassC, front * (d.hw - .08), -1.9, z, { line: false }); }
  } else if (d.floors) for (const s of [-1, 1]) { windows(add, d, s, d.half, 5, rows, 1.2, 1.4); windows(add, d, s * 2, d.hw, 3, rows, 1.2, 1.4);
    for (const y of rows) { add(rbox(1.1, .12, d.half * 2 - 2.4, .03), 0x8c8a84, s * (d.hw + .45), y - .95, 0); for (const z of [-1, 0, 1]) add(box(.05, .9, .05), dark, s * (d.hw + .95), y - .45, z * (d.half - 1.3), { line: false }); add(box(.05, .05, d.half * 2 - 2.4), dark, s * (d.hw + .95), y, 0, { line: false }); } }
  if (d.door) { add(box(.08, 2.6, Math.min(4.4, d.half * 1.3)), 0x8f989e, front * (d.hw - .08), -(d.free + 2) + 1.5, 0, { line: false }); for (let i = 0; i < 5; i++) add(box(.1, .05, Math.min(4.4, d.half * 1.3)), steel, front * (d.hw - .06), -(d.free + 2) + .5 + i * .5, 0, { line: false });
    if (d.half > 9) { g.add(flatText('DEPOT', 6, 1, '#f4f2ea', front * (d.hw - .06), -1.3, -6, front * PI / 2)); for (let z = -d.half + 1.5; z < d.half; z += 1.4) add(box(.06, H - .4, .1), 0x7b858b, front * (d.hw - .1), -H / 2, z, { line: false }); for (const z of [-5, 3]) add(box(d.hw * 1.2, .05, 1.6), 0xbfd6e0, 0, .04, z, { line: false }); } }
  return { g: S.bake(g), lamps: [] };
}
function bus(d) {
  const g = new T.Group(), add = adder(g), L = d.half * 2, y = -1.25;
  add(rbox(d.hw * 2, 2.5, L, .22, 2), d.col, 0, y, 0); add(rbox(d.hw * 2 + .04, .85, L - .8, .1), 0x34485a, 0, -.72, 0, { line: false }); add(rbox(d.hw * 2 - .2, .1, L - .3, .04), 0xf2e6c8, 0, .02, 0, { line: false });
  for (let z = -L / 2 + 1.4; z < L / 2 - .6; z += 1.45) for (const s of [-1, 1]) add(box(.06, .9, .12), d.col, s * (d.hw + .01), -.72, z, { line: false });
  for (const z of [-2.6, 2.4]) { add(rbox(.9, .1, .9, .04), 0xc8ccd2, 0, .09, z); add(rbox(.5, .04, .5, .02), dark, 0, .15, z, { line: false }); } for (let z = -L / 2 + 1; z < L / 2; z += 1.6) add(box(d.hw * 2 - .5, .03, .06), 0xb89232, 0, .08, z, { line: false });
  add(rbox(1.9, .42, .1, .04), dark, 0, -.42, -L / 2 - .01, { line: false }); g.add(flatText('42 RIVERSIDE', 1.8, .3, '#ffb020', 0, -.42, -L / 2 - .08, PI)); add(box(d.hw * 2 - .3, 1, .06), 0x34485a, 0, -1.2, -L / 2 - .02, { line: false });
  for (const s of [-1, 1]) for (const z of [-3.6, 3.4]) add(new T.CylinderGeometry(.5, .5, .3, 14), dark, s * (d.hw - .1), -2.65, z, { rot: [0, 0, PI / 2] }); for (const s of [-1, 1]) add(rbox(.1, .3, .16, .03), dark, s * (d.hw + .2), -.6, -L / 2 + .3, { line: false });
  return { g: S.bake(g), lamps: [] };
}
function church(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2.4, t = d.solid.find(b => b.tower), tz = (t.z0 + t.z1) / 2, tw = t.x1 - t.x0;
  add(rbox(d.hw * 2 - .5, H, d.half * 2 - .5, .06), d.col, 0, -H / 2, 0); pitched(g, d, d.tile);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const z = (i - 2) * 4.2; add(rbox(.14, 2.6, 1.1, .5, 2), 0x2f4a78, s * (d.hw - .22), -2, z, { line: false }); add(rbox(.2, 2.9, 1.4, .6, 2), white, s * (d.hw - .3), -2, z, { line: false }); add(rbox(.5, H, .6, .05), stone, s * (d.hw - .1), -H / 2, z + 2.1, { line: false }); }
  add(rod(1.1, .14, 1.1, 20), 0x2f4a78, 0, d.hw * d.pitch * .42, d.half - .2, { rot: [PI / 2, 0, 0], line: false }); add(new T.TorusGeometry(1.1, .1, 6, 20), white, 0, d.hw * d.pitch * .42, d.half - .16, { line: false });
  add(rbox(tw, t.y1 - t.y0, t.z1 - t.z0, .08), d.col, 0, (t.y0 + t.y1) / 2, tz); add(rbox(tw + .5, .3, t.z1 - t.z0 + .5, .06), white, 0, t.y1 - .1, tz, { line: false }); add(rbox(tw + .3, .2, t.z1 - t.z0 + .3, .06), white, 0, 5.5, tz, { line: false });
  for (const [x, z, ry] of [[0, t.z0 - .02, 0], [0, t.z1 + .02, 0], [t.x0 - .02, tz, PI / 2], [t.x1 + .02, tz, PI / 2]]) { add(rbox(1.2, 2.1, .1, .5, 2), dark, x, 7.4, z, { rot: [0, ry, 0], line: false }); add(rod(.6, .08, .6, 16), white, x, 4, z, { rot: [PI / 2, 0, ry], line: false }); add(box(.03, .4, .1), dark, x, 4.15, z, { rot: [0, ry, 0], line: false }); }
  const sp = new T.ConeGeometry(tw * .74, 7, 4); sp.rotateY(PI / 4); add(sp, d.tile, 0, t.y1 + 3.5, tz); add(box(.1, 1.3, .1), 0xd9c27a, 0, t.y1 + 7.5, tz, { line: false }); add(box(.7, .1, .1), 0xd9c27a, 0, t.y1 + 7.7, tz, { line: false });
  return { g: S.bake(g), lamps: [] };
}
function canopy(d) {
  const g = new T.Group(), add = adder(g); add(rbox(d.hw * 2, d.deep, d.half * 2, .06), d.col, 0, -d.deep / 2, 0); add(rbox(d.hw * 2 + .06, .2, d.half * 2 + .06, .04), 0xd8332a, 0, -.2, 0, { line: false });
  for (const b of d.solid) if (b.post) add(rbox(.6, b.y1 - b.y0, .6, .06), white, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
  for (const s of [-1, 1]) g.add(flatText('FUEL', 2.6, .34, '#ffffff', 0, -.2, s * (d.half + .05), s > 0 ? 0 : PI)); for (const x of [-4, 0, 4]) for (const z of [-2.5, 2.5]) add(box(1.6, .04, .9), 0xfff3c0, x, -d.deep - .01, z, { line: false });
  for (const x of [-5.5, 5.5]) for (const z of [-3, 3]) add(rbox(.9, 1.7, .6, .08), 0xd8332a, x, -4.75, z + (z > 0 ? -1 : 1));
  return { g: S.bake(g), lamps: [] };
}
function tank(d) {
  const g = new T.Group(), add = adder(g); add(rod(3.3, 5, 3.3, 22), 0x9fb4c4, 0, 2.5, 0); add(new T.ConeGeometry(3.5, 1.3, 22), 0x8a9aa8, 0, 5.6, 0); add(rod(3.36, .25, 3.36, 22), steel, 0, 1.2, 0, { line: false }); add(rod(3.36, .25, 3.36, 22), steel, 0, 3.8, 0, { line: false }); add(rod(3.7, .14, 3.7, 22), steel, 0, -.07, 0);
  for (const b of d.solid) if (b.post) add(rbox(.4, b.y1 - b.y0, .4, .05), steel, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
  for (const y of [-3.5, -8.5]) for (const s of [-1, 1]) { add(box(5.4, .12, .12), steel, 0, y, s * 2.6, { rot: [0, 0, s * .6], line: false }); add(box(.12, .12, 5.4), steel, s * 2.6, y, 0, { rot: [s * .6, 0, 0], line: false }); }
  for (const s of [-1, 1]) add(box(.05, 19, .05), steel, s * .25, -4.3, 3.45, { line: false }); for (let y = -13.5; y < 5; y += .45) add(box(.5, .04, .04), steel, 0, y, 3.45, { line: false });
  g.add(flatText('RIVERTON', 4.6, .9, '#f4f2ea', 0, 2.6, 3.34, 0)); const p = flatText('RIVERTON', 4.6, .9, '#f4f2ea', 0, 2.6, -3.34, PI); g.add(p);
  const l = Art.glow('#ff4a3a', 1.6); l.position.set(0, 6.5, 0); g.add(l); return { g: S.bake(g), lamps: [l] };
}
function bridge(d) {
  const g = new T.Group(), add = adder(g), L = d.half * 2; add(rbox(d.hw * 2, d.deep, L, .06), 0x6d737a, 0, -d.deep / 2, 0); add(box(d.hw * 2 - 1.6, .1, L - .4), 0x8c8a84, 0, .0, 0, { line: false });
  for (const s of [-1, 1]) { add(rbox(.3, 1.3, L, .05), 0x4e6a5a, s * (d.hw + .12), .2, 0); add(box(.5, .12, L), 0x3f5648, s * (d.hw + .12), .88, 0, { line: false }); add(box(.1, .14, L - 1), 0x39414e, s * .72, .12, 0, { line: false }); for (let z = -d.half + 3; z < d.half; z += 7) add(box(.42, 1.2, .18), 0x3f5648, s * (d.hw + .12), .2, z, { line: false }); }
  for (let z = -d.half + .8; z < d.half; z += 1.3) add(box(2.5, .08, .26), wood, 0, .05, z, { line: false });
  for (const b of d.solid) if (b.pier) { const z = (b.z0 + b.z1) / 2; add(rbox(b.x1 - b.x0, b.y1 - b.y0, 2, .2, 2), 0x9a968c, 0, (b.y0 + b.y1) / 2, z); add(rbox(b.x1 - b.x0 + .5, .4, 2.5, .08), 0x8c8a84, 0, b.y1 - .2, z, { line: false }); }
  for (const z of [-48, 30]) { add(rod(.07, 4, .07, 8), steel, d.hw - .5, 2, z, { line: false }); add(rbox(.3, .8, .3, .05), dark, d.hw - .5, 3.7, z); }
  const l = Art.glow('#ff4a3a', 1.1); l.position.set(d.hw - .5, 3.85, 30.2); g.add(l); return { g: S.bake(g), lamps: [l] };
}
function pole(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2; add(rod(.11, H + .3, .15, 8), wood, 0, -H / 2 + .15, 0); add(rbox(2.4, .13, .13, .03), wood, 0, -.4, 0, { line: false }); for (const x of [-1, 0, 1]) add(rod(.05, .16, .05, 6), 0xd9e2ea, x, -.27, 0, { line: false });
  for (const b of d.solid) if (b.wire) { const L = b.z1 - b.z0; add(rod(.025, L, .025, 4), 0x20242c, (b.x0 + b.x1) / 2, -.5, L / 2, { rot: [PI / 2, 0, 0], line: false }); }
  if (d.id === 'pole2' || d.id === 'pole4') { add(rod(.3, .8, .3, 12), 0x8f989e, .35, -1.2, 0); add(box(.3, .06, .06), steel, .15, -1, 0, { line: false }); }
  return { g: S.bake(g), lamps: [] };
}
const LEAF = [0x4f8f4a, 0x5a9a52, 0x3f7f4a, 0x6aa04a];
function tree(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2, i = +d.id.slice(4), leaf = LEAF[i % 4]; add(rod(.2, H + .6, .34, 8), wood, 0, -H / 2 + .3, 0);
  for (const [a, b, c, r] of [[0, 1.3, 0, 1.75], [1.15, .7, .4, 1.2], [-1.1, .8, -.35, 1.25], [.2, 2.05, .15, 1.05], [-.3, 1, 1.15, 1], [.3, .6, -1.2, 1.05], [-.9, 1.7, .6, .8]]) add(new T.IcosahedronGeometry(r, 1), leaf, a, b, c);
  for (const [x, z, y, n] of [[.45, .9, -1.74, 1.9], [-.8, -.3, -1.1, 1.5], [.5, -.75, -.5, 1.3]]) { const m = add(rod(.07, n, .11, 6), wood, x * n / 2, y + .12, z * n / 2, { line: false }); m.rotation.set(0, Math.atan2(x, z), 0); m.rotateX(PI / 2 - .16); add(new T.IcosahedronGeometry(.42, 0), leaf, x * n, y + .4, z * n, { line: false }); }
  return { g: S.bake(g), lamps: [] };
}
const KIND = { house, flat, bus, church, canopy, tower: tank, bridge, pole, tree };
function roof(d) { return Art.lite(() => KIND[d.type](d)); }

// The relief hill: grass above the flood, the village hall, a helipad and the people running it
function hill(d) {
  const g = new T.Group(), add = adder(g), H = d.house, P = d.pad, hw = d.hw, hf = d.half, N = 40, ring = k => { const l = []; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, c = Math.cos(a), s = Math.sin(a), e = .22, x = Math.sign(c) * Math.pow(Math.abs(c), e * 2) * (hw + k), z = Math.sign(s) * Math.pow(Math.abs(s), e * 2) * (hf + k); l.push([x, z]); } return l; };
  const pos = [], col = [], idx = [], c = new T.Color(), bands = [[0, 0, -.4, 1.5, 0x6aa04a], [-.4, 1.5, -5.5, 9.5, 0x5a9a52], [-5.5, 9.5, -8, 12.5, 0x7a6a4a], [-8, 12.5, -16, 15, 0x5a4a36]];
  for (const [y0, k0, y1, k1, hex] of bands) { c.setHex(hex); const o = pos.length / 3; for (const [y, k] of [[y0, k0], [y1, k1]]) for (const [x, z] of ring(k)) { pos.push(x, y, z); col.push(c.r, c.g, c.b); } for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(o + i, o + N + i, o + j, o + j, o + N + i, o + N + j); } }
  { c.setHex(0x6aa04a); const o = pos.length / 3; pos.push(0, 0, 0); col.push(c.r, c.g, c.b); for (const [x, z] of ring(0)) { pos.push(x, 0, z); col.push(c.r, c.g, c.b); } for (let i = 0; i < N; i++) idx.push(o, o + 1 + i, o + 1 + (i + 1) % N); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: T.DoubleSide })); m.receiveShadow = true; m.userData.keep = true; g.add(m);
  // the hall
  const zc = (H.z0 + H.z1) / 2, L = H.z1 - H.z0; add(rbox(H.x * 2, H.h, L, .1), 0xe8d9b5, 0, H.h / 2, zc); add(rbox(H.x * 2 + .8, .3, L + .8, .08), 0x9a4a3a, 0, H.h + .1, zc); add(rbox(H.x * 2 - 3, .5, L - 3, .1), 0x8a4034, 0, H.h + .45, zc, { line: false });
  add(rbox(2.6, 3, .2, .06), 0x2b4d57, 0, 1.5, H.z1 + .04); add(rbox(1.1, 2.7, .24, .04), 0xffd9a0, -.6, 1.35, H.z1 + .06, { line: false }); add(rbox(4.2, .24, 2, .06), 0x9a4a3a, 0, 3.25, H.z1 + .9); for (const x of [-1.9, 1.9]) add(rod(.07, 3.2, .07, 8), white, x, 1.6, H.z1 + 1.7, { line: false });
  for (const x of [-6.2, -3.6, 3.6, 6.2]) { add(box(1.5, 1.7, .12), 0xffe9b0, x, 2.3, H.z1 + .03, { line: false }); add(box(1.7, 1.9, .1), white, x, 2.3, H.z1 + .01, { line: false }); } for (const s of [-1, 1]) for (const z of [-20, -16, -12]) { add(box(.12, 1.7, 1.5), 0xffe9b0, s * (H.x + .03), 2.3, z, { line: false }); add(box(.1, 1.9, 1.7), white, s * (H.x + .01), 2.3, z, { line: false }); }
  g.add(flatText('RELIEF CENTRE', 7.5, .8, '#f4f2ea', 0, 5.4, H.z1 + .07, 0)); add(box(1.2, .36, .1), 0xd8332a, 6.6, 5.4, H.z1 + .06, { line: false }); add(box(.36, 1.2, .1), 0xd8332a, 6.6, 5.4, H.z1 + .06, { line: false });
  // helipad
  const ringM = (r0, r1, k, y) => { const q = new T.Mesh(new T.RingGeometry(r0, r1, 48), toon(k)); q.rotation.x = -PI / 2; q.position.set(0, y, P); q.receiveShadow = true; q.userData.keep = true; g.add(q); }; ringM(0, 8.4, 0x4a5560, .03); ringM(7.5, 8, 0xffd21f, .05); const h = textPlane('H', 7, 7, '#ffffff'); h.rotation.set(-PI / 2, 0, PI); h.position.set(0, .07, P); g.add(h);
  // the camp round it
  for (const [x, z, k] of [[-10.5, -3, 0xf4f2ea], [-10.5, 3.5, 0x4a8fc7]]) { const t = new T.CylinderGeometry(.05, 2.7, 2.3, 4, 1); t.rotateY(PI / 4); add(t, k, x, 1.15, z, { size: [1, 1, 1.25] }); add(box(.9, 1.5, .06), dark, x + 1.9, .75, z, { rot: [0, PI / 2, 0], line: false }); }
  g.add(S.set(S.car('van', 0xf4f6f4), 10.5, 0, -4, PI / 2), S.set(S.car('pickup', 0xd8563a), 11, 0, 3, PI / 2 + .2), S.set(S.item.stretcher(), 6.5, 0, -6.4, .3), S.set(S.item.lamp(6), -13, 0, 12, PI / 2), S.set(S.item.lamp(6), 13, 0, 12, -PI / 2), S.set(S.item.lamp(6), -13, 0, -6, PI / 2));
  add(box(1.5, .3, .04), 0xd8332a, 10.5 + .99, 1, -4, { rot: [0, PI / 2, 0], line: false }); for (const [x, z] of [[7.5, -7.5], [8.4, -7.3], [7.9, -7.4]]) add(rbox(.8, .6, .8, .05), 0xc99350, x, z === -7.4 ? .9 : .3, z); for (const [x, z] of [[-6.5, -7.6], [-5.6, -7.6], [-4.7, -7.6]]) add(rod(.3, .9, .3, 12), 0x2a86c8, x, .45, z);
  add(rod(.05, 7, .05, 8), white, -12.5, 3.5, 20, { line: false }); const sock = add(new T.ConeGeometry(.42, 1.9, 10, 1, true), toon(0xff6a1f, { side: T.DoubleSide }), -11.6, 6.8, 20, { rot: [0, 0, PI / 2], line: false }); sock.userData.keep = true;
  for (const [look, pose, x, z, yaw] of [['para', 'wave', 3.2, -1.5, 0], ['para2', 'stand', 5.4, -6.8, 2.6], ['civ7', 'cross', -3, -7.4, .3], ['civ3', 'hips', -4.2, -6.6, -.5], ['police', 'point', 9.6, 12.5, -2.2], ['civ9', 'phone', -8.6, -.6, 1.2], ['civ11', 'stand', -8.8, 5.8, 1.9], ['civ5', 'sit', -7.2, -7.6, 0]]) g.add(S.person(look, pose, { at: [x, 0, z], yaw, seed: x * 3 + z }));
  for (let i = 0; i < 9; i++) { const a = i * 2.3, x = Math.cos(a) * (hw + 2.5 + rnd(i) * 4), z = Math.sin(a) * (hf + 2 + rnd(i + 4) * 4); g.add(S.set(S.tree(i % 3 ? 'round' : 'pine', .9 + rnd(i + 2) * .5, LEAF[i % 4]), x, -1.2 - rnd(i + 7) * 2.5, z, a)); }
  S.bake(g);
  const lamps = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * PI / 4, l = Art.glow(i % 2 ? '#9dffb0' : '#ffe08a', 1.2); l.position.set(Math.cos(a) * 8.2, .3, P + Math.sin(a) * 8.2); g.add(l); return l; }); for (const [x, z] of [[-13, 12], [13, 12], [-13, -6], [0, H.z1 + 1]]) { const l = Art.glow('#fff3c0', 3.2); l.position.set(x * .96, x ? 6 : 3, z); g.add(l); lamps.push(l); }
  return { g, lamps, update(t) { sock.rotation.y = Math.sin(t * 1.3) * .25; } };
}

// What stands in the streets, and the country beyond the town
function town(tw) {
  const g = new T.Group(), add = adder(g), bed = tw.bed;
  Art.lite(() => {
    for (const [kind, x, z, yaw, col] of tw.stuck) g.add(S.set(S.car(kind, col), x, bed + (kind === 'van' ? .12 : 0), z, yaw, kind === 'van' ? 1.12 : 1));
    for (const [x, z, sig] of tw.lamps) { const a = x > 0 && x < 20 || x < -20 ? -PI / 2 : PI / 2; g.add(S.set(S.item.lamp(5.6), x, bed, z, a)); if (sig) { const s = x > 0 ? -1 : 1; add(rod(.09, 4.1, .11, 8), steel, x + s * .5, bed + 2.05, z); add(rod(.075, 3.6, .075, 8), steel, x + s * 2.2, bed + 3.77, z, { rot: [0, 0, PI / 2] }); for (const u of [2.4, 3.6]) { add(rbox(.34, .95, .3, .06), 0x20242c, x + s * u, bed + 3.2, z); [0xff4a3a, 0xffb020, 0x35d07a].forEach((k, i) => add(rod(.09, .04, .09, 10), new T.Color(k).multiplyScalar(.45).getHex(), x + s * u, bed + 3.5 - i * .3, z - .16, { rot: [PI / 2, 0, 0], line: false })); } } }
    // a price sign at the garage, road signs and hedge tops that the water has not covered yet
    add(rod(.12, 7, .12, 8), steel, 12.5, bed + 3.5, -72); add(rbox(2.2, 2.6, .3, .08), 0xd8332a, 12.5, bed + 6.2, -72); g.add(flatText('FUEL', 1.8, .5, '#ffffff', 12.5, bed + 6.9, -71.83, 0)); for (const y of [6.3, 5.7]) add(box(1.6, .36, .04), 0x20242c, 12.5, bed + y, -71.84, { line: false });
    for (const [x, z, k] of [[8.4, -90, 0x3f7fe0], [-8.6, 44, 0xd8332a], [8.4, 60, 0x3f7fe0], [42, -14, 0xd8332a], [-46, 8, 0x3f7fe0]]) g.add(S.set(S.item.sign(k), x, bed + .5, z, x > 0 ? -PI / 2 : PI / 2, 1.1));
    for (const [x, z, w, l] of [[-26, -40, 0, 14], [-27, 40, 10, 0], [-44, -62, 0, 10], [60, 4, 0, 12], [12, 40, 9, 0], [-58, 14, 0, 16], [40, 70, 0, 14]]) for (let u = -(w + l) / 2; u <= (w + l) / 2; u += 1.05) add(new T.IcosahedronGeometry(.72 + rnd(u + x) * .2, 0), 0x3f7f4a, x + (w ? u : 0) + rnd(u) * .2, bed + 1.62, z + (l ? u : 0), { line: false });
    for (const [x, z] of [[-12, -84], [12, -40], [-42, 14], [41, 48], [58, -40], [-59, 52], [72, -4], [-60, -40], [10, 108]]) g.add(S.set(S.tree('pine', 1.5), x, bed, z, x));
  });
  S.bake(g);
  // low hills all round, so the flood has edges
  const far = new T.Group(), hm = new T.MeshToonMaterial({ color: 0x4f7f52, gradientMap: steps, flatShading: true }); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + rnd(i) * .2, r = 330 + rnd(i + 3) * 90, q = new T.Mesh(new T.IcosahedronGeometry(1, 1), hm); q.position.set(Math.cos(a) * r, -6, Math.sin(a) * r); q.scale.set(90 + rnd(i + 5) * 60, 26 + rnd(i + 8) * 22, 90 + rnd(i + 11) * 60); far.add(q); } g.add(far);
  return { g, update() {} };
}
// A car or a tree trunk that the water is carrying
const junk0 = Art.junk, KINDS = ['sedan', 'hatch', 'suv'], PAINT = [0xd8563a, 0x4a8fc7, 0xf2e6c8, 0x5a9a6a];
function junk(kind, i = 0) {
  if (kind === 'car') { const g = new T.Group(), c = S.car(KINDS[i % 3], PAINT[i % 4]); c.position.y = -.85; c.rotation.z = .12; g.add(c); return S.bake(g); }
  if (kind === 'plank') return Art.lite(() => { const g = new T.Group(); for (let k = 0; k < 3; k++) g.add(mesh(box(.24, .1, 2.6 + rnd(i + k) * 1.8), [0xb98a55, 0x9a6a3c, 0xe8d9b5][(i + k) % 3], { at: [(k - 1) * .27, rnd(i * 3 + k) * .1, rnd(i + k * 5) * .8 - .4], rot: [0, (rnd(i + k * 7) - .5) * .5, 0], line: k === 0 })); return S.bake(g); }); // floorboards and rafters, still nailed to each other
  if (kind === 'slab') return Art.lite(() => { const g = new T.Group(), roof = i % 2; g.add(mesh(box(2.4, .16, 1.9), roof ? 0x7a3f36 : 0xd9c7a8)); if (roof) for (const z of [-.6, 0, .6]) g.add(mesh(box(2.42, .06, .1), 0x5a2e28, { at: [0, .1, z], line: false })); else { g.add(mesh(box(.7, .04, .8), 0x3a5566, { at: [-.5, .1, 0], line: false }), mesh(box(.86, .03, .96), 0xf4f0e6, { at: [-.5, .085, 0], line: false })); } g.add(mesh(box(.12, .14, 2.3), 0x9a6a3c, { at: [1.0, -.14, .1], line: false }), mesh(box(.12, .14, 2.1), 0x9a6a3c, { at: [-.9, -.14, -.1], line: false })); return S.bake(g); }); // a piece of roof or of wall with its window
  if (kind === 'log') return Art.lite(() => { const g = new T.Group(); g.add(mesh(rod(.26, 4.6, .34, 9), wood, { rot: [PI / 2, 0, 0] })); for (const z of [-2.3, 2.3]) g.add(mesh(rod(.3, .03, .3, 9), 0xc9a27a, { at: [0, 0, z * 1.001], rot: [PI / 2, 0, 0], line: false })); for (const [z, a] of [[-1, .9], [.8, -1.2], [1.6, 2.4]]) { const m = mesh(rod(.05, .9, .09, 6), wood, { at: [Math.sin(a) * .5, Math.cos(a) * .5, z], line: false }); m.rotation.z = -a; g.add(m); } return S.bake(g); });
  return junk0(kind);
}
Object.assign(Art, { roof, hill, town, junk });
})();
