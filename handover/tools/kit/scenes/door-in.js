// Wound up to the door: feet on to the skid, into the cabin, sitting down. Ported from anim-audit-scenes.js 'door-in'.
const OLD = [['Winch operator: ', 'helicopter|Winch operator: ', 99]]; // the winch operator in their seat is not part of this move: only what they touch of the rescuer counts
module.exports = {
  name: 'door-in', area: 'heli', title: 'Wound up to the door: feet on to the skid, into the cabin, sitting down',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 225, every: 15,
  clip: { heli: true, allow: OLD },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(110); hold(13); let n = 0; while (s.L < 4.5 && n++ < 900) go(1); hold(13, false); go(90); Kit.watch = [d, s.crew]; Kit.names = ['Rescuer', 'Winch operator']; AA.tracks = Kit.watch; AA.names = Kit.names; let pr = -1;
    Kit.act = i => { if (i === 4) hold(12); if (d.mode === 'skid') hold(12, false); if (d.mode === 'skid' && pr < 0 && s.canClimb && s.t > (d.own.skidT || 0) + .5) pr = i; if (pr >= 0) hold(0, i < pr + 3); }; Kit.label = () => d.mode + (d.own.step ? ' ' + d.own.step : '') + ' wire ' + s.L.toFixed(1); return { L: s.L, mode: d.mode }; },
  planted: require('./_holds.js').DOOR,
  // the views come up with them: front and side from beside the body, back and other from fixed places in the cabin, all looking at the body
  views: { front: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(6, 0.3, 0).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, side: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(1.1, 0.2, -4.7).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40]; }, back: d => { const h = S().heli, c = d.f.c, o = new THREE.Vector3(-5, 0.3, 0).applyQuaternion(h.q); return [[c.x + o.x, c.y + o.y, c.z + o.z], [c.x, c.y, c.z], 40, { hide: 'heli' }]; }, other: d => { const h = S().heli, c = d.f.c; return [h.point(new THREE.Vector3(2.25, 0.3, 1.75), new THREE.Vector3()).toArray(), [c.x, c.y, c.z], 70]; } },
  viewNotes: { back: 'from behind them, inside the cabin, with the HELICOPTER NOT DRAWN in this one view (its floor would hide everything below the chest): judge contact with the sill, floor and skid in the front and side views', other: 'from the next doorway seat' }
};
