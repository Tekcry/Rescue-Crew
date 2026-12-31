// What is put in a hand for the pictures and the viewer, and today's hands rebuilt to the game's own numbers for comparison. Tools only: the game does not load this.
(function (root) {
const T = root.THREE, H = root.Hand, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI;
const COL = { bar: 0xffd21f, wire: 0xb8c0c8, rope: 0xc9a66b, hose: 0xd8563a, tool: 0x2a333d, hook: 0x9aa6af, flat: 0x6d7680, ledge: 0x6d7680, sleeve: 0x2f6a9a };
const rodX = (ry, rz, l, n = 14) => { const g = new T.CylinderGeometry(1, 1, l, n); g.rotateZ(PI / 2); g.scale(1, ry, rz); return g; };
// the held thing, from what Hand.grip() or hand.anchor() says about where it lies. sx: 1 for a right hand, -1 for a left
function held(a, sx = 1, skin = 0xe0a37c) {
  const g = new T.Group(); if (!a) return g; const t = a.type, at = V(...a.at);
  if (t === 'flat') { const m = H.piece(new T.BoxGeometry(.34, .4, .03), COL.flat); m.position.set(0, at.y + .02, at.z - .015); g.add(m); return g; }
  if (t === 'ledge') { const h = a.t || .4, m = H.piece(new T.BoxGeometry(.34, h, .3), COL.ledge); m.position.set(0, at.y - h / 2, at.z - .15); g.add(m); return g; }
  if (t === 'hook') { const b = V(...a.bend), l = .11 + Math.abs(b.x), s = H.piece(rodX(a.r, a.r, l), COL.hook); s.position.set(b.x - sx * l / 2, at.y, at.z); g.add(s);
    const c = H.piece(new T.TorusGeometry(a.R, a.r, 8, 20, 1.5 * PI), COL.hook); c.matrixAutoUpdate = false; c.matrix.makeBasis(V(0, 0, 1), V(sx, 0, 0), V(0, sx, 0)).setPosition(b); g.add(c);
    return g; }
  if (t === 'wrist') { const m = H.piece(rodX(a.ry, a.rz, .26), skin); m.position.set(at.x - sx * .06, at.y, at.z); g.add(m);
    const o = H.make({ kind: 'bare', side: sx > 0 ? 'L' : 'R', color: skin, lod: 'near' }); o.named('relaxed'); o.g.matrixAutoUpdate = false; o.g.matrix.makeBasis(V(0, 1, 0), V(sx, 0, 0), V(0, 0, -sx)).scale(V(o.k, o.k, o.k)).setPosition(at.x + sx * .07, at.y, at.z); g.add(o.g); return g; }
  const big = a.ry > .06, m = H.piece(rodX(a.ry, a.rz, t === 'tool' ? .3 : big ? .4 : .5), big ? COL.sleeve : COL[t] || COL.bar); m.position.copy(at); g.add(m);
  if (t === 'tool') { const hd = H.piece(new T.BoxGeometry(.05, .1, .045), 0x9aa6af); hd.position.set(at.x + sx * .17, at.y + .012, at.z); g.add(hd); }
  return g;
}
// Today's hand on everybody seen from outside: a ball, a small ball for a thumb and a cuff (Figure in js/storm/art.js). Turned to the new hand's way: the cuff down, the palm towards -z. The sim's hand point is the ball's middle
function ballHand(S, glove, cuff, sx = 1) { const g = new T.Group(), b = H.piece(new T.SphereGeometry(.092 * S, 16, 10), glove); b.scale.set(1, 1.08, .9); g.add(b);
  const t = H.piece(new T.SphereGeometry(.042 * S, 16, 10), glove, false); t.position.set(-sx * .068 * S, -.03 * S, -.055 * S); g.add(t); const c = H.piece(new T.CylinderGeometry(.083 * S, .083 * S, .06 * S, 12), cuff, false); c.position.set(0, -.105 * S, 0); g.add(c); return g; }
// Today's glove in the space missions (glove() in js/space/art.js): boxes, the fingers in two rows that bend together. curl 0 flat to 1 shut; the game shows .12 or .8
function spaceGlove(S, curl, glove, band, sx = 1) { const g = new T.Group(), k = S / 1.2, B = (w, h, d, r) => root.Art && root.Art.rbox ? root.Art.rbox(w * k, h * k, d * k, r * k, 1) : new T.BoxGeometry(w * k, h * k, d * k), A = (o, geo, at, rot) => { const m = H.piece(geo, glove); m.position.set(...at.map(v => v * k)); if (rot) m.rotation.set(...rot); o.add(m); };
  A(g, B(.13, .13, .07, .03), [0, .075, .012]); A(g, B(.04, .1, .045, .017), [-sx * .07, .075, -.03], [-.45 - curl * .35, 0, sx * (.55 - curl * .25)]); const one = [new T.Group(), new T.Group()];
  for (let f = 0; f < 4; f++) { const x = (f - 1.5) * .032, l = f === 0 || f === 3 ? .054 : .062; A(one[0], B(.029, l, .036, .012), [x, l / 2, 0]); A(one[1], B(.027, l, .033, .012), [x, l / 2, 0]); }
  one[0].position.set(0, .132 * k, .004 * k); one[1].position.set(0, .056 * k, 0); one[0].add(one[1]); g.add(one[0]); one[0].rotation.x = -.12 - curl * 1.35; one[1].rotation.x = -.15 - curl * 1.6;
  const c = H.piece(new T.CylinderGeometry(.072 * k, .066 * k, .05 * k, 12), band, false); c.position.set(0, -.005 * k, 0); g.add(c); return g; }
// a sleeve that ends at the wrist, behind a hand of this glove
function sleeve(kind, k, col) { const L = H.layout(kind), wide = kind === 'space', top = wide ? L.ring.y0 : (L.ovals[0] ? L.ovals[0][0] : -.06), w = wide ? .075 : L.ovals[0] ? L.ovals[0][2] / 2 + .006 : .045, g = new T.CylinderGeometry(w * k, w * 1.12 * k, .2 * k, 12); g.scale(1, 1, wide ? .5 : .78); const m = H.piece(g, col); m.position.set(0, (top - .1 + .012) * k, 0); return m; }
root.HandProps = { held, ballHand, spaceGlove, sleeve, COL };
})(typeof globalThis !== 'undefined' ? globalThis : this);
