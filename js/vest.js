// The crew's survival vest (owner's pick C2, 1 Jan): padded red vest, belt and leg loops, on the rescue swimmers, the pilot and the winch crewman. After a real one: the TRITON of Lifesaving Systems.
// Nothing here is a box: every strap and pad is laid on the body's own surface, each corner of it put at its height above that surface, so it follows the chest, the shoulders and the thighs.
// The chest ring is not here: it is where it always was (js/storm/art.js). Drawing only: nothing here may be read by a sim. Shapes are worked out once for each size of body and shared.
(function () {
'use strict';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI, RED = 0xe0312b, DARK = 0x9c1c1a, INK = 0x20242c, PAD = 0x343c47, PALE = 0xdfe6ea, STEEL = 0xaab4bd, GOLD = 0xffd21f;
// ---- the surfaces, as distances, on a body of size 1: the trunk is two rounded boxes (see Figure), a thigh is a cylinder ----
// Each gives the height of (x, y, z) above it and leaves the way straight up from it in N.
const N = [0, 0, 0], rb = (x, y, z, cy, w, h, d, r) => { const a = Math.abs(x) - w / 2 + r, b = Math.abs(y - cy) - h / 2 + r, c = Math.abs(z) - d / 2 + r, m = Math.max(a, b, c); let A = Math.max(a, 0), B = Math.max(b, 0), C = Math.max(c, 0), l = Math.sqrt(A * A + B * B + C * C); const v = l + Math.min(m, 0) - r;
  if (!l) { A = a === m ? 1 : 0; B = !A && b === m ? 1 : 0; C = !A && !B ? 1 : 0; l = 1; } N[0] = x < 0 ? -A / l : A / l; N[1] = y < cy ? -B / l : B / l; N[2] = z < 0 ? -C / l : C / l; return v; };
const TRUNK = (x, y, z) => { const a = rb(x, y, z, .37, .42, .36, .27, .12), [i, j, k] = N, b = rb(x, y, z, .07, .35, .3, .25, .11), h = Math.max(.05 - Math.abs(a - b), 0) / .05, t = a < b ? 1 - h / 2 : h / 2; /* the two run into each other over 5 cm */
  const X = i * t + N[0] * (1 - t), Y = j * t + N[1] * (1 - t), Z = k * t + N[2] * (1 - t), l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; N[0] = X / l; N[1] = Y / l; N[2] = Z / l; return Math.min(a, b) - h * h * .0125; };
const thigh = r => (x, y, z) => { const l = Math.sqrt(x * x + z * z) || 1; N[0] = x / l; N[1] = 0; N[2] = z / l; return l - r; };
const grad = (f, p) => { f(p.x, p.y, p.z); return V(N[0], N[1], N[2]); };
const lay = (f, p, off, n = 4) => { let { x, y, z } = p; for (let i = 0; i < n; i++) { const k = off - f(x, y, z); x += N[0] * k; y += N[1] * k; z += N[2] * k; } return V(x, y, z); }; // p moved to `off` above the surface
function solid(pos, idx) { // faces outward: the volume they close is positive
  const o = pos.reduce((a, p) => a.add(p), V()).divideScalar(pos.length), a = V(), b = V(), c = V(); let s = 0; for (let i = 0; i < idx.length; i += 3) s += a.subVectors(pos[idx[i]], o).dot(b.subVectors(pos[idx[i + 1]], o).cross(c.subVectors(pos[idx[i + 2]], o)));
  if (s < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos.flatMap(p => [p.x, p.y, p.z]), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// What lays pieces on surface f: each is [shape, colour, outlined]
function layer(f) { const out = [], add = (g, c, line) => out.push([g, c, !!line]);
  // a strap along pts: w wide, t thick, `off` above the body. sq: 4 flat webbing, 2 a pillow. K: corners round it, step: metres between its rings
  const strap = (pts, w, t, col, { closed = false, off = 0, sq = 4, K = 10, step = .035, line } = {}) => {
    const c = new T.CatmullRomCurve3(pts.map(p => lay(f, V(...p), off)), closed, 'centripetal'), q = c.getSpacedPoints(Math.max(closed ? 12 : 3, Math.ceil(c.getLength() / step))).map(p => lay(f, p, off)); if (closed) q.pop();
    const N = q.length, pos = [], idx = [], e = 2 / sq, sg = x => Math.sign(x) * Math.abs(x) ** e;
    q.forEach((p, i) => { const a = q[closed ? (i - 1 + N) % N : Math.max(0, i - 1)], b = q[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], s = V().crossVectors(b.clone().sub(a), grad(f, p)).normalize(), k = closed || i && i < N - 1 ? 1 : .35;
      for (let j = 0; j < K; j++) { const th = (j + .5) / K * 2 * PI; pos.push(lay(f, p.clone().addScaledVector(s, w / 2 * (.5 + .5 * k) * sg(Math.cos(th))), off - .002 + t / 2 * k * (1 + sg(Math.sin(th))), 3)); } });
    for (let i = 0; i < (closed ? N : N - 1); i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, c = (i + 1) % N * K + j, d = (i + 1) % N * K + (j + 1) % K; idx.push(a, c, b, b, c, d); }
    if (!closed) for (let j = 1; j < K - 1; j++) { const z = (N - 1) * K; idx.push(0, j, j + 1, z, z + j + 1, z + j); } add(solid(pos, idx), col, line); };
  // a pad round c: w by h with soft corners, swelling to b in the middle; walked out over the surface from its centre, so it wraps. trim: the colour of the roll round its edge
  const pad = (c, w, h, b, col, { off = 0, sq = 4, soft = 3, K = 20, M = 4, trim, tw = .012, line } = {}) => { const c0 = lay(f, V(...c), off), n0 = grad(f, c0), up = V(0, 1, 0).addScaledVector(n0, -n0.y).normalize(), rt = V().crossVectors(up, n0), pos = [lay(f, c0, off + b)], idx = [], rim = [];
    for (let j = 0; j < K; j++) { const th = (j + .5) / K * 2 * PI, x = Math.cos(th), y = Math.sin(th), l = 1 / ((Math.abs(x) / (w / 2)) ** sq + (Math.abs(y) / (h / 2)) ** sq) ** (1 / sq), d = rt.clone().multiplyScalar(x).addScaledVector(up, y); let p = c0.clone(), was = 0;
      for (let m = 1; m <= M; m++) { const r = Math.sin(PI / 2 * m / M), st = (r - was) * l, n = Math.max(1, Math.ceil(st / .03)); was = r; for (let u = 0; u < n; u++) { p = lay(f, p.addScaledVector(d, st / n), off, 3); const g = grad(f, p); d.addScaledVector(g, -d.dot(g)).normalize(); } pos.push(lay(f, p, off - .002 + (b + .002) * Math.sqrt(Math.max(0, 1 - r ** soft)), 3)); } rim.push(p.toArray()); }
    const z = pos.length; pos.push(lay(f, c0, off - .02)); for (let j = 0; j < K; j++) { const a = 1 + j * M, n = 1 + (j + 1) % K * M; idx.push(0, a, n, z, n + M - 1, a + M - 1); for (let m = 0; m < M - 1; m++) idx.push(a + m, a + m + 1, n + m, n + m, a + m + 1, n + m + 1); }
    add(solid(pos, idx), col, line); if (trim) strap(rim, tw, .01, trim, { closed: true, off, sq: 2, K: 5, step: .03 }); };
  // a buckle: a round wire frame with soft corners and its bar
  const buckle = (c, w, h, off, r = .005) => { const c0 = lay(f, V(...c), off), n = grad(f, c0), up = V(0, 1, 0).addScaledVector(n, -n.y).normalize(), rt = V().crossVectors(up, n), at = (x, y) => lay(f, c0.clone().addScaledVector(rt, x).addScaledVector(up, y), off + r * .8), pts = [];
    for (let j = 0; j < 12; j++) { const t = (j + .5) / 12 * 2 * PI, x = Math.cos(t), y = Math.sin(t), l = 1 / ((Math.abs(x) / (w / 2)) ** 4 + (Math.abs(y) / (h / 2)) ** 4) ** .25; pts.push(at(l * x, l * y)); }
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 20, r, 5, true), STEEL); add(new T.TubeGeometry(new T.CatmullRomCurve3([at(0, -h / 2), at(0, 0), at(0, h / 2)]), 3, r * .9, 5), PALE); };
  return { strap, pad, buckle, out }; }
// ---- the vest itself (units of a size 1 body: x right, y up, z back) ----
function vest() { const { strap, pad, out } = layer(TRUNK), two = fn => { fn(-1); fn(1); }, b = .018, top = b - .002;
  two(s => { strap([[s * .12, .44, -.15], [s * .125, .54, -.08], [s * .125, .57, .02], [s * .12, .46, .15]], .1, .02, RED, { sq: 2.6, line: 1 }); pad([s * .135, .36, -.15], .225, .305, b, RED, { sq: 4.2, soft: 7, line: 1, trim: INK, K: 28, M: 5 }); }); // over the shoulders, and the two front panels
  pad([0, .37, .15], .345, .31, b, RED, { sq: 4.2, soft: 7, line: 1, trim: INK, K: 28, M: 5 }); strap([[0, .5, -.15], [0, .37, -.15], [0, .23, -.15]], .026, .006, INK, { K: 6, step: .06 }); // the back, and the zip
  two(s => { pad([s * .125, .29, -.15], .1, .105, .01, RED, { off: top, sq: 3.4, soft: 6, trim: DARK, tw: .007 }); pad([s * .125, .322, -.15], .098, .04, .004, RED, { off: top + .008, sq: 3.4, trim: DARK, tw: .006, K: 16, M: 2 }); pad([s * .125, .296, -.15], .026, .034, .004, GOLD, { off: top + .008, sq: 3.5, K: 12, M: 2 }); pad([s * .13, .385, -.15], .13, .03, .004, PALE, { off: top, sq: 5, M: 2 }); }); // pockets, their flaps and tabs, and the reflective band
  pad([0, .4, .15], .2, .045, .004, PALE, { off: top, sq: 5, M: 2 }); pad([0, .29, .15], .2, .03, .004, PALE, { off: top, sq: 5, M: 2 }); strap([[-.05, .475, .15], [-.03, .497, .15], [.03, .497, .15], [.05, .475, .15]], .018, .012, INK, { off: top + .003, sq: 2.2, K: 6, step: .025 }); // reflective bands and the grab handle behind
  strap([[.125, .475, -.14], [.13, .41, -.15]], .02, .014, 0xffb09a, { off: top + .002, sq: 2, K: 6 }); pad([.125, .478, -.14], .032, .028, .014, 0xcfeffa, { off: top + .002, sq: 2, K: 10, M: 3 }); // a light stick
  pad([0, .42, -.15], .088, .08, .009, INK, { off: .002, sq: 2.6, K: 16, M: 3 }); // behind the chest ring
  strap(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * PI; return [.24 * Math.cos(a), .195 + .005 * Math.sin(a), .17 * Math.sin(a)]; }), .062, .012, INK, { closed: true, sq: 2.4 }); pad([0, .195, -.15], .078, .05, .012, STEEL, { off: .01, sq: 3.2, K: 16, M: 3 }); pad([0, .195, -.15], .039, .025, .007, INK, { off: .018, sq: 3, K: 12, M: 2 }); // belt and clasp
  pad([0, .11, .15], .27, .13, .04, INK, { sq: 3, trim: INK, tw: .014, K: 24, M: 5 }); // the pack on the back of the belt
  return out; }
