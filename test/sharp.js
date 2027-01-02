// The sharpness of the picture: it goes down for a slow graphics chip, comes back when the chip can, does not stay down for a slow processor, and does not go up and down all the time (js/device.js, sharp).
// node test/sharp.js     Made-up machines, no browser: each has a processor and a chip that take so long a picture, and a screen that shows one only when it is next ready. The chip's time goes with the number of dots.
// NOT COVERED: a real tablet.
const fs = require('fs'), path = require('path'), vm = require('vm'); let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t); };
// cpu, gpu: thousandths of a second, gpu at full sharpness, or functions of the time in seconds; hz: the screen
function run({ cpu, gpu, hz = 60, full = 2, limit = 0, secs, stuck }) { const G = { navigator: { userAgent: '', platform: '', maxTouchPoints: 0 }, devicePixelRatio: 2, performance: { now: () => 0 }, WeakRef }; G.globalThis = G; vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/device.js'), 'utf8'), G); const D = G.Device; D.limit = limit; let t = 0, q = full, seed = 7; const log = [[0, q]], f = (v, t) => typeof v === 'function' ? v(t) : v, rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, step = 1000 / hz;
  while (t < secs) { const c = f(cpu, t) * (.95 + .1 * rnd()), g = f(gpu, t) * (q / full) ** 2 * (.95 + .1 * rnd()), gap = Math.max(limit ? 1000 / limit : 0, Math.ceil(Math.max(c, g) / step - .02) * step) / 1000; t += gap; const n = D.sharp.step(Math.min(.1, gap), (stuck ? Math.max(c, g - 3) : c) / 1000, q, full); if (n) { q = n; log.push([+t.toFixed(1), +q.toFixed(2)]); } } return { q, log, at: s => log.filter(l => l[0] <= s).at(-1)[1], least: Math.min(...log.map(l => l[1])), tell: log.map(l => l.join(' s ')).slice(0, 9).join(', ') }; }
const soft = (r, full, secs) => r.log.reduce((s, l, i) => s + (l[1] < full ? (r.log[i + 1]?.[0] ?? secs) - l[0] : 0), 0);
let r = run({ cpu: 6, gpu: 10, secs: 120 }); say(r.log.length === 1, `a quick machine is left alone`);
r = run({ cpu: 6, gpu: 24, secs: 60 }); say(r.q < 1.7 && r.at(4) < 1.7, `a slow chip gets fewer dots within four seconds: ${r.tell}`);
r = run({ cpu: 6, gpu: 32, secs: 15 }); say(r.q < 1.5, `a chip for which one step is not enough to see gets another: ${r.tell}`);
r = run({ cpu: 6, gpu: t => t < 10 ? 30 : 9, secs: 60 }); say(r.at(10) < 1.7 && r.at(40) === 2, `a rough ten seconds, and it is all back within half a minute: ${r.tell}`);
for (const [c, hz, full] of [[16, 60, 2], [18, 60, 2], [22, 60, 2], [22, 60, 1.5], [30, 60, 2], [18, 120, 2]]) { r = run({ cpu: c, gpu: 8, hz, full, secs: 300 }); const s = soft(r, full, 300); say(r.q === full && s < 17, `a slow processor (${c} thousandths, screen ${hz}, full ${full}) keeps its sharpness all but ${s.toFixed(0)} s of five minutes: ${r.tell}`); }
r = run({ cpu: 20, gpu: 80, secs: 20 }); say(r.q < 1.4, `both slow, the chip by far the slower: fewer dots: ${r.tell}`);
r = run({ cpu: 5, gpu: 5, hz: 30, secs: 300 }); const low = soft(r, 2, 300); say(r.q === 2 && low < 25, `a screen that goes at 30 (Low Power Mode) is found out and keeps its sharpness all but ${low.toFixed(0)} s of five minutes: ${r.tell}`);
r = run({ cpu: 5, gpu: 20, secs: 60, limit: 30 }); say(r.log.length === 1, `a limit of 30 is not a slow machine`);
r = run({ cpu: 6, gpu: 21, secs: 600 }); const ups = r.log.filter((l, i) => i && l[1] > r.log[i - 1][1]).length; say(ups <= 9, `a chip that is just too slow: ${ups} tries to come back in ten minutes: ${r.tell}`);
r = run({ cpu: 6, gpu: 40, secs: 40, stuck: true }); say(r.q < 1.7, `a chip so far behind that the browser holds the game up inside its own work gets fewer dots all the same: ${r.tell}`);
r = run({ cpu: 25, gpu: 30, secs: 300 }); say(soft(r, 2, 300) < 60, `both slow, near enough the same: ${r.tell}`);
process.exit(bad ? 1 : 0);
