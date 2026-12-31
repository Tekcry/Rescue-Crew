// The guide line dropped with the hook still up by the door: the bag goes out over the sill, the line bears on the skid step and is paid out by hand; a rescuer in the sea 12 m below takes it and its top is made fast to the hook.
// Made for the winch look, part D. The rescuer is put in the sea by the set-up (as test/line.js does); what is judged here is the line, the bag and where its top is.
module.exports = {
  name: 'line-door', area: 'heli', title: 'The guide line dropped from the door, taken below, and made fast to the hook',
  mission: 'trawler', weather: 'squall', seed: 9, crew: ['pilot', 'swimmer'],
  steps: 180, every: 12,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer, h = s.heli, b = s.boats[0]; pin = V3(b.pos.x + 30, 12, b.pos.z + 3); go(5); s.letHook(); d.mode = 'free'; d.seat = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; const u = h.point(V3(4.9, 0, -.55), V3(0, 0, 0)); d.place(V3(u.x, 0, u.z), V3(1, 0, 0)); go(120);
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 4) hold(2, true, 0); if (i === 8) hold(2, false, 0); if (i === 40) hold(7, true, 1); }; Kit.label = () => { const l = s.line; return l ? 'line: top ' + (l.top >= 1 ? 'on the hook' : l.top > 0 ? 'going to the hook' : 'at the door') + ', ' + l.len.toFixed(1) + ' m out, ' + (l.by ? 'in the rescuer\'s hand' : 'falling') : 'no line'; }; return { mode: d.mode, L: s.L, lines: s.lines }; },
  views: { front: { heli: [[9.5, -1.2, -.55], [2.6, -1.6, -.3], 34] }, side: { heli: [[2.9, -1.2, 5.2], [2.6, -1.6, -.3], 36] }, back: { heli: [[.4, -.3, -.4], [2.6, -1.5, -.45], 62] }, other: { heli: [[9, -4, -6], [3.6, -6.5, -.5], 58] } },
  viewNotes: { front: 'from outside, level with the skid', side: 'from aft, along the skid', back: 'from inside the cabin, looking out over the sill', other: 'from further out and below, the whole line from the door to the sea' }
};
