// Sitting in the doorway with the hook. Ported from handover/tools/anim-audit-scenes.js 'door-sit' (the same set-up, as rc-audit has it); views from rc-audit's anim-views.js.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'door-sit', area: 'heli', title: 'Sitting in the doorway with the hook',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 210, every: 30,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => d.mode; return { mode: d.mode, lead: s.lead === d }; },
  planted: [{ who: 0, j: 'aL', on: 'the hook', frame: 'hookhl' }],
  views: { front: { heli: [[7.4, -.3, .15], [1.9, -.7, .15], 34] }, side: { heli: [[2.75, -.4, -3.9], [1.95, -.6, .15], 40] }, back: { heli: [[-2.4, -.35, .15], [1.9, -.75, .15], 40], hide: 'heli' }, other: { heli: [[2.25, .3, 1.75], [1.8, -.4, -.1], 68] } },
  viewNotes: { back: 'from behind them, inside the cabin, with the HELICOPTER NOT DRAWN in this one view (its floor would hide everything below the chest): judge contact with the sill, floor and skid in the front and side views' }
};
