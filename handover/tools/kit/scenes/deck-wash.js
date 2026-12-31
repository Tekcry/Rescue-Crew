// A hover 5.5 m over the tanker's deck with somebody stood 5 m out from under it: blown down by the wash. Folded in from the old one-off handover/tools/sea/wash.js.
module.exports = {
  name: 'deck-wash', area: 'deck', title: 'Blown down on the deck by the wash of a hover 5.5 m up',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 300, every: 25,
  clip: { hook: false, deck: 2.5 },
  setup: () => { const s = S(), dk = s.decks.find(v => !v.raft && v.floor && v.world), at = dk.world(0, dk.floor(0, 40, 0), 0, V3(0, 0, 0)), q = s.people.find(d => !d.dog && d.state === 'deck'); pin = V3(at.x - 2.9, at.y + 5.5, at.z); go(60); const h = s.heli.pos; q.place(V3(h.x + 5, at.y + 1, h.z), V3(1, 0, 0)); q.hurt = false; for (const b of q.all) { b.vx = b.vy = b.vz = 0; b.px = b.x; b.py = b.y; b.pz = b.z; }
    Kit.watch = [q]; Kit.names = ['Deck crew']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => q.state + (q.blown ? ', blown' : '') + ', head ' + (q.p.hd.y - at.y).toFixed(1) + ' m over the deck'; return { state: q.state, height: h.y - at.y }; },
  views: { front: { level: [0, .3, 4.6] }, side: { level: [5, .3, 0] }, back: { level: [0, .3, -4.6] }, other: { level: [7, 2.4, 7], fov: 26 } }
};
