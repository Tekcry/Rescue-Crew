// Up a drainpipe out of the water, alone, and over the eave on to the roof (ships.js edgePull). A house here: its eave stands half a metre out past the pipe. climb-pipe-flat.js is a shop, where the pipe stands on the face of the wall.
const make = (name, title, id, k) => { const s = { ...require('./climb-water.js').make(name, title, id, 1, 0), steps: 720, arg: [id, k] };
  s.setup = new Function(`const ID = ${JSON.stringify(id)}, K = ${k}; const s = S(), d = s.swimmer, r = s.town.roofs.find(q => q.id === ID), q = r.pipesAt[K], sg = Math.sign(q.x); for (const w of s.town.weak) w.fate.at = 1e9; go(60);
    const p = r.world(q.x + sg * .8, 0, q.z, V3(0, 0, 0)); p.y = s.sea.at(p.x, p.z, s.t, {}).h - .3; const f = V3(-sg, 0, 0).applyQuaternion(r.q); pin = V3(r.pos.x + 60, r.pos.y + 45, r.pos.z + 60); putFree(d, p, f); d.own.grip = 1; go(40);
    const at = r.world(q.x, 0, q.z, V3(0, 0, 0)), t = V3(-f.z, 0, f.x); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; let began = false, up = 0;
    Kit.act = i => { if (!d.haul && !began) { if (i % 30 === 1) hold(0); if (i % 30 === 3) hold(0, false); } }; Kit.done = () => { if (d.haul) began = true; up = began && !d.haul ? up + 1 : 0; return up > 70; };
    Kit.label = () => d.haul ? 'pipe: ' + (d.haul.ph || (d.haul.pipe ? 'old climb' : 'old slide')) : began ? 'up' : 'in the water';
    const z = q.z > 0 ? 1 : -1, W = (a, y, b) => [at.x + t.x * a - f.x * b, d.f.c.y + y, at.z + t.z * a - f.z * b], side = (V3(0, 0, z).applyQuaternion(r.q).dot(t) > 0 ? 1 : -1), look = () => [d.f.c.x * .6 + at.x * .4, d.f.c.y + .15, d.f.c.z * .6 + at.z * .4];
    Kit.views = { side: () => [W(4.4 * side, .5, 1), look(), 32], front: () => [W(2.2 * side, 1.6, -3.6), look(), 32], back: () => [W(.8 * side, .9, 5), look(), 32], other: () => [W(-4 * side, 1.6, 2.4), look(), 32] };
    return { roof: ID, pipe: K };`); s.viewNotes = { side: 'from the corner of the house, level with them', front: 'from over the roof', back: 'from behind them', other: 'from along the wall' }; return s; };
module.exports = make('climb-pipe', 'Up a drainpipe and over the eave of a house', 'w1', 0);
module.exports.make = make;
