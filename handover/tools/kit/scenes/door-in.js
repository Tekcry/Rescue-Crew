// Seat controls: wound up level with the door they come in and sit down with no button: boot to the sill's edge, hand to the sill. (Was: feet on to the skid, a press, into the cabin.)
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'door-in', area: 'heli', title: 'Wound up to the door: in over the sill and seated, no button',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 150, every: 10,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(40); hold(13); let n = 0; while (s.L < 4.5 && n++ < 900) go(1); hold(13, false); go(90); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; let pr = -1;
    Kit.act = i => { if (i === 4) hold(12); if (d.mode !== 'off') hold(12, false); }; Kit.label = () => d.mode + (d.own.step ? ' ' + d.own.step : '') + ' wire ' + s.L.toFixed(1); return { L: s.L, mode: d.mode }; },
  planted: require('./_holds.js').DOOR,
  // the views come up with them: front and side from beside the body, back and other from fixed places in the cabin, all looking at the body
  views: { front: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(6, 0.3, 0).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, side: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(1.1, 0.2, -4.7).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, back: { level: [0, .3, -5], fov: 40, hide: 'heli', clear: false } /* behind the body whichever way it has turned on the wire */, other: d => { const h = S().heli, c = d.f.c; return [h.point(new THREE.Vector3(2.25, 0.3, 1.75), new THREE.Vector3()).toArray(), [c.x, c.y, c.z], 70]; } },
  viewNotes: { back: 'from behind them, inside the cabin, with the HELICOPTER NOT DRAWN in this one view (its floor would hide everything below the chest): judge contact with the sill, floor and skid in the front and side views', other: 'from the next doorway seat' }
};
