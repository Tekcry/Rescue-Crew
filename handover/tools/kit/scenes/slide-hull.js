// The slide rope over the upturned trawler: down on to the steel (2 Jan: it went through the hull into the water under it)
module.exports = {
  name: 'slide-hull', area: 'trawler', title: 'Down the slide rope on to the upturned hull', mission: 'trawler', weather: 'storm', seed: 3, crew: ['swimmer'], steps: 330, every: 24, clip: { heli: true, deck: 3 },
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer, at = () => V3(b.pos.x - 2.75, b.pos.y + 12, b.pos.z + 2.5); pin = at(); go(60); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { pin.copy(at()); if (i === 20) { const r = s.as(d, () => s.ropeTo(d)); if (r) s.as(d, () => s.slide(r)); } }; Kit.label = () => d.mode + (d.own.rope ? ' on the rope' : '') + (d.g ? ', on ' + (d.g.keel ? 'the hull' : 'something') : ''); return { mode: d.mode, rope: !!s.as(d, () => s.ropeTo(d)) }; },
  views: { front: { level: [0, .25, 4.2] }, side: { level: [4.2, .25, 0], hide: 'heli' }, back: { level: [0, .25, -4.2], hide: 'heli' } }
};
