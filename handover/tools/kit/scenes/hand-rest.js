// The hand at rest, in the game, with the helicopter FLYING (not pinned): the pilot at the controls, the crewman in their seat, a rescued person sat on the cabin floor. Arms must be joined to the hands at speed (hand step 4, rc3). Nothing on the winch or the doorway is aimed at.
module.exports = {
  name: 'hand-rest', area: 'rest', title: 'Hands at rest while flying: pilot, crewman, the one on the floor',
  mission: 'tanker', weather: 'squall', seed: 3, crew: ['pilot'],
  steps: 60, every: 30,
  clip: { heli: true },
  setup: () => { const s = S(), P7 = s.people.filter(p => !p.dog).slice(0, 7); go(60); for (const p of P7) { p.ves = p.g = p.snag = p.boat = null; s.seat(p, true); } const pad = navigator.getGamepads()[0]; pad.axes[1] = -1; hold(7); go(480);
    const pilot = s.dolls.find(d => d.look === 'pilot'), fl = P7.find(p => p.sit >= 6) || P7[6]; Kit.watch = [pilot, fl]; Kit.names = ['Pilot', 'On the floor']; AA.tracks = Kit.watch; AA.names = Kit.names; Kit.label = () => 'flying ' + s.heli.v.length().toFixed(0) + ' m/s';
    const loc = p => { const v = new THREE.Vector3(p.x, p.y, p.z).sub(s.heli.pos).applyQuaternion(s.heli.q.clone().conjugate()); return [v.x, v.y, v.z].map(x => Math.round(x * 100) / 100); }, a = loc(pilot.p.hd), b = loc(s.crew.p.hd), c = loc(fl.p.hd);
    Kit.views = { front: () => Kit.cam({ heli: [[a[0] + .2, a[1] - .1, a[2] - 2.1], [a[0], a[1] - .55, a[2]], 50] }), side: () => Kit.cam({ heli: [[a[0] + 1.7, a[1] - .1, a[2] - .9], [a[0], a[1] - .5, a[2]], 50] }), back: () => Kit.cam({ heli: [[c[0] + 1.9, c[1] + .9, c[2] + .5], [c[0] - .5, c[1] - .35, c[2] - .2], 60] }), other: () => Kit.cam({ heli: [[c[0] + 1.5, c[1] + .5, c[2] - .9], [c[0], c[1] - .45, c[2]], 50] }) };
    return { speed: s.heli.v.length(), pilot: a, crew: b, floor: c, sit: fl.sit, state: fl.state, crewMode: s.crew.mode }; },
  views: { front: { heli: [[0, 0, -3], [0, -.5, 0], 50] }, side: { heli: [[3, 0, 0], [0, -.5, 0], 50] }, back: { heli: [[3, 0, 0], [0, -.5, 0], 50] }, other: { heli: [[3, 0, 0], [0, -.5, 0], 50] } },
  viewNotes: { front: 'the pilot from ahead', side: 'the pilot from their right', back: 'the benches and the floor, wider (the crewman sits at the winch: not pictured while the winch holds are being redrawn)', other: 'the one sat on the floor' }
};
