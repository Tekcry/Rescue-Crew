// The owner's report of 2 Jan (v0.5.72, Tanker, Storm): down the slide rope from the door to the tanker's deck, from sitting in the door to standing with the rope let go
module.exports = {
  name: 'slide-storm', area: 'deck', title: 'Down the slide rope to the tanker deck, storm', mission: 'tanker', weather: 'storm', seed: 3, crew: ['swimmer'], steps: 330, every: 30, clip: { heli: true, deck: 3 },
  setup: () => { const s = S(), d = s.swimmer, T = s.tanker, c = T.world(-2.75, 0, 20, V3()), y = T.world(0, T.floor(0, 9, 20), 20, V3()).y; pin = V3(c.x, y + 12.9, c.z); go(60); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 20) { const r = s.as(d, () => s.ropeTo(d)); if (r) s.as(d, () => s.slide(r)); } }; Kit.label = () => d.mode + (d.own.rope ? ' on the rope' : '') + (d.g ? ', on the deck' : ''); return { mode: d.mode, rope: !!s.as(d, () => s.ropeTo(d)) }; },
  views: { front: { level: [0, .25, 4.2] }, side: { level: [4.2, .25, 0], hide: 'heli' }, back: { level: [0, .25, -4.2], hide: 'heli' } }
};
