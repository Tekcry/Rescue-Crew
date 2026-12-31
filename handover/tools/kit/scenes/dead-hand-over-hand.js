// Hand over hand in space, Dead Air (the second station): the left stick held forward. Ported from joints-moves.js 'dead-hand-over-hand', laid out as space-hand-over-hand: two suits, the second watched and driven.
// Clipping is the worktree's own space measure (Clipping.strict with clipping-solid.js, or Clipping.space). main has neither: there the table says "not measured".
module.exports = {
  name: 'dead-hand-over-hand', area: 'space', title: 'Hand over hand in space (Dead Air)',
  mission: 'dead', weather: 'squall', seed: 3, crew: ['astronaut', 'astronaut'],
  steps: 600, every: 50,
  clip: 'space',
  setup: () => { go(60); const s = S(), d = s.crew[1]; JT.free(d); go(40); Kit.watch = [d]; Kit.names = ['Astronaut']; Kit.act = () => { P[1].axes[1] = -1; }; Kit.label = () => 'hand over hand, the left stick held forward'; return { room: d.z && d.z.room, crew: s.crew.length }; },
  views: { front: { body: [.25, .15, 2.1], fov: 58 }, side: { body: [2.1, .15, .2], fov: 58 }, back: { body: [-.25, .2, -2.1], fov: 58 }, other: { body: [1.4, .9, 1.4], fov: 58 } },
  viewNotes: { other: 'a second suit\'s eye 2.2 m off (nobody else is in this scene)' }
};
