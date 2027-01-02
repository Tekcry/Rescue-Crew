// Off the hook in the water with the clip button (X), hands empty. Down the wire by the winch, a few seconds afloat on it, then the press.
module.exports = {
  name: 'slip-off-water', area: 'water', title: 'Slipping off the hook in the water', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 300, every: 15, clip: {},
  setup: () => { const s = S(), d = s.swimmer, h = s.heli; s.panics = () => false; pin = h.pos.clone(); pin.y = 13; go(60); tap(0); go(110); hold(13); let n = 0; while (d.wet < .45 && n++ < 1500) go(1); go(20); hold(13, false); go(120); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 40) hold(2); if (i === 44) hold(2, false); }; Kit.label = () => (d.mode === 'off' ? 'on the hook' : 'off the hook') + ', wet ' + d.wet.toFixed(1) + ', hook ' + Math.hypot(s.hook.x - d.f.c.x, s.hook.y - d.f.c.y, s.hook.z - d.f.c.z).toFixed(1) + ' m off';
    const m = d.f.c.clone(), y = s.sea.at(m.x, m.z, s.t, {}).h; Kit.views = { side: () => [[m.x + 4.8, y + 2, m.z], [m.x, y + .1, m.z], 38] }; return { mode: d.mode, L: s.L }; },
  viewNotes: { side: 'from one side, standing still at the height of the water' }
};
