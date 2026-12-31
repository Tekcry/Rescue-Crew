// NIGHT=1: the swimmer hanging on the hook over open water, well away from the wreck and its flares, head torch lit. The same three views on any commit, to compare the glow (PRE=name prefix)
const o = await p.evaluate(() => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x + 60, b.pos.y + 14, b.pos.z + 40); go(30); tap(0); go(150); hold(13); let n = 0; while (!(d.mode === 'off' && s.L > 5) && n++ < 900) go(1); hold(13, false); go(240);
  const h = d.p.hd, f = d.f.fwd, l = __x('torches[0]'); return { h: [h.x, h.y, h.z], f: [f.x, f.y, f.z], mode: d.mode, L: s.L, power: l.intensity, dot: l.dot.visible, light: l.position.toArray() }; });
console.log(JSON.stringify(o)); const [x, y, z] = o.h, [fx, , fz] = o.f, n = Math.hypot(fx, fz) || 1, ax = fx / n, az = fz / n, sx = -az, sz = ax, pre = process.env.PRE || 'air';
await shot(pre + '-1-face-on', [x + ax * 2.2, y + .25, z + az * 2.2], [x, y + .1, z], 40);
await shot(pre + '-2-three-quarter', [x + ax * 1.6 + sx * 1.5, y + .3, z + az * 1.6 + sz * 1.5], [x, y + .1, z], 40);
await shot(pre + '-3-play-distance', [x + ax * 7 + sx * 3, y + 2.5, z + az * 7 + sz * 3], [x, y - .3, z], 45);
