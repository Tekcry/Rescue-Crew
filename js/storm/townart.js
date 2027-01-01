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
// The colours of a country town: bare iron, rust and the old roof paints over cream, white and fibro walls. Each house keeps its own, whatever order they are drawn in
const IRON = [0xaab4b8, 0x8a3c32, 0x9aa5aa, 0x788a7c, 0xa4684a, 0xb4bdc0, 0x66727a], WALLS = [0xefe3c4, 0xf1eee4, 0xbccdb4, 0xdccba4, 0xe9e2d2, 0xc6d0cc], paint = d => { if (d.type !== 'house' && d.type !== 'church') return; let n = 7; for (const c of d.id) n = (n * 31 + c.charCodeAt(0)) % 9973; d.tile = IRON[n % 7]; if (d.type === 'house') d.col = WALLS[(n >> 3) % 6]; };
// A corrugated iron roof with a ridge along Z, its gables, gutters and chimneys
function pitched(g, d, tile) {
  const add = adder(g), hw = d.hw, a = Math.atan(d.pitch), len = (hw + .35) / Math.cos(a), top = hw * d.pitch;
  for (const s of [-1, 1]) { const m = add(rbox(len, .16, d.half * 2 + .7, .05), tile, s * (hw + .35) / 2 - s * .02, top - (hw + .35) / 2 * d.pitch + .05, 0, { rot: [0, 0, -s * a] });
    const W = d.half * 2 + .7, N = Math.round(W / .62), dim = toon(new T.Color(tile).multiplyScalar(.78).getHex()); for (let i = 0; i < N; i++) { const r = mesh(box(len - .04, .05, .1), 0, { line: false }); r.material = dim; r.position.set(0, .09, ((i + .5) / N - .5) * W); m.add(r); } /* the ribs run down the slope */
    if (rnd(d.pos.x + s) > .45) { const r = mesh(box(len * .5, .04, .62 * 2), 0xa4684a, { line: false }); r.position.set(s * len * .2, .07, (rnd(d.pos.z + s) - .5) * (W - 3)); m.add(r); } /* a rusted sheet */
    add(rod(.07, d.half * 2 + .7, .07, 8), white, s * (hw + .36), -.1, 0, { rot: [PI / 2, 0, 0], line: false }); }
  add(rod(.11, d.half * 2 + .74, .11, 8), new T.Color(tile).multiplyScalar(.8).getHex(), 0, top + .1, 0, { rot: [PI / 2, 0, 0], line: false });
  const tri = new T.Shape([new T.Vector2(-hw + .25, 0), new T.Vector2(hw - .25, 0), new T.Vector2(0, (hw - .25) * d.pitch)]), geo = new T.ExtrudeGeometry(tri, { depth: d.half * 2 - .5, bevelEnabled: false }); geo.translate(0, 0, -d.half + .25); add(geo, d.col, 0, 0, 0);
  for (const s of [-1, 1]) add(rod(.42, .1, .42, 14), dark, 0, top * .45, s * (d.half - .22), { rot: [PI / 2, 0, 0], line: false }); // attic vents
  for (const b of d.solid) if (b.chimney) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; add(rbox(.9, b.y1 + .2, .9, .05), 0x9a4a3a, x, b.y1 / 2 - .1, z); add(rbox(1.04, .14, 1.04, .04), stone, x, b.y1 + .02, z, { line: false }); add(rod(.16, .34, .19, 10), 0xb0624c, x, b.y1 + .24, z, { line: false });
    add(rod(.015, 1.5, .015, 5), steel, x + .3, b.y1 + .8, z + .3, { line: false }); for (const [y, w] of [[1.45, .9], [1.2, .7], [.95, .5]]) add(box(w, .02, .02), steel, x + .3, b.y1 + y, z + .3, { line: false }); }
}
// A flat roof: gravel, a low kerb round it, and whatever stands on it
// The drainpipes people climb: one near each corner, down the long walls, held on by brackets
function pipes(add, d, out) { for (const p of d.pipesAt || []) { const h = d.free + 2.2, x = p.x - Math.sign(p.x) * out; add(rod(.085, h, .085, 8), 0xe9e6da, x, -h / 2 - .05, p.z, { line: h > 4 }); for (let y = -.5; y > -h; y -= 1.3) add(box(.26, .07, .24), 0x8c8a84, x, y, p.z, { line: false }); } }
function flatTop(g, d, kerb = .2) {
  const add = adder(g); add(box(d.hw * 2 - .3, .06, d.half * 2 - .3), 0x767c80, 0, .0, 0, { line: false });
  for (const s of [-1, 1]) { add(rbox(.24, kerb + .3, d.half * 2 + .1, .04), white, s * (d.hw - .07), kerb / 2 - .15, 0); add(rbox(d.hw * 2 + .1, kerb + .3, .24, .04), white, 0, kerb / 2 - .15, s * (d.half - .07)); }
  for (const b of d.solid) { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, l = b.z1 - b.z0;
    if (b.unit) { add(rbox(w, b.y1, l, .06), 0xb9c0c4, x, b.y1 / 2, z); add(rod(.32, .04, .32, 14), dark, x, b.y1 + .01, z, { line: false }); for (let i = 0; i < 4; i++) add(box(w + .02, .04, .03), steel, x, .2 + i * .17, z + l / 2, { line: false }); }
    if (b.hose) { add(rbox(w, b.y1, l, .06), 0x9a4a3a, x, b.y1 / 2, z); add(rbox(w + .4, .3, l + .4, .05), white, x, b.y1 + .05, z, { line: false }); for (const s of [-1, 1]) for (const y of [b.y1 - 1.1, b.y1 - 1.9]) add(box(w + .04, .5, l * .5), dark, x, y, z, { line: false }); } /* the fire station's hose tower */
    if (b.hut) { add(rbox(w, b.y1, l, .06), d.col, x, b.y1 / 2, z); add(rbox(w + .3, .14, l + .3, .04), white, x, b.y1 + .05, z, { line: false }); add(box(.95, 1.95, .08), 0x39566e, x, .98, z + l / 2 + .02, { line: false }); add(box(.08, .08, .1), 0xd9c27a, x + .32, 1, z + l / 2 + .06, { line: false }); }
  }
}
function house(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2.4, rows = floors(d); d.wall = .25;
  add(rbox(d.hw * 2 - .5, H, d.half * 2 - .5, .06), d.col, 0, -H / 2, 0); pitched(g, d, d.tile); pipes(add, d, .16);
  for (const s of [-1, 1]) { windows(add, d, s, d.half, 3, rows); windows(add, d, s * 2, d.hw, 2, rows); }
  if (rows.length) { add(rbox(.5, .5, .08, .1), white, d.hw - .3, rows[rows.length - 1] + 1.4, d.half * .5, { rot: [0, PI / 2, .5], line: false }); } // satellite dish
  add(box(d.hw * 2 - .44, .12, d.half * 2 - .44), white, 0, -(d.free + 2) + 3.05, 0, { line: false }); // the line between the floors
  return { g: S.bake(g), lamps: [] };
}
function flat(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2.4, rows = floors(d), front = d.pos.x < 0 ? 1 : -1; d.wall = .1;
  add(rbox(d.hw * 2 - .2, H, d.half * 2 - .2, .05), d.col, 0, -H / 2 - .02, 0); flatTop(g, d); pipes(add, d, .02);
  if (d.shop) { // a shop front on the street side: the fascia and its name, an awning, and the tops of the windows
    add(rbox(.3, .75, d.half * 2 - .6, .05), 0x2b4d57, front * (d.hw - .02), -.85, 0); [d.sign, d.sign2].forEach((n, i) => { if (n) g.add(flatText(n, 5.2, .52, '#fff3cf', front * (d.hw + .15), -.85, d.sign2 ? (i * 2 - 1) * d.half * .5 : 0, front * PI / 2)); }); /* two shops under one roof */
    for (let i = 0; i < 3; i++) { const z = (i - 1) * d.half * .62, m = add(rbox(1.5, .08, d.half * .56, .03), i % 2 ? 0xd8563a : white, front * (d.hw + .65), -1.62, z, { rot: [0, 0, -front * .3] }); add(box(.1, .8, d.half * .5), glassC, front * (d.hw - .08), -1.9, z, { line: false }); }
  } else if (d.floors) for (const s of [-1, 1]) { windows(add, d, s, d.half, 5, rows, 1.2, 1.4); windows(add, d, s * 2, d.hw, 3, rows, 1.2, 1.4);
    if (!d.civic) for (const y of rows) { add(rbox(1.1, .12, d.half * 2 - 2.4, .03), 0x8c8a84, s * (d.hw + .45), y - .95, 0); for (const z of [-1, 0, 1]) add(box(.05, .9, .05), dark, s * (d.hw + .95), y - .45, z * (d.half - 1.3), { line: false }); add(box(.05, .05, d.half * 2 - 2.4), dark, s * (d.hw + .95), y, 0, { line: false }); } }
  if (d.civic) { const red = d.civic === 'fire'; add(rbox(.3, .9, d.half * 1.5, .05), red ? 0xb8322a : 0x2b4d57, front * (d.hw + .04), -.75, 0); g.add(flatText(d.sign, d.half * 1.35, .56, '#fff3cf', front * (d.hw + .21), -.75, 0, front * PI / 2)); /* its name along the top of the wall that faces the town */
    if (red) { for (const z of [-4.6, 0, 4.6]) { add(box(.1, 4.2, 3.6), 0xc8402a, front * (d.hw + .01), -(d.free + 2) + 2.1, z, { line: false }); for (const y of [1.2, 2.2, 3.2]) add(box(.12, .08, 3.6), 0xf4f2ea, front * (d.hw + .02), -(d.free + 2) + y, z, { line: false }); } add(rod(.3, .5, .36, 10), 0xc8402a, -front * 2, .5, d.half - 2.4); add(rod(.06, .5, .06, 6), steel, -front * 2, .25, d.half - 2.4, { line: false }); }
    else { add(rod(.05, 6, .05, 6), white, front * (d.hw - 1), 3, -d.half + 1, { line: false }); add(box(.04, .9, 1.5), 0x2f5f8a, front * (d.hw - 1), 5.4, -d.half + 1.8, { line: false }); add(rod(.8, .1, .8, 16), white, front * (d.hw + .06), -2.2, 0, { rot: [0, 0, PI / 2], line: false }); add(box(.06, .5, .06), dark, front * (d.hw + .13), -2, 0, { line: false }); add(box(.06, .06, .4), dark, front * (d.hw + .13), -2.2, .18, { line: false }); } }
  if (d.door) { add(box(.08, 2.6, Math.min(4.4, d.half * 1.3)), 0x8f989e, front * (d.hw - .08), -(d.free + 2) + 1.5, 0, { line: false }); for (let i = 0; i < 5; i++) add(box(.1, .05, Math.min(4.4, d.half * 1.3)), steel, front * (d.hw - .06), -(d.free + 2) + .5 + i * .5, 0, { line: false });
    if (d.half > 9) { g.add(flatText('DEPOT', 6, 1, '#f4f2ea', front * (d.hw - .06), -1.3, -6, front * PI / 2)); for (let z = -d.half + 1.5; z < d.half; z += 1.4) add(box(.06, H - .4, .1), 0x7b858b, front * (d.hw - .1), -H / 2, z, { line: false }); for (const z of [-5, 3]) add(box(d.hw * 1.2, .05, 1.6), 0xbfd6e0, 0, .04, z, { line: false }); } }
  return { g: S.bake(g), lamps: [] };
}
function bus(d) { // the roof is the deck people stand on; under it a floor, rows of seats either side of an aisle, yellow poles, a cab and real windows (the kit and the panes: js/scenery.js)
  const g = new T.Group(), add = adder(g), L = d.half * 2, W = d.hw * 2, no = { line: false }, IN = 0x2b3038, lo = -1.16, hi = -.3, put = (geo, c, [x, y, z], o) => add(geo, c, x, y, z, o);
  add(rbox(W, -hi, L, .14, 2), d.col, 0, hi / 2, 0); add(rbox(W - .2, .1, L - .3, .04), 0xf2e6c8, 0, .02, 0, no); add(rbox(W - .2, .04, L - .2, .01), 0xd9d3c4, 0, hi - .01, 0, no);
  for (const s of [-1, 1]) { add(rbox(.12, 2.5 + lo, L, .05), d.col, s * (d.hw - .06), (lo - 2.5) / 2, 0); add(rbox(.04, 2.4 + lo, L - .3, .01), IN, s * (d.hw - .14), (lo - 2.5) / 2, 0, no); } for (const s of [-1, 1]) { add(rbox(W, 2.5 + lo, .14, .05), d.col, 0, (lo - 2.5) / 2, s * (L / 2 - .07)); add(rbox(W - .3, 2.4 + lo, .04, .01), IN, 0, (lo - 2.5) / 2, s * (L / 2 - .16), no); }
  add(rbox(W - .2, .1, L - .2, .01), IN, 0, -1.9, 0, no); const mid = (hi + lo) / 2, tall = hi - lo, n = 7, step = (L - .16) / n, P = []; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) add(box(.12, tall + .04, .12), d.col, s * (d.hw - .06), mid, -L / 2 + .08 + i * step, no);
  for (let i = 0; i < n; i++) for (const [s, k] of [[-1, 'left'], [1, 'right']]) P.push([k + '-' + (i + 1), [s * (d.hw - .06), mid, -L / 2 + .08 + (i + .5) * step], [.03, tall, step - .12]]); for (const [s, k] of [[-1, 'windscreen'], [1, 'rear']]) P.push([k, [0, mid, s * (L / 2 - .07)], [W - .24, tall, .03]]); S.panes(g, P, d.panes, S.TINT());
  const q = new T.Group(), seat = (geo, c, at, o) => { q.add(mesh(geo, c, { at, ...o })); }; q.rotation.y = PI / 2; g.add(q); /* the kit faces +x, the bus -z */
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const x = L / 2 - 3.2 - i * 1.35; S.inside.seat(seat, x, -1.45, s * (d.hw - .62), .84, [], 0x3f5f9a); if (!(i % 2)) seat(rod(.02, 1.56, .02, 6), 0xffb020, [x - .3, -1.1, s * .36], no); } for (const s of [-1, 1]) seat(rod(.018, L - 3, .018, 6), 0xffb020, [-.6, hi - .12, s * .36], { rot: [0, 0, PI / 2], line: false });
  S.inside.dash(seat, L / 2 - .36, lo - .06, W - .34); S.inside.wheel(seat, L / 2 - .68, lo + .06, .6); S.inside.seat(seat, L / 2 - 1.3, -1.42, .6, .62, [0]);
  for (const z of [-2.6, 2.4]) { add(rbox(.9, .1, .9, .04), 0xc8ccd2, 0, .09, z); add(rbox(.5, .04, .5, .02), dark, 0, .15, z, no); } for (let z = -L / 2 + 1; z < L / 2; z += 1.6) add(box(W - .5, .03, .06), 0xb89232, 0, .08, z, no);
  add(rbox(1.9, .3, .1, .04), dark, 0, -.17, -L / 2 - .01, no); g.add(flatText('42 RIVERSIDE', 1.7, .26, '#ffb020', 0, -.17, -L / 2 - .08, PI));
  for (const s of [-1, 1]) for (const z of [-3.6, 3.4]) add(new T.CylinderGeometry(.5, .5, .3, 14), dark, s * (d.hw - .1), -2.65, z, { rot: [0, 0, PI / 2] }); for (const s of [-1, 1]) add(rbox(.1, .3, .16, .03), dark, s * (d.hw + .2), -.6, -L / 2 + .3, no);
  return { g: S.bake(g), lamps: [] };
}
function church(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2.4, t = d.solid.find(b => b.tower), tz = (t.z0 + t.z1) / 2, tw = t.x1 - t.x0;
  add(rbox(d.hw * 2 - .5, H, d.half * 2 - .5, .06), d.col, 0, -H / 2, 0); pitched(g, d, d.tile); pipes(add, d, .16);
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
  if (d.trafo) { // split open and scorched, with the arm it hangs from pulled down
    add(rod(.42, 1.15, .42, 14), 0x7d868c, .5, -1.25, 0, { rot: [0, 0, .22] }); add(rod(.44, .5, .43, 14), 0x1c1a1a, .56, -.98, .02, { rot: [0, 0, .22], line: false }); for (const [x, z] of [[.36, .16], [.66, -.14], [.62, .2]]) add(rod(.045, .34, .06, 6), 0xb87a4a, x, -.52, z, { rot: [.1, 0, .3], line: false }); add(box(.7, .09, .09), steel, .25, -.86, 0, { line: false }); add(box(.7, .09, .09), steel, .25, -1.6, 0, { line: false }); add(box(.2, .5, .2), 0x1c1a1a, .02, -.4, 0, { line: false });
  } else if (d.id === 'pole2' || d.id === 'pole4') { add(rod(.3, .8, .3, 12), 0x8f989e, .35, -1.2, 0); add(box(.3, .06, .06), steel, .15, -1, 0, { line: false }); }
  return { g: S.bake(g), lamps: [] };
}
const LEAF = [0x7f9160, 0x8a9a66, 0x6f8656, 0x949f6e], BARK = 0xd6cab4;
// A gum: a pale trunk that forks low and flat plates of leaves held out on the limbs. One in five is a jacaranda, one a kurrajong, as in the street counts (feedback/design/town-buildings.md)
function tree(d) {
  const g = new T.Group(), add = adder(g), H = d.free + 2, i = +d.id.slice(4), jac = i % 5 === 3, kur = i % 5 === 1, leaf = jac ? 0x9a84c4 : kur ? 0x5f7f48 : LEAF[i % 4], bark = jac || kur ? 0x8a7358 : BARK, up = V(0, 1, 0), flat = kur ? .95 : .6;
  const limb = (a, b, r0, r1) => { const A = V(...a), D = V(...b).sub(A), n = D.length(); add(rod(r0, n, r1, 7), bark, 0, 0, 0, { line: n > 1.2 }); const m = g.children[g.children.length - 1]; m.position.copy(A).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(up, D.divideScalar(n)); };
  limb([0, -H, 0], [0, -1.1, 0], .34, .22);
  for (const [x, y, z, r] of [[1.15, 1, .35, 1.3], [-1.15, 1.25, -.4, 1.25], [.15, 2, -.5, 1.15], [-.2, .75, 1.15, 1.05], [.75, 1.75, -1, .85]]) { if (r > 1) limb([0, -1.25, 0], [x * .8, y - .15, z * .8], .17, .07); add(new T.IcosahedronGeometry(r, 1), leaf, x, y, z, { size: [1, flat, 1] }); }
  for (const [x, z, y, n] of [[.45, .9, -1.74, 1.9], [-.8, -.3, -1.1, 1.5], [.5, -.75, -.5, 1.3]]) { limb([0, y, 0], [x * n, y + .26, z * n], .1, .05); add(new T.IcosahedronGeometry(.46, 0), leaf, x * n, y + .42, z * n, { line: false, size: [1, flat, 1] }); }
  return { g: S.bake(g), lamps: [] };
}
const KIND = { house, flat, bus, church, canopy, tower: tank, bridge, pole, tree };
function roof(d) { paint(d); return Art.lite(() => KIND[d.type](d)); }

