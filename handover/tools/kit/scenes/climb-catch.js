// The ledge catch (ships.js ledgeCatch, then edgePull): someone in the air, facing a roof edge, takes hold of it when both hands can reach; hangs, swings in, a boot on the wall, up and over.
// STAGED: the jump itself is jump-vault-rc1's. Here they are put in the air just out from the edge, moving as a short jump would leave them. out, above: chest from the edge; vin, vup: metres a second in and up.
const make = (name, title, id, nx, nz, out, above, vin, vup, grip = 1) => ({
  name, area: 'flood', title, mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 520, every: 10, clip: { hook: false }, arg: [id, nx, nz, out, above, vin, vup, grip],
  setup: new Function(`const ID = ${JSON.stringify(id)}, NX = ${nx}, NZ = ${nz}, OUT = ${out}, ABOVE = ${above}, VIN = ${vin}, VUP = ${vup}, GRIP = ${grip}; const s = S(), d = s.swimmer, r = s.town.roofs.find(q => q.id === ID); if (!r) throw new Error('no roof ' + ID); for (const w of s.town.weak) w.fate.at = 1e9; go(60);
    const E = s.edgeTop(r, s.edgeOf(r, V3(NX * r.hw, 0, NZ * r.half), V3(-NX, 0, -NZ))), f = V3(-NX, 0, -NZ).applyQuaternion(r.q), p = r.world(E.x + NX * OUT, E.y + ABOVE - d.D.sh[1] * d.S, E.z + NZ * OUT, V3(0, 0, 0)), at = r.world(E.x, E.y, E.z, V3(0, 0, 0)), t = V3(-f.z, 0, f.x);
    pin = V3(r.pos.x + 60, r.pos.y + 45, r.pos.z + 60); putFree(d, p, f); d.own.grip = GRIP; for (const q of d.all) { q.vx = f.x * VIN; q.vy = VUP; q.vz = f.z * VIN; } d.airT = .3; d.g = null;
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; let began = false, up = 0, wet = 0; Kit.act = () => {}; Kit.done = () => { if (d.haul) began = true; up = began && !d.haul ? up + 1 : 0; wet = d.wet > .4 ? wet + 1 : 0; return up > 70 || wet > 90; };
    Kit.label = () => d.haul ? 'caught: ' + d.haul.ph + (d.haul.open !== undefined ? ', hands opening' : '') + ' grip ' + d.own.grip.toFixed(2) : began ? (d.wet > .3 ? 'fell in' : d.g ? 'up' : 'falling') : 'in the air';
    const W = (a, y, b) => [at.x + t.x * a - f.x * b, at.y + y, at.z + t.z * a - f.z * b], look = () => [(d.f.c.x + at.x) / 2, (d.f.c.y + at.y) / 2 + .1, (d.f.c.z + at.z) / 2];
    Kit.views = { side: () => [W(4.8, .2, .4), look(), 32], front: () => [W(-2.2, 1.5, -4.2), look(), 30], back: () => [W(.6, 2.6, 5.4), look(), 34], other: () => [W(-3.4, 3.4, 3.2), look(), 32] };
    return { roof: ID, edge: +E.y.toFixed(2), overWater: +(at.y - s.sea.at(at.x, at.z, s.t, {}).h).toFixed(2) };`),
  viewNotes: { side: 'along the edge, level with it', front: 'from on the roof, looking back at them', back: "where the player's own camera is: behind and above, 5 m off", other: 'from above on the other side' }
});
module.exports = make('climb-catch', 'Ledge catch after a short jump: the shop roof, 2.5 m over the water', 'shop', -1, 0, .55, .5, 1.5, -1);
module.exports.make = make;
