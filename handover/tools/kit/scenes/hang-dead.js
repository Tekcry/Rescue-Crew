// Dead on the hook: the rescuer hanging 6 m out is killed by the game's own death call (no button does it; in play it is a blow or the cold), and what the game then does with the body is filmed: it comes off the hook and falls.
module.exports = {
  name: 'hang-dead', area: 'heli', title: 'Dead on the hook', mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 210, every: 15, clip: {},
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); pin.y = 15; go(120); tap(0); go(170); hold(13); let n = 0; while (s.L < 6 && n++ < 900) go(1); hold(13, false); const L0 = s.L; for (let i = 0; i < 240; i++) { s.L = L0; go(1); } Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { s.L = L0; if (i === 30) s.as(d, () => s.die(d)); }; const m = d.f.c.clone(); Kit.label = () => d.mode + ', hook ' + Math.hypot(s.hook.x - d.f.c.x, s.hook.y - d.f.c.y, s.hook.z - d.f.c.z).toFixed(1) + ' m off, ' + (d.f.c.y - m.y).toFixed(1) + ' m'; Kit.views = { side: () => [[m.x + 1, m.y - 1.2, m.z - 10.5], [m.x, m.y - 2, m.z], 46] }; return { mode: d.mode, L: s.L }; },
  viewNotes: { side: 'from ahead, standing still' }
};