// The relief hill: grass above the flood, the village hall, a helipad and the people running it
function hill(d) {
  const g = new T.Group(), add = adder(g), H = d.house, P = d.pad, hw = d.hw, hf = d.half, N = 40, ring = k => { const l = []; for (let i = 0; i < N; i++) { const a = i / N * PI * 2, c = Math.cos(a), s = Math.sin(a), e = .22, x = Math.sign(c) * Math.pow(Math.abs(c), e * 2) * (hw + k), z = Math.sign(s) * Math.pow(Math.abs(s), e * 2) * (hf + k); l.push([x, z]); } return l; };
  const pos = [], col = [], idx = [], c = new T.Color(), bands = [[0, 0, -.4, 1.5, 0xa3a660], [-.4, 1.5, -5.5, 9.5, 0x979a56], [-5.5, 9.5, -8, 12.5, 0x7a6a4a], [-8, 12.5, -16, 15, 0x5a4a36]];
  for (const [y0, k0, y1, k1, hex] of bands) { c.setHex(hex); const o = pos.length / 3; for (const [y, k] of [[y0, k0], [y1, k1]]) for (const [x, z] of ring(k)) { pos.push(x, y, z); col.push(c.r, c.g, c.b); } for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(o + i, o + N + i, o + j, o + j, o + N + i, o + N + j); } }
  { c.setHex(0xa3a660); const o = pos.length / 3; pos.push(0, 0, 0); col.push(c.r, c.g, c.b); for (const [x, z] of ring(0)) { pos.push(x, 0, z); col.push(c.r, c.g, c.b); } for (let i = 0; i < N; i++) idx.push(o, o + 1 + i, o + 1 + (i + 1) % N); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new T.Mesh(geo, new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: T.DoubleSide })); m.receiveShadow = true; m.userData.keep = true; g.add(m);
  // the hall
  // The hall's walls have their ink line as a thing of its own: it is not drawn for an eye that is inside the hall. The line is the inside of a shell a little bigger than the walls, and from indoors that inside is all there is to see.
  // A helicopter parked on the pad at the heading it starts with has the pilot's camera 15 cm behind the hall's front wall, and the whole picture was that one dark colour (seen 1 Jan). The walls themselves are not drawn from behind, so the view is the pad and the helicopter, as at any other base
  const m6 = v => v.toFixed(2), hallInk = Art.lineMat.clone(); hallInk.uniforms = Art.lineMat.uniforms; hallInk.vertexShader = Art.lineMat.vertexShader.replace('gl_Position=projectionMatrix*p;', `gl_Position=projectionMatrix*p;vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;if(abs(eye.x)<${m6(H.x + .15)}&&eye.z>${m6(H.z0 - .15)}&&eye.z<${m6(H.z1 + .15)}&&eye.y>-.5&&eye.y<${m6(H.h + .15)})gl_Position=vec4(2.,2.,2.,1.);`);
  const zc = (H.z0 + H.z1) / 2, L = H.z1 - H.z0; add(rbox(H.x * 2, H.h, L, .1), 0xe8d9b5, 0, H.h / 2, zc, { line: false }).add(new T.Mesh(rbox(H.x * 2, H.h, L, .1), hallInk)); add(rbox(H.x * 2 + .8, .3, L + .8, .08), 0x9a4a3a, 0, H.h + .1, zc); add(rbox(H.x * 2 - 3, .5, L - 3, .1), 0x8a4034, 0, H.h + .45, zc, { line: false });
  add(rbox(2.6, 3, .2, .06), 0x2b4d57, 0, 1.5, H.z1 + .04); add(rbox(1.1, 2.7, .24, .04), 0xffd9a0, -.6, 1.35, H.z1 + .06, { line: false }); add(rbox(4.2, .24, 2, .06), 0x9a4a3a, 0, 3.25, H.z1 + .9); for (const x of [-1.9, 1.9]) add(rod(.07, 3.2, .07, 8), white, x, 1.6, H.z1 + 1.7, { line: false });
  for (const x of [-6.2, -3.6, 3.6, 6.2]) { add(box(1.5, 1.7, .12), 0xffe9b0, x, 2.3, H.z1 + .03, { line: false }); add(box(1.7, 1.9, .1), white, x, 2.3, H.z1 + .01, { line: false }); } for (const s of [-1, 1]) for (const z of [-20, -16, -12]) { add(box(.12, 1.7, 1.5), 0xffe9b0, s * (H.x + .03), 2.3, z, { line: false }); add(box(.1, 1.9, 1.7), white, s * (H.x + .01), 2.3, z, { line: false }); }
  g.add(flatText('RELIEF CENTRE', 7.5, .8, '#f4f2ea', 0, 5.4, H.z1 + .07, 0)); add(box(1.2, .36, .1), 0xd8332a, 6.6, 5.4, H.z1 + .06, { line: false }); add(box(.36, 1.2, .1), 0xd8332a, 6.6, 5.4, H.z1 + .06, { line: false });
  // helipad
  const ringM = (r0, r1, k, y) => { const q = new T.Mesh(new T.RingGeometry(r0, r1, 48), toon(k)); q.rotation.x = -PI / 2; q.position.set(0, y, P); q.receiveShadow = true; q.userData.keep = true; g.add(q); }; ringM(0, 8.4, 0x4a5560, .03); ringM(7.5, 8, 0xffd21f, .05); const h = textPlane('H', 7, 7, '#ffffff'); h.rotation.set(-PI / 2, 0, PI); h.position.set(0, .07, P); g.add(h);
  // the camp round it
  for (const [x, z, k] of [[-10.5, -3, 0xf4f2ea], [-10.5, 3.5, 0x4a8fc7]]) { const t = new T.CylinderGeometry(.05, 2.7, 2.3, 4, 1); t.rotateY(PI / 4); add(t, k, x, 1.15, z, { size: [1, 1, 1.25] }); add(box(.9, 1.5, .06), dark, x + 1.9, .75, z, { rot: [0, PI / 2, 0], line: false }); }
  g.add(S.set(S.car('pickup', 0xd8563a), 11, 0, 3, PI / 2 + .2), S.set(S.item.lamp(6), -13, 0, 12, PI / 2), S.set(S.item.lamp(6), 13, 0, 12, -PI / 2), S.set(S.item.lamp(6), -13, 0, -6, PI / 2));
  // the ambulance (js/fire/medart.js), its back to the pad and its doors open, the stretcher behind it and a paramedic on either side, all three looking at the pad: 12 m and more from its middle, and 6 m to the side of the way from the pad to the hall's door
  const AM = { x: 9.4, z: -3.2 }, far = Math.hypot(AM.x, P - AM.z), ax = -AM.x / far, az = (P - AM.z) / far, by = (out, side) => [AM.x + ax * out - az * side, 0, AM.z + az * out + ax * side], toPad = ([x, , z]) => Math.atan2(x, z - P); g.add(S.set(FireArt.waiting(), AM.x, 0, AM.z, Math.atan2(-az, ax)));
  for (const [look, pose, side] of [['para', 'wave', -.95], ['para2', 'stand', .95]]) { const at = by(FireArt.BED + .45, side); g.add(S.person(look, pose, { at, yaw: toPad(at), seed: side })); }
  for (const [x, z] of [[7.5, -7.5], [8.4, -7.3], [7.9, -7.4]]) add(rbox(.8, .6, .8, .05), 0xc99350, x, z === -7.4 ? .9 : .3, z); for (const [x, z] of [[-6.5, -7.6], [-5.6, -7.6], [-4.7, -7.6]]) add(rod(.3, .9, .3, 12), 0x2a86c8, x, .45, z);
  add(rod(.05, 7, .05, 8), white, -12.5, 3.5, 20, { line: false }); const sock = add(new T.ConeGeometry(.42, 1.9, 10, 1, true), toon(0xff6a1f, { side: T.DoubleSide }), -11.6, 6.8, 20, { rot: [0, 0, PI / 2], line: false }); sock.userData.keep = true;
  for (const [look, pose, x, z, yaw] of [['civ7', 'cross', -3, -7.4, .3], ['civ3', 'hips', -4.2, -6.6, -.5], ['police', 'point', 9.6, 12.5, -2.2], ['civ9', 'phone', -8.6, -.6, 1.2], ['civ11', 'stand', -8.8, 5.8, 1.9], ['civ5', 'sit', -7.2, -7.6, 0]]) g.add(S.person(look, pose, { at: [x, 0, z], yaw, seed: x * 3 + z }));
  for (let i = 0; i < 9; i++) { const a = i * 2.3, x = Math.cos(a) * (hw + 2.5 + rnd(i) * 4), z = Math.sin(a) * (hf + 2 + rnd(i + 4) * 4), k = (Math.pow(Math.pow(Math.abs(x) / hw, 4.55) + Math.pow(Math.abs(z) / hf, 4.55), .22) - 1) * Math.min(hw, hf); g.add(S.set(S.tree('gum', .75 + rnd(i + 2) * .35, LEAF[i % 4]), x, (k < 0 ? 0 : k < 1.5 ? -.27 * k : -.4 - (k - 1.5) * .64) - .15, z, a)); } /* each on the slope where it stands */
  S.bake(g); for (const m of g.children) if (m.material === hallInk) m.castShadow = m.receiveShadow = false; // as every other ink line: the bake knows only the one material as a line
  const lamps = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * PI / 4, l = Art.glow(i % 2 ? '#9dffb0' : '#ffe08a', 1.2); l.position.set(Math.cos(a) * 8.2, .3, P + Math.sin(a) * 8.2); g.add(l); return l; }); for (const [x, z] of [[-13, 12], [13, 12], [-13, -6], [0, H.z1 + 1]]) { const l = Art.glow('#fff3c0', 3.2); l.position.set(x * .96, x ? 6 : 3, z); g.add(l); lamps.push(l); }
  const blue = [-1, 1].map(s => { const l = Art.glow(s > 0 ? '#ff4a3a' : '#4a8cff', 2.4), [x, , z] = by(-3.9, s * .55); l.position.set(x, 2.62, z); g.add(l); return l; });
  return { g, lamps, update(t) { blue.forEach((l, i) => { l.material.opacity = Math.max(0, Math.sin(t * 6.3 + i * 3.14) + 1) * .6; }); sock.rotation.y = Math.sin(t * 1.3) * .25; } };
}

