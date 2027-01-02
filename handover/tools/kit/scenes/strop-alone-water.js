// A casualty lifted alone out of the water: the rescuer is off the wire, puts the strop on them, hooks them on and stays behind; the film opens as the winch button is pressed.
module.exports = {
  name: 'strop-alone-water', area: 'water', title: 'A casualty lifted alone out of the water', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 300, every: 15, clip: {},
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); tap(2); go(20); const h0 = s.hook; hold(7); let n = 0; while (!s.tow && n++ < 200) go(1); hold(2); n = 0; const L0 = s.L; while (!s.hung && n++ < 700) { s.L = Math.max(s.L, L0); const H = s.hoistNow, m = q.f.c; pin.x += THREE.MathUtils.clamp(m.x - H.x, -.03, .03); pin.z += THREE.MathUtils.clamp(m.z - H.z, -.03, .03); /* the pilot keeps the wire over them */ go(1); } hold(2, false); hold(7, false); const L1 = s.L; for (let i = 0; i < 30; i++) { s.L = L1; go(1); }
    Kit.watch = [q, d]; Kit.names = ['Casualty', 'Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = i => { if (i < 10) s.L = L1; if (i === 10) hold(12); }; Kit.done = () => s.L < 3.2; Kit.label = () => 'casualty ' + q.state + ', rescuer ' + d.mode + ', wire ' + s.L.toFixed(1) + ' m';
    const m = q.f.c.clone(), y0 = s.hoistNow.y - s.L, up = () => s.hoistNow.y - s.L - y0; Kit.views = { side: () => [[m.x + .5, m.y + 1 + up(), m.z + 5], [m.x, m.y + .2 + up(), m.z], 42] }; return { hung: !!s.hung, mode: d.mode, L: s.L, n }; },
  viewNotes: { side: 'from abeam, going up at the speed of the winch' }
};
