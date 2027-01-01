// The power lines over the flooded town: what they are, how they are drawn, and what is seen when something touches one.
//
// sag(a, b, slack, t): where a cable tied at a and b is, t of the way along (0 at a, 1 at b). slack: how far its middle hangs under the straight line between its ends, in metres. Pure: numbers in, a point out. The sim collides with this curve and the picture is drawn from it
function sag(a, b, slack, t, out = {}) { out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t - 4 * slack * t * (1 - t); out.z = a.z + (b.z - a.z) * t; return out; }
// TIES: where the three cables are tied on a pole, in the pole deck's own metres [across, up]: on the insulators at the two ends of the arm, and on the one on top of the pole
// spans(decks): every cable of the town, [{ a, b, slack, from, wire }], from pole to pole. A town that keeps its own list (town.spans, same shape) is drawn from that instead
const TIES = [[-1, -.15], [0, .5], [1, -.15]], SLACK = .7;
function spans(decks) { const p = decks.filter(d => d.type === 'pole'), l = []; for (let i = 0; i < p.length - 1; i++) TIES.forEach(([x, y], wire) => { const at = d => ({ x: d.pos.x + x, y: d.pos.y + y, z: d.pos.z }); l.push({ a: at(p[i]), b: at(p[i + 1]), slack: SLACK, from: i, wire }); }); return l; }
// bent(pts, from, at, to): the winch wire caught over a cable: pts (three or more points, the joints it is drawn through) laid in two straight runs, from the winch to the point where it lies on the cable and from there to the hook, shared out by length. The bend is there twice, so that a curve drawn through the joints is straight up to it on both sides
function bent(pts, from, at, to) { const n = pts.length - 1, d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), A = d(from, at), B = d(at, to), k = Math.max(1, Math.min(n - 2, Math.round((n - 1) * A / (A + B || 1)))); for (let i = 0; i <= n; i++) { const [p, q, u] = i <= k ? [from, at, i / k] : [at, to, (i - k - 1) / (n - k - 1)]; pts[i].x = p.x + (q.x - p.x) * u; pts[i].y = p.y + (q.y - p.y) * u; pts[i].z = p.z + (q.z - p.z) * u; } return pts; }
globalThis.Lines = { sag, spans, bent, TIES, SLACK };

