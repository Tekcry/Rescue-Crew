// The rescuer on the hook 14 m above the tanker's deck presses Clip: the fall and the landing. Folded in from the old one-off handover/tools/sea/fall.js. Unclipped at step 10.
module.exports = {
  name: 'wire-unclip', area: 'heli', title: 'Unclipping from the hook 14 m over the deck: the fall and the landing',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 240, every: 20,
  clip: { deck: 2.5 },
  setup: () => { const s = S(), d = s.swimmer, dk = s.decks.find(v => !v.raft && v.floor && v.world), at = dk.world(0, dk.floor(0, 40, 0), 0, V3(0, 0, 0)); pin = V3(at.x - 2.9, at.y + 20, at.z); go(120); tap(0); go(200); hold(13); let n = 0; while (!(d.mode === 'off' && s.L > 5.5) && n++ < 900) go(1); hold(13, false); go(90); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 10) s.as(d, () => s.unclip()); }; Kit.label = i => (i < 10 ? 'on the hook' : 'unclipped') + ', ' + d.mode + ', ' + (d.f.c.y - at.y).toFixed(1) + ' m over the deck'; return { mode: d.mode, L: s.L, up: d.f.c.y - at.y }; },
  views: { front: { level: [0, .3, 6] }, side: { level: [6, .3, 0] }, back: { level: [0, .3, -6] }, other: { level: [9, 4, 9], fov: 30 } }
};
