// The pair at the door: the casualty turned, pulled in backwards, sat, up, to their seat and belted; the rescuer climbs in after them. The same start as casualty-in, run on until the belt is done.
// The winch operator measured is the one that is DRAWN (Winchman.now), not the sim's own body, which sits unseen on his seat.
const C = require('./casualty-in.js');
module.exports = { ...C, setup: 'async () => { const r = await (' + C.setup.toString() + ')(); const W = Winchman.now, F = Kit.figs; Kit.figs = () => [...F(), W.f]; Kit.watch[2] = W.d; AA.tracks = Kit.watch; return r; }', name: 'brought-in', title: 'Brought in at the door: backwards over the sill, to a seat, belted; the rescuer after', steps: 480, every: 24,
  clip: { heli: true },
  views: { belt: { heli: [[-.1, .1, -.5], [-1.2, -.4, .95], 50] }, post: { heli: [[2.9, .5, -2.3], [1.5, -.3, -1], 50] }, front: { heli: [[8.2, -.3, .3], [1.3, -.4, .1], 34] }, side: { heli: [[4.6, 1.1, -3.1], [.7, -.5, .25], 46] }, back: { heli: [[-5, .3, .1], [1.1, -.4, .1], 36], hide: 'heli' }, other: { heli: [[1.5, .75, -2.3], [.3, -.5, .5], 78] } },
  viewNotes: { back: 'from beyond the far side of the cabin, HELICOPTER NOT DRAWN', other: 'from over the front seats, looking aft along the cabin' } };
