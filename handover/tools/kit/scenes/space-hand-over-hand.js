// Hand over hand in space (the station): the left stick held forward. Ported from joints-moves.js 'space-hand-over-hand' as rc-spacemove has it.
// Clipping is the worktree's own space measure (Clipping.strict with clipping-solid.js, or Clipping.space). main has neither: there the table says "not measured".
module.exports = {
  name: 'space-hand-over-hand', area: 'space', title: 'Hand over hand in space (the station)',
  mission: 'space', weather: 'squall', seed: 3, crew: ['astronaut'],
  steps: 600, every: 50,
  clip: 'space', everybody: true,
  setup: () => { go(60); JT.free(); go(40); Kit.watch = [JT.me]; Kit.names = ['Astronaut']; Kit.act = () => { P[0].axes[1] = -1; }; Kit.label = () => 'hand over hand, the left stick held forward'; return { room: JT.me.z.room }; },
  views: { front: { body: [.25, .15, 2.1], fov: 58 }, side: { body: [2.1, .15, .2], fov: 58 }, back: { body: [-.25, .2, -2.1], fov: 58 }, other: { body: [1.4, .9, 1.4], fov: 58 } },
  viewNotes: { other: 'a second suit\'s eye 2.2 m off (nobody else is in this scene)' }
};
