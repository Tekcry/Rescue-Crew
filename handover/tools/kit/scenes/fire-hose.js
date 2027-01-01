// Fire: one firefighter with a charged hose in a first-floor hall on fire: walks in, opens the jet standing, then works it crouched. Folded in from the old one-off handover/tools/fire-pics.js part 'solo' (its set-up: doors open, the fire cleared but for one hot hall, a hose coupled to the first-floor outlet).
module.exports = {
  name: 'fire-hose', area: 'fire', title: 'Fire: the hose jet, standing and crouched, one firefighter',
  mission: 'fire', weather: 'squall', seed: 3, crew: ['firefighter'],
  steps: 300, every: 25,
  clip: 'fire',
  setup: () => { go(5); const s = S(), T = s.tower, F = Fire.F, d = s.crew[1], k = s.crew.indexOf(d);
    for (const p of T.ports) if (p.kind === 'door') { p.locked = false; p.open = 1; p.ajar = 1; } T.remap(); T.b.fill(0); T.h.fill(0); for (const z of T.zones) { z.T = z.S = z.U = 0; z.sealed = false; z.o = 1; } s.rules = () => { }; for (const m of s.people) m.life = 1;
    for (let c = 0; c < T.b.length; c++) { const [x, y, z, kk] = T.centre(c); if (kk === 1 && x > 4.5 && x < 8.5 && Math.abs(z) < 1.5 && T.zones[T.zi[c]].n === 2) { T.b[c] = .8; T.f[c] = 1; } } const H = T.halls[1]; H.T = 240; H.S = .18;
    const a = -1.2; d.place(V3(-9, F + d.std, 1.1), V3(-Math.sin(a), 0, -Math.cos(a))); for (const q of d.all) q.vx = q.vy = q.vz = 0; d.own.yaw = a; d.step = null; St().aim[k] = { yaw: a, pitch: 0 }; d.frame();
    const h = s.hoses[0]; h.p.copy(d.f.hip); s.takeHose(d, h); h.couple('pipe1', Fire.PIPESEAT(1), Math.PI / 2); h.max = 40; St().aim[k] = { yaw: -1.57, pitch: 0 }; d.own.yaw = -1.57; P[0].axes[1] = -1; go(150); P[0].axes[1] = 0; go(30);
    Kit.watch = [d]; Kit.names = ['Firefighter'];
    Kit.act = i => { if (i === 10) hold(7); if (i === 120) hold(7, false); if (i === 160) { hold(6); hold(7); } if (i === 280) { hold(6, false); hold(7, false); } }; Kit.label = i => (i < 10 ? 'hose in hand' : i < 120 ? 'jet open, standing' : i < 160 ? 'jet shut' : i < 280 ? 'jet open, crouched' : 'let go') + (d.own.hose ? ', ' + (d.own.hose.psi || 0).toFixed(1) + ' pressure' : ', NO HOSE');
    return { hose: !!d.own.hose, role: d.role, hip: [d.f.hip.x, d.f.hip.y, d.f.hip.z] }; },
  views: { front: { level: [0, .1, 3.2], fov: 44 }, side: { level: [3.2, .1, 0], fov: 44 }, back: { level: [0, .1, -3.2], fov: 44 }, other: { level: [2.4, 1.2, -2.4], fov: 50 } },
  viewNotes: { other: 'from where a second firefighter backing up on the line would stand (nobody else is driven in this scene)' }
};
