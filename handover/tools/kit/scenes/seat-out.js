// Seat controls: sat in the doorway with the hook in the hand, the winch is let out and takes them out of the door and down. Hand on the sill and boot on its edge until they are out. Was 'skid-off'.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'seat-out', area: 'heli', title: 'Out of the doorway seat on to the wire, by the winch',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 78, every: 6,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(60); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; const PN = { aL: 'left hand', aR: 'right hand', fL: 'left foot', fR: 'right foot' }, held = d => d.own.pins ? ' held: ' + Object.keys(d.own.pins).filter(j => d.own.pins[j]).map(j => PN[j]).join(', ') : '';
    Kit.act = i => { if (i === 6) hold(13); if (i === 70) hold(13, false); }; Kit.label = () => d.mode + (d.own.step ? ' ' + d.own.step : '') + ' wire ' + s.L.toFixed(2) + ' m' + held(d); return { mode: d.mode, step: d.own.step || null }; },
  planted: require('./_holds.js').DOOR,
  // the views go down with them: front and side from beside the body, back and other from fixed places in the cabin, all looking at the body
  views: { front: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(6, 0.3, 0).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, side: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(1.1, 0.2, -4.7).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, back: { level: [0, .3, -5], fov: 40, hide: 'heli', clear: false } /* behind the body whichever way it has turned on the wire */, other: d => { const h = S().heli, c = d.f.c; return [h.point(new THREE.Vector3(2.25, 0.3, 1.75), new THREE.Vector3()).toArray(), [c.x, c.y, c.z], 70]; } },
  viewNotes: { back: 'from behind them, inside the cabin, with the HELICOPTER NOT DRAWN in this one view (its floor would hide everything below the chest): judge contact with the sill, floor and skid in the front and side views', other: 'from the next doorway seat' }
};