// A leg loop, in the frame of the thigh: y up it towards the hip, z to the back; side: -1 the left leg, 1 the right, so that the buckle is on the outside
function loop(r, side) { const { strap, buckle, out } = layer(thigh(r)), at = a => [(r + .01) * Math.sin(a) * side, -.115 + .022 * Math.sin(a), -(r + .01) * Math.cos(a)], ring = Array.from({ length: 12 }, (_, i) => at(i / 12 * 2 * PI));
  strap(ring, .08, .015, PAD, { closed: true, sq: 2.4, line: 1 }); strap(ring, .032, .004, INK, { closed: true, off: .0125, K: 6 }); strap([at(-.15), [.02 * side, -.07, -r - .01], [.045 * side, -.02, -r - .01]], .034, .006, INK, { off: .008, K: 6 }); buckle(at(.5), .05, .046, .0125, .0045); return out; }
// Worked out once at size 1, pieces of one colour joined; then a copy for each size of body
const join = l => { const by = new Map(); for (const [g, c, line] of l) { const k = c + (line ? 'l' : ''); by.has(k) ? by.get(k)[0].push(g) : by.set(k, [[g], c, line]); }
  return [...by.values()].map(([gs, c, line]) => { const g = new T.BufferGeometry(), idx = []; let n = 0; for (const q of gs) { for (const i of q.index.array) idx.push(i + n); n += q.attributes.position.count; } for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * w); let o = 0; for (const q of gs) { a.set(q.attributes[k].array, o); o += q.attributes[k].array.length; } g.setAttribute(k, new T.BufferAttribute(a, w)); } g.setIndex(idx); return [g, c, line]; }); };
