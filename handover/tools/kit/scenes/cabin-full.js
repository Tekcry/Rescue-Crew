// The cabin full: three rescuers sat in the doorway (all three helmeted from the helmets build on), six people on the benches and one on the floor behind them. Heads under the roof and beside each other.
// Set-up ported from rc-hands' anim-audit-scenes.js 'cabin-door' / 'cabin-heads' (branch body-fit-r1b). Rescuers never take a bench seat in the game (C.seats is given to rescued people only, sim.js seat()): this is where they sit under the roof.
module.exports = {
  name: 'cabin-full', area: 'rest', title: 'The cabin full: three rescuers in the doorway, six on the benches, one on the floor',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['swimmer', 'swimmer', 'swimmer'],
  steps: 90, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), L = s.swimmers, P = s.people.filter(p => !p.dog).slice(0, 7); pin = s.heli.pos.clone(); go(60); for (const p of P) { p.ves = p.g = p.snag = p.boat = null; s.seat(p, true); } go(150);
    Kit.watch = [...L, ...P]; Kit.names = [...L.map((d, i) => 'Rescuer ' + (i + 1)), ...P.map(p => (p.sit >= 6 ? 'On the floor' : 'Bench seat ' + (p.sit + 1)) + ' (' + p.look + ')')]; AA.tracks = Kit.watch; AA.names = Kit.names;
    Kit.label = () => L.map(d => d.mode).join(' / ') + ', ' + P.filter(p => p.state === 'aboard').length + ' aboard';
    const loc = p => { const v = new THREE.Vector3(p.x, p.y, p.z).sub(s.heli.pos).applyQuaternion(s.heli.q.clone().conjugate()); return [v.x, v.y, v.z].map(x => Math.round(x * 1000) / 1000); };
    return { modes: L.map(d => d.mode), looks: L.map(d => d.look), bays: L.map(d => d.bay), heads: L.map(d => loc(d.p.hd)), aboard: P.map(p => ({ look: p.look, sit: p.sit, state: p.state, head: loc(p.p.hd) })) }; },
  views: { front: { heli: [[5.2, .1, .3], [.6, -.75, .1], 42] }, side: { heli: [[2.6, .2, -3.6], [1.2, -.5, .1], 44] }, back: { heli: [[.25, .6, .1], [1.8, .05, .05], 72] }, other: { heli: [[1.2, -.1, -.1], [-1.2, -.25, -.1], 78] } },
  viewNotes: { front: 'from outside the door', side: 'from forward along the sill', back: 'from inside the cabin, above the one on the floor, behind the three: backs of the helmets under the door top and roof', other: 'from just inside the door looking in at both benches' }
};
