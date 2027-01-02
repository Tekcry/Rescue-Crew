// The owner's report, v0.5.89: in the water at the cafe, its awning sunk under them, they could not climb back up. Afloat on their front over the awning: boots down on it, both hands on the edge, up (ships.js pressUp, edgePull).
// grip: what is left in the arms. With too little (climb-run-out.js) the hands go half way and they fall back.
const make = (name, title, grip) => ({
  name, area: 'flood', title, mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 420, every: 10, clip: { hook: false }, arg: [grip],
  setup: new Function(`const s = S(), d = s.swimmer, r = s.town.by.cafe, was = s.town.level; s.town.level = function (t) { return was.call(this, t) + 2.1; }; for (const w of s.town.weak) w.fate.at = 1e9; go(60);
    const f = V3(1, 0, 0).applyQuaternion(r.q), p = r.world(-4.75, -.5, -4.8, V3(0, 0, 0)), E = s.edgeTop(r, s.edgeOf(r, V3(-r.hw, 0, -4.8), V3(1, 0, 0))), at = r.world(E.x, E.y, E.z, V3(0, 0, 0)), t = V3(-f.z, 0, f.x);
    pin = V3(r.pos.x + 60, r.pos.y + 45, r.pos.z + 60); putFree(d, p, f); go(90); { const h = d.f.hip.clone(); for (const q of d.all) { const y = q.y - h.y; q.y = h.y + .1 + (q.z - h.z) * .2; q.z = h.z - y; q.px = q.x; q.py = q.y; q.pz = q.z; } } go(1); d.own.grip = ${grip}; s.camYaw = Math.atan2(-f.x, -f.z);
    Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; let began = false, up = 0; Kit.act = i => { if (!began && i === 2) hold(0); if (i === 5) hold(0, false); }; Kit.done = () => { if (d.haul) began = true; up = began && !d.haul ? up + 1 : 0; return up > 70; };
    Kit.label = () => (d.haul ? 'climbing: ' + d.haul.ph : began ? d.g === r && r.local(d.f.hip, V3(0, 0, 0)).y > .4 ? 'up' : 'fallen back' : 'afloat over the awning') + ', grip ' + d.own.grip.toFixed(2);
    const W = (a, y, b) => [at.x + t.x * a - f.x * b, at.y + y, at.z + t.z * a - f.z * b], look = () => [(d.f.c.x + at.x) / 2, (d.f.c.y + at.y) / 2 + .1, (d.f.c.z + at.z) / 2];
    Kit.views = { side: () => [W(4.8, .2, .4), look(), 32], front: () => [W(-2.2, 1.5, -4.2), look(), 30], back: () => [W(1.6, 2.2, 5), look(), 34], other: () => [W(-3.4, 3.4, 3.2), look(), 32] };
    return { awningUnder: +(s.sea.at(p.x, p.z, s.t, {}).h - r.pos.y + 1.4).toFixed(2), asks: s.asks(d).l.map(a => a.label).join() };`),
  viewNotes: { side: 'along the edge, level with it', front: 'from on the roof, looking back at them', back: 'behind and above, about where the player sees it from', other: 'from above on the other side' }
});
module.exports = make('climb-sunk-awning', "In the water at the cafe, its awning sunk under them: up on the roof", .64);
module.exports.make = make;
