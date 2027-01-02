// From on foot on to an edge chest high (js/storm/ships.js pressUp): hands on it, push up off the boots, a knee over, the other boot through, stand. The lean-to beside the garage, its edge put 1.2 m over their feet.
module.exports = {
  name: 'press-up', area: 'flood', title: 'Press-up on to an edge 1.2 m up, from on foot', mission: 'flood', weather: 'squall', seed: 3, crew: ['swimmer'], steps: 330, every: 10, clip: { hook: false },
  setup: new Function(`const s = S(), d = s.swimmer, h = s.heli, a = s.town.by.leanto, b = s.town.by.garage; for (const w of s.town.weak) w.fate.at = 1e9; go(60); a.pos.y = b.pos.y + b.level(0, -b.half + .3) + 1.2 - a.level(0, a.half - .3); a.plan.ledges.length = 0;
    let p = a.world(0, 0, -(a.half + .5), V3(0, 0, 0)), f = V3(0, 0, 1).applyQuaternion(a.q); { const l = b.local(p, V3(0, 0, 0)); if (Math.abs(l.x) > b.hw || Math.abs(l.z) > b.half) { p = a.world(0, 0, a.half + .5, V3(0, 0, 0)); f.negate(); } } { const l = b.local(p, V3(0, 0, 0)); p.y = b.pos.y + b.level(l.x, l.z) + d.tall; }
    pin = V3(p.x + 60, p.y + 45, p.z + 60); putFree(d, p, f); go(40); const e = a.pos.y + a.level(0, 0), at = p.clone().addScaledVector(f, .5), t = V3(-f.z, 0, f.x); Kit.watch = [d]; Kit.names = ['Rescuer']; AA.tracks = Kit.watch; AA.names = Kit.names; let began = false, up = 0;
    Kit.act = i => { if (!began && i === 14) s.as(d, () => s.pressUp(d, f)); if (d.haul) began = true; }; Kit.done = () => { up = began && !d.haul ? up + 1 : 0; return up > 50; };
    Kit.label = () => d.haul ? 'on to the edge: ' + d.haul.ph : began ? 'up' : 'stood below it';
    const W = (x, y, z) => [at.x + t.x * x - f.x * z, e + y, at.z + t.z * x - f.z * z], look = () => [(d.f.c.x + at.x) / 2, (d.f.c.y + e) / 2 + .1, (d.f.c.z + at.z) / 2];
    Kit.views = { side: () => [W(4.6, .8, .2), look(), 30], front: () => [W(-2.2, 1.5, -4.2), look(), 30], back: () => [W(.6, 2.2, 4.6), look(), 34], other: () => [W(-3.4, 2.6, 3), look(), 32] }; return { edge: e };`) };
