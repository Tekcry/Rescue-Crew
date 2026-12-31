// Hand over hand in space (the station): the left stick held forward. Ported from joints-moves.js 'space-hand-over-hand' as rc-spacemove has it, with a second suit to look at (as its spacemove-pics.js does).
// Clipping is the worktree's own space measure (Clipping.strict with clipping-solid.js, or Clipping.space). main has neither: there the table says "not measured".
module.exports = {
  name: 'space-hand-over-hand', area: 'space', title: 'Hand over hand in space (the station)',
  mission: 'space', weather: 'squall', seed: 3, crew: ['astronaut', 'astronaut'],
  steps: 600, every: 50,
  clip: 'space', /* the watched suit only; --everybody for the whole station */
  // two suits, a pad each: the second is the one watched and driven (its stick held forward), so that the pictures are another player's view of a whole suit. A player's own suit is drawn as forearms only
  setup: () => { go(60); const s = S(), d = s.crew[1]; JT.free(d); /* the first suit stays in its seat */ go(40); Kit.watch = [d]; Kit.names = ['Astronaut']; Kit.act = () => { P[1].axes[1] = -1; }; Kit.label = () => 'hand over hand, the left stick held forward'; return { room: d.z.room, crew: s.crew.length }; },
  views: { front: { body: [.25, .15, 2.1], fov: 58 }, side: { body: [2.1, .15, .2], fov: 58 }, back: { body: [-.25, .2, -2.1], fov: 58 }, other: { body: [1.4, .9, 1.4], fov: 58 } },
  viewNotes: { other: 'a second suit\'s eye 2.2 m off (nobody else is in this scene)' }
};
