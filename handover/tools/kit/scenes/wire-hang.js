// Hanging on the wire alone, 5 m out, at rest: the pose itself. Ported from anim-audit-scenes.js 'wire-hang' as main has it (rc-audit's own goes on to move the helicopter and pump a swing; that is its own scene there).
module.exports = {
  name: 'wire-hang', area: 'heli', title: 'Hanging on the wire alone, 5 m out, at rest',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 20,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(170); hold(13); let n = 0; while (s.L < 5 && n++ < 600) go(1); hold(13, false); const L0 = s.L; for (n = 0; n < 360; n++) { s.L = L0; go(1); } /* the AI pilot would wind them in: the wire is held at this length, as rc-audit's own scene does */ Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = () => { s.L = L0; }; Kit.label = () => d.mode + ' wire ' + s.L.toFixed(2) + ' m, head ' + (s.hoistNow ? (s.hoistNow.y - d.p.hd.y).toFixed(2) + ' m below the winch' : '') + (() => { const k = s.hook, D = (u, v) => Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z) * 100, h = d.p.hd; return ', hand to hook eye L ' + D(d.p.aL, k).toFixed(0) + ' R ' + D(d.p.aR, k).toFixed(0) + ' cm, hand to head centre L ' + D(d.p.aL, h).toFixed(0) + ' R ' + D(d.p.aR, h).toFixed(0) + ' cm, hook eye to head centre ' + D(k, h).toFixed(0) + ' cm'; })(); return { mode: d.mode, L: s.L, L0 }; },
  planted: [{ who: 0, j: 'aL', on: 'the hook', frame: 'hook', when: r => r.pin.includes('aL') }, { who: 0, j: 'aR', on: 'the hook', frame: 'hook', when: r => r.pin.includes('aR') }],
  views: { front: { level: [0, .1, 5] }, side: { level: [4.2, .3, 0] }, back: { level: [0, .3, -4.2] }, other: d => { const h = S().heli; return [h.point(new THREE.Vector3(2.0, -.5, .7), new THREE.Vector3()).toArray(), d.f.c.toArray(), 46, { hide: 'heli' }]; } },
  viewNotes: { other: 'down the wire from the doorway, where the winch operator sits, with the HELICOPTER NOT DRAWN in this one view (the skid would cover the body)' }
};
