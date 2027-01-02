// The fixed views. setup runs once in the page; draw puts the picture on the canvas. Everything is seeded, so every look is given the same moment
const V = module.exports = {
  town: { mission: 'flood', weather: 'storm', time: 'day', setup: () => { pin = V3(3, 15, 34); go(120); }, draw: () => look([14, 20, 74], [0, 4, 0], 50) },
  night: { mission: 'trawler', weather: 'storm', time: 'night', setup: () => { const b = S().boats[0]; pin = V3(b.pos.x + 3.5, 15, b.pos.z + 2); go(150); return [b.pos.x, b.pos.z]; }, draw: () => { const b = S().boats[0].pos; look([b.x + 21, 9, b.z + 15], [b.x + 1, 6.5, b.z - 1], 52); } },
  roof: { mission: 'flood', weather: 'storm', time: 'day', seed: 1, setup: () => { const s = S(), d = s.swimmer, q = s.people.find(p => !p.dog && !p.hurt && p.state === 'deck' && !p.cast.flare && p.ves && !p.ves.bare && p.ves.hw > 2.5) || s.people.find(p => !p.dog && p.state === 'deck'); go(10); const c = q.f.c.clone(), f = V3(q.f.fwd.x, 0, q.f.fwd.z).normalize(); putFree(d, c.clone().addScaledVector(f, 1.15), f.clone().negate()); pin = V3(c.x - 7, c.y + 13, c.z - 6); go(120); globalThis.roofQ = q; return q.name; }, draw: () => { const a = S().swimmer.f.c, b = roofQ.f.c, m = a.clone().add(b).multiplyScalar(.5), f = a.clone().sub(b).setY(0).normalize(); look([m.x - f.z * 3.9 + f.x * 1.2, m.y + 1.5, m.z + f.x * 3.9 + f.z * 1.2], [m.x, m.y - .15, m.z], 45); } },
  heli: { mission: 'trawler', weather: 'storm', time: 'day', crew: ['pilot'], setup: () => { const b = S().boats[0]; pin = V3(b.pos.x + 12, 13, b.pos.z + 12); go(200); }, draw: () => __game.render() }
};
// the same two people by night, to see whether anybody is lost in the dark
V.dark = { ...V.roof, time: 'night' };
