// On the hook with the wire slack, stood on the upturned trawler, fitting the strop on somebody beside them (RT held, then X held until hooked on). Folded in from the old one-off handover/tools/sea/strop.js.
module.exports = {
  name: 'hull-strop', area: 'trawler', title: 'On the upturned hull: fitting the strop on somebody and hooking them on',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 240, every: 24,
  clip: {},
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x - 2.92, b.pos.y + 13, b.pos.z); go(30); tap(0); go(150); hold(13); let n = 0; while (!d.g && n++ < 1500) go(1); hold(13, false); go(40); s.L += 1.5; go(60); const q = s.people.filter(p => p.state === 'hull').sort((x, y) => x.f.c.distanceTo(d.f.c) - y.f.c.distanceTo(d.f.c))[0]; if (q) q.place(d.f.c.clone().add(V3(0, 0, 1.1)), V3(0, 0, -1)); Kit.watch = [d, q]; Kit.names = ['Rescuer', 'Casualty']; AA.tracks = Kit.watch; AA.names = Kit.names; let got = -1;
    Kit.act = i => { if (i === 1) hold(7); if (i === 31) hold(2); if (s.latched && got < 0) { got = i; hold(2, false); } }; Kit.done = i => got >= 0 && i > got + 60; Kit.label = i => (i < 31 ? 'strop (RT held)' : got < 0 ? 'hooking on (X held)' : 'hooked on') + (q ? ', strop ' + q.strop : ''); return { g: !!d.g, somebody: !!q }; }
};
