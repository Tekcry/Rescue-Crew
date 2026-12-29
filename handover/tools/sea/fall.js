// M=tanker: the rescuer on the hook 14 m above the deck presses Clip. Before, and four seconds after
const o = await p.evaluate(() => { const s = S(), d = s.swimmer, dk = s.decks.find(v => !v.raft && v.floor && v.world), at = dk.world(0, dk.floor(0, 40, 0), 0, V3(0, 0, 0)); pin = V3(at.x - 2.9, at.y + 20, at.z); go(120); tap(0); go(200); hold(13); let n = 0; while (!(d.mode === 'off' && s.L > 5.5) && n++ < 900) go(1); hold(13, false); go(90);
  const c = d.f.c; return { mode: d.mode, up: +(c.y - at.y).toFixed(1), at: [at.x, at.y, at.z] }; });
console.log(JSON.stringify(o)); const [x, y, z] = o.at; await shot('fall-before', [x + 14, y + 9, z + 16], [x, y + 7, z], 50);
const o2 = await p.evaluate(() => { const s = S(), d = s.swimmer; s.as(d, () => s.unclip()); go(240); return { mode: d.mode, c: [d.f.c.x, d.f.c.y, d.f.c.z], relief: s.reliefT != null }; });
console.log(JSON.stringify(o2)); const [a, b, c] = o2.c; await shot('fall-after', [a + .6, b + 8, c + 2.5], [a, b, c], 50);
