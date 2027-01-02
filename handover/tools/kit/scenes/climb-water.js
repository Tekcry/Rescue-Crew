// Out of deep water on to a roof edge, alone (ships.js edgePull): kick, both hands over the gutter, press, belly, leg over, hands and feet, stand. The garage in the flood, its edge about 0.8 m above the water.
// The kit measures the body against itself here. The roof is not a measured part: hands and boots on it are checked by test/climb.js (a planted hand or boot stays within 3 cm of its place).
const make = (name, title, id, nx, nz) => ({
  name, area: 'flood', title, mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 520, every: 10, clip: { hook: false }, arg: [id, nx, nz],
  setup: new Function(`const ID = ${JSON.stringify(id)}, NX = ${nx}, NZ = ${nz}; const s = S(), d = s.swimmer, h = s.heli, r = s.town.roofs.find(q => q.id === ID); if (!r) throw new Error('no roof ' + ID); for (const w of s.town.weak) w.fate.at = 1e9; go(60);
    const pq = r.plan && r.plan.ledges.find(q => !q.rail && (NX ? NX > 0 ? q.x1 > r.hw + .5 : q.x0 < -r.hw - .5 : NZ > 0 ? q.z1 > r.half + .5 : q.z0 < -r.half - .5)), PX = pq ? NX > 0 ? pq.x1 : -pq.x0 : r.hw, p = r.world(NX * (PX + .5), 0, NZ * (r.half + .5), V3(0, 0, 0)); p.y = s.sea.at(p.x, p.z, s.t, {}).h - .3; const f = V3(-NX, 0, -NZ).applyQuaternion(r.q); pin = V3(r.pos.x + 60, r.pos.y + 45, r.pos.z + 60); putFree(d, p, f); d.own.grip = 1; go(40); { let n = 0; while (!s.eaves() && n++ < 240) go(1); }
    const e = s.eaves(), at = e ? e.at.clone() : p.clone(), t = V3(-f.z, 0, f.x); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; let began = false, up = 0;
    Kit.act = i => { if (!d.haul && !began) { if (i % 30 === 1) hold(0); if (i % 30 === 3) hold(0, false); } }; Kit.done = () => { if (d.haul) began = true; up = began && !d.haul ? up + 1 : 0; return up > 70; };
    Kit.label = () => d.haul ? 'climbing: ' + (d.haul.ph || 'old slide') : began ? 'up' : 'in the water';
    const W = (a, y, b) => [at.x + t.x * a - f.x * b, at.y + y, at.z + t.z * a - f.z * b], look = () => [(d.f.c.x + at.x) / 2, Math.max(at.y, (d.f.c.y + at.y) / 2) + .2, (d.f.c.z + at.z) / 2];
    Kit.views = { side: () => [W(4.6, .7, .3), look(), 30], front: () => [W(-2.2, 1.5, -4.2), look(), 30], back: () => [W(.6, 2.6, 5.4), look(), 34], other: () => [W(-3.4, 3.4, 3.2), look(), 32] };
    return { roof: ID, rise: e ? +e.rise.toFixed(2) : null, at: !!e };`),
  viewNotes: { side: 'along the edge, level with it', front: 'from on the roof, looking back at them', back: "where the player's own camera is: behind and above, 5 m off", other: 'from above on the other side' }
});
module.exports = make('climb-water', 'Out of deep water on to a roof edge 0.8 m up', 'garage', 0, -1);
module.exports.make = make;
