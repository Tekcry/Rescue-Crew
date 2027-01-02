// The walking scenes (move-*), shared. Not a scene (no name). where: which floor, runs in the page and returns { m, x, z, top } in that floor's own metres; legs: [from step, x, z, stick] the way to go in the floor's own metres; the pad is set from it at every step, whatever the camera does.
module.exports = (name, title, o) => ({
  name, area: 'deck', title, mission: o.mission, weather: o.weather || 'squall', seed: 3, crew: ['swimmer'], steps: o.steps || 240, every: 20, clip: { hook: false, deck: 2.5 },
  setup: `() => { const s = S(), d = s.swimmer, W = (${o.where})(s), m = W.m, LEGS = ${JSON.stringify(o.legs)}; const face = V3(LEGS[0][1], 0, LEGS[0][2]).applyQuaternion(m.q).setY(0).normalize(); d.finsOff = true; if (d.own) d.own.finsOff = true;
    const at = m.world(W.x, W.y + d.tall + .03, W.z, V3()), h = s.heli; pin = V3(at.x + 45, at.y + 35, at.z + 45); const put = () => { putFree(d, at.clone(), face.clone()); d.own.dir2 = face.clone(); d.fallV = d.fallT = 0; d.airT = 0; d.down = 0; d.rise = 1; }; go(2); put(); go(40);
    const aim = (x, z, mag) => { const w = V3(x, 0, z).applyQuaternion(m.q).setY(0), l = Math.hypot(w.x, w.z) || 1, c = Math.cos(s.camYaw), n = Math.sin(s.camYaw); if (!mag) return stick(0, 0); const a = w.x / l * mag, b = w.z / l * mag; stick(a * c - b * n, a * n + b * c); };
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = i => { let g = LEGS[0]; for (const q of LEGS) if (i >= q[0]) g = q; aim(g[1], g[2], g[3]); }; Kit.label = () => (d.g ? '' : 'in the air ') + (d.down > 0 ? 'down ' : '') + (d.pace || 0).toFixed(1) + ' m/s'; return { on: d.g && (d.g.id || d.g.kind) }; }`,
  planted: [{ who: 0, j: 'fL', on: 'the floor', frame: 'gl', when: 'step' }, { who: 0, j: 'fR', on: 'the floor', frame: 'gl', when: 'step' }],
  views: o.views || { front: { level: [0, .3, 4.6] }, side: { level: [4.6, .3, 0] }, back: { level: [0, .3, -4.6] }, other: { level: [-4.6, .3, 0] } }
});
