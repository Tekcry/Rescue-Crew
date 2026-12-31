// PICTURES ONLY - a concept for the owner, not game code. Body of function (f, T, look): swaps the swimmer's two round goggle rings for one wrap-round twin-lens frame
// drawn from the rescue swimmer twin-lens dive mask (see feedback/research/HELMET-GOGGLES-TORCH-CARD.md). Used by helmet-sheet.js CONCEPT=...
const h = f.eyes[0].parent, lamp = h.userData.lamp; if (!lamp) return; const S = lamp.y / .153, INK = 0x20242c, near = (a, b) => Math.abs(a - b) < .004 * S;
for (const m of [...h.children]) { const g = m.geometry, p = g && g.parameters, q = m.position; if (!p) continue;
  const rim = g.type === 'TorusGeometry' && near(p.radius, .1 * S), glass = m.material && m.material.transparent && near(q.z, -.24 * S), link = near(Math.abs(q.x), .218 * S) && near(q.z, -.206 * S);
  if (rim || glass || link) h.remove(m); }
const toon = c => new T.MeshToonMaterial({ color: c, gradientMap: Art.steps, side: T.DoubleSide }), R = .287, Y = .034, at = (a, y, r = R) => new T.Vector3(Math.sin(a) * r * S, y * S, (.012 - Math.cos(a) * r) * S);
// one lens opening: a rounded box in (angle round the face, height), wider at the top like the mask's lens
const loop = s => { const pts = [], c = .315, hw = .262, hh = .074, k = .045; for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2, cx = Math.cos(t), sy = Math.sin(t), e = .34, u = Math.sign(cx) * Math.pow(Math.abs(cx), e), v = Math.sign(sy) * Math.pow(Math.abs(sy), e); pts.push([s * (c + u * hw * (1 - .1 * (v < 0 ? -v : 0))), Y + v * hh]); } return pts; };
for (const s of [-1, 1]) { const L = loop(s), curve = new T.CatmullRomCurve3(L.map(([a, y]) => at(a, y)), true);
  h.add(new T.Mesh(new T.TubeGeometry(curve, 80, .0135 * S, 6, true), toon(INK))); // the frame round the lens
  const pos = [], idx = []; L.forEach(([a, y], i) => { pos.push(...at(a, y).toArray(), ...at(a, y, R - .062).toArray()); const j = (i + 1) % L.length; idx.push(i * 2, j * 2, i * 2 + 1, j * 2, j * 2 + 1, i * 2 + 1); }); const sk = new T.BufferGeometry(); sk.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sk.setIndex(idx); sk.computeVertexNormals();
  h.add(new T.Mesh(sk, toon(0x14171c))); // the soft skirt behind the frame, back to the face
  const gp = [], gi = [], N = 10; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) gp.push(...at(s * (.315 + (i / N * 2 - 1) * .262), Y + (j / N * 2 - 1) * .074, R - .004).toArray()); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j; gi.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); } const gl = new T.BufferGeometry(); gl.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gl.setIndex(gi); gl.computeVertexNormals();
  const gm = new T.Mesh(gl, new T.MeshToonMaterial({ color: 0x8fe3ff, transparent: true, opacity: .3, gradientMap: Art.steps, side: T.DoubleSide })); gm.castShadow = false; h.add(gm); // the glass, curved with the frame
  const tube = (a, b, r) => h.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(a, b), 1, r * S, 6, false), toon(INK)));
  tube(at(s * .577, Y), new T.Vector3(s * .2325 * S, .035 * S, -.166 * S), .012); // strap: from the swept-back side of the frame straight on to the shell
  const bk = new T.Mesh(new T.BoxGeometry(.022 * S, .05 * S, .03 * S), toon(0x3a4652)); bk.position.copy(at(s * .6, Y)); bk.rotation.y = -s * .6; h.add(bk); } // the strap buckle on the side of the frame
const br = new T.CatmullRomCurve3([-.06, -.03, 0, .03, .06].map(a => at(a, Y + .058))); h.add(new T.Mesh(new T.TubeGeometry(br, 8, .0135 * S, 6, false), toon(INK))); // the bridge over the nose
const b2 = new T.CatmullRomCurve3([-.06, 0, .06].map(a => at(a, Y + .012))); h.add(new T.Mesh(new T.TubeGeometry(b2, 6, .0135 * S, 6, false), toon(INK)));
