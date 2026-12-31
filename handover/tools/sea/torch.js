// NIGHT=1: the swimmer lowered on the hook to the upturned trawler, head torch lit. Close and wider pictures of the lamp on the helmet and its beam, and the game's own picture
const o = await p.evaluate(() => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x - 2.92, b.pos.y + 13, b.pos.z); go(30); tap(0); go(150); hold(13); let n = 0; while (!d.g && n++ < 1500) go(1); hold(13, false); go(40); s.L += 1.5; go(90);
  const h = d.p.hd, f = d.f.fwd, l = __x('torches[0]'); return { h: [h.x, h.y, h.z], f: [f.x, f.y, f.z], g: !!d.g, mode: d.mode, lamp: l.position.toArray(), dir: l.dir.toArray(), power: l.intensity, dot: l.dot.visible, off: l.position.distanceTo(h) }; });
console.log(JSON.stringify(o)); const [x, y, z] = o.h, [fx, , fz] = o.f, n = Math.hypot(fx, fz) || 1, ax = fx / n, az = fz / n, sx = -az, sz = ax;
await shot('night-1-close-front', [x + ax * 1.0 + sx * .45, y + .15, z + az * 1.0 + sz * .45], [x, y + .05, z], 40);
await shot('night-2-side', [x + sx * 2.6 + ax * .8, y + .5, z + sz * 2.6 + az * .8], [x + ax * 1.2, y - .5, z + az * 1.2], 50);
await shot('night-3-behind', [x - ax * 2.4 + sx * 1.1, y + 1.0, z - az * 2.4 + sz * 1.1], [x + ax * 2, y - .9, z + az * 2], 55); await snap('night-4-game');
