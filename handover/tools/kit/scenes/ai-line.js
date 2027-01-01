// The player flies, the AI is the rescuer, in the sea with the hook trailing in the water 9 m away. The guide line goes down; the AI swims to it, takes it and hauls the hook in. Folded in from the old one-off handover/tools/sea/ailine.js (ROLE=pilot).
module.exports = {
  name: 'ai-line', area: 'water', title: 'AI rescuer in the sea: swims to the guide line, takes it, hauls the hook in',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['pilot'],
  steps: 900, every: 75,
  clip: { hook: true },
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer, L = 18; go(5); s.letHook(); d.mode = 'free'; d.seat = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(V3(b.pos.x + 9, b.pos.y, b.pos.z + 3), V3(1, 0, 0));
    pin = V3(b.pos.x + 6.08 + 9, 17, b.pos.z + 3); go(1); s.L = L; s.heli.point(s.C.hoist, s.hoistNow); s.hoistPrev.copy(s.hoistNow); s.cable.forEach((q, i) => { q.x = s.hoistNow.x; q.y = s.hoistNow.y - L * (i + 1) / 16; q.z = s.hoistNow.z; q.vx = q.vy = q.vz = 0; }); go(120);
    const st = s.step; s.step = function (i) { i.line = true; s.step = st; return st.call(this, i); }; go(2); /* the guide line let down once, as the pilot's button does */
    const gap = () => Math.hypot(s.hook.x - d.f.c.x, s.hook.y - d.f.c.y, s.hook.z - d.f.c.z), g0 = gap(); Kit.watch = [d]; Kit.names = ['Rescuer (AI)']; AA.tracks = Kit.watch; AA.names = Kit.names; let on = -1;
    Kit.done = i => { if (s.lead === d && on < 0) on = i; return on >= 0 && i > on + 60; }; Kit.label = () => (s.lead === d ? 'on the hook' : s.line && s.line.by === d ? 'has the line, hauling' : s.line ? 'line out, swimming to it' : 'no line') + ', hook ' + gap().toFixed(1) + ' m away'; return { line: !!s.line, gap: g0, mode: d.mode, wet: d.wet }; },
  views: { front: { level: [0, .8, 4.6] }, side: { level: [4.6, .8, 0] }, back: { level: [0, .8, -4.6] }, other: { level: [7, 5, 7], fov: 30 } },
  viewNotes: { other: 'from above and to one side, about where the pilot looks down from (the pilot is the only player in this scene)' }
};