const made = new Map(), get = (k, f) => { let m = made.get(k); if (!m) made.set(k, m = f()); return m; }, once = (k, S, f) => get(k + ' ' + S, () => get(k, () => join(f())).map(([g, c, l]) => [g.clone().scale(S, S, S), c, l]));
// Puts it on: the pieces go under p, drawn with the game's own paint and outline (Art.mesh)
const dress = (p, l) => { for (const [g, c, line] of l) p.add(globalThis.Art.mesh(g, c, { line })); return p; };
// THE SHOULDER LIGHT (owner, 3 Jan: "a light on their life jacket on top of the shoulder so the helicopter can see where they are"). White, 60 flashes a minute, on top of the left shoulder strap and a little behind the arm: an arm held up passes in front of it, and the ring buoy rides on the other side.
// LSA code 2.2.3: white, seen over the whole upper half, 50 to 70 flashes a minute, switched by hand. Here: on in the dark once they are out of the cabin, and in the water by day. Its two colours are colours the vest has, so it is no extra piece to draw
const LAMP = { at: [-.15, .574, .055], rate: 1 };
function lamp() { const g = [], rod = (r, h, y, c) => { const q = new T.CylinderGeometry(r, r * 1.08, h, 12); q.translate(LAMP.at[0], LAMP.at[1] + y, LAMP.at[2]); g.push([q, c, false]); }, dome = new T.SphereGeometry(.0155, 12, 6, 0, 2 * PI, 0, PI / 2); rod(.021, .02, .004, INK); rod(.0155, .014, .02, 0xcfeffa); dome.translate(LAMP.at[0], LAMP.at[1] + .027, LAMP.at[2]); g.push([dome, 0xcfeffa, false]); return g; }
// The flashes of everybody's lamp: one set of points, one draw. How much of each one a camera gets is worked out for that camera: behind its wearer's helmet or chest, or behind a wave, it is not seen. Under water it is a faint patch on the surface above
function lamps(scene, N = 8) {
  const L = Array.from({ length: N }, () => new T.Vector4()), Z = new Float32Array(N), own = [], last = new WeakMap(), g = new T.BufferGeometry(), A = V(), B = V(), C = V(), D = V(), W = {}, vp = new T.Vector4(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('i', new T.BufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1));
  const u = { L: { value: L }, Z: { value: Z }, H: { value: 1 } }, m = new T.Points(g, new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
    vertexShader: `uniform vec4 L[${N}];uniform float Z[${N}];uniform float H;attribute float i;varying float a;void main(){vec4 l=L[int(i+.5)];a=l.w;vec4 p=viewMatrix*vec4(l.xyz,1.);float d=max(.05,-p.z);p.xyz*=1.-min(max(.12,min(.7,d*.06))/d,.5);gl_Position=a>.01?projectionMatrix*p:vec4(2.,2.,2.,1.);gl_PointSize=Z[int(i+.5)]*projectionMatrix[1][1]*H*.5/d;}`,
    fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=smoothstep(.2,.1,r)+.6*exp(-r*r*18.)+.1*pow(1.-r,2.);gl_FragColor=vec4(.94,.98,1.,min(1.,k)*a);}' })); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; scene.add(m);
  const miss = (o, p, c, r) => { D.subVectors(p, o); const l2 = D.lengthSq() || 1, k = Math.max(0, Math.min(1, C.subVectors(c, o).dot(D) / l2)), d = C.addScaledVector(D, -k).length(); return Math.max(0, Math.min(1, (d - r * .8) / (r * .25))); };
  m.onBeforeRender = (R, _, cam) => { R.getCurrentViewport(vp); u.H.value = vp.w; cam.getWorldPosition(A);
    for (let i = 0; i < N; i++) { const o = own[i]; L[i].w = 0; if (!o) continue; const { d, at, a, sea, t, deep } = o, k = d.S, n = A.distanceTo(at); let s = a * (.3 + .7 * Math.max(0, Math.min(1, (n - 4) / 26))); /* close to it is a small light, not a flash in the eyes */
      if (!deep) { s *= .3 + .7 * miss(at, A, B.set(d.p.hd.x, d.p.hd.y + .02, d.p.hd.z), .3 * k); /* under the helmet's edge what is left is the light it throws on the vest and the rain */ if (s) s *= miss(at, A, B.copy(d.f.c).addScaledVector(d.f.up, -.02), .2 * k); }
      if (s && sea && n > 3) for (let q = 1; q <= 9 && s; q++) { const e = Math.min(1, q * q * .9 / n); if (e * n < 1 && deep) continue; B.lerpVectors(at, A, e); if (B.y < sea.at(B.x, B.z, t, W).h - .05) s = 0; }
      L[i].set(at.x, at.y, at.z, s); Z[i] = (.34 + n * .036) * (deep ? 1.7 : 1); }
    m.material.uniformsNeedUpdate = true; };
  return { m, own, // night: dark outside. lit(d) says whether anybody is in a seat
    update(sim, night, off) { let any = false; own.length = 0; if (!off) for (const d of sim.swimmers) { const i = own.length; if (i >= N || d.state === 'lost' || sim.seated(d)) continue; const wet = !d.g && d.wet > .12; if (wet) last.set(d, sim.t); const ago = sim.t - (last.get(d) ?? -99); if (!night && !(ago >= 0 && ago < 1.5 && !d.g)) continue;
        const ph = (sim.t * LAMP.rate + d.n * .37) % 1, a = (ph < .1 ? 1 : Math.exp(-(ph - .1) * 15)) * (night ? 1 : .7); if (a < .02) continue; const f = d.f, k = d.S, at = V((d.p.sL.x + d.p.sR.x) / 2, (d.p.sL.y + d.p.sR.y) / 2, (d.p.sL.z + d.p.sR.z) / 2).addScaledVector(f.right, LAMP.at[0] * k).addScaledVector(f.up, (LAMP.at[1] + .035 - d.D.sh[1]) * k).addScaledVector(f.fwd, -LAMP.at[2] * k); let b = a, deep = 0;
        if (sim.sea && !d.g) { deep = sim.sea.at(at.x, at.z, sim.t, W).h - at.y; if (deep > .05) { b *= .5 * Math.exp(-deep * .9); at.y += deep + .06; } else deep = 0; } own.push({ d, at, a: b, sea: sim.sea, t: sim.t, deep }); any = true; } m.visible = any; } }; }
globalThis.Vest = { on: (torso, S, lit) => { dress(torso, once(lit ? 'vl' : 'v', S, lit ? () => [...vest(), ...lamp()] : vest)); return torso; }, LAMP, lamps, loop: (S, r, side) => { const g = dress(new T.Group(), once('l' + r + side, S, () => loop(r, side))); if (globalThis.Scenery) Scenery.bake(g); return g; } };
})();
