// The game's own camera at play height, by day: the swimmer hanging on the hook over open water, then lowered into the water. The same two pictures on any commit (PRE=name prefix), to compare how the head reads in play
const pre = process.env.PRE || 'game';
const a = await p.evaluate(() => { const s = S(), b = s.boats[0], d = s.swimmer; pin = V3(b.pos.x + 60, b.pos.y + 14, b.pos.z + 40); go(30); tap(0); go(150); hold(13); let n = 0; while (!(d.mode === 'off' && s.L > 5) && n++ < 900) go(1); hold(13, false); go(240); return { mode: d.mode, L: s.L, y: d.p.hd.y }; });
console.log(pre, 'on the hook', JSON.stringify(a)); await snap(pre + '-1-on-the-hook');
const w = await p.evaluate(() => { const s = S(), d = s.swimmer, m0 = d.mode; hold(13); let n = 0; while (d.mode === m0 && n++ < 2400) go(1); hold(13, false); go(180); return { mode: d.mode, L: s.L, y: d.p.hd.y, steps: n }; });
console.log(pre, 'in the water', JSON.stringify(w)); await snap(pre + '-2-in-the-water');
