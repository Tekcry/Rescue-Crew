// Not a scene (no name). Makes the scenes of a body falling (js/storm/limp.js): fall-*.js, hook-dead.js, body-wave.js. Made for the cloud falls session, 2 January 2027.
// go: the code that puts the body where its fall starts and sets d (the body); act: what happens at each step i; cam: where the camera stands from the body, in the body's first heading [to its right, up, ahead].
// The camera follows a slow average of the middle of the body and never turns, so the picture does not shake with the limbs.
module.exports = (name, title, o) => ({
  name, area: o.area, title, mission: o.mission, weather: o.weather || 'squall', seed: o.seed || 3, crew: ['swimmer'], steps: o.steps, every: o.every || 12, clip: { hook: false, ...(o.deck ? { deck: o.deck } : {}) },
  setup: new Function(`const s = S(), me = s.swimmer, still = (q, v) => { for (const p of q.all) { p.vx = v.x; p.vy = v.y; p.vz = v.z; p.px = p.x; p.py = p.y; p.pz = p.z; } }, loose = q => { if (!q.own) return; if (s.lead === q) s.letHook(); q.mode = 'free'; q.seat = null; for (const p of [q.p.hL, q.p.hR]) p.w = 1 / p.m; }; let d = me, face = V3(0, 0, 1);
    ${o.go}
    const r = V3(-face.z, 0, face.x), eye = V3(d.f.c.x, d.f.c.y, d.f.c.z), A = V3(0, 0, 0), C = ${JSON.stringify(o.cam)}, tc = ${o.slow || .22}; eye.copy(d.f.c); const vel = V3(0, 0, 0);
    Kit.watch = [d]; Kit.names = [d.own ? 'Rescuer' : 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; let seen = -1;
    const act = i => { ${o.act || ''} }; Kit.act = i => { act(i); if (i === seen) return; seen = i; const c = d.f.c, w = 1 / tc, dt = 1 / 60; for (const k of ['x', 'y', 'z']) { vel[k] += ((c[k] - eye[k]) * w * w - 2 * w * (vel[k] - d.f.v[k])) * dt * .999; eye[k] += vel[k] * dt; } };
    Kit.label = () => (d.mode === 'dead' || d.corpse ? 'dead' : d.down > 0 ? 'down' : d.own && d.own.dive ? 'dive' : 'awake') + (d.sinks ? ', drowning: ' + d.sinks : '') + (d.hookTie ? ', on the hook' : '') + (d.g ? ', on ' + (d.g.id || d.g.kind || 'the deck') : d.wet > .3 ? ', in the water' : ', in the air') + (d.sleep ? ', at rest' : '') + ', ' + Math.hypot(d.f.v.x, d.f.v.y, d.f.v.z).toFixed(1) + ' m/s';
    const at = c => [eye.x + r.x * c[0] + face.x * c[2], eye.y + c[1], eye.z + r.z * c[0] + face.z * c[2]], look = () => [eye.x, eye.y - ${o.low || 0}, eye.z]; Kit.views = { side: () => [at(C), look(), ${o.fov || 34}], front: () => [at([-1.2, 1.2, 6]), look(), 34], back: () => [at([1, 2.2, -5]), look(), 34], other: () => [at([-C[0], C[1] + 1, C[2]]), look(), 34] }; return { at: d.f.c.toArray() };`)
});
