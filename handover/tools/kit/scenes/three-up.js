// Three in the doorway: the one with the hook goes out, and one who presses after that stays in their seat. Ported from anim-audit-scenes.js 'three-up' (rc-audit); three people, a pad each.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]];
module.exports = {
  name: 'three-up', area: 'heli', title: 'Three in the doorway: the one with the hook goes out',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer', 'swimmer', 'swimmer'],
  steps: 209, every: 19,
  clip: { heli: true, allow: OLD, strict: true },
  setup: () => { const s = S(), L = s.swimmers; pin = s.heli.pos.clone(); go(120); const first = L[0], other = L.find(d => d !== first); Kit.watch = [...L, s.crew]; Kit.names = ['Rescuer 1', 'Rescuer 2', 'Rescuer 3', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.act = i => { if (i === 30) hold(0, true, first.n); if (i === 36) hold(0, false, first.n); if (i === 60) hold(0, true, other.n); if (i === 66) hold(0, false, other.n); }; Kit.label = () => L.map(d => d.mode).join(' / '); return { modes: L.map(d => d.mode), bays: L.map(d => d.bay), lead: s.lead && s.lead.n, first: first.n, other: other.n }; },
  views: { front: { heli: [[7.4, -.3, .15], [1.9, -.7, .15], 34] }, side: { heli: [[2.75, -.5, -3.9], [1.95, -.75, .15], 36] }, back: { heli: [[.15, .25, .15], [1.9, -.75, .15], 62] }, other: { heli: [[2.25, .3, 1.75], [1.8, -.45, -.1], 60] } }
};
