// How the dangers in hazard.js look. Frost round the seal of a hatch that has air on this side and next to none on the other; and what a body does with no air round it: it swells, to about twice its size, and goes down again when the air comes back.
(function () {
const T = THREE, { clamp, _ } = Rescue, { V } = _, { OUT } = Space, M = new T.Matrix4(), Q = new T.Quaternion(), P = V(), SC = V(), AX = V(), N = 18, SWELL = .26, puff = V();
class HazardArt {
  constructor(s) {
    this.s = s; const st = s.st, L = this.l = st.hatches.filter(h => h.id !== 'port').flatMap(h => [0, 1].map(e => ({ h, e, k: 0 }))); let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const m = this.m = new T.InstancedMesh(new T.OctahedronGeometry(.05, 0), new T.MeshToonMaterial({ color: 0xeaf7ff, emissive: 0x9fc4d8, emissiveIntensity: .5 }), L.length * N); m.frustumCulled = false; m.castShadow = false; this.g = new T.Group(); this.g.add(m);
    for (const q of L) q.bits = Array.from({ length: N }, (_, i) => ({ a: (i + r() * .7) / N * 6.283, r: 1.13 + r() * .2, s: .5 + r() * 1.1, w: r() * 6.283, t: r() }));
  }
  update(t, dt, figs) {
    const st = this.s.st, m = this.m; let n = 0;
    for (const q of this.l) { const h = q.h, near = q.e ? h.b : h.a, far = q.e ? h.a : h.b, on = near >= 0 && h.k < .05 && st.p[near] > .5 && (far < 0 ? 0 : st.p[far]) < .2; q.k = clamp(q.k + (on ? dt / 14 : -dt / 5), 0, 1); if (q.k <= 0) continue; /* it gathers in a quarter of a minute, and is gone in seconds once the air is the same on both sides */
      const X = h.ax === 'x', at = (q.e ? h.s1 + .04 : h.s0 - .04), R = h.half; for (const b of q.bits) { const k = clamp(q.k * 1.6 - b.t * .6, 0, 1); if (k <= 0) continue; const u = Math.cos(b.a) * b.r * R, v = Math.sin(b.a) * b.r * R; if (X) P.set(at, h.yc + v, h.tc + u); else P.set(h.tc + u, h.yc + v, at); AX.set(Math.cos(b.w), Math.sin(b.w), .4).normalize(); Q.setFromAxisAngle(AX, b.w); SC.set(b.s * k, b.s * k * 1.8, b.s * k * .5); m.setMatrixAt(n++, M.compose(P, Q, SC)); } }
    m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
    for (const f of figs) { const d = f.d; if (d.own || d.suit) continue; const k = clamp((d.vac || 0) / 25, 0, 1), was = f.swell || 0; if (!k && !was) continue; f.swell = k; const s = 1 + SWELL * k; for (const b of f.bones) b[0].scale.set(s, 1, s); f.torso.matrix.scale(puff.set(s, 1 + .06 * k, s)); f.head.matrix.scale(puff.setScalar(1 + .1 * k)); }
  }
}
globalThis.HazardArt = HazardArt; void OUT;
})();
