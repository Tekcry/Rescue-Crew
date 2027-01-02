// Somebody in hand at an edge, helped up first and then climbed after (js/storm/ships.js boost, liftPull; feedback/design/climb-with-card.md). wet false: on the garage roof, the lean-to's edge `rise` m over their boots. wet true: in deep water off the bus shelter.
const make = (name, title, wet, rise) => ({
  name, area: 'flood', title, mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 560, every: 10, clip: { hook: false }, arg: [wet, rise],
  setup: new Function(`const wet = ${wet}, rise = ${rise}, s = S(), d = s.swimmer, c = s.people.find(p => !p.dog && !p.hurt && p.S > 1.1), b = s.town.by.garage; for (const w of s.town.weak) w.fate.at = 1e9; go(60); let r, p, f;
    if (wet) { r = s.town.by.bus; f = V3(-1, 0, 0).applyQuaternion(r.q); p = r.world(r.hw + .6, 0, 0, V3(0, 0, 0)); const lv = s.sea.at(p.x, p.z, s.t, {}).h; r.pos.y += rise - (r.pos.y + r.level(r.hw - .01, 0) - lv); p.y = lv - .3; }
    else { r = s.town.by.leanto; r.pos.y = b.pos.y + b.level(0, -b.half + .3) + rise - r.level(0, r.half - .3); r.plan.ledges.length = 0; p = r.world(0, 0, -(r.half + .5), V3(0, 0, 0)); f = V3(0, 0, 1).applyQuaternion(r.q); let l = b.local(p, V3(0, 0, 0)); if (Math.abs(l.x) > b.hw || Math.abs(l.z) > b.half) { p = r.world(0, 0, r.half + .5, V3(0, 0, 0)); f.negate(); } l = b.local(p, V3(0, 0, 0)); p.y = b.pos.y + b.level(l.x, l.z) + d.tall; }
    const t = V3(-f.z, 0, f.x), pd = p.clone().addScaledVector(t, -.45), pc = p.clone().addScaledVector(t, .45).addScaledVector(f, wet ? -.5 : 0); pin = V3(p.x + 60, p.y + 45, p.z + 60); c.ves = c.g = c.snag = c.boat = null; c.state = wet ? 'water' : 'deck'; c.warm = 1; c.calmed = true;
    putFree(d, pd, f); c.place(pc, f); for (const q of c.all) q.vx = q.vy = q.vz = 0; hold(7); go(2); s.as(d, () => s.take(c, 'R')); s.camYaw = Math.atan2(-f.x, -f.z); go(40);
    const at = p.clone().addScaledVector(f, .6), e = r.pos.y + (wet ? r.level(r.hw - .01, 0) : 0) + (wet ? 0 : r.level(0, 0)); Kit.watch = [d, c]; Kit.names = ['Rescuer', 'Person']; AA.tracks = Kit.watch; AA.names = Kit.names; let began = false, up = 0;
    Kit.act = i => { if (i === 2) hold(0); if (i === 5) hold(0, false); if (d.haul) began = true; }; Kit.done = () => { up = began && !d.haul && !c.haul ? up + 1 : 0; return up > 40; };
    Kit.label = () => 'person: ' + (c.haul ? c.haul.ph : began ? 'up' : 'in hand') + ', rescuer: ' + (d.haul ? d.haul.ph : began ? 'up' : 'holds them');
    const W = (a, y, z) => [at.x + t.x * a - f.x * z, e + y, at.z + t.z * a - f.z * z], look = () => [(d.f.c.x + c.f.c.x) / 2, (d.f.c.y + c.f.c.y) / 2, (d.f.c.z + c.f.c.z) / 2];
    Kit.views = { side: () => [W(5, .8, 1.2), look(), 32], front: () => [W(-2, 1.6, -4.4), look(), 34], back: () => [W(-.6, 1.6, 5.4), look(), 34], other: () => [W(-4.2, 2.2, 3), look(), 34] }; return { edge: e, asks: s.asks(d).l.map(a => a.label).join() };`),
  viewNotes: { side: 'along the edge', front: 'from on the roof, looking back at them', back: 'behind them, about where the player sees it from', other: 'from the other side, above' }
});
module.exports = make('climb-with-dry', 'Helped up over an edge 1.2 m up from a lower roof, then the rescuer climbs', false, 1.2);
module.exports.make = make;
