// The winch look's gear, close: one rescuer hung 5 m out on the wire (wire-hang's own setup), pictured for the pictures that go beside the approved sheet: the hook close with a hand, the wire in a fist, the hang whole, and the whole helicopter with the gear out.
module.exports = {
  name: 'winch-look', area: 'heli', title: 'Winch look: hook, wire, drum and line with one rescuer hung 5 m out',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 60, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(170); hold(13); let n = 0; while (s.L < 5 && n++ < 600) go(1); hold(13, false); const L0 = s.L; for (n = 0; n < 360; n++) { s.L = L0; go(1); } Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = () => { s.L = L0; }; Kit.label = () => d.mode + ' wire ' + s.L.toFixed(2) + ' m'; return { mode: d.mode, L: s.L }; },
  views: {
    front: d => { const k = S().hook, f = d.f, at = (x, y, z) => [k.x + f.right.x * x + f.up.x * y + f.fwd.x * z, k.y + f.right.y * x + f.up.y * y + f.fwd.y * z, k.z + f.right.z * x + f.up.z * y + f.fwd.z * z]; return [at(.35, .3, 1.15), at(0, .27, 0), 34]; },
    side: d => { const k = S().hook, f = d.f, at = (x, y, z) => [k.x + f.right.x * x + f.up.x * y + f.fwd.x * z, k.y + f.right.y * x + f.up.y * y + f.fwd.y * z, k.z + f.right.z * x + f.up.z * y + f.fwd.z * z]; return [at(.9, .2, 1.3), at(0, .27, 0), 40]; },
    back: d => { const h = S().heli, off = (p, x, y, z) => { const v = new THREE.Vector3(x, y, z).applyQuaternion(h.q); return [p.x + v.x, p.y + v.y, p.z + v.z]; }; const c = d.f.c; return [off(c, 4.2, .3, 1.2), [c.x, c.y + .3, c.z], 40]; },
    other: d => { const h = S().heli, a = h.point(new THREE.Vector3(16, -1.5, 7), new THREE.Vector3()), t = h.point(new THREE.Vector3(1.5, -2.2, 0), new THREE.Vector3()); return [a.toArray(), t.toArray(), 40]; } },
  viewNotes: { front: 'close on the wire, socket, collar and hook, from in front of the rescuer and a little to their right', side: 'close on the hook, from in front of the rescuer and well to their right, clear of the helmet', back: 'the hang whole, from outboard', other: 'the whole helicopter with the gear out' }
};
