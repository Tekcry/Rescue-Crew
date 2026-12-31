// The raft pushed out of the helicopter 14 m over the tanker's deck with somebody under it: coming down on them, and after. Folded in from the old one-off handover/tools/sea/raftdeck.js.
module.exports = {
  name: 'raft-deck', area: 'deck', title: 'The raft dropped from 14 m on to somebody on the deck',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 300, every: 25,
  clip: { hook: false, deck: 2.5 },
  setup: () => { const s = S(), dk = s.decks.find(v => !v.raft && v.floor && v.world), at = dk.world(0, dk.floor(0, 40, 0), 0, V3(0, 0, 0)), q = s.people.find(d => !d.dog && d.state === 'deck'); pin = V3(at.x - 2.9, at.y + 14, at.z); go(120); s.wantRaft = true; go(6); const r = s.rafts[0];
    Kit.watch = [q]; Kit.names = ['Deck crew']; AA.tracks = Kit.watch; AA.names = Kit.names; let free = -1;
    Kit.act = i => { if (free < 0 && r && s.rafts[0] === r && r.pos.y - at.y > 4) { q.place(V3(r.pos.x, at.y + 1, r.pos.z), V3(0, 0, 1)); for (const b of q.all) { b.vx = b.vy = b.vz = 0; b.px = b.x; b.py = b.y; b.pz = b.z; } } else if (free < 0) free = i; };
    Kit.done = i => free >= 0 && i > free + 150; Kit.label = () => (r && s.rafts.includes(r) ? 'raft ' + (r.pos.y - at.y).toFixed(1) + ' m over the deck' : 'no raft') + ', ' + q.state + (q.hurt ? ', hurt' : ''); return { raft: !!r, state: q.state }; },
  views: { front: { level: [0, .3, 4.6] }, side: { level: [5, .3, 0] }, back: { level: [0, .3, -4.6] }, other: { level: [6, 5, 6], fov: 34 } }
};
