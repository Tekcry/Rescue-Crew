// Hand over hand in space, Dead Air (the second station). Laid out as space-hand-over-hand: two suits, the second watched and driven.
// In Dead Air a suit climbs BY HAND: a hand closes on a hold only while its trigger is held (pad buttons 6 left, 7 right), and the left stick draws the body past the closed hand.
// With the stick alone nothing moves (probed on main 99fd6db: 0 m in 200 steps). The triggers alternate every half second here, the stick held forward, and that travels 4 m in 8 s.
// The suit is first turned a quarter to its right (right stick, 40 steps): where JT.free leaves it, it faces a wall .44 m off and gets nowhere (.26 m).
// Clipping is the worktree's own space measure (Clipping.strict with clipping-solid.js, or Clipping.space). main has neither: there the table says "not measured".
module.exports = {
  name: 'dead-hand-over-hand', area: 'space', title: 'Hand over hand in space (Dead Air), climbing by hand: triggers in turn, the stick forward',
  mission: 'dead', weather: 'squall', seed: 3, crew: ['astronaut', 'astronaut'],
  steps: 480, every: 40,
  clip: 'space',
  setup: () => { go(60); const s = S(), d = s.crew[1]; JT.free(d); go(40); P[1].axes[2] = 1; go(40); P[1].axes[2] = 0; Kit.watch = [d]; Kit.names = ['Astronaut'];
    /* the station is dark and the pictures showed next to nothing: the kit sets every room's lamps full on at each step (st.lit). The GAME starts this mission dark */ const lamps = () => { try { const L = S().st.lit; if (L) for (let k = 0; k < L.length; k++) L[k] = 1; } catch (e) { } }; lamps(); go(2); Kit.act = i => { lamps(); const left = Math.floor(i / 30) % 2 === 0; P[1].axes[1] = -1; hold(6, left, 1); hold(7, !left, 1); };
    Kit.label = i => 'climbing by hand: ' + (Math.floor(i / 30) % 2 === 0 ? 'left' : 'right') + ' trigger held, the left stick forward'; return { room: d.z && d.z.room, crew: s.crew.length }; },
  views: { front: { body: [.25, .15, 2.1], fov: 58 }, side: { body: [2.1, .15, .2], fov: 58 }, back: { body: [-.25, .2, -2.1], fov: 58 }, other: { body: [1.4, .9, 1.4], fov: 58 } },
  viewNotes: { front: 'every room lamp set full on by the kit - in the game this station starts dark', other: 'a second suit\'s eye 2.2 m off (nobody else is in this scene)' }
};