if (globalThis.Art) (function () {
const T = THREE, { V, toon } = Art, UP = V(0, 1, 0), R = .045, N = 14, BITS = 150;
// Never thinner on the screen than about two dots, however far off: a cable somebody can die on has to be there to be seen
// pale: the colour of its upper side, for a cable seen from above against dark water; from below it stays a dark line on the sky
const fat = (m, r, per, pale = null) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, g) => { was.call(m, s, g); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ vec3 fatP=(modelMatrix*instanceMatrix*vec4(0.,position.y,0.,1.)).xyz;transformed.xz*=clamp(distance(fatP,cameraPosition)*${per.toFixed(5)}/${r.toFixed(3)},1.,5.); }\n#endif`); if (pale) { s.vertexShader = 'varying float vTop;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvTop=normalize(mat3(instanceMatrix)*vec3(normal.x,0.,normal.z)).y;\n#endif'); s.fragmentShader = 'varying float vTop;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(${pale}),smoothstep(.35,.75,vTop));`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(${pale})*.24*smoothstep(.2,.7,vTop);`); } }; /* the last: wet cable catches what light there is, so it can be made out at night */ m.customProgramCacheKey = () => 'fat' + r + per + pale; return m; };
class LinesArt {
  constructor(tw) {
    const g = this.g = new T.Group(), list = this.list = tw.spans && tw.spans.length ? tw.spans : spans(tw.decks); this.now = 0; this.poles = tw.decks.filter(d => d.type === 'pole'); this.has = (s, w = this.poles[s.from]) => !!w && !w.gone && w.solid.some(b => b.wire && Math.abs((b.x0 + b.x1) / 2 - TIES[s.wire][0]) < .3); this.boxed = list.map(s => this.has(s)); this.off = list.map(() => null); this.sway = list.map(() => null); this.a = V(); this.b = V(); this.p = V(); this.q = V(); this.Q = new T.Quaternion(); this.M = new T.Matrix4(); this.s = V(1, 1, 1);
    const tube = new T.CylinderGeometry(R, R, 1, 6, 1); this.wire = new T.InstancedMesh(tube, fat(new T.MeshToonMaterial({ color: 0x14171b, gradientMap: Art.steps }), R, .0012, '.62,.68,.72'), list.length * N); this.wire.frustumCulled = false; this.wire.castShadow = true; g.add(this.wire);
    this.bits = new T.InstancedMesh(new T.CylinderGeometry(.018, .018, 1, 5, 1), fat(new T.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }), .018, .0011), BITS); this.bits.frustumCulled = false; this.bits.setColorAt(0, new T.Color(1, 1, 1)); g.add(this.bits); this.sparksL = []; this.bolts = [];
    this.hot = Art.glow('#bfe6ff', 8); g.add(this.hot); this.hot.visible = false;
    const Z = new T.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < BITS; i++) this.bits.setMatrixAt(i, Z); list.forEach((s, i) => this.lay(i));
  }
  // Where cable i is now, u of the way along, swinging or still
  at(i, u, o) { const s = this.list[i], w = this.sway[i]; sag(s.a, s.b, s.slack, u, o); if (!w) return o; const k = this.now - w.t, W = Math.sqrt(9.81 / (.8 * s.slack)), e = Math.exp(-k * .42), d = 4 * s.slack * u * (1 - u), th = w.k * e * Math.sin(W * k), y2 = w.k * .3 * s.slack * Math.exp(-k * 1.1) * Math.sin(2 * W * k) * Math.sin(2 * Math.PI * u), x = s.b.x - s.a.x, z = s.b.z - s.a.z, l = Math.hypot(x, z) || 1; o.x += -z / l * Math.sin(th) * d; o.z += x / l * Math.sin(th) * d; o.y += d * (1 - Math.cos(th)) + y2; return o; }
  put(m, j, a, b) { const n = this.q.copy(b).sub(a).length() || .001; this.Q.setFromUnitVectors(UP, this.q.divideScalar(n)); m.setMatrixAt(j, this.M.compose(this.p.copy(a).add(b).multiplyScalar(.5), this.Q, this.s.set(1, n, 1))); }
  lay(i) { const { a, b } = this; if (this.off[i]) return this.fall(i); this.at(i, 0, a); for (let j = 0; j < N; j++) { this.at(i, (j + 1) / N, b); this.put(this.wire, i * N + j, a, b); a.copy(b); } this.wire.instanceMatrix.needsUpdate = true; }
  // a cable that has parted: a clean break, each half swings down from its own pole and hangs into the water. The half still fed (the one tied at a) arcs for a moment where it goes in
  fall(i) { const s = this.list[i], o = this.off[i], { a, b } = this, k = Math.min(1, (this.now - o.t) / 1.1), ang = 1.2 * k * k * (1 + .12 * Math.sin(k * 9) * (1 - k)), x = s.b.x - s.a.x, y = s.b.y - s.a.y, z = s.b.z - s.a.z, L = Math.hypot(x, y, z), m = N / 2; for (const [e, g, len, n0] of [[s.a, 1, L * o.u, 0], [s.b, -1, L * (1 - o.u), m]]) { let c = 0, h = 0; a.copy(e); for (let j = 1; j <= m; j++) { const q = ang * (1.25 - .5 * j / m); c += Math.cos(q) * len / m; h += Math.sin(q) * len / m; b.set(e.x + g * x / L * c, e.y + g * y / L * c - h, e.z + g * z / L * c); this.put(this.wire, i * N + n0 + j - 1, a, b); if (g > 0 && !o.wet && k > .5 && o.sea && b.y < o.sea(b.x, b.z) && a.y > b.y) { const y = o.sea(b.x, b.z), q = (a.y - y) / (a.y - b.y); o.wet = V(a.x + (b.x - a.x) * q, y + .05, a.z + (b.z - a.z) * q); this.flash(o.wet, null, 1.1); this.sparks(o.wet, 30); } a.copy(b); } } this.wire.instanceMatrix.needsUpdate = true; }
  // the cable and the place on it nearest to a point
  near(p) { let best = { i: 0, u: .5, d: 1e9 }; this.list.forEach((s, i) => { if (this.off[i]) return; for (let j = 0; j <= 60; j++) { const u = j / 60, q = this.at(i, u, this.b), d = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z); if (d < best.d) best = { i, u, d }; } }); return best; }
  // ---- what a contact looks like. p: a point in the world ----
  // flash(p, to, secs): blue-white light at p, and bolts that jump from it, to the point or points in `to` (a body) as well as into the air
  flash(p, to = null, secs = .7) { this.hit0 = { p: V(p.x, p.y, p.z), to: (Array.isArray(to) ? to : to ? [to] : []).map(q => V(q.x, q.y, q.z)), t: this.now, secs, next: 0 }; }
  // sparks(p, n): molten metal thrown out, that falls and dies
  sparks(p, n = 60) { const r = () => Math.random() - .5; for (let i = 0; i < n; i++) this.sparksL.push({ p: V(p.x, p.y, p.z), v: V(r() * 11, Math.random() * 6 - 1, r() * 11), life: .5 + Math.random() * 1.1, age: 0 }); this.sparksL.splice(0, Math.max(0, this.sparksL.length - 100)); }
  // swing(p, dir, k): the cable nearest p swings, first towards dir; k 1 is a good knock, a body or the winch wire
  swing(p, dir = null, k = 1) { const { i } = this.near(p), s = this.list[i], side = dir ? -(s.b.z - s.a.z) * dir.x + (s.b.x - s.a.x) * dir.z : 1; this.sway[i] = { t: this.now, k: Math.min(1.2, .9 * k) * (side < 0 ? -1 : 1) }; return i; }
  // scorch(p): does nothing. A touch leaves no mark on a cable; kept so that a call to it is not an error
  scorch() {}
  // part(p): the cable nearest p breaks there. For one pulled until it snaps, never for a touch
  part(p) { const { i, u } = this.near(p); if (!this.off[i]) { this.sway[i] = null; this.off[i] = { t: this.now, u: Math.max(.1, Math.min(.9, u)), sea: this.sea }; this.sparks(p, 24); } return i; }
  // hit(p, { to, dir, k }): the flash, the sparks and the swing at once: the arc of a contact. The cable is as it was when it is over
  hit(p, { to = null, dir = null, k = 1 } = {}) { this.flash(p, to); this.sparks(p); this.swing(p, dir, k); }
  update(t, sim) {
    if (sim && this.sim !== sim) { this.sim = sim; this.sea = (x, z) => sim.sea.at(x, z, sim.t, {}).h; }
    const dt = Math.max(0, Math.min(.1, t - this.now)); if (t < this.now - .5) { this.sway.fill(null); this.sparksL.length = this.bolts.length = 0; this.hit0 = null; this.off.fill(null); this.list.forEach((s, i) => this.lay(i)); } this.now = t;
    // one the sim has cut: its box gone from the pole (js/storm/harm.js), or its own `cut` set (true, or how far along it, 0 to 1)
    this.list.forEach((s, i) => { const o = this.off[i]; if (o) { if (t - o.t < 1.3) this.lay(i); return; } if (s.cut || this.boxed[i] && !this.has(s)) { let u = typeof s.cut === 'number' ? s.cut : .5; if (!s.cut && sim) { const h = sim.heli.pos; u = Math.max(.1, Math.min(.9, ((h.x - s.a.x) * (s.b.x - s.a.x) + (h.z - s.a.z) * (s.b.z - s.a.z)) / ((s.b.x - s.a.x) ** 2 + (s.b.z - s.a.z) ** 2))); } this.sway[i] = null; this.off[i] = { t, u, sea: this.sea }; this.lay(i); } });
    this.sway.forEach((w, i) => { if (!w) return; if (t - w.t > 9) this.sway[i] = null; this.lay(i); });
    const H = this.hit0, age = H ? t - H.t : 9, live = H && age < H.secs; if (H && !live) { this.hit0 = null; this.bolts.length = 0; } let n = 0; this.hot.visible = !!live;
    if (live) { const f = Math.max(.15, 1 - age / H.secs) * (.55 + .45 * Math.random()); this.hot.position.copy(H.p); this.hot.scale.setScalar(4 + 7 * f); this.hot.material.opacity = f;
      if (age >= H.next || dt === 0) { H.next = age + .04; this.bolts.length = 0; const bolt = (q, jag, k) => { let a = H.p.clone(); const m = 7; for (let j = 1; j <= m; j++) { const b = H.p.clone().lerp(q, j / m); if (j < m) b.add(V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(jag)); this.bolts.push({ a, b, k }); a = b; } }; for (const q of H.to.slice(0, 3)) bolt(q, .22, 1); for (let i = 0; i < 4; i++) { const q = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(.7 + Math.random() * 1.3).add(H.p); bolt(q, .35, .7); } } }
    const C = this.C || (this.C = new T.Color()); for (const o of this.bolts) { if (n >= 50) break; this.put(this.bits, n, o.a, o.b); this.bits.setColorAt(n++, C.setRGB(.8 * o.k + .1, .92 * o.k + .1, 1)); }
    this.sparksL = this.sparksL.filter(o => (o.age += dt) < o.life); for (const o of this.sparksL) { if (n >= BITS) break; o.v.y -= 9.81 * dt; o.v.multiplyScalar(1 - .5 * dt); o.p.addScaledVector(o.v, dt); this.b.copy(o.v).multiplyScalar(.035).add(o.p); this.put(this.bits, n, o.p, this.b); const k = o.age / o.life; this.bits.setColorAt(n++, C.setRGB(1, .95 - .6 * k, .75 * (1 - k) ** 2)); }
    if (n || this.had) { this.M.makeScale(0, 0, 0); for (let i = n; i < (this.had || 0); i++) this.bits.setMatrixAt(i, this.M); this.bits.instanceMatrix.needsUpdate = true; this.bits.instanceColor.needsUpdate = true; } this.had = n;
  }
}
Art.LinesArt = LinesArt;
})();
