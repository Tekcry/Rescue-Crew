// What a helicopter that has come to harm looks like. Drawing only: nothing here changes the game (js/storm/harm.js does that).
// The blades broken off short and their pieces thrown clear, and a roof caved in under a weight it could not take.
(function () {
const T = THREE, { toon } = Art, R = Math.random, M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), A = new T.Vector3(), UP = new T.Vector3(0, 1, 0), ZERO = new T.Matrix4().makeScale(0, 0, 0), W = {};
const N = 12; // pieces of blade in the air at once: four blades, three pieces each
function heliHarm(H) {
  const geo = new T.BoxGeometry(.5, .09, 1), bits = new T.InstancedMesh(geo, toon(0x39414e), N), live = []; bits.frustumCulled = false; bits.castShadow = true; for (let i = 0; i < N; i++) bits.setMatrixAt(i, ZERO); bits.instanceMatrix.needsUpdate = true;
  const stub = [.2, .13, .24, .16]; let off = false, tailOff = 0, smoke = 0, flame = 0;
  return {
    g: bits,
    // The moment the blades meet something: each breaks in three, and the pieces leave the way they were going, flat out and tumbling
    strike(sim, puffs) {
      const h = sim.heli, hub = P.copy(Rescue.ROTOR.HUB).applyQuaternion(h.q).add(h.pos).clone(), up = UP.clone().applyQuaternion(h.q); live.length = 0;
      for (let b = 0; b < 4; b++) { const a = b * Math.PI / 2 + R() * 1.5, rad = new T.Vector3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(h.q), tan = new T.Vector3().crossVectors(up, rad); for (let k = 0; k < 3; k++) { const r = 2.6 + k * 2.2, len = 1.6 + R() * 1.2, sp = (14 + r * 4.5) * (.5 + R() * .5);
        live.push({ p: hub.clone().addScaledVector(rad, r), v: tan.clone().multiplyScalar(sp).addScaledVector(rad, 4 + R() * 8).addScaledVector(up, 2 + R() * 9).add(h.v), q: new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), rad), ax: new T.Vector3(R() - .5, R() - .5, R() - .5).normalize(), w: 6 + R() * 16, len, t: 0, wet: false }); } }
      if (puffs) for (let i = 0; i < 26; i++) puffs.add(hub.x + (R() - .5) * 3, hub.y + R() * .6, hub.z + (R() - .5) * 3, (R() - .5) * 22, 2 + R() * 9, (R() - .5) * 22, .16 + R() * .2, .35 + R() * .5, R() < .6 ? 0xffd27a : 0xfff4d0, { grav: 14 });
    },
    // The tail rotor meets something: its small blades go, with sparks
    tailStrike(sim, e, puffs) { if (puffs) for (let i = 0; i < 14; i++) puffs.add(e.x, e.y, e.z, (R() - .5) * 14, 1 + R() * 7, (R() - .5) * 14, .14 + R() * .16, .3 + R() * .4, R() < .6 ? 0xffd27a : 0xfff4d0, { grav: 14 }); },
    // It blows up: a ball of flame, then smoke, and bits thrown out
    blast(e, puffs) { if (!puffs) return; for (let i = 0; i < 46; i++) { const a = R() * 6.283, u = R(), s = 6 + R() * 16; puffs.add(e.x, e.y, e.z, Math.cos(a) * s * (1 - u * .5), 2 + u * 14, Math.sin(a) * s * (1 - u * .5), 1.6 + R() * 2.2, .5 + R() * .7, [0xffe9a0, 0xffb03a, 0xff7a1e, 0xd9481c][i & 3], { grav: -2 }); } for (let i = 0; i < 26; i++) puffs.add(e.x + (R() - .5) * 4, e.y + R() * 3, e.z + (R() - .5) * 4, (R() - .5) * 7, 3 + R() * 6, (R() - .5) * 7, 2.2 + R() * 2, 2.4 + R() * 2, R() < .5 ? 0x17181b : 0x2c2e33, { grav: -1.2 }); for (let i = 0; i < 30; i++) puffs.add(e.x, e.y, e.z, (R() - .5) * 40, 4 + R() * 18, (R() - .5) * 40, .12 + R() * .2, .8 + R() * .8, R() < .5 ? 0xffd27a : 0x2a2f36, { grav: 16 }); },
    // Something struck has broken: splinters and dust where it was hit (k: how much of it)
    broke(e, puffs, stone) { if (puffs) for (let i = 0; i < 8 + 14 * e.s; i++) puffs.add(e.x + (R() - .5), e.y + (R() - .5), e.z + (R() - .5), (R() - .5) * 9, 1 + R() * 5, (R() - .5) * 9, stone ? .3 + R() * .5 : .12 + R() * .2, .6 + R() * .8, stone ? (R() < .5 ? 0x9a4a3a : 0xb9a58c) : (R() < .5 ? 0x8a6a4a : 0x5a4632), { grav: stone ? 9 : 12 }); },
    // A thing in the town that has lost a part of itself (sim: d.harmN counts them) is drawn again from what it still has
    redo(entry, scene, wet) { const d = entry.d; if (entry.harmN === d.harmN || !Art.roof) return; entry.harmN = d.harmN; if (d.cavedIn) { entry.cavedAs = 0; return this.caved(entry, scene, wet); } scene.remove(entry.a.g); const a = Art.roof(d), was = entry.a; entry.a = Object.assign({}, was, a); scene.add(wet ? wet(a.g) : a.g); },
    update(sim, dt, puffs) {
      const gone = sim.blades === 0; if (gone !== off) { off = gone; H.blades.forEach((b, i) => { b.scale.z = gone ? stub[i] : 1; }); H.disc.visible = !gone; }
      const tl = sim.tailLoss || 0; if (tl !== tailOff) { tailOff = tl; H.tail.visible = H.tdisc.visible = tl < 1; /* the tail rotor gone; a boom only knocked still carries it */ }
      if (tl > 0 && puffs && sim.downT === null && (smoke += dt * (4 + 10 * tl)) > 1) { smoke = 0; const p = P.copy(Rescue.ROTOR.TAILHUB).applyQuaternion(sim.heli.q).add(sim.heli.pos); puffs.add(p.x, p.y, p.z, (R() - .5) * 2, 1 + R() * 2, (R() - .5) * 2, .5 + tl * .5, 1.4, R() < .5 ? 0x39414e : 0x66707c, { grav: -1 }); }
      /* alight: flame at the engine and black smoke behind it; after it has blown up, the wreck smokes */ if ((sim.fireT || sim.heliBlown) && puffs && (flame += dt * (sim.fireT ? 34 : 9)) > 1) { const n = Math.min(4, flame | 0); flame = 0; for (let i = 0; i < n; i++) { const p = P.set((R() - .5) * 1.2, 1.9 + R() * .5, .2 + (R() - .5) * 1.8).applyQuaternion(sim.heli.q).add(sim.heli.pos); if (sim.fireT && R() < .6) puffs.add(p.x, p.y, p.z, (R() - .5) * 1.5, 2 + R() * 3, (R() - .5) * 1.5, .5 + R() * .5, .35 + R() * .3, R() < .5 ? 0xff8a2a : 0xffd23a, { grav: -4 }); else puffs.add(p.x, p.y + .4, p.z, (R() - .5) * 2, 2.5 + R() * 2.5, (R() - .5) * 2, 1 + R() * .9, 2 + R() * 1.6, R() < .5 ? 0x1c1d21 : 0x34363c, { grav: -1.5 }); } }
      if (!live.length) return; let any = false;
      for (let i = 0; i < N; i++) { const b = live[i]; if (!b || b.t > 7) { bits.setMatrixAt(i, ZERO); continue; } any = true; b.t += dt; const sea = sim.sea.at(b.p.x, b.p.z, sim.t, W).h;
        if (b.p.y < sea) { if (!b.wet) { b.wet = true; if (puffs) puffs.splash(b.p.x, sea, b.p.z, 2.5); b.v.multiplyScalar(.15); b.w *= .2; } b.v.multiplyScalar(1 - 2.5 * dt); b.v.y -= 2 * dt; } else { b.v.y -= 9.81 * dt; b.v.multiplyScalar(1 - .35 * dt); }
        b.p.addScaledVector(b.v, dt); b.q.premultiply(Q.setFromAxisAngle(b.ax, b.w * dt)); bits.setMatrixAt(i, M.compose(b.p, b.q, S.set(1, 1, b.len))); }
      bits.instanceMatrix.needsUpdate = true; if (!any) live.length = 0;
    },
    // A roof that has caved in (sim: d.cavedIn, the depth of the hollow): what was drawn for it is taken away and the broken one put in its place
    caved(entry, scene, wet) {
      const d = entry.d, deep = d.cavedIn; if (!deep || entry.cavedAs === deep || !Art.roof) return; entry.cavedAs = deep; scene.remove(entry.a.g); const g = new T.Group(), seed = d.pos.x * 7.1 + d.pos.z * 3.3, rnd = k => { const s = Math.sin(seed + k * 12.9898) * 43758.5453; return s - Math.floor(s); };
      { const broken = Object.create(d); if (d.pitch) broken.pitch = d.pitch * .22; /* the slopes slumped nearly flat, and the top of the walls driven down with them */ const whole = Art.roof(broken), in_ = whole.g || whole, H = (d.free || 4) + 2.4, sy = Math.max(.35, (H - deep) / H); in_.scale.y = sy; in_.position.y = -H * (1 - sy); in_.rotation.z = (rnd(1) - .5) * .06; g.add(in_); }
      const timber = toon(0x8a6a4a), dark = toon(0x2a2f36); for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.BoxGeometry(.12, .16, 1.6 + rnd(i) * 2.4), i % 3 ? timber : dark); m.position.set((rnd(i + 20) - .5) * d.hw * 1.5, -deep + .1 + rnd(i + 40) * .5, (rnd(i + 60) - .5) * d.half * 1.5); m.rotation.set((rnd(i + 80) - .5) * 1.4, rnd(i + 90) * 6.28, (rnd(i + 70) - .5) * 1.2); m.castShadow = true; g.add(m); }
      const was = entry.a; entry.a = Object.assign({}, was, { g }); scene.add(wet ? wet(g) : g);
    }
  };
}
Object.assign(Art, { heliHarm });
})();
