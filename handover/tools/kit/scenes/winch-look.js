// The winch look's gear, close: one rescuer hung 5 m out on the wire (wire-hang's own setup), pictured for the pictures that go beside the approved sheet: the hook close with a hand, the wire in a fist, the hang whole, and the whole helicopter with the gear out.
module.exports = {
  name: 'winch-look', area: 'heli', title: 'Winch look: hook, wire, drum and line with one rescuer hung 5 m out',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 60, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), d = s.swimmer; pin = s.heli.pos.clone(); go(120); tap(0); go(170); hold(13); let n = 0; while (s.L < 5 && n++ < 600) go(1); hold(13, false); const L0 = s.L; for (n = 0; n < 360; n++) { s.L = L0; go(1); } Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.act = () => { s.L = L0; }; Kit.label = () => d.mode + ' wire ' + s.L.toFixed(2) + ' m'; return { mode: d.mode, L: s.L }; },
  views: {
    front: d => { const h = S().heli, off = (p, x, y, z) => { const v = new THREE.Vector3(x, y, z).applyQuaternion(h.q); return [p.x + v.x, p.y + v.y, p.z + v.z]; }; const k = S().hook; return [off(k, -1.25, .45, .55), [k.x, k.y + .25, k.z], 34]; },
    side: d => { const h = S().heli, off = (p, x, y, z) => { const v = new THREE.Vector3(x, y, z).applyQuaternion(h.q); return [p.x + v.x, p.y + v.y, p.z + v.z]; }; const k = S().hook; return [off(k, -.15, .3, 1.5), [k.x, k.y + .2, k.z], 34]; },
    back: d => { const h = S().heli, off = (p, x, y, z) => { const v = new THREE.Vector3(x, y, z).applyQuaternion(h.q); return [p.x + v.x, p.y + v.y, p.z + v.z]; }; const c = d.f.c; return [off(c, 4.2, .3, 1.2), [c.x, c.y + .3, c.z], 40]; },
    other: d => { const h = S().heli, a = h.point(new THREE.Vector3(16, -1.5, 7), new THREE.Vector3()), t = h.point(new THREE.Vector3(1.5, -2.2, 0), new THREE.Vector3()); return [a.toArray(), t.toArray(), 40]; } },
  viewNotes: { front: 'close on the hook, from the helicopter side and a little forward', side: 'close on the hook, from forward', back: 'the hang whole, from outboard', other: 'the whole helicopter with the gear out' }
};
