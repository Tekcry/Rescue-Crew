// Seat controls: sat in the doorway, a tap takes the hook - up from the lap to the chest, the other hand down on the sill - and they sit with it. Was 'skid-out' (out on to the step of the skid, which is gone).
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'seat-hook', area: 'heli', title: 'In the doorway seat: a tap takes the hook, and sitting with it',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 15,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; const PN = { aL: 'left hand', aR: 'right hand', fL: 'left foot', fR: 'right foot' }, held = d => d.own.pins ? ' held: ' + Object.keys(d.own.pins).filter(j => d.own.pins[j]).map(j => PN[j]).join(', ') : '';
    Kit.act = i => { if (i === 4) hold(0); if (i === 7) hold(0, false); }; Kit.label = () => d.mode + held(d); return { mode: d.mode }; },
  planted: require('./_holds.js').DOOR,
  views: { front: { heli: [[7.4, -.6, .15], [1.9, -1.1, .15], 40] }, side: { heli: [[3.0, -.8, -4.4], [2.0, -1.0, .15], 42] }, back: { heli: [[-2.6, -.5, .15], [1.9, -1.0, .15], 42], hide: 'heli' }, other: { heli: [[2.25, .3, 1.75], [1.9, -.8, 0], 74] } },
  viewNotes: { back: 'from behind them, inside the cabin, with the HELICOPTER NOT DRAWN in this one view (its floor would hide everything below the chest): judge contact with the sill, floor and skid in the front and side views', other: 'from the next doorway seat' }
};
