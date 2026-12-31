// The flood town: a swimmer set down on the first building that still stands, so the workbench's "show solids" has the game's declared boxes (js/solid.js) to draw.
// Made for the solids view, not for judging a move: nothing is steered, the person only stands or settles where they were put.
module.exports = {
  name: 'flood-town', area: 'flood', title: 'Flood town: standing on a building (for show solids)',
  mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 40,
  clip: { hook: false },
  setup: () => { const s = S(), d = s.swimmer, h = s.heli, decks = (s.town && s.town.decks || []).filter(v => !v.gone && !v.raft), v = decks[0]; if (!v) throw new Error('this game has no flood town (sim.town.decks): scene needs mission "flood"'); pin = h.pos.clone(); pin.y = Math.max(h.pos.y, v.pos.y + 40);
    { const f = v.floor(0, 60, 0); putFree(d, f > -50 ? v.world(0, f + d.tall + .05, 0, V3(0, 0, 0)) : V3(v.pos.x, v.pos.y + (v.tall || 6) + 2, v.pos.z), V3(0, 0, -1)); } /* stood on the roof at its own height, as onDeck does on a ship: dropped from 2 m above he landed on his back and lay there for the whole scene */ go(120); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => 'on building 1 of ' + decks.length; return { decks: decks.length, tall: v.tall }; },
  views: { front: { level: [0, 3, 22], fov: 40 }, side: { level: [22, 3, 0], fov: 40 }, back: { level: [0, 3, -22], fov: 40 }, other: { level: [18, 14, 18], fov: 40 } },
  viewNotes: { other: 'from above and to one side, far enough back to have the whole building in' }
};
