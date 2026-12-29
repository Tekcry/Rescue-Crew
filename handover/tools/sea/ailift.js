// One player as the rescuer, the AI flies. Down on the wire, a casualty strapped and hooked on, hands off everything: the AI pilot winds them up by itself
const o = await p.evaluate(() => { const s = S(), d = s.swimmer, q = s.people[0], h = s.heli; pin = h.pos.clone(); pin.y = 22; go(20); tap(0); go(130); hold(13); let n = 0; while (s.L < 15 && n++ < 900) go(1); hold(13, false); go(120);
  q.state = 'water'; q.place(d.f.c.clone().add(V3(.7, -.2, 0)), V3(0, 0, -1)); hold(7); go(8); hold(6); hold(2); n = 0; while (!(s.carry && s.latched) && n++ < 600) go(1); hold(2, false); hold(7, false); hold(6, false);
  const L0 = s.L, c = s.hoistNow; return { t: 'strapped and hooked on: ' + !!(s.carry && s.latched) + ', wire ' + L0.toFixed(1) + ' m, no button held', c: [c.x, c.y, c.z], L0 }; });
console.log(o.t); const [x, y, z] = o.c; await shot('ai-lift-0s', [x + .5, y - 6, z + 22], [x + .5, y - 8, z], 50);
const o2 = await p.evaluate(L0 => { const s = S(); go(150); return '2.5 seconds later, nothing pressed: wire ' + L0.toFixed(1) + ' m to ' + s.L.toFixed(1) + ' m'; }, o.L0); console.log(o2); await shot('ai-lift-after', [x + .5, y - 6, z + 22], [x + .5, y - 8, z], 50);
