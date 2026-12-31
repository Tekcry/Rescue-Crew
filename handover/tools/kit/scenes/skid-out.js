// From the doorway seat on to the step of the skid, and standing there. Ported from anim-audit-scenes.js 'skid-out' (the same set-up on main and on rc-audit).
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'skid-out', area: 'heli', title: 'From the seat on to the step of the skid, and standing there',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 204, every: 17,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; const PN = { aL: 'left hand', aR: 'right hand', fL: 'left foot', fR: 'right foot' }, held = d => d.own.pins ? ' held: ' + Object.keys(d.own.pins).filter(j => d.own.pins[j]).map(j => PN[j]).join(', ') : '';
    Kit.act = i => { if (i === 4) hold(0); if (i === 7) hold(0, false); }; Kit.label = () => d.mode + held(d); return { mode: d.mode }; },
  planted: [{ who: 0, j: 'fL', on: 'the skid step', frame: 'hl', when: r => r.pin.includes('fL') }, { who: 0, j: 'fR', on: 'the skid step', frame: 'hl', when: r => r.pin.includes('fR') }, { who: 0, j: 'aR', on: 'the door sill', frame: 'hl', when: r => r.pin.includes('aR') && r.mode !== 'skid' }, { who: 0, j: 'aL', on: 'the hook', frame: 'hookhl', when: r => r.pin.includes('aL') }],
  views: { front: { heli: [[7.4, -.6, .15], [1.9, -1.1, .15], 40] }, side: { heli: [[3.0, -.9, -4.4], [2.0, -1.2, .15], 38] }, back: { heli: [[.15, .25, .15], [1.9, -1.0, .15], 70] }, other: { heli: [[2.25, .3, 1.75], [1.9, -.9, 0], 66] } },
  viewNotes: { back: 'from inside the cabin, behind them', other: 'from the next doorway seat' }
};
