// Nothing drawn goes through anything drawn on the climb out of the water on to an upturned trawler: every step of every climb is measured in the browser
// (handover/tools/sea/hullclip.js: the swimmer's drawn shapes, sampled every 3 cm, against the steel, the bilge keel plate, the keel bar and the fittings).
// node test/hull-clip.js            both hulls, low side over the bilge keel and clear of both its ends, squall and storm; the high side where a sea lets them on
const { spawn } = require('child_process'), path = require('path'), os = require('os'), fs = require('fs');
const root = path.join(__dirname, '..'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'hull-clip-')) + path.sep, LIMIT = 2;
const cases = []; for (const W of ['squall', 'storm']) for (const N of [0, 1]) { for (const Z of [1.3, 8.8, -6.9]) cases.push({ W, N, SIDE: 1, Z }); for (const Z of [8.8, -6.9]) cases.push({ W, N, SIDE: -1, Z }); }
const run = c => new Promise(done => { let txt = ''; const p = spawn(process.execPath, [path.join(root, 'handover/tools/sea-shot.js'), root, out, 'handover/tools/sea/hullclip.js'], { cwd: root, env: { ...process.env, M: 'trawler', W: c.W, N: String(c.N), SIDE: String(c.SIDE), Z: String(c.Z) } }); p.stdout.on('data', d => txt += d); p.stderr.on('data', d => txt += d); p.on('close', () => { const l = txt.split('\n').find(l => l.startsWith('CLIP ')); done(l ? JSON.parse(l.slice(5)) : { error: txt.slice(-300) }); }); });
(async () => { let pass = 0, fail = 0; const ok = (good, what) => { if (good) pass++; else fail++; console.log((good ? 'ok   ' : 'FAIL ') + what); }; const res = []; let next = 0;
  await Promise.all([0, 1, 2, 3].map(async () => { while (next < cases.length) { const i = next++; res[i] = await run(cases[i]); } }));
  cases.forEach((c, i) => { const r = res[i], name = c.W + ', hull ' + (c.N + 1) + ', ' + (c.SIDE > 0 ? 'low' : 'high') + ' side, ' + (c.Z > 5 ? 'forward of' : c.Z < -4 ? 'aft of' : 'over') + ' the bilge keel';
    if (r.error) return c.N && c.W === 'squall' ? console.log('note ' + name + ': no second hull in this weather') : ok(false, name + ': did not run: ' + r.error);
    if (!r.began) return c.SIDE < 0 ? console.log('note ' + name + ': no sea lifted them on in this run, not a check') : ok(false, name + ': the climb never began');
    const w = Object.entries(r.worst).sort((a, b) => b[1].cm - a[1].cm), deep = w.filter(([, v]) => v.cm > LIMIT);
    ok(r.up || c.SIDE < 0, name + ': ' + (r.up ? 'up' : 'not up') + ' in ' + r.steps + ' steps' + (r.slips ? ', after slipping off ' + r.slips + ' time' + (r.slips > 1 ? 's' : '') : ''));
    ok(!deep.length, name + ': nothing deeper than ' + LIMIT + ' cm through anything on any step' + (w.length ? ' (deepest: ' + w[0][0] + ' ' + w[0][1].cm + ' cm)' : ' (nothing touched deeper than 0.3 cm)')); for (const [k, v] of deep) console.log('       ' + k + ' ' + v.cm + ' cm at step ' + v.step + ' (' + v.ph + ') at ' + JSON.stringify(v.at));
    ok(r.shell.cm <= LIMIT, name + ': the drawn shell is the shape that is climbed, within ' + r.shell.cm + ' cm'); });
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0); })();
