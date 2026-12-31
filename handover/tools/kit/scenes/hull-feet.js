// Boots and fins on the upturned trawler hull in a storm (the hull rolls): stood on it, a walk along it, stood again. The game has no upright trawler deck: this is the trawler surface people stand on.
// As hull-climb: the kit measures the feet against the keel, the bilge keel plates and the fittings (drawn boxes). The curved steel of the shell is NOT measured by the kit: for boots in the steel use rc-climbfix's handover/tools/sea/hullclip.js (STAND=x,z). The planted-foot slide is measured here, in the hull's own frame.
module.exports = {
  name: 'hull-feet', area: 'trawler', title: 'Feet on the upturned trawler hull in a storm: standing, a walk along it, standing',
  mission: 'trawler', weather: 'storm', seed: 3, crew: ['swimmer'],
  steps: 360, every: 30,
  clip: { hook: false },
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x + 40, 45, b.pos.z + 40); go(90); let Z = 0, far = 0; for (let z = -6; z <= 6; z += .5) { const w = V3(0, 2, z).applyQuaternion(b.q).add(b.pos), n = Math.min(...s.people.map(o => o.f.c.distanceTo(w))); if (n > far) { far = n; Z = z; } }
    { const at = V3(4.2, 0, Z).applyQuaternion(b.q).add(b.pos); at.y = s.sea.at(at.x, at.z, s.t, {}).h; s.as(d, () => { s.letHook(); d.mode = 'free'; d.seat = d.done = null; for (const q of [d.p.hL, d.p.hR]) q.w = 1 / q.m; d.place(at, V3(-1, 0, 0).applyQuaternion(b.q)); }); d.own.grip = 1; go(40); { let n = 0; while (!b.keel && n++ < 300) { go(1); s.eaves(); } } } /* the hull's own surface is made when somebody comes near it */
    if (!b.keel) throw new Error('the hull surface was never made: ' + JSON.stringify({ wet: d.wet, mode: d.mode })); if (0) return { noKeel: true, wet: d.wet, g: !!d.g, haul: !!d.haul, mode: d.mode, tow: !!s.tow, dist: Math.abs(d.f.c.x - b.pos.x) + Math.abs(d.f.c.z - b.pos.z), boats: s.boats.length };
    const k = b.keel, X = 1.2, y = k.skin(X, Z), put = () => { s.as(d, () => { s.letHook(); d.mode = 'free'; d.seat = d.done = null; d.place(k.world(X, y + d.tall + .03, Z, new THREE.Vector3()), V3(0, 0, Z > 0 ? -1 : 1).applyQuaternion(b.q)); }); go(60); };
    put(); aimStick(d, Z > 0 ? Math.PI : 0); /* the stick pushed forward walks along the keel, toward the middle */ put(); go(60);
    Kit.soles = true; Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; const tilt = () => (Math.acos(Math.min(1, Math.abs(V3(0, 1, 0).applyQuaternion(b.q).y))) * 57.3).toFixed(1);
    Kit.act = i => { if (i === 90) stick(0, -.4); if (i === 210) stick(0, 0); }; Kit.label = i => (i < 90 ? 'standing' : i < 210 ? 'walking' : 'standing') + (d.g && d.g.keel ? ' on the hull' : ' OFF THE HULL') + ' ' + (d.pace || 0).toFixed(1) + ' m/s';
    const wr = __x('wrecks')[0].g, loc = new THREE.Vector3(), kind = bx => { const l = k.local(loc.set(...bx.c), new THREE.Vector3()), h = [...bx.h].sort((a, b) => b - a); return h[2] > 1.4 || h[0] > 10 && h[1] > 3 ? null : h[0] > 8 && h[1] < .5 ? 'keel' : h[0] > 5 && Math.abs(l.x) > 1.5 ? 'bilge keel plate' : h[0] < .7 && h[2] > .03 && Math.abs(l.z) < 12 && l.y > .3 && h[0] / h[2] < 4 ? 'barnacle' : 'hull fitting'; };
    Kit.parts = set => { wr.updateWorldMatrix(true, true); for (const n of ['keel', 'bilge keel plate', 'barnacle', 'hull fitting']) { const p = Clipping.part(n, wr, { fixed: true, pick: bx => kind(bx) === n }); if (p.boxes.length) set.parts.push(p); } };
    return { Z, onHull: !!(d.g && d.g.keel), mode: d.mode, tilt: tilt() }; },
  planted: [{ who: 0, j: 'fL', on: 'the hull', frame: 'gl', when: 'step' }, { who: 0, j: 'fR', on: 'the hull', frame: 'gl', when: 'step' }],
  views: { front: { feet: [0, .3, 2.3], aim: [0, .1, 0], fov: 32 }, side: { feet: [2.3, .3, 0], aim: [0, .1, 0], fov: 32 }, back: { feet: [0, .3, -2.3], aim: [0, .1, 0], fov: 32 }, other: { level: [3.2, 1.2, 3.2], aim: [0, -.3, 0], fov: 40 } },
  viewNotes: { front: 'low, at the boots, riding with the deck', side: 'low, at the boots, riding with the deck', back: 'low, at the boots, riding with the deck', other: 'the whole body from where somebody stood 4.5 m off on the same deck would see it' }
};
