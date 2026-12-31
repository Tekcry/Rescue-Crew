// From the step of the skid on to the wire: the winch is let out and they go out and down under it. Ported from anim-audit-scenes.js 'skid-off'.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'skid-off', area: 'heli', title: 'From the step of the skid on to the wire',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 120, every: 10,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(170); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; const PN = { aL: 'left hand', aR: 'right hand', fL: 'left foot', fR: 'right foot' }, held = d => d.own.pins ? ' held: ' + Object.keys(d.own.pins).filter(j => d.own.pins[j]).map(j => PN[j]).join(', ') : '';
    Kit.act = i => { if (i === 6) hold(13); if (i === 100) hold(13, false); }; Kit.label = () => d.mode + (d.own.step ? ' ' + d.own.step : '') + ' wire ' + s.L.toFixed(2) + ' m' + held(d); return { mode: d.mode, step: d.own.step || null }; },
  planted: [{ who: 0, j: 'fL', on: 'the skid step', frame: 'hl', when: r => r.pin.includes('fL') }, { who: 0, j: 'fR', on: 'the skid step', frame: 'hl', when: r => r.pin.includes('fR') }, { who: 0, j: 'aR', on: 'the door sill', frame: 'hl', when: r => r.pin.includes('aR') }, { who: 0, j: 'aL', on: 'the hook', frame: 'hookhl', when: r => r.pin.includes('aL') }],
  // the views go down with them: front and side from beside the body, back and other from fixed places in the cabin, all looking at the body
  views: { front: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(6, 0.3, 0).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, side: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(1.1, 0.2, -4.7).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, back: d => { const h = S().heli, c = d.f.c; return [h.point(new THREE.Vector3(0.15, 0.25, 0.15), new THREE.Vector3()).toArray(), [c.x, c.y, c.z], 70]; }, other: d => { const h = S().heli, c = d.f.c; return [h.point(new THREE.Vector3(2.25, 0.3, 1.75), new THREE.Vector3()).toArray(), [c.x, c.y, c.z], 70]; } },
  viewNotes: { back: 'from inside the cabin, behind them', other: 'from the next doorway seat' }
};
