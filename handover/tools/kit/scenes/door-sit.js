// Sitting in the doorway with the hook. Ported from handover/tools/anim-audit-scenes.js 'door-sit' (the same set-up, as rc-audit has it); views from rc-audit's anim-views.js.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'door-sit', area: 'heli', title: 'Sitting in the doorway with the hook',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 210, every: 30,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => d.mode; return { mode: d.mode, lead: s.lead === d }; },
  planted: [{ who: 0, j: 'aL', on: 'the hook', frame: 'hookhl' }],
  views: { front: { heli: [[7.4, -.3, .15], [1.9, -.7, .15], 34] }, side: { heli: [[2.75, -.5, -3.9], [1.95, -.75, .15], 36] }, back: { heli: [[.15, .25, .15], [1.9, -.75, .15], 62] }, other: { heli: [[2.25, .3, 1.75], [1.8, -.45, -.1], 60] } }
};
