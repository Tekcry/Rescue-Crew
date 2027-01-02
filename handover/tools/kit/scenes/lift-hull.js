// Both on the hook and lifted off the upturned hull. The set-up is hull-strop's (the rescuer wound down on to the hull with the wire, the casualty put beside them), carried on until the casualty is hooked on.
module.exports = {
  name: 'lift-hull', area: 'trawler', title: 'Two on the hook, lifted off the upturned hull', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 300, every: 15, clip: {},
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x - 2.92, b.pos.y + 13, b.pos.z); go(30); tap(0); go(150); hold(13); let n = 0; while (!d.g && n++ < 1500) go(1); hold(13, false); go(40); s.L += 1.5; go(60); const q = s.people.filter(p => p.state === 'hull').sort((x, y) => x.f.c.distanceTo(d.f.c) - y.f.c.distanceTo(d.f.c))[0]; q.place(d.f.c.clone().add(V3(0, 0, 1.1)), V3(0, 0, -1));
    hold(7); go(30); hold(2); n = 0; while (!s.latched && !s.hung && n++ < 500) go(1); hold(2, false); hold(7, false); const L0 = s.L; let slack = true; for (let i = 0; i < 30; i++) { s.L = L0; go(1); } Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 6) { slack = false; hold(12); } if (slack) s.L = L0; }; Kit.done = () => s.L < 3.4; Kit.label = () => 'wire ' + s.L.toFixed(1) + ' m, casualty ' + q.state + ', rescuer ' + (d.g ? 'feet on the hull' : 'off the hull');
    const mid = d.f.c.clone().add(q.f.c).multiplyScalar(.5), y0 = s.hoistNow.y - s.L, up = () => s.hoistNow.y - s.L - y0; Kit.views = { side: () => [[mid.x + 4.8, mid.y + .6 + up(), mid.z], [mid.x, mid.y + .15 + up(), mid.z], 42] }; return { latched: !!s.latched, hung: !!s.hung, L: s.L, mode: d.mode }; },
  viewNotes: { side: 'from abeam, going up at the speed of the winch' }
};
