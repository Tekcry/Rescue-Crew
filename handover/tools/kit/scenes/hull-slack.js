// Stood on the upturned trawler, clipped on, the wire paid out slack and the helicopter moved 3 m aside. Folded in from the old one-off handover/tools/sea/slack.js (same set-up, SLACK 2.5 m, OFF 3 m).
module.exports = {
  name: 'hull-slack', area: 'trawler', title: 'On the upturned hull, clipped on, the wire slack and the helicopter moving aside',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 360, every: 30,
  clip: {},
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x - 2.92, b.pos.y + 13, b.pos.z); go(30); tap(0); go(150); hold(13); let n = 0; while (!d.g && n++ < 1500) go(1); hold(13, false); go(30); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i < 120) { pin.x += 3 / 120; s.L += 2.5 / 120; } }; Kit.label = i => (d.g ? 'on the hull' : 'OFF THE HULL ' + d.mode) + ', wire ' + s.L.toFixed(1) + ' m' + (i < 120 ? ', paying out, helicopter moving aside' : ''); return { g: !!d.g, mode: d.mode, L: s.L }; },
  planted: [{ who: 0, j: 'fL', on: 'the hull', frame: 'gl', when: 'step' }, { who: 0, j: 'fR', on: 'the hull', frame: 'gl', when: 'step' }]
};
