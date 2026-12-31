// The casualty in at the door and to a seat, the rescuer with them. Ported from anim-audit-scenes.js 'casualty-in'.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the others counts
module.exports = {
  name: 'casualty-in', area: 'heli', title: 'The casualty in at the door and to a seat',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 144, every: 12,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer, q = pickup(true); hold(7); hold(6); go(25); hold(2); let n = 0; while (!(s.carry && s.latched) && n++ < 500) go(1); hold(2, false); hold(7, false); hold(6, false); go(30); hold(12); n = 0; while (s.L > 2.6 && n++ < 900) go(1); Kit.watch = [q, d, s.crew]; Kit.names = ['Casualty', 'Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.label = () => q.state + ' / ' + d.mode; return { carry: !!s.carry, latched: !!s.latched, L: s.L }; },
  views: { front: { heli: [[8.2, -.9, .3], [1.6, -1.2, .3], 44] }, side: { heli: [[6.4, .9, -3.4], [.8, -.7, .5], 40] }, back: { heli: [[-6, .2, .3], [1.2, -.9, .3], 40], hide: 'heli' } /* straight opposite the front view, from beyond the far side of the cabin: the pair turn on the wire and the casualty then comes inboard, so a camera tied to the rescuer ends up behind the casualty or beside them */, other: { from: 2, fov: 78 } /* out of the winch operator's own head, at the casualty */ },
  viewNotes: { back: 'from beyond the far side of the cabin, looking out through the door at them, with the HELICOPTER NOT DRAWN in this one view (its floor would hide everything below the chest): judge contact with the sill, floor and skid in the front and side views', other: 'what the winch operator sees from their seat, looking at the casualty' }
};
