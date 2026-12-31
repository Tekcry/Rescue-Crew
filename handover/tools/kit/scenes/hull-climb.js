// The trawler hull climb, out of the water on to the upturned hull. Ported from joints-moves.js 'hull-climb' (the set-up rc-climbfix's hull-clip also uses: low side, the place furthest from anybody).
// The kit measures bodies against bodies and against the keel, the bilge keel plates and the fittings (their drawn boxes). The curved steel of the shell is NOT measured here: a box round it means nothing.
// That is test/hull-clip.js (the worktree's own mesh measure), which `kit/area.js trawler` runs.
module.exports = {
  name: 'hull-climb', area: 'trawler', title: 'The trawler hull climb, out of the water on to the upturned hull',
  mission: 'trawler', weather: 'squall', seed: 3, crew: ['swimmer'],
  steps: 1400, every: 24, maxFrames: 16,
  clip: { hook: false },
  setup: () => { const s = S(), b = s.boats[0], d = s.swimmer, SIDE = 1; pin = V3(b.pos.x + 40, 45, b.pos.z + 40); go(90); let Z = 0, far = 0; for (let z = -7; z <= 7; z += .5) { const w = V3(0, 2, z).applyQuaternion(b.q).add(b.pos), n = Math.min(...s.people.map(o => o.f.c.distanceTo(w))); if (n > far) { far = n; Z = z; } }
    const at = V3(SIDE * (3.675 * Math.sqrt(1 - Math.abs(Z / 12.6) ** 3) + .35), 0, Z).applyQuaternion(b.q).add(b.pos); at.y = s.sea.at(at.x, at.z, s.t, {}).h;
    s.as(d, () => { s.letHook(); d.mode = 'free'; d.seat = d.done = null; for (const k of [d.p.hL, d.p.hR]) k.w = 1 / k.m; d.place(at, V3(-SIDE, 0, 0).applyQuaternion(b.q)); }); d.own.grip = 1; { const nI = V3(-SIDE, 0, 0).applyQuaternion(b.q), a = Math.atan2(-nI.x, -nI.z); __x('view.forEach(v => { v.a = ' + a + '; if (v.A !== undefined) v.A = ' + a + '; })'); } go(40); { let n = 0; while (!s.eaves() && n++ < 240) go(1); }
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; let up = 0, began = false;
    Kit.act = i => { if (!d.haul && !(d.g && d.g.keel)) { if (i % 30 === 1) hold(0); if (i % 30 === 3) hold(0, false); } }; Kit.done = () => { if (d.haul) began = true; const on = !!(d.g && d.g.keel); up = !d.haul && on ? up + 1 : 0; return began && up > 90; };
    Kit.label = () => d.haul ? 'climbing ' + (d.haul.ph || '') : d.g && d.g.keel ? 'up on the hull' : 'in the water';
    // the hull's own drawn pieces, sorted as rc-climbfix's hullclip.js sorts them (the shell itself left out)
    const k = b.keel, wr = __x('wrecks')[0].g, loc = new THREE.Vector3(), kind = bx => { const l = k.local(loc.set(...bx.c), new THREE.Vector3()), h = [...bx.h].sort((a, b) => b - a); return h[2] > 1.4 || h[0] > 10 && h[1] > 3 ? null : h[0] > 8 && h[1] < .5 ? 'keel' : h[0] > 5 && Math.abs(l.x) > 1.5 ? 'bilge keel plate' : h[0] < .7 && h[2] > .03 && Math.abs(l.z) < 12 && l.y > .3 && h[0] / h[2] < 4 ? 'barnacle' : 'hull fitting'; };
    Kit.parts = set => { wr.updateWorldMatrix(true, true); for (const n of ['keel', 'bilge keel plate', 'barnacle', 'hull fitting']) { const p = Clipping.part(n, wr, { fixed: true, pick: bx => kind(bx) === n }); if (p.boxes.length) set.parts.push(p); } };
    // cameras in the hull's own metres, as hullclip.js has them: side on, end on, from above, and where another player would be
    const cam = f => () => { const m = d.haul, c = k.local(d.f.c, new THREE.Vector3()), z = m ? m.z : c.z, W = (x, y, zz) => k.world(x, y, zz, new THREE.Vector3()).toArray(); return f(c, z, W); };
    Kit.views = { side: cam((c, z, W) => [W(c.x + 1.6, c.y + .5, z + 3.2), W(c.x - .3, c.y, z), 34]), front: cam((c, z, W) => [W(c.x + 4, c.y + .3, z), W(c.x - .3, c.y, z), 30]), back: cam((c, z, W) => [W(c.x, c.y + 4, z + .2), W(c.x - .3, c.y, z), 40]), other: cam((c, z, W) => [W(c.x + 9, c.y + 7, z - 11), W(c.x - .3, c.y, z), 22]) };
    return { Z, mode: d.mode }; },
  viewNotes: { front: 'end on, from the water side', back: 'from above (the hull is behind them)', other: 'where another player in the water would be, 16 m off' }
};
