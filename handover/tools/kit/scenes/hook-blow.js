// The rescuer on the hook just over the tanker's deck, the helicopter flown off, and somebody standing in the way of what swings under it. Folded in from the old one-off handover/tools/sea/hookblow.js (hook only; its BASKET=1 variant is not here).
module.exports = {
  name: 'hook-blow', area: 'deck', title: 'Swung on the hook into somebody on the deck as the helicopter flies off',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 300, every: 25,
  clip: { deck: 2.5 },
  setup: () => { const s = S(), d = s.swimmer, dk = s.decks.find(v => !v.raft && v.floor && v.world), at = dk.world(0, dk.floor(0, 40, 0), 0, V3(0, 0, 0)), q = s.people.find(m => !m.dog && m.state === 'deck'); pin = V3(at.x - 2.9, at.y + 13, at.z); go(120); tap(0); go(200); hold(13); let n = 0; while (!(d.mode === 'off' && d.f.c.y - at.y < 2.2) && n++ < 1500) go(1); hold(13, false); go(60);
    Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Deck crew']; AA.tracks = Kit.watch; AA.names = Kit.names; let put = false, hit = -1, sp = 0;
    Kit.act = i => { if (hit < 0 || i < hit + 8) pin.x += .15 * Math.min(1, i / 30); const v = d.p.sL; sp = Math.hypot(v.vx, v.vy, v.vz); if (!put && sp > 6.5) { put = true; q.place(V3(d.f.c.x + 1.6, Math.max(at.y + .95, d.f.c.y - .1), d.f.c.z), V3(-1, 0, 0)); q.hurt = false; q.down = 0; for (const b of q.all) { b.vx = b.vy = b.vz = 0; b.px = b.x; b.py = b.y; b.pz = b.z; } } if (put && hit < 0 && (q.down > 0 || q.hurt || q.state === 'lost')) hit = i; };
    Kit.done = i => hit >= 0 && i > hit + 90; Kit.label = i => 'rescuer ' + sp.toFixed(1) + ' m/s, ' + (d.f.c.y - at.y).toFixed(1) + ' m over the deck' + (!put ? '' : hit < 0 ? ', somebody stood in the way' : ', hit at step ' + hit + ': ' + q.state + (q.hurt ? ', hurt' : '')); return { mode: d.mode, L: s.L, up: d.f.c.y - at.y, somebody: !!q }; },
  views: { front: { level: [0, .3, 6] }, side: { level: [6, .3, 0] }, back: { level: [0, .3, -6] }, other: { level: [8, 4, 8], fov: 30 } }
};