// ---------- The valley ----------
// The town lies on the floor of a mountain valley, with the river running down it. Everything from here on is drawn only: the physics knows the valley floor as open water.
// One mesh carries the ground, its fields and hedges, the roads, the railway's banks and cuttings and every building outside the town; trees are one shape drawn many times.
const clamp = Rescue.clamp, DECK = 4.9, RZ = 126, h2 = (i, j) => rnd(i * 12.9898 + j * 78.233 + 1.7);
const NET = Rescue.valleyNet /* the valley's ground: ONE source, in town.js, that the sim stands people on and this file draws */, axis = NET.axis, halfW = NET.halfW, out = NET.out; // how far up the valley side a place is; below 0 is the flooded floor. The river bends out of sight at each end
const rawH = NET.rawH;
// Flat-faced shapes gathered into one mesh, each face with its own colour
function Shapes() {
  const p = [], c = [], k = new T.Color();
  const tri = (a, b, d, hex) => { k.setHex(hex); for (const q of [a, b, d]) { p.push(q[0], q[1], q[2]); c.push(k.r, k.g, k.b); } };
  const quad = (a, b, d, e, hex) => { tri(a, b, d, hex); tri(a, d, e, hex); }; // corners in turn, anticlockwise seen from the front
  const at = (x, y, z, yaw) => { const cs = Math.cos(yaw), sn = Math.sin(yaw); return (lx, ly, lz) => [x + lx * cs + lz * sn, y + ly, z - lx * sn + lz * cs]; };
  // a box standing on y, with no underside
  const box = (x, y, z, w, h, d, yaw, hex, top = hex) => { const P = at(x, y, z, yaw), a = w / 2, b = d / 2; quad(P(-a, h, -b), P(-a, h, b), P(a, h, b), P(a, h, -b), top);
    quad(P(-a, 0, b), P(a, 0, b), P(a, h, b), P(-a, h, b), hex); quad(P(a, 0, -b), P(-a, 0, -b), P(-a, h, -b), P(a, h, -b), hex); quad(P(a, 0, b), P(a, 0, -b), P(a, h, -b), P(a, h, b), hex); quad(P(-a, 0, -b), P(-a, 0, b), P(-a, h, b), P(-a, h, -b), hex); };
  // a pitched roof with its ridge along the shape's own Z, and the two gable ends in the colour of the wall
  const gable = (x, y, z, w, d, rise, yaw, hex, wall, o = .5) => { const P = at(x, y, z, yaw), a = w / 2, b = d / 2 + o, e = a + o, lo = -o * rise / a;
    quad(P(-e, lo, -b), P(-e, lo, b), P(0, rise, b), P(0, rise, -b), hex); quad(P(e, lo, b), P(e, lo, -b), P(0, rise, -b), P(0, rise, b), hex); tri(P(-a, 0, b - o), P(a, 0, b - o), P(0, rise, b - o), wall); tri(P(a, 0, -b + o), P(-a, 0, -b + o), P(0, rise, -b + o), wall); };
  const cyl = (x, y, z, r, h, n, hex, top = hex, r1 = r) => { for (let i = 0; i < n; i++) { const a0 = i / n * PI * 2, a1 = (i + 1) / n * PI * 2, A = [x + Math.cos(a0) * r, y, z - Math.sin(a0) * r], B = [x + Math.cos(a1) * r, y, z - Math.sin(a1) * r], C = [x + Math.cos(a1) * r1, y + h, z - Math.sin(a1) * r1], D = [x + Math.cos(a0) * r1, y + h, z - Math.sin(a0) * r1]; quad(A, B, C, D, hex); if (r1 > .01) tri([x, y + h, z], D, C, top); } };
  const geo = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  return { tri, quad, box, gable, cyl, at, geo, count: () => p.length / 9 };
}
// Several shapes as one, each in its own colour, for something drawn many times
function fused(parts) { const p = [], n = [], c = [], k = new T.Color(); for (const [geo, hex, y = 0, sy = 1] of parts) { const q = geo.index ? geo.toNonIndexed() : geo; q.computeVertexNormals(); const P = q.attributes.position, N = q.attributes.normal; k.setHex(hex); const same = (a, b) => Math.abs(P.getX(a) - P.getX(b)) + Math.abs(P.getY(a) - P.getY(b)) + Math.abs(P.getZ(a) - P.getZ(b)) < 1e-6; for (let i = 0; i < P.count; i++) { if (i % 3 === 0 && (same(i, i + 1) || same(i + 1, i + 2) || same(i, i + 2))) { i += 2; continue; } /* the tip of a cone comes with slivers that have no width */ p.push(P.getX(i), P.getY(i) * sy + y, P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); c.push(k.r, k.g, k.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
// Low dry hills all the way round, one behind another: pale grass with scrub in the folds. They are seen through the weather: the worse the day, the less of it, and its feet are always lost in the mist that lies in the valley.
function range(r, H, seed, n, gap) {
  const p = [], c = [], k = new T.Color(), F = new T.Color(0xa69a66), F2 = new T.Color(0xb8a972), R1 = new T.Color(0x6f7a54), rows = [0, .3, .64, 1], v = [];
  for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, j = i % n, pk = f => .5 + .5 * Math.sin(a * 2 * f + seed * f), w = .62 * pk(2.5) + .34 * pk(5.5) + .2 * pk(12.5); let h = H * (.5 + .5 * w) * (1 + .05 * (rnd(j + seed * 9) - .5));
    if (gap) for (const m of [PI / 2, PI * 1.5]) { const u = (a - m) / .2; h *= 1 - gap * Math.exp(-u * u); } // the valley goes on between them, upstream and down
    v.push(rows.map((t, q) => { const spur = q === 1 || q === 2 ? (j % 2 ? 1 : -1) * h * .1 * (q === 1 ? 1 : .7) : 0, rr = r + t * h * .55 + spur, y = t ? t * h * (1 + (q < 3 ? .1 * (rnd(j * 3 + q + seed) - .5) : 0)) : -30; return [Math.cos(a) * rr, y, Math.sin(a) * rr, a]; })); }
  const tint = q => { const y = q[1], a = q[3]; k.copy(F).lerp(F2, .5 + .5 * Math.sin(a * 11 + y * .04)); return k.lerp(R1, .75 * clamp(Math.sin(a * 31 + seed * 5 + y * .09) + Math.sin(a * 17 - y * .05) - .35, 0, 1)); };
  const put = q => { p.push(q[0], q[1], q[2]); tint(q); c.push(k.r, k.g, k.b); };
  for (let i = 0; i < n; i++) for (let q = 0; q < 3; q++) { const A = v[i][q], B = v[i + 1][q], C = v[i + 1][q + 1], D = v[i][q + 1]; for (const s of (i + q) % 2 ? [A, C, B, A, D, C] : [A, D, B, B, D, C]) put(s); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
const airy = m => { m.onBeforeCompile = sh => { Art.wetPatch(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'float airD=fogDensity*vFogDepth*mix(.74,.34,smoothstep(2.,75.,vSeaW.y));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-airD*airD));'); }; return m; }; // the mist lies thickest on the water and thins out up the slopes, so a near hill is never dimmer than the mountain behind it
const hazeM = () => new T.ShaderMaterial({ fog: true, side: T.DoubleSide, extensions: { derivatives: true }, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), nt: Art.dark }, vertexShader: `attribute vec3 color;varying vec3 wp;varying vec3 vc;void main(){vc=color;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: `uniform vec3 fogColor;uniform float fogDensity,nt;varying vec3 wp;varying vec3 vc;void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(n.y<0.)n=-n;float l=dot(n,normalize(vec3(-.5,.75,.42)));l=l>.5?1.:l>.2?.84:.68;
vec3 c=mix(vc*l,vec3(.006,.009,.016)+vc*.02,nt);float e=fogDensity*length(wp-cameraPosition)*.17,f=1.-exp(-e*e);f=max(f,1.-smoothstep(-25.,95.,wp.y)*(.9-.2*nt));gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,clamp(f,0.,1.));}` });
function * valleySteps() {
  const g = new T.Group(), B = Shapes(), xs = NET.xs, zs = NET.zs, shoreE = axis(RZ) + halfW(RZ), shoreW = axis(RZ) - halfW(RZ); yield;
  // where the railway goes into the hill at each end: far enough up the valley side for a tunnel mouth
  const pE = NET.pE, pW = NET.pW, onLine = NET.onLine; yield;
  yield;
  // the ground is a net of flat pieces; the two lines either side of the track are levelled to carry it, as a bank across the valley floor and a cutting into its sides
  const H = NET.H; yield;
  yield;
  const gh = NET.height; yield;
  const FIELD = [0xc0b27a, 0xb6a86a, 0xa8a664, 0xd0be80, 0xa08a5c, 0xb2ad70, 0xc8b874, 0x9ca262], woody = (x, z) => .5 + .5 * Math.sin(x * .013 + 1) * Math.sin(z * .011 + 2) + (out(x, z) - 95) / 150 > .62; yield;
  // what each piece of ground is: -1 the railway, 0 the muddy edge, 1 woodland, 2 and up a field. Fields are two pieces long, running up the slope, and laid like bricks
  const kind = (i, j) => { if (i < 0 || j < 0 || i >= xs.length - 1 || j >= zs.length - 1) return 1; const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2, s = out(x, z); if (zs[j] === RZ - 7 && Math.abs(x) > 76 && (x < pE && x > pW)) return -1; if (s < 6) return 0; if (s > 200 || woody(x, z)) return 1; return 2 + Math.floor(h2(Math.floor((i + (j & 1)) / 2) + (j & 1) * 71, j) * 9973); }; yield;
  const trees = [], fence = [], keepOff = [], near = (x, z) => Math.hypot(x, z) < 380; yield;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) { const x0 = xs[i], x1 = xs[i + 1], z0 = zs[j], z1 = zs[j + 1], a = H[i][j], b = H[i + 1][j], c = H[i][j + 1], d = H[i + 1][j + 1]; yield; if (Math.max(a, b, c, d) < -4.5) continue; yield;
    const k = kind(i, j), x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = h2(i + 40, j + 9), col = k < 0 ? 0x8c8a84 : k === 0 ? 0x857a4e : k === 1 ? (r > .5 ? 0x9a9a62 : 0x909358) : FIELD[k % 8]; yield;
    const side = (zs[j] === RZ + 7 || zs[j + 1] === RZ - 7) && Math.abs(x) > 76 && x < pE && x > pW; yield; B.tri([x0, a, z0], [x0, c, z1], [x1, b, z0], side ? 0x9a9460 : col); yield; B.tri([x1, b, z0], [x0, c, z1], [x1, d, z1], side ? 0x9a9460 : col); yield;
    if (k === 1 && x1 - x0 > 20 && z1 - z0 > 20) { const nr = Math.hypot(x, z) < 330, n = nr ? 7 : 9; yield; for (let q = 0; q < n; q++) { const tx = x0 + (.1 + .8 * h2(i * 7 + q, j)) * 28, tz = z0 + (.1 + .8 * h2(i, j * 7 + q + 3)) * 28; yield; trees.push([tx, gh(tx, tz), tz, (nr ? .9 : 1.25) + .7 * h2(q, i + j), nr ? h2(i + q, j + 5) > .3 : 2]); yield; } yield; }
    else if (k > 1 && near(x, z) && r > .8) { trees.push([x + 6, gh(x + 6, z - 5), z - 5, 1.2 + r, false]); yield; yield; }
    // wire fences where one field meets the next, and a line of trees along a few of them
    if (k > 1 && near(x, z) && x1 - x0 > 20) for (const [k2, ax, az, bx, bz] of [[kind(i + 1, j), x1, z0, x1, z1], [kind(i, j + 1), x0, z1, x1, z1]]) { if (k2 === k || k2 < 2 && k2 !== 0) continue; yield; const ya = gh(ax, az), yb = gh(bx, bz); yield;
      if (Math.min(ya, yb) < -1) continue; yield; let was = null; for (let q = 0; q <= 5; q++) { const u = q / 5, x = ax + (bx - ax) * u, z = az + (bz - az) * u, y = gh(x, z), t = .11; B.quad([x - t, y - .2, z], [x + t, y - .2, z], [x + t, y + 1.3, z], [x - t, y + 1.3, z], 0x7a6a54); B.quad([x, y - .2, z - t], [x, y - .2, z + t], [x, y + 1.3, z + t], [x, y + 1.3, z - t], 0x6c5d4a); if (was) for (const h of [.45, .8, 1.15]) fence.push(was[0], was[1] + h, was[2], x, y + h, z); was = [x, y, z]; } yield; // four-strand country fence: posts and wire
      if (h2(i + 3, j + 17) > .7) for (let q = 1; q < 4; q++) { const u = q / 4, tx = ax + (bx - ax) * u, tz = az + (bz - az) * u; yield; trees.push([tx, gh(tx, tz), tz, 1 + .5 * h2(q, i * 3 + j), false]); yield; } yield; } yield; } yield;
  // a road: laid on the ground a little way at a time, with poles and wires along one side of it
  const poles = [], lights = [], ribbon = (pts, w, hex, lift = .3, wires = 0) => { let last = null, run = 0; for (let s = 0; s < pts.length - 1; s++) keepOff.push([...pts[s], ...pts[s + 1], w / 2 + 2.6]); for (let s = 0; s < pts.length - 1; s++) { const [ax, az] = pts[s], [bx, bz] = pts[s + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 7)), px = -(bz - az) / L * w / 2, pz = (bx - ax) / L * w / 2;
      for (let q = 0; q <= n; q++) { const x = ax + (bx - ax) * q / n, z = az + (bz - az) * q / n, l = [x - px, gh(x - px, z - pz) + lift, z - pz], r = [x + px, gh(x + px, z + pz) + lift, z + pz]; if (last && q) B.quad(last[0], l, r, last[1], hex); last = [l, r];
        if (wires && (run += q ? L / n : 0) >= 32) { run = 0; const ox = x + px * wires / (w / 2), oz = z + pz * wires / (w / 2), y = gh(ox, oz); if (y > -1.5) poles.push([ox, y, oz, Math.atan2(bx - ax, bz - az)]); } } } }; yield;
  const EAST = [[212, -12], [236, -15], [262, -30], [300, -22], [345, -48], [400, -40], [448, -62]], WEST = [[-182, 20], [-215, 24], [-250, 10], [-290, 30], [-340, 22], [-400, 45], [-448, 40]]; yield;
  ribbon(EAST, 6, 0x4f555c, .3, 5.5); yield; ribbon(WEST, 6, 0x4f555c, .3, -5.5); yield; ribbon([[262, -30], [258, 20], [250, 70], [247, RZ + 12]], 5, 0x565c62, .3, 4.5); yield; ribbon([[-215, 24], [-224, -40], [-232, -110], [-228, -190], [-236, -270]], 5, 0x565c62, .3, -4.5); yield; ribbon([[300, -22], [312, 40], [304, 110], [296, 180], [300, 260]], 4.4, 0x6a665c, .3); yield;
  for (const [x, y, z, yaw] of poles) { B.box(x, y, z, .28, 7.4, .28, yaw, 0x5a4630); yield; B.box(x, y + 6.5, z, 2.4, .16, .16, yaw, 0x5a4630); yield; } yield;
  // houses: a few along the roads that climb out of the valley, and farms with a barn, a silo and a tractor in the yard
  const TILES = [0xaab4b8, 0x8a3c32, 0xa4684a, 0x788a7c]; yield;
  // a clothes hoist in the yard: a post, four arms, the lines round them and the washing; and a rain tank by the wall
  const hoist = (x, z, i) => { const y = gh(x, z), R = 1.75, h = y + 2.1, at = a => [x + Math.cos(a) * R, h + .25, z + Math.sin(a) * R]; B.box(x, y - .2, z, .1, 2.3, .1, 0, 0xb9c0c4); for (let q = 0; q < 4; q++) { const a = at(q * PI / 2 + i), b = at((q + 1) * PI / 2 + i), m = f => [0, 1, 2].map(n => a[n] + (b[n] - a[n]) * f); fence.push(x, h, z, ...a, ...a, ...b, ...[x, h, z].map((v, n) => v + (a[n] - v) * .6), ...[x, h, z].map((v, n) => v + (b[n] - v) * .6)); if ((q + i) % 4 === 3) continue; const l = m(.12), r = m(q % 2 ? .5 : .85), dn = q % 2 ? .7 : 1.15; B.quad([l[0], l[1] - dn, l[2]], [r[0], r[1] - dn, r[2]], r, l, [0xf4f2ea, 0x4a8fc7, 0xe6d9a8, 0xd8563a][(q + i) % 4]); } };
  yield;
  const home = (x, z, yaw, i, w = 8, d = 6.5) => { keepOff.push([x, z, x, z, 7.5]); const y = Math.min(gh(x - 3, z - 3), gh(x + 3, z + 3), gh(x, z)) - .2, P = B.at(x, y, z, yaw), wall = WALLS[i % 6], tk = P(w / 2 - 1.3, 0, -d / 2 - 1.5), yd = P(-w * .2, 0, -d / 2 - 6); B.cyl(tk[0], tk[1] - .4, tk[2], 1.2, 2.9, 10, 0xa3adb0, 0x8d979b); if (i % 3 !== 2) hoist(yd[0], yd[2], i); B.box(x, y, z, w, 5.6, d, yaw, wall); B.gable(x, y + 5.6, z, d, w, 2.6, yaw + PI / 2, TILES[i % 4], wall); const ch = P(w * .28, 5.6, 0); B.box(ch[0], ch[1], ch[2], .9, 3.4, .9, yaw, 0x8a4a3a);
    for (const u of [-.27, .27]) for (const v of [1.3, 3.7]) for (const f of [1, -1]) { const e = f * (d / 2 + .04), t = f * .55; B.quad(P(u * w - t, v, e), P(u * w + t, v, e), P(u * w + t, v + 1.2, e), P(u * w - t, v + 1.2, e), 0x3f5566); const r = f * (w / 2 + .04); B.quad(P(r, v, u * d + t), P(r, v, u * d - t), P(r, v + 1.2, u * d - t), P(r, v + 1.2, u * d + t), 0x3f5566); } const dr = [P(-.5, 0, d / 2 + .04), P(.5, 0, d / 2 + .04), P(.5, 2.1, d / 2 + .04), P(-.5, 2.1, d / 2 + .04)]; B.quad(dr[0], dr[1], dr[2], dr[3], 0x6b4a2e); const l = P(w * .27, 4.3, d / 2 + .3); if (i % 3 !== 1) lights.push([l[0], l[1], l[2], 1]); }; yield;
  const tractor = (x, z, yaw, hex) => { const y = gh(x, z), P = B.at(x, y, z, yaw), q = (lx, ly, lz, w, h, d, k) => { const o = P(lx, ly, lz); B.box(o[0], o[1], o[2], w, h, d, yaw, k); }; q(0, .7, .5, 1.1, .9, 2.2, hex); q(0, 1.2, -.7, 1.3, 1.5, 1.3, 0x2f3b45); q(0, 2.7, -.7, 1.4, .12, 1.4, hex); for (const s of [-1, 1]) { q(s * .85, 0, -.8, .4, 1.6, 1.6, 0x23262c); q(s * .7, 0, 1.2, .3, .9, .9, 0x23262c); } q(0, .5, -3.4, 1.9, .9, 3.2, 0x7a6a4a); }; yield;
  const farm = (x, z, yaw, i) => { const P = (lx, lz) => { const cs = Math.cos(yaw), sn = Math.sin(yaw); return [x + lx * cs + lz * sn, z - lx * sn + lz * cs]; }, y = (a, b) => Math.min(gh(a - 4, b), gh(a + 4, b), gh(a, b - 4), gh(a, b + 4)) - .3; home(...P(-12, 4), yaw, i + 2, 9.5, 7);
    const [bx, bz] = P(8, -6), by = y(bx, bz); keepOff.push([...P(8, -12), ...P(8, 1), 8.5], [...P(17, 5), ...P(17, 5), 5], [...P(-8, -14), ...P(4, -14), 5.5]); B.box(bx, by, bz, 10, 6, 17, yaw, i % 2 ? 0x9c6a50 : 0xa3adb0); B.gable(bx, by + 6, bz, 10, 17, 3.6, yaw, 0x5a6068, i % 2 ? 0x9c6a50 : 0xa3adb0, .7); const o = B.at(bx, by, bz, yaw), dA = o(-2, 0, 8.56), dB = o(2, 0, 8.56), dC = o(2, 4.2, 8.56), dD = o(-2, 4.2, 8.56); B.quad(dA, dB, dC, dD, 0xe8e2d0);
    const [sx, sz] = P(17, 5), sy = y(sx, sz); B.cyl(sx, sy, sz, 2.3, 10.5, 8, 0xb9c0c4, 0xb9c0c4); B.cyl(sx, sy + 10.5, sz, 2.4, 1.6, 8, 0x8a9aa8, 0x8a9aa8, .2); const [hx, hz] = P(-2, -14), hy = y(hx, hz); B.box(hx, hy, hz, 12, 3.6, 6, yaw, 0x7b858b, 0x59636e); tractor(...P(1, 6), yaw + .6 + i, i % 2 ? 0x2f7a3a : 0xc8402a);
    for (const [lx, lz] of [[-18, -6], [-16, 12], [20, -14], [14, 16]]) { const [tx, tz] = P(lx, lz); trees.push([tx, gh(tx, tz), tz, 1.3 + .4 * h2(lx, i), false]); } const [lx, lz] = P(-4, -2); lights.push([lx, gh(lx, lz) + 5.5, lz, 1.4]); }; yield;
  NET.FARMS.forEach(([x, z, yaw], i) => { farm(x, z, yaw, i); ribbon([[x, z], x > 0 ? [x - 24, z + 14] : [x + 24, z - 12]], 3, 0x7a705c, .25); }); yield;
  NET.HOMES.forEach(([x, z, yaw], i) => home(x, z, yaw, i)); yield;
  // the railway: rails and sleepers on the bank each side of the bridge, a tunnel mouth where it meets the hill, and a station on the town's side of the valley with a train held at it
  for (const [x0, x1] of [[77, pE + 3], [pW - 3, -77]]) { const y = DECK - .5, L = x1 - x0, xm = (x0 + x1) / 2; yield; for (const s of [-1, 1]) { B.box(xm, y + .1, RZ + s * .72, L, .14, .1, 0, 0x39414e); yield; yield; } for (let x = x0 + 1; x < x1; x += 1.9) { B.quad([x - .13, y + .08, RZ - 1.25], [x - .13, y + .08, RZ + 1.25], [x + .13, y + .08, RZ + 1.25], [x + .13, y + .08, RZ - 1.25], 0x6b4a2e); yield; yield; } } yield;
  for (const [x, s] of [[pE, 1], [pW, -1]]) { B.box(x - s * .2, DECK - .5, RZ, 1.4, 8.4, 11, 0, 0x8c8a84, 0x9a968c); yield; B.box(x - s * .95, DECK - .5, RZ, .5, 6.2, 6.4, 0, 0x0c0f12); yield; B.box(x - s * .9, DECK + 5.7, RZ, .9, .7, 8, 0, 0xb0aca2); yield; } yield;
  { const y = DECK - .5, x = 248, z = RZ + 5; yield; B.box(x, y, z, 44, 1, 3.2, 0, 0x9a968c, 0xb0aca2); yield; B.box(x, y - 7, z + 5.2, 16, 7 + 1, 7.4, 0, 0x8c8a84); yield; B.box(x, y + 1, z + 5.2, 15, 4.4, 6.4, 0, 0xd9c7a0); yield; B.gable(x, y + 5.4, z + 5.2, 6.4, 15, 2.4, PI / 2, 0x7a3f36, 0xd9c7a0, .8); yield; for (const u of [-5.6, -3.4, 3.4, 5.6, 0]) { const a = u ? .7 : .9, lo = y + (u ? 2.1 : 1), hi = y + (u ? 3.7 : 3.5), c = u ? 0x3f5566 : 0x6b4a2e, n0 = z + 1.96, s0 = z + 8.44; yield; B.quad([x + u + a, lo, n0], [x + u - a, lo, n0], [x + u - a, hi, n0], [x + u + a, hi, n0], c); yield; B.quad([x + u - a, lo, s0], [x + u + a, lo, s0], [x + u + a, hi, s0], [x + u - a, hi, s0], c); yield; } yield; B.box(x, y + 4.2, z + .9, 13, .18, 3, 0, 0x4e6a5a); yield; for (const u of [-5.5, 0, 5.5]) { B.box(x + u, y + 1, z - .3, .2, 3.2, .2, 0, 0x4e6a5a); yield; yield; }
    for (const u of [-18, 18]) { B.box(x + u, y + 1, z + 1, .16, 4.6, .16, 0, 0x39414e); yield; lights.push([x + u, y + 5.6, z + 1, 1.2]); yield; } yield; lights.push([x, y + 4, z + 1, 1.6]); yield; g.add(flatText('RIVERTON', 6, .8, '#f4f2ea', x, y + 4.7, z - .65, PI)); yield;
    B.box(x, y + 4.25, z - .6, 6.4, .9, .06, 0, 0x2b4d57); yield;
    // the train: an engine and two coaches, stopped where the line is still dry
    let tx = 226; yield; for (const [L, hex, roof] of [[13, 0xc8402a, 0x39414e], [17, 0x2f5f8a, 0xcfd6da], [17, 0x2f5f8a, 0xcfd6da]]) { const cx = tx + L / 2; yield; B.box(cx, y + .75, RZ, L, 2.9, 2.8, 0, hex, roof); yield; B.box(cx, y + .2, RZ, L - 2, .6, 2.2, 0, 0x23262c); yield; for (const s of [-1, 1]) { const zz = RZ + s * 1.41; yield; s > 0 ? B.quad([cx - L / 2 + 1, y + 2.1, zz], [cx + L / 2 - 1, y + 2.1, zz], [cx + L / 2 - 1, y + 3.1, zz], [cx - L / 2 + 1, y + 3.1, zz], 0x1b2633) : B.quad([cx + L / 2 - 1, y + 2.1, zz], [cx - L / 2 + 1, y + 2.1, zz], [cx - L / 2 + 1, y + 3.1, zz], [cx + L / 2 - 1, y + 3.1, zz], 0x1b2633); yield; } yield; tx += L + .8; yield; } yield; lights.push([225.6, y + 2.2, RZ, 1.5]); yield; } yield;
  // cars and a tractor left where the road goes under
  for (const [k, x, z, yaw, col] of [['sedan', 233, -14.2, 1.7, 0xd8563a], ['pickup', 241, -17.5, 1.5, 0x4a8fc7], ['hatch', 226.5, -12.6, 1.9, 0xf2e6c8], ['suv', -207, 21.5, -1.6, 0x5a9a6a], ['van', -198, 22.6, -1.4, 0xf2e6c8]]) { g.add(S.set(S.car(k, col, { solid: 1 }), x, gh(x, z) + .3, z, yaw)); yield; yield; } tractor(249, -23.5, 1.2, 0x2f7a3a); yield; tractor(-221, 27, -1.3, 0xc8402a); yield;
  S.bake(g); yield;
  const land = new T.Mesh(B.geo(), airy(new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: T.DoubleSide }))); yield; land.frustumCulled = false; yield; g.add(land); yield;
  // every tree outside the town is one of three gums, drawn as many times as there are trees: a spreading one, a tall one, and a plainer one for the bush high up
  const tm = airy(new T.MeshToonMaterial({ vertexColors: true, gradientMap: steps })), M = new T.Matrix4(), q = new T.Quaternion(), UPY = V(0, 1, 0), k = new T.Color(), TINT = [0xffffff, 0xe4ead2, 0xf6eed2, 0xd6e2cc, 0xfff8e0], blob = (r, x, z, n = 0) => new T.IcosahedronGeometry(r, n).translate(x, 0, z), stem = h => new T.CylinderGeometry(.13, .26, h, 4, 1, true); yield; /* the leaves and the bark have their own colours; each tree's tint only shifts them */
  const farG = fused([[stem(3), BARK, 1.5], [blob(2, 0, 0), 0x77865a, 3.9, .72]]), tallG = fused([[stem(5.4), BARK, 2.7], [blob(1.55, .7, .2), 0x849262, 5.3, .55], [blob(1.35, -.8, -.3), 0x7a895a, 4.5, .55], [blob(1.05, 0, .3), 0x8e9c6a, 6.3, .6]]), roundG = fused([[stem(3.2), BARK, 1.6], [blob(1.8, .5, .2), 0x849262, 3.7, .55], [blob(1.5, -.9, -.4), 0x78875a, 3.2, .55], [blob(1.2, .1, -.5), 0x8e9c6a, 4.6, .6]]); yield;
  const free = (x, z) => !(Math.abs(z - RZ) < 16 && x > pW - 4 && x < pE + 4) && !(Math.abs(x - 248) < 14 && Math.abs(z - 136) < 14) && !keepOff.some(([ax, az, bx, bz, r]) => { const dx = bx - ax, dz = bz - az, u = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - ax - u * dx, z - az - u * dz) < r; }); yield;
  for (const [pine, G] of [[true, tallG], [false, roundG], [2, farG]]) for (let sec = 0; sec < 8; sec++) { /* in eight slices round the town, so the ones behind you are not drawn */ const l = trees.filter(t => t[4] === pine && t[1] > -1.5 && Math.floor((Math.atan2(t[2], t[0]) / PI + 1) * 4) % 8 === sec && free(t[0], t[2])); yield; if (!l.length) continue; yield; const im = new T.InstancedMesh(G, tm, l.length); yield; l.forEach(([x, y, z, s], i) => { q.setFromAxisAngle(UPY, x * 1.7 + z); im.setMatrixAt(i, M.compose(V(x, y - .2, z), q, V(s, s * (.9 + .3 * h2(i, 3)), s))); im.setColorAt(i, k.setHex(TINT[i % 5])); }); yield; im.computeBoundingSphere(); yield; im.userData.dry = true; yield; g.add(im); yield; } yield;
  // wires from pole to pole, and the fences'
  { const p = fence; yield; for (let i = 0; i < poles.length - 1; i++) { const a = poles[i], b = poles[i + 1]; yield; if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 44) continue; yield; for (const s of [-1, 1]) { p.push(a[0] + Math.cos(a[3]) * s, a[1] + 6.7, a[2] - Math.sin(a[3]) * s, b[0] + Math.cos(b[3]) * s, b[1] + 6.7, b[2] - Math.sin(b[3]) * s); yield; yield; } } yield; const lg = new T.BufferGeometry(); yield; lg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); yield; const ln = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x20242c })); yield; ln.frustumCulled = false; yield; g.add(ln); yield; } yield;
  // three lines of hills, each further and higher than the last
  const hm = hazeM(); yield; for (const [r, hh, seed, n, gap] of [[545, 112, 1.3, 96, .6], [770, 150, 4.1, 112, .45], [1010, 185, 7.7, 128, .2]]) { const m = new T.Mesh(range(r, hh, seed, n, gap), hm); yield; m.frustumCulled = false; yield; m.renderOrder = -5; yield; m.userData.dry = true; yield; g.add(m); yield; } yield;
  for (let i = 0; i < 44; i++) { const a = i * 2.39996 + .4, r = 300 + 135 * h2(i, 5), x = Math.cos(a) * r, z = Math.sin(a) * r, y = gh(x, z); yield; if (y > 6) { lights.push([x, y + 3, z, .9]); yield; yield; } } yield; // cottages up in the trees
  // lit windows and lamps, by night only: seen from a long way off, so they are points of light and nothing else
  { const p = [], sz = []; yield; for (const [x, y, z, s] of lights) { p.push(x, y, z); yield; sz.push(s); yield; } yield; const lg = new T.BufferGeometry(); yield; lg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); yield; lg.setAttribute('sz', new T.Float32BufferAttribute(sz, 1)); yield;
    const pm = new T.ShaderMaterial({ fog: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), nt: Art.dark }, vertexShader: `attribute float sz;uniform float fogDensity,nt;varying float a;void main(){vec4 m=viewMatrix*vec4(position,1.);float d=-m.z,e=fogDensity*d*.42;a=nt*(.35+.65*exp(-e*e));gl_PointSize=nt>.5?clamp(sz*2600./d,5.,44.):0.;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.82,.5)*a*(smoothstep(1.,.0,r)*.4+smoothstep(.42,.1,r)*1.2),1.);}` }); yield; const pts = new T.Points(lg, pm); yield; pts.frustumCulled = false; yield; g.add(pts); yield; } yield;
  return g;
}
function valley(...a) { const g = valleySteps(...a); let r; do r = g.next(); while (!r.done); return r.value; }

// What stands in the streets, and the country beyond the town
function * townSteps(tw) {
  const g = new T.Group(), add = adder(g), bed = tw.bed; yield;
  Art.lite(() => {
    for (const [kind, x, z, yaw, col] of tw.stuck) g.add(S.set(S.car(kind === 'taxi' ? 'sedan' : kind, kind === 'taxi' ? 0xf2e6c8 : col), x, bed + (kind === 'van' ? .12 : 0), z, yaw, kind === 'van' ? 1.12 : 1));
    for (const [x, z, sig] of tw.lamps) { const a = x > 0 && x < 20 || x < -20 ? -PI / 2 : PI / 2; g.add(S.set(S.item.lamp(5.6), x, bed, z, a)); if (sig) { const s = x > 0 ? -1 : 1; add(rod(.09, 4.1, .11, 8), steel, x + s * .5, bed + 2.05, z); add(rod(.075, 3.6, .075, 8), steel, x + s * 2.2, bed + 3.77, z, { rot: [0, 0, PI / 2] }); for (const u of [2.4, 3.6]) { add(rbox(.34, .95, .3, .06), 0x20242c, x + s * u, bed + 3.2, z); [0xff4a3a, 0xffb020, 0x35d07a].forEach((k, i) => add(rod(.09, .04, .09, 10), new T.Color(k).multiplyScalar(.45).getHex(), x + s * u, bed + 3.5 - i * .3, z - .16, { rot: [PI / 2, 0, 0], line: false })); } } }
    // a price sign at the garage, road signs and hedge tops that the water has not covered yet
    add(rod(.12, 7, .12, 8), steel, 12.5, bed + 3.5, -72); add(rbox(2.2, 2.6, .3, .08), 0xd8332a, 12.5, bed + 6.2, -72); g.add(flatText('FUEL', 1.8, .5, '#ffffff', 12.5, bed + 6.9, -71.83, 0)); for (const y of [6.3, 5.7]) add(box(1.6, .36, .04), 0x20242c, 12.5, bed + y, -71.84, { line: false });
    for (const [x, z, k] of [[8.4, -90, 0x3f7fe0], [-8.6, 44, 0xd8332a], [8.4, 60, 0x3f7fe0], [42, -14, 0xd8332a], [-46, 8, 0x3f7fe0]]) g.add(S.set(S.item.sign(k), x, bed + .5, z, x > 0 ? -PI / 2 : PI / 2, 1.1));
    [[-26, -38.5, 0, 12], [-27, 40, 10, 0], [-44, -62, 0, 10], [60, 4, 0, 12], [12, 40, 9, 0], [-58, 14, 0, 16], [40, 70, 0, 14]].forEach(([x, z, w, l], i) => { const L = w + l, c = IRON[(i * 2 + 1) % 7], n = Math.round(L / .5); add(box(w || .05, 2.3, l || .05), c, x, bed + 1.15, z); for (let q = 0; q < n; q++) { const u = ((q + .5) / n - .5) * L; add(box(.09, 2.28, .09), new T.Color(c).multiplyScalar(.8).getHex(), x + (w ? u : 0), bed + 1.14, z + (l ? u : 0), { line: false }); } }); /* tin fences, their tops still out of the water */
    for (const [x, z, a] of [[-27, -62, .4], [56, -4, 1.1], [-46, 44, .2]]) { const h = bed + 2.75, R = 1.8, p = q => [x + Math.cos(a + q * PI / 2) * R, h + .2, z + Math.sin(a + q * PI / 2) * R]; add(rod(.05, 2.9, .06, 8), 0xb9c0c4, x, bed + 1.4, z, { line: false }); for (let q = 0; q < 4; q++) { const A = p(q), B = p(q + 1), bar = (c, e, r, k) => { const P0 = V(...c), D = V(...e).sub(P0), n = D.length(), m = add(rod(r, n, r, 5), k, 0, 0, 0, { line: false }); m.position.copy(P0).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), D.divideScalar(n)); }; bar([x, h, z], A, .03, 0xb9c0c4); bar(A, B, .012, 0xe6e6e0); if (q < 3) { const m = add(box(q === 1 ? .7 : 1.5, q === 1 ? .55 : .8, .03), [0xf4f2ea, 0x4a8fc7, 0xe6d9a8][q], (A[0] + B[0]) / 2, h + .2 - (q === 1 ? .28 : .4), (A[2] + B[2]) / 2, { line: false }); m.rotation.y = -Math.atan2(B[2] - A[2], B[0] - A[0]); } } } /* clothes hoists, the washing still out */
    for (const z of [34, 86]) { for (const s of [-1, 1]) add(rod(.09, 11, .09, 6), white, -104 + s * 2.8, bed + 5.5, z, { line: false }); add(rod(.08, 5.6, .08, 6), white, -104, bed + 3, z, { rot: [0, 0, PI / 2], line: false }); } /* the sports ground beside the school */ for (const [x, z] of [[-90, 36], [-118, 36], [-90, 84], [-118, 84]]) { add(rod(.14, 15, .2, 6), steel, x, bed + 7.5, z, { line: false }); add(box(2.2, 1.1, .3), 0x20242c, x, bed + 15.2, z, { rot: [.25, x > -100 ? -PI / 2 : PI / 2, 0], line: false }); } add(rbox(7, 3.2, 4, .08), 0xd9c7a0, -121, bed + 2.4, 60); add(rbox(7.6, .3, 4.8, .06), 0x7a3f36, -121, bed + 4.1, 60, { line: false });
    for (const [x, z] of [[-12, -84], [12, -40], [-42, 14], [41, 48], [58, -40], [-59, 52], [72, -4], [-60, -40], [10, 108]]) g.add(S.set(S.tree('gum', 1.35, LEAF[Math.abs(x) % 4]), x, bed, z, x));
  }); yield;
  S.bake(g); yield;
  g.add(yield* valleySteps()); yield;
  // the live wire: from the transformer down into the water, and what it does to the surface when it arcs
  const L = tw.live; if (!L) return { g, update() {} };
  const N = 12, wire = new T.InstancedMesh(new T.CylinderGeometry(.03, .03, 1, 5), toon(0x15181c), N), hot = Art.glow('#bfe6ff', 2.6), pot = Art.glow('#9fd4ff', 2.2), arcs = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xcdeeff, transparent: true, fog: false, depthWrite: false })), spots = [0, 1, 2, 3, 4].map(() => Art.glow('#a9d8ff', 1)); arcs.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(30 * 6), 3)); arcs.frustumCulled = wire.frustumCulled = false; g.add(wire, hot, pot, arcs, ...spots);
  const A = new T.Vector3(), B = new T.Vector3(), P = new T.Vector3(), M = new T.Matrix4(), Q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), Y = new T.Vector3(0, 1, 0), at = (u, o) => { const a = L.d; o.set(a.pos.x + .6 + (L.e.x - a.pos.x - .6) * u, a.pos.y - .7 + (L.e.y - .5 - a.pos.y + .7) * u - Math.sin(u * PI) * 1.1 * (1 - u * .4), a.pos.z + (L.e.z - a.pos.z) * u); return o; }; let was = 0;
  return { g, live: true, update(t, sim) {
    for (let i = 0; i < N; i++) { at(i / N, A); at((i + 1) / N, B); P.copy(B).sub(A); const n = P.length(); Q.setFromUnitVectors(Y, P.divideScalar(n)); M.compose(P.copy(A).add(B).multiplyScalar(.5), Q, one.set(1, n * 1.04, 1)); wire.setMatrixAt(i, M); } wire.instanceMatrix.needsUpdate = true;
    const k = L.k, f = k * (.55 + .45 * Math.random()); hot.position.set(L.e.x, L.e.y + .15, L.e.z); pot.position.set(L.d.pos.x + .62, L.d.pos.y - .3, L.d.pos.z + .12); hot.visible = pot.visible = k > .02; hot.material.opacity = f; pot.material.opacity = f * .8; hot.scale.setScalar(2.2 + f * 2.4); pot.scale.setScalar(1.6 + f * 1.6); for (const s of spots) { s.visible = k > .12; s.material.opacity = f * .55; } arcs.visible = k > .12; arcs.material.opacity = Math.min(1, k * 1.5);
    if (k > .12 && (t - was > .045 || t < was)) { was = t; const p = arcs.geometry.attributes.position; const up = (x, z) => sim ? sim.sea.at(x, z, sim.t, {}).h + .16 : L.e.y + .1; let n = 0; for (let b = 0; b < 5; b++) { let x = L.e.x, z = L.e.z, a = Math.random() * 6.28; for (let j = 0; j < 6; j++) { a += (Math.random() - .5) * 1.5; const s = .25 + Math.random() * .55, X = x + Math.cos(a) * s, Z = z + Math.sin(a) * s; p.setXYZ(n++, x, up(x, z), z); p.setXYZ(n++, X, up(X, Z), Z); x = X; z = Z; if (j === 3) { spots[b].position.set(x, up(x, z) + .05, z); spots[b].scale.setScalar(.7 + Math.random() * .9); } } } p.needsUpdate = true; }
  } };
}
function town(...a) { const g = townSteps(...a); let r; do r = g.next(); while (!r.done); return r.value; }
// A car or a tree trunk that the water is carrying
const junk0 = Art.junk, KINDS = ['sedan', 'hatch', 'suv'], PAINT = [0xd8563a, 0x4a8fc7, 0xf2e6c8, 0x5a9a6a];
function junk(kind, i = 0) {
  if (kind === 'car') { const g = new T.Group(), c = S.car(KINDS[i % 3], PAINT[i % 4]); c.position.y = -.85; c.rotation.z = .12; g.add(c); return S.bake(g); }
  if (kind === 'plank') return Art.lite(() => { const g = new T.Group(); for (let k = 0; k < 3; k++) g.add(mesh(box(.24, .1, 2.6 + rnd(i + k) * 1.8), [0xb98a55, 0x9a6a3c, 0xe8d9b5][(i + k) % 3], { at: [(k - 1) * .27, rnd(i * 3 + k) * .1, rnd(i + k * 5) * .8 - .4], rot: [0, (rnd(i + k * 7) - .5) * .5, 0], line: k === 0 })); return S.bake(g); }); // floorboards and rafters, still nailed to each other
  if (kind === 'slab') return Art.lite(() => { const g = new T.Group(), roof = i % 2; g.add(mesh(box(2.4, .16, 1.9), roof ? 0x7a3f36 : 0xd9c7a8)); if (roof) for (const z of [-.6, 0, .6]) g.add(mesh(box(2.42, .06, .1), 0x5a2e28, { at: [0, .1, z], line: false })); else { g.add(mesh(box(.7, .04, .8), 0x3a5566, { at: [-.5, .1, 0], line: false }), mesh(box(.86, .03, .96), 0xf4f0e6, { at: [-.5, .085, 0], line: false })); } g.add(mesh(box(.12, .14, 2.3), 0x9a6a3c, { at: [1.0, -.14, .1], line: false }), mesh(box(.12, .14, 2.1), 0x9a6a3c, { at: [-.9, -.14, -.1], line: false })); return S.bake(g); }); // a piece of roof or of wall with its window
  if (kind === 'log') return Art.lite(() => { const g = new T.Group(); g.add(mesh(rod(.26, 4.6, .34, 9), wood, { rot: [PI / 2, 0, 0] })); for (const z of [-2.3, 2.3]) g.add(mesh(rod(.3, .03, .3, 9), 0xc9a27a, { at: [0, 0, z * 1.001], rot: [PI / 2, 0, 0], line: false })); for (const [z, a] of [[-1, .9], [.8, -1.2], [1.6, 2.4]]) { const m = mesh(rod(.05, .9, .09, 6), wood, { at: [Math.sin(a) * .5, Math.cos(a) * .5, z], line: false }); m.rotation.z = -a; g.add(m); } return S.bake(g); });
  return junk0(kind);
}
Object.assign(Art, { roof, hill, town, townSteps, junk });
})();
